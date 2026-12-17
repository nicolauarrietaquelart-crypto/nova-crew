import test from 'node:test';
import assert from 'node:assert/strict';
import { notesFrom } from '../src/push.mjs';

const store=init=>{const m=new Map(Object.entries(init));return {get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),list:async({prefix=''}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)))};};
const base={
 'office/users/g1':{id:'g1',role:'manager',name:'GESTORA'},
 'office/users/g2':{id:'g2',role:'manager',name:'NICOLAU',workerId:'w2'},
 'office/users/u1':{id:'u1',role:'worker',name:'LAURA',workerId:'w1'},
 'office/users/c1':{id:'c1',role:'client',clientId:'cl1'},
 'office/chatMutes/g1':{'c:cl1':true},
};
test('v200 · las peticiones de clientes llegan a toda la oficina, aunque tenga silenciado el chat del cliente', async()=>{
 const notes=await notesFrom(store(base),{id:'c1'},[{kind:'clientRequests',prev:null,next:{id:'r1',type:'quote',status:'pending',clientId:'cl1',title:'Concierto'}}]);
 assert.equal(notes.length,1);assert.deepEqual(notes[0].userIds.sort(),['g1','g2']);
});
test('v200 · oficina + trabajador recibe los avisos de trabajador (asignaciones y mensajes de compañeros)', async()=>{
 const s=store(base);
 const a=await notesFrom(s,{id:'g1'},[{kind:'assignments',prev:null,next:{id:'a1',workerId:'w2',serviceId:'s1',status:'pending',date:'2026-12-20',start:'08:00',end:'16:00'}}]);
 assert.deepEqual(a[0].userIds,['g2']);
 const m=await notesFrom(s,{id:'u1'},[{kind:'messages',prev:null,next:{id:'m1',senderId:'u1',recipientId:'g2',content:'Hola'}}]);
 assert.deepEqual(m[0]?.userIds,['g2']);
 const m2=await notesFrom(s,{id:'u1'},[{kind:'messages',prev:null,next:{id:'m2',senderId:'u1',recipientId:'g1',content:'Hola'}}]);
 assert.equal(m2.length,0,'la oficina pura sigue con los chats de trabajadores silenciados por defecto');
});
