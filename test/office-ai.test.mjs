import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyFacts,dailySummary,settlementCheck,quoteDraft,workerFacts,workerReport,writeMessage} from '../src/office-ai.mjs';
const T='2026-12-27';
const data={services:[{id:'s1',name:'CONCIERTO',clientId:'c1',date:T,endDate:T,status:'confirmed'}],orderLines:[{id:'l1',serviceId:'s1',date:T},{id:'l2',serviceId:'s1',date:T}],
 assignments:[{id:'a1',serviceId:'s1',orderLineId:'l1',workerId:'w1',status:'confirmed',date:'2026-12-20',start:'08:00',end:'16:00',checkIn:'2026-12-20T07:00:00Z',checkOut:'2026-12-21T00:30:00Z',costRate:9.3,chargeRate:18,workerHours:16,clientHours:8,ratingPuntualidad:2,ratingActitud:4,ratingUniformidad:4},
  {id:'a2',serviceId:'s1',orderLineId:'x',workerId:'w1',status:'confirmed',date:'2026-12-20',start:'10:00',end:'12:00',costRate:0,chargeRate:18}],
 incidents:[{id:'i1',workerId:'w1',type:'delay',lateMinutes:20,createdAt:'2026-12-10T08:00:00Z',description:'tarde',status:'open'}],documents:[],clientRequests:[{id:'r1',status:'pending',type:'quote',title:'Feria',clientId:'c1'}],invoices:[{id:'f1',status:'issued',dueDate:'2026-12-01',number:'F-1',clientId:'c1'}],
 workers:[{id:'w1',name:'LAURA'}],clients:[{id:'c1',name:'LIVE'}],offers:[],tariffs:[]};
const R=async k=>structuredClone(data[k]||[]);
test('v207 · resumen diario: huecos, peticiones y facturas vencidas (sin IA, texto calculado)', async()=>{
 const f=await dailyFacts(R,T);const svc=f.items.find(i=>i.kind==='service');assert.match(svc.detail,/1 hueco sin cubrir/);assert.equal(svc.when,'Hoy');assert.equal(svc.prio,1);
 assert.equal(f.counts.requests,1);assert.equal(f.counts.overdue,1);
 const t=await dailySummary({},f);assert.match(t,/Hoy · CONCIERTO/);assert.match(t,/F-1/);
});
test('v207 · revisión de liquidación: fichaje largo, horas pagadas > facturadas, tarifa 0 y solape', async()=>{
 const r=await settlementCheck({},R,'s1');const txt=r.issues.map(i=>i.text).join(' | ');
 assert.match(txt,/posible salida olvidada/);assert.match(txt,/solo se facturan 8/);assert.match(txt,/Tarifa del trabajador a 0/);assert.match(txt,/Solapa/);assert.equal(r.issues[0].level,'high');
});
test('v207 · presupuesto desde un mensaje: la IA devuelve líneas válidas del catálogo', async()=>{
 const env={AI:{run:async()=>({response:'{"nombre":"Montaje feria","lineas":[{"cantidad":2,"categoria":"hand-b","pide":"hands","fecha":"2026-12-28","inicio":"8:00","fin":"18:00","tipo":"montaje"},{"cantidad":1,"categoria":"inventada","fecha":"mal"}],"dudas":["¿Dirección?"]}'})}};
 const d=await quoteDraft(env,{text:'Necesito dos hands para mañana de 8 a 18h',catalog:[{id:'hand-b',name:'HAND B'}],today:T});
 assert.equal(d.staffPlan[0].quantity,2);assert.equal(d.staffPlan[0].categoryId,'hand-b');assert.equal(d.staffPlan[0].start,'08:00');assert.equal(d.staffPlan[0].serviceType,'MONTAJE');
 assert.equal(d.staffPlan[1].categoryId,'');assert.equal(d.staffPlan[1].date,'');assert.deepEqual(d.questions,['¿Dirección?']);
});
test('v207 · informe de fiabilidad y redacción de mensajes', async()=>{
 const f=await workerFacts(R,'w1',T);assert.equal(f.delays,1);const r=await workerReport({},f);assert.ok(['alta','media','baja'].includes(r.level));
 let seen;const env={AI:{run:async(m,i)=>{seen=i.messages[1].content;return {response:'Hola Laura, ¿puedes venir mañana a las 8?'};}}};
 const t=await writeMessage(env,{instruction:'pregúntale si puede venir mañana a las 8',recipient:'LAURA',history:[{mine:false,text:'hola'}],mode:'write'});
 assert.match(t,/mañana/);assert.match(seen,/LAURA/);
});
test('v210 · texto de un PowerPoint y test generado con IA a partir de él', async()=>{
 const {pptxText,courseQuestions}=await import('../src/office-ai.mjs');
 const bytes=Uint8Array.from(atob('UEsDBBQAAAAIAOKim10rhCYSBgAAAAQAAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbLOp0LcDAFBLAwQUAAAACADioptdyRfNfUEAAABOAAAAFQAAAHBwdC9zbGlkZXMvc2xpZGUyLnhtbLMpsCrOSbGzSbQqsQstTlQozkzNLShKVUjNUUhOLE7Ot9EHyYClKxXSSxPzSlKLFdQScwusFZLySxKLofL6EGMAUEsDBBQAAAAIAOKim10lw43jKwAAAC8AAAAVAAAAcHB0L3NsaWRlcy9zbGlkZTEueG1ssymwKs5JsbNJtCqxC05NLy3KTElMUUjNU8jNzytJzEotttEHSdnoQ9QBAFBLAQIUAxQAAAAIAOKim10rhCYSBgAAAAQAAAATAAAAAAAAAAAAAACAAQAAAABbQ29udGVudF9UeXBlc10ueG1sUEsBAhQDFAAAAAgA4qKbXckXzX1BAAAATgAAABUAAAAAAAAAAAAAAIABNwAAAHBwdC9zbGlkZXMvc2xpZGUyLnhtbFBLAQIUAxQAAAAIAOKim10lw43jKwAAAC8AAAAVAAAAAAAAAAAAAACAAasAAABwcHQvc2xpZGVzL3NsaWRlMS54bWxQSwUGAAAAAAMAAwDHAAAACQEAAAAA'),c=>c.charCodeAt(0));
 const t=await pptxText(bytes);assert.equal(t,'Diapositiva 1: Seguridad en montajes\nDiapositiva 2: Usa siempre el casco y guantes & botas');
 let seen;const env={AI:{run:async(m,i)=>{seen=i.messages.at(-1).content;return {response:'{"preguntas":[{"q":"¿Qué EPI es obligatorio?","opciones":["Casco","Gorra","Nada"],"correcta":0},{"q":"mala","opciones":["solo una"],"correcta":0},{"q":"fuera","opciones":["a","b"],"correcta":5}]}'};}}};
 const qs=await courseQuestions(env,{name:'Montaje',description:'',slides:t,count:3});
 assert.equal(qs.length,1);assert.deepEqual(qs[0],{q:'¿Qué EPI es obligatorio?',options:['Casco','Gorra','Nada'],correct:0});assert.match(seen,/casco/);
});
test('v210 · NOVA IA oficina: el contexto incluye servicios con huecos, facturas vencidas y peticiones', async()=>{
 const {officeContext,officeAnswer}=await import('../src/office-ai.mjs');
 const ctx=await officeContext(R,new Date(T+'T10:00:00Z'));
 assert.match(ctx,/CONCIERTO \(LIVE\) · 1\/2 cubiertos · faltan 1/);assert.match(ctx,/PETICIONES[\s\S]*Feria/);assert.match(ctx,/FACTURAS[\s\S]*VENCIDA/);assert.match(ctx,/LAURA/);
 let sys;const env={AI:{run:async(m,i)=>{sys=i.messages[0].content;return {response:'El CONCIERTO tiene 1 hueco.'};}}};
 assert.equal(await officeAnswer(env,ctx,[],'¿huecos?',null),'El CONCIERTO tiene 1 hueco.');assert.match(sys,/NUNCA digas que no tienes acceso/);
});
test('v211 · NOVA IA oficina contesta sola lo habitual: fechas, disponibilidad, huecos, facturas', async()=>{
 const {parseDays,officeQuick}=await import('../src/office-ai.mjs');
 assert.deepEqual(parseDays('SABADO 2',T),['2027-01-02']);assert.deepEqual(parseDays('quién está disponible mañana',T),['2026-12-28']);
 assert.deepEqual(parseDays('el 2 de enero',T),['2027-01-02']);assert.deepEqual(parseDays('el sábado',T),['2027-01-02']);assert.deepEqual(parseDays('hoy',T),[T]);
 const d2=structuredClone(data);d2.workers=[{id:'w1',name:'LAURA'},{id:'w2',name:'PEP'},{id:'w3',name:'ANA'}];d2.availability=[{workerId:'w2',date:'2027-01-02',status:'available'},{workerId:'w3',date:'2027-01-02',status:'unavailable'}];
 const R2=async k=>structuredClone(d2[k]||[]),now=new Date(T+'T20:00:00Z');
 const a=await officeQuick(R2,'¿Quién está disponible el sábado 2?',now);assert.match(a,/sábado 2 de enero/);assert.match(a,/- PEP/);assert.doesNotMatch(a,/ANA\n/);
 assert.match(await officeQuick(R2,'¿Qué servicios tienen huecos?',now),/CONCIERTO.*faltan \*\*1\*\*/);
 assert.match(await officeQuick(R2,'facturas vencidas',now),/F-1/);
 assert.equal(await officeQuick(R2,'redacta un correo para el cliente',now),null);
});
import { assistantContext as v226ctx } from '../src/assistant.mjs';
test('v226 · Nova solo da los teléfonos oficiales (guardia 670 514 308), no el de la ficha de configuración', () => {
  const ctx = v226ctx({ user: { name: 'Fran', workerId: 'w1' }, company: { phone: '663537861', emergencyPhone: '600000000' }, assignments: [] });
  assert.match(ctx, /guardia[^·]*670 514 308/); assert.match(ctx, /93 207 00 53/);
  assert.doesNotMatch(ctx, /663537861|600000000/);
});
