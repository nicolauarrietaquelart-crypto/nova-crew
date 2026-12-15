/* v190 · NOVA táctil (Office, Crew y Clientes, solo pantallas táctiles):
   · Menú lateral que sigue al dedo: desde el borde izquierdo se abre, hacia la izquierda se cierra (Office y Clientes; Crew lo trae de serie).
   · Tirar hacia abajo desde arriba para actualizar los datos.
   · Pequeña vibración al tocar la barra inferior (Android). */
(()=>{const init=()=>{
 if(!('ontouchstart' in window)&&!(navigator.maxTouchPoints>0))return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const body=document.body,html=document.documentElement;
 const isCrew=!!document.getElementById('employee-app'),isClient=!!document.getElementById('cl-side');
 const blocked=()=>body.classList.contains('wa-open')||!!document.querySelector('dialog[open]')||body.classList.contains('side-open')||body.classList.contains('nav-open')||document.getElementById('cl-side')?.classList.contains('open');
 const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch{}};

 /* ---- menú lateral deslizable (Office y Clientes) ---- */
 if(!isCrew){
  const panel=isClient?document.getElementById('cl-side'):document.getElementById('sidebar');
  const isOpen=()=>isClient?panel.classList.contains('open'):body.classList.contains('nav-open');
  const setOpen=on=>{if(isClient)panel.classList.toggle('open',on);else body.classList.toggle('nav-open',on);panel.style.transform='';panel.style.transition='';};
  const mobile=()=>innerWidth<=900&&getComputedStyle(panel).position==='fixed';
  let t=null;
  if(panel){
   document.addEventListener('touchstart',e=>{if(!mobile()||e.touches.length>1||body.classList.contains('wa-open')||document.querySelector('dialog[open]'))return;const x=e.touches[0].clientX,y=e.touches[0].clientY,o=isOpen();if(o||x<=26)t={x,y,o,w:panel.getBoundingClientRect().width||300,dx:0,lock:null};},{passive:true});
   document.addEventListener('touchmove',e=>{if(!t)return;const dx=e.touches[0].clientX-t.x,dy=e.touches[0].clientY-t.y;if(t.lock===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;t.lock=Math.abs(dx)>Math.abs(dy)*1.2;if(!t.lock){t=null;return;}}
    t.dx=dx;const off=t.o?Math.min(0,dx):Math.min(0,-t.w-20+Math.max(0,dx));panel.style.transition='none';panel.style.transform='translateX('+off+'px)';},{passive:true});
   document.addEventListener('touchend',()=>{if(!t)return;const {dx,o,lock}=t;t=null;if(!lock){panel.style.transform='';panel.style.transition='';return;}setOpen(o?dx>-70:dx>70);},{passive:true});
  }
 }

 /* ---- tirar para actualizar ---- */
 const pill=document.createElement('div');pill.id='nova-ptr';pill.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';body.appendChild(pill);
 const scroller=el=>{for(let n=el;n&&n!==document.body&&n!==html;n=n.parentElement){const cs=getComputedStyle(n);if(/(auto|scroll)/.test(cs.overflowY)&&n.scrollHeight>n.clientHeight+2)return n;}return document.scrollingElement||html;};
 let p=null,busy=false;const MAX=110,GO=72;
 document.addEventListener('touchstart',e=>{if(busy||blocked()||e.touches.length>1||innerWidth>1199)return;const sc=scroller(e.target);if((sc.scrollTop||0)>0||(sc!==document.scrollingElement&&sc!==html&&(document.scrollingElement.scrollTop||0)>0))return;if(e.target.closest('input,textarea,select,.wa-body,.sheet,.nb-panel,[data-noptr]'))return;p={y:e.touches[0].clientY,x:e.touches[0].clientX,d:0,ok:null};},{passive:true});
 document.addEventListener('touchmove',e=>{if(!p)return;const dy=e.touches[0].clientY-p.y,dx=e.touches[0].clientX-p.x;if(p.ok===null){if(Math.abs(dy)<6&&Math.abs(dx)<6)return;p.ok=dy>0&&dy>Math.abs(dx)*1.3;if(!p.ok){p=null;return;}}
  p.d=Math.min(MAX,dy*.5);pill.style.transition='none';pill.style.opacity=String(Math.min(1,p.d/40));pill.style.transform='translate(-50%,'+(p.d-48)+'px) rotate('+(p.d*3)+'deg)';pill.classList.toggle('ready',p.d>=GO);},{passive:true});
 document.addEventListener('touchend',()=>{if(!p)return;const d=p.d;p=null;pill.style.transition='';if(d<GO){pill.style.opacity='0';pill.style.transform='translate(-50%,-48px)';pill.classList.remove('ready');return;}
  busy=true;buzz();pill.classList.add('spin');pill.style.transform='translate(-50%,22px)';pill.style.opacity='1';
  const done=()=>{busy=false;pill.classList.remove('spin','ready');pill.style.opacity='0';pill.style.transform='translate(-50%,-48px)';};
  let fired=false;const ev=new CustomEvent('nova:refresh',{detail:{done:()=>{fired=true;setTimeout(done,250);}}});window.dispatchEvent(ev);
  setTimeout(()=>{if(!fired)done();},2500);},{passive:true});

 /* ---- vibración breve en la barra inferior ---- */
 document.addEventListener('click',e=>{if(e.target.closest('#mobile-nav button,.mobile-nav button,.cl-tabbar button,.bottom-nav button'))buzz();},true);
 if(reduce)html.classList.add('nova-reduce');
};if(document.body)init();else document.addEventListener('DOMContentLoaded',init);})();
