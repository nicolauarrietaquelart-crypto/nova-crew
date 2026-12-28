/* v94 · Chat con aspecto de WhatsApp para NOVA Office, NOVA Crew y NOVA Clientes.
   En móvil la conversación ocupa toda la pantalla (cabecera con «atrás», fondo, burbujas con hora y barra de escribir). */
(()=>{
 /* v103 · la fuente se carga sin bloquear la página: si Google Fonts va lento, NOVA se ve igual con la fuente del sistema. */
 if(!document.querySelector('link[href*="Plus+Jakarta+Sans"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';document.head.appendChild(l);}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const mq=window.matchMedia('(max-width:850px)');
 const touch=window.matchMedia('(pointer:coarse)').matches;
 const dkey=d=>new Date(d).toLocaleDateString('en-CA');
 const time=d=>new Date(d).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
 function dayLabel(d){
  const t=new Date(),x=new Date(d),k=dkey(x);
  if(k===dkey(t))return 'Hoy';
  const y=new Date(t);y.setDate(t.getDate()-1);if(k===dkey(y))return 'Ayer';
  const diff=(t-x)/864e5;
  if(diff>0&&diff<6){const w=x.toLocaleDateString('es-ES',{weekday:'long'});return w[0].toUpperCase()+w.slice(1);}
  return x.toLocaleDateString('es-ES',diff>300?{day:'numeric',month:'long',year:'numeric'}:{day:'numeric',month:'long'});
 }
 /* v106 · adjuntos: foto, vídeo, audio o archivo */
 const fileURL=id=>'/api/office/chat-file?id='+encodeURIComponent(id);
 const kb=n=>n>1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
 const mmss=s=>{s=Math.max(0,Math.round(Number(s)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 function attHTML(a){
  if(!a||!a.id)return '';const u=esc(fileURL(a.id));
  if(a.kind==='image')return '<a class="wa-img" href="'+u+'" target="_blank" rel="noopener"><img src="'+u+'" loading="lazy" alt="Foto"></a>';
  if(a.kind==='video')return '<video class="wa-video" controls playsinline preload="metadata" src="'+u+'"></video>';
  if(a.kind==='audio'){let h=0;for(const c of String(u))h=(h*31+c.charCodeAt(0))>>>0;const bars=Array.from({length:30},(_,k)=>{h=(h*1103515245+12345)>>>0;const v=0.28+((h>>>16)%1000)/1000*0.72*(0.55+0.45*Math.sin(k/30*Math.PI));return '<i style="height:'+Math.round(Math.min(1,v)*100)+'%"></i>';}).join('');
   return '<div class="wa-audio" data-dur="'+(Number(a.duration)||0)+'"><button type="button" class="wa-play" aria-label="Reproducir audio"><svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.4-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z"/></svg><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg></button><div class="wa-wave" role="slider" aria-label="Posición del audio">'+bars+'</div><span class="wa-ad">'+(a.duration?mmss(a.duration):'0:00')+'</span><button type="button" class="wa-rate" aria-label="Velocidad">1×</button><audio preload="metadata" src="'+u+'"></audio></div>';}
  const ext=(String(a.name||'').split('.').pop()||'').toUpperCase().slice(0,5);
  return '<a class="wa-filebox" href="'+u+'" target="_blank" rel="noopener"><span class="wa-file-ic"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2.5H6.5A1.5 1.5 0 0 0 5 4v16a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 20V7.5zM14 2.5v5h5M8.5 13h7M8.5 16.5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="wa-file-meta"><b>'+esc(a.name||'Archivo')+'</b><small>'+(ext?ext+' · ':'')+kb(a.size||0)+'</small></span></a>';
 }
 const preview=(t,a)=>t||(a?(a.kind==='image'?'📷 Foto':a.kind==='audio'?'🎤 Audio':a.kind==='video'?'🎬 Vídeo':'📎 '+(a.name||'Archivo')):'');
 const TICK1='<svg viewBox="0 0 16 11" aria-hidden="true"><path d="M11.1.6 4.9 7.4 2 4.6.9 5.7l4 3.9 7.3-7.9z"/></svg>';
 const TICK2='<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M12.4.6 6.2 7.4 3.3 4.6 2.2 5.7l4 3.9 7.3-7.9zM16.2.6 10 7.4l-.9-.9-1.1 1.2 2 1.9 7.3-7.9z"/></svg>';
 const CLIP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 6.5 8.6 14.4a2 2 0 0 0 2.8 2.8l8-8a4 4 0 0 0-5.6-5.6l-8.3 8.3a6 6 0 0 0 8.5 8.5l7.3-7.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H8.5a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2H13v-2.6a6 6 0 0 0 5-5.9z"/></svg>';
 const TRASH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.8c0-.4.4-.8.8-.8h3.4c.4 0 .8.4.8.8V7M6.5 7l.9 12.2c.1 1 .9 1.8 1.9 1.8h5.4c1 0 1.8-.8 1.9-1.8L17.5 7M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const SEND='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z"/></svg>';
 const BACK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 /* items: [{mine,text,at,author,tag,meta,isNew,read}] · read: true (✓✓ azul), false (✓✓ gris), undefined (✓) */
 function thread(items,empty){
  if(!items.length)return '<div class="wa-empty"><span>'+(empty||'Todavía no hay mensajes.')+'</span></div>';
  let html='',lastDay='',lastSide='',lastAuthor='';
  /* v168 · como WhatsApp: separador «N mensajes no leídos» antes del primero sin leer. */
  const unreadN=items.filter(m=>m.isNew&&!m.mine).length;let unreadDone=false;
  for(const m of items){
   if(unreadN&&!unreadDone&&m.isNew&&!m.mine){html+='<div class="wa-unread"><span>'+unreadN+' mensaje'+(unreadN===1?'':'s')+' no leído'+(unreadN===1?'':'s')+'</span></div>';unreadDone=true;lastSide='';}
   const k=m.at?dkey(m.at):'';
   if(k&&k!==lastDay){html+='<div class="wa-day"><span>'+esc(dayLabel(m.at))+'</span></div>';lastDay=k;lastSide='';}
   const side=m.mine?'out':'in',cont=side===lastSide&&(m.author||'')===lastAuthor;
   const tick=m.mine?'<i class="wa-tick'+(m.read===true?' read':'')+'">'+(m.read===undefined?TICK1:TICK2)+'</i>':'';
   const snip=(m.text||'').trim()||(m.att?(m.att.kind==='audio'?'🎤 Audio':m.att.kind==='image'?'📷 Foto':m.att.kind==='video'?'🎬 Vídeo':'📎 '+(m.att.name||'Archivo')):'');
   html+='<div class="wa-row '+side+(cont?' cont':'')+'"><div class="wa-b'+(m.isNew?' new':'')+'"'+(m.id?' data-mid="'+esc(m.id)+'" data-ra="'+esc(m.mine?'Tú':(m.author||m.who||''))+'" data-rt="'+esc(snip.slice(0,160))+'"'+(m.del?' data-candel="1"':''):'')+'>'+(m.del&&m.id?'<button type="button" class="wa-del" data-wa-del="'+esc(m.id)+'" aria-label="Borrar mensaje" title="Borrar mensaje">'+TRASH+'</button>':'')+
    (m.tag?'<span class="wa-tag">'+esc(m.tag)+'</span>':'')+
    (m.author&&!cont?'<span class="wa-author">'+esc(m.author)+'</span>':'')+
    (m.reply?'<span class="wa-quote" data-goto="'+esc(m.reply.id||'')+'"><b>'+esc(m.reply.author||'')+'</b><span>'+esc(m.reply.text||'')+'</span></span>':'')+
    attHTML(m.att)+(m.text?'<span class="wa-text">'+esc(m.text)+'</span>':'<span class="wa-text wa-notext"></span>')+
    (m.meta?'<span class="wa-meta">'+esc(m.meta)+'</span>':'')+
    '<span class="wa-time">'+(m.at?time(m.at):'')+tick+'</span></div></div>';
   lastSide=side;lastAuthor=m.author||'';
  }
  return html;
 }
 function head({title,sub='',avatar='',avatarClass='',back=true,extra=''}){
  return '<header class="wa-head">'+(back?'<button type="button" class="wa-back" aria-label="Volver">'+BACK+'</button>':'')+
   '<span class="wa-av '+esc(avatarClass)+'">'+avatar+'</span><div class="wa-title"><b>'+esc(title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'+extra+'</header>';
 }
 function compose({id,name='content',placeholder='Mensaje',max=2000,hidden='',before=''}){
  return '<form id="'+esc(id)+'" class="wa-compose">'+hidden+before+'<div class="wa-input"><button type="button" class="wa-attach" aria-label="Adjuntar foto o archivo">'+CLIP+'</button><textarea name="'+esc(name)+'" rows="1" maxlength="'+max+'" placeholder="'+esc(placeholder)+'" enterkeyhint="'+(touch?'enter':'send')+'"></textarea></div>'+
   '<div class="wa-rec"><button type="button" class="wa-rec-cancel" aria-label="Eliminar audio">'+TRASH+'</button><span class="wa-rec-dot"></span><span class="wa-rec-t">0:00</span><span class="wa-rec-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Desliza para cancelar</span></div>'+
   '<div class="wa-rec-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><svg class="up" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'+
   '<button class="wa-send" type="submit" aria-label="Enviar"><span class="ic-send">'+SEND+'</span><span class="ic-mic">'+MIC+'</span></button>'+
   '<input type="file" class="wa-file-in" hidden accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"></form>';
 }
 const drafts={};
 let vvFn=null;
 /* screen: contenedor .wa-screen · onBack: qué hacer al pulsar «atrás» · key: para conservar el borrador entre recargas */
 function wire(screen,{onBack,key,attach,onDelete}={}){
  if(!screen)return;
  const body=screen.querySelector('.wa-body'),form=screen.querySelector('.wa-compose'),ta=form&&form.querySelector('textarea');
  const toBottom=()=>{if(body)body.scrollTop=body.scrollHeight;};
  /* v168 · al abrir: situarse en el separador de no leídos (o al final) y mantenerlo mientras cargan fotos, sin saltos. */
  if(body&&!body.dataset.anchored){body.dataset.anchored='1';let user=false;const stop=()=>{user=true;};
   ['touchstart','wheel','keydown'].forEach(ev=>body.addEventListener(ev,stop,{passive:true,once:true}));
   const place=()=>{if(user)return;const u=body.querySelector('.wa-unread');if(u)body.scrollTop=Math.max(0,u.offsetTop-body.offsetTop-12-(u.offsetParent===body?-body.offsetTop:0));else toBottom();};
   place();requestAnimationFrame(place);
   body.querySelectorAll('img,video').forEach(m=>{m.addEventListener('load',place,{once:true});m.addEventListener('loadedmetadata',place,{once:true});});
   setTimeout(()=>{user=true;},2500);
  }else{toBottom();requestAnimationFrame(toBottom);}
  const back=screen.querySelector('.wa-back');if(back&&onBack)back.onclick=onBack;
  /* v192 · deslizar desde el borde izquierdo hacia la derecha para volver a la lista (como en iPhone) */
  if(back&&onBack&&!screen.dataset.swipeBack){screen.dataset.swipeBack='1';let sb=null;
   screen.addEventListener('touchstart',e=>{if(!mq.matches||e.touches.length>1)return;const t=e.touches[0];if(t.clientX>30)return;sb={x:t.clientX,y:t.clientY,dx:0,lock:null};},{passive:true});
   const peer=()=>screen.parentNode&&[...screen.parentNode.children].find(el=>el!==screen&&el.offsetParent!==null);
   let dim=null,under=null;
   const paint=dx=>{const p=Math.min(1,dx/innerWidth);screen.style.translate=dx+'px 0';if(dim)dim.style.opacity=String(.28*(1-p));if(under)under.style.translate=(-28*(1-p))+'% 0';};
   const cleanup=()=>{screen.style.removeProperty('animation');screen.style.transition='';screen.style.boxShadow='';if(dim){dim.remove();dim=null;}if(under){under.style.translate='';under.style.transition='';under=null;}};
   screen.addEventListener('touchmove',e=>{if(!sb)return;const t=e.touches[0],dx=t.clientX-sb.x,dy=t.clientY-sb.y;if(sb.lock===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;sb.lock=dx>0&&Math.abs(dx)>Math.abs(dy)*1.2;if(!sb.lock){sb=null;return;}
     /* la animación de entrada (fill both) bloquea translate: se anula en línea con !important */
     screen.style.setProperty('animation','none','important');screen.style.boxShadow='-14px 0 34px rgba(0,0,0,.2)';
     dim=document.createElement('div');dim.className='wa-swipe-dim';document.body.appendChild(dim);
     under=peer()||null;if(under)under.style.transition='none';}
    sb.dx=Math.max(0,dx);sb.t=performance.now();sb.v=(sb.dx-(sb.last||0))/Math.max(1,sb.t-(sb.lt||sb.t-16));sb.last=sb.dx;sb.lt=sb.t;screen.style.transition='none';paint(sb.dx);},{passive:true});
   screen.addEventListener('touchend',()=>{if(!sb)return;const d=sb.dx,v=sb.v||0;sb=null;if(!dim){return;}
    const go=d>innerWidth*0.33||(v>0.5&&d>30);const ms=go?Math.max(120,Math.min(260,(innerWidth-d)/1.6)):220,ease='cubic-bezier(.2,.8,.2,1)';
    screen.style.transition='translate '+ms+'ms '+ease;dim.style.transition='opacity '+ms+'ms '+ease;if(under)under.style.transition='translate '+ms+'ms '+ease;
    requestAnimationFrame(()=>paint(go?innerWidth:0));
    setTimeout(()=>{if(go){document.body.dataset.waSwiped='1';cleanup();screen.style.translate=innerWidth+'px 0';try{onBack();}finally{setTimeout(()=>{delete document.body.dataset.waSwiped;},50);}}else{cleanup();screen.style.translate='';}},ms+10);},{passive:true});
   screen.addEventListener('touchcancel',()=>{if(!sb)return;sb=null;cleanup();screen.style.translate='';},{passive:true});}
  /* v111 · borrar mensajes: en el ordenador aparece la papelera al pasar por encima; en el móvil, al tocar el mensaje. */
  if(body&&onDelete&&!body.dataset.delWired){body.dataset.delWired='1';body.addEventListener('click',async e=>{
   const d=e.target.closest('[data-wa-del]');
   if(d){e.preventDefault();e.stopPropagation();if(!confirm('¿Borrar este mensaje para todos?'))return;d.disabled=true;try{await onDelete(d.dataset.waDel);}catch(x){flash(body,x.message||'No se pudo borrar.',true);d.disabled=false;}return;}
  });}
  /* v137 · como WhatsApp: deslizar a la derecha (táctil) o botón derecho / mantener pulsado → Responder, Copiar, Eliminar. */
  if(body&&form&&!body.dataset.ctxWired){body.dataset.ctxWired='1';
   const setReply=b=>{if(!b||!b.dataset.mid)return;form.dataset.replyId=b.dataset.mid;let bar=form.querySelector('.wa-replybar');if(!bar){bar=document.createElement('div');bar.className='wa-replybar';form.prepend(bar);}bar.innerHTML='<div class="wa-rb-in"><b>'+esc(b.dataset.ra||screen.querySelector('.wa-title b')?.textContent||'')+'</b><span>'+esc(b.dataset.rt||'')+'</span></div><button type="button" class="wa-rb-x" aria-label="Cancelar respuesta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>';bar.querySelector('.wa-rb-x').onclick=()=>clearReply(form);form.classList.add('replying');ta&&ta.focus();};
   const del=async b=>{if(!onDelete||!b.dataset.candel)return;if(!confirm('¿Borrar este mensaje para todos?'))return;try{await onDelete(b.dataset.mid);}catch(x){flash(body,x.message||'No se pudo borrar.',true);}};
   const menu=(b,x,y)=>{closeMenu();const m=document.createElement('div');m.className='wa-ctx';const items=[['reply','Responder',REPLY_IC]];if(b.dataset.rt&&!/^(🎤|📷|🎬|📎)/.test(b.dataset.rt))items.push(['copy','Copiar',COPY_IC]);if(onDelete&&b.dataset.candel)items.push(['del','Eliminar',TRASH]);
    m.innerHTML=items.map(([k,l,ic])=>'<button type="button" data-k="'+k+'" class="'+(k==='del'?'bad':'')+'">'+ic+'<span>'+l+'</span></button>').join('');document.body.appendChild(m);b.classList.add('ctx-on');
    const r=m.getBoundingClientRect();m.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';m.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';
    m.onclick=async e=>{const k=e.target.closest('[data-k]')?.dataset.k;closeMenu();if(k==='reply')setReply(b);else if(k==='copy'){try{await navigator.clipboard.writeText(b.querySelector('.wa-text')?.textContent||'');}catch{}}else if(k==='del')del(b);};};
   body.addEventListener('contextmenu',e=>{const b=e.target.closest('.wa-b[data-mid]');if(!b||e.target.closest('a,audio,video'))return;e.preventDefault();menu(b,e.clientX,e.clientY);});
   body.addEventListener('click',e=>{const q=e.target.closest('.wa-quote[data-goto]');if(q){const t=body.querySelector('.wa-b[data-mid="'+CSS.escape(q.dataset.goto)+'"]');if(t){t.scrollIntoView({block:'center',behavior:'smooth'});t.classList.add('wa-flash');setTimeout(()=>t.classList.remove('wa-flash'),1600);}}});
   let st=null;
   body.addEventListener('touchstart',e=>{const b=e.target.closest('.wa-b[data-mid]');if(!b||e.touches.length>1)return;const t=e.touches[0];st={b,x:t.clientX,y:t.clientY,dx:0,swipe:false,lp:setTimeout(()=>{if(st&&!st.swipe&&Math.abs(st.dx)<8){st.done=true;try{navigator.vibrate&&navigator.vibrate(15)}catch{}menu(b,t.clientX-60,t.clientY-20);}},480)};},{passive:true});
   body.addEventListener('touchmove',e=>{if(!st)return;const t=e.touches[0],dx=t.clientX-st.x,dy=t.clientY-st.y;st.dx=dx;if(!st.swipe&&(Math.abs(dy)>10||Math.abs(dx)>10))clearTimeout(st.lp);if(!st.swipe&&dx>12&&Math.abs(dx)>Math.abs(dy)*1.4)st.swipe=true;if(st.swipe){e.preventDefault();const d=Math.max(0,Math.min(dx,90));st.b.style.transform='translateX('+d+'px)';const ok=d>=60;if(ok&&!st.b.classList.contains('wa-swipe-ok')){try{navigator.vibrate&&navigator.vibrate(8)}catch{}}st.b.classList.toggle('wa-swipe-ok',ok);const row=st.b.closest('.wa-row')||st.b.parentElement;let ic=row.querySelector('.wa-swipe-ic');if(!ic){ic=document.createElement('span');ic.className='wa-swipe-ic';ic.innerHTML=REPLY_IC;row.prepend(ic);}ic.style.opacity=String(Math.min(1,d/60));ic.style.transform='translateY(-50%) scale('+(0.5+Math.min(1,d/60)*0.5)+')';ic.classList.toggle('ok',ok);}},{passive:false});
   const end=e=>{if(!st)return;clearTimeout(st.lp);const {b,swipe,dx,done}=st;st=null;if(done&&e.cancelable)e.preventDefault();if(swipe){b.style.transition='transform .22s cubic-bezier(.2,.9,.3,1.2)';b.style.transform='';{const ic=(b.closest('.wa-row')||b.parentElement).querySelector('.wa-swipe-ic');if(ic){ic.style.transition='opacity .2s,transform .2s';ic.style.opacity='0';setTimeout(()=>ic.remove(),220);}}setTimeout(()=>{b.style.transition='';b.classList.remove('wa-swipe-ok');},200);if(dx>=60){try{navigator.vibrate&&navigator.vibrate(10)}catch{}setReply(b);}}};
   body.addEventListener('touchend',end);body.addEventListener('touchcancel',end);
  }
  if(ta){
   const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,132)+'px';};
   if(key&&drafts[key]){ta.value=drafts[key];grow();}
   ta.addEventListener('input',()=>{grow();if(key)drafts[key]=ta.value;});
   ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(!touch||e.ctrlKey||e.metaKey)){e.preventDefault();if(ta.value.trim())form.requestSubmit();}});
   ta.addEventListener('focus',()=>setTimeout(toBottom,250));
   const send=form.querySelector('.wa-send');if(send)send.addEventListener('mousedown',e=>{if(document.activeElement===ta)e.preventDefault();});
   form.addEventListener('submit',()=>{if(key)delete drafts[key];});
   form.addEventListener('submit',()=>{if(form.dataset.replyId){window.__waReplyNext=form.dataset.replyId;clearReply(form);}},true);
   ta.addEventListener('keydown',e=>{if(e.key==='Escape'&&form.dataset.replyId)clearReply(form);});
   setupMedia(form,ta,body,attach,toBottom);
  }
  /* En el móvil, con el teclado abierto, la conversación se ajusta al hueco visible (como WhatsApp). */
  if(vvFn&&window.visualViewport){visualViewport.removeEventListener('resize',vvFn);visualViewport.removeEventListener('scroll',vvFn);}
  if(window.visualViewport){
   vvFn=()=>{if(!document.body.contains(screen)||!mq.matches){screen.style.height='';screen.style.top='';screen.style.bottom='';return;}const kb=window.innerHeight-visualViewport.height>120;screen.classList.toggle('wa-kb',kb);if(kb){/* v191 · iPhone desplaza la página al abrir el teclado: se deshace para que la cabecera del chat siga visible */if(window.scrollY||document.documentElement.scrollTop){window.scrollTo(0,0);}screen.style.height=visualViewport.height+'px';screen.style.top=visualViewport.offsetTop+'px';screen.style.bottom='auto';toBottom();}else{screen.style.height='';screen.style.top='';screen.style.bottom='';}};
   visualViewport.addEventListener('resize',vvFn);visualViewport.addEventListener('scroll',vvFn);vvFn();if(ta){ta.addEventListener('focus',()=>{[60,250,500,800].forEach(ms=>setTimeout(()=>vvFn&&vvFn(),ms));});ta.addEventListener('blur',()=>setTimeout(()=>vvFn&&vvFn(),300));}
  }
  /* v221 · si la conversación se encoge (crece el cuadro de texto, se abre el teclado, llega un aviso…), se mantiene la misma distancia al final: el último mensaje nunca queda tapado */
  if(body&&window.ResizeObserver&&!body.__waRO){let fromBottom=0;const save=()=>{fromBottom=Math.max(0,body.scrollHeight-body.clientHeight-body.scrollTop);};body.addEventListener('scroll',save,{passive:true});save();
   body.__waRO=new ResizeObserver(()=>{const want=body.scrollHeight-body.clientHeight-fromBottom;if(Math.abs(body.scrollTop-want)>1)body.scrollTop=want;});body.__waRO.observe(body);}
  document.querySelectorAll('.wa-unclip').forEach(x=>x.classList.remove('wa-unclip'));
  for(let a=screen.parentElement;a&&a!==document.body;a=a.parentElement)a.classList.add('wa-unclip');
  const open=mq.matches&&!!screen.closest('.wa-full,.wa-view');document.body.classList.toggle('wa-open',open);if(open)lockPage();else unlockPage();
 }
 /* v169 · iOS: la página de detrás queda inmóvil mientras el chat está abierto (no se ve nada al deslizar). */
 let lockY=null;
 function lockPage(){if(lockY!==null)return;lockY=window.scrollY||0;const b=document.body.style;b.position='fixed';b.top=-lockY+'px';b.left='0';b.right='0';b.width='100%';}
 function unlockPage(){if(lockY===null)return;const y=lockY;lockY=null;const b=document.body.style;b.position='';b.top='';b.left='';b.right='';b.width='';window.scrollTo(0,y);}
 /* v106 · subir un adjunto (foto comprimida, archivo o audio) y enviarlo con el callback de cada app. */
 const toB64=blob=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>ko(new Error('No se pudo leer el archivo.'));r.readAsDataURL(blob);});
 async function shrink(file){
  if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)||file.size<350000)return file;
  try{const bmp=await createImageBitmap(file);const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
   const out=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));if(out&&out.size<file.size)return new File([out],(file.name||'foto').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'});}catch{}
  return file;
 }
 async function upload(blob,name,extra={}){
  const EXT={pdf:'application/pdf',txt:'text/plain',csv:'text/csv',zip:'application/zip',doc:'application/msword',xls:'application/vnd.ms-excel',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',mov:'video/quicktime',m4a:'audio/mp4',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',webm:'audio/webm'};
  const mime=(blob.type||EXT[String(name).split('.').pop().toLowerCase()]||'application/octet-stream').split(';')[0];
  if(blob.size>5*1024*1024)throw new Error('El archivo ocupa más de 5 MB.');
  const r=await fetch('/api/office/chat-file-upload',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json',...(location.pathname.startsWith('/empleado')?{'x-nova-mode':'worker'}:{})},body:JSON.stringify({name,mime,content:await toB64(blob),...extra})});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo subir el archivo.');return d.file;
 }
 function flash(body,msg,err){if(!body)return;const n=document.createElement('div');n.className='wa-flash'+(err?' err':'');n.textContent=msg;body.appendChild(n);body.scrollTop=body.scrollHeight;if(err)setTimeout(()=>n.remove(),5000);return n;}
 function setupMedia(form,ta,body,attach,toBottom){
  const clip=form.querySelector('.wa-attach'),input=form.querySelector('.wa-file-in'),send=form.querySelector('.wa-send');
  const recOk=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
  if(!attach){clip?.remove();form.classList.add('no-mic');return;}
  if(!recOk)form.classList.add('no-mic');
  const sync=()=>form.classList.toggle('has-text',!!ta.value.trim());ta.addEventListener('input',sync);sync();
  const go=async(blob,name,extra)=>{const n=flash(body,(extra&&extra.duration?'🎤 Enviando audio…':'📎 Enviando '+name+'…'));
   try{const f=await upload(blob,name,extra);if(form.dataset.replyId){window.__waReplyNext=form.dataset.replyId;clearReply(form);}await attach(f);n?.remove();}catch(e){n?.remove();flash(body,e.message||'No se pudo enviar.',true);}};
  clip.onclick=()=>input.click();
  input.onchange=async()=>{const files=[...input.files].slice(0,10);input.value='';for(const f of files){const s=await shrink(f);await go(s,s.name||f.name||'archivo');}};
  /* v192 · audios como WhatsApp: mantén pulsado el micro para grabar y suelta para enviar;
     desliza a la izquierda para cancelar o hacia arriba para bloquear y seguir grabando sin el dedo. */
  let rec=null,chunks=[],t0=0,timer=null,stream=null,cancelled=false,locked=false,hold=null,starting=false,skipClick=false;
  const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch{}};
  const stop=()=>{clearInterval(timer);form.classList.remove('recording','rec-locked','rec-cancel');form.style.removeProperty('--rec-dx');form.style.removeProperty('--rec-dy');try{stream?.getTracks().forEach(t=>t.stop());}catch{}locked=false;};
  const finish=(send)=>{if(!rec||rec.state!=='recording'){stop();return;}cancelled=!send;try{rec.stop();}catch{stop();}};
  form.querySelector('.wa-rec-cancel').onclick=()=>{buzz(20);finish(false);};
  const empty=()=>!ta.value.trim();
  const start=async()=>{starting=true;
   try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch{starting=false;flash(body,'Permite el micrófono para grabar audios.',true);return false;}
   starting=false;if(!hold&&!locked){try{stream.getTracks().forEach(t=>t.stop());}catch{}return false;}
   const type=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))||'';
   chunks=[];cancelled=false;rec=new MediaRecorder(stream,type?{mimeType:type}:undefined);
   rec.ondataavailable=ev=>{if(ev.data&&ev.data.size)chunks.push(ev.data);};
   rec.onstop=()=>{const secs=Math.round((Date.now()-t0)/1000);stop();if(cancelled||!chunks.length)return;if(secs<1){flash(body,'Audio demasiado corto.');return;}const mime=(rec.mimeType||type||'audio/webm').split(';')[0],blob=new Blob(chunks,{type:mime});go(blob,'Audio '+new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})+'.'+(mime.includes('mp4')?'m4a':mime.includes('ogg')?'ogg':'webm'),{duration:secs});};
   rec.start(500);t0=Date.now();form.classList.add('recording');buzz(12);
   const tl=form.querySelector('.wa-rec-t');tl.textContent='0:00';timer=setInterval(()=>{const s=(Date.now()-t0)/1000;tl.textContent=mmss(s);if(s>=180)finish(true);},250);return true;};
  if(recOk){
   /* v194 · toque corto = graba sin mantener (bloqueado); mantener = suelta y se envía; deslizar a la izquierda = cancelar.
      En móvil se usan eventos táctiles (en iOS los pointer se cancelan al mover el dedo). */
   send.style.touchAction='none';
   const lockNow=()=>{locked=true;buzz(15);form.classList.add('rec-locked');form.classList.remove('rec-cancel');form.style.removeProperty('--rec-dx');form.style.removeProperty('--rec-dy');};
   const begin=(x,y)=>{if(!empty()||locked||starting||(rec&&rec.state==='recording'))return false;hold={x,y,t:Date.now()};start().then(ok=>{if(!ok){locked=false;form.classList.remove('rec-locked');}});return true;};
   const move=(x,y)=>{if(!hold||locked||!form.classList.contains('recording'))return;const dx=Math.min(0,x-hold.x),dy=Math.min(0,y-hold.y);
    form.style.setProperty('--rec-dx',Math.max(dx,-140)+'px');form.style.setProperty('--rec-dy',Math.max(dy,-90)+'px');form.classList.toggle('rec-cancel',dx<-50);
    if(dx<-100){hold=null;buzz(25);finish(false);return;}
    if(dy<-70){hold=null;lockNow();}};
   const end=()=>{if(!hold)return;const quick=Date.now()-hold.t<400;hold=null;if(locked)return;
    if(quick||starting){lockNow();return;}
    if(rec&&rec.state==='recording')finish(true);};
   const abort=()=>{if(!hold)return;hold=null;if(!locked)finish(false);};
   send.addEventListener('touchstart',e=>{const t=e.changedTouches[0];
    if(rec&&rec.state==='recording'){e.preventDefault();if(locked){buzz(12);finish(true);}return;}
    if(begin(t.clientX,t.clientY)){e.preventDefault();hold.touch=t.identifier;}},{passive:false});
   send.addEventListener('touchmove',e=>{if(!hold)return;const t=[...e.changedTouches].find(x=>x.identifier===hold.touch);if(!t)return;e.preventDefault();move(t.clientX,t.clientY);},{passive:false});
   send.addEventListener('touchend',e=>{if(!hold)return;e.preventDefault();end();},{passive:false});
   send.addEventListener('touchcancel',abort);
   send.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;if(rec&&rec.state==='recording')return;if(begin(e.clientX,e.clientY)){e.preventDefault();hold.id=e.pointerId;try{send.setPointerCapture(e.pointerId);}catch{}}});
   send.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!hold||e.pointerId!==hold.id)return;move(e.clientX,e.clientY);});
   send.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'||!hold||e.pointerId!==hold.id)return;skipClick=true;setTimeout(()=>{skipClick=false;},400);end();});
   send.addEventListener('pointercancel',e=>{if(e.pointerType==='mouse')abort();});
  }
  send.addEventListener('click',e=>{
   if(skipClick){skipClick=false;e.preventDefault();return;}
   if(rec&&rec.state==='recording'){e.preventDefault();if(locked)finish(true);return;}
   if(empty()){e.preventDefault();if(!recOk)return;}
  });
 }
 function closed(){if(document.body)document.body.classList.remove('wa-open');unlockPage();}
 new MutationObserver(()=>{if(document.body&&document.body.classList.contains('wa-open')&&!document.querySelector('.wa-full .wa-screen,.wa-view .wa-screen,.wa-full.wa-screen'))closed();}).observe(document.documentElement,{childList:true,subtree:true});
 /* Hora para la lista de chats: hoy → 14:25 · ayer → Ayer · antes → 21/11 */
 function when(d){const x=new Date(d),t=new Date();if(dkey(x)===dkey(t))return time(x);const y=new Date(t);y.setDate(t.getDate()-1);if(dkey(x)===dkey(y))return 'Ayer';return x.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'});}
 /* v97 · Al tocar el aviso de un mensaje se abre ese chat: #chat=<id> en la dirección, o mensaje del service worker si NOVA ya está abierta. */
 function readHash(h){const m=/^#chat(?:=(.*))?$/.exec(h||'');return m?decodeURIComponent(m[1]||''):null;}
 let pendingChat=readHash(location.hash);
 if(pendingChat!==null)history.replaceState(null,'',location.pathname+location.search);
 function takeDeepLink(){const v=pendingChat;pendingChat=null;return v;}
 /* v136 · #go=tipo:id → cada aviso lleva a lo suyo (servicio, oferta, presupuesto, factura, petición…). */
 const readGo=h=>{const m=/^#go=(.+)$/.exec(h||'');return m?decodeURIComponent(m[1]):null;};
 let pendingGo=readGo(location.hash);if(pendingGo!==null)history.replaceState(null,'',location.pathname+location.search);
 function takeGo(){const v=pendingGo;pendingGo=null;return v;}
 const fireGo=h=>{const g=readGo(h);if(g===null)return false;pendingGo=g;window.dispatchEvent(new CustomEvent('nova-go',{detail:g}));return true;};
 window.addEventListener('hashchange',()=>{if(readGo(location.hash)===null)return;const h=location.hash;history.replaceState(null,'',location.pathname+location.search);fireGo(h);});
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type==='nova-open')fireGo(d.hash);});
 window.addEventListener('hashchange',()=>{const peer=readHash(location.hash);if(peer===null)return;history.replaceState(null,'',location.pathname+location.search);pendingChat=peer;window.dispatchEvent(new CustomEvent('nova-open-chat',{detail:peer}));});
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type!=='nova-open')return;const peer=readHash(d.hash);if(peer===null)return;pendingChat=peer;window.dispatchEvent(new CustomEvent('nova-open-chat',{detail:peer}));});
 /* v130 · actualiza un contenedor tocando solo lo que ha cambiado (no se redibuja todo al enviar o recibir). */
 function patch(el,html){if(!el)return;const t=document.createElement('div');t.innerHTML=html;const nw=[...t.childNodes],old=[...el.childNodes];const anim=el.classList&&el.classList.contains('wa-body');for(let i=0;i<nw.length;i++){const o=old[i],n=nw[i];if(!o){if(anim&&n.nodeType===1)n.classList.add('wa-enter');el.appendChild(n);continue;}if(o.nodeType!==n.nodeType||(o.nodeType===1?o.outerHTML!==n.outerHTML:o.nodeValue!==n.nodeValue))el.replaceChild(n,o);}for(let i=old.length-1;i>=nw.length;i--)old[i].remove();}
 const REPLY_IC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/></svg>',COPY_IC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
 function closeMenu(){document.querySelectorAll('.wa-ctx').forEach(x=>x.remove());document.querySelectorAll('.wa-b.ctx-on').forEach(x=>x.classList.remove('ctx-on'));}
 document.addEventListener('click',e=>{if(!e.target.closest('.wa-ctx'))closeMenu();},true);document.addEventListener('scroll',closeMenu,true);window.addEventListener('resize',closeMenu);
 function replyId(form){return form?.dataset?.replyId||'';}
 function clearReply(form){if(!form)return;delete form.dataset.replyId;form.querySelector('.wa-replybar')?.remove();form.classList.remove('replying');}
 window.WaChat={replyId,clearReply,takeGo,patch,thread,head,compose,wire,closed,esc,when,takeDeepLink,preview,mobile:()=>mq.matches};
})();
/* v136 · en ordenador, la barra lateral se oculta con el mismo botón redondo «‹» del móvil y vuelve con «›» (se recuerda en este navegador). */
(()=>{const K='nova-nav-hidden',root=document.documentElement;try{if(localStorage.getItem(K)==='1')root.classList.add(K);}catch{}
 const set=h=>{root.classList.toggle(K,h);try{localStorage.setItem(K,h?'1':'0');}catch{}window.dispatchEvent(new Event('resize'));};
 document.addEventListener('click',e=>{const b=e.target.closest('.side-close');if(!b||innerWidth<(document.getElementById('employee-app')?1200:901))return;e.preventDefault();e.stopImmediatePropagation();set(true);},true);
 const go=()=>{if(document.querySelector('.nav-reopen'))return;const r=document.createElement('button');r.type='button';r.className='nav-reopen';r.setAttribute('aria-label','Mostrar menú');r.title='Mostrar menú';r.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';r.onclick=()=>set(false);document.body.appendChild(r);};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
/* v191 · Visor de fotos estilo WhatsApp: fondo negro dentro de la app (no abre pestaña),
   zoom con dos dedos o doble toque, deslizar abajo para cerrar y a los lados para pasar de foto. */
(()=>{
 const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
 const DL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 let V=null;
 function open(a){
  const list=[...(a.closest('.wa-body')||document).querySelectorAll('a.wa-img')];let i=Math.max(0,list.indexOf(a));
  const from=a.querySelector('img')?.getBoundingClientRect();
  const v=document.createElement('div');v.className='wa-viewer';v.setAttribute('role','dialog');v.setAttribute('aria-label','Foto');
  v.innerHTML='<div class="wv-bg"></div><div class="wv-top"><button type="button" class="wv-btn wv-x" aria-label="Cerrar">'+X+'</button><span class="wv-n"></span><a class="wv-btn wv-dl" aria-label="Descargar" download>'+DL+'</a></div><div class="wv-stage"><img alt="Foto" draggable="false"></div>';
  document.body.appendChild(v);V=v;document.documentElement.classList.add('wv-open');
  const img=v.querySelector('img'),bg=v.querySelector('.wv-bg'),n=v.querySelector('.wv-n'),dl=v.querySelector('.wv-dl');
  let s=1,tx=0,ty=0;const apply=(anim)=>{img.style.transition=anim?'transform .25s cubic-bezier(.2,.8,.2,1)':'none';img.style.transform='translate('+tx+'px,'+ty+'px) scale('+s+')';};
  const show=(k,dir)=>{i=(k+list.length)%list.length;const u=list[i].getAttribute('href');img.src=u;dl.href=u;n.textContent=list.length>1?(i+1)+' / '+list.length:'';s=1;tx=0;ty=0;
   if(dir){img.style.transition='none';img.style.transform='translateX('+(dir*60)+'px)';img.style.opacity='0';requestAnimationFrame(()=>{img.style.transition='transform .25s ease,opacity .2s ease';img.style.transform='none';img.style.opacity='1';});}};
  show(i,0);
  if(from&&from.width){const r=v.querySelector('.wv-stage').getBoundingClientRect();const sc=Math.min(from.width/r.width,from.height/r.height)||.3;img.style.transition='none';img.style.transform='translate('+(from.left+from.width/2-r.width/2)+'px,'+(from.top+from.height/2-r.top-r.height/2)+'px) scale('+sc+')';bg.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{apply(true);bg.style.transition='opacity .25s';bg.style.opacity='1';}));}
  const close=()=>{if(!V)return;V=null;bg.style.transition='opacity .2s';bg.style.opacity='0';img.style.transition='transform .2s ease,opacity .2s ease';img.style.opacity='0';img.style.transform='translate('+tx+'px,'+(ty+80)+'px) scale('+Math.max(.6,s*.85)+')';v.querySelector('.wv-top').style.opacity='0';setTimeout(()=>{v.remove();document.documentElement.classList.remove('wv-open');},200);};
  v.querySelector('.wv-x').onclick=close;
  const onKey=e=>{if(!V){removeEventListener('keydown',onKey);return;}if(e.key==='Escape')close();if(e.key==='ArrowRight'&&list.length>1)show(i+1,1);if(e.key==='ArrowLeft'&&list.length>1)show(i-1,-1);};addEventListener('keydown',onKey);
  // gestos
  let g=null,lastTap=0;
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  v.addEventListener('touchstart',e=>{if(e.target.closest('.wv-top'))return;const t=e.touches;
   if(t.length===2){g={pinch:true,d:dist(t),s0:s};return;}
   const now=Date.now();if(now-lastTap<280){lastTap=0;if(s>1){s=1;tx=0;ty=0;}else{s=2.5;const r=img.getBoundingClientRect();tx=(r.left+r.width/2-t[0].clientX)*1.5;ty=(r.top+r.height/2-t[0].clientY)*1.5;}apply(true);g=null;return;}lastTap=now;
   g={x:t[0].clientX,y:t[0].clientY,tx0:tx,ty0:ty,dx:0,dy:0,mode:null};},{passive:true});
  v.addEventListener('touchmove',e=>{if(!g)return;e.preventDefault();const t=e.touches;
   if(g.pinch&&t.length===2){s=Math.max(1,Math.min(5,g.s0*dist(t)/g.d));apply(false);return;}
   const dx=t[0].clientX-g.x,dy=t[0].clientY-g.y;g.dx=dx;g.dy=dy;
   if(s>1){tx=g.tx0+dx;ty=g.ty0+dy;apply(false);return;}
   if(!g.mode){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;g.mode=Math.abs(dy)>Math.abs(dx)?'v':'h';}
   if(g.mode==='v'){ty=Math.max(0,dy);img.style.transition='none';img.style.transform='translateY('+ty+'px) scale('+(1-Math.min(.25,ty/1200))+')';bg.style.transition='none';bg.style.opacity=String(Math.max(.2,1-ty/400));}
   else if(list.length>1){img.style.transition='none';img.style.transform='translateX('+dx+'px)';}},{passive:false});
  v.addEventListener('touchend',()=>{if(!g)return;const k=g;g=null;if(k.pinch){if(s<1.05){s=1;tx=0;ty=0;apply(true);}return;}
   if(s>1)return;
   if(k.mode==='v'){if(k.dy>110)close();else{ty=0;apply(true);bg.style.transition='opacity .2s';bg.style.opacity='1';}return;}
   if(k.mode==='h'&&list.length>1&&Math.abs(k.dx)>70){show(i+(k.dx<0?1:-1),k.dx<0?1:-1);return;}
   tx=0;ty=0;apply(true);
   if(!k.mode&&Math.abs(k.dx)<6&&Math.abs(k.dy)<6)setTimeout(()=>{if(Date.now()-lastTap>=270&&V)v.classList.toggle('wv-ui-off');},290);},{passive:true});
  v.addEventListener('click',e=>{if(e.target===v.querySelector('.wv-stage')&&!('ontouchstart' in window))close();});
 }
 document.addEventListener('click',e=>{const a=e.target.closest('a.wa-img');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();open(a);},true);
})();

/* v194 · reproductor de audios estilo WhatsApp */
(()=>{if(window.__waAudio)return;window.__waAudio=1;
 const mm=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const parts=box=>({au:box.querySelector('audio'),bars:[...box.querySelectorAll('.wa-wave i')],t:box.querySelector('.wa-ad')});
 const dur=box=>{const au=box.querySelector('audio');return isFinite(au.duration)&&au.duration>0?au.duration:Number(box.dataset.dur)||0;};
 const paint=box=>{const {au,bars,t}=parts(box),d=dur(box),p=d?au.currentTime/d:0;const n=Math.round(p*bars.length);bars.forEach((b,k)=>b.classList.toggle('on',k<n));t.textContent=mm(au.paused&&!au.currentTime?d:au.currentTime);};
 const wire=box=>{if(box.__w)return box;box.__w=1;const au=box.querySelector('audio');
  au.addEventListener('timeupdate',()=>paint(box));au.addEventListener('loadedmetadata',()=>paint(box));au.addEventListener('durationchange',()=>paint(box));
  au.addEventListener('play',()=>box.classList.add('playing'));au.addEventListener('pause',()=>{box.classList.remove('playing');paint(box);});
  au.addEventListener('ended',()=>{box.classList.remove('playing');au.currentTime=0;paint(box);});return box;};
 document.addEventListener('click',e=>{const pl=e.target.closest('.wa-audio .wa-play');if(pl){e.preventDefault();const box=wire(pl.closest('.wa-audio')),au=box.querySelector('audio');
   document.querySelectorAll('.wa-audio audio').forEach(x=>{if(x!==au&&!x.paused)x.pause();});if(au.paused){au.play().catch(()=>{});}else au.pause();return;}
  const rt=e.target.closest('.wa-audio .wa-rate');if(rt){e.preventDefault();const box=wire(rt.closest('.wa-audio')),au=box.querySelector('audio'),r=au.playbackRate>=2?1:au.playbackRate>=1.5?2:1.5;au.playbackRate=r;rt.textContent=(r===1.5?'1,5':r)+'×';box.classList.toggle('fast',r!==1);}},true);
 const seek=(e)=>{const w=e.target.closest('.wa-audio .wa-wave');if(!w)return false;const box=wire(w.closest('.wa-audio')),au=box.querySelector('audio'),r=w.getBoundingClientRect(),x=(e.touches?e.touches[0].clientX:e.clientX);const d=dur(box);if(!d)return true;au.currentTime=Math.max(0,Math.min(1,(x-r.left)/r.width))*d;paint(box);return true;};
 document.addEventListener('pointerdown',e=>{if(seek(e)){const mv=ev=>seek({target:e.target,clientX:ev.clientX});const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);};addEventListener('pointermove',mv);addEventListener('pointerup',up);}});
})();
/* v199 · crear una ubicación a mano cuando el buscador no la encuentra (Office y Clientes):
   se escribe el nombre y la dirección; si la dirección se encuentra, se guardan también sus coordenadas para el mapa. */
window.NovaNewPlace=function(q,geocode){return new Promise(done=>{
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const d=document.createElement('dialog');d.className='np-dlg';
 d.innerHTML=`<form method="dialog" class="np-card"><header><b>Nueva ubicación</b><button type="button" class="np-x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>
  <p class="np-sub">No aparece en el buscador: créala tú con su nombre y su dirección.</p>
  <label>Nombre de la ubicación<input name="name" required maxlength="160" value="${e(q)}" placeholder="p. ej. Nave 3 · Polígono Can Roqueta"></label>
  <label>Dirección<input name="address" maxlength="300" placeholder="Calle, número, código postal y ciudad" autocomplete="street-address"></label>
  <div class="np-geo" hidden></div>
  <p class="np-err" hidden></p>
  <footer><button type="button" class="np-cancel">Cancelar</button><button type="submit" class="np-ok">Crear ubicación</button></footer></form>`;
 document.body.appendChild(d);const f=d.querySelector('form'),geo=d.querySelector('.np-geo');let picked=null,t=null,seq=0;
 const close=v=>{try{d.close();}catch{}d.remove();done(v);};
 d.querySelector('.np-x').onclick=d.querySelector('.np-cancel').onclick=()=>close(null);
 d.addEventListener('cancel',ev=>{ev.preventDefault();close(null);});
 f.elements.address.addEventListener('input',()=>{picked=null;clearTimeout(t);const a=f.elements.address.value.trim();if(!geocode||a.length<6){geo.hidden=true;return;}
  t=setTimeout(async()=>{const my=++seq;try{const r=await geocode(a);if(my!==seq)return;const rs=(r&&r.results||[]).filter(x=>x.lat!=null).slice(0,4);
   geo.hidden=!rs.length;geo.innerHTML=rs.length?'<small>¿Es alguna de estas? (para situarla en el mapa)</small>'+rs.map((x,i)=>`<button type="button" data-i="${i}">${e(x.address||x.name)}</button>`).join(''):'';
   geo.querySelectorAll('button').forEach(b=>b.onclick=()=>{picked=rs[Number(b.dataset.i)];f.elements.address.value=picked.address||picked.name;geo.hidden=true;});}catch{geo.hidden=true;}},450);});
 f.onsubmit=ev=>{ev.preventDefault();const name=f.elements.name.value.trim(),address=f.elements.address.value.trim(),er=d.querySelector('.np-err');
  if(!name){er.hidden=false;er.textContent='Escribe el nombre de la ubicación.';return;}
  close({name,address,lat:picked?.lat??null,lng:picked?.lng??null,manual:true});};
 d.showModal();setTimeout(()=>{(q?f.elements.address:f.elements.name).focus();},60);
});};
/* v201 · actualizaciones en segundo plano sin «recargas» visibles:
   - se espera a que la persona deje de tocar/escribir/desplazarse unos segundos;
   - al volver a pintar no se repiten animaciones de entrada y se conserva el desplazamiento (página y listas internas). */
window.NovaQuiet=(()=>{let last=0,waiting=null;
 const mark=()=>{last=Date.now();};
 ['pointerdown','keydown','wheel','touchstart','touchmove','input','scroll'].forEach(t=>addEventListener(t,mark,{capture:true,passive:true}));
 const busyUI=()=>{const a=document.activeElement;if(a&&a!==document.body&&a.matches&&a.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=true]'))return true;
  const sel=window.getSelection&&String(window.getSelection()||'');if(sel&&sel.length>1)return true;
  return !!document.querySelector('dialog[open]:not(.wa-viewer),.np-dlg,.wa-compose.recording');};
 const idle=(ms=4000)=>Date.now()-last>ms&&!busyUI();
 const keyOf=el=>el.tagName+'#'+(el.id||'')+'.'+(typeof el.className==='string'?el.className.split(/\s+/).filter(c=>!/^(on|open|active|is-|selected)/.test(c)).sort().join('.'):'');
 const snap=()=>{const out={win:[scrollX,scrollY],els:[]},seen={};document.querySelectorAll('main *, #content *, #employee-content *, #cl-main *').forEach(el=>{if(el.scrollTop>0||el.scrollLeft>0){const k=keyOf(el);seen[k]=(seen[k]||0);out.els.push([k,seen[k],el.scrollTop,el.scrollLeft]);}const k2=keyOf(el);seen[k2]=(seen[k2]||0)+1;});return out;};
 const restore=s=>{window.scrollTo(s.win[0],s.win[1]);if(!s.els.length)return;const idx={},list=[...document.querySelectorAll('main *, #content *, #employee-content *, #cl-main *')];const by={};list.forEach(el=>{const k=keyOf(el);(by[k]=by[k]||[]).push(el);});
  for(const [k,i,t,l] of s.els){const el=(by[k]||[])[i];if(el){el.scrollTop=t;el.scrollLeft=l;}}};
 const run=async fn=>{const h=document.documentElement,s=snap();h.classList.add('nova-quiet');try{return await fn();}finally{try{restore(s);}catch{}requestAnimationFrame(()=>requestAnimationFrame(()=>{try{restore(s);}catch{}h.classList.remove('nova-quiet');}));}};
 const when=fn=>{if(waiting){waiting.fn=fn;return;}waiting={fn,t0:Date.now()};const tick=()=>{if(!waiting)return;if(idle()||Date.now()-waiting.t0>120000){const f=waiting.fn;waiting=null;run(f).catch(()=>{});}else setTimeout(tick,1000);};tick();};
 return {idle,run,when,mark};})();
