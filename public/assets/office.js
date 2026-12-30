'use strict';
(() => {
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={copy:'M9 9h11v11H9z M5 15H4V4h11v1',cap:'M2 9l10-5 10 5-10 5z M6 11.2v4.8c3.5 2.6 8.5 2.6 12 0v-4.8 M22 9v6',truck:'M1 7h13v9H1z M14 10h4l3 3v3h-7z M5.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',briefcase:'M3 7h18v14H3z M8 7V3h8v4 M3 12a30 30 0 0 0 18 0 M12 10v5',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2',file:'M14 2H5v20h14V7z M14 2v5h5 M8 12h8 M8 16h6',folder:'M3 7V4h6l2 3h10v13H3z',wallet:'M3 6h16v4 M3 6v14h18V10H3z M16 14h5',shield:'M12 3 3 7v5c0 5 9 10 9 10s9-5 9-10V7z M8 12l3 3 5-6',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',plus:'M12 5v14 M5 12h14',search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',refresh:'M20 7V3l-4 4 M20 7a9 9 0 1 0 1 9 M20 7h-5',close:'M6 6l12 12 M18 6 6 18',arrow:'M5 12h14 M14 7l5 5-5 5',logout:'M9 4H3v16h6 M8 12h13 M16 7l5 5-5 5',menu:'M3 6h18 M3 12h18 M3 18h18',download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',upload:'M12 16V3 M7 8l5-5 5 5 M4 16v5h16v-5',edit:'m16 3 5 5-13 13H3v-5z M13 6l5 5',trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',check:'M5 12l4 4L20 5',chevron:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',chart:'M4 3v18h18 M8 16v-5 M13 16V6 M18 16V9',building:'M4 21V3h12v18 M16 10h5v11 M8 7h4 M8 11h4 M8 15h4 M8 21v-3h4v3',info:'M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',euro:'M17.5 6.5A7 7 0 1 0 17.5 17.5 M4 10.5h9 M4 13.5h9',message:'M3 4h18v14H7l-4 3z M7 9h10 M7 13h7',availability:'M3 5h18v16H3z M8 3v4 M16 3v4 M3 10h18 M8 15l3 3 5-5'};
const icon=(n)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]||paths.file}"/></svg>`;
const euro=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(n||0),day=()=>new Date().toISOString().slice(0,10),fmt=d=>d?new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(d.slice(0,10)+'T12:00:00')):'—',stamp=d=>d?new Date(d).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const statuses={planned:'Planificado',confirmed:'Confirmado',in_progress:'En curso',completed:'Finalizado',cancelled:'Cancelado',pending:'Pendiente',draft:'Borrador',issued:'Emitido',partial:'Cobro parcial',paid:'Pagado',rejected:'Rechazado',accepted:'Aceptado',available:'Disponible',unavailable:'No disponible',overdue:'Vencida'};
const fmtTime=t=>{if(!t)return '—';const d=new Date(t);return Number.isNaN(d.getTime())?t:d.toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
const badge=s=>`<span class="badge ${esc(s)}">${esc(statuses[s]||s)}</span>`;
const navs=[['dashboard','Inicio','grid','HOY'],['quotes','Presupuestos','file','1 · PLANIFICAR'],['services','Servicios','briefcase'],['calendar','Calendario','calendar'],['clients','Clientes','building'],['client-requests','Peticiones','message'],['workers','Trabajadores','users','2 · EQUIPO'],['availability','Disponibilidad','availability'],['vehicles','Vehículos','truck'],['incidents','Incidencias','info'],['documents','Documentación','folder'],['training','Formación','cap'],['closed','Cierre y liquidación','check','3 · CERRAR Y COBRAR'],['invoices','Facturación','euro'],['tariffs','Tarifas por categoría','wallet','CONFIGURACIÓN'],['users','Accesos','shield'],['settings','Ajustes de empresa','settings'],['audit','Actividad','clock']];
const descriptions={'client-requests':'Pedidos, cambios, valoraciones y mensajes de NOVA Clientes.',vehicles:'Furgonetas y vehículos: disponibilidad por días y horas y reservas por servicio.',incidents:'Incidencias comunicadas por los coordinadores y revisión de Gestoría.',messages:'Conversaciones con trabajadores, clientes y oficina, separadas por bandejas.',orders:'Peticiones, bloques horarios y plazas por cubrir.',closed:'Servicios finalizados: liquidación del personal y facturación.',tariffs:'',dashboard:'',services:'Crea servicios desde presupuestos y asigna a cada trabajador su categoría.',calendar:'Tu planificación, día a día.',assignments:'Personal, turnos, confirmaciones y fichajes.',workers:'Las personas que hacen que todo funcione.',clients:'Contactos y datos de facturación en un único lugar.',documents:'Contratos y documentación vinculados a cada persona o servicio.',training:'Cursos con su presentación y test final. «Montaje y eventos» es obligatorio para todo el personal.',availability:'Quién está libre, ocupado o no disponible cada día de la semana.',quotes:'Prepara propuestas y conviértelas en servicios.',invoices:'Borradores, emisión, vencimientos y seguimiento de cobros.',expenses:'Costes y gastos asociados a tus operaciones.',users:'Crea accesos y controla qué puede consultar cada persona.',audit:'Quién de Gestoría ha hecho cada cosa en cada servicio.',settings:'Datos fiscales, serie de facturación y preferencias.'};
let data={},page='dashboard',query='',filter='',month=day().slice(0,7),polling=false,busy=false;let toastTimer;
const manager=()=>data.user?.role==='manager',isWorker=()=>data.user?.role==='worker';
const list=k=>{const out=(data[k]||[]).filter(r=>!r.archived&&!(k==='workers'&&r.external));return k==='tariffs'?out.slice().sort(catSort):out;},find=(k,id)=>(data[k]||[]).find(x=>x.id===id),name=(k,id)=>find(k,id)?.name||'—';
let stTag='',stText='';
async function api(op,body){if(body&&window.__waReplyNext&&/^(message-send|group-message-send|client-message|client-message-reply)$/.test(op)){body={...body,replyTo:window.__waReplyNext};window.__waReplyNext='';}if(body&&navigator.onLine===false)throw new Error('Sin conexión: esta acción necesita internet.');const ctl=window.AbortController?new AbortController():null,tmo=ctl?setTimeout(()=>ctl.abort(),body?30000:25000):0;let r;try{r=await fetch('/api/office/'+op,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:(op==='state'&&stTag?{'x-state-tag':stTag}:{}),body:body?JSON.stringify(body):undefined,signal:ctl?.signal});}catch(e){throw Object.assign(new Error(body?'Sin conexión o conexión muy lenta: no se ha podido guardar. Vuelve a intentarlo.':'Sin conexión.'),{offline:true});}finally{clearTimeout(tmo);}let d;try{d=await r.json();}catch{throw new Error('Respuesta del servidor no válida.');}if(!r.ok){if(r.status===401&&data.user){data={};document.querySelectorAll('dialog[open]').forEach(x=>{try{x.close()}catch{}});sessionExpiredNotice=true;$('#app').hidden=true;$('#auth').hidden=false;await authScreen();}throw new Error(d.error||'No se ha podido completar la operación.');}if(op==='state'&&!body){window.__stSame=!!(d.same&&stText);if(d.same&&stText){try{return JSON.parse(stText);}catch{}}else if(d.stateTag){stTag=d.stateTag;try{stText=JSON.stringify(d);}catch{stText='';}}}return d;}
function toast(msg,error=false){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').className='show'+(error?' error-toast':'');toastTimer=setTimeout(()=>$('#toast').className='',5000);}
const button=(action,label,ico='plus',extra='',cls='primary')=>`<button class="btn ${cls}" data-action="${action}" ${extra}>${icon(ico)}${label}</button>`;
const action=(a,label,id,kind='',ico='eye')=>`<button class="icon-btn" title="${esc(label)}" aria-label="${esc(label)}" data-action="${a}" data-id="${esc(id)}" data-kind="${kind}">${icon(ico)}</button>`;
const empty=(title,body,cta='')=>`<div class="empty">${icon('folder')}<h3>${title}</h3>${body?`<p>${body}</p>`:''}${cta}</div>`;
/* v90 · orden de categorías: Crew Head, Forklifter, Hand C1, Hand B, Hand M, Hand A y después el resto. */
const CAT_ORDER=['crew head','forklifter','hand c1','hand b','hand m','hand a'];
function catRank(n){const k=String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();const i=CAT_ORDER.findIndex(c=>k===c||k.startsWith(c+' ')||k.startsWith(c+' ·')||k.startsWith(c+'/'));return i<0?99:i;}
function catSort(a,b){const an=a?.name??a,bn=b?.name??b;return catRank(an)-catRank(bn)||String(an||'').localeCompare(String(bn||''),'es');}
function selectOptions(items,value='',placeholder='Seleccionar…'){return `<option value="">${esc(placeholder)}</option>`+items.map(i=>`<option value="${esc(i.id)}" ${String(i.id)===String(value)?'selected':''}>${esc(i.name)}</option>`).join('');}
const field=(name,label,value='',type='text',attrs='',wide=false)=>`<label class="${wide?'wide':''}">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const select=(n,label,items,v='',wide=false)=>`<label class="${wide?'wide':''}">${label}<select name="${n}">${selectOptions(items,v)}</select></label>`;
const notes=(v='',label='Notas internas')=>`<label class="wide">${label}<textarea name="notes" maxlength="5000">${esc(v)}</textarea></label>`;
const bool=(name,label,v=true)=>`<label class="checkbox-label wide"><input type="checkbox" name="${name}" ${v?'checked':''}>${label}</label>`;
function formWrap(content,buttonLabel='Guardar',attrs=''){return `<form id="editor" ${attrs}><div class="form-grid">${content}</div><div class="form-error" role="alert" hidden></div><div class="form-footer"><button class="btn" type="button" data-action="close">Cancelar</button><button class="btn primary" type="submit">${buttonLabel}</button></div></form>`;}
function modal(title,html){$('#modal').classList.remove('wide-modal');$('#modal-title').textContent=title;$('#modal-content').innerHTML=html;enhanceClientSelects($('#modal-content'));if(!$('#modal').open)$('#modal').showModal();const input=$('#modal-content input:not([type=hidden])');if(input)setTimeout(()=>input.focus(),50);}
function formHandler(handler){$('#editor').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,submit=f.querySelector('[type=submit]'),error=f.querySelector('.form-error');submit.disabled=true;error.hidden=true;try{const result=await handler(Object.fromEntries(new FormData(f)),f);$('#modal').close();if(data.user)await load();if(result?.access?.password){modal('Acceso del trabajador creado',`<div class="notice">Estas credenciales solo se muestran una vez. Entrégalas de forma segura al trabajador y pídele que cambie la contraseña inicial.</div><div class="detail-grid"><div><small>Usuario</small><strong>${esc(result.access.username)}</strong></div><div><small>Contraseña temporal</small><strong style="overflow-wrap:anywhere">${esc(result.access.password)}</strong></div></div><div class="form-footer">${button('copy-credentials','Copiar acceso','check',`data-username="${esc(result.access.username)}" data-password="${esc(result.access.password)}"`,'')}<button type="button" class="btn primary" data-action="close">Entendido</button></div>`);}else toast('Cambios guardados');}catch(err){error.hidden=false;error.className='form-error error';error.textContent=err.message;}finally{submit.disabled=false;}};}
let sessionExpiredNotice=false;
async function authScreen(){if(sessionExpiredNotice){let tries=0;const put=()=>{const c=$('#auth-card');if(!c||!c.querySelector('form')){if(tries++<30)setTimeout(put,150);return;}if(!c.querySelector('.session-expired')){const n=document.createElement('div');n.className='session-expired';n.textContent='Tu sesión ha caducado o se ha cerrado (por ejemplo, al entrar con otro usuario en este navegador). Vuelve a entrar y seguirás en la misma página; lo último que no se llegó a guardar habrá que repetirlo.';c.prepend(n);}sessionExpiredNotice=false;};put();}let status;try{status=await api('status');}catch(e){$('#auth-card').innerHTML=`<div class="error">${esc(e.message)}</div>`;return;}
 const setup=!status.configured;
 /* v132 · acceso único: con la instalación hecha, se entra siempre por /entrar */
 if(!setup){location.replace('/entrar?next='+encodeURIComponent(location.pathname+location.hash)+(sessionExpiredNotice?'&expired=1':''));return;}$('#auth').hidden=false;
 $('#auth-card').innerHTML=`<h2>${setup?'Crea tu espacio de trabajo':'Entrar'}</h2>${setup?'<p>Crea la primera cuenta de gestor.</p>':''}${setup&&!status.setupAvailable?`<div class="notice">${status.setupState==='too_short'?'El secreto NOVA_SETUP_TOKEN ha llegado a Cloudflare, pero tiene menos de 24 caracteres. Actualiza su valor en GitHub con una clave privada de al menos 24 caracteres y ejecuta de nuevo el workflow.':'La clave de instalación todavía no está disponible en este despliegue. Añade NOVA_SETUP_TOKEN en los secretos del repositorio de GitHub y ejecuta de nuevo el workflow.'}</div>`:''}<form id="auth-form">${setup?field('setupToken','Clave de instalación de Cloudflare','','password','required autocomplete="off"')+field('name','Tu nombre','','text','required autocomplete="name"'):''}${field('username','Usuario','','text','required autocomplete="username"')}<label>Contraseña<div class="password-wrap"><input name="password" id="auth-password" type="password" minlength="${setup?12:1}" maxlength="128" required autocomplete="${setup?'new-password':'current-password'}"><button type="button" class="icon-btn" data-action="show-password" aria-label="Mostrar contraseña">${icon('eye')}</button></div></label><div class="form-error" hidden role="alert"></div><button class="btn primary" type="submit" ${setup&&!status.setupAvailable?'disabled':''}>${setup?'Crear cuenta de gestor':'Acceder'}${icon('arrow')}</button></form>${setup?'':'<a class="auth-client" href="/cliente">Área Clientes</a>'}${setup?'<p class="footnote">Contraseña de al menos 12 caracteres.</p>':''}`;
 $('#auth-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]');b.disabled=true;const err=f.querySelector('.form-error');err.hidden=true;try{await api(setup?'setup':'login',Object.fromEntries(new FormData(f)));await load();}catch(ex){err.className='form-error error';err.hidden=false;err.textContent=ex.message;}finally{b.disabled=false;}};
}
/* v136 · ?embed=messages: solo el panel de mensajes (lo usa NOVA Crew en «Modo trabajador») */
const EMBED=new URLSearchParams(location.search).get('embed')==='messages';if(EMBED)document.documentElement.classList.add('nova-embed');
/* v147 · apertura instantánea: se pinta la última copia guardada en este dispositivo mientras llegan los datos nuevos. */
const SNAP='nova-snap-office',snapRead=()=>{try{const x=JSON.parse(localStorage.getItem(SNAP)||'null');return x&&Date.now()-x.at<3*864e5?x.st:null}catch{return null}},snapWrite=st=>{try{localStorage.setItem(SNAP,JSON.stringify({at:Date.now(),st}))}catch{try{localStorage.removeItem(SNAP)}catch{}}};
let snapBoot=true;
/* v182 · NOVA Office sin conexión: abre con lo último guardado y avisa arriba; al volver la red, se actualiza. */
function novaOffline(on,at){let el=document.getElementById('nova-offline');if(!on){if(el)el.remove();return;}if(!el){el=document.createElement('div');el.id='nova-offline';el.setAttribute('role','status');document.body.appendChild(el);}const d=new Date(at||Date.now());el.innerHTML='<span><b>Sin conexión</b> · datos de las '+d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})+'</span>';}
window.addEventListener('online',()=>{if(data?.user){novaOffline(false);load().catch(()=>{});}});
window.addEventListener('offline',()=>{if(data?.user&&!document.getElementById('nova-offline'))novaOffline(true);});
async function load(){const __sig0=page+'|'+serviceFocus+'|'+workerFocus+'|'+msgPeer,__had=!!data?.user;window.__stSame=false;let state;if(snapBoot&&(snapBoot=false,state=snapRead())){setTimeout(()=>load().catch(e=>{if(e&&e.offline)novaOffline(true);}),30);}else{snapBoot=false;try{state=await api('state');if(state.user?.role==='manager')snapWrite(state);novaOffline(false);}catch(e){const x=e&&e.offline&&(()=>{try{return JSON.parse(localStorage.getItem(SNAP)||'null')}catch{return null}})();if(!x?.st){if(e&&e.offline){const c=(()=>{try{return localStorage.getItem('nova-snap-crew')}catch{return null}})();if(c){location.replace('/empleado');return;}}throw e;}if(data?.user){novaOffline(true,x.at);return;}state=x.st;novaOffline(true,x.at);}}if(state.user?.role==='worker'){window.location.replace('/empleado.html');return;}if(state.user?.role==='client'){window.location.replace('/cliente');return;}data=state;if(!EMBED)setTimeout(()=>{try{gestorNotifyTick()}catch{}},0);$('#auth').hidden=true;$('#app').hidden=false;$('#account-name').textContent=data.user.name;$('#account-role').textContent=({manager:'Gestor',coordinator:'Coordinador',worker:'Trabajador'})[data.user.role];$('#avatar').textContent=data.user.name.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase();$('#sync').innerHTML='<span class="live-dot"></span>Actualizado '+new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});if(location.hash.startsWith('#/trabajador/')){const id=decodeURIComponent(location.hash.slice(13));if(list('workers').some(x=>x.id===id)&&page!=='worker-page'){workerFocus=id;page='worker-page'}}if(location.hash.startsWith('#/servicio/')){const id=decodeURIComponent(location.hash.slice(11));if(list('services').some(x=>x.id===id)){serviceFocus=id;page='service-workspace'}}{const dl=window.WaChat&&WaChat.takeDeepLink();if(dl!=null&&manager()){page='messages';msgBox='all';if(dl){msgPeer=dl;msgMobileChat=true;}}}{const g=!EMBED&&window.WaChat&&WaChat.takeGo&&WaChat.takeGo();if(g){/* v136 · el aviso lleva a lo suyo */const i=g.indexOf(':'),k=i<0?g:g.slice(0,i),id=i<0?'':g.slice(i+1);const toSvc=sid=>{if(sid&&list('services').some(x=>x.id===sid)){serviceFocus=sid;page='service-workspace';}};if(k==='svc')toSvc(id);else if(k==='offer')toSvc((list('offers').find(o=>o.id===id)||{}).serviceId);else if(k==='alert')toSvc(((data.staffAlerts||[]).find(a=>a.id===id)||{}).serviceId);else if(k==='req')page='client-requests';else if(k==='invoice'){page='invoices';}}}if(EMBED&&page!=='messages'){page='messages';msgBox=msgBox||'all';}/* v226 · sin cambios en los datos ni en la pantalla: no se vuelve a pintar (nada parpadea ni salta) */if(__had&&window.__stSame&&__sig0===page+'|'+serviceFocus+'|'+workerFocus+'|'+msgPeer){renderNav();return;}/* v227 · datos nuevos mientras escribes: la pantalla espera a que salgas del campo */{const f=document.activeElement;if(__had&&__sig0===page+'|'+serviceFocus+'|'+workerFocus+'|'+msgPeer&&f&&f.matches&&f.matches('input,textarea,select,[contenteditable]')&&f.closest('#content')){renderNav();if(!window.__ofDefer){window.__ofDefer=true;const go=()=>setTimeout(()=>{const g=document.activeElement;if(g&&g.matches&&g.matches('input,textarea,select,[contenteditable]')&&g.closest('#content'))return;document.removeEventListener('focusout',go,true);window.__ofDefer=false;if(!formDirty&&!$('#modal').open)render();},250);document.addEventListener('focusout',go,true);}return;}}renderNav();render();}
function allowed(){return manager()?[...navs.map(x=>x[0]),'messages']:isWorker()?['dashboard','services','calendar','assignments','documents','availability']:['dashboard','services','calendar','assignments','workers','documents','availability'];}
function renderTopMessages(){const ref=$('#refresh');if(!ref||!manager())return;let b=$('#top-msg');if(!b){b=document.createElement('button');b.id='top-msg';b.className='icon-btn top-msg';b.dataset.page='messages';b.setAttribute('aria-label','Mensajes');b.title='Mensajes';ref.parentNode.insertBefore(b,ref);}const n=(unreadMessages().length+(data.clientMessages||[]).filter(m=>m.from==='client'&&!m.readByOffice).length);b.innerHTML=icon('message')+(n?`<b class="top-badge">${n>9?'9+':n}</b>`:'');b.classList.toggle('active',page==='messages');}
function renderNav(){renderTopMessages();{const wm=document.getElementById('worker-mode');if(wm)wm.hidden=!(data.user&&manager());}if(!['service-workspace','service-create','quote-create','worker-page'].includes(page)&&!allowed().includes(page))page='dashboard';$('#nav').innerHTML=navs.filter(n=>allowed().includes(n[0])).map(n=>`${n[3]?`<div class="nav-label">${n[3]}</div>`:''}<button data-page="${n[0]}" class="${(['service-workspace','service-create'].includes(page)?'services':page==='quote-create'?'quotes':page==='worker-page'?'workers':page)===n[0]?'active':''}">${icon(n[2])}<span class="nav-text">${n[1]}</span>${navBadge(n[0])}</button>`).join('');}
function navBadge(k){const n=!data.user||!manager()?0:k==='client-requests'?(data.clientRequests||[]).filter(r=>['pending','in_review'].includes(r.status)).length:k==='messages'?unreadMessages().length+(data.clientMessages||[]).filter(m=>m.from==='client'&&!m.readByOffice).length:k==='incidents'?openIncidents().length:k==='invoices'?list('invoices').filter(invoiceOverdue).length:0;return n?`<b class="nav-badge">${n}</b>`:'';}
/* v89 · diagnóstico de avisos push */
async function pushDiagModal(){const N=window.NovaNotify;let d={};try{d=await N.status();}catch{}
 const st=x=>x>=200&&x<300?'<span class="badge confirmed">'+x+' enviado</span>':'<span class="badge cancelled">'+(x||'sin conexión')+'</span>';
 modal('Avisos en el móvil',`<div class="push-diag"><p>Este dispositivo: <b>${(d.devices||[]).length?'registrado':'no registrado'}</b>. Dispositivos registrados en total: <b>${d.allDevices||0}</b>.</p>${(d.byUser||[]).length?`<p class="footnote">${d.byUser.map(u=>esc(u.name)+' ('+u.devices+')').join(' · ')}</p>`:'<p class="footnote">Nadie ha activado todavía los avisos en su móvil.</p>'}
 <div class="form-footer" style="justify-content:flex-start"><button class="btn primary" type="button" id="push-test-btn">Enviar aviso de prueba a este dispositivo</button><button class="btn" type="button" id="push-off-btn">Desactivar en este dispositivo</button></div>
 <h3 style="margin:16px 0 6px">Últimos envíos</h3>${(d.log||[]).length?`<table><thead><tr><th>Hora</th><th>Para</th><th>Aviso</th><th>Resultado</th></tr></thead><tbody>${d.log.map(l=>`<tr><td>${esc(stamp(l.at))}</td><td>${esc(l.user||'')}</td><td>${esc(l.title||'')}</td><td>${st(l.status)}${l.detail?'<br><small>'+esc(l.detail)+'</small>':''}</td></tr>`).join('')}</tbody></table>`:'<p class="footnote">Todavía no se ha enviado ningún aviso.</p>'}</div>`);
 $('#push-test-btn').onclick=async()=>{try{const r=await N.test();toast(N.describe(r));pushDiagModal();}catch(e){toast(e.message,true)}};
 $('#push-off-btn').onclick=()=>{N.disable();$('#modal').close();renderNotifyBtn();toast('Avisos desactivados en este dispositivo');};
}
/* v92 · servicios rechazados estando disponible (no cuentan urgentes ni ofertas a grupos) */
/* v153 · ficha: puntuación y valoraciones bajas con el motivo del coordinador (solo Gestoría). */
function scoreList(w){const sc=(data.workerScores||{})[w.id];if(!sc||!(sc.rated||sc.unrated))return '';
 const st=x=>Number(x||0)?Number(x)+'★':'—';
 const low=data.assignments.filter(a=>a.workerId===w.id&&!a.archived&&[a.ratingUniformidad,a.ratingPuntualidad,a.ratingActitud].some(v=>Number(v)>0&&Number(v)<3)).sort((x,y)=>y.date.localeCompare(x.date));
 return `<section class="panel score-panel"><header><h3>Puntuación</h3><div class="score-sum"><span class="score-cell ${sc.avg>=8?'top':sc.avg>=6?'mid':sc.rated?'low':'none'}"><b>${sc.points.toLocaleString('es-ES')} pts</b><small>acumulados</small></span><span class="score-cell none"><b>${sc.avg.toLocaleString('es-ES')}/10</b><small>nota media</small></span><span class="score-cell none"><b>${sc.rated}</b><small>turnos valorados</small></span>${sc.fails?`<span class="score-cell low"><b>${sc.fails}</b><small>suspendidos</small></span>`:''}${sc.unrated?`<span class="score-cell none"><b>${sc.unrated}</b><small>sin valorar</small></span>`:''}</div></header>
 ${low.length?`<div class="table-wrap"><table><thead><tr><th>Servicio</th><th>Día</th><th>Uniformidad</th><th>Puntualidad</th><th>Actitud</th><th>Motivo del coordinador</th></tr></thead><tbody>${low.map(a=>`<tr><td><button class="text-btn" data-action="open-service" data-id="${esc(a.serviceId)}">${esc(name('services',a.serviceId))}</button></td><td>${fmt(a.date)}<small>${esc(a.start)}–${esc(a.end)}</small></td><td>${st(a.ratingUniformidad)}</td><td>${st(a.ratingPuntualidad)}</td><td>${st(a.ratingActitud)}</td><td>${a.ratingReason?esc(a.ratingReason):'<span class="muted">Sin motivo (puesta antes de que fuera obligatorio)</span>'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="footnote">Ninguna valoración por debajo de 3 estrellas.</p>'}</section>`;}
function rejectedList(w){const rj=data.assignments.filter(x=>x.workerId===w.id&&!x.archived&&x.status==='rejected'&&x.rejectReason).sort((a,b)=>String(b.rejectedAt||b.date).localeCompare(String(a.rejectedAt||a.date)));if(!rj.length)return '';
 return `<section class="panel rej-panel"><h3>Servicios rechazados</h3><p class="footnote">Turnos asignados que ha rechazado. Cuentan en la ficha los que rechazó habiendo marcado disponibilidad (no cuentan urgentes ni ofertas a grupos).</p>${table(['Servicio','Día','Motivo','Justificante','Cuenta'],rj.slice(0,30).map(x=>`<tr><td>${esc(name('services',x.serviceId))}</td><td>${fmt(x.date)} ${esc(x.start)}–${esc(x.end)}</td><td><b>${esc(x.rejectCategory||'')}</b><small>${esc(x.rejectReason||'')}</small></td><td>${x.rejectProofId?`<a class="text-btn" href="/api/office/document?id=${encodeURIComponent(x.rejectProofId)}">Ver justificante</a>`:'<span class="badge cancelled">Sin justificante</span>'}</td><td>${x.rejectedWhileAvailable?'<span class="badge pending">Sí · estaba disponible</span>':'<span class="muted">No</span>'}</td></tr>`))}</section>`;}
/* v91 · Horario del trabajador (liquidación) y horario del cliente (factura) por separado. */
function segLabel(l){return Array.isArray(l)&&l.length?'<small class="seg-tag">'+esc(l.map(x=>x.start+'–'+x.end).join(' + '))+'</small>':'';}
function segRowsHTML(kind,l){return l.map((x,i)=>`<div class="seg-row" data-kind="${kind}"><label>Inicio<input type="time" step="300" data-s="start" value="${esc(x.start||'')}"></label><label>Fin<input type="time" step="300" data-s="end" value="${esc(x.end||'')}"></label><label>Pausa<select data-s="pause">${[0,60,120,180].map(v=>`<option value="${v}" ${Math.round(Number(x.pause||0)/60)*60===v?'selected':''}>${v?v/60+' h':'0'}</option>`).join('')}</select></label><b class="seg-h"></b><button type="button" class="icon-btn" data-seg-del="${kind}" data-i="${i}" title="Quitar tramo">${icon('trash')}</button></div>`).join('');}
function schedulesEditor(id){
 const a=find('assignments',id);if(!a)return;const base=[{start:a.start,end:a.end,pause:Math.round(Number(a.pause||0)*60)}];
 /* v127 · los dos horarios se editan escribiendo; si quedan igual que el turno, no se guarda nada aparte. */
 let W=(a.workerSchedule||[]).length?a.workerSchedule.map(x=>({...x})):base.map(x=>({...x})),C=(a.clientSchedule||[]).length?a.clientSchedule.map(x=>({...x})):base.map(x=>({...x}));
 const asTurno=l=>l.length===1&&l[0].start===base[0].start&&l[0].end===base[0].end&&Number(l[0].pause||0)===Number(base[0].pause||0)?[]:l;
 const hrs=x=>{if(!x.start||!x.end)return 0;let m=(+x.end.slice(0,2)*60+ +x.end.slice(3))-(+x.start.slice(0,2)*60+ +x.start.slice(3));if(m<=0)m+=1440;return Math.max(0,(m-Number(x.pause||0))/60);};
 const read=kind=>[...document.querySelectorAll('.seg-row[data-kind="'+kind+'"]')].map(r=>({start:r.querySelector('[data-s=start]').value,end:r.querySelector('[data-s=end]').value,pause:Number(r.querySelector('[data-s=pause]').value||0)}));
 const col=(kind,title,sub,l)=>`<section class="seg-col"><header><b>${title}</b><small>${sub}</small></header><div class="seg-list" id="seg-${kind}">${l.length?segRowsHTML(kind,l):`<p class="footnote">Como el turno: <b>${esc(a.start)}–${esc(a.end)}</b>${a.pause?' · pausa '+a.pause+' h':''}.</p>`}</div><div class="seg-tools"><button type="button" class="btn small" data-seg-add="${kind}">${icon('plus')}Añadir tramo</button>${kind==='client'?'<button type="button" class="btn small" data-seg-copy="client">Copiar del trabajador</button><button type="button" class="btn small" data-seg-join="client">Un solo bloque</button>':'<button type="button" class="btn small" data-seg-copy="worker">Copiar del cliente</button>'}<button type="button" class="btn small" data-seg-reset="${kind}">Como el turno</button></div><div class="seg-total" id="seg-total-${kind}"></div></section>`;
 const draw=()=>{modal('Horarios para facturación · '+name('workers',a.workerId),`<p class="footnote">${esc(name('services',a.serviceId))} · ${fmt(a.date)} · ${esc(a.role||'')} · turno ${esc(a.start)}–${esc(a.end)}. El trabajador cobra según su horario y el cliente paga según el suyo; cada uno solo ve el suyo.</p><div class="seg-grid">${col('worker','Horario del trabajador','Liquidación · lo ve el trabajador',W)}${col('client','Horario del cliente','Factura · lo ve el cliente',C)}</div><div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn primary" id="seg-save">${icon('check')}Guardar horarios</button></div>`);$('#modal').classList.add('wide-modal');totals();};
 const totals=()=>{for(const k of ['worker','client']){const l=read(k);document.querySelectorAll('.seg-row[data-kind="'+k+'"]').forEach((r,i)=>{r.querySelector('.seg-h').textContent=hrs(l[i]).toLocaleString('es-ES',{maximumFractionDigits:2})+' h';});const t=$('#seg-total-'+k);if(t)t.innerHTML=l.length?'Total: <b>'+l.reduce((n,x)=>n+hrs(x),0).toLocaleString('es-ES',{maximumFractionDigits:2})+' h</b>':'';}};
 const sync=()=>{if(document.querySelector('.seg-row[data-kind="worker"]')||!W.length)W=read('worker').length?read('worker'):W;if(document.querySelector('.seg-row[data-kind="client"]')||!C.length)C=read('client').length?read('client'):C;};
 draw();
 const m=$('#modal');m.oninput=totals;
 m.onclick=async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.segAdd){sync();const L=t.dataset.segAdd==='worker'?W:C;const last=L[L.length-1];L.push(last?{start:last.end,end:last.end,pause:0}:{...base[0]});draw();}
  else if(t.dataset.segDel){sync();(t.dataset.segDel==='worker'?W:C).splice(Number(t.dataset.i),1);draw();}
  else if(t.dataset.segCopy){sync();if(t.dataset.segCopy==='client')C=(W.length?W:base).map(x=>({...x}));else W=(C.length?C:base).map(x=>({...x}));draw();}
  else if(t.dataset.segJoin){sync();const L=W.length?W:base;const total=L.reduce((n,x)=>n+hrs(x),0);const st=L[0].start;const mins=Math.round(total*60);const en=String(Math.floor(((+st.slice(0,2))*60+ +st.slice(3)+mins)/60)%24).padStart(2,'0')+':'+String(((+st.slice(3))+mins)%60).padStart(2,'0');C=[{start:st,end:en,pause:0}];draw();}
  else if(t.dataset.segReset){sync();if(t.dataset.segReset==='worker')W=base.map(x=>({...x}));else C=base.map(x=>({...x}));draw();}
  else if(t.id==='seg-save'){sync();t.disabled=true;try{await api('assignment-schedules',{id:a.id,worker:asTurno(read('worker')),client:asTurno(read('client'))});m.close();await load();toast('Horarios guardados');}catch(x){t.disabled=false;toast(x.message,true);}}
 };
}
/* v84 · Al recargar datos en la misma página (borrar, asignar…) no se repite la animación de entrada: no parece que la página se refresque. */
let lastRenderKey='';
function render(){{const k=page+'|'+(page==='service-workspace'?serviceFocus:page==='worker-page'?workerFocus:'');const c=$('#content');if(c)c.classList.toggle('no-anim',k===lastRenderKey);lastRenderKey=k;}document.querySelector('.page')?.classList.toggle('is-chat',page==='messages');if(page!=='quote-create')quotePrefill=null;try{renderStaffAlerts()}catch(e){}try{autoServiceForAccepted()}catch(e){}if(page==='worker-page')return workerPageAI();if(page==='service-workspace')return serviceWorkspacePage();if(page==='service-create')return serviceWizard(serviceCreateQuoteId,true);if(page==='quote-create')return quotePlanEditor(planQuoteId,true);const n=navs.find(n=>n[0]===page)||(page==='messages'?['messages','Mensajes','message']:navs[0]);$('#page-title').textContent=isWorker()&&page==='dashboard'?'Mi espacio':n[1];$('#breadcrumb').textContent=n[1];$('#page-description').textContent='';$('#section-label').textContent=manager()?'PANEL DE GESTIÓN':isWorker()?'ÁREA DE TRABAJADOR':'COORDINACIÓN';$('#page-actions').innerHTML='';
 if(page==='client-requests')return clientRequestsPage();
 if(page==='vehicles')return vehiclesPage();if(page==='tariffs')return tariffMatrixPage();if(page==='incidents')return managerIncidentsPage();if(page==='training')return trainingAdminPage();if(page==='messages')return managerMessagesPage();if(page==='closed')return closedPage();if(page==='dashboard')return dashboardAI();if(page==='calendar')return calendar();if(page==='settings')return settingsPage();if(page==='availability')return manager()?teamAvailabilityPage():availabilityPage();if(page==='invoices'&&manager())return invoicesPage();if(page==='audit')return auditPage();
 if(manager()&&['tariffs','services','clients','workers','invoices','quotes','users','assignments','documents'].includes(page)){
 const labels={tariffs:'Nueva categoría',services:'Crear servicio',clients:'Nuevo cliente',workers:'Nuevo trabajador',invoices:'Nueva factura',quotes:'Nuevo presupuesto',expenses:'Nuevo gasto',users:'Crear usuario',assignments:'Asignar personal',documents:'Subir documento'};
 $('#page-actions').innerHTML+=(['workers','users'].includes(page)?button('workers-import','Crear accesos en bloque','users','', ''):'')+(["workers",'clients'].includes(page)?button('import','Importar CSV','upload','', ''):'')+(page==='services'?button('service-wizard','Crear servicio','plus'):page==='quotes'?button('quote-plan-new','Nuevo presupuesto de personal','plus'):button('new',labels[page],'plus',`data-kind="${page}"`));
 }
 collection();}
function stat(label,value,detail,ico='chart',orange=false){return `<div class="stat ${orange?'orange':''}"><div class="stat-icon">${icon(ico)}</div><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`;}
function toolbar(rows){return `<div class="toolbar"><div class="searchbox">${icon('search')}<input id="search" aria-label="Buscar registros" placeholder="Buscar…" value="${esc(query)}"></div><select id="filter" aria-label="Filtrar estado"><option value="">Todos los estados</option>${Object.entries(statuses).map(([v,l])=>`<option value="${v}" ${filter===v?'selected':''}>${l}</option>`).join('')}</select><span class="record-count">${rows.length} registros</span>${manager()?button('export','Exportar','download','',' small'):''}</div>`;}
function serviceInScope(r){return serviceScope==='all'||phaseMatches(servicePhase(r),serviceScope);}
function filtered(kind){return list(kind).filter(r=>kind!=='services'||!manager()||serviceInScope(r)).filter(r=>!filter||r.status===filter||r.type===filter||(['workers','clients','users'].includes(kind)&&(r.active===false?'unavailable':'available')===filter)||(filter==='overdue'&&((kind==='invoices'&&r.status!=='draft'&&r.paid<r.total&&r.dueDate<day())||(kind==='documents'&&r.expires&&r.expires<day())))).filter(r=>!query||[...Object.values(r).filter(v=>typeof v==='string'),name('clients',r.clientId),name('workers',r.workerId),name('services',r.serviceId)].join(' ').toLowerCase().includes(query.toLowerCase()));}
let quoteTab='all';
const QUOTE_TABS=[['all','Todos'],['draft','Borradores'],['issued','Enviados'],['accepted','Aceptados'],['rejected','Rechazados']];
function quotesListHTML(rows){
 const tr=c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`;
 const cnt=k=>k==='all'?rows.length:rows.filter(r=>r.status===k).length,shown=quoteTab==='all'?rows:rows.filter(r=>r.status===quoteTab);
 const tabs=`<div class="wp-tabs" role="tablist">${QUOTE_TABS.map(([k,l])=>`<button role="tab" class="${quoteTab===k?'on':''}" data-action="quote-tab" data-id="${k}">${l} · ${cnt(k)}</button>`).join('')}</div>`;
 if(!shown.length)return tabs+`<div class="panel">${empty('Sin presupuestos','No hay presupuestos en esta pestaña.')}</div>`;
 const groups={};shown.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.ref||'').localeCompare(String(a.ref||''),undefined,{numeric:true})).forEach(r=>{const k=String(r.date||'').slice(0,7);(groups[k]=groups[k]||[]).push(r);});
 return tabs+Object.entries(groups).map(([m,rs])=>{const label=m?(t=>t.charAt(0).toUpperCase()+t.slice(1))(new Date(m+'-01T12:00:00').toLocaleDateString('es-ES',{month:'long',year:'numeric'})):'Sin fecha',tot=rs.reduce((n,r)=>n+Number(r.total||0),0);
  return `<section class="month-box"><header><h3>${esc(label)}</h3><span>${rs.length} presupuesto${rs.length===1?'':'s'} · ${euro(tot)}</span></header>`+table(['Presupuesto','Cliente','Fecha / Validez','Total','Hecho por','Estado',''],rs.map(r=>tr([`${r.ref?`<span class="ref-chip">${esc(r.ref)}</span>`:''}<strong>${esc(r.number||(r.ref?'Presupuesto '+r.ref:'Borrador'))}</strong>${r.autoDraft&&r.status==='draft'?'<span class="auto-chip">Preparado por NOVA · revisar</span>':''}<small>${esc(r.serviceName||name('services',r.serviceId))}${r.requestId?' · <b class="from-client">Área Clientes</b>':''}${r.status==='accepted'&&r.serviceId&&find('services',r.serviceId)?' · servicio creado':''}${r.status==='accepted'&&!(r.serviceId&&find('services',r.serviceId))?` · <button class="text-btn" data-action="quote-make-service" data-id="${esc(r.id)}">Crear servicio</button>`:''}</small>`,esc(name('clients',r.clientId)),`${fmt(r.date)}<small>${fmt(r.dueDate)}</small>`,euro(r.total),esc(responsibleName(r,'preparedBy')||'—'),badge(r.status),rowActions(r,'quotes')])))+`</section>`;}).join('');
}
function rowActions(r,kind){return `<div class="row-actions">${kind==='services'?'':action('view','Ver detalle',r.id,kind)}${manager()&&kind==='workers'&&!workerHistoric(r)?`<button class="icon-btn danger-soft" data-action="archive" data-kind="workers" data-id="${esc(r.id)}" title="Archivar (pasa a Históricos)" aria-label="Archivar trabajador">${icon('trash')}</button>`:''}${manager()&&!['workers','services'].includes(kind)&&(!['invoices','quotes'].includes(kind)||r.status==='draft')?action('edit','Editar',r.id,kind,'edit'):''}${manager()&&kind==='quotes'&&!r.invoiceId?`<button class="icon-btn danger-soft" data-action="quote-delete" data-id="${esc(r.id)}" title="Eliminar presupuesto" aria-label="Eliminar presupuesto">${icon('trash')}</button>`:''}${manager()&&kind==='clients'?`<button class="icon-btn danger-soft" data-action="client-delete" data-id="${esc(r.id)}" title="Eliminar cliente" aria-label="Eliminar cliente">${icon('trash')}</button>`:''}${manager()&&kind==='services'?`<button class="icon-btn danger-soft" data-action="service-delete" data-id="${esc(r.id)}" title="Eliminar servicio" aria-label="Eliminar servicio">${icon('trash')}</button>`:''}</div>`;}
/* v50 · en móvil las tablas se ven como tarjetas: cada celda lleva su encabezado como etiqueta */
function labelTables(root=document){root.querySelectorAll('.table-wrap table:not(.liq-fixed)').forEach(t=>{const hs=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());t.querySelectorAll('tbody tr').forEach(tr=>[...tr.children].forEach((td,i)=>{if(hs[i]&&!td.dataset.label)td.dataset.label=hs[i];}));});}
new MutationObserver(()=>{clearTimeout(labelTables.t);labelTables.t=setTimeout(()=>labelTables(),30);}).observe(document.documentElement,{childList:true,subtree:true});
function table(headers,rows){return `<div class="panel"><div class="table-wrap"><table><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`;}







let planRows=[],planQuoteId='',quotePrefill=null;
function quoteScheduleNames(){return [...new Set(list('tariffs').filter(t=>t.active).map(t=>t.schedule||'Tarifa estándar 2026'))]}
function quotePlanRates(){
 const form=$('#quote-plan-form'),schedule=form?.elements.schedule.value||'Tarifa estándar 2026';
 return list('tariffs').filter(t=>t.active&&(t.schedule||'Tarifa estándar 2026')===schedule);
}
function quotePlanRowHTML(p={},i=0){
 const rates=quotePlanRates(),date=$('#quote-plan-form')?.elements.date?.value||day();
 const f=(key,label,value='',type='text',attr='')=>'<label>'+label+'<input data-plan="'+key+'" value="'+esc(value)+'" type="'+type+'" '+attr+'></label>';
 return '<section class="quote-plan-row" data-plan-index="'+i+'"><header><strong>Bloque '+(i+1)+(p.clientAsk?' <span class="client-ask">El cliente pidió: '+esc(p.clientAsk)+(p.needsVehicle&&p.needsVehicle!=='false'?' · necesita vehículo':'')+'</span>':'')+'</strong><div class="row-actions">'+
 button('quote-plan-duplicate','Duplicar','plus','data-index="'+i+'" type="button"','')+
 button('quote-plan-remove','Eliminar','trash','data-index="'+i+'" type="button"','')+'</div></header>'+
 '<div class="quote-plan-grid">'+
 f('serviceType','Tipo de servicio',p.serviceType||'LOAD IN')+
 f('date','Día',p.date||date,'date','required')+f('start','Inicio',p.start||'08:00','time','required')+
 f('endDate','Día final',p.endDate||p.date||date,'date','required')+f('end','Fin',p.end||'18:00','time','required')+
 '<label>Categoría de personal<select data-plan="categoryId" required>'+selectOptions(rates.map(r=>({id:r.id,name:r.name+(r.clientRate==null?' · Sin tarifa':' · '+euro(r.clientRate))})),p.categoryId)+'</select></label>'+
 f('quantity','N.º trabajadores',p.quantity||1,'number','min="1" max="100" step="1"')+
 f('team','Equipo / escenario',p.team||'')+
''+
 f('locationName','Ubicación / recinto',p.locationName||'')+
 f('locationAddress','Dirección del lugar',p.locationAddress||'')+
 `<input type="hidden" data-plan="placeLat" value="${esc(p.placeLat??'')}"><input type="hidden" data-plan="placeLng" value="${esc(p.placeLng??'')}">`+
 f('pause','Pausa (horas)',p.pause??0,'number','min="0" max="24" step="1"')+
 f('vehicleExtra','Extra vehículo (€ por trabajador)',p.vehicleExtra||'','number','min="0" step="0.01" placeholder="Solo si lleva vehículo"')+'<input type="hidden" data-plan="clientAsk" value="'+esc(p.clientAsk||'')+'"><input type="hidden" data-plan="needsVehicle" value="'+(p.needsVehicle?'true':'')+'">'+
 (()=>{const h=planHours(p),dc=p.dietCount==null||p.dietCount===''?(h>=7?1:0):Number(p.dietCount);return '<label>Dietas por trabajador <small class="qp-dnote">'+(h>12?'⚠️ más de 12 h':h>=7?'7 h o más: con dieta':'menos de 7 h')+'</small><select data-plan="dietCount">'+[0,1,2,3].map(n=>'<option value="'+n+'" '+(dc===n?'selected':'')+'>'+(n?n+(n>1?' dietas':' dieta'):'Sin dieta')+'</option>').join('')+'</select><input type="hidden" data-plan="dietManual" value="'+esc(p.dietManual||'')+'"></label>';})()+
 '</div></section>';
}
const planHours=p=>{if(!p.start||!p.end)return 0;const m=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5)),a=m(p.start),z=m(p.end);return ((z<=a?z+1440:z)-a)/60-Number(p.pause||0);};
document.addEventListener('input',e=>{const row=e.target.closest&&e.target.closest('.quote-plan-row');if(!row)return;const k=e.target.dataset.plan,g=n=>row.querySelector(`[data-plan="${n}"]`);
 if(k==='dietCount'){g('dietManual').value='1';return;}if(!['start','end','pause'].includes(k))return;const h=planHours({start:g('start')?.value,end:g('end')?.value,pause:g('pause')?.value}),note=row.querySelector('.qp-dnote');
 if(note)note.textContent=h>12?'⚠️ más de 12 h':h>=7?'7 h o más: con dieta':'menos de 7 h';if(g('dietManual')?.value!=='1'&&g('dietCount'))g('dietCount').value=h>=7?(Number(g('dietCount').value)||1):0;quotePlanEstimate();},true);
function captureQuotePlanRows(){
 const root=$('#quote-plan-rows');if(!root)return;
 planRows=[...root.querySelectorAll('.quote-plan-row')].map(row=>
  Object.fromEntries([...row.querySelectorAll('[data-plan]')].map(el=>[el.dataset.plan,el.value])));
}
function drawQuotePlanRows(){const root=$('#quote-plan-rows');if(root){let prev='';root.innerHTML=planRows.map((p,i)=>{const d=p.date||'';const head=d&&d!==prev?(()=>{const dt=new Date(d+'T12:00:00');return '<div class="qp-dayhead"><span class="day-tile"><small>'+esc(dt.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''))+'</small><b>'+dt.getDate()+'</b><small>'+esc(dt.toLocaleDateString('es-ES',{month:'short'}).replace('.',''))+'</small></span><b>'+esc((x=>x.charAt(0).toUpperCase()+x.slice(1))(dt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})))+'</b><button type="button" class="day-del" data-action="quote-plan-day-del" data-date="'+esc(d)+'" title="Eliminar este día" aria-label="Eliminar este día"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>';})():'';prev=d||prev;return head+quotePlanRowHTML(p,i);}).join('');}quotePlanEstimate()}
function quotePlanEstimate(){
 const root=$('#quote-plan-estimate');if(!root)return;
 const config=data.settings||{vat:21},rates=quotePlanRates();let base=0,invalid=0,crew=0;
 for(const p of $$('#quote-plan-rows .quote-plan-row').map(row=>
   Object.fromEntries([...row.querySelectorAll('[data-plan]')].map(el=>[el.dataset.plan,el.value])))){
  if(!p.categoryId)continue;
  const t=rates.find(x=>x.id===p.categoryId),n=Number(p.quantity),pause=Number(p.pause||0);
  const endD=p.end<=p.start?new Date(Date.parse(p.date+'T12:00:00Z')+864e5).toISOString().slice(0,10):p.date,from=Date.parse(p.date+'T'+p.start+':00Z'),to=Date.parse(endD+'T'+p.end+':00Z');
  if(!t||t.clientRate==null||!Number.isFinite(from)||!Number.isFinite(to)||to<=from||!Number.isInteger(n)||n<1){invalid++;continue}
  const units=t.unit==='day'?1:Math.max((to-from)/3600000-pause,t.minHours);
  if(units<=0){invalid++;continue}
  base+=Math.round(n*units*t.clientRate*(1+(t.incrementPercent||0)/100)*100)/100;crew+=n;const sch=$('#quote-plan-form')?.elements.schedule?.value||'Tarifa estándar 2026',dr=(data.dietRates||[]).find(r=>r.id===sch||r.schedule===sch);base+=n*Number(p.dietCount||0)*Number(dr?.clientRate??16.5);
 }
 root.innerHTML='<div class="quote-plan-total"><div><small>Personal presupuestado</small><strong>'+crew+'</strong></div>'+
 '<div><small>Base estimada</small><strong>'+euro(base)+'</strong></div>'+
 '<div><small>Con IVA ('+esc(config.vat??21)+'%)</small><strong>'+euro(base*(1+Number(config.vat??21)/100))+'</strong></div></div>'+
 (invalid?'<p class="error">Revisa '+invalid+' bloques: categoría sin precio, fechas u horas incorrectas.</p>':'');
}
function quotePlanEditor(id='',refresh=false){
 if(!refresh)planQuoteId=id;
 page='quote-create';renderNav();$('#page-title').textContent=id?'Editar presupuesto':'Nuevo presupuesto';
 $('#breadcrumb').textContent='Presupuestos / '+(id?'Editar':'Nuevo');$('#section-label').textContent='PLANIFICACIÓN DE PERSONAL';
 $('#page-description').textContent='Jornadas, tipos de servicio, horarios, ubicaciones y categorías.';
 $('#page-actions').innerHTML=button('quote-create-cancel','Volver a presupuestos','left','','');
 const q=id?find('quotes',id):null;if(q&&q.status!=='draft')return toast('Solo puedes editar un presupuesto en borrador.',true);
 planQuoteId=id;
 window.__aqNote=q&&q.autoDraft?`<div class="notice wide auto-note"><b>Presupuesto preparado automáticamente por NOVA</b> a partir de la petición del cliente. Revisa categorías, horarios y dietas y, si todo está bien, guárdalo y envíalo.${(q.autoReview||[]).length?' <b>Revisar:</b> '+esc(q.autoReview.join(' · ')):''}</div>`:'';
 const schedules=quoteScheduleNames(),chosen=q?.schedule||schedules[0]||'Tarifa estándar 2026';
 const d=q?.date||day(),due=q?.dueDate||new Date(Date.now()+30*86400000).toISOString().slice(0,10);
 const pre=!q&&quotePrefill?quotePrefill:null;
 planRows=q?.staffPlan?.length?q.staffPlan.map(x=>({...x})):pre?.staffPlan?.length?pre.staffPlan.map(x=>({...x})):[{quantity:1,date:d,endDate:d,start:'08:00',end:'18:00',pause:0,serviceType:'LOAD IN'}];
 const form='<form id="quote-plan-form"><div class="form-grid">'+(window.__aqNote||'')+
 (pre?`<input type="hidden" name="requestId" value="${esc(pre.requestId)}"><div class="notice wide">Presupuesto a partir de la petición del cliente <b>${esc(pre.title)}</b>. Revisa categorías y horarios antes de emitirlo.</div>`:'')+
 field('serviceName','Nombre del evento / servicio',q?.serviceName||pre?.serviceName||'','text','required',true)+
 select('clientId','Cliente',list('clients').filter(c=>c.active),q?.clientId||pre?.clientId)+
 select('schedule','Tarifa aplicable',schedules.map(name=>({id:name,name})),chosen)+
 field('serviceVenue','Ubicación principal (opcional)',q?.serviceVenue||'')+
 field('contactName','Persona de contacto del cliente',q?.contactName||pre?.contactName||'')+field('contactPhone','Teléfono de contacto',q?.contactPhone||pre?.contactPhone||'','tel')+
 field('date','Fecha del presupuesto',d,'date','required')+field('dueDate','Válido hasta',due,'date','required')+
 '<label class="wide">Observaciones<textarea name="notes">'+esc(q?.notes||'')+'</textarea></label></div>'+
 '<div class="subhead"><div><h3>Jornadas, tipos de servicio y personal</h3><p>Añade un bloque por horario, ubicación y categoría. Puedes duplicar bloques para otros días.</p></div>'+
 button('quote-plan-add','Añadir bloque','plus','type="button"','')+'</div>'+
 '<div id="quote-plan-rows"></div><div id="quote-plan-estimate"></div>'+
 '<div class="form-error" role="alert" hidden></div>'+
 '<div class="form-footer"><button type="button" class="btn" data-action="close">Cancelar</button><button type="submit" class="btn primary">Guardar presupuesto</button></div></form>';
 $('#content').innerHTML='<div class="service-create-intro"><h2>'+esc(q?'Editar presupuesto':'Presupuesto de personal')+'</h2><p>Organiza las líneas por jornada y tipo de servicio.</p></div>'+form;window.scrollTo({top:0,behavior:'auto'});
 drawQuotePlanRows();
 const formEl=$('#quote-plan-form');
 enhanceClientSelects(formEl);ensureCoordInputs(formEl,'serviceVenueLat','serviceVenueLng',q?.serviceVenueLat,q?.serviceVenueLng);attachPlaceSearch(formEl.elements.serviceVenue,{lat:'serviceVenueLat',lng:'serviceVenueLng'});
 formEl.elements.schedule.addEventListener('change',()=>{
  const previous=planRows.map(x=>({...x}));captureQuotePlanRows();
  const rates=quotePlanRates();
  planRows=planRows.map((r,i)=>{const oldRate=list('tariffs').find(x=>x.id===r.categoryId);
   return {...r,categoryId:rates.find(t=>t.name===oldRate?.name)?.id||''};
  });drawQuotePlanRows();
 });
 formEl.addEventListener('input',e=>{if(e.target.closest('.quote-plan-row'))quotePlanEstimate()});
 formEl.onsubmit=async e=>{
  e.preventDefault();const submit=formEl.querySelector('[type=submit]'),err=formEl.querySelector('.form-error');
  captureQuotePlanRows();err.hidden=true;
  try{
   if(planRows.some(p=>!p.categoryId||!p.quantity))throw Error('Todos los bloques necesitan categoría y cantidad.');
   submit.disabled=true;
   const record={...Object.fromEntries(new FormData(formEl)),staffPlan:planRows,...(q?{id:q.id,revision:q.revision}:{})};
   const result=await api('quote-plan-save',{record});
   page='quotes';await load();detail('quotes',result.record.id);
   toast('Presupuesto guardado · '+planRows.length+' bloques');
  }catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false}finally{submit.disabled=false}
 };
}

function tariffGroupsPage(){
 const rates=filtered('tariffs'),schedules=[...new Set(rates.map(r=>r.schedule||'Tarifa estándar 2026'))];
 $('#page-actions').innerHTML=button('tariff-new-schedule','Nueva tarifa','plus')+button('new','Añadir categoría','plus','data-kind="tariffs"','');
 $('#content').innerHTML='<p class="footnote">Cada tarifa contiene sus categorías, como HAND B, HAND A, Crew Head o Forklifter. Los precios y mínimos se editan por categoría.</p>'+
 schedules.map(schedule=>{
 const cats=rates.filter(t=>(t.schedule||'Tarifa estándar 2026')===schedule),groups=[...new Set(cats.map(c=>c.group||'Personalizado'))];
 return '<section class="panel tariff-schedule"><header><h3>'+esc(schedule)+'</h3><small>'+cats.length+' categorías</small></header>'+
 groups.map(group=>'<details class="tariff-group" open><summary class="tariff-group-head"><strong>'+esc(group)+'</strong><span>'+cats.filter(c=>(c.group||'Personalizado')===group).length+' categorías</span></summary>'+
 '<div class="table-wrap"><table><thead><tr><th>Categoría</th><th>Pago bruto</th><th>Tarifa cliente</th><th>Mínimo</th><th></th></tr></thead><tbody>'+
 cats.filter(c=>(c.group||'Personalizado')===group).map(t=>'<tr><td><strong>'+esc(t.name)+'</strong><small>'+esc(t.unit==='day'?'Por jornada':'Por hora')+'</small></td><td>'+(t.workerRate==null?'Por definir':euro(t.workerRate))+'</td><td>'+(t.clientRate==null?'Por definir':euro(t.clientRate))+'</td><td>'+esc(t.minHours)+' h</td><td>'+action('edit','Editar categoría',t.id,'tariffs','edit')+'</td></tr>').join('')+'</tbody></table></div></details>').join('')+'</section>';
 }).join('');
}
function newTariffSchedule(){
 const sources=[...new Set(list('tariffs').map(t=>t.schedule||'Tarifa estándar 2026'))];
 modal('Duplicar tarifa',formWrap(field('name','Nombre de la nueva tarifa','','text','required',true)+select('source','Copiar todas las categorías de',sources.map(name=>({id:name,name})),sources[0])+field('increasePercent','Incremento (%) · negativo = descuento',0,'number','min="-99" max="500" step="0.01"')+select('applyTo','Aplicar el incremento a',[{id:'client',name:'Tarifa cliente'},{id:'worker',name:'Pago trabajador'},{id:'both',name:'Ambos precios'}],'client')+'<p class="footnote wide">Se crea una copia independiente de todas las categorías y mínimos. No se modifica la tarifa original.</p>','Duplicar tarifa'));
 formHandler(b=>api('tariff-schedule-create',b));
}
let wizardPositions=[],serviceCreateQuoteId='';
function wizardPositionRow(p={},index=0){
 const chosen=$('#service-wizard-form [name=tariffSchedule]')?.value||'Tarifa estándar 2026',tariffs=list('tariffs').filter(t=>t.active&&(t.schedule||'Tarifa estándar 2026')===chosen),workers=list('workers').filter(w=>w.active);
 const f=(key,label,value='',type='text')=>'<label>'+label+'<input data-position="'+key+'" type="'+type+'" value="'+esc(value)+'"></label>';
 return '<section class="position-row" data-position-index="'+index+'"><header><strong>Línea '+(index+1)+'</strong><div class="row-actions">'+button('wizard-duplicate-position','Duplicar','plus','data-index="'+index+'" type="button"','')+'<button type="button" data-action="wizard-remove-position" data-index="'+index+'" class="btn">Eliminar</button></div></header><div class="form-grid">'+
 '<label>Categoría individual<select data-position="categoryId" required>'+selectOptions(tariffs.map(t=>({id:t.id,name:(t.schedule||'Tarifa estándar 2026')+' · '+t.name})),p.categoryId)+'</select></label>'+
 '<label>Trabajador (opcional)<select data-position="workerId">'+selectOptions(workers.map(w=>({id:w.id,name:w.name})),p.workerId,'Dejar sin asignar')+'</select></label>'+
 f('serviceType','Tipo de servicio',p.serviceType||'Montaje')+f('quantity','N.º puestos con esta categoría',p.quantity||1,'number')+f('team','Equipo / escenario',p.team)+
 f('date','Fecha',p.date||$('#service-wizard-form [name=date]')?.value||'','date')+f('start','Inicio',p.start||'08:00','time')+
 f('endDate','Fecha de fin',p.endDate||p.date||$('#service-wizard-form [name=date]')?.value||'','date')+f('end','Fin',p.end||'18:00','time')+
 f('pause','Pausa (h)',p.pause??0,'number','min="0" max="8" step="1"')+
 '<label>Dietas<select data-position="diets"><option value="false" '+(String(p.diets)==='true'?'':'selected')+'>Sin dietas</option><option value="true" '+(String(p.diets)==='true'?'selected':'')+'>Con dietas</option></select></label>'+
 f('locationName','Ubicación',p.locationName||'')+f('locationAddress','Dirección',p.locationAddress||'')+
 '</div></section>';
}
function wizardRows(){
 const root=$('#wizard-positions');if(root)root.innerHTML=wizardPositions.map(wizardPositionRow).join('');
}
function captureWizardPositions(){
 const nodes=$$('#wizard-positions .position-row');
 wizardPositions=nodes.map(el=>Object.fromEntries([...el.querySelectorAll('[data-position]')].map(input=>[input.dataset.position,input.value])));
}

/* v120 · Crear servicio igual que la petición de NOVA Clientes: datos del servicio, calendario de días y turnos de cada día
   (cada turno puede llevar varios perfiles en líneas una debajo de otra). Los cambios no recargan el formulario entero. */
const SF_TYPES=['MONTAJE','DESMONTAJE','LOAD IN','LOAD OUT','CARGA','DESCARGA'];
let sf=null;
const sfDay=d=>d?new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'}):'';
const sfLong=d=>{if(!d)return '';const s=new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});return s.charAt(0).toUpperCase()+s.slice(1);};
const sfPeople=l=>Number(l.quantity||0)+(l.extra||[]).reduce((n,x)=>n+Number(x.quantity||0),0);
const sfHours=l=>{if(!l.start||!l.end)return 0;const [a,b]=[l.start,l.end].map(t=>Number(t.slice(0,2))*60+Number(t.slice(3,5)));return ((b<=a?b+1440:b)-a)/60-Number(l.pause||0);};
/* v211 · dietas por línea: se ponen solas con 7 h o más de trabajo (sin contar la pausa); solo la oficina las quita/pone a mano. Máximo 12 h por turno. */
const DIET_MIN_H=7,SHIFT_MAX_H=12;
const sfDietOn=x=>x.dietOverride===true||x.dietOverride===false?x.dietOverride:sfHours(x)>=DIET_MIN_H;
const sfDietSig=x=>[sfHours(x),sfDietOn(x),String(x.dietOverride)].join('|');
function sfDietHTML(x){const h=Math.round(sfHours(x)*100)/100,on=sfDietOn(x),hs=String(h).replace('.',','),over=h>SHIFT_MAX_H,manual=x.dietOverride===true||x.dietOverride===false;
 return `<div class="sf-xdiet ${over?'over':on?'on':'off'}" data-sig="${sfDietSig(x)}" data-dov="${manual?String(x.dietOverride):''}"><span class="sf-dico">${over?'<svg class="ic-warn" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17v.5"/></svg>':on?'<svg class="ic-diet" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-1.7 1-3 3-3 6v3h3v9"/></svg>':''}</span><span class="sf-dtxt">${over?`<b>${hs} h de trabajo</b> · más de ${SHIFT_MAX_H} h: se pedirá confirmación${on?' · con dieta':''}`:on?`<b>Con dieta</b> · ${hs} h de trabajo${manual&&h<DIET_MIN_H?' · puesta a mano':''}`:`<b>Sin dieta</b> · ${hs} h de trabajo${manual&&h>=DIET_MIN_H?' · quitada a mano':h<DIET_MIN_H?' (menos de '+DIET_MIN_H+' h)':''}`}</span><button type="button" class="sf-dbtn" data-sf="diet">${on?'Quitar dieta':'Poner dieta'}</button></div>`;}
const sfBlank=d=>({date:d,categoryId:'',quantity:1,extra:[],start:'08:00',end:'16:00',pause:0,serviceType:'MONTAJE',team:'',diets:false});
function sfCats(){const chosen=$('#service-wizard-form [name=tariffSchedule]')?.value||'Tarifa estándar 2026';const ts=list('tariffs').filter(t=>t.active&&(t.schedule||'Tarifa estándar 2026')===chosen);const groups=[...new Set(ts.map(t=>t.group||'Personalizado'))];return {ts,groups};}
function sfCatOptions(value,ph){const {ts,groups}=sfCats();return `<option value="">${esc(ph)}</option>`+groups.map(g=>`<optgroup label="${esc(g)}">${ts.filter(t=>(t.group||'Personalizado')===g).map(t=>`<option value="${esc(t.id)}" ${t.id===value?'selected':''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join('');}
function sfStepper(attr,value){return `<div class="sf-stepper"><span class="sf-cap">Personas</span><button type="button" data-sf="step" data-d="-1" aria-label="Menos">−</button><input ${attr} type="number" min="1" max="100" value="${esc(value||1)}"><button type="button" data-sf="step" data-d="1" aria-label="Más">+</button></div>`;}
function sfXRow(x,l){return `<div class="sf-xrow"><label class="sf-grow sf-cat"><span class="sr-only">Perfil</span><select data-xf="categoryId" aria-label="Perfil">${sfCatOptions(x.categoryId,'Elige un perfil…')}</select></label>${sfStepper('data-xf="quantity"',x.quantity)}<label class="sf-t sf-ts"><span>Desde</span><input data-xf="start" type="time" step="900" value="${esc(x.start||l?.start||'08:00')}" aria-label="Desde"></label><label class="sf-t sf-te"><span>Hasta</span><input data-xf="end" type="time" step="900" value="${esc(x.end||l?.end||'16:00')}" aria-label="Hasta"><em class="sf-next" ${(x.end||l?.end||'16:00')<=(x.start||l?.start||'08:00')?'':'hidden'}>+1 día</em></label><label class="sf-t sf-tp"><span>Pausa</span><select data-xf="pause" aria-label="Pausa">${[[0,'0'],[1,'1h'],[2,'2h'],[3,'3h']].map(([v,t])=>`<option value="${v}" ${Math.round(Number(x.pause??l?.pause??0))===v?'selected':''}>${t}</option>`).join('')}</select></label><button type="button" class="sf-xdel" data-sf="xdel" aria-label="Quitar perfil" title="Quitar perfil"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>${sfDietHTML({start:x.start||l?.start||'08:00',end:x.end||l?.end||'16:00',pause:x.pause??l?.pause??0,dietOverride:x.dietOverride})}</div>`;}
function sfTurno(l,i){const custom=l.serviceType&&!SF_TYPES.includes(String(l.serviceType).toUpperCase());const night=l.end<=l.start;
 return `<article class="sf-turno" data-i="${i}"><header><span class="sf-n"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><div class="sf-grow"><b class="sf-sum">${esc(sfSumText(l))}</b><small>${esc(l.serviceType||'Servicio')}${l.team?' · '+esc(l.team):''}</small></div><button type="button" class="btn small" data-sf="dup">Duplicar</button><button type="button" class="btn small danger" data-sf="del">Quitar</button></header>
 <div class="sf-grid"><div class="sf-xhead"><span>Perfil</span><span>Personas</span><span>Desde</span><span>Hasta</span><span>Pausa</span><span></span></div>
 <div class="sf-xlist">${[{categoryId:l.categoryId,quantity:l.quantity,start:l.start,end:l.end,pause:l.pause,dietOverride:l.dietOverride},...(l.extra||[])].map(x=>sfXRow(x,l)).join('')}</div>
 <div class="sf-span3"><button type="button" class="sf-xadd" data-sf="xadd">+ Añadir otro perfil a este servicio</button></div>
 
 <label>Tipo de servicio<select data-f="serviceTypeSel">${SF_TYPES.map(w=>`<option ${!custom&&String(l.serviceType||'').toUpperCase()===w?'selected':''}>${w}</option>`).join('')}<option value="__other" ${custom?'selected':''}>OTRO (ESCRIBIR)</option></select>${custom?`<input data-f="serviceType" placeholder="Escribe el tipo" value="${esc(l.serviceType)}" maxlength="80">`:''}</label>
 <label>Equipo / escenario<input data-f="team" value="${esc(l.team||'')}" placeholder="Opcional"></label></div></article>`;}
function sfCalendar(){if(!sf.month)sf.month=(sf.days[0]||day()).slice(0,7);const d=new Date(sf.month+'-01T12:00:00'),count=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),first=(d.getDay()+6)%7,t=day(),sel=new Set(sf.days);
 return `<div class="sf-cal"><div class="sf-cal-h"><button type="button" class="btn small" data-sf="month" data-d="-1" aria-label="Mes anterior"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button><b>${esc(d.toLocaleDateString('es-ES',{month:'long',year:'numeric'}))}</b><button type="button" class="btn small" data-sf="month" data-d="1" aria-label="Mes siguiente"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>
 <div class="sf-cal-g">${['L','M','X','J','V','S','D'].map(x=>`<span class="dn">${x}</span>`).join('')}${'<span></span>'.repeat(first)}${Array.from({length:count},(_,i)=>{const ds=sf.month+'-'+String(i+1).padStart(2,'0');return `<button type="button" class="dd ${sel.has(ds)?'on':''} ${ds===t?'today':''}" data-sf="day" data-d="${ds}">${i+1}</button>`;}).join('')}</div>
 <p class="muted small">${sf.days.length?`<b>${sf.days.length} día${sf.days.length>1?'s':''}:</b> ${sf.days.map(sfDay).map(esc).join(' · ')}`:'Pulsa los días para marcarlos. Puedes marcar días sueltos o seguidos.'}</p></div>`;}
function sfDayBlock(d,di){const idx=sf.lines.map((l,i)=>[l,i]).filter(([l])=>l.date===d);
 const dt=new Date(d+'T12:00:00');return `<div class="sf-day" data-date="${d}"><div class="sf-day-h"><span class="day-tile"><small>${esc(dt.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''))}</small><b>${dt.getDate()}</b><small>${esc(dt.toLocaleDateString('es-ES',{month:'short'}).replace('.',''))}</small></span><b>${esc(sfLong(d))}</b><span class="muted small">${idx.length} servicio${idx.length===1?'':'s'}</span>${di>0?`<button type="button" class="btn small" data-sf="copy-prev">Copiar servicios del día anterior</button>`:''}${idx.length&&sf.days.length>1?`<button type="button" class="btn small" data-sf="copy-all">Usar estos servicios en todos los días</button>`:''}<button type="button" class="day-del" data-sf="day" data-d="${d}" title="Eliminar este día" aria-label="Eliminar el ${esc(sfLong(d))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><div class="sf-turnos">${idx.map(([l,i])=>sfTurno(l,i)).join('')}</div><button type="button" class="sf-add" data-sf="add">＋ Añadir servicio el ${esc(sfDay(d))}</button></div>`;}
function sfDraw(part){const y=window.scrollY;
 if(part!=='days'&&$('#sf-cal'))$('#sf-cal').innerHTML=sfCalendar();
 if($('#sf-days'))$('#sf-days').innerHTML=sf.days.length?sf.days.map(sfDayBlock).join(''):'<div class="empty"><b>Primero marca los días</b> en el calendario de arriba.</div>';
 sfSummary();window.scrollTo({top:y});}
function sfRead(){for(const card of $$('#sf-days .sf-turno')){const l=sf.lines[Number(card.dataset.i)];if(!l)continue;
  const selT=card.querySelector('[data-f=serviceTypeSel]');for(const el of card.querySelectorAll('[data-f]')){const k=el.dataset.f;if(k==='serviceType'&&selT&&selT.value!=='__other')continue;if(k==='serviceTypeSel'){if(el.value!=='__other')l.serviceType=el.value;}else if(k==='diets')l.diets=el.checked;else if(k==='quantity')l.quantity=Math.max(1,Math.min(100,Number(el.value)||1));else if(k==='pause')l.pause=Number(el.value)||0;else l[k]=k==='serviceType'?el.value.trim().toUpperCase():el.value;}
  const rs=[...card.querySelectorAll('.sf-xrow')].map(r=>({categoryId:r.querySelector('[data-xf=categoryId]').value,quantity:Math.max(1,Math.min(100,Number(r.querySelector('[data-xf=quantity]').value)||1)),start:r.querySelector('[data-xf=start]').value||'08:00',end:r.querySelector('[data-xf=end]').value||'16:00',pause:Number(r.querySelector('[data-xf=pause]').value)||0,dietOverride:{true:true,false:false}[r.querySelector('.sf-xdiet')?.dataset.dov]}));
  if(rs.length){Object.assign(l,rs[0]);l.extra=rs.slice(1);}
  [...card.querySelectorAll('.sf-xrow')].forEach((r,k)=>{const x=rs[k],d=r.querySelector('.sf-xdiet');if(!x||!d)return;const h=sfDietHTML(x);if(d.dataset.sig!==sfDietSig(x))d.outerHTML=h;});
  const s=card.querySelector('.sf-sum');if(s)s.textContent=sfSumText(l);}}
const sfSumText=l=>{const hs=[...new Set([l,...(l.extra||[])].map(x=>(x.start||l.start)+'–'+(x.end||l.end)))];const p=sfPeople(l);return hs.join(' · ')+' · '+p+' persona'+(p==1?'':'s');};
function sfSummary(){const ls=sf.lines;if(!$('#sf-sum-t'))return;$('#sf-sum-t').textContent=ls.length;$('#sf-sum-p').textContent=ls.reduce((n,l)=>n+sfPeople(l),0);$('#sf-sum-h').textContent=Math.round(ls.reduce((n,l)=>n+[l,...(l.extra||[])].reduce((m,x)=>m+Math.max(0,sfHours({start:x.start||l.start,end:x.end||l.end,pause:x.pause??l.pause}))*Number(x.quantity||0),0),0)*10)/10+' h';$('#sf-sum-d').textContent=sf.days.length?(sf.days.length===1?fmt(sf.days[0]):fmt(sf.days[0])+' – '+fmt(sf.days.at(-1))):'—';}
let sfLong_=[];
function sfPositions(){sfLong_=[];const next=d=>new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10);const out=[];
 for(const l of sf.lines){const base={serviceType:l.serviceType||'MONTAJE',date:l.date,pause:l.pause||0,team:l.team||'',diets:String(!!l.diets)};
  for(const p of [{categoryId:l.categoryId,quantity:l.quantity,start:l.start,end:l.end,pause:l.pause,dietOverride:l.dietOverride},...(l.extra||[])]){const st=p.start||l.start,en=p.end||l.end,px={start:st,end:en,pause:p.pause??l.pause??0,dietOverride:p.dietOverride};if(sfHours(px)>SHIFT_MAX_H)sfLong_.push(`${sfDay(l.date)} ${st}–${en} (${String(Math.round(sfHours(px)*100)/100).replace('.',',')} h)`);if(sfHours(px)<=0)throw Error(`Revisa el horario del ${sfDay(l.date)} ${st}–${en}.`);if(!p.categoryId)throw Error('Elige el perfil de cada línea el '+sfDay(l.date)+' '+st+', o quítala con la X.');for(let i=0;i<Number(p.quantity||1);i++)out.push({...base,diets:String(sfDietOn(px)),pause:Number(p.pause??l.pause??0),start:st,end:en,endDate:en<=st?next(l.date):l.date,categoryId:p.categoryId,quantity:1});}}
 return out;}
function serviceWizard(quoteId='',refresh=false){
 if(!refresh)serviceCreateQuoteId=quoteId;
 page='service-create';renderNav();
 $('#page-title').textContent='Crear servicio';$('#breadcrumb').textContent='Servicios / Nuevo servicio';$('#section-label').textContent='PLANIFICACIÓN OPERATIVA';
 $('#page-description').textContent='Igual que una petición de cliente: datos del servicio, días y turnos de cada día.';
 $('#page-actions').innerHTML=button('service-create-cancel','Volver a servicios','left','','');
 const quote=quoteId?find('quotes',quoteId):null,clients=list('clients').filter(c=>c.active);
 const eligible=list('quotes').filter(q=>['draft','issued','accepted'].includes(q.status)&&(!q.serviceId||q.id===quoteId));
 sf={days:[],lines:[],month:''};
 const fromPlan=()=>!!find('quotes',$('#wizard-quote')?.value)?.staffPlan?.length;
 $('#content').innerHTML=`<form id="service-wizard-form" class="sf-order"><div class="sf-main">
 <section class="panel sf-step"><div class="sf-step-h"><span>1</span><div class="grow"><h3>¿Qué servicio es?</h3><small>Puedes partir de un presupuesto: sus bloques se pasan a jornadas y puestos.</small></div><button type="button" class="btn ai-btn" data-sf="ai-fill">${AI_SPARK}Rellenar con IA</button></div><div class="form-grid">
  <label class="wide">Presupuesto existente (opcional)<select name="quoteId" id="wizard-quote">${selectOptions(eligible.map(q=>({id:q.id,name:(q.number||'Presupuesto')+' · '+name('clients',q.clientId)})),quoteId,'Crear sin presupuesto')}</select></label>
  ${field('name','Nombre del servicio *',quote?.serviceName||'','text','required maxlength="200" placeholder="p. ej. Concierto en el Palau Sant Jordi"',true)}
  ${select('clientId','Cliente',clients,quote?.clientId)}${select('tariffSchedule','Tarifa aplicable',quoteScheduleNames().map(n=>({id:n,name:n})),quote?.schedule||quoteScheduleNames()[0]||'Tarifa estándar 2026')}
  ${field('venue','Recinto o ubicación *',quote?.serviceVenue||'','text','required placeholder="Escribe y elige el recinto" autocomplete="off"',true)}
  ${field('venueContactName','Contacto del recinto',quote?.venueContactName||'','text','maxlength="120" placeholder="Nombre de la persona del recinto"')}${field('venueContactPhone','Teléfono del contacto del recinto',quote?.venueContactPhone||'','tel','maxlength="40"')}
  <label class="wide">Observaciones<textarea name="notes" placeholder="Accesos, vestuario, EPI, carga y descarga, catering…"></textarea></label></div><div id="wizard-quote-preview"></div></section>
 <section class="panel sf-step sf-plan"><div class="sf-step-h"><span>2</span><div><h3>¿Qué días?</h3></div></div><div id="sf-cal"></div></section>
 <section class="panel sf-step sf-plan"><div class="sf-step-h"><span>3</span><div><h3>Servicios de cada día</h3><small>Si acaba después de medianoche, pon la hora igual (22:00 → 06:00). Cada persona es un puesto que se asigna por separado.</small></div></div><div id="sf-days"></div></section>
 <div class="form-error" role="alert" hidden></div></div>
 <aside class="sf-side"><div class="panel sf-sumbox"><h3>Resumen</h3><div class="sf-sum-row"><span>Servicios</span><b id="sf-sum-t">0</b></div><div class="sf-sum-row"><span>Personas</span><b id="sf-sum-p">0</b></div><div class="sf-sum-row"><span>Horas</span><b id="sf-sum-h">0 h</b></div><div class="sf-sum-row"><span>Días</span><b id="sf-sum-d">—</b></div>
 <button class="btn primary" type="submit">Crear servicio y jornadas</button><button type="button" class="btn" data-action="service-create-cancel">Cancelar</button></div></aside></form>`;
 window.scrollTo({top:0,behavior:'auto'});
 const form=$('#service-wizard-form');
 const quotePreview=()=>{const q=find('quotes',$('#wizard-quote').value),on=!!q?.staffPlan?.length;$('#wizard-quote-preview').innerHTML=on?'<div class="notice"><strong>'+q.staffPlan.length+' bloques presupuestados · '+q.staffPlan.reduce((a,r)=>a+r.quantity,0)+' puestos</strong><p>Se crearán las jornadas, horarios, categorías y ubicaciones exactamente desde el presupuesto. Puedes añadir más puestos después en la página del servicio.</p></div>':'';$$('.sf-plan',form).forEach(s=>s.hidden=on);};
 sfDraw();quotePreview();
 enhanceClientSelects(form);ensureCoordInputs(form,'venueLat','venueLng',quote?.serviceVenueLat,quote?.serviceVenueLng);attachPlaceSearch(form.elements.venue,{lat:'venueLat',lng:'venueLng'});
 $('#wizard-quote').onchange=()=>{const q=find('quotes',$('#wizard-quote').value);if(q){form.elements.clientId.value=q.clientId;form.elements.tariffSchedule.value=q.schedule||'Tarifa estándar 2026';if(q.serviceName)form.elements.name.value=q.serviceName;if(q.serviceVenue)form.elements.venue.value=q.serviceVenue;if(q.serviceVenueLat!=null){form.elements.venueLat.value=q.serviceVenueLat;form.elements.venueLng.value=q.serviceVenueLng;}}quotePreview();};
 form.elements.tariffSchedule.onchange=()=>{sfRead();const valid=new Set(sfCats().ts.map(t=>t.id));for(const l of sf.lines){if(!valid.has(l.categoryId))l.categoryId='';l.extra=(l.extra||[]).map(x=>({...x,categoryId:valid.has(x.categoryId)?x.categoryId:''}));}sfDraw('days');};
 form.addEventListener('input',e=>{const xr=e.target.closest('.sf-xrow');if(xr){const a=xr.querySelector('[data-xf=start]')?.value,z=xr.querySelector('[data-xf=end]')?.value,n=xr.querySelector('.sf-next');if(n)n.hidden=!(a&&z&&z<=a);}});
 form.addEventListener('input',e=>{if(!e.target.closest('.sf-turno'))return;const t=e.target;if(t.dataset.f==='serviceTypeSel'){if(t.value!=='__other'){t.closest('label')?.querySelector('[data-f=serviceType]')?.remove();const hs=t.closest('.sf-turno')?.querySelector('header small');if(hs)hs.textContent=t.value;}sfRead();if(t.value==='__other'){sf.lines[Number(t.closest('.sf-turno').dataset.i)].serviceType='';const card=t.closest('.sf-turno'),l=sf.lines[Number(card.dataset.i)];card.outerHTML=sfTurno({...l,serviceType:'OTRO'},Number(card.dataset.i));$(`#sf-days .sf-turno[data-i="${card.dataset.i}"] [data-f=serviceType]`).value='';$(`#sf-days .sf-turno[data-i="${card.dataset.i}"] [data-f=serviceType]`).focus();}return;}sfRead();sfSummary();});
 form.addEventListener('change',e=>{if(e.target.closest('.sf-turno')){sfRead();sfSummary();}});
 form.addEventListener('click',e=>{const b=e.target.closest('[data-sf]');if(!b)return;e.preventDefault();const a=b.dataset.sf,card=b.closest('.sf-turno'),dayEl=b.closest('.sf-day');sfRead();
  if(a==='month'){const d=new Date(sf.month+'-01T12:00:00');d.setMonth(d.getMonth()+Number(b.dataset.d));sf.month=d.toISOString().slice(0,7);$('#sf-cal').innerHTML=sfCalendar();return;}
  if(a==='day'){const d=b.dataset.d;if(sf.days.includes(d)){if(sf.lines.some(l=>l.date===d)&&!confirm('¿Quitar el '+sfLong(d)+' y sus servicios?'))return;sf.days=sf.days.filter(x=>x!==d);sf.lines=sf.lines.filter(l=>l.date!==d);}else{sf.days=[...sf.days,d].sort();const prev=sf.days.filter(x=>x<d).at(-1),src=sf.lines.filter(l=>l.date===prev);sf.lines.push(...(src.length?src.map(l=>({...structuredClone(l),date:d})):[sfBlank(d)]));}return sfDraw();}
  if(a==='step'){const inp=b.parentElement.querySelector('input');inp.value=Math.max(1,Math.min(100,(Number(inp.value)||1)+Number(b.dataset.d)));sfRead();sfSummary();return;}
  if(a==='xadd'){const l=sf.lines[Number(card.dataset.i)];card.querySelector('.sf-xlist').insertAdjacentHTML('beforeend',sfXRow({categoryId:'',quantity:1,start:l.start,end:l.end,pause:l.pause},l));card.querySelector('.sf-xlist .sf-xrow:last-child select').focus();sfRead();sfSummary();return;}
  if(a==='ai-fill'){modal('Rellenar el servicio con IA',`<form id="sf-ai" class="form-grid"><p class="footnote wide">Pega el correo, WhatsApp o nota del cliente. NOVA IA rellena el nombre, el lugar, los días y las líneas (perfil, personas, horario y pausa). Las dietas se ponen solas según las horas. Revisa todo antes de crear.</p><label class="wide">Petición del cliente<textarea name="text" rows="9" maxlength="4000" required placeholder="Ej.: Hola, para el sábado 9 necesitamos 6 mozos de 8 a 18 h con 1 h de comida y 2 carretilleros de 7 a 15 en el Palau Sant Jordi…"></textarea></label><div class="form-actions wide"><button type="button" class="btn" data-action="close">Cancelar</button><button class="btn primary ai-btn" type="submit">${AI_SPARK}Rellenar</button></div></form>`);
   const mf=$('#sf-ai');mf.elements.text.focus();mf.onsubmit=async ev=>{ev.preventDefault();const sb=mf.querySelector('[type=submit]');sb.disabled=true;sb.innerHTML=AI_SPARK+'Leyendo…';
    try{const d=await api('ai-quote-draft',{text:mf.elements.text.value});const {ts}=sfCats(),all=list('tariffs');
     const mapCat=id=>{if(!id)return '';if(ts.some(t=>t.id===id))return id;const nm=String(all.find(t=>t.id===id)?.name||'').toUpperCase();return ts.find(t=>String(t.name).toUpperCase()===nm)?.id||'';};
     const next=dd=>new Date(Date.parse(dd+'T12:00:00Z')+864e5).toISOString().slice(0,10);const lines=[],days=new Set();
     for(const p of d.staffPlan||[]){if(!p.date)continue;let dd=p.date;const last=p.endDate&&p.endDate>=p.date&&!(p.end<=p.start&&p.endDate===next(p.date))?p.endDate:p.date;for(let k=0;k<31&&dd<=last;k++,dd=next(dd)){days.add(dd);lines.push({...sfBlank(dd),categoryId:mapCat(p.categoryId),quantity:p.quantity||1,start:p.start,end:p.end,pause:Number(p.pause||0),serviceType:SF_TYPES.includes(p.serviceType)?p.serviceType:(p.serviceType&&p.serviceType!=='SERVICIO'?p.serviceType:'MONTAJE'),extra:[]});}}
     if(!lines.length)throw Error('No he encontrado días ni horarios en el texto. Añade la fecha y el horario.');
     /* juntar perfiles con el mismo día y horario en un mismo servicio */
     const merged=[];for(const l of lines){const m=merged.find(x=>x.date===l.date&&x.serviceType===l.serviceType&&x.start===l.start&&x.end===l.end);if(m)m.extra.push({categoryId:l.categoryId,quantity:l.quantity,start:l.start,end:l.end,pause:l.pause});else merged.push(l);}
     sf.days=[...days].sort();sf.lines=merged;sf.month=sf.days[0].slice(0,7);
     if(d.serviceName&&!form.elements.name.value.trim())form.elements.name.value=d.serviceName;if(d.venue&&!form.elements.venue.value.trim())form.elements.venue.value=d.venue;
     $('#modal').close();sfDraw();const miss=merged.flatMap(l=>[l,...l.extra]).filter(x=>!x.categoryId).length;
     toast(`Rellenado: ${sf.days.length} día${sf.days.length>1?'s':''} y ${merged.length} servicio${merged.length>1?'s':''}.${miss?' Elige el perfil en '+miss+' línea'+(miss>1?'s':'')+'.':''}`);
     if(d.questions?.length)setTimeout(()=>toast('Dudas: '+d.questions.join(' · '),true),2600);
    }catch(err){toast(err.message,true);sb.disabled=false;sb.innerHTML=AI_SPARK+'Rellenar';}};return;}
  if(a==='diet'){const r=b.closest('.sf-xrow'),d=r.querySelector('.sf-xdiet'),x={start:r.querySelector('[data-xf=start]').value,end:r.querySelector('[data-xf=end]').value,pause:Number(r.querySelector('[data-xf=pause]').value)||0};const auto=sfHours(x)>=DIET_MIN_H,want=!d.classList.contains('on');d.dataset.dov=want===auto?'':String(want);sfRead();sfSummary();return;}
  if(a==='xdel'){if(card.querySelectorAll('.sf-xrow').length<2){sf.lines.splice(Number(card.dataset.i),1);return sfDraw('days');}b.closest('.sf-xrow').remove();sfRead();sfSummary();return;}
  if(a==='add'){const d=dayEl.dataset.date,last=sf.lines.filter(l=>l.date===d).at(-1);sf.lines.push(last?{...structuredClone(last),categoryId:'',quantity:1,extra:[]}:sfBlank(d));const i=sf.lines.length-1;dayEl.querySelector('.sf-turnos').insertAdjacentHTML('beforeend',sfTurno(sf.lines[i],i));{const n=sf.lines.filter(l=>l.date===d).length;dayEl.querySelector('.sf-day-h .small').textContent=n+(n===1?' servicio':' servicios');}sfSummary();return;}
  if(a==='dup'){const i=Number(card.dataset.i);sf.lines.push(structuredClone(sf.lines[i]));const j=sf.lines.length-1;card.insertAdjacentHTML('afterend',sfTurno(sf.lines[j],j));sfSummary();return;}
  if(a==='del'){sf.lines.splice(Number(card.dataset.i),1);return sfDraw('days');}
  if(a==='copy-prev'){const d=dayEl.dataset.date,prev=sf.days[sf.days.indexOf(d)-1];sf.lines=sf.lines.filter(l=>l.date!==d).concat(sf.lines.filter(l=>l.date===prev).map(l=>({...structuredClone(l),date:d})));return sfDraw('days');}
  if(a==='copy-all'){const d=dayEl.dataset.date,src=sf.lines.filter(l=>l.date===d);sf.lines=src.concat(sf.days.filter(x=>x!==d).flatMap(x=>src.map(l=>({...structuredClone(l),date:x}))));return sfDraw('days');}
 });
 form.onsubmit=async e=>{
  e.preventDefault();const submit=form.querySelector('[type=submit]'),err=form.querySelector('.form-error');err.hidden=true;sfRead();
  try{
   const b=Object.fromEntries(new FormData(form));let positions=[];
   if(!fromPlan()){if(!sf.days.length)throw Error('Marca al menos un día en el calendario.');if(!sf.lines.length)throw Error('Añade al menos un servicio.');positions=sfPositions();if(sfLong_.length&&!confirm('⚠️ CONFORME: hay turnos de más de 12 h de trabajo:\n\n• '+sfLong_.join('\n• ')+'\n\n¿Crear el servicio igualmente?'))throw Error('Revisa los turnos de más de 12 h.');if(positions.length>300)throw Error('El máximo es de 300 puestos por servicio. Divide el evento en varios servicios.');
    b.date=sf.days[0];b.endDate=positions.map(p=>p.endDate).sort().at(-1);b.start=positions.filter(p=>p.date===b.date).map(p=>p.start).sort()[0];b.end=positions.filter(p=>p.endDate===b.endDate).map(p=>p.end).sort().at(-1);}
   submit.disabled=true;
   const result=await api('service-create',{quoteId:b.quoteId,service:b,positions});
   await load();openServicePage(result.record.id);
   toast('Servicio creado con '+result.positions.length+' puestos y '+result.days.length+' jornadas');
  }catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false;err.scrollIntoView({block:'center',behavior:'smooth'});}finally{submit.disabled=false}
 };
}
let serviceFocus='',serviceTab='planning',blockCategoryRows=[{categoryId:'',quantity:1}],blockEditorId='',blockEditorService='';
function openServicePage(id){
 if(!find('services',id))return toast('Servicio no encontrado',true);
 serviceFocus=id;serviceTab='planning';page='service-workspace';query='';filter='';
 if(location.hash!=='#/servicio/'+encodeURIComponent(id))history.pushState({serviceId:id},'','#/servicio/'+encodeURIComponent(id));
 renderNav();$('#content')?.classList.remove('no-anim');lastRenderKey='service-workspace|'+serviceFocus;serviceWorkspacePage();window.scrollTo({top:0,behavior:'auto'});
}
function servicePlaceName(id){return list('servicePlaces').find(x=>x.id===id)?.name||find('services',serviceFocus)?.venue||'Recinto del servicio'}
function serviceRows(){
 const sv=find('services',serviceFocus),days=list('serviceDays').filter(x=>x.serviceId===serviceFocus),
 blocks=list('serviceBlocks').filter(x=>x.serviceId===serviceFocus),places=list('servicePlaces').filter(x=>x.serviceId===serviceFocus),
 coordinators=list('serviceCoordinators').filter(x=>x.serviceId===serviceFocus),
 positions=list('orderLines').filter(x=>x.serviceId===serviceFocus&&x.status!=='cancelled'),
 assigned=list('assignments').filter(x=>x.serviceId===serviceFocus);
 return {sv,days,blocks,places,coordinators,positions,assigned};
}
function servicePostTable(posts,assignments){
 if(!posts.length)return '<div class="empty">Todavía no hay puestos en este bloque.</div>';
 return '<div class="table-wrap"><table><thead><tr><th>Categoría</th><th>Trabajador</th><th>Horario y fichaje</th><th>Estado</th><th></th></tr></thead><tbody>'+
 posts.map(p=>{
   const a=assignments.find(x=>x.orderLineId===p.id&&!x.archived&&x.status!=='rejected');
   return '<tr'+(p.reserve?' class="reserve-row"':'')+'><td><strong>'+(p.reserve?'RESERVA':esc(p.role))+'</strong>'+(p.reserve?'<small class="reserve-tag">Hand A · 3 h si sigue de reserva</small>':'')+'<small>'+esc(p.serviceType||'')+'</small></td>'+
   '<td>'+(a?'<span class="pt-who">'+avatar(find('workers',a.workerId)||{id:a.workerId,name:name('workers',a.workerId)},34)+'<span>'+esc(name('workers',a.workerId))+'</span></span>'+(a.withdrawRequested?'<small class="wd-tag" data-action="staff-alerts">Baja solicitada · revisar</small>':'')+(find('workers',a.workerId)?.external?'<small class="ext-tag">Externo · '+esc(name('externalCompanies',find('workers',a.workerId).externalCompanyId))+'</small>':''):'<span class="unfilled-tag">Sin cubrir</span>'+((data.offers||[]).some(o=>o.orderLineId===p.id&&o.status==='open')?(()=>{const o=(data.offers||[]).find(o=>o.orderLineId===p.id&&o.status==='open'),y=Object.values(o.responses||{}).filter(r=>r.answer==='yes').length;return '<span class="offer-tag">Ofrecido · '+y+' interesado'+(y===1?'':'s')+'</span>';})():''))+'</td>'+
   '<td>'+clockChips(p,a)+(()=>{const on=a?Number(a.dietCount||0)>0:!!p.diets;return '<button type="button" class="diet-chip '+(on?'on':'off')+'" data-action="line-diet" data-id="'+esc(p.id)+'" data-on="'+(on?1:0)+'" title="'+(on?'Quitar la dieta de este puesto':'Poner dieta en este puesto')+'">'+(on?'<svg class="ic-diet" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-1.7 1-3 3-3 6v3h3v9"/></svg> Con dieta':'Sin dieta')+'<i>'+(on?'Quitar':'Poner')+'</i></button>';})()+'</td><td>'+(a?badge(a.status):'—')+'</td><td><div class="row-actions">'+
   (a?button('line-manage','Gestionar','edit','data-id="'+esc(p.id)+'"',' small'):button('assign-slot','Asignar','plus','data-id="'+esc(p.id)+'"',' small')+action('line-manage','Horario del puesto',p.id,'orderLines','clock'))+
   (p.reserve?button('line-reserve-off','Quitar reserva','check','data-id="'+esc(p.id)+'"',' small'):'')+
   action('line-dup','Añadir otro puesto igual al bloque',p.id,'orderLines','plus')+(a?action('line-unassign-quick','Quitar a la persona del puesto (otro clic elimina el puesto)',p.id,'orderLines','trash'):action('line-delete','Eliminar puesto',p.id,'orderLines','trash'))+'</div></td></tr>';
 }).join('')+'</tbody></table></div>';
}
function serviceWorkspacePage(){
 const {sv,days,blocks,places,coordinators,positions,assigned}=serviceRows();
 if(!sv){page='services';return render()}
 $('#page-title').textContent=sv.name;$('#breadcrumb').textContent='Servicios / '+sv.name;
 $('#section-label').textContent='SERVICIO'+(sv.ref?' '+sv.ref:'')+' · '+(statuses[sv.status]||sv.status||'').toUpperCase();
 $('#page-description').textContent=fmt(sv.date)+' – '+fmt(sv.endDate)+' · '+sv.venue;
 $('#page-actions').innerHTML=button('service-back','Volver a servicios','left','','')+
 button('history','Historial','clock','data-kind="services" data-id="'+esc(sv.id)+'"','')+button('edit','Editar servicio','edit','data-kind="services" data-id="'+esc(sv.id)+'"','')+button('service-delete','Eliminar','trash','data-id="'+esc(sv.id)+'"','danger-soft');
 const svStaff=staffing(sv),totalUnfilled=svStaff.missing;
 if(serviceTab==='staff')serviceTab='planning';
 const svInc=list('incidents').filter(i=>i.serviceId===sv.id&&!i.archived),svIncOpen=svInc.filter(i=>i.status!=='resolved').length;
 const menu=[['planning','Jornadas y horarios'],['places','Ubicaciones'],['coordinators','Coordinación'],['incidents','Incidencias'+(svIncOpen?' · '+svIncOpen:'')],['closing','Cierre y facturación']];
 const nav='<div class="service-workspace-nav">'+menu.map(([k,label])=>'<button class="'+(serviceTab===k?'selected':'')+'" type="button" data-action="service-tab" data-tab="'+k+'">'+label+'</button>').join('')+'</div>';
 const top='<div class="service-overview"><div><span class="eyebrow">CLIENTE Y RECINTO</span><h3 class="so-client">'+esc(name('clients',sv.clientId))+'</h3><p>'+esc(sv.venue)+'</p>'+
 '<div class="service-meta">'+badge(sv.status)+'<span>'+fmt(sv.date)+' — '+fmt(sv.endDate)+'</span><span>Tarifa: '+esc(sv.tariffSchedule||'Estándar')+'</span>'+(sv.closedBy?'<span>Cierre: '+esc(responsibleName(sv,'closedBy'))+'</span>':'')+(()=>{const q=list('quotes').find(q=>q.serviceId===sv.id&&q.preparedBy);return q?'<span>Presupuesto: '+esc(responsibleName(q,'preparedBy'))+'</span>':'';})()+'</div></div>'+
 '<div class="service-metrics"><div><strong>'+svStaff.need+'</strong><small>Puestos</small></div><div><strong>'+assigned.length+'</strong><small>Asignados</small></div><div class="'+(totalUnfilled?'warn':'')+'"><strong>'+totalUnfilled+'</strong><small>Sin cubrir</small></div><div><strong>'+assigned.filter(a=>(a.checkIn||a.present)&&!a.checkOut&&!a.noShow).length+'</strong><small>Presentes ahora</small></div></div>'+(()=>{const ph=servicePhase(sv);return '<div class="service-flow-bar">'+flowStepper(ph)+'<div class="service-next"><div><span class="eyebrow">'+(ph.next?'SIGUIENTE PASO':'ESTADO')+'</span><strong class="flow-label '+ph.tone+'">'+esc(ph.label)+'</strong></div>'+(nextButton(ph,false)||'<span class="flow-ok">'+icon('check')+'Nada pendiente</span>')+'</div></div>';})()+'</div>';
 let body='';
 if(serviceTab==='planning'){
  const allDates=[...new Set([sv.date,...days.map(d=>d.date),...blocks.map(b=>b.date),...positions.map(l=>l.date)].filter(Boolean))].sort();
  body='<div class="service-section-header"><div><h3>Jornadas y tipos de servicio</h3><p>Crea jornadas, añade horarios y organiza diferentes equipos en cada ubicación.</p></div>'+
   button('service-day-new','Añadir jornada','plus','','')+'</div>'+
   allDates.map(date=>{
    const blocksOn=blocks.filter(b=>b.date===date).sort((a,b)=>a.start.localeCompare(b.start)),
    legacy=positions.filter(p=>p.date===date&&!p.blockId);
    const dayRecord=days.find(d=>d.date===date);
    const dtt=new Date(date+'T12:00:00');return '<section class="service-day-panel"><header><span class="day-tile"><small>'+esc(dtt.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''))+'</small><b>'+dtt.getDate()+'</b><small>'+esc(dtt.toLocaleDateString('es-ES',{month:'short'}).replace('.',''))+'</small></span><div class="grow"><span class="eyebrow">JORNADA</span><h3>'+esc((x=>x.charAt(0).toUpperCase()+x.slice(1))(dtt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})))+'</h3><small>'+esc(dayRecord?.name||'Planificación del día')+'</small></div>'+
    '<div class="service-day-actions">'+button('service-block-new','Añadir tipo de servicio','plus','data-date="'+date+'"','')+
    (dayRecord?button('service-day-edit','Editar jornada','edit','data-id="'+esc(dayRecord.id)+'"','')+button('service-day-remove','Eliminar jornada','trash','data-id="'+esc(dayRecord.id)+'"',''):'')+'</div></header>'+
    blocksOn.map(block=>{
     const posts=positions.filter(p=>p.blockId===block.id).sort((a,b)=>catRank(a.role||find('tariffs',a.categoryId)?.name)-catRank(b.role||find('tariffs',b.categoryId)?.name)||(a.start+a.end).localeCompare(b.start+b.end)),hrs=[...new Set(posts.map(p=>p.start+'–'+p.end))];
     return '<article class="service-block"><div class="service-block-heading"><div><span class="eyebrow">'+posts.length+' puesto'+(posts.length===1?'':'s')+(hrs.length>1?' · '+hrs.length+' horarios':'')+'</span><div class="blk-time">'+esc(hrs.length===1?hrs[0]:(block.start||'')+(block.end?'–'+block.end:''))+'</div><h4>'+esc(block.serviceType)+'</h4>'+
     '<p>'+esc(block.team||'Sin equipo')+' · '+esc(servicePlaceName(block.placeId))+'</p><p class="blk-tags">'+[block.clientCatering?'Cátering cliente':'Sin cátering',block.hasPause?'Con pausa':'Sin pausa',block.uniform||'Uniformidad PW','EPI: '+((block.epi||'Guantes+Botas+Chaleco+Casco')==='Guantes+Botas+Chaleco+Casco'?'completo':String(block.epi).replace(/\+/g,' + '))].map(t=>'<span>'+esc(t)+'</span>').join('')+'</p>'+(block.notes?'<p class="blk-notes">'+esc(block.notes)+'</p>':'')+'<p><strong>Coordinador:</strong> '+(coordinatorLabel(block)?esc(coordinatorLabel(block)):'<span class="muted">Sin asignar</span>'+(()=>{const sg=coordSuggest(block,1);return sg.length?' · <button type="button" class="text-btn coord-sugg" data-action="block-coordinator" data-id="'+esc(block.id)+'">NOVA IA propone a '+esc(sg[0].w.name)+'</button>':'';})())+'</p>'+(blockCrewHeads(block).length?'<p><strong>Crew Head:</strong> '+esc(blockCrewHeads(block).map(id=>name('workers',id)).join(', '))+'</p>':'')+'</div>'+
     '<div class="service-block-tools">'+button('service-block-add-positions','Añadir puestos','plus','data-id="'+esc(block.id)+'"','')+
     (posts.some(p=>!p.reserve&&!assigned.some(x=>x.orderLineId===p.id&&!x.archived&&x.status!=='rejected'))?button('block-propose','Proponer equipo','users','data-id="'+esc(block.id)+'"',' primary'):'')+
     button('block-coordinator','Coordinador','users','data-id="'+esc(block.id)+'"','')+
     button('service-block-edit','Editar bloque','edit','data-id="'+esc(block.id)+'"','')+
     button('service-block-remove','Eliminar bloque','trash','data-id="'+esc(block.id)+'"','')+'</div></div>'+
     servicePostTable(posts,assigned)+'</article>';
    }).join('')+
    (legacy.length?'<article class="service-block"><div class="service-block-heading"><div><h4>Puestos existentes</h4><p>Asignaciones anteriores no agrupadas por bloque</p></div></div>'+servicePostTable(legacy,assigned)+'</article>':'')+
    (!blocksOn.length&&!legacy.length?'<p class="service-empty">Todavía no hay horarios para esta jornada.</p>':'')+
    '</section>';
   }).join('');
 }else if(serviceTab==='staff'){
  body='<div class="service-section-header"><div><h3>Personal y fichajes del servicio</h3><p>Asigna cada trabajador a un puesto, revisa sus confirmaciones y corrige los fichajes desde su turno.</p></div>'+
  button('service-block-new','Crear bloque de personal','plus','','')+'</div>'+
  (positions.length?servicePostTable(positions,assigned):'<div class="panel empty">Añade primero un bloque de horario y sus puestos.</div>');
 }else if(serviceTab==='places'){
  body='<div class="service-section-header"><div><h3>Ubicaciones</h3><p>Puedes tener varios recintos, escenarios o puntos de encuentro en un mismo servicio.</p></div>'+
  button('service-place-new','Nueva ubicación','plus','','')+'</div>'+
  (places.length?'<div class="service-place-grid">'+places.map(p=>{
   const mapsLink=p.mapsUrl||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([p.name,p.address].filter(Boolean).join(', '));
   const src='https://www.google.com/maps?q='+encodeURIComponent(p.lat!=null?p.lat+','+p.lng:(p.address||p.name))+'&output=embed';
   return '<section class="service-place-card"><div><h4>'+esc(p.name)+'</h4><p>'+esc(p.address||'Sin dirección')+'</p>'+
   '<small>'+esc(p.lat!=null?'Radio de fichaje: '+p.radiusMeters+' m · Coordenadas configuradas':'Sin geolocalización configurada')+'</small></div>'+
   '<div class="service-place-actions"><a href="'+esc(mapsLink)+'" target="_blank" rel="noopener noreferrer">Abrir Google Maps</a>'+
   button('service-place-edit','Editar','edit','data-id="'+esc(p.id)+'"','')+
   button('service-place-remove','Eliminar','trash','data-id="'+esc(p.id)+'"','')+'</div>'+
   '<details><summary>Ver mapa</summary><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa de '+esc(p.name)+'" src="'+esc(src)+'"></iframe></details></section>';
  }).join('')+'</div>':'<div class="panel empty">Añade tu primera ubicación. Puedes buscarla en Google Maps y guardar sus datos.</div>');
 if(serviceTab==='places'){
  const docs=list('documents').filter(d=>d.serviceId===sv.id&&d.shareWithStaff);
  body+='<div class="service-section-header" style="margin-top:26px"><div><h3>Documentación para el personal</h3><p>Plan de autoprotección, PRL del recinto u otras instrucciones. La descargan los trabajadores asignados desde la página del servicio.</p></div>'+button('service-doc-new','Subir documento','upload','data-id="'+esc(sv.id)+'"','')+'</div>'+
  (docs.length?'<div class="panel">'+docs.map(d=>'<div class="list-item"><div class="grow"><p>'+esc(d.name)+'</p><small>'+fmt(d.createdAt)+' · '+Math.round(d.size/1024)+' KB</small></div><a class="icon-btn" href="/api/office/document?id='+encodeURIComponent(d.id)+'" aria-label="Descargar">'+icon('download')+'</a></div>').join('')+'</div>':'<div class="panel empty">Sin documentos compartidos con el personal.</div>');
 }
 }else if(serviceTab==='incidents'){
  /* v231 · incidencias del servicio dentro de su ficha */
  const T={general:'General',delay:'Retraso',absence:'Ausencia',behaviour:'Comportamiento',safety:'Seguridad / PRL',material:'Material / equipo',category_change:'Cambio de categoría',other:'Otra',colleagues:'Con compañeros',software:'App / software'};
  const rowsI=svInc.slice().sort((a,b)=>(a.status==='resolved')-(b.status==='resolved')||String(b.createdAt).localeCompare(String(a.createdAt)));
  body='<div class="service-section-header"><div><h3>Incidencias del servicio</h3><p>'+(svInc.length?svIncOpen+' abierta'+(svIncOpen===1?'':'s')+' de '+svInc.length:'Este servicio no tiene incidencias.')+'</p></div>'+'<button class="btn" type="button" data-page="incidents">'+icon('info')+'Ver todas las incidencias</button>'+'</div>'+
   (rowsI.length?'<div class="svinc-list">'+rowsI.map(i=>{const imp=i.ai?.importance||i.severity||'';return '<article class="svinc '+(i.status==='resolved'?'done':imp==='high'?'high':'')+'"><div class="grow"><div class="svinc-top"><b>'+esc(T[i.type]||'General')+'</b><small>'+stamp(i.createdAt)+(i.workerId?' · '+esc(name('workers',i.workerId)):'')+(i.colleague?' · con '+esc(i.colleague):'')+'</small></div><p>'+esc(i.ai?.summary||String(i.description||'').slice(0,220))+'</p>'+(i.ai?.action&&i.status!=='resolved'?'<p class="svinc-do"><b>Qué hacer:</b> '+esc(String(i.ai.action).slice(0,260))+'</p>':'')+'</div><div class="svinc-side">'+(i.status==='resolved'?'<span class="badge confirmed">Resuelta</span>':(imp==='high'?'<span class="badge rejected">Importante</span>':'<span class="badge pending">Abierta</span>')+button('incident-resolve','Resuelta','check','data-id="'+esc(i.id)+'"',' small'))+'</div></article>';}).join('')+'</div>':'<p class="service-empty">Sin incidencias. Las que registren coordinadores, Crew Heads o trabajadores de este servicio aparecerán aquí.</p>');
 }else if(serviceTab==='closing'){
  body=serviceClosingTab(sv);
 }else{
  const bl=blocks.slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  body='<div class="service-section-header"><div><h3>Coordinación por turno</h3><p>Cada turno tiene un coordinador elegido entre el personal asignado. Quien tenga la categoría CREW HEAD ese día ve todo el servicio en Crew Control.</p></div></div>'+
   (bl.length?'<div class="panel">'+bl.map(b=>{const c=coordinatorLabel(b),ch=blockCrewHeads(b);return '<div class="list-item"><div class="grow"><p><b>'+fmt(b.date)+' · '+esc(b.serviceType||'Turno')+' · '+esc(b.start)+'–'+esc(b.end)+'</b></p><small>Coordinador: '+(c?esc(c):'sin asignar')+(ch.length?' · Crew Head: '+esc(ch.map(id=>name('workers',id)).join(', ')):'')+'</small></div>'+button('block-coordinator',c?'Cambiar':'Elegir coordinador','users','data-id="'+esc(b.id)+'"',' small')+'</div>';}).join('')+'</div>':'<div class="panel empty">Crea primero los turnos y asigna el personal.</div>');
 }
 const chg=(data.clientRequests||[]).filter(r=>r.serviceId===sv.id&&r.type==='change').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];
 const banner=sv.clientChangeUnseen?`<div class="client-change-banner"><span class="ccb-ic">${icon('edit')}</span><div><b>El cliente ha modificado este servicio</b><small>${esc(stamp(sv.clientChangedAt||''))}${chg?.applied?` · ${chg.applied.added} puestos añadidos · ${chg.applied.retimed} horarios cambiados · ${chg.applied.removed} retirados`:''}${chg?.applied?.blocked?.length?' · <b>'+chg.applied.blocked.length+' cosas a revisar</b>':''}</small>${chg?.applied?.blocked?.length?`<ul>${chg.applied.blocked.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${chg?.notes?`<p>«${esc(chg.notes)}»</p>`:''}</div><button class="btn" data-action="client-change-seen" data-id="${esc(sv.id)}">${icon('check')}Revisado</button></div>`:'';
 $('#content').innerHTML=banner+top+nav+body;
}
function serviceDayEditor(id=''){
 const old=find('serviceDays',id),sv=find('services',serviceFocus);
 const form=field('date','Día',old?.date||sv.date,'date','required')+
 field('name','Nombre de la jornada',old?.name||'Jornada')+
 notes(old?.notes||'','Observaciones');
 modal(old?'Editar jornada':'Añadir jornada',formWrap(form));
 formHandler(b=>api('service-day-save',{record:{...b,serviceId:serviceFocus,...(old?{id:old.id,revision:old.revision}:{})}}));
}
function servicePlaceEditor(id=''){
 const old=find('servicePlaces',id);
 const content=field('name','Nombre de la ubicación',old?.name||'','text','required',true)+
 field('address','Dirección o punto de encuentro',old?.address||'','text','',true)+
 field('mapsUrl','Enlace de Google Maps (opcional)',old?.mapsUrl||'','url','placeholder="https://www.google.com/maps/..."',true)+
 field('lat','Latitud para fichaje (opcional)',old?.lat??'','number','step="any" min="-90" max="90"')+
 field('lng','Longitud para fichaje (opcional)',old?.lng??'','number','step="any" min="-180" max="180"')+
 field('radiusMeters','Radio de fichaje (m)',old?.radiusMeters||500,'number','min="100" max="5000"')+
 '<p class="footnote wide">Busca la ubicación en Google Maps, copia el enlace y pégalo aquí. Si el enlace incluye coordenadas se completarán automáticamente; si es corto, puedes introducirlas manualmente. No se solicita acceso a tu cuenta Google.</p>'+
 '<div class="wide">'+button('service-maps-search','Buscar en Google Maps','search','type="button"','')+'</div>';
 modal(old?'Editar ubicación':'Añadir ubicación',formWrap(content));
 const link=$('#editor [name=mapsUrl]');
 link.addEventListener('change',()=>{
  const m=link.value.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)||link.value.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if(m){$('#editor [name=lat]').value=m[1];$('#editor [name=lng]').value=m[2];}
 });
 formHandler(b=>api('service-place-save',{record:{...b,serviceId:serviceFocus,...(old?{id:old.id,revision:old.revision}:{})}}));
}
function serviceBlockCategoryField(c={},i=0){
 return '<div class="block-category-row" data-category-index="'+i+'">'+
 '<label>Categoría<select data-cat="categoryId" required>'+selectOptions(list('tariffs').filter(t=>t.active&&(!find('services',serviceFocus)?.tariffSchedule||(t.schedule||'Tarifa estándar 2026')===find('services',serviceFocus).tariffSchedule)).map(t=>({id:t.id,name:t.name})),c.categoryId)+'</select></label>'+
 '<label>Tipo de puesto<select data-cat="reserve"><option value="false" '+(String(c.reserve)==='true'?'':'selected')+'>Puesto normal</option><option value="true" '+(String(c.reserve)==='true'?'selected':'')+'>Reserva (si sigue de reserva: Hand A · 3 h)</option></select></label>'+
 '<label>N.º trabajadores<input data-cat="quantity" type="number" min="1" max="200" step="1" value="'+esc(c.quantity||1)+'"></label>'+
 '<label>Inicio<input data-cat="start" type="time" required value="'+esc(c.start||'08:00')+'"></label><label>Fin<input data-cat="end" type="time" required value="'+esc(c.end||'18:00')+'"></label><label>Pausa (h)<input data-cat="pause" type="number" min="0" max="8" step="1" value="'+esc(c.pause??0)+'"></label>'+
 '<label>Dietas<select data-cat="diets"><option value="false" '+(String(c.diets)==='true'?'':'selected')+'>Sin dietas</option><option value="true" '+(String(c.diets)==='true'?'selected':'')+'>Con dietas</option></select></label>'+
 '<button type="button" class="btn" data-action="block-category-remove" data-index="'+i+'">Quitar</button></div>';
}
function captureBlockCategories(){
 const root=$('#block-categories');if(!root)return;
 blockCategoryRows=[...root.querySelectorAll('.block-category-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-cat]')].map(el=>[el.dataset.cat,el.value])));
}
function drawBlockCategories(){
 const root=$('#block-categories');if(root)root.innerHTML=blockCategoryRows.map(serviceBlockCategoryField).join('');
}
const UNIFORMS=['Uniformidad PW','Ropa negra','Ropa del cliente','Sin requisito'],EPIS=['Guantes+Botas+Chaleco+Casco','Guantes+Botas+Chaleco','Guantes+Botas','Chaleco','Sin EPI'];
function serviceBlockEditor(id='',preDate=''){
 const old=find('serviceBlocks',id),sv=find('services',serviceFocus),places=list('servicePlaces').filter(p=>p.serviceId===serviceFocus&&!p.archived);
 blockEditorId=id;blockEditorService=serviceFocus;blockCategoryRows=[{categoryId:'',quantity:1}];
 const yn=(n,l,v)=>`<label>${l}<select name="${n}"><option value="false" ${v?'':'selected'}>No</option><option value="true" ${v?'selected':''}>Sí</option></select></label>`;
 const placeOpts=`<option value="">${esc(sv?.venue||'Recinto del servicio')} · ubicación del servicio</option>`+places.map(p=>`<option value="${esc(p.id)}" ${old?.placeId===p.id?'selected':''}>${esc(p.name)}</option>`).join('')+`<option value="__new">+ Otra ubicación…</option>`;
 const fields=field('serviceType','Tipo de servicio',old?.serviceType||'LOAD IN','text','required',true)+
 field('date','Fecha',old?.date||preDate||sv.date,'date','required')+
 `<label>Ubicación<select name="placeId" id="blk-place">${placeOpts}</select></label>`+
 field('team','Equipo / escenario (opcional)',old?.team||'')+
 `<div class="wide blk-newplace" id="blk-newplace" hidden><label>Nueva ubicación<input name="newPlaceName" placeholder="Busca en Google Maps o escribe la dirección a mano" autocomplete="off"></label><input type="hidden" name="newPlaceLat"><input type="hidden" name="newPlaceLng"><small class="muted">Si no aparece en el buscador, escríbela tal cual y se guardará como texto.</small></div>`+
 yn('clientCatering','Cátering cliente',old?!!old.clientCatering:false)+yn('hasPause','Hora de pausa',old?!!old.hasPause:false)+
 `<label>Vestuario<select name="uniform">${UNIFORMS.map(x=>`<option ${((old?.uniform)||'Uniformidad PW')===x?'selected':''}>${x}</option>`).join('')}</select></label>`+
 `<label>EPI<select name="epi">${EPIS.map(x=>`<option value="${x}" ${((old?.epi)||EPIS[0])===x?'selected':''}>${x==='Guantes+Botas+Chaleco+Casco'?'Completo · guantes, botas, chaleco y casco':x.replace(/\+/g,' + ')}</option>`).join('')}</select></label>`+
 `<label class="wide">Observaciones para el personal<textarea name="notes" maxlength="1500" placeholder="Entrada por puerta 5, punto de encuentro, material…">${esc(old?.notes||'')}</textarea><small>Las verá cada trabajador de este tipo de servicio.</small></label>`+
 (!old?'<div class="wide"><div class="subhead"><h3>Trabajadores, horario, pausa y dietas</h3>'+
 button('block-category-add','Añadir categoría','plus','type="button"','')+'</div><div id="block-categories"></div></div>':'');
 modal(old?'Editar tipo de servicio':'Añadir tipo de servicio',formWrap(fields,old?'Guardar cambios':'Crear tipo de servicio y puestos'));
 if(!old)drawBlockCategories();
 const f=$('#editor');if(old?.placeId&&!places.some(p=>p.id===old.placeId))f.elements.placeId.value='';
 f.elements.placeId.onchange=()=>{const n=f.elements.placeId.value==='__new';$('#blk-newplace').hidden=!n;if(n)f.elements.newPlaceName.focus();};
 attachPlaceSearch(f.elements.newPlaceName,{lat:'newPlaceLat',lng:'newPlaceLng'});
 formHandler(async b=>{
  if(!old){captureBlockCategories();if(!blockCategoryRows.length||blockCategoryRows.some(x=>!x.categoryId))throw Error('Selecciona las categorías.');}
  let placeId=b.placeId;
  if(placeId==='__new'){const nm=String(b.newPlaceName||'').trim();if(!nm)throw Error('Escribe o busca la nueva ubicación.');
   const pr=await api('service-place-save',{record:{serviceId:serviceFocus,name:nm.split(',')[0].slice(0,120),address:nm,lat:b.newPlaceLat||'',lng:b.newPlaceLng||'',radiusMeters:sv?.radiusMeters||500}});placeId=pr.record.id;}
  const {newPlaceName,newPlaceLat,newPlaceLng,...rest}=b;
  return api('service-block-save',{record:{...rest,placeId,serviceId:serviceFocus,...(old?{id:old.id,revision:old.revision}:{})},
    ...(!old?{categories:blockCategoryRows}:{})});
 });
}
function blockAddCategories(id){
 const block=find('serviceBlocks',id);if(!block)return;
 blockEditorId=id;blockCategoryRows=[{categoryId:'',quantity:1}];
 modal('Añadir personal · '+block.serviceType,formWrap('<div class="wide"><div class="subhead"><h3>Puestos individuales por categoría</h3>'+
 button('block-category-add','Añadir categoría','plus','type="button"','')+'</div><div id="block-categories"></div></div>','Crear puestos'));
 drawBlockCategories();
 formHandler(async()=>{
  captureBlockCategories();if(!blockCategoryRows.length||blockCategoryRows.some(x=>!x.categoryId))throw Error('Selecciona al menos una categoría.');
  return api('service-block-add-positions',{blockId:block.id,categories:blockCategoryRows});
 });
}
function serviceBlockOperatorsEditor(blockId){
 const block=find('serviceBlocks',blockId);if(!block)return;
 const operators=list('serviceBlockOperators').filter(o=>o.blockId===block.id),staff=list('users').filter(u=>u.active&&u.role==='worker'&&u.workerId);
 const people='<div class="service-operator-list">'+operators.map(o=>'<div class="list-item"><div class="grow"><strong>'+esc(name('users',o.userId))+'</strong><small>'+esc(o.kind==='crew_head'?'Crew Head · responsable del bloque':'Coordinador de este bloque')+'</small></div>'+
 button('block-operator-remove','Quitar','trash','data-id="'+esc(o.id)+'"','')+'</div>').join('')+'</div>';
 const form='<form id="block-operator-form"><div class="notice"><strong>'+esc(block.date)+' · '+esc(block.serviceType)+'</strong><p>Los permisos se limitan a este bloque; Crew Head puede añadir coordinadores normales sin ser gestor de oficina.</p></div>'+
 people+'<div class="form-grid">'+select('userId','Trabajador',staff,'',true)+select('kind','Permiso del bloque',[{id:'crew_head',name:'Crew Head (responsable)'},{id:'coordinator',name:'Coordinador normal'}],'coordinator')+'</div>'+
 '<div class="form-footer"><button type="button" class="btn" data-action="close">Cerrar</button><button type="submit" class="btn primary">Asignar al bloque</button></div><div class="form-error" hidden></div></form>';
 modal('Personal que coordina este turno',form);
 $('#block-operator-form').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,err=form.querySelector('.form-error'),submit=form.querySelector('[type=submit]');submit.disabled=true;err.hidden=true;
  try{await api('service-block-operator-save',{record:{...Object.fromEntries(new FormData(form)),blockId}});await load();serviceBlockOperatorsEditor(blockId);toast('Permiso asignado')}
  catch(ex){err.textContent=ex.message;err.className='form-error error';err.hidden=false}
  finally{submit.disabled=false}
 };
}
function serviceCoordinatorEditor(){
 const all=list('users').filter(u=>u.active&&u.role==='worker'&&u.workerId);
 modal('Añadir coordinador',formWrap(select('userId','Trabajador que coordinará',all,'',true),'Asignar coordinador'));
 formHandler(b=>api('service-coordinator-save',{record:{serviceId:serviceFocus,userId:b.userId}}));
}
function confirmServiceAction(type,id){
 const conf={
  place:{kind:'servicePlaces',label:'ubicación',op:'service-place-delete'},
  day:{kind:'serviceDays',label:'jornada',op:'service-day-delete'},
  block:{kind:'serviceBlocks',label:'bloque de servicio',op:'service-block-delete'},
  coordinator:{kind:'serviceCoordinators',label:'coordinador',op:'service-coordinator-delete'}
 }[type];if(!conf)return;
 const record=find(conf.kind,id);if(!record)return;
 modal('Eliminar '+conf.label,'<p>¿Quieres quitar este elemento? Si tiene trabajadores o puestos vinculados, el servidor impedirá eliminarlo.</p>'+
 '<div class="form-footer">'+button('close','Cancelar','close','','')+
 button('service-remove-confirm','Eliminar','trash','data-delete-type="'+type+'" data-id="'+esc(id)+'"','danger')+'</div>');
}

function ordersPage(){
 const slots=list('orderLines'),assigned=list('assignments');
 $('#page-actions').innerHTML=button('new','Nueva plaza','plus','data-kind="orderLines"')+button('service-wizard','Crear servicio','plus','data-kind="services"','');
 $('#content').innerHTML='<div class="notice">Cada fila es una plaza individual de una petición. Puede quedar sin cubrir y asignarse después. Los importes de categorías pendientes deben configurarse antes de facturar.</div>'+table(['Servicio','Día / Turno','Categoría / Tipo','Trabajador','Acciones'],slots.filter(l=>l.status!=='cancelled').map(l=>{
 const a=assigned.find(a=>a.orderLineId===l.id&&!a.archived&&a.status!=='rejected');
 return '<tr><td><strong>'+esc(name('services',l.serviceId))+'</strong></td><td>'+esc(l.date)+' '+esc(l.start)+'–'+esc(l.end)+'</td><td>'+esc(l.role)+'<small>'+esc(l.serviceType)+' · '+esc(l.team)+'</small></td><td>'+(a?esc(name('workers',a.workerId)):'<strong>Por cubrir</strong>')+'</td><td><div class="row-actions">'+(a?action('view','Ver trabajador',a.id,'assignments'):button('assign-slot','Asignar trabajador','plus','data-id="'+esc(l.id)+'"',''))+action('edit','Editar plaza',l.id,'orderLines','edit')+'</div></td></tr>';
 }));
}

/* ---------- NOVA Crew · mejoras de gestión (v18) ---------- */
let serviceScope='active',incidentTab='open',msgPeer='',availWeek='';
const svcPositions=id=>list('orderLines').filter(l=>l.serviceId===id&&l.status!=='cancelled');
const svcAssigned=id=>list('assignments').filter(a=>a.serviceId===id&&a.status!=='rejected');
function staffing(s){
 const pos=svcPositions(s.id),as=svcAssigned(s.id);
 const missing=pos.length?pos.filter(l=>!as.some(a=>a.orderLineId===l.id)).length:Math.max(0,(Number(s.required)||0)-as.length);
 const need=as.length+missing;
 return {assigned:as.length,need,missing,pct:need?Math.round(as.length/need*100):100,present:as.filter(a=>(a.checkIn||a.present)&&!a.checkOut&&!a.noShow).length,finished:as.filter(a=>a.checkOut).length,pending:as.filter(a=>a.status==='pending').length};
}
function progress(st,compact=false){return `<div class="staff-progress ${st.missing?'warn':'ok'}" title="${st.assigned} de ${st.need} puestos cubiertos"><i style="width:${st.pct}%"></i></div>${compact?'':`<small>${st.assigned}/${st.need} cubiertos${st.missing?' · faltan '+st.missing:''}</small>`}`;}
const settingsIncomplete=()=>{const s=data.settings||{};return !s.name||!s.taxId||!s.address;};
const invoiceOpen=i=>i.status!=='draft'&&(i.paid||0)<i.total;
const invoiceOverdue=i=>invoiceOpen(i)&&i.dueDate<day();
const seenKey=()=>'nova-msg-seen-'+(data.user?.id||'');
function messagesSeen(){try{return localStorage.getItem(seenKey())||''}catch{return ''}}
function markMessagesSeen(){try{localStorage.setItem(seenKey(),new Date().toISOString())}catch{}}
function unreadMessages(){const seen=messagesSeen(),me=data.user?.id;return [...list('messages').filter(m=>m.senderId!==me&&find('users',m.senderId)?.role!=='manager'&&m.createdAt>seen),...(data.groupMessages||[]).filter(m=>m.senderId!==me&&m.senderRole!=='office'&&m.createdAt>seen&&!(data.serviceChats||[]).find(g=>g.serviceId===m.serviceId)?.archived)];}
const openIncidents=()=>list('incidents').filter(i=>i.status!=='resolved');
const isoAdd=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const relDay=d=>d===day()?'Hoy':d===isoAdd(day(),1)?'Mañana':fmt(d);

function dashboard(){
 const active=list('services').filter(s=>!['completed','cancelled'].includes(s.status));
 const upcoming=active.filter(s=>s.endDate>=day()).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 const today=upcoming.filter(s=>s.date<=day()&&s.endDate>=day());
 const soon=upcoming.filter(s=>s.date<=isoAdd(day(),14));
 const as=list('assignments'),pending=as.filter(a=>a.status==='pending');
 const missing=soon.reduce((n,s)=>n+staffing(s).missing,0);
 const invoices=list('invoices'),receivable=invoices.filter(invoiceOpen),overdue=invoices.filter(invoiceOverdue);
 const receivableTotal=receivable.reduce((n,i)=>n+i.total-(i.paid||0),0);
 const stats=stat('Servicios activos',upcoming.length,`${today.length} hoy · ${upcoming.length-today.length} próximos`,'briefcase',true)+
  stat('Puestos sin cubrir',missing,'En los próximos 14 días','users')+
  stat('Confirmaciones pendientes',pending.length,'Turnos sin respuesta del trabajador','clock')+
  stat('Pendiente de cobro',euro(receivableTotal),overdue.length?`${overdue.length} factura(s) vencida(s)`:`${receivable.length} factura(s) emitidas`,'euro');
 const staleOpen=as.filter(a=>a.checkIn&&!a.checkOut&&(a.endDate||a.date)<day());
 const unsettled=list('services').filter(s=>s.status==='completed'&&s.settlementStatus!=='confirmed');
 const acceptedQuotes=list('quotes').filter(q=>q.status==='accepted'&&!q.serviceId);
 const expiring=list('documents').filter(d=>d.expires&&d.expires<=isoAdd(day(),30));
 const unread=unreadMessages(),incidents=openIncidents(),toClose=active.filter(s=>s.endDate<day());
 const attention=[
  [incidents.length,'Incidencias abiertas','Comunicadas por coordinadores','info','data-page="incidents"'],
  [missing,'Puestos sin cubrir','Servicios de los próximos 14 días','users','data-page="services"'],
  [toClose.length,'Servicios por cerrar','Ya terminaron y siguen sin marcar como finalizados','briefcase','data-action="svc-scope-go" data-scope="close"'],
  [staleOpen.length,'Fichajes sin cerrar','Entradas de días anteriores sin salida','clock','data-page="services"'],
  [unsettled.length,'Servicios por liquidar','Finalizados sin liquidación confirmada','check','data-page="closed"'],
  [overdue.length,'Facturas vencidas',euro(overdue.reduce((n,i)=>n+i.total-(i.paid||0),0))+' pendientes','euro','data-action="go-filter" data-target="invoices" data-filter="overdue"'],
  [billingQueue().length,'Pendiente de facturar',euro(billingQueue().reduce((n,x)=>n+x.amount,0))+' en servicios finalizados o días cerrados','euro','data-action="go-filter" data-target="invoices" data-filter=""'],
  [acceptedQuotes.length,'Presupuestos aceptados','Sin servicio creado','file','data-page="quotes"'],
  [expiring.length,'Documentos por revisar','Caducados o vencen en 30 días','folder','data-page="documents"'],
  [unread.length,'Mensajes nuevos','De trabajadores','message','data-page="messages"']
 ].filter(x=>x[0]>0);
 const todayPanel=today.length?today.map(s=>{const st=staffing(s);return `<button class="list-item list-link" data-action="open-service" data-id="${esc(s.id)}"><div class="live-badge"><span class="live-dot"></span>${s.start}</div><div class="grow"><p>${esc(s.name)}</p><small>${esc(s.venue)} · ${s.start}–${s.end}</small></div><div class="today-count"><strong>${st.present}</strong><small>presentes</small></div><div class="today-count"><strong>${st.finished}</strong><small>salidas</small></div><div class="today-count"><strong>${st.assigned}</strong><small>asignados</small></div>${icon('chevron')}</button>`}).join(''):`<p class="panel-empty">Hoy no hay servicios en curso.</p>`;
 const upcomingPanel=upcoming.filter(s=>!today.includes(s)).slice(0,7).map(s=>{const st=staffing(s);return `<button class="list-item list-link" data-action="open-service" data-id="${esc(s.id)}"><div class="date-tile">${Number(s.date.slice(8))}<small>${new Date(s.date+'T12:00:00').toLocaleDateString('es-ES',{month:'short'})}</small></div><div class="grow"><p>${esc(s.name)}</p><small>${relDay(s.date)} · ${esc(s.venue)} · ${s.start}–${s.end}</small></div><div class="progress-cell">${progress(st)}</div>${badge(s.status)}</button>`}).join('');
 const phases=list('services').map(sv=>({sv,ph:servicePhase(sv)}));
 const quotesOpen=list('quotes').filter(q=>['draft','sent'].includes(q.status)).length+acceptedQuotes.length;
 const stages=[['quotes','Presupuestos',quotesOpen,'file','abiertos'],['plan','Planificar',phases.filter(x=>x.ph.phase==='plan').length,'briefcase','sin puestos'],['staff','Personal',phases.filter(x=>['staff','ready'].includes(x.ph.phase)).length,'users',`${phases.filter(x=>x.ph.phase==='staff').length} con huecos`],['live','En curso',phases.filter(x=>x.ph.phase==='live').length,'clock','hoy'],['close','Cierre',phases.filter(x=>x.ph.phase==='close').length,'check','por cerrar'],['bill','Facturar',phases.filter(x=>x.ph.phase==='bill').length,'file','por facturar'],['collect','Cobrar',phases.filter(x=>x.ph.phase==='collect').length,'euro','por cobrar']];
 const pipeline=`<div class="pipeline">${stages.map(([k,l,n,ic,sub],i)=>`<button class="pipe-stage ${n?'has':''}" ${k==='quotes'?'data-page="quotes"':`data-action="flow-phase" data-scope="${k}"`} style="--i:${i}"><span class="pipe-icon">${icon(ic)}</span><strong data-count="${n}">${n}</strong><span>${l}</span><small>${esc(sub)}</small></button>`).join('<span class="pipe-arrow">›</span>')}</div>`;
 const order={live:0,close:1,staff:2,plan:3,bill:4,collect:5};
 const steps=phases.filter(x=>x.ph.next&&order[x.ph.phase]!=null&&!(x.ph.phase==='live'&&!staffing(x.sv).missing)).sort((a,b)=>order[a.ph.phase]-order[b.ph.phase]||a.sv.date.localeCompare(b.sv.date)).slice(0,8);
 const stepsPanel=`<div class="panel next-steps"><div class="panel-head"><div><h3>Siguientes pasos</h3><p>${steps.length?'Lo que toca hacer ahora, en orden, servicio a servicio':'Todos los servicios están al día'}</p></div></div>${steps.length?steps.map(({sv,ph},i)=>`<div class="list-item next-step" style="--i:${i}"><span class="step-num">${i+1}</span><div class="grow"><button class="service-title-link" data-action="open-service" data-id="${esc(sv.id)}">${esc(sv.name)}</button><small>${relDay(sv.date)} · <span class="flow-label ${ph.tone}">${esc(ph.label)}</span></small>${flowStepper(ph,true)}</div>${nextButton(ph)}</div>`).join(''):`<p class="panel-empty">${icon('check')} Nada pendiente. Buen trabajo.</p>`}</div>`;
 $('#page-actions').innerHTML=button('quote-plan-new','Nuevo presupuesto','file','','')+button('service-wizard','Crear servicio','plus');
 /* v135 · Inicio minimalista e interactivo: saludo, 4 cifras que llevan a su lista, el flujo en una franja y una sola lista que se cambia con pestañas. */
 const h=new Date().getHours(),hello=h<13?'Buenos días':h<21?'Buenas tardes':'Buenas noches';
 const kpis=[['Hoy en curso',today.length,'live',`data-action="flow-phase" data-scope="live"`],['Sin cubrir · 14 días',missing,missing?'warn':'',`data-page="services"`],['Por confirmar',pending.length,pending.length?'warn':'',`data-page="services"`],['Por cobrar',euro(receivableTotal),overdue.length?'bad':'',`data-action="go-filter" data-target="invoices" data-filter="${overdue.length?'overdue':''}"`]];
 /* v136 · híbrido: saludo y cifras arriba, el flujo completo, y debajo dos columnas: lista con pestañas + «Requiere atención» y accesos rápidos */
 const tabs=[['hoy','Hoy',today.length],['pasos','Siguientes pasos',steps.length],['proximos','Próximos',upcoming.filter(s=>!today.includes(s)).length]];
 if(!['hoy','pasos','proximos'].includes(window.__dashTab))window.__dashTab=today.length?'hoy':'pasos';
 const panes={
  hoy:today.length?todayPanel:`<p class="panel-empty">Hoy no hay servicios en curso.</p>`,
  pasos:steps.length?steps.map(({sv,ph},i)=>`<div class="list-item next-step" style="--i:${i}"><span class="step-num">${i+1}</span><div class="grow"><button class="service-title-link" data-action="open-service" data-id="${esc(sv.id)}">${esc(sv.name)}</button><small>${relDay(sv.date)} · <span class="flow-label ${ph.tone}">${esc(ph.label)}</span></small>${flowStepper(ph,true)}</div>${nextButton(ph)}</div>`).join(''):`<p class="panel-empty">${icon('check')} Todos los servicios están al día.</p>`,
  proximos:upcomingPanel||`<p class="panel-empty">No hay servicios próximos.</p>`};
 $('#content').innerHTML=`${settingsIncomplete()?`<div class="notice notice-row">${icon('info')}<span>Completa los <b>datos fiscales de la empresa</b> antes de emitir presupuestos o facturas.</span><button class="btn small" data-page="settings">Ir a Ajustes</button></div>`:''}
 <div class="dh"><div class="dh-hello"><h2>${hello}, ${esc(String(data.user.name||'').split(' ')[0])}</h2><p>${(d=>d.charAt(0).toUpperCase()+d.slice(1))(new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))}</p></div>
  <div class="dh-kpis">${kpis.map(([l,v,t,attr])=>`<button class="dh-kpi ${t}" ${attr}><strong>${v}</strong><span>${l}</span></button>`).join('')}</div>
  ${pipeline}
  <div class="dashboard-grid"><div>${offersPanel()}
   <div class="dh-card"><div class="dh-tabs" role="tablist">${tabs.map(([k,l,n])=>`<button role="tab" class="dh-tab ${window.__dashTab===k?'on':''}" data-dash-tab="${k}" aria-selected="${window.__dashTab===k}">${l}${n?`<b>${n}</b>`:''}</button>`).join('')}</div>
    ${Object.entries(panes).map(([k,html])=>`<div class="dh-pane" data-pane="${k}" ${window.__dashTab===k?'':'hidden'}>${html}</div>`).join('')}</div>
  </div><div>
   <div class="panel"><div class="panel-head"><div><h3>Requiere atención</h3><p>${attention.length?'Tareas pendientes de revisar':'Todo al día'}</p></div>${icon('info')}</div>${attention.length?attention.map(([n,t,d,ic,attr])=>`<button class="list-item list-link attention" ${attr}><span class="attention-icon">${icon(ic)}</span><div class="grow"><p>${t}</p><small>${esc(d)}</small></div><strong class="attention-count">${n}</strong></button>`).join(''):`<p class="panel-empty">${icon('check')} No hay tareas pendientes.</p>`}</div>
   <div class="panel"><div class="panel-head"><h3>Accesos rápidos</h3></div><div class="quick-grid">${button('service-wizard','Crear servicio','briefcase','','')}${button('quote-plan-new','Presupuesto','file','','')}${button('new','Trabajador','users','data-kind="workers"','')}${button('new','Factura','euro','data-kind="invoices"','')}${button('navigate','Disponibilidad','availability','data-page="availability"','')}${button('navigate','Calendario','calendar','data-page="calendar"','')}</div></div>
  </div></div>
 </div>`;
 $('#content').querySelectorAll('[data-dash-tab]').forEach(b=>b.onclick=()=>{window.__dashTab=b.dataset.dashTab;$('#content').querySelectorAll('[data-dash-tab]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',String(on));});$('#content').querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==window.__dashTab);});
}

/* v202 · NOVA IA en incidencias: importancia, resumen, anotación en ficha y pregunta al coordinador */
function incAiCell(i){const a=i.ai;if(!a)return data.aiIncidents&&i.type!=='category_change'?'<small class="inc-ai pending">NOVA IA analizando…</small>':'';if(!a.importance&&!a.question)return '';const L={high:['Importante','high'],medium:['A tener en cuenta','medium'],low:['Leve','low']}[a.importance]||['A tener en cuenta','medium'];
 return `<div class="inc-ai ${L[1]}"><span class="inc-ai-tag">✦ NOVA IA · ${L[0]}</span>${a.summary?`<span>${esc(a.summary)}</span>`:''}${a.officeReason&&a.toOffice?`<small>${esc(a.officeReason)}</small>`:''}${(a.risks||[]).length?`<span class="inc-risks">${a.risks.map(r=>`<i>${esc(r)}</i>`).join('')}</span>`:''}${a.analysis||a.action?`<details class="inc-more"><summary>Análisis completo</summary>${a.analysis?`<p>${esc(a.analysis)}</p>`:''}${a.action?`<p><b>Qué hacer:</b> ${esc(a.action)}</p>`:''}</details>`:''}${a.noted?`<small>Anotado en su ficha: «${esc(a.note||'')}»</small>`:''}${a.question?`<small>Pregunta al coordinador: ${esc(a.question)}${a.answer?` — <b>Respuesta:</b> ${esc(a.answer)}`:' — esperando respuesta'}</small>`:''}${a.state==='asked'&&i.createdBy===data.user.id?`<form class="ai-ask-inline" data-ai-ask="${esc(i.id)}"><input name="answer" required maxlength="1500" placeholder="Responder a NOVA IA…"><button class="btn small" type="submit">Enviar</button></form>`:''}</div>`;}
document.addEventListener('submit',async e=>{const f=e.target.closest&&e.target.closest('form[data-ai-ask]');if(!f)return;e.preventDefault();try{await api('incident-ai-answer',{id:f.dataset.aiAsk,answer:f.elements.answer.value});toast('Respuesta enviada a NOVA IA');await load();}catch(ex){toast(ex.message,true);}},true);
/* v204 · Formación: cursos con presentación (PowerPoint/PDF) y test final */
let courseDraft=null;
const COURSE_KIND={online:['Curso online','Presentación y test'],presencial:['Formación presencial','Con fecha y lugar'],medical:['Cita médica','Reconocimiento o revisión']};
const courseWhen=c=>c.date?new Date(c.date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'})+(c.start?' · '+c.start+(c.end?'–'+c.end:''):''):'';
const courseRes=(cid,wid)=>(data.courseResults||[]).find(r=>r.courseId===cid&&r.workerId===wid);
const courseByCat=(c,w)=>(c.categories||[]).length&&workerCategories(w).some(x=>(c.categories||[]).some(k=>normCat(k)===normCat(x)));
const courseWorkers=c=>list('workers').filter(w=>!w.archived&&!w.external&&w.active!==false&&(c.assignAll||(c.workerIds||[]).includes(w.id)||courseByCat(c,w)));
function courseStatus(c,w){const r=courseRes(c.id,w.id);if(c.kind&&c.kind!=='online'){if(r?.attendedAt)return ['ok','Asistió'];if(r?.noShowAt)return ['bad','No asistió'];if(r?.rsvp==='yes')return ['seen','Confirmó asistencia'];if(r?.rsvp==='no')return ['bad','No puede ir'];return ['none','Sin confirmar'];}if(!r)return ['none','Sin empezar'];if(r.passedAt)return ['ok','Aprobado · '+r.bestScore+' %'];const last=(r.attempts||[]).at(-1);if(last)return ['bad','Suspendido · '+last.score+' % ('+r.attempts.length+' intento'+(r.attempts.length>1?'s':'')+')'];return ['seen','Presentación vista'];}
function trainingAdminPage(){
 const cs=(data.courses||[]).slice().sort((a,b)=>(b.default?1:0)-(a.default?1:0)||String(a.name).localeCompare(String(b.name),'es'));
 $('#page-actions').innerHTML=button('course-new','Nuevo curso','plus');
 const stat=cs.map(c=>{const ws=courseWorkers(c),ok=ws.filter(w=>courseRes(c.id,w.id)?.passedAt).length;return {c,ws,ok};});
 const online=stat.filter(x=>(x.c.kind||'online')==='online'),appts=stat.filter(x=>(x.c.kind||'online')!=='online');
 const pend=online.reduce((n,x)=>n+x.ws.length-x.ok,0),done=online.reduce((n,x)=>n+x.ok,0),tot=online.reduce((n,x)=>n+x.ws.length,0);
 const today=new Date().toISOString().slice(0,10),soon=appts.filter(x=>x.c.date&&x.c.date>=today).length,noFile=online.filter(x=>!x.c.file).length,noTest=online.filter(x=>!(x.c.questions||[]).length).length;
 const card=({c,ws,ok})=>{const pct=ws.length?Math.round(ok*100/ws.length):0,isOn=(c.kind||'online')==='online';
  return `<article class="tr-card${c.default?' must':''}"><div class="tr-top"><span class="tr-ic ${esc(c.kind||'online')}">${icon(isOn?'cap':'calendar')}</span><div class="grow"><h3>${esc(c.name)}</h3><small>${c.default?'<b class="tr-must">Obligatorio · todo el personal</b>':c.assignAll?'Todo el personal':ws.length+' trabajador'+(ws.length===1?'':'es')}</small></div><span class="tr-kind ${esc(c.kind||'online')}">${esc(COURSE_KIND[c.kind||'online'][0])}</span></div>
  ${c.description?`<p class="tr-desc">${esc(c.description)}</p>`:''}
  <div class="tr-meta">${isOn?`<span class="${c.file?'':'warn'}">${icon('file')}${c.file?esc(c.file.name):'Sin presentación'}</span><span class="${(c.questions||[]).length?'':'warn'}">${icon('check')}${(c.questions||[]).length} preguntas · ${c.passScore||70} %</span>`:`<span>${icon('calendar')}${esc(courseWhen(c))}${c.place?' · '+esc(c.place):''}</span>`}</div>
  ${(c.categories||[]).length?`<div class="tr-cats">${(c.categories||[]).map(x=>`<b>${esc(x)}</b>`).join('')}</div>`:''}
  <div class="tr-prog"><div><b>${ok}</b> de ${ws.length} ${isOn?'aprobados':'han asistido'}<span>${pct} %</span></div><i><u style="width:${pct}%"></u></i></div>
  <div class="row-actions">${button('course-results',isOn?'Resultados':'Asistencia','users',`data-id="${esc(c.id)}"`,' small')}${button('course-edit','Editar','settings',`data-id="${esc(c.id)}"`,' small')}${c.file?`<a class="btn small" href="/api/office/course-file?id=${encodeURIComponent(c.id)}" target="_blank" rel="noopener">${icon('eye')}Ver</a>`:''}${c.default?'':button('course-delete','','trash',`data-id="${esc(c.id)}" title="Borrar" aria-label="Borrar"`,' small danger icon-only')}</div></article>`;};
 $('#content').innerHTML=`<div class="tr-admin">
  <div class="tr-stats"><div><small>Cursos online</small><b>${online.length}</b></div><div><small>Aprobados</small><b>${done}<em>/ ${tot}</em></b></div><div class="${pend?'warn':''}"><small>Pendientes de hacer</small><b>${pend}</b></div><div><small>Citas y presenciales próximas</small><b>${soon}</b></div></div>
  ${noFile||noTest?`<div class="tr-alert">${icon('info')}<span>${[noFile&&`${noFile} curso${noFile===1?'':'s'} sin presentación`,noTest&&`${noTest} sin test (puedes generarlo con IA en «Editar»)`].filter(Boolean).join(' · ')}</span></div>`:''}
  <h3 class="tr-sec">Cursos online</h3><div class="tr-grid">${online.map(card).join('')||'<div class="empty"><p>No hay cursos online.</p></div>'}</div>
  <h3 class="tr-sec">Formación presencial y citas médicas</h3><div class="tr-grid">${appts.map(card).join('')||`<div class="empty"><p>Crea una con «Nuevo curso» y elige «Presencial» o «Cita médica».</p></div>`}</div></div>`;
}
/* v210 · editor de cursos: dos columnas en ordenador, todo se edita sin recargar la ventana */
let tqSeq=0;
function tqOptHTML(qid,j,o,correct){return `<div class="tq-opt${correct?' ok':''}"><label class="tq-ok" title="Marcar como correcta"><input type="radio" name="tqc-${qid}" value="${j}" ${correct?'checked':''}><span></span></label><input type="text" class="tq-o" maxlength="200" value="${esc(o)}" placeholder="Respuesta"><button type="button" class="tq-x" data-tq="odel" aria-label="Quitar respuesta">${icon('close')}</button></div>`;}
function courseQuestionHTML(q){const qid='q'+(++tqSeq),opts=q.options?.length?q.options:['','',''];return `<article class="tq" data-qid="${qid}"><div class="tq-head"><span class="tq-n"></span><textarea class="tq-q" rows="1" maxlength="400" placeholder="Escribe la pregunta…">${esc(q.q||'')}</textarea><div class="tq-tools"><button type="button" data-tq="up" title="Subir" aria-label="Subir">${icon('chevron')}</button><button type="button" data-tq="down" title="Bajar" aria-label="Bajar">${icon('chevron')}</button><button type="button" data-tq="dup" title="Duplicar" aria-label="Duplicar">${icon('copy')}</button><button type="button" data-tq="del" class="danger" title="Quitar" aria-label="Quitar pregunta">${icon('trash')}</button></div></div>
 <div class="tq-opts">${opts.map((o,j)=>tqOptHTML(qid,j,o,Number(q.correct)===j)).join('')}</div><div class="tq-foot"><button type="button" class="tq-add" data-tq="oadd">+ Añadir respuesta</button><small class="tq-warn"></small></div></article>`;}
function courseCollect(){const f=$('#course-form');if(!f)return;const c=courseDraft;c.name=f.elements.name.value;c.description=f.elements.description.value;c.passScore=Number(f.elements.passScore.value)||70;
 c.assignAll=c.default||f.querySelector('input[name=assign]:checked')?.value!=='some';c.kind=c.default?'online':(f.querySelector('input[name=kind]:checked')||{}).value||'online';
 c.workerIds=[...f.querySelectorAll('input[name=cw]:checked')].map(x=>x.value);c.categories=[...f.querySelectorAll('input[name=cc]:checked')].map(x=>x.value);
 for(const k of ['date','start','end','place','address'])c[k]=f.elements[k]?f.elements[k].value:'';
 c.questions=[...f.querySelectorAll('.tq')].map(el=>{const os=[...el.querySelectorAll('.tq-opt')];return {q:el.querySelector('.tq-q').value,options:os.map(o=>o.querySelector('.tq-o').value),correct:os.findIndex(o=>o.querySelector('input[type=radio]').checked)};});}
function courseEditor(){const c=courseDraft,ws=list('workers').filter(w=>!w.archived&&!w.external&&w.active!==false).sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'));
 const kind=c.kind||'online',hasCat=x=>(c.categories||[]).some(k=>normCat(k)===normCat(x));
 modal(c.id?'Editar curso':'Nuevo curso',`<form id="course-form" class="course-form ce">
 <div class="ce-cols"><div class="ce-left">
  <section class="ce-card"><h4>Datos</h4><label>Nombre del curso<input name="name" required maxlength="140" value="${esc(c.name||'')}" placeholder="p. ej. Carretilla elevadora"></label>
   <label>Descripción<textarea name="description" maxlength="2000" rows="2" class="ce-grow" placeholder="De qué trata y para quién es">${esc(c.description||'')}</textarea></label>
   ${c.default?'':`<div class="ce-seg" role="radiogroup">${Object.entries(COURSE_KIND).map(([k,[l]])=>`<label><input type="radio" name="kind" value="${k}" ${kind===k?'checked':''}><span>${l}</span></label>`).join('')}</div>`}
   <div class="tr-appt ce-appt" ${kind==='online'?'hidden':''}><div class="ce-row3"><label>Fecha<input type="date" name="date" value="${esc(c.date||'')}"></label><label>Inicio<input type="time" name="start" value="${esc(c.start||'')}"></label><label>Fin<input type="time" name="end" value="${esc(c.end||'')}"></label></div><label>Lugar<input name="place" maxlength="160" value="${esc(c.place||'')}" placeholder="Clínica, aula, nave…"></label><label>Dirección<input name="address" maxlength="300" value="${esc(c.address||'')}" placeholder="Calle, número, ciudad"></label></div></section>
  <section class="ce-card tr-online" ${kind==='online'?'':'hidden'}><h4>Presentación</h4><div class="ce-drop" id="ce-drop" tabindex="0">${c.fileId||c.file?`<div class="ce-file">${icon('file')}<span><b>${esc(c.fileName||c.file?.name||'')}</b><small>${c.file?.size?Math.round(c.file.size/1048576*10)/10+' MB':'Subida'}</small></span><button type="button" class="btn small" data-tr-rmfile>Quitar</button></div>`:`${icon('upload')}<b>Arrastra aquí el PowerPoint o PDF</b><small>o pulsa para elegirlo · hasta 40 MB</small>`}<input type="file" id="course-file" accept=".pptx,.ppt,.pdf,.key" hidden><div class="tr-upbar" hidden><i><u></u></i><small></small></div></div></section>
  <section class="ce-card"><h4>Asignado a <small class="ce-count" id="ce-wcount"></small></h4>${c.default?'<p class="muted">Obligatorio para todo el personal, también los nuevos.</p><input type="hidden" name="assign" value="all">':`<div class="ce-seg"><label><input type="radio" name="assign" value="all" ${c.assignAll?'checked':''}><span>Todo el personal</span></label><label><input type="radio" name="assign" value="some" ${c.assignAll?'':'checked'}><span>Elegir trabajadores</span></label></div>
   <div class="tr-workers" ${c.assignAll?'hidden':''}><div class="ce-search"><input type="search" class="tr-wq" placeholder="Buscar trabajador…"><button type="button" class="text-btn" data-ce="wall">Todos</button><button type="button" class="text-btn" data-ce="wnone">Ninguno</button></div><div class="ce-chips tr-wlist">${ws.map(w=>`<label data-n="${esc(String(w.name).toLowerCase())}" class="${(c.workerIds||[]).includes(w.id)?'on':''}"><input type="checkbox" name="cw" value="${esc(w.id)}" ${(c.workerIds||[]).includes(w.id)?'checked':''}>${esc(w.name)}</label>`).join('')}</div></div>`}</section>
  <section class="ce-card"><h4>Categorías que desbloquea <small class="ce-count" id="ce-ccount"></small></h4><p class="muted tr-note">Se abren solas al aprobar o asistir. Si abres una de estas categorías a alguien, el curso se le asigna.</p><div class="ce-search"><input type="search" class="ce-cq" placeholder="Buscar categoría…"></div><div class="ce-chips tr-catpick">${categoryNames().map(x=>`<label data-n="${esc(x.name.toLowerCase())}" class="${hasCat(x.name)?'on':''}"><input type="checkbox" name="cc" value="${esc(x.name)}" ${hasCat(x.name)?'checked':''}>${esc(x.name)}</label>`).join('')}</div></section>
 </div>
 <div class="ce-right tr-online" ${kind==='online'?'':'hidden'}><div class="ce-test-head"><h4>Test final</h4><button type="button" class="btn small ai-btn" data-ce="ai">${AI_SPARK}Generar con IA</button><label class="ce-pass">Aprueba con <input type="range" min="10" max="100" step="5" name="passRange" value="${esc(c.passScore||70)}"><input type="number" min="10" max="100" step="5" name="passScore" value="${esc(c.passScore||70)}"> %</label></div>
  <div id="tq-list" class="tq-list">${(c.questions||[]).map(courseQuestionHTML).join('')}</div><button type="button" class="ce-addq" data-tq="add">${icon('plus')}Añadir pregunta</button></div>
 <div class="ce-right ce-appt-note" ${kind==='online'?'hidden':''}><div class="empty"><p>Las formaciones presenciales y las citas médicas no llevan test: se completan marcando la asistencia en «Asistencia».</p></div></div>
 </div>
 <footer class="ce-foot"><span id="ce-sum" class="ce-sum"></span><button type="button" class="btn" data-action="close">Cancelar</button><button type="submit" class="btn primary">${icon('check')}Guardar curso</button></footer></form>`);
 $('#modal').classList.add('wide-modal','course-modal');const f=$('#course-form'),list_=$('#tq-list');
 const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px';};
 const refresh=()=>{let warn=0;[...f.querySelectorAll('.tq')].forEach((el,i)=>{el.querySelector('.tq-n').textContent=i+1;const os=[...el.querySelectorAll('.tq-opt')];os.forEach((o,j)=>{const r=o.querySelector('input[type=radio]');r.value=j;o.classList.toggle('ok',r.checked);});
   const filled=os.filter(o=>o.querySelector('.tq-o').value.trim()).length,hasOk=os.some(o=>o.querySelector('input[type=radio]').checked&&o.querySelector('.tq-o').value.trim()),q=el.querySelector('.tq-q').value.trim();
   const msg=!q?'Falta la pregunta':filled<2?'Pon al menos 2 respuestas':!hasOk?'Marca la respuesta correcta':'';el.querySelector('.tq-warn').textContent=msg;el.classList.toggle('bad',!!msg&&(q||filled>0));if(msg)warn++;
   el.querySelector('[data-tq=up]').disabled=i===0;el.querySelector('[data-tq=down]').disabled=i===f.querySelectorAll('.tq').length-1;});
  const n=f.querySelectorAll('.tq').length,k=(f.querySelector('input[name=kind]:checked')||{}).value||'online';
  const wc=f.querySelectorAll('input[name=cw]:checked').length,cc=f.querySelectorAll('input[name=cc]:checked').length,all=(f.querySelector('input[name=assign]:checked')||{}).value!=='some';
  $('#ce-wcount').textContent=c.default||all?'· todo el personal':'· '+wc+' seleccionado'+(wc===1?'':'s');$('#ce-ccount').textContent=cc?'· '+cc:'';
  $('#ce-sum').innerHTML=k!=='online'?esc(COURSE_KIND[k][0]):`<b>${n}</b> pregunta${n===1?'':'s'} · aprueba con <b>${f.elements.passScore.value}%</b>${warn?` · <span class="warn">${warn} por completar</span>`:''}`;};
 f.querySelectorAll('textarea').forEach(grow);refresh();
 f.addEventListener('input',e=>{if(e.target.matches('textarea'))grow(e.target);if(e.target.name==='passRange')f.elements.passScore.value=e.target.value;if(e.target.name==='passScore')f.elements.passRange.value=e.target.value;
  if(e.target.matches('.tr-wq,.ce-cq')){const q=e.target.value.toLowerCase();e.target.closest('.ce-card').querySelectorAll('.ce-chips label').forEach(l=>l.hidden=!!q&&!l.dataset.n.includes(q));}refresh();});
 f.addEventListener('change',e=>{const t=e.target;if(t.name==='assign'){f.querySelector('.tr-workers').hidden=t.value==='all';}
  if(t.name==='kind'){const on=t.value==='online';f.querySelectorAll('.tr-online').forEach(x=>x.hidden=!on);f.querySelector('.ce-appt').hidden=on;f.querySelector('.ce-appt-note').hidden=on;}
  if(t.name==='cc'||t.name==='cw')t.parentElement.classList.toggle('on',t.checked);refresh();});
 f.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.tq-o')){e.preventDefault();const card=e.target.closest('.tq'),row=e.target.closest('.tq-opt');if(!row.nextElementSibling&&card.querySelectorAll('.tq-opt').length<6){card.querySelector('[data-tq=oadd]').click();}else row.nextElementSibling?.querySelector('.tq-o')?.focus();}});
 f.addEventListener('click',e=>{const t=e.target.closest('[data-tq],[data-ce],[data-tr-rmfile]');if(!t)return;e.preventDefault();const card=t.closest('.tq'),a=t.dataset.tq||t.dataset.ce;
  if(a==='add'){list_.insertAdjacentHTML('beforeend',courseQuestionHTML({q:'',options:['','',''],correct:-1}));const nq=list_.lastElementChild;nq.classList.add('fresh');nq.querySelector('.tq-q').focus();nq.scrollIntoView({block:'nearest',behavior:'smooth'});}
  if(a==='del'){card.classList.add('leaving');setTimeout(()=>{card.remove();refresh();},160);return;}
  if(a==='dup'){courseCollect();const i=[...list_.children].indexOf(card);card.insertAdjacentHTML('afterend',courseQuestionHTML(courseDraft.questions[i]));card.nextElementSibling.classList.add('fresh');}
  if(a==='up'&&card.previousElementSibling)card.parentNode.insertBefore(card,card.previousElementSibling);
  if(a==='down'&&card.nextElementSibling)card.parentNode.insertBefore(card.nextElementSibling,card);
  if(a==='oadd'){const box=card.querySelector('.tq-opts');if(box.children.length>=6)return toast('Máximo 6 respuestas.',true);box.insertAdjacentHTML('beforeend',tqOptHTML(card.dataset.qid,box.children.length,'',false));box.lastElementChild.querySelector('.tq-o').focus();}
  if(a==='odel'){const box=card.querySelector('.tq-opts');if(box.children.length<=2)return toast('Una pregunta necesita al menos 2 respuestas.',true);t.closest('.tq-opt').remove();}
  if(a==='ai'){courseCollect();if(!courseDraft.name.trim())return toast('Pon primero el nombre del curso.',true);const n=f.querySelectorAll('.tq').length,cnt=n?5:8;t.disabled=true;const old=t.innerHTML;t.innerHTML=AI_SPARK+'Generando…';
   api('ai-course-questions',{name:courseDraft.name,description:courseDraft.description,fileId:courseDraft.fileId||courseDraft.file?.id||'',count:cnt,existing:courseDraft.questions.map(q=>q.q).filter(Boolean)}).then(r=>{
    [...list_.querySelectorAll('.tq')].forEach(el=>{if(!el.querySelector('.tq-q').value.trim()&&![...el.querySelectorAll('.tq-o')].some(o=>o.value.trim()))el.remove();});
    for(const q of r.questions){list_.insertAdjacentHTML('beforeend',courseQuestionHTML(q));const el=list_.lastElementChild;el.classList.add('fresh','ai-new');el.querySelectorAll('textarea').forEach(grow);}
    list_.lastElementChild?.scrollIntoView({block:'nearest',behavior:'smooth'});refresh();toast(`${r.questions.length} preguntas añadidas${r.fromSlides?' a partir de la presentación':''}. Revísalas antes de guardar.`);
   }).catch(err=>toast(err.message,true)).finally(()=>{t.disabled=false;t.innerHTML=old;});return;}
  if(a==='wall'||a==='wnone')f.querySelectorAll('.tr-wlist label:not([hidden]) input').forEach(x=>{x.checked=a==='wall';x.parentElement.classList.toggle('on',x.checked);});
  if(t.dataset.trRmfile!=null){courseCollect();courseDraft.fileId='';courseDraft.fileName='';courseDraft.file=null;courseDraft.removeFile=true;$('#ce-drop').innerHTML=`${icon('upload')}<b>Arrastra aquí el PowerPoint o PDF</b><small>o pulsa para elegirlo · hasta 40 MB</small><input type="file" id="course-file" accept=".pptx,.ppt,.pdf,.key" hidden><div class="tr-upbar" hidden><i><u></u></i><small></small></div>`;bindUpload();}
  refresh();});
 const upload=async file=>{if(!file)return;if(file.size>40*1024*1024)return toast('La presentación puede ocupar como máximo 40 MB.',true);const drop=$('#ce-drop'),bar=drop.querySelector('.tr-upbar');bar.hidden=false;const u=bar.querySelector('u'),t=bar.querySelector('small');
  try{const b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=ko;r.readAsDataURL(file);});
   const P=3000000,total=Math.max(1,Math.ceil(b64.length/P));let uploadId='',res;
   for(let i=0;i<total;i++){t.textContent='Subiendo '+Math.round(i*100/total)+' %';u.style.width=Math.round(i*100/total)+'%';res=await api('course-upload',{index:i,total,name:file.name,uploadId,content:b64.slice(i*P,(i+1)*P)});if(i===0&&res.uploadId)uploadId=res.uploadId;}
   courseDraft.fileId=res.fileId;courseDraft.fileName=file.name;courseDraft.removeFile=false;courseDraft.file={name:file.name,size:file.size};
   drop.innerHTML=`<div class="ce-file">${icon('file')}<span><b>${esc(file.name)}</b><small>${Math.round(file.size/1048576*10)/10} MB · subida</small></span><button type="button" class="btn small" data-tr-rmfile>Quitar</button></div>`;toast('Presentación subida');}
  catch(err){bar.hidden=true;toast(err.message,true);}};
 const bindUpload=()=>{const drop=$('#ce-drop'),inp=$('#course-file');if(!drop)return;drop.onclick=e=>{if(e.target.closest('button'))return;$('#course-file')?.click();};if(inp)inp.onchange=e=>upload(e.target.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');upload(e.dataTransfer.files[0]);};};
 bindUpload();
 f.onsubmit=async e=>{e.preventDefault();courseCollect();const c=courseDraft;
  if(c.kind==='online'&&f.querySelector('.tq.bad'))return toast('Revisa las preguntas marcadas en rojo.',true);
  await runMutation('course-save',{id:c.id||'',kind:c.kind,categories:c.categories,date:c.date,start:c.start,end:c.end,place:c.place,address:c.address,name:c.name,description:c.description,assignAll:c.assignAll,workerIds:c.workerIds,passScore:c.passScore,
   questions:(c.kind&&c.kind!=='online'?[]:c.questions).filter(q=>String(q.q).trim()).map(q=>{const opts=q.options.map((o,j)=>[o,j]).filter(([o])=>String(o).trim());return {q:q.q,options:opts.map(([o])=>o),correct:opts.findIndex(([,j])=>j===q.correct)};}),fileId:c.fileId||'',removeFile:!!c.removeFile},'Curso guardado');};
}
function courseResults(id){const c=(data.courses||[]).find(x=>x.id===id);if(!c)return;const ws=courseWorkers(c).sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'));
 setTimeout(()=>document.querySelectorAll('#modal-content [data-att]').forEach(b=>b.onclick=async()=>{try{const r=await api('course-attendance',{courseId:c.id,workerId:b.dataset.att,attended:b.dataset.v==='1'});await load();toast(b.dataset.v==='1'?(r.unlocked?.length?'Asistencia anotada · categorías abiertas: '+r.unlocked.join(', '):'Asistencia anotada'):'Anotado: no asistió');courseResults(c.id);}catch(e){toast(e.message,true);}}),0);
 modal((c.kind&&c.kind!=='online'?'Asistencia · ':'Resultados · ')+c.name,ws.length?`<div class="tr-res">${ws.map(w=>{const [k,l]=courseStatus(c,w),r=courseRes(c.id,w.id);return `<div class="tr-rrow"><span>${esc(w.name)}${courseByCat(c,w)&&!c.assignAll&&!(c.workerIds||[]).includes(w.id)?' <small class="muted">· por categoría</small>':''}</span><span class="tr-st ${k}">${esc(l)}</span>${c.kind&&c.kind!=='online'?`<span class="tr-att"><button type="button" class="btn small ${r?.attendedAt?'primary':''}" data-att="${esc(w.id)}" data-v="1">Asistió</button><button type="button" class="btn small ${r?.noShowAt?'danger':''}" data-att="${esc(w.id)}" data-v="0">No asistió</button></span>`:''}<small>${r?.passedAt?stamp(r.passedAt):r?.attempts?.length?stamp(r.attempts.at(-1).at):r?.viewedAt?stamp(r.viewedAt):''}</small></div>`;}).join('')}</div>`:'<div class="empty"><p>Nadie tiene este curso asignado.</p></div>');}
/* v207 · IA para la oficina */
const AI_SPARK='<svg class="ai-spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z"/></svg>';
const aiMd=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\n)[-•] (.+)/g,'$1<li>$2</li>').replace(/(<li>.*<\/li>)/s,'<ul>$1</ul>').replace(/\n/g,'');
/* 4 · resumen diario en Inicio */
let aiDaily=null,aiDailyBusy=false;
function aiDailyHTML(){const d=aiDaily,f=d?.facts,c=f?.counts||{};
 const items=f?.items||[],P={1:['Urgente','p1'],2:['Pronto','p2'],3:['Cuando puedas','p3']};
 return `<section class="panel ai-daily" id="ai-daily"><header><span class="ai-badge">${AI_SPARK}NOVA IA</span><h3>Pendiente hoy</h3><button class="icon-btn" data-action="ai-daily-refresh" title="Actualizar" aria-label="Actualizar">${icon('refresh')}</button></header>
 ${!d?`<p class="ai-loading"><span></span><span></span><span></span> Revisando servicios, liquidaciones y facturas…</p>`:!f?`<p class="footnote">${esc(d.text||'')}</p>`:!items.length?`<p class="ai-ok">✅ Todo al día: nada pendiente.</p>`:
 `<div class="ai-kpi-row"><span class="${c.urgent?'hot':''}"><b>${c.urgent||0}</b>urgentes</span><span><b>${f.todayShifts||0}</b>turnos hoy</span><span><b>${c.settle||0}</b>por liquidar</span><span><b>${c.invoice||0}</b>por facturar</span>${c.overdue?`<span class="hot"><b>${c.overdue}</b>vencidas</span>`:''}</div>
 <ol class="ai-todo">${items.slice(0,10).map(i=>`<li class="${P[i.prio][1]}" data-k="${esc(aiKey(i))}"><button type="button" ${i.kind==='service'?`data-action="open-service" data-id="${esc(i.id)}"`:i.page==='staff-alerts'?'data-action="staff-alerts"':`data-page="${esc(i.page)}"`}><span class="ai-when">${esc(i.when)}</span><span class="grow"><b>${esc(i.title)}</b><small>${esc(i.detail)}</small></span><span class="ai-go">›</span></button></li>`).join('')}</ol>${items.length>10?`<small class="muted">Y ${items.length-10} más.</small>`:''}`}
 ${d?`<small class="muted ai-upd">Actualizado ${stamp(d.at)}</small>`:''}</section>`;}
const aiKey=i=>i.kind+':'+(i.id||i.page||'')+':'+(i.kind==='page'?i.when:'');
async function aiDailyLoad(refresh){if(aiDailyBusy)return;aiDailyBusy=true;const prev=aiDaily;let next;
 try{next=await api('ai-daily',refresh?{refresh:true}:undefined);}catch(e){next=prev?.facts?prev:{text:'No se ha podido preparar el resumen: '+e.message,at:new Date().toISOString(),facts:null,ai:'x'};}finally{aiDailyBusy=false;}
 const el=$('#ai-daily');if(!el||page!=='dashboard'){aiDaily=next;return;}
 /* v211 · las tareas ya hechas se desvanecen antes de quitarse */
 const keep=new Set((next.facts?.items||[]).map(aiKey)),gone=[...el.querySelectorAll('.ai-todo li[data-k]')].filter(li=>!keep.has(li.dataset.k));
 if(gone.length&&prev?.facts){gone.forEach(li=>{li.style.height=li.offsetHeight+'px';li.classList.add('ai-done');});await new Promise(r=>setTimeout(r,700));}
 aiDaily=next;const now_=$('#ai-daily');if(now_&&page==='dashboard')now_.outerHTML=aiDailyHTML();}
let aiDailyAt=0;
function dashboardAI(){dashboard();if(!manager())return;const c=$('#content');if(c&&!$('#ai-daily'))c.insertAdjacentHTML('afterbegin',aiDailyHTML());if(Date.now()-aiDailyAt>4000){aiDailyAt=Date.now();aiDailyLoad(false);}}
/* 7 · informe de fiabilidad en la ficha */
async function aiWorkerReport(id,refresh){const box=$('#ai-worker');if(box)box.innerHTML='<p class="ai-loading"><span></span><span></span><span></span> Analizando su historial…</p>';
 try{const r=refresh?await api('ai-worker-report',{workerId:id,refresh:true}):await api('ai-worker-report',{workerId:id});const f=r.facts||{};
  if(box)box.innerHTML=`<div class="ai-rep ${esc(r.level)}"><span class="ai-level">Fiabilidad <b>${esc(r.level)}</b>${r.score!=null?' · '+r.score+'/100':''}</span><p>${esc(r.text)}</p><div class="ai-kpis"><span><b>${f.shifts??0}</b>turnos</span><span><b>${f.delays??0}</b>retrasos</span><span><b>${f.noShows??0}</b>faltas</span><span><b>${f.withdrawals??0}</b>bajas</span><span><b>${f.ratingAvg??'—'}</b>nota</span></div><small class="muted">Últimos 180 días · ${stamp(r.at)} · <button class="text-btn" data-action="ai-worker-report" data-id="${esc(id)}" data-refresh="1">Volver a analizar</button></small></div>`;}
 catch(e){if(box)box.innerHTML='<p class="footnote warn">'+esc(e.message)+'</p>';}}
function workerPageAI(){workerPage();if(!manager()||!workerFocus)return;const c=$('#content');if(!c||$('#ai-worker-panel'))return;const anchor=c.querySelector('section.panel');const html=`<section class="panel pad ai-wpanel" id="ai-worker-panel"><header><span class="ai-badge">${AI_SPARK}NOVA IA</span><h3>Informe de fiabilidad</h3></header><div id="ai-worker"><button class="btn small" data-action="ai-worker-report" data-id="${esc(workerFocus)}">${AI_SPARK}Generar informe</button></div></section>`;if(anchor)anchor.insertAdjacentHTML('beforebegin',html);else c.insertAdjacentHTML('beforeend',html);}
/* 3 · explicación del equipo propuesto */
async function aiTeamExplain(){const st=proposeState;if(!st)return;const b=find('serviceBlocks',st.blockId),ids=[...document.querySelectorAll('#modal-content input[name=prop]')].map(x=>x.value);if(!ids.length)return toast('No hay nadie propuesto.',true);
 const btnEl=$('#ai-team-btn');if(btnEl){btnEl.disabled=true;btnEl.innerHTML=AI_SPARK+'Analizando…';}
 try{const r=await api('ai-team-explain',{serviceId:b?.serviceId||'',workerIds:[...new Set(ids)]});
  document.querySelectorAll('#modal-content .prop-row').forEach(row=>{const id=row.querySelector('input[name=prop]')?.value,x=r.workers?.[id];if(!x)return;row.querySelector('.prop-ai')?.remove();row.querySelector('.grow')?.insertAdjacentHTML('beforeend',`<span class="prop-ai">${AI_SPARK}${esc(x.reason)}${x.risk?` <em>⚠️ ${esc(x.risk)}</em>`:''}</span>`);});
  if(r.summary){$('#ai-team-sum')?.remove();$('#modal-content').insertAdjacentHTML('afterbegin',`<p class="ai-sum" id="ai-team-sum">${AI_SPARK}${esc(r.summary)}</p>`);}
  if(btnEl)btnEl.innerHTML=AI_SPARK+'Explicado';}catch(e){toast(e.message,true);if(btnEl){btnEl.disabled=false;btnEl.innerHTML=AI_SPARK+'Explicar con IA';}}}
/* 8 · revisión de la liquidación */
/* v220 · NOVA IA revisa todas las liquidaciones pendientes de una vez y las ordena por gravedad */
async function aiSettlementAll(){const todayS=new Date().toLocaleDateString('en-CA');
 const pend=list('services').filter(s=>s.status!=='cancelled'&&s.settlementStatus!=='confirmed'&&(['completed'].includes(s.status)||(s.endDate||s.date)<=todayS)&&list('assignments').some(a=>a.serviceId===s.id&&a.status!=='rejected')).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,15);
 if(!pend.length)return toast('No hay liquidaciones pendientes.');
 modal('Revisión de liquidaciones con IA',`<p class="ai-loading"><span></span><span></span><span></span> Revisando <b id="aisa-n">0</b> de ${pend.length} servicios…</p><div id="aisa-out" class="aisa"></div>`);$('#modal').classList.add('wide-modal');
 const out=[];let n=0;for(const s of pend){try{const r=await api('ai-settlement-check',{serviceId:s.id});out.push({s,r});}catch(e){out.push({s,r:{summary:e.message,issues:[],error:true}});}n++;const el=$('#aisa-n');if(!el)return;el.textContent=n;}
 const rank=x=>x.r.issues.some(i=>i.level==='high')?0:x.r.issues.some(i=>i.level==='medium')?1:x.r.issues.length?2:3;out.sort((a,b)=>rank(a)-rank(b));
 const L={high:['Grave','high'],medium:['Revisar','medium'],low:['Aviso','low']},ok=out.filter(x=>!x.r.issues.length&&!x.r.error).length;
 if(!$('#aisa-out'))return;
 $('#modal-content').innerHTML=`<p class="ai-sum">${AI_SPARK}<span><b>${out.length-ok} con algo que revisar · ${ok} sin problemas.</b> Ordenadas de más a menos grave.</span></p><div class="aisa">${out.map(({s,r})=>`<article class="aisa-item r${rank({r})}"><header><b>${esc(s.ref?s.ref+' · ':'')}${esc(s.name)}</b><small>${esc(name('clients',s.clientId))} · ${fmt(s.date)}</small>${r.issues.length?`<span class="tag">${r.issues.length} aviso${r.issues.length>1?'s':''}</span>`:'<span class="tag ok">✅ Cuadra</span>'}</header><p>${esc(r.summary||'')}</p>${r.issues.length?`<div class="ai-issues">${r.issues.slice(0,6).map(i=>`<div class="ai-issue ${i.level}"><span class="tag">${L[i.level]?.[0]||'Aviso'}</span><div><b>${esc(i.worker||'Servicio')}</b>${i.date?` · ${fmt(i.date)}`:''}<p>${esc(i.text)}</p></div></div>`).join('')}</div>`:''}<div class="row-actions">${button('open-service','Ver servicio','eye',`data-id="${esc(s.id)}"`,' small')}${!r.issues.length&&!r.error?button('settlement-confirm','Marcar realizado','check',`data-id="${esc(s.id)}"`,' small'):''}</div></article>`).join('')}</div><div class="form-footer"><button class="btn" data-action="close">Cerrar</button></div>`;}
async function aiSettlementCheck(id){const s=find('services',id);modal('Revisión con IA · '+(s?.name||''),'<p class="ai-loading"><span></span><span></span><span></span> Revisando fichajes, horas, dietas y tarifas…</p>');
 try{const r=await api('ai-settlement-check',{serviceId:id});const L={high:['Grave','high'],medium:['Revisar','medium'],low:['Aviso','low']};
  $('#modal-content').innerHTML=`<p class="ai-sum">${AI_SPARK}${esc(r.summary)}</p>${r.issues.length?`<div class="ai-issues">${r.issues.map(i=>`<div class="ai-issue ${i.level}"><span class="tag">${L[i.level][0]}</span><div><b>${esc(i.worker||'Servicio')}</b>${i.date?` · ${fmt(i.date)}`:''}<p>${esc(i.text)}</p></div></div>`).join('')}</div>`:'<div class="empty"><p>✅ Todo cuadra. Puedes marcarlo como realizado.</p></div>'}<div class="form-footer"><button class="btn" data-action="close">Cerrar</button>${s&&s.settlementStatus!=='confirmed'?button('settlement-confirm','Marcar servicio realizado','check',`data-id="${esc(id)}"`):''}</div>`;}
 catch(e){$('#modal-content').innerHTML='<p class="footnote warn">'+esc(e.message)+'</p>';}}
/* 2 · presupuesto con IA desde una petición o un mensaje */
async function aiQuoteDraft(opts){toast('NOVA IA está preparando el presupuesto…');
 try{const d=await api('ai-quote-draft',opts);const r=opts.requestId?(data.clientRequests||[]).find(x=>x.id===opts.requestId):null;
  quotePrefill={requestId:r?.id||'',title:d.serviceName||r?.title||'Servicio',clientId:opts.clientId||r?.clientId||'',serviceName:d.serviceName||r?.title||'',contactName:r?.contactName||'',contactPhone:r?.contactPhone||'',
   staffPlan:d.staffPlan.map(l=>({...l,clientAsk:l.clientAsk,needsVehicle:false,team:'',locationName:d.venue||r?.venue||'',locationAddress:r?.address||'',placeLat:r?.venueLat??'',placeLng:r?.venueLng??''}))};
  page='quote-create';planQuoteId='';quotePlanEditor('');
  setTimeout(()=>{const c=$('#content');if(c)c.insertAdjacentHTML('afterbegin',`<div class="ai-sum ai-qnote">${AI_SPARK}<div><b>Borrador preparado por NOVA IA.</b> Revisa categorías, fechas y horarios antes de emitirlo.${d.questions?.length?`<br>Falta preguntar al cliente: ${d.questions.map(esc).join(' · ')}`:''}</div></div>`);},60);}
 catch(e){toast(e.message,true);}}
/* 6 · redactar / traducir en los chats de la oficina */
function aiComposeMount(){if(!manager())return;
 /* presupuesto con IA desde los mensajes de un cliente */
 if(typeof msgPeer==='string'&&msgPeer.startsWith('c:')){const head=document.querySelector('.wa-screen .wa-head');if(head&&!head.querySelector('.ai-qbtn')){const b=document.createElement('button');b.type='button';b.className='btn small ai-btn ai-qbtn';b.innerHTML=AI_SPARK+'Presupuesto con IA';b.onclick=()=>{const cid=msgPeer.slice(2),txt=(data.clientMessages||[]).filter(m=>m.clientId===cid&&m.from==='client').slice(-8).map(m=>m.content||m.text||'').filter(Boolean).join('\n');if(!txt)return toast('Este cliente aún no ha escrito nada.',true);aiQuoteDraft({clientId:cid,text:txt});};head.appendChild(b);}}document.querySelectorAll('.wa-compose').forEach(f=>{if(f.querySelector('.ai-write-btn'))return;const ta=f.querySelector('textarea');if(!ta)return;const b=document.createElement('button');b.type='button';b.className='ai-write-btn';b.title='Escribir con IA';b.setAttribute('aria-label','Escribir con IA');b.innerHTML=AI_SPARK;b.onclick=()=>aiWriteOpen(f,ta);ta.parentElement.insertBefore(b,ta);});}
function aiHistory(){const scr=document.querySelector('.wa-screen');if(!scr)return [];return [...scr.querySelectorAll('.wa-row')].slice(-10).map(r=>({mine:r.classList.contains('out')||r.classList.contains('me')||r.classList.contains('mine'),text:(r.querySelector('.wa-text,.wa-bubble')||r).innerText.replace(/\d{1,2}:\d{2}\s*$/,'').trim()})).filter(m=>m.text);}
function aiWriteOpen(form,ta){let pop=$('#ai-write-pop');if(pop)pop.remove();const peer=document.querySelector('.wa-head b,.wa-head strong')?.textContent||'';
 pop=document.createElement('div');pop.id='ai-write-pop';pop.className='ai-write-pop';pop.innerHTML=`<header>${AI_SPARK}<b>Escribir con IA</b><button type="button" class="icon-btn" data-x aria-label="Cerrar">${icon('close')}</button></header>
  <textarea rows="3" placeholder="¿Qué quieres decir? Ej.: recuérdale que mañana entra a las 7 por la puerta 5"></textarea>
  <div class="ai-wrow"><select data-tone><option value="cercano y profesional">Cercano</option><option value="formal">Formal</option><option value="muy breve">Muy breve</option><option value="firme pero educado">Firme</option></select><select data-lang><option>español</option><option>catalán</option><option>inglés</option><option>rumano</option><option>portugués</option><option>francés</option><option>árabe</option><option>italiano</option></select></div>
  <div class="ai-wrow"><button type="button" class="btn small" data-mode="reply">Responder al último</button><button type="button" class="btn small" data-mode="translate">Traducir el último</button><button type="button" class="btn small primary" data-mode="write">Redactar</button></div>`;
 form.parentElement.insertBefore(pop,form);const q=pop.querySelector('textarea');q.focus();
 pop.querySelector('[data-x]').onclick=()=>pop.remove();
 pop.querySelectorAll('[data-mode]').forEach(b=>b.onclick=async()=>{const mode=b.dataset.mode;if(mode==='write'&&!q.value.trim())return q.focus();const old=b.innerHTML;b.disabled=true;b.innerHTML='…';
  try{const r=await api('ai-write',{mode,instruction:q.value,tone:pop.querySelector('[data-tone]').value,language:pop.querySelector('[data-lang]').value,recipient:peer,history:aiHistory()});
   if(mode==='translate'){q.value=r.text;b.innerHTML=old;b.disabled=false;return;}ta.value=r.text;ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();pop.remove();}
  catch(e){toast(e.message,true);b.innerHTML=old;b.disabled=false;}});}
new MutationObserver(()=>{if(data?.user&&manager()){aiComposeMount();}}).observe(document.body,{childList:true,subtree:true});
function managerIncidentsPage(){
 const all=list('incidents').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
 const rows=all.filter(i=>incidentTab==='all'||(incidentTab==='open'?i.status!=='resolved':incidentTab==='category'?i.type==='category_change'&&i.status!=='resolved':i.status==='resolved'));
 const tabs=[['open','Abiertas',all.filter(i=>i.status!=='resolved').length],['category','Cambios de categoría',all.filter(i=>i.type==='category_change'&&i.status!=='resolved').length],['resolved','Resueltas',all.filter(i=>i.status==='resolved').length],['all','Todas',all.length]];
 const types={general:'General',delay:'Retraso',absence:'Ausencia',behaviour:'Comportamiento',safety:'Seguridad / PRL',material:'Material / equipo',category_change:'Cambio de categoría',other:'Otra',colleagues:'Con compañeros',software:'App / software'},sev={low:'Baja',medium:'Media',high:'Alta'};
 /* v220 · prioridades de NOVA IA: lo que hay que mirar primero y qué hacer */
 const prio=all.filter(i=>i.status!=='resolved'&&i.ai&&(i.ai.toOffice||i.ai.importance==='high')).sort((a,b)=>(a.ai.importance==='high'?0:1)-(b.ai.importance==='high'?0:1)||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,5);
 const prioHTML=prio.length?`<section class="inc-prio"><header>${AI_SPARK}<b>NOVA IA · mira esto primero</b><small>${prio.length} incidencia${prio.length>1?'s':''} abierta${prio.length>1?'s':''} que importa${prio.length>1?'n':''}</small></header>${prio.map(i=>`<article class="${i.ai.importance==='high'?'high':'medium'}"><div class="grow"><b>${esc(i.ai.summary||String(i.description).slice(0,90))}</b><small>${stamp(i.createdAt)} · ${i.serviceId?esc(name('services',i.serviceId)):'Sin servicio'}${i.workerId?' · '+esc(name('workers',i.workerId)):''}${(i.ai.risks||[]).length?' · '+i.ai.risks.map(esc).join(', '):''}</small>${i.ai.action?`<p><b>Qué hacer:</b> ${esc(i.ai.action)}</p>`:''}</div>${button('incident-resolve','Resuelta','check',`data-id="${esc(i.id)}"`,' small')}</article>`).join('')}</section>`:'';
 $('#content').innerHTML=prioHTML+`<div class="segmented">${tabs.map(([k,l,n])=>`<button class="${incidentTab===k?'selected':''}" data-action="incident-tab" data-tab="${k}">${l}<b>${n}</b></button>`).join('')}</div>`+
 (rows.length?table(['Fecha','Servicio','Tipo','Trabajador','Incidencia','Comunicada por','Estado',''],rows.map(i=>`<tr><td>${stamp(i.createdAt)}</td><td>${i.serviceId?`<button class="service-title-link" data-action="open-service" data-id="${esc(i.serviceId)}">${esc(name('services',i.serviceId))}</button>`:'<span class="muted">Sin servicio</span>'}</td><td><strong>${esc(types[i.type]||'General')}</strong>${i.severity?`<small class="sev-${esc(i.severity)}">Gravedad ${esc(sev[i.severity]||'')}</small>`:''}</td><td>${i.source==='worker'?(i.colleague?'Con: '+esc(i.colleague):'<span class="muted">—</span>'):esc(i.workerId?name('workers',i.workerId):'General')}</td><td class="wrap-cell">${i.type==='category_change'?`<strong>${esc(i.currentCategory||'—')} → ${esc(i.requestedCategory)}</strong><br>`:''}${i.arrivedAt?`<small class="inc-late">Llegó a las <b>${esc(i.arrivedAt)}</b>${i.scheduledStart?` · entrada ${esc(i.scheduledStart)}${i.lateMinutes>0?` · <b>${i.lateMinutes} min tarde</b>`:''}`:''}</small>`:''}${i.source==='worker'?'<small class="inc-src">📱 Subida por el trabajador desde NOVA Crew</small>':''}${esc(i.description)}${(i.fileIds||(i.photoId?[i.photoId]:[])).map((f,n)=>` · <a class="text-btn" href="/api/office/document?id=${encodeURIComponent(f)}" target="_blank" rel="noopener">📎 Archivo ${n+1}</a>`).join('')}${i.measure?`<small>Medida: ${esc(i.measure)}</small>`:''}${incAiCell(i)}</td><td>${esc(name('users',i.createdBy))}</td><td>${i.status==='resolved'?`<span class="badge completed">Resuelta</span><small>${stamp(i.resolvedAt)}</small>`:'<span class="badge overdue">Abierta</span>'}</td><td><div class="row-actions">${i.type==='category_change'&&i.status!=='resolved'&&i.assignmentId&&find('assignments',i.assignmentId)?button('incident-apply-category','Aplicar categoría','edit',`data-id="${esc(i.id)}"`,' small'):''}${i.status==='resolved'?'':button('incident-resolve','Resolver','check',`data-id="${esc(i.id)}"`,' small')}</div></td></tr>`)):`<div class="panel">${empty(incidentTab==='open'?'Sin incidencias abiertas':'Sin incidencias','')}</div>`);
}
/* v70 · Mensajes unificados con bandejas: Todas · Trabajadores (NOVA Crew) · Clientes (NOVA Clientes) · Oficina */
let msgBox='all',msgMobileChat=false;
/* v120 · chats con clientes: «c:» con todo el equipo, «cp:» privado entre el cliente y este gestor. */
const isCli=k=>!!k&&(k.startsWith('c:')||k.startsWith('cp:')),cidOf=k=>k.slice(k.indexOf(':')+1),privOf=k=>!!k&&k.startsWith('cp:');
function chatMuted(k){const m=data.chatMutes||{};if(k in m)return !!m[k];if(!k||k==='__groups')return false;if(k.startsWith('g:'))return true;if(isCli(k))return false;return find('users',k)?.role!=='manager';}
function managerMessagesPage(onlyChat){
 const me=data.user.id,msgs=list('messages').sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const isMgr=id=>find('users',id)?.role==='manager';
 const peerOf=m=>isMgr(m.senderId)&&isMgr(m.recipientId)?(m.senderId===me?m.recipientId:m.senderId):isMgr(m.senderId)?m.recipientId:m.senderId;
 const seen=messagesSeen();
 const workers=list('users').filter(u=>u.active&&u.role==='worker'),managers=list('users').filter(u=>u.active&&u.role==='manager'&&u.id!==me);
 const threads=new Map();for(const m of msgs){if(isMgr(m.senderId)&&isMgr(m.recipientId)&&m.senderId!==me&&m.recipientId!==me)continue;const p=peerOf(m);if(!threads.has(p))threads.set(p,[]);threads.get(p).push(m);}
 for(const [p,t] of [...threads])if(t.every(m=>m.broadcastId))threads.delete(p);
 const broadcasts=[...msgs.filter(m=>m.broadcastId).reduce((map,m)=>{const g=map.get(m.broadcastId)||{...m,count:0};g.count++;map.set(m.broadcastId,g);return map;},new Map()).values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const cms=(data.clientMessages||[]).slice().sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));const cth=new Map();for(const m of cms){const k=(m.managerId?'cp:':'c:')+m.clientId;if(!cth.has(k))cth.set(k,[]);cth.get(k).push(m);}
 /* v103 · chats de grupo por servicio (con Crew Head); los archivados se ven aparte y solo para leer. */
 const gchats=data.serviceChats||[],gmsgs=(data.groupMessages||[]).slice().sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
 const gth=new Map(gchats.map(g=>['g:'+g.serviceId,[]]));for(const m of gmsgs)gth.get('g:'+m.serviceId)?.push(m);
 const gOf=k=>gchats.find(g=>'g:'+g.serviceId===k);
 const headNames=g=>(g.heads||[]).map(id=>name('users',id)).filter(Boolean).join(', ');
 const item=k=>{if(k.startsWith('g:')){const g=gOf(k),t=gth.get(k)||[],last=t.at(-1);return {k,box:'groups',name:g.name,archived:g.archived,last:last?(last.senderName?last.senderName+': ':'')+window.WaChat.preview(last.content,last.attachment):'Grupo creado · Crew Head: '+headNames(g),at:last?.createdAt||(g.firstDay?g.firstDay+'T00:00:00':''),unread:g.archived?0:t.filter(m=>m.senderId!==me&&m.senderRole!=='office'&&m.createdAt>seen).length};}
  if(isCli(k)){const t=cth.get(k),last=t.at(-1);return {k,box:'clients',name:name('clients',cidOf(k))+(privOf(k)?' · privado':''),last:window.WaChat.preview(last.text,last.attachment),at:last.createdAt,unread:t.filter(m=>m.from==='client'&&!m.readByOffice).length};}
  const t=threads.get(k),last=t.at(-1);return {k,box:isMgr(k)?'office':'crew',name:name('users',k),last:window.WaChat.preview(last.content,last.attachment),at:last.createdAt,unread:t.filter(m=>m.senderId===k&&m.createdAt>seen).length};};
 const allItems=[...threads.keys(),...cth.keys(),...gth.keys()].map(item).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 const all=allItems.filter(x=>!x.archived),archivedItems=allItems.filter(x=>x.archived);
 const cnt=bx=>all.filter(x=>bx==='all'||x.box===bx).reduce((n,x)=>n+x.unread,0);
 const shown=all.filter(x=>msgBox==='all'||x.box===msgBox);
 const valid=k=>k==='__groups'||(k&&k.startsWith('g:')&&!!gOf(k))||shown.some(x=>x.k===k)||(isCli(k)&&msgBox!=='crew'&&msgBox!=='office')||workers.some(u=>u.id===k)||managers.some(u=>u.id===k);
 if(!msgPeer||!valid(msgPeer))msgPeer=shown[0]?.k||((msgBox==='all'||msgBox==='crew')&&broadcasts.length?'__groups':'');
 const TAG={crew:'Crew',clients:'Cliente',office:'Oficina',groups:'Servicio'};
 const showArchived=(msgBox==='all'||msgBox==='groups')&&archivedItems.length;
 const threadBtn=x=>`<button class="thread ${x.k===msgPeer?'selected':''}${x.archived?' archived':''}" data-action="msg-peer" data-id="${esc(x.k)}"><span class="avatar-sm box-${x.box}">${x.box==='groups'?icon('users'):esc(initials(x.name))}</span><span class="grow"><strong>${esc(x.name)}</strong><small>${x.archived?`<em class="box-tag box-archived">Archivado</em> `:msgBox==='all'?`<em class="box-tag box-${x.box}">${TAG[x.box]}</em> `:''}${esc(String(x.last).slice(0,60))}</small></span><span class="thread-meta"><small>${stamp(x.at)}</small>${x.unread?`<b>${x.unread}</b>`:''}${chatMuted(x.k)?'<i class="muted-ic" title="Silenciado"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 13.5 6 9z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linejoin=\"round\"/><path d=\"M10 19.5a2.2 2.2 0 0 0 4 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\"/><path d=\"M3.5 3.5l17 17\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\"/></svg></i>':''}</span></button>`;
 const peerList=shown.map(threadBtn).join('')+(showArchived?`<div class="thread-sep">Archivados · solo lectura</div>`+archivedItems.map(threadBtn).join(''):'');
 const opts=msgBox==='clients'?list('clients').flatMap(c=>[...(!cth.has('c:'+c.id)?[[`c:${c.id}`,c.name+' · equipo']]:[]),...(!cth.has('cp:'+c.id)?[[`cp:${c.id}`,c.name+' · privado']]:[])]):msgBox==='office'?managers.filter(u=>!threads.has(u.id)).map(u=>[u.id,u.name]):msgBox==='crew'?workers.filter(u=>!threads.has(u.id)).map(u=>[u.id,u.name]):[...workers.filter(u=>!threads.has(u.id)).map(u=>[u.id,'Crew · '+u.name]),...list('clients').flatMap(c=>[...(!cth.has('c:'+c.id)?[[`c:${c.id}`,'Cliente · '+c.name+' · equipo']]:[]),...(!cth.has('cp:'+c.id)?[[`cp:${c.id}`,'Cliente · '+c.name+' · privado']]:[])]),...managers.filter(u=>!threads.has(u.id)).map(u=>[u.id,'Oficina · '+u.name])];
 const start=msgBox==='groups'?`<small class="muted" style="display:block;padding:6px 4px;font-size:12.5px">Se crean solos en cada servicio con Crew Head.</small>`:`<select id="msg-new-peer" aria-label="Nueva conversación"><option value="">Nueva conversación…</option>${opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`;
 const groupsItem=broadcasts.length&&(msgBox==='all'||msgBox==='crew')?`<button class="thread ${msgPeer==='__groups'?'selected':''}" data-action="msg-peer" data-id="__groups"><span class="avatar-sm group">${icon('users')}</span><span class="grow"><strong>Envíos a grupos</strong><small>${esc(broadcasts[0].audience||'')} · ${esc(broadcasts[0].content.slice(0,40))}</small></span><span class="thread-meta"><small>${broadcasts.length}</small></span></button>`:'';
 let main;
 /* v94 · Conversaciones con aspecto de WhatsApp; en el móvil, lista de chats → conversación a pantalla completa. */
 const W=window.WaChat;
 /* v107 · silenciar avisos por chat (por defecto: trabajadores y grupos de servicio) y borrar chats. */
 const tools=k=>`<div class="wa-tools"><button type="button" class="wa-tool${chatMuted(k)?' on':''}" data-action="chat-mute" data-id="${esc(k)}" title="${chatMuted(k)?'Silenciado · pulsa para recibir avisos':'Avisos activados · pulsa para silenciar'}" aria-label="${chatMuted(k)?'Activar avisos':'Silenciar'}">${chatMuted(k)?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 13.5 6 9z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M3.5 3.5l17 17" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5H3.5C4.5 15.5 6 13.5 6 9z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'}</button><button type="button" class="wa-tool danger" data-action="chat-delete" data-id="${esc(k)}" title="Borrar chat" aria-label="Borrar chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.8c0-.4.4-.8.8-.8h3.4c.4 0 .8.4.8.8V7M6.5 7l.9 12.2c.1 1 .9 1.8 1.9 1.8h5.4c1 0 1.8-.8 1.9-1.8L17.5 7M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
 if(msgPeer==='__groups')main=W.head({title:'Envíos a grupos',sub:'Avisos a varios trabajadores a la vez',avatar:icon('users'),avatarClass:'group',extra:button('broadcast','Nuevo envío','plus','',' small')})+`<div class="wa-body" id="chat-scroll" data-peer="${esc(msgPeer)}">${W.thread(broadcasts.slice().reverse().map(m=>({mine:true,text:m.content,at:m.createdAt,tag:(m.audience||'Grupo')+' · '+m.count+' destinatario(s)',author:name('users',m.senderId)})),'Todavía no hay envíos a grupos.')}</div>`;
 else if(msgPeer&&msgPeer.startsWith('g:')){const g=gOf(msgPeer),t=gth.get(msgPeer)||[];
  main=W.head({title:g.name,sub:g.archived?'Archivado · solo lectura':'',avatar:icon('users'),avatarClass:'box-groups',extra:tools(msgPeer)})+
  `<div class="wa-body" id="chat-scroll" data-peer="${esc(msgPeer)}">${W.thread(t.map(m=>({reply:m.reply,id:m.id,del:true,mine:m.senderId===me,text:m.content,att:m.attachment,at:m.createdAt,author:m.senderId===me?'':(m.senderName||name('users',m.senderId))+(m.senderRole==='crewhead'?' · Crew Head':'')})),g.archived?'Este grupo está archivado.':'Todavía no hay mensajes.')}</div>`+
  (g.canWrite?W.compose({id:'group-message-form',placeholder:'Mensaje al grupo',hidden:`<input type="hidden" name="serviceId" value="${esc(g.serviceId)}">`}):`<div class="wa-readonly">${g.archived?'El servicio ha terminado: chat archivado, solo lectura.':'Solo el Crew Head y la oficina pueden escribir.'}</div>`);}
 else if(isCli(msgPeer)){const cid=cidOf(msgPeer),t=cth.get(msgPeer)||[];main=W.head({title:name('clients',cid),sub:privOf(msgPeer)?'Cliente · chat privado contigo':'Cliente · chat con todo el equipo',avatar:esc(initials(name('clients',cid))),avatarClass:'box-clients',extra:tools(msgPeer)})+`<div class="wa-body" id="chat-scroll" data-peer="${esc(msgPeer)}">${W.thread(t.map(m=>({reply:m.reply,id:m.id,del:true,mine:m.from==='office',text:m.text,att:m.attachment,at:m.createdAt,author:m.from==='office'?(m.authorName||''):(m.authorName||''),meta:m.serviceId?name('services',m.serviceId):'',read:m.from==='office'?!!m.readByClient:undefined})),'Escribe el primer mensaje.')}</div>`+W.compose({id:'client-message-form',name:'text',max:3000,placeholder:'Mensaje al cliente'});}
 else if(msgPeer){const t=threads.get(msgPeer)||[],office=isMgr(msgPeer);main=W.head({title:name('users',msgPeer),sub:office?'Oficina · conversación interna':'Trabajador · NOVA Crew',avatar:esc(initials(name('users',msgPeer))),avatarClass:office?'box-office':'box-crew',extra:tools(msgPeer)})+`<div class="wa-body" id="chat-scroll" data-peer="${esc(msgPeer)}">${W.thread(t.map(m=>{const mine=office?m.senderId===me:isMgr(m.senderId);return {reply:m.reply,id:m.id,del:true,mine,text:m.content,att:m.attachment,at:m.createdAt,tag:m.broadcastId?'Envío a '+(m.audience||'grupo'):'',author:mine&&!office&&m.senderId!==me?name('users',m.senderId):''}}),'Escribe el primer mensaje.')}</div>`+W.compose({id:'manager-message-form',placeholder:'Mensaje',hidden:`<input type="hidden" name="recipientId" value="${esc(msgPeer)}">`});}
 else main=`<div class="panel-empty">Selecciona o inicia una conversación.</div>`;
 const cs=$('#chat-scroll');if(onlyChat&&cs&&cs.dataset.peer===msgPeer){const tmp=document.createElement('div');tmp.innerHTML=main;const atB=cs.scrollHeight-cs.scrollTop-cs.clientHeight<120;window.WaChat.patch(cs,tmp.querySelector('.wa-body')?.innerHTML||'');if(atB)cs.scrollTop=cs.scrollHeight;const th=$('.chat-threads');if(th){const keep=th.querySelector('.chat-threads-head');const tmp2=document.createElement('div');tmp2.innerHTML=groupsItem+(peerList||'');const cur=[...th.children].filter(x=>x!==keep);const nw=[...tmp2.children];nw.forEach((n,i)=>{const o=cur[i];if(!o)th.appendChild(n);else if(o.outerHTML!==n.outerHTML)th.replaceChild(n,o);});cur.slice(nw.length).forEach(x=>x.remove());}markMessagesSeen();renderNav();if(isCli(msgPeer)&&(cth.get(msgPeer)||[]).some(m=>m.from==='client'&&!m.readByOffice))api('client-messages-seen',{clientId:cidOf(msgPeer),private:privOf(msgPeer)}).catch(()=>{});return;}
 $('#page-actions').innerHTML=button('broadcast','Mensaje a un grupo','users');
 $('#content').innerHTML=`<div class="msg-boxes">${[['all','Todas'],['groups','Servicios'],['crew','Trabajadores'],['clients','Clientes'],['office','Oficina']].map(([k,l])=>`<button class="${msgBox===k?'on':''}" data-action="msg-box" data-id="${k}">${l}${cnt(k)?`<b>${cnt(k)}</b>`:''}</button>`).join('')}</div><div class="chat-layout panel${msgMobileChat&&msgPeer?' wa-view':''}"><aside class="chat-threads wa-list"><div class="chat-threads-head">${start}</div>${groupsItem}${peerList||(groupsItem?'':'<p class="panel-empty">No hay conversaciones en esta bandeja.</p>')}</aside><section class="chat-main wa-screen" id="chat-main">${main}</section></div>`;
 markMessagesSeen();renderNav();
 if(msgPeer)window.WaChat.wire($('#chat-main'),{key:'m:'+msgPeer,onBack:()=>{msgMobileChat=false;window.WaChat.closed();managerMessagesPage();},
  onDelete:msgPeer==='__groups'?null:async id=>{const peer=msgPeer;await api('message-delete',{kind:peer.startsWith('g:')?'groupMessages':isCli(peer)?'clientMessages':'messages',id});data=await api('state');managerMessagesPage(true);},
  attach:msgPeer==='__groups'?null:async f=>{const peer=msgPeer;if(peer.startsWith('g:'))await api('group-message-send',{serviceId:peer.slice(2),content:'',attachmentId:f.id});else if(isCli(peer))await api('client-message-reply',{clientId:cidOf(peer),private:privOf(peer),text:'',attachmentId:f.id});else await api('message-send',{recipientId:peer,content:'',attachmentId:f.id});data=await api('state');managerMessagesPage(true);}});
 if(isCli(msgPeer)&&(cth.get(msgPeer)||[]).some(m=>m.from==='client'&&!m.readByOffice))api('client-messages-seen',{clientId:cidOf(msgPeer),private:privOf(msgPeer)}).then(load).catch(()=>{});
 const sel=$('#msg-new-peer');if(sel)sel.onchange=()=>{if(sel.value){msgPeer=sel.value;msgMobileChat=true;managerMessagesPage();$('#chat-main textarea, .chat-compose textarea')?.focus();}};
 const after=async ta=>{ta.value='';ta.dispatchEvent(new Event('input'));ta.focus();data=await api('state');managerMessagesPage(true);};
 const f=$('#manager-message-form');if(f){const ta=f.querySelector('textarea');f.onsubmit=async ev=>{ev.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;try{await api('message-send',Object.fromEntries(new FormData(f)));await after(ta);}catch(e){toast(e.message,true)}finally{b.disabled=false}};}
 const gf=$('#group-message-form');if(gf){const ta=gf.querySelector('textarea');gf.onsubmit=async ev=>{ev.preventDefault();const b=gf.querySelector('[type=submit]');b.disabled=true;try{await api('group-message-send',Object.fromEntries(new FormData(gf)));await after(ta);}catch(e){toast(e.message,true)}finally{b.disabled=false}};}
 const cf=$('#client-message-form');if(cf){const ta=cf.querySelector('textarea');cf.onsubmit=async ev=>{ev.preventDefault();const b=cf.querySelector('[type=submit]');b.disabled=true;try{await api('client-message-reply',{clientId:cidOf(msgPeer),private:privOf(msgPeer),text:ta.value});await after(ta);}catch(e){toast(e.message,true)}finally{b.disabled=false}};}
}
function broadcastModal(){
 const workerUsers=list('users').filter(u=>u.active&&u.role==='worker'&&u.workerId).map(u=>({u,w:find('workers',u.workerId)})).filter(x=>x.w&&x.w.active!==false);
 const cats=[...new Set(workerUsers.map(x=>String(x.w.specialty||'').trim().toUpperCase()).filter(Boolean))].sort();
 const services=list('services').filter(s=>!['completed','cancelled'].includes(s.status)||s.endDate>=isoAdd(day(),-7)).sort((a,b)=>a.date.localeCompare(b.date));
 modal('Mensaje a un grupo',`<form id="broadcast-form"><div class="form-grid"><label class="wide">Destinatarios<select name="type" id="bc-type"><option value="all">Todos los trabajadores</option><option value="service">Todo el personal de un servicio</option><option value="contract-fixed">Trabajadores fijos (indefinidos y fijos discontinuos)</option><option value="contract-eventual">Trabajadores eventuales</option><option value="category">Por categoría (HAND, FORKLIFTER…)</option></select></label>
 <label class="wide" id="bc-service" hidden>Servicio<select name="service">${services.map(s=>`<option value="${esc(s.id)}">${esc(fmt(s.date)+' · '+s.name)}</option>`).join('')}</select></label>
 <label class="wide" id="bc-category" hidden>Categoría<select name="category">${cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></label>
 <label class="wide">Mensaje<textarea name="content" maxlength="2000" required placeholder="Escribe el aviso…"></textarea></label></div>
 <div class="notice" id="bc-count"></div><div class="form-error" role="alert" hidden></div><div class="form-footer"><button class="btn" type="button" data-action="close">Cancelar</button><button class="btn primary" type="submit">${icon('arrow')}Enviar a todos</button></div></form>`);
 const f=$('#broadcast-form');
 const audience=()=>{const t=f.elements.type.value;return t==='service'?{type:'service',value:f.elements.service.value}:t.startsWith('contract')?{type:'contract',value:t.split('-')[1]}:t==='category'?{type:'category',value:f.elements.category.value}:{type:'all'};};
 const count=()=>{const a=audience();let r=workerUsers;if(a.type==='service'){const ids=new Set(list('assignments').filter(x=>x.serviceId===a.value&&x.status!=='rejected').map(x=>x.workerId));r=r.filter(x=>ids.has(x.w.id));}if(a.type==='contract')r=r.filter(x=>a.value==='eventual'?(x.w.contractType||'eventual')==='eventual':(x.w.contractType||'eventual')!=='eventual');if(a.type==='category')r=r.filter(x=>String(x.w.specialty||'').trim().toUpperCase()===a.value);return r;};
 const sync=()=>{const t=f.elements.type.value;$('#bc-service').hidden=t!=='service';$('#bc-category').hidden=t!=='category';const r=count();$('#bc-count').innerHTML=r.length?`<b>${r.length} trabajador(es)</b> con acceso recibirán el mensaje en su chat privado: ${esc(r.slice(0,8).map(x=>x.w.name).join(', '))}${r.length>8?'…':''}`:'Ningún trabajador con acceso en este grupo.';};
 f.onchange=sync;sync();
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.form-error'),b=f.querySelector('[type=submit]');err.hidden=true;b.disabled=true;try{const r=await api('message-broadcast',{content:f.elements.content.value,audience:audience()});$('#modal').close();msgPeer='__groups';await load();toast('Mensaje enviado a '+r.sent+' trabajador(es)');}catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false}finally{b.disabled=false}};
}
const initials=n=>String(n||'?').split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();

/* v141 · Cierre y liquidación: cada servicio con todas sus líneas, coste trabajador y venta cliente, y dietas de cada lado. */
let liqFilter='pending';
function liqRow(a){const wh=a.noShow?0:Number(a.workerUnits??a.workerHours??a.hours??0),ch=Number(a.clientUnits??a.billableHours??a.hours??0);const dw=a.noShow?0:Number(a.dietCount||0),dc=a.noShow?0:Number(a.dietClientCount??a.dietCount??0);
 const cost=wh*(a.costRate||0)+dietPayA(a)+coordPayA(a)+regPayA(a),sale=ch*(a.chargeRate||0)+dietChargeA(a);return {a,wh,ch,dw,dc,cost,sale};}
/* v143 · líneas de liquidación agrupadas por día › tipo de servicio › turno, editables (dietas, horarios, regularización R). */
const LIQ_DAYS=new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function liqType(a){const ln=find('orderLines',a.orderLineId),bk=ln?.blockId?find('serviceBlocks',ln.blockId):null;return String(ln?.serviceType||bk?.serviceType||a.serviceType||'SERVICIO').toUpperCase();}
function liqLines(sv,rows){
 const svLocked=sv.settlementStatus==='confirmed'||sv.status==='cancelled';
 const sum=(rs,k)=>rs.reduce((n,r)=>n+r[k],0);
 const chk=(ids,on,title)=>svLocked?(on?`<span class="liq-check on" title="Realizada">${icon('check')}</span>`:''):`<button class="liq-check ${on?'on':''}" data-action="line-certify" data-id="${esc(ids.join(','))}" data-on="${on?'0':'1'}" title="${esc(title)}">${icon('check')}</button>`;
 const dietSel=(a,field,n,amt)=>svLocked?(n>0?`<span class="liq-diet yes">Sí${n>1?' ×'+n:''}</span><small>${euro(amt)}</small>`:'<span class="liq-diet no">No</span>'):`<select class="liq-diet-sel ${n>0?'yes':'no'}" data-diet="${field}" data-id="${esc(a.id)}" aria-label="Dieta">${[0,1,2,3].map(k=>`<option value="${k}" ${n===k?'selected':''}>${k?'Sí'+(k>1?' ×'+k:''):'No'}</option>`).join('')}</select>${n>0?`<small>${euro(amt)}</small>`:''}`;
 const acts=a=>svLocked?'':`<div class="liq-acts">${action('edit','Editar línea',a.id,'assignments','edit')}<button class="ic-btn ${(a.workerSchedule||[]).length||(a.clientSchedule||[]).length?'on':''}" data-action="schedules-edit" data-id="${esc(a.id)}" title="Horarios reales (trabajador y cliente)" aria-label="Horarios">${icon('clock')}</button><button class="liq-r ${(a.regularizations||[]).length?'on':''}" data-action="regularize" data-id="${esc(a.id)}" title="Regularización: suma o resta un importe al pago del trabajador${(a.regularizations||[]).length?' · '+euro(regPayA(a))+' aplicado':''}" aria-label="Regularizar">R</button></div>`;
 const tr=({a,wh,ch,dw,dc,cost,sale})=>`<tr class="${a.noShow?'liq-noshow':''} ${a.certifiedAt?'liq-cert':''}"><td class="liq-act lm-chk">${chk([a.id],!!a.certifiedAt,a.certifiedAt?'Realizada '+stamp(a.certifiedAt)+' · pulsa para quitar':'Marcar como realizada (queda bloqueada para Crew Control y coordinación)')}</td>
  <td class="lm-name"><strong>${esc(name('workers',a.workerId))}</strong>${a.noShow?'<small class="neg">No presentado</small>':a.checkIn?`<small>${esc(stamp(a.checkIn).slice(-5))} → ${a.checkOut?esc(stamp(a.checkOut).slice(-5)):'—'}</small>`:''}</td><td class="lm-role">${esc(a.role||'—')}</td>
  <td class="liq-w lm-wh" data-l="Trabajador · horas">${wh.toLocaleString('es-ES')} h<small>${euro(a.costRate)}/h</small></td><td class="liq-w lm-wd" data-l="Dieta">${dietSel(a,'dietCount',dw,dietPayA(a))}</td><td class="liq-w liq-amt lm-wa" data-l="Coste">${euro(cost)}${coordPayA(a)?`<small>+ coord. ${euro(coordPayA(a))}</small>`:''}${regPayA(a)?`<small class="liq-regtag">R ${regPayA(a)>0?'+':''}${euro(regPayA(a))}</small>`:''}</td>
  <td class="liq-c lm-ch" data-l="Cliente · horas">${ch.toLocaleString('es-ES')} h<small>${euro(a.chargeRate)}/h</small></td><td class="liq-c lm-cd" data-l="Dieta">${dietSel(a,'dietClientCount',dc,dietChargeA(a))}</td><td class="liq-c liq-amt lm-ca" data-l="Venta">${euro(sale)}</td><td class="liq-act-r lm-acts">${acts(a)}</td></tr>`;
 /* v144 · cierre parcial al cliente por día o por turno */
 const sent=(data.clientDayReports||[]).filter(r=>r.serviceId===sv.id&&!r.archived);
 const cdrBtn=(d,t,st,en,label)=>{if(sv.status==='cancelled')return '';const shift=st?(t?t+' · ':'')+st+'–'+en:'';const r=sent.find(x=>x.date===d&&(x.shift||'')===shift),dayDone=st&&sent.some(x=>x.date===d&&!x.shift);
  return `<button class="liq-send ${r||dayDone?'sent':''}" data-action="cdr-send" data-id="${esc(sv.id)}" data-date="${d}" data-type="${esc(t)}" data-start="${esc(st)}" data-end="${esc(en)}" title="${esc(label)}${r?' · enviado '+stamp(r.sentAt)+' (pulsa para actualizarlo)':''}">${icon('message')}<span>${r?'Enviado · '+euro(r.net):dayDone?'Incluido en el día':st?'Cierre del turno':'Cierre del día'}</span></button>`;};
 const by=(arr,f)=>{const m=new Map();for(const x of arr){const k=f(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}return [...m.entries()].sort((x,y)=>x[0].localeCompare(y[0]));};
 const money=rs=>`<span class="liq-mini"><em>Coste</em> ${euro(sum(rs,'cost'))}</span><span class="liq-mini c"><em>Venta</em> ${euro(sum(rs,'sale'))}</span>`;
 return by(rows,r=>r.a.date).map(([d,dr])=>`<section class="liq-day"><header class="liq-day-h"><strong>${esc((t=>t.charAt(0).toUpperCase()+t.slice(1))(LIQ_DAYS.format(new Date(d+'T12:00:00Z'))))}</strong><span>${dr.length} ${dr.length===1?'línea':'líneas'} · ${dr.filter(r=>r.a.certifiedAt).length} realizadas</span>${money(dr)}${cdrBtn(d,'','','','Enviar cierre del día al cliente')}</header>
  ${by(dr,r=>liqType(r.a)).map(([t,trs])=>`<div class="liq-type"><header class="liq-type-h"><b>${esc(t)}</b><span>${trs.length} ${trs.length===1?'persona':'personas'}</span>${money(trs)}</header>
   ${by(trs,r=>(r.a.start||'')+'–'+(r.a.end||'')).map(([h,sr])=>{sr.sort((x,y)=>name('workers',x.a.workerId).localeCompare(name('workers',y.a.workerId),'es'));const all=sr.every(r=>r.a.certifiedAt);return `<div class="liq-shift"><header class="liq-shift-h">${icon('clock')}<b>Turno ${esc(h)}</b><span>${sr.length} ${sr.length===1?'persona':'personas'}</span>${cdrBtn(d,t,sr[0].a.start,sr[0].a.end,'Enviar cierre del turno al cliente')}</header>
    <div class="table-wrap"><table class="lqo-table liq-fixed"><colgroup><col style="width:52px"><col style="width:23%"><col style="width:11%"><col style="width:8%"><col style="width:10%"><col style="width:10%"><col style="width:8%"><col style="width:10%"><col style="width:10%"><col style="width:124px"></colgroup><thead><tr class="liq-group"><th colspan="3"></th><th colspan="3" class="liq-w">Trabajador</th><th colspan="3" class="liq-c">Cliente</th><th></th></tr><tr><th class="liq-act">${chk(sr.map(r=>r.a.id),all,'Marcar todo el turno como realizado')}</th><th>Trabajador</th><th>Categoría</th><th class="liq-w">Horas</th><th class="liq-w">Dieta</th><th class="liq-w liq-amt">Coste</th><th class="liq-c">Horas</th><th class="liq-c">Dieta</th><th class="liq-c liq-amt">Venta</th><th class="liq-act-r"></th></tr></thead>
    <tbody>${sr.map(tr).join('')}</tbody><tfoot><tr><td class="lm-x"></td><td colspan="2" class="lm-tt"><strong>Total turno</strong></td><td class="liq-w">${sum(sr,'wh').toLocaleString('es-ES')} h</td><td class="liq-w">${sum(sr,'dw')} dietas</td><td class="liq-w liq-amt">${euro(sum(sr,'cost'))}</td><td class="liq-c">${sum(sr,'ch').toLocaleString('es-ES')} h</td><td class="liq-c">${sum(sr,'dc')} dietas</td><td class="liq-c liq-amt">${euro(sum(sr,'sale'))}</td><td></td></tr></tfoot></table></div></div>`;}).join('')}</div>`).join('')}</section>`).join('');
}
function closedPage(){
 /* v92 · también los servicios ya pasados aunque nadie los haya marcado como finalizados: se pueden liquidar igual. */
 const todayS=new Date().toLocaleDateString('en-CA');
 const all=list('services').filter(s=>['completed','cancelled'].includes(s.status)||((s.endDate||s.date)<=todayS&&s.settlementStatus!=='confirmed'&&list('assignments').some(a=>a.serviceId===s.id&&a.status!=='rejected'))).sort((a,b)=>b.date.localeCompare(a.date));
 const invoiceFor=id=>list('invoices').find(i=>i.serviceId===id);
 const isPend=s=>s.status!=='cancelled'&&s.settlementStatus!=='confirmed';
 const pend=all.filter(isPend).length,done=all.filter(s=>s.settlementStatus==='confirmed').length;
 const revenue=all.reduce((n,s)=>n+(s.settlementRevenue||0),0),cost=all.reduce((n,s)=>n+(s.settlementCost||0),0);
 const services=all.filter(s=>liqFilter==='all'?true:liqFilter==='done'?s.settlementStatus==='confirmed':isPend(s));
 const yes=(n,amt)=>n>0?`<span class="liq-diet yes">Sí${n>1?' ×'+n:''}</span><small>${euro(amt)}</small>`:'<span class="liq-diet no">No</span>';
 const card=s=>{const inv=invoiceFor(s.id),rows=list('assignments').filter(a=>a.serviceId===s.id&&(a.status!=='rejected'||a.noShowChargeApproved)).sort((x,y)=>(x.date+x.start+name('workers',x.workerId)).localeCompare(y.date+y.start+name('workers',y.workerId))).map(liqRow);
  const svLocked=s.settlementStatus==='confirmed'||s.status==='cancelled';const nc=rows.filter(r=>r.a.certifiedAt).length;
  const tc=rows.reduce((n,r)=>n+r.cost,0),ts=rows.reduce((n,r)=>n+r.sale,0),tdw=rows.reduce((n,r)=>n+r.dw,0),tdc=rows.reduce((n,r)=>n+r.dc,0),m=ts-tc;
  const state=s.status==='cancelled'?badge('cancelled'):s.settlementStatus==='confirmed'?'<span class="badge completed">Servicio realizado</span>':`<span class="badge pending">${s.settlementStatus==='reopened'?'Reabierta':'Pendiente'}</span>`;
  const head=`<header class="liq-head"><div class="liq-title"><button class="service-title-link" data-action="open-service" data-id="${esc(s.id)}">${esc((s.ref?s.ref+' · ':'')+s.name)}</button><small>${esc(name('clients',s.clientId))} · ${fmt(s.date)}${s.endDate&&s.endDate!==s.date?' – '+fmt(s.endDate):''}${s.venue?' · '+esc(s.venue):''}</small></div>${rows.length&&!svLocked?`<span class="liq-progress">${nc}/${rows.length} realizadas</span>`:''}${state}
   <div class="liq-totals"><div><small>Coste trabajadores</small><strong>${euro(tc)}</strong></div><div><small>Venta cliente</small><strong>${euro(ts)}</strong></div><div><small>Margen</small><strong class="${m<0?'neg':''}">${euro(m)}</strong></div></div>
   <div class="row-actions">${s.settlementStatus==='confirmed'?button('settlement-reopen','Reabrir para editar','edit',`data-id="${esc(s.id)}"`,' small'):''}${isPend(s)&&rows.length?`<button class="btn small ai-btn" data-action="ai-settlement-check" data-id="${esc(s.id)}">${AI_SPARK}Revisar con IA</button>`:''}${isPend(s)?button('settlement-confirm','Marcar servicio realizado','check',`data-id="${esc(s.id)}"`,' small'):''}${s.status==='completed'&&!inv?button('invoice-service','Facturar','euro',`data-id="${esc(s.id)}"`,' small'):''}${inv?`<button class="text-btn" data-action="view" data-kind="invoices" data-id="${esc(inv.id)}">${esc(inv.number||'Borrador')}</button>`:''}${action('open-service','Abrir servicio',s.id,'','chevron')}</div></header>`;
  if(!rows.length)return `<section class="panel liq-card">${head}<p class="liq-empty">Sin líneas de personal.</p></section>`;
  return `<section class="panel liq-card">${head}<details class="liq-fold" ${svLocked?'':'open'}><summary>${svLocked?'Ver':'Ocultar'} las ${rows.length} líneas por día, servicio y turno</summary><div class="liq-body">${liqLines(s,rows)}</div></details></section>`;};
 const tabs=[['pending','Por liquidar',pend],['done','Realizadas',done],['all','Todas',all.length]];
 $('#page-actions').innerHTML=pend?`<button class="btn ai-btn" data-action="ai-settlement-all">${AI_SPARK}Revisar todas con IA</button>`:'';
 $('#content').innerHTML=`<div class="stats">${stat('Servicios cerrados',all.length,'Finalizados y cancelados','check',true)+stat('Por liquidar',pend,'Finalizados sin confirmar','clock')+stat('Venta liquidada',euro(revenue),'Según horas facturables','euro')+stat('Margen bruto',euro(revenue-cost),revenue?Math.round((revenue-cost)/revenue*100)+' % sobre venta':'Sin liquidaciones','chart')}</div>
 <div class="liq-tabs">${tabs.map(([k,l,n])=>`<button class="${liqFilter===k?'on':''}" data-action="liq-filter" data-id="${k}">${l}<b>${n}</b></button>`).join('')}</div>`+
 (services.length?services.map(card).join(''):`<div class="panel">${empty(liqFilter==='pending'?'Nada por liquidar':'Sin servicios',liqFilter==='pending'?'Todos los servicios cerrados están realizados.':'Cuando marques un servicio como finalizado aparecerá aquí para liquidarlo y facturarlo.')}</div>`);
}

function serviceClosingTab(sv){
 const as=list('assignments').filter(a=>a.serviceId===sv.id);
 const st=staffing(sv),openClock=as.filter(a=>a.checkIn&&!a.checkOut&&!a.noShow).length,pending=as.filter(a=>a.status==='pending').length;
 const rows=as.filter(a=>a.status!=='rejected'||a.noShowChargeApproved).map(a=>{const wh=Number(a.workerUnits??a.workerHours??a.hours??0),ch=Number(a.clientUnits??a.billableHours??a.hours??0);return {a,wh,ch,cost:wh*(a.costRate||0)+dietPayA(a)+coordPayA(a)+regPayA(a),sale:ch*(a.chargeRate||0)+dietChargeA(a)};});
 const cost=rows.reduce((n,r)=>n+r.cost,0),sale=rows.reduce((n,r)=>n+r.sale,0),margin=sale-cost;
 const inv=list('invoices').filter(i=>i.serviceId===sv.id);
 const locked=sv.settlementStatus==='confirmed';
 const statuses2=[['planned','Planificado'],['confirmed','Confirmado'],['in_progress','En curso'],['completed','Finalizado'],['cancelled','Cancelado']];
 const checks=[[st.missing===0,st.missing?`${st.missing===1?'Falta 1 puesto':'Faltan '+st.missing+' puestos'} por cubrir`:'Todos los puestos cubiertos'],[pending===0,pending?`${pending} confirmaciones pendientes`:'Todas las asignaciones respondidas'],[openClock===0,openClock?`${openClock} fichajes abiertos sin salida (al liquidar se cierran con la hora de fin prevista)`:'Sin fichajes abiertos'],[!settingsIncomplete(),settingsIncomplete()?'Faltan datos fiscales de la empresa':'Datos fiscales completos']];
 /* v144 · sin el bloque de estado/resumen duplicado: una barra compacta con estado, avisos y acciones. */
 const warns=checks.filter(([ok])=>!ok).map(([,t])=>t);
 return `<div class="svc-closebar panel"><div class="svc-closebar-st"><span class="svc-closebar-l">Estado</span><div class="status-steps">${statuses2.map(([k,l])=>`<button class="${sv.status===k?'selected':''} ${k}" data-action="service-status" data-id="${esc(sv.id)}" data-status="${k}" ${locked?'disabled':''}>${l}</button>`).join('')}</div>${button('history','Historial','clock',`data-kind="services" data-id="${esc(sv.id)}"`,' small')}</div>
 <div class="svc-closebar-act">${locked?`<span class="badge completed">Liquidación cerrada · ${stamp(sv.settledAt)}</span>${button('settlement-reopen','Reabrir liquidación','edit',`data-id="${esc(sv.id)}"`,' small')}`:button('settlement-confirm','Cerrar liquidación del servicio','check',`data-id="${esc(sv.id)}" ${sv.status==='cancelled'?'disabled':''}`,' small')}${inv.map(i=>button('view',(i.number||'Borrador')+(i.scope==='day'?' · '+fmt(i.serviceDate):'')+' · '+euro(i.total),'euro',`data-kind="invoices" data-id="${esc(i.id)}"`,'')).join('')}${(()=>{const q=billingQueue().filter(x=>x.service.id===sv.id);const pendingDays=[...new Set(list('assignments').filter(a=>a.serviceId===sv.id).map(a=>a.date))];return q.length||!inv.length?button('bill-create',inv.length?'Facturar lo pendiente':'Crear factura','euro',`data-id="${esc(sv.id)}"`,' small')+(pendingDays.length>1?pendingDays.sort().map(d=>button('bill-create','Solo '+new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'}),'calendar',`data-id="${esc(sv.id)}" data-date="${d}"`,' small')).join(''):''):''})()}</div>
 ${warns.length?`<div class="svc-closebar-warn">${warns.map(t=>`<span>${icon('info')}${esc(t)}</span>`).join('')}</div>`:''}</div>
 ${(()=>{const cc=list('coordClosures').filter(c=>c.serviceId===sv.id).sort((a,b)=>a.date.localeCompare(b.date));return cc.length?'<section class="panel pad"><h4>Días cerrados por coordinación</h4>'+cc.map(c=>'<div class="list-item"><div class="grow"><p>'+fmt(c.date)+' · '+esc(c.closedByName||'Coordinador')+'</p><small>'+stamp(c.closedAt)+' · '+c.summary.assigned+' personas · '+c.summary.attended+' con entrada · '+c.summary.absent+' sin entrada</small></div>'+(locked?'':button('coord-day-reopen','Reabrir','refresh','data-id="'+esc(c.id)+'"',' small'))+'</div>').join('')+'</section>':'';})()}${(()=>{const cl=list('crewDayClosures').filter(c=>c.serviceId===sv.id).sort((a,b)=>a.date.localeCompare(b.date));return cl.length?'<section class="panel pad"><h4>Días cerrados por el Crew Head</h4>'+cl.map(c=>'<div class="list-item"><div class="grow"><p>'+fmt(c.date)+' · '+esc(c.closedByName||'Crew Head')+'</p><small>'+stamp(c.closedAt)+' · '+c.summary.attended+' con entrada · '+c.summary.absent+' sin llegar'+(c.notes?' · '+esc(c.notes):'')+'</small></div>'+(locked?'':button('crew-day-reopen','Reabrir','refresh','data-service="'+esc(c.serviceId)+'" data-date="'+esc(c.date)+'"',' small'))+'</div>').join('')+'</section>':'';})()}
 ${rows.length?`<section class="panel liq-card"><header class="liq-head liq-head-svc"><div class="liq-title"><b>Liquidación por día, servicio y turno</b><small>Edita dietas, horarios o la línea; «R» para regularizar el pago del trabajador.</small></div><span class="liq-progress">${rows.filter(r=>r.a.certifiedAt).length}/${rows.length} realizadas</span><div class="liq-totals"><div><small>Coste trabajadores</small><strong>${euro(cost)}</strong></div><div><small>Venta cliente</small><strong>${euro(sale)}</strong></div><div><small>Margen</small><strong class="${margin<0?'neg':''}">${euro(margin)}</strong></div></div></header><div class="liq-body">${liqLines(sv,rows.map(r=>liqRow(r.a)))}</div></section>`:'<div class="panel empty">Todavía no hay personal asignado.</div>'}`;
}

const weekdayKeys=['mon','tue','wed','thu','fri','sat','sun'];
function mondayOf(d){const x=new Date(d+'T12:00:00Z'),w=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-w);return x.toISOString().slice(0,10);}
/* v44 · Vehículos: disponibilidad y reservas (furgonetas para runners, bolos de conductor…) */
let vehSel='',vehMonth=day().slice(0,7),vehDay=day();
function shiftMonth(m,n){const d=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7)-1+n,1));return d.toISOString().slice(0,7);}
const VEH_TYPES={furgoneta:'Furgoneta',turismo:'Turismo',camion:'Camión',otro:'Otro'};
function vehBookingsOn(vehicleId,d){return (data.vehicleBookings||[]).filter(b=>b.vehicleId===vehicleId&&b.date<=d&&b.endDate>=d).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));}
function vehSpanOn(b,d){return (b.date===d?b.start:'00:00')+'–'+(b.endDate===d?b.end:'24:00');}
function vehWhat(b){return (b.driver?b.driver+' · ':'')+(b.serviceName||b.other||'Reserva');}
function vehiclesPage(){
 const vs=(data.vehicles||[]).slice().sort((a,b)=>a.name.localeCompare(b.name));if(!vs.some(v=>v.id===vehSel))vehSel=vs[0]?.id||'';
 $('#page-actions').innerHTML=button('veh-new','Añadir vehículo','plus');
 if(!vs.length){$('#content').innerHTML=empty('Sin vehículos','Añade vuestras furgonetas para poder reservarlas por días y horas.');return;}
 const v=vs.find(x=>x.id===vehSel),first=new Date(vehMonth+'-01T12:00:00Z'),lead=(first.getUTCDay()+6)%7,days=new Date(Date.UTC(+vehMonth.slice(0,4),+vehMonth.slice(5,7),0)).getUTCDate();
 const monthName=first.toLocaleDateString('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
 let cells='';for(let i=0;i<lead;i++)cells+='<div class="vc-cell blank"></div>';
 for(let d=1;d<=days;d++){const ds=vehMonth+'-'+String(d).padStart(2,'0'),bs=vehBookingsOn(v.id,ds),past=ds<day();
  cells+=`<button class="vc-cell ${bs.length?'occ':'free'} ${ds===day()?'today':''} ${past?'past':''}" data-action="veh-day" data-id="${ds}"><b>${d}</b>${bs.length?bs.slice(0,3).map(b=>`<small>${esc(vehSpanOn(b,ds))} · ${esc(vehWhat(b))}</small>`).join('')+(bs.length>3?`<small>+${bs.length-3} más</small>`:''):'<small class="vc-free">Libre</small>'}</button>`;}
 const dayList=vs.map(x=>{const bs=vehBookingsOn(x.id,vehDay);return `<button class="vd-row ${bs.length?'occ':'free'}" data-action="veh-select" data-id="${esc(x.id)}"><span class="vd-dot"></span><strong>${esc(x.name)}</strong><small>${esc(x.plate||'')}</small><em>${bs.length?bs.map(b=>esc(vehSpanOn(b,vehDay)+' · '+vehWhat(b))).join('<br>'):'Libre todo el día'}</em></button>`;}).join('');
 $('#content').innerHTML=`<div class="veh-layout">
  <section class="panel veh-list"><div class="veh-chips">${vs.map(x=>`<button class="veh-chip ${x.id===vehSel?'on':''} ${vehBookingsOn(x.id,day()).length?'busy-today':''}" data-action="veh-select" data-id="${esc(x.id)}"><span>${icon('truck')}</span><b>${esc(x.name)}</b><small>${esc([x.plate,VEH_TYPES[x.type]].filter(Boolean).join(' · '))}</small></button>`).join('')}</div></section>
  <section class="panel veh-cal"><header class="veh-head"><div><span class="eyebrow">${esc(VEH_TYPES[v.type]||'Vehículo')}${v.plate?' · '+esc(v.plate):''}${v.seats?' · '+v.seats+' plazas':''}</span><h3>${esc(v.name)}</h3>${v.notes?`<small class="muted">${esc(v.notes)}</small>`:''}</div><div class="veh-nav">${button('veh-edit','Editar','edit',`data-id="${esc(v.id)}"`,'')}<button class="icon-btn" data-action="veh-month" data-id="-1" aria-label="Mes anterior"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button><strong>${esc(monthName)}</strong><button class="icon-btn" data-action="veh-month" data-id="1" aria-label="Mes siguiente"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div></header>
   <div class="vc-grid">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d=>`<div class="vc-dow">${d}</div>`).join('')}${cells}</div>
   <p class="vc-legend"><span class="lg busy"></span>Ocupada · <span class="lg free"></span>Libre · Pulsa un día para ver las horas y reservarla.</p></section>
  <section class="panel veh-day"><header class="veh-head"><h3>Buscar por día</h3><input type="date" id="veh-day-input" value="${vehDay}"></header><div class="vd-list">${dayList}</div></section>
 </div>`;
 $('#veh-day-input').onchange=e=>{vehDay=e.target.value||day();vehiclesPage();};
}
function vehicleModal(id){const v=(data.vehicles||[]).find(x=>x.id===id);
 modal(v?'Editar vehículo':'Añadir vehículo',formWrap(field('name','Nombre',v?.name||'','text','required placeholder="Furgo 1"',true)+field('plate','Matrícula',v?.plate||'')+`<label>Tipo<select name="type">${Object.entries(VEH_TYPES).map(([k,l])=>`<option value="${k}" ${(v?.type||'furgoneta')===k?'selected':''}>${l}</option>`).join('')}</select></label>`+field('seats','Plazas',v?.seats??'','number','min="1" max="60"')+`<label class="wide">Notas<textarea name="notes" maxlength="500">${esc(v?.notes||'')}</textarea></label>`+(v?`<div class="wide">${button('veh-archive','Eliminar vehículo','trash',`type="button" data-id="${esc(v.id)}"`,'danger')}</div>`:''),v?'Guardar':'Añadir vehículo'));
 const del=$('#editor [data-action=veh-archive]');if(del)del.onclick=async ev=>{ev.preventDefault();ev.stopPropagation();if(!confirm('¿Eliminar este vehículo? Sus reservas dejan de mostrarse.'))return;try{await api('vehicle-delete',{id:v.id});$('#modal').close();vehSel='';await load();toast('Vehículo eliminado');}catch(e){toast(e.message,true)}};
 formHandler(async b=>{const r=await api('vehicle-save',{record:{...b,...(v?{id:v.id,revision:v.revision}:{})}});vehSel=r.record.id;return r;});
}
function vehicleDayModal(vehicleId,d){const v=(data.vehicles||[]).find(x=>x.id===vehicleId);if(!v)return;const bs=vehBookingsOn(vehicleId,d);
 const svcs=list('services').filter(x=>x.status!=='cancelled'&&!x.archived&&(x.endDate||x.date)>=d&&x.date<=d).sort((a,b)=>String(a.ref||'').localeCompare(String(b.ref||''),undefined,{numeric:true}));
 const label=x=>(x.ref?x.ref+' · ':'')+x.name;
 modal(v.name+' · '+fmt(d),`<div class="vb-list">${bs.length?bs.map(b=>`<div class="vb-item"><span class="vb-time">${esc(vehSpanOn(b,d))}</span><div><strong>${esc(vehWhat(b))}</strong><small>${b.date!==b.endDate?esc(fmt(b.date)+' '+b.start+' → '+fmt(b.endDate)+' '+b.end):''}${b.driver&&!b.assignmentId?' · Conductor: '+esc(b.driver):''}${b.notes?' · '+esc(b.notes):''}</small></div><button class="btn small" data-action="veh-unbook" data-id="${esc(b.id)}" data-date="${d}">Liberar</button></div>`).join(''):'<p class="vb-free">✓ Libre todo el día</p>'}</div>
 <h3 class="vb-title">Reservar</h3>`+formWrap(field('date','Desde',d,'date','required')+field('start','Hora inicio','08:00','time','required')+field('endDate','Hasta',d,'date','required')+field('end','Hora fin','20:00','time','required')+`<label class="wide">Para<select name="serviceId" id="vb-svc">${svcs.map(x=>`<option value="${esc(x.id)}">${esc(label(x))}</option>`).join('')}<option value="other">Otro (escribir)…</option></select></label><label class="wide" id="vb-other" ${svcs.length?'hidden':''}>Otro<input name="other" maxlength="200" placeholder="Ej.: recogida de material, taller, bolo de conductor…"></label>`+field('driver','Conductor (opcional)','')+field('notes','Notas (opcional)',''),'Reservar '+v.name));
 const f=$('#editor');if(!svcs.length)f.elements.serviceId.value='other';f.elements.serviceId.onchange=()=>{$('#vb-other').hidden=f.elements.serviceId.value!=='other';};
 formHandler(async b=>{const r=await api('vehicle-book',{record:{...b,vehicleId}});setTimeout(()=>{if(page==='vehicles')vehiclesPage();},50);return r;});
}
function teamAvailabilityPage(){
 if(!availWeek)availWeek=mondayOf(day());
 const days=Array.from({length:7},(_,i)=>isoAdd(availWeek,i));
 const q=query.toLowerCase();
 const workers=list('workers').filter(w=>w.active!==false&&(!q||[w.name,w.specialty].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name));
 const avail=list('availability'),weekly=data.weeklyAvailabilityRows||[],as=list('assignments').filter(a=>a.status!=='rejected');
 const free=Object.fromEntries(days.map(d=>[d,0]));
 const cell=(w,d,i)=>{
  const shifts=as.filter(a=>a.workerId===w.id&&a.date<=d&&(a.endDate||a.date)>=d);
  if(shifts.length)return `<td class="av busy">${shifts.map(a=>`<button data-action="open-service" data-id="${esc(a.serviceId)}" title="${esc(name('services',a.serviceId))}"><b>${esc(name('services',a.serviceId))}</b><small>${a.start}–${a.end}${a.status==='pending'?' · sin confirmar':''}</small></button>`).join('')}</td>`;
  const r=avail.find(x=>x.workerId===w.id&&x.date===d);
  if(r){if(r.status==='unavailable')return `<td class="av no"><span>No disponible</span>${r.notes?`<small>${esc(r.notes)}</small>`:''}</td>`;free[d]++;return `<td class="av yes"><span>Disponible</span><small>${r.slots?.length?hourRanges(r.slots):'Todo el día'}</small></td>`;}
  const wk=weekly.find(x=>x.workerId===w.id)?.days?.[weekdayKeys[i]];
  const slots=Array.isArray(wk?.slots)?wk.slots:wk?.available?[1]:[];
  if(slots.length){free[d]++;return `<td class="av habit"><span>Habitual</span><small>${esc(weekShiftLabel(wk)||(Array.isArray(wk.slots)?hourRanges(wk.slots):''))}</small></td>`;}
  return '<td class="av none"><span>—</span></td>';
 };
 const body=workers.map(w=>`<tr><th scope="row"><button class="service-title-link" data-action="view" data-kind="workers" data-id="${esc(w.id)}">${esc(w.name)}</button><small>${esc(w.specialty||'')}</small></th>${days.map((d,i)=>cell(w,d,i)).join('')}</tr>`).join('');
 const label=new Date(availWeek+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' – '+new Date(days[6]+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});
 $('#page-actions').innerHTML=`<div class="calendar-controls"><button class="icon-btn" data-action="avail-week" data-dir="-1" aria-label="Semana anterior">${icon('left')}</button><strong>${label}</strong><button class="icon-btn" data-action="avail-week" data-dir="1" aria-label="Semana siguiente">${icon('chevron')}</button><button class="btn small" data-action="avail-week" data-dir="0">Hoy</button></div>`+button('availability','Registrar disponibilidad','plus','','');
 $('#content').innerHTML=`<div class="toolbar"><div class="searchbox">${icon('search')}<input id="search" aria-label="Buscar trabajador" placeholder="Buscar trabajador o especialidad…" value="${esc(query)}"></div><div class="legend"><span class="lg busy">Asignado</span><span class="lg yes">Disponible</span><span class="lg habit">Habitual</span><span class="lg no">No disponible</span></div></div>
 <div class="panel"><div class="table-wrap"><table class="avail-table"><thead><tr><th>Trabajador</th>${days.map(d=>`<th class="${d===day()?'today':''}">${new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'numeric'})}<small>${free[d]} libres</small></th>`).join('')}</tr></thead><tbody>${body||`<tr><td colspan="8">${empty('Sin trabajadores','Añade fichas de personal para planificar su disponibilidad.')}</td></tr>`}</tbody></table></div></div>`;
 const input=$('#search');input.oninput=()=>{query=input.value;const p=input.selectionStart;teamAvailabilityPage();$('#search').focus();$('#search').setSelectionRange(p,p);};
}
function hourRanges(slots){const s=[...new Set(slots.map(Number))].sort((a,b)=>a-b),out=[];let st=null,prev=null;for(const h of s){if(st===null){st=h;prev=h;continue}if(h===prev+1){prev=h;continue}out.push([st,prev]);st=h;prev=h;}if(st!==null)out.push([st,prev]);if(out.length===1&&out[0][0]===0&&out[0][1]===23)return 'Todo el día';return out.map(([a,b])=>String(a).padStart(2,'0')+'–'+String(b+1).padStart(2,'0')).join(', ');}

function globalSearch(){
 modal('Buscar en NOVA Office',`<input id="gs-input" placeholder="Servicio, trabajador, cliente, factura…" autocomplete="off" aria-label="Buscar"><div id="gs-results" class="gs-results"><p class="footnote">Escribe al menos 2 caracteres. Atajo: Ctrl + K.</p></div>`);
 const input=$('#gs-input'),out=$('#gs-results');
 const run=()=>{const q=input.value.trim().toLowerCase();if(q.length<2){out.innerHTML='<p class="footnote">Escribe al menos 2 caracteres. Atajo: Ctrl + K.</p>';return}
  const has=(...v)=>v.filter(Boolean).join(' ').toLowerCase().includes(q);
  const groups=[
   ['Servicios',list('services').filter(s=>has(s.name,s.venue,name('clients',s.clientId))).slice(0,8).map(s=>[`data-action="open-service" data-id="${esc(s.id)}"`,s.name,`${fmt(s.date)} · ${s.venue}`,'briefcase'])],
   ['Trabajadores',list('workers').filter(w=>has(w.name,w.specialty,w.email,w.phone,w.taxId)).slice(0,8).map(w=>[`data-action="view" data-kind="workers" data-id="${esc(w.id)}"`,w.name,[w.specialty,w.phone].filter(Boolean).join(' · '),'users'])],
   ['Clientes',list('clients').filter(c=>has(c.name,c.taxId,c.email,c.contact)).slice(0,6).map(c=>[`data-action="view" data-kind="clients" data-id="${esc(c.id)}"`,c.name,c.taxId||'','building'])],
   ['Presupuestos',list('quotes').filter(r=>has(r.number,r.serviceName,name('clients',r.clientId))).slice(0,6).map(r=>[`data-action="view" data-kind="quotes" data-id="${esc(r.id)}"`,r.number||'Presupuesto en borrador',`${name('clients',r.clientId)} · ${euro(r.total)}`,'file'])],
   ['Facturas',list('invoices').filter(r=>has(r.number,name('clients',r.clientId),name('services',r.serviceId))).slice(0,6).map(r=>[`data-action="view" data-kind="invoices" data-id="${esc(r.id)}"`,r.number||'Factura en borrador',`${name('clients',r.clientId)} · ${euro(r.total)}`,'euro'])]
  ].filter(g=>g[1].length);
  out.innerHTML=groups.length?groups.map(([t,items])=>`<div class="gs-group"><small>${t}</small>${items.map(([attr,title,sub,ic])=>`<button class="gs-item" ${attr}>${icon(ic)}<span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span></button>`).join('')}</div>`).join(''):'<p class="footnote">Sin resultados.</p>';
 };
 input.oninput=run;
 input.onkeydown=e=>{if(e.key==='Enter'){const first=out.querySelector('.gs-item');if(first){e.preventDefault();first.click();}}};
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('tr.row-open')){e.preventDefault();e.target.click();}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&data.user&&manager()){e.preventDefault();globalSearch();}});

/* Facturación: pendiente de facturar (servicios finalizados y días cerrados) + facturas. */
let invoiceTab='pending';
const regPayA=a=>Math.round((a.regularizations||[]).reduce((n,r)=>n+Number(r.amount||0),0)*100)/100;
const coordPayA=a=>a.noShow?0:Math.round(Number(a.workerHours??a.hours??0)*Number(a.coordPlusRate||0)*100)/100;
const dietPayA=a=>a.noShow?0:Number(a.dietCount||0)*Number(a.dietWorkerRate??10),dietChargeA=a=>a.noShow?0:Number(a.dietClientCount??a.dietCount??0)*Number(a.dietClientRate??16.5);
const billableUnits=a=>Number(a.clientUnits??a.billableHours??a.hours??0);
function billingQueue(){
 const inv=list('invoices'),billed=new Set(inv.flatMap(i=>i.assignmentIds||[])),fullBilled=new Set(inv.filter(i=>i.serviceId&&!Array.isArray(i.assignmentIds)).map(i=>i.serviceId));
 const pending=sid=>fullBilled.has(sid)?[]:list('assignments').filter(a=>a.serviceId===sid&&billableUnits(a)>0&&(a.status!=='rejected'||a.noShowChargeApproved)&&!billed.has(a.id));
 const amount=as=>as.reduce((n,a)=>n+billableUnits(a)*Number(a.chargeRate||0)+dietChargeA(a),0);
 const items=[];
 for(const s of list('services').filter(s=>s.status==='completed')){const as=pending(s.id);if(as.length)items.push({type:'service',service:s,as,amount:amount(as),days:[...new Set(as.map(a=>a.date))].sort()});}
 for(const c of list('crewDayClosures')){const s=find('services',c.serviceId);if(!s||s.archived||s.status==='completed'||s.status==='cancelled')continue;const as=pending(s.id).filter(a=>a.date===c.date);if(as.length)items.push({type:'day',service:s,date:c.date,closure:c,as,amount:amount(as)});}
 return items.sort((a,b)=>(a.date||a.service.endDate).localeCompare(b.date||b.service.endDate));
}
function invoicesPage(){
 const vat=Number(data.settings?.vat??21),queue=billingQueue(),inv=list('invoices');
 const groups={pending:queue,draft:inv.filter(i=>i.status==='draft'),open:inv.filter(invoiceOpen),paid:inv.filter(i=>i.status==='paid'),all:inv};
 const tabs=[['pending','Pendiente de facturar',queue.length],['draft','Borradores',groups.draft.length],['open','Emitidas por cobrar',groups.open.length],['paid','Cobradas',groups.paid.length],['all','Todas',inv.length]];
 $('#page-actions').innerHTML=button('new','Factura manual','plus','data-kind="invoices"','');
 const totalPending=queue.reduce((n,x)=>n+x.amount,0),totalOpen=groups.open.reduce((n,i)=>n+i.total-(i.paid||0),0),overdue=inv.filter(invoiceOverdue);
 let body='';
 if(invoiceTab==='pending'){
  body=queue.length?'<div class="billing-queue">'+queue.map(x=>{const s=x.service,hours=x.as.reduce((n,a)=>n+billableUnits(a),0);
   return '<article class="billing-card"><div class="billing-kind '+x.type+'">'+(x.type==='day'?'Cierre parcial · día cerrado':'Servicio finalizado')+'</div><h3>'+esc(s.name)+'</h3><p>'+esc(name('clients',s.clientId))+' · '+esc(s.venue)+'</p>'+
   '<div class="billing-meta"><span>'+(x.type==='day'?'Jornada '+fmt(x.date):fmt(s.date)+(s.endDate!==s.date?' – '+fmt(s.endDate):''))+'</span><span>'+x.as.length+' trabajador(es)</span><span>'+hours.toLocaleString('es-ES')+' h facturables</span></div>'+
   (x.closure?'<small class="billing-note">Cerrado por '+esc(x.closure.closedByName||'Crew Head')+' · '+x.closure.summary.attended+' con entrada · '+x.closure.summary.absent+' sin llegar</small>':'')+
   '<div class="billing-foot"><div><small>Base estimada</small><strong>'+euro(x.amount)+'</strong><small>'+euro(x.amount*(1+vat/100))+' con IVA</small></div><div class="row-actions">'+
   (x.type==='day'?button('bill-create','Facturar este día','euro','data-id="'+esc(s.id)+'" data-date="'+esc(x.date)+'"'):button('bill-create','Facturar servicio','euro','data-id="'+esc(s.id)+'"')+(x.days.length>1?x.days.map(d=>button('bill-create','Solo '+new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'}),'calendar','data-id="'+esc(s.id)+'" data-date="'+esc(d)+'"',' small')).join(''):''))+
   action('open-service','Abrir servicio',s.id,'','chevron')+'</div></div></article>';}).join('')+'</div>':
  '<div class="panel">'+empty('Nada pendiente de facturar','')+'</div>';
 }else{
  const rows=groups[invoiceTab].slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  body=rows.length?table(['Factura','Cliente','Servicio','Fecha / vencimiento','Total','Pendiente','Estado',''],rows.map(r=>'<tr><td><strong>'+esc(r.number||'Borrador')+'</strong>'+(r.scope==='day'?'<small>Cierre parcial · '+fmt(r.serviceDate)+'</small>':'')+'</td><td>'+esc(name('clients',r.clientId))+'</td><td>'+(r.serviceId?'<button class="service-title-link" data-action="open-service" data-id="'+esc(r.serviceId)+'">'+esc(name('services',r.serviceId))+'</button>':'—')+'</td><td>'+fmt(r.date)+'<small>'+fmt(r.dueDate)+'</small></td><td>'+euro(r.total)+'</td><td>'+(r.status==='draft'?'—':euro(r.total-(r.paid||0)))+'</td><td>'+badge(invoiceOverdue(r)?'overdue':r.status)+(r.sentAt?'<small>Enviada '+stamp(r.sentAt)+'</small>':'')+'</td><td>'+rowActions(r,'invoices')+'</td></tr>')):'<div class="panel">'+empty('Sin facturas','No hay facturas en este apartado.')+'</div>';
 }
 $('#content').innerHTML='<div class="stats">'+stat('Pendiente de facturar',euro(totalPending),queue.length+' servicio(s) o día(s)','clock',true)+stat('Borradores',groups.draft.length,'Revisar y emitir','file')+stat('Por cobrar',euro(totalOpen),groups.open.length+' factura(s) emitida(s)','euro')+stat('Vencidas',overdue.length,euro(overdue.reduce((n,i)=>n+i.total-(i.paid||0),0)),'info')+'</div>'+
 '<div class="segmented">'+tabs.map(([k,l,n])=>'<button class="'+(invoiceTab===k?'selected':'')+'" data-action="invoice-tab" data-tab="'+k+'">'+l+'<b>'+n+'</b></button>').join('')+'</div>'+body;
}
function mailQuote(id){
 const r=find('quotes',id);if(!r)return;const c=find('clients',r.clientId)||{},s=data.settings||{};
 const subject='Presupuesto '+(r.number||'')+(r.serviceName?' · '+r.serviceName:'');
 const body='Hola'+(c.contact?' '+c.contact:'')+',\n\nTe enviamos el presupuesto '+(r.number||'')+(r.serviceName?' para '+r.serviceName:'')+' por un total de '+euro(r.total)+' (IVA incluido), válido hasta el '+fmt(r.dueDate)+'.\n\nQuedamos a tu disposición para cualquier ajuste.\n\nUn saludo,\n'+(s.name||'');
 window.location.href='mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 modal('Enviar presupuesto '+esc(r.number||''),'<div class="notice">Se ha abierto tu correo con el mensaje preparado'+(c.email?' para <b>'+esc(c.email)+'</b>':'. El cliente no tiene correo: añádelo en su ficha')+'. Adjunta el PDF con «Imprimir / Guardar PDF».</div><div class="form-footer">'+button('print','Imprimir / Guardar PDF','download','data-id="'+esc(r.id)+'" data-kind="quotes"','')+'<button class="btn" data-action="close">Cerrar</button></div>');
}
function mailInvoice(id){
 const r=find('invoices',id);if(!r)return;const c=find('clients',r.clientId)||{},s=data.settings||{};
 const subject='Factura '+(r.number||'')+' · '+(name('services',r.serviceId)!=='—'?name('services',r.serviceId):s.name||'');
 const body='Hola,\n\nAdjuntamos la factura '+r.number+(r.scope==='day'?' correspondiente al cierre parcial de la jornada del '+fmt(r.serviceDate):'')+' por un total de '+euro(r.total)+', con vencimiento el '+fmt(r.dueDate)+'.'+(s.iban?'\n\nPago por transferencia: '+s.iban:'')+'\n\nUn saludo,\n'+(s.name||'');
 window.location.href='mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 modal('Enviar factura '+esc(r.number),'<div class="notice">Se ha abierto tu correo con el mensaje preparado'+(c.email?' para <b>'+esc(c.email)+'</b>':'. El cliente no tiene correo: añádelo en su ficha')+'. Adjunta el PDF con «Imprimir / Guardar PDF».</div><div class="form-footer">'+button('print','Imprimir / Guardar PDF','download','data-id="'+esc(r.id)+'" data-kind="invoices"','')+button('invoice-sent','Marcar como enviada','check','data-id="'+esc(r.id)+'" data-to="'+esc(c.email||'')+'"')+'</div>');
}

/* Ficha del trabajador como página y buscador de asignación por categoría, antigüedad y disponibilidad. */
let workerFocus='',photoBust=Date.now(),pickerSlot='',pickerQuery='',pickerShowAll=false;
const normCat=v=>String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const isFixed=w=>['indefinite','fixed_discontinuous'].includes(w.contractType);
const contractLabel=w=>({eventual:'Eventual',indefinite:'Indefinido',fixed_discontinuous:'Fijo discontinuo'})[w.contractType]||'Eventual';
const hasPhoto=id=>(data.employeePhotoIds||[]).includes(id);
const workerSince=w=>w.startDate||String(w.createdAt||'').slice(0,10)||'9999-12-31';
function seniorityText(w){const from=workerSince(w);if(from.startsWith('9999'))return 'Sin fecha de alta';const m=Math.max(0,Math.floor((Date.now()-Date.parse(from+'T12:00:00'))/(30.44*864e5)));const y=Math.floor(m/12),r=m%12;return (y?y+' año'+(y>1?'s':''):'')+(y&&r?' y ':'')+(r||!y?r+' mes'+(r===1?'':'es'):'')+' · alta '+fmt(from);}
function avatar(w,size=44){return hasPhoto(w.id)?`<img class="avatar-img" style="width:${size}px;height:${size}px" src="/api/office/employee-photo?workerId=${encodeURIComponent(w.id)}&v=${esc((data.employeePhotoVers||{})[w.id]||photoBust)}" alt="Foto de ${esc(w.name)}" loading="lazy">`:`<span class="avatar-ph" style="width:${size}px;height:${size}px;font-size:${Math.round(size/2.8)}px">${esc(initials(w.name))}</span>`;}
function categoryNames(){return [...new Map(list('tariffs').filter(t=>t.active!==false).map(t=>[normCat(t.name),{name:t.name,group:t.group||'Personalizado'}])).values()];}
const DEFAULT_CATEGORIES=['HAND A','HAND B','HAND C1','HAND M','Steelhand'];
function workerCategories(w){const own=Array.isArray(w.categories)?w.categories:[];if(w.defaultCatsApplied)return own;const k=new Set(own.map(normCat));return [...own,...DEFAULT_CATEGORIES.filter(c=>!k.has(normCat(c)))];}
function hasCategory(w,category){const cats=workerCategories(w);return cats.length?cats.some(c=>normCat(c)===normCat(category)):normCat(w.specialty)===normCat(category);}
function slotHours(l){const out=[];let t=Date.parse(l.date+'T'+l.start+':00Z');const end=Date.parse((l.endDate||l.date)+'T'+l.end+':00Z');for(;t<end&&out.length<72;t+=3600000){const d=new Date(t);out.push([d.toISOString().slice(0,10),d.getUTCHours()]);}return out;}
function workerAvailability(w,l){
 if(workerSanctioned(w,l.date))return {ok:false,kind:'busy',label:'Bloqueado (sanción interna)'+(w.sanction.until?' hasta '+fmt(w.sanction.until):'')};
 if(workerVetoed(w,l.serviceId))return {ok:false,kind:'busy',label:'Vetado por este cliente'};
 const busy=list('assignments').find(a=>a.workerId===w.id&&a.status!=='rejected'&&a.orderLineId!==l.id&&(a.date+'T'+a.start)<((l.endDate||l.date)+'T'+l.end)&&((a.endDate||a.date)+'T'+a.end)>(l.date+'T'+l.start));
 if(busy)return {ok:false,kind:'busy',label:'Ocupado · '+name('services',busy.serviceId)+' '+busy.start+'–'+busy.end};
 const recs=list('availability').filter(r=>r.workerId===w.id),weekly=(data.weeklyAvailabilityRows||[]).find(x=>x.workerId===w.id)?.days||{};
 let unknown=false,source='';
 for(const [d,h] of slotHours(l)){
  const r=recs.find(x=>x.date===d);
  if(r){if(r.status==='unavailable')return {ok:false,kind:'no',label:'No disponible el '+fmt(d)};if(r.slots?.length&&!r.slots.map(Number).includes(h))return {ok:false,kind:'no',label:'Ese día solo '+hourRanges(r.slots)};source=source||'day';continue;}
  const wk=weekly[weekdayKeys[(new Date(d+'T12:00:00Z').getUTCDay()+6)%7]];
  if(wk&&Array.isArray(wk.slots)&&wk.slots.length){if(wk.slots.map(Number).includes(h)){source=source||'week';continue;}return {ok:false,kind:'no',label:'Fuera de su horario habitual ('+hourRanges(wk.slots)+')'};}
  if(wk&&!Array.isArray(wk.slots)&&wk.available){source=source||'week';continue;}
  unknown=true;
 }
 if(unknown)return isFixed(w)?{ok:true,kind:'fixed',label:'Fijo · disponible'}:{ok:false,kind:'unknown',label:'Sin disponibilidad indicada'};
 return {ok:true,kind:'yes',label:source==='day'?'Disponible ese día':'Disponible (horario habitual)'};
}
function openWorkerPage(id){
 if(!find('workers',id))return;workerFocus=id;page='worker-page';if($('#modal').open)$('#modal').close();
 if(location.hash!=='#/trabajador/'+id)history.pushState({workerId:id},'','#/trabajador/'+encodeURIComponent(id));
 renderNav();workerPageAI();window.scrollTo({top:0});
}
let wpTab='summary';
function workerPage(){
 const w=find('workers',workerFocus);if(!w){page='workers';return render();}
 const user=list('users').find(u=>u.workerId===w.id),profile=(data.employeeProfiles||[]).find(p=>p.workerId===w.id)||{},weekly=(data.weeklyAvailabilityRows||[]).find(x=>x.workerId===w.id)?.days||{};
 const shifts=list('assignments').filter(a=>a.workerId===w.id).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
 const upcoming=shifts.filter(a=>(a.endDate||a.date)>=day()&&a.status!=='rejected').reverse(),past=shifts.filter(a=>(a.endDate||a.date)<day());
 const month=day().slice(0,7),monthShifts=shifts.filter(a=>a.date.startsWith(month)&&a.status!=='rejected'),monthHours=monthShifts.reduce((n,a)=>n+Number(a.workerHours??a.hours??0),0),monthCost=monthShifts.reduce((n,a)=>n+Number(a.workerUnits??a.workerHours??a.hours??0)*Number(a.costRate||0),0);
 const cats=categoryNames(),open=new Set(workerCategories(w).map(normCat)),groups=[...new Set(cats.map(c=>c.group))];
 const line=(k,v)=>`<div class="wp-line"><span>${k}</span><strong>${esc(v||'—')}</strong></div>`;
 const days={mon:'Lunes',tue:'Martes',wed:'Miércoles',thu:'Jueves',fri:'Viernes',sat:'Sábado',sun:'Domingo'};
 const labels={nationality:'Nacionalidad',postalCode:'Código postal',city:'Ciudad',province:'Provincia',country:'País',shirtSize:'Talla',drivingLicense:'Carnet de conducir',ownVehicle:'Vehículo propio',languages:'Idiomas',skills:'Carnets y conocimientos',education:'Estudios'};
 const shiftRow=a=>`<tr><td><button class="service-title-link" data-action="open-service" data-id="${esc(a.serviceId)}">${esc(name('services',a.serviceId))}</button></td><td>${fmt(a.date)}<small>${a.start}–${a.end}</small></td><td>${esc(a.role||'—')}</td><td>${badge(a.status)}</td><td>${a.checkIn?stamp(a.checkIn)+'<small>'+stamp(a.checkOut)+'</small>':'—'}</td><td>${Number(a.workerHours??a.hours??0).toLocaleString('es-ES')} h</td></tr>`;
 $('#page-title').textContent=w.name;$('#breadcrumb').textContent='Trabajadores / '+w.name;$('#section-label').textContent='FICHA DEL TRABAJADOR';$('#page-description').textContent=seniorityText(w);
 $('#page-actions').innerHTML=button('worker-back','Volver a trabajadores','left','','');
 $('#content').innerHTML=`<section class="wp-hero panel"><button class="wp-photo" data-action="worker-photo" data-id="${esc(w.id)}" title="Cambiar foto">${avatar(w,112)}<span>${hasPhoto(w.id)?'Cambiar foto':'Subir foto'}</span></button>
 <div class="wp-hero-main"><span class="eyebrow">${esc((w.specialty||'Sin especialidad').toUpperCase())}</span><h2>${esc(w.name)}</h2><div class="wp-badges"><label class="wp-contract ${isFixed(w)?'fixed':''}" title="Tipo de contrato"><span>Contrato</span><select data-contract="${esc(w.id)}" aria-label="Tipo de contrato">${[['eventual','Eventual'],['indefinite','Indefinido'],['fixed_discontinuous','Fijo discontinuo']].map(([k,l])=>`<option value="${k}" ${(w.contractType||'eventual')===k?'selected':''}>${l}</option>`).join('')}</select></label>${badge(w.active===false?'unavailable':'available')}<span class="badge issued">${user?.active?'Acceso activo · '+esc(user.username):'Sin acceso al área de empleado'}</span></div>
 <p class="muted">${esc(seniorityText(w))}</p><div class="wp-contact">${w.phone?`<a href="tel:${esc(w.phone.replace(/[^+\d]/g,''))}">${icon('info')}${esc(w.phone)}</a>`:''}${w.email?`<a href="mailto:${esc(w.email)}">${icon('message')}${esc(w.email)}</a>`:''}</div></div>
 <div class="wp-hero-stats"><div><strong>${upcoming.length}</strong><small>Próximos turnos</small></div><div><strong>${monthHours.toLocaleString('es-ES')} h</strong><small>Este mes</small></div><div><strong>${euro(monthCost)}</strong><small>Coste bruto del mes</small></div><div><strong>${past.length}</strong><small>Turnos realizados</small></div>${(()=>{const as=data.assignments.filter(x=>x.workerId===w.id&&!x.archived),ns=as.filter(x=>x.noShow).length,al=(data.staffAlerts||[]).filter(x=>x.workerId===w.id),un=al.filter(x=>x.status==='unjustified').length,ju=al.filter(x=>!['unjustified','declined','cancelled','open'].includes(x.status)).length;return `<div class="${ns+un?'wp-bad':''}"><strong>${ns+un}</strong><small>No presentados${un?` (${un} bajas sin justificar)`:''}</small></div><div><strong>${ju}</strong><small>Bajas avisadas</small></div>${(()=>{const rj=as.filter(x=>x.status==='rejected'&&x.rejectedWhileAvailable),sin=rj.filter(x=>!x.rejectProofId).length;return `<div class="${sin?'wp-bad':''}"><strong>${rj.length}</strong><small>Servicios rechazados${rj.length?` (${sin} sin justificante)`:''}</small></div>`;})()}`;})()}</div>
 <div class="wp-hero-actions">${button('worker-user','Acceso del empleado','shield',`data-id="${esc(w.id)}"`,'')}${button('worker-document','Subir documento','upload',`data-id="${esc(w.id)}"`,'')}${button('archive','Archivar','trash',`data-kind="workers" data-id="${esc(w.id)}"`,'danger')}</div></section>${scoreList(w)}${rejectedList(w)}`;
 const WP_TABS=[['summary','Resumen'],['ficha','Ficha'],['data','Datos'],['categories','Categorías · '+open.size],['availability','Disponibilidad'],['control','Valoración y control'],['contracts','Contratos'],['shifts','Turnos'],['documents','Documentos']];
 if(!WP_TABS.some(t=>t[0]===wpTab))wpTab='summary';
 const catHTML=`<section class="panel pad wp-catpanel"><div class="wp-section-head"><div><h3>Categorías abiertas</h3><p class="footnote">Solo aparecerá en el buscador de turnos y en las ofertas de las categorías que tenga abiertas.${open.size?'':' Sin configurar: de momento se usa su especialidad ('+esc(w.specialty||'—')+').'}</p></div><strong class="wp-cat-total">${open.size} de ${cats.length}</strong></div>
  <div class="wp-cat-cards">${groups.map(g=>{const gc=cats.filter(c=>c.group===g).sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true})),on=gc.filter(c=>open.has(normCat(c.name))).length;return `<div class="wp-cat-card"><header><b>${esc(g)}</b><small>${on}/${gc.length}</small><span class="wp-cat-bulk"><button data-action="worker-cat-group" data-id="${esc(w.id)}" data-group="${esc(g)}" data-mode="on">Todas</button><button data-action="worker-cat-group" data-id="${esc(w.id)}" data-group="${esc(g)}" data-mode="off">Ninguna</button></span></header><div class="wp-cat-list">${gc.map(c=>{const is=open.has(normCat(c.name));return `<button class="wp-cat-item ${is?'on':''}" data-action="worker-category" data-id="${esc(w.id)}" data-cat="${esc(c.name)}" aria-pressed="${is}"><span class="wp-switch"></span><span class="wp-cat-name">${esc(c.name)}</span></button>`;}).join('')}</div></div>`;}).join('')}</div></section>`;
 const sections={ficha:workerFichaHTML(w,profile),data:`${workerEditing===w.id?workerDataForm(w):`<section class="panel pad"><div class="wp-section-head"><h3>Datos personales y laborales</h3>${button('wp-edit','Editar datos','edit',`data-id="${esc(w.id)}"`,' small')}</div>${line('DNI / NIE',w.taxId)}${line('Móvil',w.phone)}${line('Correo',w.email)}${line('Dirección',w.address)}${line('IBAN',w.iban?w.iban.replace(/^(.{4}).*(.{4})$/,'$1 •••• $2'):'')}${line('Contacto de emergencia',w.emergency)}${line('Contrato',contractLabel(w))}${line('Fecha de alta',w.startDate?fmt(w.startDate):'')}${line('Fin de contrato',w.endDate?fmt(w.endDate):'')}${line('Coste por hora',euro(w.costRate))}${Object.entries(labels).filter(([k])=>profile[k]&&String(profile[k]).length).map(([k,l])=>line(l,Array.isArray(profile[k])?profile[k].join(', '):profile[k])).join('')}</section>`}`,availability:` <section class="panel pad"><h3>Disponibilidad habitual</h3>${weekGridHTML(weekly,`data-x="${esc(w.id)}" data-cell`)}
 <h3 style="margin-top:18px">Próximos días indicados</h3>${list('availability').filter(r=>r.workerId===w.id&&r.date>=day()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10).map(r=>line(fmt(r.date),r.status==='unavailable'?'No disponible':r.slots?.length?hourRanges(r.slots):'Disponible')).join('')||'<p class="footnote">Sin días indicados.</p>'}</section>`,control:workerControlSection(w),contracts:contractsSection(w),shifts:` <section class="panel pad"><h3>Próximos turnos</h3>${upcoming.length?table(['Servicio','Fecha','Categoría','Estado','Fichajes','Horas'],upcoming.map(shiftRow)):'<p class="footnote">Sin turnos próximos.</p>'}</section>
 <section class="panel pad"><h3>Historial de turnos</h3>${past.length?table(['Servicio','Fecha','Categoría','Estado','Fichajes','Horas'],past.slice(0,50).map(shiftRow)):'<p class="footnote">Todavía no tiene turnos realizados.</p>'}</section>`,documents:` <section class="panel pad"><div class="wp-section-head"><h3>Documentación</h3>${button('worker-document','Subir documento','upload',`data-id="${esc(w.id)}"`,' small')}</div>${list('documents').filter(d=>d.workerId===w.id&&d.type!=='contract').map(d=>`<div class="list-item"><div class="grow"><p>${esc(d.name)}</p><small>${esc(d.type||'')} · ${fmt(d.createdAt)}${d.expires?' · caduca '+fmt(d.expires):''}${d.source==='employee'?' · subido por el trabajador':''}</small></div><a class="icon-btn" href="/api/office/document?id=${encodeURIComponent(d.id)}" aria-label="Descargar">${icon('download')}</a></div>`).join('')||'<p class="footnote">Sin documentos vinculados.</p>'}</section>`,categories:catHTML};
 sections.summary=`<section class="panel pad"><h3>Próximos turnos</h3>${upcoming.length?table(['Servicio','Fecha','Categoría','Estado','Fichajes','Horas'],upcoming.slice(0,8).map(shiftRow)):'<p class="footnote">Sin turnos próximos.</p>'}</section><div class="wp-summary-grid"><section class="panel pad"><h3>Categorías abiertas</h3><div class="wp-cat-mini">${cats.filter(c=>open.has(normCat(c.name))).map(c=>`<span>${esc(c.name)}</span>`).join('')||'<p class="footnote">Ninguna.</p>'}</div><button class="btn small" data-action="wp-tab" data-id="categories">Gestionar categorías</button></section></div>`;
 $('#content').innerHTML+=`<div class="wp-tabs" role="tablist">${WP_TABS.map(([k,l])=>`<button role="tab" class="${wpTab===k?'on':''}" data-action="wp-tab" data-id="${k}" aria-selected="${wpTab===k}">${esc(l)}</button>`).join('')}</div><div class="wp-tabpanel">${sections[wpTab]}</div>`;
 bindWorkerDataForm(w);
}
function workerPhotoUpload(id){
 const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg';
 input.onchange=async()=>{const f=input.files[0];if(!f)return;if(f.size>1024*1024)return toast('La foto debe ocupar menos de 1 MB.',true);
  try{/* v146 · la foto se reduce a 480 px antes de subirla (las del móvil pesan varios MB). */const content=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),img=new Image();img.onload=()=>{const k=Math.min(1,480/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.86).split(',')[1]);};img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('No se pudo leer la foto.'));};img.src=u;});await api('employee-photo-upload',{workerId:id,mime:'image/jpeg',content});photoBust=Date.now();await load();toast('Foto actualizada');}catch(e){toast(e.message,true);}};
 input.click();
}
async function toggleWorkerCategoryGroup(id,group,on){
 const w=find('workers',id);if(!w||busy)return;const gc=categoryNames().filter(c=>c.group===group).map(c=>c.name),cats=workerCategories(w),keys=new Set(gc.map(normCat));
 const next=on?[...cats.filter(c=>!keys.has(normCat(c))),...gc]:cats.filter(c=>!keys.has(normCat(c)));
 busy=true;try{await api('save',{kind:'workers',record:{...w,categories:next,createAccess:false}});await load();toast((on?'Abiertas todas las de ':'Cerradas todas las de ')+group);}catch(e){toast(e.message,true);}finally{busy=false;}
}
async function toggleWorkerCategory(id,cat){
 const w=find('workers',id);if(!w||busy)return;const cats=workerCategories(w),has=cats.some(c=>normCat(c)===normCat(cat));
 const next=has?cats.filter(c=>normCat(c)!==normCat(cat)):[...cats,cat];
 busy=true;try{await api('save',{kind:'workers',record:{...w,categories:next,createAccess:false}});await load();const need=!has&&(data.courses||[]).filter(c=>!c.archived&&(c.categories||[]).some(k=>normCat(k)===normCat(cat))&&!courseRes(c.id,w.id)?.passedAt);toast(has?'Categoría cerrada: '+cat:need&&need.length?'Categoría abierta: '+cat+' · tiene que hacer «'+need.map(c=>c.name).join('», «')+'» (se le ha asignado)':'Categoría abierta: '+cat);}catch(e){toast(e.message,true);}finally{busy=false;}
}
const isRunnerCat=n=>/runner|driver|conductor|chofer|ch[oó]fer/i.test(String(n||''));
let pickerVehicle='';
function vehicleChoiceHTML(name,l,current,excludeAssignment=''){
 const from=Date.parse(l.date+'T'+l.start+':00Z'),to=Date.parse((l.endDate||l.date)+'T'+l.end+':00Z');
 const busyBy=v=>(data.vehicleBookings||[]).find(b=>b.vehicleId===v.id&&b.assignmentId!==excludeAssignment&&from<Date.parse(b.endDate+'T'+b.end+':00Z')&&to>Date.parse(b.date+'T'+b.start+':00Z'));
 const vs=(data.vehicles||[]).slice().sort((a,b)=>a.name.localeCompare(b.name));
 return `<label class="veh-pick">Vehículo del runner<select name="${name}" id="${name}" required><option value="" ${!current?'selected':''} disabled>Elige el vehículo…</option>${vs.map(v=>{const bb=busyBy(v);return `<option value="${esc(v.id)}" ${current===v.id?'selected':''} ${bb?'disabled':''}>${esc(v.name)}${v.plate?' · '+esc(v.plate):''}${bb?' — ocupada '+esc(bb.start+'–'+bb.end+(bb.driver?' ('+bb.driver+')':'')):' — libre'}</option>`;}).join('')}<option value="external" ${current==='external'?'selected':''}>Otro · vehículo externo (no de la empresa)</option></select><small>Obligatorio para runners. «Runner sin vehículo» significa sin vehículo propio: se le asigna una furgoneta de la empresa (queda reservada a su nombre) u otro externo.</small></label>`;
}
/* v230 · NOVA IA en la asignación manual: avisa si la persona no encaja y propone compañeros que funcionan bien.
   Usa lo que ya hay en NOVA: notas de coordinadores, no presentados, bajas, incidencias, historial con el cliente y con el equipo ya asignado. */
const FIT_W={ratingUniformidad:.2,ratingPuntualidad:.2,ratingActitud:.6};
function fitGrade(a){let s=0,t=0;for(const [k,w] of Object.entries(FIT_W)){const v=Number(a?.[k]||0);if(v>0&&v<=5){s+=v*w;t+=w;}}if(t)return s/t;const r=Number(a?.rating||0);return r>0&&r<=5?r:null;}
let fitIdxCache=null;
function fitIdx(){if(fitIdxCache&&fitIdxCache.d===data)return fitIdxCache;const byW=new Map(),bySD=new Map(),t=day();
 for(const a of list('assignments')){if(a.archived||a.status==='rejected'||!a.workerId)continue;const k=a.serviceId+'|'+a.date;if(!bySD.has(k))bySD.set(k,new Set());bySD.get(k).add(a.workerId);if(a.date<t){if(!byW.has(a.workerId))byW.set(a.workerId,[]);byW.get(a.workerId).push(a);}}
 return fitIdxCache={d:data,byW,bySD};}
function fitShared(wid,oid){const I=fitIdx();return (I.byW.get(wid)||[]).filter(a=>I.bySD.get(a.serviceId+'|'+a.date)?.has(oid)).length;}
function fitMates(l){const sv=l.serviceId;return list('assignments').filter(a=>a.serviceId===sv&&!a.archived&&a.status!=='rejected'&&a.workerId&&a.date<=(l.endDate||l.date)&&(a.endDate||a.date)>=l.date).map(a=>a.workerId);}
function assignFit(w,l){
 const out={bad:[],warn:[],good:[]},since=new Date(Date.now()-180*864e5).toLocaleDateString('en-CA'),recent=new Date(Date.now()-120*864e5).toISOString();
 const svc=find('services',l.serviceId)||{},clientId=svc.clientId,clientName=clientId?name('clients',clientId):'';
 const mine=fitIdx().byW.get(w.id)||[];
 const sc=(data.workerScores||{})[w.id];
 if(sc&&sc.rated>=3&&sc.avg<5)out.bad.push(`Nota media baja de los coordinadores: ${sc.avg.toLocaleString('es-ES')}/10 en ${sc.rated} turnos.`);
 else if(sc&&sc.rated>=3&&sc.avg>=8)out.good.push(`Muy buena nota media: ${sc.avg.toLocaleString('es-ES')}/10.`);
 if(sc&&sc.fails>=2)out.warn.push(`${sc.fails} turnos con nota suspendida.`);
 const ns=mine.filter(a=>a.noShow&&a.date>=since).length;if(ns)(ns>=2?out.bad:out.warn).push(`${ns} no presentado${ns>1?'s':''} en los últimos 6 meses.`);
 const al=(data.staffAlerts||[]).filter(x=>x.workerId===w.id&&(x.createdAt||'')>=recent),un=al.filter(x=>x.status==='unjustified').length;if(un)(un>=2?out.bad:out.warn).push(`${un} baja${un>1?'s':''} injustificada${un>1?'s':''} reciente${un>1?'s':''}.`);
 else if(al.length>=3)out.warn.push(`${al.length} bajas en los últimos 4 meses.`);
 const inc=(data.incidents||[]).filter(i=>!i.archived&&i.workerId===w.id&&(i.createdAt||'')>=recent&&(i.severity==='high'||i.ai?.important||i.ai?.toOffice));if(inc.length)out.warn.push(`Incidencia${inc.length>1?'s':''} importante${inc.length>1?'s':''} reciente${inc.length>1?'s':''}: ${inc.slice(0,2).map(i=>i.ai?.summary||i.text||i.type||'').map(t=>String(t).slice(0,80)).join(' · ')}.`);
 if(clientId){const withC=mine.filter(a=>(find('services',a.serviceId)||{}).clientId===clientId),gs=withC.map(fitGrade).filter(g=>g!=null),avg=gs.length?gs.reduce((x,y)=>x+y,0)/gs.length:null,nsC=withC.filter(a=>a.noShow).length;
  const incC=(data.incidents||[]).filter(i=>!i.archived&&i.workerId===w.id&&withC.some(a=>a.serviceId===i.serviceId));
  if(nsC||incC.length||(avg!=null&&avg<2.5))out.bad.push(`Con ${clientName||'este cliente'} no fue bien antes${nsC?` (${nsC} no presentado${nsC>1?'s':''})`:''}${incC.length?` (${incC.length} incidencia${incC.length>1?'s':''})`:''}${avg!=null&&avg<2.5?` (nota ${Math.round(avg*20)/10}/10)`:''}.`);
  else if(withC.length)out.good.push(`Ya ha trabajado ${withC.length} ${withC.length>1?'veces':'vez'} con ${clientName||'este cliente'}${avg!=null?` (nota ${Math.round(avg*20)/10}/10)`:''}.`);
  else out.warn.push(`Nunca ha trabajado con ${clientName||'este cliente'}.`);}
 const team=fitMates(l).filter(x=>x!==w.id);
 if(team.length){const shared=team.map(id=>({id,n:fitShared(w.id,id)})).filter(x=>x.n);
  const clash=(data.incidents||[]).filter(i=>!i.archived&&i.scope==='colleagues'&&((i.reporterWorkerId===w.id&&team.some(id=>normCat(find('workers',id)?.name||'').includes(normCat(i.colleague||'-')||'#')))||(team.includes(i.reporterWorkerId)&&normCat(w.name).includes(normCat(i.colleague||'-')||'#'))));
  if(clash.length)out.bad.push(`Tuvo un problema con un compañero que ya está en este turno (${clash.map(i=>esc(find('workers',i.reporterWorkerId)?.name||i.colleague||'')).join(', ')}).`);
  if(shared.length)out.good.push(`Ya ha coincidido con ${shared.length} del equipo: ${shared.slice(0,3).map(x=>(find('workers',x.id)?.name||'').split(' ')[0]+' ('+x.n+')').join(', ')}.`);}
 /* v232 · más variables: descanso, horas de la semana, puntualidad, documentos, formación, carnet, objetivo/límite del mes, experiencia, cercanía */
 out.info=out.info||[];
 const cat=find('tariffs',l.categoryId)?.name||l.role||'',ms=d=>Date.parse(d+'T00:00:00Z');
 const toMs=(d,t)=>Date.parse(d+'T'+(t||'00:00')+':00Z'),lS=toMs(l.date,l.start),lE=(()=>{let e=toMs(l.endDate||l.date,l.end);if(e<=lS)e+=864e5;return e;})();
 const all=list('assignments').filter(a=>a.workerId===w.id&&!a.archived&&a.status!=='rejected'&&a.orderLineId!==l.id);
 const span=a=>{const s0=toMs(a.date,a.start);let e0=toMs(a.endDate||a.date,a.end);if(e0<=s0)e0+=864e5;return [s0,e0];};
 const rest=all.map(span).filter(([s0,e0])=>e0<=lS?lS-e0<12*36e5:s0>=lE?s0-lE<12*36e5:false);
 if(rest.length)out.info.push('Menos de 12 h de descanso con otro turno suyo.');
 const wk=(()=>{const d=new Date(l.date+'T12:00:00Z'),dow=(d.getUTCDay()+6)%7,st=ms(l.date)-dow*864e5,en=st+7*864e5;return all.filter(a=>ms(a.date)>=st&&ms(a.date)<en).reduce((n,a)=>{const [s0,e0]=span(a);return n+(e0-s0)/36e5-Number(a.pause||0);},0)+(lE-lS)/36e5-Number(l.pause||0);})();
 if(wk>48)out.warn.push(`Esa semana sumaría ${Math.round(wk)} h.`);
 const punt=mine.map(a=>Number(a.ratingPuntualidad||0)).filter(v=>v>0);if(punt.length>=3&&punt.reduce((x,y)=>x+y,0)/punt.length<3)out.warn.push('Puntualidad baja según los coordinadores.');
 const late=(data.incidents||[]).filter(i=>!i.archived&&i.workerId===w.id&&i.type==='delay'&&(i.createdAt||'')>=recent).length;if(late>=2)out.warn.push(`${late} retrasos en los últimos 4 meses.`);
 const att=mine.map(a=>Number(a.ratingActitud||0)).filter(v=>v>0);if(att.length>=3&&att.reduce((x,y)=>x+y,0)/att.length>=4.5)out.good.push('Muy buena actitud según los coordinadores.');
 const expd=list('documents').filter(d=>d.workerId===w.id&&!d.archived&&d.expires&&d.expires<l.date);if(expd.length)out.warn.push(`Documento caducado para esa fecha: ${expd.slice(0,2).map(d=>d.name).join(', ')}.`);
 const needC=(data.courses||[]).filter(c=>!c.archived&&(c.categories||[]).some(k=>normCat(k)===normCat(cat))&&!courseRes(c.id,w.id)?.passedAt);if(needC.length)out.warn.push(`Formación de la categoría sin completar: ${needC.slice(0,2).map(c=>c.name).join(', ')}.`);
 const prof=(data.employeeProfiles||[]).find(p=>p.workerId===w.id)||{};
 if(isRunnerCat(cat)&&prof.drivingLicense!=null&&!/s[ií]|yes|b|true/i.test(String(prof.drivingLicense)))out.bad.push('Puesto de runner y no consta carnet de conducir.');
 try{const p=monthMoney(w);if(w.contractType==='indefinite'&&p.gap>0)out.good.push('Fijo por debajo de su objetivo del mes: conviene darle turnos.');else if(w.contractType!=='indefinite'&&p.target&&p.projected>p.target)out.info.push('Supera el límite orientativo del mes.');else if(w.contractType!=='indefinite'&&p.target&&p.projected>=p.target*.85)out.info.push('Cerca del límite orientativo del mes.');}catch{}
 if(mine.length<3&&/coord|crew head|jefe|responsable/i.test(cat))out.warn.push(`Poca experiencia para ${cat} (${mine.length} turno${mine.length===1?'':'s'}).`);else if(mine.length<3)out.info.push('Es nuevo: pocos turnos hechos.');
 const city=String(prof.city||'').trim();if(city&&normCat([svc.venue,(find('servicePlaces',svc.placeId)||{}).address].join(' ')).includes(normCat(city)))out.info.push(`Vive en ${city}, cerca del recinto.`);
 const level=out.bad.length?'bad':out.warn.length>=2?'warn':'ok';
 return {...out,level};
}
function fitSuggest(l,limit=3){
 const category=find('tariffs',l.categoryId)?.name||l.role||'',team=fitMates(l),svc=find('services',l.serviceId)||{};
 const cand=list('workers').filter(w=>w.active!==false&&!team.includes(w.id)&&hasCategory(w,category)&&workerAvailability(w,l).ok);
 const scored=cand.map(w=>{const f=assignFit(w,l);if(f.level==='bad')return null;const sc=(data.workerScores||{})[w.id];
  const mine=fitIdx().byW.get(w.id)||[];
  const withTeam=team.reduce((n,id)=>n+fitShared(w.id,id),0);
  const withClient=svc.clientId?mine.filter(a=>(find('services',a.serviceId)||{}).clientId===svc.clientId).length:0;
  const fixedBoost=f.good.some(t=>t.startsWith('Fijo por debajo'))?1.5:0,near=(f.info||[]).some(t=>/límite/.test(t))?.8:0;
  const pts=(sc&&sc.rated?sc.avg:6)+Math.min(withTeam,6)*.6+Math.min(withClient,5)*.5+fixedBoost-near-f.warn.length*1.2;
  return {w,f,pts};}).filter(Boolean).sort((a,b)=>b.pts-a.pts).slice(0,limit);
 return scored;
}
function fitBlock(l){const sg=fitSuggest(l);if(!sg.length)return '';
 return `<div class="fit-suggest"><div class="fit-h"><b>Sugeridos por NOVA IA</b><small>Buena nota, conocen al cliente o ya han trabajado bien con el equipo</small></div>${sg.map(({w,f})=>`<div class="fit-row">${avatar(w,38)}<div class="grow"><strong>${esc(w.name)}</strong><small>${esc((f.good[0]||'Disponible y con la categoría.').replace(/\.$/,''))}</small></div>${button('picker-assign','Asignar','check',`data-id="${esc(w.id)}"`,'small')}</div>`).join('')}</div>`;}
function fitConfirm(w,l){return new Promise(res=>{const f=assignFit(w,l);if(f.level==='ok'){res(true);return;}
 const d=document.createElement('dialog');d.className='fit-dialog';
 d.innerHTML=`<div class="fit-card ${f.level}"><span class="fit-tag">NOVA IA · revisa esta asignación</span><h3>${esc(w.name)} ${f.level==='bad'?'puede no encajar en este turno':'tiene algún punto a revisar'}</h3><ul>${[...f.bad,...f.warn].map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${f.good.length?`<p class="fit-good">${f.good.map(esc).join(' ')}</p>`:''}${(f.info||[]).length?`<p class="fit-info">${f.info.map(esc).join(' ')}</p>`:''}${(()=>{const sg=fitSuggest(l,2).filter(x=>x.w.id!==w.id);return sg.length?`<p class="fit-alt">Encajan mejor: ${sg.map(x=>`<b>${esc(x.w.name)}</b>`).join(', ')}.</p>`:'';})()}<div class="fit-act"><button type="button" class="btn" data-fit="no">Elegir a otra persona</button><button type="button" class="btn primary" data-fit="yes">Asignar igualmente</button></div></div>`;
 document.body.appendChild(d);d.addEventListener('click',e=>{const b=e.target.closest('[data-fit]');if(!b)return;d.close();d.remove();res(b.dataset.fit==='yes');});d.addEventListener('cancel',()=>{d.remove();res(false);});d.showModal();});}
function assignPicker(slotId){
 const l=find('orderLines',slotId);if(!l)return;pickerSlot=slotId;
 const category=find('tariffs',l.categoryId)?.name||l.role||'';
 const all=list('workers').filter(w=>w.active!==false);
 const eligible=all.filter(w=>hasCategory(w,category));
 const q=normCat(pickerQuery);
 const rows=eligible.filter(w=>!q||normCat([w.name,w.specialty,w.phone].join(' ')).includes(q)).map(w=>({w,av:workerAvailability(w,l)})).filter(x=>pickerShowAll||x.av.ok).sort((a,b)=>Number(b.av.ok)-Number(a.av.ok)||workerSince(a.w).localeCompare(workerSince(b.w))||a.w.name.localeCompare(b.w.name));
 const available=eligible.filter(w=>workerAvailability(w,l).ok).length,unconfigured=all.filter(w=>!workerCategories(w).length).length;
 const runner=isRunnerCat(category);
 const html=`${offerBlock(slotId)}${runner?`<div class="picker-vehicle">${vehicleChoiceHTML('picker-veh',l,pickerVehicle)}</div>`:''}<div class="picker-slot"><div><span class="eyebrow">${esc(category||'Puesto')}</span><strong>${esc(name('services',l.serviceId))}</strong><small>${fmt(l.date)} · ${l.start}–${l.end}${l.serviceType?' · '+esc(l.serviceType):''}${l.team?' · '+esc(l.team):''}</small></div><div class="picker-count"><b>${available}</b><small>disponibles de ${eligible.length} con la categoría</small></div></div>
 <div class="picker-tools"><div class="searchbox">${icon('search')}<input id="picker-search" placeholder="Buscar trabajador…" value="${esc(pickerQuery)}" autocomplete="off"></div>${button('picker-external','Asignar externo','plus',`data-id="${esc(l.id)}"`,'small')}<label class="checkbox-label"><input type="checkbox" id="picker-all" ${pickerShowAll?'checked':''}>Ver también no disponibles</label></div>
 ${pickerQuery?'':fitBlock(l)}<div class="picker-list">${rows.map(({w,av})=>`<div class="picker-row ${av.ok?'':'off'}">${avatar(w,46)}<div class="grow"><strong>${esc(w.name)}</strong><small>${esc(w.specialty||'—')} · ${contractLabel(w)} · ${esc(seniorityText(w).split(' · ')[0])} de antigüedad</small><span class="av-tag ${av.kind}">${esc(av.label)}</span>${w.internalNotes?`<span class="pk-note">📝 ${esc(w.internalNotes.slice(0,180))}</span>`:''}</div><div class="row-actions"><button class="icon-btn" data-action="picker-profile" data-id="${esc(w.id)}" title="Ver ficha" aria-label="Ver ficha de ${esc(w.name)}">${icon('eye')}</button>${av.kind==='busy'?'':button('picker-assign','Asignar','check',`data-id="${esc(w.id)}"`,av.ok?'primary small':' small')}</div></div>`).join('')||`<div class="empty"><h3>Nadie disponible</h3><p>Ningún trabajador con la categoría ${esc(category)} abierta tiene disponibilidad en este tramo.${pickerShowAll?'':' Marca «Ver también no disponibles» para ver al resto.'}</p></div>`}</div>
 ${unconfigured?`<p class="footnote">${unconfigured} trabajador(es) aún no tienen categorías abiertas; para ellos se usa su especialidad. Ábrelas desde su ficha.</p>`:''}<p class="footnote">Orden: disponibles primero y por antigüedad (fecha de alta). Los trabajadores fijos se consideran disponibles salvo que hayan indicado lo contrario.</p>
 <div class="form-footer">${offersFor(slotId).some(o=>o.status==='open')?'':button('offer-slot','Ofrecer a un grupo','message',`data-id="${esc(l.id)}"`,'')}${button('picker-advanced','Asignación avanzada','edit',`data-id="${esc(l.id)}"`,'')}<button class="btn" data-action="close">Cerrar</button></div>`;
 modal('Asignar trabajador',html);$('#modal').classList.add('wide-modal');
 const s=$('#picker-search');s.oninput=()=>{pickerQuery=s.value;const p=s.selectionStart;assignPicker(slotId);const n=$('#picker-search');n.focus();n.setSelectionRange(p,p);};
 $('#picker-all').onchange=e=>{pickerShowAll=e.target.checked;assignPicker(slotId);};
 const pv=$('#picker-veh');if(pv)pv.onchange=()=>{pickerVehicle=pv.value;};
}
/* v153 · «Proponer equipo»: NOVA propone (no asigna) gente para los huecos libres de un bloque, por categoría.
   Fijos primero salvo nota media suspendida; el resto mezclado: ~30 % buenos, ~50 % medios, ~20 % nuevos;
   reparte trabajo (quien ya lleva muchos turnos esos días baja); los de nota baja solo si no hay nadie más. */
let proposeSeed=1;
const FIXED_CT=new Set(['indefinite','fixed_discontinuous']);
function rng(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)%10000)/10000;};}
/* v156 · Objetivo mensual de los fijos indefinidos (por defecto 1.400 € brutos). «Debería llevar» = objetivo × día / días del mes.
   Hecho = turnos ya trabajados del mes; Previsto = turnos asignados del resto del mes. */
const monthTarget=()=>Number(data.fixedMonthlyTarget??1400);
function fixedProgress(w,refDate){
 const ref=refDate||new Date().toLocaleDateString('en-CA'),ym=ref.slice(0,7),[y,m]=ym.split('-').map(Number),days=new Date(Date.UTC(y,m,0)).getUTCDate(),day=Number(ref.slice(8,10));
 const today=new Date().toLocaleDateString('en-CA');
 const mine=list('assignments').filter(a=>a.workerId===w.id&&a.status!=='rejected'&&!a.noShow&&(a.date||'').startsWith(ym));
 /* v157 · «Realizado» = bruto de líneas realizadas por Gestoría (o servicio liquidado); «Asignado» = el resto de turnos del mes sin certificar. */
 const svcOk=new Set(list('services').filter(x=>x.settlementStatus==='confirmed').map(x=>x.id));
 let done=0,planned=0,hours=0,toRef=0;
 for(const a of mine){const r=liqRow(a),cert=Boolean(a.certifiedAt)||svcOk.has(a.serviceId);if(cert){done+=r.cost;hours+=r.wh;}else planned+=r.cost;if(a.date<ref)toRef+=r.cost;}
 const target=monthTarget(),pace=target*day/days,rate=Number(w.costRate)||Number(mine.at(-1)?.costRate)||9.3;
 const r2=x=>Math.round(x*100)/100,gapRef=r2(target*day/days-toRef),left=Math.max(0,target-done-planned);
 const todayDay=ym===today.slice(0,7)?Number(today.slice(8,10)):day,paceToday=target*todayDay/days;
 const status=done>=target?'ok':done>=paceToday?'good':done+planned>=paceToday?'plan':'bad',projected=r2(done+planned);
 return {target,projected,pace:r2(paceToday),done:r2(done),planned:r2(planned),hours:r2(hours),gap:r2(paceToday-done),gapRef,left:r2(left),hoursLeft:Math.ceil(left/rate),status,days,day:todayDay};
}
/* v156 · Propuesta equilibrada: ~40 % fijos (primero los indefinidos que van por detrás de su objetivo), ~20 % experimentados top,
   ~25 % medios, ~15 % nuevos. Trabajar mucho no penaliza salvo carga muy alta (más de 4 turnos en ±7 días). */
function proposeFor(lines,taken,seed){
 const l=lines[0],cat=find('tariffs',l.categoryId)?.name||l.role||'',n=lines.length,r=rng(seed+n*7);
 const d0=Date.parse(l.date+'T12:00:00Z'),win=7*864e5;
 /* v154 · pequeño bonus: haber trabajado antes con este cliente suma hasta +1 sobre la nota de 0 a 10 (no es requisito). */
 const clientId=find('services',l.serviceId)?.clientId,svcClient=new Map(list('services').map(x=>[x.id,x.clientId]));
 const withClient=w=>clientId?list('assignments').filter(a=>a.workerId===w.id&&a.status!=='rejected'&&!a.noShow&&!a.archived&&a.date<l.date&&svcClient.get(a.serviceId)===clientId).length:0;
 const load=w=>list('assignments').filter(a=>a.workerId===w.id&&a.status!=='rejected'&&!a.archived&&Math.abs(Date.parse(a.date+'T12:00:00Z')-d0)<=win).length;
 const pool=list('workers').filter(w=>w.active!==false&&!w.external&&!w.archived&&!taken.has(w.id)&&hasCategory(w,cat)&&workerAvailability(w,l).ok)
  .map(w=>{const sc=scoreOf(w.id),cl=withClient(w),ind=w.contractType==='indefinite',pr=fixedProgress(w,l.date);
   /* v162 · eventuales/discontinuos cerca o por encima del límite mensual: solo se marca, no resta en la propuesta. */
   const shiftCost=(slotHours(l).length||Number(l.hours)||0)*(Number(w.costRate)||9.3),after=pr.projected+shiftCost;
   return {w,rk:r(),sc,load:load(w),cl,bonus:Math.min(cl,5)*0.2,capNote:ind?'':(after>pr.target?'over':after>=pr.target*.85?'near':''),fixed:FIXED_CT.has(w.contractType),ind,pr:ind?pr:null,mo:pr,behind:ind?Math.max(0,pr.gapRef):0,newbie:sc.rated<3,fail:sc.rated>=3&&sc.avg<6};});
 /* v234 · sin sesgo por orden alfabético: el desempate es aleatorio y fijo para cada propuesta */
 pool.sort((a,b)=>a.rk-b.rk);
 const pick=[],used=new Set(),take=(arr,k,tag)=>{for(const x of arr){if(pick.length>=n||k<=0)break;if(used.has(x.w.id))continue;used.add(x.w.id);pick.push({...x,tag});k--;}};
 const jitter=x=>x.sc.avg+x.bonus-Math.max(0,x.load-4)*0.15+x.rk*1.6;
 const qFix=Math.round(n*.4),qTop=Math.round(n*.2),qNew=n>=4?Math.max(1,Math.round(n*.15)):(n===3?1:0);
 // Fijos: primero indefinidos por detrás del objetivo (más atrasado primero), después el resto de fijos por nota.
 const fixedOk=pool.filter(x=>x.fixed&&!x.fail),behind=fixedOk.filter(x=>x.behind>0).sort((a,b)=>b.behind-a.behind||a.rk-b.rk),others=fixedOk.filter(x=>!(x.behind>0)).sort((a,b)=>jitter(b)-jitter(a));
 take([...behind,...others],qFix,'Fijo');
 const exp=pool.filter(x=>!x.fixed&&!x.newbie&&!x.fail).sort((a,b)=>b.sc.avg-a.sc.avg||a.rk-b.rk),cut=Math.max(1,Math.ceil(exp.length/3));
 const top=exp.slice(0,cut).sort((a,b)=>jitter(b)-jitter(a)),mid=exp.slice(cut).sort((a,b)=>jitter(b)-jitter(a)),nov=pool.filter(x=>!x.fixed&&x.newbie).sort((a,b)=>b.cl-a.cl||a.load-b.load||a.rk-b.rk);
 take(top,qTop,'Top');take(nov,qNew,'Nuevo');take(mid,n-pick.length,'Medio');
 // Si falta gente en algún grupo, se completa: más experimentados, más fijos, más nuevos y, al final, nota baja.
 take(top,n-pick.length,'Top');take([...behind,...others],n-pick.length,'Fijo');take(nov,n-pick.length,'Nuevo');
 take(pool.filter(x=>x.fail).sort((a,b)=>b.sc.avg-a.sc.avg||a.rk-b.rk),n-pick.length,'Nota baja');
 pick.forEach(x=>taken.add(x.w.id));
 return {cat,lines,pick,available:pool.length};
}
/* v234 · motivo de cada persona, al momento (sin esperar a la IA) */
function propWhy(x,l){const nota=x.sc.rated?x.sc.avg.toLocaleString('es-ES'):'',p=[];
 if(x.tag==='Fijo')p.push(x.ind&&x.behind>0?'Indefinido por debajo de su objetivo del mes (le faltan '+euro(x.behind)+')':'Fijo de la plantilla'+(nota?' · nota '+nota:''));
 else if(x.tag==='Top')p.push('De los mejor valorados'+(nota?' (nota '+nota+')':''));
 else if(x.tag==='Medio')p.push(nota?'Perfil fiable · nota '+nota:'Disponible y con la categoría');
 else if(x.tag==='Nuevo')p.push('Nuevo: así gana experiencia junto a gente con tablas');
 else if(x.tag==='Nota baja')p.push('Solo porque no queda nadie más disponible');
 if(x.cl)p.push('ya conoce al cliente ('+x.cl+' '+(x.cl===1?'turno':'turnos')+')');
 if(x.load<=1)p.push('pocos turnos estos días');else if(x.load>4)p.push('ya lleva '+x.load+' turnos esta semana');
 try{const f=assignFit(x.w,l);const sh=f.good.find(t=>t.startsWith('Ya ha coincidido'));if(sh)p.push(sh.replace(/\.$/,'').replace(/^./,c=>c.toLowerCase()));if(f.bad.length)p.push('ojo: '+f.bad[0].replace(/\.$/,'').replace(/^./,c=>c.toLowerCase()));else if(f.warn.length)p.push('a tener en cuenta: '+f.warn[0].replace(/\.$/,'').replace(/^./,c=>c.toLowerCase()));}catch{}
 return p.join(' · ')+'.';}
function proposeModal(blockId){
 const {positions,assigned}=serviceRows();
 const open=positions.filter(p=>p.blockId===blockId&&!p.reserve&&!assigned.some(x=>x.orderLineId===p.id&&!x.archived&&x.status!=='rejected'));
 const byCat=new Map();for(const p of open){const k=p.categoryId+'|'+p.date+'|'+p.start+'|'+p.end;if(!byCat.has(k))byCat.set(k,[]);byCat.get(k).push(p);}
 const blockLines=new Set(positions.filter(p=>p.blockId===blockId).map(p=>p.id)),taken=new Set(assigned.filter(a=>a.status!=='rejected'&&!a.archived&&blockLines.has(a.orderLineId)).map(a=>a.workerId));
 const groups=[...byCat.values()].map(ls=>proposeFor(ls,taken,proposeSeed));
 const b=find('serviceBlocks',blockId),tagCls={Fijo:'fx',Top:'top',Medio:'mid',Nuevo:'new','Nota baja':'low'};
 const html=`<p class="footnote">Propuesta equilibrada para los huecos libres. Nada se asigna hasta que pulses «Asignar seleccionados». Mezcla equilibrada: ~40 % fijos (primero los indefinidos que van por detrás de su objetivo mensual), ~20 % experimentados top, ~25 % medios y ~15 % nuevos. Da un pequeño bonus a quien ya conoce al cliente. Debajo de cada persona tienes el motivo.</p>
 ${groups.map((g,gi)=>{const runner=isRunnerCat(g.cat);return `<section class="prop-group"><header><b>${esc(g.cat)}</b><span>${g.lines.length} ${g.lines.length===1?'hueco':'huecos'} · ${fmt(g.lines[0].date)} ${esc(g.lines[0].start)}–${esc(g.lines[0].end)}</span><small>${g.available} disponibles con la categoría</small></header>
  ${runner?'<p class="footnote">Los runners se asignan uno a uno desde «Asignar» porque hay que elegir el vehículo.</p>':''}
  ${g.pick.length?g.pick.map(x=>`<label class="prop-row"><input type="checkbox" name="prop" value="${esc(x.w.id)}" data-g="${gi}" ${runner?'disabled':'checked'}>${avatar(x.w,38)}<span class="grow"><strong>${esc(x.w.name)}</strong><small>${esc(contractLabel(x.w))} · ${x.sc.rated?x.sc.points.toLocaleString('es-ES')+' pts · nota '+x.sc.avg.toLocaleString('es-ES'):'sin valoraciones'} · ${x.load} ${x.load===1?'turno':'turnos'} ±7 días</small><span class="prop-why"><b>NOVA IA</b> · ${esc(propWhy(x,g.lines[0]))}</span>${x.capNote?`<span class="prop-cap ${x.capNote}">${x.capNote==='over'?'Con este turno pasaría de '+euro(x.mo.target)+' este mes':'Cerca del límite mensual · lleva '+euro(x.mo.projected)}</span>`:''}${x.pr?`<span class="prop-target ${x.behind>0?'behind':''}">${x.behind>0?'Le faltan '+euro(x.behind)+' para ir al día':'Va al día con su objetivo'} · lleva ${euro(x.pr.done+x.pr.planned)} de ${euro(x.pr.target)}</span>`:''}</span><span class="prop-tag ${tagCls[x.tag]}">${x.tag}</span></label>`).join(''):'<div class="empty"><p>Nadie disponible con esta categoría en ese horario.</p></div>'}
  ${g.pick.length<g.lines.length?`<p class="footnote warn">Faltan ${g.lines.length-g.pick.length}: no hay más gente disponible. Puedes ofrecer el hueco a un grupo desde «Asignar».</p>`:''}</section>`;}).join('')}
 <div class="form-footer"><button class="btn" data-action="propose-again" data-id="${esc(blockId)}">Otra propuesta</button><button class="btn" data-action="close">Cancelar</button><button class="btn primary" data-action="propose-assign" data-id="${esc(blockId)}">Asignar seleccionados</button></div>`;
 modal('Proponer equipo · '+(b?.serviceType||b?.name||'Bloque'),html);$('#modal').classList.add('wide-modal');
 proposeState={blockId,groups};
}
let proposeState=null;
async function proposeAssign(){
 if(!proposeState||busy)return;const chosen=[...document.querySelectorAll('#modal [name=prop]:checked')].map(x=>({id:x.value,g:Number(x.dataset.g)}));
 if(!chosen.length)return toast('Marca al menos a una persona.',true);
 const recs=[];for(const [gi,g] of proposeState.groups.entries()){const ids=chosen.filter(c=>c.g===gi).map(c=>c.id);const free=g.lines.slice();for(const id of ids){const l=free.shift();if(!l)break;recs.push({serviceId:l.serviceId,orderLineId:l.id,workerId:id,categoryId:l.categoryId,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,pause:l.pause||0,team:l.team||''});}}
 /* v234 · todo en una sola petición: asignar un equipo entero tarda lo mismo que asignar a una persona */
 busy=true;const btn=document.querySelector('#modal [data-action=propose-assign]');if(btn){btn.disabled=true;btn.textContent='Asignando '+recs.length+'…';}
 let ok=0,errs=[];
 try{const r=await api('assignments-batch',{records:recs});ok=(r.saved||[]).length;errs=(r.errors||[]).map(e=>name('workers',e.workerId)+': '+e.error);}
 catch(e){errs=[e.message];}
 finally{busy=false;}
 $('#modal').close();load();toast(ok+(ok===1?' persona asignada':' personas asignadas')+(errs.length?' · '+errs.length+' sin asignar':''),!!errs.length);if(errs.length)alert('No se han podido asignar:\n\n'+errs.join('\n'));
}
async function pickerAssign(workerId){
 const l=find('orderLines',pickerSlot),w=find('workers',workerId);if(!l||!w||busy)return;
 if(isRunnerCat(find('tariffs',l.categoryId)?.name||l.role)&&!pickerVehicle){toast('Elige primero el vehículo del runner.',true);$('#picker-veh')?.focus();return;}
 const av=workerAvailability(w,l);if(!av.ok&&!confirm(w.name+': '+av.label+'. ¿Asignar igualmente?'))return;
 if(!(await fitConfirm(w,l)))return;
 busy=true;try{await api('save',{kind:'assignments',record:{serviceId:l.serviceId,orderLineId:l.id,workerId:w.id,categoryId:l.categoryId,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,pause:l.pause||0,team:l.team||'',...(isRunnerCat(find('tariffs',l.categoryId)?.name||l.role)?{vehicleId:pickerVehicle}:{})}});pickerVehicle='';$('#modal').close();toast('Puesto asignado a '+w.name);load();}catch(e){toast(e.message,true);}finally{busy=false;}
}

/* ---------- Ciclo de vida del servicio: fase, progreso y siguiente paso ---------- */
const FLOW=[['plan','Planificar'],['staff','Personal'],['live','Día del servicio'],['close','Cierre'],['bill','Facturación'],['collect','Cobro']];
const FLOW_TABS=[['active','Activos'],['plan','Por planificar'],['staff','Por cubrir o confirmar'],['ready','Listos'],['live','En curso'],['close','Por cerrar'],['bill','Por facturar'],['collect','Por cobrar'],['done','Terminados']];
function servicePhase(s){
 if(s.status==='cancelled')return {phase:'cancelled',step:-1,label:'Cancelado',tone:'muted',next:null};
 const st=staffing(s),pos=svcPositions(s.id).length,as=svcAssigned(s.id),t=day();
 const openClock=as.filter(a=>a.checkIn&&!a.checkOut&&!a.noShow).length;
 const inv=list('invoices').filter(i=>i.serviceId===s.id),queue=billingQueue().find(x=>x.service.id===s.id&&x.type==='service');
 const draft=inv.find(i=>i.status==='draft'),unsent=inv.find(i=>i.status!=='draft'&&!i.sentAt),unpaid=inv.filter(invoiceOpen),overdue=unpaid.find(invoiceOverdue);
 const go=(label,act,extra='')=>({label,act,extra});
 if(!pos&&!as.length)return {phase:'plan',step:0,label:'Por planificar',tone:'warn',next:go('Añadir jornadas y puestos','flow-open',`data-id="${esc(s.id)}" data-tab="planning"`)};
 if(s.status!=='completed'&&s.date>t){
  if(st.missing)return {phase:'staff',step:1,label:`Faltan ${st.missing} por cubrir`,tone:'warn',next:go(`Asignar ${st.missing} puesto${st.missing>1?'s':''}`,'flow-open',`data-id="${esc(s.id)}" data-tab="staff"`)};
  if(st.pending)return {phase:'staff',step:1,label:`${st.pending} sin confirmar`,tone:'warn',next:go('Recordar a quien no ha confirmado','flow-remind',`data-id="${esc(s.id)}"`)};
  return {phase:'ready',step:1,done:true,label:'Equipo completo y confirmado',tone:'ok',next:null};
 }
 if(s.status!=='completed'&&s.date<=t&&s.endDate>=t)return {phase:'live',step:2,label:`En curso · ${st.present} presentes de ${st.assigned}`,tone:'live',next:st.missing?go(`Cubrir ${st.missing} puesto${st.missing>1?'s':''}`,'flow-open',`data-id="${esc(s.id)}" data-tab="staff"`):go('Ver fichajes','flow-open',`data-id="${esc(s.id)}" data-tab="staff"`)};
 if(s.status!=='completed')return {phase:'close',step:3,label:'Terminado sin cerrar',tone:'warn',next:openClock?go(`Cerrar ${openClock} fichaje${openClock>1?'s':''} abierto${openClock>1?'s':''}`,'flow-open',`data-id="${esc(s.id)}" data-tab="closing"`):go('Marcar como finalizado','service-status',`data-id="${esc(s.id)}" data-status="completed"`)};
 if(s.settlementStatus!=='confirmed'&&as.length)return {phase:'close',step:3,label:'Liquidación sin certificar',tone:'warn',next:openClock?go(`Cerrar ${openClock} fichaje${openClock>1?'s':''} abierto${openClock>1?'s':''}`,'flow-open',`data-id="${esc(s.id)}" data-tab="closing"`):go('Marcar servicio realizado','settlement-confirm',`data-id="${esc(s.id)}"`)};
 if(queue)return {phase:'bill',step:4,label:'Pendiente de facturar · '+euro(queue.amount),tone:'warn',next:go('Crear factura','bill-create',`data-id="${esc(s.id)}"`)};
 if(draft)return {phase:'bill',step:4,label:'Factura en borrador',tone:'warn',next:go('Revisar y emitir','view',`data-kind="invoices" data-id="${esc(draft.id)}"`)};
 if(unsent)return {phase:'bill',step:4,label:'Factura emitida sin enviar',tone:'warn',next:go('Enviar factura','invoice-mail',`data-id="${esc(unsent.id)}"`)};
 if(unpaid.length)return {phase:'collect',step:5,label:(overdue?'Vencida · ':'Por cobrar · ')+euro(unpaid.reduce((n,i)=>n+i.total-(i.paid||0),0)),tone:overdue?'bad':'warn',next:go('Registrar cobro','payment',`data-id="${esc((overdue||unpaid[0]).id)}"`)};
 if(!inv.length)return {phase:'bill',step:4,label:'Sin facturar',tone:'warn',next:go('Crear factura','bill-create',`data-id="${esc(s.id)}"`)};
 return {phase:'done',step:6,label:'Cobrado y cerrado',tone:'ok',next:null};
}
const phaseMatches=(ph,tab)=>tab==='active'?!['done','cancelled'].includes(ph.phase):tab===ph.phase;
function flowStepper(ph,compact=false){
 if(ph.step<0)return '<span class="flow-cancelled">Cancelado</span>';
 return `<div class="flow ${compact?'compact':''}">${FLOW.map(([k,l],i)=>{const state=i<ph.step||(i===ph.step&&ph.done)||ph.phase==='done'?'done':i===ph.step?'current '+ph.tone:'';return `<div class="flow-step ${state}" title="${l}"><i>${state.startsWith('done')?'✓':i+1}</i>${compact?'':`<span>${l}</span>`}</div>`;}).join('<b class="flow-line"></b>')}</div>`;
}
function nextButton(ph,small=true){return ph.next?`<button class="btn ${small?'small ':''}primary flow-next" data-action="${ph.next.act}" ${ph.next.extra}>${esc(ph.next.label)} ${icon('arrow')}</button>`:'';}
async function remindPending(serviceId){
 const pending=list('assignments').filter(a=>a.serviceId===serviceId&&a.status==='pending'),users=list('users').filter(u=>u.active&&u.role==='worker');
 const targets=pending.map(a=>({a,u:users.find(u=>u.workerId===a.workerId)})).filter(x=>x.u);
 if(!targets.length)return toast('Los trabajadores pendientes no tienen acceso al área de empleado. Llámalos desde su ficha.',true);
 const s=find('services',serviceId);if(busy)return;busy=true;
 try{for(const {a,u} of targets)await api('message-send',{recipientId:u.id,content:`Recordatorio: tienes pendiente confirmar tu turno en ${s.name} el ${fmt(a.date)} de ${a.start} a ${a.end}. Entra en tu área de empleado y confirma o indica si no puedes.`});await load();toast('Recordatorio enviado a '+targets.length+' trabajador(es)');}catch(e){toast(e.message,true)}finally{busy=false}
}

/* Responsables (presupuesto / cierre) e historial de cambios */
const managerUsers=()=>list('users').filter(u=>u.role==='manager'&&u.active!==false);
function responsibleName(r,field){return r[field]?(find('users',r[field])?.name||r[field+'Name']||'—'):''}
function responsibleSelect(kind,r){
 const field=kind==='quotes'?'preparedBy':'closedBy',label=kind==='quotes'?'Presupuesto hecho por':'Cierre hecho por';
 return `<label class="resp-select"><span>${label}</span><select data-resp="${kind}" data-id="${esc(r.id)}"><option value="">Sin asignar</option>${managerUsers().map(u=>`<option value="${esc(u.id)}" ${r[field]===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select></label>`;
}
const HISTORY_ACTIONS={create:'Creado',update:'Modificado',archive:'Archivado',issue:'Emitido',payment:'Cobro registrado','quote-status':'Estado del presupuesto','quote-invoice':'Factura desde presupuesto','set-prepared-by':'Responsable del presupuesto','set-closed-by':'Responsable del cierre','settlement-confirm':'Liquidación realizada','invoice-mark-sent':'Factura enviada',confirmed:'Turno confirmado',rejected:'Turno rechazado','clock-in':'Entrada','clock-out':'Salida','qr-in':'Entrada por QR','qr-out':'Salida por QR','attendance-adjust':'Corrección de fichaje','coord-update':'Coordinación','crew-control-shift':'Crew Control · horario','crew-attendance-in':'Crew Control · entrada','crew-attendance-out':'Crew Control · salida','crew-attendance-undo-in':'Crew Control · deshace entrada','crew-attendance-undo-out':'Crew Control · deshace salida','crew-day-close':'Día cerrado','crew-day-reopen':'Día reabierto','incident-report':'Incidencia','incident-resolve':'Incidencia resuelta','block-operator-add':'Permiso añadido','block-operator-remove':'Permiso retirado','block-operator-update':'Permiso cambiado','block-create':'Bloque creado','block-update':'Bloque modificado','block-delete':'Bloque eliminado','block-add-positions':'Puestos añadidos','day-delete':'Jornada eliminada','place-delete':'Ubicación eliminada','coordinator-add':'Coordinador añadido','coordinator-remove':'Coordinador retirado','coordinator-shift':'Horario cambiado','coordinator-contacted':'Contactado','coordinator-dietCount':'Dietas','coordinator-rating':'Valoración','quote-plan-save':'Planificación del presupuesto','quote-to-service':'Servicio creado desde presupuesto','invoice-sent':'Factura enviada','crew-team-save':'Equipo guardado','crew-team-delete':'Equipo eliminado','crew-head-block-update':'Crew Head · bloque'};
const HISTORY_KINDS={services:'Servicio',quotes:'Presupuesto',invoices:'Factura',assignments:'Turno',orderLines:'Puesto',serviceBlocks:'Bloque',serviceDays:'Jornada',incidents:'Incidencia',serviceBlockOperators:'Permisos'};
const HISTORY_FIELDS={name:'nombre',clientId:'cliente',venue:'recinto',date:'fecha',endDate:'fecha fin',start:'inicio',end:'fin',status:'estado',notes:'notas',dueDate:'vencimiento',lines:'conceptos',workerId:'trabajador',categoryId:'categoría',role:'categoría',team:'equipo',coordinatorId:'coordinador',required:'personas',employeeNotes:'observaciones',callTime:'hora de llamada',tariffSchedule:'tarifa',serviceId:'servicio',pause:'pausa',hours:'horas',checkIn:'entrada',checkOut:'salida',noShow:'no presentado',actualHours:'horas reales',costRate:'coste/h',chargeRate:'tarifa/h',serviceType:'tipo de servicio',placeId:'ubicación',quantity:'cantidad'};
async function historyModal(kind,id){
 const r=find(kind,id);if(!r)return;
 modal('Historial de cambios',`<p class="footnote">${esc(kind==='quotes'?(r.number||'Presupuesto en borrador'):r.name)}</p><div id="history-body"><p class="panel-empty">Cargando…</p></div>`);
 try{
  const {entries}=await api('history',{kind,id});
  const body=$('#history-body');if(!body)return;
  if(!entries.length){body.innerHTML='<p class="panel-empty">Sin cambios registrados.</p>';return}
  let lastDay='';
  body.innerHTML='<div class="history-list">'+entries.map(e=>{
   const d=e.time.slice(0,10),head=d!==lastDay?`<div class="history-day">${fmt(d)}</div>`:'';lastDay=d;
   const det=e.action==='update'&&e.detail?'Cambió '+e.detail.split(',').map(f=>HISTORY_FIELDS[f]||f).join(', '):(e.detail||e.reason||'');
   return head+`<div class="history-item"><span class="history-time">${new Date(e.time).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</span><span class="history-dot"></span><div><p><b>${esc(e.name||'Sistema')}</b> · ${esc(HISTORY_ACTIONS[e.action]||e.action)}${e.kind!==kind?` <small class="history-kind">${esc(HISTORY_KINDS[e.kind]||e.kind)}${e.subject?' · '+esc(e.subject):''}</small>`:''}</p>${det?`<small>${esc(det)}</small>`:''}</div></div>`;
  }).join('')+'</div>';
 }catch(err){const b=$('#history-body');if(b)b.innerHTML='<p class="error">'+esc(err.message)+'</p>';}
}
document.addEventListener('change',async e=>{
 const sel=e.target.closest('select[data-resp]');if(!sel)return;
 const kind=sel.dataset.resp,r=find(kind,sel.dataset.id);if(!r)return;
 try{await api('responsible-set',{kind,id:r.id,revision:r.revision,userId:sel.value});await load();if(kind==='quotes'&&$('#modal').open)detail('quotes',r.id);toast(kind==='quotes'?'Responsable del presupuesto guardado':'Responsable del cierre guardado');}catch(err){toast(err.message,true);sel.value=r[kind==='quotes'?'preparedBy':'closedBy']||'';}
});

/* v28 · Disponibilidad habitual por turnos, contratos, guardias, cliente rápido, buscador de ubicación y tarifas comunes. */
const WEEK_DAYS=[['mon','Lunes'],['tue','Martes'],['wed','Miércoles'],['thu','Jueves'],['fri','Viernes'],['sat','Sábado'],['sun','Domingo']];
function weekShiftOf(d){if(!d)return {morning:false,afternoon:false,night:false};if(d.morning!=null||d.afternoon!=null||d.night!=null)return {morning:!!d.morning,afternoon:!!d.afternoon,night:!!d.night};const s=Array.isArray(d.slots)?d.slots.map(Number):d.available?[8,16]:[];return {morning:s.some(h=>h>=6&&h<16),afternoon:s.some(h=>h>=16),night:s.some(h=>h<6)};}
function weekShiftLabel(d){const x=weekShiftOf(d),p=[x.morning&&'Mañana',x.afternoon&&'Tarde',x.night&&'Noche'].filter(Boolean);return p.length===3?'Todo el día':p.join(' y ').replace(/ y (?=.* y )/,', ');}
function weekGridHTML(days){return `<div class="wk-grid wk3 readonly"><span></span><b>Mañana</b><b>Tarde</b><b>Noche</b>${WEEK_DAYS.map(([k,l])=>{const x=weekShiftOf(days[k]);return `<span>${l}</span>${['morning','afternoon','night'].map(sl=>`<div class="wk-cell ${x[sl]?'on':''}" aria-label="${x[sl]?'Disponible':'No disponible'}">${x[sl]?'✓':'—'}</div>`).join('')}`;}).join('')}</div><p class="footnote">Mañana 08:00–16:00 · Tarde 16:00–24:00 · Noche 00:00–08:00. La marca el propio trabajador desde su área; desde gestión solo se consulta.</p>`;}
/* Contratos */
const CONTRACT_KINDS=['Indefinido','Fijo discontinuo','Temporal por circunstancias de la producción','Eventual / por servicio','Formativo / prácticas','Otro'];
function contractStatus(d){const t=day();if(d.periodStart&&d.periodStart>t)return ['pending','Próximo'];if(d.periodEnd&&d.periodEnd<t)return ['unavailable','Finalizado'];return ['confirmed','Vigente'];}
function workerContracts(id){return list('documents').filter(d=>d.workerId===id&&d.type==='contract').sort((a,b)=>(b.periodStart||b.createdAt||'').localeCompare(a.periodStart||a.createdAt||''));}
function contractsSection(w){
 const cs=workerContracts(w.id);
 return `<section class="panel pad"><div class="wp-section-head"><div><h3>Contratos</h3><p class="footnote">Un contrato por periodo. El trabajador los ve y descarga en su área («Contratos»).</p></div>${button('worker-contract','Añadir contrato','upload',`data-id="${esc(w.id)}"`,' small')}</div>
 ${cs.length?`<div class="contract-list">${cs.map(d=>{const [tone,lbl]=contractStatus(d);return `<div class="contract-item ${tone}"><div class="grow"><p><b>${esc(d.contractKind||'Contrato')}</b> <span class="badge ${tone}">${lbl}</span></p><small>${d.periodStart?fmt(d.periodStart):'Sin fecha de inicio'} → ${d.periodEnd?fmt(d.periodEnd):'Indefinido'} · ${esc(d.name)}${d.notes?' · '+esc(d.notes):''}</small></div><a class="icon-btn" href="/api/office/document?id=${encodeURIComponent(d.id)}" aria-label="Descargar">${icon('download')}</a>${action('archive','Retirar contrato',d.id,'documents','trash')}</div>`;}).join('')}</div>`:'<p class="footnote">Sin contratos subidos.</p>'}</section>`;
}
function contractModal(workerId){
 const w=find('workers',workerId);if(!w)return;const last=workerContracts(workerId)[0];
 const nextStart=last?.periodEnd?new Date(Date.parse(last.periodEnd+'T12:00:00Z')+86400000).toISOString().slice(0,10):day();
 modal('Añadir contrato · '+w.name,formWrap(select('contractKind','Tipo de contrato',CONTRACT_KINDS.map(k=>({id:k,name:k})),last?.contractKind||'Fijo discontinuo')+field('periodStart','Inicio del periodo',nextStart,'date','required')+field('periodEnd','Fin del periodo (vacío si es indefinido)','','date')+field('file','Contrato en PDF, PNG o JPEG (máx. 5 MB)','','file','required accept=".pdf,.png,.jpg,.jpeg"',true)+notes('','Notas (opcional)')+`<label class="checkbox-label wide"><input type="checkbox" name="notify" checked> Avisar al trabajador con un mensaje</label>`,'Subir contrato'));
 formHandler(async (input,f)=>{const file=f.elements.file.files[0];if(!file||file.size>5*1024*1024)throw new Error('Selecciona un archivo de hasta 5 MB.');
  const content=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(new Error('No se ha podido leer el archivo.'));r.readAsDataURL(file);});
  await api('document-upload',{workerId,type:'contract',contractKind:input.contractKind,periodStart:input.periodStart,periodEnd:input.periodEnd,notes:input.notes||'',name:file.name,content});
  const u=list('users').find(x=>x.workerId===workerId&&x.active!==false);
  if(f.elements.notify.checked&&u)await api('message-send',{recipientId:u.id,content:'Tienes un nuevo contrato ('+input.contractKind+', '+fmt(input.periodStart)+(input.periodEnd?' – '+fmt(input.periodEnd):'')+') en el apartado Contratos de tu área.'}).catch(()=>{});
 });
}
/* Edición de datos en la propia ficha */
let workerEditing='';
/* v158 · tipo de contrato editable desde la cabecera de la ficha (se guarda al cambiarlo) */
document.addEventListener('change',async e=>{const sel=e.target.closest&&e.target.closest('select[data-contract]');if(!sel)return;const w=find('workers',sel.dataset.contract);if(!w)return;
 const prev=w.contractType||'eventual',val=sel.value;if(prev===val)return;sel.disabled=true;
 try{await api('save',{kind:'workers',record:{...w,contractType:val,createAccess:false,id:w.id,revision:w.revision}});await load();toast('Contrato de '+w.name+': '+contractLabel({contractType:val}));}
 catch(x){sel.value=prev;toast(x.message,true);}finally{sel.disabled=false;}});
function workerDataForm(w){
 const f=(n,l,v,t='text',extra='')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v??'')}" ${extra}></label>`;
 return `<section class="panel pad wp-edit"><div class="wp-section-head"><h3>Datos personales y laborales</h3></div><form id="wp-data-form"><div class="form-grid">${f('name','Nombre y apellidos',w.name,'text','required')}${f('taxId','DNI / NIE',w.taxId)}${f('phone','Móvil',w.phone,'tel')}${f('email','Correo',w.email,'email')}${f('address','Dirección',w.address)}${f('specialty','Especialidad',w.specialty)}<label>Tipo de contrato<select name="contractType">${[['eventual','Eventual / por servicio'],['indefinite','Indefinido'],['fixed_discontinuous','Fijo discontinuo']].map(([k,l])=>`<option value="${k}" ${(w.contractType||'eventual')===k?'selected':''}>${l}</option>`).join('')}</select></label>${f('startDate','Fecha de alta (antigüedad)',w.startDate,'date')}${f('endDate','Fecha de baja',w.endDate,'date')}${f('costRate','Coste por hora (€)',w.costRate,'number','min="0" step="0.01"')}${f('iban','IBAN',w.iban)}${f('emergency','Contacto de emergencia',w.emergency)}</div><div class="form-error" hidden></div><div class="form-footer"><button type="button" class="btn" data-action="wp-edit-cancel">Cancelar</button><button class="btn primary" type="submit">Guardar datos</button></div></form></section>`;
}
function bindWorkerDataForm(w){
 const f=$('#wp-data-form');if(!f)return;
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.form-error');err.hidden=true;try{const input=Object.fromEntries(new FormData(f));await api('save',{kind:'workers',record:{...w,...input,createAccess:false,id:w.id,revision:w.revision}});workerEditing='';await load();toast('Datos guardados');}catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false;}};
}
/* Guardias de urgencia */
function onCallOf(date){return (data.onCall||[]).find(o=>o.date===date);}
function onCallModal(date=''){
 const from=date||day(),cur=date?onCallOf(date):null;
 modal(date?'Guardia del '+fmt(date):'Añadir guardias',formWrap(select('userId','Quién hace la guardia',[{id:'',name:'Sin guardia (quitar)'},...managerUsers().map(u=>({id:u.id,name:u.name}))],cur?.userId||(date?'':managerUsers()[0]?.id))+field('from','Desde',from,'date','required')+field('to','Hasta',from,'date','required')+field('phone','Teléfono de guardia',cur?.phone||data.settings?.emergencyPhone||'','tel')+field('notes','Notas (opcional)',cur?.notes||'','text','maxlength="300"',true)+`<fieldset class="wide oc-days"><legend>Días de la semana</legend>${[[1,'L'],[2,'M'],[3,'X'],[4,'J'],[5,'V'],[6,'S'],[0,'D']].map(([n,l])=>`<label><input type="checkbox" name="wd" value="${n}" checked> ${l}</label>`).join('')}</fieldset><p class="footnote wide">Una persona por día. Si eliges un rango, se sobrescriben las guardias de esos días. El personal ve la guardia de hoy y su teléfono en su Inicio.</p>`,'Guardar guardias'));
 formHandler(async (input,f)=>{const weekdays=[...f.querySelectorAll('[name=wd]:checked')].map(x=>Number(x.value));if(!weekdays.length)throw new Error('Marca al menos un día de la semana.');delete input.wd;await api('oncall-set',{...input,weekdays});});
}
function onCallStrip(){
 const t=onCallOf(day()),tm=onCallOf(new Date(Date.now()+86400000).toISOString().slice(0,10));
 return `<div class="oncall-strip ${t?'':'missing'}"><span class="oc-ic">${icon('shield')}</span><div class="grow"><b>${t?'De guardia hoy: '+esc(t.name):'Hoy no hay guardia asignada'}</b><small>${t?.phone?esc(t.phone)+' · ':''}${tm?'Mañana: '+esc(tm.name):'Mañana sin asignar'}</small></div>${button('oncall-new',t?'Gestionar guardias':'Asignar guardia','calendar','',' small')}</div>`;
}
/* Cliente nuevo desde cualquier desplegable */
function enhanceClientSelects(root=document){
 root.querySelectorAll('select[name=clientId]').forEach(sel=>{if(sel.querySelector('option[value="__new__"]'))return;const o=document.createElement('option');o.value='__new__';o.textContent='+ Añadir cliente nuevo…';sel.appendChild(o);sel.dataset.prev=sel.value;});
}
function subModal(title,html){
 let d=$('#sub-modal');if(!d){d=document.createElement('dialog');d.id='sub-modal';d.className='modal sub-modal';document.body.appendChild(d);}
 d.innerHTML=`<div class="modal-header"><div><div class="eyebrow">NOVA OFFICE</div><h2>${esc(title)}</h2></div><button type="button" class="icon-btn" data-sub-close aria-label="Cerrar">${icon('close')}</button></div><div class="sub-modal-content">${html}</div>`;
 d.querySelectorAll('[data-sub-close]').forEach(b=>b.onclick=()=>d.close());if(!d.open)d.showModal();return d;
}
function quickClient(sel){
 const d=subModal('Nuevo cliente',`<form id="quick-client" class="form-grid">${clientFields({},true)}<div class="form-error wide" hidden></div><div class="form-footer wide"><button type="button" class="btn" data-sub-close>Cancelar</button><button class="btn primary" type="submit">Crear cliente</button></div></form>`);
 d.querySelectorAll('[data-sub-close]').forEach(b=>b.onclick=()=>{d.close();sel.value=sel.dataset.prev||'';});
 const f=$('#quick-client');f.elements.name.focus();
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.form-error');err.hidden=true;try{const r=await api('save',{kind:'clients',record:{...Object.fromEntries(new FormData(f)),active:true}});const c=r.record;(data.clients=data.clients||[]).push(c);
  document.querySelectorAll('select[name=clientId]').forEach(s=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;s.insertBefore(o,s.querySelector('option[value="__new__"]'));});
  sel.value=c.id;sel.dataset.prev=c.id;sel.dispatchEvent(new Event('change',{bubbles:true}));d.close();toast('Cliente creado: '+c.name);}catch(ex){err.className='form-error error wide';err.textContent=ex.message;err.hidden=false;}};
}
document.addEventListener('change',e=>{const sel=e.target.closest?.('select[name=clientId]');if(!sel)return;if(sel.value==='__new__')quickClient(sel);else sel.dataset.prev=sel.value;});
/* Buscador de ubicación con mapa */
function mapsLink(lat,lng,q){return lat!=null&&lat!==''?`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q||'')}`;}
function attachPlaceSearch(input,opts={}){
 if(!input||input.dataset.places)return;input.dataset.places='1';input.setAttribute('autocomplete','off');
 const wrap=document.createElement('div');wrap.className='place-search';input.parentNode.insertBefore(wrap,input.nextSibling);
 const form=input.form,lat=opts.lat&&form?.elements[opts.lat],lng=opts.lng&&form?.elements[opts.lng];
 const preview=()=>{const la=lat?.value,ln=lng?.value;wrap.querySelector('.place-preview')?.remove();if(!la||!ln)return;wrap.insertAdjacentHTML('beforeend',`<div class="place-preview"><iframe title="Mapa" loading="lazy" referrerpolicy="no-referrer" src="https://maps.google.com/maps?q=${encodeURIComponent(la+','+ln)}&z=16&output=embed"></iframe><a href="${esc(mapsLink(la,ln))}" target="_blank" rel="noopener">Abrir en Google Maps ↗</a></div>`);};
 let t=null,seq=0;
 const wireNew=(box,q)=>{const b=box.querySelector('[data-new]');if(!b)return;b.onmousedown=ev=>ev.preventDefault();b.onclick=async()=>{box.remove();const x=await window.NovaNewPlace(q,a=>api('geocode',{q:a}));if(!x)return;
  input.value=x.address&&!x.address.toLowerCase().startsWith(x.name.toLowerCase())?x.name+', '+x.address:(x.address||x.name);if(lat){lat.value=x.lat!=null?Number(x.lat).toFixed(6):'';lng.value=x.lng!=null?Number(x.lng).toFixed(6):'';}preview();input.dispatchEvent(new Event('change',{bubbles:true}));if(opts.onPick)opts.onPick(x);};};
 input.addEventListener('input',()=>{clearTimeout(t);if(lat&&!opts.keepCoords){lat.value='';lng.value='';preview();}const q=input.value.trim();const list=wrap.querySelector('.place-results');if(q.length<4){list?.remove();return;}
  t=setTimeout(async()=>{const my=++seq;wrap.querySelector('.place-results')?.remove();wrap.insertAdjacentHTML('afterbegin','<div class="place-results"><p class="muted">Buscando…</p></div>');
   try{const r=await api('geocode',{q});if(my!==seq)return;const box=wrap.querySelector('.place-results');
    box.innerHTML=(r.results||[]).length?`<button type="button" class="place-new" data-new><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Crear «${esc(q)}» como ubicación nueva</button>`+r.results.map((x,i)=>`<button type="button" data-i="${i}"><b>${esc(x.name)}</b><small>${esc(x.address||'')}</small></button>`).join('')+`<a class="place-gmaps" href="${esc(mapsLink('','',q))}" target="_blank" rel="noopener">Buscar «${esc(q)}» en Google Maps ↗</a>`:`<p class="muted">No la encontramos. Puedes crearla tú con su nombre y dirección.</p>`+`<button type="button" class="place-new" data-new><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Crear «${esc(q)}» como ubicación nueva</button>`+`<a class="place-gmaps" href="${esc(mapsLink('','',q))}" target="_blank" rel="noopener">Buscar en Google Maps ↗</a>`;
    wireNew(box,q);
    box.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{const x=r.results[Number(b.dataset.i)];input.value=x.address&&!x.address.startsWith(x.name)?x.name+', '+x.address:x.address||x.name;if(lat&&x.lat!=null){lat.value=Number(x.lat).toFixed(6);lng.value=Number(x.lng).toFixed(6);}box.remove();preview();if(opts.onPick)opts.onPick(x);});
   }catch(ex){const box=wrap.querySelector('.place-results');if(box){box.innerHTML='<p class="muted">'+esc(ex.message)+'</p>'+`<button type="button" class="place-new" data-new><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Crear «${esc(q)}» como ubicación nueva</button>`;wireNew(box,q);}}},450);
 });
 input.addEventListener('blur',()=>setTimeout(()=>wrap.querySelector('.place-results')?.remove(),250));
 preview();
}
function ensureCoordInputs(form,latName,lngName,lat,lng){for(const [n,v] of [[latName,lat],[lngName,lng]]){if(!form.elements[n]){const i=document.createElement('input');i.type='hidden';i.name=n;i.value=v??'';form.appendChild(i);}}}
/* Tarifas: mismas categorías en todas las tarifas, solo cambian los precios */
let tariffSchedule='';
function dietRate(schedule){const r=(data.dietRates||[]).find(x=>x.schedule===(schedule||'Tarifa estándar 2026'));return {workerRate:Number(r?.workerRate??10),clientRate:Number(r?.clientRate??16.5)};}
function dietSection(){const r=dietRate(tariffSchedule),inp=(k,v)=>`<input class="tm-input tm-diet" type="number" min="0" step="0.01" value="${v}" data-field="${k}">`;
 return `<section class="panel tariff-schedule"><header><h3>DIETAS</h3><small>Por dieta</small></header><div class="table-wrap"><table class="tm-table"><thead><tr><th>Concepto</th><th>Unidad</th><th>Mínimo</th><th>Pago bruto (€)</th><th>Tarifa cliente (€)</th><th></th></tr></thead><tbody><tr><td><strong>DIETA</strong></td><td>Dieta</td><td>—</td><td>${inp('workerRate',r.workerRate)}</td><td>${inp('clientRate',r.clientRate)}</td><td></td></tr></tbody></table></div></section>`;}
function tariffMatrixPage(){
 const rates=list('tariffs').concat((data.tariffs||[]).filter(t=>t.archived===undefined&&!list('tariffs').includes(t))),all=[...new Map(rates.map(t=>[t.id,t])).values()];
 const schedules=[...new Set(all.map(r=>r.schedule||'Tarifa estándar 2026'))];if(!schedules.includes(tariffSchedule))tariffSchedule=schedules[0]||'Tarifa estándar 2026';
 const cats=all.filter(t=>(t.schedule||'Tarifa estándar 2026')===tariffSchedule).map(t=>({...t,group:/^(montaje|operativo)$/i.test(String(t.group||'').trim())?'OPERATIVO':(t.group||'Personalizado')})).sort((a,b)=>(a.group||'').localeCompare(b.group||'')||a.name.localeCompare(b.name)),groups=[...new Set(cats.map(c=>c.group||'Personalizado'))];
 const ck=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase(),nameOf=new Map(all.map(t=>[ck(t.name),t.name])),missing=[...nameOf.keys()].filter(n=>!cats.some(c=>ck(c.name)===n)).map(k=>nameOf.get(k));
 $('#page-actions').innerHTML=button('tariff-new-schedule','Nueva tarifa','plus','','')+button('tariff-cat-new','Nueva categoría','plus');
 const num=(t,k,step='0.01')=>`<input class="tm-input" type="number" min="0" step="${step}" value="${t[k]??''}" placeholder="—" data-tariff="${esc(t.id)}" data-field="${k}">`;
 $('#content').innerHTML=`<div class="segmented tm-tabs">${schedules.map(s=>`<button class="${s===tariffSchedule?'selected':''}" data-action="tariff-tab" data-id="${esc(s)}">${esc(s)}</button>`).join('')}</div>
 ${missing.length?`<div class="notice tm-missing"><div><b>Las tarifas no tienen las mismas categorías.</b> A «${esc(tariffSchedule)}» le faltan: ${missing.map(esc).join(', ')}. Cada categoría tiene que estar en todas las tarifas: añádela o elimínala de todas.</div><div class="tm-missing-list">${missing.map(n=>`<span><b>${esc(n)}</b><button class="btn small primary" data-action="tariff-align" data-name="${esc(n)}">Añadir a todas</button><button class="btn small danger-soft" data-action="tariff-cat-delete-name" data-name="${esc(n)}">Eliminar de todas</button></span>`).join('')}</div>${missing.length>1?`<button class="btn small" data-action="tariff-align" data-name="">Añadir todas las que faltan</button>`:''}</div>`:''}
 ${groups.map(g=>`<section class="panel tariff-schedule"><header><h3>${esc(g)}</h3><small>${cats.filter(c=>(c.group||'Personalizado')===g).length} categorías</small></header><div class="table-wrap"><table class="tm-table"><thead><tr><th>Categoría</th><th>Unidad</th><th>Mínimo</th><th>Pago bruto (€)</th><th>Tarifa cliente (€)</th><th></th></tr></thead><tbody>${cats.filter(c=>(c.group||'Personalizado')===g).map(t=>{const m=t.clientRate!=null&&t.workerRate!=null?t.clientRate-t.workerRate:null;return `<tr class="${t.active===false?'tm-off':''}"><td><strong>${esc(t.name)}</strong>${t.active===false?'<small>Inactiva</small>':''}</td><td>${t.unit==='day'?'Jornada':'Hora'}</td><td>${esc(t.minHours)} h</td><td>${num(t,'workerRate')}</td><td>${num(t,'clientRate')}</td><td><div class="row-actions">${action('tariff-cat-edit','Editar categoría en todas las tarifas',t.id,'tariffs','edit')}${action('tariff-cat-delete','Eliminar categoría de todas las tarifas',t.id,'tariffs','trash')}</div></td></tr>`;}).join('')}</tbody></table></div></section>`).join('')||empty('Sin categorías','Crea la primera categoría.')}${dietSection()}`;
 $$('.tm-diet').forEach(inp=>inp.addEventListener('change',async()=>{try{await api('diet-rate-set',{schedule:tariffSchedule,[inp.dataset.field]:inp.value});await load();toast('Dieta guardada · '+tariffSchedule);}catch(e){toast(e.message,true);}}));
 $$('.tm-input').forEach(inp=>inp.addEventListener('change',async()=>{const t=find('tariffs',inp.dataset.tariff)||(data.tariffs||[]).find(x=>x.id===inp.dataset.tariff);if(!t)return;try{await api('save',{kind:'tariffs',record:{...t,[inp.dataset.field]:inp.value,revision:t.revision}});await load();toast('Precio guardado · '+t.name);}catch(e){toast(e.message,true);}}));
}
function tariffCategoryModal(id=''){
 const t=id?(find('tariffs',id)||(data.tariffs||[]).find(x=>x.id===id)):null;
 const groups=[...new Set((data.tariffs||[]).map(x=>x.group||'Personalizado'))];
 modal(t?'Categoría · '+t.name:'Nueva categoría',formWrap(field('name','Nombre de la categoría',t?.name||'','text','required maxlength="100"',true)+`<label>Grupo<input name="group" list="tm-groups" value="${esc(t?.group||'')}"><datalist id="tm-groups">${groups.map(g=>`<option value="${esc(g)}">`).join('')}</datalist></label>`+select('unit','Unidad',[{id:'hour',name:'Hora'},{id:'day',name:'Jornada / show'}],t?.unit||'hour')+field('minHours','Mínimo (horas)',t?.minHours??0,'number','min="0" max="24" step="0.5"')+(t?bool('active','Categoría activa en todas las tarifas',t.active!==false):field('workerRate','Pago bruto inicial (€)','','number','min="0" step="0.01"')+field('clientRate','Tarifa cliente inicial (€)','','number','min="0" step="0.01"'))+`<p class="footnote wide">${t?'Los cambios se aplican a esta categoría en todas las tarifas. Los precios se editan en la tabla de cada tarifa.':'Se crea en todas las tarifas con los mismos precios iniciales; luego ajusta los precios de cada tarifa en su pestaña.'}</p>`,t?'Guardar en todas las tarifas':'Crear en todas las tarifas'));
 formHandler(async (input,f)=>{if(t){await api('tariff-category-sync',{name:t.name,newName:input.name!==t.name?input.name:'',group:input.group,unit:input.unit,minHours:input.minHours,active:f.elements.active.checked});}else await api('tariff-category-create',input);});
}

/* v29 · Ofertas de huecos a grupos, actividad por servicio y plazos de cobro. */
const TERM_OPTIONS=[{id:'30',name:'30 días'},{id:'60',name:'60 días'},{id:'90',name:'90 días'}];
function offersFor(slotId){return (data.offers||[]).filter(o=>o.orderLineId===slotId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
function offerAudienceLabel(o){return ({all:'Todo el personal',fixed:'Fijos',eventual:'Eventuales',category:'Con la categoría '+(o.info?.category||''),workers:'Selección'})[o.audience]||'';}
function offerBlock(slotId){
 const o=offersFor(slotId).find(x=>x.status==='open');if(!o)return '';
 const res=Object.entries(o.responses||{}),yes=res.filter(([,r])=>r.answer==='yes'),no=res.filter(([,r])=>r.answer==='no');
 return `<div class="offer-box"><div class="offer-head"><div><span class="eyebrow">OFRECIDO A ${esc(offerAudienceLabel(o).toUpperCase())}</span><strong>${yes.length} interesado${yes.length===1?'':'s'} · ${no.length} no pueden · ${o.targets.length-res.length} sin responder</strong><small>Enviado ${stamp(o.createdAt)} por ${esc(o.createdByName||'Gestoría')}. Nadie queda asignado hasta que elijas.</small></div><button class="btn small" data-action="offer-cancel" data-id="${esc(o.id)}">Retirar oferta</button></div>
 ${yes.length?`<div class="offer-yes">${yes.sort((a,b)=>a[1].at.localeCompare(b[1].at)).map(([wid,r])=>{const w=find('workers',wid);return `<div class="offer-person">${w?avatar(w,36):''}<div class="grow"><b>${esc(w?.name||r.name)}</b><small>Respondió ${stamp(r.at)}</small></div><button class="btn primary small" data-action="picker-assign" data-id="${esc(wid)}">Asignar</button></div>`;}).join('')}</div>`:'<p class="footnote">Todavía nadie ha dicho que puede. Las respuestas aparecen aquí en cuanto llegan.</p>'}</div>`;
}
function offerModal(slotId){
 const l=find('orderLines',slotId);if(!l)return;const category=find('tariffs',l.categoryId)?.name||l.role||'';
 const withAccess=new Set(list('users').filter(u=>u.active&&u.role==='worker'&&u.workerId).map(u=>u.workerId));
 const oFrom=Date.parse(l.date+'T'+l.start+':00Z'),oTo=Date.parse((l.endDate||l.date)+'T'+l.end+':00Z'),already=new Set(list('assignments').filter(a=>!a.archived&&a.status!=='rejected'&&oFrom<Date.parse((a.endDate||a.date)+'T'+a.end+':00Z')&&oTo>Date.parse(a.date+'T'+a.start+':00Z')).map(a=>a.workerId));
 const ws=list('workers').filter(w=>w.active!==false&&withAccess.has(w.id)&&!already.has(w.id)),wc=ws.filter(w=>hasCategory(w,category));
 const cnt={all:wc.length,fixed:wc.filter(isFixed).length,eventual:wc.filter(w=>!isFixed(w)).length,category:wc.length,urgent:ws.length};
 modal('Ofrecer el puesto',`<form id="editor"><div class="picker-slot"><div><span class="eyebrow">${esc(category)}</span><strong>${esc(name('services',l.serviceId))}</strong><small>${fmt(l.date)} · ${l.start}–${l.end}${l.serviceType?' · '+esc(l.serviceType):''}</small></div></div>
 <p class="footnote">Les llega una notificación con el servicio. Quien pueda pulsa «Me interesa» y tú decides a quién asignarlo. No se envía a quien ya trabaja en ese horario${already.size?' ('+already.size+')':''}. Si no es urgente, solo a quien tiene la categoría abierta.</p>
 <div class="offer-aud">${[['category','Con esta categoría abierta'],['fixed','Todos los fijos'],['eventual','Todos los eventuales'],['all','Todo el personal'],['workers','Elegir personas']].map(([k,t],i)=>`<label class="offer-opt"><input type="radio" name="audience" value="${k}" ${i===0?'checked':''}><span><b>${t}</b><small>${k==='workers'?'Selecciona abajo':cnt[k]+' con la categoría'}</small></span></label>`).join('')}</div>
 <div id="offer-people" hidden><div class="searchbox">${icon('search')}<input id="offer-search" placeholder="Buscar…"></div><div class="offer-pick">${ws.sort((a,b)=>a.name.localeCompare(b.name)).map(w=>`<label data-n="${esc(normCat(w.name+' '+(w.categories||[]).join(' ')))}"><input type="checkbox" name="w" value="${esc(w.id)}">${avatar(w,32)}<span><b>${esc(w.name)}</b> <small>${esc(contractLabel(w))}${(w.categories||[]).length?' · '+esc(w.categories.join(', ')):''}</small></span></label>`).join('')}</div></div>
 <label class="wide">Mensaje (opcional)<textarea name="message" maxlength="500" placeholder="Ej.: Urgente, se paga dieta."></textarea></label>
 <label class="offer-urgent wide"><input type="checkbox" name="urgent"> <span><b>Urgente · a todo el personal (${cnt.urgent})</b><small>Se envía a todos, tengan o no la categoría. Avisa cada 5 minutos y sale en su inicio hasta que se cubra el puesto.</small></span></label>
 <div class="form-error" hidden></div><div class="form-footer"><button type="button" class="btn" data-action="close">Cancelar</button><button class="btn primary" type="submit">Enviar oferta</button></div></form>`);
 const f=$('#editor');f.querySelectorAll('[name=audience]').forEach(r=>r.onchange=()=>{$('#offer-people').hidden=f.elements.audience.value!=='workers';});
 f.elements.urgent.onchange=()=>{const u=f.elements.urgent.checked;f.querySelector('.offer-aud').classList.toggle('disabled',u);f.querySelectorAll('[name=audience]').forEach(x=>x.disabled=u);if(u)$('#offer-people').hidden=true;else $('#offer-people').hidden=f.elements.audience.value!=='workers';};
 $('#offer-search').oninput=e=>{const q=normCat(e.target.value);f.querySelectorAll('.offer-pick label').forEach(x=>x.hidden=q&&!x.dataset.n.includes(q));};
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.form-error');err.hidden=true;try{const audience=f.elements.audience.value,workerIds=[...f.querySelectorAll('[name=w]:checked')].map(x=>x.value);if(audience==='workers'&&!workerIds.length)throw new Error('Selecciona al menos una persona.');const r=await api('offer-create',{orderLineId:slotId,audience,workerIds,message:f.elements.message.value,urgent:f.elements.urgent.checked});await load();toast('Oferta enviada a '+r.record.targets.length+' trabajador(es)');assignPicker(slotId);}catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false;}};
}
function offersPanel(){
 const open=(data.offers||[]).filter(o=>o.status==='open');if(!open.length)return '';
 return `<div class="panel"><div class="panel-head"><div><h3>Huecos ofrecidos</h3><p>Respuestas del personal. Pulsa para elegir a quién asignar.</p></div></div>${open.map(o=>{const yes=Object.values(o.responses||{}).filter(r=>r.answer==='yes').length;return `<div class="list-item"><div class="grow"><p>${esc(o.info.serviceName)} · ${esc(o.info.category)}</p><small>${fmt(o.info.date)} · ${o.info.start}–${o.info.end} · ${esc(offerAudienceLabel(o))}</small></div><span class="badge ${yes?'confirmed':'pending'}">${yes} interesado${yes===1?'':'s'}</span><button class="btn small" data-action="assign-slot" data-id="${esc(o.orderLineId)}">Elegir</button></div>`;}).join('')}</div>`;
}
/* Actividad de Gestoría por servicio */
let activityLimit=20;
async function activityPage(){
 $('#page-actions').innerHTML='';$('#content').innerHTML='<p class="panel-empty">Cargando actividad…</p>';
 try{const {groups}=await api('activity-by-service',{limit:activityLimit});if(page!=='audit')return;
  const L={...HISTORY_ACTIONS,create:'Creado',update:'Modificado'};
  $('#content').innerHTML=(groups||[]).map(g=>`<details class="panel act-group" ${g.count?'':''}><summary><div class="grow"><strong>${esc(g.service.name)}</strong><small>${esc(g.service.client)} · ${fmt(g.service.date)}${g.service.endDate&&g.service.endDate!==g.service.date?' – '+fmt(g.service.endDate):''}</small></div><div class="act-who">${g.quote?`<span>Presupuesto <b>${esc(g.quote.preparedBy||'—')}</b></span>`:'<span class="muted">Sin presupuesto</span>'}<span>Servicio <b>${esc(g.serviceCreatedBy||'—')}</b></span><span>Cierre <b>${esc(g.closedBy||'—')}</b></span></div><span class="badge issued">${g.count} cambios</span></summary>
  ${g.entries.length?'<div class="history-list">'+g.entries.map(e=>`<div class="history-item"><span class="history-time">${new Date(e.time).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span><span class="history-dot"></span><div><p><b>${esc(e.name)}</b> · ${esc(L[e.action]||e.action)} <small class="history-kind">${esc(HISTORY_KINDS[e.kind]||e.kind)}${e.subject?' · '+esc(e.subject):''}</small></p>${e.detail?`<small>${esc(e.action==='update'?'Cambió '+e.detail.split(',').map(x=>HISTORY_FIELDS[x]||x).join(', '):e.detail)}</small>`:''}</div></div>`).join('')+'</div>':'<p class="footnote">Sin cambios de Gestoría registrados.</p>'}<div class="act-foot"><button class="btn small" data-action="open-service" data-id="${esc(g.service.id)}">Abrir servicio</button></div></details>`).join('')+(groups.length>=activityLimit?`<div class="form-footer"><button class="btn" data-action="activity-more">Ver más servicios</button></div>`:'');
 }catch(e){$('#content').innerHTML='<p class="error">'+esc(e.message)+'</p>';}
}

/* v30 · Líneas de puesto: horario con colores de fichaje, gestionar, duplicar y eliminar. */
const madridHMd=iso=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(iso)),g=t=>p.find(x=>x.type===t)?.value;return {day:g('year')+'-'+g('month')+'-'+g('day'),hm:(g('hour')==='24'?'00':g('hour'))+':'+g('minute')};};
const hmMin=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
function nowMadrid(){return madridHMd(new Date().toISOString());}
function slotPassed(date,t){const n=nowMadrid();return n.day>date||(n.day===date&&n.hm>=t);}
function clockChips(p,a){
 const endDate=p.endDate||p.date,start=a?.start||p.start,end=a?.end||p.end;
 let sCls='idle',sTxt='',eCls='idle',eTxt='';
 if(a&&a.noShow){sCls='bad';sTxt='No presentado';}
 else if(a&&a.checkIn){const ci=madridHMd(a.checkIn),late=(ci.day>a.date?1440:ci.day<a.date?-1440:0)+hmMin(ci.hm)-hmMin(start);sCls=late>15?'late':'ok';sTxt='Entrada '+ci.hm+(late>15?' · '+late+' min tarde':'');}
 else if(a&&slotPassed(a.date,start)){sCls='bad';sTxt='Sin fichar';}
 if(a&&a.checkOut){eCls='ok';eTxt='Salida '+madridHMd(a.checkOut).hm;}
 else if(a&&!a.noShow&&slotPassed(end<=start?new Date(Date.parse(a.date+'T12:00:00Z')+864e5).toISOString().slice(0,10):a.date,end)){eCls='bad';eTxt='Sin salida';}
 /* v86 · en grande, las horas del coordinador (horario que haya puesto o horas reales de Crew Control), al momento; debajo, el fichaje. */
 const ds=a?.coordStart||start,de=a?.coordEnd||end,changed=ds!==p.start||de!==p.end;
 const note=[sTxt,eTxt].filter(Boolean).join(' · ');
 return '<div class="clock-chips"><span class="cchip '+sCls+(changed?' coord':'')+'" title="'+esc(changed?'Hora del coordinador (prevista '+p.start+')':'Inicio previsto')+'">'+esc(ds)+'</span><span class="cchip '+eCls+(changed?' coord':'')+'" title="'+esc(changed?'Hora del coordinador (prevista '+p.end+')':'Fin previsto')+'">'+esc(de)+'</span></div>'+(note?'<small class="cchip-txt">'+esc(note)+'</small>':'')+(changed?'<small class="cchip-txt">Previsto '+esc(p.start)+'–'+esc(p.end)+'</small>':'')+'<small>'+esc(fmt(p.date))+(p.team?' · '+esc(p.team):'')+'</small>';
}
function lineModal(lineId){
 const p=find('orderLines',lineId);if(!p)return;const a=list('assignments').find(x=>x.orderLineId===p.id&&!x.archived&&x.status!=='rejected'),w=a?find('workers',a.workerId):null;
 modal('Puesto · '+(p.role||''),`<form id="editor"><div class="picker-slot"><div><span class="eyebrow">${esc(p.serviceType||'Puesto')}</span><strong>${esc(name('services',p.serviceId))}</strong><small>${fmt(p.date)} · ${esc(p.team||'Principal')}</small></div></div>
 <div class="line-worker">${w?`${avatar(w,44)}<div class="grow"><b>${esc(w.name)}</b><small>${badge(a.status)}</small></div><button type="button" class="btn small" data-action="line-change" data-id="${esc(p.id)}">Cambiar trabajador</button><button type="button" class="btn small" data-action="line-unassign" data-id="${esc(p.id)}">Quitar</button>`:`<div class="grow"><b>Sin trabajador</b><small>Este puesto está sin cubrir.</small></div><button type="button" class="btn primary small" data-action="assign-slot" data-id="${esc(p.id)}">Asignar</button>`}</div>
 ${a?`<div class="line-clock">${clockChips(p,a)}</div>`:''}
 <div class="form-grid">${select('categoryId','Categoría',list('tariffs').filter(t=>t.active!==false&&(t.schedule||'Tarifa estándar 2026')===(find('services',p.serviceId)?.tariffSchedule||'Tarifa estándar 2026')).sort(catSort).map(t=>({id:t.id,name:t.name})),p.categoryId)}${field('start','Inicio',a?.start||p.start,'time','required')}${field('end','Fin',a?.end||p.end,'time','required')}${field('pause','Pausa (horas)',a?.pause??p.pause??0,'number','min="0" max="8" step="1"')}<label>Dietas<select name="dietCount">${[[0,'Sin dietas'],[1,'1 dieta'],[2,'2 dietas'],[3,'3 dietas']].map(([n,l])=>`<option value="${n}" ${Number(a?a.dietCount||0:(p.diets?1:0))===n?'selected':''}>${l}</option>`).join('')}</select></label></div>
 ${a&&isRunnerCat(find('tariffs',p.categoryId)?.name||p.role)?vehicleChoiceHTML('vehicleId',a,a.vehicle||'',a.id):''}<p class="footnote">${a?.checkIn?'Este turno ya tiene fichaje: el horario previsto no cambia las horas fichadas.':'Cambia la categoría, el horario y las dietas solo de este puesto.'}${a?' Si cambias la categoría se aplican los precios de la nueva categoría.':''}</p>
 <div class="form-error" hidden></div><div class="form-footer line-foot"><button type="button" class="btn danger" data-action="line-delete" data-id="${esc(p.id)}">${icon('trash')}Eliminar puesto</button><span class="grow"></span><button type="button" class="btn" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>`);
 const f=$('#editor');f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.form-error');err.hidden=true;try{const d=Object.fromEntries(new FormData(f));
  if(sfHours({start:d.start,end:d.end,pause:d.pause})>12&&!confirm('⚠️ CONFORME: este turno tiene más de 12 h de trabajo. ¿Guardarlo igualmente?'))return;
  await api('line-update',{id:p.id,categoryId:d.categoryId,start:d.start,end:d.end,pause:d.pause,diets:Number(d.dietCount)>0,dietCount:a?d.dietCount:''});
  if(a&&'vehicleId' in d&&(d.vehicleId||'')!==(a.vehicle||''))await api('assignment-vehicle',{id:a.id,vehicleId:d.vehicleId});
  $('#modal').close();await load();toast('Puesto actualizado');}catch(ex){err.className='form-error error';err.textContent=ex.message;err.hidden=false;}};
}
async function lineUnassign(lineId,thenPick,quick){
 const a=list('assignments').find(x=>x.orderLineId===lineId&&!x.archived&&x.status!=='rejected');if(!a)return;
 if(!quick&&!confirm(thenPick?'Se quitará a '+name('workers',a.workerId)+' de este puesto para elegir a otra persona. ¿Seguir?':'¿Quitar a '+name('workers',a.workerId)+' de este puesto?'))return;
 try{await api('archive',{kind:'assignments',id:a.id,revision:a.revision});await load();toast('Trabajador retirado del puesto');if(thenPick)assignPicker(lineId);else{$('#modal').close();}}catch(e){toast(e.message,true);}
}
async function lineDelete(lineId){
 const p=find('orderLines',lineId),a=list('assignments').find(x=>x.orderLineId===lineId&&!x.archived&&x.status!=='rejected');if(!p)return;
 if(!confirm('¿Eliminar este puesto de '+(p.role||'')+'?'+(a?' También se quitará a '+name('workers',a.workerId)+'.':'')))return;
 try{await api('line-delete',{id:lineId});if($('#modal').open)$('#modal').close();await load();toast('Puesto eliminado');}catch(e){toast(e.message,true);}
}
async function lineDuplicate(lineId){
 const p=find('orderLines',lineId);if(!p?.blockId)return toast('Este puesto no pertenece a un bloque.',true);
 try{await api('service-block-add-positions',{blockId:p.blockId,categories:[{categoryId:p.categoryId,quantity:1}]});await load();toast('Añadido otro puesto de '+(p.role||'')+' al bloque');}catch(e){toast(e.message,true);}
}

/* v31 · Coordinador del bloque: solo personal asignado al servicio ese día, con buscador de fotos. */
const isCrewHeadName=r=>String(r||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'').includes('crewhead');
function blockCoordinatorId(block){return block.coordinatorId||list('serviceBlockOperators').find(o=>o.blockId===block.id&&o.kind==='coordinator')?.userId||'';}
function blockCrewHeads(block){const days=new Set();let d=block.date;while(d&&d<=(block.endDate||block.date)){days.add(d);d=new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10);}
 return [...new Set(list('assignments').filter(a=>a.serviceId===block.serviceId&&a.status!=='rejected'&&isCrewHeadName(a.role)&&days.has(a.date)).map(a=>a.workerId))];}
function coordinatorLabel(block){const cid=blockCoordinatorId(block),u=cid?find('users',cid):null,w=u?.workerId?find('workers',u.workerId):null;return u?(w?.name||u.name)+(w?.phone?' · '+w.phone:''):'';}
/* v233 · NOVA IA propone coordinador cuando el turno no tiene Crew Head, según su experiencia */
function coordSuggest(block,limit=2){
 if(blockCrewHeads(block).length)return [];
 const days=new Set();let d=block.date;while(d&&d<=(block.endDate||block.date)){days.add(d);d=new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10);}
 const svc=find('services',block.serviceId)||{},t=day(),I=fitIdx();
 const ids=[...new Set(list('assignments').filter(a=>a.serviceId===block.serviceId&&a.status!=='rejected'&&!a.archived&&days.has(a.date)).map(a=>a.workerId))];
 const coordBlocks=list('serviceBlocks').filter(b=>b.date<t);
 return ids.map(wid=>{const w=find('workers',wid),u=list('users').find(x=>x.workerId===wid&&x.active&&x.role==='worker');if(!w||!u)return null;
  const mine=I.byW.get(wid)||[],sc=(data.workerScores||{})[wid];
  const asCoord=coordBlocks.filter(b=>blockCoordinatorId(b)===u.id).length,asCH=mine.filter(a=>isCrewHeadName(a.role)).length;
  const att=mine.map(a=>Number(a.ratingActitud||0)).filter(v=>v>0),attAvg=att.length?att.reduce((x,y)=>x+y,0)/att.length:0;
  const withC=svc.clientId?mine.filter(a=>(find('services',a.serviceId)||{}).clientId===svc.clientId).length:0;
  const since=new Date(Date.now()-180*864e5).toLocaleDateString('en-CA'),ns=mine.filter(a=>a.noShow&&a.date>=since).length;
  if(ns>=2||(sc&&sc.rated>=3&&sc.avg<5))return null;
  const pts=asCoord*1.5+asCH*1.2+Math.min(mine.length,60)/10+(sc&&sc.rated?sc.avg/2:2.5)+(attAvg>=4.5?1:0)+Math.min(withC,5)*.4-ns*2;
  const why=[asCoord?`ha coordinado ${asCoord} ${asCoord>1?'turnos':'turno'}`:'',asCH?`${asCH} ${asCH>1?'veces':'vez'} Crew Head`:'',`${mine.length} turnos hechos`,sc&&sc.rated?`nota ${sc.avg.toLocaleString('es-ES')}/10`:'',attAvg>=4.5?'muy buena actitud':'',withC?`conoce al cliente (${withC})`:''].filter(Boolean);
  return {w,u,pts,why};}).filter(Boolean).sort((a,b)=>b.pts-a.pts).slice(0,limit);
}
let coordPickBlock='',coordPickQuery='';
function coordinatorPicker(blockId){
 const block=find('serviceBlocks',blockId);if(!block)return;coordPickBlock=blockId;
 const days=new Set();let d=block.date;while(d&&d<=(block.endDate||block.date)){days.add(d);d=new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10);}
 const inBlock=new Set(list('orderLines').filter(l=>l.blockId===block.id).map(l=>l.id));
 const rows=list('assignments').filter(a=>a.serviceId===block.serviceId&&a.status!=='rejected'&&days.has(a.date));
 const byWorker=new Map();for(const a of rows){const cur=byWorker.get(a.workerId)||{workerId:a.workerId,roles:new Set(),here:false};cur.roles.add(a.role);if(inBlock.has(a.orderLineId))cur.here=true;byWorker.set(a.workerId,cur);}
 const cid=blockCoordinatorId(block),q=normCat(coordPickQuery);
 const people=[...byWorker.values()].map(x=>({...x,w:find('workers',x.workerId),u:list('users').find(u=>u.workerId===x.workerId&&u.active&&u.role==='worker'),crew:[...x.roles].some(isCrewHeadName)})).filter(x=>x.w&&(!q||normCat(x.w.name+' '+[...x.roles].join(' ')).includes(q)))
  .sort((a,b)=>(b.here-a.here)||(b.crew-a.crew)||a.w.name.localeCompare(b.w.name));
 const curU=cid?find('users',cid):null,curW=curU?.workerId?find('workers',curU.workerId):null;
 modal('Coordinador del turno',`<div class="picker-slot"><div><span class="eyebrow">${esc(block.serviceType||'Turno')}</span><strong>${esc(name('services',block.serviceId))}</strong><small>${fmt(block.date)}</small></div></div>
 <p class="footnote">Solo puede coordinar alguien asignado a este servicio ese día. El personal del turno verá su nombre y teléfono. Un Crew Head ya tiene Crew Control de todo el servicio ese día; nómbralo aquí solo si quieres que salga como coordinador del turno.</p>
 ${curU?`<div class="line-worker">${curW?avatar(curW,44):''}<div class="grow"><b>${esc(curW?.name||curU.name)}</b><small>Coordinador actual${curW?.phone?' · '+esc(curW.phone):''}</small></div><button class="btn small" data-action="coord-pick-clear" data-id="${esc(block.id)}">Quitar</button></div>`:''}
 ${(()=>{const sg=cid?[]:coordSuggest(block);return sg.length?`<div class="fit-suggest"><div class="fit-h"><b>Propuesta de NOVA IA</b><small>Este turno no tiene Crew Head: quién tiene más experiencia para coordinarlo</small></div>${sg.map(x=>`<div class="fit-row">${avatar(x.w,38)}<div class="grow"><strong>${esc(x.w.name)}</strong><small>${esc(x.why.join(' · '))}</small></div><button class="btn small primary" data-action="coord-pick" data-id="${esc(x.u.id)}">Nombrar</button></div>`).join('')}</div>`:'';})()}
 <div class="searchbox picker-search">${icon('search')}<input id="coord-pick-search" placeholder="Buscar por nombre o categoría…" value="${esc(coordPickQuery)}"></div>
 <div class="picker-list">${people.length?people.map(x=>`<button class="picker-row ${x.u?'':'disabled'} ${x.u?.id===cid?'current':''}" ${x.u?`data-action="coord-pick" data-id="${esc(x.u.id)}"`:'disabled'}>${avatar(x.w,48)}<span class="grow"><b>${esc(x.w.name)}</b><small>${esc([...x.roles].join(' · '))}${x.w.phone?' · '+esc(x.w.phone):''}</small></span>${x.crew?'<span class="badge issued">Crew Head</span>':''}${x.here?'<span class="badge confirmed">En este turno</span>':''}${x.u?'':'<span class="badge unavailable">Sin acceso a la app</span>'}</button>`).join(''):empty('Nadie asignado todavía','Asigna primero el personal del servicio; luego elige aquí quién coordina.')}</div>
 <div class="form-footer"><button class="btn" data-action="close">Cerrar</button></div>`);
 const s=$('#coord-pick-search');s.oninput=e=>{coordPickQuery=e.target.value;const pos=e.target.selectionStart;coordinatorPicker(blockId);const n=$('#coord-pick-search');n.focus();n.setSelectionRange(pos,pos);};
}
async function setBlockCoordinator(blockId,userId){
 try{await api('block-coordinator-set',{blockId,userId});await load();toast(userId?'Coordinador asignado':'Coordinador quitado');coordinatorPicker(blockId);}catch(e){toast(e.message,true);}
}

/* v32 · Control interno del trabajador (solo Gestoría): valoración media, notas, bloqueo por sanción y clientes que lo vetan. */
function workerSanctioned(w,date){return !!(w?.sanction?.active&&(!w.sanction.until||!date||w.sanction.until>=date));}
function workerVetoed(w,serviceId){const s=find('services',serviceId);return !!(s&&Array.isArray(w?.vetoedClients)&&w.vetoedClients.includes(s.clientId));}
function workerRatings(id){
 const rows=list('assignments').filter(a=>a.workerId===id),avg=k=>{const v=rows.map(a=>Number(a[k]||0)).filter(n=>n>0);return v.length?{v:v.reduce((x,y)=>x+y,0)/v.length,n:v.length}:null;};
 return {u:avg('ratingUniformidad'),a:avg('ratingActitud'),p:avg('ratingPuntualidad'),g:avg('rating')};
}
function starBar(x){if(!x)return '<em class="wr-none">Sin valorar</em>';const r=Math.round(x.v*2)/2;return '<span class="wr-stars" title="'+x.v.toFixed(2)+'">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=r?'on':i-.5===r?'half':'')+'">★</i>').join('')+'</span><b>'+x.v.toFixed(1).replace('.',',')+'</b><small>'+x.n+' turno'+(x.n===1?'':'s')+'</small>';}
function workerControlSection(w){
 const r=workerRatings(w.id),sc=w.sanction||{},vet=(w.vetoedClients||[]).map(id=>find('clients',id)).filter(Boolean);
 const others=list('clients').filter(c=>!(w.vetoedClients||[]).includes(c.id)).sort((a,b)=>a.name.localeCompare(b.name));
 return `<section class="panel pad wp-control"><div class="wp-section-head"><div><h3>Valoración y control interno</h3><p class="footnote">Solo lo ve Gestoría. El trabajador no ve notas, bloqueos ni vetos.</p></div></div>
 <div class="wr-grid"><div><span>Uniformidad</span>${starBar(r.u)}</div><div><span>Actitud</span>${starBar(r.a)}</div><div><span>Puntualidad</span>${starBar(r.p)}</div><div class="wr-total"><span>Media general</span>${starBar(r.g)}</div></div>
 <div class="wc-cols">
  <div><label class="wc-label">Comentarios internos <small>(se ven al asignarle un turno)</small></label><textarea id="wc-notes" maxlength="3000" placeholder="Ej.: muy bueno en montajes; no ponerle de noche.">${esc(w.internalNotes||'')}</textarea><button class="btn small" data-action="wc-save-notes" data-id="${esc(w.id)}">Guardar comentarios</button></div>
  <div class="wc-block ${sc.active?'on':''}"><label class="wc-label">Bloqueo de disponibilidad</label>
   ${sc.active?`<p class="wc-status">🔒 Bloqueado ${sc.until?'hasta el '+fmt(sc.until):'sin fecha de fin'}${sc.reason?' · '+esc(sc.reason):''}</p><small class="muted">Desde ${stamp(sc.since)} por ${esc(sc.by||'Gestoría')}</small><button class="btn small" data-action="wc-unblock" data-id="${esc(w.id)}">Quitar bloqueo</button>`:
   `<p class="footnote">No se le podrá asignar ni ofrecer ningún turno mientras esté bloqueado.</p><div class="wc-row"><input type="date" id="wc-until" min="${day()}" title="Hasta (vacío = indefinido)"><input id="wc-reason" placeholder="Motivo (interno)" maxlength="300"></div><button class="btn small danger" data-action="wc-block" data-id="${esc(w.id)}">Bloquear</button>`}
  </div>
  <div><label class="wc-label">Clientes que lo tienen vetado</label>
   <div class="wc-chips">${vet.length?vet.map(c=>`<span class="wc-chip">${esc(c.name)}<button data-action="wc-veto-remove" data-id="${esc(w.id)}" data-client="${esc(c.id)}" aria-label="Quitar veto"><svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></span>`).join(''):'<span class="muted">Ninguno</span>'}</div>
   ${others.length?`<div class="wc-row"><select id="wc-veto-add"><option value="">Añadir cliente…</option>${others.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select><button class="btn small" data-action="wc-veto-add" data-id="${esc(w.id)}">Vetar</button></div>`:''}
  </div>
 </div></section>`;
}
async function workerAdmin(id,patch,msg){try{await api('worker-admin',{id,...patch});await load();toast(msg);}catch(e){toast(e.message,true);}}

let workerTab='active';
function workerHistoric(w){if(w.active===false||w.archived)return true;const u=list('users').find(x=>x.workerId===w.id);return !!(u&&u.active===false);}
let workerSort='since',workerSortDir=-1;
document.addEventListener('submit',async e=>{if(e.target.id!=='ft-form')return;e.preventDefault();try{await api('fixed-target',{amount:Number(e.target.elements.amount.value)});await load();toast('Objetivo mensual guardado');}catch(x){toast(x.message,true);}});
/* v156 · seguimiento del objetivo mensual de los fijos indefinidos */
const indefiniteWorkers=()=>list('workers').filter(w=>w.contractType==='indefinite'&&w.active!==false&&!w.external);
const fixedBehindCount=()=>indefiniteWorkers().filter(w=>['bad','plan'].includes(fixedProgress(w).status)).length;
function fixedTargetHTML(){
 const ws=indefiniteWorkers().map(w=>({w,p:fixedProgress(w)})).sort((a,b)=>b.p.gap-a.p.gap);
 const t=monthTarget(),today=new Date(),label=today.toLocaleDateString('es-ES',{month:'long',year:'numeric'});
 const st={ok:['Cumplido','ok'],good:['Va al día','good'],plan:['Por debajo · lo cubre lo asignado','plan'],bad:['Por debajo','bad']};
 const p0=ws[0]?.p;
 return `<div class="panel ft-panel"><div class="ft-head"><div><h3>Objetivo mensual de los fijos indefinidos · ${esc(label)}</h3></div>
  <form class="ft-target" id="ft-form"><label>Objetivo mensual<input type="number" name="amount" min="0" step="50" value="${t}"> €</label><button class="btn small" type="submit">Guardar</button></form></div>
  ${ws.length?`<div class="table-wrap"><table class="ft-table"><thead><tr><th>Trabajador</th><th>Realizado</th><th>Debería llevar hoy</th><th>Diferencia</th><th>Asignado pendiente</th><th>Le falta</th><th>Estado</th></tr></thead><tbody>${ws.map(({w,p})=>`<tr class="ft-${p.status}"><td><button class="worker-cell" data-action="view" data-kind="workers" data-id="${esc(w.id)}">${avatar(w,32)}<span><strong>${esc(w.name)}</strong><small>${p.hours.toLocaleString('es-ES')} h realizadas</small></span></button></td>
   <td><b>${euro(p.done)}</b><small class="ft-proj">→ ${euro(p.projected)} con lo asignado</small><div class="ft-bar"><em style="width:${Math.min(100,Math.round(p.projected/(p.target||1)*100))}%"></em><span style="width:${Math.min(100,Math.round(p.done/(p.target||1)*100))}%"></span><i style="left:${Math.min(100,Math.round(p.pace/(p.target||1)*100))}%"></i></div></td>
   <td>${euro(p.pace)}</td><td class="${p.gap>0?'neg':'pos'}">${p.gap>0?'−'+euro(p.gap):'+'+euro(-p.gap)}</td><td>${euro(p.planned)}</td>
   <td>${p.left>0?`${euro(p.left)}<small>≈ ${p.hoursLeft} h más</small>`:'<span class="pos">Cubierto</span>'}</td><td><span class="ft-st ${st[p.status][1]}">${st[p.status][0]}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty"><p>No hay trabajadores con contrato indefinido.</p></div>'}
  <p class="footnote"><span class="ft-legend"><span class="c"></span>Realizado <span class="a"></span>Con lo asignado <span class="m"></span>Debería llevar hoy</span></p>
  ${ws.length?`<div class="ft-cards">${ws.map(({w,p})=>`<button type="button" class="ft-card ft-${p.status}" data-action="view" data-kind="workers" data-id="${esc(w.id)}"><div class="ft-c-top">${avatar(w,40)}<span class="ft-c-name"><strong>${esc(w.name)}</strong><small>${p.hours.toLocaleString('es-ES')} h realizadas</small></span><span class="ft-st ${st[p.status][1]}">${st[p.status][0]}</span></div>
   <div class="ft-bar"><em style="width:${Math.min(100,Math.round(p.projected/(p.target||1)*100))}%"></em><span style="width:${Math.min(100,Math.round(p.done/(p.target||1)*100))}%"></span><i style="left:${Math.min(100,Math.round(p.pace/(p.target||1)*100))}%"></i></div>
   <div class="ft-c-nums"><span><small>Realizado</small><b>${euro(p.done)}</b></span><span><small>Debería llevar</small><b>${euro(p.pace)}</b></span><span><small>Le falta</small><b class="${p.left>0?'neg':'pos'}">${p.left>0?euro(p.left):'Cubierto'}</b></span></div></button>`).join('')}</div>`:''}</div>`;}

const scoreOf=id=>(data.workerScores||{})[id]||{points:0,avg:0,rated:0,fails:0,unrated:0};
function sortWorkers(list){const k=workerSort,d=workerSortDir;return list.slice().sort((a,b)=>{
 if(k==='name')return String(a.name).localeCompare(String(b.name),'es');
 if(k==='since')return workerSince(a).localeCompare(workerSince(b));
 if(k==='month')return (monthMoney(a).projected-monthMoney(b).projected)*d||String(a.name).localeCompare(String(b.name),'es');
 const x=scoreOf(a.id),y=scoreOf(b.id);return ((x[k]||0)-(y[k]||0))*d||(y.rated-x.rated)||String(a.name).localeCompare(String(b.name),'es');});}
/* v160 · «Este mes» para todos: bruto realizado → con lo programado (sin mínimo). */
let monthCache=null,monthCacheKey=null;
function monthMoney(w){const k=data.assignments;if(monthCacheKey!==k){monthCache=new Map();monthCacheKey=k;}if(!monthCache.has(w.id))monthCache.set(w.id,fixedProgress(w));return monthCache.get(w.id);}
/* v161 · la barra se mide contra los 1.400 € del mes: objetivo para indefinidos, límite orientativo para el resto (contrato). */
function monthCell(w){const p=monthMoney(w),ind=w.contractType==='indefinite';if(!p.projected)return `<span class="mo-cell none"><b>—</b><small>Sin turnos este mes</small><span class="mo-bar"></span></span>`;
 const pct=x=>Math.min(100,Math.round(x/(p.target||1)*100)),over=!ind&&p.projected>p.target,near=!ind&&!over&&p.projected>=p.target*.85;
 return `<span class="mo-cell ${over?'over':near?'near':''}" title="${esc('Realizado '+euro(p.done)+' · con lo programado '+euro(p.projected)+' · '+(ind?'objetivo ':'límite ')+euro(p.target)+' · '+p.hours.toLocaleString('es-ES')+' h realizadas')}"><b>${euro(p.done)}</b><small>→ ${euro(p.projected)} de ${euro(p.target)}${ind?' (objetivo)':over?' · supera el límite':near?' · cerca del límite':''}</small><span class="mo-bar"><em style="width:${pct(p.projected)}%"></em><span style="width:${pct(p.done)}%"></span></span></span>`;}
function scoreCell(w){const sc=scoreOf(w.id);if(!sc.rated)return `<span class="score-cell none"><b>—</b><small>${sc.unrated?sc.unrated+' sin valorar':'Sin turnos valorados'}</small></span>`;
 const cls=sc.avg>=8?'top':sc.avg>=6?'mid':'low';
 return `<span class="score-cell ${cls}" title="${esc(sc.rated+' turnos valorados · nota media '+sc.avg.toLocaleString('es-ES')+'/10'+(sc.fails?' · '+sc.fails+' suspendidos':'')+(sc.unrated?' · '+sc.unrated+' sin valorar':''))}"><b>${sc.points.toLocaleString('es-ES')} pts</b><small>Nota ${sc.avg.toLocaleString('es-ES')} · ${sc.rated} turnos${sc.fails?` · <em>${sc.fails} susp.</em>`:''}</small></span>`;}
function collection(){const rows=filtered(page);let html='';const tr=c=>`<tr>${c.map(s=>`<td>${s}</td>`).join('')}</tr>`;
 /* v145 · el servicio se abre pulsando cualquier parte de la fila */
 const trOpen=(id,c)=>`<tr class="row-open" data-action="open-service" data-id="${esc(id)}" tabindex="0" title="Abrir servicio">${c.map(s=>`<td>${s}</td>`).join('')}</tr>`;
 if(page==='tariffs')html=table(['Categoría','Grupo / Unidad','Pago bruto','Cliente','Mínimo',''],rows.map(r=>tr([`<strong>${esc(r.name)}</strong><small>${esc(r.id)}</small>`,esc(r.group)+'<small>'+esc(r.unit==='day'?'Por show/día':'Por hora')+'</small>',r.workerRate==null?'Pendiente':euro(r.workerRate),r.clientRate==null?'Pendiente':euro(r.clientRate),r.minHours+' h',action('edit','Modificar tarifa',r.id,'tariffs','edit')])));
  let wRows=rows;if(page==='workers'){const hist=rows.filter(workerHistoric).concat((data.workers||[]).filter(w=>w.archived&&!w.external&&(!query||String(w.name).toLowerCase().includes(String(query).toLowerCase()))));wRows=workerTab==='history'?hist:rows.filter(r=>!workerHistoric(r));html+=`<div class="seg-tabs"><button class="${workerTab==='active'?'on':''}" data-action="worker-tab" data-id="active">Plantilla activa <b>${rows.length-hist.length}</b></button><button class="${workerTab==='history'?'on':''}" data-action="worker-tab" data-id="history">Históricos <b>${hist.length}</b></button><button class="${workerTab==='external'?'on':''}" data-action="worker-tab" data-id="external">Externos <b>${externalWorkers().length}</b></button><button class="${workerTab==='target'?'on':''}" data-action="worker-tab" data-id="target">Objetivo fijos <b>${fixedBehindCount()}</b></button></div>`+(workerTab==='external'?externalsHTML():'')+(workerTab==='target'?fixedTargetHTML():'')+(workerTab==='history'?'<p class="footnote">Trabajadores que ya no están en la empresa: sin acceso a la app o dados de baja. No aparecen al asignar ni en las ofertas. Ábrelos para ver su historial o volver a darlos de alta.</p>':'');}
 /* v153 · ranking: puntos acumulados, nota media y turnos valorados (solo Gestoría). */
 if(page==='workers'&&!['external','target'].includes(workerTab))html+=`<div class="rank-bar"><span>Ordenar por</span>${[['since','Antigüedad'],['month','Este mes'],['points','Puntos'],['avg','Nota media'],['rated','Turnos valorados'],['name','Nombre']].map(([k,l])=>`<button class="${workerSort===k?'on':''}" data-action="worker-sort" data-id="${k}">${l}${workerSort===k&&k!=='since'&&k!=='name'?(workerSortDir<0?' ↓':' ↑'):''}</button>`).join('')}</div>`;
 if(['clients','workers'].includes(page)&&!(page==='workers'&&['external','target'].includes(workerTab)))html+=table(page==='workers'?['Trabajador','Este mes','Puntuación','Contacto','Especialidad','Estado','']:['Cliente','Contacto','NIF','Estado',''],(page==='workers'?sortWorkers(wRows):rows).map(r=>tr([...(page==='workers'?[null]:[]),page==='workers'?`<button class="worker-cell" data-action="view" data-kind="workers" data-id="${esc(r.id)}">${avatar(r,38)}<span><strong>${esc(r.name)}</strong><small>${contractLabel(r)} · ${esc(seniorityText(r).split(' · ')[0])}</small></span></button>`:`<strong>${esc(r.name)}</strong><small>${esc(r.email)}</small>`,esc(r.phone||'—'),esc(page==='workers'?r.specialty:r.taxId),badge(r.active===false?'unavailable':'available'),rowActions(r,page)].filter(x=>x!==null).map((c,i,arr)=>page==='workers'&&i===1?[monthCell(r),scoreCell(r),c]:[c]).flat())));
 if(page==='services')html=table(['Servicio','Fechas','Fase del servicio','Siguiente paso',''],rows.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).map(r=>{const ph=servicePhase(r);return trOpen(r.id,[`${r.ref?`<span class="ref-chip">${esc(r.ref)}</span>`:''}<button class="service-title-link" data-action="open-service" data-id="${esc(r.id)}">${esc(r.name)}</button>${r.clientChangeUnseen?'<span class="chg-tag">Cambios del cliente</span>':''}<small>${esc(name('clients',r.clientId))} · ${esc(r.venue)}</small>`,`${relDay(r.date)}${r.endDate!==r.date?`<small>hasta ${fmt(r.endDate)}</small>`:`<small>${r.start}–${r.end}</small>`}`,`${flowStepper(ph,true)}<small class="flow-label ${ph.tone}">${esc(ph.label)}</small>`,nextButton(ph)||'<span class="flow-ok">'+icon('check')+'Al día</span>',rowActions(r,page)]);}));
 if(page==='assignments')html=table(['Trabajador / Servicio','Horario','Equipo','Confirmación','Entrada / Salida',''],rows.map(r=>tr([`<strong>${esc(name('workers',r.workerId))}</strong><small>${esc(name('services',r.serviceId))}</small>`,`${fmt(r.date)}<small>${r.start}–${r.end} · ${r.hours} h</small>`,`${esc(r.team||'—')}<small>${esc(r.role)}</small>`,badge(r.status),`${stamp(r.checkIn)}<small>${stamp(r.checkOut)}</small>`,rowActions(r,page)])));
 if(page==='quotes')html=quotesListHTML(rows);
 else if(page==='invoices')html=table(['Documento','Cliente','Fecha / Vencimiento','Total',page==='quotes'?'Hecho por':'Pendiente','Estado',''],rows.map(r=>tr([`${page==='quotes'&&r.ref?`<span class="ref-chip">${esc(r.ref)}</span>`:''}<strong>${esc(r.number||(page==='quotes'&&r.ref?'Presupuesto '+r.ref:'Borrador'))}</strong>${r.autoDraft&&r.status==='draft'?'<span class="auto-chip">Preparada por NOVA · revisar y emitir</span>':''}<small>${esc(r.serviceName||name('services',r.serviceId))}${r.requestId?' · <b class="from-client">Área Clientes</b>':''}${r.status==='accepted'&&r.serviceId&&find('services',r.serviceId)?' · servicio creado':''}${r.status==='accepted'&&!(r.serviceId&&find('services',r.serviceId))?` · <button class="text-btn" data-action="quote-make-service" data-id="${esc(r.id)}">Crear servicio</button>`:''}</small>`,esc(name('clients',r.clientId)),`${fmt(r.date)}<small>${fmt(r.dueDate)}</small>`,euro(r.total),page==='invoices'?euro(r.total-r.paid):esc(responsibleName(r,'preparedBy')||'—'),badge(page==='invoices'&&r.status!=='draft'&&r.paid<r.total&&r.dueDate<day()?'overdue':r.status),rowActions(r,page)])));
 if(page==='expenses')html=table(['Concepto','Proveedor','Fecha','Servicio','Importe','Estado',''],rows.map(r=>tr([`<strong>${esc(r.name)}</strong>`,esc(r.supplier),fmt(r.date),esc(name('services',r.serviceId)),euro(r.amount),badge(r.status),rowActions(r,page)])));
 if(page==='users')html=table(['Usuario','Nombre','Acceso','Trabajador','Estado',''],rows.map(r=>tr([`<strong>${esc(r.username)}</strong>`,esc(r.name),esc(({manager:'Gestor',coordinator:'Coordinador',worker:'Trabajador'})[r.role]),esc(name('workers',r.workerId)),badge(r.active?'available':'unavailable'),rowActions(r,page)])));
 if(page==='documents')html=table(['Documento','Trabajador / Cliente','Tipo','Subido','Caducidad',''],rows.map(r=>tr([`<strong>${esc(r.name)}</strong><small>${(r.size/1024).toFixed(0)} KB</small>`,`${esc(name('workers',r.workerId))}<small>${esc(name('clients',r.clientId))}</small>`,esc(r.type),fmt(r.createdAt),r.expires?`${fmt(r.expires)} ${r.expires<day()?badge('overdue'):''}`:'—',`<a class="icon-btn" href="/api/office/document?id=${encodeURIComponent(r.id)}" title="Descargar" aria-label="Descargar ${esc(r.name)}">${icon('download')}</a>`])));
 const scopeTabs=page==='services'&&manager()?(()=>{const phases=list('services').map(servicePhase);return `<div class="segmented flow-tabs">${FLOW_TABS.map(([k,l])=>{const n=phases.filter(ph=>phaseMatches(ph,k)).length;return `<button class="${serviceScope===k?'selected':''}" data-action="svc-scope" data-scope="${k}">${l}<b>${n}</b></button>`;}).join('')}</div>`;})():'';
 $('#content').innerHTML=scopeTabs+toolbar(rows)+(rows.length||(page==='workers'&&workerTab==='external')?html:`<div class="panel">${empty(query||filter?'Sin resultados':'Todavía no hay registros',query||filter?'Prueba con otra búsqueda o cambia el filtro.':'')}</div>`);
 const input=$('#search');input.oninput=()=>{query=input.value;const p=input.selectionStart;collection();$('#search').focus();$('#search').setSelectionRange(p,p);};$('#filter').onchange=e=>{filter=e.target.value;collection();};
}
function editor(kind,id='',preset={}){
 const r={...(id?find(kind,id):{}),...preset};let fields='';const amount=(n,l,v=0)=>field(n,l,v,'number','min="0" step="0.01"');
 if(kind==='tariffs')fields=field('schedule','Tarifa',r.schedule||'Tarifa estándar 2026','text','required')+field('id','Código único de categoría',r.id||'','text',id?'readonly':'required pattern="[A-Za-z0-9_ -]{2,80}"')+field('name','Categoría',r.name||'','text','required',true)+field('group','Grupo',r.group||'Personalizado')+select('unit','Unidad',[{id:'hour',name:'Hora'},{id:'day',name:'Show / Día'}],r.unit||'hour')+amount('minHours','Mínimo (horas)',r.minHours??0)+field('workerRate','Pago bruto trabajador (€ por unidad)',r.workerRate??'','number','min="0" step="0.01"')+field('clientRate','Tarifa cliente (€ por unidad)',r.clientRate??'','number','min="0" step="0.01"')+amount('incrementPercent','Incremento trabajador y cliente (%)',r.incrementPercent??0)+bool('active','Categoría activa',r.active!==false)+notes(r.notes,'Notas y condiciones');
  if(kind==='orderLines')fields=select('serviceId','Servicio',list('services').filter(s=>s.status!=='cancelled'&&s.settlementStatus!=='confirmed'),r.serviceId)+select('categoryId','Categoría',list('tariffs').filter(t=>t.active).map(t=>({id:t.id,name:t.name})),r.categoryId)+field('serviceType','Tipo de servicio',r.serviceType||'LOAD IN')+field('team','Equipo o escenario',r.team)+select('coordinatorId','Trabajador coordinador de esta línea',list('users').filter(u=>u.active&&u.role==='worker'&&u.workerId),r.coordinatorId)+field('date','Día',r.date||day(),'date','required')+field('start','Inicio',r.start||'08:00','time','required')+field('endDate','Día final',r.endDate||r.date||day(),'date','required')+field('end','Fin',r.end||'18:00','time','required')+amount('pause','Pausa (h)',r.pause??0)+(id?'':field('quantity','Número de plazas individuales a crear',1,'number','min="1" max="100" step="1"'))+notes(r.notes,'Observaciones de la plaza');
  if(kind==='clients')fields=clientFields(r);
  else if(kind==='workers')fields=field('name',kind==='workers'?'Nombre y apellidos':'Razón social',r.name,'text','required maxlength="200"',true)+field('taxId',kind==='workers'?'DNI / NIE':'NIF / CIF',r.taxId)+field('phone','Móvil',r.phone,'tel')+field('email','Correo electrónico',r.email,'email')+(kind==='workers'?field('specialty','Especialidad',r.specialty):field('contact','Persona de contacto',r.contact))+field('address','Dirección',r.address,'text','',true)+(kind==='workers'?amount('costRate','Coste por hora (€)',r.costRate)+select('contractType','Tipo de contrato',[{id:'eventual',name:'Eventual / por servicio'},{id:'indefinite',name:'Indefinido'},{id:'fixed_discontinuous',name:'Fijo discontinuo'}],r.contractType||'eventual')+field('username','Usuario de acceso (opcional, se genera si está vacío)','', 'text',id?'readonly':'autocomplete="off"',true)+field('iban','IBAN',r.iban)+field('startDate','Fecha de alta',r.startDate,'date')+field('endDate','Fin de contrato',r.endDate,'date')+field('emergency','Contacto de emergencia',r.emergency,'text','',true):select('paymentDays','Plazo de cobro',TERM_OPTIONS,String(r.paymentDays??30)))+notes(r.notes)+bool('active','Ficha activa',r.active!==false);
 if(kind==='services')fields=select('clientId','Cliente',list('clients').filter(c=>c.active),r.clientId)+field('name','Nombre del servicio',r.name,'text','required',true)+field('venue','Recinto / ubicación principal',r.venue,'text','required')+field('venueContactName','Contacto del recinto',r.venueContactName||'')+field('venueContactPhone','Teléfono del contacto del recinto',r.venueContactPhone||'','tel')+select('tariffSchedule','Tarifa del servicio',quoteScheduleNames().map(name=>({id:name,name})),r.tariffSchedule||'Tarifa estándar 2026')+`<input type="hidden" name="venueLat" value="${esc(r.venueLat??'')}"><input type="hidden" name="venueLng" value="${esc(r.venueLng??'')}"><input type="hidden" name="radiusMeters" value="${esc(r.radiusMeters??500)}"><p class="footnote wide">Cátering, pausa, vestuario, EPI, ubicación y observaciones se ponen en cada tipo de servicio (LOAD IN, SHOW CALL…). Los horarios van en cada puesto y los días del servicio se calculan solos con sus turnos.</p>`;
 if(kind==='assignments')fields=select('orderLineId','Puesto del servicio (opcional)',list('orderLines').filter(l=>l.status!=='cancelled'&&!list('assignments').some(a=>a.orderLineId===l.id&&a.id!==r.id)).map(l=>({id:l.id,name:`${name('services',l.serviceId)} · ${l.role} · ${l.date} ${l.start}`})),r.orderLineId)+select('categoryId','Categoría / tarifa',list('tariffs').map(t=>({id:t.id,name:t.name})),r.categoryId)+select('serviceId','Servicio',list('services').filter(s=>s.status!=='cancelled'),r.serviceId)+select('workerId','Trabajador',list('workers').filter(w=>w.active),r.workerId)+field('role','Especialidad / función',r.role)+field('team','Equipo',r.team)+field('date','Día de inicio',r.date||'','date')+field('start','Hora de inicio',r.start||'','time')+field('endDate','Día de fin',r.endDate||'','date')+field('end','Hora de fin',r.end||'','time')+amount('pause','Pausa no computable (h)',r.pause)+amount('costRate','Pago al trabajador por unidad (€)',r.baseCostRate??r.costRate)+amount('chargeRate','Tarifa al cliente por unidad (€)',r.baseChargeRate??r.chargeRate??((r.costRate??find('workers',r.workerId)?.costRate??0)*2))+amount('incrementPercent','Incremento de tarifa (%)',r.incrementPercent??0)+field('actualHours','Horas reales trabajador (vacío = previstas)',r.actualHours??'','number','min="0" max="744" step="0.01"')+field('clientHours','Horas facturables cliente (vacío = previstas)',r.clientHours??'','number','min="0" max="744" step="0.01"')+bool('noShow','No presentado: coste trabajador cero',r.noShow===true)+bool('noShowChargeApproved','Cobrar cancelación al cliente según acuerdo documentado en notas',r.noShowChargeApproved===true)+notes(r.notes)+`<p class="footnote wide">Deja el horario vacío para usar el del servicio. Para jornadas nocturnas indica el día de fin. La app comprueba solapes y asignaciones duplicadas.</p>`;
 if(['invoices','quotes'].includes(kind))fields=select('clientId','Cliente',list('clients'),r.clientId)+select('serviceId','Servicio (opcional)',list('services'),r.serviceId)+field('date','Fecha del documento',r.date||day(),'date','required')+field('dueDate',kind==='quotes'?'Válido hasta':'Fecha de vencimiento',r.dueDate||day(),'date','required')+`<div class="wide"><div class="subhead"><h3>Conceptos</h3><button type="button" class="text-btn" data-action="add-line">${icon('plus')} Añadir línea</button></div><div id="invoice-lines">${(r.lines||[{description:'',quantity:1,price:0,vat:data.settings.vat}]).map(lineHTML).join('')}</div><div class="lines-summary" id="lines-total"></div></div>`+notes(r.notes,'Observaciones del documento');
 if(kind==='expenses')fields=field('name','Concepto',r.name,'text','required',true)+field('supplier','Proveedor',r.supplier)+field('date','Fecha',r.date||day(),'date','required')+amount('amount','Importe total (€)',r.amount)+amount('vat','IVA incluido (%)',r.vat??21)+select('serviceId','Servicio (opcional)',list('services'),r.serviceId)+select('status','Estado',[{id:'pending',name:'Pendiente de pago'},{id:'paid',name:'Pagado'}],r.status||'pending')+notes(r.notes);
 if(kind==='users')fields=field('name','Nombre para mostrar',r.name,'text','required')+field('username','Usuario o correo',r.username,'text','required minlength="3" autocomplete="off"')+select('role','Rol',[{id:'manager',name:'Gestor: acceso completo'},{id:'worker',name:'Trabajador: su información'}],r.role||'worker')+select('workerId','Ficha de trabajador vinculada',list('workers'),r.workerId)+field('password',id?'Nueva contraseña (opcional)':'Contraseña inicial','','password',`minlength="12" maxlength="128" autocomplete="new-password" ${id?'':'required'}`,true)+bool('active','Permitir acceso',r.active!==false)+`<p class="footnote wide">El trabajador necesita una ficha vinculada. Los cambios de permisos, estado o contraseña cierran sus sesiones existentes.</p>`;
 if(kind==='documents')fields=field('file','Archivo PDF, PNG o JPEG (máximo 5 MB)','','file','required accept=".pdf,.png,.jpg,.jpeg"',true)+select('workerId','Trabajador (puede descargarlo)',list('workers'),r.workerId)+select('clientId','Cliente',list('clients'),r.clientId)+select('serviceId','Servicio',list('services'),r.serviceId)+select('type','Tipo',[{id:'contract',name:'Contrato de trabajo'},{id:'identity',name:'Identificación'},{id:'training',name:'Formación / PRL'},{id:'medical',name:'Reconocimiento / aptitud'},{id:'service',name:'Documentación del servicio / PRL recinto'},{id:'other',name:'Otro documento'}],r.type||'contract')+field('expires','Fecha de caducidad (opcional)',r.expires,'date')+bool('shareWithStaff','Compartir con todo el personal asignado al servicio (plan de autoprotección, PRL…). Solo si no está vinculado a un trabajador.',!!r.shareWithStaff)+notes(r.notes);
 const names={tariffs:'tarifa',orderLines:'plaza',clients:'cliente',workers:'trabajador',services:'servicio',assignments:'asignación',invoices:'factura',quotes:'presupuesto',expenses:'gasto',users:'usuario',documents:'documento'};
 modal(`${id?'Editar':'Nuevo'} ${names[kind]}`,formWrap(fields));
 if(kind==='orderLines'){
  const applyOrderService=()=>{const sv=find('services',$('[name=serviceId]').value);if(sv)for(const k of ['date','start','endDate','end'])$('[name='+k+']').value=sv[k];};
  $('[name=serviceId]').onchange=applyOrderService;if(!id&&r.serviceId)applyOrderService();
 }
 if(kind==='assignments'){
 const applyService=()=>{const s=find('services',$('[name=serviceId]').value);if(!s)return;for(const k of ['date','start','endDate','end'])$(`[name=${k}]`).value=s[k];};
 $('[name=serviceId]').onchange=applyService;if(!id&&r.serviceId&&!r.orderLineId)applyService();
 const applyTariff=()=>{const t=find('tariffs',$('[name=categoryId]').value);if(!t)return;$('[name=role]').value=t.name;$('[name=costRate]').value=t.workerRate??'';$('[name=chargeRate]').value=t.clientRate??'';$('[name=incrementPercent]').value=t.incrementPercent??0;};
 $('[name=categoryId]').onchange=applyTariff;
 const applyLine=()=>{const l=find('orderLines',$('[name=orderLineId]').value);if(!l)return;$('[name=serviceId]').value=l.serviceId;$('[name=categoryId]').value=l.categoryId;for(const k of ['date','start','endDate','end','pause'])$('[name='+k+']').value=l[k];$('[name=team]').value=l.team||'';applyTariff();$('[name=role]').value=l.role;};
 $('[name=orderLineId]').onchange=applyLine;if(!id&&r.orderLineId)applyLine();
 if(preset._applyTariff){applyTariff();$('#modal-title').textContent='Aplicar cambio de categoría · '+name('workers',r.workerId);$('#editor').insertAdjacentHTML('beforebegin','<div class="notice">Solicitado por el Crew Head. Revisa la nueva categoría y sus tarifas antes de guardar; después marca la incidencia como resuelta.</div>');}
 $('[name=workerId]').onchange=()=>{const w=find('workers',$('[name=workerId]').value);if(w){if(!$('[name=categoryId]').value){$('[name=role]').value=w.specialty||'';$('[name=costRate]').value=w.costRate||0;$('[name=chargeRate]').value=(Number(w.costRate)||0)*2;}}};
 }
 if(['invoices','quotes'].includes(kind))lineTotal();
 if(kind==='services')attachPlaceSearch($('#editor [name=venue]'),{lat:'venueLat',lng:'venueLng'});
 formHandler(async (input,f)=>{
 if(['clients','workers','users','tariffs'].includes(kind))input.active=f.elements.active.checked;if(kind==='assignments'){input.noShow=f.elements.noShow.checked;input.noShowChargeApproved=f.elements.noShowChargeApproved.checked;}
 if(['invoices','quotes'].includes(kind))input.lines=$$('.invoice-line').map(el=>Object.fromEntries([...el.querySelectorAll('input')].map(i=>[i.dataset.field,i.value])));
 if(kind==='documents'){const file=f.elements.file.files[0];if(!file||file.size>5*1024*1024)throw new Error('Selecciona un archivo de hasta 5 MB.');const content=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('No se ha podido leer el archivo.'));reader.readAsDataURL(file);});delete input.file;await api('document-upload',{...input,name:file.name,content});return;}
 if(kind==='orderLines'&&!id&&Number(input.quantity)>1){const quantity=Number(input.quantity);delete input.quantity;await api('order-line-bulk',{quantity,record:input});return;}
 return await api(kind==='users'?'user':'save',{kind,record:{...input,...(id?{id,revision:r.revision}:{})}});
 });
}
function lineHTML(l){return `<div class="invoice-line${l.sub?' sub':''}"><input type="hidden" data-field="sub" value="${l.sub?'true':''}"><input type="hidden" data-field="unit" value="${esc(l.unit||'')}"><label>${l.sub?'↳ Dietas':'Concepto'}<input data-field="description" value="${esc(l.description)}" required maxlength="200"></label><label>${l.sub||l.unit==='diet'?'Dietas':l.unit==='day'?'Jornadas':'Horas'}<input data-field="quantity" type="number" min="0.01" step="0.01" value="${l.quantity}" required></label><label>Precio (€)<input data-field="price" type="number" min="0" step="0.01" value="${l.price}" required></label><label>IVA (%)<input data-field="vat" type="number" min="0" max="100" step="0.01" value="${l.vat}" required></label><button type="button" class="icon-btn" data-action="remove-line" title="Eliminar línea" aria-label="Eliminar línea">${icon('trash')}</button></div>`;}
function lineTotal(){const n=$$('.invoice-line').reduce((n,l)=>{const v=Object.fromEntries([...l.querySelectorAll('input')].map(i=>[i.dataset.field,Number(i.value)]));const net=Math.round(v.quantity*v.price*100)/100;return n+net+Math.round(net*v.vat)/100;},0);if($('#lines-total'))$('#lines-total').textContent='Total: '+euro(n);}
function detail(kind,id){const r=find(kind,id);if(!r)return;const detailItem=(l,v)=>`<div><small>${l}</small><strong>${esc(v||'—')}</strong></div>`;let html='';
 if(kind==='services'){
 const a=list('assignments').filter(a=>a.serviceId===r.id);
 html=`<div class="detail-grid">${detailItem('Cliente',manager()?name('clients',r.clientId):'Servicio asignado')}${detailItem('Recinto',r.venue)}${detailItem('Inicio',fmt(r.date)+' · '+r.start)}${detailItem('Fin',fmt(r.endDate)+' · '+r.end)}${detailItem('Coordinador',name('users',r.coordinatorId))}<div><small>Estado</small>${badge(r.status)}</div></div>${manager()?`<div class="detail-actions">${button('add-slot','Añadir puesto','plus',`data-id="${id}"`)}${button('assign-service','Asignar personal','plus',`data-id="${id}"`)}${r.status!=='cancelled'&&r.settlementStatus!=='confirmed'?button('settlement-confirm','Marcar servicio realizado','check',`data-id="${id}"`,''):''}${r.settlementStatus==='confirmed'?'<strong>Liquidación confirmada</strong>':''}${button('client-names',r.showWorkerNames?'Lista de personal compartida: Sí':'Lista de personal compartida: No','users',`data-id="${id}"`,'')}${button('client-day-report','Cierre provisional al cliente','arrow',`data-id="${id}"`,'')}</div>`:''}<div class="subhead"><h3>Personal asignado (${a.length})</h3></div>${a.length?table(['Persona','Función','Horario','Estado'],a.map(a=>`<tr><td>${esc(name('workers',a.workerId))}</td><td>${esc(a.role)}</td><td>${a.start}–${a.end}</td><td>${badge(a.status)}</td></tr>`)):empty('Sin asignaciones','Añade personal para empezar a organizar el servicio.')}${r.notes?`<div class="notice">${esc(r.notes)}</div>`:''}`;
 if(manager()){
   const slots=list('orderLines').filter(l=>l.serviceId===id&&l.status!=='cancelled');
   if(slots.length)html+='<div class="subhead"><h3>Puestos individuales ('+slots.length+')</h3></div>'+table(['Categoría','Bloque','Estado',''],slots.map(l=>{
     const person=list('assignments').find(a=>a.orderLineId===l.id);
     return '<tr><td>'+esc(l.role)+'<small>'+esc(l.serviceType)+' · '+esc(l.team)+'</small></td><td>'+esc(l.date)+' · '+esc(l.start)+'–'+esc(l.end)+'</td><td>'+(person?esc(name('workers',person.workerId)):'<strong>Por cubrir</strong>')+'</td><td>'+(person?'':button('assign-slot','Asignar','plus','data-id="'+esc(l.id)+'"',''))+'</td></tr>';
   }));
   html+='<p class="footnote">Las tarifas del PDF son importes brutos; los costes empresariales adicionales no están incluidos en el margen previsto.</p>';
  }
 }else if(kind==='assignments'){
 html=`<div class="detail-grid">${detailItem('Trabajador',name('workers',r.workerId))}${detailItem('Servicio',name('services',r.serviceId))}${detailItem('Horario',fmt(r.date)+' '+r.start+' → '+fmt(r.endDate)+' '+r.end)}${detailItem('Equipo / función',r.team+' · '+r.role)}${detailItem('Horas previstas / pausa',r.hours+' h / '+r.pause+' h')}${manager()?detailItem('Horas trabajador / facturables',(r.workerHours??r.hours)+' h / '+(r.billableHours??r.hours)+' h')+detailItem('Asistencia',r.noShow?(r.noShowChargeApproved?'No presentado · cancelación autorizada':'No presentado · no facturable'):'Prevista / registrada'):''}${detailItem('Entrada',stamp(r.checkIn))}${detailItem('Salida',stamp(r.checkOut))}<div><small>Confirmación</small>${badge(r.status)}</div></div>${manager()?`<div class="metric-row"><span>Coste/h: ${euro(r.costRate)}</span><span>Tarifa/h: ${euro(r.chargeRate)}</span></div>`:''}<div class="detail-actions">${(manager()||r.workerId===data.user.workerId)&&!r.checkIn?button('confirm','Confirmar','check',`data-id="${id}" data-status="confirmed"`)+button('confirm','Rechazar','close',`data-id="${id}" data-status="rejected"`,''):''}${!r.checkOut?button('clock',r.checkIn?'Registrar salida':'Registrar entrada','clock',`data-id="${id}" data-clock="${r.checkIn?'out':'in'}"`,'dark'):''}${r.workerId===data.user.workerId&&!r.checkOut?button('qr','Mostrar mi QR','shield',`data-id="${id}"`,''):''}${manager()?button('attendance-adjust','Corregir fichaje','edit',`data-id="${id}"`,''):''}</div><p class="footnote">Los fichajes se registran con la hora del servidor y quedan en el historial de actividad.</p>`;
  }else if(['invoices','quotes'].includes(kind)){
 if(kind==='quotes'&&r.staffPlan?.length)html='<div class="subhead"><h3>Planificación de personal · '+r.staffPlan.length+' bloques</h3>'+
 (r.status==='draft'?button('quote-plan-edit','Editar jornadas y categorías','edit','data-id="'+esc(r.id)+'"',''):'')+'</div>'+
 table(['Día / Horario','Tipo / ubicación','Categoría','Personas','Importe base'],r.staffPlan.slice().sort((x,y)=>(x.date+x.start+x.end).localeCompare(y.date+y.start+y.end)||catRank(x.role)-catRank(y.role)).map(p=>'<tr><td>'+esc(p.date)+'<small>'+esc(p.start)+'–'+esc(p.end)+'</small></td><td>'+esc(p.serviceType)+'<small>'+esc(p.locationName||r.serviceVenue||'Sin ubicación')+'</small></td><td>'+esc(p.role)+'</td><td>'+p.quantity+'</td><td>'+euro(p.quantity*p.billable*p.unitPrice)+'</td></tr>'))+'<div class="subhead"><h3>Documento</h3></div>';
 if(kind==='quotes')html+=`<div class="resp-bar">${responsibleSelect('quotes',r)}${button('history','Historial de cambios','clock',`data-kind="quotes" data-id="${esc(r.id)}"`,'')}</div>`;
 html+=`${paper(r,kind)}<div class="detail-actions">${r.status==='draft'?button('issue',kind==='invoices'?'Emitir factura':'Emitir presupuesto','check',`data-kind="${kind}" data-id="${id}"`):button('print','Imprimir / Guardar PDF','download',`data-id="${id}" data-kind="${kind}"`,'')}${kind==='invoices'&&r.status!=='draft'?button('invoice-mail',r.sentAt?'Reenviar por correo':'Enviar por correo','arrow',`data-id="${id}"`,''):''}${kind==='invoices'&&r.status!=='draft'&&r.paid<r.total?button('payment','Registrar cobro','wallet',`data-id="${id}"`):''}${kind==='quotes'&&['issued','accepted'].includes(r.status)?button('quote-mail','Enviar por correo','arrow',`data-id="${id}"`,''):''}${kind==='quotes'&&r.status==='issued'?button('quote-status','Aceptar y crear servicio','check',`data-id="${id}" data-status="accepted"`,'')+button('quote-status','Rechazado','close',`data-id="${id}" data-status="rejected"`,''):''}</div>${kind==='quotes'&&['draft','issued','accepted'].includes(r.status)&&!r.serviceId?button('service-wizard','Crear servicio desde este presupuesto','plus',`data-quote-id="${id}"`):''}${kind==='quotes'&&r.serviceId?button('view','Ver servicio vinculado','briefcase',`data-kind="services" data-id="${r.serviceId}"`,''):''}${r.payments?.length?`<h3>Cobros registrados</h3>${table(['Fecha','Importe','Referencia'],r.payments.map(p=>`<tr><td>${fmt(p.date)}</td><td>${euro(p.amount)}</td><td>${esc(p.reference)}</td></tr>`))}`:''}`;
 }else{
 const labels={name:'Nombre',username:'Usuario',taxId:'NIF / DNI',email:'Correo',phone:'Móvil',address:'Dirección',specialty:'Especialidad',contact:'Contacto',iban:'IBAN',emergency:'Emergencias',startDate:'Alta',endDate:'Fin de contrato',costRate:'Coste/h',role:'Rol',supplier:'Proveedor',amount:'Importe',date:'Fecha',notes:'Notas'};
 html=`<div class="detail-grid">${Object.entries(labels).filter(([k])=>r[k]!==undefined&&r[k]!=='').map(([k,l])=>detailItem(l,k==='amount'||k==='costRate'?euro(r[k]):r[k])).join('')}</div>`;
 if(kind==='clients'&&manager())html+=clientPortalBox(r);
 if(kind==='clients'&&manager())html+=`<div class="detail-actions"><button class="btn danger-soft" data-action="client-delete" data-id="${esc(r.id)}">${icon('trash')}Eliminar cliente</button></div>`;
 if(kind==='workers')html+=`<div class="detail-actions">${manager()?button('worker-user','Acceso del empleado','shield',`data-id="${id}"`)+button('worker-document','Subir contrato','upload',`data-id="${id}"`,''):''}</div><h3>Documentación</h3>${list('documents').filter(d=>d.workerId===id).map(d=>`<div class="list-item"><span class="grow">${esc(d.name)}</span><a class="icon-btn" aria-label="Descargar" href="/api/office/document?id=${d.id}">${icon('download')}</a></div>`).join('')||'<p class="footnote">Sin documentos vinculados.</p>'}`;
 }
 if(manager()&&!['users','documents'].includes(kind)&&(!['invoices','quotes'].includes(kind)||r.status==='draft'))html+=`<div class="form-footer">${button('archive','Archivar','trash',`data-kind="${kind}" data-id="${id}"`,'danger')}${button('edit','Editar','edit',`data-kind="${kind}" data-id="${id}"`,'')}</div>`;
 if(kind==='workers'&&manager()){
  const linked=list('users').find(u=>u.workerId===r.id),profile=(data.employeeProfiles||[]).find(p=>p.workerId===r.id)||{},weekly=(data.weeklyAvailabilityRows||[]).find(x=>x.workerId===r.id),hasPhoto=(data.employeePhotoIds||[]).includes(r.id);
  const contract=({eventual:'Eventual / por servicio',indefinite:'Indefinido',fixed_discontinuous:'Fijo discontinuo'})[r.contractType]||'Eventual / por servicio';
  html+='<h3 style="margin-top:20px">Ficha laboral y acceso</h3><div class="detail-grid">'+
   '<div><small>Contrato</small><strong>'+esc(contract)+'</strong></div>'+
   '<div><small>Usuario</small><strong>'+esc(linked?.username||'Sin cuenta')+'</strong></div>'+
   '<div><small>Acceso</small><strong>'+esc(linked?.active?'Activo':'No activo')+'</strong></div>'+
   '<div><small>Disponibilidad habitual</small><strong>'+esc(weekly?Object.values(weekly.days||{}).filter(d=>d.available).length+' días':'Sin configurar')+'</strong></div></div>';
  if(hasPhoto)html+='<img src="/api/office/employee-photo?workerId='+encodeURIComponent(id)+'&v='+encodeURIComponent((data.employeePhotoVers||{})[id]||'')+'" alt="Foto del trabajador" style="max-width:96px;height:96px;object-fit:cover;border-radius:17px;margin-top:12px">';
  if(Object.keys(profile).length)html+='<h3 style="margin-top:18px">Perfil declarado</h3><div class="detail-grid">'+Object.entries(profile).filter(([k,v])=>!['id','workerId','revision','updatedAt'].includes(k)&&v!==''&&v!=null).map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(Array.isArray(v)?v.join(', '):v)+'</strong></div>').join('')+'</div>';
  const shifts=list('assignments').filter(a=>a.workerId===id);
  if(shifts.length)html+='<h3 style="margin-top:18px">Historial de turnos</h3>'+table(['Servicio','Horario','Fichajes','Estado'],shifts.map(a=>'<tr><td>'+esc(name('services',a.serviceId))+'</td><td>'+esc(a.date)+' '+esc(a.start)+'–'+esc(a.end)+'</td><td>'+stamp(a.checkIn)+' / '+stamp(a.checkOut)+'</td><td>'+esc(a.status)+'</td></tr>'));
 }
 modal(kind==='services'?r.name:kind==='assignments'?'Detalle de asignación':r.number||r.name||'Detalle',html);
}
function qtyLabel(l,kind){const q=Number(l.quantity),n=String(q).replace('.',',');if(l.unit==='diet'||l.sub)return n+(q===1?' dieta':' dietas');if(l.unit==='day')return n+(q===1?' jornada':' jornadas');return kind==='invoices'?n+' h':n;}
function paper(r,kind){const c=r.customer||find('clients',r.clientId)||{},s=r.issuer||data.settings||{},q=kind==='quotes',sv=r.serviceId?find('services',r.serviceId):null;
 const ref=r.ref||sv?.ref||'',docNo=r.number||(q&&ref?'Presupuesto '+ref:'Borrador · sin emitir'),vatRates=[...new Set((r.lines||[]).map(l=>Number(l.vat)))];
 const days=r.date&&r.dueDate?Math.max(0,Math.round((Date.parse(r.dueDate)-Date.parse(r.date))/86400000)):null;
 const line=(k,v)=>v?`<div class="doc-kv"><span>${k}</span><b>${v}</b></div>`:'';
 const rows=(r.lines||[]).map(l=>`<tr class="${l.sub?'doc-sub':''}"><td class="doc-desc">${l.sub?'<span class="doc-sub-mark">↳</span>':''}${esc(l.description)}</td><td class="num">${qtyLabel(l,kind)}</td><td class="num">${euro(l.price)}</td><td class="num">${l.vat}%</td><td class="num"><b>${euro(l.net)}</b></td></tr>`).join('');
 return `<article class="doc ${q?'doc-quote':'doc-invoice'}">
 <header class="doc-head"><div class="doc-issuer"><div class="doc-logo">${esc((s.name||'N').trim().charAt(0).toUpperCase())}</div><div><h2>${esc(s.name||'Completa los datos de empresa')}</h2><p>${s.taxId?'NIF '+esc(s.taxId)+'<br>':''}${esc(s.address||'')}${s.email||s.phone?'<br>'+[s.email,s.phone].filter(Boolean).map(esc).join(' · '):''}</p></div></div>
  <div class="doc-title"><h1>${q?'Presupuesto':'Factura'}</h1><div class="doc-number">${esc(docNo)}</div>${r.status==='draft'?'<span class="doc-draft">Borrador</span>':''}</div></header>
 <section class="doc-meta">${line('Fecha',fmt(r.date))}${line(q?'Válido hasta':'Vencimiento',fmt(r.dueDate))}${ref?line('Referencia',esc(ref)):''}${!q&&days!=null?line('Plazo de pago',days+' días'):''}</section>
 <section class="doc-parties"><div class="doc-box"><small>${q?'Presupuesto para':'Facturar a'}</small><strong>${esc(c.name||'—')}</strong><p>${c.taxId?'NIF/CIF '+esc(c.taxId)+'<br>':''}${esc(c.address||'')}${c.email?'<br>'+esc(c.email):''}${c.phone?' · '+esc(c.phone):''}${r.contactName?'<br>Contacto: <b>'+esc(r.contactName)+'</b>'+(r.contactPhone?' · '+esc(r.contactPhone):''):''}</p></div>
  ${sv||r.serviceName?`<div class="doc-box"><small>Servicio</small><strong>${esc(sv?.name||r.serviceName||'')}</strong><p>${sv?esc(sv.venue||'')+'<br>'+(sv.date===sv.endDate||!sv.endDate?fmt(sv.date):fmt(sv.date)+' – '+fmt(sv.endDate)):''}</p></div>`:''}</section>
 <table class="doc-lines"><thead><tr><th>Concepto</th><th class="num">${q?'Cant.':'Horas'}</th><th class="num">Precio</th><th class="num">IVA</th><th class="num">Importe</th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="doc-empty">Sin líneas</td></tr>'}</tbody></table>
 <section class="doc-bottom"><div class="doc-terms">${r.notes?`<h4>Observaciones</h4><p>${esc(r.notes)}</p>`:''}<h4>Condiciones</h4><p>${q?`Presupuesto válido hasta el ${fmt(r.dueDate)}. Precios por hora según categoría; la pausa no se factura. Las horas reales y dietas se ajustan en la factura final.`:`Forma de pago: transferencia bancaria${s.iban?' a la cuenta <b>'+esc(s.iban)+'</b>':''}. Vencimiento: ${fmt(r.dueDate)}.`}${q&&s.iban?`<br>Forma de pago: transferencia bancaria a <b>${esc(s.iban)}</b>.`:''}</p></div>
  <div class="doc-totals"><div><span>Base imponible</span><span>${euro(r.net)}</span></div><div><span>IVA${vatRates.length===1?' ('+vatRates[0]+'%)':''}</span><span>${euro(r.tax)}</span></div><div class="doc-total"><span>Total</span><span>${euro(r.total)}</span></div>${!q&&r.paid?`<div><span>Cobrado</span><span>${euro(r.paid)}</span></div><div class="doc-due"><span>Pendiente</span><span>${euro(r.total-r.paid)}</span></div>`:''}</div></section>
 ${q?`<section class="doc-sign"><div><small>Aceptación del cliente</small><span>Nombre, firma y fecha</span></div><div><small>${esc(s.name||'')}</small><span>Por la empresa</span></div></section>`:''}
 <footer class="doc-foot">${s.footer?esc(s.footer)+' · ':''}${esc(s.name||'')}${s.taxId?' · NIF '+esc(s.taxId):''}</footer></article>`;}
/* v243 · cierre provisional con aspecto de factura/presupuesto, para imprimir/PDF y enviar por email */
function dayReportPaper(rep){const sv=find('services',rep.serviceId)||{},c=find('clients',rep.clientId||sv.clientId)||{},s=data.settings||{};
 const vat=Number(rep.vat??21),net=Number(rep.net||0),tax=Math.round(net*vat)/100,total=Math.round((net+tax)*100)/100,line=(k,v)=>v?`<div class="doc-kv"><span>${k}</span><b>${v}</b></div>`:'';
 const rows=(rep.rows||[]).map(r=>`<tr><td class="doc-desc">${esc(r.role||'Personal')}<small style="display:block;color:#6A6D75">${esc(r.label||((r.start||'')+'–'+(r.end||'')))}</small></td><td class="num">${r.people}</td><td class="num">${String(r.hours).replace('.',',')}</td><td class="num">${r.diets||0}</td><td class="num"><b>${euro(r.amount)}</b></td></tr>`).join('');
 return `<article class="doc doc-quote doc-cdr">
 <header class="doc-head"><div class="doc-issuer"><div class="doc-logo">${esc((s.name||'N').trim().charAt(0).toUpperCase())}</div><div><h2>${esc(s.name||'')}</h2><p>${s.taxId?'NIF '+esc(s.taxId)+'<br>':''}${esc(s.address||'')}${s.email||s.phone?'<br>'+[s.email,s.phone].filter(Boolean).map(esc).join(' · '):''}</p></div></div>
  <div class="doc-title"><h1>Cierre provisional</h1><div class="doc-number">${esc((sv.ref?sv.ref+' · ':'')+fmt(rep.date))}</div><span class="doc-draft">No es factura</span></div></header>
 <section class="doc-meta">${line('Jornada',fmt(rep.date))}${rep.shift?line('Turno',esc(rep.shift)):line('Alcance','Todo el día')}${sv.ref?line('Referencia',esc(sv.ref)):''}${line('Enviado',esc(stamp(rep.sentAt)))}</section>
 <section class="doc-parties"><div class="doc-box"><small>Cliente</small><strong>${esc(c.name||'—')}</strong><p>${c.taxId?'NIF/CIF '+esc(c.taxId)+'<br>':''}${esc(c.address||'')}${c.email?'<br>'+esc(c.email):''}</p></div><div class="doc-box"><small>Servicio</small><strong>${esc(sv.name||'')}</strong><p>${esc(sv.venue||'')}</p></div></section>
 <table class="doc-lines"><thead><tr><th>Categoría · horario</th><th class="num">Personas</th><th class="num">Horas</th><th class="num">Dietas</th><th class="num">Importe</th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="doc-empty">Sin líneas</td></tr>'}</tbody></table>
 <section class="doc-bottom"><div class="doc-terms"><h4>Importante</h4><p>Documento provisional con las horas facturables y dietas de esta jornada. No es una factura: las cifras pueden ajustarse en la factura final del servicio.</p></div>
  <div class="doc-totals"><div><span>Base imponible</span><span>${euro(net)}</span></div><div><span>IVA (${vat}%)</span><span>${euro(tax)}</span></div><div class="doc-total"><span>Total estimado</span><span>${euro(total)}</span></div></div></section>
 <footer class="doc-foot">${s.footer?esc(s.footer)+' · ':''}${esc(s.name||'')}${s.taxId?' · NIF '+esc(s.taxId):''}</footer></article>`;}
function dayReportDone(rep){const sv=find('services',rep.serviceId)||{},c=find('clients',rep.clientId||sv.clientId)||{},s=data.settings||{};
 window.__cdrRep=rep;
 modal('Cierre provisional enviado',`<div class="notice">El cliente ya lo ve en NOVA Clientes. También puedes mandárselo por email.</div><div class="cdr-preview">${dayReportPaper(rep)}</div><div class="form-footer"><button class="btn" data-action="cdr-print">${icon('download')}Imprimir / Guardar PDF</button><button class="btn primary" data-action="cdr-mail">${icon('message')}Enviar por email</button></div>`);}
function mailDayReport(rep){const sv=find('services',rep.serviceId)||{},c=find('clients',rep.clientId||sv.clientId)||{},s=data.settings||{};
 const vat=Number(rep.vat??21),total=Math.round(Number(rep.net||0)*(100+vat))/100;
 const subject='Cierre provisional · '+(sv.name||'Servicio')+' · '+fmt(rep.date)+(rep.shift?' · '+rep.shift:'');
 const body='Hola'+(c.contact?' '+c.contact:'')+',\n\nTe enviamos el cierre provisional de '+(rep.shift?'el turno '+rep.shift+' del ':'la jornada del ')+fmt(rep.date)+' de '+(sv.name||'vuestro servicio')+': '+(rep.rows||[]).reduce((n,r)=>n+Number(r.people||0),0)+' personas, '+String((rep.rows||[]).reduce((n,r)=>n+Number(r.hours||0),0)).replace('.',',')+' h facturables, por un importe de '+euro(rep.net)+' + IVA ('+euro(total)+').\n\nEs un documento provisional: las cifras pueden ajustarse en la factura final. Lo tienes adjunto y también en NOVA Clientes.\n\nUn saludo,\n'+(s.name||'');
 window.location.href='mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
 toast(c.email?'Correo preparado para '+c.email+'. Adjunta el PDF.':'El cliente no tiene correo en su ficha.',!c.email);}
function payment(id){const r=find('invoices',id);modal('Registrar cobro · '+r.number,formWrap(amountField('amount','Importe cobrado (€)',Math.round((r.total-r.paid)*100)/100)+field('date','Fecha del cobro',day(),'date','required')+field('reference','Referencia / método de pago','','text','',true)));formHandler(async b=>api('payment',{...b,id,revision:r.revision}));}
function amountField(n,l,v){return field(n,l,v,'number','min="0.01" step="0.01" required');}
/* v59 · El calendario muestra cada servicio solo los días en que tiene turnos (plazas de la comanda), con su horario.
   Si ese día hay varios horarios distintos, solo el nombre y el número de turnos. Sin plazas: el día de inicio del servicio. */
function calendarShiftsOn(date){const out=[];const lines=list('orderLines').filter(l=>l.status!=='cancelled');
 for(const s of list('services').filter(s=>s.status!=='cancelled')){const ls=lines.filter(l=>l.serviceId===s.id);
  if(!ls.length){if(s.date===date)out.push({s,n:0,times:s.start?[s.start+(s.end?'–'+s.end:'')]:[],sort:s.start||''});continue;}
  const today=ls.filter(l=>l.date===date);if(!today.length)continue;
  const times=[...new Set(today.map(l=>l.start+'–'+l.end))].sort();out.push({s,n:today.length,times,sort:times[0]});}
 return out.sort((a,b)=>a.sort.localeCompare(b.sort));}
function calendar(){const d=new Date(month+'-01T12:00:00'),count=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),first=(d.getDay()+6)%7;
 $('#page-actions').innerHTML=`<div class="calendar-controls"><button class="icon-btn" data-action="month" data-dir="-1" aria-label="Mes anterior">${icon('left')}</button><strong>${esc(d.toLocaleDateString('es-ES',{month:'long',year:'numeric'}))}</strong><button class="icon-btn" data-action="month" data-dir="1" aria-label="Mes siguiente">${icon('chevron')}</button></div>`+button('oncall-new','Añadir guardias','shield');
 const monthCalls=(data.onCall||[]).filter(o=>o.date.startsWith(month)),byUser={};monthCalls.forEach(o=>byUser[o.name]=(byUser[o.name]||0)+1);
 $('#content').innerHTML=`${onCallStrip()}<div class="panel calendar-scroll"><div class="calendar">${['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'].map(x=>`<div class="day-name">${x}</div>`).join('')}${Array.from({length:first},()=>'<div class="day blank"></div>').join('')}${Array.from({length:count},(_,i)=>{const date=month+'-'+String(i+1).padStart(2,'0'),oc=onCallOf(date);return `<div class="day ${date===day()?'today':''}"><strong>${i+1}</strong><button class="oc-chip ${oc?'':'empty'}" data-action="oncall-day" data-date="${date}" title="${oc?'Guardia: '+esc(oc.name):'Asignar guardia'}">${icon('shield')}${oc?esc(oc.name.split(' ')[0]):'Guardia'}</button>${calendarShiftsOn(date).map(e=>`<button class="event" data-action="open-service" data-id="${e.s.id}" title="${esc(e.s.name)} · ${e.n} turno${e.n>1?'s':''}${e.times.length?' · '+e.times.join(', '):''}">${e.times.length===1?`<b>${esc(e.times[0])}</b> `:''}${esc(e.s.name)}${e.times.length>1?` <small>· ${e.n} turnos</small>`:''}</button>`).join('')}</div>`;}).join('')}</div></div>
 <section class="panel pad"><div class="wp-section-head"><h3>Guardias del mes</h3>${button('oncall-new','Añadir guardias','plus','',' small')}</div>${Object.keys(byUser).length?`<div class="oc-summary">${Object.entries(byUser).sort((a,b)=>b[1]-a[1]).map(([n,c])=>`<span><b>${esc(n)}</b> ${c} día${c>1?'s':''}</span>`).join('')}</div><p class="footnote">${count-monthCalls.length} día(s) del mes sin guardia asignada.</p>`:'<p class="footnote">Sin guardias este mes.</p>'}</section>`;}
function availabilityPage(){if(data.user.workerId||manager())$('#page-actions').innerHTML=button('availability','Registrar disponibilidad','plus');const r=filtered('availability').sort((a,b)=>b.date.localeCompare(a.date));$('#content').innerHTML=r.length?table(['Trabajador','Día','Disponibilidad','Notas'],r.map(a=>`<tr><td>${esc(name('workers',a.workerId))}</td><td>${fmt(a.date)}</td><td>${badge(a.status)}</td><td>${esc(a.notes)}</td></tr>`)):`<div class="panel">${empty('Disponibilidad por registrar','Indica en qué días estás disponible para que el gestor pueda planificar.')}</div>`;}
function availability(){modal('Registrar disponibilidad',formWrap((manager()?select('workerId','Trabajador',list('workers').filter(w=>w.active),''):``)+field('date','Día',day(),'date','required')+select('status','Disponibilidad',[{id:'available',name:'Disponible'},{id:'unavailable',name:'No disponible'}],'available')+notes('','Observaciones')));formHandler(async b=>{const w=b.workerId||data.user.workerId;const old=find('availability',w+'_'+b.date);await api('availability',{...b,revision:old?.revision});});}
function settingsFields(){const s=data.settings;return field('name','Razón social',s.name,'text','required',true)+field('taxId','NIF / CIF',s.taxId,'text','required')+field('phone','Teléfono',s.phone)+field('address','Dirección fiscal',s.address,'text','required',true)+field('email','Correo de facturación',s.email,'email')+field('iban','IBAN de cobro',s.iban)+field('invoicePrefix','Serie de facturación',s.invoicePrefix,'text','required pattern="[A-Za-z0-9-]{1,15}"')+field('vat','IVA por defecto (%)',s.vat,'number','min="0" max="100" step="0.01"')+select('paymentDays','Plazo de cobro por defecto',TERM_OPTIONS,String(s.paymentDays||30))+`<label class="wide">Pie de factura<textarea name="footer">${esc(s.footer)}</textarea></label>`+field('emergencyPhone','Teléfono de guardia (solo urgencias)',s.emergencyPhone||'','tel')+`<label class="wide">Aviso obligatorio para el personal<textarea name="staffNotice" maxlength="1500" placeholder="Es OBLIGATORIO presentarse con la camiseta corporativa y los EPI…">${esc(s.staffNotice||'')}</textarea><small>Aparece destacado en la página de cada servicio del área de empleado.</small></label>`;}
function settingsPage(){$('#page-actions').innerHTML=button('backup','Exportar datos','download','','');$('#content').innerHTML=`<div class="panel settings-form"><div class="notice">La serie y la numeración se aplican al emitir el documento. Las facturas emitidas conservan sus datos y no se pueden editar. La exportación contiene registros y metadatos; descarga los archivos de contratos desde Documentos.</div><form id="settings-form"><div class="form-grid">${settingsFields()}</div><div class="form-footer"><button class="btn primary" type="submit">Guardar ajustes</button></div></form></div>`;$('#settings-form').onsubmit=async e=>{e.preventDefault();try{await api('settings',{record:{...Object.fromEntries(new FormData(e.target)),revision:data.settings.revision}});await load();toast('Datos de empresa guardados');}catch(err){toast(err.message,true);}};}
function auditPage(){return activityPage();}
function auditPageOld(){const labels={create:'Creación',update:'Modificación',archive:'Archivo',issue:'Emisión',payment:'Cobro',upload:'Documento subido',user:'Usuario actualizado',settings:'Ajustes',setup:'Primer gestor',confirmed:'Asignación confirmada',rejected:'Rechazo',availability:'Disponibilidad','clock-in':'Entrada','clock-out':'Salida','qr-in':'Entrada por QR','qr-out':'Salida por QR','attendance-adjust':'Corrección de fichaje','quote-invoice':'Conversión a factura',password:'Contraseña cambiada'};$('#content').innerHTML=table(['Fecha y hora','Persona','Operación','Sección','Referencia / Motivo'],(data.audit||[]).map(a=>`<tr><td>${stamp(a.time)}</td><td>${esc(a.name)}</td><td>${esc(labels[a.action]||a.action)}</td><td>${esc(navs.find(n=>n[0]===a.kind)?.[1]||a.kind)}</td><td><small>${esc(a.recordId)}</small>${a.reason?`<small>${esc(a.reason)}</small><small>${stamp(a.before?.checkIn)} → ${stamp(a.after?.checkIn)}</small><small>${stamp(a.before?.checkOut)} → ${stamp(a.after?.checkOut)}</small>`:''}</td></tr>`));}
function download(text,filename,type='text/plain'){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function exportCSV(){const rows=filtered(page);if(!rows.length)return toast('No hay registros para exportar');const cols=[...new Set(rows.flatMap(r=>Object.keys(r).filter(k=>typeof r[k]!=='object')))];const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';download('\ufeff'+[cols,...rows.map(r=>cols.map(c=>r[c]))].map(r=>r.map(cell).join(';')).join('\r\n'),`NOVA_${page}_${day()}.csv`,'text/csv;charset=utf-8');}
function parseCSV(source){source=source.replace(/^\ufeff/,'');const delimiter=source.split('\n')[0].includes(';')?';':',';let rows=[],row=[],v='',quoted=false;for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}else if(c===delimiter&&!quoted){row.push(v);v='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&source[i+1]==='\n')i++;row.push(v);if(row.some(x=>x.trim()))rows.push(row);row=[];v='';}else v+=c;}if(quoted)throw new Error('El CSV contiene comillas sin cerrar.');row.push(v);if(row.some(x=>x.trim()))rows.push(row);return rows;}
function importCSV(){const kind=page;modal('Importar '+(kind==='workers'?'trabajadores':'clientes'),`<div class="notice">Columnas: <b>name</b> (obligatoria), email, phone, taxId, address, ${kind==='workers'?'specialty, costRate':'contact, paymentDays'}. Máximo 200 filas por importación. Se crean fichas nuevas; revisa posibles duplicados.</div><input type="file" id="csv-file" accept=".csv,text/csv"><div id="import-preview"></div><div class="form-footer"><button class="btn" data-action="csv-template" data-kind="${kind}">Descargar plantilla</button><button class="btn primary" id="import-run" disabled>Importar</button></div>`);let prepared=[];$('#csv-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>1024*1024)throw new Error('CSV demasiado grande.');const csv=parseCSV(await file.text());const headers=csv.shift().map(x=>x.trim());if(!headers.includes('name'))throw new Error('Falta la columna name.');if(csv.length>200)throw new Error('Divide el archivo en bloques de hasta 200 filas.');prepared=csv.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||''])));if(prepared.some(r=>!r.name.trim()))throw new Error('Hay filas sin nombre.');const duplicate=prepared.filter(r=>list(kind).some(x=>x.name.toLowerCase()===r.name.toLowerCase()||(r.taxId&&x.taxId===r.taxId)));if(duplicate.length)throw new Error('Ya existen '+duplicate.length+' fichas del archivo. Retíralas del CSV para evitar duplicados.');$('#import-preview').innerHTML=`<div class="notice">${prepared.length} fichas listas para importar.</div><div class="import-preview">${table(['Nombre','Correo','Móvil'],prepared.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.phone)}</td></tr>`))}</div>`;$('#import-run').disabled=!prepared.length;}catch(err){prepared=[];$('#import-run').disabled=true;$('#import-preview').innerHTML=`<div class="error">${esc(err.message)}</div>`;}};
 $('#import-run').onclick=async e=>{e.target.disabled=true;let saved=0;try{for(const row of prepared){await api('save',{kind,record:{...row,active:true}});saved++;}$('#modal').close();await load();toast(saved+' fichas importadas');}catch(err){prepared=prepared.slice(saved);$('#import-preview').innerHTML=`<div class="error">${saved} fichas guardadas. ${esc(err.message)}. Quedan ${prepared.length} sin importar.</div>`;await load();}finally{e.target.disabled=false;}};}
async function runMutation(op,b,msg){if(busy)return;busy=true;try{await api(op,b);$('#modal').close();await load();toast(msg);}catch(err){toast(err.message,true);}finally{busy=false;}}
/* v110 · dietas en el cierre (pago al trabajador / cobro al cliente) */
document.addEventListener('change',async e=>{const s=e.target.closest&&e.target.closest('select[data-diet]');if(!s)return;try{await api('assignment-diets',{id:s.dataset.id,[s.dataset.diet]:Number(s.value)});toast('Dietas actualizadas');await load();}catch(x){toast(x.message,true);await load();}});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-action],[data-page]');if(!el)return;const a=el.dataset.action,id=el.dataset.id,kind=el.dataset.kind;try{
 if(a==='liq-filter'){liqFilter=id;closedPage();return;}
 if(a==='cdr-send'){const d=el.dataset.date,st=el.dataset.start,en=el.dataset.end,t=el.dataset.type,sv=find('services',id);
  if(!confirm('¿Enviar a '+name('clients',sv?.clientId)+' el cierre provisional de '+(st?'el turno '+(t?t+' · ':'')+st+'–'+en+' del ':'todo el ')+fmt(d)+'?\n\nLo verá en su servicio, en «Cierres provisionales», con lo que lleva gastado (sin tarifas ni nombres).'))return;
  try{const r=await api('client-day-report',{serviceId:id,date:d,...(st?{start:st,end:en,serviceType:t}:{})});await load();dayReportDone(r.record);}catch(x){toast(x.message,true);}return;}
 if(a==='cdr-print'){if(window.__cdrRep){$('#print-area').innerHTML=dayReportPaper(window.__cdrRep);window.print();}return;}
 if(a==='cdr-mail'){if(window.__cdrRep)mailDayReport(window.__cdrRep);return;}
 if(a==='line-certify'){const ids=String(id).split(',').filter(Boolean),on=el.dataset.on==='1';return runMutation('line-certify',{ids,certified:on},on?(ids.length>1?ids.length+' líneas realizadas':'Línea realizada'):'Certificación retirada');}
 if(el.dataset.page){if(['service-workspace','worker-page'].includes(page))history.replaceState(null,'',location.pathname+location.search);page=el.dataset.page;query='';filter='';document.body.classList.remove('nav-open');renderNav();render();if(!a||a==='navigate')return;}
 if(a==='service-home'){page='services';renderNav();return render()}
 if(a==='service-doc-new')return editor('documents','',{serviceId:id,shareWithStaff:true,type:'service'});
 if(a==='coord-day-reopen')return runMutation('coord-day-reopen',{id},'Día reabierto para el coordinador');
 if(a==='crew-day-reopen')return runMutation('crew-day-reopen',{serviceId:el.dataset.service,date:el.dataset.date},'Día reabierto para el Crew Head');
 if(a==='incident-apply-category'){const i=find('incidents',id);if(!i)return;return editor('assignments',i.assignmentId,{categoryId:i.requestedCategoryId,_applyTariff:true});}
 if(a==='invoice-tab'){invoiceTab=el.dataset.tab;return invoicesPage()}
 if(a==='bill-create'){if(busy)return;busy=true;try{const r=await api('invoice-from-service',{serviceId:id,...(el.dataset.date?{date:el.dataset.date}:{})});await load();invoiceTab='draft';if(page==='invoices')invoicesPage();detail('invoices',r.record.id);toast((r.records||[]).length>1?'Se han creado '+r.records.length+' borradores, uno por cada sociedad de facturación del cliente. Revísalos y emítelos.':'Borrador de factura creado. Revísalo y emítelo.');}catch(err){toast(err.message,true)}finally{busy=false}return}
 if(a==='invoice-mail')return mailInvoice(id);
 if(a==='invoice-sent'){const r=find('invoices',id);return runMutation('invoice-mark-sent',{id,revision:r.revision,to:el.dataset.to||''},'Factura marcada como enviada')}
 if(a==='worker-back'){history.replaceState(null,'',location.pathname+location.search);page='workers';renderNav();return render()}
 if(a==='worker-photo')return workerPhotoUpload(id);
 if(a==='worker-category')return toggleWorkerCategory(id,el.dataset.cat);
 if(a==='picker-assign')return pickerAssign(id);
 if(a==='picker-profile')return openWorkerPage(id);
 if(a==='picker-advanced'){const l=find('orderLines',id);return editor('assignments','',{orderLineId:id,serviceId:l?.serviceId});}
 if(a==='flow-open'){serviceFocus=id;openServicePage(id);serviceTab=el.dataset.tab||'planning';return serviceWorkspacePage();}
 if(a==='flow-remind')return remindPending(id);
 if(a==='worker-contract')return contractModal(id);
 if(a==='line-manage')return lineModal(id);
 if(a==='line-diet'){const on=el.dataset.on==='1';el.disabled=true;return runMutation('line-update',{id,diets:!on},on?'Dieta quitada':'Dieta puesta');}
 if(a==='tariff-cat-delete'){const t=find('tariffs',id)||(data.tariffs||[]).find(x=>x.id===id);if(!t||!confirm('¿Eliminar la categoría '+t.name+' de TODAS las tarifas?'))return;try{await api('tariff-category-delete',{name:t.name});await load();toast('Categoría eliminada de todas las tarifas');}catch(e){toast(e.message,true);}return}
 if(a==='wc-save-notes')return workerAdmin(id,{internalNotes:$('#wc-notes').value},'Comentarios guardados');
 if(a==='wc-block'){if(!confirm('¿Bloquear a este trabajador? No se le podrá asignar ni ofrecer turnos.'))return;return workerAdmin(id,{sanction:{active:true,until:$('#wc-until').value,reason:$('#wc-reason').value}},'Trabajador bloqueado');}
 if(a==='wc-unblock')return workerAdmin(id,{sanction:{active:false}},'Bloqueo quitado');
 if(a==='wc-veto-add'){const c=$('#wc-veto-add').value;if(!c)return;const w=find('workers',id);return workerAdmin(id,{vetoedClients:[...(w.vetoedClients||[]),c]},'Veto añadido');}
 if(a==='wc-veto-remove'){const w=find('workers',id);return workerAdmin(id,{vetoedClients:(w.vetoedClients||[]).filter(x=>x!==el.dataset.client)},'Veto quitado');}
 if(a==='block-coordinator'){coordPickQuery='';return coordinatorPicker(id);}
 if(a==='coord-pick')return setBlockCoordinator(coordPickBlock,id);
 if(a==='coord-pick-clear')return setBlockCoordinator(id,'');
 if(a==='line-change')return lineUnassign(id,true);
 if(a==='line-unassign')return lineUnassign(id,false);
 if(a==='line-unassign-quick')return lineUnassign(id,false,true);
 if(a==='line-delete')return lineDelete(id);
 if(a==='line-dup')return lineDuplicate(id);
 if(a==='offer-slot')return offerModal(id);
 if(a==='offer-cancel'){const o=(data.offers||[]).find(x=>x.id===id);if(!o||!confirm('¿Retirar la oferta? El personal dejará de verla.'))return;try{await api('offer-close',{id,status:'cancelled'});await load();toast('Oferta retirada');assignPicker(o.orderLineId);}catch(e){toast(e.message,true);}return}
 if(a==='activity-more'){activityLimit+=20;return activityPage();}
 if(a==='quote-mail')return mailQuote(id);
 if(a==='wp-edit'){workerEditing=id;return workerPageAI();}
 if(a==='wp-edit-cancel'){workerEditing='';return workerPageAI();}
 if(a==='oncall-new')return onCallModal('');
 if(a==='oncall-day')return onCallModal(el.dataset.date);
 if(a==='tariff-tab'){tariffSchedule=id;return tariffMatrixPage();}
 if(a==='quote-make-service'){const q=find('quotes',id);if(!q)return;try{const r=await api('quote-status',{id,status:'accepted',revision:q.revision});await load();toast('Servicio creado desde el presupuesto');if(r.service)location.hash='#/servicio/'+r.service.id;}catch(e){toast(e.message,true);}return}
 if(a==='schedules-edit')return schedulesEditor(id);
 if(a==='settlement-reopen'){const sv=find('services',id);const why=prompt('¿Por qué reabres la liquidación de '+(sv?.name||'este servicio')+'? (queda registrado)\n\nPodrás corregir horas, horarios y regularizaciones y volver a marcarla como realizada.');if(why===null)return;try{await api('settlement-reopen',{serviceId:id,reason:why});await load();toast('Liquidación reabierta: corrige y vuelve a marcarla como realizada');}catch(e){toast(e.message,true);}return;}
 if(a==='staff-alerts-done'){staffAlertsShowDone=!staffAlertsShowDone;return staffAlertsModal();}
 if(a==='tariff-align'){try{const r=await api('tariff-schedules-align',{name:el.dataset.name||''});await load();toast((r.records||[]).length+' categoría(s) añadida(s) a las tarifas que les faltaban. Revisa sus precios.');}catch(e){toast(e.message,true);}return}
 if(a==='tariff-cat-delete-name'){const n=el.dataset.name;if(!confirm('¿Eliminar la categoría '+n+' de TODAS las tarifas?'))return;try{await api('tariff-category-delete',{name:n});await load();toast('Categoría eliminada de todas las tarifas');}catch(e){toast(e.message,true);}return}
 if(a==='tariff-cat-new')return tariffCategoryModal('');
 if(a==='tariff-cat-edit')return tariffCategoryModal(id);
 if(a==='history')return historyModal(kind,id);
 if(a==='flow-phase'){page='services';serviceScope=el.dataset.scope;query='';filter='';renderNav();return render()}
 if(a==='svc-scope-go'){page='services';serviceScope=el.dataset.scope;query='';filter='';renderNav();return render()}
 if(a==='svc-scope'){serviceScope=el.dataset.scope;return render()}
 if(a==='incident-tab'){incidentTab=el.dataset.tab;return managerIncidentsPage()}
 if(a==='msg-peer'){msgPeer=id;msgMobileChat=true;return managerMessagesPage()}
 if(a==='broadcast')return broadcastModal();
 if(a==='go-filter'){if(el.dataset.target==='invoices')invoiceTab=el.dataset.filter==='overdue'?'open':'pending';page=el.dataset.target;query='';filter=el.dataset.filter||'';renderNav();return render()}
 if(a==='avail-week'){const dir=Number(el.dataset.dir);availWeek=dir?isoAdd(availWeek||mondayOf(day()),7*dir):mondayOf(day());return teamAvailabilityPage()}
 if(a==='service-status'){const sv=find('services',id);if(!sv||sv.status===el.dataset.status)return;return runMutation('save',{kind:'services',record:{...sv,status:el.dataset.status}},'Estado del servicio actualizado')}
 if(a==='global-search')return globalSearch();
 if(a==='open-service'){if($('#modal').open)$('#modal').close();return openServicePage(id);}
 if(a==='service-back'){history.replaceState(null,'',location.pathname+location.search);page='services';renderNav();return render()}

 if(a==='service-day-new')return serviceDayEditor();
 if(a==='service-day-edit')return serviceDayEditor(id);
 if(a==='worker-tab'){workerTab=id;return render();}
 if(a==='block-propose'){proposeSeed=Date.now()%100000;return proposeModal(id);}
 if(a==='propose-again'){proposeSeed=proposeSeed*31+7;return proposeModal(id);}
 if(a==='propose-assign')return proposeAssign();
 if(a==='worker-sort'){if(workerSort===id)workerSortDir=-workerSortDir;else{workerSort=id;workerSortDir=id==='name'||id==='since'?1:-1;}return render();}
 if(a==='quote-tab'){quoteTab=id;return render();}
 if(a==='workers-import')return workersImportModal();
 if(a==='workers-import-run')return workersImportRun();
 if(a==='aq-open'){quotePrefill=null;return quotePlanEditor(id);}
 if(a==='cr-quote'){const r=(data.clientRequests||[]).find(x=>x.id===id);if(!r)return;quotePrefill={requestId:r.id,title:r.title,clientId:r.clientId,serviceName:r.title,contactName:r.contactName||'',contactPhone:r.contactPhone||'',staffPlan:(r.lines||[]).map(l=>({clientAsk:l.role,needsVehicle:!!l.needsVehicle,quantity:l.quantity,categoryId:l.categoryId==='HAND'?'':l.categoryId,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,pause:l.pause||0,serviceType:(l.serviceType||'SERVICIO').toUpperCase(),team:l.team||'',locationName:l.locationName||r.venue||'',locationAddress:l.locationName?(l.locationAddress||''):(r.address||''),placeLat:l.locationName?(l.placeLat??''):(r.venueLat??''),placeLng:l.locationName?(l.placeLng??''):(r.venueLng??'')}))};page='quote-create';planQuoteId='';quotePlanEditor('');setTimeout(()=>{const f=document.getElementById('quote-plan-form');if(f&&f.serviceVenue&&r.venue){f.serviceVenue.value=r.venue+(r.address&&!r.address.startsWith(r.venue)?', '+r.address:'');if(r.venueLat!=null&&f.serviceVenueLat){f.serviceVenueLat.value=r.venueLat;f.serviceVenueLng.value=r.venueLng;}}},50);return;}
 if(a==='cr-status'){const r=(data.clientRequests||[]).find(x=>x.id===id);const st=el.dataset.status;const go=async note=>{try{await api('client-request-update',{id,status:st,managerNote:note??r.managerNote??'',revision:r.revision});await load();toast(st==='done'?'Hecho':st==='rejected'?'Respondido al cliente':'Petición reabierta');}catch(x){toast(x.message,true);}};
  if(st==='rejected'){modal('No se puede hacer',`<form class="form-grid" id="cr-rej"><label class="wide">Explícaselo al cliente (lo verá en NOVA Clientes)<textarea name="note" required placeholder="p. ej. No tenemos personal disponible esos días"></textarea></label><div class="form-footer wide"><button class="btn primary" type="submit">Enviar</button></div></form>`);$('#cr-rej').onsubmit=async e=>{e.preventDefault();$('#modal').close();await go(e.target.note.value);};return;}
  return go();}
 if(a==='cr-type'){crType=id;return clientRequestsPage();}
 if(a==='staff-alerts')return staffAlertsModal();
 if(a==='staff-alert'){const st=el.dataset.status;if(st==='unjustified'&&!confirm('¿Marcar esta baja como NO justificada? Contará como no presentado en la ficha del trabajador.'))return;if(st==='removed'&&!confirm('¿Aceptar la baja? El trabajador se quitará del servicio y el puesto quedará sin cubrir.'))return;try{await api('staff-alert-resolve',{id,status:st});await load();staffAlertsModal();toast(({removed:'Trabajador quitado del servicio. Ahora indica si es justificada.',declined:'Baja rechazada: sigue asignado',unjustified:'Marcado como no presentado',justified:'Marcada como justificada'})[st]||'Baja actualizada');}catch(x){toast(x.message,true)}return;}
 if(a==='msg-box'){msgBox=id;msgPeer='';return managerMessagesPage();}
 if(a==='client-change-seen'){try{await api('client-change-seen',{serviceId:id});await load();toast('Cambios revisados');}catch(x){toast(x.message,true);}return;}
 if(a==='cm-open'){cmClient=id;clientRequestsPage();const unread=(data.clientMessages||[]).some(m=>m.clientId===id&&m.from==='client'&&!m.readByOffice);if(unread)api('client-messages-seen',{clientId:id}).then(load).catch(()=>{});return;}
 if(a==='client-day-report'){const sv=find('services',id);const ds=[...new Set(data.assignments.filter(x=>x.serviceId===id&&!x.archived&&x.status!=='rejected').map(x=>x.date))].sort();const sent=new Set((data.clientDayReports||[]).filter(r=>r.serviceId===id).map(r=>r.date));
  if(!ds.length)return toast('Este servicio todavía no tiene turnos asignados.',true);
  modal('Cierre provisional al cliente',`<form class="form-grid" id="cdr"><p class="footnote wide">Envía al cliente las horas y el importe de un día (turnos, personas, horas facturables y dietas). Lo verá en su servicio con lo que lleva gastado. Revisa antes las horas reales del día.</p><label class="wide">Día<select name="date">${ds.map(d=>`<option value="${d}" ${d===today()?'selected':''}>${fmt(d)}${sent.has(d)?' · ya enviado (se actualizará)':''}</option>`).join('')}</select></label><div class="form-error" hidden></div><div class="form-footer wide"><button class="btn primary" type="submit">Enviar al cliente</button></div></form>`);
  $('#cdr').onsubmit=async e=>{e.preventDefault();try{const r=await api('client-day-report',{serviceId:id,date:e.target.date.value});await load();dayReportDone(r.record);}catch(x){const er=e.target.querySelector('.form-error');er.textContent=x.message;er.hidden=false;}};return;}
 if(a==='cr-names'){const r=(data.clientRequests||[]).find(x=>x.id===id);try{await api('client-names-toggle',{serviceId:r.serviceId,show:true});await load();toast('El cliente ya ve los nombres del personal de este servicio');}catch(x){toast(x.message,true);}return;}
 if(a==='cr-tab'){crTab=id;return clientRequestsPage();}
 if(a==='client-access'){const c=find('clients',id),u=(data.clientUsers||[]).find(x=>x.clientId===id);modal(u?'Acceso al Área Clientes':'Crear acceso al Área Clientes',`<form class="form-grid" id="ca-form">${field('username','Usuario',u?.username||c.name.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''),'text','required')}${field('name','Nombre de la persona de contacto',u?.name||c.contact||c.name)}<label>Contraseña ${u?'nueva (vacío = no cambiar)':'inicial'}<input name="password" type="text" minlength="12" ${u?'':'required'} autocomplete="off" placeholder="Mínimo 12 caracteres"></label>${u?`<label class="check"><input type="checkbox" name="active" ${u.active?'checked':''}> Acceso activo</label>`:''}<p class="footnote wide">El cliente entra en <b>${esc(location.origin)}/cliente</b> (o con el botón «Área Clientes» del inicio de sesión).</p><div class="form-error" hidden></div><div class="form-footer wide"><button class="btn primary" type="submit">${u?'Guardar':'Crear acceso'}</button></div></form>`);
  $('#ca-form').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));try{await api('client-user',{clientId:id,username:b.username,name:b.name,password:b.password||'',active:u?b.active==='on':true});$('#modal').close();await load();toast(u?'Acceso actualizado':'Acceso creado: '+b.username);}catch(x){const er=e.target.querySelector('.form-error');er.textContent=x.message;er.hidden=false;}};return;}
 if(a==='client-names'){const s=find('services',id);try{await api('client-names-toggle',{serviceId:id,show:!s.showWorkerNames});await load();toast(s.showWorkerNames?'El cliente ya no ve los nombres':'El cliente ya ve los nombres del personal');}catch(x){toast(x.message,true);}return;}
 if(a==='service-delete'){const s=find('services',id);if(!s)return;const n=data.assignments.filter(x=>x.serviceId===id&&!x.archived).length,hard=data.assignments.some(x=>x.serviceId===id&&!x.archived&&x.checkIn)||s.settlementStatus==='confirmed';
  modal('Eliminar servicio',`<p>Vas a eliminar <b>${esc((s.ref?s.ref+' · ':'')+s.name)}</b>${n?` con sus <b>${n} asignaciones</b>, ofertas y reservas de vehículo`:''}.</p>${hard?'<div class="notice">Este servicio ya tiene <b>fichajes o liquidación</b>. Se perderán de los listados. Las facturas en borrador también se eliminan; con factura emitida no se puede borrar.</div>':''}<p class="footnote">No se puede deshacer.${hard?' Escribe <b>BORRAR</b> para confirmar.':''}</p>${hard?'<input id="del-confirm" autocomplete="off" placeholder="BORRAR">':''}<div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn danger" id="del-go">Eliminar servicio</button></div>`);
  $('#del-go').onclick=async()=>{if(hard&&$('#del-confirm').value.trim().toUpperCase()!=='BORRAR')return toast('Escribe BORRAR para confirmar.',true);try{await api('service-delete',{id,revision:s.revision,force:hard});$('#modal').close();if(page==='service-workspace')page='services';await load();toast('Servicio eliminado');}catch(e){toast(e.message,true)}};return;}
 if(a==='client-delete'){const c=find('clients',id);if(!c)return;const sv=list('services').filter(x=>x.clientId===id).length;
  modal('Eliminar cliente',`<p>Vas a eliminar a <b>${esc(c.name)}</b>${sv?` y sus <b>${sv} servicio(s)</b>, presupuestos y peticiones`:''}. Su acceso a NOVA Clientes quedará desactivado.</p><p class="footnote">No se puede deshacer. Si tiene facturas emitidas, no se podrá eliminar (desactívalo en su ficha). Escribe <b>BORRAR</b> para confirmar.</p><input id="del-confirm" autocomplete="off" placeholder="BORRAR"><div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn danger" id="del-go">Eliminar cliente</button></div>`);
  $('#del-go').onclick=async()=>{if($('#del-confirm').value.trim().toUpperCase()!=='BORRAR')return toast('Escribe BORRAR para confirmar.',true);try{await api('client-delete',{id});$('#modal').close();document.getElementById('modal')?.close?.();await load();toast('Cliente eliminado');}catch(e){toast(e.message,true)}};return;}
 if(a==='regularize'){const x=data.assignments.find(y=>y.id===id);const regs=x.regularizations||[];
  modal('Regularización · '+name('workers',x.workerId),`<p class="footnote">Importe que la empresa suma (o resta, con signo −) a la liquidación del trabajador en este turno (${fmt(x.date)} ${esc(x.start)}–${esc(x.end)}). <b>El cliente no lo ve</b> y no se factura.</p>${regs.length?`<div class="table-wrap"><table><tbody>${regs.map(r=>`<tr><td>${esc(r.concept)}<small>${esc(r.by||'')} · ${esc(stamp(r.at))}</small></td><td><b>${euro(r.amount)}</b></td><td><button class="icon-btn danger-soft" data-action="regularize-del" data-id="${esc(x.id)}" data-reg="${esc(r.id)}" aria-label="Quitar">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>`:''}<form class="form-grid" id="reg-form">${field('concept','Concepto','','text','required placeholder="p. ej. Plus nocturnidad, transporte, ajuste…"',true)}${field('amount','Importe (€)','','number','required step="0.01"')}<div class="form-error wide" hidden></div><div class="form-footer wide"><button class="btn primary" type="submit">Añadir regularización</button></div></form>`);
  $('#reg-form').onsubmit=async e=>{e.preventDefault();try{await api('assignment-regularize',{id,concept:e.target.concept.value,amount:Number(e.target.amount.value)});$('#modal').close();await load();toast('Regularización añadida');}catch(er){const f=e.target.querySelector('.form-error');f.textContent=er.message;f.hidden=false;}};return;}
 if(a==='regularize-del'){try{await api('assignment-regularize',{id,removeId:el.dataset.reg});$('#modal').close();await load();toast('Regularización quitada');}catch(e){toast(e.message,true)}return;}
 if(a==='quote-delete'){const q=find('quotes',id);if(!q)return;if(!confirm('¿Eliminar el presupuesto '+(q.number||q.ref||'')+'? Esta acción no se puede deshacer.'))return;try{await api('archive',{kind:'quotes',id,revision:q.revision});await load();toast('Presupuesto eliminado');}catch(e){toast(e.message,true)}return;}
 if(a==='wp-tab'){wpTab=id;workerPageAI();window.scrollTo({top:Math.min(window.scrollY,($('.wp-tabs')?.offsetTop||0)-20)});return;}
 if(a==='worker-cat-group')return toggleWorkerCategoryGroup(id,el.dataset.group,el.dataset.mode==='on');
 if(a==='veh-select'){vehSel=id;return vehiclesPage();}
 if(a==='veh-month'){vehMonth=shiftMonth(vehMonth,Number(id));return vehiclesPage();}
 if(a==='veh-new')return vehicleModal('');
 if(a==='veh-edit')return vehicleModal(id);
 if(a==='veh-day')return vehicleDayModal(vehSel,id);
 if(a==='veh-unbook'){if(!confirm('¿Liberar esta reserva?'))return;try{await api('vehicle-unbook',{id});await load();toast('Reserva liberada');if($('#modal').open)vehicleDayModal(vehSel,el.dataset.date);}catch(e){toast(e.message,true)}return;}
 if(a==='service-block-new')return serviceBlockEditor('',el.dataset.date||'');
 if(a==='service-block-edit')return serviceBlockEditor(id);
 if(a==='service-block-add-positions')return blockAddCategories(id);
 if(a==='worker-mode'){if(!data.user.workerId){if(!confirm('Para usar el modo trabajador se creará tu ficha de trabajador con tu nombre (podrás asignarte servicios y fichar como cualquier trabajador). ¿Continuar?'))return;try{await api('my-worker-profile',{});}catch(x){toast(x.message,true);return;}}location.href='/empleado';return;}
 if(a==='chat-mute'){const muted=!chatMuted(id);try{const r=await api('chat-mute',{key:id,muted});data.chatMutes=r.chatMutes;toast(muted?'Chat silenciado: no te llegarán avisos':'Avisos activados para este chat');managerMessagesPage();}catch(e){toast(e.message,true)}return;}
 if(a==='chat-delete'){if(!confirm('¿Borrar este chat? Se borran todos sus mensajes y archivos para todos (también en la app del trabajador o del cliente). No se puede deshacer.'))return;try{const r=await api('chat-delete',{key:id});msgPeer='';msgMobileChat=false;window.WaChat?.closed();toast(r.deleted+' mensaje(s) borrado(s)');await load();}catch(e){toast(e.message,true)}return;}
 if(a==='line-reserve-off'){if(!confirm('¿Quitar la reserva de este puesto? Se liquidará con su categoría y horas reales.'))return;try{await api('order-line-reserve',{id,reserve:false});toast('Reserva quitada');await load();}catch(e){toast(e.message,true)}return;}
 if(a==='service-block-operators')return serviceBlockOperatorsEditor(id);
 if(a==='block-operator-remove'){const o=find('serviceBlockOperators',id);if(!o)return;return runMutation('service-block-operator-remove',{id:o.id,revision:o.revision},'Coordinador retirado')}
 if(a==='block-category-add'){captureBlockCategories();{const last=blockCategoryRows[blockCategoryRows.length-1]||{};blockCategoryRows.push({categoryId:'',quantity:1,start:last.start,end:last.end,pause:last.pause});}return drawBlockCategories()}
 if(a==='block-category-remove'){captureBlockCategories();blockCategoryRows.splice(Number(el.dataset.index),1);return drawBlockCategories()}
 if(a==='service-place-new')return servicePlaceEditor();
 if(a==='service-place-edit')return servicePlaceEditor(id);
 if(a==='service-maps-search'){
  const q=[$('#editor [name=address]')?.value,$('#editor [name=name]')?.value].filter(Boolean).join(', ');
  window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q||'España'),'_blank','noopener,noreferrer');return;
 }
 if(a==='service-coordinator-new')return serviceCoordinatorEditor();
 if(a==='service-place-remove')return confirmServiceAction('place',id);
 if(a==='service-day-remove')return confirmServiceAction('day',id);
 if(a==='service-block-remove')return confirmServiceAction('block',id);
 if(a==='service-coordinator-remove')return confirmServiceAction('coordinator',id);
 if(a==='service-remove-confirm'){
  const type=el.dataset.deleteType,ops={place:'service-place-delete',day:'service-day-delete',block:'service-block-delete',coordinator:'service-coordinator-delete'};
  const kinds={place:'servicePlaces',day:'serviceDays',block:'serviceBlocks',coordinator:'serviceCoordinators'};
  if(!ops[type])return;const record=find(kinds[type],id);
  return runMutation(ops[type],{id,revision:record.revision},'Elemento eliminado');
 }

 if(a==='service-tab'){serviceTab=el.dataset.tab;return serviceWorkspacePage()}
 if(a==='quote-create-cancel'){page='quotes';renderNav();return render()}
 if(a==='quote-plan-new')return quotePlanEditor();
 if(a==='quote-plan-edit')return quotePlanEditor(id);
 if(a==='quote-plan-add'){captureQuotePlanRows();planRows.push({...planRows.at(-1),quantity:1,categoryId:''});return drawQuotePlanRows()}
 if(a==='quote-plan-duplicate'){captureQuotePlanRows();planRows.splice(Number(el.dataset.index)+1,0,{...planRows[Number(el.dataset.index)]});return drawQuotePlanRows()}
 if(a==='quote-plan-day-del'){captureQuotePlanRows();const d=el.dataset.date,n=planRows.filter(p=>p.date===d).length;if(n&&!confirm('¿Eliminar este día y sus '+n+' línea(s)?'))return;planRows=planRows.filter(p=>p.date!==d);return drawQuotePlanRows()}
 if(a==='quote-plan-remove'){captureQuotePlanRows();planRows.splice(Number(el.dataset.index),1);return drawQuotePlanRows()}
 if(a==='tariff-new-schedule')return newTariffSchedule();
  if(a==='service-create-cancel'){page='services';renderNav();return render()}
 if(a==='service-wizard')return serviceWizard(el.dataset.quoteId||'');
  if(a==='new'&&kind==='services')return serviceWizard();
 if(a==='edit'&&kind==='quotes'&&find('quotes',id)?.staffPlan?.length)return quotePlanEditor(id);
  if(a==='new'||a==='edit')return editor(kind,id);
 if(a==='view'&&kind==='workers')return openWorkerPage(id);
 if(a==='view'&&kind==='services'){if($('#modal').open)$('#modal').close();return openServicePage(id);}
 if(a==='view')return detail(kind,id);
 if(a==='close')return $('#modal').close();
 if(a==='refresh'){await load();return toast('Datos actualizados');}
 if(a==='logout'){await api('logout',{}).catch(()=>{});data={};location.replace('/entrar?out=1');return;}
 if(a==='show-password'){const i=$('#auth-password');i.type=i.type==='password'?'text':'password';return;}
 if(a==='add-line'){$('#invoice-lines').insertAdjacentHTML('beforeend',lineHTML({description:'',quantity:1,price:0,vat:data.settings.vat}));lineTotal();return;}
 if(a==='remove-line'){if($$('.invoice-line').length>1)el.closest('.invoice-line').remove();lineTotal();return;}
 if(a==='wizard-add-position'){captureWizardPositions();wizardPositions.push({});return wizardRows()}
  if(a==='wizard-duplicate-position'){captureWizardPositions();const i=Number(el.dataset.index);wizardPositions.splice(i+1,0,{...wizardPositions[i],workerId:''});return wizardRows()}
  if(a==='wizard-add-day'){captureWizardPositions();const last=wizardPositions.at(-1)||{};const source=last.date||$('#service-wizard-form [name=date]')?.value||day();const next=new Date(source+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);const date=next.toISOString().slice(0,10);wizardPositions.push({...last,date,endDate:date,workerId:''});return wizardRows()}
  if(a==='wizard-remove-position'){captureWizardPositions();wizardPositions.splice(Number(el.dataset.index),1);return wizardRows()}
  if(a==='add-slot')return editor('orderLines','',{serviceId:id});
  if(a==='assign-slot'){pickerQuery='';pickerShowAll=false;pickerVehicle='';return assignPicker(id);}
  if(a==='assign-service')return editor('assignments','',{serviceId:id});
 if(a==='worker-user'){const existing=list('users').find(u=>u.workerId===id);return existing?editor('users',existing.id):editor('users','',{workerId:id,name:name('workers',id)});}
 if(a==='worker-document')return editor('documents','',{workerId:id});
 if(a==='settlement-confirm'){const sv=find('services',id),as=list('assignments').filter(x=>x.serviceId===id),open=as.filter(x=>x.checkIn&&!x.checkOut&&!x.noShow).length,days=[...new Set(as.map(x=>x.date))],closed=new Set([...list('coordClosures'),...list('crewDayClosures')].filter(c=>c.serviceId===id).map(c=>c.date)),unclosed=days.filter(d=>!closed.has(d)).length;const warn=[unclosed?'· '+unclosed+' día(s) sin cerrar por el coordinador':'',open?'· '+open+' fichaje(s) abiertos: se cerrarán con la hora de fin prevista':'',sv&&sv.status!=='completed'?'· El servicio se marcará como finalizado':''].filter(Boolean);if(!confirm('¿Certificar la liquidación de '+(sv?.name||'este servicio')+'?'+(warn.length?'\n\n'+warn.join('\n'):'')+'\n\nLos trabajadores verán su importe y el servicio desaparecerá de su app.'))return;}
 if(a==='settlement-confirm')return runMutation('settlement-confirm',{serviceId:id,revision:find('services',id).revision},'Liquidación realizada: los trabajadores ya ven su importe');
  if(a==='quote-service')return runMutation('quote-from-order',{serviceId:id},'Presupuesto creado');
  if(a==='invoice-service')return runMutation('invoice-from-service',{serviceId:id},'Borrador(es) creado(s). Si el cliente factura a varias sociedades, hay uno por sociedad. Revísalos antes de emitir.');
 if(a==='clock')return runMutation('clock',{id,revision:find('assignments',id).revision,action:el.dataset.clock},'Fichaje registrado');
 if(a==='confirm')return runMutation('confirm',{id,revision:find('assignments',id).revision,status:el.dataset.status},'Respuesta guardada');
 if(a==='issue'){
 const r=find(kind,id);modal('Confirmar emisión',`<div class="notice">Se asignará un número definitivo a este ${kind==='quotes'?'presupuesto':'documento'}. Sus conceptos y datos fiscales quedarán bloqueados.</div><div class="metric-row"><span>Cliente: <b>${esc(name('clients',r.clientId))}</b></span><span>Total: <b>${euro(r.total)}</b></span></div><div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn primary" data-action="issue-confirm" data-kind="${kind}" data-id="${id}">Emitir documento</button></div>`);return;
 }
 if(a==='issue-confirm')return runMutation('issue',{kind,id,revision:find(kind,id).revision},'Documento emitido');
 if(a==='payment')return payment(id);
 if(a==='qr')return showQR(id);
 
 if(a==='attendance-adjust'||a==='attendance-service-edit')return adjustAttendance(id);
 if(a==='quote-invoice')return runMutation('quote-invoice',{id},'Borrador de factura creado');
 if(a==='quote-status'&&el.dataset.status==='accepted'){const q=find('quotes',id);if(q&&(q.staffPlan||[]).length){if(!confirm('¿Marcar el presupuesto como aceptado? Se creará el servicio automáticamente con todas sus jornadas, ubicaciones, bloques y puestos.'))return;try{const r=await api('quote-status',{id,status:'accepted',revision:q.revision});await load();toast('Presupuesto aceptado · servicio creado');if(r.service)location.hash='#/servicio/'+r.service.id;}catch(e){toast(e.message,true);}return;}return serviceWizard(id);}
  if(a==='quote-status')return runMutation('quote-status',{id,revision:find('quotes',id).revision,status:el.dataset.status},'Presupuesto actualizado');
 if(a==='print'){$('#print-area').innerHTML=paper(find(kind,id),kind);window.print();return;}
 if(a==='archive'){
 const r=find(kind,id);if(kind==='workers'){modal('Archivar trabajador',`<p><b>${esc(r?.name||'')}</b> pasará a <b>Históricos</b>: deja de aparecer al asignar y en las ofertas, y pierde el acceso a la app. Se conserva todo su historial y puedes volver a darlo de alta desde su ficha.</p><div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn danger" data-action="archive-confirm" data-kind="workers" data-id="${esc(id)}">Archivar</button></div>`);return;}
 modal('Archivar registro',`<p class="footnote">Se retirará este registro de las listas activas. El servidor conservará su historial y comprobará sus relaciones antes de archivarlo.</p><div class="form-footer"><button class="btn" data-action="close">Cancelar</button><button class="btn danger" data-action="archive-confirm" data-kind="${kind}" data-id="${id}">Archivar</button></div>`);return;
 }
 if(a==='ai-daily-refresh'){aiDaily={...(aiDaily||{}),text:'',facts:null};const el=$('#ai-daily');aiDaily=null;if(el)el.outerHTML=aiDailyHTML();return aiDailyLoad(true);}
 if(a==='ai-worker-report')return aiWorkerReport(id,!!el.dataset.refresh);
 if(a==='ai-team-explain')return aiTeamExplain();
 if(a==='ai-settlement-check')return aiSettlementCheck(id);
 if(a==='ai-settlement-all')return aiSettlementAll();
 if(a==='cr-ai-quote')return aiQuoteDraft({requestId:id});
 if(a==='course-new'){courseDraft={name:'',description:'',assignAll:true,workerIds:[],passScore:70,questions:[{q:'',options:['','',''],correct:-1}]};return courseEditor();}
 if(a==='course-edit'){const c=(data.courses||[]).find(x=>x.id===id);courseDraft=JSON.parse(JSON.stringify(c||{}));courseDraft.questions=courseDraft.questions||[];return courseEditor();}
 if(a==='course-results')return courseResults(id);
 if(a==='course-delete'){if(!confirm('¿Borrar este curso? Los trabajadores dejarán de verlo.'))return;return runMutation('course-delete',{id},'Curso borrado');}
 if(a==='incident-resolve')return runMutation('incident-resolve',{id,revision:find('incidents',id).revision},'Incidencia resuelta');
  if(a==='copy-credentials'){navigator.clipboard?.writeText('Usuario: '+el.dataset.username+'\nContraseña temporal: '+el.dataset.password).then(()=>toast('Credenciales copiadas')).catch(()=>toast('No se pudo copiar',true));return;}
  if(a==='archive-confirm')return runMutation('archive',{kind,id,revision:find(kind,id).revision},kind==='workers'?'Trabajador archivado: ahora está en Históricos':'Registro archivado');
 if(a==='availability')return availability();
 if(a==='month'){const d=new Date(month+'-01T12:00:00');d.setMonth(d.getMonth()+Number(el.dataset.dir));month=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return calendar();}
 if(a==='backup'){const d=await api('backup');download(JSON.stringify(d,null,2),`NOVA_registros_${day()}.json`,'application/json');return;}
 if(a==='export')return exportCSV();
 if(a==='import')return importCSV();
 if(a==='csv-template'){const keys=kind==='workers'?['name','email','phone','taxId','address','specialty','costRate']:['name','email','phone','taxId','address','contact','paymentDays'];download('\ufeff'+keys.join(';')+'\r\n',`NOVA_plantilla_${kind}.csv`,'text/csv;charset=utf-8');return;}
 }catch(err){toast(err.message,true);}
});

async function showQR(id){
 const d=await api('qr-issue',{id});const qr=new window.NOVA_QR_Encoder(0,window.NOVA_QR_Level.M);qr.addData(d.token);qr.make();const n=qr.getModuleCount(),paths=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))paths.push(`M${x+4},${y+4}h1v1h-1z`);
 modal('Mi QR de '+(d.action==='in'?'entrada':'salida'),`<div class="qr-display"><svg viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="Código QR de fichaje"><rect width="100%" height="100%" fill="white"/><path d="${paths.join('')}" fill="black" stroke="none"/></svg><p class="footnote">Muéstralo al coordinador. Caduca en 90 segundos y solo puede utilizarse una vez.</p><input aria-label="Código para copiar" readonly value="${d.token}"><p class="footnote">También puedes copiar el código y entregárselo al coordinador.</p></div><div class="form-footer"><button class="btn primary" data-action="qr" data-id="${id}">Generar nuevo QR</button></div>`);
}
let cameraStream=null,cameraFrame=null;
function stopCamera(){if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;if(cameraFrame)cancelAnimationFrame(cameraFrame);cameraFrame=null;}
async function scanner(){
 modal('Validar fichaje por QR',formWrap(`<div class="wide"><video id="qr-video" autoplay playsinline muted hidden></video><div id="camera-note" class="notice">Puedes pegar el código del trabajador. En navegadores compatibles también puedes activar la cámara.</div><button type="button" class="btn" id="start-camera">Activar cámara</button></div>${field('token','Código QR del trabajador','','text','required autocomplete="off"',true)}`,'Validar fichaje'));
 formHandler(async b=>{await api('qr-redeem',{token:b.token.trim()});stopCamera();});
 $('#start-camera').onclick=async e=>{try{if(!('BarcodeDetector' in window))throw new Error('Este navegador no incorpora lector QR. Pega el código que aparece bajo el QR del trabajador.');stopCamera();cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const video=$('#qr-video');video.srcObject=cameraStream;video.hidden=false;await video.play();const detector=new BarcodeDetector({formats:['qr_code']});const detect=async()=>{if(!cameraStream||!$('#modal').open)return;try{const result=await detector.detect(video);if(result[0]){$('[name=token]').value=result[0].rawValue;stopCamera();$('#camera-note').textContent='Código leído. Pulsa Validar fichaje.';return;}}catch{}cameraFrame=requestAnimationFrame(detect);};detect();}catch(err){$('#camera-note').textContent=err.message;}};
}
function adjustAttendance(id){const r=find('assignments',id);const local=d=>d?new Date(new Date(d).getTime()-new Date(d).getTimezoneOffset()*60000).toISOString().slice(0,16):'';modal('Corregir fichaje',formWrap(field('checkIn','Entrada',local(r.checkIn),'datetime-local')+field('checkOut','Salida',local(r.checkOut),'datetime-local')+field('reason','Motivo de la corrección','','text','required',true)));formHandler(b=>api('attendance-adjust',{...b,id,revision:r.revision,checkIn:b.checkIn?new Date(b.checkIn).toISOString():'',checkOut:b.checkOut?new Date(b.checkOut).toISOString():''}));}
$('#modal').addEventListener('close',stopCamera);

document.addEventListener('input',e=>{if(e.target.closest('#invoice-lines'))lineTotal();});
$('#close-modal').innerHTML=icon('close');$('#close-modal').onclick=()=>$('#modal').close();$('#refresh').innerHTML=icon('refresh');$('#refresh').insertAdjacentHTML('beforebegin',`<button class="search-trigger" data-action="global-search" aria-label="Buscar (Ctrl+K)">${icon('search')}<span>Buscar…</span><kbd>Ctrl K</kbd></button>`);$('#menu').innerHTML=icon('menu');$('#logout').innerHTML=icon('logout');$('#menu').onclick=()=>document.body.classList.toggle('nav-open');$('#shade').onclick=()=>document.body.classList.remove('nav-open');{const sc=$('#side-close');if(sc)sc.onclick=()=>document.body.classList.remove('nav-open');}
$('#account').onclick=()=>{modal('Cambiar mi contraseña',formWrap(field('current','Contraseña actual','','password','required autocomplete="current-password"',true)+field('password','Nueva contraseña (mínimo 12 caracteres)','','password','required minlength="12" maxlength="128" autocomplete="new-password"',true)));formHandler(async b=>{await api('password',b);data={};$('#app').hidden=true;$('#auth').hidden=false;await authScreen();});};
function gestorNotifyTick(){
 const N=window.NovaNotify;if(!N||!data.user)return;renderNotifyBtn();const me=data.user.id,pk='nova-notify-primed-'+me;let primed=false;try{primed=localStorage.getItem(pk)==='1'}catch{}
 const msgs=list('messages').filter(m=>m.senderId!==me&&find('users',m.senderId)?.role!=='manager'),yes=(data.offers||[]).flatMap(o=>Object.entries(o.responses||{}).filter(([,r])=>(r.answer||r)==='yes').map(([w])=>({o,w})));
 if(!primed){msgs.forEach(m=>N.once('gmsg'+m.id));yes.forEach(x=>N.once('gyes'+x.o.id+x.w));try{localStorage.setItem(pk,'1')}catch{}}
 if(!N.enabled())return;
 /* v118 · si el dispositivo recibe push, el aviso ya llegó (no se repite); si no, lo da la app (respetando los chats silenciados). */
 if(N.pushActive&&N.pushActive())for(const m of msgs)N.once('gmsg'+m.id);
 else for(const m of msgs.slice(-5))if(N.once('gmsg'+m.id)&&!chatMuted(m.senderId))N.show('💬 Mensaje de '+name('users',m.senderId),String(m.content||'Archivo adjunto').slice(0,140),{tag:'gmsg-'+m.id,url:'/#chat='+encodeURIComponent(m.senderId)});
 for(const x of yes)if(N.once('gyes'+x.o.id+x.w))N.show((x.o.urgent?'URGENTE · ':'')+name('workers',x.w)+' puede cubrir el puesto',(x.o.info?.serviceName||'')+' · '+(x.o.info?.category||''),{tag:'gyes-'+x.o.id+x.w,url:'/'});
}
function renderNotifyBtn(){/* v136 · campana de notificaciones */$('#top-notify')?.remove();const ref=$('#top-msg')||$('#refresh');if(window.NovaBell&&ref&&data.user)NovaBell.mount(ref,{before:true,user:data.user.id});const wm=$('#worker-mode'),bell=document.querySelector('.nova-bell');if(wm&&bell&&wm.nextElementSibling!==bell)bell.parentNode.insertBefore(wm,bell);}
/* v36: no recargar mientras se escribe o hay cambios sin guardar en la página */
let formDirty=false;
function editingNow(){const f=document.activeElement;return !!(f&&f.matches&&f.matches('input,textarea,select,[contenteditable]'))}
document.addEventListener('input',e=>{const t=e.target;if(t.closest&&t.closest('#content form, main form')&&!t.closest('#modal')&&t.id!=='search')formDirty=true},true);
document.addEventListener('change',e=>{const t=e.target;if(t.closest&&t.closest('#content form, main form')&&!t.closest('#modal'))formDirty=true},true);
document.addEventListener('submit',()=>{setTimeout(()=>{formDirty=false},0)},true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-page]'))formDirty=false},true);
window.addEventListener('beforeunload',e=>{if(formDirty){e.preventDefault();e.returnValue=''}});
setInterval(async()=>{if(!data.user||document.hidden||$('#modal').open||['service-create','quote-create'].includes(page)||polling||busy||formDirty||editingNow()||!NovaQuiet.idle())return;polling=true;try{await NovaQuiet.run(load);}catch(err){$('#sync').textContent='Sin conexión · reintentando';}finally{polling=false;}},300000);
window.addEventListener('online',()=>{if(data.user)load().catch(e=>toast(e.message,true));});
// v87 · el service worker /sw.js se mantiene: es el que recibe los avisos push.
window.addEventListener('popstate',()=>{
 const wm=location.hash.match(/^#\/trabajador\/(.+)$/);if(wm&&find('workers',decodeURIComponent(wm[1]))){workerFocus=decodeURIComponent(wm[1]);page='worker-page';renderNav();return workerPageAI();}
 const match=location.hash.match(/^#\/servicio\/(.+)$/);
 if(match&&find('services',decodeURIComponent(match[1]))){serviceFocus=decodeURIComponent(match[1]);page='service-workspace';renderNav();serviceWorkspacePage();}
 else if(data.user){page='services';renderNav();render();}
});
if(location.hash==='#incidencias'){page='incidents';history.replaceState(null,'',location.pathname);}
(async()=>{try{await load();}catch{await authScreen();}})();
/* v33 tiempo real: consulta ligera de revisión cada 3 s */
/* v221 · datos móviles: cada 3 s solo con un chat abierto; si no, cada 10 s (25 s con datos móviles o ahorro de datos) */
const slowNet=()=>{const c=navigator.connection;return !!c&&(c.saveData||c.type==='cellular'||/(^|-)2g|3g/.test(c.effectiveType||''));};
(()=>{let rev=null,pending=false,lastHidden=0,lastTick=0;setInterval(async()=>{if(!data.user||pending)return;if(document.hidden){if(Date.now()-lastHidden<30000)return;lastHidden=Date.now();}{const fast=page==='messages'&&msgPeer;if(!fast&&Date.now()-lastTick<(slowNet()?25000:10000))return;lastTick=Date.now();}try{const r=await fetch('/api/office/rev',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;const d=await r.json();if(rev===null){rev=d.rev;return;}if(d.rev===rev)return;if(page==='messages'&&msgPeer&&$('#chat-scroll')&&!$('#modal').open&&!busy&&!polling){pending=true;rev=d.rev;try{data=await api('state');managerMessagesPage(true);}finally{pending=false;}return;}if($('#modal').open||['service-create','quote-create'].includes(page)||polling||busy||formDirty||editingNow())return;if(!NovaQuiet.idle())return;pending=true;rev=d.rev;try{await NovaQuiet.run(load);}finally{pending=false;}}catch{}},3000);})();
/* v53 · gestoría más dinámica: contadores animados y aparición escalonada */
function animateCounters(root=document){root.querySelectorAll('.stats strong,.pipe-stage strong,.stat strong').forEach(el=>{if(el.dataset.anim)return;const txt=el.textContent.trim(),m=txt.match(/^(-?[\d.]+)(,\d+)?(.*)$/);if(!m||txt.length>14)return;el.dataset.anim='1';const target=Number(m[1].replace(/\./g,'')),dec=m[2]||'',suf=m[3]||'';if(!isFinite(target)||target===0)return;const t0=performance.now(),dur=650;const step=t=>{const k=Math.min(1,(t-t0)/dur),v=Math.round(target*(1-Math.pow(1-k,3)));el.textContent=v.toLocaleString('es-ES')+(k<1?'':dec)+suf;if(k<1)requestAnimationFrame(step);else el.textContent=txt;};requestAnimationFrame(step);});}
let lastAnimPage='';new MutationObserver(()=>{if(page===lastAnimPage&&document.querySelector('.stats strong[data-anim]'))return;lastAnimPage=page;clearTimeout(animateCounters.t);animateCounters.t=setTimeout(()=>animateCounters(),20);}).observe(document.getElementById('content')||document.body,{childList:true});
/* v54 · ficha completa que rellena el trabajador desde su área */
function workerFichaHTML(w,profile){const P=window.NOVA_PROFILE;if(!P)return '';const p=P.normalize(profile),c=P.completion(profile);
 const val=(v,o={})=>{if(Array.isArray(v)){if(!v.length)return '—';if(typeof v[0]==='object'){const cols=o.cols||[];return `<table class="wpf-table"><thead><tr>${cols.map(x=>`<th>${esc(x[1])}</th>`).join('')}</tr></thead><tbody>${v.map(r=>`<tr>${cols.map(x=>`<td>${esc(r[x[0]]||'—')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}return v.map(x=>`<span class="wpf-chip">${esc(x)}</span>`).join('');}
  if(o.type==='date'&&v)return esc(fmt(v));return v!=null&&String(v)!==''?esc(v):'<span class="muted">—</span>';};
 const secs=P.steps.filter(s=>s.groups.length).map(s=>{const fs=s.groups.filter(Array.isArray).flat();const simple=fs.filter(f=>!['rows','tags','multi'].includes(f[2]?.type)),rich=fs.filter(f=>['rows','tags','multi'].includes(f[2]?.type));
  return `<div class="wpf-sec"><h4>${esc(s.label)}</h4><div class="wpf-grid">${simple.map(([k,l,o={}])=>`<div class="line"><span>${esc(l)}</span><strong>${val(p[k],o)}</strong></div>`).join('')}</div>${rich.map(([k,l,o={}])=>`<div class="line" style="padding:10px 0;border-bottom:1px solid #f1f1f4"><span class="muted" style="font-size:11.5px;text-transform:uppercase">${esc(l.replace(/\s*\(.*\)$/,""))}</span><div style="margin-top:4px">${val(p[k],o)}</div></div>`).join('')}</div>`;}).join('');
 return `<section class="panel pad"><div class="wp-section-head"><h3>Ficha del trabajador</h3><span class="badge ${c.pct===100?'completed':'pending'}">${c.pct}% completada</span></div><p class="muted" style="margin:-4px 0 14px">La rellena el propio trabajador desde su área (Mi ficha)${profile.updatedAt?` · última actualización ${esc(stamp(profile.updatedAt))}`:''}.</p>${secs}</section>`;}
/* v57 · Crear trabajadores + accesos en bloque: «NOMBRE APELLIDOS<tab>TELÉFONO» por línea.
   Usuario = nombre y apellidos juntos, sin acentos ni espacios (p. ej. adrialopezgonzalez). */
const loginNameJS=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/ñ/g,'n').replace(/[^a-z0-9]/g,'');
function parseImportLines(t){return String(t||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[\s,;]+(\+?[\d][\d\s]{6,})$/);return m?{name:m[1].trim(),phone:m[2].replace(/\s/g,'')}:{name:l,phone:''};}).filter(r=>r.name.length>2);}
function workersImportModal(){modal('Crear accesos en bloque',`<div class="form-grid"><label class="wide">Personas (una por línea: nombre y apellidos, y el teléfono detrás)<textarea id="imp-text" rows="12" placeholder="ADRIA LOPEZ GONZALEZ	630812988&#10;ADRIA ROMERO RAMOS	662207139"></textarea></label><label>Contraseña inicial para todos<input id="imp-pass" type="text" minlength="12" autocomplete="off" placeholder="Mínimo 12 caracteres"></label><p class="footnote wide">El usuario de cada persona será su nombre y apellidos juntos, sin espacios ni acentos (p. ej. <b>adrialopezgonzalez</b>). Si la persona ya existe como trabajador, se le crea el acceso; si ya tiene acceso, no se toca. Al entrar puede escribir el usuario con mayúsculas o espacios: también funciona.</p><div class="wide" id="imp-preview"></div></div><div class="modal-actions">${button('workers-import-run','Crear accesos','users','','primary')}</div>`);
 const upd=()=>{const rs=parseImportLines($('#imp-text').value);$('#imp-preview').innerHTML=rs.length?`<p class="muted">${rs.length} personas · ejemplo: <b>${esc(rs[0].name)}</b> → usuario <code>${esc(loginNameJS(rs[0].name))}</code></p>`:'';};$('#imp-text').addEventListener('input',upd);}
async function workersImportRun(){const rs=parseImportLines($('#imp-text')?.value),pw=$('#imp-pass')?.value||'';if(!rs.length)return toast('Pega al menos una persona.',true);if(pw.length<12)return toast('La contraseña debe tener al menos 12 caracteres.',true);
 const btn=document.querySelector('[data-action=workers-import-run]');if(btn)btn.disabled=true;const all=[];
 try{for(let i=0;i<rs.length;i+=10){$('#imp-preview').innerHTML=`<p class="muted">Creando… ${Math.min(i+10,rs.length)} / ${rs.length}</p>`;const r=await api('workers-import',{rows:rs.slice(i,i+10),password:pw});all.push(...r.results);}}catch(e){toast(e.message,true);}
 const lbl={created:'Trabajador y acceso creados',access:'Acceso creado (ya era trabajador)',existing:'Ya tenía acceso: sin cambios',conflict:'Usuario ya usado por otra persona'};
 const n=all.filter(x=>x.status==='created'||x.status==='access').length;
 $('#imp-preview').innerHTML=`<p><b>${n} accesos creados</b> de ${rs.length}.</p>`+table(['Persona','Usuario','Resultado'],all.map(x=>`<tr><td>${esc(x.name)}</td><td><code>${esc(x.username)}</code></td><td>${esc(lbl[x.status]||x.status)}</td></tr>`));
 if(btn)btn.remove();await load();}
/* v59 · Peticiones del Área Clientes */
let crTab='open';
const CR_ST={pending:['Nueva','pending'],in_review:['En revisión','pending'],quoted:['Presupuestada','confirmed'],accepted:['Aceptada','completed'],rejected:['Rechazada','cancelled'],done:['Gestionada','completed'],cancelled:['Anulada por el cliente','cancelled']};
const CR_TYPE={rating:'Valoración',quote:'Pedido / presupuesto',change:'Cambio en servicio',names:'Nombres del personal','quote-response':'Respuesta a presupuesto',signup:'Nuevo cliente'};
let crType='all';
const CR_ICON={rating:'check',quote:'file',change:'calendar',names:'users','quote-response':'check',signup:'building'};
const CR_TITLE={rating:'Ha valorado un servicio',quote:'Quiere un presupuesto',change:'Quiere cambiar turnos',names:'Pide la lista de personal','quote-response':'Ha respondido a un presupuesto',signup:'Se ha registrado un cliente nuevo'};
function crSummary(r){const ls=r.lines||[],days=[...new Set(ls.map(l=>l.date))].sort(),people=ls.reduce((n,l)=>n+Number(l.quantity||0),0);
 const chip=(i,t)=>t?`<span class="cr-chip">${icon(i)}${t}</span>`:'';
 return `<div class="cr-chips">${chip('calendar',days.length?(days.length===1?fmt(days[0]):fmt(days[0])+' → '+fmt(days[days.length-1])+' · '+days.length+' días'):'')}${chip('users',people?people+' personas':'')}${chip('clock',ls.length?ls.length+' turnos':'')}${chip('place',(r.places||[]).length>1?r.places.map(p=>esc(p.name)).join(' · '):esc(r.venue||''))}${chip('grid',(r.stages||[]).length?r.stages.map(esc).join(' · '):'')}${chip('phone',r.contactName?r.contactName+(r.contactPhone?' · '+r.contactPhone:''):'')}</div>`;}
function crDays(r){const ls=r.lines||[],days=[...new Set(ls.map(l=>l.date))].sort();
 return `<details class="cr-more"><summary>Ver turnos día a día</summary>${days.map(d=>`<div class="cr-day"><b>${fmt(d)}</b>${ls.filter(l=>l.date===d).map(l=>`<span>${esc(l.start)}–${esc(l.end)} · <b>${l.quantity}</b> × ${esc(l.role||name('tariffs',l.categoryId))}${l.needsVehicle?' <em>con vehículo</em>':''}${l.serviceType?' · '+esc(l.serviceType):''}${l.locationName?' · 📍 '+esc(l.locationName):''}${l.team?' · '+esc(l.team):''}</span>`).join('')}</div>`).join('')}</details>`;}
function crActions(r){const open=['pending','in_review'].includes(r.status),sv=r.serviceId&&find('services',r.serviceId),q=r.quoteId&&find('quotes',r.quoteId),c=find('clients',r.clientId);const b=[];
 if(open){
  if(r.type==='quote'){const aq=r.autoQuoteId&&find('quotes',r.autoQuoteId);if(aq&&!aq.archived&&aq.status==='draft'){b.push(button('aq-open','Revisar presupuesto preparado','file',`data-id="${aq.id}"`,'primary'));b.push(button('cr-quote','Hacer otro','plus',`data-id="${r.id}"`,''));}else b.push(button('cr-quote','Crear presupuesto','file',`data-id="${r.id}"`,'primary'));}
  if(r.type==='quote')b.push(`<button class="btn ai-btn" data-action="cr-ai-quote" data-id="${r.id}">${AI_SPARK}Presupuesto con IA</button>`);
  if(r.type==='names')b.push(button('cr-names','Compartir lista de personal','users',`data-id="${r.id}"`,'primary'));
  if(r.type==='change'&&sv)b.push(button('open-service','Abrir servicio y aplicar','briefcase',`data-id="${sv.id}"`,'primary'));
  if(r.type==='signup'&&c)b.push(`<button class="btn primary" data-action="view" data-kind="clients" data-id="${c.id}">${icon('building')}Ver ficha del cliente</button>`);
  if(r.type==='quote-response'&&q)b.push(`<button class="btn primary" data-action="view" data-kind="quotes" data-id="${q.id}">${icon('file')}Ver presupuesto</button>`);
  b.push(`<button class="btn" data-action="cr-status" data-status="done" data-id="${r.id}">${icon('check')}${['signup','quote-response','rating'].includes(r.type)?'Visto':'Hecho'}</button>`);
  if(r.type==='quote'||r.type==='change'||r.type==='names')b.push(`<button class="btn danger-soft" data-action="cr-status" data-status="rejected" data-id="${r.id}">No se puede</button>`);
 }else{if(sv)b.push(button('open-service','Abrir servicio','briefcase',`data-id="${sv.id}"`,''));if(q)b.push(`<button class="btn" data-action="view" data-kind="quotes" data-id="${q.id}">${icon('file')}Ver presupuesto</button>`);if(r.status==='done'||r.status==='rejected')b.push(`<button class="btn" data-action="cr-status" data-status="pending" data-id="${r.id}">Volver a abrir</button>`);}
 return `<div class="cr-actions">${b.join('')}</div>`;}
function clientRequestsPage(){const all=(data.clientRequests||[]).slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));const isOpen=r=>['pending','in_review'].includes(r.status);
 const base=all.filter(r=>crTab==='open'?isOpen(r):!isOpen(r)),types=[...new Set(base.map(r=>r.type))];if(crType!=='all'&&!types.includes(crType))crType='all';const rows=base.filter(r=>crType==='all'||r.type===crType);
 const openN=all.filter(isOpen).length,unreadMsg=(data.clientMessages||[]).filter(m=>m.from==='client'&&!m.readByOffice).length;
 if(crTab==='msgs'){crTab='open';msgBox='clients';page='messages';return render();}
 $('#content').innerHTML=`<div class="cr-top"><div class="seg-tabs"><button class="${crTab==='open'?'on':''}" data-action="cr-tab" data-id="open">Por atender <b>${openN}</b></button><button class="${crTab==='done'?'on':''}" data-action="cr-tab" data-id="done">Atendidas <b>${all.length-openN}</b></button>${unreadMsg?`<button data-action="cr-tab" data-id="msgs">Mensajes de clientes <b>${unreadMsg}</b></button>`:''}</div>
 ${types.length>1?`<div class="cr-filter"><button class="${crType==='all'?'on':''}" data-action="cr-type" data-id="all">Todas</button>${types.map(t=>`<button class="${crType===t?'on':''}" data-action="cr-type" data-id="${t}">${esc(CR_TYPE[t]||t)} <b>${base.filter(r=>r.type===t).length}</b></button>`).join('')}</div>`:''}</div>
 ${rows.length?`<div class="cr-list">${rows.map(r=>{const c=find('clients',r.clientId),st=CR_ST[r.status]||[r.status,''];
  return `<article class="panel cr-card cr-t-${esc(r.type)} ${isOpen(r)?'cr-new':''}"><div class="cr-head"><span class="cr-ic">${icon(CR_ICON[r.type]||'message')}</span><div class="cr-main"><small class="cr-who"><b>${esc(c?.name||'Cliente')}</b> · ${esc(CR_TITLE[r.type]||CR_TYPE[r.type]||'')} · ${esc(stamp(r.createdAt))}</small><h3>${esc(r.title.replace(/^(Nuevo cliente registrado|Cambio de turnos|Cambio|Nombres del personal) · /,''))}</h3>${r.changedByClient&&isOpen(r)?'<span class="cr-flag">Modificada por el cliente</span>':''}</div><span class="badge ${st[1]}">${esc(st[0])}</span></div>
  ${r.type==='quote'?crSummary(r)+crDays(r):''}${r.type==='change'&&r.applied?`<p class="cr-applied">${icon('check')} Aplicado automáticamente en el servicio: ${r.applied.added} añadidos · ${r.applied.retimed} horarios cambiados · ${r.applied.removed} retirados${r.applied.blocked?.length?` · <b>revisar: ${r.applied.blocked.map(esc).join(' · ')}</b>`:''}</p>`:''}${r.type==='change'&&r.lines?.length?crDiff(r):''}
  ${r.notes?`<p class="cr-note">${esc(r.notes)}</p>`:''}${r.managerNote?`<p class="footnote">Respuesta al cliente: ${esc(r.managerNote)}</p>`:''}${crActions(r)}</article>`;}).join('')}</div>`
 :`<div class="panel">${empty(crTab==='open'?'Todo al día':'Nada por aquí',crTab==='open'?'':'')}</div>`}`;}
/* Cambio de turnos pedido por el cliente: comparación entre lo que hay y lo que pide. */
function crDiff(r){const key=l=>[l.date,l.start,l.end,l.categoryId,(l.serviceType||'').toUpperCase(),Number(l.pause||0)].join('|');const bm=new Map((r.before||[]).map(l=>[key(l),l])),am=new Map((r.lines||[]).map(l=>[key(l),l]));
 const rows=[];for(const [k,l] of am){const b=bm.get(k);rows.push({l,st:!b?'add':b.quantity!==l.quantity?'qty':'same',was:b?.quantity});}for(const [k,l] of bm)if(!am.has(k))rows.push({l,st:'del'});
 rows.sort((a,b)=>(a.l.date+a.l.start).localeCompare(b.l.date+b.l.start));const lab={add:'Nuevo',del:'Quitar',qty:'Cambia personas',same:'Igual'};
 return `<div class="table-wrap"><table class="cr-diff"><thead><tr><th>Cambio</th><th>Fecha</th><th>Horario</th><th>Perfil</th><th>Personas</th><th>Tipo</th></tr></thead><tbody>${rows.map(({l,st,was})=>`<tr class="d-${st}"><td><b>${lab[st]}</b></td><td>${fmt(l.date)}</td><td>${esc(l.start)}–${esc(l.end)}${l.pause?` <small>pausa ${l.pause} h</small>`:''}</td><td>${esc(l.role||name('tariffs',l.categoryId))}</td><td>${st==='qty'?`<s>${was}</s> → <b>${l.quantity}</b>`:l.quantity}</td><td>${esc(l.serviceType||'—')}</td></tr>`).join('')}</tbody></table></div>`;}
function clientPortalBox(c){const u=(data.clientUsers||[]).find(x=>x.clientId===c.id);const reqs=(data.clientRequests||[]).filter(r=>r.clientId===c.id&&['pending','in_review'].includes(r.status)).length;
 return `<div class="cr-portal"><div><b>Área Clientes</b><small>${u?`Usuario <code>${esc(u.username)}</code> · ${u.active?'activo':'desactivado'}`:'Sin acceso todavía'}${reqs?` · ${reqs} petición(es) por atender`:''}</small>${c.source==='portal'?'<small>Alta hecha por el propio cliente desde la web.</small>':''}</div>${button('client-access',u?'Gestionar acceso':'Crear acceso','shield',`data-id="${esc(c.id)}"`,'')}</div>`;}
/* v68 · Mensajes de clientes (NOVA Clientes ↔ oficina) */
let cmClient='';
function clientMessagesPage(unread,openN,total){const ms=(data.clientMessages||[]).slice().sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));const byC=new Map();for(const m of ms){const l=byC.get(m.clientId)||[];l.push(m);byC.set(m.clientId,l);}
 const threads=[...byC.entries()].sort((a,b)=>String(b[1].at(-1).createdAt).localeCompare(String(a[1].at(-1).createdAt)));if(!cmClient&&threads.length)cmClient=threads[0][0];const cur=byC.get(cmClient)||[];
 $('#content').innerHTML=`<div class="cr-top"><div class="seg-tabs"><button data-action="cr-tab" data-id="open">Por atender <b>${openN}</b></button><button data-action="cr-tab" data-id="done">Atendidas <b>${total-openN}</b></button><button class="on" data-action="cr-tab" data-id="msgs">Mensajes ${unread?`<b>${unread}</b>`:''}</button></div></div>
 ${threads.length?`<div class="cm-wrap"><aside class="cm-threads">${threads.map(([cid,l])=>{const n=l.filter(m=>m.from==='client'&&!m.readByOffice).length;return `<button class="${cid===cmClient?'on':''}" data-action="cm-open" data-id="${cid}"><b>${esc(name('clients',cid))}</b><small>${esc(l.at(-1).text.slice(0,60))}</small>${n?`<i>${n}</i>`:''}</button>`;}).join('')}</aside>
 <section class="panel cm-chat"><div class="cm-list" id="cm-list">${cur.map(m=>`<div class="cm-msg ${m.from==='office'?'me':''}"><div>${esc(m.text).replace(/\n/g,'<br>')}</div><small>${m.from==='office'?'Oficina · '+esc(m.authorName||''):esc(m.authorName||'Cliente')} · ${esc(stamp(m.createdAt))}${m.serviceId?' · '+esc(name('services',m.serviceId)):''}</small></div>`).join('')}</div>
 <form id="cm-form" class="cm-form"><textarea name="text" required placeholder="Responder a ${esc(name('clients',cmClient))}…"></textarea><button class="btn primary" type="submit">Enviar</button></form></section></div>`
 :`<div class="panel">${empty('Sin mensajes','Los mensajes que escriban los clientes desde NOVA Clientes aparecerán aquí.')}</div>`}`;
 const l=$('#cm-list');if(l)l.scrollTop=l.scrollHeight;const f=$('#cm-form');if(f)f.onsubmit=async e=>{e.preventDefault();try{await api('client-message-reply',{clientId:cmClient,text:f.text.value});await load();}catch(x){toast(x.message,true);}};}
/* v69 · Ficha de cliente única (misma estructura en NOVA Office y NOVA Clientes) */
function clientFields(r,quick){const sec=t=>`<div class="form-sec wide">${t}</div>`;
 return sec('Datos fiscales')+field('name','Razón social',r.legalName||r.name||'','text','required maxlength="200"',true)+field('taxId','NIF / CIF',r.taxId||'','text','maxlength="40"')+select('paymentDays','Plazo de cobro',TERM_OPTIONS,String(r.paymentDays??30))+
 field('street','Calle y número',r.street||(!r.postalCode?r.address:'')||'','text','',true)+field('postalCode','Código postal',r.postalCode||'')+field('city','Población',r.city||'')+field('province','Provincia',r.province||'')+field('country','País',r.country||'España')+
 sec('Contacto')+field('contact','Persona de contacto',r.contact||'')+field('phone','Teléfono',r.phone||'','tel')+field('email','Correo de contacto',r.email||'','email')+field('billingEmail','Correo para facturas',r.billingEmail||r.email||'','email')+
 (quick?'':notes(r.notes)+bool('active','Ficha activa',r.active!==false));}
/* v71 · Bajas de trabajadores: alerta roja visible en todo NOVA Office hasta resolverla */
/* v78 · Un presupuesto aceptado siempre tiene su servicio: si falta (p. ej. se borró), se crea solo al abrir Office. */
const autoServiceTried=new Set();
async function autoServiceForAccepted(){if(!manager())return;
 for(const q of list('quotes')){if(q.status!=='accepted'||!(q.staffPlan||[]).length||autoServiceTried.has(q.id))continue;if(q.serviceId&&find('services',q.serviceId))continue;
  autoServiceTried.add(q.id);try{const r=await api('quote-status',{id:q.id,status:'accepted',revision:q.revision});if(r.service){toast('Servicio creado para el presupuesto aceptado '+(q.number||q.ref||'')+' · '+(q.serviceName||''));await load();}}catch(e){}}
}
function renderStaffAlerts(){if(!manager())return;const open=(data.staffAlerts||[]).filter(a=>a.status==='open'||a.status==='removed');let bar=document.getElementById('staff-alert-bar');
 if(!open.length){bar?.remove();return;}
 if(!bar){bar=document.createElement('div');bar.id='staff-alert-bar';const c=document.getElementById('content');c.parentElement.insertBefore(bar,c);}
 const n=open.length,f=open.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0];
 bar.innerHTML=`<span class="sab-ic">!</span><div><b>${n===1?(f.status==='open'?'Solicitud de baja pendiente':'Baja por valorar'):n+' bajas por revisar'}</b><small>${esc(name('workers',f.workerId))} ${f.status==='open'?'pide no ir a':'no irá a'} ${esc(name('services',f.serviceId))} · ${fmt(f.date)} ${esc(f.start)}–${esc(f.end)} · ${esc(f.role||'')} · Motivo: ${esc(f.category)}</small></div><button class="btn" data-action="staff-alerts">Revisar</button>`;}
let staffAlertsShowDone=false;
/* v216 · lo que ha decidido NOVA IA en cada baja */
function saAi(a){const ai=a.ai||{};const L={rechazar:'Baja rechazada',justificada:'Justificada',injustificada:'No justificada · no presentado',pedir_justificante:'Esperando justificante',consultar_oficina:'Tiene dudas: decide tú'};
 if(!ai.decision){if(a.status==='open')return `<p class="sa-ai wait">${AI_SPARK}<span>NOVA IA está revisando la solicitud…</span></p>`;return a.note?`<p class="sa-note">${esc(a.note)}</p>`:'';}
 const waitingNew=ai.needProof&&a.proofId&&a.proofId!==ai.proofId;
 const fr=ai.fraud&&ai.fraud.risk&&ai.fraud.risk!=='bajo'?`<div class="sa-fraud ${esc(ai.fraud.risk)}"><b>⚠️ ${ai.fraud.risk==='alto'?'Riesgo ALTO de justificante falso o manipulado':'Revisa el justificante: hay señales de edición'}</b><ul>${(ai.fraud.signals||[]).slice(0,8).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${ai.fraud.meta?.producer||ai.fraud.meta?.software?`<small>Programa: ${esc(ai.fraud.meta.producer||ai.fraud.meta.software)}</small>`:''}</div>`:ai.fraud&&ai.fraud.risk==='bajo'?'<p class="sa-fraud-ok">🛡️ Sin señales de falsificación en el justificante</p>':'';
 const cls=ai.decision==='justificada'?'ok':ai.decision==='injustificada'||ai.decision==='rechazar'?'bad':'warn';
 return `<p class="sa-ai ${waitingNew?'wait':cls}">${AI_SPARK}<span><b>NOVA IA · ${waitingNew?'Justificante recibido, revisando…':esc(L[ai.decision]||ai.decision)}</b>${ai.decision==='consultar_oficina'?esc(ai.doubt||ai.motivo||''):esc(ai.motivo||'')}${ai.decision==='pedir_justificante'&&ai.askedAt?` <em>Pedido el ${esc(stamp(ai.askedAt))}. Si no llega en 72 h (o antes del turno), quedará no justificada.</em>`:''}${ai.justificante==='no_valido'?' <em>El justificante no sirve.</em>':''}${ai.analysis?`<details class="inc-more"><summary>Análisis completo</summary><p>${esc(ai.analysis)}</p></details>`:''}</span></p>${fr}`;}
function staffAlertsModal(){const allA=(data.staffAlerts||[]).filter(a=>a.status!=='cancelled'),doneN=allA.filter(a=>!['open','removed'].includes(a.status)).length;const al=allA.filter(a=>staffAlertsShowDone||['open','removed'].includes(a.status)).slice().sort((a,b)=>(a.status==='open'?0:a.status==='removed'?1:2)-(b.status==='open'?0:b.status==='removed'?1:2)||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,30);
 const ST={open:['Solicitud pendiente','pending'],removed:['Quitado · falta valorar','pending'],replaced:['Sustituido','completed'],justified:['Justificada','confirmed'],unjustified:['No justificada · no presentado','cancelled'],declined:['Baja rechazada · sigue asignado','completed']};
 const b=(st,label,id,cls='')=>`<button class="btn ${cls}" data-action="staff-alert" data-status="${st}" data-id="${esc(id)}">${label}</button>`;
 modal('Bajas de trabajadores',`<div class="sa-list">${al.map(a=>{const s=ST[a.status]||[a.status,'pending'];let acts='';
  if(a.status==='open')acts=`<p class="sa-step">1 · ¿Le quitas el servicio?</p><div class="sa-actions">${b('removed',icon('check')+'Aceptar baja y quitarle del servicio',a.id,'primary')}${b('declined','Rechazar: sigue asignado',a.id)}</div>`;
  else if(a.status==='removed')acts=`<p class="sa-step">2 · ¿El motivo es justificado?</p><div class="sa-actions">${b('justified','Justificada',a.id,'primary')}${b('unjustified','No justificada: marcar no presentado',a.id,'danger-soft')}<button class="btn" data-action="open-service" data-id="${esc(a.serviceId)}">${icon('users')}Buscar sustituto</button></div>`;
  else if(a.status!=='declined')acts=`<div class="sa-actions"><button class="btn" data-action="open-service" data-id="${esc(a.serviceId)}">${icon('users')}Ver servicio</button>${a.status==='unjustified'?b('justified','Pasar a justificado',a.id):b('unjustified','Pasar a no justificado',a.id,'danger-soft')}</div>`;
  return `<article class="sa-item ${a.status==='open'?'open':''} ${a.status==='removed'?'removed':''}"><div class="sa-h"><b>${esc(name('workers',a.workerId))}</b><span class="badge ${s[1]}">${s[0]}</span></div><p>${esc(name('services',a.serviceId))} · <b>${fmt(a.date)} ${esc(a.start)}–${esc(a.end)}</b> · ${esc(a.role||'')}</p><p class="sa-reason"><b>${esc(a.category)}</b> — ${esc(a.reason)}${a.proofId?` · <a class="text-btn" href="/api/office/document?id=${encodeURIComponent(a.proofId)}">Ver justificante</a>`:' · <span class="muted">Sin justificante</span>'}</p>${saAi(a)}<small>Avisó ${esc(stamp(a.createdAt))}${a.resolvedBy?' · '+esc(a.resolvedBy):''}</small>${acts}</article>`;}).join('')||'<p class="footnote">No hay bajas pendientes de revisar.</p>'}</div>${doneN?`<div class="sa-done-toggle"><button class="btn small" data-action="staff-alerts-done">${staffAlertsShowDone?'Ocultar resueltas':'Ver resueltas ('+doneN+')'}</button></div>`:''}`);}

/* ---------- v72: Personal externo, agrupado por empresas ---------- */
function externalWorkers(){return (data.workers||[]).filter(w=>w.external&&!w.archived);}
function externalCompanies(){return (data.externalCompanies||[]).filter(c=>!c.archived).sort((a,b)=>String(a.name).localeCompare(String(b.name)));}
function extJobs(wid){return list('assignments').filter(a=>a.workerId===wid&&a.status!=='rejected').length;}
function extPeople(cid,q=''){const n=normCat(q);return externalWorkers().filter(w=>w.externalCompanyId===cid&&(!n||normCat([w.name,w.phone,w.specialty].join(' ')).includes(n))).sort((a,b)=>a.name.localeCompare(b.name));}
function externalsHTML(){
 const cos=externalCompanies(),q=query||'';
 const head=`<div class="ext-head"><p class="footnote">Personal de otras empresas a las que contratamos. No tienen acceso a la app ni reciben ofertas: se asignan con «Asignar externo» al elegir personal para un puesto.</p>${button('ext-company-new','Nueva empresa','plus')}</div>`;
 if(!cos.length)return head+`<div class="panel">${empty('Sin empresas externas','Crea la primera empresa y añade los nombres de su personal.')}</div>`;
 const shown=q?cos.filter(c=>normCat(c.name).includes(normCat(q))||extPeople(c.id,q).length):cos;
 return head+`<div class="ext-grid">${shown.map(c=>{const ppl=normCat(c.name).includes(normCat(q))?extPeople(c.id):extPeople(c.id,q);const all=extPeople(c.id).length;
  return `<section class="ext-block"><header><span class="ext-ico">${icon('building')}</span><div class="grow"><strong>${esc(c.name)}</strong><small>${[c.taxId,c.contact,c.phone,c.email].filter(Boolean).map(esc).join(' · ')||'Sin datos de contacto'}${c.costRate!=null?' · coste '+euro(c.costRate)+'/h':''}</small></div><b class="ext-count">${all}</b><div class="row-actions"><button class="icon-btn" data-action="ext-company-edit" data-id="${esc(c.id)}" title="Editar empresa" aria-label="Editar empresa">${icon('edit')}</button><button class="icon-btn" data-action="ext-company-archive" data-id="${esc(c.id)}" title="Eliminar empresa" aria-label="Eliminar empresa">${icon('trash')}</button></div></header>
  <ul class="ext-people">${ppl.map(w=>`<li>${avatar(w,34)}<span class="grow"><b>${esc(w.name)}</b><small>${esc([w.specialty,w.phone].filter(Boolean).join(' · ')||'—')} · ${extJobs(w.id)} puesto(s)</small></span><button class="icon-btn" data-action="ext-person-edit" data-id="${esc(w.id)}" title="Editar" aria-label="Editar ${esc(w.name)}">${icon('edit')}</button><button class="icon-btn" data-action="ext-person-archive" data-id="${esc(w.id)}" title="Quitar" aria-label="Quitar ${esc(w.name)}">${icon('trash')}</button></li>`).join('')||`<li class="ext-empty">${q?'Sin coincidencias':'Aún no hay personas en esta empresa'}</li>`}</ul>
  <form class="ext-add" data-company="${esc(c.id)}"><input name="name" placeholder="Nombre y apellidos" required maxlength="200"><input name="phone" placeholder="Móvil (opcional)" maxlength="40"><button class="btn small primary" type="submit">${icon('plus')}Añadir</button></form></section>`;}).join('')||`<div class="panel">${empty('Sin resultados','Prueba con otra búsqueda.')}</div>`}</div>`;
}
function extCompanyEditor(id=''){
 const c=id?find('externalCompanies',id)||{}:{};
 modal(id?'Editar empresa externa':'Nueva empresa externa',formWrap(field('name','Nombre de la empresa',c.name,'text','required maxlength="200"',true)+field('taxId','NIF / CIF',c.taxId)+field('contact','Persona de contacto',c.contact)+field('phone','Teléfono',c.phone,'tel')+field('email','Correo electrónico',c.email,'email')+field('costRate','Coste por hora (€, opcional)',c.costRate??'','number','min="0" step="0.01"')+`<label class="wide">Notas<textarea name="notes" rows="3">${esc(c.notes||'')}</textarea></label>`));
 formHandler(async b=>{const r=await api('save',{kind:'externalCompanies',record:{...b,...(id?{id,revision:c.revision}:{})}});toast(id?'Empresa actualizada':'Empresa creada');return r;});
}
function extPersonEditor(id){
 const w=find('workers',id);if(!w)return;
 modal('Editar persona externa',formWrap(field('name','Nombre y apellidos',w.name,'text','required maxlength="200"',true)+select('externalCompanyId','Empresa',externalCompanies(),w.externalCompanyId)+field('phone','Móvil',w.phone,'tel')+field('taxId','DNI / NIE (opcional)',w.taxId)+field('specialty','Especialidad (opcional)',w.specialty)+`<label class="wide">Notas<textarea name="notes" rows="3">${esc(w.notes||'')}</textarea></label>`));
 formHandler(async b=>{const r=await api('save',{kind:'workers',record:{...w,...b,external:true,createAccess:false}});toast('Persona actualizada');return r;});
}
async function extAddPerson(companyId,nm,phone){
 const co=find('externalCompanies',companyId);
 const r=await api('save',{kind:'workers',record:{name:nm,phone:phone||'',external:true,externalCompanyId:companyId,costRate:co?.costRate??0,contractType:'eventual',createAccess:false}});
 return r.record;
}
let extPickCompany='';
function externalPicker(slotId){
 const l=find('orderLines',slotId);if(!l)return;pickerSlot=slotId;
 const cos=externalCompanies();if(!extPickCompany||!cos.some(c=>c.id===extPickCompany))extPickCompany=cos[0]?.id||'';
 const category=find('tariffs',l.categoryId)?.name||l.role||'',runner=isRunnerCat(category);
 const ppl=extPickCompany?extPeople(extPickCompany):[];
 const html=`${runner?`<div class="picker-vehicle">${vehicleChoiceHTML('picker-veh',l,pickerVehicle)}</div>`:''}<div class="picker-slot"><div><span class="eyebrow">${esc(category||'Puesto')} · externo</span><strong>${esc(name('services',l.serviceId))}</strong><small>${fmt(l.date)} · ${l.start}–${l.end}${l.team?' · '+esc(l.team):''}</small></div></div>
 ${cos.length?`<div class="ext-tabs">${cos.map(c=>`<button class="${c.id===extPickCompany?'on':''}" data-action="ext-pick-company" data-id="${esc(c.id)}" data-slot="${esc(slotId)}">${esc(c.name)} <b>${extPeople(c.id).length}</b></button>`).join('')}</div>
 <div class="picker-list">${ppl.map(w=>{const av=workerAvailability(w,l);return `<div class="picker-row ${av.kind==='busy'?'off':''}">${avatar(w,42)}<div class="grow"><strong>${esc(w.name)}</strong><small>${esc(find('externalCompanies',w.externalCompanyId)?.name||'')}${w.phone?' · '+esc(w.phone):''}</small>${av.kind==='busy'?`<span class="av-tag busy">${esc(av.label)}</span>`:''}</div><div class="row-actions">${av.kind==='busy'?'':button('ext-assign','Asignar','check',`data-id="${esc(w.id)}" data-slot="${esc(slotId)}"`,'primary small')}</div></div>`;}).join('')||`<div class="empty"><h3>Sin personal</h3><p>Esta empresa aún no tiene nombres. Añade uno abajo.</p></div>`}</div>
 <form class="ext-add ext-add-assign" data-company="${esc(extPickCompany)}" data-slot="${esc(slotId)}"><input name="name" placeholder="Nuevo nombre de ${esc(find('externalCompanies',extPickCompany)?.name||'la empresa')}" required maxlength="200"><input name="phone" placeholder="Móvil (opcional)" maxlength="40"><button class="btn small primary" type="submit">${icon('plus')}Añadir y asignar</button></form>`
 :`<div class="empty"><h3>No hay empresas externas</h3><p>Crea una empresa en Trabajadores › Externos, o aquí mismo.</p></div>`}
 <div class="form-footer">${button('ext-company-new','Nueva empresa','plus','','')}<button class="btn" data-action="ext-back" data-id="${esc(slotId)}">Volver a la plantilla</button><button class="btn" data-action="close">Cerrar</button></div>`;
 modal('Asignar personal externo',html);$('#modal').classList.add('wide-modal');
 const pv=$('#picker-veh');if(pv)pv.onchange=()=>{pickerVehicle=pv.value;};
}
async function extAssign(workerId,slotId){
 const l=find('orderLines',slotId),w=find('workers',workerId)||(data.workers||[]).find(x=>x.id===workerId);if(!l||!w)return;
 const runner=isRunnerCat(find('tariffs',l.categoryId)?.name||l.role);
 if(runner&&!pickerVehicle){toast('Elige primero el vehículo del runner.',true);$('#picker-veh')?.focus();return false;}
 await api('save',{kind:'assignments',record:{serviceId:l.serviceId,orderLineId:l.id,workerId:w.id,categoryId:l.categoryId,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,pause:l.pause||0,team:l.team||'',...(runner?{vehicleId:pickerVehicle}:{})}});
 pickerVehicle='';$('#modal').close();await load();toast('Puesto asignado a '+w.name+' (externo)');return true;
}
document.addEventListener('click',async e=>{const el=e.target.closest&&e.target.closest('[data-action^="ext-"],[data-action="picker-external"]');if(!el)return;const a=el.dataset.action,id=el.dataset.id;
 if(!['picker-external','ext-company-new','ext-company-edit','ext-company-archive','ext-person-edit','ext-person-archive','ext-pick-company','ext-assign','ext-back'].includes(a))return;
 e.preventDefault();e.stopImmediatePropagation();
 try{
  if(a==='picker-external'){const pv=$('#picker-veh');if(pv&&pv.value)pickerVehicle=pv.value;return externalPicker(id);}
  if(a==='ext-pick-company'){extPickCompany=id;return externalPicker(el.dataset.slot);}
  if(a==='ext-back')return assignPicker(id);
  if(a==='ext-company-new')return extCompanyEditor();
  if(a==='ext-company-edit')return extCompanyEditor(id);
  if(a==='ext-person-edit')return extPersonEditor(id);
  if(a==='ext-company-archive'){const c=find('externalCompanies',id);if(!c)return;const n=extPeople(id).length;if(!confirm('¿Eliminar la empresa '+c.name+(n?' y sus '+n+' persona(s)':'')+'? Los puestos ya asignados se conservan.'))return;for(const w of extPeople(id))await api('archive',{kind:'workers',id:w.id,revision:w.revision});await api('archive',{kind:'externalCompanies',id,revision:c.revision});await load();toast('Empresa eliminada');return;}
  if(a==='ext-person-archive'){const w=find('workers',id);if(!w||!confirm('¿Quitar a '+w.name+' del personal externo? Sus puestos ya asignados se conservan.'))return;await api('archive',{kind:'workers',id,revision:w.revision});await load();toast('Persona quitada');return;}
  if(a==='ext-assign'){el.disabled=true;await extAssign(id,el.dataset.slot);}
 }catch(err){el.disabled=false;toast(err.message,true);}
},true);
document.addEventListener('submit',async e=>{const f=e.target;if(!f.classList||!f.classList.contains('ext-add'))return;e.preventDefault();
 const fd=new FormData(f),nm=String(fd.get('name')||'').trim(),ph=String(fd.get('phone')||'').trim();if(!nm)return;const btn=f.querySelector('button');btn.disabled=true;
 try{const w=await extAddPerson(f.dataset.company,nm,ph);await load();
  if(f.dataset.slot){data.workers=data.workers||[];if(!data.workers.some(x=>x.id===w.id))data.workers.push(w);if(await extAssign(w.id,f.dataset.slot)===false)externalPicker(f.dataset.slot);}
  else toast(nm+' añadido a '+(find('externalCompanies',f.dataset.company)?.name||'la empresa'));
 }catch(err){toast(err.message,true);btn.disabled=false;}
},true);
/* v97 · aviso de mensaje pulsado con NOVA Office ya abierta → ir a ese chat. */
window.addEventListener('nova-open-chat',()=>{if(data.user)load().catch(()=>{});});
window.addEventListener('nova-go',()=>{if(data.user)load().catch(()=>{});});
/* v175 · conexión débil: si ya hay una recarga en marcha no se lanza otra; se hace una sola más al terminar. */
{const _load=load;let run=null,again=false;load=function(){if(run){again=true;return run;}run=(async()=>{try{do{again=false;await _load();}while(again);}finally{run=null;}})();return run;};}

/* v190 · tirar hacia abajo para actualizar */
window.addEventListener('nova:refresh',e=>{Promise.resolve().then(()=>load()).catch(()=>{}).finally(()=>e.detail&&e.detail.done&&e.detail.done());});


})();
