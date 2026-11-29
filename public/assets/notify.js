/* NOVA Crew · notificaciones del navegador (móvil y ordenador). */
(()=>{
 const supported='Notification' in window&&'serviceWorker' in navigator;
 const pushOk=supported&&'PushManager' in window;
 const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
 const b64=s=>{const p='='.repeat((4-s.length%4)%4),raw=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
 const post=(op,body)=>fetch('/api/office/'+op,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 /* Suscribe este dispositivo a los avisos push y lo registra en NOVA (se repite en cada visita por si cambió). */
 async function subscribePush(){if(!pushOk)return false;try{const r=await registration();if(!r)return false;let sub=await r.pushManager.getSubscription();if(!sub){const res=await fetch('/api/office/push-key',{credentials:'same-origin'});if(!res.ok)return false;const {publicKey}=await res.json();sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(publicKey)});}const ok=(await post('push-subscribe',{subscription:sub.toJSON()})).ok;try{localStorage.setItem('nova-push-active',ok?String(Date.now()):'');}catch{}return ok;}catch{try{localStorage.setItem('nova-push-active','');}catch{}return false}}
 async function unsubscribePush(){try{const r=await registration();const sub=r&&await r.pushManager.getSubscription();if(sub){await post('push-unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe();}}catch{}}
 let reg=null;
 async function registration(){if(!('serviceWorker' in navigator))return null;if(reg)return reg;try{reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});try{reg.update();}catch{}await navigator.serviceWorker.ready;}catch{reg=null}return reg;}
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
  /* v118 · ¿este dispositivo recibe avisos push del servidor? (si no, la app avisa ella misma de los mensajes) */
  pushActive(){try{return !!localStorage.getItem('nova-push-active')&&this.enabled();}catch{return false}},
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
 else if('serviceWorker' in navigator)window.addEventListener('load',()=>registration());
 /* v119 · al volver a la app se renueva el registro de avisos de este dispositivo (como mucho cada 10 min),
    por si el sistema lo ha caducado mientras estaba cerrada: así los siguientes avisos siguen llegando. */
 let lastSub=Date.now();
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!supported||Notification.permission!=='granted'||get('off')==='1')return;if(Date.now()-lastSub<600000)return;lastSub=Date.now();registration().then(()=>subscribePush());});
 /* v103 · el service worker guarda la app en el dispositivo para que abra rápido aunque la conexión vaya lenta. */
 /* v93 · Al entrar con una cuenta en un dispositivo (navegador o app instalada) se pregunta automáticamente por los avisos. */
 const app=location.pathname.startsWith('/cliente')?'NOVA Clientes':location.pathname.startsWith('/empleado')?'NOVA Crew':'NOVA Office';
 let asking=false,lastUser='';
 function promptBox(html,actions){const old=document.getElementById('nova-np');if(old)old.remove();const d=document.createElement('div');d.id='nova-np';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="np-card"><div class="np-ic"><svg class="ic" style="width:26px;height:26px;color:#fff" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5h-17C4.5 15.5 6 13.5 6 9zM10 19.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'+html+'<div class="np-actions"></div></div>';const box=d.querySelector('.np-actions');
  for(const [label,primary,fn] of actions){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=primary?'np-primary':'np-secondary';b.onclick=async()=>{b.disabled=true;try{await fn();}finally{b.disabled=false;}};box.appendChild(b);}
  document.body.appendChild(d);return d;}
 const close=()=>document.getElementById('nova-np')?.remove();
 async function ask(user){
  if(asking)return;const k='nova-np:'+user;try{if(sessionStorage.getItem(k))return;}catch{}
  if(get('off')==='1')return;
  if(supported&&Notification.permission==='granted'){await registration();await subscribePush();return;}
  asking=true;try{sessionStorage.setItem(k,'1');}catch{}
  if(isIOS&&!standalone()){promptBox('<h3>Recibe los avisos en tu iPhone</h3><p>Para que '+app+' te avise de servicios, cambios y mensajes, añádela a la pantalla de inicio:</p><ol><li>Pulsa <b>Compartir</b> (Safari: abajo · Chrome: junto a la dirección).</li><li>Elige <b>«Añadir a pantalla de inicio»</b>.</li><li>Abre '+app+' desde el nuevo icono, entra con tu cuenta y acepta los avisos.</li></ol>',[['Entendido',true,close]]);asking=false;return;}
  if(!supported){asking=false;return;}
  if(Notification.permission==='denied'){promptBox('<h3>Los avisos están bloqueados</h3><p>Este navegador tiene bloqueadas las notificaciones de '+app+'. Para recibir avisos de servicios, cambios y mensajes, permítelas en los ajustes del navegador (icono del candado junto a la dirección → Notificaciones → Permitir) y vuelve a entrar.</p>',[['Entendido',true,close]]);asking=false;return;}
  promptBox('<h3>¿Activamos los avisos?</h3><p>'+app+' te avisará al momento en este dispositivo de nuevos servicios, cambios de horario, urgencias y mensajes, aunque tengas la app cerrada.</p>',[
   ['Activar avisos',true,async()=>{try{await NovaNotify.enable();close();NovaNotify.show('Avisos activados','Te avisaremos al momento en este dispositivo.',{tag:'nova-welcome'});}catch(e){const p=document.querySelector('#nova-np p');if(p)p.textContent=e.message;}}],
   ['Ahora no',false,close]]);
  asking=false;
 }
 async function watchLogin(){
  try{const r=await fetch('/api/office/rev',{credentials:'same-origin',cache:'no-store'});
   if(r.ok){const d=await r.json();if(d.user&&d.user!==lastUser){lastUser=d.user;setTimeout(()=>ask(d.user),1200);}}
   else if(r.status===401){if(lastUser){try{sessionStorage.removeItem('nova-np:'+lastUser);}catch{}}lastUser='';}
  }catch{}
  setTimeout(watchLogin,lastUser?30000:3000);
 }
 const style=document.createElement('style');style.textContent='#nova-np{position:fixed;inset:0;z-index:2147483000;background:rgba(10,11,14,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:grid;place-items:center;padding:20px;padding-top:max(20px,env(safe-area-inset-top));font-family:inherit}#nova-np .np-card{width:min(440px,100%);background:#fff;color:#15171b;border-radius:22px;padding:26px 22px 20px;box-shadow:0 30px 80px rgba(0,0,0,.35);text-align:left}#nova-np .np-ic{width:52px;height:52px;border-radius:16px;background:linear-gradient(180deg,#ff9a3d,#ff7a00);display:grid;place-items:center;font-size:26px;margin-bottom:12px;box-shadow:0 8px 20px rgba(255,122,0,.35)}#nova-np h3{margin:0 0 8px;font-size:20px}#nova-np p,#nova-np li{font-size:15px;line-height:1.5;color:#3b3f46}#nova-np ol{padding-left:20px;margin:8px 0}#nova-np .np-actions{display:flex;flex-direction:column;gap:8px;margin-top:16px}#nova-np button{height:50px;border-radius:14px;font:inherit;font-weight:800;font-size:16px;cursor:pointer;border:0}#nova-np .np-primary{background:linear-gradient(180deg,#ff9a3d,#ff7a00);color:#fff;box-shadow:0 8px 20px rgba(255,122,0,.3)}#nova-np .np-secondary{background:#f1f2f5;color:#3b3f46}';
 const start=()=>{document.head.appendChild(style);watchLogin();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
