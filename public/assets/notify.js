/* NOVA Crew · notificaciones del navegador (móvil y ordenador). */
(()=>{
 const supported='Notification' in window&&'serviceWorker' in navigator;
 const pushOk=supported&&'PushManager' in window;
 const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
 const b64=s=>{const p='='.repeat((4-s.length%4)%4),raw=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
 const post=(op,body)=>fetch('/api/office/'+op,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 /* Suscribe este dispositivo a los avisos push y lo registra en NOVA (se repite en cada visita por si cambió). */
 async function subscribePush(){if(!pushOk)return false;try{const r=await registration();if(!r)return false;let sub=await r.pushManager.getSubscription();if(!sub){const res=await fetch('/api/office/push-key',{credentials:'same-origin'});if(!res.ok)return false;const {publicKey}=await res.json();sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(publicKey)});}await post('push-subscribe',{subscription:sub.toJSON()});return true;}catch{return false}}
 async function unsubscribePush(){try{const r=await registration();const sub=r&&await r.pushManager.getSubscription();if(sub){await post('push-unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe();}}catch{}}
 let reg=null;
 async function registration(){if(!supported)return null;if(reg)return reg;try{reg=await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;}catch{reg=null}return reg;}
 const key=k=>'nova-notify-'+k;
 const get=k=>{try{return localStorage.getItem(key(k))}catch{return null}},set=(k,v)=>{try{localStorage.setItem(key(k),v)}catch{}};
 window.NovaNotify={
  supported,pushOk,isIOS,standalone,
  /* En iPhone los avisos solo funcionan con NOVA añadida a la pantalla de inicio. */
  needsInstall(){return isIOS&&!standalone();},
  subscribePush,
  /* v89 · prueba de avisos: vuelve a registrar este dispositivo y envía un aviso de prueba. */
  async test(){const ok=await subscribePush();if(!ok)throw new Error(pushOk?'No se ha podido registrar este dispositivo para avisos. Revisa que el permiso de notificaciones esté permitido para NOVA.':'Este navegador no admite avisos push.'+(isIOS?' En iPhone, añade NOVA a la pantalla de inicio y ábrela desde ahí.':''));const r=await fetch('/api/office/push-test',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:'{}'});const d=await r.json();if(!r.ok)throw new Error(d.error||'No se ha podido enviar la prueba.');return d;},
  async status(){const r=await fetch('/api/office/push-status',{credentials:'same-origin'});return r.json();},
  describe(d){if(!d.results?.length)return 'Este dispositivo no está registrado para avisos.';const okN=d.results.filter(x=>x.status>=200&&x.status<300).length;return okN?'Aviso de prueba enviado a '+okN+' dispositivo(s). Debería llegarte en unos segundos.':'El servicio de avisos ha respondido con error: '+d.results.map(x=>x.host+' '+x.status+(x.detail?' ('+x.detail+')':'')).join(' · ');},
  state(){return !supported?'unsupported':Notification.permission},
  enabled(){return supported&&Notification.permission==='granted'&&get('off')!=='1'},
  async enable(){if(!supported||(isIOS&&!standalone()))throw new Error('En iPhone (Safari o Chrome): pulsa Compartir → «Añadir a pantalla de inicio», abre NOVA desde ese icono, inicia sesión y activa los avisos allí.');const p=await Notification.requestPermission();if(p!=='granted')throw new Error('Has bloqueado las notificaciones. Actívalas en los ajustes del navegador para esta web.');set('off','0');await registration();await subscribePush();return true;},
  disable(){set('off','1');unsubscribePush();},
  async show(title,body,{tag='',url=location.pathname,renotify=false,urgent=false}={}){
   if(!this.enabled())return false;
   const opts={body,tag:tag||undefined,renotify:!!(tag&&renotify),requireInteraction:!!urgent,icon:'/assets/icon-192.png',badge:'/assets/icon-192.png',data:{url},vibrate:urgent?[300,120,300,120,300]:[200]};
   try{const r=await registration();if(r){await r.showNotification(title,opts);return true;}new Notification(title,opts);return true;}catch{return false}
  },
  /* Devuelve true la primera vez que se ve una clave (para no repetir avisos). */
  once(id){const seen=new Set(JSON.parse(get('seen')||'[]'));if(seen.has(id))return false;seen.add(id);set('seen',JSON.stringify([...seen].slice(-300)));return true;},
  /* Devuelve true si han pasado al menos ms desde el último aviso con esa clave. */
  every(id,ms){const t=JSON.parse(get('times')||'{}'),n=Date.now();if(t[id]&&n-t[id]<ms)return false;t[id]=n;for(const k of Object.keys(t))if(n-t[k]>86400000)delete t[k];set('times',JSON.stringify(t));return true;}
 };
 if(supported&&Notification.permission==='granted'&&get('off')!=='1')registration().then(()=>subscribePush());
})();
