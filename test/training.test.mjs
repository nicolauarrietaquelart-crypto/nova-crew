globalThis.NOVA_CLOCK_WINDOW_OFF=true;globalThis.NOVA_SKIP_ONEOFF=true;
import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficeApi} from '../src/office.mjs';
import {PART} from '../src/training.mjs';
const token='training-setup-secret-long-enough-xx';
function database(){const data=new Map();let gate=Promise.resolve();
 const ops=m=>({get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),list:async({prefix='',reverse=false,limit=1e9}={})=>new Map([...m].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>reverse?b.localeCompare(a):a.localeCompare(b)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))});
 return {...ops(data),transaction:fn=>{const prev=gate;let release;gate=new Promise(r=>release=r);return prev.then(async()=>{const copy=new Map(structuredClone([...data]));try{const result=await fn(ops(copy));data.clear();for(const [k,v] of copy)data.set(k,v);return result;}finally{release();}});}};}
async function setup(){
 const db=database(),api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token});
 const call=async(op,body,cookie='',q='')=>{const r=await api(new Request('https://nova.test/api/office/'+op+q,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{origin:'https://nova.test','content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}));const ct=r.headers.get('content-type')||'';return {status:r.status,body:ct.includes('json')?await r.json():await r.arrayBuffer(),cookie:(r.headers.get('set-cookie')||'').split(';')[0],headers:r.headers};};
 const g=(await call('setup',{setupToken:token,username:'gestor',name:'Gestor',password:'password-long-enough'})).cookie;
 const mk=async n=>{const w=(await call('save',{kind:'workers',record:{name:n,specialty:'HAND',costRate:9.3,createAccess:false}},g)).body.record;await call('user',{record:{username:n.toLowerCase(),name:n,role:'worker',workerId:w.id,password:'secret-password-'+n}},g);return {w,c:(await call('login',{username:n.toLowerCase(),password:'secret-password-'+n})).cookie};};
 return {call,g,a:await mk('ANA'),b:await mk('BEA')};
}
test('v204 · «Montaje y eventos» está asignado a todos y el trabajador no recibe las respuestas', async()=>{
 const f=await setup();const st=(await f.call('state',null,f.a.c)).body;
 const c=st.courses.find(x=>x.id==='course-montaje-eventos');assert.ok(c);assert.ok(c.questions.length>=5);assert.equal(c.questions[0].correct,undefined);
 const m=(await f.call('state',null,f.g)).body.courses.find(x=>x.id==='course-montaje-eventos');assert.equal(typeof m.questions[0].correct,'number');
 assert.equal((await f.call('course-delete',{id:'course-montaje-eventos'},f.g)).status,409);
});
test('v204 · curso nuevo con presentación en partes, asignación y test corregido en el servidor', async()=>{
 const f=await setup();
 const bytes=new Uint8Array(PART*3/4+1000);bytes.set([0x25,0x50,0x44,0x46,0x2d]);let bin='';for(const x of bytes)bin+=String.fromCharCode(x);const b64=Buffer.from(bin,'binary').toString('base64');
 const p1=await f.call('course-upload',{index:0,total:2,name:'Carretilla.pdf',content:b64.slice(0,PART)},f.g);assert.equal(p1.status,200,JSON.stringify(p1.body));
 const p2=await f.call('course-upload',{index:1,total:2,name:'Carretilla.pdf',uploadId:p1.body.uploadId,content:b64.slice(PART)},f.g);assert.equal(p2.body.done,true);assert.equal(p2.body.size,bytes.length);
 const saved=await f.call('course-save',{name:'Carretillero',description:'Uso seguro',assignAll:false,workerIds:[f.a.w.id],passScore:50,fileId:p2.body.fileId,questions:[{q:'¿Cinturón?',options:['Sí','No'],correct:0},{q:'¿Velocidad?',options:['Rápido','Despacio'],correct:1}]},f.g);
 assert.equal(saved.status,200,JSON.stringify(saved.body));const id=saved.body.record.id;
 assert.ok((await f.call('state',null,f.a.c)).body.courses.some(c=>c.id===id));assert.ok(!(await f.call('state',null,f.b.c)).body.courses.some(c=>c.id===id));
 const file=await f.call('course-file',null,f.a.c,'?id='+id);assert.equal(file.status,200);assert.equal(file.body.byteLength,bytes.length);assert.equal(file.headers.get('content-type'),'application/pdf');
 assert.equal((await f.call('course-file',null,f.b.c,'?id='+id)).status,403);
 assert.equal((await f.call('course-submit',{courseId:id,answers:[0,1]},f.b.c)).status,403);
 const bad=await f.call('course-submit',{courseId:id,answers:[1,0]},f.a.c);assert.equal(bad.body.result.score,0);assert.equal(bad.body.result.passed,false);
 const ok=await f.call('course-submit',{courseId:id,answers:[0,1]},f.a.c);assert.equal(ok.body.result.passed,true);assert.equal(ok.body.record.attempts.length,2);assert.ok(ok.body.record.passedAt);
 assert.equal((await f.call('course-save',{name:'X',questions:[{q:'a',options:['1','2'],correct:5}]},f.g)).status,400);
});
