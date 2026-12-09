/* NOVA Crew · service worker para notificaciones del sistema (móvil y ordenador). */
self.addEventListener('install',()=>self.skipWaiting());
/* v103 · NOVA abre rápido: la app (páginas y archivos) se guarda en el dispositivo.
   Archivos con versión (?v=): se sirven del dispositivo al instante. Páginas: se piden a la red y,
   si en 4 s no llegan (wifi lenta o bloqueada), se abre la última copia guardada. La API nunca se guarda. */
const SHELL='nova-shell-v1';/* v182 */
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('nova-shell-')&&k!==SHELL)await caches.delete(k);await self.clients.claim();})()));
const timeout=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);ko(e)});});
async function putShell(req,res){try{if(!res||!res.ok||res.type==='opaque')return;const c=await caches.open(SHELL);const u=new URL(req.url);
  if(u.searchParams.has('v')){for(const k of await c.keys()){const ku=new URL(k.url);if(ku.pathname===u.pathname&&ku.search!==u.search)await c.delete(k);}}
  await c.put(req,res);}catch{}}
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
  if(req.mode==='navigate'){
    /* v147 · apertura instantánea: si la página ya está en el dispositivo se abre al momento y se actualiza
       por detrás (la próxima vez se abre la nueva). Si no está, se pide a la red. */
    e.respondWith((async()=>{const key=new Request(u.origin+u.pathname);
      /* v182 · /empleado y /empleado.html (y / con /index.html) son la misma página: sin conexión vale cualquiera de las dos copias. */
      const alt=u.pathname==='/'?'/index.html':u.pathname==='/index.html'?'/':u.pathname.endsWith('.html')?u.pathname.slice(0,-5):u.pathname+'.html';
      const c=await caches.match(key)||await caches.match(new Request(u.origin+alt));
      const net=fetch(req).then(r=>{if(r&&r.ok&&!r.redirected)putShell(key,r.clone());return r;});
      if(c){e.waitUntil(net.then(()=>{},()=>{}));return c;}
      try{return await net;}catch{return new Response('Sin conexión',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});}})());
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
  const url=(e.notification.data&&e.notification.data.url)||'/';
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
  const title=d.title||'NOVA',opts={body:d.body||'Tienes novedades en NOVA.',tag:d.tag||undefined,renotify:!!d.tag,icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url:d.url||'/'},requireInteraction:true,silent:false,vibrate:[300,120,300,120,300]};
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
