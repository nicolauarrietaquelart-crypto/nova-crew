import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficeApi} from '../src/office.mjs';



const token='coordination-v25-setup-secret-long';
function database(){
 const data=new Map();let gate=Promise.resolve();
 const ops=m=>({get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),
 list:async({prefix='',reverse=false,limit=1e9}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>reverse?b.localeCompare(a):a.localeCompare(b)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))});
 return {...ops(data),transaction:fn=>{const prev=gate;let release;gate=new Promise(r=>release=r);return prev.then(async()=>{const copy=new Map(structuredClone([...data]));try{const result=await fn(ops(copy));data.clear();for(const [k,v] of copy)data.set(k,v);return result;}finally{release();}});}};
}

async function base(){
 const db=database(),api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token});
 const call=async(op,body,cookie='')=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:body?'POST':'GET',headers:{origin:'https://nova.test','content-type':'application/json',...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined}));const set=r.headers.get('set-cookie');return {status:r.status,body:await r.json().catch(()=>null),cookie:set?set.split(';')[0]:''};};
 const g=(await call('setup',{setupToken:token,username:'gestor',name:'Nicolau',password:'gestor-password-123'})).cookie;
 await call('settings',{record:{name:'NOVA',taxId:'B1',address:'X',email:'a@b.c',invoicePrefix:'N',vat:21,paymentDays:30}},g);
 return {call,g};
}
test('v59 · client registers, fills fiscal data, requests a quote, accepts it; sees no worker names',async()=>{
 const {call,g}=await base();
 const reg=await call('client-register',{company:'Eventos Demo SL',contact:'Ana Demo',email:'ana@demo.es',phone:'600000000',taxId:'b12345678',username:'Eventos Demo',password:'client-pass-1234'});
 assert.equal(reg.status,200,JSON.stringify(reg.body));assert.equal(reg.body.user.role,'client');const c=reg.cookie;
 let st=(await call('state',null,c)).body;assert.equal(st.client.name,'Eventos Demo SL');assert.ok(st.categories.length>0);assert.ok(st.categories.every(c=>c.price===undefined),'no prices for clients');assert.ok(!('workers' in st));
 assert.equal((await call('workers-import',{rows:[{name:'X Y'}],password:'aaaaaaaaaaaaaa'},c)).status,403);
 assert.equal((await call('save',{kind:'clients',record:{name:'hack'}},c)).status,403);
 const prof=await call('client-profile',{record:{legalName:'Eventos Demo SL',taxId:'B12345678',street:'C/ Mayor 1',postalCode:'08001',city:'Barcelona',province:'Barcelona',email:'ana@demo.es',phone:'600000000',contact:'Ana',revision:st.client.revision}},c);
 assert.equal(prof.status,200,JSON.stringify(prof.body));assert.match(prof.body.record.address,/08001 Barcelona/);
 const cat=st.categories[0].id;
 const rq=await call('client-request-save',{record:{title:'Concierto',venue:'Palau',contactName:'Ana',contactPhone:'600',lines:[{categoryId:cat,quantity:4,date:'2027-03-01',start:'22:00',end:'06:00'}]}},c);
 assert.equal(rq.status,200,JSON.stringify(rq.body));assert.equal(rq.body.record.lines[0].endDate,'2027-03-02');
 const gs=(await call('state',null,g)).body;assert.ok(gs.clientRequests.some(r=>r.id===rq.body.record.id));
 const q=await call('quote-plan-save',{record:{clientId:rq.body.record.clientId,serviceName:'Concierto',date:'2026-12-01',dueDate:'2026-12-31',requestId:rq.body.record.id,staffPlan:[{categoryId:cat,quantity:4,date:'2027-03-01',endDate:'2027-03-02',start:'22:00',end:'06:00',pause:0,serviceType:'SHOW'}]}},g);
 assert.equal(q.status,200,JSON.stringify(q.body));
 st=(await call('state',null,c)).body;assert.equal(st.requests.find(r=>r.id===rq.body.record.id).status,'quoted');assert.equal(st.quotes.length,0,'draft quotes are hidden');
 const iss=await call('issue',{kind:'quotes',id:q.body.record.id,revision:q.body.record.revision},g);assert.equal(iss.status,200,JSON.stringify(iss.body));
 st=(await call('state',null,c)).body;const cq=st.quotes[0];assert.equal(cq.status,'issued');
 const ok=await call('client-quote-respond',{id:cq.id,status:'accepted',revision:cq.revision},c);assert.equal(ok.status,200,JSON.stringify(ok.body));
 const gs2=(await call('state',null,g)).body;assert.equal(gs2.quotes.find(x=>x.id===cq.id).status,'accepted');assert.ok(gs2.clientRequests.some(r=>r.type==='quote-response'));
 // service from quote, assign a worker: client sees coverage but not the name until enabled
 const gs3=(await call('state',null,g)).body;const svc=gs3.services.find(x=>x.clientId===cq.customer?.id||gs3.quotes.find(q=>q.id===cq.id).serviceId===x.id);assert.ok(svc,'service auto-created on acceptance');
 assert.equal(gs3.orderLines.filter(l=>l.serviceId===svc.id).length,4,'positions created from the request');
 assert.ok(!gs3.clientRequests.some(r=>r.type!=='signup'&&['pending','in_review'].includes(r.status)),'nothing left to attend');
 const w=(await call('save',{kind:'workers',record:{name:'Persona Secreta',costRate:10,createAccess:false}},g)).body.record;
 const pos=gs3.orderLines.find(l=>l.serviceId===svc.id);const sc={body:{record:svc}};const a=await call('save',{kind:'assignments',record:{serviceId:svc.id,orderLineId:pos.id,workerId:w.id,categoryId:cat,costRate:9,chargeRate:18}},g);assert.equal(a.status,200,JSON.stringify(a.body));
 st=(await call('state',null,c)).body;const sv=st.services[0];assert.ok(!sv.positions.some(p=>'covered' in p),'client never sees coverage');assert.equal(sv.positions[0].quantity,4);assert.ok(!JSON.stringify(st).includes('PERSONA SECRETA'));
 await call('client-service-request',{serviceId:sv.id,type:'names'},c);
 assert.equal((await call('client-names-toggle',{serviceId:sv.id,show:true},g)).status,200);
 st=(await call('state',null,c)).body;assert.ok(JSON.stringify(st.services).includes('PERSONA SECRETA'));
 const ch=await call('client-service-request',{serviceId:sv.id,type:'change',message:'Uno más',lines:[{categoryId:cat,quantity:5,date:'2027-03-01',start:'21:00',end:'06:00'}]},c);assert.equal(ch.status,200,JSON.stringify(ch.body));
 assert.equal(ch.body.record.before[0].quantity,4);assert.equal(ch.body.record.lines[0].quantity,5);
 assert.equal(ch.body.record.applied.added,1,JSON.stringify(ch.body.record.applied));assert.equal(ch.body.record.applied.retimed,4,JSON.stringify(ch.body.record.applied));assert.deepEqual(ch.body.record.applied.blocked,[]);
 const gs4=(await call('state',null,g)).body;const ls4=gs4.orderLines.filter(l=>l.serviceId===svc.id&&!l.archived);assert.equal(ls4.length,5);assert.ok(ls4.every(l=>l.start==='21:00'));
 assert.equal(gs4.assignments.find(x=>x.id===a.body.record.id).start,'21:00');assert.ok(gs4.services.find(x=>x.id===svc.id).clientChangeUnseen);
 const login=await call('login',{username:'eventosdemo',password:'client-pass-1234'});assert.equal(login.status,200);
});
test('v59 · gestor creates a client access',async()=>{
 const {call,g}=await base();const cl=(await call('save',{kind:'clients',record:{name:'Live Test'}},g)).body.record;
 const r=await call('client-user',{clientId:cl.id,username:'livetest',password:'client-pass-9999'},g);assert.equal(r.status,200,JSON.stringify(r.body));
 const l=await call('login',{username:'LiveTest',password:'client-pass-9999'});assert.equal(l.status,200);assert.equal(l.body.user.role,'client');
 const st=(await call('state',null,l.cookie)).body;assert.equal(st.client.name,'Live Test');
});
test('v62 · quote: one line per worker with hours; diets charged per turno at the bottom; service lines carry diets',async()=>{
 const {call,g}=await base();const cl=(await call('save',{kind:'clients',record:{name:'Diet Test',taxId:'B1',address:'X'}},g)).body.record;
 const q=await call('quote-plan-save',{record:{clientId:cl.id,serviceName:'Gira',date:'2026-12-01',dueDate:'2026-12-31',staffPlan:[{categoryId:'FORKLIFTER',quantity:2,date:'2027-02-06',endDate:'2027-02-06',start:'08:00',end:'16:00',pause:0,serviceType:'MONTAJE',dietCount:1}]}},g);
 assert.equal(q.status,200,JSON.stringify(q.body));const ls=q.body.record.lines;
 assert.equal(ls.filter(l=>l.unit!=='diet').length,1,'v108 · una línea por bloque');assert.equal(ls[0].quantity,2,'cantidad = personas');assert.match(ls[0].description,/06\/02\/2027.*8 h por persona.*con dieta/);
 const d=ls.find(l=>l.unit==='diet');assert.equal(d.quantity,2);assert.equal(d.price,16.5);assert.equal(ls.indexOf(d),ls.length-1);
 const sc=await call('service-create',{quoteId:q.body.record.id,service:{}},g);assert.equal(sc.status,200,JSON.stringify(sc.body));assert.ok(sc.body.positions.every(p=>p.dietCount===1));
});
test('v65 · a new-client signup notice can be marked as handled',async()=>{
 const {call,g}=await base();
 await call('client-register',{company:'Alta SL',contact:'Ana',email:'a@alta.es',phone:'600',username:'altasl',password:'client-pass-1234'});
 let r=(await call('state',null,g)).body.clientRequests.find(x=>x.type==='signup');assert.ok(r);
 const u=await call('client-request-update',{id:r.id,status:'done',revision:r.revision},g);assert.equal(u.status,200,JSON.stringify(u.body));
 r=(await call('state',null,g)).body.clientRequests.find(x=>x.type==='signup');assert.equal(r.status,'done');
});
test('v68 · messages both ways, provisional day closing and rating after closing',async()=>{
 const {call,g}=await base();
 await call('client-register',{company:'Msg SL',contact:'Ana',email:'a@m.es',phone:'600',username:'msgsl',password:'client-pass-1234'});const c=(await call('login',{username:'msgsl',password:'client-pass-1234'})).cookie;
 const st=(await call('state',null,c)).body;assert.equal((await call('client-message',{text:'Hola oficina'},c)).status,200);
 const gs=(await call('state',null,g)).body;const m=gs.clientMessages.find(x=>x.text==='Hola oficina');assert.ok(m&&!m.readByOffice);
 assert.equal((await call('client-message-reply',{clientId:st.client.id,text:'Hola cliente'},g)).status,200);
 const st2=(await call('state',null,c)).body;assert.deepEqual(st2.messages.map(x=>x.from),['client','office']);
 const sv=(await call('save',{kind:'services',record:{name:'Cerrable',clientId:st.client.id,venue:'X',date:'2026-12-01',endDate:'2026-12-01',start:'08:00',end:'12:00',required:1}},g)).body.record;
 const w=(await call('save',{kind:'workers',record:{name:'W Uno',costRate:10,createAccess:false}},g)).body.record;
 const a=await call('save',{kind:'assignments',record:{serviceId:sv.id,workerId:w.id,role:'FORKLIFTER',categoryId:'FORKLIFTER',date:'2026-12-01',endDate:'2026-12-01',start:'08:00',end:'12:00',costRate:10,chargeRate:20}},g);assert.equal(a.status,200,JSON.stringify(a.body));
 const rep=await call('client-day-report',{serviceId:sv.id,date:'2026-12-01'},g);assert.equal(rep.status,200,JSON.stringify(rep.body));assert.ok(rep.body.record.net>0);
 let cs=(await call('state',null,c)).body.services.find(x=>x.id===sv.id);assert.equal(cs.reports.length,1);
 // v144 · por turno: no se mezcla con el cierre del día ya enviado; enviar el día sustituye los de turno.
 assert.equal((await call('client-day-report',{serviceId:sv.id,date:'2026-12-01',start:'08:00',end:'12:00'},g)).status,409,'day already sent');
 const sv3=(await call('save',{kind:'services',record:{name:'PorTurno',clientId:st.client.id,venue:'X',date:'2026-12-02',endDate:'2026-12-02',start:'08:00',end:'12:00',required:1}},g)).body.record;
 await call('save',{kind:'assignments',record:{serviceId:sv3.id,workerId:w.id,role:'FORKLIFTER',categoryId:'FORKLIFTER',date:'2026-12-02',endDate:'2026-12-02',start:'08:00',end:'12:00',costRate:10,chargeRate:20}},g);
 const sh=await call('client-day-report',{serviceId:sv3.id,date:'2026-12-02',start:'08:00',end:'12:00'},g);assert.equal(sh.status,200,JSON.stringify(sh.body));assert.match(sh.body.record.shift,/08:00–12:00/);
 assert.equal((await call('client-day-report',{serviceId:sv3.id,date:'2026-12-02',start:'13:00',end:'14:00'},g)).status,400);
 let c3=(await call('state',null,c)).body.services.find(x=>x.id===sv3.id);assert.equal(c3.reports.length,1);assert.ok(c3.reports[0].shift);
 assert.equal((await call('client-day-report',{serviceId:sv3.id,date:'2026-12-02'},g)).status,200);
 c3=(await call('state',null,c)).body.services.find(x=>x.id===sv3.id);assert.equal(c3.reports.length,1,'day replaces its shift closes');assert.ok(!c3.reports[0].shift);
 assert.equal((await call('client-rating',{serviceId:sv.id,scores:{puntualidad:5,actitud:5,profesionalidad:4,coordinacion:4,comunicacion:5}},c)).status,409,'not closed yet');
 const s2=(await call('state',null,g)).body.services.find(x=>x.id===sv.id);await call('save',{kind:'services',record:{...s2,status:'completed'}},g);
 const rt=await call('client-rating',{serviceId:sv.id,scores:{puntualidad:5,actitud:5,profesionalidad:4,coordinacion:4,comunicacion:5},comment:'Genial'},c);assert.equal(rt.status,200,JSON.stringify(rt.body));assert.equal(rt.body.record.average,4.6);
});
test('v69 · regularizations go to the worker, not the client; clients can be deleted; client form fields are uniform',async()=>{
 const {call,g}=await base();
 const cl=(await call('save',{kind:'clients',record:{name:'Uniforme SL',taxId:'b9',street:'C/ Sol 1',postalCode:'08001',city:'Barcelona',province:'Barcelona'}},g)).body.record;
 assert.equal(cl.address,'C/ Sol 1, 08001 Barcelona');assert.equal(cl.taxId,'B9');
 const sv=(await call('save',{kind:'services',record:{name:'Reg',clientId:cl.id,venue:'X',date:'2026-12-01',endDate:'2026-12-01',start:'08:00',end:'12:00',required:1}},g)).body.record;
 const w=(await call('save',{kind:'workers',record:{name:'W Reg',costRate:10,createAccess:false}},g)).body.record;
 const a=(await call('save',{kind:'assignments',record:{serviceId:sv.id,workerId:w.id,role:'FORKLIFTER',categoryId:'FORKLIFTER',date:'2026-12-01',endDate:'2026-12-01',start:'08:00',end:'12:00',costRate:10,chargeRate:20}},g)).body.record;
 const r=await call('assignment-regularize',{id:a.id,concept:'Transporte',amount:15},g);assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.record.regularizations[0].amount,15);
 const r2=await call('assignment-regularize',{id:a.id,removeId:r.body.record.regularizations[0].id},g);assert.equal(r2.body.record.regularizations.length,0);
 const d=await call('client-delete',{id:cl.id},g);assert.equal(d.status,200,JSON.stringify(d.body));
 const st=(await call('state',null,g)).body;assert.ok(st.clients.find(c=>c.id===cl.id).archived);assert.ok(st.services.find(s=>s.id===sv.id).archived);
});
test('v77 · a quote accepted from Office also creates the service, and an accepted quote without service can be completed',async()=>{
 const {call,g}=await base();
 const reg=await call('client-register',{company:'Acme SL',contact:'Ana',email:'a@acme.es',phone:'600',taxId:'b1',username:'Acme',password:'client-pass-1234'});const c=reg.cookie;
 let st=(await call('state',null,c)).body;await call('client-profile',{record:{legalName:'Acme SL',taxId:'B12345678',street:'C/ Mayor 1',postalCode:'08001',city:'Barcelona',province:'Barcelona',email:'a@acme.es',phone:'600',contact:'Ana',revision:st.client.revision}},c);st=(await call('state',null,c)).body;const cat=st.categories[0].id,clientId=st.client.id;
 const mk=async()=>{const q=await call('quote-plan-save',{record:{clientId,serviceName:'Gira',date:'2026-12-01',dueDate:'2026-12-31',staffPlan:[{categoryId:cat,quantity:2,date:'2027-05-01',endDate:'2027-05-01',start:'08:00',end:'16:00',pause:0,serviceType:'MONTAJE'}]}},g);assert.equal(q.status,200,JSON.stringify(q.body));const i=await call('issue',{kind:'quotes',id:q.body.record.id,revision:q.body.record.revision},g);assert.equal(i.status,200,JSON.stringify(i.body));return (await call('state',null,g)).body.quotes.find(x=>x.id===q.body.record.id);};
 const q1=await mk();const r=await call('quote-status',{id:q1.id,status:'accepted',revision:q1.revision},g);assert.equal(r.status,200,JSON.stringify(r.body));assert.ok(r.body.service);
 const cs=(await call('state',null,c)).body;assert.ok(cs.services.some(s=>s.id===r.body.service.id),'client sees the service');
 assert.equal((await call('quote-status',{id:q1.id,status:'accepted',revision:(await call('state',null,g)).body.quotes.find(x=>x.id===q1.id).revision},g)).status>=400,true,'only once');
});
test('v79 · request with several places and stages becomes a service with those places, blocks and lines on acceptance',async()=>{
 const {call,g}=await base();
 const reg=await call('client-register',{company:'Fest SL',contact:'Ana',email:'f@fest.es',phone:'600',taxId:'b2',username:'Fest',password:'client-pass-1234'});const c=reg.cookie;
 let st=(await call('state',null,c)).body;await call('client-profile',{record:{legalName:'Fest SL',taxId:'B12345678',street:'C/ Mayor 1',postalCode:'08001',city:'Barcelona',province:'Barcelona',email:'f@fest.es',phone:'600',contact:'Ana',revision:st.client.revision}},c);st=(await call('state',null,c)).body;const cat=st.categories[0].id;
 const rq=await call('client-request-save',{record:{title:'Festival',venue:'Parc del Fòrum',address:'Rambla Prim 2',venueLat:41.41,venueLng:2.22,contactName:'Ana',contactPhone:'600',places:[{name:'Parc del Fòrum',address:'Rambla Prim 2',lat:41.41,lng:2.22},{name:'Auditori',address:'C/ Lepant 150',lat:41.39,lng:2.18}],stages:['Escenario 1','Escenario 2'],
  lines:[{categoryId:cat,quantity:2,date:'2027-07-01',start:'08:00',end:'16:00',serviceType:'Montaje',team:'Escenario 1'},{categoryId:cat,quantity:3,date:'2027-07-01',start:'10:00',end:'18:00',serviceType:'Montaje',team:'Escenario 2',locationName:'Auditori',locationAddress:'C/ Lepant 150',placeLat:41.39,placeLng:2.18}]}},c);
 assert.equal(rq.status,200,JSON.stringify(rq.body));const R=rq.body.record;assert.equal(R.places.length,2);assert.deepEqual(R.stages,['Escenario 1','Escenario 2']);assert.equal(R.lines[1].locationName,'Auditori');assert.equal(R.lines[0].team,'Escenario 1');
 // what Office prefills from the request
 const plan=R.lines.map(l=>({categoryId:l.categoryId,quantity:l.quantity,date:l.date,endDate:l.endDate,start:l.start,end:l.end,pause:0,serviceType:l.serviceType.toUpperCase(),team:l.team,locationName:l.locationName||R.venue,locationAddress:l.locationName?l.locationAddress:R.address,placeLat:l.locationName?l.placeLat:R.venueLat,placeLng:l.locationName?l.placeLng:R.venueLng}));
 const q=await call('quote-plan-save',{record:{clientId:R.clientId,serviceName:'Festival',date:'2026-12-01',dueDate:'2026-12-31',requestId:R.id,staffPlan:plan}},g);assert.equal(q.status,200,JSON.stringify(q.body));
 const i=await call('issue',{kind:'quotes',id:q.body.record.id,revision:q.body.record.revision},g);assert.equal(i.status,200,JSON.stringify(i.body));
 const cq=(await call('state',null,c)).body.quotes[0];const ok=await call('client-quote-respond',{id:cq.id,status:'accepted',revision:cq.revision},c);assert.equal(ok.status,200,JSON.stringify(ok.body));
 const gs=(await call('state',null,g)).body,sv=gs.services.find(s=>s.name==='Festival');assert.ok(sv,'service auto-created');
 const places=gs.servicePlaces.filter(p=>p.serviceId===sv.id),blocks=gs.serviceBlocks.filter(b=>b.serviceId===sv.id),lines=gs.orderLines.filter(l=>l.serviceId===sv.id);
 assert.deepEqual(places.map(p=>p.name).sort(),['Auditori','Parc del Fòrum']);assert.equal(places.find(p=>p.name==='Auditori').lat,41.39);
 assert.equal(blocks.length,2);assert.deepEqual(blocks.map(b=>b.team).sort(),['Escenario 1','Escenario 2']);assert.equal(lines.length,5);
 assert.ok(lines.filter(l=>l.team==='Escenario 2').every(l=>l.placeId===places.find(p=>p.name==='Auditori').id));
 // v80 · the client modifies the service: moves people to a new stage at a new place
 let cv=(await call('state',null,c)).body.services.find(s=>s.id===sv.id);assert.ok(cv.places.length===2&&cv.stages.includes('Escenario 2'));
 assert.ok(cv.positions.some(p=>p.team==='Escenario 2'&&p.locationName==='Auditori'));
 const ch=cv.positions.map(p=>({...p}));ch.push({categoryId:ch[0].categoryId,quantity:2,date:'2027-07-01',start:'12:00',end:'20:00',serviceType:'Show',team:'Backstage',locationName:'Carpa VIP',locationAddress:'Zona norte'});
 const m=await call('client-service-request',{serviceId:sv.id,type:'change',message:'',lines:ch},c);assert.equal(m.status,200,JSON.stringify(m.body));
 const g2=(await call('state',null,g)).body;const vip=g2.servicePlaces.find(p=>p.serviceId===sv.id&&p.name==='Carpa VIP');assert.ok(vip,'new place created');
 const nl=g2.orderLines.filter(l=>l.serviceId===sv.id&&!l.archived&&l.team==='Backstage');assert.equal(nl.length,2);assert.ok(nl.every(l=>l.placeId===vip.id));
 const nb=g2.serviceBlocks.find(b=>b.id===nl[0].blockId);assert.equal(nb.team,'Backstage');
 assert.equal(g2.orderLines.filter(l=>l.serviceId===sv.id&&!l.archived).length,7,'existing lines untouched');
 // v81 · several modifications in a row; the main place (by name or empty) never duplicates lines
 for(const t of ['07:00','06:30']){cv=(await call('state',null,c)).body.services.find(s=>s.id===sv.id);
  const ch2=cv.positions.map(p=>({...p,locationName:p.locationName==='Parc del Fòrum'?'':p.locationName,start:p.team==='Escenario 1'?t:p.start}));
  const r2=await call('client-service-request',{serviceId:sv.id,type:'change',message:'',lines:ch2},c);assert.equal(r2.status,200,JSON.stringify(r2.body));}
 const g3=(await call('state',null,g)).body;assert.equal(g3.orderLines.filter(l=>l.serviceId===sv.id&&!l.archived).length,7,'no duplicates after several changes');
 assert.ok(g3.orderLines.filter(l=>l.serviceId===sv.id&&!l.archived&&l.team==='Escenario 1').every(l=>l.start==='06:30'));
 assert.equal((await call('state',null,c)).body.services.find(s=>s.id===sv.id).changes.length,3);
});
test('v120 · client chats privately with one manager; the other manager does not see it',async()=>{
 const {call,g}=await base();
 const reg=await call('client-register',{company:'Privado SL',contact:'Ana',email:'ana@priv.es',phone:'600000001',taxId:'b87654321',username:'privado',password:'client-pass-1234'});const c=reg.cookie;
 const fran=(await call('user',{record:{name:'Fran',username:'fran',role:'manager',password:'fran-password-123'}},g)).body.record;
 const fc=(await call('login',{username:'fran',password:'fran-password-123'})).cookie;
 const st=(await call('state',null,c)).body;assert.ok(st.managers.some(m=>m.id===fran.id));
 assert.equal((await call('client-message',{text:'Solo Fran',managerId:fran.id},c)).status,200);
 assert.equal((await call('client-message',{text:'Para todos'},c)).status,200);
 const sg=(await call('state',null,g)).body.clientMessages.map(m=>m.text),sf=(await call('state',null,fc)).body.clientMessages.map(m=>m.text);
 assert.deepEqual(sg,['Para todos']);assert.ok(sf.includes('Solo Fran')&&sf.includes('Para todos'));
 const cid=st.client.id;assert.equal((await call('client-message-reply',{clientId:cid,private:true,text:'Hola de Fran'},fc)).status,200);
 const mine=(await call('state',null,c)).body.messages;assert.equal(mine.find(m=>m.text==='Hola de Fran').managerId,fran.id);
 assert.equal((await call('client-message',{text:'x',managerId:'nobody'},c)).status,404);
});
test('v125 · client bills each day of a service to a different company; one invoice per company',async()=>{
 const {call,g}=await base();
 await call('client-register',{company:'Grupo SL',contact:'Ana',email:'a@g.es',phone:'600',username:'grupo',password:'client-pass-1234'});const c=(await call('login',{username:'grupo',password:'client-pass-1234'})).cookie;
 let st=(await call('state',null,c)).body;
 assert.equal((await call('client-profile',{record:{legalName:'Grupo SL',taxId:'B11111111',street:'C/ Uno 1',postalCode:'08001',city:'Barcelona',revision:st.client.revision}},c)).status,200);
 const ent=await call('client-billing-entity-save',{entity:{legalName:'Filial Eventos SL',taxId:'b22222222',street:'C/ Dos 2',postalCode:'28001',city:'Madrid'}},c);assert.equal(ent.status,200,JSON.stringify(ent.body));
 st=(await call('state',null,c)).body;assert.equal(st.billingEntities.length,1);const eid=st.billingEntities[0].id;
 const sv=(await call('save',{kind:'services',record:{name:'Gira',clientId:st.client.id,venue:'X',date:'2026-12-01',endDate:'2026-12-02',start:'08:00',end:'12:00',required:2}},g)).body.record;
 const w=(await call('save',{kind:'workers',record:{name:'W Uno',costRate:10,createAccess:false}},g)).body.record;
 for(const d of ['2026-12-01','2026-12-02']){const a=await call('save',{kind:'assignments',record:{serviceId:sv.id,workerId:w.id,role:'FORKLIFTER',categoryId:'FORKLIFTER',date:d,endDate:d,start:'08:00',end:'12:00',costRate:10,chargeRate:20}},g);assert.equal(a.status,200,JSON.stringify(a.body));}
 const sb=await call('client-service-billing',{serviceId:sv.id,billing:{default:'',days:{'2026-12-02':eid}}},c);assert.equal(sb.status,200,JSON.stringify(sb.body));
 assert.equal((await call('state',null,c)).body.services.find(x=>x.id===sv.id).billing.days['2026-12-02'],eid);
 const inv=await call('invoice-from-service',{serviceId:sv.id},g);assert.equal(inv.status,200,JSON.stringify(inv.body));assert.equal(inv.body.records.length,2);
 const fil=inv.body.records.find(r=>r.billingEntityId===eid);assert.ok(fil);assert.equal(fil.assignmentIds.length,1);
 const is=await call('issue',{kind:'invoices',id:fil.id,revision:fil.revision},g);assert.equal(is.status,200,JSON.stringify(is.body));assert.equal(is.body.record.customer.taxId,'B22222222');assert.equal(is.body.record.customer.name,'Filial Eventos SL');
 const main=inv.body.records.find(r=>!r.billingEntityId);const im=await call('issue',{kind:'invoices',id:main.id,revision:main.revision},g);assert.equal(im.body.record.customer.taxId,'B11111111');
});
test('v225 · borradores automáticos: la petición del cliente trae su presupuesto preparado; la oficina lo revisa y lo valida',async()=>{
 const {call,g}=await base();
 const reg=await call('client-register',{company:'Auto SL',contact:'Ana',email:'a@auto.es',phone:'600',taxId:'b11111111',username:'autosl',password:'client-pass-1234'});const c=reg.cookie;
 const st=(await call('state',null,c)).body;const hand=st.categories[0];
 const rq=await call('client-request-save',{record:{title:'Feria auto',venue:'Fira',contactName:'Ana',contactPhone:'600',lines:[{categoryId:hand.id,quantity:3,date:'2027-05-10',start:'08:00',end:'18:00',pause:1},{categoryId:hand.id,quantity:2,date:'2027-05-11',start:'09:00',end:'13:00'}]}},c);
 assert.equal(rq.status,200,JSON.stringify(rq.body));
 await new Promise(r=>setTimeout(r,120));
 let gs=(await call('state',null,g)).body;const q=gs.quotes.find(x=>x.requestDraftFor===rq.body.record.id);
 assert.ok(q,'presupuesto preparado: '+JSON.stringify(gs.clientRequests.find(x=>x.id===rq.body.record.id)?.autoQuoteError));assert.equal(q.autoDraft,true);assert.equal(q.status,'draft');
 assert.equal(q.staffPlan.find(x=>x.date==='2027-05-10').dietCount,1,'9 h de trabajo → con dieta');assert.equal(q.staffPlan.find(x=>x.date==='2027-05-11').dietCount,0,'4 h → sin dieta');
 assert.ok(q.lines.length>=2);
 const r0=gs.clientRequests.find(x=>x.id===rq.body.record.id);assert.equal(r0.status,'pending','el cliente no ve nada hasta que la oficina lo valida');assert.equal(r0.autoQuoteId,q.id);
 assert.equal((await call('state',null,c)).body.quotes.length,0,'el borrador no lo ve el cliente');
 /* la oficina lo valida (lo guarda) y queda ligado a la petición */
 const v=await call('quote-plan-save',{record:{id:q.id,revision:q.revision,clientId:q.clientId,schedule:q.schedule,serviceName:q.serviceName,staffPlan:q.staffPlan}},g);assert.equal(v.status,200,JSON.stringify(v.body));
 gs=(await call('state',null,g)).body;assert.equal(gs.clientRequests.find(x=>x.id===rq.body.record.id).status,'quoted');
});
