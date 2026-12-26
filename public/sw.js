/* NOVA Crew · service worker para notificaciones del sistema (móvil y ordenador). */
/* v183 · al instalarse guarda ya las páginas de NOVA, para que todas se abran sin conexión aunque no se hayan visitado. */
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{try{const c=await caches.open('nova-shell-v1');await Promise.all(['/','/empleado','/entrar','/cliente'].map(async p=>{try{const r=await fetch(p,{credentials:'same-origin',cache:'no-store'});if(!r.ok||r.redirected)return;const html=await r.clone().text();await c.put(new Request(self.location.origin+p),r);for(const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)){try{if(await c.match(new Request(self.location.origin+m[1])))continue;const a=await fetch(m[1],{credentials:'same-origin'});if(a.ok)await c.put(new Request(self.location.origin+m[1]),a);}catch{}}}catch{}}));}catch{}})());});
/* v103 · NOVA abre rápido: la app (páginas y archivos) se guarda en el dispositivo.
   Archivos con versión (?v=): se sirven del dispositivo al instante. Páginas: se piden a la red y,
   si en 4 s no llegan (wifi lenta o bloqueada), se abre la última copia guardada. La API nunca se guarda. */
const SHELL='nova-shell-v1';/* v183 */
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('nova-shell-')&&k!==SHELL)await caches.delete(k);await self.clients.claim();})()));
const timeout=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);ko(e)});});
async function putShell(req,res){try{if(!res||!res.ok||res.type==='opaque')return;const c=await caches.open(SHELL);const u=new URL(req.url);
  if(u.searchParams.has('v')){for(const k of await c.keys()){const ku=new URL(k.url);if(ku.pathname===u.pathname&&ku.search!==u.search)await c.delete(k);}}
  await c.put(req,res);}catch{}}
const META='nova-meta',APP_PATHS={'/empleado':'/empleado','/empleado.html':'/empleado','/cliente':'/cliente','/cliente.html':'/cliente','/':'/','/index.html':'/'};
async function lastApp(){try{const r=await (await caches.open(META)).match('/__last-app');return r?(await r.text()):'';}catch{return '';}}
function pageFlow(e,req,u,ap){return (async()=>{const key=new Request(u.origin+u.pathname);
      const alt=u.pathname==='/'?'/index.html':u.pathname==='/index.html'?'/':u.pathname.endsWith('.html')?u.pathname.slice(0,-5):u.pathname+'.html';
      const cached=async()=>await caches.match(key)||await caches.match(new Request(u.origin+alt));
      const offline=()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOVA</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:90vh;margin:0;color:#1d2230;text-align:center"><div><h2>Sin conexión</h2><p>Abre NOVA una vez con internet para poder usarla sin conexión.</p></div>',{status:503,headers:{'content-type':'text/html; charset=utf-8'}});
      const net=fetch(req).then(r=>{if(r&&r.ok&&!r.redirected){putShell(key,r.clone());if(ap)e.waitUntil(setLastApp(ap));}return r;});
      if(self.navigator&&self.navigator.onLine===false){const c=await cached();if(c){e.waitUntil(net.then(()=>{},()=>{}));return c;}}
      try{return await timeout(net,3500);}
      catch{const c=await cached();if(c){e.waitUntil(net.then(()=>{},()=>{}));return c;}try{return await net;}catch{return offline();}}})();}
async function setLastApp(p){try{const c=await caches.open(META);if(p)await c.put('/__last-app',new Response(p));else await c.delete('/__last-app');}catch{}}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);if(u.origin!==self.location.origin)return;
  if(u.pathname==='/api'||u.pathname.startsWith('/api/')||u.pathname==='/sw.js')return;
  /* v175 · Crew Control también se guarda en el dispositivo: con red se pide la última versión (máx. 6 s);
     sin red o con red muy lenta se abre la copia guardada y trabaja con sus datos locales. */
  if(req.mode==='navigate'&&u.pathname.startsWith('/crew-control')){
    e.respondWith((async()=>{const key=new Request(u.origin+u.pathname);
      try{const r=await timeout(fetch(req),6000);if(r&&r.ok&&!r.redirected)putShell(key,r.clone());return r;}
      catch{const c=await caches.match(key);if(c)return c;return new Response('Sin conexión',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});}})());
    return;
  }
  /* v198 · abrir NOVA sin pasar por el inicio de sesión: el iPhone abre la app en /entrar (la página desde la que se instaló).
     Si la última vez se entró en una app (Crew, Office o Clientes) y no se ha cerrado sesión, se va directo a ella sin pintar el login.
     Si la sesión ya no vale, la app vuelve a /entrar?next=… y entonces sí se muestra. */
  if(req.mode==='navigate'&&(u.pathname==='/entrar'||u.pathname==='/entrar.html')){
    if(u.search){e.waitUntil(setLastApp(''));}
    else{e.respondWith((async()=>{const to=await lastApp();if(to)return Response.redirect(u.origin+to,302);return pageFlow(e,req,u);})());return;}
  }
  if(req.mode==='navigate'){
    const ap=APP_PATHS[u.pathname];
    if(ap){e.respondWith(pageFlow(e,req,u,ap));return;}
    /* v147 · apertura instantánea: si la página ya está en el dispositivo se abre al momento y se actualiza
       por detrás (la próxima vez se abre la nueva). Si no está, se pide a la red. */
    /* v183 · con conexión se pide siempre la última versión (máx. 3,5 s): así una actualización llega a la primera.
       Sin conexión (o red que no responde) se abre la copia guardada. /empleado y /empleado.html (y / con /index.html) valen igual. */
    e.respondWith(pageFlow(e,req,u,''));
    return;
  }
  if(u.pathname.startsWith('/assets/')||u.pathname.startsWith('/crew-control/')||/\.(png|svg|ico|webmanifest|woff2?)$/.test(u.pathname)){
    e.respondWith((async()=>{const c=await caches.match(req);
      if(c&&u.searchParams.has('v')&&!u.pathname.startsWith('/crew-control/'))return c;
      const net=fetch(req).then(r=>{putShell(req,r.clone());return r;});
      if(c){net.catch(()=>{});return c;}return net;})());
  }
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  /* v209 · botón de acción del aviso (p. ej. «Fichar salida») → abre NOVA directamente en el fichaje */
  const dd=e.notification.data||{},url=(e.action&&dd.actions&&dd.actions[e.action])||dd.url||'/';
  /* v98 · siempre se abre NOVA: si ya hay una ventana se trae al frente (y va al chat del aviso);
     si traerla falla (pasa en algunos móviles) o no hay ninguna, se abre una nueva. */
  e.waitUntil((async()=>{
    const target=new URL(url,self.location.origin),same=p=>p.replace(/\.html$/,'').replace(/\/+$/,'')||'/';
    let list=[];try{list=await self.clients.matchAll({type:'window',includeUncontrolled:true});}catch{}
    const win=list.find(c=>{try{return same(new URL(c.url).pathname)===same(target.pathname);}catch{return false;}});
    if(win){
      try{win.postMessage({type:'nova-open',hash:target.hash});}catch{}
      try{if('focus' in win){await win.focus();return;}}catch{}
      try{if('navigate' in win){const n=await win.navigate(target.href);if(n){try{await n.focus();}catch{}return;}}}catch{}
    }
    try{if(self.clients.openWindow){await self.clients.openWindow(target.href);return;}}catch{}
    try{if(self.clients.openWindow)await self.clients.openWindow(target.origin+'/');}catch{}
  })());
});
/* v87 · avisos push: llegan aunque NOVA esté cerrada (Android y iPhone con NOVA en la pantalla de inicio). */
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{};}catch{try{d={body:e.data&&e.data.text()};}catch{}}
  const title=d.title||'NOVA',opts={body:d.body||'Tienes novedades en NOVA.',tag:d.tag||undefined,renotify:!!d.tag,icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url:d.url||'/',actions:Object.fromEntries((d.actions||[]).map(x=>[x.action,x.url||d.url||'/']))},...(Array.isArray(d.actions)&&d.actions.length?{actions:d.actions.slice(0,2).map(x=>({action:x.action,title:x.title}))}:{}),requireInteraction:true,silent:false,vibrate:[300,120,300,120,300]};
  e.waitUntil((async()=>{await self.registration.showNotification(title,opts);try{await catchUp(d);}catch{}})());
});
/* v120 · avisos perdidos con el móvil apagado o sin cobertura: Apple/Google solo guardan el último. Al llegar ese,
   se piden a NOVA los que faltan desde el último visto y se muestran también (como mucho 6, sin repetir). */
async function pushState(v){const c=await caches.open('nova-push-state');if(v===undefined){const r=await c.match('/__push-state');return r?r.json():{};}await c.put('/__push-state',new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}}));}
async function catchUp(d){
  const st=await pushState(),seen=new Set(st.ids||[]);if(d.id)seen.add(d.id);
  const since=Number(st.at||0)||Date.now()-6*3600000;
  const r=await fetch('/api/office/push-inbox?since='+since,{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;
  const {items=[],now}=await r.json();const open=new Set((await self.registration.getNotifications()).map(n=>n.tag).filter(Boolean));
  if(!st.at){await pushState({at:Math.max(Number(now||0),...items.map(x=>x.at)),ids:items.map(x=>x.id).slice(-80)});return;}
  const missed=items.filter(x=>!seen.has(x.id)&&!(x.tag&&open.has(x.tag))&&x.id!==d.id).slice(-6);
  for(const x of missed){await self.registration.showNotification(x.title||'NOVA',{body:x.body||'',tag:x.tag||('m-'+x.id),icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url:x.url||'/'},silent:true});seen.add(x.id);}
  for(const x of items)seen.add(x.id);
  await pushState({at:Math.max(Number(d.at||0),...items.map(x=>x.at),since),ids:[...seen].slice(-80)});
}
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{try{const r=await fetch('/api/office/push-key',{credentials:'same-origin'});const {publicKey}=await r.json();const pad='='.repeat((4-publicKey.length%4)%4),raw=atob((publicKey+pad).replace(/-/g,'+').replace(/_/g,'/')),key=Uint8Array.from(raw,c=>c.charCodeAt(0));const sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});await fetch('/api/office/push-subscribe',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({subscription:sub.toJSON()})});}catch{}})());
});
