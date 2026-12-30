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
import {encryptPayload} from '../src/push.mjs';
const S=globalThis.crypto.subtle,b64u=b=>Buffer.from(b).toString('base64url'),unb=s=>new Uint8Array(Buffer.from(s,'base64url'));
async function hk(salt,ikm,info,n){const k=await S.importKey('raw',ikm,'HKDF',false,['deriveBits']);return new Uint8Array(await S.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,n*8));}
async function browserSub(){const kp=await S.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);const auth=crypto.getRandomValues(new Uint8Array(16));const pub=new Uint8Array(await S.exportKey('raw',kp.publicKey));return {kp,auth,pub,sub:{endpoint:'https://push.example.com/send/'+Math.random().toString(36).slice(2),keys:{p256dh:b64u(pub),auth:b64u(auth)}}};}
/* Descifrado como lo haría el navegador (RFC 8291), para comprobar el cifrado. */
async function decrypt(b,body){const salt=body.slice(0,16),idlen=body[20],asPub=body.slice(21,21+idlen),ct=body.slice(21+idlen);const asKey=await S.importKey('raw',asPub,{name:'ECDH',namedCurve:'P-256'},false,[]);const shared=new Uint8Array(await S.deriveBits({name:'ECDH',public:asKey},b.kp.privateKey,256));const te=new TextEncoder();const ikm=await hk(b.auth,shared,new Uint8Array([...te.encode('WebPush: info\0'),...b.pub,...asPub]),32);const cek=await hk(salt,ikm,te.encode('Content-Encoding: aes128gcm\0'),16),nonce=await hk(salt,ikm,te.encode('Content-Encoding: nonce\0'),12);const k=await S.importKey('raw',cek,'AES-GCM',false,['decrypt']);const pt=new Uint8Array(await S.decrypt({name:'AES-GCM',iv:nonce},k,ct));return new TextDecoder().decode(pt.slice(0,pt.lastIndexOf(2)));}
test('v87 · payload encryption follows RFC 8291 (a browser can decrypt it)',async()=>{
 const b=await browserSub();const body=await encryptPayload(b.sub,JSON.stringify({title:'Hola',body:'Prueba ñ'}));
 assert.deepEqual(JSON.parse(await decrypt(b,body)),{title:'Hola',body:'Prueba ñ'});
});
test('v87 · subscriptions receive signed, encrypted pushes for messages, offers, quotes and client messages',async()=>{
 const db=database(),sent=[];const api=createOfficeApi(db,{NOVA_SETUP_TOKEN:token,__pushFetch:async(url,init)=>{sent.push({url,init});return new Response(null,{status:201});}});
 const call=async(op,body,cookie='',method)=>{const r=await api(new Request('https://nova.test/api/office/'+op,{method:method||(body?'POST':'GET'),headers:{origin:'https://nova.test','content-type':'application/json',...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined}));const set=r.headers.get('set-cookie');return {status:r.status,body:await r.json(),cookie:set?set.split(';')[0]:''};};
 const g=(await call('setup',{setupToken:token,username:'gestor',name:'Nicolau',password:'gestor-password-123'})).cookie;
 await call('settings',{record:{name:'NOVA',taxId:'B1',address:'X',email:'a@b.c',invoicePrefix:'N',vat:21,paymentDays:30}},g);
 const key=(await call('push-key',null,g)).body.publicKey;assert.equal(unb(key).length,65);
 assert.equal((await call('push-key',null,g)).body.publicKey,key,'stable VAPID key');
 const reg=await call('client-register',{company:'Acme SL',contact:'Ana',email:'a@acme.es',phone:'600',taxId:'b1',username:'Acme',password:'client-pass-1234'});const c=reg.cookie;
 const gb=await browserSub(),cb=await browserSub();
 {const r1=await call('push-subscribe',{subscription:gb.sub},g);assert.equal(r1.status,200,JSON.stringify(r1.body));}assert.equal((await call('push-subscribe',{subscription:cb.sub},c)).status,200);
 assert.equal((await call('push-subscribe',{subscription:{endpoint:'http://bad'}},g)).status,400);
 sent.length=0;await call('client-message',{text:'¿Llega el camión a las 8?'},c);
 assert.equal(sent.length,1);assert.equal(sent[0].url,gb.sub.endpoint);
 const h=sent[0].init.headers;assert.equal(h['Content-Encoding'],'aes128gcm');assert.match(h.Authorization,/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=/);
 const jwt=h.Authorization.slice(8).split(',')[0].split('.');const pk=await S.importKey('raw',unb(key),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 assert.ok(await S.verify({name:'ECDSA',hash:'SHA-256'},pk,unb(jwt[2]),new TextEncoder().encode(jwt[0]+'.'+jwt[1])),'VAPID signature valid');
 assert.equal(JSON.parse(Buffer.from(jwt[1],'base64url')).aud,'https://push.example.com');
 const msg=JSON.parse(await decrypt(gb,new Uint8Array(sent[0].init.body)));assert.match(msg.title,/Mensaje de cliente/);assert.match(msg.body,/camión/);
 sent.length=0;const st=(await call('state',null,c)).body;await call('client-message-reply',{clientId:st.client.id,text:'Sí, a las 8'},g);
 assert.equal(sent.length,1);assert.equal(sent[0].url,cb.sub.endpoint);{const pl=JSON.parse(await decrypt(cb,new Uint8Array(sent[0].init.body)));assert.equal(pl.title,'Nuevo mensaje','v248 · sin emojis');assert.equal(pl.url,'/cliente#chat','v97 · el aviso abre el chat');}
 // gone subscriptions are cleaned up
 const api2Fetch=async()=>new Response(null,{status:410});sent.length=0;
 const {deliver}=await import('../src/push.mjs');await deliver(db,{},[{userIds:[(await call('state',null,c)).body.client&&[...(await db.list({prefix:'office/pushSubs/'})).values()].find(s=>s.endpoint===cb.sub.endpoint).userId],title:'x',body:'y'}],api2Fetch);
 assert.ok(![...(await db.list({prefix:'office/pushSubs/'})).values()].some(s=>s.endpoint===cb.sub.endpoint),'410 removes the subscription');
 sent.length=0;const t=await call('push-test',{},g);assert.equal(t.status,200,JSON.stringify(t.body));assert.equal(t.body.sent,1);assert.equal(JSON.parse(await decrypt(gb,new Uint8Array(sent[0].init.body))).title,'Aviso de prueba');
 const ps=(await call('push-status',null,g)).body;assert.equal(ps.devices.length,1);assert.ok(ps.log.length>=1);
 assert.equal((await call('push-unsubscribe',{endpoint:gb.sub.endpoint},g)).status,200);assert.equal((await db.list({prefix:'office/pushSubs/'})).size,0);
});
import {notesFrom,urgentReminders} from '../src/push.mjs';
test('v90 · workers are told when they are removed or their shift changes; urgent offers repeat every 2 minutes until covered',async()=>{
 const db=database();
 await db.put('office/users/u1',{id:'u1',role:'worker',workerId:'w1',active:true,name:'Pau'});await db.put('office/users/m',{id:'m',role:'manager',active:true,name:'Fran'});
 await db.put('office/services/s1',{id:'s1',name:'Rosalía'});
 const base={id:'a1',workerId:'w1',serviceId:'s1',date:'2030-05-01',start:'08:00',end:'16:00',status:'confirmed',categoryId:'HB',role:'HAND B',team:''};
 let n=await notesFrom(db,{id:'m'},[{kind:'assignments',prev:base,next:{...base,status:'rejected',withdrawn:true}}]);
 assert.equal(n.length,1);assert.match(n[0].title,/Servicio cancelado/);assert.deepEqual(n[0].userIds,['u1']);
 n=await notesFrom(db,{id:'m'},[{kind:'assignments',prev:base,next:{...base,archived:true}}]);assert.match(n[0].title,/Servicio cancelado/);
 n=await notesFrom(db,{id:'m'},[{kind:'assignments',prev:base,next:{...base,team:'Escenario 2'}}]);assert.equal(n[0].title,'Cambio en tu servicio');
 n=await notesFrom(db,{id:'m'},[{kind:'assignments',prev:base,next:{...base,start:'09:00'}}]);assert.match(n[0].title,/Cambio de horario/);
 await db.put('office/assignments/a1',base);
 n=await notesFrom(db,{id:'m'},[{kind:'services',prev:{id:'s1',name:'Rosalía',venue:'Palau'},next:{id:'s1',name:'Rosalía',venue:'Fòrum'}}]);assert.match(n[0].body,/Fòrum/);
 // urgent offers
 const offer={id:'o1',orderLineId:'l1',serviceId:'s1',urgent:true,status:'open',targets:['w1'],responses:{},info:{serviceName:'Rosalía',date:'2030-05-01',start:'08:00',end:'16:00',category:'HAND B'}};
 await db.put('office/offers/o1',offer);
 n=await notesFrom(db,{id:'m'},[{kind:'offers',prev:null,next:offer}]);assert.equal(n[0].title,'🚨 URGENTE · ROSALÍA');assert.match(n[0].body,/URGENTEMENTE/);
 const calls=[];const fake=async()=>{calls.push(1);return new Response(null,{status:201});};
 let r=await urgentReminders(db,{},fake);assert.equal(r.pending,1);
 const c1=calls.length;assert.ok(await db.get('office/reminders/offer-o1'));
 r=await urgentReminders(db,{},fake);assert.equal(calls.length,c1,'not again before 2 minutes');
 await db.put('office/reminders/offer-o1',new Date(Date.now()-130000).toISOString());
 await urgentReminders(db,{},fake);
 await db.put('office/assignments/a2',{id:'a2',orderLineId:'l1',workerId:'w9',status:'confirmed'});
 r=await urgentReminders(db,{},fake);assert.equal(r.pending,0,'covered → stops');
});
test('v119 · a push that fails for a temporary reason is retried from the alarm',async()=>{
 const {deliver,retryPending}=await import('../src/push.mjs');
 const db=database();let alarm=null;db.setAlarm=async t=>{alarm=t;};db.getAlarm=async()=>alarm;
 const b=await browserSub();await db.put('office/pushSubs/u1/s1',{id:'s1',userId:'u1',endpoint:'https://push.test/abc',keys:b.sub.keys});
 const calls=[];let status=503;const f=async url=>{calls.push(url);return new Response(null,{status});};
 const r=await deliver(db,{},[{userIds:['u1'],title:'Hola',body:'x'}],f);
 assert.equal(r.retries,1);assert.ok(alarm);const [k,v]=[...(await db.list({prefix:'office/pushRetry/'}))][0];
 await db.put(k,{...v,at:Date.now()-1});status=201;
 const left=await retryPending(db,{},f);assert.equal(calls.length,2);assert.equal(left.left,0);
 assert.equal((await db.list({prefix:'office/pushRetry/'})).size,0);
});
test('v120 · every delivered note also lands in the person\'s inbox for catch-up',async()=>{
 const {deliver}=await import('../src/push.mjs');const db=database();
 const b=await browserSub();await db.put('office/pushSubs/u1/s1',{id:'s1',userId:'u1',endpoint:'https://push.test/abc',keys:b.sub.keys});
 await deliver(db,{},[{userIds:['u1'],title:'A',body:'1'},{userIds:['u1','u2'],title:'B',body:'2'}],async()=>new Response(null,{status:201}));
 const box=await db.get('office/pushInbox/u1');assert.deepEqual(box.map(x=>x.title),['A','B']);assert.ok(box.every(x=>x.id&&x.at));
 assert.equal((await db.get('office/pushInbox/u2')).length,1);
});
