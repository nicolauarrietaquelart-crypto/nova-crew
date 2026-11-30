/* v59 · Área de cliente de NOVA Crew.
   El cliente solo ve SUS datos: peticiones, presupuestos emitidos, servicios (sin nombres de trabajadores
   salvo que la gestoría lo active), facturas emitidas y sus datos fiscales. Nunca ve costes internos. */

export function createClientArea(h){
 const {applyClientChange,serviceFromQuote,rows,key,record,fail,uid,now,text,money,audit,saveEntity,tariffCatalog,settings,date,time,number,required,revision,onCallPhone}=h;

 const STATUS_OPEN=['pending','in_review'];
 /* v125 · Sociedades de facturación: además de sus datos fiscales principales (id ''), el cliente puede tener otras
    sociedades y elegir a cuál se factura cada servicio, e incluso cada día de un servicio. */
 const fiscalFrom=r=>{const f={legalName:text(r.legalName,200),taxId:text(r.taxId,40).toUpperCase(),street:text(r.street,250),postalCode:text(r.postalCode,12),city:text(r.city,80),province:text(r.province,80),country:text(r.country,80)||'España',billingEmail:text(r.billingEmail,200)};
  if(!f.legalName)fail('Falta la razón social.');if(!f.taxId)fail('Falta el NIF/CIF.');if(!f.street||!f.postalCode||!f.city)fail('Completa la dirección fiscal (calle, CP y población).');
  f.address=[f.street,[f.postalCode,f.city].filter(Boolean).join(' '),f.province&&f.province!==f.city?f.province:'',f.country&&f.country!=='España'?f.country:''].filter(Boolean).join(', ');f.name=f.legalName;return f;};
 const entityIds=c=>new Set(['',...(c.billingEntities||[]).map(e=>e.id)]);
 function cleanBilling(c,x){if(!x||typeof x!=='object')return null;const ids=entityIds(c),def=ids.has(String(x.default||''))?String(x.default||''):'';const days={};for(const [d,v] of Object.entries(x.days||{}))if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&ids.has(String(v))&&String(v)!==def)days[d]=String(v);return (def||Object.keys(days).length)?{default:def,days}:null;}
 const clientOf=async(db,actor)=>{const c=await record(db,'clients',actor.clientId);if(c.archived||c.active===false)fail('La cuenta de cliente está desactivada.',403);return c;};
 const span=(d,last,from,to)=>(Date.parse(last+'T'+to+':00Z')-Date.parse(d+'T'+from+':00Z'))/3600000;
 const overnightEnd=(d,from,to)=>to<=from?new Date(Date.parse(d+'T12:00:00Z')+86400000).toISOString().slice(0,10):d;

 async function rateCard(db,client){
  const schedule=client.tariffSchedule||'Tarifa estándar 2026';
  const all=(await tariffCatalog(db)).filter(t=>t.active);
  let list=all.filter(t=>(t.schedule||'Tarifa estándar 2026')===schedule);if(!list.length)list=all.filter(t=>(t.schedule||'Tarifa estándar 2026')==='Tarifa estándar 2026');
  return list.map(t=>({id:t.id,name:t.name,group:t.group||'',unit:t.unit||'hour',minHours:t.minHours||0,price:t.clientRate==null?null:money(t.clientRate*(1+(t.incrementPercent||0)/100))})).sort((a,b)=>(a.group+a.name).localeCompare(b.group+b.name));
 }
 /* El cliente elige perfiles genéricos: «HAND» (la gestoría decide A, B, C1 o M) y «Runner» (marca si necesita vehículo). */
 const isHand=n=>/^HAND (A|B|C1|M)$/i.test(String(n||''));
 const isRunner=n=>/runner/i.test(String(n||''));
 const clientRole=(n,veh)=>isHand(n)?'HAND':isRunner(n)?'Runner'+(veh?' · con vehículo':''):n;
 function clientCards(card){const out=[];let hand=false;for(const c of card){if(isHand(c.name)){if(!hand){out.push({id:'HAND',name:'HAND',group:c.group,unit:'hour'});hand=true;}continue;}out.push(isRunner(c.name)?{...c,name:'Runner',runner:true}:c);}return out;}
 function estimateLine(l,card){const t=card.find(x=>x.id===l.categoryId);if(!t)return null;const hrs=span(l.date,l.endDate||overnightEnd(l.date,l.start,l.end),l.start,l.end)-(l.pause||0);const billable=t.unit==='day'?1:Math.max(hrs,t.minHours);return {billable:money(billable),price:t.price,net:money(billable*t.price*l.quantity)};}

 async function view(db,actor){
  const client=await clientOf(db,actor),cfg=await settings(db),card=await rateCard(db,client),vat=Number(cfg.vat??21);
  const requests=(await rows(db,'clientRequests')).filter(r=>r.clientId===client.id&&!r.archived).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const dayReports=(await rows(db,'clientDayReports')).filter(r=>r.clientId===client.id&&!r.archived);
  const ratings=(await rows(db,'serviceRatings')).filter(r=>r.clientId===client.id);
  const messages=(await rows(db,'clientMessages')).filter(m=>m.clientId===client.id).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
  const quotes=(await rows(db,'quotes')).filter(q=>q.clientId===client.id&&!q.archived&&q.status!=='draft').map(q=>({contactName:q.contactName||'',contactPhone:q.contactPhone||'',id:q.id,ref:q.ref||'',number:q.number,status:q.status,date:q.date,dueDate:q.dueDate,serviceName:q.serviceName||'',serviceVenue:q.serviceVenue||'',serviceId:q.serviceId||'',lines:q.lines,net:q.net,tax:q.tax,total:q.total,notes:q.notes||'',issuer:q.issuer||null,customer:q.customer||null,respondedAt:q.clientRespondedAt||'',clientComment:q.clientComment||'',revision:q.revision,
   staffPlan:(q.staffPlan||[]).map(x=>({quantity:x.quantity,role:x.role,serviceType:x.serviceType,date:x.date,endDate:x.endDate,start:x.start,end:x.end,pause:x.pause,locationName:x.locationName||''}))})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const invoices=(await rows(db,'invoices')).filter(i=>i.clientId===client.id&&!i.archived&&i.status!=='draft').map(i=>({id:i.id,number:i.number,status:i.status,date:i.date,dueDate:i.dueDate,serviceId:i.serviceId||'',lines:i.lines,net:i.net,tax:i.tax,total:i.total,paid:i.paid||0,notes:i.notes||'',issuer:i.issuer||null,customer:i.customer||null})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const svcs=(await rows(db,'services')).filter(s=>s.clientId===client.id&&!s.archived);
  const ids=new Set(svcs.map(s=>s.id));
  const lines=(await rows(db,'orderLines')).filter(l=>ids.has(l.serviceId)&&!l.archived&&l.status!=='cancelled');
  const blocks=(await rows(db,'serviceBlocks')).filter(b=>ids.has(b.serviceId)&&!b.archived);
  const splaces=(await rows(db,'servicePlaces')).filter(p=>ids.has(p.serviceId)&&!p.archived);const reqs=await rows(db,'clientRequests');
  const asg=(await rows(db,'assignments')).filter(a=>ids.has(a.serviceId)&&!a.archived&&a.status!=='rejected');
  const workers=new Map((await rows(db,'workers')).map(w=>[w.id,w]));
  /* v62 · El cliente ve lo que él pidió/aceptó (y sus propios cambios), no el estado interno: ni coberturas,
     ni asignaciones, ni los cambios que haga la gestoría. */
  const quotesById=new Map((await rows(db,'quotes')).map(q=>[q.id,q]));
  const services=svcs.map(s=>{
   const q=quotesById.get(s.quoteId)||[...quotesById.values()].find(x=>x.serviceId===s.id);
   /* v63 · El cliente ve el plan real del servicio (incluidos los cambios de la gestoría), sin coberturas ni nombres. */
   let plan=[];const sl=lines.filter(l=>l.serviceId===s.id);
   if(!sl.length)plan=(q?.staffPlan||[]).map(x=>({needsVehicle:!!x.needsVehicle||Number(x.vehicleExtra||0)>0,categoryId:x.categoryId,role:x.role,date:x.date,start:x.start,end:x.end,pause:x.pause||0,serviceType:x.serviceType,quantity:x.quantity,location:x.locationName||'',locationName:x.locationName||'',team:x.team||''}));
   else{const m=new Map();for(const l of sl){const bk=blocks.find(b=>b.id===l.blockId);const pl=splaces.find(p=>p.id===(l.placeId||bk?.placeId));const team=l.team||bk?.team||'';const k=[l.date,l.start,l.end,l.categoryId,bk?.serviceType||l.serviceType,team,pl?.id||''].join('|');const x=m.get(k)||{needsVehicle:false,categoryId:l.categoryId,role:l.role,date:l.date,start:l.start,end:l.end,pause:Number(l.pause||0),serviceType:bk?.serviceType||l.serviceType||'',quantity:0,location:pl?.name||'',locationName:pl?.name||'',team};x.quantity++;m.set(k,x);}plan=[...m.values()];}
   plan=plan.map(p=>{const hand=isHand(p.role);return {...p,categoryId:hand?'HAND':p.categoryId,role:clientRole(p.role,p.needsVehicle)};});
   plan=plan.slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
   const names=s.showWorkerNames?asg.filter(a=>a.serviceId===s.id).map(a=>workers.get(a.workerId)?.name).filter(Boolean).sort():[];
   /* Lista de personal (solo si la gestoría la comparte): quién, qué día, horario y perfil. */
   const staff=s.showWorkerNames?asg.filter(a=>a.serviceId===s.id&&!a.noShow).map(a=>({date:a.date,start:(a.clientSchedule||[])[0]?.start||a.start,end:(a.clientSchedule||[]).length?a.clientSchedule[a.clientSchedule.length-1].end:a.end,schedule:(a.clientSchedule||[]).length>1?a.clientSchedule.map(x=>x.start+'–'+x.end).join(' + '):'',role:/^HAND (A|B|C1|M)$/i.test(a.role||'')?'HAND':(a.role||''),name:workers.get(a.workerId)?.name||''})).filter(x=>x.name).sort((x,y)=>(x.date+x.start+x.name).localeCompare(y.date+y.start+y.name)):[];
   const rq=q?requests.find(r=>r.quoteId===q.id&&r.type==='quote'):null;
   const closed=s.status==='completed'||s.settlementStatus==='confirmed';
   const reports=dayReports.filter(d=>d.serviceId===s.id).sort((a,b)=>a.date.localeCompare(b.date)).map(({sentBy,...d})=>d);
   const rating=ratings.find(r=>r.serviceId===s.id)||null;
   const rqx=reqs.find(x=>x.id===q?.requestId);const myPlaces=splaces.filter(p=>p.serviceId===s.id).map(p=>({name:p.name,address:p.address||'',lat:p.lat??null,lng:p.lng??null}));
   const stages=[...new Set([...(rqx?.stages||[]),...blocks.filter(b=>b.serviceId===s.id).map(b=>b.team),...sl.map(l=>l.team)].filter(Boolean))];
   return {places:myPlaces,stages,id:s.id,ref:s.ref||'',name:s.name,venue:s.venue||'',date:s.date,endDate:s.endDate||s.date,status:s.status==='cancelled'?'cancelled':closed?'closed':'active',showWorkerNames:!!s.showWorkerNames,billing:s.billing||rqx?.billing||null,workerNames:names,staff,request:rq?{id:rq.id,title:rq.title,lines:rq.lines,notes:rq.notes,contactName:rq.contactName,contactPhone:rq.contactPhone,createdAt:rq.createdAt}:null,reports,rating,namesRequested:requests.some(r=>r.serviceId===s.id&&r.type==='names'&&['pending','in_review'].includes(r.status)),positions:plan,quoteId:q?.id||'',changes:requests.filter(r=>r.serviceId===s.id&&r.type==='change').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,20).map(r=>({id:r.id,createdAt:r.createdAt,status:r.status,notes:r.notes||'',lines:(r.lines||[]).length,blocked:(r.applied?.blocked||[]).length})),pendingChange:requests.some(r=>r.serviceId===s.id&&r.type==='change'&&['pending','in_review'].includes(r.status))};
  }).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const {passwordHash,salt,iterations,...user}=actor;
  /* El cliente nunca ve la tarifa aplicada: solo nombres de perfil, sin precios. Los importes llegan en el presupuesto emitido. */
  const categories=clientCards(card).map(({price,minHours,...c})=>c);
  return {ok:true,user,client:{...client},company:{name:cfg.name,phone:cfg.phone,email:cfg.email,address:cfg.address,iban:cfg.iban||''},onCall:cfg.emergencyPhone||onCallPhone,vat,categories,requests,quotes,services,invoices,billingEntities:client.billingEntities||[],messages,managers:(await rows(db,'users')).filter(u=>u.role==='manager'&&u.active!==false&&!u.archived).map(u=>({id:u.id,name:u.name||u.username})).sort((a,b)=>String(a.name).localeCompare(String(b.name)))};
 }

 const geo=(a,b)=>{const x=Number(a),y=Number(b);return a!==''&&a!=null&&b!==''&&b!=null&&Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=90&&Math.abs(y)<=180?{placeLat:x,placeLng:y}:{placeLat:null,placeLng:null};};
 /* v79 · Ubicaciones y escenarios de la petición. */
 function cleanPlaces(input){return (Array.isArray(input)?input:[]).slice(0,10).map(p=>{const g=geo(p?.lat,p?.lng);return {name:text(p?.name,150),address:text(p?.address,400),lat:g.placeLat,lng:g.placeLng};}).filter(p=>p.name);}
 function cleanStages(input){return [...new Set((Array.isArray(input)?input:[]).map(x=>text(x,100)).filter(Boolean))].slice(0,20);}
 function cleanLines(input){
  if(!Array.isArray(input)||!input.length)fail('Añade al menos una línea de personal.');if(input.length>60)fail('Máximo 60 líneas por petición.');
  return input.map(l=>{const quantity=number(l.quantity??1,1,200);if(!Number.isInteger(quantity))fail('Número de personas no válido.');const d=date(l.date),from=time(l.start),to=time(l.end);
   return {categoryId:required(l.categoryId,'la categoría'),quantity,date:d,start:from,end:to,endDate:overnightEnd(d,from,to),pause:number(l.pause??0,0,8),serviceType:text(l.serviceType,80)||'',notes:text(l.notes,300),needsVehicle:l.needsVehicle===true||l.needsVehicle==='true',team:text(l.team,100),locationName:text(l.locationName,150),locationAddress:text(l.locationAddress,400),...geo(l.placeLat,l.placeLng)};});
 }

 async function op(db,actor,name,b){
  const client=await clientOf(db,actor);
  if(name==='client-billing-entity-save'){
   const e=b.entity||{},list=[...(client.billingEntities||[])],i=e.id?list.findIndex(x=>x.id===e.id):-1;if(e.id&&i<0)fail('Sociedad no encontrada.',404);
   if(list.length>=20&&i<0)fail('Máximo 20 sociedades.');const value={id:i>=0?list[i].id:uid(),...fiscalFrom(e)};if(i>=0)list[i]=value;else list.push(value);
   await db.put(key('clients',client.id),{...client,billingEntities:list,revision:client.revision+1,updatedAt:now()});await audit(db,actor,'client-billing-entity','clients',client.id,value.legalName);return {record:value};
  }
  if(name==='client-billing-entity-delete'){
   const list=(client.billingEntities||[]).filter(x=>x.id!==b.id);await db.put(key('clients',client.id),{...client,billingEntities:list,revision:client.revision+1,updatedAt:now()});await audit(db,actor,'client-billing-entity-delete','clients',client.id,String(b.id||''));return {};
  }
  if(name==='client-service-billing'){
   const s=await record(db,'services',required(b.serviceId,'el servicio'));if(s.clientId!==client.id||s.archived)fail('Servicio no encontrado.',404);
   const billing=cleanBilling(client,b.billing);await db.put(key('services',s.id),{...s,billing:billing||{default:'',days:{}},revision:(s.revision||0)+1,updatedAt:now()});await audit(db,actor,'client-service-billing','services',s.id,'Facturación por sociedad');return {billing};
  }
  if(name==='client-profile'){
   const r=b.record||{};revision(client,r);
   const fiscal={legalName:text(r.legalName,200),taxId:text(r.taxId,40).toUpperCase(),street:text(r.street,250),postalCode:text(r.postalCode,12),city:text(r.city,80),province:text(r.province,80),country:text(r.country,80)||'España',email:text(r.email,200),billingEmail:text(r.billingEmail,200),phone:text(r.phone,40),contact:text(r.contact,120)};
   if(!fiscal.legalName)fail('Falta la razón social.');if(!fiscal.taxId)fail('Falta el NIF/CIF.');if(!fiscal.street||!fiscal.postalCode||!fiscal.city)fail('Completa la dirección fiscal (calle, CP y población).');
   const address=[fiscal.street,[fiscal.postalCode,fiscal.city].filter(Boolean).join(' '),fiscal.province&&fiscal.province!==fiscal.city?fiscal.province:'',fiscal.country&&fiscal.country!=='España'?fiscal.country:''].filter(Boolean).join(', ');
   const value={...client,...fiscal,name:fiscal.legalName,address,revision:client.revision+1,updatedAt:now(),updatedByClient:now()};
   await db.put(key('clients',client.id),value);await audit(db,actor,'client-profile','clients',client.id,'Datos fiscales actualizados por el cliente');return {record:value};
  }
  if(name==='client-request-save'){
   const r=b.record||{},old=r.id?await record(db,'clientRequests',r.id):null;
   if(old&&(old.clientId!==client.id||old.archived))fail('Petición no encontrada.',404);
   if(old&&!STATUS_OPEN.includes(old.status))fail('Esta petición ya está gestionada. Pide el cambio sobre el presupuesto o el servicio.',409);
   if(old)revision(old,r);
   const ls=cleanLines(r.lines),card=clientCards(await rateCard(db,client));for(const l of ls){const t=card.find(x=>x.id===l.categoryId);if(!t)fail('Categoría no disponible.');l.role=t.name;l.needsVehicle=!!t.runner&&!!l.needsVehicle;}
   const dates=ls.map(l=>l.date).sort();
   const value={...(old||{}),id:old?.id||uid(),clientId:client.id,type:'quote',status:'pending',title:required(r.title,'el nombre del evento').slice(0,200),venue:text(r.venue,200),address:text(r.address,400),venueLat:Number.isFinite(Number(r.venueLat))&&r.venueLat!==''&&r.venueLat!==null?Number(r.venueLat):null,venueLng:Number.isFinite(Number(r.venueLng))&&r.venueLng!==''&&r.venueLng!==null?Number(r.venueLng):null,contactName:required(r.contactName,'la persona de contacto').slice(0,120),contactPhone:required(r.contactPhone,'el teléfono de contacto').slice(0,40),contactOnSite:text(r.contactOnSite,200),notes:text(r.notes,3000),places:cleanPlaces(r.places),stages:cleanStages(r.stages),lines:ls,billing:cleanBilling(client,r.billing),dateFrom:dates[0],dateTo:ls.map(l=>l.endDate).sort().slice(-1)[0],
    createdAt:old?.createdAt||now(),createdBy:old?.createdBy||actor.id,updatedAt:now(),revision:(old?.revision||0)+1,changedByClient:!!old};
   await db.put(key('clientRequests',value.id),value);await audit(db,actor,old?'client-request-update':'client-request','clientRequests',value.id,value.title);return {record:value};
  }
  if(name==='client-request-cancel'){
   const r=await record(db,'clientRequests',required(b.id,'la petición'));if(r.clientId!==client.id)fail('Petición no encontrada.',404);revision(r,b);
   if(!STATUS_OPEN.includes(r.status))fail('Esta petición ya está gestionada.',409);
   const value={...r,status:'cancelled',updatedAt:now(),revision:r.revision+1};await db.put(key('clientRequests',r.id),value);await audit(db,actor,'client-request-cancel','clientRequests',r.id);return {record:value};
  }
  if(name==='client-service-request'){
   /* Cambios en un servicio ya confirmado, o pedir los nombres del personal. Llegan a la gestoría como petición. */
   const s=await record(db,'services',required(b.serviceId,'el servicio'));if(s.clientId!==client.id||s.archived)fail('Servicio no encontrado.',404);
   const type=b.type==='names'?'names':'change';const message=text(b.message,3000);
   let lines=[],before=[];
   if(type==='change'&&Array.isArray(b.lines)){lines=cleanLines(b.lines);const card=clientCards(await rateCard(db,client));for(const l of lines){const t=card.find(x=>x.id===l.categoryId);if(!t)fail('Categoría no disponible.');l.role=t.name;l.needsVehicle=!!t.runner&&!!l.needsVehicle;}
    const v=(await view(db,actor)).services.find(x=>x.id===s.id);before=(v?.positions||[]).map(({location,...x})=>x);
}
   if(type==='change'&&!message&&!lines.length)fail('Describe el cambio que necesitas.');
   /* v68 · el cambio se aplica solo en el servicio y además llega a la oficina */
   let applied=null;if(type==='change'&&lines.length&&s.status!=='cancelled'&&s.settlementStatus!=='confirmed')applied=await applyClientChange(db,{...actor,role:'manager',name:'NOVA Clientes · '+client.name},s,lines);
   const value={id:uid(),clientId:client.id,type,status:'pending',serviceId:s.id,title:(type==='names'?'Lista de personal · ':'Cambio de turnos · ')+s.name,notes:message||(type==='names'?'El cliente solicita la lista del personal.':''),lines,before,applied:applied||null,createdAt:now(),createdBy:actor.id,revision:1};
   await db.put(key('clientRequests',value.id),value);await audit(db,actor,'client-'+type,'services',s.id,message.slice(0,200));return {record:value};
  }
  if(name==='client-quote-respond'){
   const q=await record(db,'quotes',required(b.id,'el presupuesto'));if(q.clientId!==client.id||q.archived)fail('Presupuesto no encontrado.',404);revision(q,b);
   if(q.status!=='issued')fail('Este presupuesto ya está respondido.',409);if(!['accepted','rejected'].includes(b.status))fail('Respuesta no válida.');
   const comment=text(b.comment,2000);const value={...q,status:b.status,clientRespondedAt:now(),clientRespondedBy:actor.name,clientComment:comment,revision:q.revision+1,updatedAt:now()};
   await db.put(key('quotes',q.id),value);
   /* v61 · Al aceptar: se crea el servicio con sus puestos desde el presupuesto y la petición sale de «Por atender». */
   let service=null;
   if(b.status==='accepted'&&!q.serviceId&&(q.staffPlan||[]).length){
    const rq=q.requestId?await db.get(key('clientRequests',q.requestId)):null;
    const notes=[q.contactName?'Contacto del cliente: '+q.contactName+(q.contactPhone?' · '+q.contactPhone:''):'',rq?.notes||''].filter(Boolean).join('\n');
    const res=await serviceFromQuote(db,{...actor,role:'manager',name:'Área Clientes · '+client.name},{quoteId:q.id,service:{notes}});service=res.record;
    const sv=await db.get(key('services',service.id));await db.put(key('services',service.id),{...sv,fromClientArea:true,contactName:q.contactName||'',contactPhone:q.contactPhone||''});
   }
   const note={id:uid(),clientId:client.id,type:'quote-response',status:service?'done':'pending',serviceId:service?.id||'',managerNote:service?'Servicio creado automáticamente en Servicios: falta asignar el personal.':'',quoteId:q.id,title:(b.status==='accepted'?'Presupuesto ACEPTADO · ':'Presupuesto rechazado · ')+(q.ref||q.number||'')+(q.serviceName?' · '+q.serviceName:''),notes:comment,lines:[],createdAt:now(),createdBy:actor.id,revision:1};
   await db.put(key('clientRequests',note.id),note);
   for(const r of (await rows(db,'clientRequests')).filter(r=>r.quoteId===q.id&&r.type==='quote'&&r.status==='quoted'))await db.put(key('clientRequests',r.id),{...r,status:b.status==='accepted'?'accepted':'rejected',updatedAt:now(),revision:r.revision+1});
   await audit(db,actor,'quote-status','quotes',q.id,(b.status==='accepted'?'Aceptado':'Rechazado')+' por el cliente desde su área');return {record:value};
  }
  if(name==='client-message'){
   const t=text(b.text,3000).trim();if(!t&&!b.attachmentId)fail('Escribe el mensaje.');let serviceId='';if(b.serviceId){const s=await record(db,'services',b.serviceId);if(s.clientId!==client.id)fail('Servicio no encontrado.',404);serviceId=s.id;}
   const attachment=await h.chatAttachment(db,actor,b.attachmentId);
   /* v120 · además del chat con todo el equipo, el cliente puede hablar con cada gestor por separado. */
   let managerId='';if(b.managerId){const u=await db.get(key('users',text(b.managerId,80)));if(!u||u.role!=='manager'||u.active===false||u.archived)fail('Esa persona del equipo ya no está disponible.',404);managerId=u.id;}
   let reply=null;if(b.replyTo){const o=await db.get(key('clientMessages',text(b.replyTo,80)));if(o&&o.clientId===client.id&&(o.managerId||'')===(managerId||'')){const tt=String(o.text||'').trim()||(o.attachment?'📎 Adjunto':'');reply={id:o.id,author:String(o.authorName||'').slice(0,80),text:tt.slice(0,160)};}}
   const m={id:uid(),clientId:client.id,from:'client',authorName:actor.name,text:t,...(reply?{reply}:{}),...(attachment?{attachment}:{}),...(managerId?{managerId}:{}),serviceId,createdAt:now(),readByOffice:false};await db.put(key('clientMessages',m.id),m);await audit(db,actor,'client-message','clients',client.id,t.slice(0,120));return {record:m};
  }
  if(name==='client-messages-read'){const th=b.managerId===undefined?null:text(b.managerId,80);for(const m of (await rows(db,'clientMessages')).filter(m=>m.clientId===client.id&&m.from==='office'&&!m.readByClient&&(th===null||(m.managerId||'')===th)))await db.put(key('clientMessages',m.id),{...m,readByClient:true});return {};}
  if(name==='client-rating'){
   const s=await record(db,'services',required(b.serviceId,'el servicio'));if(s.clientId!==client.id||s.archived)fail('Servicio no encontrado.',404);
   const invoicedS=(await rows(db,'invoices')).some(i=>i.serviceId===s.id&&!i.archived&&i.status!=='draft');
   if(!(s.status==='completed'||s.settlementStatus==='confirmed'||invoicedS))fail('Podrás valorar el servicio cuando esté cerrado.',409);
   const ASPECTS=['puntualidad','actitud','profesionalidad','coordinacion','comunicacion'];const scores={};for(const k of ASPECTS){const v=Number(b.scores?.[k]);if(!Number.isInteger(v)||v<1||v>5)fail('Puntúa todos los aspectos de 1 a 5.');scores[k]=v;}
   const old=(await rows(db,'serviceRatings')).find(r=>r.serviceId===s.id);const avg=Math.round(ASPECTS.reduce((n,k)=>n+scores[k],0)/ASPECTS.length*10)/10;
   const value={id:old?.id||uid(),serviceId:s.id,clientId:client.id,scores,average:avg,comment:text(b.comment,2000),createdAt:old?.createdAt||now(),updatedAt:now(),by:actor.name};
   await db.put(key('serviceRatings',value.id),value);
   const note={id:uid(),clientId:client.id,type:'rating',status:'pending',serviceId:s.id,title:'Valoración '+avg+'/5 · '+s.name,notes:ASPECTS.map(k=>k+': '+scores[k]).join(' · ')+(value.comment?'\n'+value.comment:''),lines:[],createdAt:now(),createdBy:actor.id,revision:1};
   await db.put(key('clientRequests',note.id),note);await audit(db,actor,'client-rating','services',s.id,String(avg));return {record:value};
  }
  fail('Operación no disponible en el área de cliente.',403);
 }
 return {view,op,rateCard,estimateLine};
}
