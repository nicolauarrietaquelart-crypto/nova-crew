/* v138 · Integración con la app de Android (Capacitor). En el navegador no hace nada.
   - Botón «atrás» de Android: cierra ventanas abiertas, vuelve atrás o sale de la app.
   - Documentos y adjuntos: se abren en el visor del móvil con un enlace de un solo uso.
   - Enlaces externos: se abren en el navegador del sistema. */
(()=>{
 const C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
 const P=C.Plugins||{};document.documentElement.classList.add('nova-native');
 try{P.StatusBar&&P.StatusBar.setStyle({style:'LIGHT'});P.StatusBar&&P.StatusBar.setBackgroundColor({color:'#f6f7f9'});}catch{}
 /* atrás */
 if(P.App)P.App.addListener('backButton',({canGoBack})=>{
  const dlg=[...document.querySelectorAll('dialog[open]')].pop();if(dlg){dlg.close();return;}
  const pop=document.querySelector('.wa-ctx,.nb-panel:not([hidden]),#emp-bell-panel:not([hidden])');if(pop){pop.hidden=true;if(pop.classList.contains('wa-ctx'))pop.remove();return;}
  const side=document.querySelector('.sidebar.open,#cl-side.open,body.nav-open,#app.nav-open');if(side){side.classList.remove('open','nav-open');return;}
  const chatBack=document.querySelector('.wa-view .wa-back,.wa-full .wa-back');if(chatBack&&chatBack.offsetParent){chatBack.click();return;}
  if(canGoBack)history.back();else P.App.exitApp();
 });
 /* documentos y adjuntos → visor del móvil */
 const fileTarget=href=>{try{const u=new URL(href,location.href);if(u.origin!==location.origin)return null;const m=/^\/api\/office\/(document|chat-file)$/.exec(u.pathname);if(!m)return null;const id=u.searchParams.get('id');if(!id)return null;return m[1]+'?id='+encodeURIComponent(id)+(u.searchParams.get('view')==='1'?'&view=1':'');}catch{return null}};
 async function openFile(t){try{const r=await fetch('/api/office/file-link',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({target:t})});const d=await r.json();if(!r.ok||!d.url)throw Error(d.error||'No se pudo abrir el archivo.');await P.Browser.open({url:d.url});}catch(e){alert(e.message)}}
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a)return;const href=a.getAttribute('href')||'';
  if(/^(tel|mailto|sms|whatsapp|geo):/i.test(href))return;
  const t=fileTarget(href);if(t&&P.Browser){e.preventDefault();e.stopPropagation();openFile(t);return;}
  let u;try{u=new URL(href,location.href)}catch{return}
  if(/^https?:$/.test(u.protocol)&&u.origin!==location.origin&&P.Browser){e.preventDefault();e.stopPropagation();P.Browser.open({url:u.href});}
 },true);
 const wo=window.open;window.open=(url,...r)=>{const t=url&&fileTarget(String(url));if(t&&P.Browser){openFile(t);return null;}try{const u=new URL(String(url||''),location.href);if(u.origin!==location.origin&&P.Browser){P.Browser.open({url:u.href});return null;}}catch{}return wo.call(window,url,...r);};
})();
