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
test('v72 · external companies and staff: no app access, confirmed on assignment, company cost rate',async()=>{
 const {call,g}=await base();
 const save=async(kind,record)=>{const r=await call('save',{kind,record},g);assert.equal(r.status,200,JSON.stringify(r.body));return r.body;};
 const co=(await save('externalCompanies',{name:'Montajes Sur SL',taxId:'b999',phone:'611',costRate:14.5})).record;
 assert.equal(co.taxId,'B999');
 assert.equal((await call('save',{kind:'workers',record:{name:'Sin Empresa',external:true,createAccess:true}},g)).status,400);
 const ext=await save('workers',{name:'Pedro Externo',phone:'622',external:true,externalCompanyId:co.id,createAccess:true});
 assert.equal(ext.record.external,true);assert.ok(!ext.access,'externals never get app access');
 const st=(await call('state',null,g)).body;assert.ok(st.externalCompanies.some(c=>c.id===co.id));assert.ok(!st.users.some(u=>u.workerId===ext.record.id));
 const client=(await save('clients',{name:'Cliente'})).record;
 const service=(await save('services',{name:'Show',clientId:client.id,venue:'Palau',date:'2030-05-01',endDate:'2030-05-01',start:'08:00',end:'16:00',required:1})).record;
 const a=(await save('assignments',{serviceId:service.id,workerId:ext.record.id,categoryId:'HAND B',date:'2030-05-01',start:'08:00',end:'16:00'})).record;
 assert.equal(a.status,'confirmed');assert.equal(a.external,true);assert.equal(a.externalCompanyId,co.id);assert.equal(a.baseCostRate,14.5);
 const arc=await call('archive',{kind:'externalCompanies',id:co.id,revision:co.revision},g);assert.equal(arc.status,200,JSON.stringify(arc.body));
 assert.ok(!(await call('state',null,g)).body.externalCompanies.some(c=>c.id===co.id));
});
test('v76 · categories stay the same across tariff schedules: create/delete everywhere, align fills gaps',async()=>{
 const {call,g}=await base();
 const sc=await call('tariff-schedule-create',{name:'Tarifa Cliente X',source:'Tarifa estándar 2026',increasePercent:10,applyTo:'client'},g);assert.equal(sc.status,200,JSON.stringify(sc.body));
 const cr=await call('tariff-category-create',{name:'Rigger',workerRate:20},g);assert.equal(cr.status,200,JSON.stringify(cr.body));assert.equal(cr.body.records.length,2);
 // a category that exists only in one schedule (legacy data) is completed by align
 const st=(await call('state',null,g)).body;const one=st.tariffs.find(t=>t.schedule==='Tarifa Cliente X'&&/rigger/i.test(t.name));
 const lone=await call('save',{kind:'tariffs',record:{id:'solo-x',name:'Técnico  Luces',schedule:'Tarifa Cliente X',workerRate:15}},g);assert.equal(lone.status,200,JSON.stringify(lone.body));
 const al=await call('tariff-schedules-align',{},g);assert.equal(al.status,200,JSON.stringify(al.body));assert.ok(al.body.records.some(r=>r.schedule==='Tarifa estándar 2026'&&/luces/i.test(r.name)),JSON.stringify(al.body.records.map(r=>[r.schedule,r.name])));
 const del=await call('tariff-category-delete',{name:'tecnico luces'},g);assert.equal(del.status,200,JSON.stringify(del.body));assert.equal(del.body.count,2);
 const del2=await call('tariff-category-delete',{name:one.name},g);assert.equal(del2.body.count,2);
});
test('v91 · separate worker and client schedules drive pay hours, billed hours and the invoice text',async()=>{
 const {call,g}=await base();
 const save=async(kind,record)=>{const r=await call('save',{kind,record},g);assert.equal(r.status,200,JSON.stringify(r.body));return r.body.record;};
 const client=await save('clients',{name:'Cliente',taxId:'B12345678',address:'C/ Mayor 1',email:'c@c.es'});
 const w=(await save('workers',{name:'Ana Pérez',phone:'600',createAccess:false}));
 const s=await save('services',{name:'Gira',clientId:client.id,venue:'Palau',date:'2030-05-01',endDate:'2030-05-01',start:'08:00',end:'18:00',required:1});
 const a=await save('assignments',{serviceId:s.id,workerId:w.id,categoryId:'HAND B',date:'2030-05-01',start:'08:00',end:'18:00',costRate:10,chargeRate:20});
 const r=await call('assignment-schedules',{id:a.id,worker:[{start:'08:00',end:'13:00',pause:0},{start:'14:00',end:'19:00',pause:0}],client:[{start:'08:00',end:'18:00',pause:0}]},g);
 assert.equal(r.status,200,JSON.stringify(r.body));const v=r.body.record;
 assert.equal(v.actualHours,10);assert.equal(v.clientHours,10);assert.equal(v.workerSchedule.length,2);assert.equal(v.clientSchedule[0].hours,10);
 assert.equal((await call('assignment-schedules',{id:a.id,worker:[{start:'08:00',end:'09:00',pause:90}],client:[]},g)).status,400);
 const r2=await call('assignment-schedules',{id:a.id,worker:[{start:'08:00',end:'13:00',pause:0},{start:'14:00',end:'20:00',pause:30}],client:[{start:'08:00',end:'19:00',pause:0}]},g);
 assert.equal(r2.body.record.actualHours,10.5);assert.equal(r2.body.record.clientHours,11);
 const inv=await call('invoice-from-service',{serviceId:s.id},g);assert.equal(inv.status,200,JSON.stringify(inv.body));
 assert.match(inv.body.record.lines[0].description,/08:00–19:00/);assert.equal(inv.body.record.lines[0].quantity,11);
});
