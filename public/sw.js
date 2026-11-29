/* NOVA Crew · service worker para notificaciones del sistema (móvil y ordenador). */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'/';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    /* v97 · si NOVA ya está abierta, se lleva a esa ventana directamente al chat (u otra sección) del aviso. */
    const target=new URL(url,self.location.origin),same=p=>p.replace(/\.html$/,'').replace(/\/$/,'')||'/';
    for(const c of list){if(same(new URL(c.url).pathname)===same(target.pathname)&&'focus' in c){c.postMessage({type:'nova-open',hash:target.hash});return c.focus();}}
    return self.clients.openWindow?self.clients.openWindow(url):null;
  }));
});
/* v87 · avisos push: llegan aunque NOVA esté cerrada (Android y iPhone con NOVA en la pantalla de inicio). */
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{};}catch{try{d={body:e.data&&e.data.text()};}catch{}}
  const title=d.title||'NOVA',opts={body:d.body||'Tienes novedades en NOVA.',tag:d.tag||undefined,renotify:!!d.tag,icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url:d.url||'/'},requireInteraction:true,silent:false,vibrate:[300,120,300,120,300]};
  e.waitUntil(self.registration.showNotification(title,opts));
});
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{try{const r=await fetch('/api/office/push-key',{credentials:'same-origin'});const {publicKey}=await r.json();const pad='='.repeat((4-publicKey.length%4)%4),raw=atob((publicKey+pad).replace(/-/g,'+').replace(/_/g,'/')),key=Uint8Array.from(raw,c=>c.charCodeAt(0));const sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});await fetch('/api/office/push-subscribe',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({subscription:sub.toJSON()})});}catch{}})());
});
