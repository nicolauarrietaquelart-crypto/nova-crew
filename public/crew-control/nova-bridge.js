/* NOVA Crew · puente de Crew Control. Abre el día asignado al Crew Head, añade «Volver al área de empleado»
   y deja la gestión de personal, PDF y cierre del servicio completo a Gestoría. */
(()=>{'use strict';
const params=new URLSearchParams(location.search),madrid=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms)),today=madrid(Date.now()),yesterday=madrid(Date.now()-864e5);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const human=d=>new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
try{localStorage.removeItem('crew-control-remembered-service')}catch{}
const header=document.querySelector('header .wrap');
const back=document.createElement('a');back.href='/empleado.html';back.className='nova-back';back.title='Volver al área de empleado';back.setAttribute('aria-label','Volver al área de empleado');back.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const daySelect=document.createElement('select');daySelect.className='nova-day';daySelect.hidden=true;daySelect.setAttribute('aria-label','Día como Crew Head');
const scanBtn=document.createElement('button');scanBtn.type='button';scanBtn.className='nova-scan';scanBtn.hidden=true;scanBtn.title='Escanear QR';scanBtn.setAttribute('aria-label','Escanear QR');scanBtn.innerHTML='<svg class="nova-qr-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M7 12h10" stroke-width="2.6"/><path d="M8 8.5v-1h2M14 7.5h2v1M8 15.5v1h2M16 15.5v1h-2"/></svg><span>Escanear QR</span>';
if(header){const brand=header.querySelector('.brand');const bar=document.createElement('div');bar.className='nova-hdr';bar.append(daySelect,scanBtn,back);(brand||header.firstChild).after(bar);}
let names={},current=null,geo=null;
async function redeem(token){
 try{return await api('qr-redeem',{token});}
 catch(e){
  if(!/ubicaci/i.test(e.message))throw e;
  if(!geo||Date.now()-geo.at>60000){const pos=await new Promise((res,rej)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(res,rej,{enableHighAccuracy:true,timeout:12000,maximumAge:30000}):rej(new Error('Sin geolocalización'))).catch(err=>{throw new Error(err.code===1?'Permite la ubicación para validar fichajes en este recinto.':'No se ha podido obtener tu ubicación.')});geo={latitude:pos.coords.latitude,longitude:pos.coords.longitude,at:Date.now()};}
  return api('qr-redeem',{token,latitude:geo.latitude,longitude:geo.longitude});
 }
}
scanBtn.onclick=()=>window.NovaQrScanner?.open({title:'Escanear QR',subtitle:(current?(services[current.serviceId]?.name||'')+' · ':'')+'el trabajador queda presente al instante',onToken:async token=>{
 const r=await redeem(token);const name=names[r.workerId]||'Trabajador',time=new Date(r.time).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
 setTimeout(()=>{try{window.crewCheckRemoteChanges?.()}catch{}},300);
 return {label:name+' · '+(r.action==='in'?'Presente':'Salida')+' '+time,short:name.split(' ')[0]+' '+(r.action==='in'?'presente':'salida')};
}});
const start=document.getElementById('startScreen'),app=document.getElementById('appScreen');
const panel=document.createElement('section');panel.id='novaCrewStart';panel.className='card login-card';panel.innerHTML='<div class="nova-status">Cargando tus servicios como Crew Head…</div>';
(start||app).before(panel);
const status=(text,error=false)=>{let box=panel.querySelector('.nova-status');if(!box){box=document.createElement('div');box.className='nova-status';panel.append(box);}box.className='nova-status'+(error?' error':'');box.textContent=text;};
const sync=()=>{const open=app&&!app.classList.contains('hidden');panel.classList.toggle('hidden',open);};
if(app)new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
const startStatus=document.getElementById('startStatus');
if(startStatus)new MutationObserver(()=>{const t=startStatus.textContent.trim();if(t&&!/Abriendo/.test(t))status(t,/error|no está|no disponible/i.test(startStatus.className+' '+t));}).observe(startStatus,{childList:true,subtree:true,characterData:true,attributes:true});
const novaMode=(()=>{try{return sessionStorage.getItem('nova-mode')==='worker'?{'x-nova-mode':'worker'}:{};}catch{return {};}})();
/* v175 · sin conexión: Crew Control abre con lo último guardado en este dispositivo (días, servicios y código del día). */
const ccGet=k=>{try{return JSON.parse(localStorage.getItem('nova-cc-'+k)||'null')}catch{return null}},ccPut=(k,v)=>{try{localStorage.setItem('nova-cc-'+k,JSON.stringify(v))}catch{}};
async function apiCached(op,body,k){try{const d=await api(op,body);ccPut(k,{at:Date.now(),d});return d;}catch(e){if(e.status&&e.status<500)throw e;const c=ccGet(k);if(!c)throw e;window.__ccOffline=c.at;return c.d;}}
async function api(op,body){const r=await fetch('/api/office/'+op,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'content-type':'application/json',...novaMode}:{...novaMode},body:body?JSON.stringify(body):undefined});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||'No se ha podido abrir Crew Control.'),{status:r.status});return d;}
let days=[],services={};
async function openDay(day){
 current=day;scanBtn.hidden=false;
 status('Abriendo '+(services[day.serviceId]?.name||'el servicio')+' · '+human(day.date)+'…');
 try{
  const {code}=await apiCached('crew-open',{serviceId:day.serviceId,date:day.date},'code-'+day.serviceId+'|'+day.date);
  history.replaceState(null,'','?service='+encodeURIComponent(day.serviceId)+'&date='+encodeURIComponent(day.date));
  daySelect.value=day.serviceId+'|'+day.date;
  const input=document.getElementById('serviceCodeInput'),remember=document.getElementById('crewRememberService');
  if(remember)remember.checked=false;
  input.value=code;
  await window.openExistingService();
  for(const id of ['serviceName','serviceDate','venue']){const el=document.getElementById(id);if(el){el.readOnly=true;el.title='Se gestiona en NOVA';}}
  /* v244 · contacto del recinto para el Crew Head */
  document.querySelector('.nova-venue')?.remove();const sv=services[day.serviceId]||{},vEl=document.getElementById('venue');
  if(vEl&&(sv.venueContactName||sv.venueContactPhone)){const d=document.createElement('div');d.className='nova-venue';const ph=String(sv.venueContactPhone||'');d.innerHTML='<span>Contacto recinto</span> <b>'+esc(sv.venueContactName||'')+'</b>'+(ph?' <a href="tel:'+esc(ph.replace(/[^+\d]/g,''))+'">Llamar · '+esc(ph)+'</a>':'');(vEl.closest('section.card')||vEl).insertAdjacentElement(vEl.closest('section.card')?'beforebegin':'afterend',d);}
 }catch(e){status(e.message,true);}
}
async function init(){
 let state;
 try{state=await apiCached('state',null,'state');}catch(e){if(e.status===401){location.replace('/empleado.html');return;}status(e.message,true);return;}
 if(state.user?.role!=='worker'){location.replace('/');return;}
 services=Object.fromEntries((state.services||[]).map(s=>[s.id,s]));
 names=Object.fromEntries((state.coordinatorWorkers||[]).map(w=>[w.id,w.name]));
 const all=(state.crewHeadDays||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
 /* v95 · hoy y futuros (y la noche de ayer si su turno sigue); los ya terminados no. */
 const nowMin=(()=>{const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':').map(Number);return h*60+m;})();
 const overnightLive=d=>(state.coordinatorBlocks||[]).some(b=>b.serviceId===d.serviceId&&b.date===d.date&&b.end&&b.start&&b.end<=b.start&&nowMin<=Math.min(1439,Number(b.end.slice(0,2))*60+Number(b.end.slice(3,5))+240));
 days=all.filter(d=>d.date>=today||(d.date===yesterday&&overnightLive(d)));
 const next=all.find(d=>d.date>today);
 if(all.length&&!days.length){panel.innerHTML='<h2>Crew Control</h2><p>Tus servicios como Crew Head ya han terminado: Crew Control no abre servicios pasados.</p><a class="nova-back" style="margin:0" href="/empleado.html">‹ Volver al área de empleado</a>';return;}
 if(!days.length){panel.innerHTML='<h2>Crew Control</h2><p>Crew Control está disponible solo para el trabajador asignado como Crew Head de un servicio, en los días de su asignación.</p><a class="nova-back" style="margin:0" href="/empleado.html">‹ Volver al área de empleado</a>';return;}
 daySelect.innerHTML=days.map(d=>'<option value="'+esc(d.serviceId+'|'+d.date)+'">'+esc(new Date(d.date+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'short'})+' · '+(services[d.serviceId]?.name||'Servicio'))+'</option>').join('');
 daySelect.hidden=true;daySelect.remove();
 
 panel.innerHTML='<h2>Crew Control</h2><p>Tus servicios como Crew Head. Elige cuál abrir.</p><div class="nova-days">'+days.map((d,i)=>'<button type="button" data-i="'+i+'" class="'+(d.date===today?'today':'')+'"><span>'+esc(services[d.serviceId]?.name||'Servicio')+'<br><small>'+esc(services[d.serviceId]?.venue||'')+'</small></span><small>'+esc(d.date===today?'Hoy':human(d.date))+'</small></button>').join('')+'</div><div class="nova-status" hidden></div>';
 panel.querySelector('.nova-status').hidden=true;
 panel.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{panel.querySelector('.nova-status').hidden=false;openDay(days[Number(b.dataset.i)]);});
 const wanted=days.find(d=>d.serviceId===params.get('service')&&d.date===params.get('date'));
 const pick=wanted||(days.length===1?days[0]:days.find(d=>d.date===today));
 if(pick){panel.querySelector('.nova-status').hidden=false;openDay(pick);}
}
/* v118 · las líneas aún sin cubrir se ven (categoría y horario) pero no se pueden tocar. */
const markVacant=()=>{for(const row of document.querySelectorAll('#appScreen tr, #appScreen .worker-card, #appScreen .row')){if(row.classList.contains('nova-vacant'))continue;const t=row.textContent||'';if(/SIN CUBRIR/.test(t)){row.classList.add('nova-vacant');row.querySelectorAll('input,select,textarea,button').forEach(el=>{el.disabled=true;el.tabIndex=-1;});}}};
if(app)new MutationObserver(()=>{clearTimeout(markVacant.t);markVacant.t=setTimeout(markVacant,60);}).observe(app,{childList:true,subtree:true});
init();
})();
