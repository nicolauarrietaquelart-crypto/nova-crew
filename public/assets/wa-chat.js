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
 const TICK1='<svg viewBox="0 0 16 11" aria-hidden="true"><path d="M11.1.6 4.9 7.4 2 4.6.9 5.7l4 3.9 7.3-7.9z"/></svg>';
 const TICK2='<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M12.4.6 6.2 7.4 3.3 4.6 2.2 5.7l4 3.9 7.3-7.9zM16.2.6 10 7.4l-.9-.9-1.1 1.2 2 1.9 7.3-7.9z"/></svg>';
 const SEND='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z"/></svg>';
 const BACK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 /* items: [{mine,text,at,author,tag,meta,isNew,read}] · read: true (✓✓ azul), false (✓✓ gris), undefined (✓) */
 function thread(items,empty){
  if(!items.length)return '<div class="wa-empty"><span>'+(empty||'Todavía no hay mensajes.')+'</span></div>';
  let html='',lastDay='',lastSide='',lastAuthor='';
  for(const m of items){
   const k=m.at?dkey(m.at):'';
   if(k&&k!==lastDay){html+='<div class="wa-day"><span>'+esc(dayLabel(m.at))+'</span></div>';lastDay=k;lastSide='';}
   const side=m.mine?'out':'in',cont=side===lastSide&&(m.author||'')===lastAuthor;
   const tick=m.mine?'<i class="wa-tick'+(m.read===true?' read':'')+'">'+(m.read===undefined?TICK1:TICK2)+'</i>':'';
   html+='<div class="wa-row '+side+(cont?' cont':'')+'"><div class="wa-b'+(m.isNew?' new':'')+'">'+
    (m.tag?'<span class="wa-tag">'+esc(m.tag)+'</span>':'')+
    (m.author&&!cont?'<span class="wa-author">'+esc(m.author)+'</span>':'')+
    '<span class="wa-text">'+esc(m.text)+'</span>'+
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
  return '<form id="'+esc(id)+'" class="wa-compose">'+hidden+before+'<div class="wa-input"><textarea name="'+esc(name)+'" rows="1" maxlength="'+max+'" required placeholder="'+esc(placeholder)+'" enterkeyhint="'+(touch?'enter':'send')+'"></textarea></div><button class="wa-send" type="submit" aria-label="Enviar">'+SEND+'</button></form>';
 }
 const drafts={};
 let vvFn=null;
 /* screen: contenedor .wa-screen · onBack: qué hacer al pulsar «atrás» · key: para conservar el borrador entre recargas */
 function wire(screen,{onBack,key}={}){
  if(!screen)return;
  const body=screen.querySelector('.wa-body'),form=screen.querySelector('.wa-compose'),ta=form&&form.querySelector('textarea');
  const toBottom=()=>{if(body)body.scrollTop=body.scrollHeight;};
  toBottom();requestAnimationFrame(toBottom);
  const back=screen.querySelector('.wa-back');if(back&&onBack)back.onclick=onBack;
  if(ta){
   const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,132)+'px';};
   if(key&&drafts[key]){ta.value=drafts[key];grow();}
   ta.addEventListener('input',()=>{grow();if(key)drafts[key]=ta.value;});
   ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(!touch||e.ctrlKey||e.metaKey)){e.preventDefault();if(ta.value.trim())form.requestSubmit();}});
   ta.addEventListener('focus',()=>setTimeout(toBottom,250));
   const send=form.querySelector('.wa-send');if(send)send.addEventListener('mousedown',e=>{if(document.activeElement===ta)e.preventDefault();});
   form.addEventListener('submit',()=>{if(key)delete drafts[key];});
  }
  /* En el móvil, con el teclado abierto, la conversación se ajusta al hueco visible (como WhatsApp). */
  if(vvFn&&window.visualViewport){visualViewport.removeEventListener('resize',vvFn);visualViewport.removeEventListener('scroll',vvFn);}
  if(window.visualViewport){
   vvFn=()=>{if(!document.body.contains(screen)||!mq.matches){screen.style.height='';screen.style.top='';return;}screen.style.height=visualViewport.height+'px';screen.style.top=visualViewport.offsetTop+'px';toBottom();};
   visualViewport.addEventListener('resize',vvFn);visualViewport.addEventListener('scroll',vvFn);vvFn();
  }
  document.querySelectorAll('.wa-unclip').forEach(x=>x.classList.remove('wa-unclip'));
  for(let a=screen.parentElement;a&&a!==document.body;a=a.parentElement)a.classList.add('wa-unclip');
  document.body.classList.toggle('wa-open',mq.matches&&!!screen.closest('.wa-full,.wa-view'));
 }
 function closed(){if(document.body)document.body.classList.remove('wa-open');}
 new MutationObserver(()=>{if(document.body&&document.body.classList.contains('wa-open')&&!document.querySelector('.wa-full .wa-screen,.wa-view .wa-screen,.wa-full.wa-screen'))closed();}).observe(document.documentElement,{childList:true,subtree:true});
 /* Hora para la lista de chats: hoy → 14:25 · ayer → Ayer · antes → 21/11 */
 function when(d){const x=new Date(d),t=new Date();if(dkey(x)===dkey(t))return time(x);const y=new Date(t);y.setDate(t.getDate()-1);if(dkey(x)===dkey(y))return 'Ayer';return x.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'});}
 /* v97 · Al tocar el aviso de un mensaje se abre ese chat: #chat=<id> en la dirección, o mensaje del service worker si NOVA ya está abierta. */
 function readHash(h){const m=/^#chat(?:=(.*))?$/.exec(h||'');return m?decodeURIComponent(m[1]||''):null;}
 let pendingChat=readHash(location.hash);
 if(pendingChat!==null)history.replaceState(null,'',location.pathname+location.search);
 function takeDeepLink(){const v=pendingChat;pendingChat=null;return v;}
 window.addEventListener('hashchange',()=>{const peer=readHash(location.hash);if(peer===null)return;history.replaceState(null,'',location.pathname+location.search);pendingChat=peer;window.dispatchEvent(new CustomEvent('nova-open-chat',{detail:peer}));});
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type!=='nova-open')return;const peer=readHash(d.hash);if(peer===null)return;pendingChat=peer;window.dispatchEvent(new CustomEvent('nova-open-chat',{detail:peer}));});
 window.WaChat={thread,head,compose,wire,closed,esc,when,takeDeepLink,mobile:()=>mq.matches};
})();
