/* NOVA Crew · service worker para notificaciones del sistema (móvil y ordenador). */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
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
  e.waitUntil(self.registration.showNotification(title,opts));
});
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{try{const r=await fetch('/api/office/push-key',{credentials:'same-origin'});const {publicKey}=await r.json();const pad='='.repeat((4-publicKey.length%4)%4),raw=atob((publicKey+pad).replace(/-/g,'+').replace(/_/g,'/')),key=Uint8Array.from(raw,c=>c.charCodeAt(0));const sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});await fetch('/api/office/push-subscribe',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({subscription:sub.toJSON()})});}catch{}})());
});
