// Estas pruebas fichan turnos con fechas futuras fijas: se desactiva la ventana horaria de fichaje (v75).
globalThis.NOVA_CLOCK_WINDOW_OFF=true;
import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficeApi} from '../src/office.mjs';
const token='gestoria-tests-setup-secret-long-enough';
function database(){
 const data=new Map();let gate=Promise.resolve();
 const ops=m=>({get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),
 list:async({prefix='',reverse=false,limit=1e9}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>reverse?b.localeCompare(a):a.localeCompare(b)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))});
 return {...ops(data),transaction:fn=>{const prev=gate;let release;gate=new Promise(r=>release=r);return prev.then(async()=>{const copy=new Map(structuredClone([...data]));try{const result=await fn(ops(copy));data.clear();for(const [k,v] of copy)data.set(k,v);return result;}finally{release();}});}};
}
async function setup(){
 const db=database(),api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token});let cookie='';
 async function call(op,body){
  const response=await api(new Request('https://nova.test/api/office/'+op,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{'origin':'https://nova.test','content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));
  if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
  return {status:response.status,body:await response.json()};
 }
 assert.equal((await call('setup',{setupToken:token,username:'gestor',name:'Gestor',password:'password-long-enough'})).status,200);
 const save=async(kind,record)=>{const r=await call('save',{kind,record});assert.equal(r.status,200,JSON.stringify(r.body));return r.body.record;};
 const client=await save('clients',{name:'Cliente',taxId:'B12345678',address:'Barcelona'});
 const worker=await save('workers',{name:'Montador',specialty:'HAND B',costRate:9.30,createAccess:false});
 const service=await save('services',{name:'Concierto',clientId:client.id,venue:'Palau Sant Jordi',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',required:4});
 return {db,call,save,client,worker,service};
}
test('catalog contains source rates and avoids guessing HAND A rate',async()=>{
 const f=await setup(),state=(await f.call('state')).body;
 assert.equal(state.tariffs.find(t=>t.id==='coordinador-personal').workerRate,14.4);
 assert.equal(state.tariffs.find(t=>t.id==='combi-350kg').unit,'day');
 assert.equal(state.tariffs.find(t=>t.id==='HAND A').workerRate,null);
 const changed=await f.save('tariffs',{id:'HAND A',name:'HAND A',group:'Operativo',unit:'hour',minHours:3,workerRate:11.4,clientRate:22.8});
 assert.equal(changed.clientRate,22.8);
});
test('bulk comanda creates independent vacant slots, each fillable exactly once',async()=>{
 const f=await setup();
 const x=await f.call('order-line-bulk',{quantity:3,record:{serviceId:f.service.id,categoryId:'HAND B',date:'2027-02-01',start:'09:00',endDate:'2027-02-01',end:'12:00',serviceType:'LOAD IN',team:'Principal'}});
 assert.equal(x.status,200,JSON.stringify(x.body));
 assert.equal(x.body.records.length,3);
 assert.equal(new Set(x.body.records.map(l=>l.id)).size,3);
 const saved=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,orderLineId:x.body.records[0].id,categoryId:'HAND B',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',costRate:9.3,chargeRate:18.6});
 assert.equal(saved.workerHours,5);
 assert.equal(saved.billableHours,5);
 assert.equal(saved.costRate,9.3);
 assert.equal(saved.chargeRate,18.6);
 const duplicate=await f.call('save',{kind:'assignments',record:{serviceId:f.service.id,workerId:f.worker.id,orderLineId:x.body.records[1].id,categoryId:'HAND B',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00'}});
 assert.equal(duplicate.status,409);
});
test('no show requires documented approval to create customer cancellation charge',async()=>{
 const f=await setup();
 const unbilled=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,role:'HAND B',costRate:9.3,chargeRate:18.6,noShow:true});
 assert.equal(unbilled.workerHours,0);
 assert.equal(unbilled.billableHours,0);
 const bad=await f.call('save',{kind:'assignments',record:{...unbilled,noShow:true,noShowChargeApproved:true,notes:''}});
 assert.equal(bad.status,400);
 const billed=await f.save('assignments',{...unbilled,noShow:true,noShowChargeApproved:true,notes:'Cláusula contractual de cancelación validada por gestor'});
 assert.equal(billed.workerHours,0);
 assert.equal(billed.billableHours,5);
});
test('daily rate bills one day, not the hours multiplied by daily price',async()=>{
 const f=await setup();
 const a=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,categoryId:'stage-manager',role:'Stage Manager',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',costRate:270,chargeRate:540});
 assert.equal(a.rateUnit,'day');assert.equal(a.workerUnits,1);assert.equal(a.clientUnits,1);
 const inv=await f.call('invoice-from-service',{serviceId:f.service.id});
 assert.equal(inv.status,200,JSON.stringify(inv.body));
 assert.equal(inv.body.record.lines[0].quantity,1);
 assert.equal(inv.body.record.lines[0].price,540);
});
test('confirmed settlement locks further edits',async()=>{
 const f=await setup();
 const a=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,role:'HAND B',costRate:9.3,chargeRate:18.6});
 const done=await f.save('services',{...f.service,status:'completed'});
 const settled=await f.call('settlement-confirm',{serviceId:done.id,revision:done.revision});
 assert.equal(settled.status,200,JSON.stringify(settled.body));
 assert.equal(settled.body.cost,46.5);
 const denied=await f.call('save',{kind:'assignments',record:{...a,clientHours:10}});
 assert.equal(denied.status,409);
});

test('quotation from comanda uses two-times customer tariff and hour minimum',async()=>{
 const f=await setup();
 const slot=await f.save('orderLines',{serviceId:f.service.id,categoryId:'hand-montador',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',serviceType:'LOAD IN'});
 assert.equal(slot.categoryId,'hand-montador');
 const quote=await f.call('quote-from-order',{serviceId:f.service.id});
 assert.equal(quote.status,200,JSON.stringify(quote.body));
 assert.equal(quote.body.record.lines[0].quantity,4);
 assert.equal(quote.body.record.lines[0].price,18.6);
});
test('editing an increased rate does not multiply the increment a second time',async()=>{
 const f=await setup();
 const a=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,role:'HAND B',costRate:10,chargeRate:20,incrementPercent:25});
 assert.equal(a.costRate,12.5);
 assert.equal(a.chargeRate,25);
 const edited=await f.save('assignments',{...a,costRate:a.baseCostRate,chargeRate:a.baseChargeRate});
 assert.equal(edited.costRate,12.5);
 assert.equal(edited.chargeRate,25);
});
test('Hand Montador minimum falls to three hours at Palau de la Música',async()=>{
 const f=await setup();
 const venue=await f.save('services',{...f.service,venue:'Palau de la Música Barcelona'});
 const assignment=await f.save('assignments',{serviceId:venue.id,workerId:f.worker.id,categoryId:'hand-montador',costRate:9.30,chargeRate:18.60});
 assert.equal(assignment.minimumHours,3);
 assert.equal(assignment.workerHours,3);
});

test('employee portal receives own gross liquidations but not customer rates',async()=>{
 const f=await setup();
 const a=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,categoryId:'hand-montador',costRate:9.30,chargeRate:18.60});
 assert.equal(a.costRate,9.30);
 const user=await f.call('user',{record:{username:'empleado-test',name:'Empleado',role:'worker',workerId:f.worker.id,password:'password-long-enough',active:true}});
 assert.equal(user.status,200,JSON.stringify(user.body));
 // Login with a dedicated worker session, never the manager's cookies.
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'empleado-test',password:'password-long-enough'})}));
 assert.equal(login.status,200);
 const session=login.headers.get('set-cookie').split(';')[0];
 const response=await api(new Request('https://nova.test/api/office/state',{headers:{cookie:session}}));
 assert.equal(response.status,200);
 const payload=await response.json();
 assert.equal(payload.user.role,'worker');
 assert.equal(payload.assignments.length,1);
 const item=payload.assignments[0];
 // The amount stays hidden until Gestoría certifies the settlement.
 assert.equal(item.grossPay,null);
 assert.equal(item.payStatus,'pending');
 const done=await f.save('services',{...f.service,status:'completed'});
 assert.equal((await f.call('settlement-confirm',{serviceId:done.id,revision:done.revision})).status,200);
 const certified=(await (await api(new Request('https://nova.test/api/office/state',{headers:{cookie:session}}))).json()).assignments[0];
 assert.equal(certified.grossPay,37.2);
 assert.equal(certified.payStatus,'confirmed');
 assert.equal(item.chargeRate,undefined);
 assert.equal(item.baseChargeRate,undefined);
 assert.equal(item.clientHours,undefined);
 assert.equal(item.clientUnits,undefined);
 assert.equal(payload.tariffs,undefined);
 assert.equal(payload.clients,undefined);
});

test('creating a worker automatically creates only a worker account and one-time onboarding credentials',async()=>{
 const f=await setup();
 const created=await f.call('save',{kind:'workers',record:{name:'Trabajador eventual',specialty:'HAND M',costRate:9.30,contractType:'eventual'}});
 assert.equal(created.status,200,JSON.stringify(created.body));
 assert.equal(created.body.record.contractType,'eventual');
 assert.equal(created.body.access.existing,false);
 assert.ok(created.body.access.username);
 assert.ok(created.body.access.password.length>=12);
 const users=(await f.call('state')).body.users;
 const newUser=users.find(u=>u.workerId===created.body.record.id);
 assert.equal(newUser.role,'worker');
 assert.equal(newUser.username,created.body.access.username);
 assert.equal(newUser.passwordHash,undefined);
 const updated=await f.call('save',{kind:'workers',record:{...created.body.record,name:'Trabajador eventual actualizado'}});
 assert.equal(updated.status,200);
 assert.equal(updated.body.access.existing,true);
 assert.equal(updated.body.access.password,undefined);
 assert.equal((await f.call('state')).body.users.filter(u=>u.workerId===created.body.record.id).length,1);
});
test('worker can save their weekly availability and personal profile without seeing clients',async()=>{
 const f=await setup(),u=await f.call('user',{record:{username:'trabajador',name:'Trabajador',role:'worker',workerId:f.worker.id,password:'worker-password-strong'}});
 assert.equal(u.status,200);
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'trabajador',password:'worker-password-strong'})}));
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const call=async(op,data)=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:'POST',headers:{cookie,origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify(data)}));return{status:r.status,body:await r.json()}};
 const days=Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(key=>[key,{available:key!=='sun',start:'08:00',end:'22:00'}]));
 assert.equal((await call('availability-weekly',{days})).status,200);
 assert.equal((await call('employee-profile',{record:{city:'Barcelona',languages:['Catalán','Español']}})).status,200);
 const response=await api(new Request('https://nova.test/api/office/state',{headers:{cookie}}));
 const state=await response.json();
 assert.equal(state.weeklyAvailability.days.mon.available,true);
 assert.equal(state.profile.city,'Barcelona');
 assert.equal(state.clients,undefined);
});

test('a worker can coordinate one service and validate QR without a third global role',async()=>{
 const f=await setup();
 const coordinator=await f.save('workers',{name:'Coordinador eventual',costRate:14.4,contractType:'eventual',createAccess:false});
 const coordinatorUser=await f.call('user',{record:{username:'coordinator-worker',name:'Coordinador',role:'worker',workerId:coordinator.id,password:'worker-coordinate-pass'}});
 assert.equal(coordinatorUser.status,200);
 const workerUser=await f.call('user',{record:{username:'assigned-hand',name:'Hand',role:'worker',workerId:f.worker.id,password:'worker-assigned-pass'}});
 assert.equal(workerUser.status,200);
 const service=await f.save('services',{...f.service,coordinatorId:coordinatorUser.body.record.id});
 const a=await f.save('assignments',{serviceId:service.id,workerId:f.worker.id,role:'HAND B',costRate:9.3,chargeRate:18.6});
 await f.save('assignments',{serviceId:service.id,workerId:coordinator.id,role:'Coordinador',costRate:14.4,chargeRate:20});
 const api=createOfficeApi(f.db,{});
 const auth=async(username,password)=>{
  const r=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username,password})}));
  assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];
 };
 const coordCookie=await auth('coordinator-worker','worker-coordinate-pass'),handCookie=await auth('assigned-hand','worker-assigned-pass');
 const call=async(op,b,cookie)=>{const response=await api(new Request('https://nova.test/api/office/'+op,{method:b?'POST':'GET',headers:{cookie,...(b?{origin:'https://nova.test','content-type':'application/json'}:{})},body:b?JSON.stringify(b):undefined}));return{status:response.status,body:await response.json()}};
 const state=(await call('state',null,coordCookie)).body;
 assert.equal(state.user.role,'worker');
 assert.equal(state.coordinatorRoster.filter(r=>r.id===a.id).length,1);
 assert.equal(state.clients,undefined);
 assert.ok(state.coordinatorRoster.every(r=>r.chargeRate===undefined));
 const qr=await call('qr-issue',{id:a.id},handCookie);
 assert.equal(qr.status,200);
 const redeem=await call('qr-redeem',{token:qr.body.token},coordCookie);
 assert.equal(redeem.status,200,JSON.stringify(redeem.body));
 assert.equal(redeem.body.action,'in');
 const refreshed=(await call('state',null,coordCookie)).body;
 const entry=refreshed.coordinatorRoster[0];
 // A general coordinator validates QR and edits attendance details (v25); teams stay with the Crew Head.
 const contact=await call('coordinator-control',{id:entry.id,revision:entry.revision,field:'contacted',value:true},coordCookie);
 assert.equal(contact.status,200,JSON.stringify(contact.body));
 const blocked=await call('coordinator-control',{id:entry.id,revision:contact.body.record.revision,field:'team',value:'Main Stage'},handCookie);
 assert.equal(blocked.status,403);
});
test('venue geofencing is checked at the clock event, without storing coordinates on the assignment',async()=>{
 const f=await setup();
 const service=await f.save('services',{...f.service,venueLat:41.387,venueLng:2.17,radiusMeters:500});
 const a=await f.save('assignments',{serviceId:service.id,workerId:f.worker.id,role:'HAND B',costRate:9.3,chargeRate:18.6});
 const workerUser=await f.call('user',{record:{username:'geo-worker',name:'Hand',role:'worker',workerId:f.worker.id,password:'geo-worker-long-pass'}});
 assert.equal(workerUser.status,200);
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'geo-worker',password:'geo-worker-long-pass'})}));
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const clock=async(payload)=>{
  const r=await api(new Request('https://nova.test/api/office/clock',{method:'POST',headers:{cookie,origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({id:a.id,revision:a.revision,action:'in',...payload})}));
  return r.status;
 };
 assert.equal(await clock({}),403);
 assert.equal(await clock({latitude:42,longitude:2.17}),403);
 assert.equal(await clock({latitude:41.387,longitude:2.17}),200);
});

test('operational manager cannot save company expenses',async()=>{
 const f=await setup();
 assert.equal((await f.call('save',{kind:'expenses',record:{name:'Expense',amount:12}})).status,403);
 assert.equal((await f.call('state')).body.expenses,undefined);
});
test('named tariff schedule duplicates editable worker categories',async()=>{
 const f=await setup(),r=await f.call('tariff-schedule-create',{name:'Tarifa Evento',source:'Tarifa estándar 2026'});
 assert.equal(r.status,200,JSON.stringify(r.body));
 assert.ok(r.body.records.length>30);
 assert.ok(r.body.records.some(x=>x.name==='HAND B'));
 assert.equal((await f.call('tariff-schedule-create',{name:'Tarifa Evento'})).status,409);
});

test('create service and individual posts from a budget',async()=>{
 const f=await setup();
 assert.equal((await f.call('settings',{record:{name:'Penny Wise',taxId:'B00000000',address:'Barcelona',invoicePrefix:'PW',vat:21,paymentDays:30}})).status,200);
 const quote=await f.save('quotes',{clientId:f.client.id,date:'2027-01-01',dueDate:'2027-02-01',lines:[{description:'Crew',quantity:1,price:200,vat:21}]});
 const issue=await f.call('issue',{kind:'quotes',id:quote.id,revision:quote.revision});
 assert.equal(issue.status,200);
 const service={name:'Festival',venue:'Palau Sant Jordi',date:'2027-03-01',endDate:'2027-03-01',start:'08:00',end:'16:00',clientId:f.client.id};
 const created=await f.call('service-create',{quoteId:quote.id,service,positions:[{categoryId:'HAND B',workerId:f.worker.id,team:'Principal'},{categoryId:'CREW HEAD',team:'Secundario'}]});
 assert.equal(created.status,200,JSON.stringify(created.body));
 assert.equal(created.body.positions.length,2);
 assert.equal(created.body.assigned.length,1);
 assert.equal(created.body.positions[0].role,'HAND B');
 assert.ok(created.body.positions[1].role.includes('CREW HEAD'));
 const state=(await f.call('state')).body;
 assert.equal(state.quotes.find(q=>q.id===quote.id).status,'accepted');
 assert.equal(state.quotes.find(q=>q.id===quote.id).serviceId,created.body.record.id);
 assert.equal((await f.call('service-create',{quoteId:quote.id,service,positions:[]})).status,409);
});

test('worker can upload personal documents but cannot impersonate official contracts',async()=>{
 const f=await setup();
 assert.equal((await f.call('user',{record:{username:'self-doc',name:'Worker',role:'worker',workerId:f.worker.id,password:'long-worker-pass-2026'}})).status,200);
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'self-doc',password:'long-worker-pass-2026'})}));
 assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const upload=async type=>{const r=await api(new Request('https://nova.test/api/office/employee-document-upload',{method:'POST',headers:{origin:'https://nova.test',cookie,'content-type':'application/json'},body:JSON.stringify({name:'prl.pdf',type,content:btoa('%PDF-1.4\ntest')})}));return {status:r.status,body:await r.json()}};
 assert.equal((await upload('contract')).status,403);
 assert.equal((await upload('training')).status,200);
 const state=await api(new Request('https://nova.test/api/office/state',{headers:{cookie}}));
 const data=await state.json();
 assert.equal(data.documents.length,1);
 assert.equal(data.documents[0].workerId,f.worker.id);
 assert.equal(data.company?.name!==undefined,true);
 assert.equal(data.company.iban,undefined);
});

test('service workspace supports locations and a multi-day block with separate crew categories',async()=>{
 const f=await setup();
 const place=await f.call('service-place-save',{record:{serviceId:f.service.id,name:'Escenario principal',address:'Barcelona',lat:41.38,lng:2.18,radiusMeters:500}});
 assert.equal(place.status,200,JSON.stringify(place.body));
 const block=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'LOAD IN',date:'2027-02-03',endDate:'2027-02-03',start:'08:00',end:'16:00',placeId:place.body.record.id,team:'Principal'},categories:[{categoryId:'HAND B',quantity:2},{categoryId:'CREW HEAD',quantity:1}]});
 assert.equal(block.status,200,JSON.stringify(block.body));
 assert.equal(block.body.positions.length,3);
 assert.equal(new Set(block.body.positions.map(x=>x.id)).size,3);
 assert.equal(block.body.positions.filter(x=>x.role==='HAND B').length,2);
 const state=(await f.call('state')).body;
 assert.equal(state.services.find(x=>x.id===f.service.id).endDate,'2027-02-03');
 assert.ok(state.serviceDays.some(x=>x.date==='2027-02-03'&&x.serviceId===f.service.id));
 assert.equal(state.servicePlaces.find(x=>x.id===place.body.record.id).lat,41.38);
 const add=await f.call('service-block-add-positions',{blockId:block.body.record.id,categories:[{categoryId:'FORKLIFTER',quantity:2}]});
 assert.equal(add.status,200,JSON.stringify(add.body));
 assert.equal(add.body.positions.length,2);
 const denied=await f.call('service-place-delete',{id:place.body.record.id,revision:place.body.record.revision});
 assert.equal(denied.status,409);
});
test('quote plan links multiple days, venue locations and categories when converted to a service',async()=>{
 const f=await setup();
 const q=await f.call('quote-plan-save',{record:{clientId:f.client.id,date:'2027-01-01',dueDate:'2027-02-01',serviceName:'La Mercè',serviceVenue:'Barcelona',schedule:'Tarifa estándar 2026',staffPlan:[
  {categoryId:'CREW HEAD',quantity:1,serviceType:'SHOW CALL',date:'2027-09-23',endDate:'2027-09-23',start:'16:00',end:'23:00',locationName:'Plaça Catalunya',locationAddress:'Plaça de Catalunya, Barcelona'},
  {categoryId:'FORKLIFTER',quantity:2,serviceType:'LOAD OUT',date:'2027-09-24',endDate:'2027-09-24',start:'08:00',end:'15:00',locationName:'Parc del Fòrum',locationAddress:'Parc del Fòrum, Barcelona'}
 ]}});
 assert.equal(q.status,200,JSON.stringify(q.body));
 assert.equal(q.body.record.staffPlan.length,2);
 assert.equal(q.body.record.lines.length,2,'v108 · una línea por bloque y categoría');
 assert.equal(q.body.record.total>0,true);
 const cfg=await f.call('settings',{record:{name:'Penny Wise',taxId:'B00000000',address:'Barcelona',invoicePrefix:'PW',vat:21,paymentDays:30}});
 assert.equal(cfg.status,200);
 const issued=await f.call('issue',{kind:'quotes',id:q.body.record.id,revision:q.body.record.revision});
 assert.equal(issued.status,200,JSON.stringify(issued.body));
 const result=await f.call('service-create',{quoteId:q.body.record.id,service:{name:'La Mercè',clientId:f.client.id,venue:'Barcelona',date:'2027-09-23',endDate:'2027-09-24',start:'08:00',end:'23:59'},positions:[]});
 assert.equal(result.status,200,JSON.stringify(result.body));
 assert.equal(result.body.positions.length,3);
 assert.equal(result.body.days.length,2);
 assert.equal(result.body.places.length,2);
 assert.equal(result.body.blocks.length,2);
 assert.equal(new Set(result.body.positions.map(x=>x.blockId)).size,2);
 assert.equal(new Set(result.body.positions.map(x=>x.placeId)).size,2);
 const state=(await f.call('state')).body;
 assert.equal(state.quotes.find(x=>x.id===q.body.record.id).status,'accepted');
 assert.equal(state.quotes.find(x=>x.id===q.body.record.id).serviceId,result.body.record.id);
 assert.equal(state.services.find(x=>x.id===result.body.record.id).endDate,'2027-09-24');
 assert.equal((await f.call('service-create',{quoteId:q.body.record.id,service:{name:'Duplicado'},positions:[]})).status,409);
});
test('a cloned client tariff raises selling prices but preserves worker rates',async()=>{
 const f=await setup();
 const copy=await f.call('tariff-schedule-create',{name:'Festival 15',source:'Tarifa estándar 2026',increasePercent:15,applyTo:'client'});
 assert.equal(copy.status,200,JSON.stringify(copy.body));
 const rate=copy.body.records.find(x=>x.name.toUpperCase()==='CREW HEAD · COORDINADOR DE PERSONAL');
 assert.equal(rate.workerRate,14.4);
 assert.equal(rate.clientRate,33.12);
 assert.equal(rate.schedule,'Festival 15');
});

test('worker coordinating a block sees its location and cannot clock outside that venue',async()=>{
 const f=await setup();
 const workerAccount=await f.call('user',{record:{username:'coordinator-block',name:'Coordinador bloque',role:'worker',workerId:f.worker.id,password:'coordinate-block-password-strong'}});
 assert.equal(workerAccount.status,200);
 const place=await f.call('service-place-save',{record:{serviceId:f.service.id,name:'Escenario Norte',address:'Barcelona',lat:41.387,lng:2.17,radiusMeters:500}});
 assert.equal(place.status,200);
 const block=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'SHOW CALL',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',placeId:place.body.record.id,coordinatorId:workerAccount.body.record.id},categories:[{categoryId:'HAND B',quantity:1}]});
 assert.equal(block.status,200,JSON.stringify(block.body));
 const slot=block.body.positions[0];
 const assigned=await f.save('assignments',{serviceId:f.service.id,orderLineId:slot.id,categoryId:'HAND B',workerId:f.worker.id,date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',costRate:9.3,chargeRate:18.6});
 assert.equal(assigned.placeId,place.body.record.id);
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'coordinator-block',password:'coordinate-block-password-strong'})}));
 assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const stateReq=await api(new Request('https://nova.test/api/office/state',{headers:{cookie}}));
 const state=await stateReq.json();
 assert.ok(state.coordinatorServiceIds.includes(f.service.id));
 assert.ok(state.servicePlaces.some(p=>p.id===place.body.record.id));
 const attempt=async(latitude,longitude)=>{
  const r=await api(new Request('https://nova.test/api/office/clock',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json',cookie},body:JSON.stringify({id:assigned.id,revision:assigned.revision,action:'in',latitude,longitude})}));
  return r.status;
 };
 assert.equal(await attempt(42,2.17),403);
 assert.equal(await attempt(41.387,2.17),200);
});

test('different workers coordinate independent day/type blocks without office privileges or cross-shift QR access',async()=>{
 const f=await setup();
 const worker1=await f.save('workers',{name:'Coordinador LOAD IN',specialty:'HAND',createAccess:false,costRate:12});
 const worker2=await f.save('workers',{name:'Coordinador SHOW CALL',specialty:'HAND',createAccess:false,costRate:12});
 const user1=(await f.call('user',{record:{username:'loadin-coord',name:'Coord A',role:'worker',workerId:worker1.id,password:'long-pass-coord-a'}})).body.record;
 const user2=(await f.call('user',{record:{username:'showcall-coord',name:'Coord B',role:'worker',workerId:worker2.id,password:'long-pass-coord-b'}})).body.record;
 const a=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'LOAD IN',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'10:00',coordinatorId:user1.id},categories:[{categoryId:'HAND B',quantity:1}]});
 const b=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'SHOW CALL',date:'2027-02-01',endDate:'2027-02-01',start:'11:00',end:'12:00',coordinatorId:user2.id},categories:[{categoryId:'HAND B',quantity:1}]});
 assert.equal(a.status,200,JSON.stringify(a.body));
 assert.equal(b.status,200,JSON.stringify(b.body));
 const slot1=a.body.positions[0],slot2=b.body.positions[0];
 const turn1=await f.save('assignments',{serviceId:f.service.id,orderLineId:slot1.id,categoryId:'HAND B',workerId:f.worker.id,date:'2027-02-01',start:'09:00',endDate:'2027-02-01',end:'10:00',costRate:9.3,chargeRate:18.6});
 const turn2=await f.save('assignments',{serviceId:f.service.id,orderLineId:slot2.id,categoryId:'HAND B',workerId:f.worker.id,date:'2027-02-01',start:'11:00',endDate:'2027-02-01',end:'12:00',costRate:9.3,chargeRate:18.6});
 assert.equal(turn1.orderLineId,slot1.id);
 const employee=(await f.call('user',{record:{username:'hand-for-blocks',name:'Hand',role:'worker',workerId:f.worker.id,password:'long-pass-hand-worker'}})).body.record;
 const api=createOfficeApi(f.db,{});
 const login=async(username,password)=>{
  const res=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username,password})}));
  assert.equal(res.status,200);return res.headers.get('set-cookie').split(';')[0];
 };
 const cookie1=await login('loadin-coord','long-pass-coord-a'),cookie2=await login('showcall-coord','long-pass-coord-b'),handCookie=await login('hand-for-blocks','long-pass-hand-worker');
 const call=async(op,input,cookie)=>{
  const response=await api(new Request('https://nova.test/api/office/'+op,{method:input?'POST':'GET',headers:{cookie,...(input?{origin:'https://nova.test','content-type':'application/json'}:{})},body:input?JSON.stringify(input):undefined}));
  return {status:response.status,body:await response.json()};
 };
 const state1=(await call('state',null,cookie1)).body,state2=(await call('state',null,cookie2)).body;
 assert.deepEqual(state1.coordinatorRoster.map(x=>x.id),[turn1.id]);
 assert.deepEqual(state2.coordinatorRoster.map(x=>x.id),[turn2.id]);
 assert.equal((await call('coordinator-control',{id:turn2.id,revision:turn2.revision,field:'contacted',value:true},cookie1)).status,403);
 assert.equal((await call('coordinator-control',{id:turn1.id,revision:turn1.revision,field:'contacted',value:true},cookie1)).status,200);
 const qr=await call('qr-issue',{id:turn2.id},handCookie);assert.equal(qr.status,200);
 assert.equal((await call('qr-redeem',{token:qr.body.token},cookie1)).status,403);
 assert.equal((await f.call('qr-redeem',{token:qr.body.token})).status,403);
 assert.equal((await call('qr-redeem',{token:qr.body.token},cookie2)).status,200);
});

test('daily and weekly availability retain multiple non-contiguous hourly selections',async()=>{
 const f=await setup();
 await f.call('user',{record:{username:'hours-worker',name:'Horario',role:'worker',workerId:f.worker.id,password:'hours-worker-secret-2026'}});
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'hours-worker',password:'hours-worker-secret-2026'})}));
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 async function call(op,data){
  const r=await api(new Request('https://nova.test/api/office/'+op,{method:data?'POST':'GET',headers:{cookie,...(data?{origin:'https://nova.test','content-type':'application/json'}:{})},body:data?JSON.stringify(data):undefined}));
  return {status:r.status,body:await r.json()};
 }
 const weekly=await call('availability-weekly',{days:{mon:{slots:[8,9,13,18]},sat:{slots:[1,2]},sun:{slots:[21,22,23]}}});
 assert.equal(weekly.status,200,JSON.stringify(weekly.body));
 const single=await call('availability',{date:'2027-02-01',status:'available',slots:[7,8,12,18,19]});
 assert.equal(single.status,200,JSON.stringify(single.body));
 const state=(await call('state')).body;
 assert.deepEqual(state.weeklyAvailability.days.mon.slots,[8,9,13,18]);
 assert.deepEqual(state.weeklyAvailability.days.sun.slots,[21,22,23]);
 assert.equal(state.weeklyAvailability.days.tue.available,false);
 assert.deepEqual(state.availability.find(a=>a.date==='2027-02-01').slots,[7,8,12,18,19]);
 assert.equal((await call('availability',{date:'2027-02-02',status:'available',slots:[-1,25]})).status,400);
});
test('Crew Head delegation is bounded to assigned service block and never grants office access',async()=>{
 const f=await setup();
 const lead=await f.save('workers',{name:'Crew Head',specialty:'CREW HEAD',costRate:14.4,createAccess:false});
 const helper=await f.save('workers',{name:'Coordinador normal',specialty:'HAND B',costRate:9.3,createAccess:false});
 const outsider=await f.save('workers',{name:'Ajeno al bloque',specialty:'HAND B',costRate:9.3,createAccess:false});
 const make=async(username,workerId)=>{
  const r=await f.call('user',{record:{username,name:username,role:'worker',workerId,password:'worker-secret-'+username}});
  assert.equal(r.status,200,JSON.stringify(r.body));return r.body.record;
 };
 const leadAccount=await make('lead-operator',lead.id),helperAccount=await make('helper-operator',helper.id),outsideAccount=await make('outside-operator',outsider.id);
 const block=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'LOAD IN',date:'2027-02-01',endDate:'2027-02-01',start:'09:00',end:'12:00',team:'Principal'},categories:[{categoryId:'HAND B',quantity:1}]});
 assert.equal(block.status,200,JSON.stringify(block.body));
 const slot=block.body.positions[0];
 const turn=await f.save('assignments',{serviceId:f.service.id,orderLineId:slot.id,categoryId:'HAND B',workerId:helper.id,date:'2027-02-01',start:'09:00',endDate:'2027-02-01',end:'12:00',costRate:9.3,chargeRate:18.6});
 await f.save('assignments',{serviceId:f.service.id,workerId:lead.id,categoryId:'CREW HEAD',date:'2027-02-01',endDate:'2027-02-01',start:'06:00',end:'07:00',costRate:14.4,chargeRate:28.8});
 const grant=await f.call('service-block-operator-save',{record:{blockId:block.body.record.id,userId:leadAccount.id,kind:'crew_head'}});
 assert.equal(grant.status,200,JSON.stringify(grant.body));
 const api=createOfficeApi(f.db,{});
 const login=async(username)=>{
  const response=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username,password:'worker-secret-'+username})}));
  assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0];
 };
 const lc=await login('lead-operator'),hc=await login('helper-operator');
 const call=async(op,data,cookie)=>{
  const r=await api(new Request('https://nova.test/api/office/'+op,{method:data?'POST':'GET',headers:{cookie,...(data?{origin:'https://nova.test','content-type':'application/json'}:{})},body:data?JSON.stringify(data):undefined}));
  return {status:r.status,body:await r.json()};
 };
 const initial=(await call('state',null,lc)).body;
 assert.equal(initial.user.role,'worker');
 assert.equal(initial.coordinatorBlocks.find(b=>b.id===block.body.record.id).lead,true);
 assert.ok(initial.coordinatorRoster.some(x=>x.id===turn.id));
 assert.equal(initial.clients,undefined);
 assert.equal(initial.coordinatorRoster[0].costRate,undefined);
 assert.equal((await call('service-block-operator-save',{record:{blockId:block.body.record.id,userId:outsideAccount.id,kind:'coordinator'}},lc)).status,403);
 assert.equal((await call('service-block-operator-save',{record:{blockId:block.body.record.id,userId:helperAccount.id,kind:'crew_head'}},lc)).status,200);
 const helperState=(await call('state',null,hc)).body;
 assert.equal(helperState.coordinatorBlocks.find(b=>b.id===block.body.record.id).lead,false);
 assert.equal(helperState.coordinatorRoster.length,1);
 // The Crew Head adjusts schedules but cannot rename blocks; a normal coordinator only sees.
 assert.equal((await call('service-block-lead-update',{id:block.body.record.id,revision:block.body.record.revision,serviceType:'SHOW CALL',team:'Escenario B'},lc)).status,403);
 assert.equal((await call('coordinator-control',{id:turn.id,revision:turn.revision,field:'vestColor',value:'Naranja'},hc)).status,403);
 const control=await call('coordinator-control',{id:turn.id,revision:turn.revision,field:'vestColor',value:'Naranja'},lc);
 assert.equal(control.status,200,JSON.stringify(control.body));
 assert.equal((await call('coordinator-shift',{id:turn.id,revision:control.body.record.revision,date:'2027-02-01',endDate:'2027-02-01',start:'07:00',end:'12:00'},hc)).status,403);
 const shifted=await call('coordinator-shift',{id:turn.id,revision:control.body.record.revision,date:'2027-02-01',endDate:'2027-02-01',start:'08:30',end:'13:00'},lc);
 assert.equal(shifted.status,200,JSON.stringify(shifted.body));
 assert.equal((await call('coordinator-shift',{id:turn.id,revision:shifted.body.record.revision,date:'2027-02-03',endDate:'2027-02-03',start:'08:30',end:'13:00'},lc)).status,403);
 const incident=await call('incident-report',{serviceId:f.service.id,workerId:outsider.id,description:'Incorrecto'},lc);
 assert.equal(incident.status,403);
 const operatorRemove=await call('service-block-operator-remove',{id:grant.body.record.id,revision:grant.body.record.revision},hc);
 assert.equal(operatorRemove.status,403);
});

test('Crew Control team planning and bulk operations are isolated to assigned blocks',async()=>{
 const f=await setup();
 const coordinatorWorker=await f.save('workers',{name:'Coordinador',specialty:'HAND B',costRate:9.3,createAccess:false});
 const outsideWorker=await f.save('workers',{name:'Otro coordinador',specialty:'HAND B',costRate:9.3,createAccess:false});
 const account1=(await f.call('user',{record:{username:'crew-control-1',name:'Operador 1',role:'worker',workerId:coordinatorWorker.id,password:'test-crew-control-1'}})).body.record;
 const account2=(await f.call('user',{record:{username:'crew-control-2',name:'Operador 2',role:'worker',workerId:outsideWorker.id,password:'test-crew-control-2'}})).body.record;
 await f.save('services',{...f.service,endDate:'2027-02-02'});
 const first=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'LOAD IN',date:'2027-02-01',endDate:'2027-02-01',start:'08:00',end:'11:00'},categories:[{categoryId:'HAND B',quantity:1}]});
 const second=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'SHOW CALL',date:'2027-02-02',endDate:'2027-02-02',start:'12:00',end:'15:00',coordinatorId:account2.id},categories:[{categoryId:'HAND B',quantity:1}]});
 assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(second.status,200,JSON.stringify(second.body));
 assert.equal((await f.call('service-block-operator-save',{record:{blockId:first.body.record.id,userId:account1.id,kind:'crew_head'}})).status,200);
 const ch1=await f.save('assignments',{serviceId:f.service.id,workerId:coordinatorWorker.id,categoryId:'CREW HEAD',date:'2027-02-01',endDate:'2027-02-01',start:'06:00',end:'07:00',costRate:14.4,chargeRate:28.8});
 const t1=await f.save('assignments',{serviceId:f.service.id,orderLineId:first.body.positions[0].id,workerId:f.worker.id,categoryId:'HAND B'});
 const w2=await f.save('workers',{name:'Otro HAND',specialty:'HAND B',costRate:9.3,createAccess:false});
 const t2=await f.save('assignments',{serviceId:f.service.id,orderLineId:second.body.positions[0].id,workerId:w2.id,categoryId:'HAND B',date:'2027-02-02',endDate:'2027-02-02',start:'12:00',end:'15:00'});
 const api=createOfficeApi(f.db,{});
 const login=async(username,password)=>{const response=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username,password})}));assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0]};
 const cookie1=await login('crew-control-1','test-crew-control-1');
 const call=async(op,data)=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:data?'POST':'GET',headers:{cookie:cookie1,...(data?{origin:'https://nova.test','content-type':'application/json'}:{})},body:data?JSON.stringify(data):undefined}));return {status:r.status,body:await r.json()}};
 const team=await call('crew-team-save',{record:{blockId:first.body.record.id,name:'Principal',capacity:4,vestColor:'Naranja'}});
 assert.equal(team.status,200,JSON.stringify(team.body));
 const data=(await call('state')).body;
 assert.equal(data.crewTeams.length,1);assert.equal(data.crewTeams[0].name,'Principal');
 assert.deepEqual(data.coordinatorRoster.map(x=>x.id).filter(id=>id!==ch1.id),[t1.id]);
 const batch=await call('crew-bulk-control',{field:'team',value:'Principal',items:[{id:t1.id,revision:t1.revision}]});
 assert.equal(batch.status,200,JSON.stringify(batch.body));assert.equal(batch.body.records[0].team,'Principal');
 assert.equal((await call('crew-bulk-control',{field:'team',value:'Secundario',items:[{id:t1.id,revision:batch.body.records[0].revision},{id:t2.id,revision:t2.revision}]})).status,403);
 assert.equal((await call('crew-team-delete',{id:team.body.record.id,revision:team.body.record.revision})).status,409);
 assert.equal((await call('crew-team-save',{record:{blockId:second.body.record.id,name:'Intruso',capacity:1}})).status,403);
 assert.deepEqual(data.crewHeadDays,[{serviceId:f.service.id,date:'2027-02-01'}]);
 // The coordinator of the second day's block only sees, never edits through Crew Control.
 const cookie2=await login('crew-control-2','test-crew-control-2');
 const call2=async(op,data)=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:data?'POST':'GET',headers:{cookie:cookie2,...(data?{origin:'https://nova.test','content-type':'application/json'}:{})},body:data?JSON.stringify(data):undefined}));return {status:r.status,body:await r.json()}};
 const coordState=(await call2('state')).body;
 assert.deepEqual(coordState.coordinatorRoster.map(x=>x.id),[t2.id]);
 assert.equal(coordState.crewHeadDays.length,0);
 assert.equal((await call2('crew-team-save',{record:{blockId:second.body.record.id,name:'Propio',capacity:1}})).status,403);
 assert.equal((await call2('crew-bulk-control',{field:'team',value:'X',items:[{id:t2.id,revision:t2.revision}]})).status,403);
 const state=(await f.call('state')).body;assert.equal(state.assignments.find(x=>x.id===t1.id).team,'Principal');assert.equal(state.assignments.find(x=>x.id===t2.id).team||'', '');
});
test('manual Crew Control attendance requires assigned coordinator and logs corrections',async()=>{
 const f=await setup();
 const w=await f.save('workers',{name:'Coordinador turno',specialty:'HAND B',costRate:9.3,createAccess:false});
 const user=(await f.call('user',{record:{username:'crew-attendance',name:'Operador',role:'worker',workerId:w.id,password:'test-crew-attendance'}})).body.record;
 const block=await f.call('service-block-save',{record:{serviceId:f.service.id,serviceType:'SHOW CALL',date:'2027-02-01',endDate:'2027-02-01',start:'08:00',end:'12:00'},categories:[{categoryId:'HAND B',quantity:1}]});
 assert.equal((await f.call('service-block-operator-save',{record:{blockId:block.body.record.id,userId:user.id,kind:'crew_head'}})).status,200);
 await f.save('assignments',{serviceId:f.service.id,workerId:w.id,categoryId:'CREW HEAD',date:'2027-02-01',endDate:'2027-02-01',start:'06:00',end:'07:00',costRate:14.4,chargeRate:28.8});
 assert.equal(block.status,200);const a=await f.save('assignments',{serviceId:f.service.id,workerId:f.worker.id,orderLineId:block.body.positions[0].id,categoryId:'HAND B'});
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'crew-attendance',password:'test-crew-attendance'})}));
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const action=async(event,revision,reason='Fallo QR')=>{const response=await api(new Request('https://nova.test/api/office/crew-attendance',{method:'POST',headers:{cookie,origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({id:a.id,revision,event,reason})}));return {status:response.status,body:await response.json()}};
 assert.equal((await action('in',a.revision,'')).status,400);
 const checked=await action('in',a.revision);assert.equal(checked.status,200,JSON.stringify(checked.body));assert.ok(checked.body.record.checkIn);
 const checkedOut=await action('out',checked.body.record.revision);assert.equal(checkedOut.status,200);
 assert.equal((await action('out',checkedOut.body.record.revision)).status,409);
 const undone=await action('undo-out',checkedOut.body.record.revision);assert.equal(undone.status,200);
 const audits=await f.db.list({prefix:'office/crewAttendanceAudit/'});assert.equal(audits.size,3);
});

test('v138 · short-lived file link opens a document without the session cookie (Android app)',async()=>{
 const f=await setup();
 assert.equal((await f.call('user',{record:{username:'link-doc',name:'Worker',role:'worker',workerId:f.worker.id,password:'long-worker-pass-2026'}})).status,200);
 const api=createOfficeApi(f.db,{});
 const login=await api(new Request('https://nova.test/api/office/login',{method:'POST',headers:{origin:'https://nova.test','content-type':'application/json'},body:JSON.stringify({username:'link-doc',password:'long-worker-pass-2026'})}));
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const post=(op,body)=>api(new Request('https://nova.test/api/office/'+op,{method:'POST',headers:{origin:'https://nova.test',cookie,'content-type':'application/json'},body:JSON.stringify(body)}));
 const up=await (await post('employee-document-upload',{name:'x.pdf',type:'training',content:btoa('%PDF-1.4\nhola')})).json();
 const id=up.record.id;
 assert.equal((await post('file-link',{target:'contracts?id=1'})).status,400);
 const l=await (await post('file-link',{target:'document?id='+id+'&view=1'})).json();
 assert.match(l.url,/\/api\/office\/file\?k=[a-f0-9]{64}$/);
 const r=await api(new Request(l.url));
 assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/pdf');
 assert.equal((await api(new Request('https://nova.test/api/office/file?k='+'0'.repeat(64)))).status,410);
});
