import test from 'node:test';import assert from 'node:assert/strict';
import {shiftReminders,madridMs} from '../src/push.mjs';
function mem(init){const m=new Map(Object.entries(init));return {m,get:async k=>m.get(k),put:async(k,v)=>{m.set(k,v)},delete:async k=>m.delete(k),list:async({prefix})=>new Map([...m].filter(([k])=>k.startsWith(prefix))),transaction:async f=>f(this)};}
test('v181 · recordatorios: noche anterior, 3 h, fichar entrada y cierre del día',async()=>{
 const st=mem({
  'office/users/u1':{id:'u1',role:'worker',workerId:'w1',active:true},
  'office/users/u2':{id:'u2',role:'worker',workerId:'w2',active:true},
  'office/services/s1':{id:'s1',name:'BRUNO MARS',venue:'Estadi',status:'planned'},
  'office/assignments/a1':{id:'a1',serviceId:'s1',workerId:'w1',date:'2027-03-02',start:'18:00',end:'23:00',status:'confirmed',role:'HAND B'},
  'office/assignments/a2':{id:'a2',serviceId:'s1',workerId:'w2',date:'2027-03-02',start:'18:00',end:'23:00',status:'confirmed',role:'CREW HEAD'},
 });
 const sent=k=>st.m.has('office/reminders/'+k);
 await shiftReminders(st,{},null,madridMs('2027-03-01','21:50'));assert.ok(!sent('eve-a1'),'antes de las 22:00 nada');
 await shiftReminders(st,{},null,madridMs('2027-03-01','22:02'));assert.ok(sent('eve-a1')&&sent('eve-a2'));
 await shiftReminders(st,{},null,madridMs('2027-03-02','15:01'));assert.ok(sent('h3-a1'));
 await shiftReminders(st,{},null,madridMs('2027-03-02','17:46'));assert.ok(sent('in15-a1'));
 await shiftReminders(st,{},null,madridMs('2027-03-02','22:00'));assert.ok(!sent('close-s1|2027-03-02'),'aún no ha acabado');
 await shiftReminders(st,{},null,madridMs('2027-03-02','23:04'));assert.ok(sent('close-s1|2027-03-02'),'aviso de cierre al Crew Head');
});

test('v209 · al acabar el turno se avisa al trabajador para fichar la salida, con botón de acción', async()=>{
 const {shiftReminders}=await import('../src/push.mjs');
 const m=new Map();const st={get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),list:async({prefix=''}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)))};
 m.set('office/users/u1',{id:'u1',role:'worker',workerId:'w1'});
 m.set('office/services/s1',{id:'s1',name:'CONCIERTO',status:'confirmed'});
 m.set('office/assignments/a1',{id:'a1',serviceId:'s1',workerId:'w1',status:'confirmed',date:'2026-12-20',start:'08:00',end:'16:00',checkIn:'2026-12-20T07:00:00Z'});
 const sent=[];const env={};
 const now=Date.parse('2026-12-20T15:10:00Z');// 16:10 en Madrid
 const push=await import('../src/push.mjs');
 const r=await shiftReminders(st,env,async(url,o)=>{sent.push(o);return new Response('{}');},now);
 const out=[...m.keys()].filter(k=>k.startsWith('office/reminders/out-a1'));
 assert.ok(out.length>=1,'marca el aviso de salida');assert.equal(r.sent,1);
 assert.equal((await shiftReminders(st,env,async()=>new Response('{}'),now)).sent,0,'no repite el mismo aviso');
});

test('v212 · bolo sin coordinador: más avisos de entrada y salida; con coordinador, él recibe la lista de quién no ha fichado la salida', async()=>{
 const {shiftReminders}=await import('../src/push.mjs');
 const mk=()=>{const m=new Map();return {m,st:{get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),list:async({prefix=''}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)))}};};
 const ok=async()=>new Response('{}');
 /* sin coordinador: entrada a −15, 0 y +10 */
 let {m,st}=mk();m.set('office/users/u1',{id:'u1',role:'worker',workerId:'w1'});m.set('office/services/s1',{id:'s1',name:'BOLO',status:'confirmed'});
 m.set('office/assignments/a1',{id:'a1',serviceId:'s1',workerId:'w1',status:'confirmed',date:'2026-12-20',start:'08:00',end:'16:00'});
 let n=0;for(const t of ['06:46','07:00','07:12','07:20'])n+=(await shiftReminders(st,{},ok,Date.parse('2026-12-20T'+t+':00Z'))).sent;
 assert.equal(n,3,'−15, 0 y +10 min');
 /* salida sin coordinador: 0, 10, 30, 60, 120 */
 m.set('office/assignments/a1',{...m.get('office/assignments/a1'),checkIn:'2026-12-20T07:05:00Z'});n=0;
 for(const t of ['15:01','15:11','15:31','16:01','17:01','17:30'])n+=(await shiftReminders(st,{},ok,Date.parse('2026-12-20T'+t+':00Z'))).sent;
 assert.equal(n,5);
 /* con coordinador: salida 0, 30, 120 al trabajador y una lista al coordinador a los 20 min */
 ({m,st}=mk());m.set('office/users/u1',{id:'u1',role:'worker',workerId:'w1'});m.set('office/users/uc',{id:'uc',role:'worker',workerId:'wc'});m.set('office/workers/w1',{id:'w1',name:'LAURA'});
 m.set('office/services/s1',{id:'s1',name:'SHOW',status:'confirmed',coordinatorId:'uc'});
 m.set('office/assignments/a1',{id:'a1',serviceId:'s1',workerId:'w1',status:'confirmed',date:'2026-12-20',start:'08:00',end:'16:00',checkIn:'2026-12-20T07:00:00Z'});
 const got=[];const cap=async(u,o)=>{got.push(JSON.parse(o.body||'{}'));return new Response('{}');};
 const titles=[];for(const t of ['15:01','15:11','15:21','15:31','17:01']){const before=[...m.keys()].length;await shiftReminders(st,{},ok,Date.parse('2026-12-20T'+t+':00Z'));}
 const keys=[...m.keys()].filter(k=>k.startsWith('office/reminders/'));
 assert.ok(keys.some(k=>k.includes('coordout-s1-2026-12-20-uc')),'lista al coordinador');
 assert.deepEqual(keys.filter(k=>k.includes('out-a1-')).map(k=>k.split('-').pop()).sort(),['0','120','30']);
});
