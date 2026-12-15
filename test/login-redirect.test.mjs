import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';

const env=role=>({
  ASSETS:{fetch:async()=>new Response('<html>login</html>',{headers:{'content-type':'text/html'}})},
  OFFICE_STATE:{idFromName:()=>'id',get:()=>({fetch:async req=>{
    assert.equal(new URL(req.url).pathname,'/api/office/whoami');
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
