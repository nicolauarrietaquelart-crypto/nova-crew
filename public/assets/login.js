/* v147 · al pasar por la pantalla de entrada (salir, sesión caducada u otra cuenta) se borran las copias guardadas de NOVA. */
/* v182 · las copias guardadas (modo sin conexión) solo se borran al cerrar sesión, al entrar otra persona
   o si el servidor confirma que la sesión ya no vale. Sin conexión, se abre la app con lo último guardado. */
const SNAPS=['nova-snap-office','nova-snap-crew','nova-snap-cliente'],clearSnaps=()=>{try{SNAPS.forEach(k=>localStorage.removeItem(k));}catch{}};
const offlineApp=()=>{try{for(const [k,u] of [['nova-snap-crew','/empleado'],['nova-snap-office','/'],['nova-snap-cliente','/cliente']])if(localStorage.getItem(k))return u;}catch{}return '';};
if(new URLSearchParams(location.search).get('out'))clearSnaps();
else if(navigator.onLine===false&&offlineApp())location.replace(offlineApp());
/* v132 · Acceso único de NOVA: un solo inicio de sesión para Office, Crew y Clientes.
   Al entrar, cada persona va a su área (gestor → Office, trabajador → Crew, cliente → Clientes).
   ?next=/ruta#hash vuelve a donde estaba (p. ej. un chat abierto desde un aviso) si es de su área. */
(()=>{
 const $=s=>document.querySelector(s);
 const qs=new URLSearchParams(location.search);
 const AREA={manager:'/',coordinator:'/',worker:'/empleado',client:'/cliente'};
 const areaOf=p=>p.startsWith('/empleado')?'worker':p.startsWith('/cliente')?'client':'manager';
 function dest(role){
  const home=AREA[role]||'/';let next=qs.get('next')||'';
  if(!next.startsWith('/')||next.startsWith('//')||next.startsWith('/entrar'))next='';
  if(next){const path=next.split('#')[0].split('?')[0];const a=areaOf(path);const ok=a===role||(a==='manager'&&role==='coordinator')||(a==='worker'&&role==='manager');if(ok)return next;}
  return home;
 }
 /* v138 · en un Android (navegador, no la app) se ofrece descargar la app */
 if(/Android/i.test(navigator.userAgent)&&!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()))$('#nl-apk').hidden=false;
 const note=$('#nl-note');
 if(qs.get('expired')){note.textContent='Tu sesión ha caducado o se ha cerrado. Vuelve a entrar.';note.hidden=false;}
 if(qs.get('out')){note.textContent='Has cerrado sesión.';note.hidden=false;}
 try{const u=localStorage.getItem('nova-last-user');if(u)$('#nl-user').value=u;}catch{}
 const unboot=()=>document.documentElement.classList.remove('nl-boot','nl-check');if(!document.documentElement.classList.contains('nl-check'))unboot();else setTimeout(()=>{if(!window.__nlGo)unboot();},2500);
 (async()=>{if(qs.get('out'))return;try{await (async()=>{try{const r=await fetch('/api/office/whoami',{credentials:'same-origin',cache:'no-store'});if(r.ok){const d=await r.json();if(d.user?.role)(window.__nlGo=1)&&location.replace(dest(d.user.role));else clearSnaps();}else if(r.status===401||r.status===403)clearSnaps();}catch{const u=offlineApp();if(u)(window.__nlGo=1)&&location.replace(u);else{note.textContent='Sin conexión. Conéctate a internet para entrar.';note.hidden=false;}}})();}finally{if(!window.__nlGo)unboot();}})();
 setTimeout(()=>{const u=$('#nl-user');(u.value?$('#nl-pass'):u).focus({preventScroll:true});},120);
 $('#nl-eye').onclick=()=>{const p=$('#nl-pass'),on=p.type==='password';p.type=on?'text':'password';$('#nl-eye').setAttribute('aria-pressed',String(on));$('#nl-eye').setAttribute('aria-label',on?'Ocultar contraseña':'Mostrar contraseña');$('#nl-eye').classList.toggle('on',on);p.focus();};
 $('#nl-user').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#nl-pass').focus();}});
 $('#nl-form').onsubmit=async e=>{
  e.preventDefault();const err=$('#nl-error'),btn=$('#nl-submit');err.hidden=true;
  const username=$('#nl-user').value.trim(),password=$('#nl-pass').value;
  if(!username||!password){err.textContent='Escribe tu usuario y tu contraseña.';err.hidden=false;return;}
  btn.disabled=true;btn.classList.add('busy');
  try{
   const r=await fetch('/api/office/login',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({username,password})});
   const d=await r.json().catch(()=>({}));
   if(!r.ok||d.ok===false)throw Error(d.error||'No se ha podido entrar.');
   try{if(localStorage.getItem('nova-last-user')!==username)clearSnaps();localStorage.setItem('nova-last-user',username);}catch{}
   location.replace(dest(d.user?.role));
  }catch(x){err.textContent=x.message;err.hidden=false;btn.disabled=false;btn.classList.remove('busy');$('#nl-pass').select();}
 };
})();
