import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantContext,assistantAnswer} from '../src/assistant.mjs';
const st={user:{name:'LAURA MARTIN',workerId:'w1'},company:{name:'Penny Wise',phone:'930000000'},
 services:[{id:'s1',name:'CONCIERTO ROSALÍA',venue:'Palau Sant Jordi',uniform:'Negro completo',epi:'Botas de seguridad',employeeNotes:'Entrada por la puerta 5',callTime:'07:45',clientCatering:false}],
 assignments:[{id:'a1',workerId:'w1',serviceId:'s1',date:'2099-01-10',start:'08:00',end:'16:00',status:'pending',role:'HAND B',coordinator:{name:'PEPE',phone:'600'}},
  {id:'a2',workerId:'otro',serviceId:'s1',date:'2099-01-10',start:'08:00',end:'16:00',status:'confirmed'}]};
test('v203 · Nova: el contexto lleva solo los turnos del trabajador con qué llevar, lugar y coordinador', ()=>{
 const c=assistantContext(st);
 assert.match(c,/CONCIERTO ROSALÍA/);assert.match(c,/uniforme: Negro completo/);assert.match(c,/EPI: Botas/);assert.match(c,/puerta 5/);assert.match(c,/coordinador: PEPE \(600\)/);assert.match(c,/pendiente de que confirmes/);assert.match(c,/llevar comida/);
 assert.equal((c.match(/CONCIERTO ROSALÍA/g)||[]).length,1,'no incluye turnos de otros');
});
test('v203 · Nova: usa Workers AI con los datos como contexto', async()=>{
 let seen;const env={AI:{run:async(m,i)=>{seen=i;return {response:'Tu próximo turno es el 10 de enero a las 8:00 en el Palau Sant Jordi.'}}}};
 const r=await assistantAnswer(env,st,[{role:'user',content:'hola'},{role:'assistant',content:'¡Hola!'}],'¿Cuándo trabajo?');
 assert.match(r,/Palau/);assert.match(seen.messages[0].content,/Nova/);assert.match(seen.messages[0].content,/CONCIERTO ROSALÍA/);assert.equal(seen.messages.at(-1).content,'¿Cuándo trabajo?');
});
test('v203 · Nova sin IA configurada responde lo básico', async()=>{
 const r=await assistantAnswer({},st,[],'¿Cuándo es mi próximo servicio?');assert.match(r,/CONCIERTO ROSALÍA|10 de enero/i);
});
