import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';

const env=role=>({
  ASSETS:{fetch:async()=>new Response('<html>login</html>',{headers:{'content-type':'text/html'}})},
  OFFICE_STATE:{idFromName:()=>'id',get:()=>({fetch:async req=>{
    
    return role?Response.json({ok:true,user:{role}}):Response.json({error:'x'},{status:401});}})}
});
const go=(path,role,cookie='__Host-nova_session='+'a'.repeat(64))=>worker.fetch(new Request('https://nova.test'+path,{headers:cookie?{cookie}:{}}),env(role),{waitUntil(){}});

test('v196 · con sesión abierta, /entrar lleva directo a la app de cada rol', async()=>{
  for(const [role,to] of [['worker','/empleado'],['manager','/'],['coordinator','/'],['client','/cliente']]){
    const r=await go('/entrar',role);assert.equal(r.status,302);assert.equal(r.headers.get('location'),to);}
  assert.equal((await go('/entrar.html','worker')).headers.get('location'),'/empleado');
});
test('v196 · sin sesión válida, con ?out o sin cookie se ve el inicio de sesión', async()=>{
  assert.equal((await go('/entrar',null)).status,200);
  assert.equal((await go('/entrar?out=1','worker')).status,200);
  assert.equal((await go('/entrar?next=%2Fempleado','worker')).status,200);
  assert.equal((await go('/entrar','worker','')).status,200);
});
test('v197 · al comprobar la sesión se renueva la cookie como SameSite=Lax', async()=>{
  const tok='b'.repeat(64);
  const r=await worker.fetch(new Request('https://nova.test/api/office/whoami',{headers:{cookie:'__Host-nova_session='+tok}}),env('worker'),{waitUntil(){}});
  assert.equal(r.status,200);assert.match(r.headers.get('set-cookie')||'',new RegExp('__Host-nova_session='+tok+'.*SameSite=Lax'));
  const n=await worker.fetch(new Request('https://nova.test/api/office/whoami'),env('worker'),{waitUntil(){}});
  assert.equal(n.headers.get('set-cookie'),null);
});
