globalThis.NOVA_CLOCK_WINDOW_OFF=true;globalThis.NOVA_SKIP_ONEOFF=true;
import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficeApi} from '../src/office.mjs';
import {aiIncidents} from '../src/incident-ai.mjs';

const token='incident-ai-setup-secret-long-enough';
function database(){const data=new Map();let gate=Promise.resolve();
 const ops=m=>({get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),list:async({prefix='',reverse=false,limit=1e9}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>reverse?b.localeCompare(a):a.localeCompare(b)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))});
 return {...ops(data),transaction:fn=>{const prev=gate;let release;gate=new Promise(r=>release=r);return prev.then(async()=>{const copy=new Map(structuredClone([...data]));try{const result=await fn(ops(copy));data.clear();for(const [k,v] of copy)data.set(k,v);return result;}finally{release();}});}};}
async function setup(env){
 const db=database(),api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token,...env});
 const call=async(op,body,cookie='')=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin:'https://nova.test','content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));return {status:r.status,body:await r.json(),cookie:(r.headers.get('set-cookie')||'').split(';')[0]};};
 const g=(await call('setup',{setupToken:token,username:'gestor',name:'Gestor',password:'password-long-enough'})).cookie;
 const save=async(kind,record)=>{const r=await call('save',{kind,record},g);assert.equal(r.status,200,JSON.stringify(r.body));return r.body.record;};
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(new Date());
 const client=await save('clients',{name:'Cliente',taxId:'B1',address:'BCN'});
 const svc=await save('services',{name:'CONCIERTO',clientId:client.id,venue:'Palau',date:today,endDate:today,start:'08:00',end:'20:00',required:2});
 const w=await save('workers',{name:'LAURA MARTIN',specialty:'HAND',costRate:9.3,createAccess:false});
 const blk=(await call('service-block-save',{record:{serviceId:svc.id,serviceType:'MONTAJE',date:today,endDate:today,start:'08:00',end:'16:00'},categories:[{categoryId:'HAND B',quantity:1}]},g)).body;
 await save('assignments',{serviceId:svc.id,orderLineId:blk.positions[0].id,workerId:w.id,categoryId:'HAND B',costRate:9.3,chargeRate:18.6,status:'confirmed'});
 return {db,call,g,svc,w,today};
}

test('v202 · retraso: exige la hora de llegada y calcula los minutos tarde', async()=>{
 const f=await setup();
 const no=await f.call('incident-report',{serviceId:f.svc.id,workerId:f.w.id,type:'delay',severity:'low',description:'Llega tarde'},f.g);
 assert.equal(no.status,400);assert.match(no.body.error,/hora/);
 const ok=await f.call('incident-report',{serviceId:f.svc.id,workerId:f.w.id,type:'delay',severity:'low',description:'Llega tarde',arrivedAt:'08:25'},f.g);
 assert.equal(ok.status,200,JSON.stringify(ok.body));
 assert.equal(ok.body.record.arrivedAt,'08:25');assert.equal(ok.body.record.scheduledStart,'08:00');assert.equal(ok.body.record.lateMinutes,25);
});

test('v202 · NOVA IA: valora, anota en la ficha, avisa y pregunta al coordinador; con su respuesta vuelve a analizar', async()=>{
 const prompts=[];let answer={importancia:'alta',resumen:'Rotura de una mesa del catering',pasar_a_oficina:true,motivo_oficina:'Daños en mobiliario',anotar_en_perfil:true,nota_perfil:'Rompió una mesa del catering por descuido (26/12).',preguntar:true,pregunta:'¿Qué mesa era y quién es el proveedor?'};
 const AI={run:async(model,input)=>{prompts.push(input.messages[1].content);return {response:JSON.stringify(answer)};}};
 const f=await setup({AI});
 const r=await f.call('incident-report',{serviceId:f.svc.id,workerId:f.w.id,type:'material',severity:'medium',description:'Ha roto una mesa al moverla'},f.g);
 assert.equal(r.status,200);
 await new Promise(r=>setTimeout(r,40));const st=await aiIncidents(f.db,{AI},async()=>new Response('{}'));assert.equal(st.done,0,'v218: ya se analizó al momento al guardarla');
 let inc=await f.db.get('office/incidents/'+r.body.record.id);
 assert.equal(inc.ai.importance,'high');assert.equal(inc.ai.state,'asked');assert.equal(inc.ai.noted,true);assert.match(inc.ai.question,/mesa/);
 assert.match(prompts[0],/Ha roto una mesa/);
 const w=await f.db.get('office/workers/'+f.w.id);assert.match(w.internalNotes,/\[NOVA IA .*Rompió una mesa/);
 // el coordinador responde → segundo análisis, sin repetir la nota ni volver a preguntar
 const a=await f.call('incident-ai-answer',{id:inc.id,answer:'Mesa plegable del proveedor Eventos Sur, unos 80 €'},f.g);assert.equal(a.status,200,JSON.stringify(a.body));
 answer={...answer,resumen:'Mesa plegable de Eventos Sur rota (≈80 €)',preguntar:true,pregunta:'otra'};
 await new Promise(r=>setTimeout(r,40));await aiIncidents(f.db,{AI},async()=>new Response('{}'));
 inc=await f.db.get('office/incidents/'+inc.id);
 assert.equal(inc.ai.state,'done');assert.match(inc.ai.summary,/Eventos Sur/);assert.match(prompts[1],/Respuesta del coordinador: «Mesa plegable/);
 const w2=await f.db.get('office/workers/'+f.w.id);assert.equal((w2.internalNotes.match(/NOVA IA/g)||[]).length,1);
 assert.equal((await f.call('incident-ai-answer',{id:inc.id,answer:'x'},f.g)).status,409);
});

test('v202 · sin proveedor de IA se usan reglas: 3 retrasos en 60 días se anotan en la ficha', async()=>{
 const f=await setup();
 for(const t of ['08:10','08:20','08:40'])assert.equal((await f.call('incident-report',{serviceId:f.svc.id,workerId:f.w.id,type:'delay',severity:'low',description:'Tarde',arrivedAt:t},f.g)).status,200);
 await new Promise(r=>setTimeout(r,60));await aiIncidents(f.db,{},async()=>new Response('{}'),10);
 const w=await f.db.get('office/workers/'+f.w.id);assert.match(w.internalNotes||'',/3 retrasos/);assert.equal((w.internalNotes.match(/NOVA IA/g)||[]).length,1);
});
