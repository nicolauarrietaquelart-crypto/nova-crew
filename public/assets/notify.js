
/* v248 · avisos sin emojis: icono vectorial según el tipo de aviso */
(function(){
 const RE=/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu;
 const EK=[['doc',/[🧾📄📝📃💶💰💳📑]/u],['sun',/[🌅☀🌞📊📈]/u],['check',/[✅✔☑🏁]/u],['pin',/[📍🗺]/u],['clock',/[⏰⏱⏳⌛🕐]/u],['alert',/[⚠🚨❗❌⛔🆘]/u],['msg',/[💬✉📩📨📬]/u],['cal',/[📅🗓📆]/u],['people',/[👥👷🧑👤🙋]/u],['star',/[⭐🌟]/u],['spark',/[✨🤖]/u]];
 const KW=[['doc',/factura|presupuesto|cierre provisional|liquidaci/i],['sun',/resumen/i],['alert',/incidencia|baja|urgente|aviso importante|no presentad|retras/i],['check',/cierra|realizado|confirmad|validad/i],['pin',/ficha|fichaje|llegada|ubicaci/i],['clock',/empieza|recordatorio|en \d+ h|minutos/i],['msg',/mensaje|chat/i],['people',/equipo|asignad|oferta|personal/i],['cal',/turno|servicio|jornada|disponibilidad/i]];
 const P={doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',sun:'<path d="M4 19h16"/><path d="M7 19v-5M12 19V9M17 19v-8"/>',check:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',pin:'<path d="M12 21s-6.5-6.1-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',alert:'<path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17v.5"/>',msg:'<path d="M5 5h14v10H9l-4 4z"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',people:'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><path d="M15.5 6a3 3 0 0 1 0 5.6M17.5 14.8c1.6.6 2.6 2 3 4.2"/>',star:'<path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.3L12 16l-4.8 2.7 1-5.3-4-3.7 5.4-.7z"/>',spark:'<path d="M12 4l1.6 4.8L18 10.5l-4.4 1.7L12 17l-1.6-4.8L6 10.5l4.4-1.7z"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'};
 const clean=t=>String(t??'').replace(RE,'').replace(/\s{2,}/g,' ').replace(/^\s*[·:\-]\s*/,'').trim();
 const kind=(t,b,k)=>{if(k&&P[k])return k;const s=String(t||'');for(const [n,r] of EK)if(r.test(s))return n;const all=s+' '+(b||'');for(const [n,r] of KW)if(r.test(all))return n;return 'bell';};
 const svg=k=>'<span class="nv-ic nv-'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(P[k]||P.bell)+'</svg></span>';
 window.NovaNotifUI={clean,kind,svg};
})();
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
/* v136 · Campana de notificaciones (NOVA Office y NOVA Clientes), como la de NOVA Crew:
   lista los últimos avisos que te ha mandado NOVA (bandeja de 4 días) y, arriba, el estado de los avisos del dispositivo. */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const BELL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
 let items=[],btn=null,panel=null,opts={},timer=null;
 const seenKey=()=>'nova-bell-seen-'+(opts.user||'');
 const seen=()=>{try{return Number(localStorage.getItem(seenKey())||0)}catch{return 0}};
 const when=t=>{const d=new Date(t),m=Math.round((Date.now()-t)/60000);return m<1?'ahora':m<60?'hace '+m+' min':m<1440?'hace '+Math.round(m/60)+' h':d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' · '+d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});};
 async function refresh(){try{const r=await fetch('/api/office/push-inbox?since=0',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;const d=await r.json();items=(d.items||[]).slice().reverse();paint();}catch{}}
 function paint(){if(!btn)return;const n=items.filter(x=>x.at>seen()).length;btn.innerHTML=BELL+(n?'<span class="nb-n">'+(n>9?'9+':n)+'</span>':'');btn.classList.toggle('has',n>0);if(panel&&!panel.hidden)fill();}
 function fill(){const N=window.NovaNotify,st=N?N.state():'unsupported',on=N&&N.enabled&&N.enabled();
  panel.innerHTML='<div class="nb-head"><b>Notificaciones</b>'+(items.length?'<button type="button" class="nb-clear" data-nb="clear" title="Borrar todas las notificaciones"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg><span>Borrar todo</span></button>':'')+'<button type="button" class="nb-x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+
  (st==='unsupported'&&!(N&&N.needsInstall&&N.needsInstall())?'':on?'<div class="nb-push on"><span>Avisos activados en este dispositivo</span><button type="button" data-nb="test">Probar</button></div>':'<div class="nb-push"><span>Activa los avisos para enterarte al momento</span><button type="button" data-nb="enable" class="pri">Activar</button></div>')+
  (items.length?'<div class="nb-list">'+items.map(x=>{const U=window.NovaNotifUI;return '<button type="button" class="nb-item nv-row'+(x.at>seen()?' new':'')+'" data-url="'+esc(x.url||'')+'">'+U.svg(U.kind(x.title,x.body,x.kind))+'<span class="nv-txt"><b>'+esc(U.clean(x.title))+'</b><span>'+esc(U.clean(x.body||''))+'</span><small>'+esc(when(x.at))+'</small></span></button>';}).join('')+'</div>':'<div class="nb-empty">No tienes notificaciones de los últimos días.</div>');
  panel.querySelector('.nb-x').onclick=close;
  const cl=panel.querySelector('[data-nb=clear]');if(cl)cl.onclick=async e=>{e.stopPropagation();if(!confirm('¿Borrar todas tus notificaciones? Se borran en todos tus dispositivos.'))return;cl.disabled=true;try{const r=await fetch('/api/office/push-inbox-clear',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:'{}'});if(!r.ok)throw new Error();items=[];paint();fill();}catch{cl.disabled=false;alert('No se han podido borrar. Inténtalo de nuevo.');}};
  panel.querySelectorAll('.nb-item').forEach(b=>b.onclick=()=>{close();const u=b.dataset.url||'';if(!u)return;const here=location.pathname.replace(/\.html$/,''),path=u.split('#')[0]||'/';if((path==='/'?'/':path.replace(/\/$/,''))===(here==='/index'?'/':here)&&u.includes('#')){location.hash=u.slice(u.indexOf('#'));}else location.href=u;});
  const en=panel.querySelector('[data-nb=enable]');if(en)en.onclick=async()=>{try{if(N.needsInstall&&N.needsInstall()){opts.onInstall?.();return;}await N.enable();N.show('Avisos activados','Te avisaremos al momento en este dispositivo.',{tag:'nova-welcome'});fill();}catch(e){alert(e.message)}};
  const te=panel.querySelector('[data-nb=test]');if(te)te.onclick=async()=>{te.disabled=true;try{const r=await fetch('/api/office/push-test',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:'{}'});const d=await r.json();te.textContent=d.sent?'Enviado':'Sin dispositivos';}catch{te.textContent='Error'}setTimeout(()=>{te.disabled=false;te.textContent='Probar'},2500);};}
 function open(){if(!panel){panel=document.createElement('div');panel.className='nb-panel';panel.hidden=true;document.body.appendChild(panel);}const r=btn.getBoundingClientRect();panel.style.top=(r.bottom+8)+'px';panel.style.right=Math.max(8,innerWidth-r.right)+'px';panel.hidden=false;fill();try{localStorage.setItem(seenKey(),String(Date.now()))}catch{}setTimeout(paint,1500);refresh();}
 function close(){if(panel)panel.hidden=true;paint();}
 document.addEventListener('click',e=>{if(panel&&!panel.hidden&&!panel.contains(e.target)&&!btn?.contains(e.target))close();});
 window.NovaBell={mount(anchor,o={}){opts=o;if(!anchor)return;if(!btn){btn=document.createElement('button');btn.type='button';btn.className='nova-bell '+(o.cls||'');btn.setAttribute('aria-label','Notificaciones');btn.title='Notificaciones';btn.onclick=e=>{e.stopPropagation();panel&&!panel.hidden?close():open();};}
  if(o.before?anchor.nextElementSibling!==btn&&anchor.parentNode.insertBefore(btn,anchor):btn.parentNode!==anchor&&anchor.appendChild(btn));paint();if(!timer){refresh();timer=setInterval(()=>{if(!document.hidden)refresh();},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});}},refresh};
})();
