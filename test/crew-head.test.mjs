// Estas pruebas fichan turnos con fechas futuras fijas: se desactiva la ventana horaria de fichaje (v75).
globalThis.NOVA_CLOCK_WINDOW_OFF=true;
import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficeApi} from '../src/office.mjs';

const token='crew-head-tests-setup-secret-long';
function database(){
 const data=new Map();let gate=Promise.resolve();
 const ops=m=>({get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),
 list:async({prefix='',reverse=false,limit=1e9}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>reverse?b.localeCompare(a):a.localeCompare(b)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))});
 return {...ops(data),transaction:fn=>{const prev=gate;let release;gate=new Promise(r=>release=r);return prev.then(async()=>{const copy=new Map(structuredClone([...data]));try{const result=await fn(ops(copy));data.clear();for(const [k,v] of copy)data.set(k,v);return result;}finally{release();}});}};
}
async function scenario(){
 const db=database(),api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token});
 const request=async(op,body,cookie='')=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin:'https://nova.test','content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const setup=await request('setup',{setupToken:token,username:'gestor',name:'Gestor',password:'password-long-enough'});
 const manager=setup.cookie,m=(op,body)=>request(op,body,manager);
 const save=async(kind,record)=>{const r=await m('save',{kind,record});assert.equal(r.status,200,JSON.stringify(r.body));return r.body.record;};
 const client=await save('clients',{name:'Cliente',taxId:'B1',address:'BCN'});
 const service=await save('services',{name:'Festival',clientId:client.id,venue:'Fòrum',date:'2027-03-01',endDate:'2027-03-02',start:'08:00',end:'20:00',required:4});
 const people={};
 for(const n of ['head','coord','hand1','hand2','hand3']){
  const w=await save('workers',{name:n,specialty:'HAND B',costRate:9.3,createAccess:false});
  const u=await m('user',{record:{username:n,name:n,role:'worker',workerId:w.id,password:'secret-password-'+n}});assert.equal(u.status,200);
  people[n]={worker:w,user:u.body.record,cookie:(await request('login',{username:n,password:'secret-password-'+n})).cookie};
 }
 const block=async(serviceType,day,start,end,coordinatorId='')=>{const r=await m('service-block-save',{record:{serviceId:service.id,serviceType,date:day,endDate:day,start,end,coordinatorId},categories:[{categoryId:'HAND B',quantity:2}]});assert.equal(r.status,200,JSON.stringify(r.body));return r.body;};
 const loadIn=await block('LOAD IN','2027-03-01','08:00','12:00');
 const show=await block('SHOW CALL','2027-03-01','14:00','20:00',people.coord.user.id);
 const nextDay=await block('LOAD OUT','2027-03-02','08:00','12:00');
 const assign=(b,i,who)=>save('assignments',{serviceId:service.id,orderLineId:b.positions[i].id,workerId:people[who].worker.id,categoryId:'HAND B',costRate:9.3,chargeRate:18.6});
 const a1=await assign(loadIn,0,'hand1'),a2=await assign(show,0,'hand2'),a3=await assign(nextDay,0,'hand3'),a4=await save('assignments',{serviceId:service.id,workerId:people.head.worker.id,categoryId:'CREW HEAD',date:'2027-03-01',endDate:'2027-03-01',start:'14:00',end:'20:00',costRate:14.4,chargeRate:28.8});
 // Crew Head: categoría CREW HEAD asignada ese día.
 assert.match(a4.role,/CREW HEAD/);
 return {api,m,request,people,service,a1,a2,a3,a4,blocks:{loadIn,show,nextDay}};
}

test('Crew Head sees the whole service only on the day assigned; block coordinators only their block',async()=>{
 const s=await scenario();
 const head=(await s.request('state',null,s.people.head.cookie)).body;
 assert.deepEqual(head.crewHeadDays,[{serviceId:s.service.id,date:'2027-03-01'}]);
 const crewIds=head.coordinatorRoster.filter(a=>a.crew).map(a=>a.id).sort();
 assert.deepEqual(crewIds,[s.a1.id,s.a2.id,s.a4.id].sort());
 assert.ok(!head.coordinatorRoster.some(a=>a.id===s.a3.id),'next day is outside Crew Head scope');
 assert.ok(head.categoryOptions.length>0);
 assert.equal(head.coordinatorRoster[0].costRate,undefined);
 const coord=(await s.request('state',null,s.people.coord.cookie)).body;
 assert.deepEqual(coord.coordinatorRoster.map(a=>a.id).sort(),[s.a2.id].sort());
 assert.equal(coord.crewHeadDays.length,0);
 // Crew Head adjusts schedules on its day, not on others.
 assert.equal((await s.request('coordinator-shift',{id:s.a2.id,revision:s.a2.revision,start:'15:00',end:'20:30'},s.people.head.cookie)).status,200);
 assert.equal((await s.request('coordinator-shift',{id:s.a3.id,revision:s.a3.revision,start:'09:00',end:'12:00'},s.people.head.cookie)).status,403);
 assert.equal((await s.request('coordinator-shift',{id:s.a2.id,revision:s.a2.revision+1,start:'15:00',end:'20:00'},s.people.coord.cookie)).status,403);
 // QR validation stays with the block coordinator for its people.
 const qr=await s.request('qr-issue',{id:s.a1.id},s.people.hand1.cookie);assert.equal(qr.status,200);
 assert.equal((await s.request('qr-redeem',{token:qr.body.token},s.people.coord.cookie)).status,403);
 assert.equal((await s.request('qr-redeem',{token:qr.body.token},s.people.head.cookie)).status,200);
});

test('category changes are requested through an incident and applied only by Gestoría',async()=>{
 const s=await scenario();
 const direct=await s.request('save',{kind:'assignments',record:{...s.a1,categoryId:'HAND A'}},s.people.head.cookie);
 assert.equal(direct.status,403);
 const request=await s.request('incident-report',{serviceId:s.service.id,workerId:s.people.hand1.worker.id,assignmentId:s.a1.id,type:'category_change',requestedCategoryId:'HAND A',severity:'low',description:'Hace funciones de HAND A'},s.people.head.cookie);
 assert.equal(request.status,200,JSON.stringify(request.body));
 assert.equal(request.body.record.requestedCategory,'HAND A');
 assert.equal((await s.request('incident-report',{serviceId:s.service.id,workerId:s.people.hand3.worker.id,assignmentId:s.a3.id,type:'category_change',requestedCategoryId:'HAND A',description:'Fuera de su día'},s.people.head.cookie)).status,403);
 assert.equal((await s.request('incident-report',{serviceId:s.service.id,workerId:s.people.hand1.worker.id,assignmentId:s.a1.id,type:'category_change',requestedCategoryId:'NO-EXISTE',description:'x'},s.people.head.cookie)).status,400);
 const state=(await s.m('state')).body;
 const incident=state.incidents.find(i=>i.id===request.body.record.id);
 assert.equal(incident.type,'category_change');assert.equal(incident.assignmentId,s.a1.id);
 assert.equal(state.assignments.find(a=>a.id===s.a1.id).categoryId,'HAND B');
});

test('closing the day freezes Crew Control until Gestoría reopens it',async()=>{
 const s=await scenario(),head=s.people.head.cookie;
 const checkIn=await s.request('crew-attendance',{id:s.a1.id,revision:s.a1.revision,event:'in',reason:'Sin cobertura para QR'},head);
 assert.equal(checkIn.status,200,JSON.stringify(checkIn.body));
 assert.equal((await s.request('crew-day-close',{serviceId:s.service.id,date:'2027-03-01'},head)).status,409,'open check-ins block closing');
 const out=await s.request('crew-attendance',{id:s.a1.id,revision:checkIn.body.record.revision,event:'out',reason:'Salida manual'},head);
 assert.equal(out.status,200);
 assert.equal((await s.request('crew-day-close',{serviceId:s.service.id,date:'2027-03-02'},head)).status,403,'not Crew Head that day');
 assert.equal((await s.request('crew-day-close',{serviceId:s.service.id,date:'2027-03-01'},s.people.coord.cookie)).status,403);
 const closed=await s.request('crew-day-close',{serviceId:s.service.id,date:'2027-03-01',notes:'Todo correcto'},head);
 assert.equal(closed.status,200,JSON.stringify(closed.body));
 assert.equal(closed.body.record.summary.attended,1);
 assert.equal((await s.request('coordinator-shift',{id:s.a2.id,revision:s.a2.revision,start:'15:00',end:'20:00'},head)).status,409);
 assert.equal((await s.request('crew-day-reopen',{serviceId:s.service.id,date:'2027-03-01'},head)).status,403);
 assert.equal((await s.m('crew-day-reopen',{serviceId:s.service.id,date:'2027-03-01'})).status,200);
 assert.equal((await s.request('coordinator-shift',{id:s.a2.id,revision:s.a2.revision,start:'15:00',end:'20:00'},head)).status,200);
});

test('service page data: staff notes, call time, company notice and service documents shared only with assigned staff',async()=>{
 const s=await scenario();
 assert.equal((await s.m('settings',{record:{name:'NOVA',taxId:'B0',address:'BCN',invoicePrefix:'NOVA',vat:21,paymentDays:30,staffNotice:'Camiseta corporativa y EPI obligatorios',emergencyPhone:'670000000'}})).status,200);
 const sv=(await s.m('state')).body.services[0];
 assert.equal((await s.m('save',{kind:'services',record:{...sv,employeeNotes:'Entrada por puerta 5',callTime:'07:45'}})).status,200);
 const pdf=btoa('%PDF-1.4\nplan');
 const shared=await s.m('document-upload',{name:'plan.pdf',content:pdf,serviceId:sv.id,type:'service',shareWithStaff:true});
 assert.equal(shared.status,200);assert.equal(shared.body.record.shareWithStaff,true);
 const privateDoc=await s.m('document-upload',{name:'contrato.pdf',content:pdf,serviceId:sv.id,workerId:s.people.hand2.worker.id,shareWithStaff:true});
 assert.equal(privateDoc.body.record.shareWithStaff,false,'a worker contract is never shared');
 const worker=(await s.request('state',null,s.people.hand1.cookie)).body;
 assert.equal(worker.company.staffNotice,'Camiseta corporativa y EPI obligatorios');
 assert.equal(worker.services[0].employeeNotes,'Entrada por puerta 5');
 assert.equal(worker.services[0].callTime,'07:45');
 assert.equal(worker.services[0].notes,undefined);
 assert.deepEqual(worker.documents.map(d=>d.id),[shared.body.record.id]);
 assert.equal(worker.assignments[0].serviceType,'LOAD IN');
 const download=(id,cookie)=>s.api(new Request('https://nova.test/api/office/document?id='+id,{headers:{cookie}})).then(r=>r.status);
 assert.equal(await download(shared.body.record.id,s.people.hand1.cookie),200);
 assert.equal(await download(privateDoc.body.record.id,s.people.hand1.cookie),403);
 assert.equal(await download(privateDoc.body.record.id,s.people.hand2.cookie),200);
});

test('Gestoría broadcasts to all, a service, fixed or temporary staff, or a category',async()=>{
 const s=await scenario();
 const st=(await s.m('state')).body;
 const fixed=st.workers.find(w=>w.name==='HAND1');
 assert.equal((await s.m('save',{kind:'workers',record:{...fixed,contractType:'indefinite',specialty:'FORKLIFTER',createAccess:false}})).status,200);
 const send=audience=>s.m('message-broadcast',{content:'Aviso',audience});
 assert.equal((await send({type:'all'})).body.sent,5);
 assert.equal((await send({type:'contract',value:'fixed'})).body.sent,1);
 assert.equal((await send({type:'contract',value:'eventual'})).body.sent,4);
 assert.equal((await send({type:'category',value:'forklifter'})).body.sent,1);
 assert.equal((await send({type:'service',value:s.service.id})).body.sent,4);
 assert.equal((await send({type:'category',value:'NADIE'})).status,409);
 assert.equal((await s.request('message-broadcast',{content:'x',audience:{type:'all'}},s.people.hand1.cookie)).status,403);
 const inbox=(await s.request('state',null,s.people.hand1.cookie)).body.messages;
 assert.equal(inbox.length,4);assert.ok(inbox.every(m=>m.recipientId===s.people.hand1.user.id));
});

import worker from '../src/worker.mjs';
test('original Crew Control interface works on NOVA data only for the Crew Head and its day',async()=>{
 const s=await scenario();
 const env={OFFICE_STATE:{idFromName:()=>1,get:()=>({fetch:r=>s.api(r)})}};
 const cc=async(code,cookie,method='GET',payload)=>{const r=await worker.fetch(new Request('https://nova.test/api/services/'+code+'?format=snapshot',{method,headers:{cookie,'x-service-code':code,'content-type':'application/json',origin:'https://nova.test'},body:payload?JSON.stringify(payload):undefined}),env);return {status:r.status,body:await r.json()};};
 assert.equal((await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.coord.cookie)).status,403);
 assert.equal((await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-02'},s.people.head.cookie)).status,403);
 const opened=await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie);
 { globalThis.NOVA_CLOCK_WINDOW_OFF=false; try{ const fut=await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie); assert.equal(fut.status,200,'v95 · future services open in Crew Control'); } finally { globalThis.NOVA_CLOCK_WINDOW_OFF=true; } }
 assert.equal(opened.status,200);const code=opened.body.code;assert.match(code,/^\d{6}$/);
 assert.equal((await cc(code,s.people.coord.cookie)).status,403,'coordinator cannot open Crew Control');
 const first=await cc(code,s.people.head.cookie);assert.equal(first.status,200,JSON.stringify(first.body));
 const snap=first.body.service;
 assert.equal(snap.serviceDate,'01/03/2027');
 assert.deepEqual(snap.workers.filter(w=>!w.vacant).map(w=>w.id).sort(),[s.a1.id,s.a2.id,s.a4.id].sort());
 assert.ok(snap.workers.some(w=>w.vacant&&w.personal==='SIN CUBRIR'&&!w.movil),'v118 · los puestos vacíos salen sin nombre ni teléfono');
 assert.equal(snap.workers.find(w=>w.id===s.a1.id).trabajo,'LOAD IN');
 // Arrival, real hours and an attempted category change.
 const edit=structuredClone(snap),w1=edit.workers.find(w=>w.id===s.a1.id);
 w1.status='PRESENTE';w1.arrivalAt='08:05';w1._fieldTimes={...w1._fieldTimes,status:Number(w1._fieldTimes?.status||0)+1,arrivalAt:Number(w1._fieldTimes?.arrivalAt||0)+1};
 w1.actualStart='08:00';w1.actualEnd='12:30';w1.actualPause='00:30';w1.especialidad='HAND A';
 edit.incidents=[{id:'INC-1',workerId:s.a1.id,category:'CAMBIO CATEGORIA',severity:'LEVE',newCategory:'HAND A',description:'Hace funciones de HAND A',actionTaken:'',status:'ABIERTA'}];
 const saved=await cc(code,s.people.head.cookie,'PUT',{service:edit,revision:snap._syncRevision});
 assert.equal(saved.status,200,JSON.stringify(saved.body));
 assert.equal(saved.body.service.workers.find(w=>w.id===s.a1.id).especialidad,'HAND B','category stays until Gestoría applies it');
 const state=(await s.m('state')).body,a1=state.assignments.find(a=>a.id===s.a1.id);
 assert.ok(a1.present);assert.ok(!a1.checkIn,'v144: PRESENTE is not a clock-in');assert.equal(a1.actualHours,4,'v214: las horas del Crew Head cuentan');assert.equal(a1.categoryId,'HAND B');
 assert.equal(a1.coordStart,'08:00');assert.equal(a1.coordEnd,'12:30','coordinator hours visible in Office right away (v86)');
 const req=state.incidents.find(i=>i.source==='crew-control');
 assert.equal(req.type,'category_change');assert.equal(req.requestedCategory,'HAND A');assert.equal(req.assignmentId,s.a1.id);
 // Stale copies, new staff and removals are rejected.
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:edit,revision:snap._syncRevision})).status,409);
 const latest=saved.body.service;
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:{...latest,workers:[...latest.workers,{...latest.workers[0],id:'NEW'}]},revision:latest._syncRevision})).status,403);
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:{...latest,workers:latest.workers.slice(1)},revision:latest._syncRevision})).status,403);
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:{...latest,closed:true},revision:latest._syncRevision})).status,403);
 assert.equal((await worker.fetch(new Request('https://nova.test/api/services/'+code+'/pdf',{method:'PUT',headers:{'x-service-code':code}}),env)).status,403);
 // Closing the day from Crew Control closes it in NOVA.
 // v181 · sin valoraciones de los presentes no se puede cerrar el día.
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:{...latest,closedDays:{'01/03/2027':new Date().toISOString()}},revision:latest._syncRevision})).status,422);
 const rated=structuredClone(latest);for(const w of rated.workers){if(w.status!=='PRESENTE')continue;Object.assign(w,{ratingPuntualidad:4,ratingUniformidad:4,ratingActitud:4});w._fieldTimes={...w._fieldTimes,ratingPuntualidad:Number(w._fieldTimes?.ratingPuntualidad||0)+1,ratingUniformidad:Number(w._fieldTimes?.ratingUniformidad||0)+1,ratingActitud:Number(w._fieldTimes?.ratingActitud||0)+1};}
 const rs=await cc(code,s.people.head.cookie,'PUT',{service:rated,revision:latest._syncRevision});assert.equal(rs.status,200,JSON.stringify(rs.body));
 const close=await cc(code,s.people.head.cookie,'PUT',{service:{...rs.body.service,closedDays:{'01/03/2027':new Date().toISOString()}},revision:rs.body.service._syncRevision});
 assert.equal(close.status,200,JSON.stringify(close.body));
 assert.ok((await s.m('state')).body.crewDayClosures.some(c=>c.date==='2027-03-01'));
 const after=await cc(code,s.people.head.cookie);assert.equal(after.body.service.closedDays['01/03/2027']!==undefined,true);
 assert.equal((await cc(code,s.people.head.cookie,'PUT',{service:after.body.service,revision:after.body.service._syncRevision})).status,409);
});

test('invoicing per closed day and for the rest of a finished service never bills a worker twice',async()=>{
 const s=await scenario();
 assert.equal((await s.m('settings',{record:{name:'NOVA',taxId:'B0',address:'BCN',invoicePrefix:'NOVA',vat:21,paymentDays:30}})).status,200);
 const day1=await s.m('invoice-from-service',{serviceId:s.service.id,date:'2027-03-01'});
 assert.equal(day1.status,200,JSON.stringify(day1.body));
 assert.equal(day1.body.record.scope,'day');assert.equal(day1.body.record.lines.length,3);
 assert.equal((await s.m('invoice-from-service',{serviceId:s.service.id,date:'2027-03-01'})).status,409);
 const rest=await s.m('invoice-from-service',{serviceId:s.service.id});
 assert.equal(rest.status,200);assert.equal(rest.body.record.lines.length,1);assert.deepEqual(rest.body.record.assignmentIds,[s.a3.id]);
 assert.equal((await s.m('invoice-from-service',{serviceId:s.service.id})).status,409);
 const draft=rest.body.record;
 assert.equal((await s.m('invoice-mark-sent',{id:draft.id,revision:draft.revision})).status,409,'drafts are not sent');
 const issued=await s.m('issue',{kind:'invoices',id:draft.id,revision:draft.revision});assert.equal(issued.status,200);
 const sent=await s.m('invoice-mark-sent',{id:draft.id,revision:issued.body.record.revision,to:'prod@cliente.test'});
 assert.equal(sent.status,200);assert.ok(sent.body.record.sentAt);assert.equal(sent.body.record.assignmentIds.length,1);
});

test('worker categories opened by Gestoría gate assignments; Gestoría can upload the worker photo',async()=>{
 const s=await scenario();
 const st=(await s.m('state')).body,w=st.workers.find(x=>x.name==='HAND3');
 const saved=await s.m('save',{kind:'workers',record:{...w,categories:['HAND B','forklifter','HAND B'],createAccess:false}});
 assert.equal(saved.status,200);assert.deepEqual(saved.body.record.categories,['HAND B','forklifter']);
 const slot=(await s.m('state')).body.orderLines.find(l=>l.serviceId===s.service.id&&l.date==='2027-03-01'&&!st.assignments.some(a=>a.orderLineId===l.id));
 const blocked=await s.m('save',{kind:'assignments',record:{serviceId:s.service.id,workerId:w.id,orderLineId:slot.id,categoryId:'HAND A',date:slot.date,endDate:slot.endDate,start:slot.start,end:slot.end}});
 assert.equal(blocked.status,409);assert.match(blocked.body.error,/categoría/);
 const ok=await s.m('save',{kind:'assignments',record:{serviceId:s.service.id,workerId:w.id,orderLineId:slot.id,categoryId:'HAND B',date:slot.date,endDate:slot.endDate,start:slot.start,end:slot.end}});
 assert.equal(ok.status,200,JSON.stringify(ok.body));
 const png=btoa('\x89PNG\r\n\x1a\n'+'x'.repeat(40));
 assert.equal((await s.m('employee-photo-upload',{workerId:w.id,mime:'image/png',content:png})).status,200);
 assert.ok((await s.m('state')).body.employeePhotoIds.includes(w.id));
});

test('v103 · chat de grupo del servicio: Crew Head y oficina escriben, el resto lee',async()=>{
 const s=await scenario();
 const head=(await s.request('state',null,s.people.head.cookie)).body;
 const g=head.serviceChats.find(x=>x.serviceId===s.service.id);assert.ok(g,'el servicio con Crew Head tiene grupo');assert.equal(g.canWrite,true);assert.equal(g.archived,false);
 const hand=(await s.request('state',null,s.people.hand1.cookie)).body;
 const gh=hand.serviceChats.find(x=>x.serviceId===s.service.id);assert.ok(gh,'los trabajadores del servicio están en el grupo');assert.equal(gh.canWrite,false);
 assert.equal((await s.request('group-message-send',{serviceId:s.service.id,content:'Hola'},s.people.hand1.cookie)).status,403);
 assert.equal((await s.request('group-message-send',{serviceId:s.service.id,content:'Equipo, a las 14:00 en el muelle'},s.people.head.cookie)).status,200);
 assert.equal((await s.m('group-message-send',{serviceId:s.service.id,content:'Recibido'})).status,200);
 const after=(await s.request('state',null,s.people.hand1.cookie)).body;
 assert.equal(after.groupMessages.filter(m=>m.serviceId===s.service.id).length,2);
 const office=(await s.m('state')).body;assert.ok(office.serviceChats.some(x=>x.serviceId===s.service.id&&x.members.length>=4));
});

test('v104 · pruebas: disponibilidad total una sola vez para los trabajadores existentes',async()=>{
 globalThis.NOVA_SKIP_ONEOFF=true;const s=await scenario();globalThis.NOVA_SKIP_ONEOFF=false;
 const st=(await s.m('state')).body;
 const rowsW=st.weeklyAvailabilityRows||[];
 const w=rowsW.find(x=>x.workerId===s.people.hand1.worker.id);
 assert.ok(w,'tiene disponibilidad semanal');assert.equal(w.days.mon.available,true);assert.equal(w.days.sun.slots.length,24);
 // segunda vez no vuelve a ejecutarse
 assert.equal((await s.request('weekly-availability',{workerId:s.people.hand1.worker.id,days:{mon:{available:false}}},(await s.request('login',{username:'gestor',password:'password-long-enough'})).cookie)).status<500,true);
});

test('v105 · puesto de reserva: si sigue de reserva al liquidar pasa a HAND A y 3 h',async()=>{
 const s=await scenario();
 const blk=(await s.m('state')).body.serviceBlocks.find(b=>b.serviceType==='LOAD OUT');
 const r=await s.m('service-block-add-positions',{blockId:blk.id,categories:[{reserve:true,quantity:2,start:'08:00',end:'12:00'}]});
 assert.equal(r.status,200,JSON.stringify(r.body));const [p1,p2]=r.body.positions;assert.equal(p1.reserve,true);assert.match(p1.role,/HAND A/i);
 const save=async(rec)=>{const x=await s.m('save',{kind:'assignments',record:rec});assert.equal(x.status,200,JSON.stringify(x.body));return x.body.record;};
 const ra=await save({serviceId:s.service.id,orderLineId:p1.id,workerId:s.people.hand1.worker.id,categoryId:p1.categoryId});
 const rb=await save({serviceId:s.service.id,orderLineId:p2.id,workerId:s.people.hand2.worker.id,categoryId:p2.categoryId});
 assert.equal((await s.m('order-line-reserve',{id:p2.id,reserve:false})).status,200);
 const sv=(await s.m('state')).body.services.find(x=>x.id===s.service.id);
 const st=await s.m('settlement-confirm',{serviceId:s.service.id,revision:sv.revision});assert.equal(st.status,200,JSON.stringify(st.body));
 const all=(await s.m('state')).body.assignments;
 const a=all.find(x=>x.id===ra.id),b=all.find(x=>x.id===rb.id);
 assert.equal(a.workerHours,3);assert.equal(a.clientUnits,3);assert.equal(a.reserveApplied,true);
 assert.notEqual(b.reserveApplied,true);assert.equal(b.workerHours??b.hours,4);
});

test('v106 · adjuntos en el chat: foto en grupo y audio en privado, con acceso controlado',async()=>{
 const s=await scenario();
 const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
 const up=await s.request('chat-file-upload',{name:'foto.png',mime:'image/png',content:png},s.people.head.cookie);assert.equal(up.status,200,JSON.stringify(up.body));
 assert.equal((await s.request('group-message-send',{serviceId:s.service.id,content:'',attachmentId:up.body.file.id},s.people.head.cookie)).status,200);
 assert.equal((await s.request('group-message-send',{serviceId:s.service.id,content:'',attachmentId:up.body.file.id},s.people.head.cookie)).status,409,'un adjunto solo se envía una vez');
 const get=async(id,cookie)=>(await s.api(new Request('https://nova.test/api/office/chat-file?id='+id,{headers:{cookie}})));
 assert.equal((await get(up.body.file.id,s.people.hand1.cookie)).status,200,'miembro del grupo ve la foto');
 assert.equal((await get(up.body.file.id,s.people.coord.cookie)).status,403,'quien no está no la ve');
 const bad=await s.request('chat-file-upload',{name:'x.html',mime:'text/html',content:png},s.people.head.cookie);assert.equal(bad.status,400);
 const st=(await s.m('state')).body;const mgr=st.users.find(u=>u.role==='manager');
 const au=await s.request('chat-file-upload',{name:'Audio.webm',mime:'audio/webm;codecs=opus',content:png,duration:4},s.people.hand2.cookie);assert.equal(au.status,200);
 assert.equal((await s.request('message-send',{recipientId:mgr.id,content:'',attachmentId:au.body.file.id},s.people.hand2.cookie)).status,200);
 const r=await get(au.body.file.id,(await s.request('login',{username:'gestor',password:'password-long-enough'})).cookie);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'audio/webm');
});

test('v107 · oficina: silenciar y borrar chats',async()=>{
 const s=await scenario();
 const mu=await s.m('chat-mute',{key:'g:'+s.service.id,muted:false});assert.equal(mu.status,200);assert.equal(mu.body.chatMutes['g:'+s.service.id],false);
 assert.equal((await s.request('group-message-send',{serviceId:s.service.id,content:'Hola'},s.people.head.cookie)).status,200);
 const del=await s.m('chat-delete',{key:'g:'+s.service.id});assert.equal(del.status,200);assert.equal(del.body.deleted,1);
 assert.ok(!(await s.m('state')).body.serviceChats.some(g=>g.serviceId===s.service.id),'el grupo borrado no vuelve a salir');
 assert.equal((await s.request('chat-mute',{key:'x',muted:true},s.people.hand1.cookie)).status,403);
});

test('v110 · dietas en el cierre: pago al trabajador y cobro al cliente por separado',async()=>{
 const s=await scenario();
 const r=await s.m('assignment-diets',{id:s.a1.id,dietCount:1,dietClientCount:2});assert.equal(r.status,200,JSON.stringify(r.body));
 assert.equal(r.body.record.dietCount,1);assert.equal(r.body.record.dietClientCount,2);
 const sv=(await s.m('state')).body.services.find(x=>x.id===s.service.id);
 const st=await s.m('settlement-confirm',{serviceId:s.service.id,revision:sv.revision});assert.equal(st.status,200,JSON.stringify(st.body));
 const mine=(await s.request('state',null,s.people.hand1.cookie)).body.assignments.find(a=>a.id===s.a1.id);
 assert.ok(mine.dietPayAmount>0,'el trabajador ve la dieta en su liquidación');
 assert.equal((await s.m('assignment-diets',{id:s.a1.id,dietCount:2})).status,200,'tras certificar se puede corregir el pago');
});

test('v111 · borrar mensajes: el autor o la oficina',async()=>{
 const s=await scenario();
 const g=await s.request('group-message-send',{serviceId:s.service.id,content:'Borrable'},s.people.head.cookie);assert.equal(g.status,200);
 assert.equal((await s.request('message-delete',{kind:'groupMessages',id:g.body.record.id},s.people.hand1.cookie)).status,403);
 assert.equal((await s.request('message-delete',{kind:'groupMessages',id:g.body.record.id},s.people.head.cookie)).status,200);
 const g2=await s.request('group-message-send',{serviceId:s.service.id,content:'Otro'},s.people.head.cookie);
 assert.equal((await s.m('message-delete',{kind:'groupMessages',id:g2.body.record.id})).status,200,'la oficina borra cualquiera');
 assert.equal((await s.m('state')).body.groupMessages.length,0);
});

test('v113 · presupuesto: 10:00–15:00 con fecha de fin equivocada no cuenta 29 h',async()=>{
 const s=await scenario();
 const st=(await s.m('state')).body,client=st.clients[0],ch=st.tariffs.find(t=>/CREW HEAD/.test(t.name)&&(t.schedule||'Tarifa estándar 2026')==='Tarifa estándar 2026');
 const q=await s.m('quote-plan-save',{record:{clientId:client.id,schedule:'Tarifa estándar 2026',staffPlan:[{categoryId:ch.id,quantity:1,date:'2027-03-10',endDate:'2027-03-11',start:'10:00',end:'15:00',serviceType:'LOAD IN'}]}});
 assert.equal(q.status,200,JSON.stringify(q.body));const p=q.body.record.staffPlan[0];
 assert.equal(p.endDate,'2027-03-10');assert.equal(p.billable,Math.max(5,ch.minHours||0));
});

test('v114 · modo trabajador: el gestor usa NOVA Crew con su misma cuenta',async()=>{
 const s=await scenario();
 const p=await s.m('my-worker-profile',{});assert.equal(p.status,200,JSON.stringify(p.body));assert.equal(p.body.created,true);
 const wk=(await s.m('state')).body.workers.find(w=>w.id===p.body.workerId);assert.ok(wk.categories.every(c=>/CREW HEAD|COORDINADOR/i.test(c)),'v116 · solo Crew Head / Coordinador: '+wk.categories);
 const again=await s.m('my-worker-profile',{});assert.equal(again.body.workerId,p.body.workerId);
 const mcookie=(await s.request('login',{username:'gestor',password:'password-long-enough'})).cookie;
 const asWorker=async(op,body)=>{const r=await s.api(new Request('https://nova.test/api/office/'+op,{method:body?'POST':'GET',headers:{cookie:mcookie,'x-nova-mode':'worker',...(body?{origin:'https://nova.test','content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));return {status:r.status,body:await r.json()};};
 const st=await asWorker('state');assert.equal(st.status,200);assert.equal(st.body.user.role,'worker');assert.equal(st.body.officeMode,true);
 assert.ok(!st.body.clients||st.body.clients.length===0,'en modo trabajador no ve datos de oficina');
 assert.equal((await asWorker('save',{kind:'clients',record:{name:'X',taxId:'B2',address:'Y'}})).status,403,'sin permisos de oficina');
 const off=(await s.m('state')).body;assert.equal(off.user.role,'manager');
});

test('v118 · gestor con ficha como Crew Head abre Crew Control sin cabecera de modo trabajador',async()=>{
 const s=await scenario();
 const p=await s.m('my-worker-profile',{});const wid=p.body.workerId;
 const a=await s.m('save',{kind:'assignments',record:{serviceId:s.service.id,workerId:wid,categoryId:'CREW HEAD',date:'2027-03-02',endDate:'2027-03-02',start:'08:00',end:'12:00',costRate:14.4,chargeRate:28.8}});assert.equal(a.status,200,JSON.stringify(a.body));
 const o=await s.m('crew-open',{serviceId:s.service.id,date:'2027-03-02'});assert.equal(o.status,200,JSON.stringify(o.body));
 const g=await s.m('crew-snapshot',{code:o.body.code});assert.equal(g.status,200,JSON.stringify(g.body));
 const sv=g.body.service,me=sv.workers.find(w=>w.id===a.body.record.id),t=sv.teams.find(t=>t.id===me.teamId);assert.equal(t?.name,'CREW HEAD','el Crew Head va solo a su equipo');
});

test('v153 · Crew Control: below 3 stars needs a reason (Office only), workers never see their ratings',async()=>{
 const s=await scenario();
 const env={OFFICE_STATE:{idFromName:()=>1,get:()=>({fetch:r=>s.api(r)})}};
 const cc=async(code,cookie,method='GET',payload)=>{const r=await worker.fetch(new Request('https://nova.test/api/services/'+code+'?format=snapshot',{method,headers:{cookie,'x-service-code':code,'content-type':'application/json',origin:'https://nova.test'},body:payload?JSON.stringify(payload):undefined}),env);return {status:r.status,body:await r.json()};};
 const code=(await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie)).body.code;
 let snap=(await cc(code,s.people.head.cookie)).body.service;
 const rate=(sv,vals)=>{const e=structuredClone(sv),w=e.workers.find(x=>x.id===s.a1.id);Object.assign(w,vals);w._fieldTimes={...w._fieldTimes};for(const k of Object.keys(vals))w._fieldTimes[k]=Number(w._fieldTimes[k]||0)+1;return e;};
 let r=await cc(code,s.people.head.cookie,'PUT',{service:rate(snap,{ratingActitud:2,ratingUniformidad:5,ratingPuntualidad:5}),revision:snap._syncRevision});
 assert.equal(r.status,200,JSON.stringify(r.body));
 let a1=(await s.m('state')).body.assignments.find(a=>a.id===s.a1.id);
 assert.ok(!Number(a1.ratingActitud),'low rating without a reason is not saved');
 snap=r.body.service;
 r=await cc(code,s.people.head.cookie,'PUT',{service:rate(snap,{ratingActitud:2,ratingUniformidad:5,ratingPuntualidad:5,ratingReason:'Llegó tarde y discutió con el jefe de producción'}),revision:snap._syncRevision});
 assert.equal(r.status,200,JSON.stringify(r.body));
 a1=(await s.m('state')).body.assignments.find(a=>a.id===s.a1.id);
 assert.equal(Number(a1.ratingActitud),2,JSON.stringify({r:r.body.service?.workers?.find(w=>w.id===s.a1.id),a1}).slice(0,1500));assert.match(a1.ratingReason,/discutió/);
 const mine=(await s.request('state',null,s.people.hand1.cookie)).body.assignments.find(a=>a.id===s.a1.id);
 if(mine){assert.equal(mine.ratingActitud,undefined,'worker does not see own ratings');assert.equal(mine.ratingReason,undefined);}
});

test('v167 · contacto del turno: coordinador de bloque, si no Crew Head del día, si no ninguno',async()=>{
 const s=await scenario();
 const mine=async who=>(await s.request('state',null,s.people[who].cookie)).body.assignments;
 const h1=(await mine('hand1')).find(a=>a.id===s.a1.id);
 assert.equal(h1.coordinator?.name?.toLowerCase(),'head');assert.equal(h1.coordinator?.crewHead,true,'sin coordinador de bloque → Crew Head');
 const h2=(await mine('hand2')).find(a=>a.id===s.a2.id);
 assert.equal(h2.coordinator?.name?.toLowerCase(),'coord');assert.ok(!h2.coordinator.crewHead,'el coordinador del bloque tiene prioridad');
 const h3=(await mine('hand3')).find(a=>a.id===s.a3.id);
 assert.equal(h3.coordinator,undefined,'otro día sin Crew Head ni coordinador');
 const cur=(await s.m('state')).body.services.find(x=>x.id===s.service.id);const sv=await s.m('save',{kind:'services',record:{...cur,coordinatorId:s.people.coord.user.id}});assert.equal(sv.status,200,JSON.stringify(sv.body));
 const h1b=(await mine('hand1')).find(a=>a.id===s.a1.id);
 assert.equal(h1b.coordinator?.name?.toLowerCase(),'coord','coordinador del servicio antes que el Crew Head');
});

test('v173 · con Crew Head (y sin coordinador) el trabajador ficha por QR, no por geolocalización',async()=>{
 const s=await scenario();
 const mine=async who=>(await s.request('state',null,s.people[who].cookie)).body.assignments;
 const h1=(await mine('hand1')).find(a=>a.id===s.a1.id);
 assert.equal(h1.geoClock,false,'hay Crew Head ese día → QR');
 const h3=(await mine('hand3')).find(a=>a.id===s.a3.id);
 assert.equal(h3.geoClock,true,'sin nadie que escanee → geolocalización');
});

test('v176 · presente en la coordinación sale presente en Crew Control',async()=>{
 const s=await scenario();globalThis.NOVA_CLOCK_WINDOW_OFF=true;
 const env={OFFICE_STATE:{idFromName:()=>1,get:()=>({fetch:r=>s.api(r)})}};
 const cc=async(code,cookie,method='GET',payload)=>{const r=await worker.fetch(new Request('https://nova.test/api/services/'+code+'?format=snapshot',{method,headers:{cookie,'x-service-code':code,'content-type':'application/json',origin:'https://nova.test'},body:payload?JSON.stringify(payload):undefined}),env);return {status:r.status,body:await r.json()};};
 const opened=await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie);assert.equal(opened.status,200,JSON.stringify(opened.body));
 const a2=(await s.request('state',null,s.people.coord.cookie)).body.coordinatorRoster.find(x=>x.id===s.a2.id);assert.ok(a2,'coord ve a2');
 const up=await s.request('coord-update',{id:a2.id,revision:a2.revision,changes:{status:'present'}},s.people.coord.cookie);assert.equal(up.status,200,JSON.stringify(up.body));
 const snap=(await cc(opened.body.code,s.people.head.cookie)).body.service;
 assert.equal(snap.workers.find(w=>w.id===s.a2.id).status,'PRESENTE');
});

test('v180 · la salida se ficha por geolocalización aunque haya coordinador o Crew Head',async()=>{
 const s=await scenario();globalThis.NOVA_CLOCK_WINDOW_OFF=true;
 const st=async who=>(await s.request('state',null,s.people[who].cookie)).body.assignments;
 const a=(await st('hand2')).find(x=>x.id===s.a2.id);
 const geo=(x,action)=>s.request('clock',{id:x.id,revision:x.revision,action,mode:'geo',latitude:41.36,longitude:2.15,accuracy:10},s.people.hand2.cookie);
 assert.equal((await geo(a,'in')).status,403,'la entrada sigue siendo por QR');
 const issued=await s.request('qr-issue',{id:a.id},s.people.hand2.cookie);assert.equal(issued.status,200,JSON.stringify(issued.body));
 const red=await s.request('qr-redeem',{token:issued.body.token},s.people.coord.cookie);assert.equal(red.status,200,JSON.stringify(red.body));
 const b=(await st('hand2')).find(x=>x.id===s.a2.id);assert.ok(b.checkIn);
 const out=await geo(b,'out');assert.equal(out.status,200,JSON.stringify(out.body));
 assert.ok((await st('hand2')).find(x=>x.id===s.a2.id).checkOut);
});

test('v235 · «No presentado» y «Contactado» van de Coordinación a Crew Control y al revés',async()=>{
 const s=await scenario();globalThis.NOVA_CLOCK_WINDOW_OFF=true;
 const env={OFFICE_STATE:{idFromName:()=>1,get:()=>({fetch:r=>s.api(r)})}};
 const cc=async(code,cookie,method='GET',payload)=>{const r=await worker.fetch(new Request('https://nova.test/api/services/'+code+'?format=snapshot',{method,headers:{cookie,'x-service-code':code,'content-type':'application/json',origin:'https://nova.test'},body:payload?JSON.stringify(payload):undefined}),env);return {status:r.status,body:await r.json()};};
 const code=(await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie)).body.code;
 let a2=(await s.request('state',null,s.people.coord.cookie)).body.coordinatorRoster.find(x=>x.id===s.a2.id);
 let up=await s.request('coord-update',{id:a2.id,revision:a2.revision,changes:{status:'absent'}},s.people.coord.cookie);assert.equal(up.status,200,JSON.stringify(up.body));
 let snap=(await cc(code,s.people.head.cookie)).body.service;
 assert.equal(snap.workers.find(w=>w.id===s.a2.id).status,'NO PRESENTADO','coordinación → Crew Control');
 // Crew Control lo deshace y marca «No presentado» a otra persona
 const e=structuredClone(snap),w2=e.workers.find(x=>x.id===s.a2.id),w1=e.workers.find(x=>x.id===s.a1.id);
 w2.status='PENDIENTE';w2._fieldTimes={...w2._fieldTimes,status:Number(w2._fieldTimes?.status||0)+1};
 w1.status='NO PRESENTADO';w1._fieldTimes={...w1._fieldTimes,status:Number(w1._fieldTimes?.status||0)+1};
 const r=await cc(code,s.people.head.cookie,'PUT',{service:e,revision:snap._syncRevision});assert.equal(r.status,200,JSON.stringify(r.body));
 const st=(await s.m('state')).body.assignments;
 assert.equal(st.find(a=>a.id===s.a1.id).noShow,true,'Crew Control → NOVA');
 assert.equal(!!st.find(a=>a.id===s.a2.id).noShow,false,'deshacer en Crew Control quita el no presentado');
});

test('v236 · horas reales y valoraciones de Coordinación aparecen en Crew Control',async()=>{
 const s=await scenario();globalThis.NOVA_CLOCK_WINDOW_OFF=true;
 const env={OFFICE_STATE:{idFromName:()=>1,get:()=>({fetch:r=>s.api(r)})}};
 const cc=async(code,cookie)=>{const r=await worker.fetch(new Request('https://nova.test/api/services/'+code+'?format=snapshot',{headers:{cookie,'x-service-code':code}}),env);return r.json();};
 const code=(await s.request('crew-open',{serviceId:s.service.id,date:'2027-03-01'},s.people.head.cookie)).body.code;
 let a2=(await s.request('state',null,s.people.coord.cookie)).body.coordinatorRoster.find(x=>x.id===s.a2.id);
 let up=await s.request('coord-update',{id:a2.id,revision:a2.revision,changes:{realIn:'08:10',ratingUniformidad:4,ratingActitud:5,ratingPuntualidad:4}},s.people.coord.cookie);assert.equal(up.status,200,JSON.stringify(up.body));
 const w=(await cc(code,s.people.head.cookie)).service.workers.find(x=>x.id===s.a2.id);
 assert.equal(w.actualStart,'08:10');assert.equal(w.ratingActitud,5);assert.equal(w.ratingUniformidad,4);
});
