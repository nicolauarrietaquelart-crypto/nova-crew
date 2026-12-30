'use strict';
(() => {
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const euro=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(n||0);
/* v242 · horarios siempre en hora de España peninsular, esté donde esté el móvil (Canarias, Londres…) */
const TZ='Europe/Madrid';
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:TZ});
const tzOff=ms=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(ms/1000)*1000;};
const madridMs=(d,hm)=>{const g=Date.parse(d+'T'+(hm||'00:00')+':00Z');if(isNaN(g))return NaN;let t=g-tzOff(g);t=g-tzOff(t);return t;};
const human=d=>d?new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'2-digit',month:'short'}):'—';
const stamp=d=>d?new Date(d).toLocaleString('es-ES',{timeZone:TZ,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const names={dashboard:'Inicio',clock:'Fichaje',availability:'Disponibilidad',services:'Mis servicios',calendar:'Mi agenda',coordination:'Coordinación',crewControl:'Crew Control',company:'Datos empresa',training:'Formación',documents:'Documentación',tutorials:'Tutoriales',settlements:'Liquidaciones',contracts:'Contratos',messages:'Mensajes',incidents:'Incidencias',profile:'Mi ficha',service:'Servicio'};
const navPaths={
 crewControl:'M3 4h18v16H3z M8 9h8 M8 13h8 M8 17h5',
 dashboard:'m3 10 9-7 9 7v10H4V10 M9 20v-7h6v7',
 clock:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18 M12 7v5l3 2',
 availability:'M3 5h18v16H3z M8 3v4 M16 3v4 M3 10h18 M8 15l3 3 5-5',
 services:'M3 7h18v14H3z M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 M3 12h18',
 calendar:'M3 5h18v16H3z M8 3v4 M16 3v4 M3 10h18',
 coordination:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a6 6 0 0 1 12 0v2 M17 11a3 3 0 1 0 0-6 M16 14a5 5 0 0 1 6 5v2',
 company:'M4 21V3h16v18 M9 7h2 M14 7h2 M9 12h2 M14 12h2 M10 21v-5h4v5',
 training:'m2 9 10-5 10 5-10 5z M6 11v6c3 3 9 3 12 0v-6',
 incidents:'M12 3 2 20h20z M12 9v5 M12 17h.01',
 documents:'M6 2h8l5 5v15H6z M14 2v5h5 M9 13h6 M9 17h6',
 tutorials:'M3 4h18v16H3z M10 8l6 4-6 4z',
 settlements:'M3 3h18v18H3z M7 10h10 M7 14h10',
 contracts:'M5 3h10l4 4v14H5z M15 3v5h4 M8 12h8 M8 16h5',
 messages:'M3 4h18v14H7l-4 3z M7 9h10 M7 13h7',
 profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a8 8 0 0 1 16 0v2',
 more:'M5 12h.01 M12 12h.01 M19 12h.01'
};
const navIcon=k=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(navPaths[k]||navPaths.dashboard)+'"/></svg>';

let state={},page='dashboard',month=today().slice(0,7),isLoading=false;
let stTag='',stText='';
async function api(op,body){if(body&&window.__waReplyNext&&/^(message-send|group-message-send|client-message|client-message-reply)$/.test(op)){body={...body,replyTo:window.__waReplyNext};window.__waReplyNext='';}
 /* v175 · sin conexión: error claro al momento; con conexión débil no se queda colgado (tiempo máximo). */
 if(body&&navigator.onLine===false)throw Object.assign(Error('Sin conexión: esta acción necesita internet. Vuelve a intentarlo cuando tengas cobertura.'),{offline:true});
 const ctl=window.AbortController?new AbortController():null,tmo=ctl?setTimeout(()=>ctl.abort(),body?30000:20000):0;let r;
 try{r=await fetch('/api/office/'+op,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'content-type':'application/json','x-nova-mode':'worker'}:{'x-nova-mode':'worker',...(op==='state'&&stTag?{'x-state-tag':stTag}:{})},body:body?JSON.stringify(body):undefined,signal:ctl?.signal});}
 catch(e){throw Object.assign(Error(body?'Sin conexión o conexión muy lenta: no se ha podido enviar. Vuelve a intentarlo.':'Sin conexión.'),{offline:true});}
 finally{clearTimeout(tmo);}
 /* v223 · se corrige la hora del móvil con la del servidor (por si el reloj del móvil va adelantado o atrasado) */
 try{const sd=Date.parse(r.headers.get('date')||'');if(sd)window.__novaSkew=sd+500-Date.now();}catch{}
 let d;try{d=await r.json()}catch{throw Error('Respuesta inválida del servidor.')}
 if(!r.ok)throw Object.assign(Error(d.error||'No se ha podido completar la operación.'),{status:r.status});
 /* v221 · si no ha cambiado nada, se reutiliza la última copia (no se descarga otra vez) */
 if(op==='state'&&!body){window.__stSame=!!(d.same&&stText);if(d.same&&stText){try{return JSON.parse(stText);}catch{}}else if(d.stateTag){stTag=d.stateTag;try{stText=JSON.stringify(d);}catch{stText='';}}}
 return d;
}
function placeForAssignment(a){return (state.servicePlaces||[]).find(p=>p.id===a?.placeId&&!p.archived)||null}
function coordinatingServices(){const ids=new Set(state.coordinatorServiceIds||[]);return list('services').filter(s=>ids.has(s.id))}
function locationForAssignment(a){const p=placeForAssignment(a),sv=service(a?.serviceId);return p?.lat!=null&&p?.lng!=null?{venueLat:p.lat,venueLng:p.lng,radiusMeters:p.radiusMeters,name:p.name}:sv}
async function attendanceLocation(serviceId,assignmentId=''){
 const relevant=myAssignments().find(a=>a.id===assignmentId),sv=service(serviceId);
 const specific=locationForAssignment(relevant),hasSpecific=specific?.venueLat!=null&&specific?.venueLng!=null;
 const hasAnyPlaces=(state.servicePlaces||[]).some(p=>p.serviceId===serviceId&&p.lat!=null&&p.lng!=null);
 if(!hasSpecific&&!hasAnyPlaces&&!(sv.venueLat!=null&&sv.venueLng!=null))return {};
 if(!navigator.geolocation)throw new Error('El fichaje de este servicio requiere ubicación, pero tu navegador no la admite.');
 const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:12000,maximumAge:0}));
 return {latitude:position.coords.latitude,longitude:position.coords.longitude};
}
let toastTimer=null;
function notice(m,isError=false){const t=$('#toast');t.textContent=m;t.classList.toggle('error-toast',isError);t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),isError?6000:3500)}
function error(e){if(e?.code===1)return notice('Permiso de ubicación denegado. Actívalo en el navegador para fichar en este recinto.',true);if(e?.code===3)return notice('No se ha podido obtener tu ubicación a tiempo. Inténtalo de nuevo.',true);notice(e?.message||String(e),true)}
function list(k){return(state[k]||[]).filter(x=>!x.archived)}
function worker(){return state.workers?.find(w=>w.id===state.user?.workerId)||{}}
function service(id){return state.services?.find(s=>s.id===id)||{}}
function myAssignments(){return list('assignments').filter(a=>a.workerId===state.user.workerId)}
function box(title,content){return '<section class="panel"><div class="panel-head"><h2>'+esc(title)+'</h2></div>'+content+'</section>'}
function btn(action,label,id,cls='secondary'){return '<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+esc(id||'')+'">'+esc(label)+'</button>'}
function modal(title,html){$('#employee-modal').classList.remove('clock-dialog','ccm-dialog');$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;if(!$('#employee-modal').open)$('#employee-modal').showModal()}
/* ---------- NOVA Crew · área de empleado v18 ---------- */
const STATUS_ES={confirmed:'Confirmado',pending:'Por confirmar',rejected:'Rechazado',planned:'Planificado',completed:'Finalizado',in_progress:'En curso',cancelled:'Cancelado',live:'En curso ahora',done:'Fichaje cerrado'};
function status(s){return '<span class="badge '+esc(s)+'">'+esc(STATUS_ES[s]||s)+'</span>'}
const startMs=a=>madridMs(a.date,a.start||'00:00');
/* v203 · turno nocturno (p. ej. 18:00–14:00 con el mismo día de fin): termina al día siguiente */
const endMs=a=>{let e=madridMs(a.endDate||a.date,a.end||'23:59');if(e<=startMs(a))e+=864e5;return e;};
/* v74 · Un turno solo se cierra en la app cuando la gestoría certifica la liquidación (o se cancela el servicio). */
const shiftClosed=a=>a.payStatus==='confirmed'||service(a.serviceId).status==='cancelled';
const shiftEndDay=a=>{let d=a.endDate||a.date;if(d===a.date&&a.end&&a.start&&a.end<=a.start)d=new Date(Date.parse(a.date+'T12:00:00Z')+864e5).toISOString().slice(0,10);return d;};
const stillOnDay=a=>new Date().toLocaleDateString('en-CA')<=shiftEndDay(a);
function shiftState(a){if(a.checkOut)return 'done';if(a.checkIn)return Date.now()<=endMs(a)+4*3600000?'live':'past';const now=Date.now();if(now>=startMs(a)&&now<=endMs(a))return 'live';return now<startMs(a)?'upcoming':'past';}
const canClock=a=>{const sv=service(a.serviceId);if(a.status==='rejected'||a.checkOut||a.closed||['completed','cancelled'].includes(sv.status))return false;if(a.checkIn)return Date.now()<=endMs(a)+4*3600000;return Date.now()>=startMs(a)-2*3600000&&Date.now()<=endMs(a);};
const monthLabel=m=>{const d=new Date(m+'-01T12:00:00');const t=d.toLocaleDateString('es-ES',{month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1)};
const empSeenKey=()=>'nova-emp-msg-seen-'+(state.user?.id||'');
function empSeen(){try{return localStorage.getItem(empSeenKey())||''}catch{return ''}}
function empMarkSeen(){try{localStorage.setItem(empSeenKey(),new Date().toISOString())}catch{}}
function unreadCount(){return (state.messages||[]).filter(m=>m.senderId!==state.user?.id&&m.createdAt>empSeenFor(m.senderId)).length+(state.groupMessages||[]).filter(m=>m.senderId!==state.user?.id&&m.createdAt>empSeenFor('g:'+m.serviceId)).length}
function pendingTraining(){return [...list('documents').filter(d=>d.type==='training'&&!(state.trainingAcks||[]).some(ack=>ack.documentId===d.id)),...((state.courses||[]).filter(c=>!((state.courseResults||[]).find(r=>r.courseId===c.id)?.passedAt)))]}
function mapsLink(a){const p=placeForAssignment(a),s=service(a.serviceId);if(p?.mapsUrl)return p.mapsUrl;const q=p?.lat!=null?p.lat+','+p.lng:[p?.name||s.venue,p?.address].filter(Boolean).join(', ');return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):''}
const NAV_GROUPS=[['DÍA A DÍA',['dashboard','clock','services','calendar','availability']],['COORDINACIÓN',['coordination']],['MI EMPRESA',['messages','incidents','documents','contracts','training','settlements','company','tutorials']],['CUENTA',['profile']]];
function navCount(k){if(k==='services')return myAssignments().filter(a=>!shiftClosed(a)&&a.status==='pending'&&endMs(a)>Date.now()).length;if(k==='messages')return unreadCount();if(k==='training')return pendingTraining().length;if(k==='incidents')return (state.myIncidents||[]).filter(i=>i.question).length+(state.myWithdrawals||[]).filter(w=>w.needProof).length;if(k==='coordination'){try{return coordEntries().length}catch(e){return 0}}return 0}
function renderNav(){
 const isCoord=isNormalCoordinator()||isCrewHead();
 const item=key=>{const n=navCount(key);return '<button type="button" data-page="'+key+'" class="'+(page===key||(page==='service'&&key==='services')?'active':'')+'"><span class="nova-nav-icon">'+navIcon(key)+'</span><span class="nav-text">'+esc(names[key])+'</span>'+(n?'<b class="nav-count">'+n+'</b>':'')+'</button>'};
 {const h=NAV_GROUPS.filter(([g])=>g!=='COORDINACIÓN'||hasCoordination()).map(([g,keys])=>keys.filter(k=>k==='crewControl'?isCrewHead():k==='coordination'?hasCoordination():true).map(item).join('')).join('');const en=$('#employee-nav');if(en&&en._h!==h){en.innerHTML=h;en._h=h;}}
 /* v208 · Nova ocupa el sitio de «Más» en la barra de abajo (el menú completo sigue en ☰ arriba) */
 const mob=['dashboard','services','clock',hasCoordination()?'coordination':'availability','nova'];
 {const h=mob.map(k=>k==='nova'?'<button type="button" data-nova class="mobile-nova" aria-label="Nova, asistente virtual"><img src="/assets/nova-bot.svg" alt=""><small>Nova</small></button>':k==='more'?'<button data-action="mobile-more">'+navIcon('more')+'<small>Más</small></button>':k==='clock'?'<button data-page="clock" class="mobile-clock"><span class="fab">'+navIcon('clock')+'</span><small>Fichar</small></button>':'<button data-page="'+k+'" class="'+(page===k||(page==='service'&&k==='services')?'active':'')+'">'+navIcon(k)+(navCount(k)?'<b class="nav-count">'+navCount(k)+'</b>':'')+'<small>'+esc(k==='services'?'Servicios':k==='dashboard'?'Inicio':names[k])+'</small></button>').join('');const mn=$('#mobile-nav');if(mn&&mn._h!==h){mn.innerHTML=h;mn._h=h;}}
}
/* Hilo del turno: Asignado → Confirmación → Entrada → Salida */
const SHIFT_FLOW=['Asignado','Confirmación','Entrada','Salida'];
function shiftPhase(a){
 const s=service(a.serviceId),place=placeForAssignment(a);
 if(a.status==='rejected')return {step:-1,label:'Has indicado que no puedes',tone:'muted',text:'Ya está comunicado. No tienes que hacer nada más.'};
 if(a.noShow)return {step:2,tone:'bad',label:'No presentado',text:'Si fue un error, envíanos un mensaje.',act:['go-messages','Enviar mensaje']};
 if(a.status==='pending')return {step:1,tone:'warn',label:'Pendiente de confirmar',text:'Confirma si puedes ir para que contemos contigo.',act:['confirm','Confirmar']};
 if(!a.checkIn){
  if(canClock(a))return {step:2,tone:'live',label:'Toca fichar entrada',text:'Ficha la entrada al llegar a '+(place?.name||s.venue||'el recinto')+'.',act:['open-clock','Fichar entrada']};
  if(endMs(a)<Date.now())return {step:2,tone:'bad',label:'Sin fichaje',text:'No consta tu entrada. Envíanos un mensaje si trabajaste.',act:['go-messages','Enviar mensaje']};
  return {step:2,tone:'warn',label:'Confirmado',text:'Preséntate '+(a.date===today()?'hoy':human(a.date))+' a las '+(s.callTime||a.start)+' en '+(place?.name||s.venue||'el recinto')+'. Revisa las observaciones y la documentación.'};
 }
 if(!a.checkOut)return {step:3,tone:'live',label:'Trabajando',text:'Cuando termines, ficha la salida.',act:canClock(a)?['open-clock','Fichar salida']:null};
 if(a.payStatus!=='confirmed')return {step:4,tone:'ok',label:'Turno terminado',text:'Has fichado entrada y salida. Tus horas se revisarán para la liquidación.'};
 return {step:4,tone:'ok',label:'Turno terminado',text:'Ya tienes este turno en tus liquidaciones.',act:['go-settlements','Ver liquidación']};
}
function shiftStepper(ph,compact=false){
 if(ph.step<0)return '';
 return '<div class="flow shift-flow '+(compact?'compact':'')+'">'+SHIFT_FLOW.map((l,i)=>{const state=i<ph.step?'done':i===ph.step?'current '+ph.tone:'';return '<div class="flow-step '+state+'" title="'+l+'"><i>'+(i<ph.step?'✓':i+1)+'</i>'+(compact?'':'<span>'+l+'</span>')+'</div>'}).join('<b class="flow-line"></b>')+'</div>';
}
function shiftNext(ph,a,withButton=true){
 return '<div class="shift-next '+(ph.tone==='ok'?'ok':'')+'"><span class="grow">'+esc(ph.text)+'</span>'+(withButton&&ph.act?btn(ph.act[0],ph.act[1],a.id,'primary'):'')+'</div>';
}
function serviceCard(a,opts={}){
 const s=service(a.serviceId),place=placeForAssignment(a),d=new Date(a.date+'T12:00:00'),st=shiftState(a);
 const dateTile='<div class="date-tile '+(a.date===today()?'today':'')+'"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('es-ES',{month:'short'})+'</small></div>';
 const when=a.date===today()?'Hoy':a.date===new Date(Date.now()+864e5).toLocaleDateString('en-CA')?'Mañana':human(a.date);
 const ph=shiftPhase(a);const text='<div class="service-info">'+(s.ref?'<span class="svc-ref">Ref. '+esc(s.ref)+'</span>':'')+'<strong>'+esc(s.name||'Servicio')+'</strong><small>'+esc(when)+' · '+esc(a.start)+'–'+esc(a.end)+(a.endDate&&a.endDate!==a.date?' (fin '+human(a.endDate)+')':'')+'</small><small>'+esc(place?.name||s.venue||'')+' · '+esc(a.role||'')+(a.team?' · '+esc(a.team):'')+'</small>'+shiftStepper(ph,true)+'<small class="flow-label '+ph.tone+'">'+esc(ph.label)+'</small></div>';
 const badges=(st==='live'?status('live'):'')+(st==='done'?status('done'):'')+(a.status==='confirmed'||a.status==='pending'?'':status(a.status));
 const acts='<div class="service-actions"><div class="badges">'+badges+'</div><div class="actions-row">'+(a.status==='pending'?btn('confirm','Confirmar',a.id,'primary')+btn('reject','No puedo',a.id):'')+(a.status==='confirmed'&&!a.checkIn&&startMs(a)>Date.now()?(a.withdrawRequested?'<span class="wd-pending">⏳ Baja solicitada · pendiente de confirmar</span>'+btn('withdraw-cancel','Anular',a.id,'wd-undo'):'<button type="button" class="wd-btn wd-icon" data-action="withdraw" data-id="'+esc(a.id)+'" title="No puedo asistir" aria-label="No puedo asistir"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg></button>'):'')+(canClock(a)?btn('open-clock',a.checkIn?'Fichar salida':'Fichar entrada',a.id,'primary'):'')+'<button type="button" class="svc-more" data-action="detail" data-id="'+esc(a.id)+'" aria-label="Ver detalles" title="Detalles"><span>Detalles</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div></div>';
 return '<article class="service-card ph-'+ph.tone+(st==='live'?' is-live':'')+'" data-action="detail" data-id="'+esc(a.id)+'">'+dateTile+text+acts+'</article>';
}
/* v212 · mientras estás fichado, aviso fijo para fichar la salida (fichar es registro legal; las horas las ajusta el coordinador o el Crew Head) */
/* v216 · NOVA IA pide el justificante de una baja */
function proofBanner(){return (state.proofRequests||[]).map(p=>'<section class="h-open late wd-proof"><span class="h-open-dot"></span><div class="grow"><b>📎 Adjunta el justificante de tu baja</b><small>'+esc(p.service+' · '+human(p.date)+' '+p.start+'–'+p.end)+(p.message?' · '+esc(p.message):'')+'</small></div><button type="button" class="btn primary" data-action="wd-proof" data-id="'+esc(p.id)+'">Adjuntar</button></section>').join('');}
function wdProofModal(id){const p=(state.proofRequests||[]).find(x=>x.id===id);if(!p)return notice('Esta baja ya no necesita justificante.');
 modal('Justificante de tu baja','<p class="muted">'+esc(p.service+' · '+human(p.date)+' '+p.start+'–'+p.end+' · '+(p.category||''))+'</p>'+(p.message?'<div class="wd-warn">'+esc(p.message)+'</div>':'')+'<form id="wdp-form" style="display:grid;gap:12px"><label class="form-label">Justificante · foto o PDF<input class="field" type="file" name="proof" required accept="image/jpeg,image/png,application/pdf"></label><p class="muted compact">Si no llega a tiempo, la baja contará como no justificada.</p><button class="primary" type="submit">Enviar justificante</button></form>');
 $('#wdp-form').onsubmit=async e=>{e.preventDefault();const file=e.target.elements.proof.files[0];if(!file)return error(new Error('Elige el archivo.'));const b=e.target.querySelector('[type=submit]');b.disabled=true;try{const proofId=await uploadProof(file,'Justificante · baja de '+p.service+' '+p.date);await api('withdraw-proof',{id,proofId});$('#employee-modal').close();await load();notice('Justificante enviado.');}catch(ex){b.disabled=false;error(ex)}};}
function openShifts(){return myAssignments().filter(a=>a.checkIn&&!a.checkOut&&!a.noShow);}
function openShiftBanner(){return openShifts().map(a=>{const s=service(a.serviceId),e=endMs(a),over=Number.isFinite(e)&&Date.now()>e;
 return '<section class="h-open'+(over?' late':'')+'"><span class="h-open-dot"></span><div class="grow"><b>'+(over?'Tu turno terminó a las '+esc(a.end)+': ficha la salida':'Estás fichado desde las '+esc(hm(a.checkIn)))+'</b><small>'+esc((s.name||'Servicio')+' · '+a.start+'–'+a.end)+(over?' · solo pulsa el botón':'')+'</small></div><button type="button" class="btn primary" data-action="open-clock" data-id="'+esc(a.id)+'">⏱️ Fichar salida</button></section>';}).join('');}
function pendingBlock(rows){if(!rows.length)return '';return '<section class="h-pending"><h3 class="h-sec">Por confirmar <b>'+rows.length+'</b></h3>'+rows.slice(0,4).map(a=>{const s=service(a.serviceId),d=new Date(a.date+'T12:00:00'),pl=placeForAssignment(a)?.name||s.venue||'';return '<div class="h-pend"><button type="button" class="h-pend-main" data-action="detail" data-id="'+esc(a.id)+'"><span class="h-mini-date"><b>'+d.getDate()+'</b><small>'+esc(d.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''))+'</small></span><span class="grow"><b>'+esc(s.name||'Servicio')+'</b><small>'+esc((a.date===today()?'Hoy':human(a.date))+' · '+a.start+'–'+a.end+(pl?' · '+pl:''))+'</small></span></button><div class="h-pend-act">'+btn('reject','No puedo',a.id)+btn('confirm','Confirmar',a.id,'primary')+'</div></div>';}).join('')+(rows.length>4?'<button type="button" class="h-more" data-page="services">Ver los '+rows.length+' turnos por confirmar ›</button>':'')+'</section>';}
function dashboard(){
 const as=myAssignments().filter(a=>a.status!=='rejected'&&!shiftClosed(a));
 const live=as.filter(a=>shiftState(a)==='live').sort((a,b)=>startMs(a)-startMs(b));
 const upcoming=as.filter(a=>shiftState(a)==='upcoming').sort((a,b)=>startMs(a)-startMs(b));
 const pending=myAssignments().filter(a=>!shiftClosed(a)&&a.status==='pending'&&endMs(a)>Date.now()).sort((a,b)=>startMs(a)-startMs(b));
 const week=as.filter(a=>(['upcoming','live'].includes(shiftState(a))&&startMs(a)<Date.now()+7*864e5)||(['done','past'].includes(shiftState(a))&&stillOnDay(a))).sort((a,b)=>startMs(a)-startMs(b));
 const m=today().slice(0,7),monthRows=myAssignments().filter(a=>a.status!=='rejected'&&a.date.startsWith(m));
 const monthHours=monthRows.reduce((n,a)=>n+Number(a.hours||0),0),monthGross=monthRows.filter(a=>a.payStatus==='confirmed').reduce((n,a)=>n+Number(a.grossPay||0),0);
 const focus=live[0]||upcoming[0],sv=focus&&service(focus.serviceId),isLive=focus&&live.includes(focus);
 const maps=focus&&mapsLink(focus);
 const alerts=[],todo=[];
 const offersOpen=openOffers().filter(o=>!o.urgent);
 /* v203 · los turnos por confirmar van en su propio bloque con los botones a mano */
 as.filter(a=>a.status==='confirmed'&&canClock(a)&&!a.checkOut&&a!==focus).forEach(a=>todo.push(['open-clock',a.id,(a.checkIn?'Ficha la salida de ':'Ficha la entrada en ')+(service(a.serviceId).name||'tu turno'),a.start+'–'+a.end,a.checkIn?'Fichar salida':'Fichar entrada']));
 if(pendingTraining().length)alerts.push(['training','Tienes '+pendingTraining().length+' formación(es) pendiente(s) de leer','Ver formación']);
 const expiring=list('documents').filter(d=>d.expires&&d.expires<=new Date(Date.now()+30*864e5).toLocaleDateString('en-CA'));
 if(expiring.length)alerts.push(['documents',expiring.length+' documento(s) caducado(s) o a punto de caducar','Renovar']);
 if(unreadCount())alerts.push(['messages','Tienes '+unreadCount()+' mensaje(s) nuevo(s)','Leer']);
 const hasWeekly=Object.values(state.weeklyAvailability?.days||{}).some(d=>d?.slots?.length||d?.available);
 if(!hasWeekly&&!list('availability').some(a=>a.date>=today()))alerts.push(['availability','Aún no has indicado tu disponibilidad. Así podemos contar contigo.','Indicar']);
 const crewToday=crewDayList().filter(d=>d.date>=today()&&!(state.crewDayClosures||[]).some(c=>c.serviceId===d.serviceId&&c.date===d.date)&&!['completed','cancelled'].includes(service(d.serviceId).status)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const fdate=focus?new Date(focus.date+'T12:00:00'):null,place=focus?(placeForAssignment(focus)?.name||sv.venue||''):'';
 const heroAct=focus?(focus.status==='pending'?btn('confirm','Confirmar turno',focus.id,'primary h-big'):canClock(focus)?btn('open-clock',focus.checkIn?'Fichar salida':'Fichar entrada',focus.id,'primary h-big'):''):'';
 const hero=focus?'<section class="h-hero '+(isLive?'live':'')+'" data-action="detail" data-id="'+esc(focus.id)+'" role="button" tabindex="0">'+
  '<div class="h-hero-top"><span class="h-eyebrow">'+(isLive?'<span class="pulse"></span>En curso':focus.date===today()?'Hoy':'Próximo turno')+'</span><span class="h-chev">›</span></div>'+
  '<div class="h-time">'+esc(focus.start)+(isLive?'':'<small>– '+esc(focus.end)+'</small>')+'</div><div class="h-hero-main"><div class="h-date"><b>'+fdate.getDate()+'</b><small>'+esc(fdate.toLocaleDateString('es-ES',{month:'short'}).replace('.',''))+'</small></div><div class="h-info"><h2>'+esc(sv?.name||'Servicio')+'</h2><p>'+esc((focus.date===today()?'Hoy':human(focus.date))+' · '+focus.start+'–'+focus.end)+'</p>'+(place||focus.role?'<p class="h-sub">'+esc([place,focus.role].filter(Boolean).join(' · '))+'</p>':'')+'</div></div>'+
  (isLive?'<div class="h-live"><div><small>Entrada</small><b>'+(focus.checkIn?stamp(focus.checkIn):'Pendiente')+'</b></div><div><small>Salida</small><b>'+esc(focus.end)+'</b></div></div>':'<div class="employee-countdown h-count" id="next-countdown" data-date="'+esc(focus.date)+'" data-start="'+esc(focus.start)+'"></div>')+
  ((heroAct||maps||focus.status==='confirmed')?'<div class="h-hero-act">'+heroAct+(!heroAct&&focus.status==='confirmed'&&!focus.checkOut?'<button type="button" class="h-maps h-qr" data-page="clock">'+navIcon('clock')+'<span>Fichar</span></button>':'')+(maps?'<a class="h-maps" href="'+esc(maps)+'" target="_blank" rel="noopener noreferrer" aria-label="Cómo llegar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg><span>Cómo llegar</span></a>':'')+'</div>':'')+'</section>'
  :'<section class="h-hero empty"><span class="h-empty-ic">'+navIcon('calendar')+'</span><div class="h-info"><h2>Sin turnos próximos</h2><p class="h-sub">Te avisaremos en cuanto te asignen uno.</p></div>'+btn('go-availability','Indicar disponibilidad','','primary h-big')+'</section>';
 const mName=monthLabel(m).split(' ')[0].toLowerCase();
 const chips='<div class="h-chips"><div><b>'+week.length+'</b><small>turno'+(week.length===1?'':'s')+' esta semana</small></div><div><b>'+monthHours.toLocaleString('es-ES')+' h</b><small>en '+esc(mName)+'</small></div>'+'</div>';
 const doneM=monthRows.filter(a=>['done','past'].includes(shiftState(a))).length,oc=openOffers().length;
 const chips2='<div class="h-stats"><button type="button" class="h-stat" data-page="settlements"><small>'+esc(mName.charAt(0).toUpperCase()+mName.slice(1))+'</small><b>'+monthHours.toLocaleString('es-ES')+' h</b><span class="ok">'+doneM+(doneM===1?' turno hecho':' turnos hechos')+'</span></button><button type="button" class="h-stat" data-page="services"><small>'+(oc?'Ofertas abiertas':'Esta semana')+'</small><b>'+(oc||week.length)+'</b><span class="warn">'+(oc?'Ver y apuntarme':'turno'+(week.length===1?'':'s'))+'</span></button></div>';
 const tiles='<div class="h-tiles">'+[['availability','Disponibilidad'],['calendar','Calendario'],['messages','Mensajes'],['clock','Fichar']].map(([k,l])=>{const n=navCount(k);return '<button type="button" class="h-tile" data-page="'+k+'"><span class="h-tile-ic">'+navIcon(k)+(n?'<b class="h-badge">'+n+'</b>':'')+'</span><span>'+esc(l)+'</span></button>'}).join('')+'</div>';
 const rowsTodo=[...todo.filter(([act,id])=>!(focus&&id===focus.id)).map(([act,id,t,d,c])=>{const a=myAssignments().find(x=>x.id===id),nm=a?(service(a.serviceId).name||''):'';return '<button class="h-row" data-action="'+act+'" data-id="'+esc(id)+'"><span class="h-row-ic warn">'+(act==='open-clock'?navIcon('clock'):'!')+'</span><span class="grow"><b>'+esc(act==='confirm'||act==='detail'?'Confirmar turno':c)+'</b><small>'+esc([nm,d].filter(Boolean).join(' · '))+'</small></span><span class="h-chev">›</span></button>'}),
  ...alerts.filter(([p])=>p!=='messages'&&!(p==='availability'&&!focus)).map(([p,t])=>{const sh={training:'Formación pendiente',documents:'Documentos por renovar',availability:'Indica tu disponibilidad'}[p];return '<button class="h-row" data-page="'+p+'"><span class="h-row-ic">'+navIcon(p)+'</span><span class="grow"><b>'+esc(sh||t)+'</b>'+(sh?'<small>'+esc(p==='availability'?'Así podremos contar contigo':t)+'</small>':'')+'</span><span class="h-chev">›</span></button>'})];
 const nextRows=week.filter(a=>a.status!=='pending'&&a!==focus&&a.status!=='rejected'&&['upcoming','live'].includes(shiftState(a))).slice(0,5).map(a=>{const d=new Date(a.date+'T12:00:00');return '<button class="h-row" data-action="detail" data-id="'+esc(a.id)+'"><span class="h-mini-date"><b>'+d.getDate()+'</b><small>'+esc(d.toLocaleDateString('es-ES',{weekday:'short'}).replace('.',''))+'</small></span><span class="grow"><b>'+esc(service(a.serviceId).name||'Servicio')+'</b><small>'+esc(a.start+'–'+a.end+((placeForAssignment(a)?.name||service(a.serviceId).venue)?' · '+(placeForAssignment(a)?.name||service(a.serviceId).venue):''))+'</small></span><span class="h-chev">›</span></button>'});
 $('#employee-content').innerHTML='<div class="h-home">'+(urgentOffers().length?'<section class="urgent-offers"><div class="urgent-head"><span class="urgent-dot"></span><b>SERVICIO URGENTE</b><small>Necesitamos cubrir '+(urgentOffers().length===1?'este puesto':'estos puestos')+' cuanto antes</small></div>'+urgentOffers().map(o=>offerCard(o)).join('')+'</section>':'')+(crewToday?'<a class="crew-banner" href="/crew-control/?service='+encodeURIComponent(crewToday.serviceId)+'&date='+encodeURIComponent(crewToday.date)+'"><span><b>'+(crewToday.date===today()?'Hoy eres Crew Head':'Serás Crew Head el '+esc(human(crewToday.date)))+'</b><small>'+esc(service(crewToday.serviceId).name||'')+'</small></span><strong>Abrir Crew Control →</strong></a>'+venueContactBox(service(crewToday.serviceId)):'')+
 '<div class="h-greet"><h2>Hola, '+esc((n=>n.charAt(0).toUpperCase()+n.slice(1).toLowerCase())(String(state.user.name||'').trim().split(' ')[0]))+'</h2><small>'+esc(new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))+'</small></div>'+'<div class="h-grid"><div class="h-col">'+proofBanner()+openShiftBanner()+pendingBlock(pending.filter(a=>a!==focus))+hero+chips2+
 (rowsTodo.length?'<h3 class="h-sec">Pendiente <b>'+rowsTodo.length+'</b></h3><div class="h-list">'+rowsTodo.join('')+'</div>':'')+'</div><div class="h-col">'+
 (offersOpen.length?'<h3 class="h-sec">Servicios disponibles</h3><div class="offer-list">'+offersOpen.map(o=>offerCard(o)).join('')+'</div>':'')+
 (nextRows.length?'<h3 class="h-sec">Próximos días</h3><div class="h-list">'+nextRows.join('')+'</div>':'')+'</div></div></div>';
 if(focus&&!isLive){nextServiceCountdown();if(nextCountTimer)clearInterval(nextCountTimer);nextCountTimer=setInterval(()=>{if($('#next-countdown'))nextServiceCountdown();else{clearInterval(nextCountTimer);nextCountTimer=null}},1000)}
}
let servicesTab='upcoming';
function coordServiceCard(e){const s=service(e.serviceId),b=(state.coordinatorBlocks||[]).find(x=>x.id===e.blockId)||{},d=new Date(e.date+'T12:00:00'),rs=e.rows.length?e.rows:(state.coordinatorRoster||[]).filter(a=>a.blockId===e.blockId&&a.date===e.date),hrs=rs.length?rs.map(r=>r.start).sort()[0]+'–'+rs.map(r=>r.end).sort().slice(-1)[0]:'';
 return '<button class="coord-card coord-svc" data-action="coord-enter" data-id="'+esc(e.key)+'"><div class="date-tile '+(e.date===today()?'today':'')+'"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('es-ES',{month:'short'})+'</small></div><div class="coord-card-main"><strong>'+esc(s.name||'Servicio')+'</strong><small>'+esc((e.date===today()?'Hoy':human(e.date))+(hrs?' · '+hrs:'')+' · '+(s.venue||''))+'</small><span class="coord-role">COORDINADOR'+(b.serviceType?' · '+esc(b.serviceType):'')+'</span></div><span class="coord-go">›</span></button>';}
function svcDayGroups(rows){
 const t=today(),tm=new Date(Date.now()+864e5).toLocaleDateString('en-CA');let last='',out='';
 for(const a of rows){if(a.date!==last){last=a.date;const d=new Date(a.date+'T12:00:00'),n=rows.filter(x=>x.date===a.date).length;out+='<h3 class="svc-day'+(a.date===t?' today':'')+'"><span>'+esc(a.date===t?'Hoy':a.date===tm?'Mañana':d.toLocaleDateString('es-ES',{weekday:'long'}))+'</span><small>'+esc(d.toLocaleDateString('es-ES',{day:'numeric',month:'long'}))+(n>1?' · '+n+' turnos':'')+'</small></h3>';}out+=serviceCard(a);}
 return out;
}
/* v249 · contacto del recinto (solo llega a coordinadores y Crew Heads) */
function venueContactBox(s){if(!s||!(s.venueContactName||s.venueContactPhone))return '';const ph=String(s.venueContactPhone||'');return '<div class="vc-box"><span class="vc-ic"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/></svg></span><span class="vc-txt"><small>Contacto del recinto</small><b>'+esc(s.venueContactName||'Contacto')+'</b></span>'+(ph?'<a class="vc-call" href="tel:'+esc(ph.replace(/[^+\d]/g,''))+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'+esc(ph)+'</a>':'')+'</div>';}
function servicesPage(){
 const all=myAssignments();
 const groups={upcoming:all.filter(a=>!shiftClosed(a)&&(['upcoming','live'].includes(shiftState(a))||stillOnDay(a))&&a.status!=='rejected').sort((a,b)=>startMs(a)-startMs(b)),pending:all.filter(a=>!shiftClosed(a)&&a.status==='pending'&&endMs(a)>Date.now()).sort((a,b)=>startMs(a)-startMs(b)),history:all.filter(a=>shiftClosed(a)||['past','done'].includes(shiftState(a))||a.status==='rejected').sort((a,b)=>startMs(b)-startMs(a))};
 if(servicesTab==='history')servicesTab='upcoming';
 /* Servicios que coordino sin turno propio visible ese día: también son «mis servicios». */
 let coordOnly=[];try{coordOnly=coordEntries().filter(e=>!groups.upcoming.some(a=>a.serviceId===e.serviceId&&a.date===e.date));}catch(e){}
 const upCount=groups.upcoming.length+coordOnly.length;
 const tabs=[['upcoming','Próximos'],['pending','Por confirmar']];
 const rows=groups[servicesTab]||[];
 $('#employee-content').innerHTML='<div class="section-title"><h2>Mis servicios</h2></div>'+
 '<div class="seg">'+tabs.map(([k,l])=>'<button class="'+(servicesTab===k?'active':'')+'" data-action="services-tab" data-tab="'+k+'">'+l+'<b>'+(k==='upcoming'?upCount:groups[k].length)+'</b></button>').join('')+'</div>'+
 (rows.length||(servicesTab==='upcoming'&&coordOnly.length)?'<div class="service-list">'+(servicesTab==='upcoming'?coordOnly.map(coordServiceCard).join(''):'')+svcDayGroups(rows)+'</div>':'<div class="panel empty">'+({upcoming:'No tienes servicios próximos.',pending:'No tienes asignaciones pendientes de respuesta.',history:'Todavía no hay servicios en tu historial.'})[servicesTab]+'</div>');
}
function calendarPage(){
 if(!calSel||!calSel.startsWith(month))calSel=month===today().slice(0,7)&&!calDesk()?today():'';
 const [y,m]=month.split('-').map(Number),first=new Date(y,m-1,1),last=new Date(y,m,0).getDate(),offset=(first.getDay()+6)%7;
 const as=myAssignments().filter(a=>a.status!=='rejected'),avail=list('availability');
 let cells=['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'].map(d=>'<div class="cal-weekday">'+d+'</div>').join('');
 for(let i=0;i<offset;i++)cells+='<div class="cal-day off"></div>';
 for(let i=1;i<=last;i++){
  const date=month+'-'+String(i).padStart(2,'0'),events=as.filter(a=>a.date<=date&&(a.endDate||a.date)>=date),av=avail.find(r=>r.date===date);
  cells+='<div class="cal-day '+(date===today()?'today ':'')+(date<today()?'past ':'')+(av?.status==='unavailable'?'unavail ':'')+(date===calSel?'sel ':'')+(events.length?'has ':'')+'" role="button" tabindex="0" data-action="cal-day" data-id="'+date+'" aria-label="'+esc(human(date))+(events.length?' · '+events.length+' servicio(s)':'')+'"><strong>'+i+'</strong>'+events.map(a=>'<span class="cal-event '+esc(a.status)+'" title="'+esc(service(a.serviceId).name)+'"><b>'+esc(a.start)+'</b> '+esc(service(a.serviceId).name||'Turno')+'</span>').join('')+(av?.status==='unavailable'&&!events.length?'<small class="cal-note">No disponible</small>':'')+'</div>';
 }
 const monthAs=as.filter(a=>a.date.startsWith(month));
 $('#employee-content').innerHTML='<div class="panel"><div class="cal-head"><button class="secondary" data-action="prev-month" aria-label="Mes anterior"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button><h2>'+esc(monthLabel(month))+'</h2><button class="secondary" data-action="next-month" aria-label="Mes siguiente"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>'+
 '<div class="actions-row" style="justify-content:flex-end;margin:-4px 0 10px">'+btn('ics-all','Añadir mis servicios al calendario del móvil','')+'</div><p class="muted cal-summary">'+monthAs.length+' turno(s) · '+monthAs.reduce((n,a)=>n+Number(a.hours||0),0).toLocaleString('es-ES')+' h previstas'+(month!==today().slice(0,7)?' · <button class="text-link" data-action="this-month">Volver a hoy</button>':'')+'</p><div class="calendar-grid">'+cells+'</div>'+
 '<div class="cal-legend"><span class="lg confirmed">Confirmado</span><span class="lg pending">Por confirmar</span><span class="lg unavail">No disponible</span></div></div>'+
 '<div id="cal-daypanel">'+(calDesk()?'':calDayPanel(calSel&&calSel.startsWith(month)?calSel:'',as,avail))+'</div>';
}
/* v152 · Al tocar un día del calendario se abre el día con sus servicios y horarios; al tocar un servicio se abre su ficha. */
let calSel='';
const calDesk=()=>matchMedia('(min-width:901px)').matches;
function calDayPanel(date,as,avail,bare){
 if(!date)return '<div class="panel cal-dp cal-dp-hint muted">Toca un día para ver sus servicios y horarios.</div>';
 as=as||myAssignments().filter(a=>a.status!=='rejected');avail=avail||list('availability');
 const events=as.filter(a=>a.date<=date&&(a.endDate||a.date)>=date).sort((a,b)=>String(a.start).localeCompare(String(b.start))),av=avail.find(r=>r.date===date);
 const st={confirmed:'Confirmado',pending:'Por confirmar',completed:'Terminado',in_progress:'En curso'};
 const d=new Date(date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
 return '<div class="'+(bare?'cal-dp cal-dp-bare':'panel cal-dp')+'">'+(bare?'':'<div class="cal-dp-head"><h3>'+esc(d.charAt(0).toUpperCase()+d.slice(1))+'</h3><span class="muted">'+(events.length?events.length+' servicio(s)':(av?.status==='unavailable'?'No disponible':'Sin servicios'))+'</span></div>')+
 (events.length?'<div class="cal-dp-list">'+events.map(a=>{const sv=service(a.serviceId),sc=(a.workerSchedule||[]).length?a.workerSchedule:[{start:a.start,end:a.end}];
  return '<button type="button" class="cal-dp-item '+esc(a.status)+'" data-action="detail" data-id="'+esc(a.id)+'"><span class="cal-dp-time"><b>'+esc(sc[0].start||a.start||'')+'</b><small>'+esc(sc.at(-1).end||a.end||'')+'</small></span><span class="cal-dp-info"><strong>'+esc(sv.name||'Servicio')+'</strong><small>'+esc([a.role,sv.venue||sv.clientName].filter(Boolean).join(' · '))+'</small><em class="cal-dp-st">'+esc(st[a.status]||a.status||'')+'</em></span><span class="cal-dp-go" aria-hidden="true">›</span></button>';}).join('')+'</div>':'<p class="muted compact">'+(av?.status==='unavailable'?'Marcaste este día como no disponible.':'No tienes servicios este día.')+'</p>')+'</div>';
}
function availMonthGrid(mm,head){
 const [y,m]=mm.split('-').map(Number),last=new Date(y,m,0).getDate(),records=list('availability'),as=myAssignments().filter(a=>a.status!=='rejected');
 const offset=(new Date(y,m-1,1).getDay()+6)%7;
 const weekly=state.weeklyAvailability?.days||{},keys=['sun','mon','tue','wed','thu','fri','sat'];
 let html=head?['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d=>'<div class="availability-day-heading">'+d+'</div>').join(''):'';
 html+=Array.from({length:offset},()=>'<div class="availability-cell-spacer" aria-hidden="true"></div>').join('');
 for(let d=1;d<=last;d++){
  const date=mm+'-'+String(d).padStart(2,'0'),a=records.find(r=>r.date===date),st=a?.status||'',past=date<today();
  const habit=weekly[keys[new Date(date+'T12:00:00').getDay()]],habitSlots=Array.isArray(habit?.slots)?habit.slots.length:habit?.available?1:0;
  const shift=as.find(x=>x.date<=date&&(x.endDate||x.date)>=date);
  const label=shift?'Turno '+shift.start:a?.slots?.length?a.slots.length+' h':st==='unavailable'?'No disponible':st==='available'?'Disponible':habitSlots?(weekShiftLabel(habit)||'Habitual'):'Sin indicar';
  html+='<button class="availability-cell '+esc(st||(habitSlots?'habit':''))+(shift?' has-shift':'')+(date===today()?' today':'')+'" data-action="availability" data-date="'+date+'" '+(past?'disabled':'')+'><strong>'+d+'</strong><small>'+esc(label)+'</small></button>';
 }
 return html;
}
/* v229 · en el móvil los meses van uno debajo de otro y se pasa de mes deslizando hacia abajo (sin flechas) */
let availMonths=4;
function availabilityPage(){
 const weekly=state.weeklyAvailability?.days||{};
 const legend='<div class="cal-legend"><span class="lg available">Disponible</span><span class="lg habit">Semana habitual</span><span class="lg unavail">No disponible</span><span class="lg shift">Con turno</span></div>';
 let calHTML;
 if(calDesk()){
  calHTML='<div class="panel"><div class="cal-head"><button class="secondary" data-action="prev-month" aria-label="Mes anterior"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button><h2>'+esc(monthLabel(month))+'</h2><button class="secondary" data-action="next-month" aria-label="Mes siguiente"><svg class="cal-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div><div class="availability-grid">'+availMonthGrid(month,true)+'</div>'+legend+'</div>';
 }else{
  const t=today(),[ty,tm]=t.split('-').map(Number),ms=Array.from({length:availMonths},(_,k)=>{const d=new Date(ty,tm-1+k,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');});
  calHTML='<div class="avail-scroll">'+legend+
   ms.map(mm=>'<section class="panel avail-month"><h3>'+esc((l=>l.charAt(0).toUpperCase()+l.slice(1))(monthLabel(mm)))+'</h3><div class="availability-grid">'+availMonthGrid(mm,true)+'</div></section>').join('')+
   '<button type="button" class="secondary avail-more" data-action="avail-more">Ver más meses</button></div>';
 }
 const hasWeekly=Object.values(weekly).some(d=>d?.slots?.length||d?.available);
 const habitHTML=
 /* v149 · la semana habitual va debajo del calendario y plegada (se abre al tocarla); abierta si aún no está configurada. */
 '<details class="panel avail-habit avail-habit-fold"'+((availHabitOpen??!hasWeekly)?' open':'')+'><summary><span class="ahf-t"><b>Disponibilidad habitual</b><small class="muted">'+(hasWeekly?'Se aplica sola cada semana':'Sin configurar · tócala para indicarla')+'</small></span><span class="ahf-btn">'+((availHabitOpen??!hasWeekly)?'Ocultar':'Editar')+'</span></summary>'+weekGridHTML(weekly)+'<p class="muted compact">Mañana 08–16 h · Tarde 16–24 h · Noche 00–08 h (madrugada de ese día). Para un día concreto, tócalo en el calendario.</p></details>';
 /* v229 · en el móvil la semana habitual va arriba, antes de la lista de meses */
 $('#employee-content').innerHTML='<div class="section-title"><h2>Disponibilidad</h2></div>'+(calDesk()?calHTML+habitHTML:habitHTML+calHTML);
 const fold=$('#employee-content .avail-habit-fold');if(fold)fold.addEventListener('toggle',()=>{availHabitOpen=fold.open;const b=fold.querySelector('.ahf-btn');if(b)b.textContent=fold.open?'Ocultar':'Editar';});
}
let availHabitOpen=null;
/* v135 · Liquidación como en la plataforma anterior: una fila por servicio con salario, coordinación, dietas, suplidos, otros, km y bruto por separado. */
/* v243 · PDF de liquidación con el formato de Penny Wise: tabla apaisada línea a línea, estado L/R, totales y notas */
function payrollPaper(month){
 const all=myAssignments().filter(a=>a.status!=='rejected'&&a.date.startsWith(month)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 const w=(state.workers||[]).find(x=>x.id===state.user.workerId)||{},CT={indefinite:'Indefinido',fixed_discontinuous:'Fijo discontinuo',eventual:'Temporal',temporary:'Temporal'};
 const n2=v=>Number(v||0).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
 const hh=v=>{const m=Math.round(Number(v||0)*60);return String(Math.floor(m/60)).padStart(2,'0')+','+String(m%60).padStart(2,'0');};
 const sched=a=>(a.workerSchedule||[]).length?a.workerSchedule:[{start:a.start,end:a.end,pause:a.pause,hours:a.paidHours??a.hours}];
 const pz=x=>{const v=Number(x.pause||0);return v>20?v/60:v;};
 const tot={sal:0,coord:0,diet:0,sup:0,otros:0,km:0,gross:0};
 const rows=all.flatMap(a=>{const sv=service(a.serviceId)||{},closed=a.payStatus==='confirmed',sc=sched(a);
  const diet=Number(a.dietPayAmount||0),coord=Number(a.coordPlus||0),otros=Number(a.regularization||0),km=Number(a.kmPay||0),sup=Number(a.expensesPay||0),gross=Number(a.grossPay||0),sal=Math.round((gross-diet-coord-otros-km-sup)*100)/100;
  if(closed){tot.sal+=sal;tot.coord+=coord;tot.diet+=diet;tot.sup+=sup;tot.otros+=otros;tot.km+=km;tot.gross+=gross;}
  const dt=new Date(a.date+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit',year:'2-digit'});
  return sc.map((x,i)=>{const first=i===0;const hrs=Number(x.hours??0)||(sc.length===1?Number(a.paidHours??a.hours??0):0);
   return '<tr><td>'+dt+'</td><td class="pp-cut">'+esc(sv.name||'')+'</td><td class="pp-cut">'+esc(sv.clientName||'')+'</td><td>'+esc(sv.ref||'')+'</td><td class="c">'+(closed?'R':'L')+'</td><td>'+esc(a.role||'')+'</td>'+
   (closed?'<td class="c">'+esc(x.start||'')+'</td><td class="c">'+esc(x.end||'')+'</td><td class="c">'+hh(hrs)+'</td><td class="c">'+hh(pz(x))+'</td>'+(first?'<td class="r">'+n2(sal)+'</td><td class="r">'+n2(coord)+'</td><td class="r">'+n2(diet)+'</td><td class="r">'+n2(sup)+'</td><td class="r">'+n2(otros)+'</td><td class="r">'+n2(km)+'</td><td class="r b">'+n2(gross)+'</td>':'<td></td><td></td><td></td><td></td><td></td><td></td><td></td>'):'<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>')+'</tr>';});}).join('');
 const s=state.company||{};
 return '<article class="pp"><header class="pp-head"><div><h1>Liquidación empleado: '+esc(state.user.name)+'</h1><h2>Periodo: '+esc((m=>m.charAt(0).toUpperCase()+m.slice(1))(monthLabel(month)))+'</h2><dl><dt>Contrato:</dt><dd>'+esc(CT[w.contractType]||w.contractType||'—')+'</dd>'+(w.code?'<dt>Matrícula:</dt><dd>'+esc(w.code)+'</dd>':'')+'<dt>Plantilla:</dt><dd>BCN</dd></dl></div>'+
 '<address>Zamora, 45-47, 3º 4ª<br>08005 BARCELONA<br>Tel. 93 207 00 53<br>infobarcelona@grupopennywise.com<br>www.grupopennywise.com</address></header>'+
 '<table class="pp-t"><thead><tr><th>Fecha</th><th>Servicio</th><th>Cliente</th><th>Referencia</th><th>Estado*</th><th>Categoría</th><th>Inicio</th><th>Fin</th><th>Horas trabajadas</th><th>Horas parada</th><th class="r">Salario</th><th class="r">Coordin.</th><th class="r">Dietas</th><th class="r">Suplidos</th><th class="r">Otros</th><th class="r">Km</th><th class="r">Bruto</th></tr></thead><tbody>'+(rows||'<tr><td colspan="17" class="c">Sin servicios en este periodo</td></tr>')+'</tbody>'+
 '<tfoot><tr><td colspan="10" class="r">Total '+esc(state.user.name)+'</td><td class="r">'+n2(tot.sal)+'</td><td class="r">'+n2(tot.coord)+'</td><td class="r">'+n2(tot.diet)+'</td><td class="r">'+n2(tot.sup)+'</td><td class="r">'+n2(tot.otros)+'</td><td class="r">'+n2(tot.km)+'</td><td class="r b">'+n2(tot.gross)+'</td></tr></tfoot></table>'+
 '<p class="pp-legend">*Estado línea: L = Horario previsto. R = Horario cerrado</p>'+
 '<div class="pp-note"><b>NOTA: Las cantidades expresadas en esta liquidación son en bruto.</b><br>El salario neto a percibir será el resultado de aplicar a este bruto las deducciones de la nómina, como las cotizaciones a la Seguridad Social y la retención por IRPF.</div>'+
 '<p class="pp-legal"><b>PENNY WISE, S.L.</b> es el responsable del tratamiento de los datos, con domicilio en C/ Zamora, 45-47 3º 4ª - 08005 BARCELONA y email infobarcelona@grupopennywise.com. Sus datos serán tratados con la finalidad de mantener la relación laboral y comercial establecida, se conservarán mientras exista un interés mutuo y no se comunicarán a terceros salvo obligación legal. Puede ejercer los derechos de acceso, rectificación, portabilidad, supresión, limitación y oposición. Más información en www.grupopennywise.com/politica-de-privacidad/</p>'+
 '<footer class="pp-foot"><span>'+new Date().toLocaleDateString('es-ES',{timeZone:TZ})+'</span><span>Página 1 de 1</span></footer></article>';
}
function settlementsPage(){
 const all=myAssignments().filter(a=>a.status!=='rejected').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 const months=[...new Set([today().slice(0,7),...all.map(a=>a.date.slice(0,7))])].sort().reverse(),current=selectedPayrollMonth||months[0];
 selectedPayrollMonth=current;
 const rows=all.filter(a=>a.date.startsWith(current)),ok=a=>a.payStatus==='confirmed';
 const n2=v=>Number(v||0).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
 const hrs=a=>Number((a.paidHours??((a.workerSchedule||[]).length?a.workerSchedule.reduce((n,x)=>n+Number(x.hours||0),0):a.hours))||0);
 const sched=a=>(a.workerSchedule||[]).length?a.workerSchedule:[{start:a.start,end:a.end,pause:a.pause}];
 const pause=a=>{const v=sched(a).reduce((n,x)=>n+Number(x.pause||0),0);return v>20?v/60:v;};
 const parts=a=>{const diet=Number(a.dietPayAmount||0),coord=Number(a.coordPlus||0),otros=Number(a.regularization||0),km=Number(a.kmPay||0),sup=Number(a.expensesPay||0),gross=Number(a.grossPay||0);return {diet,coord,otros,km,sup,gross,sal:Math.round((gross-diet-coord-otros-km-sup)*100)/100};};
 const tot=rows.filter(ok).reduce((t,a)=>{const p=parts(a);for(const k in p)t[k]=(t[k]||0)+p[k];t.h=(t.h||0)+hrs(a);t.pz=(t.pz||0)+pause(a);return t;},{});
 $('#employee-content').innerHTML='<div class="liq emp-liq"><div class="liq-top"><div class="liq-who"><h2>Liquidaciones</h2><p class="liq-print">'+esc(state.user.name)+' · <b>'+esc(monthLabel(current))+'</b></p></div><div class="liq-tools"><select class="field" id="payroll-month" aria-label="Periodo">'+months.map(m=>'<option value="'+esc(m)+'" '+(m===current?'selected':'')+'>'+esc(monthLabel(m))+'</option>').join('')+'</select><button type="button" class="liq-print" data-action="print-payroll">Imprimir PDF</button><button type="button" class="liq-csv" data-action="download-payroll" title="Descargar CSV">CSV</button></div></div>'+
 (rows.length?'<div class="liq-cards">'+rows.map(a=>{const sv=service(a.serviceId),p=parts(a),c=ok(a),sc=sched(a);const d=new Date(a.date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'2-digit',month:'short'});
  const amt=(l,v)=>Number(v)?'<div><span>'+l+'</span><b>'+n2(v)+' €</b></div>':'';
  return '<article class="liq-card-m '+(c?'ok':'pend')+'"><header><div><small>'+esc(d)+'</small><strong>'+esc(sv.name||'Servicio')+'</strong>'+(sv.clientName||sv.ref?'<small>'+esc([sv.ref?'Ref. '+sv.ref:'',sv.clientName].filter(Boolean).join(' · '))+'</small>':'')+'</div><span class="liq-badge '+(c?'ok':'')+'">'+(c?'Horario cerrado':'Horario previsto')+'</span></header>'+
  '<div class="liq-meta"><span>'+esc(a.role||'—')+'</span><span>'+esc((sc[0].start||'')+'–'+(sc.at(-1).end||''))+'</span><span>'+n2(hrs(a))+' h'+(pause(a)?' · '+n2(pause(a))+' h parada':'')+'</span></div>'+
  (c?'<div class="liq-amts">'+amt('Salario',p.sal)+amt('Coordinación',p.coord)+amt('Dietas'+(Number(a.dietCount||0)?' ('+a.dietCount+')':''),p.diet)+amt('Suplidos',p.sup)+amt('Otros',p.otros)+amt('Km',p.km)+'<div class="liq-gross"><span>Bruto</span><b>'+n2(p.gross)+' €</b></div></div>':'')+'</article>';}).join('')+
  '<div class="liq-total-m"><span>Total realizado</span><b>'+n2(tot.gross)+' €</b><small>'+n2(tot.h)+' h trabajadas</small></div></div>':'')+
 (rows.length?'<div class="liq-scroll"><table class="liq-table"><thead><tr><th>Fecha</th><th>Servicio</th><th>Cliente</th><th>Referencia</th><th title="L = Horario previsto · R = Horario cerrado">Estado*</th><th>Categoría</th><th>Inicio</th><th>Fin</th><th class="n">Horas trabajadas</th><th class="n">Horas parada</th><th class="n">Salario</th><th class="n">Coordinación</th><th class="n">Dietas</th><th class="n">Suplidos</th><th class="n">Otros</th><th class="n">Km</th><th class="n">Bruto</th></tr></thead><tbody>'+
 rows.map(a=>{const sv=service(a.serviceId),p=parts(a),c=ok(a),sc=sched(a),dash='<span class="muted">—</span>';return '<tr class="'+(c?'':'pend')+'"><td>'+esc(new Date(a.date+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit',year:'2-digit'}))+'</td><td>'+esc(sv.name||'Servicio')+'</td><td>'+esc(sv.clientName||'')+'</td><td>'+esc(sv.ref||'')+'</td><td class="c"><b class="liq-st '+(c?'ok':'')+'">'+(c?'R':'L')+'</b></td><td>'+esc(a.role||'—')+'</td><td>'+esc(sc[0].start||'')+'</td><td>'+esc(sc.at(-1).end||'')+'</td><td class="n">'+n2(hrs(a))+'</td><td class="n">'+n2(pause(a))+'</td>'+(c?'<td class="n">'+n2(p.sal)+'</td><td class="n">'+n2(p.coord)+'</td><td class="n">'+n2(p.diet)+(Number(a.dietCount||0)?'<small> ('+a.dietCount+')</small>':'')+'</td><td class="n">'+n2(p.sup)+'</td><td class="n">'+n2(p.otros)+'</td><td class="n">'+n2(p.km)+'</td><td class="n"><b>'+n2(p.gross)+'</b></td>':'<td class="n" colspan="7">'+dash+' pendiente de certificar</td>')+'</tr>';}).join('')+
 '</tbody><tfoot><tr><td colspan="8"><b>Total realizado</b></td><td class="n">'+n2(tot.h)+'</td><td class="n">'+n2(tot.pz)+'</td><td class="n">'+n2(tot.sal)+'</td><td class="n">'+n2(tot.coord)+'</td><td class="n">'+n2(tot.diet)+'</td><td class="n">'+n2(tot.sup)+'</td><td class="n">'+n2(tot.otros)+'</td><td class="n">'+n2(tot.km)+'</td><td class="n"><b>'+n2(tot.gross)+'</b></td></tr></tfoot></table></div>':'<div class="empty">Sin servicios durante este periodo.</div>')+'<p class="muted small"><b>*Estado:</b> L = Horario previsto · R = Horario cerrado</p></div>';
}
function tutorialsPage(){
 $('#employee-content').innerHTML='<div class="section-title"><h2>Guías rápidas</h2></div><div class="guide-list">'+guides.map(([title,body],i)=>'<details class="panel guide" '+(i===0?'open':'')+'><summary>'+esc(title)+'</summary><p class="muted">'+esc(body)+'</p></details>').join('')+'</div>';
}
/* v97 · Un chat por separado con cada persona del equipo NOVA (como WhatsApp): lista de chats → conversación. */
let empMsgPeer='',empMsgOpen=false,empOpenSeen=null;
const empSeenMapKey=()=>'nova-emp-msg-seen2-'+(state.user?.id||'');
function empSeenMap(){try{return JSON.parse(localStorage.getItem(empSeenMapKey())||'{}')}catch{return {}}}
function empSeenFor(id){return empSeenMap()[id]||empSeen()}
function empMarkSeenFor(id){if(!id)return;const m=empSeenMap();m[id]=new Date().toISOString();try{localStorage.setItem(empSeenMapKey(),JSON.stringify(m))}catch{}}
function empPeerOf(m){return m.senderId===state.user?.id?m.recipientId:m.senderId}
/* v103 · chats de grupo por servicio (cuando hay Crew Head): escriben el Crew Head y el equipo NOVA; el resto lee. */
const empGroupOf=id=>String(id||'').startsWith('g:')?(state.serviceChats||[]).find(g=>'g:'+g.serviceId===id):null;
const empGroupMsgs=id=>(state.groupMessages||[]).filter(m=>'g:'+m.serviceId===id);
function empNameOf(id){const g=empGroupOf(id);if(g)return g.name;return (state.users||[]).find(u=>u.id===id)?.name||'NOVA'}
function empChatRows(){
 const msgs=state.messages||[],mgrs=(state.users||[]).filter(u=>u.role==='manager');
 const ids=[...new Set([...mgrs.map(u=>u.id),...msgs.map(empPeerOf)])].filter(id=>id&&id!==state.user?.id);
 const groups=(state.serviceChats||[]).map(g=>{const id='g:'+g.serviceId,t=empGroupMsgs(id),l=t.at(-1),seen=empSeenFor(id);return {id,group:true,name:g.name,last:l?{senderId:l.senderId,content:(l.senderId===state.user.id?'':(l.senderName||'')+': ')+WaChat.preview(l.content,l.attachment),createdAt:l.createdAt}:{senderId:'',content:'Grupo del servicio',createdAt:g.firstDay?g.firstDay+'T00:00:00':''},unread:t.filter(m=>m.senderId!==state.user.id&&m.createdAt>seen).length};});
 return [...groups,...ids.map(id=>{const t=msgs.filter(m=>empPeerOf(m)===id),last=t.at(-1),seen=empSeenFor(id);return {id,name:empNameOf(id),last,unread:t.filter(m=>m.senderId===id&&m.createdAt>seen).length};})]
  .sort((x,y)=>String(y.last?.createdAt||'').localeCompare(String(x.last?.createdAt||''))||x.name.localeCompare(y.name));
}
let empChatQ='',empChatF='all';
/* v178 · lista de chats estilo WhatsApp: buscador y filtros (Todos · No leídos · Grupos). */
function empChatFilter(rows){const q=empChatQ.trim().toLowerCase();return rows.filter(r=>(empChatF==='unread'?r.unread>0:empChatF==='groups'?r.group:true)&&(!q||String(r.name||'').toLowerCase().includes(q)||String(r.last?.content||'').toLowerCase().includes(q)));}
function empChatToolsHTML(){const n=empChatRows().filter(r=>r.unread).length;return '<div class="wa-tools"><label class="wa-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" id="emp-chat-q" placeholder="Buscar" autocomplete="off" value="'+esc(empChatQ)+'" aria-label="Buscar chats"></label><div class="wa-chips" role="tablist">'+[['all','Todos'],['unread','No leídos'+(n?' '+n:'')],['groups','Grupos']].map(([k,l])=>'<button type="button" role="tab" class="wa-chip'+(empChatF===k?' on':'')+'" data-f="'+k+'" aria-selected="'+(empChatF===k)+'">'+esc(l)+'</button>').join('')+'</div></div>';}
function empChatListHTML(rows){
 rows=empChatFilter(rows);
 const ini=n=>String(n||'?').split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 const novaRow=(!empChatQ||/nova|asist/i.test(empChatQ))?'<button type="button" class="wa-li nova-li" data-nova><span class="wa-av nova-av"><img src="/assets/nova-bot.svg" alt=""></span><span class="wa-li-main"><b>Nova <i class="nova-tag">Asistente virtual</i></b><small>Pregúntame tus horarios, qué llevar, dónde es…</small></span></button>':'';
 return novaRow+(rows.length?rows.map(r=>'<button type="button" class="wa-li'+(r.id===empMsgPeer?' on':'')+(r.unread?' unread':'')+'" data-peer="'+esc(r.id)+'">'+(r.group?'<span class="wa-av box-groups"><svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M21.5 20a6.5 6.5 0 0 0-4-6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>':'<span class="wa-av">'+esc(ini(r.name))+'</span>')+'<span class="wa-li-main"><b>'+esc(r.name)+'</b><small>'+(r.last?(r.last.senderId===state.user.id?'Tú: ':'')+esc(WaChat.preview(String(r.last.content||''),r.last.attachment).slice(0,80)):'Escribe para empezar')+'</small></span><span class="wa-li-meta">'+(r.last?'<small>'+esc(WaChat.when(r.last.createdAt))+'</small>':'')+(r.unread?'<b>'+r.unread+'</b>':'')+'</span></button>').join(''):'<p class="wa-li-empty">'+(empChatQ.trim()?'Sin resultados para «'+esc(empChatQ.trim())+'».':empChatF==='unread'?'No tienes mensajes sin leer.':empChatF==='groups'?'No estás en ningún grupo de servicio.':'No hay nadie del equipo NOVA disponible.')+'</p>');
}
function empThreadHTML(peer){
 const seen=empOpenSeen&&empOpenSeen.peer===peer?empOpenSeen.at:empSeenFor(peer),g=empGroupOf(peer);
 if(g)return WaChat.thread(empGroupMsgs(peer).map(m=>{const mine=m.senderId===state.user.id;return {reply:m.reply,id:m.id,del:mine,mine,text:m.content,att:m.attachment,at:m.createdAt,isNew:!mine&&m.createdAt>seen,author:mine?'':(m.senderName||'NOVA')+(m.senderRole==='crewhead'?' · Crew Head':'')}}),'Todavía no hay mensajes.');
 const items=(state.messages||[]).filter(m=>empPeerOf(m)===peer).map(m=>{const mine=m.senderId===state.user.id;return {reply:m.reply,id:m.id,del:mine&&!m.broadcastId,mine,text:m.content,att:m.attachment,at:m.createdAt,isNew:!mine&&m.createdAt>seen,tag:m.broadcastId?'Aviso · '+(m.audience||'NOVA'):''}});
 return WaChat.thread(items,'Todavía no hay mensajes. Escribe si necesitas algo.');
}
function empChatVisible(){return !!empMsgPeer&&(!WaChat.mobile()||empMsgOpen)}
/* Actualiza la conversación y la lista sin recargar la página (no se cierra el teclado). */
function empChatRefresh(){
 const c=$('#emp-chat');if(c){const atB=c.scrollHeight-c.scrollTop-c.clientHeight<160;WaChat.patch(c,empThreadHTML(empMsgPeer));if(atB)c.scrollTo({top:c.scrollHeight,behavior:'smooth'});}
 if(empChatVisible())empMarkSeenFor(empMsgPeer);
 const l=$('#emp-chatlist');if(l){WaChat.patch(l,empChatListHTML(empChatRows()));wireEmpList();}
 renderNav();
}
function wireEmpList(){document.querySelectorAll('#emp-chatlist [data-peer]').forEach(b=>b.onclick=()=>{empMsgPeer=b.dataset.peer;empMsgOpen=true;empOpenSeen=null;messagesPage();});}
/* v136 · cuenta de Office en modo trabajador: Mensajes es el mismo panel de Office (con todas sus funciones), dentro de NOVA Crew y sin recargar. */
function officeMessagesFrame(){const c=$('#employee-content');let f=$('#emp-office-msgs');const peer=empMsgOpen&&empMsgPeer?empMsgPeer:'';
 if(f&&c.contains(f)){if(peer)try{f.contentWindow.location.hash='chat='+encodeURIComponent(peer);}catch{}return;}
 c.innerHTML='<iframe id="emp-office-msgs" class="emp-office-msgs" title="Mensajes" src="/?embed=messages#chat='+encodeURIComponent(peer)+'"></iframe>';}
function messagesPage(){
 if(state.officeMode)return officeMessagesFrame();
 const rows=empChatRows();
 if(!empMsgPeer||!rows.some(r=>r.id===empMsgPeer))empMsgPeer=rows[0]?.id||'';
 if(empChatVisible()){if(!empOpenSeen||empOpenSeen.peer!==empMsgPeer)empOpenSeen={peer:empMsgPeer,at:empSeenFor(empMsgPeer)};empMarkSeenFor(empMsgPeer);}
 const fresh=empChatRows();
 const g=empGroupOf(empMsgPeer),ini=n=>String(n||'?').split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 const chat=!empMsgPeer?'<div class="wa-empty"><span>No hay nadie del equipo NOVA disponible para chatear.</span></div>':
  g?WaChat.head({title:g.name,sub:'',avatar:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M21.5 20a6.5 6.5 0 0 0-4-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',avatarClass:'box-groups'})+'<div class="wa-body" id="emp-chat">'+empThreadHTML(empMsgPeer)+'</div>'+
   (g.canWrite?WaChat.compose({id:'employee-message-form',placeholder:'Mensaje al grupo',hidden:'<input type="hidden" name="serviceId" value="'+esc(g.serviceId)+'">'}):'<div class="wa-readonly">Solo el Crew Head y el equipo NOVA pueden escribir en este grupo.</div>'):
  WaChat.head({title:empNameOf(empMsgPeer),sub:'Equipo NOVA',avatar:esc(ini(empNameOf(empMsgPeer)))})+
  '<div class="wa-body" id="emp-chat">'+empThreadHTML(empMsgPeer)+'</div>'+
  WaChat.compose({id:'employee-message-form',placeholder:'Mensaje',hidden:'<input type="hidden" name="recipientId" value="'+esc(empMsgPeer)+'">'});
 $('#employee-content').innerHTML='<div class="section-title"><h2>Mensajes</h2></div><section class="panel wa-split cl-split'+(empMsgOpen&&empMsgPeer?' wa-view':'')+'"><aside class="wa-chatlist" id="emp-chatpane"><div id="emp-chatlist">'+empChatListHTML(fresh)+'</div></aside><section class="wa-screen" id="emp-wa">'+chat+'</section></section>';
 renderNav();wireEmpList();
 const qi=$('#emp-chat-q');if(qi)qi.oninput=()=>{empChatQ=qi.value;const l=$('#emp-chatlist');if(l){WaChat.patch(l,empChatListHTML(empChatRows()));wireEmpList();}};
 document.querySelectorAll('#emp-chatpane .wa-chip').forEach(b=>b.onclick=()=>{empChatF=b.dataset.f;document.querySelectorAll('#emp-chatpane .wa-chip').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-selected',x===b);});const l=$('#emp-chatlist');if(l){WaChat.patch(l,empChatListHTML(empChatRows()));wireEmpList();}});
 if(!empMsgPeer)return;
 WaChat.wire($('#emp-wa'),{key:'emp:'+empMsgPeer,onBack:()=>{empMsgOpen=false;empOpenSeen=null;WaChat.closed();const sp=document.querySelector('.wa-split');if(sp&&WaChat.mobile()&&!document.body.dataset.waSwiped&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sp.classList.add('wa-leaving');setTimeout(messagesPage,200);}else messagesPage();},
  onDelete:async id=>{await api('message-delete',{kind:empGroupOf(empMsgPeer)?'groupMessages':'messages',id});state=await api('state');empChatRefresh();},
  attach:async f=>{const peer=empMsgPeer,gg=empGroupOf(peer);if(gg)await api('group-message-send',{serviceId:gg.serviceId,content:'',attachmentId:f.id});else await api('message-send',{recipientId:peer,content:'',attachmentId:f.id});state=await api('state');empChatRefresh();}});
 const f=$('#employee-message-form');if(!f)return;
 f.onsubmit=async ev=>{ev.preventDefault();const b=f.querySelector('button');b.disabled=true;const ta=f.querySelector('textarea'),body=Object.fromEntries(new FormData(f));try{await api(g?'group-message-send':'message-send',body);empOpenSeen=null;ta.value='';ta.dispatchEvent(new Event('input'));ta.focus();state=await api('state');empChatRefresh();}catch(e){error(e)}finally{b.disabled=false}};
}
/* Página completa del servicio (como «Resumen del servicio»), no ventana emergente. */
let serviceDetailId='',servicePrev='services';
function openServicePage(id){
 if(!myAssignments().some(a=>a.id===id))return;
 if(page!=='service')servicePrev=page;serviceDetailId=id;page='service';
 if(location.hash!=='#/servicio/'+id)history.pushState({serviceId:id},'','#/servicio/'+encodeURIComponent(id));
 if($('#employee-modal').open)$('#employee-modal').close();
 render();window.scrollTo({top:0});
}
async function detail(id){return openServicePage(id)}
function serviceDetailPage(){
 const a=myAssignments().find(x=>x.id===serviceDetailId);if(!a){page='services';return render()}
 const s=service(a.serviceId),place=placeForAssignment(a),maps=mapsLink(a),st=shiftState(a),c=state.company||{};
 const docs=list('documents').filter(d=>d.shareWithStaff&&d.serviceId===s.id);
 const coord=(state.users||[]).find(u=>u.id===s.coordinatorId)?.name;
 const ref=s.ref||String(s.id||'').slice(0,8).toUpperCase();
 const line=(k,v,extra='')=>'<div class="sd-line"><span>'+esc(k)+'</span><strong>'+esc(v||'—')+extra+'</strong></div>';
 $('#page-title').textContent=s.name||'Servicio';
 $('#employee-content').innerHTML='<button class="back-link back-ic" data-action="service-back" aria-label="Volver a '+esc((names[servicePrev]||'Mis servicios').toLowerCase())+'" title="Volver"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg></button>'+
 '<header class="sd-head"><div><span class="eyebrow">RESUMEN DEL SERVICIO</span><h2>'+esc(s.name||'Servicio')+'</h2><p class="muted">'+esc((a.date===today()?'Hoy':human(a.date))+' · '+a.start+'–'+a.end+' · '+(place?.name||s.venue||''))+'</p><div class="badges">'+(st==='live'?status('live'):'')+(st==='done'?status('done'):'')+status(a.status)+'</div></div>'+
 '<div class="actions-row">'+(isCrewHeadDay(a.serviceId,a.date)?(crewDayActive(a.serviceId,a.date)?'<a class="primary btn-link" href="'+esc(crewControlUrl(a.serviceId,a.date))+'">Abrir Crew Control</a>':crewSoon(a.date)):(()=>{const e=coordEntries().find(x=>x.serviceId===a.serviceId&&x.date===a.date);return e?btn('coord-open','Abrir mi coordinación',e.key,'primary'):''})())+(a.status==='pending'?btn('confirm','Confirmar asistencia',a.id,'primary')+btn('reject','No puedo',a.id):'')+(canClock(a)?btn('open-clock',a.checkIn?'Fichar salida':'Fichar entrada',a.id,'primary'):'')+(maps?'<a class="secondary btn-link" href="'+esc(maps)+'" target="_blank" rel="noopener noreferrer">Cómo llegar</a>':'')+btn('ics-one','Añadir a mi calendario',a.id)+'</div></header>'+
 (()=>{const ph=shiftPhase(a);return ph.step<0?'':'<section class="panel sd-flow"><span class="eyebrow">TU TURNO · SIGUIENTE PASO</span>'+shiftStepper(ph)+shiftNext(ph,a,false)+'</section>'})()+
 (c.staffNotice?'<div class="sd-mandatory"><b>!</b><p>'+esc(c.staffNotice)+'</p></div>':'')+
 '<div class="sd-grid"><section class="panel sd-notes"><h3>Observaciones</h3>'+(s.employeeNotes?'<p class="sd-pre">'+esc(s.employeeNotes)+'</p>':'<p class="muted">Sin observaciones para este servicio.</p>')+'</section>'+
 '<section class="panel"><h3>Documentación del servicio</h3>'+(docs.length?'<p class="muted">Léela atentamente antes de acudir.</p>'+docs.map(d=>'<a class="sd-doc" href="/api/office/document?id='+encodeURIComponent(d.id)+'">'+esc(d.name)+'<span>Descargar</span></a>').join(''):'<p class="muted">No hay documentación específica para este servicio.</p>')+'</section></div>'+
 '<div class="sd-grid"><section class="panel"><h3>Datos del servicio</h3>'+
  line('Referencia',ref)+line('Tipo de servicio',a.serviceType)+line('Fecha',human(a.date)+(a.endDate&&a.endDate!==a.date?' → '+human(a.endDate):''))+line('Especialidad',a.role)+line('Equipo',a.team||'Por asignar')+
  (s.callTime?line('Hora de llamada',human(a.date)+' · '+s.callTime):'')+line('Hora de inicio',human(a.date)+' · '+a.start)+line('Hora de fin',human(a.endDate||a.date)+' · '+a.end,' (*)')+(a.pause?line('Pausa',a.pause+' h'):'')+line('Horas previstas',a.hours+' h')+
  '<p class="muted compact">(*) El horario está sujeto a las necesidades del servicio.</p></section>'+
 (()=>{const bi=a.blockInfo||{},cat=bi.clientCatering??s.clientCatering,hp=bi.hasPause??s.hasPause,ep=String(bi.epi||s.epi||'Guantes+Botas+Chaleco+Casco').replace(/\+/g,' + ');
  return '<section class="panel"><h3>Información del servicio'+(bi.serviceType?' · '+esc(bi.serviceType):'')+'</h3>'+line('Cátering cliente',cat?'Sí':'No')+line('Dietas',Number(a.dietCount||0)?(Number(a.dietCount)===1?'Sí · 1 dieta':'Sí · '+a.dietCount+' dietas'):'No')+line('Hora de pausa',hp||Number(a.pause||0)>0?'Sí'+(Number(a.pause||0)>0?' · '+Math.round(Number(a.pause)*60)+' min':''):'No')+line('Vestuario',bi.uniform||s.uniform||'Uniformidad PW')+line('EPI',ep)+(bi.notes?'<div class="sd-obs"><small>Observaciones</small><p>'+esc(bi.notes).replace(/\n/g,'<br>')+'</p></div>':'')+'</section>';})()+
 '<section class="panel"><h3>Datos del recinto</h3>'+line('Recinto',place?.name||s.venue)+(place?.address?line('Dirección',place.address):'')+(s.venueContactName||s.venueContactPhone?'<div class="sd-coord sd-venue"><span>Contacto del recinto</span><strong>'+esc(s.venueContactName||'Contacto')+'</strong>'+(s.venueContactPhone?'<a class="primary btn-link" href="tel:'+esc(s.venueContactPhone.replace(/[^+\d]/g,''))+'">Llamar · '+esc(s.venueContactPhone)+'</a>':'')+'</div>':'')+(maps?'<a class="secondary btn-link" style="margin-top:12px" href="'+esc(maps)+'" target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a>':'')+
 '<h3 style="margin-top:22px">Tu fichaje</h3>'+line('Entrada',stamp(a.checkIn))+line('Salida',stamp(a.checkOut))+
 '<h3 style="margin-top:22px">Contacto</h3>'+(a.coordinator?'<div class="sd-coord"><span>Tu coordinador</span><strong>'+esc(a.coordinator.name)+'</strong>'+(a.coordinator.phone?'<a class="primary btn-link" href="tel:'+esc(a.coordinator.phone.replace(/[^+\d]/g,''))+'">Llamar · '+esc(a.coordinator.phone)+'</a>':'')+'</div>':line('Coordinador','Sin coordinador'))+(c.emergencyPhone?'<div class="sd-line"><span>Teléfono de guardia (solo urgencias)</span><strong><a href="tel:'+esc(c.emergencyPhone.replace(/[^+\d]/g,''))+'">'+esc(c.emergencyPhone)+'</a></strong></div>':'')+(a.coordinator?'':btn('go-messages','Enviar mensaje','','secondary'))+'</section></div>';
}

/* Coordinación: selector de servicios y vista reducida tipo Crew Control (sin equipos). */
let coordKey='',coordFilter='all',coordSearch='',coordShiftSel='all',geoCache=null,coordRefreshTimer=null;
/* v222 · Cola de cambios: con mala cobertura nada se pierde. Cada cambio de coordinación (presente, entrada, salida, estado, ficha) y cada QR
   escaneado se intenta enviar; si no hay red, se guarda en el móvil (sobrevive a cerrar la app) y se reenvía solo, en orden, al volver la conexión.
   Cada cambio lleva un identificador único (el servidor lo aplica una sola vez aunque llegue repetido) y la hora en que se hizo
   (un cambio antiguo nunca pisa uno más nuevo de otro coordinador). Mientras tanto se ve aplicado y marcado como pendiente. */
const OBX=()=>'nova-outbox-'+(state.user?.id||'x'),OBXF=()=>'nova-outbox-failed-'+(state.user?.id||'x');
const obxRead=()=>{try{return JSON.parse(localStorage.getItem(OBX())||'[]')}catch{return []}},obxWrite=l=>{try{localStorage.setItem(OBX(),JSON.stringify(l))}catch{}};
const obxFailedRead=()=>{try{return JSON.parse(localStorage.getItem(OBXF())||'[]')}catch{return []}},obxFailedWrite=l=>{try{localStorage.setItem(OBXF(),JSON.stringify(l.slice(-20)))}catch{}};
const obxNewId=()=>{try{return 'op'+crypto.randomUUID().replace(/-/g,'').slice(0,30)}catch{return 'op'+Date.now().toString(36)+Math.random().toString(36).slice(2,12)}};
try{window.__novaSkew=window.__novaSkew??Number(localStorage.getItem('nova-skew')||0);setInterval(()=>{try{localStorage.setItem('nova-skew',String(window.__novaSkew||0))}catch{}},60000);}catch{}
const nowServer=()=>Date.now()+(Math.abs(window.__novaSkew||0)<6*3600000?(window.__novaSkew||0):0);
const obxNet=e=>!!e&&(e.offline||!e.status||e.status>=500||e.status===408||e.status===429);
async function safeSend(op,body,label){
 const id=obxNewId(),at=nowServer(),b={...body,opId:id};if(/^coord-/.test(op))b.at=at;if(op==='qr-redeem'&&!b.scannedAt)b.scannedAt=at;
 if(navigator.onLine!==false){try{return {ok:true,r:await api(op,b)};}catch(e){if(!obxNet(e))throw e;}}
 const l=obxRead();l.push({id,op,body:b,label:label||'Cambio',at});obxWrite(l);obxPaint();obxSoon();return {ok:false,queued:true};
}
let obxBusy=false,obxTimer=0;
function obxSoon(ms=4000){clearTimeout(obxTimer);obxTimer=setTimeout(obxFlush,ms);}
async function obxFlush(){
 if(obxBusy||!state.user)return;const l=obxRead();if(!l.length)return obxPaint();if(navigator.onLine===false){obxSoon(8000);return;}
 obxBusy=true;let sent=0,stuck=false;
 try{for(const it of l){try{await api(it.op,it.body);}catch(e){if(obxNet(e)){stuck=true;break;}obxFailedWrite([...obxFailedRead(),{label:it.label,error:e.message,at:it.at}]);}
   obxWrite(obxRead().filter(x=>x.id!==it.id));sent++;}}
 finally{obxBusy=false;obxPaint();}
 if(stuck)obxSoon(10000);
 if(sent){if(!obxRead().length&&!obxFailedRead().length)notice('✓ Cambios guardados sin cobertura enviados');await load().catch(()=>{});}
}
/* lo que está en la cola se ve ya aplicado en la coordinación */
function obxPatch(rows){const q=obxRead().filter(x=>/^coord-/.test(x.op));if(!q.length)return rows;const by=new Map(rows.map(r=>[r.id,{...r}]));
 const iso=(d,t)=>{try{return new Date(madridMs(d,t)).toISOString()}catch{return ''}};
 for(const it of q){const ids=it.body.id?[it.body.id]:(it.body.items||[]).map(i=>i.id),c=it.body.changes||{};
  for(const id of ids){const r=by.get(id);if(!r)continue;r._pending=true;
   if(c.status==='present'){r.present=true;r.noShow=false;}else if(c.status==='absent'){r.noShow=true;r.present=false;r.checkIn='';r.checkOut='';}else if(c.status==='contacted'){r.contacted=true;r.present=false;}else if(c.status==='pending'){r.contacted=false;r.present=false;}
   if(c.absent===false)r.noShow=false;
   if(c.realIn!=null)r.checkIn=c.realIn?iso(r.date,c.realIn):'';
   if(c.realOut!=null){if(!c.realOut)r.checkOut='';else{let o=iso(r.date,c.realOut);if(r.checkIn&&o&&o<r.checkIn)o=new Date(Date.parse(o)+864e5).toISOString();r.checkOut=o;}}
   for(const k of ['dietCount','coordNotes','actualPause','rating','start','end'])if(c[k]!=null)r[k]=c[k];}}
 return rows.map(r=>by.get(r.id)||r);}
function obxPaint(){let el=document.getElementById('obx-pill');const n=obxRead().length,fl=obxFailedRead();
 if(!n&&!fl.length){if(el)el.remove();return;}
 if(!el){el=document.createElement('div');el.id='obx-pill';document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target.closest('[data-obx-ok]')){obxFailedWrite([]);obxPaint();return;}if(e.target.closest('[data-obx-retry]'))obxFlush();});}
 el.className=fl.length?'bad':'';
 el.innerHTML=fl.length?'<b>⚠️ No se han podido guardar '+fl.length+' cambio'+(fl.length>1?'s':'')+'</b><small>'+esc(fl.slice(-3).map(x=>x.label+': '+x.error).join(' · '))+'</small><button type="button" data-obx-ok>Entendido</button>'
  :'<b>⏳ '+n+' cambio'+(n>1?'s':'')+' pendiente'+(n>1?'s':'')+' de enviar</b><small>'+(navigator.onLine===false?'Sin conexión: se enviarán solos al volver la cobertura. No cierres sesión.':'Enviando…')+'</small><button type="button" data-obx-retry>Reintentar</button>';}
window.addEventListener('online',()=>obxSoon(500));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)obxSoon(800);});
setInterval(()=>{if(obxRead().length)obxFlush();},15000);
window.addEventListener('beforeunload',e=>{if(obxRead().length&&navigator.onLine!==false)obxFlush();});
const coordRoster=()=>obxPatch(state.coordinatorRoster||[]);
window.NovaOutbox={send:safeSend,flush:obxFlush,pending:()=>obxRead().length};
const coordWorkerName=id=>(state.coordinatorWorkers||[]).find(w=>w.id===id)?.name||'Personal';
const coordWorkerPhone=id=>(state.coordinatorWorkers||[]).find(w=>w.id===id)?.phone||'';
const normalCoordIds=()=>new Set(state.normalCoordinationServiceIds||[]);
const isNormalCoordinator=()=>normalCoordIds().size>0;
/* v179 · «Coordinación» solo sale si tienes alguna coordinación o día de Crew Head pendiente (hoy o más adelante). */
function hasCoordination(){try{if(coordEntries().length)return true;}catch(e){}const t=today();return crewDayList().some(d=>d.date>=t);}
const isCrewHeadDay=(serviceId,date)=>crewDayList().some(d=>d.serviceId===serviceId&&d.date===date);
/* v85 · Crew Control solo abre servicios activos (hoy, o la noche de ayer si el turno sigue). */
const crewDayActive=(serviceId,date)=>{const md=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms)),t=md(Date.now()),y=md(Date.now()-864e5);if(date>=t)return true;if(date!==y)return false;const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':').map(Number);return (state.coordinatorBlocks||[]).some(b=>b.serviceId===serviceId&&b.date===date&&b.end&&b.start&&b.end<=b.start&&h*60+m<=Math.min(1439,Number(b.end.slice(0,2))*60+Number(b.end.slice(3,5))+240));};
const crewSoon=date=>'<span class="cc-soon">Servicio terminado · Crew Control cerrado</span>';
const crewControlUrl=(serviceId,date)=>'/crew-control/?service='+encodeURIComponent(serviceId)+'&date='+encodeURIComponent(date);
function coordEntries(){
 const map=new Map(),t=today(),blocks=state.coordinatorBlocks||[];
 const add=(serviceId,date,blockId)=>{const k=serviceId+'|'+date+'|'+(blockId||'-');if(!map.has(k))map.set(k,{key:k,serviceId,date,blockId,rows:[]});return map.get(k);};
 for(const a of coordRoster()){if(!coordDayOk(a.serviceId,a.blockId,a.date))continue;if(a.crew||isCrewHeadDay(a.serviceId,a.date)||a.closed||['completed','cancelled'].includes(service(a.serviceId).status))continue;add(a.serviceId,a.date,a.blockId).rows.push(a);}
 /* Un bloque es una jornada: aunque algún turno acabe de madrugada al día siguiente, sale una sola vez (su fecha). */
 for(const b of blocks){if(b.lead||['completed','cancelled'].includes(service(b.serviceId).status))continue;const d=b.date;if(!coordDayOk(b.serviceId,b.id,d))continue;if(d&&d>=t&&!isCrewHeadDay(b.serviceId,d)&&!(state.coordinatorRoster||[]).some(a=>a.blockId===b.id&&a.date===d&&a.closed))add(b.serviceId,d,b.id);}
 const nowMs=Date.now();for(const [k,e] of map){const rs=e.rows.length?e.rows:(state.coordinatorRoster||[]).filter(a=>e.blockId&&a.blockId===e.blockId&&a.date===e.date);if(rs.length?rs.every(r=>endMs(r)<nowMs&&(!r.checkIn||r.checkOut||endMs(r)+4*3600000<nowMs)):e.date<t)map.delete(k);}
 return [...map.values()].sort((a,b)=>{const ga=a.date===t?0:a.date>t?1:2,gb=b.date===t?0:b.date>t?1:2;const ba=blocks.find(x=>x.id===a.blockId),bb=blocks.find(x=>x.id===b.blockId);return ga-gb||(ga===2?b.date.localeCompare(a.date):a.date.localeCompare(b.date))||String(ba?.start||'').localeCompare(String(bb?.start||''));});
}
function coordRole(e){
 const b=(state.coordinatorBlocks||[]).find(x=>x.id===e.blockId);
 if(b){const rs=e.rows.length?e.rows:(state.coordinatorRoster||[]).filter(a=>a.blockId===b.id),hs=[...new Set(rs.map(a=>a.start+'–'+a.end))];return (b.serviceType||'Turno')+(hs.length===1?' · '+hs[0]:hs.length>1?' · '+hs.length+' horarios':'');}
 const r=e.rows[0];return r?(r.serviceType||'Turno')+' · '+r.start+'–'+r.end:'Coordinación';
}
const hmOf=iso=>iso?new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso)):'';
const hmNow=()=>hmOf(new Date().toISOString());
/* Coordinación tipo Crew Control (sin equipos): estados, selección por turno, ficha y edición masiva. */
let coordSel=new Set();
const CI=(()=>{const w=p=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';return{
 check:w('<path d="M20 6 9 17l-5-5"/>'),x:w('<path d="M18 6 6 18M6 6l12 12"/>'),close:w('<path d="M18 6 6 18M6 6l12 12"/>'),
 phone:w('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
 gear:w('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
 qr:w('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>')};})();
const COORD_STATUS=[['pending','NO CONTACTADO'],['contacted','CONTACTADO'],['present','PRESENTE'],['absent','NO PRESENTADO']];
const coordStatus=a=>a.noShow?'absent':(a.checkIn||a.present)?'present':a.contacted?'contacted':'pending';
/* v238 · «Presente» marcado a mano cuenta como presente (antes solo contaba quien tenía entrada) */
const coordState=a=>a.noShow?'absent':a.checkOut?'done':(a.checkIn||a.present)?'present':a.contacted?'contacted':'pending';
const coordShiftKey=a=>(a.serviceType||'Servicio')+' · '+a.start+'–'+a.end;
function coordDayClosed(e){const s=service(e.serviceId);return ['completed','cancelled'].includes(s.status)||(state.crewDayClosures||[]).some(c=>c.serviceId===e.serviceId&&c.date===e.date)}
function coordinationPage(){
 const entries=coordEntries();
 if(coordKey&&!entries.some(e=>e.key===coordKey))coordKey='';
 const t=today();
 if(!coordKey){
  coordSel.clear();
  const closedCrew=d=>(state.crewDayClosures||[]).some(c=>c.serviceId===d.serviceId&&c.date===d.date);
  const crewDays=crewDayList().filter(d=>d.date>=today()&&!closedCrew(d)&&!['completed','cancelled'].includes(service(d.serviceId).status)),crewDates=[...new Set(crewDays.map(d=>d.date))];
  const crew=crewDates.map(date=>({key:'crew|'+date,date,crew:true,services:crewDays.filter(d=>d.date===date).map(d=>d.serviceId),serviceId:crewDays.find(d=>d.date===date).serviceId,rows:(state.coordinatorRoster||[]).filter(a=>a.date===date&&crewDays.some(d=>d.date===date&&d.serviceId===a.serviceId))}));
  const listE=[...entries,...crew].sort((a,b)=>a.date.localeCompare(b.date));
  $('#employee-content').innerHTML='<div class="section-title"><h2>Coordinación</h2><p class="muted">Todos los servicios que coordinas. Si eres Crew Head, se abre Crew Control.</p></div>'+
  (listE.length?'<div class="coord-list">'+listE.map(e=>{if(e.crew&&e.services.length>1){const d=new Date(e.date+'T12:00:00');return '<div class="coord-card crew multi '+(e.date===t?'today':'')+'"><div class="date-tile '+(e.date===t?'today':'')+'"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('es-ES',{month:'short'})+'</small></div><div class="coord-card-main"><strong>'+(e.date===t?'Hoy':human(e.date))+' · Crew Head</strong><span class="coord-role crew">'+e.services.length+' servicios · elige cuál abrir en Crew Control</span><div class="crew-svc-list">'+e.services.map(sid=>crewDayActive(sid,e.date)?'<a href="'+esc(crewControlUrl(sid,e.date))+'">'+esc(service(sid).name||'Servicio')+' ›</a>':'<span class="cc-soon">'+esc(service(sid).name||'Servicio')+' · servicio terminado</span>').join('')+'</div></div></div>'}if(e.crew){const s=service(e.serviceId),d=new Date(e.date+'T12:00:00');const act=crewDayActive(e.serviceId,e.date);return '<'+(act?'a':'div')+' class="coord-card crew '+(e.date===t?'today':'')+(act?'':' inactive')+'" '+(act?'href="'+esc(crewControlUrl(e.serviceId,e.date))+'"':'aria-disabled="true"')+'><div class="date-tile '+(e.date===t?'today':'')+'"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('es-ES',{month:'short'})+'</small></div><div class="coord-card-main"><strong>'+esc(s.name||'Servicio')+'</strong><small>'+esc((e.date===t?'Hoy':human(e.date))+' · '+(s.venue||''))+'</small><span class="coord-role crew">'+(act?'Crew Head · abre Crew Control':'Crew Head · servicio terminado')+'</span></div><div class="coord-card-count"><b>'+e.rows.filter(a=>a.checkIn||a.present).length+'/'+e.rows.length+'</b><small>presentes</small></div><span class="coord-go">'+(act?'›':'')+'</span></'+(act?'a':'div')+'>'}const s=service(e.serviceId),present=e.rows.filter(a=>a.checkIn||a.present).length,d=new Date(e.date+'T12:00:00');
   return '<button class="coord-card '+(e.date===t?'today':e.date<t?'past':'')+'" data-action="coord-enter" data-id="'+esc(e.key)+'"><div class="date-tile '+(e.date===t?'today':'')+'"><strong>'+d.getDate()+'</strong><small>'+d.toLocaleDateString('es-ES',{month:'short'})+'</small></div><div class="coord-card-main"><strong>'+esc(s.name||'Servicio')+'</strong><small>'+esc((e.date===t?'Hoy':human(e.date))+' · '+(s.venue||''))+'</small><span class="coord-role">'+esc(coordRole(e))+'</span></div><div class="coord-card-count"><b>'+present+'/'+e.rows.length+'</b><small>presentes</small><i class="cc-prog"><u style="width:'+(e.rows.length?Math.round(present*100/e.rows.length):0)+'%"></u></i></div><span class="coord-go">›</span></button>';}).join('')+'</div>':'<div class="panel empty">No coordinas ningún turno ahora mismo.</div>');
  return;
 }
 const e=entries.find(x=>x.key===coordKey),s=service(e.serviceId),closed=coordDayClosed(e);
 for(const id of [...coordSel])if(!e.rows.some(a=>a.id===id))coordSel.delete(id);
 const counts={all:e.rows.length};for(const k of ['pending','contacted','present','done','absent'])counts[k]=e.rows.filter(a=>k==='present'?(a.checkIn||a.present)&&!a.noShow:coordState(a)===k).length;
 const q=coordSearch.toLocaleLowerCase();
 const visible=e.rows.filter(a=>(coordFilter==='all'||(coordFilter==='present'?(a.checkIn||a.present)&&!a.noShow:coordState(a)===coordFilter))&&(!q||[coordWorkerName(a.workerId),a.role,a.serviceType].join(' ').toLocaleLowerCase().includes(q)));
 /* v118 · puestos sin cubrir: categoría y horario, sin nombre ni teléfono */
 const vac=(state.coordinatorVacancies||[]).filter(v=>(v.serviceId===e.serviceId||(e.services||[]).includes(v.serviceId))&&v.date<=e.date&&(v.endDate||v.date)>=e.date&&(!e.blockId||v.blockId===e.blockId));
 const groups=[...new Set([...e.rows.map(coordShiftKey),...vac.map(coordShiftKey)])].sort((x,y)=>x.split(' · ')[1].localeCompare(y.split(' · ')[1]));
 const tile=(k,l)=>'<button class="cc-tile '+k+(coordFilter===k?' selected':'')+'" data-action="coord-filter" data-id="'+k+'"><b>'+counts[k]+(k==='present'?'<small>/'+counts.all+'</small>':'')+'</b><span>'+l+'</span></button>';
 const pauseTxt=a=>a.actualPause&&a.actualPause!=='00:00'?a.actualPause.replace(/^0?(\d+):(\d\d)$/,(m,h,mm)=>(+h?h+' h ':'')+(+mm?mm+' min':'')).trim():a.actualPause==='00:00'?'Sin pausa':Number(a.pause||0)?Math.round(Number(a.pause)*60)+' min':'Sin pausa';
 const rateOf=a=>{const v=[a.ratingUniformidad,a.ratingActitud,a.ratingPuntualidad].map(Number).filter(n=>n>0);const n=v.length?v.reduce((x,y)=>x+y,0)/v.length:Number(a.rating||0);return n?(Math.round(n*10)/10).toString().replace('.',','):''};
 const row=a=>{const st=coordStatus(a),ph=coordWorkerPhone(a.workerId),sel=coordSel.has(a.id),r=rateOf(a),diets=Number(a.dietCount||0);
  const lk=closed||a.certified;
  return '<div class="cc-row2 cc-r3 st-'+st+(a.checkOut?' st-done':'')+(a.certified?' cc-certified':'')+(sel?' selected':'')+'" data-coord-row="'+esc(a.id)+'" aria-selected="'+(sel?'true':'false')+'"'+(a.certified?' title="Línea realizada: bloqueada"':'')+'>'+
  '<select class="cc-status st-'+st+'" data-coord-status="'+esc(a.id)+'" '+(lk?'disabled':'')+' aria-label="Estado">'+COORD_STATUS.map(([k,l])=>'<option value="'+k+'" '+(st===k?'selected':'')+'>'+l+'</option>').join('')+'</select>'+
  '<div class="cc-seg" role="group" aria-label="Estado">'+[['pending','Pendiente'],['contacted','Contactado'],['present','Presente'],['absent','No viene']].map(([k,l])=>'<button type="button" class="st-'+k+(st===k?' on':'')+'" data-coord-set="'+esc(a.id)+'" data-v="'+k+'" '+(lk?'disabled':'')+' aria-pressed="'+(st===k)+'">'+l+'</button>').join('')+'</div>'+
  '<button class="cc-name" data-action="coord-edit" data-id="'+esc(a.id)+'"><i class="cc-av st-'+st+'">'+esc(coordWorkerName(a.workerId).split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase())+'</i><span class="cc-nm"><strong>'+esc(coordWorkerName(a.workerId))+'</strong><small>'+(a.certified?'<span class="cc-cert">Realizado</span> ':'')+esc(a.role||'')+'</small><em class="cc-stl st-'+st+'">'+esc(((COORD_STATUS.find(x=>x[0]===st)||[])[1]||'').toLowerCase())+(a.checkOut?' · con salida':'')+'</em>'+(a.lateCheckOut?'<em class="cc-late-out">salida fichada tarde</em>':'')+'</span></button>'+
  '<span class="cc-cell cc-phone">'+(ph?'<a href="tel:'+esc(ph.replace(/[^+\d]/g,''))+'">'+CI.phone+'<span>'+esc(ph)+'</span></a>':'<em>Sin teléfono</em>')+'</span>'+
  '<span class="cc-cell cc-sched"><small>Horario</small><b>'+esc(a.start+'–'+a.end)+'</b></span>'+
  '<span class="cc-cell"><small>Pausa</small><b>'+esc(pauseTxt(a))+'</b></span>'+
  '<span class="cc-cell"><small>Dietas</small><b>'+diets+'</b></span>'+
  '<span class="cc-cell cc-rate"><small>Valoración</small><b>'+(r?'★ '+r:'—')+'</b></span>'+
  '</div>'};
 const vacRow=v=>'<div class="cc-row2 cc-r3 cc-vacant"><div class="cc-vac-main"><span class="cc-vac-tag">'+(v.reserve?'Reserva':'Sin cubrir')+'</span><b>'+esc(v.role||'Puesto')+'</b><small>'+esc(v.start+'–'+v.end)+'</small></div></div>';
 const groupHtml=g=>{const rs=visible.filter(a=>coordShiftKey(a)===g).sort((a,b)=>coordWorkerName(a.workerId).localeCompare(coordWorkerName(b.workerId))),vs=(coordFilter==='all'&&!q)?vac.filter(v=>coordShiftKey(v)===g):[];if(!rs.length&&!vs.length)return '';
  const all=e.rows.filter(a=>coordShiftKey(a)===g),pres=all.filter(a=>(a.checkIn||a.present)&&!a.noShow).length,allSel=rs.every(a=>coordSel.has(a.id));
  return '<section class="cc-group"><header>'+(closed?'':'<button class="cc-groupsel'+(allSel?' on':'')+'" data-coord-group="'+esc(g)+'" title="Seleccionar todo el turno" aria-label="Seleccionar todo el turno">'+CI.check+'</button>')+'<strong>'+esc(g)+'</strong><span class="cc-group-count">'+pres+'/'+all.length+' presentes</span></header>'+
  '<div class="cc-colhead"><span>Estado</span><span>Trabajador</span><span>Teléfono</span><span>Horario</span><span>Pausa</span><span>Dietas</span><span>Valoración</span></div>'+rs.map(row).join('')+vs.map(vacRow).join('')+'</section>'};
 $('#employee-content').innerHTML='<div class="cc-lite">'+
 '<div class="cc-top"><button class="back-link back-ic" data-action="coord-back" aria-label="Volver a coordinación" title="Volver"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg></button><div class="cc-title"><div><h2>'+esc(s.name||'Servicio')+'</h2><p class="muted">'+esc((e.date===t?'Hoy':human(e.date))+' · '+(s.venue||'')+' · '+coordRole(e))+'</p>'+(s.venueContactName||s.venueContactPhone?'<p class="cc-venue"><span>Contacto recinto</span> <b>'+esc(s.venueContactName||'')+'</b>'+(s.venueContactPhone?' <a href="tel:'+esc(s.venueContactPhone.replace(/[^+\d]/g,''))+'">'+CI.phone+esc(s.venueContactPhone)+'</a>':'')+'</p>':'')+'</div><div class="cc-actions">'+(closed?'<span class="badge done">Día cerrado</span>':'<button class="btn primary cc-scan" data-action="scan-qr" data-id="'+esc(e.serviceId)+'" title="Escanear QR" aria-label="Escanear QR">'+CI.qr+'</button>')+btn('incident-report','Incidencia',e.serviceId)+(closed?'':btn('coord-close-day','Cerrar día',e.key,'secondary cc-close'))+'</div></div></div>'+
 '<div class="cc-tiles">'+tile('present','Presentes')+tile('contacted','Contactados')+tile('pending','No contactados')+tile('absent','No presentados')+tile('done','Con salida')+tile('all','Todos')+'</div>'+
 '<label class="coord-search"><input type="search" id="coord-search" placeholder="Buscar persona o categoría…" value="'+esc(coordSearch)+'"></label>'+
 (visible.length||vac.length?groups.map(groupHtml).join(''):'<div class="empty">Sin personal para este filtro.</div>')+
 (coordSel.size&&!closed?'<div class="cc-bulkbar"><b>'+coordSel.size+' seleccionado'+(coordSel.size>1?'s':'')+'</b><div class="cc-bulk-actions">'+
  '<button data-action="coord-bulk-status" data-id="present" class="cc-ib present" title="Presente" aria-label="Presente">'+CI.check+'</button><button data-action="coord-bulk-status" data-id="contacted" class="cc-ib contacted" title="Contactado" aria-label="Contactado">'+CI.phone+'</button><button data-action="coord-bulk-status" data-id="absent" class="cc-ib absent" title="No presentado" aria-label="No presentado">'+CI.x+'</button><button data-action="coord-bulk-edit" class="cc-ib dark" title="Edición masiva" aria-label="Edición masiva">'+CI.gear+'</button><button data-action="coord-bulk-clear" class="cc-ib ghost" title="Quitar selección" aria-label="Quitar selección">'+CI.close+'</button></div></div>':'')+
 '</div>';
 document.querySelectorAll('[data-coord-status]').forEach(el=>el.onchange=()=>coordSetStatus([el.dataset.coordStatus],el.value));
 document.querySelectorAll('[data-coord-set]').forEach(el=>el.onclick=ev=>{ev.stopPropagation();if(el.classList.contains('on'))return;try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}el.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));coordSetStatus([el.dataset.coordSet],el.dataset.v)});
 if(!closed){document.querySelectorAll('[data-coord-row]').forEach(el=>el.onclick=ev=>{if(ev.target.closest('a,button,select,input,label,textarea'))return;const id=el.dataset.coordRow;if(el.classList.contains('cc-certified')){notice('Línea realizada: no se puede modificar.');return;}coordSel.has(id)?coordSel.delete(id):coordSel.add(id);coordinationPage()});
 document.querySelectorAll('[data-coord-group]').forEach(el=>el.onclick=()=>{const ids=visible.filter(a=>coordShiftKey(a)===el.dataset.coordGroup&&!a.certified).map(a=>a.id),on=ids.every(id=>coordSel.has(id));ids.forEach(id=>on?coordSel.delete(id):coordSel.add(id));coordinationPage()});}
}
function coordCloseModal(k){
 const e=coordEntries().find(x=>x.key===k);if(!e)return;
 const open=e.rows.filter(a=>a.checkIn&&!a.checkOut&&!a.noShow),pending=e.rows.filter(a=>!a.checkIn&&!a.present&&!a.noShow);
 /* v181 · no se puede cerrar sin valorar a quien ha venido */
 const unrated=e.rows.filter(a=>(a.checkIn||a.present===true)&&!a.noShow&&!(['ratingUniformidad','ratingPuntualidad','ratingActitud'].every(k=>Number(a[k])>0)||Number(a.rating)>0));
 modal('Cerrar el día','<div class="ccm"><p><b>'+esc(service(e.serviceId).name||'Servicio')+'</b> · '+esc(human(e.date))+'</p>'+
 '<div class="cc-close-sum"><div><b>'+e.rows.filter(a=>(a.checkIn||a.present)&&!a.noShow).length+'</b><small>presentes</small></div><div><b>'+e.rows.filter(a=>a.noShow).length+'</b><small>no presentados</small></div><div><b>'+pending.length+'</b><small>sin marcar</small></div></div>'+
 (()=>{const nf=e.rows.filter(a=>a.present&&!a.checkIn&&!a.noShow);return nf.length?'<p class="muted small">'+nf.length+' presente'+(nf.length===1?'':'s')+' marcado'+(nf.length===1?'':'s')+' a mano, sin fichaje con QR: cuentan como presentes pero no como fichados.</p>':'';})()+
 (open.length?'<div class="notice">'+open.length+' persona(s) siguen sin hora de fin: '+esc(open.map(a=>coordWorkerName(a.workerId)).join(', '))+'. Regístrala antes de cerrar.</div>':'')+(unrated.length?'<div class="notice">Falta valorar a '+unrated.length+' persona(s): '+esc(unrated.map(a=>coordWorkerName(a.workerId)).join(', '))+'.</div>':'')+(open.length||unrated.length?'':'<p class="muted">Una vez cerrado ya no se puede modificar.</p>')+
 '<div class="ccm-actions"><span></span><div><button type="button" class="ccm-link" data-action="modal-close-x">Cancelar</button>'+(open.length||unrated.length?'':'<button class="primary" data-action="coord-close-confirm" data-id="'+esc(k)+'">Cerrar día</button>')+'</div></div></div>');
}
async function coordSend(ids,changes,msg){
 const all=ids.map(id=>coordRoster().find(x=>x.id===id)).filter(Boolean),rows=all.filter(a=>!a.certified);
 if(all.length&&!rows.length){notice('Línea realizada: no se puede modificar.');return;}if(!rows.length)return;
 try{
  const r=rows.length===1?await safeSend('coord-update',{id:rows[0].id,revision:rows[0].revision,changes},msg):await safeSend('coord-bulk',{items:rows.map(a=>({id:a.id,revision:a.revision})),changes},msg);
  if(r.queued){render();notice('Sin cobertura: guardado en el móvil. Se enviará solo al volver la conexión.');return;}
  await load();notice(msg||'Cambios guardados');
 }catch(err){error(err);await load().catch(()=>{});}
}
function coordSetStatus(ids,status){const l=COORD_STATUS.find(x=>x[0]===status)?.[1]||status;return coordSend(ids,{status},(ids.length>1?ids.length+' trabajadores · ':coordWorkerName(coordRoster().find(a=>a.id===ids[0])?.workerId)+' · ')+l.toLowerCase())}
function coordQuick(id,ev){return ev==='in'?coordSetStatus([id],'present'):coordSend([id],{realOut:hmNow()},'Fin registrado')}
const STAR_KEYS=[['ratingUniformidad','Uniformidad'],['ratingActitud','Actitud'],['ratingPuntualidad','Puntualidad']];
function starRow(k,l,v){return '<div class="cc-rate"><strong>'+l+'</strong><div class="cc-starbar" data-star="'+k+'">'+[1,2,3,4,5].map(n=>'<button type="button" data-v="'+n+'" class="'+(n<=v?'on':'')+'" aria-label="'+n+'">★</button>').join('')+'</div></div>'}
function bindStars(root,draft,orig={}){const sync=()=>{const box=root.querySelector('.ccm-reason');if(box)box.hidden=!lowStars(draft,orig).length;};root.querySelectorAll('.cc-starbar').forEach(bar=>bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=bar.dataset.star,v=Number(b.dataset.v);draft[k]=draft[k]===v?0:v;bar.querySelectorAll('button').forEach(x=>x.classList.toggle('on',Number(x.dataset.v)<=draft[k]));sync();}));sync();}
/* v153 · menos de 3 estrellas en un apartado: motivo obligatorio (solo lo ve Gestoría). */
const lowStars=(draft,orig={})=>STAR_KEYS.filter(([k])=>Number(draft[k])>0&&Number(draft[k])<3&&Number(draft[k])!==Number(orig[k]||0)).map(([,l])=>l);
const reasonBox='<div class="ccm-full ccm-reason" hidden><label class="ccm-label">Motivo de la valoración baja <b>(obligatorio)</b></label><textarea name="ratingReason" maxlength="500" placeholder="¿Por qué le pones menos de 3 estrellas? Es confidencial: el trabajador no lo verá."></textarea></div>';
function needReason(f,draft,orig){const low=lowStars(draft,orig);if(!low.length)return '';const why=String(f.elements.ratingReason?.value||'').trim();if(why.length<4){notice('Has puesto menos de 3 estrellas en '+low.join(', ').toLowerCase()+': escribe el motivo.',true);f.elements.ratingReason?.focus();return null;}return why;}
function coordEditModal(id){
 const a=coordRoster().find(x=>x.id===id);if(!a)return;
 const e=coordEntries().find(x=>x.serviceId===a.serviceId&&x.date===a.date),closed=(e?coordDayClosed(e):false)||Boolean(a.certified);
 const name=coordWorkerName(a.workerId),draft={};STAR_KEYS.forEach(([k])=>draft[k]=Number(a[k]||0));
 const pauseLbl=Number(a.pause||0)?(Number(a.pause)*60)+' min':'SIN PAUSA';
 modal(name,'<div class="ccm"><p class="ccm-sub">'+esc((a.role||'')+' · '+(a.serviceType||'')+' · '+human(a.date))+'</p>'+
  '<form id="coord-edit-form" class="ccm-grid">'+
  '<div class="ccm-full ccm-planned"><span><strong>Horario previsto:</strong> <span id="ccm-planned-text">'+esc(a.start+' – '+a.end)+'</span> · Pausa '+esc(pauseLbl)+' · '+Number(a.dietCount||0)+' dietas</span>'+(closed?'':'<button type="button" class="ccm-link" id="ccm-edit-planned">Cambiar horario</button>')+
   '<div class="ccm-planned-edit" hidden><label>Inicio<input type="time" name="start" value="'+esc(a.start)+'"></label><label>Fin<input type="time" name="end" value="'+esc(a.end)+'"></label></div></div>'+
  '<div class="ccm-status"><label>Estado<select name="status" '+(closed?'disabled':'')+'>'+COORD_STATUS.map(([k,l])=>'<option value="'+k+'" '+(coordStatus(a)===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'+
  '<input type="hidden" name="realIn" value="'+esc(hmOf(a.checkIn))+'"><input type="hidden" name="realOut" value="'+esc(hmOf(a.checkOut))+'">'+
  '<div><label class="ccm-label">Pausa aplicada</label><div class="ccm-now"><input type="time" step="900" name="actualPause" value="'+esc(a.actualPause||(Number(a.pause||0)?String(Math.floor(a.pause)).padStart(2,'0')+':'+String(Math.round((a.pause%1)*60)).padStart(2,'0'):'00:00'))+'"><button type="button" id="ccm-nopause">Sin pausa</button></div></div>'+
  '<div><label class="ccm-label">N.º dietas aplicado</label><select name="dietCount">'+[[0,'0 · Sin dieta'],[1,'1 dieta'],[2,'2 dietas'],[3,'3 dietas']].map(([n,l])=>'<option value="'+n+'" '+(Number(a.dietCount||0)===n?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
  '<div class="ccm-rates">'+STAR_KEYS.map(([k,l])=>starRow(k,l,draft[k])).join('')+'</div>'+reasonBox+
  '<div><label class="ccm-label">Notas</label><textarea name="coordNotes" maxlength="1000" placeholder="Incidencias, valoración, observaciones…">'+esc(a.coordNotes||'')+'</textarea></div>'+
  '<div class="ccm-full ccm-actions"><div><button type="button" class="ccm-link" data-action="coord-worker-incident" data-id="'+esc(a.id)+'">Incidencia</button><button type="button" class="ccm-link" data-action="crew-category" data-id="'+esc(a.id)+'">Cambiar categoría</button><button type="button" class="ccm-link" data-action="coord-history" data-id="'+esc(a.id)+'">Historial</button></div><div><button type="button" class="ccm-link" data-action="modal-close-x">Cancelar</button>'+(closed?'':'<button class="primary" type="submit">Guardar ficha</button>')+'</div></div>'+
  '</form></div>');
 $('#employee-modal').classList.add('ccm-dialog');
 const f=$('#coord-edit-form'),orig={...draft};bindStars(f,draft,orig);
 $('#ccm-nopause').onclick=()=>{f.elements.actualPause.value='00:00'};
 const ep=$('#ccm-edit-planned');if(ep)ep.onclick=()=>{f.querySelector('.ccm-planned-edit').hidden=false;ep.hidden=true;};
 f.elements.status.onchange=()=>{const v=f.elements.status.value;if(v==='present'&&!f.elements.realIn.value)f.elements.realIn.value=hmNow();if(v!=='present'){f.elements.realIn.value='';f.elements.realOut.value='';}};
 f.onsubmit=async ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(f));
  const why=needReason(f,draft,orig);if(why===null)return;
  const changes={dietCount:Number(d.dietCount),coordNotes:d.coordNotes||'',...draft,...(why?{ratingReason:why}:{})};
  if(!f.querySelector('.ccm-planned-edit').hidden){changes.start=d.start;changes.end=d.end;}
  if(d.status==='present'){changes.absent=false;changes.realIn=d.realIn||hmNow();changes.realOut=d.realOut||'';if(d.actualPause)changes.actualPause=d.actualPause;}
  else changes.status=d.status;
  try{const r=await safeSend('coord-update',{id:a.id,revision:a.revision,changes},'Ficha de '+coordWorkerName(a.workerId));$('#employee-modal').close();if(r.queued){render();notice('Sin cobertura: ficha guardada en el móvil. Se enviará sola al volver la conexión.');return;}await load();notice('Ficha guardada');}catch(err){error(err)}};
}
async function coordHistory(id){
 const a=coordRoster().find(x=>x.id===id);if(!a)return;
 modal('Historial · '+coordWorkerName(a.workerId),'<div id="ccm-hist"><p class="muted">Cargando…</p></div><button class="secondary" data-action="coord-edit" data-id="'+esc(id)+'">‹ Volver a la ficha</button>');
 try{const {entries}=await api('assignment-history',{id});const L={'coord-update':'Coordinación','coord-bulk':'Edición masiva','qr-in':'Entrada por QR','qr-out':'Salida por QR','clock-in':'Entrada','clock-out':'Salida',create:'Asignado',update:'Modificado',confirmed:'Confirmado',rejected:'Rechazado','crew-control-shift':'Crew Control · horario','attendance-adjust':'Corrección'};
  $('#ccm-hist').innerHTML=entries.length?'<div class="history-list">'+entries.map(x=>'<div class="history-item"><span class="history-time">'+esc(new Date(x.time).toLocaleString('es-ES',{timeZone:TZ,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))+'</span><span class="history-dot"></span><div><p><b>'+esc(x.name||'Sistema')+'</b> · '+esc(L[x.action]||x.action)+'</p>'+(x.detail?'<small>'+esc(x.detail)+'</small>':'')+'</div></div>').join('')+'</div>':'<p class="muted">Sin cambios registrados.</p>';
 }catch(err){$('#ccm-hist').innerHTML='<p class="muted">'+esc(err.message)+'</p>'}
}
function coordBulkModal(){
 const ids=[...coordSel];if(!ids.length)return;const draft={ratingUniformidad:0,ratingActitud:0,ratingPuntualidad:0};
 const fld=(k,label,input)=>'<div class="ccb-field"><label class="ccb-apply"><input type="checkbox" data-apply="'+k+'"> '+label+'</label>'+input+'</div>';
 modal('Edición masiva · '+ids.length+' trabajador'+(ids.length>1?'es':''),'<form id="coord-bulk-form" class="ccm-grid"><p class="ccm-full muted">Marca solo los campos que quieras cambiar. Se aplica a todos los seleccionados o a ninguno.</p>'+
  fld('planned','Horario previsto','<div class="ccm-now"><input type="time" name="start"><input type="time" name="end"></div>')+
  fld('actualPause','Pausa aplicada','<input type="time" step="900" name="actualPause" value="00:00">')+
  fld('dietCount','N.º dietas','<select name="dietCount"><option value="0">0 · Sin dieta</option><option value="1">1 dieta</option><option value="2">2 dietas</option><option value="3">3 dietas</option></select>')+
  fld('rating','Valoración','<div class="ccm-rates">'+STAR_KEYS.map(([k,l])=>starRow(k,l,0)).join('')+'</div>')+reasonBox+
  '<div class="ccm-full ccm-actions"><span></span><div><button type="button" class="ccm-link" data-action="modal-close-x">Cancelar</button><button class="primary" type="submit">Aplicar a '+ids.length+'</button></div></div></form>');
 $('#employee-modal').classList.add('ccm-dialog');
 const f=$('#coord-bulk-form');bindStars(f,draft);
 const tick=k=>{const c=f.querySelector('[data-apply="'+k+'"]');if(c)c.checked=true};
 f.querySelectorAll('input,select').forEach(el=>{if(el.dataset.apply)return;el.addEventListener('input',()=>{const k=el.name==='start'||el.name==='end'?'planned':el.name;tick(k)})});
 f.querySelectorAll('.cc-starbar button').forEach(b=>b.addEventListener('click',()=>tick('rating')));
 f.onsubmit=async ev=>{ev.preventDefault();const on=k=>f.querySelector('[data-apply="'+k+'"]').checked,changes={};
  if(on('planned')){if(!f.elements.start.value||!f.elements.end.value)return notice('Indica inicio y fin del horario previsto',true);changes.start=f.elements.start.value;changes.end=f.elements.end.value;}
  if(on('actualPause'))changes.actualPause=f.elements.actualPause.value||'00:00';
  if(on('dietCount'))changes.dietCount=Number(f.elements.dietCount.value);
  if(on('rating')){const why=needReason(f,draft,{});if(why===null)return;Object.assign(changes,draft,why?{ratingReason:why}:{});}
  if(!Object.keys(changes).length)return notice('Marca al menos un campo',true);
  $('#employee-modal').close();await coordSend(ids,changes,'Edición masiva aplicada a '+ids.length);coordSel.clear();coordinationPage();};
}
async function redeemToken(token,serviceId){
 const scannedAt=nowServer();
 try{return await api('qr-redeem',{token,scannedAt,opId:obxNewId()});}
 catch(e){
  if(obxNet(e)){const geo=geoCache&&Date.now()-geoCache.at<600000?{latitude:geoCache.latitude,longitude:geoCache.longitude}:{};await safeSend('qr-redeem',{token,scannedAt,...geo},'Fichaje con QR');return {queued:true,time:new Date(scannedAt).toISOString()};}
  if(!/ubicaci/i.test(e.message))throw e;
  if(!geoCache||Date.now()-geoCache.at>60000){
   if(!navigator.geolocation)throw new Error('Este recinto exige ubicación y el navegador no la admite.');
   const pos=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:12000,maximumAge:30000})).catch(err=>{throw new Error(err.code===1?'Permite la ubicación para validar fichajes en este recinto.':'No se ha podido obtener tu ubicación.')});
   geoCache={latitude:pos.coords.latitude,longitude:pos.coords.longitude,at:Date.now()};
  }
  try{return await api('qr-redeem',{token,scannedAt,latitude:geoCache.latitude,longitude:geoCache.longitude,opId:obxNewId()});}catch(e2){if(!obxNet(e2))throw e2;await safeSend('qr-redeem',{token,scannedAt,latitude:geoCache.latitude,longitude:geoCache.longitude},'Fichaje con QR');return {queued:true,time:new Date(scannedAt).toISOString()};}
 }
}
let scanReload=null;
function scanQr(serviceId){
 const s=service(serviceId);
 window.NovaQrScanner.open({title:'Escanear QR',subtitle:(s.name||'')+' · el fichaje se registra al instante',onToken:async token=>{
  const r=await redeemToken(token,serviceId);
  if(r.queued){const t=hmOf(r.time);return {label:'Sin cobertura · fichaje guardado '+t,short:'guardado '+t,card:'<div class="qrc qrc-q"><div class="qrc-head"><span class="qrc-ok">⏳</span><div><small>FICHAJE GUARDADO EN EL MÓVIL</small><strong>Se enviará solo al volver la cobertura</strong></div><b class="qrc-time">'+esc(t)+'</b></div><p style="margin:8px 0 0;font-size:13px">Cuenta con la hora del escaneo. Puedes seguir escaneando.</p></div>'};}
  const name=coordWorkerName(r.workerId),time=hmOf(r.time);
  clearTimeout(scanReload);scanReload=setTimeout(()=>load(),600);
  return {label:name+' · '+(r.action==='in'?'Entrada':'Salida')+' '+time,short:name.split(' ')[0]+' '+(r.action==='in'?'entrada':'salida'),card:qrCardHtml(r,name,time)};
 }});
}
function redeemQr(serviceId){return scanQr(serviceId)}
function qrCardHtml(r,name,time){const i=r.info||{},row=(k,v)=>v?'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>':'';
 return '<div class="qrc"><div class="qrc-head"><span class="qrc-ok">✓</span><div><small>'+(r.action==='in'?'ENTRADA REGISTRADA · PRESENTE':'SALIDA REGISTRADA')+'</small><strong>'+esc(i.name||name)+'</strong></div><b class="qrc-time">'+esc(time)+'</b></div><div class="qrc-grid">'+row('Categoría',i.role)+row('Tipo de servicio',i.serviceType)+row('Equipo',i.team)+row('Horario',i.start&&i.end?i.start+'–'+i.end:'')+row('Servicio',i.serviceName)+row('Teléfono',i.phone)+'</div></div>';}

/* Control horario como página e integración con el calendario del móvil (.ics). */
let clockMonth='';
function clockPage(){
 const as=myAssignments().filter(a=>a.status!=='rejected');
 const now=Date.now(),todayShifts=as.filter(a=>canClock(a)).sort((a,b)=>startMs(a)-startMs(b));
 const months=[...new Set([today().slice(0,7),...as.filter(a=>a.checkIn).map(a=>a.date.slice(0,7))])].sort().reverse();
 if(!clockMonth||!months.includes(clockMonth))clockMonth=months[0];
 const hm=iso=>iso?new Date(iso).toLocaleTimeString('es-ES',{timeZone:TZ,hour:'2-digit',minute:'2-digit'}):'—';
 const worked=a=>a.checkIn&&a.checkOut?Math.max(0,(Date.parse(a.checkOut)-Date.parse(a.checkIn))/3600000):0;
 const history=as.filter(a=>a.date.startsWith(clockMonth)&&(a.checkIn||endMs(a)<now)).sort((a,b)=>startMs(b)-startMs(a));
 const total=history.reduce((n,a)=>n+worked(a),0),days=new Set(history.filter(a=>a.checkIn).map(a=>a.date)).size,missing=history.filter(a=>!a.checkIn).length;
 const open=as.find(a=>a.checkIn&&!a.checkOut);
 $('#employee-content').innerHTML='<div class="section-title"><h2>Control horario</h2><p class="muted">Ficha tus turnos y consulta tu historial de entradas y salidas.</p></div>'+
 '<section class="clock-hero '+(open?'live':'')+'">'+(todayShifts.length?todayShifts.map(a=>{const s=service(a.serviceId);return '<div class="clock-hero-row"><div><span class="eyebrow">'+(a.checkIn?'<span class="pulse"></span>EN CURSO':'TURNO DE '+(a.date===today()?'HOY':human(a.date).toUpperCase()))+'</span><h3>'+esc(s.name||'Servicio')+'</h3><p class="muted">'+esc(a.start+'–'+a.end+' · '+(placeForAssignment(a)?.name||s.venue||'')+' · '+(a.role||''))+'</p><p class="muted">Entrada: <b>'+hm(a.checkIn)+'</b> · Salida: <b>'+hm(a.checkOut)+'</b></p></div>'+btn('open-clock',a.checkIn?'Fichar salida':'Fichar entrada',a.id,'primary clock-big')+'</div>';}).join(''):'<div class="clock-hero-row"><div><span class="eyebrow">SIN TURNOS PARA FICHAR</span><h3>No tienes ningún turno en curso</h3><p class="muted">El botón de fichar se activa desde unas horas antes del inicio de cada turno.</p></div></div>')+'</section>'+
 '<div class="actions-row" style="margin:18px 0 12px"><label class="month-pick">Mes<select class="field" id="clock-month">'+months.map(m=>'<option value="'+m+'" '+(m===clockMonth?'selected':'')+'>'+esc(monthLabel(m))+'</option>').join('')+'</select></label></div>'+
 '<div class="stats"><div class="stat orange"><span class="muted">Horas fichadas</span><strong>'+total.toLocaleString('es-ES',{maximumFractionDigits:1})+' h</strong><small>Entre entrada y salida</small></div><div class="stat"><span class="muted">Días trabajados</span><strong>'+days+'</strong><small>'+esc(monthLabel(clockMonth))+'</small></div><div class="stat"><span class="muted">Turnos sin fichaje</span><strong>'+missing+'</strong><small>Turnos pasados sin entrada</small></div><div class="stat"><span class="muted">Fichaje abierto</span><strong>'+(open?'Sí':'No')+'</strong><small>'+(open?esc(service(open.serviceId).name||''):'Todo cerrado')+'</small></div></div>'+
 box('Historial de fichajes',history.length?'<div style="overflow-x:auto"><table class="pay-table"><thead><tr><th>Fecha</th><th>Servicio</th><th>Turno previsto</th><th>Entrada</th><th>Salida</th><th>Horas</th></tr></thead><tbody>'+history.map(a=>'<tr><td>'+human(a.date)+'</td><td><button class="text-link" data-action="detail" data-id="'+esc(a.id)+'">'+esc(service(a.serviceId).name||'Servicio')+'</button></td><td>'+esc(a.start+'–'+a.end)+'</td><td>'+(a.checkIn?hm(a.checkIn):'<span class="badge pending">Sin fichar</span>')+'</td><td>'+(a.checkOut?hm(a.checkOut):a.checkIn?'<span class="badge live">Abierto</span>':'—')+'</td><td>'+(worked(a)?worked(a).toLocaleString('es-ES',{maximumFractionDigits:2})+' h':'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Sin fichajes en este mes.</div>')+
 '<p class="muted compact">Si ves un error en un fichaje, envíanos un mensaje indicando el día y la hora correctos.</p>';
}
function icsEscape(v){return String(v||'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\r?\n/g,'\\n')}
function icsFor(list){
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const dt=(d,t)=>d.replace(/-/g,'')+'T'+String(t||'00:00').replace(':','')+'00';
 const ev=list.map(a=>{const s=service(a.serviceId),p=placeForAssignment(a);return ['BEGIN:VEVENT','UID:'+a.id+'@nova-crew','DTSTAMP:'+stamp,'DTSTART:'+dt(a.date,a.start),'DTEND:'+dt(a.endDate||a.date,a.end),'SUMMARY:'+icsEscape((s.name||'Servicio')+' · '+(a.role||'')),'LOCATION:'+icsEscape([p?.name||s.venue,p?.address].filter(Boolean).join(', ')),'DESCRIPTION:'+icsEscape([(s.callTime?'Hora de llamada '+s.callTime:''),(a.team?'Equipo '+a.team:''),s.employeeNotes||''].filter(Boolean).join('\n')),'END:VEVENT'].join('\r\n');});
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NOVA Crew//Area de empleado//ES','CALSCALE:GREGORIAN',...ev,'END:VCALENDAR'].join('\r\n');
}
function downloadIcs(list,filename){
 if(!list.length)return notice('No hay servicios para añadir al calendario.');
 const url=URL.createObjectURL(new Blob([icsFor(list)],{type:'text/calendar;charset=utf-8'})),link=document.createElement('a');
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 notice('Calendario descargado: ábrelo para añadirlo a tu móvil.');
}

/* v71 · Baja de un turno confirmado: motivo obligatorio; <48 h o fin de semana, por teléfono a guardia. */
function wdWeekendMonday(a){const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const dow=new Date(today+'T12:00:00Z').getUTCDay();if(dow!==0&&dow!==6)return false;const mon=new Date(Date.parse(today+'T12:00:00Z')+(dow===6?2:1)*86400000).toISOString().slice(0,10);return a.date<=mon;}
function withdrawModal(id){const a=myAssignments().find(x=>x.id===id);if(!a)return;const late=startMs(a)-Date.now()<48*3600000,weekend=!late&&wdWeekendMonday(a);
 const phone=state.onCallPhone||'670 514 308';const head='<p class="muted">'+esc(service(a.serviceId).name||'Servicio')+' · '+human(a.date)+' '+esc(a.start)+'–'+esc(a.end)+'</p>';
 if(late||weekend){modal('Avisa por teléfono',head+'<div class="wd-call"><b>'+(late?'Faltan menos de 48 horas para el turno.':'Hoy es fin de semana y el turno es como tarde el lunes.')+'</b><p>En estos casos no se puede pedir la baja desde la app porque no se vería a tiempo: llama al teléfono de guardia y explica el motivo.</p><a class="primary btn-link" href="tel:'+esc(phone.replace(/\s/g,''))+'">Llamar a guardia · '+esc(phone)+'</a></div>');return;}
 modal('No puedo asistir',head+'<form id="wd-form" style="display:grid;gap:12px"><div class="wd-warn">Tienes que indicar un <b>motivo justificado</b>. Si se considera que no lo es, contará como <b>no presentado</b> y puede afectar a que se cuente contigo en otros servicios.</div><label class="form-label">Motivo<select class="field" name="category" required><option value="">Elige el motivo…</option><option>Enfermedad</option><option>Accidente</option><option>Asunto familiar urgente</option><option>Fuerza mayor</option><option>Otro</option></select></label><label class="form-label">Explícalo<textarea class="field" name="reason" required maxlength="1000" placeholder="Explica qué ha pasado"></textarea></label>'+proofField+'<button class="primary" type="submit">Enviar solicitud de baja</button></form>');
 $('#wd-form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements;if(!f.category.value||!f.reason.value.trim())return error(new Error('Indica el motivo y explícalo.'));const btn=e.target.querySelector('[type=submit]');btn.disabled=true;try{const proofId=await uploadProof(f.proof?.files?.[0],'Justificante · baja de '+(service(a.serviceId).name||'turno')+' '+a.date);await api('assignment-withdraw',{id,category:f.category.value,reason:f.reason.value.trim(),proofId});$('#employee-modal').close();await load();notice('Solicitud enviada. Sigues en el turno hasta que se confirme.')}catch(ex){btn.disabled=false;error(ex)}};}
/* v92 · justificante (foto o PDF) al rechazar o pedir la baja de un turno */
const proofField='<label class="form-label">Justificante (opcional) · foto o PDF<input class="field" type="file" name="proof" accept="image/jpeg,image/png,application/pdf"></label><p class="muted compact">Si tienes un justificante (médico, citación…), adjúntalo: así el rechazo queda justificado.</p>';
async function uploadProof(file,label){if(!file)return '';if(file.size>5*1024*1024)throw new Error('El justificante debe ocupar menos de 5 MB.');const content=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=()=>rej(new Error('No se ha podido leer el archivo.'));fr.readAsDataURL(file);});let name=file.name||'justificante';if(!/\.(pdf|png|jpe?g)$/i.test(name))name+=file.type==='application/pdf'?'.pdf':file.type==='image/png'?'.png':'.jpg';const r=await api('employee-document-upload',{name,content,type:'justification',notes:label});return r.record?.id||'';}
const REASONS=['Enfermedad','Accidente','Asunto familiar urgente','Otro trabajo ya comprometido','Estudios o examen','Transporte','Otro'];
function rejectModal(id){
 const a=myAssignments().find(x=>x.id===id);if(!a)return;
 modal('No puedo hacer este turno','<form id="reject-form" style="display:grid;gap:12px"><p class="muted">'+esc(service(a.serviceId).name||'Servicio')+' · '+human(a.date)+' '+esc(a.start)+'–'+esc(a.end)+'</p><div class="wd-warn">Tienes que indicar el <b>motivo</b>. Si habías marcado que estabas disponible y no lo justificas, contará como <b>servicio rechazado</b> en tu ficha.</div><label class="form-label">Motivo<select class="field" name="category" required><option value="">Elige el motivo…</option>'+REASONS.map(x=>'<option>'+x+'</option>').join('')+'</select></label><label class="form-label">Explícalo<textarea class="field" name="reason" maxlength="1000" required placeholder="Cuéntanos qué ha pasado"></textarea></label>'+proofField+'<button class="primary" type="submit">Rechazar el turno</button></form>');
 $('#reject-form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements,btn=e.target.querySelector('[type=submit]');if(!f.category.value||!f.reason.value.trim())return error(new Error('Indica el motivo y explícalo.'));btn.disabled=true;try{const proofId=await uploadProof(f.proof.files[0],'Justificante · rechazo de '+(service(a.serviceId).name||'turno')+' '+a.date);await api('confirm',{id,revision:a.revision,status:'rejected',category:f.category.value,reason:f.reason.value.trim(),proofId});$('#employee-modal').close();await load();notice('Respuesta enviada')}catch(ex){btn.disabled=false;error(ex)}};
}

let nextCountTimer=null;
function nextServiceCountdown(){
 const root=$('#next-countdown');if(!root)return;
 const date=root.dataset.date,start=root.dataset.start,target=madridMs(date,start);
 if(!Number.isFinite(target)){root.textContent='—';return}
 const delta=Math.max(0,target-Date.now()),seconds=Math.floor(delta/1000);
 const units=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60],labels=['días','horas','min','seg'];
 /* v228 · cuenta atrás en una línea («en 1 d 19 h») */const [dd,hh,mm]=units;root.textContent=delta<=0?'Empieza ahora':'Empieza en '+(dd?dd+' d '+hh+' h':hh?hh+' h '+mm+' min':mm+' min');
}
/* v135 · Documentación del trabajador: lista fija por apartados (como en la plataforma anterior) con ver, descargar y subir/renovar. */
const WORKER_DOCS=[['empresa','DOCUMENTOS DE EMPRESA',[['normativa','Aceptación Normativa Interna PW'],['banco','Certificado cuenta bancaria'],['confidencialidad','Cláusula de confidencialidad'],['gpdr','Comunicación GPDR'],['dni','Documento de Identidad'],['m145','Formulario Modelo 145']]],['prl','PRL',[['carnet','Carnet de Conducir'],['puntos','Certificado puntos Carnet de Conducir'],['dip-conduccion','DIPLOMA CONDUCCIÓN Y SEGURIDAD'],['dip-alimentos','DIPLOMA MANIPULADOR ALIMENTOS'],['dip-prl','DIPLOMA PRL EVENTOS'],['medico','Informe Aptitud Revisión Medica'],['circulacion','Permiso Circulación Vehículo'],['vs','Registro Aceptación/Renuncia VS'],['epi','Registro entrega EPI Basico'],['info-prl','Registro Entrega Información PRL'],['seg-ocupantes','Seguro de ocupantes'],['seg-vehiculo','Seguro Vehículo']]]];
const DI={doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',folder:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',dl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>',edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'};
function documentsPage(){
 const docs=list('documents'),byKey=new Map();for(const d of [...docs].sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||''))))if(d.docKey)byKey.set(d.docKey,d);
 const t=today(),soon=new Date(Date.now()+30*864e5).toLocaleDateString('en-CA');
 const row=(k,label)=>{const d=byKey.get(k),st=!d?'<span class="wd-st miss">Falta subir</span>':d.expires&&d.expires<t?'<span class="wd-st miss">Caducado</span>':d.expires&&d.expires<=soon?'<span class="wd-st warn">Caduca '+esc(human(d.expires))+'</span>':'<span class="wd-st ok">Subido</span>';
  const href=d?'/api/office/document?id='+encodeURIComponent(d.id):'';
  return '<div class="wd-row'+(d?'':' missing')+'"><span class="wd-ic">'+DI.doc+'</span><span class="wd-name">'+esc(label)+'</span>'+st+'<span class="wd-acts">'+(d?'<a class="wd-btn" href="'+href+'&view=1" target="_blank" rel="noopener" title="Ver" aria-label="Ver '+esc(label)+'">'+DI.eye+'</a><a class="wd-btn" href="'+href+'" title="Descargar" aria-label="Descargar '+esc(label)+'">'+DI.dl+'</a>':'<span class="wd-btn off" aria-hidden="true">'+DI.eye+'</span><span class="wd-btn off" aria-hidden="true">'+DI.dl+'</span>')+'<button type="button" class="wd-btn '+(d?'':'up')+'" data-action="wdoc-up" data-id="'+k+'" title="'+(d?'Renovar':'Subir')+'" aria-label="'+(d?'Renovar':'Subir')+' '+esc(label)+'">'+(d?DI.edit:DI.up)+'</button></span></div>';};
 const keys=new Set(WORKER_DOCS.flatMap(g=>g[2].map(x=>x[0]))),others=docs.filter(d=>!d.docKey||!keys.has(d.docKey));
 const missing=WORKER_DOCS.flatMap(g=>g[2]).filter(([k])=>!byKey.has(k)).length;
 $('#employee-content').innerHTML='<div class="wd">'+(missing?'<div class="wd-sum">Te faltan <b>'+missing+'</b> documento'+(missing>1?'s':'')+' por subir.</div>':'<div class="wd-sum ok">Tienes toda la documentación subida.</div>')+
  WORKER_DOCS.map(([g,title,items])=>'<section class="wd-group"><h3>'+DI.folder+esc(title)+'</h3>'+items.map(([k,l])=>row(k,l)).join('')+'</section>').join('')+
  (others.length?'<section class="wd-group"><h3>'+DI.folder+'OTROS DOCUMENTOS</h3>'+others.map(d=>{const href='/api/office/document?id='+encodeURIComponent(d.id);return '<div class="wd-row"><span class="wd-ic">'+DI.doc+'</span><span class="wd-name">'+esc(d.name)+'</span><span class="wd-st">'+(d.expires?'Caduca '+esc(human(d.expires)):'')+'</span><span class="wd-acts"><a class="wd-btn" href="'+href+'&view=1" target="_blank" rel="noopener" title="Ver">'+DI.eye+'</a><a class="wd-btn" href="'+href+'" title="Descargar">'+DI.dl+'</a></span></div>';}).join('')+'</section>':'')+'</div>';
}
function uploadChecklistDoc(k){const item=WORKER_DOCS.flatMap(g=>g[2]).find(x=>x[0]===k);if(!item)return;
 modal(item[1],'<form id="wd-form" style="display:grid;gap:12px"><label class="form-label">Archivo PDF o foto (máx. 5 MB)<input class="field" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,image/*" required></label><label class="form-label">Fecha de caducidad (si tiene)<input class="field" type="date" name="expires"></label><button class="primary" type="submit">Subir documento</button></form>');
 $('#wd-form').onsubmit=async ev=>{ev.preventDefault();const form=ev.target,file=form.elements.file.files[0],b=form.querySelector('[type=submit]');
  if(!file||file.size>5*1024*1024)return error(new Error('El archivo debe ocupar menos de 5 MB.'));
  let name=file.name;if(!/\.(pdf|png|jpe?g)$/i.test(name))name+=file.type==='image/png'?'.png':file.type==='application/pdf'?'.pdf':'.jpg';
  b.disabled=true;try{const content=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=()=>rej(new Error('Error al leer el archivo.'));r.readAsDataURL(file)});
   await api('employee-document-upload',{docKey:k,name,content,type:'other',expires:form.elements.expires.value});$('#employee-modal').close();await load();notice('Documento subido');}catch(ex){error(ex)}finally{b.disabled=false}};}
async function uploadPersonalDocument(){
 modal('Subir documentación','<form id="personal-doc-form" style="display:grid;gap:12px"><p class="muted">Sube un documento para revisión. Los contratos oficiales solo los publica el responsable.</p><label class="form-label">Tipo de documento<select class="field" name="type"><option value="identity">Identificación</option><option value="medical">Aptitud / reconocimiento</option><option value="training">Formación / PRL</option><option value="other">Otro</option></select></label><label class="form-label">Archivo PDF o imagen (máx. 5 MB)<input class="field" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg" required></label><label class="form-label">Fecha de caducidad (opcional)<input class="field" type="date" name="expires"></label><button class="primary" type="submit">Enviar documento</button></form>');
 $('#personal-doc-form').onsubmit=async ev=>{
  ev.preventDefault();const form=ev.target,file=form.elements.file.files[0];
  if(!file||file.size>5*1024*1024)return error(new Error('El archivo debe ocupar menos de 5 MB.'));
  try{
   const content=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Error al leer el archivo.'));reader.readAsDataURL(file)});
   await api('employee-document-upload',{name:file.name,content,type:form.elements.type.value,expires:form.elements.expires.value});
   $('#employee-modal').close();await load();notice('Documento enviado correctamente');
  }catch(ex){error(ex)}
 };
}
let selectedPayrollMonth='';
function downloadPayroll(){
 const entries=myAssignments().filter(a=>a.date.startsWith(selectedPayrollMonth));
 const csvCell=v=>{let x=String(v??'');if(/^[=+@-]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';};
 const c=a=>a.payStatus==='confirmed',f=v=>Number(v||0).toFixed(2).replace('.',',');const data=[['Fecha','Servicio','Cliente','Referencia','Estado','Categoría','Inicio','Fin','Horas','Salario','Coordinación','Dietas','Suplidos','Otros','Km','Bruto'],...entries.map(a=>{const sv=service(a.serviceId),g=Number(a.grossPay||0),d=Number(a.dietPayAmount||0),co=Number(a.coordPlus||0),o=Number(a.regularization||0),k=Number(a.kmPay||0),su=Number(a.expensesPay||0);return [a.date,sv.name,sv.clientName||'',sv.ref||'',c(a)?'C':'P',a.role,a.start,a.end,f(a.paidHours??a.hours),c(a)?f(g-d-co-o-k-su):'',c(a)?f(co):'',c(a)?f(d):'',c(a)?f(su):'',c(a)?f(o):'',c(a)?f(k):'',c(a)?f(g):''];})];
 const csv='\ufeff'+data.map(row=>row.map(csvCell).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='NOVA_liquidacion_'+selectedPayrollMonth+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

let profileTab='personal';
/* v54 · Ficha del trabajador por pasos (Datos personales → Datos perfil → Idiomas y conocimientos → Fotografía) */
const PF=()=>window.NOVA_PROFILE;
function pfField(f,p){const [k,label,o={}]=f,v=p[k],id='pf-'+k,req=o.req?'<i class="pf-req">*</i>':'';
 const lab='<span class="pf-lab">'+esc(label)+req+'</span>';
 if(o.type==='multi'){const set=new Set(Array.isArray(v)?v:[]);return '<div class="pf-f wide" data-k="'+k+'">'+lab+'<div class="pf-chips">'+o.opts.map(x=>'<label class="pf-chip"><input type="checkbox" name="'+k+'" value="'+esc(x)+'" '+(set.has(x)?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</div></div>';}
 if(o.type==='radio')return '<div class="pf-f" data-k="'+k+'">'+lab+'<div class="pf-chips">'+o.opts.map(x=>'<label class="pf-chip"><input type="radio" name="'+k+'" value="'+esc(x)+'" '+(v===x?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</div></div>';
 if(o.type==='check')return '<div class="pf-f wide" data-k="'+k+'"><label class="pf-chip pf-single"><input type="checkbox" name="'+k+'" value="'+esc(o.on)+'" '+(v===o.on?'checked':'')+'><span>'+esc(label)+'</span></label></div>';
 if(o.type==='rows'){const rs=(Array.isArray(v)?v:[]).concat([{}]);return '<div class="pf-f wide" data-k="'+k+'">'+lab+'<div class="pf-rows" data-cols="'+o.cols.length+'"><div class="pf-row pf-row-h">'+o.cols.map(c=>'<span>'+esc(c[1])+'</span>').join('')+'<span></span></div>'+rs.map(r=>pfRow(o.cols,r)).join('')+'</div><button type="button" class="pf-add" data-action="pf-row-add" data-id="'+k+'">＋ '+esc(o.add)+'</button></div>';}
 if(o.type==='tags'){const t=Array.isArray(v)?v:[];return '<div class="pf-f wide" data-k="'+k+'">'+lab+'<div class="pf-tags">'+t.map(x=>'<span class="pf-tag" data-v="'+esc(x)+'">'+esc(x)+'<button type="button" data-action="pf-tag-del" aria-label="Quitar"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></span>').join('')+'<input class="pf-tag-in" placeholder="'+esc(o.ph||'Añadir conocimiento')+'"><button type="button" class="pf-tag-add" data-action="pf-tag-add">＋</button></div></div>';}
 const locked=o.lock&&v;const cls='pf-f'+(o.wide?' wide':'')+(o.sm?' sm':'');
 const ctl=o.opts?'<select id="'+id+'" name="'+k+'" '+(locked?'disabled':'')+'><option value="">Seleccionar…</option>'+o.opts.map(x=>'<option '+(v===x?'selected':'')+'>'+esc(x)+'</option>').join('')+(v&&!o.opts.includes(v)?'<option selected>'+esc(v)+'</option>':'')+'</select>':
  '<input id="'+id+'" name="'+k+'" type="'+(o.type||'text')+'" value="'+esc(v??'')+'" '+(o.min!=null?'min="'+o.min+'" max="'+o.max+'" ':'')+(o.ph?'placeholder="'+esc(o.ph)+'" ':'')+(locked?'readonly class="locked" title="Para cambiarlo, envíanos un mensaje"':'')+'>';
 return '<label class="'+cls+'" data-k="'+k+'">'+lab+ctl+(o.hint?'<small class="pf-hint">'+esc(o.hint)+'</small>':'')+'</label>';}
function pfRow(cols,r){return '<div class="pf-row">'+cols.map(([c,l,o={}])=>o.opts?'<select data-c="'+c+'" aria-label="'+esc(l)+'"><option value="">'+esc(l)+'</option>'+o.opts.map(x=>'<option '+(r[c]===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>':'<input data-c="'+c+'" type="'+(o.type||'text')+'" value="'+esc(r[c]??'')+'" placeholder="'+esc(o.ph||l)+'" aria-label="'+esc(l)+'">').join('')+'<button type="button" class="pf-del" data-action="pf-row-del" title="Eliminar" aria-label="Eliminar">'+CI_TRASH+'</button></div>';}
const CI_TRASH='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';
function pfCollect(step){const form=$('#pf-form'),out={};for(const g of step.groups)if(Array.isArray(g))for(const [k,,o={}] of g){const box=form.querySelector('[data-k="'+k+'"]');if(!box)continue;
 if(o.type==='multi')out[k]=[...box.querySelectorAll('input:checked')].map(i=>i.value);
 else if(o.type==='radio'){const c=box.querySelector('input:checked');out[k]=c?c.value:'';}
 else if(o.type==='check')out[k]=box.querySelector('input').checked?o.on:'No';
 else if(o.type==='rows')out[k]=[...box.querySelectorAll('.pf-row:not(.pf-row-h)')].map(r=>Object.fromEntries([...r.querySelectorAll('[data-c]')].map(i=>[i.dataset.c,i.value.trim()]))).filter(r=>Object.values(r).some(Boolean));
 else if(o.type==='tags')out[k]=[...box.querySelectorAll('.pf-tag')].map(t=>t.dataset.v).concat(box.querySelector('.pf-tag-in').value.trim()?[box.querySelector('.pf-tag-in').value.trim()]:[]);
 else{const i=box.querySelector('input,select');if(i&&!i.readOnly&&!i.disabled)out[k]=i.value.trim();}}
 return out;}
function profilePage(){
 const P=PF();if(!P){$('#employee-content').innerHTML='<div class="panel empty">Cargando…</div>';return;}
 const p=P.normalize(state.profile),steps=P.steps;if(!steps.some(s=>s.key===profileTab))profileTab='personal';
 const i=steps.findIndex(s=>s.key===profileTab),step=steps[i],c=P.completion(p);
 const body=step.key==='photo'?'<div class="pf-photo"><div class="pf-photo-pic">'+(state.user.hasPhoto||photoVer?'<img src="'+photoUrl()+'" alt="" onerror="this.remove()">':'')+'<span>'+esc((state.user.name||'?').split(' ').map(x=>x[0]).slice(0,2).join(''))+'</span></div><div><b>Tu fotografía</b><p class="muted">Una foto de frente, con fondo claro. La verá tu coordinador para identificarte en el servicio.</p><div class="actions-row">'+btn('upload-photo','Subir / cambiar fotografía','','primary')+'</div></div></div>':
  step.groups.map(g=>g==='—'?'<hr class="pf-sep">':'<div class="pf-grid">'+g.map(f=>pfField(f,p)).join('')+'</div>').join('');
 $('#employee-content').innerHTML='<div class="section-title"><h2>Mi ficha</h2></div>'+
 '<div class="pf-progress"><div><b>Ficha completada al '+c.pct+'%</b><small>'+c.done+' de '+c.total+' campos obligatorios</small></div><span><i style="width:'+c.pct+'%"></i></span></div>'+
 '<nav class="pf-steps">'+steps.map((s,j)=>'<button type="button" class="'+(j===i?'active':j<i?'done':'')+'" data-action="profile-tab" data-tab="'+s.key+'"><b>'+(j+1)+'</b>'+esc(s.label)+'</button>').join('')+'</nav>'+
 '<form id="pf-form" class="panel pf-form" novalidate>'+body+'<div class="pf-foot">'+(i>0?'<button type="button" class="secondary" data-action="profile-tab" data-tab="'+steps[i-1].key+'">Anterior</button>':'<span></span>')+(step.key==='photo'?'<button type="button" class="primary" data-page="dashboard">Terminar</button>':'<button type="submit" class="primary">Guardar y siguiente</button>')+'</div></form>'+
 box('Seguridad','<div class="actions-row">'+btn('password','Cambiar contraseña')+'</div>');
 const form=$('#pf-form');
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('pf-tag-in')){e.preventDefault();pfAddTag(e.target.closest('.pf-tags'));}});
 form.onsubmit=async e=>{e.preventDefault();const data=pfCollect(step);form.querySelectorAll('.pf-bad').forEach(x=>x.classList.remove('pf-bad'));
  const missing=[];for(const g of step.groups)if(Array.isArray(g))for(const [k,l,o={}] of g){if(!o.req)continue;const cur=Object.hasOwn(data,k)?data[k]:p[k];if(Array.isArray(cur)?!cur.length:!String(cur??'').trim()){missing.push(l);form.querySelector('[data-k="'+k+'"]')?.classList.add('pf-bad');}}
  if(data.drivingLicense==='Sí'&&Array.isArray(data.licenses)&&!data.licenses.length){missing.push('Permisos de conducir');form.querySelector('[data-k="licenses"]')?.classList.add('pf-bad');}
  if(missing.length){error(new Error('Faltan campos obligatorios: '+missing.join(', ')));form.querySelector('.pf-bad')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
  if(data.docId&&!/^([0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z])$/i.test(data.docId.replace(/\s|-/g,''))){form.querySelector('[data-k="docId"]').classList.add('pf-bad');return error(new Error('El DNI/NIE no tiene un formato válido (12345678A o X1234567A).'));}
  try{const sb=form.querySelector('[type=submit]');sb.disabled=true;await api('employee-profile',{record:{...data,revision:state.profile?.revision}});formDirty=false;await load();profileTab=steps[i+1].key;profilePage();window.scrollTo({top:0,behavior:'smooth'});notice('Datos guardados');}catch(err){error(err);form.querySelector('[type=submit]').disabled=false;}};
}
function pfAddTag(box){const inp=box.querySelector('.pf-tag-in'),v=inp.value.trim();if(!v)return;if(![...box.querySelectorAll('.pf-tag')].some(t=>t.dataset.v.toLowerCase()===v.toLowerCase())){const t=document.createElement('span');t.className='pf-tag';t.dataset.v=v;t.innerHTML=esc(v)+'<button type="button" data-action="pf-tag-del" aria-label="Quitar"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>';box.insertBefore(t,inp);}inp.value='';inp.focus();formDirty=true;}
/* Original v15 clock opens as a modal, without replacing the current page. */
let clockSelection='',clockCountdown=null;
function clockAssignments(){
 return myAssignments().filter(a=>a.status!=='rejected'&&a.status!=='cancelled').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
}
/* Fichaje en ventana: mostrar mi QR · escanear QRs (coordinación) · fichar por geolocalización (coordinación) */
let clockMode='',qrRefreshTimer=null;
/* v55 · Coordino un día concreto solo si: soy coordinador de ese bloque, soy Crew Head ese día,
   o (coordinador del servicio entero) tengo turno propio ese día. Nada de «todas las fechas del servicio». */
function coordDayOk(serviceId,blockId,date){const b=(state.coordinatorBlocks||[]).find(x=>x.id===blockId);if(b&&b.own)return true;if(isCrewHeadDay(serviceId,date))return true;return myAssignments().some(a=>a.serviceId===serviceId&&a.date===date&&a.status!=='rejected');}
function coordWindows(){const m=new Map();for(const r of (state.coordinatorRoster||[])){if(r.closed||r.status==='rejected'||!coordDayOk(r.serviceId,r.blockId,r.date))continue;const k=r.serviceId+'|'+r.date;const w=m.get(k)||{serviceId:r.serviceId,date:r.date,from:Infinity,to:0,start:'99:99',end:''};w.from=Math.min(w.from,startMs(r)-2*3600000);w.to=Math.max(w.to,endMs(r)+3600000);if(r.start<w.start)w.start=r.start;if(!w.end||endMs(r)>=w.lastEnd){w.end=r.end;w.lastEnd=endMs(r);}m.set(k,w);}
 return [...m.values()].filter(w=>!['completed','cancelled'].includes(service(w.serviceId).status));}
/* Coordinador «ahora»: tiene un día coordinado cuyo horario va de 2 h antes del inicio hasta 1 h tras el final. */
function isCoordinatorAnywhere(){const now=Date.now();return coordWindows().some(w=>now>=w.from&&now<=w.to);}
function scanServices(){const now=Date.now();return coordWindows().filter(w=>now>=w.from&&now<=w.to).sort((a,b)=>a.from-b.from).map(w=>({...service(w.serviceId),id:w.serviceId,scanDate:w.date,scanHours:w.start+'–'+w.end}));}
/* Si un turno se ficha por geolocalización (soy su coordinador), no tiene sentido enseñar mi QR para ese turno. */
function qrShifts(){const g=new Set(geoShifts().map(a=>a.id));return clockableShifts().filter(a=>!g.has(a.id));}
function clockableShifts(){return clockAssignments().filter(a=>canClock(a))}
/* v172 · ¿coordino (o soy Crew Head de) este servicio ese día? Faltaba y bloqueaba el fichaje por geolocalización. */
function coordinatesMyService(a){if(!a)return false;return (state.coordinatorRoster||[]).some(r=>r.serviceId===a.serviceId&&r.date===a.date&&r.status!=='rejected')||crewDayList().some(d=>d.serviceId===a.serviceId&&d.date===a.date);}
function geoShifts(){return clockableShifts().filter(a=>(a.checkIn&&!a.checkOut)||(a.geoClock!==undefined?(a.geoClock||crewDayList().some(d=>d.serviceId===a.serviceId&&d.date===a.date)):!service(a.serviceId).coordinatorId))}
function stopQrRefresh(){if(qrRefreshTimer){clearInterval(qrRefreshTimer);qrRefreshTimer=null}}
function closeClock(){
 stopQrRefresh();
 if(clockCountdown){clearInterval(clockCountdown);clockCountdown=null}
 if($('#employee-modal').open)$('#employee-modal').close();
}
function openClockModal(preferredId=''){
 stopQrCamera();stopQrRefresh();
 {const op=openShifts().find(x=>x.id!==preferredId);const want=preferredId&&myAssignments().find(x=>x.id===preferredId);if(op&&(!want||!want.checkIn)){preferredId=op.id;setTimeout(()=>notice('Primero ficha la salida de «'+(service(op.serviceId).name||'tu turno anterior')+'». Solo pulsa «Fichar salida».'),60);}}
 const coord=isCoordinatorAnywhere(),geo=geoShifts();
 if(preferredId){clockSelection=preferredId;const a=clockAssignments().find(x=>x.id===preferredId);if(a)clockMode=geo.some(x=>x.id===a.id)?'geo':'qr';}
 if(!clockMode||(clockMode==='scan'&&!coord)||(clockMode==='geo'&&!geo.length)||(clockMode==='qr'&&!qrShifts().length))clockMode=coord&&scanServices().length?'scan':qrShifts().length?'qr':geo.length?'geo':'qr';
 const opt=(k,title,sub,ic,show=true)=>show?'<button type="button" class="clock-opt '+(clockMode===k?'active':'')+'" data-action="clock-mode" data-id="'+k+'" title="'+esc(sub)+'"><span class="clock-opt-icon">'+ic+'</span><span><b>'+title+'</b><small>'+sub+'</small></span></button>':'';
 const qrIc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>';
 const scanIc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 12h10"/></svg>';
 const geoIc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
 modal('Fichaje','<div class="clock-popup clock-v2"><div class="clock-opts">'+
  opt('scan','Escanear QR','Ficha a tu personal escaneando su QR',scanIc,coord)+
  opt('qr','Mi QR','Enséñalo a tu coordinador o Crew Head',qrIc,qrShifts().length>0)+
  opt('geo','Ubicación',geo.some(a=>a.checkIn&&!a.checkOut)?'Ficha tu salida con tu ubicación':geo.some(a=>a.coordinator)?'Tu propio fichaje como coordinador':'Tu turno no tiene coordinador',geoIc,geo.length>0)+
  '</div><div id="clock-mode-body"></div></div>');
 $('#employee-modal').classList.add('clock-dialog');
 if(!coord&&!clockableShifts().length){const nx=myAssignments().filter(a=>a.status!=='rejected'&&!shiftClosed(a)&&startMs(a)>Date.now()).sort((a,b)=>startMs(a)-startMs(b))[0];$('.clock-opts').innerHTML='';$('#clock-mode-body').innerHTML='<div class="clock-none"><b>Ahora no tienes ningún turno para fichar</b><p class="muted">Las opciones de fichaje aparecen desde 2 horas antes del inicio de tu turno hasta su final.'+(nx?' Tu próximo turno: <b>'+esc(service(nx.serviceId).name||'Servicio')+'</b> · '+esc(nx.date===today()?'hoy':human(nx.date))+' '+esc(nx.start)+'–'+esc(nx.end)+'.':'')+'</p></div>';return;}
 renderClockMode();
}
function shiftPicker(shifts){
 if(!shifts.some(a=>a.id===clockSelection))clockSelection=(shifts.find(a=>a.checkIn&&!a.checkOut)||shifts[0])?.id||'';
 if(shifts.length<2)return '';
 return '<label class="form-label">Turno<select id="clock-service-picker" class="field">'+shifts.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===clockSelection?'selected':'')+'>'+esc(service(a.serviceId).name||'Servicio')+' · '+esc(a.date===today()?'hoy':human(a.date))+' · '+esc(a.start)+'–'+esc(a.end)+'</option>').join('')+'</select></label>';
}
function shiftSummary(a){const s=service(a.serviceId),place=placeForAssignment(a);return '<div class="clock-current clk-card"><div class="clk-head"><span class="clk-state '+(a.checkIn?'live':'')+'">'+(a.checkIn?'<span class="pulse"></span>En curso · toca salida':'Toca entrada')+'</span><span class="clk-when">'+esc((a.date===today()?'Hoy':human(a.date))+' · '+a.start+'–'+a.end)+'</span></div><h3>'+esc(s.name||'Servicio')+'</h3><div class="clk-times"><div><small>Entrada</small><b>'+stamp(a.checkIn)+'</b></div><div><small>Salida</small><b>'+stamp(a.checkOut)+'</b></div></div></div>'}
function renderClockMode(){
 const root=$('#clock-mode-body');if(!root)return;stopQrRefresh();
 if(clockMode==='scan'){
  const svs=scanServices();
  root.innerHTML='<p class="muted compact">Elige el servicio y escanea los QR de tu personal. Se marcan presentes al instante, aquí y en Crew Control.</p>'+(svs.length?'<div class="clock-scan-list">'+svs.map(s=>{const crew=isCrewHeadDay(s.id,s.scanDate);return '<button type="button" class="clock-scan-item" data-action="clock-scan" data-id="'+esc(s.id)+'"><span><b>'+esc(s.name)+'</b><small>'+esc((s.scanDate===today()?'Hoy':human(s.scanDate))+' '+s.scanHours+' · '+(s.venue||'')+(crew?' · Crew Head':''))+'</small></span><strong>Escanear ›</strong></button>'}).join('')+'</div>':'<div class="empty">Ahora no coordinas ningún turno. Podrás escanear desde 2 horas antes del inicio.</div>');
  return;
 }
 if(clockMode==='qr'){
  const shifts=qrShifts();
  if(!shifts.length){root.innerHTML='<div class="empty">No tienes ningún turno para fichar con QR ahora. El QR se activa 2 horas antes del inicio.</div>';return}
  root.innerHTML=shiftPicker(shifts)+'<div id="clock-qr" class="clock-qr"><p class="muted">Generando tu QR…</p></div>';
  bindShiftPicker();renderMyQr();
  return;
 }
 const shifts=geoShifts();
 if(!shifts.length){const next=myAssignments().filter(a=>a.status!=='rejected'&&!shiftClosed(a)&&!a.checkOut&&coordinatesMyService(a)&&endMs(a)>Date.now()).sort((a,b)=>startMs(a)-startMs(b))[0];root.innerHTML='<div class="empty">'+(next?'Tu próximo turno como coordinador es <b>'+esc(service(next.serviceId).name||'')+'</b> el '+esc(human(next.date))+' a las '+esc(next.start)+'. El fichaje por geolocalización se activa 4 horas antes del inicio.':'No tienes turnos propios en servicios que coordinas. Para fichar por geolocalización tienes que estar asignado al servicio además de coordinarlo.')+'</div>';return}
 root.innerHTML=shiftPicker(shifts)+'<div id="clock-service-summary"></div>';
 bindShiftPicker();renderClockModal();
}
function bindShiftPicker(){const p=$('#clock-service-picker');if(p)p.onchange=e=>{clockSelection=e.target.value;renderClockMode()}}
function qrSvg(token){
 const qr=new window.NOVA_QR_Encoder(0,window.NOVA_QR_Level.M);qr.addData(token);qr.make();
 const size=qr.getModuleCount(),paths=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(qr.isDark(y,x))paths.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');
 return '<div class="qr-svg"><svg viewBox="0 0 '+(size+8)+' '+(size+8)+'" role="img" aria-label="QR temporal"><rect width="100%" height="100%" fill="white"/><path d="'+paths.join('')+'" fill="black"/></svg></div>';
}
let qrWatch=null;
async function checkQrAccepted(){if(!qrWatch||!$('#clock-qr'))return;const a=myAssignments().find(x=>x.id===qrWatch.id);if(!a)return;
 if((a.checkIn||'')!==qrWatch.checkIn||(a.checkOut||'')!==qrWatch.checkOut){const out=(a.checkOut||'')!==qrWatch.checkOut;clockResult={id:a.id,ok:true,text:(out?'Salida':'Entrada')+' aceptada por el coordinador a las '+hmOf(out?a.checkOut:a.checkIn),at:Date.now()};qrWatch=null;stopQrRefresh();
  const bi=a.blockInfo||{},row=(k,v)=>v?'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>':'';$('#clock-qr').innerHTML='<div class="qrc qrc-light"><div class="qrc-head"><span class="qrc-ok">✓</span><div><small>'+(out?'SALIDA REGISTRADA':'ENTRADA REGISTRADA · PRESENTE')+'</small><strong>'+esc(state.user.name)+'</strong></div><b class="qrc-time">'+esc(hmOf(out?a.checkOut:a.checkIn))+'</b></div><div class="qrc-grid">'+row('Categoría',a.role)+row('Tipo de servicio',bi.serviceType)+row('Equipo',a.team)+row('Horario',a.start+'–'+a.end)+row('Servicio',service(a.serviceId).name)+row('Coordinador',a.coordinator?.name)+'</div></div>'+btn('clock-qr-new',a.checkOut?'Cerrar':'Mostrar QR de salida',a.id,'secondary');notice(out?'Salida registrada':'Entrada registrada');}}
async function renderMyQr(){
 const box=$('#clock-qr'),a=clockAssignments().find(x=>x.id===clockSelection);if(!box||!a)return;
 try{
  if(!window.NOVA_QR_Encoder)throw Error('Codificador QR no disponible.');
  const d=await api('qr-issue',{id:a.id});if(!$('#clock-qr'))return;
  let left=Math.round((d.expiresAt-Date.now())/1000);
  qrWatch={id:a.id,checkIn:a.checkIn||'',checkOut:a.checkOut||''};
  box.innerHTML=clockResultHtml(a.id)+shiftSummary(a)+qrSvg(d.token)+'<p class="clock-qr-meta"><b>QR de '+(d.action==='in'?'entrada':'salida')+'</b> · se renueva en <span id="qr-left">'+left+'</span> s</p>'+btn('clock-qr-new','Generar otro ahora',a.id,'secondary');
  stopQrRefresh();
  qrRefreshTimer=setInterval(()=>{if(!$('#clock-qr')||!$('#employee-modal').open)return stopQrRefresh();left--;const el=$('#qr-left');if(el)el.textContent=Math.max(0,left);if(left<=3){stopQrRefresh();load().then(()=>{if($('#clock-qr'))renderMyQr()}).catch(()=>{})}},1000);
 }catch(e){box.innerHTML='<div class="notice">'+esc(e.message)+'</div>'}
}
async function forcedLocation(){
 if(!navigator.geolocation)throw new Error('Tu navegador no permite obtener la ubicación.');
 const pos=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:12000,maximumAge:0})).catch(err=>{throw new Error(err.code===1?'Permite la ubicación para fichar por geolocalización.':'No se ha podido obtener tu ubicación.')});
 return {latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy};
}
let clockResult=null;
function clockResultHtml(id){const r=clockResult;if(!r||r.id!==id||Date.now()-r.at>10*60000)return '';return '<div class="clock-result '+(r.ok===true?'ok':r.ok===false?'bad':'wait')+'" role="status"><b>'+(r.ok===true?'✓':r.ok===false?'✕':'…')+'</b><span>'+esc(r.text)+'</span></div>';}
function renderClockModal(){
 const root=$('#clock-service-summary');if(!root)return;
 const a=clockAssignments().find(x=>x.id===clockSelection);
 if(!a){root.innerHTML='<p class="empty">No hay turnos para fichar.</p>';return}
 const sv=service(a.serviceId),place=placeForAssignment(a),geo=locationForAssignment(a),closed=!!a.checkOut||['completed','cancelled'].includes(sv.status);
 const asCoord=coordinatesMyService(a),distanceEnabled=geo.venueLat!=null&&geo.venueLng!=null;
 root.innerHTML=shiftSummary(a)+
 (!distanceEnabled?'<p class="muted compact">'+esc((place?.name||sv.venue||'Recinto')+' · sin radio configurado: se registra tu ubicación al fichar.')+'</p>':'<div class="clk-loc"><span class="clk-pin"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg></span><div class="clk-loc-t"><b>'+esc(place?.name||sv.venue||'Sin recinto')+'</b><small>Radio '+esc(Number(geo.radiusMeters||500)+' m')+' · <span id="clock-my-location">Sin comprobar</span> <span id="clock-location-detail" hidden></span></small></div><div class="clk-dist"><strong id="clock-distance">—</strong><small>distancia</small></div></div>'+
 '<button type="button" class="clk-check" data-action="check-location" data-id="'+esc(a.id)+'"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/></svg>Comprobar mi ubicación</button>')+
 clockResultHtml(a.id)+ (closed?'<div class="notice">El fichaje de este turno ya está cerrado.</div>':
 '<div class="clock-popup-actions">'+btn('self-clock',a.checkIn?'Fichar salida':'Fichar entrada',a.id,'primary')+'</div><p class="muted compact">'+(asCoord?'Como coordinador nadie puede escanearte: tu fichaje se registra con tu ubicación y la hora del servidor.':'Fichaje personal con la hora del servidor.')+'</p>');
}
async function verifyClockPosition(id){
 const a=clockAssignments().find(a=>a.id===id);if(!a)return;
 const sv=locationForAssignment(a);
 try{
  const coords=await attendanceLocation(a.serviceId,a.id);
  const R=6371000,rad=Math.PI/180,lat1=coords.latitude*rad,lat2=Number(sv.venueLat)*rad;
  const dlat=lat2-lat1,dlon=(Number(sv.venueLng)-coords.longitude)*rad;
  const h=Math.sin(dlat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dlon/2)**2;
  const metres=Math.round(R*2*Math.asin(Math.min(1,Math.sqrt(h))));
  const badge=$('#clock-distance'),position=$('#clock-my-location'),detail=$('#clock-location-detail');
  if(badge)badge.textContent=metres>=1000?(metres/1000).toFixed(1)+' km':metres+' m';
  if(position)position.textContent=metres<=Number(sv.radiusMeters||500)?'Dentro del recinto':'Fuera del radio';
  if(detail)detail.textContent='Ubicación comprobada para este fichaje';
  {const L=document.querySelector('.clk-loc'),inside=metres<=Number(sv.radiusMeters||500);if(L){L.classList.toggle('ok',inside);L.classList.toggle('bad',!inside);}}
 }catch(e){error(e)}
}
let selectedCrewService='',selectedCrewBlock='all',crewFilter='all';
let crewSelectedIds=new Set(),crewDay='all',crewWorkTypes=new Set(),crewSearch='',crewShowHidden=false;
function crewAllRoster(){return state.coordinatorRoster||[]}
function crewAuthorizedWorkers(){return state.coordinatorWorkers||[]}
function crewName(a){return crewAuthorizedWorkers().find(w=>w.id===a.workerId)?.name||'Personal'}
function crewPhone(a){return crewAuthorizedWorkers().find(w=>w.id===a.workerId)?.phone||''}
function crewRecordOpen(a){return !!a.checkIn&&!a.checkOut}
function crewTeamItems(blockId){return (state.crewTeams||[]).filter(x=>x.blockId===blockId)}
function crewWorkLabel(a){return a.serviceType||'Sin tipo'}
function crewShiftId(a){return [a.date,a.start,a.end,a.serviceType].join('|')}
/* ---------- Crew Control v18 · exclusivo del Crew Head, por servicio y día ---------- */
let crewKey='';
const INCIDENT_TYPE_ES={general:'General',delay:'Retraso',absence:'Ausencia',behaviour:'Comportamiento',safety:'Seguridad / PRL',material:'Material / equipo',category_change:'Cambio de categoría',other:'Otra',colleagues:'Con compañeros',software:'App / software'};
const SEVERITY_ES={low:'Baja',medium:'Media',high:'Alta'};
function crewDayList(){return (state.crewHeadDays||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.serviceId.localeCompare(b.serviceId))}
function isCrewHead(){return crewDayList().length>0}
function crewSelection(){
 const days=crewDayList().filter(d=>crewDayActive(d.serviceId,d.date));if(!days.length)return null;
 let sel=days.find(d=>d.serviceId+'|'+d.date===crewKey);
 if(!sel)sel=days.find(d=>d.date===today())||days.find(d=>d.date>today())||days[days.length-1];
 crewKey=sel.serviceId+'|'+sel.date;selectedCrewService=sel.serviceId;crewDay=sel.date;return sel;
}
const crewDates=a=>{const out=[];let d=a.date;for(let i=0;i<62&&d<=(a.endDate||a.date);i++){out.push(d);d=new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10);}return out};
function crewServiceRoster(){const sel=crewSelection();if(!sel)return [];return crewAllRoster().filter(a=>a.crew&&a.serviceId===sel.serviceId&&crewDates(a).includes(sel.date))}
function crewBlocks(){const sel=crewSelection();if(!sel)return [];return (state.coordinatorBlocks||[]).filter(b=>b.lead&&b.serviceId===sel.serviceId&&crewDates(b).includes(sel.date))}
function crewClosed(){const sel=crewSelection();return sel&&(state.crewDayClosures||[]).find(c=>c.serviceId===sel.serviceId&&c.date===sel.date)}
function crewScopedRecords(){
 const records=crewServiceRoster();
 const valid=new Set(records.map(a=>a.id));crewSelectedIds=new Set([...crewSelectedIds].filter(id=>valid.has(id)));
 return records.filter(a=>(selectedCrewBlock==='all'||a.blockId===selectedCrewBlock)&&(!crewWorkTypes.size||crewWorkTypes.has(crewWorkLabel(a)))&&(!crewSearch||[crewName(a),crewPhone(a),a.role,a.team].join(' ').toLocaleLowerCase().includes(crewSearch.toLocaleLowerCase())));
}
function crewCard(a,locked){
 const present=crewRecordOpen(a),checked=crewSelectedIds.has(a.id),phone=crewPhone(a);
 return '<article class="cc-person '+(checked?'cc-selected':'')+' '+(present?'cc-present':'')+'" data-id="'+esc(a.id)+'">'+
 '<div class="cc-person-top"><label class="cc-pick">'+(locked?'':'<input type="checkbox" data-crew-select="'+esc(a.id)+'" '+(checked?'checked':'')+'>')+'<span class="cc-person-name">'+esc(crewName(a))+'</span></label>'+
 '<button type="button" class="cc-presence '+(present?'on':a.checkOut?'done':'')+'" '+(locked?'disabled':'data-action="crew-attendance" data-id="'+esc(a.id)+'"')+'>'+(present?'Presente':a.checkOut?'Finalizado':'Pendiente')+'</button></div>'+
 '<div class="cc-person-role">'+esc(a.role)+' · '+esc(a.start)+'–'+esc(a.end)+(a.checkIn?' · Entrada '+esc(stamp(a.checkIn).split(', ').pop()):a.coordStart?' · Entrada '+esc(a.coordStart):'')+(a.checkOut?' · Salida '+esc(stamp(a.checkOut).split(', ').pop()):a.coordEnd?' · Salida '+esc(a.coordEnd):'')+'</div>'+
 '<div class="cc-person-fields">'+
 '<button type="button" '+(locked?'disabled':'data-action="crew-team" data-id="'+esc(a.id)+'"')+' class="cc-mini"><span>Equipo</span><b>'+esc(a.team||'Sin equipo')+'</b></button>'+
 '<button type="button" '+(locked?'disabled':'data-action="crew-details" data-id="'+esc(a.id)+'"')+' class="cc-mini"><span>Chaleco</span><b>'+esc(a.vestColor||'—')+'</b></button>'+
 '<button type="button" '+(locked?'disabled':'data-action="crew-details" data-id="'+esc(a.id)+'"')+' class="cc-mini"><span>Pausa</span><b>'+esc(a.pauseStart?a.pauseStart+(a.pauseEnd?'–'+a.pauseEnd:''):(a.pauseScheduledHours?a.pauseScheduledHours+' h':'—'))+'</b></button>'+
 '<button type="button" '+(locked?'disabled':'data-action="crew-details" data-id="'+esc(a.id)+'"')+' class="cc-mini"><span>Dieta</span><b>'+Number(a.dietCount||0)+'</b></button>'+
 '<button type="button" '+(locked?'disabled':'data-action="crew-details" data-id="'+esc(a.id)+'"')+' class="cc-mini"><span>Valoración</span><b>'+'★'.repeat(Number(a.rating||0))+'☆'.repeat(5-Number(a.rating||0))+'</b></button></div>'+
 '<div class="cc-person-bottom">'+
 (locked?'':'<button type="button" data-action="crew-contact" data-id="'+esc(a.id)+'" class="cc-action '+(a.contacted?'contacted':'')+'">'+(a.contacted?'Contactado':'Marcar contacto')+'</button>')+
 (phone?'<a class="cc-action" href="tel:'+esc(phone.replace(/[^+\d]/g,''))+'">Llamar</a>':'')+
 (locked?'':'<button type="button" class="cc-action" data-action="edit-coord-shift" data-id="'+esc(a.id)+'">Horario</button><button type="button" class="cc-action" data-action="crew-category" data-id="'+esc(a.id)+'">Categoría</button><button type="button" class="cc-action" data-action="crew-worker-incident" data-id="'+esc(a.id)+'">Incidencia</button>')+
 '</div></article>';
}
function crewControlPage(){
 const sel=crewSelection();
 if(!sel){$('#employee-content').innerHTML='<div class="panel empty">Crew Control solo abre servicios activos: el mismo día del servicio en el que eres Crew Head.</div>';return}
 const svc=service(sel.serviceId),roster=crewServiceRoster(),blocks=crewBlocks(),closure=crewClosed(),locked=!!closure;
 if(selectedCrewBlock!=='all'&&!blocks.some(b=>b.id===selectedCrewBlock))selectedCrewBlock='all';
 const types=[...new Set(roster.map(crewWorkLabel))].sort(),records=crewScopedRecords();
 const present=records.filter(crewRecordOpen).length,finished=records.filter(a=>a.checkOut).length,absent=records.filter(a=>!a.checkIn).length,contacted=records.filter(a=>a.contacted).length,noTeam=records.filter(a=>!a.team).length;
 const stats=[['present','Presentes',present],['absent','Sin llegar',absent],['finished','Finalizados',finished],['contacted','Contactados',contacted],['no-team','Sin equipo',noTeam]];
 const visible=a=>crewFilter==='all'||(crewFilter==='present'&&crewRecordOpen(a))||(crewFilter==='absent'&&!a.checkIn)||(crewFilter==='finished'&&a.checkOut)||(crewFilter==='contacted'&&a.contacted)||(crewFilter==='no-team'&&!a.team);
 const groupIds=[...new Set(records.map(a=>crewShiftId(a)))];
 const rosterGroups=groupIds.map(k=>{
  const items=records.filter(a=>crewShiftId(a)===k),first=items[0],shown=items.filter(visible);
  return '<section class="cc-work-group"><div class="cc-work-heading"><div><strong>'+esc(crewWorkLabel(first))+'</strong><small>'+esc(first.start)+'–'+esc(first.end)+' · '+items.length+' trabajadores · '+items.filter(crewRecordOpen).length+' presentes</small></div>'+
  (locked||!first.blockId?'':'<button type="button" data-action="crew-plan-teams" data-id="'+esc(first.blockId)+'" class="cc-small-btn">Planificar equipos</button>')+'</div>'+
  '<div class="cc-people">'+(shown.map(a=>crewCard(a,locked)).join('')||'<div class="cc-empty">Sin trabajadores para este filtro.</div>')+'</div></section>';
 }).join('');
 const days=crewDayList(),menu=days.map(d=>'<option value="'+esc(d.serviceId+'|'+d.date)+'" '+(d.serviceId+'|'+d.date===crewKey?'selected':'')+'>'+esc(human(d.date)+' · '+(service(d.serviceId).name||'Servicio'))+'</option>').join('');
 const shiftOptions='<option value="all">Todos los turnos del día</option>'+blocks.map(b=>'<option value="'+esc(b.id)+'" '+(selectedCrewBlock===b.id?'selected':'')+'>'+esc(b.start)+'–'+esc(b.end)+' · '+esc(b.serviceType)+'</option>').join('');
 const typeButtons=types.map(t=>'<button type="button" class="cc-filter-chip '+(!crewWorkTypes.size||crewWorkTypes.has(t)?'active':'')+'" data-action="crew-toggle-type" data-value="'+esc(t)+'">'+esc(t)+'</button>').join('');
 const summary=stats.map(([key,label,n])=>'<button type="button" class="cc-stat '+(crewFilter===key?'selected':'')+'" data-action="crew-filter" data-filter="'+key+'"><strong>'+n+'</strong><small>'+label+'</small></button>').join('');
 const openIncidents=(state.incidents||[]).filter(i=>i.serviceId===sel.serviceId&&i.status!=='resolved').length;
 $('#employee-content').innerHTML='<section class="cc-app"><div class="cc-app-header"><div><span class="cc-kicker">CREW CONTROL · CREW HEAD</span><h2>'+esc(svc.name||'Servicio')+'</h2><p>'+esc(human(sel.date))+' · '+esc(svc.venue||'')+' · '+roster.length+' trabajadores en el día</p></div>'+
 '<div class="cc-top-actions">'+(locked?'':btn('scan-qr','Escanear QR',sel.serviceId,'primary'))+btn('crew-incident-board','Incidencias'+(openIncidents?' ('+openIncidents+')':''),sel.serviceId)+btn('crew-export','Exportar CSV',sel.serviceId)+btn('crew-print','Imprimir',sel.serviceId)+(locked?'':btn('crew-close-day','Cerrar el día',sel.serviceId))+'</div></div>'+
 (locked?'<div class="cc-closed">Día cerrado por '+esc(closure.closedByName||'el Crew Head')+' el '+esc(stamp(closure.closedAt))+'. '+esc(closure.notes||'')+' Para hacer cambios, hay que reabrirlo.</div>':'')+
 '<div class="cc-layout"><aside class="cc-operational"><div class="cc-operational-title"><strong>Control operativo</strong><small>Tus días como Crew Head</small></div>'+
 '<div class="form-label">Servicio activo<b>'+esc((service(sel.serviceId).name||'Servicio')+' · '+human(sel.date))+'</b></div>'+
 '<label class="form-label">Turno<select class="field" id="crew-block-select">'+shiftOptions+'</select></label>'+
 (types.length>1?'<span class="cc-sidebar-heading">Tipos de servicio</span><div class="cc-work-filters">'+typeButtons+'</div>':'')+
 '<div class="cc-stats">'+summary+'</div>'+
 (locked?'':'<button class="cc-side-btn" type="button" data-action="crew-plan-teams" data-id="'+esc(selectedCrewBlock!=='all'?selectedCrewBlock:(blocks[0]?.id||''))+'">Planificar equipos</button><button class="cc-side-btn" type="button" data-action="crew-bulk">Edición masiva / pausas</button><button class="cc-side-btn" type="button" data-action="incident-report" data-id="'+esc(sel.serviceId)+'">Nueva incidencia</button>')+
 (!locked&&blocks.length?'<div class="cc-leads"><span>Coordinadores de turno</span>'+blocks.map(b=>'<button type="button" data-action="crew-delegate" data-id="'+esc(b.id)+'">'+esc(b.start+'–'+b.end+' · '+b.serviceType)+'</button>').join('')+'</div>':'')+
 '<p class="cc-rules">El Crew Head ajusta horarios y opera el día. Los cambios de categoría se solicitan mediante incidencia.</p>'+
 '</aside><div class="cc-main"><div class="cc-toolbar"><div class="cc-search"><span>Buscar</span><input type="search" id="crew-search" placeholder="Nombre, categoría, equipo..." value="'+esc(crewSearch)+'"></div>'+
 (locked?'':'<div class="cc-toolbar-right"><span>'+crewSelectedIds.size+' seleccionados</span><button type="button" data-action="crew-select-visible">Seleccionar visibles</button><button type="button" data-action="crew-clear-selected">Deseleccionar</button><button type="button" class="cc-mass-btn" data-action="crew-bulk">Editar seleccionados</button></div>')+'</div>'+
 '<div class="cc-groups">'+(rosterGroups||'<div class="cc-empty">No hay personal asignado este día.</div>')+'</div></div></div>'+
 '<div class="cc-mobile-foot"><strong>'+present+'/'+records.length+' presentes</strong><span>'+absent+' sin llegar</span><span>'+noTeam+' sin equipo</span>'+(locked?'':'<button type="button" data-action="crew-bulk">Editar</button>')+'</div></section>';
}
function incidentModal(serviceId,preset={}){
 const people=(state.coordinatorRoster||[]).filter(a=>a.serviceId===serviceId),workers=state.coordinatorWorkers||[];
 const crewPeople=people;
 const uniq=[...new Map(people.map(a=>[a.workerId,a])).values()];
 const cats=(state.categoryOptions||[]).filter(c=>!service(serviceId).tariffSchedule||c.schedule===service(serviceId).tariffSchedule);
 modal('Nueva incidencia','<form id="incident-form" style="display:grid;gap:12px"><p class="muted">Queda registrada con tu usuario y se revisa.</p>'+
 '<div class="crew-filters"><label class="form-label">Tipo<select class="field" name="type">'+Object.entries(INCIDENT_TYPE_ES).filter(([k])=>k!=='category_change'||crewPeople.length).map(([k,v])=>'<option value="'+k+'" '+(preset.type===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
 '<label class="form-label">Gravedad<select class="field" name="severity">'+Object.entries(SEVERITY_ES).map(([k,v])=>'<option value="'+k+'" '+((preset.severity||'medium')===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
 '<label class="form-label">Trabajador<select class="field" name="workerId"><option value="">Incidencia general</option>'+uniq.map(a=>'<option value="'+esc(a.workerId)+'" '+(preset.workerId===a.workerId?'selected':'')+'>'+esc(workers.find(w=>w.id===a.workerId)?.name||'Personal')+'</option>').join('')+'</select></label>'+
 '<div id="arrival-wrap" class="arrival-wrap" hidden><label class="form-label">Hora a la que ha llegado<input class="field" type="time" name="arrivedAt" step="60"></label><small id="arrival-late" class="arrival-late"></small></div>'+
 '<div id="category-request" class="category-request" hidden><label class="form-label">Turno afectado<select class="field" name="assignmentId">'+crewPeople.map(a=>'<option value="'+esc(a.id)+'" data-worker="'+esc(a.workerId)+'" '+(preset.assignmentId===a.id?'selected':'')+'>'+esc((workers.find(w=>w.id===a.workerId)?.name||'Personal')+' · '+human(a.date)+' '+a.start+'–'+a.end+' · '+a.role)+'</option>').join('')+'</select></label>'+
 '<label class="form-label">Categoría solicitada<select class="field" name="requestedCategoryId"><option value="">Seleccionar…</option>'+cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label><p class="muted compact">No cambia la categoría: La solicitud se revisa y se aplica si procede.</p></div>'+
 '<label class="form-label">Descripción<textarea class="field" name="description" maxlength="2000" required>'+esc(preset.description||'')+'</textarea></label>'+
 '<label class="form-label">Medida o actuación tomada (opcional)<textarea class="field" name="measure" maxlength="1000"></textarea></label><button class="primary" type="submit">Registrar incidencia</button></form>');
 const f=$('#incident-form'),req=$('#category-request');
 const arr=$('#arrival-wrap'),lateEl=$('#arrival-late');
 const startOf=wid=>{const t=today(),mine=uniq.concat(crewPeople||[]).filter(a=>a.workerId===wid);const a=mine.find(x=>x.date===t)||mine[0];return a?.start||'';};
 const lateHint=()=>{const st=startOf(f.elements.workerId.value),v=f.elements.arrivedAt.value;if(!st||!v){lateEl.textContent=st?'Entrada prevista '+st:'';return;}const m=x=>{const [h,mi]=x.split(':').map(Number);return h*60+mi;};let d=m(v)-m(st);if(d<-720)d+=1440;lateEl.textContent='Entrada prevista '+st+(d>0?' · '+d+' min tarde':' · a su hora');lateEl.classList.toggle('bad',d>0);};
 const syncLate=()=>{const on=f.elements.type.value==='delay'&&!!f.elements.workerId.value;arr.hidden=!on;f.elements.arrivedAt.required=on;if(on&&!f.elements.arrivedAt.value){const n=new Date();f.elements.arrivedAt.value=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');}lateHint();};
 f.elements.arrivedAt.oninput=lateHint;f.elements.workerId.addEventListener('change',syncLate);f.elements.type.addEventListener('change',syncLate);
 const sync=()=>{syncLate();const cat=f.elements.type.value==='category_change';req.hidden=!cat;f.elements.requestedCategoryId.required=cat;if(cat&&f.elements.assignmentId.value){const w=f.elements.assignmentId.selectedOptions[0]?.dataset.worker;if(w)f.elements.workerId.value=w;}};
 f.elements.type.onchange=sync;f.elements.assignmentId.onchange=sync;sync();
 f.onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(f));if(data.type!=='category_change'){delete data.assignmentId;delete data.requestedCategoryId;}if(data.type!=='delay'||!data.workerId)delete data.arrivedAt;try{await api('incident-report',{serviceId,...data});$('#employee-modal').close();await load();notice(data.type==='category_change'?'Solicitud de cambio de categoría enviada':'Incidencia registrada')}catch(ex){error(ex)}};
}
function crewIncidentBoard(){
 const incidents=(state.incidents||[]).filter(i=>i.serviceId===selectedCrewService);
 const workers=state.coordinatorWorkers||[];
 modal('Incidencias del servicio',incidents.length?incidents.map(i=>'<div class="incident-row '+esc(i.status)+'"><div class="incident-head"><strong>'+esc(INCIDENT_TYPE_ES[i.type]||'General')+'</strong><span class="badge '+(i.status==='resolved'?'confirmed':'pending')+'">'+(i.status==='resolved'?'Resuelta':'Abierta')+'</span>'+(i.severity?'<span class="sev '+esc(i.severity)+'">'+esc(SEVERITY_ES[i.severity]||'')+'</span>':'')+'</div>'+
 (i.workerId?'<small>'+esc(workers.find(w=>w.id===i.workerId)?.name||'Trabajador')+'</small>':'')+(i.type==='category_change'?'<small>'+esc((i.currentCategory||'—')+' → '+(i.requestedCategory||''))+'</small>':'')+incidentLateHTML(i)+'<p>'+esc(i.description)+'</p>'+incidentAiHTML(i)+(i.measure?'<p class="muted">Medida: '+esc(i.measure)+'</p>':'')+'<small>'+esc(stamp(i.createdAt))+'</small></div>').join(''):'<div class="empty">No hay incidencias visibles.</div>')+'<div class="actions-row" style="margin-top:14px">'+btn('incident-report','Nueva incidencia',selectedCrewService,'primary')+'</div>';
}
function crewExport(){
 const sel=crewSelection();if(!sel)return;
 const rows=crewServiceRoster().sort((a,b)=>(a.start+crewName(a)).localeCompare(b.start+crewName(b)));
 const cell=v=>{let x=String(v??'');if(/^[=+@-]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 const data=[['Trabajador','Teléfono','Categoría','Tipo de servicio','Inicio','Fin','Equipo','Chaleco','Entrada','Salida','Pausa','Dietas','Valoración','Contactado'],...rows.map(a=>[crewName(a),crewPhone(a),a.role,a.serviceType,a.start,a.end,a.team,a.vestColor,a.checkIn?stamp(a.checkIn):'',a.checkOut?stamp(a.checkOut):'',a.pauseStart?a.pauseStart+'-'+(a.pauseEnd||''):(a.pauseScheduledHours||''),a.dietCount||0,a.rating||0,a.contacted?'Sí':'No'])];
 const url=URL.createObjectURL(new Blob(['﻿'+data.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
 link.href=url;link.download='CrewControl_'+(service(sel.serviceId).name||'servicio').replace(/[^\w-]+/g,'_')+'_'+sel.date+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function crewCloseDay(){
 const sel=crewSelection();if(!sel)return;const roster=crewServiceRoster(),open=roster.filter(crewRecordOpen),absent=roster.filter(a=>!a.checkIn);
 modal('Cerrar el día · '+human(sel.date),'<form id="crew-close-form" style="display:grid;gap:12px"><div class="cc-close-summary"><div><b>'+roster.length+'</b><span>trabajadores</span></div><div><b>'+roster.filter(a=>a.checkIn).length+'</b><span>con entrada</span></div><div><b>'+absent.length+'</b><span>sin llegar</span></div><div class="'+(open.length?'warn':'')+'"><b>'+open.length+'</b><span>sin salida</span></div></div>'+
 (open.length?'<div class="notice">Hay '+open.length+' trabajador(es) sin salida registrada. Regístrala antes de cerrar.</div>':'<p class="muted">Al cerrar, el día queda bloqueado y se envía el resumen para liquidar. No se puede reabrir desde aquí.</p>')+
 '<label class="form-label">Observaciones (opcional)<textarea class="field" name="notes" maxlength="2000"></textarea></label><button class="primary" type="submit" '+(open.length?'disabled':'')+'>Cerrar el día</button></form>');
 $('#crew-close-form').onsubmit=async e=>{e.preventDefault();try{await api('crew-day-close',{serviceId:sel.serviceId,date:sel.date,notes:e.target.elements.notes.value});$('#employee-modal').close();await load();notice('Día cerrado. Resumen enviado.')}catch(ex){error(ex)}};
}

function crewBulkModal(){
 const chosen=crewAllRoster().filter(a=>crewSelectedIds.has(a.id));
 if(!chosen.length)return error(new Error('Selecciona primero uno o varios trabajadores.'));
 const fields=[['team','Equipo'],['vestColor','Chaleco'],['contacted','Contacto'],['pauseScheduledHours','Duración de pausa (h)'],['pauseStart','Inicio de pausa'],['pauseEnd','Fin de pausa'],['dietCount','Dietas'],['rating','Valoración (0–5)']];
 const choices='<select class="field" name="field" id="cc-bulk-field">'+fields.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>';
 modal('Edición masiva · '+chosen.length+' trabajadores','<form id="cc-bulk-form" style="display:grid;gap:13px"><p class="muted">Solo se modifican los turnos seleccionados y autorizados. Se respetan los permisos individuales.</p>'+
 '<label class="form-label">Campo a modificar'+choices+'</label><label class="form-label">Nuevo valor<input id="cc-bulk-value" name="value" class="field" required autocomplete="off" placeholder="Nombre de equipo o valor"></label>'+
 '<button class="primary" type="submit">Aplicar a '+chosen.length+' trabajadores</button></form>');
 const field=$('#cc-bulk-field'),value=$('#cc-bulk-value');
 function update(){const k=field.value;value.type=k==='contacted'?'checkbox':['pauseScheduledHours','dietCount','rating'].includes(k)?'number':k.startsWith('pause')?'time':'text';value.required=k!=='contacted';value.placeholder=k==='team'?'Nombre del equipo':k==='vestColor'?'Color de chaleco':'Valor';if(value.type==='number'){value.min=0;value.max=k==='rating'?5:3;value.step=k==='pauseScheduledHours'?'0.5':'1'}else{value.removeAttribute('min');value.removeAttribute('max');value.removeAttribute('step')}}
 field.onchange=update;update();
 $('#cc-bulk-form').onsubmit=async e=>{
  e.preventDefault();
  const k=field.value,v=value.type==='checkbox'?value.checked:value.type==='number'?Number(value.value):value.value;
  try{await api('crew-bulk-control',{field:k,value:v,items:chosen.map(a=>({id:a.id,revision:a.revision}))});
   crewSelectedIds.clear();$('#employee-modal').close();await load();notice('Actualizados '+chosen.length+' trabajadores');
  }catch(ex){error(ex)}
 };
}
function crewAttendanceModal(id){
 const a=crewAllRoster().find(x=>x.id===id);if(!a)return;
 const actions=!a.checkIn?[['in','Registrar entrada']]:!a.checkOut?[['out','Registrar salida'],['undo-in','Anular entrada']]:[['undo-out','Anular salida']];
 modal('Asistencia · '+crewName(a),'<form id="cc-attendance-form" style="display:grid;gap:13px"><p class="muted">El fichaje manual queda registrado con tu usuario, la hora y el motivo. Para asistencia ordinaria utiliza el QR.</p>'+
 '<label class="form-label">Acción<select name="event" class="field">'+actions.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>'+
 '<label class="form-label">Motivo de corrección<textarea name="reason" class="field" maxlength="400" required placeholder="Ej.: QR no disponible en el recinto"></textarea></label>'+
 '<button class="primary" type="submit">Guardar asistencia</button></form>');
 $('#cc-attendance-form').onsubmit=async e=>{e.preventDefault();try{await api('crew-attendance',{id,revision:a.revision,...Object.fromEntries(new FormData(e.target))});$('#employee-modal').close();await load();notice('Asistencia actualizada y auditada')}catch(ex){error(ex)}};
}
function crewPlanningModal(blockId='all'){
 const blocks=crewBlocks(),chosen=blocks.find(b=>b.id===blockId)||blocks[0];
 if(!chosen)return error(new Error('No hay un bloque disponible para planificar.'));
 const list=crewTeamItems(chosen.id),roster=crewServiceRoster().filter(a=>a.blockId===chosen.id);
 const numberFor=name=>roster.filter(a=>a.team===name).length;
 const teams=list.map(t=>'<div class="cc-planning-team"><div><strong>'+esc(t.name)+'</strong><small>'+numberFor(t.name)+' / '+t.capacity+' trabajadores · '+esc(t.vestColor||'Sin chaleco definido')+'</small></div>'+
 '<button type="button" class="secondary" data-action="crew-delete-team" data-id="'+esc(t.id)+'">Eliminar</button></div>').join('');
 const blockOptions=blocks.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===chosen.id?'selected':'')+'>'+esc(b.date+' · '+b.serviceType+' · '+b.start+'–'+b.end)+'</option>').join('');
 modal('Planificar equipos · '+chosen.serviceType,'<label class="form-label">Día y turno<select class="field" id="cc-plan-block">'+blockOptions+'</select></label>'+
 '<div class="cc-planning-teams">'+(teams||'<p class="muted">Todavía no hay equipos definidos para este bloque.</p>')+'</div>'+
 '<form id="cc-team-create" style="display:grid;gap:11px"><label class="form-label">Nuevo equipo<input class="field" name="name" placeholder="Principal, Secundario, Luces..." required maxlength="100"></label>'+
 '<div class="crew-filters"><label class="form-label">Personal requerido<input class="field" name="capacity" type="number" min="1" max="200" value="10"></label>'+
 '<label class="form-label">Chaleco<input class="field" name="vestColor" maxlength="30" placeholder="Naranja"></label></div>'+
 '<button type="submit" class="primary">Crear equipo</button></form>'+
 '<div class="actions-row" style="margin-top:15px">'+btn('crew-auto-teams','Distribuir personal sin equipo',chosen.id,'primary')+'</div>'+
 '<p class="muted">La distribución automática no cambia a Crew Head ni a Forklifter. Puedes asignar cualquier equipo manualmente desde la ficha del trabajador.</p>');
 $('#cc-plan-block').onchange=e=>crewPlanningModal(e.target.value);
 $('#cc-team-create').onsubmit=async e=>{
  e.preventDefault();try{await api('crew-team-save',{record:{blockId:chosen.id,...Object.fromEntries(new FormData(e.target))}});await load();crewPlanningModal(chosen.id);notice('Equipo creado')}catch(ex){error(ex)}
 };
}
async function crewAutoTeams(blockId){
 const teams=crewTeamItems(blockId),workers=crewServiceRoster().filter(a=>a.blockId===blockId);
 if(!teams.length)return error(new Error('Define primero al menos un equipo.'));
 const person=crewAuthorizedWorkers(),protectedWorker=a=>{
  const spec=(person.find(x=>x.id===a.workerId)?.specialty||a.role||'').toUpperCase();
  return /CREW\s*HEAD|FORKLIFT/.test(spec);
 };
 const target=workers.filter(a=>!a.team&&!protectedWorker(a));
 if(!target.length)return notice('No queda personal sin equipo que pueda distribuirse automáticamente.');
 const remaining=new Map(teams.map(t=>[t.name,Math.max(0,t.capacity-workers.filter(a=>a.team===t.name).length)]));
 const allocation=new Map(teams.map(t=>[t.name,[]]));
 for(const worker of target){
  const team=[...remaining].filter(([_,count])=>count>0).sort((a,b)=>b[1]-a[1])[0];
  if(!team)break;allocation.get(team[0]).push(worker);remaining.set(team[0],team[1]-1);
 }
 const total=[...allocation.values()].reduce((n,v)=>n+v.length,0);
 if(!total)return error(new Error('Todos los equipos están completos.'));
 try{
  for(const [name,group] of allocation)if(group.length){
   const assigned=await api('crew-bulk-control',{field:'team',value:name,items:group.map(a=>({id:a.id,revision:a.revision}))});
   const vestColor=teams.find(t=>t.name===name)?.vestColor;
   if(vestColor)await api('crew-bulk-control',{field:'vestColor',value:vestColor,items:assigned.records.map(a=>({id:a.id,revision:a.revision}))});
  }
  await load();crewPlanningModal(blockId);notice('Asignados '+total+' trabajadores a sus equipos');
 }catch(ex){error(ex)}
}
function crewTeamModal(id){
 const a=(state.coordinatorRoster||[]).find(x=>x.id===id);if(!a)return;
 modal('Equipo del trabajador','<form id="crew-team-form" style="display:grid;gap:12px"><label class="form-label">Equipo / escenario<input class="field" name="team" maxlength="100" value="'+esc(a.team||'')+'"></label><button class="primary" type="submit">Guardar equipo</button></form>');
 $('#crew-team-form').onsubmit=async e=>{e.preventDefault();try{await api('coordinator-control',{id,revision:a.revision,field:'team',value:e.target.elements.team.value});$('#employee-modal').close();await load();notice('Equipo actualizado')}catch(ex){error(ex)}};
}
function crewOperationalModal(id){
 const a=(state.coordinatorRoster||[]).find(x=>x.id===id);if(!a)return;
 modal('Control operativo','<form id="crew-details-form" style="display:grid;gap:12px"><p class="muted">Estos ajustes operativos no sustituyen la liquidación laboral.</p>'+
 '<label class="form-label">Chaleco<input class="field" name="vestColor" maxlength="30" value="'+esc(a.vestColor||'')+'"></label>'+
 '<label class="form-label">Horas de pausa previstas<select class="field" name="pauseScheduledHours">'+[0,1,2,3].map(n=>'<option value="'+n+'" '+(Number(a.pauseScheduledHours)===n?'selected':'')+'>'+n+' h</option>').join('')+'</select></label>'+
 '<label class="form-label">Dietas<select class="field" name="dietCount">'+[0,1,2,3].map(n=>'<option value="'+n+'" '+(Number(a.dietCount)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
 '<label class="form-label">Valoración (0–5)<select class="field" name="rating">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'" '+(Number(a.rating)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button class="primary" type="submit">Guardar control operativo</button></form>');
 $('#crew-details-form').onsubmit=async ev=>{
  ev.preventDefault();const data=Object.fromEntries(new FormData(ev.target));
  try{
   let revision=a.revision;
   for(const [field,value] of Object.entries(data)){
    const result=await api('coordinator-control',{id,revision,field,value:field==='vestColor'?value:Number(value)});
    revision=result.record.revision;
   }
   $('#employee-modal').close();await load();notice('Control operativo guardado');
  }catch(e){error(e)}
 };
}
function crewLeadBlockEditor(blockId){
 const block=(state.coordinatorBlocks||[]).find(b=>b.id===blockId&&b.lead);if(!block)return;
 modal('Crew Head · gestionar bloque','<form id="crew-block-form" style="display:grid;gap:12px"><div class="notice">'+esc(block.date+' · '+block.serviceType)+'<p>Solo puedes modificar el tipo de servicio y equipo del bloque autorizado. Las horas de cada trabajador se modifican desde su ficha en Crew Control.</p></div>'+
 '<label class="form-label">Tipo de servicio<input class="field" name="serviceType" required maxlength="150" value="'+esc(block.serviceType)+'"></label>'+
 '<label class="form-label">Equipo / escenario<input class="field" name="team" maxlength="100" value="'+esc(block.team||'')+'"></label>'+
 '<button type="submit" class="primary">Guardar bloque</button></form>');
 $('#crew-block-form').onsubmit=async e=>{e.preventDefault();try{await api('service-block-lead-update',{id:block.id,revision:block.revision,...Object.fromEntries(new FormData(e.target))});$('#employee-modal').close();await load();notice('Bloque actualizado')}catch(ex){error(ex)}};
}
function crewDelegateModal(blockId){
 const block=(state.coordinatorBlocks||[]).find(b=>b.id===blockId&&b.lead);if(!block)return;
 const roster=(state.coordinatorRoster||[]).filter(a=>a.blockId===blockId),allowedIds=new Set(roster.map(a=>a.workerId));
 const candidates=(state.coordinatorCandidates||[]).filter(u=>allowedIds.has(u.workerId));
 const operators=block.operators||[];
 modal('Coordinadores de '+block.serviceType,'<div class="notice">'+esc(block.date+' · '+block.serviceType)+'<p>Como Crew Head puedes designar coordinadores normales de este bloque, pero no conceder permisos sobre otros turnos.</p></div>'+
 operators.filter(o=>o.kind==='coordinator').map(o=>'<div class="line"><strong>'+esc((state.coordinatorCandidates||[]).find(u=>u.id===o.userId)?.name||'Coordinador')+'</strong>'+btn('crew-remove-delegate','Quitar',o.id)+'</div>').join('')+
 '<form id="crew-delegate-form" style="display:grid;gap:13px"><label class="form-label">Trabajador del bloque<select class="field" name="userId" required><option value="">Seleccionar</option>'+
 candidates.filter(u=>!operators.some(o=>o.userId===u.id)).map(u=>'<option value="'+esc(u.id)+'">'+esc(u.name)+'</option>').join('')+'</select></label><button class="primary" type="submit">Añadir coordinador normal</button></form>');
 $('#crew-delegate-form').onsubmit=async e=>{e.preventDefault();try{await api('service-block-operator-save',{record:{blockId,userId:e.target.elements.userId.value,kind:'coordinator'}});$('#employee-modal').close();await load();notice('Coordinador añadido')}catch(err){error(err)}};
}
const tel=n=>'<a class="cp-tel" href="tel:+34'+n.replace(/[^\d]/g,'')+'">'+esc(n)+'</a>';
function companyPage(){
 const link=(u,l)=>'<a class="cp-link" href="'+u+'" target="_blank" rel="noopener"><span>'+esc(l)+'</span><b>↗</b></a>';
 const row=(l,v)=>'<div class="cp-row"><span>'+esc(l)+'</span><strong>'+v+'</strong></div>';
 const center=(n,addr,h,ph)=>'<div class="cp-center"><strong>'+esc(n)+'</strong><span>'+esc(addr)+'</span>'+(h?'<small>'+esc(h)+'</small>':'')+(ph?tel(ph):'')+'</div>';
 $('#employee-content').innerHTML='<div class="section-title"><h2>Datos empresa</h2></div>'+
 '<div class="cp-grid">'+
 '<div class="panel cp-card"><h3>Documentación</h3>'+link('https://servicios.penny-wise.es/proyectos/area-empleado/BCN/protocolos-acoso','Carpeta Protocolos Acoso')+link('https://servicios.penny-wise.es/proyectos/area-empleado/BCN/ver-tutorial/74','Política de prevención PennyWise')+link('https://servicios.penny-wise.es/proyectos/area-empleado/BCN/ver-tutorial/3','Normativa PennyWise BCN2026')+'</div>'+
 '<div class="panel cp-card"><h3>Información de contacto Penny Wise</h3>'+
  row('Dirección','C/ Zamora, 45-47 3º 4ª. 08005 Barcelona')+row('Horario','Lunes a viernes de 09:30 a 14:00 y de 15:00 a 18:00 h')+row('Teléfono',tel('93 207 00 53'))+
  row('Teléfono de guardia (solo urgencias)',tel('670 514 308'))+row('Captación y formación',tel('616 263 922'))+row('Departamento laboral',tel('607 084 726'))+'</div>'+
 '<div class="panel cp-card"><h3>Móviles coordinadores de servicio</h3>'+[['Álvaro','664 690 034'],['Carlos','626 564 811'],['Fran','673 642 431'],['Blai','671 455 729']].map(([n,t])=>row(n,tel(t))).join('')+'</div>'+
 '<div class="panel cp-card cp-alert"><h3>En caso de accidente</h3><p>Avisa al <b>móvil de guardia de Penny Wise</b>: '+tel('670 514 308')+'</p>'+
  row('Mutua de accidentes de trabajo','Asepeyo')+row('Asepeyo 24 h',tel('900 151 000'))+'<p class="muted">Atención 24 horas para consultar el centro asistencial más cercano y/o solicitar una ambulancia.</p>'+link('https://www.asepeyo.es/red-de-delegaciones/','Red de centros asistenciales · Asepeyo')+'</div>'+
 '</div>'+
 '<div class="panel cp-card"><h3>Centros asistenciales Asepeyo</h3><div class="cp-regions">'+
  '<div><h4>Barcelona</h4>'+center('Centro asistencial · Urgencias 24 h y festivos','Vía Augusta, 18. 08006 Barcelona','Servicio de urgencias y derivación para atención oftalmológica','')+center('C/ Casp, 76','Barcelona','L a V de 8:00 a 20:00','933 429 340')+center('Avenida Meridiana, 235','Barcelona','L a V de 8:00 a 20:00','932 435 910')+center('Avenida de Roma, 12','Barcelona','L a V de 8:00 a 20:00','932 261 585')+'</div>'+
  '<div><h4>Tarragona</h4>'+center('Av. de Catalunya, 43-45','43002 Tarragona','L a V de 8:00 a 20:00','977 221 212')+center('Oftalmología · Hospital de Sant Pau i Santa Tecla','C/ Rambla Vella, s/n, Tarragona','24 h y festivos','977 310 300')+center('Hospital Sant Joan de Reus · Urgencias','Av. del Dr. Josep Laporte, 1. 43204 Reus (Tarragona)','24 h y festivos','977 310 300')+'</div>'+
  '<div><h4>Lleida</h4>'+center('C/ Humbert Torres, 10','25008 Lleida','L a V de 8:00 a 20:00','973 234 056')+center('Área hospitalaria · Urgencias','C/ Bisbe Messeguer, 3. 25003 Lleida','24 h y festivos','973 266 100')+center('Oftalmología','Acudir a centro público de salud','','')+'</div>'+
 '</div></div>';
}
/* v204 · Formación: cursos asignados con presentación y test final */
const myCourseRes=id=>(state.courseResults||[]).find(r=>r.courseId===id);
const courseAppt=c=>c.kind&&c.kind!=='online';
const courseWhenTxt=c=>c.date?new Date(c.date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+(c.start?' · '+c.start+(c.end?'–'+c.end:''):''):'';
function courseState(c){const r=myCourseRes(c.id);if(courseAppt(c)){if(r?.attendedAt)return ['ok','Completada'];if(r?.noShowAt)return ['bad','No asististe'];if(r?.rsvp==='yes')return ['seen','Asistencia confirmada'];if(r?.rsvp==='no')return ['bad','Has dicho que no puedes'];return ['todo','Confirma tu asistencia'];}if(r?.passedAt)return ['ok','Aprobado · '+r.bestScore+' %'];const last=(r?.attempts||[]).at(-1);if(last)return ['bad','No superado · '+last.score+' %'];if(r?.viewedAt)return ['seen','Falta el test'];return ['todo','Pendiente'];}
function pendingCourses(){return (state.courses||[]).filter(c=>!myCourseRes(c.id)?.passedAt);}
/* v217 · Incidencias: las mías (de un servicio, generales, con compañeros o de la app), mis bajas con su resolución y, si coordino, las que suben mis trabajadores */
let incTab='mine';
const INC_SCOPE={service:['Servicio','briefcase'],general:['General','info'],colleagues:['Compañeros','users'],software:['App / software','phone']};
const INC_ICON={service:'M4 8h16v11H4z M9 8V5h6v3',general:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 8v5 M12 16h.01',colleagues:'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M2 21c0-4 3-6 7-6s7 2 7 6 M17 11a3 3 0 1 0 0-6 M22 20c0-3-2-5-5-5',software:'M7 2h10v20H7z M11 18h2'};
const incSvg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(INC_ICON[k]||INC_ICON.general)+'"/></svg>';
const incWhen=t=>t?new Date(t).toLocaleString('es-ES',{timeZone:TZ,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'';
function incStatus(i){if(i.status==='resolved')return ['Resuelta','ok'];if(i.question)return ['Pendiente de tu respuesta','ask'];if(!i.analyzed)return ['Revisando…','wait'];return i.toOffice?['En gestión','office']:['Registrada','neutral'];}
const WD_ST={open:['Pendiente de revisar','wait'],removed:['Aceptada · falta valorar','office'],justified:['Aceptada · justificada','ok'],unjustified:['No justificada · no presentado','bad'],declined:['Rechazada · sigues en el turno','bad'],replaced:['Aceptada · sustituido','ok'],cancelled:['Anulada por ti','neutral']};
function incidentsPage(){
 const mine=state.myIncidents||[],wds=state.myWithdrawals||[],coord=hasCoordination()?(state.incidents||[]).filter(i=>i.source==='worker'):[];
 const tabs=[['mine','Mis incidencias',mine.filter(i=>i.question).length],['bajas','Mis bajas',wds.filter(w=>w.needProof).length],...(coord.length||hasCoordination()?[['coord','De mi coordinación',coord.filter(i=>i.status!=='resolved').length]]:[])];
 if(!tabs.some(t=>t[0]===incTab))incTab='mine';
 const card=(i,coordView)=>{const [lab,cls]=incStatus(i),sc=i.scope||'service';return '<article class="inc-card"><div class="inc-top"><span class="inc-ic '+sc+'">'+incSvg(sc)+'</span><div class="grow"><b>'+esc(INC_SCOPE[sc]?.[0]||'Incidencia')+(i.service?' · '+esc(i.service):'')+(i.colleague?' · '+esc(i.colleague):'')+'</b><small>'+(coordView?esc(coordWorkerName(i.reporterWorkerId))+' · ':'')+esc(incWhen(i.createdAt))+'</small></div><span class="inc-st '+cls+'">'+lab+'</span></div><p class="inc-desc">'+esc(i.description)+'</p>'+
  (i.question&&!coordView?'<form class="inc-q" data-id="'+esc(i.id)+'"><p><b>Necesitamos un detalle:</b> '+esc(i.question)+'</p><textarea name="answer" rows="2" maxlength="1500" required placeholder="Tu respuesta…"></textarea><button class="primary" type="submit">Responder</button></form>':'')+
  (i.answer&&!i.question&&!coordView?'<p class="inc-ans">Tu respuesta: '+esc(i.answer)+'</p>':'')+
  ((i.fileIds||[]).length?'<div class="inc-files">'+i.fileIds.map((f,n)=>'<a class="inc-photo" href="/api/office/document?id='+encodeURIComponent(f)+'" target="_blank" rel="noopener">📎 Archivo '+(n+1)+'</a>').join('')+'</div>':'')+'</article>';};
 const wdCard=w=>{const [lab,cls]=w.needProof?['Falta tu justificante','ask']:(WD_ST[w.status]||[w.status,'neutral']);return '<article class="inc-card"><div class="inc-top"><span class="inc-ic baja">'+incSvg('general')+'</span><div class="grow"><b>'+esc(w.service)+'</b><small>'+esc(human(w.date)+' '+w.start+'–'+w.end+' · pedida '+incWhen(w.createdAt))+'</small></div><span class="inc-st '+cls+'">'+lab+'</span></div><p class="inc-desc"><b>'+esc(w.category||'')+'</b> — '+esc(w.reason||'')+(w.hasProof?' · 📎 justificante enviado':'')+'</p>'+(w.motive?'<p class="inc-ai">'+'<b>Resolución:</b> '+esc(w.motive)+'</p>':'')+(w.needProof?'<button class="primary inc-btn" data-action="wd-proof" data-id="'+esc(w.id)+'">📎 Adjuntar justificante</button>':'')+'</article>';};
 const body=incTab==='mine'?(mine.map(i=>card(i)).join('')||'<div class="empty-state"><p>No has subido ninguna incidencia. Si pasa algo en un servicio, con un compañero o con la app, cuéntalo aquí.</p></div>'):
  incTab==='bajas'?(wds.map(wdCard).join('')||'<div class="empty-state"><p>No has pedido ninguna baja.</p></div>'):
  (coord.map(i=>card(i,true)).join('')||'<div class="empty-state"><p>Tus trabajadores no han subido incidencias de tus servicios.</p></div>');
 $('#employee-content').innerHTML='<div class="section-title inc-head"><h2>Incidencias</h2><button class="primary" data-action="inc-new">+ Nueva incidencia</button></div><div class="inc-tabs">'+tabs.map(([k,l,n])=>'<button data-action="inc-tab" data-id="'+k+'" class="'+(incTab===k?'on':'')+'">'+esc(l)+(n?'<b>'+n+'</b>':'')+'</button>').join('')+'</div><div class="inc-list">'+body+'</div>'+(incTab==='mine'?'<p class="muted compact inc-foot">Todas las incidencias se revisan. Las de compañeros y las de la app son confidenciales.</p>':'');
 document.querySelectorAll('.inc-q').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{await api('incident-ai-answer',{id:f.dataset.id,answer:f.elements.answer.value.trim()});await load();notice('Respuesta enviada.');}catch(ex){b.disabled=false;error(ex)}});
}
function incNewModal(pre=''){
 const t=today(),from=new Date(Date.now()-60*864e5).toISOString().slice(0,10);
 const svs=[...new Map(myAssignments().filter(a=>a.status!=='rejected'&&a.date>=from).sort((a,b)=>Math.abs(Date.parse(a.date)-Date.parse(t))-Math.abs(Date.parse(b.date)-Date.parse(t))).map(a=>[a.serviceId,a])).values()].slice(0,25);
 modal('Nueva incidencia','<form id="inc-form" style="display:grid;gap:12px"><div class="inc-scopes">'+Object.entries(INC_SCOPE).map(([k,[l]])=>'<label><input type="radio" name="scope" value="'+k+'"'+((pre||'service')===k?' checked':'')+'><span>'+incSvg(k)+l+'</span></label>').join('')+'</div>'+
  '<label class="form-label inc-f-svc">Servicio<select class="field" name="serviceId"><option value="">Elige el servicio…</option>'+svs.map(a=>'<option value="'+esc(a.serviceId)+'">'+esc((service(a.serviceId).name||'Servicio')+' · '+human(a.date))+'</option>').join('')+'</select></label>'+
  '<label class="form-label inc-f-col" hidden>Compañero/a (opcional)<input class="field" name="colleague" maxlength="120" placeholder="Nombre"></label>'+
  '<label class="form-label">¿Qué ha pasado?<textarea class="field" name="description" required maxlength="2000" rows="5" placeholder="Explícalo con detalle: qué, cuándo y dónde"></textarea></label>'+
  '<label class="form-label">Archivos (opcional) · fotos o PDF, hasta 5<input class="field" type="file" name="files" multiple accept="image/jpeg,image/png,application/pdf"></label><button class="primary" type="submit">Enviar incidencia</button></form>');
 const f=$('#inc-form'),sync=()=>{const sc=f.elements.scope.value;f.querySelector('.inc-f-svc').hidden=!(sc==='service'||sc==='colleagues');f.querySelector('.inc-f-svc select').required=sc==='service';f.querySelector('.inc-f-svc').firstChild.textContent=sc==='colleagues'?'Servicio (opcional)':'Servicio';f.querySelector('.inc-f-col').hidden=sc!=='colleagues';f.elements.description.placeholder=sc==='software'?'¿Qué falla en la app? ¿En qué pantalla? ¿Qué mensaje sale?':'Explícalo con detalle: qué, cuándo y dónde';};
 f.addEventListener('change',sync);sync();
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;try{const sc=f.elements.scope.value;const fileIds=[];const files=[...f.elements.files.files];if(files.length>5)throw new Error('Puedes adjuntar hasta 5 archivos.');
   for(const file of files){if(file.size>5*1024*1024)throw new Error('Cada archivo debe ocupar menos de 5 MB.');const content=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=()=>rej(new Error('No se ha podido leer el archivo.'));fr.readAsDataURL(file);});let name=file.name||'foto';if(!/\.(pdf|png|jpe?g)$/i.test(name))name+=file.type==='application/pdf'?'.pdf':file.type==='image/png'?'.png':'.jpg';const id_=(await api('employee-document-upload',{name,content,type:'other',notes:'Incidencia'})).record?.id;if(id_)fileIds.push(id_);}
   await api('worker-incident',{scope:sc,serviceId:f.elements.serviceId.value,colleague:f.elements.colleague.value.trim(),description:f.elements.description.value.trim(),device:sc==='software'?navigator.userAgent.slice(0,200):'',fileIds});
   $('#employee-modal').close();incTab='mine';page='incidents';await load();notice('Incidencia enviada.');}catch(ex){b.disabled=false;error(ex)}};
}
function trainingPage(){
 const cs=(state.courses||[]).slice().sort((a,b)=>(myCourseRes(a.id)?.passedAt?1:0)-(myCourseRes(b.id)?.passedAt?1:0)||(b.default?1:0)-(a.default?1:0));
 const docs=list('documents').filter(d=>d.type==='training'),acks=state.trainingAcks||[];
 $('#employee-content').innerHTML='<div class="section-title"><h2>Formación</h2></div>'+
  (cs.length?'<div class="tc-list">'+cs.map(c=>{const [k,l]=courseState(c),r=myCourseRes(c.id);return '<button type="button" class="tc-card '+k+'" data-action="course-open" data-id="'+esc(c.id)+'"><span class="tc-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z M6 11.2v4.8c3.5 2.6 8.5 2.6 12 0v-4.8 M22 9v6"/></svg></span><span class="grow"><b>'+(c.kind==='medical'?'🩺 ':'')+esc(c.name)+'</b><small>'+(courseAppt(c)?esc((c.kind==='medical'?'Cita médica · ':'Presencial · ')+courseWhenTxt(c)+(c.place?' · '+c.place:'')):(c.default?'Obligatorio · ':'')+(c.questions||[]).length+((c.questions||[]).length===1?' pregunta':' preguntas')+' · aprueba con '+(c.passScore||70)+' %')+'</small>'+((c.categories||[]).length&&k!=='ok'?'<small class="tc-unlock">Desbloquea: '+esc(c.categories.join(', '))+'</small>':'')+'<span class="tc-st '+k+'">'+esc(l)+'</span></span><span class="tc-go">'+(k==='ok'?'✓':'›')+'</span></button>';}).join('')+'</div>':'<div class="empty">No tienes cursos asignados.</div>')+
  (docs.length?box('Documentos de formación',docs.map(d=>'<div class="document"><div><strong>'+esc(d.name)+'</strong><br><small>'+human(d.createdAt.slice(0,10))+' · '+(acks.some(a=>a.documentId===d.id)?'Leída':'Pendiente')+'</small></div><div class="actions-row"><a class="secondary" style="display:inline-flex;align-items:center" href="/api/office/document?id='+encodeURIComponent(d.id)+'">Descargar</a>'+(!acks.some(a=>a.documentId===d.id)?btn('training-ack','Marcar como leída',d.id,'primary'):'')+'</div></div>').join('')):'');
}
function courseOpen(id){const c=(state.courses||[]).find(x=>x.id===id);if(!c)return;
 if(courseAppt(c)){const r=myCourseRes(c.id),[k,l]=courseState(c),maps=c.address||c.place?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([c.place,c.address].filter(Boolean).join(', ')):'';
  return modal(c.name,'<div class="tc-detail"><div class="tc-appt"><span class="tc-appt-ic">'+(c.kind==='medical'?'🩺':'🎓')+'</span><div class="grow"><b>'+esc(c.kind==='medical'?'Cita médica':'Formación presencial')+'</b><small>'+esc(courseWhenTxt(c))+'</small>'+(c.place?'<small>'+esc(c.place)+'</small>':'')+(c.address?'<small>'+esc(c.address)+'</small>':'')+'</div></div>'+(c.description?'<p class="tc-desc">'+esc(c.description)+'</p>':'')+((c.categories||[]).length?'<p class="tc-unlock">Al completarla se te abrirán: <b>'+esc(c.categories.join(', '))+'</b></p>':'')+
   '<div class="actions-row tc-rsvp">'+(r?.attendedAt?'':btn('course-rsvp-no','No puedo ir',c.id,r?.rsvp==='no'?'danger':'')+btn('course-rsvp-yes',r?.rsvp==='yes'?'✓ Asistiré':'Confirmar asistencia',c.id,'primary'))+(maps?'<a class="secondary" href="'+esc(maps)+'" target="_blank" rel="noopener">Cómo llegar</a>':'')+'</div><p class="tc-status '+k+'">'+esc(l)+'</p></div>');}const r=myCourseRes(c.id),[k,l]=courseState(c),seen=!!r?.viewedAt;
 modal(c.name,'<div class="tc-detail">'+(c.description?'<p class="tc-desc">'+esc(c.description)+'</p>':'')+
  '<div class="tc-step '+(seen?'done':'cur')+'"><span class="tc-n">'+(seen?'✓':'1')+'</span><div class="grow"><b>Mira la presentación</b><small>'+(c.file?esc(c.file.name):'Este curso aún no tiene presentación')+'</small></div>'+(c.file?'<a class="'+(seen?'secondary':'primary')+'" href="/api/office/course-file?id='+encodeURIComponent(c.id)+'" target="_blank" rel="noopener" data-course-view="'+esc(c.id)+'">'+(seen?'Volver a ver':'Abrir')+'</a>':'')+'</div>'+
  '<div class="tc-step '+(k==='ok'?'done':(seen||!c.file)?'cur':'')+'"><span class="tc-n">'+(k==='ok'?'✓':'2')+'</span><div class="grow"><b>Haz el test</b><small>'+(c.questions||[]).length+((c.questions||[]).length===1?' pregunta':' preguntas')+' · necesitas un '+(c.passScore||70)+' %'+(r?.attempts?.length?' · '+r.attempts.length+' intento(s)':'')+'</small></div>'+((c.questions||[]).length?btn('course-test',k==='ok'?'Repetir':k==='bad'?'Reintentar':'Empezar',c.id,(seen||!c.file)?'primary':''):'')+'</div>'+
  '<p class="tc-status '+k+'">'+esc(l)+'</p></div>');}
let courseAns=[];
function courseTest(id){const c=(state.courses||[]).find(x=>x.id===id);if(!c)return;courseAns=new Array((c.questions||[]).length).fill(null);
 modal('Test · '+c.name,'<form id="course-test" class="tc-test">'+c.questions.map((q,i)=>'<fieldset class="tc-q"><legend><span>'+(i+1)+'</span>'+esc(q.q)+'</legend>'+q.options.map((o,j)=>'<label class="tc-opt"><input type="radio" name="q'+i+'" value="'+j+'" required><span>'+esc(o)+'</span></label>').join('')+'</fieldset>').join('')+'<button class="primary tc-send" type="submit">Enviar respuestas</button></form>');
 const f=$('#course-test');f.onsubmit=async e=>{e.preventDefault();const answers=c.questions.map((q,i)=>Number((f.querySelector('input[name=q'+i+']:checked')||{}).value));const b=f.querySelector('.tc-send');b.disabled=true;
  try{const r=await api('course-submit',{courseId:c.id,answers});const g=r.result;await load();
   modal(g.passed?'¡Aprobado! 🎉':'Casi…','<div class="tc-result '+(g.passed?'ok':'bad')+'"><div class="tc-score">'+g.score+' %</div><p>'+g.correctCount+' de '+g.total+' respuestas correctas.'+(g.passed?' Has superado el curso «'+esc(c.name)+'».':' Necesitas un '+(c.passScore||70)+' %. Repasa la presentación y vuelve a intentarlo.')+'</p>'+(g.passed&&g.unlocked?.length?'<p class="tc-unlock">🎉 Se te han abierto: <b>'+esc(g.unlocked.join(', '))+'</b></p>':'')+(g.wrong.length&&!g.passed?'<small>Revisa las preguntas: '+g.wrong.map(i=>i+1).join(', ')+'</small>':'')+'<div class="actions-row">'+(g.passed?btn('go-training','Ver mis cursos','','primary'):btn('course-open','Volver al curso',c.id)+btn('course-test','Reintentar',c.id,'primary'))+'</div></div>');
  }catch(ex){b.disabled=false;error(ex);}};}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-course-view]');if(!a)return;const id=a.dataset.courseView;if(!myCourseRes(id)?.viewedAt)api('course-view',{courseId:id}).then(()=>load()).catch(()=>{});},true);
function contractsPage(){
 const t=today(),docs=list('documents').filter(d=>d.type==='contract').sort((a,b)=>(b.periodStart||b.createdAt||'').localeCompare(a.periodStart||a.createdAt||''));
 const st=d=>d.periodStart&&d.periodStart>t?['pending','Próximo']:d.periodEnd&&d.periodEnd<t?['rejected','Finalizado']:['confirmed','Vigente'];
 const cur=docs.find(d=>st(d)[1]==='Vigente');
 $('#employee-content').innerHTML='<div class="section-title"><h2>Contratos</h2></div>'+
 (cur?'<div class="panel contract-current"><span class="eyebrow">CONTRATO VIGENTE</span><h3>'+esc(cur.contractKind||'Contrato')+'</h3><p class="muted">'+(cur.periodStart?'Desde el '+human(cur.periodStart):'')+(cur.periodEnd?' hasta el '+human(cur.periodEnd):' · sin fecha de fin')+'</p><a class="primary btn-link" href="/api/office/document?id='+encodeURIComponent(cur.id)+'">Descargar contrato</a></div>':'')+
 box('Todos mis contratos',docs.length?docs.map(d=>{const [tone,l]=st(d);return '<div class="document"><div><strong>'+esc(d.contractKind||d.name)+'</strong> <span class="badge '+tone+'">'+l+'</span><br><small>'+(d.periodStart?human(d.periodStart):'—')+' → '+(d.periodEnd?human(d.periodEnd):'Indefinido')+' · '+esc(d.name)+'</small></div><a href="/api/office/document?id='+encodeURIComponent(d.id)+'">Descargar</a></div>'}).join(''):'<div class="empty">No hay contratos cargados en tu ficha.</div>');
}

const guides=[
 ['Fichaje','Entrada: muestra tu QR al coordinador o Crew Head (caduca a los 90 s); si no hay, ficha con tu ubicación. Salida: siempre con tu ubicación.'],
 ['Gestión de coordinación','En Coordinación, selecciona el servicio asignado, consulta el personal y valida los QR. Solo puedes gestionar los servicios que coordinas.'],
 ['Operativa Crew Head','Consulta la asistencia de cada equipo y corrige horarios dentro de las funciones autorizadas. Comunica las incidencias por Mensajes.'],
 ['Documentación','Descarga tus contratos, fichas y certificados desde Documentación y Contratos.'],
 ['Disponibilidad','Marca tu disponibilidad por día o define horarios semanales habituales.'],
 ['Liquidaciones','Consulta los importes brutos por servicio y los periodos confirmados, antes de retenciones.']
];
function employeePhotoModal(){
 modal('Fotografía de perfil','<div class="pc"><p class="muted">Elige una foto, encuádrala arrastrando y usa el zoom. Se guardará en círculo.</p>'+
  '<label class="pc-pick"><input type="file" id="pc-file" accept="image/png,image/jpeg,image/webp,image/heic"><span>Elegir foto</span></label>'+
  '<div class="pc-stage" id="pc-stage" hidden><canvas id="pc-canvas" width="560" height="560"></canvas><div class="pc-mask"></div></div>'+
  '<label class="pc-zoom" id="pc-zoomwrap" hidden><span>Zoom</span><input type="range" id="pc-zoom" min="1" max="4" step="0.01" value="1"></label>'+
  '<div class="actions-row"><button type="button" class="primary" id="pc-save" disabled>Guardar foto</button><button type="button" data-action="modal-close-x">Cancelar</button></div></div>');
 const cv=$('#pc-canvas'),ctx=cv.getContext('2d'),S=cv.width;let img=null,base=1,zoom=1,ox=0,oy=0;
 const clamp=()=>{const w=img.width*base*zoom,h=img.height*base*zoom;ox=Math.min(0,Math.max(S-w,ox));oy=Math.min(0,Math.max(S-h,oy));};
 const draw=()=>{if(!img)return;clamp();ctx.fillStyle='#fff';ctx.fillRect(0,0,S,S);ctx.drawImage(img,ox,oy,img.width*base*zoom,img.height*base*zoom);};
 $('#pc-file').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>15*1024*1024)return error(new Error('La foto es demasiado grande (máx. 15 MB).'));
  const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{img=im;base=S/Math.min(im.width,im.height);zoom=1;$('#pc-zoom').value=1;ox=(S-im.width*base)/2;oy=(S-im.height*base)/2;$('#pc-stage').hidden=false;$('#pc-zoomwrap').hidden=false;$('#pc-save').disabled=false;draw();};im.onerror=()=>error(new Error('No se pudo abrir la imagen. Usa JPEG o PNG.'));im.src=url;};
 $('#pc-zoom').oninput=e=>{if(!img)return;const z=Number(e.target.value),c=S/2,k=z/zoom;ox=c-(c-ox)*k;oy=c-(c-oy)*k;zoom=z;draw();};
 let drag=null;const scale=()=>S/cv.getBoundingClientRect().width;
 cv.onpointerdown=e=>{if(!img)return;drag={x:e.clientX,y:e.clientY,ox,oy};cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(!drag)return;const k=scale();ox=drag.ox+(e.clientX-drag.x)*k;oy=drag.oy+(e.clientY-drag.y)*k;draw();};
 cv.onpointerup=cv.onpointercancel=()=>{drag=null};
 cv.onwheel=e=>{if(!img)return;e.preventDefault();const z=Math.min(4,Math.max(1,zoom*(e.deltaY<0?1.06:1/1.06)));$('#pc-zoom').value=z;$('#pc-zoom').oninput({target:{value:z}});};
 $('#pc-save').onclick=async()=>{if(!img)return;const out=document.createElement('canvas');out.width=out.height=480;const o=out.getContext('2d');o.fillStyle='#fff';o.fillRect(0,0,480,480);o.drawImage(cv,0,0,480,480);
  const content=out.toDataURL('image/jpeg',0.88).split(',')[1];$('#pc-save').disabled=true;
  try{await api('employee-photo-upload',{mime:'image/jpeg',content});photoVer=Date.now();photoChanged=false;$('#employee-modal').close();await load();notice('Fotografía guardada');}catch(err){$('#pc-save').disabled=false;error(err)}};
}
let photoVer=Date.now(),photoChanged=false;
function photoUrl(){return '/api/office/employee-photo?workerId='+encodeURIComponent(state.user.workerId)+'&v='+(state.photoVersion&&!photoChanged?state.photoVersion:photoVer)}
function initialsOf(n){return esc(String(n||'').split(' ').slice(0,2).map(x=>x.charAt(0)).join('').toUpperCase())}
function renderTopAvatar(){
 const head=document.querySelector('header.top');if(!head)return;head.querySelector('.session-pill')?.remove();
 let b=$('#emp-top-avatar');if(!b){b=document.createElement('button');b.id='emp-top-avatar';b.type='button';b.className='emp-top-avatar';b.dataset.page='profile';head.appendChild(b);}
 b.title=state.user.name+' · Mi ficha';b.setAttribute('aria-label','Mi ficha');
 b.innerHTML=state.hasProfilePhoto?'<img alt="" src="'+photoUrl()+'">':'<span>'+initialsOf(state.user.name)+'</span>';
}
function extendedProfile(){
 const p=state.profile||{};
 const controls=[['nationality','Nacionalidad'],['postalCode','Código postal'],['city','Ciudad'],['province','Provincia'],['country','País'],['shirtSize','Talla de camiseta'],['drivingLicense','Carnet de conducir'],['ownVehicle','Vehículo propio'],['languages','Idiomas (separados por coma)'],['skills','Carnets y conocimientos (separados por coma)'],['education','Estudios (separados por coma)']];
 const fields=controls.map(([k,label])=>'<label class="form-label">'+esc(label)+'<input class="field" name="'+k+'" value="'+esc(Array.isArray(p[k])?p[k].join(', '):p[k]||'')+'"></label>').join('');
 modal('Editar mi perfil', '<form id="employee-profile-form" style="display:grid;gap:12px;grid-template-columns:1fr 1fr">'+fields+'<button class="primary" style="grid-column:1/-1" type="submit">Guardar cambios</button></form>');
 $('#employee-profile-form').onsubmit=async ev=>{ev.preventDefault();const input=Object.fromEntries(new FormData(ev.target));for(const k of ['languages','skills','education'])input[k]=input[k].split(',').map(x=>x.trim()).filter(Boolean);input.revision=p.revision;try{await api('employee-profile',{record:input});$('#employee-modal').close();await load();notice('Perfil actualizado')}catch(e){error(e)}};
}

function hoursFromLegacy(value){if(Array.isArray(value?.slots))return new Set(value.slots.map(Number));if(!value?.available)return new Set();const start=Number((value.start||'08:00').slice(0,2)),end=Number((value.end||'23:00').slice(0,2));return new Set(Array.from({length:Math.max(0,end-start)},(_,i)=>i+start))}
function availabilityHourCells(key,selected){
 return Array.from({length:24},(_,h)=>'<button type="button" class="availability-hour '+(selected.has(h)?'selected':'')+'" data-weekday="'+key+'" data-hour="'+h+'" aria-pressed="'+selected.has(h)+'">'+String(h).padStart(2,'0')+'</button>').join('');
}
function bindHourDrag(container,selected,paint){
 let dragging=false,start=0,mode=true,original=null,activeKey='';
 const cellAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hour]');
 container.addEventListener('pointerdown',e=>{
  const cell=e.target.closest('[data-hour]');if(!cell)return;
  activeKey=cell.dataset.weekday||'date';const picked=selected[activeKey];if(!picked)return;
  start=Number(cell.dataset.hour);mode=!picked.has(start);original=new Set(picked);dragging=true;
  try{container.setPointerCapture(e.pointerId)}catch{}
  apply(start);e.preventDefault();
 });
 function apply(end){
  const set=new Set(original);
  for(let n=Math.min(start,end);n<=Math.max(start,end);n++)mode?set.add(n):set.delete(n);
  selected[activeKey]=set;paint();
 }
 container.addEventListener('pointermove',e=>{if(!dragging)return;const cell=cellAt(e);if(cell&&(cell.dataset.weekday||'date')===activeKey)apply(Number(cell.dataset.hour))});
 container.addEventListener('pointerup',e=>{dragging=false;try{container.releasePointerCapture(e.pointerId)}catch{}});
 container.addEventListener('pointercancel',()=>dragging=false);
 container.addEventListener('click',e=>{if(e.detail!==0)return;const cell=e.target.closest('[data-hour]');if(!cell)return;const key=cell.dataset.weekday||'date',set=selected[key];if(set.has(Number(cell.dataset.hour)))set.delete(Number(cell.dataset.hour));else set.add(Number(cell.dataset.hour));paint()});
}
const WEEK_DAYS=[['mon','Lunes'],['tue','Martes'],['wed','Miércoles'],['thu','Jueves'],['fri','Viernes'],['sat','Sábado'],['sun','Domingo']];
function weekShiftOf(d){if(!d)return {morning:false,afternoon:false,night:false};if(d.morning!=null||d.afternoon!=null||d.night!=null)return {morning:!!d.morning,afternoon:!!d.afternoon,night:!!d.night};const s=Array.isArray(d.slots)?d.slots.map(Number):d.available?[8,16]:[];return {morning:s.some(h=>h>=6&&h<16),afternoon:s.some(h=>h>=16),night:s.some(h=>h<6)};}
function weekShiftLabel(d){const x=weekShiftOf(d),p=[x.morning&&'Mañana',x.afternoon&&'Tarde',x.night&&'Noche'].filter(Boolean);return p.length===3?'Todo el día':p.join(' y ').replace(/ y (?=.* y )/,', ');}
function weekGridHTML(days){const D=[['mon','L'],['tue','M'],['wed','X'],['thu','J'],['fri','V'],['sat','S'],['sun','D']];return '<div class="wk-mini"><span></span>'+D.map(([,l])=>'<b>'+l+'</b>').join('')+[['morning','Mañana'],['afternoon','Tarde'],['night','Noche']].map(([sl,lab])=>'<span>'+lab+'</span>'+D.map(([k])=>{const on=weekShiftOf(days[k])[sl];return '<button type="button" class="wk-dot '+(on?'on':'')+'" data-action="emp-week" data-id="'+k+'|'+sl+'" aria-pressed="'+on+'" aria-label="'+lab+' '+k+'">'+(on?'✓':'')+'</button>'}).join('')).join('')+'</div>'}
async function toggleEmpWeek(cell){const [k,sl]=cell.split('|'),days={};for(const [d] of WEEK_DAYS)days[d]=weekShiftOf(state.weeklyAvailability?.days?.[d]);days[k][sl]=!days[k][sl];
 const b=document.querySelector('[data-action="emp-week"][data-id="'+cell+'"]');if(b){b.classList.toggle('on',days[k][sl]);b.textContent=days[k][sl]?'✓':'';}
 try{const r=await api('availability-weekly',{days});const saved=r?.record?.days?.[k];if(saved&&!!saved[sl]!==days[k][sl])throw new Error('No se pudo guardar este tramo. Recarga la página e inténtalo de nuevo.');await load();notice('Disponibilidad habitual guardada')}catch(e){error(e);await load()}}
function weeklyAvailabilityModal(){
 const current=state.weeklyAvailability?.days||{};
 const days={mon:'Lunes',tue:'Martes',wed:'Miércoles',thu:'Jueves',fri:'Viernes',sat:'Sábado',sun:'Domingo'};
 const selected=Object.fromEntries(Object.keys(days).map(key=>[key,hoursFromLegacy(current[key])]));
 const headers='<div class="hour-row-label">Día / hora</div>'+Array.from({length:24},(_,h)=>'<span class="availability-hour-heading">'+String(h).padStart(2,'0')+'</span>').join('');
 const rows=Object.entries(days).map(([key,label])=>'<div class="hour-row-label">'+label+'</div>'+availabilityHourCells(key,selected[key])).join('');
 modal('Disponibilidad semanal · lunes a domingo','<p class="muted">Arrastra para seleccionar o quitar cada hora. Puedes marcar varias franjas separadas en el mismo día.</p>'+
 '<div class="weekly-hours-scroll"><div id="weekly-hour-grid" class="weekly-hour-grid">'+headers+rows+'</div></div>'+
 '<div class="actions-row" style="margin-top:14px"><button type="button" class="secondary" id="week-all">Toda la semana</button><button type="button" class="secondary" id="week-clear">Limpiar</button><button type="button" class="primary" id="week-save">Guardar disponibilidad semanal</button></div>');
 const grid=$('#weekly-hour-grid');
 const paint=()=>grid.querySelectorAll('[data-hour]').forEach(el=>{const on=selected[el.dataset.weekday].has(Number(el.dataset.hour));el.classList.toggle('selected',on);el.setAttribute('aria-pressed',String(on))});
 bindHourDrag(grid,selected,paint);
 $('#week-all').onclick=()=>{for(const d of Object.keys(days))selected[d]=new Set(Array.from({length:24},(_,i)=>i));paint()};
 $('#week-clear').onclick=()=>{for(const d of Object.keys(days))selected[d].clear();paint()};
 $('#week-save').onclick=async()=>{try{const data=Object.fromEntries(Object.keys(days).map(key=>[key,{slots:[...selected[key]].sort((a,b)=>a-b)}]));await api('availability-weekly',{days:data});$('#employee-modal').close();await load();notice('Semana guardada')}catch(e){error(e)}};
}
let qrCamera=null,qrFrame=null;
function stopQrCamera(){if(qrFrame)cancelAnimationFrame(qrFrame);qrFrame=null;if(qrCamera)qrCamera.getTracks().forEach(track=>track.stop());qrCamera=null}
function coordShift(id){
 const a=(state.coordinatorRoster||[]).find(x=>x.id===id);if(!a)return;
 modal('Cambiar horario del personal','<form id="coord-shift-form" style="display:grid;gap:12px"><label class="form-label">Día de inicio<input class="field" name="date" type="date" value="'+esc(a.date)+'" required></label><label class="form-label">Hora inicio<input class="field" name="start" type="time" value="'+esc(a.start)+'" required></label><label class="form-label">Día final<input class="field" name="endDate" type="date" value="'+esc(a.endDate)+'" required></label><label class="form-label">Hora fin<input class="field" name="end" type="time" value="'+esc(a.end)+'" required></label><button class="primary" type="submit">Guardar horario</button></form>');
 $('#coord-shift-form').onsubmit=async ev=>{ev.preventDefault();try{await api('coordinator-shift',{id,revision:a.revision,...Object.fromEntries(new FormData(ev.target))});$('#employee-modal').close();await load();notice('Horario actualizado')}catch(e){error(e)}};
}

/* v29 · Campana de notificaciones: ofertas de servicio, turnos asignados y mensajes. */
function urgentOffers(){return openOffers().filter(o=>o.urgent)}
function empNotifyTick(){
 const N=window.NovaNotify;if(!N||!state.user)return;const uid=state.user.id,primeKey='nova-notify-primed-'+uid;let primed=false;try{primed=localStorage.getItem(primeKey)==='1'}catch{}
 const msgs=(state.messages||[]).filter(m=>m.senderId!==uid),offers=openOffers(),pend=myAssignments().filter(a=>a.status==='pending'&&!shiftClosed(a)&&endMs(a)>Date.now());
 if(!primed){msgs.forEach(m=>N.once('msg'+m.id));offers.filter(o=>!o.urgent).forEach(o=>N.once('offer'+o.id));pend.forEach(a=>N.once('shift'+a.id));try{localStorage.setItem(primeKey,'1')}catch{}}
 if(!N.enabled())return;
 /* v118 · si el dispositivo recibe push, el aviso ya llegó (no se repite); si no, lo da la app. */
 if(N.pushActive&&N.pushActive())for(const m of msgs)N.once('msg'+m.id);
 else for(const m of msgs.slice(-5))if(N.once('msg'+m.id))N.show('💬 Mensaje de '+(((state.users||[]).find(u=>u.id===m.senderId)||{}).name||'NOVA'),String(m.content||'Archivo adjunto').slice(0,140),{tag:'msg-'+m.id,url:'/empleado#chat='+encodeURIComponent(m.senderId)});
 for(const a of pend)if(N.once('shift'+a.id))N.show('Nuevo servicio asignado',(service(a.serviceId).name||'Servicio')+' · '+human(a.date)+' '+a.start+'–'+a.end+'. Confírmalo en la app.',{tag:'shift-'+a.id,url:'/empleado.html'});
 for(const o of offers){const i=o.info,body=i.serviceName+' · '+offerWhen(i)+(i.category?' · '+i.category:'');
  if(o.urgent&&!o.myAnswer){if(N.every('urgent'+o.id,5*60000))N.show('URGENTE · Servicio sin cubrir',body,{tag:'urgent-'+o.id,renotify:true,urgent:true,url:'/empleado.html'});}
  else if(!o.urgent&&N.once('offer'+o.id))N.show('Servicio disponible',body,{tag:'offer-'+o.id,url:'/empleado.html'});}
}
function openOffers(){return (state.offers||[]).filter(o=>o.status==='open')}
/* v151 · «Borrar todo» oculta los avisos de la campana en este dispositivo (los turnos y ofertas siguen en Mis servicios). */
const bellDismissKey=()=>'nova-bell-dismissed-'+(state.user?.id||'');
const bellDismissed=()=>{try{return new Set(JSON.parse(localStorage.getItem(bellDismissKey())||'[]'))}catch{return new Set()}};
const bellKeyOf=x=>x.kind==='offer'?'o:'+x.o.id+':'+(x.o.updatedAt||''):x.kind==='shift'?'s:'+x.a.id+':'+(x.a.revision||''):'m:'+x.m.id;
function notifItems(){const d=bellDismissed();return notifItemsAll().filter(x=>!d.has(bellKeyOf(x)));}
function notifItemsAll(){
 const items=[];
 for(const o of openOffers())items.push({kind:'offer',o,new:!o.myAnswer});
 for(const a of myAssignments().filter(a=>a.status==='pending'&&!shiftClosed(a)&&endMs(a)>Date.now()).sort((x,y)=>startMs(x)-startMs(y)))items.push({kind:'shift',a,new:true});
 for(const m of (state.messages||[]).filter(m=>m.senderId!==state.user?.id&&m.createdAt>empSeenFor(m.senderId)).slice(-5).reverse())items.push({kind:'msg',m,new:true});
 return items;
}
function offerWhen(i){return (i.date===today()?'Hoy':human(i.date))+' · '+i.start+'–'+i.end}
function offerCard(o,compact=false){
 const i=o.info;return '<div id="offer-'+esc(o.id)+'" class="offer-card '+(o.myAnswer?'answered':'')+(o.urgent?' urgent':'')+'"><span class="eyebrow">'+(o.urgent?'URGENTE':'SERVICIO DISPONIBLE')+' · '+esc(i.category)+'</span><strong>'+esc(i.serviceName)+'</strong><small>'+esc(offerWhen(i)+(i.venue?' · '+i.venue:'')+(i.serviceType?' · '+i.serviceType:''))+'</small>'+(o.message?'<p>'+esc(o.message)+'</p>':'')+
 (o.myAnswer==='yes'?'<div class="offer-ans yes">Has dicho que te interesa. Te avisaremos si te lo asignamos. <button class="text-link" data-action="offer-answer" data-id="'+esc(o.id)+'" data-answer="no">Ya no puedo</button></div>':o.myAnswer==='no'?'<div class="offer-ans no">Has indicado que no puedes. <button class="text-link" data-action="offer-answer" data-id="'+esc(o.id)+'" data-answer="yes">Al final sí puedo</button></div>':
 '<div class="offer-actions"><button class="primary" data-action="offer-answer" data-id="'+esc(o.id)+'" data-answer="yes">Me interesa</button><button class="secondary" data-action="offer-answer" data-id="'+esc(o.id)+'" data-answer="no">No puedo</button></div>')+'</div>';
}
function renderOnCallBtn(){
 const head=document.querySelector('header.top'),bell=$('#emp-bell');if(!head||!bell)return;
 const ph=String(state.onCallPhone||'670 514 308');let c=$('#emp-oncall-call');
 if(!c){c=document.createElement('a');c.id='emp-oncall-call';c.className='emp-oncall-call';head.insertBefore(c,$('#emp-top-msg')||bell);}
 c.href='tel:+34'+ph.replace(/[^\d]/g,'');c.title='Llamar al teléfono de guardia '+ph;c.setAttribute('aria-label','Llamar al teléfono de guardia '+ph);
 c.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg><span><small>Guardia</small><b>'+esc(ph)+'</b></span>';
}
function renderBell(){
 const head=document.querySelector('header.top');if(!head)return;
 /* v114 · en «Modo trabajador», botón para volver a NOVA Office */
 if(state.officeMode&&!$('#mode-office')){const a=document.createElement('a');a.id='mode-office';a.className='mode-btn';a.href='/';a.title='Volver a NOVA Office';a.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h12l-3.5-3.5M17 17H5l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Modo oficina</span>';a.setAttribute('aria-label','Volver a NOVA Office');head.appendChild(a);}
 {const a=$('#mode-office'),ref=$('#emp-oncall-call')||$('#emp-top-msg');if(a&&ref&&a.nextElementSibling!==ref)ref.parentNode.insertBefore(a,ref);}
 let b=$('#emp-bell');if(!b){b=document.createElement('button');b.id='emp-bell';b.type='button';b.className='emp-bell';b.setAttribute('aria-label','Notificaciones');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="emp-bell-n" hidden></span>';const pill=head.querySelector('.session-pill');head.insertBefore(b,pill);b.onclick=e=>{e.stopPropagation();toggleBellPanel();};}
 /* v129 · botón de mensajes en la barra superior */
 {let m=$('#emp-top-msg');if(!m){m=document.createElement('button');m.id='emp-top-msg';m.type='button';m.className='emp-bell emp-topmsg';m.dataset.page='messages';m.setAttribute('aria-label','Mensajes');m.title='Mensajes';}if(m.nextElementSibling!==b)head.insertBefore(m,b);{const oc=$('#emp-oncall-call');if(oc&&oc.nextElementSibling!==m)head.insertBefore(oc,m);}const u=unreadCount();m.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'+(u?'<span class="emp-bell-n">'+(u>9?'9+':u)+'</span>':'');m.classList.toggle('has',u>0);m.classList.toggle('on',page==='messages');}
 /* v250 · la campana de NOVA Crew es la misma que la de Office (mismo panel, mismos avisos) */
 if(window.NovaBell&&state.user){NovaBell.mount(b,{before:true,user:state.user.id});b.hidden=true;b.style.display='none';}
 const n=notifItems().filter(x=>x.new).length,badge=b.querySelector('.emp-bell-n');badge.hidden=!n;badge.textContent=n>9?'9+':n;b.classList.toggle('has',n>0);
 if($('#emp-bell-panel')?.classList.contains('open'))fillBellPanel();
}
function toggleBellPanel(force){
 let p=$('#emp-bell-panel');if(!p){p=document.createElement('div');p.id='emp-bell-panel';p.className='emp-bell-panel';document.body.appendChild(p);document.addEventListener('click',e=>{if(p.classList.contains('open')&&!p.contains(e.target)&&e.target.id!=='emp-bell')p.classList.remove('open')});}
 const open=force??!p.classList.contains('open');p.classList.toggle('open',open);if(open)fillBellPanel();
}
function fillBellPanel(){
 const p=$('#emp-bell-panel');if(!p)return;const items=notifItems();
 p.innerHTML='<div class="ebp-head"><b>Notificaciones</b>'+(items.length||empInbox.length?'<button type="button" class="nb-clear" data-action="bell-clear" title="Borrar todas las notificaciones"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg><span>Borrar todo</span></button>':'')+'<button class="icon-close" data-action="bell-close" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+(window.NovaNotify&&window.NovaNotify.enabled()?'<button class="ebp-enable ebp-test" data-action="notify-test"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;vertical-align:-3px"><path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5h-17C4.5 15.5 6 13.5 6 9zM10 19.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg> Avisos activados · <u>Enviar aviso de prueba</u></button>':'')+(window.NovaNotify&&!window.NovaNotify.enabled()?'<button class="ebp-enable" data-action="notify-enable"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;vertical-align:-3px"><path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6.5 2.5 7.5h-17C4.5 15.5 6 13.5 6 9zM10 19.5a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg> Activar avisos en este dispositivo<small>Mensajes, servicios nuevos y urgentes aunque no tengas la app abierta en pantalla.</small></button>':'')+(items.length||empInbox.length?items.map(x=>{
  if(x.kind==='offer')return offerCard(x.o,true);
  if(x.kind==='shift'){const s=service(x.a.serviceId);return '<button class="ebp-item" data-action="detail" data-id="'+esc(x.a.id)+'">'+(window.NovaNotifUI?window.NovaNotifUI.svg('cal'):'')+'<span class="grow"><b>Te han asignado un turno</b><small>'+esc((s.name||'Servicio')+' · '+(x.a.date===today()?'Hoy':human(x.a.date))+' · '+x.a.start+'–'+x.a.end)+'</small><em>Pendiente de confirmar</em></span></button>';}
  return '<button class="ebp-item" data-page="messages" data-chat="'+esc(x.m.senderId)+'">'+(window.NovaNotifUI?window.NovaNotifUI.svg('msg'):'')+'<span class="grow"><b>Nuevo mensaje</b><small>'+esc(String(x.m.content||'').slice(0,110))+'</small></span></button>';
 }).join('')+inboxRows():'<p class="ebp-empty">No tienes notificaciones.</p>');
 if(!fillBellPanel.busy){fillBellPanel.busy=true;fetch('/api/office/push-inbox?since=0',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{fillBellPanel.busy=false;if(!d)return;const nx=(d.items||[]).slice().reverse(),ch=JSON.stringify(nx.map(x=>x.id||x.at))!==JSON.stringify(empInbox.map(x=>x.id||x.at));empInbox=nx;if(ch&&$('#emp-bell-panel')?.classList.contains('open'))fillBellPanel();}).catch(()=>{fillBellPanel.busy=false;});}
}
/* v249 · en NOVA Crew salen también los avisos enviados a la persona (los mismos que en Office) */
let empInbox=[];
function inboxRows(){const U=window.NovaNotifUI;if(!U||!empInbox.length)return '';const when=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'ahora':m<60?'hace '+m+' min':m<1440?'hace '+Math.round(m/60)+' h':new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short'});};
 return '<div class="ebp-sep">Avisos</div>'+empInbox.map(x=>'<a class="nb-item nv-row ebp-inbox" href="'+esc(x.url||'#')+'">'+U.svg(U.kind(x.title,x.body,x.kind))+'<span class="nv-txt"><b>'+esc(U.clean(x.title))+'</b><span>'+esc(U.clean(x.body||''))+'</span><small>'+esc(when(x.at))+'</small></span></a>').join('');}
async function answerOffer(id,answer){
 try{await api('offer-respond',{id,answer});await load();notice(answer==='yes'?'¡Gracias! Te avisaremos si te lo asigna.':'Anotado: no puedes ese servicio.');}catch(e){error(e);await load().catch(()=>{});}
}

/* v203 · Nova, asistente virtual (chat con IA que responde con los datos del propio trabajador) */
const NOVA_SUGG=['¿Cuándo es mi próximo servicio?','¿Qué tengo que llevar?','¿Dónde es y cómo llego?','¿Quién es mi coordinador?','¿Cuántas horas llevo este mes?','¿Cómo ficho la entrada?'];
let novaMsgs=null,novaBusy=false;
function novaFmt(t){return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\n)[-•*] (.+)/g,'$1<span class="nv-li">• $2</span>').replace(/\n/g,'<br>');}
function novaFirst(){const n=String(state.user?.name||'').trim().split(' ')[0]||'';return n.charAt(0)+n.slice(1).toLowerCase();}
/* v206 · acciones rápidas bajo la respuesta de Nova (según tus datos: confirmar turno, fichar, cómo llegar, formación) */
/* v226 · solo acciones que tienen que ver con lo que se ha preguntado */
function novaActions(){const out=[],as=myAssignments().filter(a=>a.status!=='rejected'&&!shiftClosed(a));
 const q=String([...(novaMsgs||[])].reverse().find(m=>m.role==='user')?.content||'').toLowerCase();
 const T={svc:/(servicio|turno|bolo|trabaj|ma[ñn]ana|cu[aá]ndo|hora|confirm|coordinador)/,clock:/(fich|entrada|salida|qr)/,way:/(d[oó]nde|lleg|direcci|ubicaci|lugar|mapa)/,train:/(formaci|curso|test|cita|m[eé]dic|reconocimiento)/};
 const has=k=>T[k].test(q);
 if(!has('svc')&&!has('clock')&&!has('way')&&!has('train'))return [];
 if(has('train')){if(pendingTraining().length)out.push(['page','training','🎓 Ir a Formación']);return out;}
 if(has('svc')&&!as.length){out.push(['page','services','📅 Ver mis servicios']);return out;}
 const pend0=as.filter(a=>a.status==='pending'&&endMs(a)>Date.now()).sort((a,b)=>startMs(a)-startMs(b))[0];if(pend0&&has('svc'))out.push(['detail',pend0.id,'✅ Confirmar turno de '+(service(pend0.serviceId).name||'servicio')]);
 const clk0=as.find(a=>a.status==='confirmed'&&canClock(a)&&!a.checkOut);if(clk0&&(has('clock')||has('svc')))out.push(['open-clock',clk0.id,clk0.checkIn?'⏱️ Fichar salida':'⏱️ Fichar entrada']);
 const nx0=as.filter(a=>['upcoming','live'].includes(shiftState(a))).sort((a,b)=>startMs(a)-startMs(b))[0];const ml0=nx0&&mapsLink(nx0);if(ml0&&(has('way')||has('svc')))out.push(['maps',ml0,'📍 Cómo llegar a '+(service(nx0.serviceId).name||'tu turno')]);
 return out.slice(0,3);}
function novaRender(){const box=$('#nova-msgs');if(!box)return;const ms=novaMsgs||[];
 box.innerHTML=(ms.length?'':'<div class="nv-hello"><img src="/assets/nova-bot.svg" alt=""><b>¡Hola, '+esc(novaFirst())+'! Soy Nova 👋</b><p>Tu asistente en NOVA Crew. Pregúntame por tus turnos, horarios, qué llevar o cómo hacer algo en la app.</p></div>')+
  ms.map(m=>'<div class="nv-row '+(m.role==='assistant'?'bot':'me')+'">'+(m.role==='assistant'?'<img class="nv-av" src="/assets/nova-bot.svg" alt="">':'')+'<div class="nv-b">'+novaFmt(m.content)+'</div></div>').join('')+
  (novaBusy?'<div class="nv-row bot"><img class="nv-av" src="/assets/nova-bot.svg" alt=""><div class="nv-b nv-typing"><i></i><i></i><i></i></div></div>':'')+
  (!novaBusy&&ms.length>=2&&ms.at(-1).role==='assistant'?'<div class="nv-acts">'+novaActions().map(([t,v,l])=>t==='maps'?'<a href="'+esc(v)+'" target="_blank" rel="noopener">'+esc(l)+'</a>':'<button type="button" data-nova-act="'+t+'" data-v="'+esc(v)+'">'+esc(l)+'</button>').join('')+'</div>':'')+
  (!novaBusy&&ms.length<2?'<div class="nv-sugg">'+NOVA_SUGG.map(q=>'<button type="button" data-nova-q="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div>':'');
 box.scrollTop=box.scrollHeight;}
async function novaSend(q){q=String(q||'').trim();if(!q||novaBusy)return;novaMsgs=[...(novaMsgs||[]),{role:'user',content:q}];novaBusy=true;novaRender();
 try{const r=await api('assistant',{message:q});novaMsgs=r.messages||[...novaMsgs,{role:'assistant',content:r.answer}];}catch(ex){novaMsgs=[...novaMsgs,{role:'assistant',content:'No he podido responder: '+(ex.message||'sin conexión')}];}
 novaBusy=false;novaRender();}
async function openNova(q){
 let p=$('#nova-panel');
 if(!p){p=document.createElement('div');p.id='nova-panel';p.className='nova-panel';
  p.innerHTML='<div class="nv-scrim" data-nova-close></div><section class="nv-sheet" role="dialog" aria-label="Nova, asistente virtual"><header class="nv-head"><button type="button" class="nv-back" data-nova-close aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><img src="/assets/nova-bot.svg" alt=""><div class="grow"><b>Nova</b><small><span class="nv-dot"></span>Asistente virtual</small></div><button type="button" class="nv-reset" data-nova-reset title="Empezar de nuevo" aria-label="Borrar conversación"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button></header><div class="nv-msgs" id="nova-msgs"></div><form class="nv-compose" id="nova-form"><textarea name="q" rows="1" maxlength="1500" placeholder="Pregúntale a Nova…" enterkeyhint="send"></textarea><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></form></section>';
  document.body.appendChild(p);
  const f=$('#nova-form'),ta=f.elements.q;f.onsubmit=e=>{e.preventDefault();const v=ta.value;ta.value='';ta.style.height='';novaSend(v);};
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!WaChat.mobile()){e.preventDefault();f.requestSubmit();}});
  ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px';});
  p.addEventListener('click',async e=>{if(e.target.closest('[data-nova-close]')){p.classList.remove('open');document.body.classList.remove('nova-open');return;}
   const sq=e.target.closest('[data-nova-q]');if(sq)return novaSend(sq.dataset.novaQ);
   const na=e.target.closest('[data-nova-act]');if(na){p.classList.remove('open');document.body.classList.remove('nova-open');const t=na.dataset.novaAct,v=na.dataset.v;if(t==='page'){page=v;return render();}const fake=document.createElement('button');fake.dataset.action=t;fake.dataset.id=v;fake.hidden=true;document.body.appendChild(fake);fake.click();fake.remove();return;}
   if(e.target.closest('[data-nova-reset]')){try{await api('assistant',{reset:true});}catch{}novaMsgs=[];novaRender();}});}
 p.classList.add('open');document.body.classList.add('nova-open');
 if(novaMsgs===null){novaMsgs=[];novaRender();try{const r=await api('assistant');novaMsgs=r.messages||[];}catch{}}
 novaRender();if(q)novaSend(q);else if(!WaChat.mobile())setTimeout(()=>$('#nova-form')?.elements.q.focus(),120);
}
document.addEventListener('click',e=>{const n=e.target.closest&&e.target.closest('[data-nova]');if(!n)return;e.preventDefault();e.stopPropagation();document.querySelector('.sidebar')?.classList.remove('open');document.body.classList.remove('side-open');openNova('');},true);
/* v203 · acceso fijo a Nova: botón flotante en ordenador y botón fijo en la barra lateral del móvil */
function novaMount(){if(!state.user)return;
 if(!$('#nova-fab')){const b=document.createElement('button');b.id='nova-fab';b.type='button';b.className='nova-fab';b.setAttribute('data-nova','');b.setAttribute('aria-label','Pregúntale a Nova, tu asistente virtual');b.title='Nova · asistente virtual';b.innerHTML='<img src="/assets/nova-bot.svg" alt=""><span>Pregúntale a Nova</span>';document.body.appendChild(b);}
 const side=document.querySelector('.sidebar');if(side&&!side.querySelector('.nv-side')){const b=document.createElement('button');b.type='button';b.className='nv-side';b.setAttribute('data-nova','');b.innerHTML='<img src="/assets/nova-bot.svg" alt=""><span><b>Nova</b><small>Asistente virtual</small></span>';const nav=side.querySelector('#employee-nav');(nav&&nav.nextSibling)?side.insertBefore(b,nav.nextSibling):side.appendChild(b);}}
function novaHomeCard(){return '<section class="nv-home" data-nova role="button" tabindex="0"><img src="/assets/nova-bot.svg" alt=""><div class="grow"><b>Pregúntale a Nova</b><small>Tu asistente virtual: horarios, qué llevar, cómo llegar…</small></div><span class="h-chev">›</span></section>';}
/* v202 · retraso con hora de llegada e IA de incidencias (NOVA IA) */
function incidentLateHTML(i){return i.arrivedAt?'<small class="inc-late">Llegó a las <b>'+esc(i.arrivedAt)+'</b>'+(i.scheduledStart?' · entrada '+esc(i.scheduledStart)+(i.lateMinutes>0?' · <b>'+i.lateMinutes+' min tarde</b>':''):'')+'</small>':'';}
const AI_IMP={high:['Importante','high'],medium:['A tener en cuenta','medium'],low:['Leve','low']};
/* v218 · en NOVA Crew no se muestra la valoración automática de incidencias (solo la ve la oficina) */
function incidentAiHTML(i){return '';const a=i.ai;if(!a||!a.importance)return a&&!a.analyzedAt&&state.aiIncidents?'<small class="inc-ai pending">NOVA IA analizando…</small>':'';const [l,c]=AI_IMP[a.importance]||AI_IMP.medium;
 return '<div class="inc-ai '+c+'"><span class="inc-ai-tag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/></svg>NOVA IA · '+l+'</span>'+(a.summary?'<span>'+esc(a.summary)+'</span>':'')+(a.noted?'<small>Anotado en su ficha</small>':'')+(a.question?'<small>Pregunta: '+esc(a.question)+(a.answer?' — Respuesta: '+esc(a.answer):'')+'</small>':'')+'</div>';}
function aiAsks(){return (state.incidents||[]).filter(i=>i.createdBy===state.user?.id&&i.ai?.state==='asked');}
function aiAsksHTML(){const ws=state.coordinatorWorkers||[];return aiAsks().map(i=>'<form class="ai-ask" data-ai-ask="'+esc(i.id)+'"><div class="ai-ask-head"><span class="ai-bot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg></span><div><b>Necesitamos un detalle</b><small>'+esc((INCIDENT_TYPE_ES[i.type]||'Incidencia')+(i.workerId?' · '+(ws.find(w=>w.id===i.workerId)?.name||''):'')+' · '+stamp(i.createdAt))+'</small></div></div><p class="ai-q">'+esc(i.ai.question)+'</p><p class="ai-desc">«'+esc(String(i.description).slice(0,160))+'»</p><div class="ai-reply"><textarea name="answer" rows="2" maxlength="1500" required placeholder="Escribe los detalles…"></textarea><button class="primary" type="submit">Enviar</button></div></form>').join('');}
document.addEventListener('submit',async e=>{const f=e.target.closest&&e.target.closest('form[data-ai-ask]');if(!f)return;e.preventDefault();const btnEl=f.querySelector('button');btnEl.disabled=true;try{await api('incident-ai-answer',{id:f.dataset.aiAsk,answer:f.elements.answer.value});notice('Gracias, respuesta enviada');await load();}catch(ex){btnEl.disabled=false;error(ex);}},true);
function render(){
 if(!state.user)return;
 if(location.hash.startsWith('#incidencia=')){history.replaceState(null,'',location.pathname);page='incidents';}
 if(location.hash==='#formacion'){history.replaceState(null,'',location.pathname);page='training';}
 if(page==='crewControl'&&!isCrewHead())page='dashboard';if(page==='coordination'&&!hasCoordination()&&!coordKey)page='dashboard';
 document.body.dataset.view=page;
 renderNav();renderBell();renderOnCallBtn();renderTopAvatar();$('#page-title').textContent=names[page];$('#employee-name').textContent=state.user.name;
 $('#employee-avatar').innerHTML=state.hasProfilePhoto?'<img alt="Foto de perfil" src="'+photoUrl()+'" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block">':esc(state.user.name.split(' ').slice(0,2).map(x=>x.charAt(0)).join('').toUpperCase());
 ({service:serviceDetailPage,dashboard,clock:dashboard,availability:availabilityPage,services:servicesPage,calendar:calendarPage,coordination:coordinationPage,crewControl:crewControlPage,company:companyPage,training:trainingPage,documents:documentsPage,tutorials:tutorialsPage,settlements:settlementsPage,contracts:contractsPage,messages:messagesPage,incidents:incidentsPage,profile:profilePage})[page]();
 novaMount();if(page==='dashboard'){const col=document.querySelector('#employee-content .h-grid .h-col:last-child');if(col&&!col.querySelector('.nv-home'))col.insertAdjacentHTML('afterbegin',novaHomeCard());}
 if(['dashboard','coordination'].includes(page)&&aiAsks().length){const c=$('#employee-content')||$('#content');if(c&&!c.querySelector('.ai-ask'))c.insertAdjacentHTML('afterbegin',aiAsksHTML());}
}
/* v147 · apertura instantánea: se pinta la última copia guardada en este dispositivo mientras llegan los datos nuevos. */
let offlineAt=0;
const snapAny=()=>{try{return JSON.parse(localStorage.getItem('nova-snap-crew')||'null')}catch{return null}};
const SNAP='nova-snap-crew',snapRead=()=>{try{const x=JSON.parse(localStorage.getItem(SNAP)||'null');return x&&Date.now()-x.at<3*864e5?x.st:null}catch{return null}},snapWrite=st=>{try{localStorage.setItem(SNAP,JSON.stringify({at:Date.now(),st}))}catch{try{localStorage.removeItem(SNAP)}catch{}}};
let snapBoot=true;
let needReal=false;
async function load(){
 if(isLoading)return;isLoading=true;
 const __had=!!state?.user,__sig0=()=>[page,serviceDetailId,empMsgPeer,empMsgOpen,coordKey].join('|'),__s0=__sig0();window.__stSame=false;
 try{
  {const s0=snapBoot&&snapRead();snapBoot=false;if(s0&&s0.user?.role==='worker'){state=s0;needReal=navigator.onLine!==false;if(!needReal)offlineMode(true);}else{
   try{state=await api('state');if(state.user?.role==='worker')snapWrite(state);offlineMode(false);}
   catch(e){if(!e.offline)throw e;const x=snapAny();if(!state.user){if(x?.st?.user?.role!=='worker')throw e;state=x.st;}offlineMode(true,x?.at);}}}
  if(state.user.role!=='worker'){window.location.replace('/');return}
  try{obxPaint();if(obxRead().length)obxSoon(navigator.onLine===false?8000:600);}catch{}
  /* v114 · usuario de oficina en «Modo trabajador»: botón para volver a NOVA Office (y Crew Control sabe que va en modo trabajador). */
  try{sessionStorage.setItem('nova-mode',state.officeMode?'worker':'');}catch{}

  $('#employee-login').hidden=true;$('#employee-app').hidden=false;
  const m=location.hash.match(/^#\/servicio\/(.+)$/);if(m&&page!=='service'&&myAssignments().some(a=>a.id===decodeURIComponent(m[1]))){serviceDetailId=decodeURIComponent(m[1]);page='service';}
  {const dl=window.WaChat&&WaChat.takeDeepLink();if(dl!=null){page='messages';if(dl){empMsgPeer=dl;empMsgOpen=true;}}}
  let goOffer='';{const g=window.WaChat&&WaChat.takeGo&&WaChat.takeGo();if(g){const [k,id]=[g.slice(0,g.indexOf(':')),g.slice(g.indexOf(':')+1)];
   /* v136 · el aviso lleva a lo suyo */
   const mine=myAssignments().filter(a=>a.status!=='rejected');
   if(k==='clock'&&mine.some(a=>a.id===id)){page='dashboard';setTimeout(()=>openClockModal(id),350);}
   if(k==='wdproof'){page='dashboard';setTimeout(()=>wdProofModal(id),350);}
   if(k==='messages')page='messages';
   if(k==='incident')page='incidents';
   else if(k==='shift'&&mine.some(a=>a.id===id)){if(page!=='service')servicePrev=page;serviceDetailId=id;page='service';}
   else if(k==='svc'){const a=mine.filter(a=>a.serviceId===id).sort((x,y)=>(x.date+x.start).localeCompare(y.date+y.start)).find(a=>a.date>=today())||mine.find(a=>a.serviceId===id);if(a){if(page!=='service')servicePrev=page;serviceDetailId=a.id;page='service';}else page='services';}
   else if(k==='offer'){page='dashboard';goOffer=id;}
   else if(names[k])page=k;}}
  /* v226 · si no ha cambiado nada (ni datos ni pantalla) no se vuelve a pintar: sin parpadeos ni saltos de scroll */
  if(__had&&window.__stSame&&__s0===__sig0()&&!goOffer){renderBell();try{empNotifyTick()}catch{}return;}
  /* v227 · si llegan datos nuevos mientras escribes en un campo, la pantalla espera a que termines (no te quita el campo) */
  {const f=document.activeElement;if(__had&&__s0===__sig0()&&!goOffer&&f&&f.matches&&f.matches('input,textarea,select,[contenteditable]')&&f.closest('#employee-content')){renderBell();if(!window.__empDefer){window.__empDefer=true;const go=()=>setTimeout(()=>{const g=document.activeElement;if(g&&g.matches&&g.matches('input,textarea,select,[contenteditable]')&&g.closest('#employee-content'))return;document.removeEventListener('focusout',go,true);window.__empDefer=false;if(!formDirty&&!$('#employee-modal').open)render();},250);document.addEventListener('focusout',go,true);}return;}}
  render();try{empNotifyTick()}catch{}
  if(goOffer)setTimeout(()=>{const el=document.getElementById('offer-'+goOffer);if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('go-flash');setTimeout(()=>el.classList.remove('go-flash'),2600);}},80);
 }catch(e){
  if(e.status===401||String(e.message).includes('sesión')){state={};location.replace('/entrar?next='+encodeURIComponent(location.pathname+location.hash));return;}else error(e);
 }finally{isLoading=false;if(needReal){needReal=false;setTimeout(()=>load(),30);}}
}
async function mutation(op,body,msg){
 if(navigator.onLine===false)return error(Object.assign(Error('Sin conexión: necesitas internet para hacer esto.'),{offline:true}));
 /* v175 · respuesta al momento: se marca en pantalla y se envía por detrás; si falla, se deshace. */
 const a=body?.id&&(state.assignments||[]).find(x=>x.id===body.id),prev=a?{...a}:null;
 if(a&&op==='confirm'){a.status=body.status;render();notice(msg);}
 try{await api(op,body);if(!(a&&op==='confirm'))notice(msg);load();}
 catch(e){if(prev&&a){Object.assign(a,prev);render();}error(e);}
}
async function showQR(id){
 const a=myAssignments().find(x=>x.id===id);if(!a)return;
 try{
  const d=await api('qr-issue',{id});
  if(!window.NOVA_QR_Encoder)throw Error('Codificador QR no disponible.');
  const qr=new window.NOVA_QR_Encoder(0,window.NOVA_QR_Level.M);qr.addData(d.token);qr.make();
  const size=qr.getModuleCount(),paths=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(qr.isDark(y,x))paths.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');
  const img='<div class="qr-svg"><svg viewBox="0 0 '+(size+8)+' '+(size+8)+'" role="img" aria-label="QR temporal"><rect width="100%" height="100%" fill="white"/><path d="'+paths.join('')+'" fill="black"/></svg></div>';
  modal(d.action==='in'?'Mi QR de entrada':'Mi QR de salida',img+'<p class="muted">Muéstralo al coordinador. Caduca a los 90 segundos y solo puede utilizarse una vez.</p><p class="qr-token">'+esc(d.token)+'</p>'+btn('qr','Generar nuevo QR',id,'primary'));
 }catch(e){error(e)}
}
let selectedAvailabilitySlots={date:new Set()};
function availabilityModal(date){
 const old=list('availability').find(a=>a.date===date);
 let pre=hoursFromLegacy(old);
 if(!pre.size&&old?.status!=='unavailable'){const habit=(state.weeklyAvailability?.days||{})[['sun','mon','tue','wed','thu','fri','sat'][new Date(date+'T12:00:00').getDay()]];
  if(habit){if(Array.isArray(habit.slots)&&habit.slots.length&&habit.morning==null&&habit.afternoon==null&&habit.night==null)pre=new Set(habit.slots.map(Number));else{const w=weekShiftOf(habit);if(w.night)for(let h=0;h<8;h++)pre.add(h);if(w.morning)for(let h=8;h<16;h++)pre.add(h);if(w.afternoon)for(let h=16;h<24;h++)pre.add(h);}}
  else if(old?.status==='available')for(let h=6;h<24;h++)pre.add(h);}
 selectedAvailabilitySlots={date:pre};
 const grid=Array.from({length:24},(_,h)=>'<button type="button" class="availability-hour" data-hour="'+h+'" aria-pressed="false">'+String(h).padStart(2,'0')+':00</button>').join('');
 modal('Disponibilidad · '+human(date),'<p class="muted">Selecciona o deselecciona horas sueltas, o arrastra para marcar varias horas. Se pueden crear franjas separadas.</p>'+
 '<div id="availability-time-grid" class="availability-hour-grid">'+grid+'</div>'+
 '<p class="muted" id="availability-hours-count"></p><div class="actions-row">'+
 btn('set-available','Guardar horas disponibles',date,'primary')+btn('set-unavailable','Marcar no disponible',date)+'</div>');
 const root=$('#availability-time-grid');
 const paint=()=>{
  root.querySelectorAll('[data-hour]').forEach(el=>{const checked=selectedAvailabilitySlots.date.has(Number(el.dataset.hour));el.classList.toggle('selected',checked);el.setAttribute('aria-pressed',String(checked))});
  $('#availability-hours-count').textContent=selectedAvailabilitySlots.date.size+' horas seleccionadas';
 };
 bindHourDrag(root,selectedAvailabilitySlots,paint);paint();
}
function passwordModal(){
 modal('Cambiar contraseña','<form id="password-form" style="display:grid;gap:12px"><label class="form-label">Contraseña actual<input class="field" name="current" type="password" required></label><label class="form-label">Nueva contraseña (12 caracteres mínimo)<input class="field" name="password" type="password" minlength="12" required></label><button class="primary">Cambiar contraseña</button></form>');
 $('#password-form').onsubmit=async ev=>{ev.preventDefault();try{await api('password',Object.fromEntries(new FormData(ev.target)));location.replace('/empleado.html')}catch(e){error(e)}};
}
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('cal-day')&&e.target.dataset.action){e.preventDefault();e.target.click();}});
document.addEventListener('click',async ev=>{
 const el=ev.target.closest('[data-page],[data-action]');if(!el)return;
 if(el.closest('#emp-bell-panel')&&el.dataset.action!=='offer-answer')$('#emp-bell-panel').classList.remove('open');
 const p=el.dataset.page,action=el.dataset.action,id=el.dataset.id;
 if(p==='crewControl'){location.href='/crew-control/';return}
 if(p==='messages'){if(el.dataset.chat){empMsgPeer=el.dataset.chat;empMsgOpen=true;}else empMsgOpen=false;}
 if(p){stopQrCamera();const fromMobileFab=el.classList.contains('mobile-clock');$('.sidebar').classList.remove('open');if(location.hash)history.replaceState(null,'',location.pathname);if(p==='clock'){$('.sidebar').classList.remove('open');return openClockModal('');}page=p;render();window.scrollTo({top:0});return}
 if(action==='refresh')return load();
 if(action==='check-location')return verifyClockPosition(id);
 if(action==='open-clock')return openClockModal(id);
 if(action==='wd-proof')return wdProofModal(id);
 if(action==='inc-new')return incNewModal();
 if(action==='inc-tab'){incTab=id;return render();}
 if(action==='go-services'){page='services';return render()}
 if(action==='coord-enter'){coordSel.clear();coordKey=id;coordFilter='all';coordShiftSel='all';coordSearch='';coordinationPage();return window.scrollTo({top:0})}
 if(action==='coord-back'){coordKey='';return coordinationPage()}
 if(action==='coord-filter'){coordFilter=id;return coordinationPage()}
 if(action==='coord-shift'){coordShiftSel=id;return coordinationPage()}
 if(action==='coord-edit')return coordEditModal(id);
 if(action==='coord-close-day')return coordCloseModal(id);
 if(action==='coord-close-confirm'){const [serviceId,date]=id.split('|');try{await api('coord-day-close',{serviceId,date});$('#employee-modal').close();coordKey='';coordSel.clear();await load();page='coordination';render();notice('Día cerrado. Ya no aparece en Coordinación ni en Mis servicios.');}catch(err){error(err)}return}
 if(action==='coord-history')return coordHistory(id);
 if(action==='coord-bulk-status')return coordSetStatus([...coordSel],id).then(()=>{coordSel.clear();coordinationPage()});
 if(action==='coord-bulk-edit')return coordBulkModal();
 if(action==='coord-bulk-clear'){coordSel.clear();return coordinationPage()}
 if(action==='modal-close-x'){$('#employee-modal').close();return}
 if(action==='coord-quick')return coordQuick(id,el.dataset.ev);
 if(action==='coord-worker-incident'){const a=coordRoster().find(x=>x.id===id);if(a)return incidentModal(a.serviceId,{workerId:a.workerId});return}
 if(action==='service-back'){history.replaceState(null,'',location.pathname);page=servicePrev||'services';render();return window.scrollTo({top:0})}
 if(action==='go-messages'){page='messages';return render()}
 if(action==='go-settlements'){page='settlements';return render()}
 if(action==='ics-one'){const a=myAssignments().find(x=>x.id===id);if(a)downloadIcs([a],'NOVA_'+(service(a.serviceId).name||'servicio').replace(/[^\w-]+/g,'_')+'_'+a.date+'.ics');return}
 if(action==='ics-all'){downloadIcs(myAssignments().filter(a=>a.status!=='rejected'&&endMs(a)>Date.now()),'NOVA_mis_servicios.ics');return}
 if(action==='services-tab'){servicesTab=el.dataset.tab;return servicesPage()}
 if(action==='go-availability'){page='availability';return render()}
 if(action==='this-month'){month=today().slice(0,7);return render()}
 if(action==='mobile-more'){$('.sidebar').classList.toggle('open');return}
 if(action==='redeem-qr')return redeemQr(id);
 if(action==='scan-qr')return scanQr(id);
 if(action==='notify-test'){try{const d=await window.NovaNotify.test();notice(window.NovaNotify.describe(d));}catch(e){error(e)}return}
 if(action==='notify-enable'){try{await window.NovaNotify.enable();notice('Avisos activados en este dispositivo');window.NovaNotify.show('Avisos activados','Te avisaremos de mensajes, servicios nuevos y urgentes.',{tag:'nova-welcome'});fillBellPanel();}catch(e){error(e)}return}
 if(action==='edit-coord-shift')return coordShift(id);
 if(action==='crew-open'){const days=crewDayList().filter(d=>d.serviceId===id);const pick=days.find(d=>d.date===today())||days.find(d=>d.date>today())||days[days.length-1];location.href='/crew-control/'+(pick?'?service='+encodeURIComponent(pick.serviceId)+'&date='+encodeURIComponent(pick.date):'');return}
 if(action==='crew-category'){const a=crewAllRoster().find(x=>x.id===id);if(a&&$('#employee-modal').open)$('#employee-modal').close();if(a)return incidentModal(a.serviceId,{type:'category_change',assignmentId:a.id,workerId:a.workerId,severity:'low'});return}
 if(action==='crew-worker-incident'){const a=crewAllRoster().find(x=>x.id===id);if(a)return incidentModal(a.serviceId,{workerId:a.workerId});return}
 if(action==='crew-export')return crewExport();
 if(action==='crew-close-day')return crewCloseDay();
 if(action==='crew-filter'){const f=el.dataset.filter||'all';crewFilter=crewFilter===f?'all':f;return crewControlPage()}
 if(action==='crew-toggle-type'){const t=el.dataset.value;if(crewWorkTypes.has(t))crewWorkTypes.delete(t);else crewWorkTypes.add(t);return crewControlPage()}
 if(action==='crew-select-visible'){crewScopedRecords().forEach(a=>crewSelectedIds.add(a.id));return crewControlPage()}
 if(action==='crew-clear-selected'){crewSelectedIds.clear();return crewControlPage()}
 if(action==='crew-bulk')return crewBulkModal();
 if(action==='crew-attendance')return crewAttendanceModal(id);
 if(action==='crew-plan-teams')return crewPlanningModal(id);
 if(action==='crew-auto-teams')return crewAutoTeams(id);
 if(action==='crew-incident-board')return crewIncidentBoard();
 if(action==='crew-print')return window.print();
 if(action==='crew-delete-team'){const t=(state.crewTeams||[]).find(x=>x.id===id);if(!t)return;return api('crew-team-delete',{id:t.id,revision:t.revision}).then(()=>load().then(()=>{crewPlanningModal(t.blockId);notice('Equipo eliminado')})).catch(error)}
 if(action==='crew-contact'){const a=(state.coordinatorRoster||[]).find(x=>x.id===id);if(a)return mutation('coordinator-control',{id,revision:a.revision,field:'contacted',value:!a.contacted},'Estado de contacto actualizado')}
 if(action==='crew-team')return crewTeamModal(id);
 if(action==='crew-details')return crewOperationalModal(id);
 if(action==='crew-block-edit')return crewLeadBlockEditor(id);
 if(action==='crew-delegate')return crewDelegateModal(id);
 if(action==='crew-remove-delegate'){const block=(state.coordinatorBlocks||[]).find(b=>b.lead&&b.operators?.some(o=>o.id===id));const record=block?.operators.find(o=>o.id===id);if(record)return mutation('service-block-operator-remove',{id,revision:record.revision},'Coordinador retirado')}
 if(action==='incident-report')return incidentModal(id);
 if(action==='tutorial')return modal(guides[Number(id)]?.[0]||'Guía','<p>'+esc(guides[Number(id)]?.[1]||'')+'</p>');
 if(action==='weekly')return weeklyAvailabilityModal();
 if(action==='emp-week')return toggleEmpWeek(id);
 if(action==='offer-answer')return answerOffer(id,el.dataset.answer);
 if(action==='bell-close')return toggleBellPanel(false);
 if(action==='bell-clear'){fetch('/api/office/push-inbox-clear',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:'{}'}).catch(()=>{});empInbox=[];const all=notifItemsAll();try{localStorage.setItem(bellDismissKey(),JSON.stringify(all.map(bellKeyOf).slice(-300)))}catch{}renderBell();fillBellPanel();return;}
 if(action==='edit-profile')return extendedProfile();
 if(action==='profile-tab'){profileTab=el.dataset.tab;formDirty=false;return profilePage()}
 if(action==='pf-row-add'){const k=el.dataset.id,f=PF().fields().find(x=>x[0]===k);el.previousElementSibling.insertAdjacentHTML('beforeend',pfRow(f[2].cols,{}));return;}
 if(action==='pf-row-del'){const r=el.closest('.pf-row'),wrap=r.parentElement;r.remove();if(!wrap.querySelector('.pf-row:not(.pf-row-h)')){const k=wrap.closest('[data-k]').dataset.k;wrap.insertAdjacentHTML('beforeend',pfRow(PF().fields().find(x=>x[0]===k)[2].cols,{}));}formDirty=true;return;}
 if(action==='pf-tag-add')return pfAddTag(el.closest('.pf-tags'));
 if(action==='pf-tag-del'){el.closest('.pf-tag').remove();formDirty=true;return;}
 if(action==='upload-photo')return employeePhotoModal();
 if(action==='document-upload')return uploadPersonalDocument();
 if(action==='payroll-month'){selectedPayrollMonth=el.dataset.month;return settlementsPage()}
 if(action==='download-payroll')return downloadPayroll();
 if(action==='course-rsvp-yes'||action==='course-rsvp-no'){return api('course-rsvp',{courseId:id,going:action==='course-rsvp-yes'}).then(()=>load()).then(()=>{notice(action==='course-rsvp-yes'?'Asistencia confirmada':'Avisado: no puedes ir');courseOpen(id);}).catch(error);}
 if(action==='course-open')return courseOpen(id);
 if(action==='course-test')return courseTest(id);
 if(action==='go-training'){$('#employee-modal').close();page='training';return render();}
 if(action==='training-ack')return mutation('training-ack',{documentId:id},'Formación marcada como leída');
 if(action==='clock-mode'){clockMode=id;document.querySelectorAll('.clock-opt').forEach(x=>x.classList.toggle('active',x.dataset.id===id));return renderClockMode()}
 if(action==='clock-scan'){closeClock();return scanQr(id)}
 if(action==='clock-qr-new')return renderMyQr();
 if(action==='self-clock'){const a=myAssignments().find(x=>x.id===id);if(a){const kind=a.checkIn?'Salida':'Entrada';const btnEl=el;btnEl.disabled=true;clockResult={id,ok:null,text:'Registrando '+kind.toLowerCase()+'…',at:Date.now()};if($('#clock-service-summary'))renderClockModal();
  try{const geoMode=geoShifts().some(x=>x.id===a.id);const location=geoMode?await forcedLocation():await attendanceLocation(a.serviceId,a.id);await api('clock',{id,revision:a.revision,action:a.checkIn?'out':'in',...location,...(geoMode?{mode:'geo'}:{})});
   clockResult={id,ok:true,text:kind+' aceptada · registrada a las '+hmNow(),at:Date.now()};await load();notice(kind+' registrada');}
  catch(e){clockResult={id,ok:false,text:kind+' denegada · '+(e.message||'No se pudo fichar'),at:Date.now()};error(e)}
  if($('#employee-modal').open&&$('#employee-modal').classList.contains('clock-dialog'))renderClockModal();return}}

 if(action==='logout'){try{await api('logout',{})}catch{}state={};location.replace('/entrar?out=1');return}
 if(action==='cal-day'&&calDesk()){const d=new Date(id+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});return modal(d.charAt(0).toUpperCase()+d.slice(1),calDayPanel(id,null,null,true));}
 if(action==='cal-day'){calSel=calSel===id?'':id;document.querySelectorAll('.cal-day.sel').forEach(x=>x.classList.remove('sel'));if(calSel)el.classList.add('sel');const p=$('#cal-daypanel');if(p){p.innerHTML=calDayPanel(calSel);if(calSel&&matchMedia('(max-width:900px)').matches)p.scrollIntoView({behavior:'smooth',block:'nearest'});}return;}
 if(action==='detail')return detail(id);
 if(action==='coord-open'){coordKey=id;coordSel.clear();coordFilter='all';page='coordination';render();return window.scrollTo({top:0})}
 if(action==='reject')return rejectModal(id);
 if(action==='withdraw')return withdrawModal(id);
 if(action==='withdraw-cancel'){if(!confirm('¿Anular tu solicitud de baja? Seguirás en el turno.'))return;try{await api('assignment-withdraw-cancel',{id});await load();notice('Solicitud anulada. Sigues en el turno.');}catch(ex){error(ex)}return;}
 if(action==='confirm'){const a=myAssignments().find(x=>x.id===id);if(a){if($('#employee-modal').open)$('#employee-modal').close();return mutation('confirm',{id,revision:a.revision,status:'confirmed'},'Turno confirmado')}}
 if(action==='qr')return showQR(id);
 if(action==='availability')return availabilityModal(el.dataset.date);
 if(action==='set-available'||action==='set-unavailable'){
  const a=list('availability').find(x=>x.date===id),slots=action==='set-available'?[...selectedAvailabilitySlots.date].sort((x,y)=>x-y):[];
  if(action==='set-available'&&!slots.length)return error(new Error('Selecciona al menos una hora disponible.'));
  $('#employee-modal').close();return mutation('availability',{date:id,status:action==='set-available'?'available':'unavailable',slots,...(a?{revision:a.revision}:{})},'Disponibilidad actualizada');
 }
 if(action==='avail-more'){const y=window.scrollY;availMonths+=3;render();window.scrollTo(0,y);return;}
 if(action==='prev-month'||action==='next-month'){
  const [y,m]=month.split('-').map(Number),d=new Date(y,m-1+(action==='next-month'?1:-1),1);month=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return render();
 }
 if(action==='wdoc-up')return uploadChecklistDoc(id);
 if(action==='print-payroll'){let pa=document.getElementById('print-area');if(!pa){pa=document.createElement('div');pa.id='print-area';document.body.appendChild(pa);}pa.innerHTML=payrollPaper(selectedPayrollMonth);document.body.classList.add('print-pp');window.print();setTimeout(()=>document.body.classList.remove('print-pp'),800);return;}
 if(action==='password')return passwordModal();
});
$('#login-form').onsubmit=async e=>{
 e.preventDefault();const b=e.target.querySelector('button[type=submit]'),err=$('#login-error');b.disabled=true;err.hidden=true;
 try{await api('login',Object.fromEntries(new FormData(e.target)));await load()}catch(ex){err.textContent=ex.message;err.hidden=false}finally{b.disabled=false}
};
$('#employee-content').addEventListener('change',e=>{
 if(e.target.id==='clock-month'){clockMonth=e.target.value;return clockPage()}
 if(e.target.id==='payroll-month'){selectedPayrollMonth=e.target.value;return settlementsPage()}
 if(e.target.id==='crew-key-select'){crewKey=e.target.value;selectedCrewBlock='all';crewWorkTypes.clear();crewSelectedIds.clear();crewControlPage()}
 if(e.target.id==='crew-block-select'){selectedCrewBlock=e.target.value;crewControlPage()}
 if(e.target.matches('[data-crew-select]')){const id=e.target.dataset.crewSelect;if(e.target.checked)crewSelectedIds.add(id);else crewSelectedIds.delete(id);e.target.closest('.cc-person')?.classList.toggle('cc-selected',e.target.checked);const counter=$('.cc-toolbar-right span');if(counter)counter.textContent=crewSelectedIds.size+' seleccionados'}
});
$('#employee-content').addEventListener('input',e=>{
 if(e.target.id==='coord-search'){coordSearch=e.target.value;const c=e.target.selectionStart;coordinationPage();const f=$('#coord-search');if(f){f.focus();f.setSelectionRange(c,c)}return}
 if(e.target.id!=='crew-search')return;
 crewSearch=e.target.value;const cursor=e.target.selectionStart;crewControlPage();
 const field=$('#crew-search');if(field){field.focus();field.setSelectionRange(cursor,cursor)}
});
$('#modal-close').onclick=()=>{stopQrCamera();closeClock()};$('#employee-modal').addEventListener('close',()=>{stopQrCamera();stopQrRefresh();$('#employee-modal').classList.remove('clock-dialog','ccm-dialog')});
/* v187 · menú lateral táctil: en móvil y iPad se abre con ☰ o deslizando desde el borde izquierdo y se cierra
   deslizando a la izquierda o tocando fuera; en ordenador «‹» lo oculta como hasta ahora. */
{
 const sb=$('.sidebar'),DESK=()=>innerWidth>=1200;
 let scrim=document.getElementById('side-scrim');if(!scrim){scrim=document.createElement('div');scrim.id='side-scrim';document.body.appendChild(scrim);}
 const setOpen=on=>{sb.classList.toggle('open',on);document.body.classList.toggle('side-open',on&&!DESK());sb.style.transform='';sb.style.transition='';scrim.style.opacity='';};
 $('#mobile-menu').onclick=()=>setOpen(!sb.classList.contains('open'));
 scrim.onclick=()=>setOpen(false);
 {const sc=$('#side-close');if(sc)sc.onclick=()=>setOpen(false);}
 new MutationObserver(()=>{if(!sb.classList.contains('open'))document.body.classList.remove('side-open');else if(!DESK())document.body.classList.add('side-open');}).observe(sb,{attributes:true,attributeFilter:['class']});
 addEventListener('resize',()=>{if(DESK())setOpen(false);});
 // Gesto: arrastrar con el dedo, el menú sigue al dedo y al soltar se abre o se cierra.
 let t=null;
 document.addEventListener('touchstart',e=>{if(DESK()||document.body.classList.contains('wa-open')||e.touches.length>1)return;const x=e.touches[0].clientX,y=e.touches[0].clientY,open=sb.classList.contains('open');
  if(open||x<=28)t={x,y,open,w:sb.getBoundingClientRect().width||320,dx:0,lock:null};},{passive:true});
 document.addEventListener('touchmove',e=>{if(!t)return;const dx=e.touches[0].clientX-t.x,dy=e.touches[0].clientY-t.y;
  if(t.lock===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;t.lock=Math.abs(dx)>Math.abs(dy)*1.2;if(!t.lock){t=null;return;}}
  t.dx=dx;const off=t.open?Math.min(0,dx):Math.min(0,-t.w-24+Math.max(0,dx));sb.style.transition='none';sb.style.transform='translateX('+off+'px)';scrim.style.opacity=String(Math.max(0,Math.min(1,1+off/t.w)));if(!t.open)document.body.classList.add('side-dragging');},{passive:true});
 document.addEventListener('touchend',()=>{if(!t)return;const {dx,open,lock}=t;t=null;document.body.classList.remove('side-dragging');if(!lock){sb.style.transform='';sb.style.transition='';return;}setOpen(open?dx>-70:dx>70);},{passive:true});
}
let formDirty=false;
document.addEventListener('input',e=>{const t=e.target;if(t.closest&&t.closest('form')&&!t.closest('#employee-modal'))formDirty=true},true);
document.addEventListener('submit',()=>{setTimeout(()=>{formDirty=false},0)},true);
/* v76 · Mi ficha: aviso si sales con cambios sin guardar. */
document.addEventListener('click',e=>{if(!e.target.closest)return;const pf=e.target.closest('#pf-form');
 if(pf&&e.target.closest('button')&&!e.target.closest('[type=submit],[data-action="profile-tab"],[data-page]'))formDirty=true;
 const nav=e.target.closest('[data-page],[data-action="profile-tab"]');
 if(nav&&page==='profile'&&formDirty&&$('#pf-form')&&!(nav.dataset.page==='profile')){
  if(!confirm('Tienes cambios sin guardar en tu ficha.\n\nSi sales ahora se perderán. Pulsa «Cancelar» para quedarte y usar «Guardar y siguiente».')){e.preventDefault();e.stopImmediatePropagation();return;}
 }
 if(e.target.closest('[data-page]'))formDirty=false;},true);
window.addEventListener('beforeunload',e=>{if(page==='profile'&&formDirty&&$('#pf-form')){e.preventDefault();e.returnValue='';}});
function canAutoRefresh(){const f=document.activeElement;if(page==='messages'&&state.officeMode)return false;return state.user&&!formDirty&&!document.hidden&&!$('#employee-modal').open&&!isLoading&&!(f&&f.matches('input,textarea,select'))&&!$('.sidebar').classList.contains('open')}
/* v146 · datos móviles: antes se descargaba todo cada 45 s (y cada 12 s en Coordinación) aunque no hubiera cambios.
   Ahora se pregunta primero si algo ha cambiado (respuesta de unos bytes) y solo entonces se recarga. */
let lastRev=null,revAt=0;
async function revChanged(){try{const r=await fetch('/api/office/rev',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return false;const d=await r.json();revAt=Date.now();if(lastRev===null){lastRev=d.rev;return false;}if(d.rev===lastRev)return false;lastRev=d.rev;return true;}catch{return false}}
setInterval(async()=>{if(!state.user||isLoading)return;if((document.hidden||slowNet())&&Date.now()-revAt<60000)return;if(!(await revChanged()))return;
 if(canAutoRefresh()){NovaQuiet.when(()=>canAutoRefresh()?load():null)}else if(document.hidden){api('state').then(st=>{if(st?.user?.role==='worker'){state=st;empNotifyTick();}}).catch(()=>{})}},20000);
setInterval(()=>{try{empNotifyTick()}catch{}},60000);
setInterval(async()=>{if(page==='coordination'&&coordKey&&canAutoRefresh()&&!document.querySelector('.nqr')&&!isLoading&&await revChanged()){NovaQuiet.when(()=>canAutoRefresh()?load():null)}},8000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&canAutoRefresh())load()});
window.addEventListener('online',()=>{if(state.user)load()});
window.addEventListener('popstate',()=>{const m=location.hash.match(/^#\/servicio\/(.+)$/);if(m&&myAssignments().some(a=>a.id===decodeURIComponent(m[1]))){serviceDetailId=decodeURIComponent(m[1]);page='service';}else if(page==='service')page=servicePrev||'services';render();});
load();
/* v33 tiempo real */
/* v221 · datos móviles: solo se consulta cada 3 s con el QR o un chat abiertos; si no, cada 15 s (30 s con datos móviles o ahorro de datos) */
const slowNet=()=>{const c=navigator.connection;return !!c&&(c.saveData||c.type==='cellular'||/(^|-)2g|3g/.test(c.effectiveType||''));};
(()=>{let rev=null,pending=false,lastHidden=0,lastTick=0;setInterval(async()=>{if(!state.user||pending)return;if(document.hidden){if(Date.now()-lastHidden<30000)return;lastHidden=Date.now();}{const fast=($('#clock-qr')&&qrWatch)||(page==='messages'&&$('#emp-chat'))||page==='coordination';if(!fast&&Date.now()-lastTick<(slowNet()?30000:15000))return;lastTick=Date.now();}try{const r=await fetch('/api/office/rev',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;const d=await r.json();if(rev===null){rev=d.rev;return;}if(d.rev!==rev&&$('#clock-qr')&&qrWatch&&!isLoading){rev=d.rev;pending=true;try{await load();await checkQrAccepted();}finally{pending=false;}return;}if(d.rev!==rev&&page==='messages'&&$('#emp-chat')&&!isLoading&&!$('#employee-modal').open){rev=d.rev;pending=true;try{state=await api('state');empChatRefresh();}finally{pending=false;}return;}if(d.rev===rev||!canAutoRefresh()||document.querySelector('.nqr'))return;if(!NovaQuiet.idle())return;pending=true;rev=d.rev;try{await NovaQuiet.run(load);}finally{pending=false;}}catch{}},3000);})();
/* v97 · aviso de mensaje pulsado con NOVA Crew ya abierta → ir a ese chat. */
window.addEventListener('nova-open-chat',()=>{if(state.user)load();});
window.addEventListener('nova-go',()=>{if(state.user)load();});
/* v175 · modo sin conexión: se ve lo último guardado (servicios, horarios, coordinación) y se actualiza solo al volver la cobertura. */
function offlineMode(on,at){
 let el=document.getElementById('nova-offline');
 if(!on){if(el)el.remove();document.body.classList.remove('is-offline');return;}
 offlineAt=at||offlineAt||Date.now();document.body.classList.add('is-offline');
 if(!el){el=document.createElement('div');el.id='nova-offline';el.setAttribute('role','status');document.body.appendChild(el);}
 const d=new Date(offlineAt),t=d.toLocaleTimeString('es-ES',{timeZone:TZ,hour:'2-digit',minute:'2-digit'}),same=d.toDateString()===new Date().toDateString();
 el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5a15 15 0 0 1 11.3 3.8M5 12.6a10 10 0 0 1 5.2-2.5M16.8 11.4a10 10 0 0 1 2.2 1.2M8.5 16.3a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/></svg><span><b>Sin conexión</b> · datos de '+(same?'las '+t:d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})+' '+t)+'</span>';
}
window.addEventListener('offline',()=>{if(state.user)offlineMode(true,Date.now());});
window.addEventListener('online',()=>{if(state.user){offlineMode(false);setTimeout(()=>load(),300);}});
if(navigator.onLine===false)document.addEventListener('DOMContentLoaded',()=>{if(state.user)offlineMode(true);});

/* v190 · tirar hacia abajo para actualizar */
window.addEventListener('nova:refresh',e=>{Promise.resolve().then(()=>load()).catch(()=>{}).finally(()=>e.detail&&e.detail.done&&e.detail.done());});
/* v191 · cabecera con sombra al desplazar */
addEventListener('scroll',()=>document.body.classList.toggle('emp-scrolled',(window.scrollY||document.documentElement.scrollTop)>6),{passive:true});
})();


