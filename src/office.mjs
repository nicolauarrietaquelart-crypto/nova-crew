import {NOVA_VERSION} from './version.mjs';
import {STANDARD_TARIFFS, STANDARD_EXCEPTIONS} from './tariffs.mjs';
import {createCrewBridge} from './crew-bridge.mjs';
import {aiIncidents,aiProvider} from './incident-ai.mjs';
import {aiWithdrawals} from './withdraw-ai.mjs';
import {assistantAnswer} from './assistant.mjs';
import {dailyFacts,dailySummary,workerFacts,workerReport,teamExplain,settlementCheck,quoteDraft,writeMessage,madridToday,pptxText,courseQuestions,officeContext,officeAnswer,officeQuick} from './office-ai.mjs';
import {DEFAULT_COURSE,DEFAULT_COURSE_ID,coursesFor,assignedTo,unlockCategories,KINDS,normalizeQuestions,grade,storePart,fileKind,CONTENT_TYPE,PART,MAX_COURSE_FILE} from './training.mjs';
import {createClientArea} from './client-area.mjs';
import {vapidKeys,saveSubscription,removeSubscription,deliver,watchDb,notesFrom,listSubscriptions,urgentReminders,URGENT_EVERY,retryPending,shiftReminders} from './push.mjs';
/* NOVA Crew operations. Persistent, isolated from legacy demonstration data. */
const enc = new TextEncoder();
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2,'0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async s => hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const equal = (a,b) => {let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;};
const text = (s,n=200) => String(s??'').trim().slice(0,n);
const fail = (s,code=400) => {throw Object.assign(new Error(s),{status:code});};
const required = (s,label) => {if(!text(s))fail(`Falta ${label}.`);return text(s);};
const number = (v,min=0,max=1e8) => {const n=Number(v??0);if(!Number.isFinite(n)||n<min||n>max)fail('Importe o cantidad incorrectos.');return n;};
const money = n => Math.round((n+Number.EPSILON)*100)/100;
function validateGeofence(service,input){
 if(service.venueLat==null||service.venueLng==null)return;
 const latitude=Number(input.latitude),longitude=Number(input.longitude);
 if(input.latitude==null||input.longitude==null||!Number.isFinite(latitude)||!Number.isFinite(longitude))fail('Activa la ubicación para fichar en este recinto.',403);
 if(latitude < -90||latitude > 90||longitude < -180||longitude > 180)fail('Coordenadas incorrectas.');
 const rad=Math.PI/180,lat1=latitude*rad,lat2=service.venueLat*rad,dLat=(service.venueLat-latitude)*rad,dLon=(service.venueLng-longitude)*rad;
 const hav=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
 const distance=6371000*2*Math.asin(Math.min(1,Math.sqrt(hav)));
 if(distance>(service.radiusMeters||500))fail('Fuera del radio autorizado de fichaje ('+Math.round(distance)+' m).',403);
}
/* Todos los trabajadores tienen HAND (A, B, C1, M) y STEELHAND abiertas por defecto (se pueden cerrar). */
const DEFAULT_CATEGORIES=['HAND A','HAND B','HAND C1','HAND M','Steelhand'];
/* v41 · «HAND / MONTADOR/A» se elimina: HAND incluye A, B, C1 y M. */
const REMOVED_CATEGORIES=new Set(['HAND / MONTADOR/A']);
const effectiveCategories=w=>{const own=Array.isArray(w?.categories)?w.categories:[];if(w?.defaultCatsApplied)return own;const keys=new Set(own.map(c=>categoryKey(c)));return [...own,...DEFAULT_CATEGORIES.filter(c=>!keys.has(categoryKey(c)))];};
const categoryKey = v => String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const categoryMinimum = role => ({'HAND B':5,'HAND A':3,'HAND M':4,'HAND C1':0,'CREW HEAD':6,'FORKLIFTER':5})[text(role).toUpperCase().replace(/\s+/g,' ')]||0;
const tariffLookup = async(db,id) => {const base=STANDARD_TARIFFS.find(t=>t.id===id);const override=await db.get(key('tariffs',id));return override?{...base,...override}:base;};
const PAYMENT_TERMS=[30,60,90];
function termDays(v){const n=Number(v??30);if(!PAYMENT_TERMS.includes(n))fail('El plazo de cobro debe ser 30, 60 o 90 días.');return n;}
async function clientTerm(db,clientId,config){const c=clientId?await db.get(key('clients',clientId)):null;return Number(c?.paymentDays)||Number(config.paymentDays)||30;}
// Los nombres de categoría se muestran siempre en mayúsculas; las categorías eliminadas (archived) no se ofrecen.
// v76 · Las categorías se reconocen por nombre en todas las tarifas (sin distinguir mayúsculas, acentos ni espacios).
const catKey=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const tariffCatalog = async db => {const custom=await rows(db,'tariffs');return [...STANDARD_TARIFFS.map(t=>({...t,...custom.find(c=>c.id===t.id)})),...custom.filter(c=>!STANDARD_TARIFFS.some(t=>t.id===c.id))].filter(t=>!t.archived&&!REMOVED_CATEGORIES.has(categoryKey(t.name))).map(t=>({...t,group:/^(montaje|operativo)$/i.test(String(t.group||'').trim())?'OPERATIVO':t.group,name:String(t.name||'').toLocaleUpperCase('es-ES')}));};
/* v37 · dietas por tarifa: pago al trabajador y precio al cliente (por defecto 10 € / 16,5 €). */
const UNIFORMS=['Uniformidad PW','Ropa negra','Ropa del cliente','Sin requisito'],EPIS=['Sin EPI','Chaleco','Guantes+Botas','Guantes+Botas+Chaleco','Guantes+Botas+Chaleco+Casco'];
const yesNo=(v,d)=>v==null||v===''?d:(v===true||v==='true'||v==='1'||v==='yes');
const EPI_DEFAULT='Guantes+Botas+Chaleco+Casco';
const svcExtras=(b,old)=>({clientCatering:yesNo(b.clientCatering,!!old?.clientCatering),hasPause:yesNo(b.hasPause,!!old?.hasPause),uniform:UNIFORMS.includes(b.uniform)?b.uniform:(old?.uniform||'Uniformidad PW'),epi:EPIS.includes(b.epi)?b.epi:(old?.epi||EPI_DEFAULT),venueContactName:b.venueContactName==null?(old?.venueContactName||''):text(b.venueContactName,120),venueContactPhone:b.venueContactPhone==null?(old?.venueContactPhone||''):text(b.venueContactPhone,40)});
const DIET_DEFAULT={workerRate:10,clientRate:16.5};
const dietRatesFor=async(db,schedule)=>{const r=await db.get(key('dietRates',schedule||'Tarifa estándar 2026'));return {workerRate:Number(r?.workerRate??DIET_DEFAULT.workerRate),clientRate:Number(r?.clientRate??DIET_DEFAULT.clientRate)};};
const dietPay=a=>a.noShow?0:Number(a.dietCount||0)*Number(a.dietWorkerRate??DIET_DEFAULT.workerRate);
/* v55 · Plus de coordinación: 0,63 €/h al trabajador que coordina (no al Crew Head). No se cobra al cliente. */
const COORD_PLUS=0.63;
/* v69 · Regularizaciones: importes que la empresa suma o resta al trabajador en un turno. El cliente no los ve. */
const regPay=a=>Math.round((a.regularizations||[]).reduce((n,r)=>n+Number(r.amount||0),0)*100)/100;
const coordPay=a=>a.noShow?0:Math.round(Number(a.workerHours??a.hours??0)*Number(a.coordPlusRate||0)*100)/100;
/* v110 · las dietas cobradas al cliente pueden ser distintas de las pagadas al trabajador (dietClientCount). */
const dietClientCount=a=>Number(a.dietClientCount??a.dietCount??0);
const dietCharge=a=>a.noShow?0:dietClientCount(a)*Number(a.dietClientRate??DIET_DEFAULT.clientRate);
const date = s => {const d=text(s,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||Number.isNaN(Date.parse(d+'T12:00:00Z'))||new Date(d+'T12:00:00Z').toISOString().slice(0,10)!==d)fail('Fecha incorrecta.');return d;};
const time = s => {if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))fail('Hora incorrecta.');return s;};
/* «Adrià López González» → «adrialopezgonzalez» */
const loginName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ñ/g,'n').replace(/[^a-z0-9]/g,'');
/* v139 · los nombres de trabajadores van siempre en MAYÚSCULAS en toda la app. */
const upperName=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('es-ES');
const titleName=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase().split(' ').map((w,i)=>i>0&&['de','del','la','las','los','y','i'].includes(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
const cleanUser = u => {const {passwordHash,salt,iterations,...safe}=u;return {...safe,role:safe.role==='coordinator'?'worker':safe.role};};
const cookie = v => `__Host-nova_session=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${v?34560000:0}`;
const reply = (data,status=200,headers={}) => new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
async function passwordHash(password,salt,iterations=100000){const k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations,hash:'SHA-256'},k,256));}
async function passwordFields(password){if(typeof password!=='string'||password.length<12||password.length>128)fail('La contraseña debe tener entre 12 y 128 caracteres.');const salt=random();return {salt,iterations:100000,passwordHash:await passwordHash(password,salt)};}
const managerOnly = actor => {if(actor.role!=='manager')fail('Se requiere acceso de gestor.',403);};
const key = (kind,id) => `office/${kind}/${id}`;
/* v135 · la sesión no caduca mientras se use: dura 400 días y se renueva sola; solo se sale con «Cerrar sesión», cambio de contraseña o baja. */
/* v135 · documentación que cada trabajador sube en NOVA Crew */
export const WORKER_DOCS=[['empresa','DOCUMENTOS DE EMPRESA',[['normativa','Aceptación Normativa Interna PW'],['banco','Certificado cuenta bancaria'],['confidencialidad','Cláusula de confidencialidad'],['gpdr','Comunicación GPDR'],['dni','Documento de Identidad'],['m145','Formulario Modelo 145']]],['prl','PRL',[['carnet','Carnet de Conducir'],['puntos','Certificado puntos Carnet de Conducir'],['dip-conduccion','DIPLOMA CONDUCCIÓN Y SEGURIDAD'],['dip-alimentos','DIPLOMA MANIPULADOR ALIMENTOS'],['dip-prl','DIPLOMA PRL EVENTOS'],['medico','Informe Aptitud Revisión Medica'],['circulacion','Permiso Circulación Vehículo'],['vs','Registro Aceptación/Renuncia VS'],['epi','Registro entrega EPI Basico'],['info-prl','Registro Entrega Información PRL'],['seg-ocupantes','Seguro de ocupantes'],['seg-vehiculo','Seguro Vehículo']]]];
const WORKER_DOC=new Map(WORKER_DOCS.flatMap(([g,,items])=>items.map(([k,l])=>[k,{group:g,label:l}])));
/* v137 · responder a un mensaje: se guarda una cita corta del mensaje original (de la misma conversación). */
const replyClip=(m,who)=>{if(!m)return null;const t=String(m.content??m.text??'').trim()||(m.attachment?(m.attachment.kind==='audio'?'🎤 Audio':m.attachment.kind==='image'?'📷 Foto':m.attachment.kind==='video'?'🎬 Vídeo':'📎 '+(m.attachment.name||'Archivo')):'');return {id:m.id,author:String(who||'').slice(0,80),text:t.slice(0,160)};};
const SESSION_IDLE=400*86400000,SESSION_MAX=Infinity;
/* v146 · lectura de una sola petición: cada tabla se lee una vez aunque el estado la consulte varias veces
   (antes la carga inicial hacía ~60 lecturas completas). Devuelve copias para que nadie altere la caché. */
const readOnce=db=>{const cache=new Map();return new Proxy(db,{get(t,p){
 if(p==='list')return async(o={})=>{const k=JSON.stringify(o);if(!cache.has(k))cache.set(k,await t.list(o));return new Map([...cache.get(k)].map(([a,v])=>[a,structuredClone(v)]));};
 const v=t[p];return typeof v==='function'?v.bind(t):v;}});};
const rows = async (db,kind) => [...(await db.list({prefix:`office/${kind}/`})).values()];
const record = async (db,kind,id) => {const r=await db.get(key(kind,id));if(!r)fail('Registro no encontrado.',404);return r;};
const revision = (old,input) => {if(old&&Number(input.revision)!==old.revision)fail('Otro dispositivo ha actualizado este registro. Recarga y revisa los cambios.',409);};
async function audit(db,actor,action,kind,id,detail){const stamp=now();await db.put(`office/audit/${stamp}/${uid()}`,{id:uid(),time:stamp,actor:actor.id,name:actor.name,action,kind,recordId:id,...(detail?{detail:String(detail).slice(0,600)}:{})});}
const AUDIT_SKIP=new Set(['revision','updatedAt','updatedBy','createdAt','id','lines','payments','net','tax','total','positions']);
function changedFields(old,next){if(!old)return '';return Object.keys({...old,...next}).filter(k=>!AUDIT_SKIP.has(k)&&JSON.stringify(old[k]??'')!==JSON.stringify(next[k]??'')).concat(old.lines&&JSON.stringify(old.lines)!==JSON.stringify(next.lines)?['lines']:[]).join(',');}
const defaults = {name:'',taxId:'',address:'',email:'',phone:'',iban:'',invoicePrefix:'NOVA',vat:21,paymentDays:30,footer:'',staffNotice:'',emergencyPhone:''};
async function settings(db){return {...defaults,...await db.get('office/settings')};}
async function scope(db,actor){if(actor.role==='manager')return null;const services=await rows(db,'services'),a=await rows(db,'assignments'),coordinators=await rows(db,'serviceCoordinators'),blocks=await rows(db,'serviceBlocks'),operators=await rows(db,'serviceBlockOperators');return new Set([...services.filter(s=>s.coordinatorId===actor.id).map(s=>s.id),...a.filter(x=>x.workerId===actor.workerId).map(x=>x.serviceId),...coordinators.filter(c=>c.userId===actor.id&&!c.archived).map(c=>c.serviceId),...blocks.filter(c=>c.coordinatorId===actor.id&&!c.archived).map(c=>c.serviceId),...operators.filter(o=>o.userId===actor.id&&!o.archived).map(o=>o.serviceId)]);}
async function canCoordinate(db,actor,id){if(actor.role==='manager')return;const service=await record(db,'services',id);if(service.coordinatorId===actor.id)return;const allowed=(await rows(db,'serviceCoordinators')).some(c=>c.serviceId===id&&c.userId===actor.id&&!c.archived)||(await rows(db,'serviceBlocks')).some(c=>c.serviceId===id&&c.coordinatorId===actor.id&&!c.archived)||(await rows(db,'serviceBlockOperators')).some(o=>o.serviceId===id&&o.userId===actor.id&&!o.archived)||[...await crewHeadDays(db,actor)].some(x=>x.startsWith(id+'|'));if(!allowed)fail('No coordinas este servicio.',403);}
function datesBetween(from,to){const out=[];let d=from;for(let i=0;i<62&&d&&d<=(to||from);i++){out.push(d);d=new Date(Date.parse(d+'T12:00:00Z')+86400000).toISOString().slice(0,10);}return out;}
const assignmentDates=a=>datesBetween(a.date,a.endDate||a.date);
/* Crew Control belongs only to the worker designated Crew Head of a service, and only for the days of the Crew Head blocks. */
const isCrewHeadRole=r=>String(r||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'').includes('crewhead');
async function coordPlusIds(db){
 const set=new Set(),users=(await rows(db,'users')).filter(u=>u.workerId&&!u.archived),lines=new Map((await rows(db,'orderLines')).map(x=>[x.id,x])),blocks=new Map((await rows(db,'serviceBlocks')).map(x=>[x.id,x])),svcs=new Map((await rows(db,'services')).map(x=>[x.id,x]));
 for(const a of await rows(db,'assignments')){if(a.archived||a.status==='rejected'||isCrewHeadRole(a.role))continue;const ids=users.filter(u=>u.workerId===a.workerId).map(u=>u.id);if(!ids.length)continue;
  const ln=lines.get(a.orderLineId),bk=ln?.blockId?blocks.get(ln.blockId):null,sv=svcs.get(a.serviceId);
  const coordId=ln?.coordinatorId||bk?.coordinatorId||(!bk?sv?.coordinatorId:'');if(coordId&&ids.includes(coordId))set.add(a.id);}
 return set;}
/* v103 · Chat de grupo por servicio: se crea solo cuando el servicio tiene Crew Head.
   Están los trabajadores del servicio (menos Catering y Runner); escriben solo el Crew Head y la oficina.
   Al terminar el último día desaparece para los trabajadores y queda archivado (solo lectura) para la oficina. */
/* v106 · adjuntos en los chats (fotos, archivos y audios). Se guardan troceados como los documentos; máx. 5 MB. */
const CHAT_MIMES={'image/jpeg':'image','image/png':'image','image/webp':'image','image/gif':'image','image/heic':'image','image/heif':'image',
 'audio/webm':'audio','audio/ogg':'audio','audio/mp4':'audio','audio/mpeg':'audio','audio/aac':'audio','audio/wav':'audio','audio/x-m4a':'audio','video/mp4':'video','video/quicktime':'video','video/webm':'video',
 'application/pdf':'file','text/plain':'file','text/csv':'file','application/zip':'file','application/msword':'file','application/vnd.ms-excel':'file',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'file','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'file','application/vnd.openxmlformats-officedocument.presentationml.presentation':'file'};
const chatMime=m=>String(m||'').toLowerCase().split(';')[0].trim();
async function chatAttachment(db,actor,id){
 if(!id)return null;const f=await db.get('office/chatFiles/'+String(id).slice(0,80));
 if(!f||f.createdBy!==actor.id)fail('Adjunto no encontrado.',404);if(f.attachedTo)fail('Este adjunto ya se ha enviado.',409);
 await db.put('office/chatFiles/'+f.id,{...f,attachedTo:now()});
 return {id:f.id,name:f.name,mime:f.mime,size:f.size,kind:f.kind,...(f.duration?{duration:f.duration}:{})};
}
const catOrder=r=>{const n=String(r||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');return n.includes('crewhead')?0:n.includes('forklift')?1:n.includes('handc1')?2:n.includes('handb')?3:n.includes('handm')?4:n.includes('handa')?5:6;};
/* v116 · la ficha de trabajador de la gente de oficina solo abre CREW HEAD y Coordinador de personal (sin HAND ni Steelhand). */
async function officeWorkerCategories(db){const names=[...new Set((await tariffCatalog(db)).filter(t=>t.active!==false&&/crewhead|coordinador/.test(String(t.name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,''))).map(t=>t.name))];return names.length?names:['CREW HEAD'];}
const roleKey=r=>String(r||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'');
const groupExcluded=r=>{const n=roleKey(r);return n.includes('catering')||n.includes('runner');};
export async function serviceGroups(db){
 const byWorker=new Map();for(const u of await rows(db,'users')){if(!u.workerId||u.archived||u.active===false)continue;if(!byWorker.has(u.workerId))byWorker.set(u.workerId,[]);byWorker.get(u.workerId).push(u.id);}
 const svcs=new Map((await rows(db,'services')).map(s=>[s.id,s])),g=new Map();
 for(const a of await rows(db,'assignments')){
  if(a.archived||a.status==='rejected'||a.status==='cancelled')continue;
  const s=svcs.get(a.serviceId);if(!s||s.archived||s.status==='cancelled'||s.status==='deleted')continue;
  let x=g.get(a.serviceId);if(!x){x={serviceId:a.serviceId,name:s.name||'Servicio',heads:new Set(),members:new Set(),firstDay:'',lastDay:''};g.set(a.serviceId,x);}
  const end=a.endDate||a.date;if(end&&end>x.lastDay)x.lastDay=end;if(a.date&&(!x.firstDay||a.date<x.firstDay))x.firstDay=a.date;
  const ids=byWorker.get(a.workerId)||[];
  if(isCrewHeadRole(a.role))for(const i of ids){x.heads.add(i);x.members.add(i);}
  else if(!groupExcluded(a.role))for(const i of ids)x.members.add(i);
 }
 const today=MADRID_DAY.format(new Date()),hidden=new Set((await rows(db,'hiddenGroups')).map(h=>h.serviceId));
 return [...g.values()].filter(x=>x.heads.size&&!hidden.has(x.serviceId)).map(x=>({serviceId:x.serviceId,name:x.name,firstDay:x.firstDay,lastDay:x.lastDay,archived:!!x.lastDay&&x.lastDay<today,heads:[...x.heads],members:[...x.members]}));
}
async function crewHeadDays(db,actor){
 const set=new Set();if(actor.role!=='worker'||!actor.workerId)return set;
 // Crew Head por categoría: quien tiene asignado un puesto de CREW HEAD ese día ve todo el servicio de ese día en Crew Control.
 for(const a of await rows(db,'assignments'))if(a.workerId===actor.workerId&&!a.archived&&a.status!=='rejected'&&isCrewHeadRole(a.role))for(const d of assignmentDates(a))set.add(a.serviceId+'|'+d);
 // Crew Control solo para quien está asignado con la categoría CREW HEAD (los antiguos permisos de bloque ya no dan acceso).
 return set;
}
const isCrewDay=(set,a)=>assignmentDates(a).some(d=>set.has(a.serviceId+'|'+d));
async function crewDayClosed(db,a){for(const d of assignmentDates(a))if(await db.get(key('crewDayClosures',a.serviceId+'_'+d)))return true;return false;}
async function requireCrewHead(db,actor,a){
 if(actor.role!=='worker'||!actor.workerId)fail('Crew Control es exclusivo del Crew Head asignado.',403);
 if(!isCrewDay(await crewHeadDays(db,actor),a))fail('Solo el Crew Head asignado a este servicio y día puede modificarlo.',403);
 if(await crewDayClosed(db,a))fail('Este día ya está cerrado por el Crew Head. Pide que se reabra.',409);
 if(a.certifiedAt)fail('Esta línea ya está realizada y no se puede modificar.',409);
}
/* v52 · fichaje por geolocalización: solo si eres el coordinador de tu bloque (o Crew Head de ese día)
   o si tu bloque no tiene coordinador, aunque haya Crew Head. */
async function geoClockAllowed(db,actor,a){
 if(actor.role!=='worker'||!actor.workerId)return false;
 /* v173 · Quien escanea: coordinador del bloque → coordinador del servicio → Crew Head del día. Solo hay geolocalización si no hay nadie más (o soy yo). */
 if((await crewHeadDays(db,actor)).has(a.serviceId+'|'+a.date))return true;
 const line=a.orderLineId?await db.get(key('orderLines',a.orderLineId)):null,blk=line?.blockId?await db.get(key('serviceBlocks',line.blockId)):null;
 let cid='';if(blk&&!blk.archived)cid=blk.coordinatorId||(await rows(db,'serviceBlockOperators')).find(o=>o.blockId===blk.id&&o.kind==='coordinator'&&!o.archived)?.userId||'';
 if(cid)return cid===actor.id;
 const s=await db.get(key('services',a.serviceId));const sc=s?.coordinatorId||(await rows(db,'serviceCoordinators')).find(c=>c.serviceId===a.serviceId&&!c.archived)?.userId||'';
 if(sc)return sc===actor.id;
 const days=assignmentDates(a);
 return !(await rows(db,'assignments')).some(x=>x.serviceId===a.serviceId&&!x.archived&&x.status!=='rejected'&&x.workerId!==actor.workerId&&isCrewHeadRole(x.role)&&assignmentDates(x).some(d=>days.includes(d)));
}
async function coordinatesService(db,actor,serviceId){
 if(actor.role!=='worker'||!actor.workerId)return false;
 const s=await db.get(key('services',serviceId));if(!s||s.archived)return false;
 if(!(await rows(db,'assignments')).some(a=>a.workerId===actor.workerId&&a.serviceId===serviceId&&!a.archived&&a.status!=='rejected'))return false;
 if(s.coordinatorId===actor.id)return true;
 if((await rows(db,'serviceCoordinators')).some(c=>c.serviceId===serviceId&&c.userId===actor.id&&!c.archived))return true;
 if((await rows(db,'serviceBlocks')).some(b=>b.serviceId===serviceId&&b.coordinatorId===actor.id&&!b.archived))return true;
 if((await rows(db,'serviceBlockOperators')).some(o=>o.serviceId===serviceId&&o.userId===actor.id&&!o.archived))return true;
 return [...await crewHeadDays(db,actor)].some(x=>x.startsWith(serviceId+'|'));
}
async function requireCoordinatorEdit(db,actor,a){
 if(actor.role!=='worker'||!actor.workerId)fail('Solo coordinadores trabajadores.',403);
 await canCoordinateAssignment(db,actor,a);
 if(a.certifiedAt)fail('Esta línea ya está realizada y no se puede modificar.',409);
 if(await crewDayClosed(db,a))fail('Este día ya está cerrado. Pide que se reabra.',409);
 if((await rows(db,'coordClosures')).some(c=>!c.archived&&c.closedBy===actor.id&&c.assignmentIds.includes(a.id)))fail('Ya cerraste la coordinación de este día. Pide que se reabra.',409);
}
/* Cambios de coordinación sobre un turno (presente, contactado, no presentado, horarios, pausa, dietas, valoraciones y notas). */
const MADRID_HM=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hour12:false});
const MADRID_DAY=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'});
/* v202 · retraso: hora de llegada (HH:MM) y minutos de retraso respecto al turno del trabajador ese día en el servicio */
async function lateInfo(db,serviceId,workerId,arrived,day){
 const hm=String(arrived||'').trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);if(!hm)return {};
 const arrivedAt=hm[1].padStart(2,'0')+':'+hm[2],d=/^\d{4}-\d{2}-\d{2}$/.test(String(day||''))?String(day):MADRID_DAY.format(new Date());
 const mine=(await rows(db,'assignments')).filter(a=>a.workerId===workerId&&a.serviceId===serviceId&&!a.archived&&a.status!=='rejected');
 const a=mine.find(x=>x.date===d)||mine.find(x=>x.date<=d&&(x.endDate||x.date)>=d)||null;
 if(!a?.start)return {arrivedAt};
 const m=t=>{const [h,mi]=t.split(':').map(Number);return h*60+mi;};let late=m(arrivedAt)-m(a.start);if(late<-720)late+=1440;if(late>720)late-=1440;
 return {arrivedAt,scheduledStart:a.start,lateMinutes:Math.max(0,late),lateAssignmentId:a.id};
}
const madridHM=iso=>iso?MADRID_HM.format(new Date(iso)):'';
const madridDay=iso=>MADRID_DAY.format(new Date(iso));
const addDay=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function madridISO(day,t){for(const off of [1,2]){const d=new Date(Date.parse(day+'T'+t+':00Z')-off*3600000);if(madridHM(d.toISOString())===t&&madridDay(d.toISOString())===day)return d.toISOString();}return new Date(Date.parse(day+'T'+t+':00Z')-3600000).toISOString();}
// v75 · Nadie (salvo la gestoría) puede fichar un turno que aún no ha empezado ni dejar horas de fichaje en el futuro.
function clockGuard(actor,a,next){
 if(actor.role==='manager'||globalThis.NOVA_CLOCK_WINDOW_OFF)return;const nowMs=Date.now(),soon=nowMs+5*60000;
 const inChanged=next.checkIn&&next.checkIn!==a.checkIn,outChanged=next.checkOut&&next.checkOut!==a.checkOut;
 if(!inChanged&&!outChanged)return;
 if(Date.parse(madridISO(a.date,a.start))-2*3600000>nowMs)fail('El turno aún no ha empezado: solo se puede fichar desde 2 horas antes del inicio ('+a.start+' del '+a.date.split('-').reverse().join('/')+').',409);
 if((inChanged&&Date.parse(next.checkIn)>soon)||(outChanged&&Date.parse(next.checkOut)>soon))fail('No se puede registrar una hora de fichaje que todavía no ha llegado.',409);
}
function coordApply(a,c,all){
 const next={...a},events=[],hm=v=>{const t=String(v??'');if(t&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))fail('Hora incorrecta.');return t;};
 if(c.status!=null){
  const st=c.status;if(!['pending','contacted','present','absent'].includes(st))fail('Estado incorrecto.');
  /* v144 · «Presente» en coordinación no es fichar: solo marca que está. El fichaje se hace con el QR. */
  if(st==='present')c={...c,present:true,absent:false};
  else c={...c,present:false,absent:st==='absent',...(st==='absent'?{realIn:'',realOut:''}:{}),...(st==='contacted'?{contacted:true}:st==='pending'?{contacted:false}:{})};
 }
 if(c.start!=null||c.end!=null){
  const start=hm(c.start??a.start),end=hm(c.end??a.end);
  if(!start||!end)fail('Indica inicio y fin.');
  if(start!==a.start||end!==a.end){
   if(a.checkOut)fail('No se modifica el horario previsto de un turno ya finalizado.',409);
   const endDate=end<=start?addDay(a.date,1):a.date,span=(Date.parse(endDate+'T'+end+':00Z')-Date.parse(a.date+'T'+start+':00Z'))/3600000;
   if(span<=0||span>24)fail('Horario incorrecto.');
   for(const o of all)if(o.status!=='rejected'&&o.workerId===a.workerId&&o.id!==a.id&&a.date+'T'+start<(o.endDate||o.date)+'T'+o.end&&endDate+'T'+end>o.date+'T'+o.start)fail('Ya tiene otro turno en ese horario.',409);
   const hours=money(span-Number(a.pause||0));if(hours<=0)fail('La pausa supera la duración del turno.');
   Object.assign(next,{start,end,endDate,hours});events.push('horario '+a.start+'–'+a.end+' → '+start+'–'+end);
  }
 }
 if(c.realIn!=null){
  const t=hm(c.realIn);
  if(t){next.coordStart=t;if(madridHM(a.checkIn)!==t){next.checkIn=madridISO(next.date,t);next.noShow=false;if(next.status==='pending')next.status='confirmed';events.push('entrada '+t);}}
  else if(a.checkIn){next.checkIn='';next.checkOut='';next.coordStart='';next.coordEnd='';events.push('deshace entrada');}
 }
 if(c.realOut!=null){
  const t=hm(c.realOut);if(t)next.lateCheckOut=false;
  if(t){if(!next.checkIn)fail('Registra primero la entrada.',409);next.coordEnd=t;const inT=madridHM(next.checkIn),inDay=madridDay(next.checkIn);if(madridHM(a.checkOut)!==t||!a.checkOut||next.checkIn!==a.checkIn){next.checkOut=madridISO(t<=inT?addDay(inDay,1):inDay,t);events.push('salida '+t);}}
  else if(next.checkOut){next.checkOut='';next.coordEnd='';events.push('deshace salida');}
 }
 if(c.absent!=null){
  const absent=c.absent===true;
  if(absent&&!a.noShow){if(next.checkIn)fail('Tiene entrada registrada. Quita la entrada antes de marcar No presentado.',409);Object.assign(next,{noShow:true,workerHours:0,workerUnits:0});events.push('no presentado');}
  if(!absent&&a.noShow){const h=Math.max(Number(a.minimumHours||0),Number(a.actualHours??a.hours??0));Object.assign(next,{noShow:false,workerHours:h,workerUnits:a.rateUnit==='day'?1:h});events.push('deshace no presentado');}
 }
 if(c.present!=null&&(c.present===true)!==(a.present===true)){next.present=c.present===true;if(next.present){next.noShow=false;if(next.status==='pending')next.status='confirmed';}events.push(next.present?'presente':'quita presente');}
 if(c.actualPause!=null){const t=hm(c.actualPause)||'00:00';if(t!==(a.actualPause||'')){next.actualPause=t;events.push('pausa '+t);}}
 /* v214 · el fichaje del trabajador no cambia horas; lo que marca el coordinador (entrada/salida real o pausa) sí: son las horas del turno que coordina. */
 if(next.checkIn&&next.checkOut&&(next.checkIn!==a.checkIn||next.checkOut!==a.checkOut||next.actualPause!==a.actualPause)){
  const p=next.actualPause?Number(next.actualPause.slice(0,2))+Number(next.actualPause.slice(3,5))/60:Number(a.pause||0);
  const actual=money(Math.max(0,(Date.parse(next.checkOut)-Date.parse(next.checkIn))/3600000-p));
  const wh=Math.max(Number(a.minimumHours||0),actual);Object.assign(next,{actualHours:actual,workerHours:wh,workerUnits:a.rateUnit==='day'?1:wh});
 }
 if(c.contacted!=null&&(c.contacted===true)!==(a.contacted===true)){next.contacted=c.contacted===true;events.push(next.contacted?'contactado':'no contactado');}
 if(c.dietCount!=null&&c.dietCount!==''&&number(c.dietCount,0,3)!==Number(a.dietCount||0)){next.dietCount=number(c.dietCount,0,3);events.push('dietas '+next.dietCount);}
 const R=['ratingUniformidad','ratingActitud','ratingPuntualidad'];
 if(R.some(k=>c[k]!=null)){
  for(const k of R)if(c[k]!=null)next[k]=number(c[k],0,5);
  /* v153 · menos de 3 estrellas en un apartado exige motivo (solo lo ve Gestoría). */
  const lowNow=R.filter(k=>c[k]!=null&&Number(next[k])>0&&Number(next[k])<3&&Number(next[k])!==Number(a[k]||0));
  if(lowNow.length){const why=text(c.ratingReason,500).trim();if(why.length<4)fail('Has puesto menos de 3 estrellas: escribe el motivo (mínimo unas palabras).',400);next.ratingReason=why;next.ratingReasonAt=new Date().toISOString();}
  else if(R.every(k=>!(Number(next[k])>0&&Number(next[k])<3))&&a.ratingReason){next.ratingReason='';}
  const vals=R.map(k=>Number(next[k]||0)).filter(n=>n>0),avg=vals.length?Math.round(vals.reduce((x,y)=>x+y,0)/vals.length):0;
  if(R.some(k=>Number(next[k]||0)!==Number(a[k]||0))){next.rating=avg;events.push('valoración '+R.map(k=>Number(next[k]||0)).join('/'));}
 } else if(c.rating!=null&&number(c.rating,0,5)!==Number(a.rating||0)){next.rating=number(c.rating,0,5);events.push('valoración '+next.rating);}
 if(c.coordNotes!=null&&text(c.coordNotes,1000)!==(a.coordNotes||'')){next.coordNotes=text(c.coordNotes,1000);events.push('notas');}
 return {next,events};
}
const INCIDENT_TYPES=['general','delay','absence','behaviour','safety','material','category_change','other','colleagues','software'];
async function canCoordinateAssignment(db,actor,assignment){
 if(actor.role==='manager')fail('El escaneo operativo QR corresponde a coordinadores trabajadores, no a Gestoría.',403);
 if(actor.role!=='worker'||!actor.workerId)fail('Acceso de trabajador requerido.',403);
 const service=await record(db,'services',assignment.serviceId);
 if(isCrewDay(await crewHeadDays(db,actor),assignment))return;
 const blocks=await rows(db,'serviceBlocks'),operators=await rows(db,'serviceBlockOperators');
 const slot=assignment.orderLineId?await db.get(key('orderLines',assignment.orderLineId)):null;
 const ownBlock=slot?.blockId?blocks.find(b=>b.id===slot.blockId&&!b.archived):null;
 if(slot?.coordinatorId&&slot.coordinatorId!==ownBlock?.coordinatorId){
  if(slot.coordinatorId!==actor.id)fail('No coordinas esta línea de personal.',403);
  return;
 }
 if(ownBlock){
  if(ownBlock.coordinatorId===actor.id||operators.some(o=>o.blockId===ownBlock.id&&o.userId===actor.id&&!o.archived))return;
  if(ownBlock.coordinatorId||operators.some(o=>o.blockId===ownBlock.id&&!o.archived))fail('No coordinas este bloque ni su personal.',403);
 }
 if(blocks.some(b=>b.serviceId===service.id&&!b.archived&&b.date===assignment.date&&b.serviceType===slot?.serviceType&&b.coordinatorId)){
  fail('El fichaje debe validarlo el coordinador del bloque.',403);
 }
 // Block coordinators only reach their own block; only the general coordinator of the service reaches unblocked staff.
 if(service.coordinatorId===actor.id)return;
 if(!(await rows(db,'serviceCoordinators')).some(c=>c.serviceId===service.id&&c.userId===actor.id&&!c.archived))fail('No coordinas a este trabajador.',403);
}
async function canService(db,actor,id){if(actor.role==='manager')return;const s=await scope(db,actor);if(!s.has(id))fail('No tienes acceso a ese servicio.',403);}
function publicAssignment(a,actor){
 if(actor.role==='manager')return a;
 const {costRate,chargeRate,baseCostRate,baseChargeRate,clientHours,billableHours,clientUnits,workerHours,workerUnits,minimumHours,incrementPercent,settlementStatus,settledAt,noShowChargeApproved,clientSchedule,ratingReason,ratingReasonBy,ratingReasonAt,...rest0}=a;
 /* v153 · el trabajador no ve sus valoraciones; un coordinador sí ve las estrellas de otros (las pone él), nunca el motivo. */
 const rest=a.workerId===actor.workerId?(({rating,ratingUniformidad,ratingActitud,ratingPuntualidad,...x})=>x)(rest0):rest0;
 // Worker receives only their own gross remuneration and settlement state, never customer rates.
 /* v144 · la línea realizada por Gestoría ya muestra al trabajador su importe, aunque el servicio siga abierto. */
 if(actor.role!=='manager'&&a.workerId===actor.workerId){const ok=a.settlementStatus==='confirmed'||Boolean(a.certifiedAt);return {...rest,dietPayAmount:ok?dietPay(a):null,grossPay:ok?money((a.workerUnits??a.workerHours??a.hours??0)*(a.costRate??0)+dietPay(a)+coordPay(a)+regPay(a)):null,regularization:ok?regPay(a):null,coordPlus:ok?coordPay(a):null,payStatus:ok?'confirmed':'pending',paidHours:ok?(a.workerUnits??a.workerHours??a.hours):null};}
 return rest;
}
/* v153 · Puntuación de NOVA Crew.
   Nota de un turno (0–5): 20 % uniformidad, 20 % puntualidad, 60 % actitud (si falta un apartado se reparte entre los puestos).
   Puntos del turno (0–10) = nota × 2. Un turno suspendido (nota < 3) resta lo que le faltó para el 10.
   Turnos sin valorar no suman ni restan. Solo Gestoría ve las puntuaciones. */
const SCORE_W={ratingUniformidad:.2,ratingPuntualidad:.2,ratingActitud:.6};
export function shiftGrade(a){
 let sum=0,wt=0;for(const [k,w] of Object.entries(SCORE_W)){const v=Number(a?.[k]||0);if(v>0&&v<=5){sum+=v*w;wt+=w;}}
 if(wt)return sum/wt;const legacy=Number(a?.rating||0);return legacy>0&&legacy<=5?legacy:null;
}
/* v181 · un día no se cierra sin valorar a quien ha venido (uniformidad, puntualidad y actitud). */
export const fullyRated=a=>['ratingUniformidad','ratingPuntualidad','ratingActitud'].every(k=>Number(a?.[k])>0)||Number(a?.rating)>0;
export const needsRating=a=>(a.checkIn||a.present===true)&&!a.noShow&&!fullyRated(a);
export function shiftPoints(a){const g=shiftGrade(a);if(g==null)return null;const n=g*2;return g>=3?n:-(10-n);}
export function workerScores(assignments,todayIso){
 const out={};
 for(const a of assignments){
  if(a.archived||a.status==='rejected'||!a.workerId||(a.date||'')>todayIso)continue;
  const s=out[a.workerId]||(out[a.workerId]={points:0,avg:0,rated:0,fails:0,unrated:0,_sum:0,last:''});
  const g=shiftGrade(a);
  if(g==null){if(!a.noShow)s.unrated++;continue;}
  const pts=shiftPoints(a);s.points+=pts;s._sum+=g*2;s.rated++;if(g<3)s.fails++;if((a.date||'')>s.last)s.last=a.date;
 }
 for(const s of Object.values(out)){s.points=Math.round(s.points*10)/10;s.avg=s.rated?Math.round(s._sum/s.rated*10)/10:0;delete s._sum;}
 return out;
}
/* v204 · cursos de formación (el de «Montaje y eventos» existe siempre) */
async function allCourses(db){const list=await rows(db,'courses');return list.some(c=>c.id===DEFAULT_COURSE_ID)?list:[{...DEFAULT_COURSE,createdAt:'2026-12-26T00:00:00.000Z'},...list];}
async function view(db,actor){
 const serviceScope=await scope(db,actor);const allServices=await rows(db,'services');
 const clientNames=actor.role==='manager'?null:new Map((await rows(db,'clients')).map(c=>[c.id,c.name]));
 /* v244 · el contacto del recinto solo lo ven la oficina y quien coordina el servicio (coordinador / Crew Head) */
 const services=[];for(const s of allServices.filter(s=>!serviceScope||serviceScope.has(s.id))){if(actor.role==='manager'){services.push(s);continue;}const {clientId,notes,venueContactName,venueContactPhone,...safe}=s;const showVc=(venueContactName||venueContactPhone)&&actor.role==='worker'&&await coordinatesService(db,actor,s.id);services.push({...safe,clientName:clientNames.get(clientId)||'',...(showVc?{venueContactName:venueContactName||'',venueContactPhone:venueContactPhone||''}:{})});}
 let assignments=(await rows(db,'assignments')).filter(a=>(!serviceScope||serviceScope.has(a.serviceId))&&(actor.role==='manager'||a.workerId===actor.workerId));
 const workerIds=new Set(assignments.map(a=>a.workerId));
 const workers=(await rows(db,'workers')).filter(w=>actor.role==='manager'||w.id===actor.workerId).map(w=>actor.role==='manager'?w:{id:w.id,name:w.name,phone:w.phone,email:w.email,specialty:w.specialty,contractType:w.contractType||'eventual',revision:w.revision});
 const staffServiceIds=new Set(assignments.filter(a=>a.workerId===actor.workerId&&a.status!=='rejected').map(a=>a.serviceId));
 const documents=(await rows(db,'documents')).filter(d=>actor.role==='manager'||(actor.workerId&&(d.workerId===actor.workerId||(d.shareWithStaff&&staffServiceIds.has(d.serviceId)))));
 const availability=(await rows(db,'availability')).filter(a=>actor.role==='manager'||a.workerId===actor.workerId);
  const weeklyAvailability=actor.workerId?await db.get(key('weeklyAvailability',actor.workerId))||null:null;
 const allCoordinators=await rows(db,'serviceCoordinators'),allBlocks=await rows(db,'serviceBlocks'),allOperators=await rows(db,'serviceBlockOperators');const coordinatorIds=new Set([...services.map(s=>s.coordinatorId),...allCoordinators.map(c=>c.userId),...allBlocks.map(c=>c.coordinatorId),...allOperators.map(o=>o.userId)].filter(Boolean));
 const directory=(await rows(db,'users')).filter(u=>u.active&&(coordinatorIds.has(u.id)||u.role==='manager')).map(u=>({id:u.id,name:u.name,role:u.role}));
 /* v52 · solo coordina quien además está asignado en ese servicio (los coordinadores antiguos a nivel de servicio no cuentan si no trabaja en él). */
 const myWorkServices=new Set(actor.workerId?(await rows(db,'assignments')).filter(a=>a.workerId===actor.workerId&&!a.archived&&a.status!=='rejected').map(a=>a.serviceId):[]);
 const assignedServices=[...new Set([...allServices.filter(x=>x.coordinatorId===actor.id&&!x.archived).map(x=>x.id),...allCoordinators.filter(c=>c.userId===actor.id&&!c.archived).map(c=>c.serviceId),...allBlocks.filter(c=>c.coordinatorId===actor.id&&!c.archived).map(c=>c.serviceId),...allOperators.filter(o=>o.userId===actor.id&&!o.archived).map(o=>o.serviceId)])].filter(id=>actor.role==='manager'||myWorkServices.has(id));
  const allSlots=actor.role==='manager'?[]:await rows(db,'orderLines');
  const ownBlockIds=new Set([...allBlocks.filter(b=>b.coordinatorId===actor.id&&!b.archived).map(b=>b.id),...allOperators.filter(o=>o.userId===actor.id&&!o.archived).map(o=>o.blockId)]);
  const ownAssignedServices=new Set([...allServices.filter(x=>x.coordinatorId===actor.id&&!x.archived).map(x=>x.id),...allCoordinators.filter(c=>c.userId===actor.id&&!c.archived).map(c=>c.serviceId)].filter(id=>myWorkServices.has(id)));
  const assignedSlots=new Set(allSlots.filter(l=>!l.archived&&(l.coordinatorId&&l.coordinatorId!==allBlocks.find(b=>b.id===l.blockId)?.coordinatorId?l.coordinatorId===actor.id:ownBlockIds.has(l.blockId)||l.coordinatorId===actor.id)).map(l=>l.id));
  const allUsers=await rows(db,'users'),allWorkersRaw=await rows(db,'workers');
  const crewDays=await crewHeadDays(db,actor),blockCrewDay=b=>datesBetween(b.date,b.endDate||b.date).some(d=>crewDays.has(b.serviceId+'|'+d));
  const coordinatorBlocks=actor.role==='manager'?[]:allBlocks.filter(b=>!b.archived&&(ownAssignedServices.has(b.serviceId)||ownBlockIds.has(b.id)||blockCrewDay(b))).map(b=>({id:b.id,serviceId:b.serviceId,date:b.date,endDate:b.endDate,start:b.start,end:b.end,serviceType:b.serviceType,team:b.team,placeId:b.placeId,revision:b.revision,own:ownBlockIds.has(b.id),lead:blockCrewDay(b),operators:allOperators.filter(o=>o.blockId===b.id&&!o.archived).map(o=>({id:o.id,userId:o.userId,kind:o.kind,revision:o.revision}))}));
  const coordinatorRoster=actor.role==='manager'?[]:(await rows(db,'assignments')).filter(a=>!a.archived&&a.status!=='rejected'&&(ownAssignedServices.has(a.serviceId)||assignedSlots.has(a.orderLineId)||isCrewDay(crewDays,a))).map(a=>{const slot=allSlots.find(l=>l.id===a.orderLineId);return {id:a.id,serviceId:a.serviceId,workerId:a.workerId,role:a.role,categoryId:a.categoryId||'',certified:Boolean(a.certifiedAt),lateCheckOut:Boolean(a.lateCheckOut),crew:isCrewDay(crewDays,a),team:a.team,placeId:a.placeId,date:a.date,start:a.start,endDate:a.endDate,end:a.end,blockId:slot?.blockId||'',serviceType:slot?.serviceType||'',status:a.status,contacted:a.contacted===true,present:a.present===true,vestColor:a.vestColor||'',dietCount:a.dietCount??0,pauseScheduledHours:a.pauseScheduledHours??0,rating:a.rating??0,pauseStart:a.pauseStart||'',pauseEnd:a.pauseEnd||'',checkIn:a.checkIn,checkOut:a.checkOut,noShow:a.noShow===true,actualHours:a.actualHours??null,hours:a.hours,pause:a.pause||0,actualPause:a.actualPause||'',ratingUniformidad:a.ratingUniformidad||0,ratingActitud:a.ratingActitud||0,ratingPuntualidad:a.ratingPuntualidad||0,coordNotes:a.coordNotes||'',revision:a.revision}});
  /* v118 · puestos sin cubrir de lo que coordina (Coordinación y Crew Control): categoría y horario, sin nombre ni teléfono. */
  const takenLines=actor.role==='manager'?new Set():new Set((await rows(db,'assignments')).filter(a=>!a.archived&&a.status!=='rejected').map(a=>a.orderLineId).filter(Boolean));
  const coordinatorVacancies=actor.role==='manager'?[]:(()=>{return allSlots.filter(l=>!l.archived&&l.status!=='cancelled'&&!takenLines.has(l.id)&&(ownAssignedServices.has(l.serviceId)||assignedSlots.has(l.id)||datesBetween(l.date,l.endDate||l.date).some(d=>crewDays.has(l.serviceId+'|'+d)))).map(l=>({id:l.id,serviceId:l.serviceId,blockId:l.blockId||'',date:l.date,endDate:l.endDate,start:l.start,end:l.end,role:l.role,serviceType:l.serviceType,reserve:!!l.reserve}));})();
  const coordinatorWorkers=actor.role==='manager'?[]:(await rows(db,'workers')).filter(w=>coordinatorRoster.some(a=>a.workerId===w.id)).map(w=>({id:w.id,name:w.name,phone:w.phone,specialty:w.specialty}));
  const coordinatorCandidates=actor.role==='manager'?[]:(await rows(db,'users')).filter(u=>u.active&&u.role==='worker'&&coordinatorRoster.some(a=>a.workerId===u.workerId)).map(u=>({id:u.id,name:u.name,workerId:u.workerId}));
  const messages=(await rows(db,'messages')).filter(m=>actor.role==='manager'||m.senderId===actor.id||m.recipientId===actor.id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).slice(-200);
  const myGroups=(await serviceGroups(db)).filter(g=>actor.role==='manager'||(!g.archived&&g.members.includes(actor.id)));
  const serviceChats=myGroups.map(g=>({serviceId:g.serviceId,name:g.name,firstDay:g.firstDay,lastDay:g.lastDay,archived:g.archived,heads:g.heads,memberCount:g.members.length,members:actor.role==='manager'?g.members:undefined,canWrite:!g.archived&&(actor.role==='manager'||g.heads.includes(actor.id))}));
  const groupIds=new Set(myGroups.map(g=>g.serviceId));
  const chatMutes=actor.role==='manager'?(await db.get('office/chatMutes/'+actor.id))||{}:undefined;
  const groupMessages=(await rows(db,'groupMessages')).filter(m=>groupIds.has(m.serviceId)).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).slice(-800);
  const profile=actor.workerId?await db.get(key('employeeProfiles',actor.workerId))||{}:{};
  const trainingAcks=(await rows(db,'trainingAcks')).filter(a=>actor.role==='manager'||a.workerId===actor.workerId);
  const ownPhoto=actor.workerId?await db.get(key('employeePhotos',actor.workerId)):null,hasProfilePhoto=!!ownPhoto;
  /* v146 · versión de la foto para poder guardarla en el móvil (solo cambia al subir otra). */
  const photoVersion=ownPhoto?String(Date.parse(ownPhoto.updatedAt||'')||1):'';
  const controlledWorkerIds=new Set(coordinatorRoster.map(a=>a.workerId));
  const incidents=(await rows(db,'incidents')).filter(i=>actor.role==='manager'||(assignedServices.includes(i.serviceId)&&(i.createdBy===actor.id||!!i.workerId&&controlledWorkerIds.has(i.workerId)||i.source==='worker'&&i.type!=='colleagues'&&controlledWorkerIds.has(i.reporterWorkerId)))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const coordClosures=(await rows(db,'coordClosures')).filter(c=>!c.archived),crewClosuresAll=(await rows(db,'crewDayClosures')).filter(c=>!c.archived);
  const closedIds=new Set(coordClosures.flatMap(c=>c.assignmentIds));
  const isClosedA=a=>closedIds.has(a.id)||assignmentDates(a).some(d=>crewClosuresAll.some(c=>c.serviceId===a.serviceId&&c.date===d));
  for(const r of coordinatorRoster){const src=assignments.find(x=>x.id===r.id)||r;r.closed=isClosedA(src);r.closedByMe=coordClosures.some(c=>c.closedBy===actor.id&&c.assignmentIds.includes(r.id));}
  const companySettings=await settings(db);
  const plusIds=actor.role==='manager'?await coordPlusIds(db):new Set();
  /* v167 · Contacto del turno: coordinador del bloque → coordinador del servicio → Crew Head de ese día. Si no hay ninguno, sin coordinador. */
  const chRows=actor.role==='manager'?[]:(await rows(db,'assignments')).filter(x=>!x.archived&&x.status!=='rejected'&&isCrewHeadRole(x.role));
  const personOf=uidv=>{const cu=allUsers.find(u=>u.id===uidv);if(!cu)return null;const cw=cu.workerId?allWorkersRaw.find(w=>w.id===cu.workerId):null;return {name:cw?.name||cu.name,phone:cw?.phone||''};};
  const scannerOther=a=>{const sv=allServices.find(x=>x.id===a.serviceId);const sc=sv?.coordinatorId||allCoordinators.find(c=>c.serviceId===a.serviceId&&!c.archived)?.userId;if(sc)return sc!==actor.id;const days=assignmentDates(a);return chRows.some(x=>x.serviceId===a.serviceId&&x.workerId!==a.workerId&&assignmentDates(x).some(d=>days.includes(d)));};
  const fallbackCoord=a=>{const sv=allServices.find(x=>x.id===a.serviceId);const sc=sv?.coordinatorId||allCoordinators.find(c=>c.serviceId===a.serviceId&&!c.archived)?.userId;if(sc){const p=personOf(sc);if(p)return p;}
   const days=assignmentDates(a);const ch=chRows.find(x=>x.serviceId===a.serviceId&&x.workerId!==a.workerId&&assignmentDates(x).some(d=>days.includes(d)));if(ch){const w=allWorkersRaw.find(x=>x.id===ch.workerId);if(w)return {name:w.name,phone:w.phone||'',crewHead:true};}return undefined;};
  /* v218 · fuera de la oficina no se envía la valoración automática de las incidencias */
  if(actor.role!=='manager')for(let k=0;k<incidents.length;k++){const i=incidents[k];if(i.ai)incidents[k]={...i,ai:{state:i.ai.state,question:i.ai.question||'',answer:i.ai.answer||''}};}
  const result={ok:true,aiIncidents:actor.role==='manager'?(aiProvider(globalThis.__novaEnv||{})||''):'',coordinatorVacancies,officeMode:actor.actingFrom==='manager',user:cleanUser(actor),company:{name:companySettings.name,phone:companySettings.phone,address:companySettings.address,email:companySettings.email,staffNotice:companySettings.staffNotice||'',emergencyPhone:companySettings.emergencyPhone||''},users:directory,workers,services,assignments:assignments.map(a=>{const p=publicAssignment(a,actor);if(actor.role==='manager')p.coordPlusRate=a.settlementStatus==='confirmed'?(a.coordPlusRate||0):(plusIds.has(a.id)?COORD_PLUS:0);p.closed=isClosedA(a);if(actor.role!=='manager'&&a.orderLineId){const slot=allSlots.find(l=>l.id===a.orderLineId);if(slot){p.serviceType=slot.serviceType||'';const blk=allBlocks.find(x=>x.id===slot.blockId&&!x.archived);if(blk)p.blockInfo={serviceType:blk.serviceType||'',clientCatering:!!blk.clientCatering,hasPause:!!blk.hasPause,uniform:blk.uniform||'Uniformidad PW',epi:blk.epi||EPI_DEFAULT,notes:blk.notes||''};const cid=blk?.coordinatorId||allOperators.find(o=>o.blockId===slot.blockId&&o.kind==='coordinator'&&!o.archived)?.userId;p.geoClock=!cid||cid===actor.id;if(cid){const cu=allUsers.find(u=>u.id===cid),cw=cu?.workerId?allWorkersRaw.find(w=>w.id===cu.workerId):null;if(cu)p.coordinator={name:cw?.name||cu.name,phone:cw?.phone||''};}}}if(actor.role!=='manager'&&!p.coordinator)p.coordinator=fallbackCoord(a);if(actor.role==='worker'&&a.workerId===actor.workerId&&p.geoClock!==false)p.geoClock=!scannerOther(a);return p;}),coordinatorRoster,coordinatorBlocks,coordinatorWorkers,coordinatorCandidates,coordinatorServiceIds:assignedServices,normalCoordinationServiceIds:[...new Set([...allServices.filter(x=>x.coordinatorId===actor.id&&!x.archived).map(x=>x.id),...allCoordinators.filter(c=>c.userId===actor.id&&!c.archived).map(c=>c.serviceId),...allBlocks.filter(c=>c.coordinatorId===actor.id&&!c.archived).map(c=>c.serviceId),...allOperators.filter(o=>o.userId===actor.id&&!o.archived&&o.kind!=='crew_head').map(o=>o.serviceId)])],crewTeams:(await rows(db,'crewTeams')).filter(t=>!t.archived&&actor.role!=='manager'&&coordinatorBlocks.some(b=>b.id===t.blockId)),crewHeadDays:[...crewDays].map(x=>{const [serviceId,date]=x.split('|');return {serviceId,date};}),crewDayClosures:(await rows(db,'crewDayClosures')).filter(c=>actor.role==='manager'||crewDays.has(c.serviceId+'|'+c.date)),categoryOptions:crewDays.size?(await tariffCatalog(db)).filter(t=>t.active!==false).map(t=>({id:t.id,name:t.name,schedule:t.schedule||'Tarifa estándar 2026'})):[],documents,availability,weeklyAvailability,messages,serviceChats,groupMessages,chatMutes,profile,hasProfilePhoto,photoVersion,trainingAcks,courses:coursesFor(await allCourses(db),actor,actor.workerId?await db.get(key('workers',actor.workerId)):null),courseResults:(await rows(db,'courseResults')).filter(r=>actor.role==='manager'||r.workerId===actor.workerId),incidents,servicePlaces:(await rows(db,'servicePlaces')).filter(p=>!p.archived&&(!serviceScope||serviceScope.has(p.serviceId)))};
 {const offs=(await rows(db,'offers'));result.offers=actor.role==='manager'?offs.filter(o=>o.status==='open'||o.closedAt>new Date(Date.now()-14*86400000).toISOString()):offs.filter(o=>o.status==='open'&&o.targets.includes(actor.workerId)&&(o.info.endDate||o.info.date)>=new Date().toISOString().slice(0,10)).map(o=>({id:o.id,info:o.info,message:o.message,urgent:!!o.urgent,status:o.status,createdAt:o.createdAt,myAnswer:o.responses[actor.workerId]?.answer||''}));}
 result.onCall=actor.role==='manager'?await rows(db,'onCall'):[];
 result.onCallPhone=ON_CALL_PHONE;
 /* v217 · «Incidencias» en NOVA Crew: las mías y mis bajas con su resolución */
 if(actor.workerId){const allInc=await rows(db,'incidents'),svN=new Map((await rows(db,'services')).map(x=>[x.id,x.name]));
  result.myIncidents=allInc.filter(i=>i.createdBy===actor.id&&!i.archived).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,60).map(i=>({id:i.id,scope:i.scope||'service',type:i.type,serviceId:i.serviceId,service:svN.get(i.serviceId)||'',description:i.description,colleague:i.colleague||'',status:i.status,createdAt:i.createdAt,resolvedAt:i.resolvedAt||'',photoId:i.photoId||'',fileIds:i.fileIds||(i.photoId?[i.photoId]:[]),toOffice:!!i.ai?.toOffice,question:i.ai?.state==='asked'?i.ai.question:'',answer:i.ai?.answer||'',analyzed:!!i.ai?.analyzedAt,officeNote:i.officeNote||''}));
  result.myWithdrawals=(await rows(db,'staffAlerts')).filter(x=>x.type==='withdrawal'&&x.workerId===actor.workerId).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,30).map(x=>({id:x.id,service:svN.get(x.serviceId)||'Servicio',date:x.date,start:x.start,end:x.end,category:x.category,reason:x.reason,status:x.status,createdAt:x.createdAt,motive:['declined','justified','unjustified'].includes(x.status)?String(x.note||'').replace(/^✨ NOVA IA: /,''):'',needProof:!!x.ai?.needProof&&(!x.proofId||x.proofId===x.ai.proofId),hasProof:!!x.proofId}));}
 if(actor.workerId){const svs=new Map((await rows(db,'services')).map(x=>[x.id,x]));result.proofRequests=(await rows(db,'staffAlerts')).filter(x=>x.type==='withdrawal'&&x.workerId===actor.workerId&&['open','removed'].includes(x.status)&&x.ai?.needProof&&(!x.proofId||x.proofId===x.ai.proofId)).map(x=>({id:x.id,service:svs.get(x.serviceId)?.name||'Servicio',date:x.date,start:x.start,end:x.end,category:x.category,message:x.ai.askMessage||''}));}
 if(actor.role==='manager'){result.dietRates=await rows(db,'dietRates');result.vehicles=(await rows(db,'vehicles')).filter(v=>!v.archived);result.vehicleBookings=(await rows(db,'vehicleBookings')).filter(v=>!v.archived);}
 if(actor.role==='manager')Object.assign(result,{fixedMonthlyTarget:Number((await db.get('office/system/fixedTarget'))?.amount??1400),workerScores:workerScores(assignments,new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Madrid'})),externalCompanies:(await rows(db,'externalCompanies')).filter(c=>!c.archived),staffAlerts:await rows(db,'staffAlerts'),clientMessages:(await rows(db,'clientMessages')).filter(m=>!m.managerId||m.managerId===actor.id),serviceRatings:await rows(db,'serviceRatings'),clientDayReports:await rows(db,'clientDayReports'),clientRequests:(await rows(db,'clientRequests')).filter(r=>!r.archived),clientUsers:(await rows(db,'users')).filter(u=>u.role==='client'&&!u.archived).map(u=>({id:u.id,username:u.username,name:u.name,clientId:u.clientId,active:u.active,revision:u.revision})),coordClosures,employeeProfiles:await rows(db,'employeeProfiles'),weeklyAvailabilityRows:await rows(db,'weeklyAvailability'),employeePhotoIds:[...(await db.list({prefix:'office/employeePhotos/'})).values()].map(p=>p.workerId).filter(Boolean),employeePhotoVers:Object.fromEntries([...(await db.list({prefix:'office/employeePhotos/'})).values()].filter(p=>p.workerId).map(p=>[p.workerId,String(Date.parse(p.updatedAt||'')||1)])),tariffs:await tariffCatalog(db),tariffExceptions:STANDARD_EXCEPTIONS,orderLines:await rows(db,'orderLines'),serviceDays:await rows(db,'serviceDays'),serviceBlocks:await rows(db,'serviceBlocks'),serviceBlockOperators:await rows(db,'serviceBlockOperators'),serviceCoordinators:await rows(db,'serviceCoordinators'),clients:await rows(db,'clients'),invoices:await rows(db,'invoices'),quotes:await rows(db,'quotes'),users:(await rows(db,'users')).map(cleanUser),settings:await settings(db),audit:[...(await db.list({prefix:'office/audit/',reverse:true,limit:200})).values()]});
 return result;
}
function invoiceLines(input){if(!Array.isArray(input)||input.length<1||input.length>800)fail('Añade entre 1 y 800 líneas.');return input.map(l=>{const quantity=number(l.quantity,0.01,1e5),price=number(l.price,0,1e6),vat=number(l.vat,0,100);const net=money(quantity*price);return {description:required(l.description,'el concepto'),quantity,price,vat,net,tax:money(net*vat/100),...(l.sub===true||l.sub==='true'||l.sub==='1'?{sub:true}:{}),...(['day','diet'].includes(l.unit)?{unit:l.unit}:{})};});}
function totals(lines){const net=money(lines.reduce((n,l)=>n+l.net,0)),tax=money(lines.reduce((n,l)=>n+l.tax,0));return {net,tax,total:money(net+tax)};}
// v73 · Hay que avisar por teléfono si faltan < 48 h, o si hoy (Madrid) es sábado/domingo y el turno es como tarde el lunes siguiente.
/* v92 · ¿Había marcado disponibilidad ese día? (registro del día o disponibilidad semanal) */
async function workerWasAvailable(db,workerId,day){
 const rec=await db.get(key('availability',workerId+'_'+day));if(rec)return rec.status==='available'||rec.status==='partial';
 const wk=await db.get(key('weeklyAvailability',workerId));const k=['sun','mon','tue','wed','thu','fri','sat'][new Date(day+'T12:00:00Z').getUTCDay()];
 return !!wk?.days?.[k]?.available;
}
export function withdrawNeedsCall(a,nowMs){
 const startMs=Date.parse(madridISO(a.date,a.start));if(startMs-nowMs<48*3600000)return true;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(nowMs));
 const dow=new Date(today+'T12:00:00Z').getUTCDay();if(dow!==0&&dow!==6)return false;
 const mon=new Date(Date.parse(today+'T12:00:00Z')+(dow===6?2:1)*86400000).toISOString().slice(0,10);
 return a.date<=mon;
}
function personInput(b){return {name:required(b.name,'el nombre'),taxId:text(b.taxId,40),email:text(b.email),phone:text(b.phone,40),address:text(b.address,500),notes:text(b.notes,3000),active:b.active!==false};}
async function saveEntity(db,actor,kind,b){
 managerOnly(actor);if(kind==='expenses')fail('Los gastos de empresa no se gestionan desde el área operativa.',403);if(!['clients','workers','services','assignments','invoices','quotes','tariffs','orderLines','externalCompanies'].includes(kind))fail('Tipo de registro incorrecto.');
 const old=b.id?(kind==='tariffs'?await db.get(key('tariffs',text(b.id))):await record(db,kind,text(b.id))):null;revision(old,b);
 if(old?.archived)fail('El registro está archivado.',409);if(kind==='services'&&old?.settlementStatus==='confirmed')fail('El servicio ya está liquidado y permanece bloqueado. Registra una rectificación por separado.',409);
 let data;
 if(kind==='tariffs'){
    const id=required(b.id,'el código de tarifa'),base=STANDARD_TARIFFS.find(t=>t.id===id);
    if(!/^[a-zA-Z0-9_ -]{2,80}$/.test(id))fail('Código de tarifa incorrecto.');
    if(base?.source==='PW-BCN-2026'&&b.unit&&b.unit!==base.unit)fail('No cambies la unidad original; crea una tarifa personalizada.');
    const workerRate=b.workerRate===''||b.workerRate==null?null:number(b.workerRate,0,1e5);
    const clientRate=b.clientRate===''||b.clientRate==null?(workerRate==null?null:money(workerRate*2)):number(b.clientRate,0,1e6);
    data={name:required(b.name,'el nombre de tarifa'),group:text(b.group)||'Personalizado',schedule:text(b.schedule)||base?.schedule||'Tarifa estándar 2026',unit:b.unit==='day'?'day':'hour',minHours:number(b.minHours??0,0,24),workerRate,clientRate,incrementPercent:number(b.incrementPercent??0,0,500),active:b.active!==false,source:base?.source||'custom',notes:text(b.notes,2000)};
    const value={...(base||{}),...old,...data,id,revision:(old?.revision||0)+1,updatedAt:now(),updatedBy:actor.id};
    await db.put(key('tariffs',id),value);await audit(db,actor,'tariff-save','tariffs',id);return value;
   }
   if(kind==='orderLines'){
    const service=await record(db,'services',required(b.serviceId,'el servicio'));if(service.archived||service.status==='cancelled'||service.settlementStatus==='confirmed')fail('Servicio cerrado o liquidado.');
    const tariff=await tariffLookup(db,required(b.categoryId,'la categoría'));if(!tariff||!tariff.active)fail('Categoría no disponible.');
    if(service.tariffSchedule&&(tariff.schedule||'Tarifa estándar 2026')!==service.tariffSchedule)fail('Esta categoría no pertenece a la tarifa elegida para el servicio.',409);
    const startDate=date(b.date||service.date),endDate=date(b.endDate||startDate),start=time(b.start||service.start),end=time(b.end||service.end);
    if(endDate+'T'+end<=startDate+'T'+start)fail('Horario del bloque incorrecto.');
    if(startDate<service.date||endDate>service.endDate)fail('La plaza está fuera del periodo de la comanda. Amplía primero las fechas del servicio.');
    if(old&&old.serviceId!==service.id)fail('No se puede mover una plaza entre servicios.');
    if(b.placeId){const place=await record(db,'servicePlaces',b.placeId);if(place.serviceId!==service.id||place.archived)fail('Ubicación ajena al servicio.');}
    if(b.coordinatorId){const coordinator=await record(db,'users',b.coordinatorId);if(!coordinator.active||coordinator.role!=='worker'||!coordinator.workerId)fail('El coordinador debe ser un trabajador activo, no un gestor de oficina.');}
    const assigned=(await rows(db,'assignments')).some(a=>a.orderLineId===old?.id&&!a.archived&&a.status!=='rejected');
    if(assigned&&['categoryId','date','endDate','start','end'].some(k=>String(b[k]??old[k])!==String(old[k])))fail('Esta plaza ya está asignada: modifica primero el turno del trabajador.',409);
    checkShift(start,end,number(b.pause??0,0,24));
    data={serviceId:service.id,categoryId:tariff.id,role:text(b.role)||tariff.name,serviceType:text(b.serviceType)||'Montaje',team:text(b.team),placeId:text(b.placeId),coordinatorId:text(b.coordinatorId),date:startDate,endDate,start,end,pause:number(b.pause??0,0,24),diets:b.diets===true||b.diets==='true'||b.diets==='1'||Number(b.dietCount||0)>0||(b.diets==null&&b.dietCount==null&&!!old?.diets),dietCount:b.dietCount!=null&&b.dietCount!==''?number(b.dietCount,0,3):(old?.dietCount??((b.diets===true||b.diets==='true')?1:0)),notes:text(b.notes,1500),status:b.status==='cancelled'?'cancelled':'open'};
   }
   if(kind==='clients'){const f={legalName:text(b.legalName||b.name,200),street:text(b.street,250),postalCode:text(b.postalCode,12),city:text(b.city,80),province:text(b.province,80),country:text(b.country,80)||'España',billingEmail:text(b.billingEmail,200)};
    const addr=f.street?[f.street,[f.postalCode,f.city].filter(Boolean).join(' '),f.province&&f.province!==f.city?f.province:'',f.country&&f.country!=='España'?f.country:''].filter(Boolean).join(', '):'';
    data={...personInput(b),...f,...(addr?{address:addr}:{}),taxId:text(b.taxId,40).toUpperCase(),contact:text(b.contact),paymentDays:termDays(b.paymentDays)};}
 if(kind==='externalCompanies')data={name:required(b.name,'el nombre de la empresa').slice(0,200),taxId:text(b.taxId,40).toUpperCase(),contact:text(b.contact,120),phone:text(b.phone,40),email:text(b.email,200),costRate:b.costRate===''||b.costRate==null?null:number(b.costRate,0,1000),notes:text(b.notes,1500),active:b.active!==false&&b.active!=='false'};
 if(kind==='workers')data={...personInput(b),name:upperName(required(b.name,'el nombre')),external:b.external===true||b.external==='true',externalCompanyId:text(b.externalCompanyId),specialty:text(b.specialty),costRate:number(b.costRate),startDate:b.startDate?date(b.startDate):'',endDate:b.endDate?date(b.endDate):'',iban:text(b.iban,60),emergency:text(b.emergency),contractType:['eventual','indefinite','fixed_discontinuous'].includes(b.contractType)?b.contractType:'eventual',employmentNotes:text(b.employmentNotes,1500),...(Array.isArray(b.categories)?{defaultCatsApplied:true}:{}),...(Array.isArray(b.categories)?{categories:[...new Map(b.categories.map(c=>text(c,100)).filter(Boolean).map(c=>[categoryKey(c),c])).values()].slice(0,150)}:{})};
 if(kind==='services'){
  const client=await record(db,'clients',required(b.clientId,'el cliente'));if(!client.active||client.archived)fail('El cliente está inactivo.');
  if(b.coordinatorId){const user=await record(db,'users',b.coordinatorId);if(!user.active||user.role!=='worker'||!user.workerId)fail('El coordinador del servicio debe ser un trabajador, no un gestor de oficina.',403);}
  /* v127 · los días del servicio salen solos de sus puestos (si no se indican). */
  let autoDates=false;if(!b.date){autoDates=true;const ls=old?(await rows(db,'orderLines')).filter(l=>l.serviceId===old.id&&!l.archived&&l.status!=='cancelled'):[];const ds=ls.map(l=>l.date).filter(Boolean).sort(),es=ls.map(l=>l.endDate||l.date).filter(Boolean).sort();b.date=ds[0]||old?.date||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(new Date());b.endDate=es.at(-1)||old?.endDate||b.date;if(b.endDate<b.date)b.endDate=b.date;}
  let startDate=date(b.date),endDate=date(b.endDate||b.date),start=time(b.start||old?.start||'00:00'),end=time(b.end||old?.end||'23:59');
  if(autoDates&&endDate+'T'+end<=startDate+'T'+start){start='00:00';end='23:59';}
  /* v193 · 20:00 → 08:00 el mismo día: es nocturno, termina al día siguiente */
  if(endDate===startDate&&end<start)endDate=new Date(Date.parse(startDate+'T12:00:00Z')+86400000).toISOString().slice(0,10);
  if(endDate<startDate)fail('El día de fin no puede ser anterior al de inicio.');
  if(endDate+'T'+end<=startDate+'T'+start)fail('El fin debe ser posterior al inicio. Para un turno nocturno elige el día siguiente.');
  const tariffSchedule=text(b.tariffSchedule)||old?.tariffSchedule||'Tarifa estándar 2026';
   if(!(await tariffCatalog(db)).some(t=>(t.schedule||'Tarifa estándar 2026')===tariffSchedule))fail('Tarifa del servicio no válida.');
   if(old&&old.tariffSchedule&&tariffSchedule!==old.tariffSchedule&&(await rows(db,'orderLines')).some(l=>l.serviceId===old.id&&!l.archived))fail('Para cambiar la tarifa de un servicio con puestos, revisa antes sus categorías.',409);
   const status=text(b.status)||old?.status||'planned';if(!['planned','confirmed','in_progress','completed','cancelled'].includes(status))fail('Estado incorrecto.');
  const venueLat=b.venueLat===''||b.venueLat==null?null:Number(b.venueLat),venueLng=b.venueLng===''||b.venueLng==null?null:Number(b.venueLng);
   if((venueLat==null)!==(venueLng==null))fail('Introduce latitud y longitud o deja ambas vacías.');
   if(venueLat!=null&&(!Number.isFinite(venueLat)||!Number.isFinite(venueLng)||venueLat < -90||venueLat >90||venueLng < -180||venueLng>180))fail('Coordenadas del recinto incorrectas.');
   data={name:required(b.name,'el nombre'),clientId:client.id,tariffSchedule,date:startDate,endDate,start,end,venue:required(b.venue,'el recinto'),venueLat,venueLng,radiusMeters:number(b.radiusMeters??500,100,5000),status,coordinatorId:b.coordinatorId==null?(old?.coordinatorId||''):text(b.coordinatorId),required:b.required==null||b.required===''?(old?.required??0):number(b.required,0,10000),notes:b.notes==null?(old?.notes||''):text(b.notes,5000),employeeNotes:b.employeeNotes==null?(old?.employeeNotes||''):text(b.employeeNotes,3000),callTime:b.callTime==null?(old?.callTime||''):(b.callTime?time(b.callTime):''),...svcExtras(b,old)};
 }
 if(kind==='assignments'){
  const service=await record(db,'services',required(b.serviceId,'el servicio')),worker=await record(db,'workers',required(b.workerId,'el trabajador'));
  if(service.settlementStatus==='confirmed'||service.archived||service.status==='cancelled'||!worker.active||worker.archived)fail('Servicio o trabajador inactivo.');
  const all=await rows(db,'assignments');
  // A position (orderLine) carries its own day and hours; use them when the form leaves them empty.
  const lineDefaults=b.orderLineId?await db.get(key('orderLines',text(b.orderLineId)))||{}:{};
  if(!b.date&&lineDefaults.date){b={...b,date:lineDefaults.date,endDate:b.endDate||lineDefaults.endDate||lineDefaults.date,start:b.start||lineDefaults.start,end:b.end||lineDefaults.end};}
  const startDate=date(b.date||service.date);
  {const prev=b.id?await db.get(key('assignments',text(b.id))):null;if(!prev||prev.workerId!==worker.id){
   if(worker.sanction?.active&&(!worker.sanction.until||worker.sanction.until>=startDate))fail('Este trabajador está bloqueado'+(worker.sanction.until?' hasta el '+worker.sanction.until.split('-').reverse().join('/'):'')+' (sanción interna).',409);
   if(Array.isArray(worker.vetoedClients)&&worker.vetoedClients.includes(service.clientId))fail('Este cliente tiene vetado a este trabajador.',409);}}
  if(worker.endDate&&worker.endDate<startDate)fail('El contrato del trabajador finaliza antes del servicio.');if(worker.startDate&&worker.startDate>startDate)fail('El trabajador aún no está dado de alta en esa fecha.');const unavailable=(await rows(db,'availability')).find(a=>a.workerId===worker.id&&a.date>=startDate&&a.date<=(b.endDate||service.endDate)&&a.status==='unavailable');if(unavailable)fail('El trabajador ha indicado que no está disponible el '+unavailable.date+'.',409);
  const endDate=date(b.endDate||service.endDate),start=time(b.start||service.start),end=time(b.end||service.end),from=Date.parse(startDate+'T'+start+':00Z'),to=Date.parse(endDate+'T'+end+':00Z');
  if(to<=from)fail('El horario de fin debe ser posterior al inicio.');
  const pause=number(b.pause,0,24),hours=money((to-from)/3600000-pause);if(hours<=0)fail('La pausa supera la duración del turno.');
  for(const a of all.filter(a=>a.id!==old?.id&&!a.archived&&a.status!=='rejected'&&a.workerId===worker.id)){
   const other=await db.get(key('services',a.serviceId));if(other?.status==='cancelled'||other?.archived)continue;
   if(from<Date.parse(a.endDate+'T'+a.end+':00Z')&&to>Date.parse(a.date+'T'+a.start+':00Z'))fail('Este trabajador ya tiene otro servicio en ese horario.',409);
  }
  const assignedTariff=b.categoryId?await tariffLookup(db,b.categoryId):null;
   if(b.categoryId&&!assignedTariff)fail('Categoría no encontrada.');
   const line=b.orderLineId?await record(db,'orderLines',b.orderLineId):null;
   if(line&&(line.serviceId!==service.id||line.status==='cancelled'))fail('Plaza no válida para este servicio.');
   if(line&&(await rows(db,'assignments')).some(a=>a.id!==old?.id&&a.orderLineId===line.id&&!a.archived&&a.status!=='rejected'))fail('Esta plaza ya tiene un trabajador.',409);
   const role=line?.role||text(b.role)||assignedTariff?.name||worker.specialty;
   const tariffCandidate=await tariffLookup(db,line?.categoryId||'')||assignedTariff;
    if(line&&assignedTariff&&line.categoryId!==assignedTariff.id)fail('La categoría de la asignación debe coincidir con su puesto.',409);
   const venueNorm=service.venue.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const exception=tariffCandidate?.id==='hand-montador'&&STANDARD_EXCEPTIONS.some(e=>e.venueContains&&venueNorm.includes(e.venueContains));
   const minimum=exception?3:(tariffCandidate?.minHours??categoryMinimum(role));
   if(old?.settlementStatus==='confirmed'||service.settlementStatus==='confirmed')fail('Liquidación confirmada: no se pueden cambiar sus importes.',409);
   if((await rows(db,'invoices')).some(i=>i.serviceId===service.id&&i.status!=='draft'&&!i.archived))fail('El servicio tiene una factura emitida. Se necesita una rectificación.',409);
   const actualHours=b.actualHours===''||b.actualHours==null?(old?.actualHours??null):number(b.actualHours,0,744);
   const clientHours=b.clientHours===''||b.clientHours==null?(old?.clientHours??null):number(b.clientHours,0,744);
   const noShow=b.noShow===true||b.noShow==='true',noShowChargeApproved=b.noShowChargeApproved===true||b.noShowChargeApproved==='true';if(noShowChargeApproved&&!noShow)fail('El cargo por ausencia requiere marcar No presentado.');if(noShowChargeApproved&&!text(b.notes))fail('Indica el acuerdo contractual que permite cobrar la cancelación.');
   const tariff=tariffCandidate;
   if(Array.isArray(worker.categories)&&worker.categories.length&&tariff&&!effectiveCategories(worker).some(c=>categoryKey(c)===categoryKey(tariff.name)||categoryKey(c)===categoryKey(tariff.id)))fail(worker.name+' no tiene abierta la categoría '+tariff.name+' en su ficha.',409);
   const extCo=worker.external&&worker.externalCompanyId?await db.get(key('externalCompanies',worker.externalCompanyId)):null;
   const costRate=number(b.costRate===''||b.costRate==null?(extCo?.costRate!=null?extCo.costRate:(tariff?.workerRate??worker.costRate)):b.costRate);
   const chargeRate=number(b.chargeRate===''||b.chargeRate==null?(tariff?.clientRate??costRate*2):b.chargeRate);
   const supplement=number(b.incrementPercent??tariff?.incrementPercent??0,0,500);
   const effectiveCostRate=money(costRate*(1+supplement/100)),effectiveChargeRate=money(chargeRate*(1+supplement/100));
   const workerHours=noShow?0:Math.max(minimum,actualHours??hours),billableHours=noShow&&!noShowChargeApproved?0:Math.max(minimum,clientHours??hours);
   const workerUnits=tariff?.unit==='day'?(noShow?0:1):workerHours,clientUnits=tariff?.unit==='day'?(billableHours>0?1:0):billableHours;
   data={serviceId:service.id,workerId:worker.id,role,team:text(b.team),placeId:line?.placeId||text(b.placeId),date:startDate,endDate,start,end,pause,hours,minimumHours:minimum,actualHours,clientHours,workerHours,billableHours,workerUnits,clientUnits,rateUnit:tariff?.unit||'hour',noShow,noShowChargeApproved,categoryId:tariff?.id||text(b.categoryId),orderLineId:line?.id||'',incrementPercent:supplement,baseCostRate:costRate,baseChargeRate:chargeRate,costRate:effectiveCostRate,chargeRate:effectiveChargeRate,dietCount:b.dietCount!=null&&b.dietCount!==''?number(b.dietCount,0,3):(old?.dietCount??line?.dietCount??(line?.diets?1:0)),...(await dietRatesFor(db,service.tariffSchedule).then(r=>({dietWorkerRate:r.workerRate,dietClientRate:r.clientRate}))),settlementStatus:old?.settlementStatus||'pending',settledAt:old?.settledAt||'',status:old?.status||(worker.external?'confirmed':'pending'),external:!!worker.external,externalCompanyId:worker.externalCompanyId||'',checkIn:old?.checkIn||'',checkOut:old?.checkOut||'',notes:text(b.notes,1500)};
  if(old?.checkIn&&(data.workerId!==old.workerId||data.serviceId!==old.serviceId))fail('No se puede trasladar un fichaje a otra persona o servicio.',409);
 }
 if(kind==='invoices'||kind==='quotes'){
  if(old&&old.status!=='draft')fail('Solo se pueden editar borradores.',409);
  const client=await record(db,'clients',required(b.clientId,'el cliente'));if(client.archived)fail('El cliente está archivado.');
  if(b.serviceId)await record(db,'services',b.serviceId);
  const lines=invoiceLines(b.lines),issuedDate=date(b.date),dueDate=date(b.dueDate||b.date);if(dueDate<issuedDate)fail('El vencimiento no puede ser anterior a la fecha.');
  data={clientId:client.id,serviceId:text(b.serviceId),date:issuedDate,dueDate,notes:text(b.notes,4000),lines,...totals(lines),status:'draft',number:'',paid:0,payments:[]};
 }
 if(kind==='expenses'){
  if(b.serviceId)await record(db,'services',b.serviceId);
  data={name:required(b.name,'el concepto'),supplier:text(b.supplier),date:date(b.date),amount:number(b.amount),vat:number(b.vat,0,100),serviceId:text(b.serviceId),status:b.status==='paid'?'paid':'pending',notes:text(b.notes,2000)};
 }
 if(kind==='workers'&&data.external){if(!data.externalCompanyId)fail('Indica la empresa externa.');const co=await db.get(key('externalCompanies',data.externalCompanyId));if(!co||co.archived)fail('Empresa externa no válida.');}
 if(kind==='workers'&&data.startDate&&data.endDate&&data.endDate<data.startDate)fail('La fecha de fin de contrato es anterior al alta.');
 if(kind==='quotes'&&!old&&!b.preparedBy){data.preparedBy=actor.id;data.preparedByName=actor.name;}
 /* v44 · referencia N/AAAA compartida por presupuestos y servicios; el servicio hereda la de su presupuesto. */
 if((kind==='quotes'||kind==='services')&&!old?.ref){const inherited=kind==='services'&&b.fromQuoteRef?text(b.fromQuoteRef,20):kind==='quotes'&&b.serviceId?((await db.get(key('services',text(b.serviceId))))?.ref||''):'';data.ref=inherited||await nextRef(db,(data.date||b.date||now()).slice(0,4));}
 const id=old?.id||uid(),value={...old,...data,id,revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),updatedAt:now(),updatedBy:actor.id};
 if(kind==='assignments'&&(b.vehicleId!==undefined||old?.vehicle)){await syncAssignmentVehicle(db,actor,value,b.vehicleId!==undefined?String(b.vehicleId||''):old.vehicle);}
 await db.put(key(kind,id),value);await audit(db,actor,old?'update':'create',kind,id,changedFields(old,value));return value;
}
const dmy=d=>String(d).slice(8,10)+'/'+String(d).slice(5,7)+'/'+String(d).slice(0,4);
/* v45 · vehículo del runner: furgo propia (reserva automática a su nombre), externa u ninguno. */
async function syncAssignmentVehicle(db,actor,a,vehicleId){
 const all=await rows(db,'vehicleBookings'),cur=all.find(x=>x.assignmentId===a.id&&!x.archived);
 if(a.archived||!vehicleId||vehicleId==='external'){a.vehicle=a.archived?a.vehicle:(vehicleId||'');if(cur)await db.put(key('vehicleBookings',cur.id),{...cur,archived:true,revision:cur.revision+1,updatedAt:now()});return;}
 const vehicle=await record(db,'vehicles',vehicleId);if(vehicle.archived||vehicle.active===false)fail('Vehículo no disponible.');
 const d=a.date,endDate=a.endDate||a.date,from=Date.parse(d+'T'+a.start+':00Z'),to=Date.parse(endDate+'T'+a.end+':00Z');
 const clash=all.find(x=>!x.archived&&x.id!==cur?.id&&x.vehicleId===vehicle.id&&from<Date.parse(x.endDate+'T'+x.end+':00Z')&&to>Date.parse(x.date+'T'+x.start+':00Z'));
 if(clash)fail(`${vehicle.name} ya está reservada ${dmy(clash.date)} de ${clash.start} a ${clash.end}${clash.driver?' ('+clash.driver+')':''}${clash.serviceName?' para '+clash.serviceName:clash.other?' · '+clash.other:''}.`,409);
 const service=await db.get(key('services',a.serviceId)),worker=await db.get(key('workers',a.workerId));
 const v={...(cur||{}),id:cur?.id&&cur.vehicleId===vehicle.id?cur.id:uid(),vehicleId:vehicle.id,assignmentId:a.id,date:d,endDate,start:a.start,end:a.end,serviceId:a.serviceId,serviceName:service?((service.ref?service.ref+' · ':'')+service.name):'',other:'',driver:worker?.name||'',notes:cur?.notes||'',revision:(cur?.revision||0)+1,createdAt:cur?.createdAt||now(),createdBy:cur?.createdBy||actor.id,updatedAt:now()};
 if(cur&&cur.id!==v.id)await db.put(key('vehicleBookings',cur.id),{...cur,archived:true,revision:cur.revision+1,updatedAt:now()});
 await db.put(key('vehicleBookings',v.id),v);a.vehicle=vehicle.id;
}
async function nextRef(db,year){const y=/^\d{4}$/.test(year)?year:now().slice(0,4),k='office/counter/ref/'+y,n=(Number(await db.get(k))||0)+1;await db.put(k,n);return n+'/'+y;}
async function backfillRefs(db){if(await db.get('office/meta/refsBackfilled'))return;
 const qs=(await rows(db,'quotes')).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt))),ss=(await rows(db,'services')).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
 for(const q of qs)if(!q.ref){q.ref=await nextRef(db,String(q.date||q.createdAt||now()).slice(0,4));await db.put(key('quotes',q.id),q);}
 for(const s of ss)if(!s.ref){const q=qs.find(x=>x.serviceId===s.id||x.id===s.quoteId);s.ref=q?.ref||await nextRef(db,String(s.date||s.createdAt||now()).slice(0,4));await db.put(key('services',s.id),s);}
 await db.put('office/meta/refsBackfilled',now());}
const crewBridge=createCrewBridge({rows,key,record,fail,uid,now,text,money,crewHeadDays,audit,tariffCatalog,datesBetween,needsRating:a=>needsRating(a),lateInfo});
const ON_CALL_PHONE='670 514 308';
const clientArea=createClientArea({chatAttachment,applyClientChange,serviceFromQuote:(db,actor,b)=>serviceCreateCore(db,actor,b),rows,key,record,fail,uid,now,text,money,audit,saveEntity,tariffCatalog,settings,date,time,number,required,revision,onCallPhone:ON_CALL_PHONE});
const READ_ONLY_POST=new Set(['client-geocode','assignment-history','history','activity-by-service','geocode','crew-open']);
/* v68 · Aplica al servicio el cambio de turnos pedido por el cliente (días, horarios y nº de personas).
   Por grupo (día · perfil · tipo de trabajo): ajusta horarios de los puestos existentes, crea los que faltan y
   retira los sobrantes sin asignar. Si sobran puestos con persona asignada no se quita a nadie: queda avisado. */
async function applyClientChange(db,actor,service,rows){
 const lines=(await rows0(db,'orderLines')).filter(l=>l.serviceId===service.id&&!l.archived&&l.status!=='cancelled');
 const asg=(await rows0(db,'assignments')).filter(a=>a.serviceId===service.id&&!a.archived&&a.status!=='rejected');
 const blocks=(await rows0(db,'serviceBlocks')).filter(b=>b.serviceId===service.id&&!b.archived);
 const up=s=>String(s||'').toUpperCase();const hand=c=>/^HAND (A|B|C1|M)$/i.test(c||'');
 /* v80 · también por escenario (team) y ubicación: el cliente puede elegirlos al modificar. */
 const places=(await rows0(db,'servicePlaces')).filter(p=>p.serviceId===service.id&&!p.archived);
 const lp=l=>{const b=blocks.find(x=>x.id===l.blockId);return {team:l.team||b?.team||'',place:places.find(p=>p.id===(l.placeId||b?.placeId))?.name||''};};
 const mainPlace=places.find(p=>p.name===service.venue)?.name||places[0]?.name||'';
 const pk=name=>{const k=catKeyLite(name);return !k||k===catKeyLite(service.venue)||k===catKeyLite(mainPlace)?'#main':k;};
 const gk=(date,cat,team,place)=>[date,hand(cat)||cat==='HAND'?'HAND':cat,catKeyLite(team),pk(place)].join('|');
 const groups=new Map();for(const l of lines){const x=lp(l);const k=gk(l.date,l.categoryId,x.team,x.place);(groups.get(k)||groups.set(k,{old:[],slots:[]}).get(k)).old.push(l);}
 for(const r of rows){const k=gk(r.date,r.categoryId,r.team,r.locationName);const g=groups.get(k)||groups.set(k,{old:[],slots:[]}).get(k);for(let i=0;i<r.quantity;i++)g.slots.push(r);}
 const out={added:0,removed:0,retimed:0,blocked:[]};
 const dates=rows.map(r=>r.date).concat(rows.map(r=>r.endDate||r.date));if(dates.length){const mn=dates.slice().sort()[0],mx=dates.slice().sort().at(-1);if(mn<service.date||mx>service.endDate){service={...service,date:mn<service.date?mn:service.date,endDate:mx>service.endDate?mx:service.endDate,revision:service.revision+1,updatedAt:now()};await db.put(key('services',service.id),service);}}
 for(const g of groups.values()){
  const assignedOf=l=>asg.find(a=>a.orderLineId===l.id);
  g.old.sort((a,b)=>(assignedOf(a)?0:1)-(assignedOf(b)?0:1)||(a.start).localeCompare(b.start));
  g.slots.sort((a,b)=>a.start.localeCompare(b.start));
  const n=Math.min(g.old.length,g.slots.length);
  for(let i=0;i<n;i++){const l=g.old[i],s=g.slots[i];const endDate=s.end<=s.start?new Date(Date.parse(s.date+'T12:00:00Z')+864e5).toISOString().slice(0,10):s.date;
   if(l.start===s.start&&l.end===s.end&&l.date===s.date)continue;
   await db.put(key('orderLines',l.id),{...l,start:s.start,end:s.end,date:s.date,endDate,revision:l.revision+1,updatedAt:now()});
   const a=assignedOf(l);if(a){try{await saveEntity(db,actor,'assignments',{...a,start:s.start,end:s.end,date:s.date,endDate,revision:a.revision});}catch(e){out.blocked.push((a.role||'')+' '+a.date+': '+e.message);}}
   out.retimed++;}
  for(let i=n;i<g.slots.length;i++){const s=g.slots[i],tpl=g.old[0]||lines.find(l=>l.date===s.date)||lines[0];
   const isMain=pk(s.locationName)==='#main';let place=isMain?places.find(p=>p.name===mainPlace):places.find(p=>catKeyLite(p.name)===catKeyLite(s.locationName));
   if(!isMain&&!place){place={id:uid(),serviceId:service.id,name:s.locationName,address:s.locationAddress||'',mapsUrl:'',lat:s.placeLat??null,lng:s.placeLng??null,radiusMeters:500,revision:1,createdAt:now()};await db.put(key('servicePlaces',place.id),place);places.push(place);}
   const team=s.team||'',endD=s.end<=s.start?new Date(Date.parse(s.date+'T12:00:00Z')+864e5).toISOString().slice(0,10):s.date;
   let blk=blocks.find(b=>b.date===s.date&&up(b.serviceType)===up(s.serviceType||tpl?.serviceType)&&catKeyLite(b.team)===catKeyLite(team)&&(b.placeId||'')===(place?.id||''))||null;
   if(!blk&&(team||!isMain)){blk={id:uid(),serviceId:service.id,date:s.date,endDate:endD,start:s.start,end:s.end,serviceType:up(s.serviceType)||tpl?.serviceType||'MONTAJE',team,placeId:place?.id||'',coordinatorId:'',notes:'',revision:1,createdAt:now()};await db.put(key('serviceBlocks',blk.id),blk);blocks.push(blk);}
   if(!blk)blk=blocks.find(b=>b.date===s.date&&up(b.serviceType)===up(s.serviceType)&&!b.team)||blocks.find(b=>b.date===s.date&&!b.team)||null;
   const cat=hand(s.categoryId)||s.categoryId==='HAND'?(tpl&&hand(tpl.categoryId)?tpl.categoryId:'HAND B'):s.categoryId;
   try{const nl=await saveEntity(db,actor,'orderLines',{serviceId:service.id,blockId:blk?.id||'',categoryId:cat,serviceType:up(s.serviceType)||tpl?.serviceType||'MONTAJE',team:team||blk?.team||'',placeId:place?.id||blk?.placeId||'',date:s.date,start:s.start,end:s.end,endDate:s.end<=s.start?new Date(Date.parse(s.date+'T12:00:00Z')+864e5).toISOString().slice(0,10):s.date,pause:tpl?.pause||0,dietCount:tpl?.dietCount||0,notes:'Añadido por el cliente'});if(blk&&nl.blockId!==blk.id)await db.put(key('orderLines',nl.id),{...nl,blockId:blk.id});out.added++;}
   catch(e){out.blocked.push('No se pudo añadir '+s.date+' '+s.start+': '+e.message);}}
  for(let i=n;i<g.old.length;i++){const l=g.old[i];if(assignedOf(l)){out.blocked.push('Sobra 1 puesto con persona asignada · '+l.role+' · '+l.date+' '+l.start+'–'+l.end);continue;}
   await db.put(key('orderLines',l.id),{...l,archived:true,revision:l.revision+1,updatedAt:now()});out.removed++;}
 }
 const sv=await db.get(key('services',service.id));await db.put(key('services',service.id),{...sv,clientChangedAt:now(),clientChangeUnseen:true});
 return out;
}
const rows0=(db,kind)=>rows(db,kind);
const catKeyLite=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
/* v61 · creación de servicio (también desde la aceptación del cliente en su área) */
async function serviceCreateCore(db,actor,b){
      const info=b.service||{},quoteId=text(b.quoteId),quote=quoteId?await record(db,'quotes',quoteId):null;
      if(quote){
        if(quote.archived||!['draft','issued','accepted'].includes(quote.status))fail('Este presupuesto está rechazado o anulado.',409);
        if(quote.serviceId&&(await db.get(key('services',quote.serviceId)))?.archived!==true&&await db.get(key('services',quote.serviceId)))fail('Este presupuesto ya tiene un servicio.',409);
        if(info.clientId&&info.clientId!==quote.clientId)fail('El cliente no coincide con el presupuesto.');
      }
      let items=Array.isArray(b.positions)?b.positions:[];
      const fromQuote=!!(quote?.staffPlan?.length&&items.length===0);
      if(fromQuote)items=quote.staffPlan.flatMap(x=>Array.from({length:x.quantity},()=>({...x})));
      if(items.length>300)fail('Máximo 300 puestos por servicio. Divide la planificación en varios servicios.');
      const allDates=items.flatMap(x=>[x.date,x.endDate||x.date]).filter(Boolean).map(date).sort();
      const startDate=info.date||allDates[0],endDate=info.endDate&&info.endDate>=(allDates.at(-1)||'')?info.endDate:allDates.at(-1)||info.endDate;
      const firstStart=items.filter(x=>x.date===startDate).map(x=>x.start).filter(Boolean).sort()[0];
      const lastEnd=items.filter(x=>(x.endDate||x.date)===endDate).map(x=>x.end).filter(Boolean).sort().at(-1);
      const service=await saveEntity(db,actor,'services',{
        fromQuoteRef:quote?.ref||'',name:info.name||quote?.serviceName,clientId:quote?.clientId||info.clientId,tariffSchedule:quote?.schedule||info.tariffSchedule||'Tarifa estándar 2026',
        clientCatering:info.clientCatering,hasPause:info.hasPause,uniform:info.uniform,epi:info.epi,
        venueContactName:info.venueContactName||'',venueContactPhone:info.venueContactPhone||'',
        venue:info.venue||quote?.serviceVenue||items[0]?.locationName||'Ubicación por asignar',
        venueLat:info.venueLat!==''&&info.venueLat!=null?info.venueLat:(quote?.serviceVenueLat??null),venueLng:info.venueLng!==''&&info.venueLng!=null?info.venueLng:(quote?.serviceVenueLng??null),
        date:startDate,start:info.start||firstStart||'08:00',
        endDate:endDate||startDate,end:info.end||lastEnd||'23:59',
        coordinatorId:info.coordinatorId||'',required:items.length,status:'planned',notes:info.notes||''
      });
      const allPlaceNames=[...(Array.isArray(b.places)?b.places:[])];
      for(const item of items)if(item.locationName&&!allPlaceNames.some(p=>p.name===item.locationName&&p.address===item.locationAddress))
        allPlaceNames.push({name:item.locationName,address:item.locationAddress,mapsUrl:item.placeMapsUrl,lat:item.placeLat,lng:item.placeLng});
      const createdPlaces=[],placeMap=new Map();
      for(const place of allPlaceNames){
        const name=required(place.name,'el nombre de ubicación'),lat=place.lat===''||place.lat==null?null:number(place.lat,-90,90),lng=place.lng===''||place.lng==null?null:number(place.lng,-180,180);
        if((lat==null)!==(lng==null))fail('Coordenadas incompletas de '+name);
        const mapsUrl=text(place.mapsUrl,700);if(mapsUrl){let url;try{url=new URL(mapsUrl)}catch{fail('Enlace de Google Maps inválido.');}if(url.protocol!=='https:'||!['www.google.com','google.com','maps.google.com','maps.app.goo.gl','www.google.es','google.es','www.google.co.uk','google.co.uk','www.google.fr','google.fr'].includes(url.hostname))fail('Enlace de Maps no permitido.');}
        const recordPlace={id:uid(),serviceId:service.id,name,address:text(place.address,500),mapsUrl,lat,lng,radiusMeters:number(place.radiusMeters??500,100,5000),revision:1,createdAt:now()};
        await db.put(key('servicePlaces',recordPlace.id),recordPlace);createdPlaces.push(recordPlace);
        placeMap.set(name+'|'+(place.address||''),recordPlace.id);
      }
      const dates=[...new Set(items.flatMap(x=>[x.date,x.endDate||x.date]).concat([service.date,service.endDate]).filter(Boolean))].sort();
      const days=[];
      for(const d of dates){
        const value={id:uid(),serviceId:service.id,date:date(d),name:'Jornada',notes:'',revision:1};
        await db.put(key('serviceDays',value.id),value);days.push(value);
      }
      const positions=[],assigned=[],createdBlocks=[],blockIds=new Map();
      for(const item of items){
        const placeId=item.placeId||(item.locationName?placeMap.get(item.locationName+'|'+(item.locationAddress||''))||'':'');
        if(placeId&&!createdPlaces.some(p=>p.id===placeId))fail('La ubicación del puesto no pertenece al servicio.');
        const d=item.date||service.date,last=item.endDate||d,start=item.start||service.start,end=item.end||service.end;
        const serviceType=text(item.serviceType)||'Servicio',team=text(item.team),coordinatorId=text(item.coordinatorId);
        if(coordinatorId){const u=await record(db,'users',coordinatorId);if(!u.active||u.role!=='worker'||!u.workerId)fail('El coordinador debe tener una ficha de trabajador.',403);}
        const blockKey=JSON.stringify([d,last,start,end,serviceType,team,placeId,coordinatorId]);
        if(!blockIds.has(blockKey)){
          const value={id:uid(),serviceId:service.id,date:d,endDate:last,start,end,serviceType,team,placeId,coordinatorId,notes:text(item.notes,1000),revision:1,createdAt:now()};
          await db.put(key('serviceBlocks',value.id),value);createdBlocks.push(value);blockIds.set(blockKey,value.id);
        }
        const slot=await saveEntity(db,actor,'orderLines',{
          serviceId:service.id,categoryId:item.categoryId,serviceType:item.serviceType||'Servicio',
          team:item.team||'',placeId,coordinatorId:item.coordinatorId||'',
          date:item.date||service.date,start:item.start||service.start,
          endDate:item.endDate||item.date||service.endDate,end:item.end||service.end,
          pause:item.pause??0,diets:item.diets===true||item.diets==='true'||Number(item.dietCount||0)>0,dietCount:Number(item.dietCount||0),notes:item.notes||''
        });
        const linked={...slot,blockId:blockIds.get(blockKey)};await db.put(key('orderLines',linked.id),linked);positions.push(linked);
        if(item.workerId){
          const assignment=await saveEntity(db,actor,'assignments',{
            serviceId:service.id,orderLineId:slot.id,categoryId:slot.categoryId,
            workerId:item.workerId,role:slot.role,team:slot.team,
            date:slot.date,start:slot.start,endDate:slot.endDate,end:slot.end,pause:slot.pause,
            costRate:item.costRate??'',chargeRate:item.chargeRate??''
          });
          assigned.push(assignment);
        }
      }
      if(quote){
        await db.put(key('quotes',quote.id),{...quote,status:'accepted',serviceId:service.id,revision:quote.revision+1,updatedAt:now()});
        await audit(db,actor,'quote-to-service','quotes',quote.id);
      }
      return {record:service,positions,assigned,places:createdPlaces,days,blocks:createdBlocks,fromQuote};
}
async function confirmSettlement(db,actor,s){
     const aa=(await rows(db,'assignments')).filter(a=>a.serviceId===s.id&&!a.archived);
     if(!aa.length)fail('No hay personal para liquidar.');
     for(const a of aa)if(a.checkIn&&!a.checkOut&&!a.noShow){let d=a.endDate||a.date;if(d===a.date&&a.end<=a.start)d=new Date(Date.parse(a.date+'T12:00:00Z')+864e5).toISOString().slice(0,10);let out=madridISO(d,a.end);if(out<a.checkIn)out=a.checkIn;a.checkOut=out;a.autoCheckOut=true;}
     /* v105 · puestos que siguen como RESERVA al liquidar: HAND A y 3 horas (trabajador y cliente). */
     {const lines=new Map((await rows(db,'orderLines')).filter(l=>l.serviceId===s.id).map(l=>[l.id,l]));
      for(const a of aa){const ln=lines.get(a.orderLineId);if(!ln?.reserve||a.noShow)continue;const u=a.rateUnit==='day'?1:3;Object.assign(a,{reserveApplied:true,hours:3,actualHours:3,workerHours:3,workerUnits:u,clientHours:3,billableHours:3,clientUnits:u});}}
     const plus=await coordPlusIds(db);for(const a of aa)a.coordPlusRate=plus.has(a.id)?COORD_PLUS:0;
     const stamp=now(),cost=money(aa.reduce((n,a)=>n+(a.workerUnits??a.workerHours??a.hours)*a.costRate+dietPay(a)+coordPay(a)+regPay(a),0)),revenue=money(aa.reduce((n,a)=>n+(a.clientUnits??a.billableHours??a.hours)*a.chargeRate+dietCharge(a),0));
     for(const a of aa)await db.put(key('assignments',a.id),{...a,settlementStatus:'confirmed',settledAt:stamp,revision:a.revision+1,updatedAt:stamp});
     await db.put(key('services',s.id),{...s,status:'completed',settlementStatus:'confirmed',settledAt:stamp,settlementCost:cost,settlementRevenue:revenue,...(s.closedBy?{}:{closedBy:actor.id,closedByName:actor.name}),revision:s.revision+1,updatedAt:stamp});
     await audit(db,actor,'settlement-confirm','services',s.id);return {cost,revenue,margin:money(revenue-cost)};
}
/* v216 · resolver una baja (botones de la oficina o NOVA IA) */
async function resolveStaffAlert(db,actor,al,status_,note_){
    if(!['removed','declined','justified','unjustified','replaced'].includes(status_))fail('Estado no válido.');
    const stamp=now(),a=await db.get(key('assignments',al.assignmentId));
    if(status_==='declined'&&al.status!=='open')fail('Esta baja ya se ha aceptado.',409);
    let removed=!!al.removed||al.status==='replaced';
    if(a&&status_!=='declined'&&!removed&&a.status!=='rejected'&&!a.archived){
     if(a.checkIn)fail('El trabajador ya ha fichado en este turno.',409);
     const value={...a,status:'rejected',withdrawRequested:false,withdrawn:true,withdrawnAt:stamp,revision:a.revision+1,updatedAt:stamp};
     await db.put(key('assignments',a.id),value);if(a.vehicle)await syncAssignmentVehicle(db,actor,{...value,archived:true},'');
    }
    if(status_!=='declined')removed=true;
    const status=status_==='removed'?(al.status==='open'?'removed':al.status):status_;
    const value={...al,status,removed,resolvedBy:actor.name,resolvedAt:stamp,note:text(note_,500)};await db.put(key('staffAlerts',al.id),value);
    const cur=await db.get(key('assignments',al.assignmentId));
    if(cur){const patch=status_==='declined'?{withdrawRequested:false,withdrawDeclined:true}:{withdrawUnjustified:status==='unjustified'};await db.put(key('assignments',cur.id),{...cur,...patch,revision:cur.revision+1,updatedAt:stamp});}
    if(al.status==='open'&&(status_==='declined'||removed)){
     const wu=(await rows(db,'users')).find(u=>u.workerId===al.workerId&&u.active),s=await db.get(key('services',al.serviceId));
     if(wu){const id=uid();await db.put(key('messages',id),{id,senderId:actor.id,recipientId:wu.id,content:(status_==='declined'?'❌ No se ha aceptado tu solicitud de baja de ':'✅ Baja aceptada: ya no estás en ')+(s?.name||'el servicio')+' el '+dmy(al.date)+' ('+al.start+'–'+al.end+').'+(status_==='declined'?' Sigues asignado al turno; si no puedes venir, llama a guardia: '+ON_CALL_PHONE+'.':'')+(note_&&status_==='declined'?'\n'+String(note_).replace(/^✨ NOVA IA: /,'Motivo: '):''),createdAt:stamp});}
    }
    if(note_&&['justified','unjustified'].includes(status_)&&al.status!==status_){const wu=(await rows(db,'users')).find(u=>u.workerId===al.workerId&&u.active),s=await db.get(key('services',al.serviceId));if(wu){const id=uid();await db.put(key('messages',id),{id,senderId:actor.id,recipientId:wu.id,content:(status_==='justified'?'✅ Tu baja de ':'⚠️ Tu baja de ')+(s?.name||'el servicio')+' el '+dmy(al.date)+(status_==='justified'?' queda JUSTIFICADA.':' queda como NO JUSTIFICADA (cuenta como no presentado).')+'\n'+String(note_).replace(/^✨ NOVA IA: /,'Motivo: '),createdAt:stamp});}}
    await audit(db,actor,'staff-alert-'+status_,'workers',al.workerId,String(al.reason||'').slice(0,120));return {record:value};
}
/* v225 · presupuesto a partir de bloques de personal (lo usan la oficina y el borrador automático de las peticiones) */
async function quotePlanSave(db,actor,input){
 if(!input.requestId&&input.id){const q0=await db.get(key('quotes',text(input.id)));if(q0?.requestDraftFor)input={...input,requestId:q0.requestDraftFor};}
      managerOnly(actor);
      const old=input.id?await record(db,'quotes',input.id):null;
      if(old&&old.status!=='draft')fail('Solo puedes modificar presupuestos en borrador.',409);
      const plan=Array.isArray(input.staffPlan)?input.staffPlan:[];
      if(plan.length<1||plan.length>100)fail('Incluye entre 1 y 100 bloques de personal.');
      const client=await record(db,'clients',required(input.clientId,'el cliente'));
      if(!client.active||client.archived)fail('Cliente inactivo.');
      const rates=await tariffCatalog(db),lines=[],validated=[],config=await settings(db);
      const chosenSchedule=text(input.schedule)||'Tarifa estándar 2026';
      for(const raw of plan){
        const tariff=rates.find(x=>x.id===text(raw.categoryId));
        if(!tariff||!tariff.active)fail('Categoría no disponible.');
        if((tariff.schedule||'Tarifa estándar 2026')!==chosenSchedule)fail('La categoría no pertenece a la tarifa seleccionada.');
        if(tariff.clientRate==null)fail('Configura el precio cliente de '+tariff.name+' antes de presupuestar.');
        const qty=number(raw.quantity??1,1,100);if(!Number.isInteger(qty))fail('Número de personas no válido.');
        /* v113 · un turno termina el mismo día salvo que la hora de fin sea anterior o igual a la de inicio (pasa la medianoche):
           antes una fecha de fin equivocada convertía 10:00–15:00 en 29 h. */
        const d=date(raw.date),from=time(raw.start),to=time(raw.end),last=to<=from?new Date(Date.parse(d+'T12:00:00Z')+864e5).toISOString().slice(0,10):d;
        const span=(Date.parse(last+'T'+to+':00Z')-Date.parse(d+'T'+from+':00Z'))/3600000;
        const pause=number(raw.pause??0,0,24);if(span<=pause||span>48)fail('Horario del bloque incorrecto.');
        const billable=tariff.unit==='day'?1:Math.max(span-pause,tariff.minHours);
        const unitPrice=money(tariff.clientRate*(1+(tariff.incrementPercent||0)/100));
        const locationName=text(raw.locationName,150);
        if(raw.coordinatorId){const u=await record(db,'users',raw.coordinatorId);if(!u.active||u.role!=='worker'||!u.workerId)fail('El coordinador del bloque debe ser trabajador, no gestor de oficina.',403);}
        const detail={quantity:qty,categoryId:tariff.id,role:tariff.name,serviceType:text(raw.serviceType,100)||'Servicio',team:text(raw.team,100),
          date:d,endDate:last,start:from,end:to,pause,locationName,locationAddress:text(raw.locationAddress,400),
          placeMapsUrl:text(raw.placeMapsUrl,700),placeLat:Number.isFinite(Number(raw.placeLat))&&raw.placeLat!==''&&raw.placeLat!=null&&Number.isFinite(Number(raw.placeLng))&&raw.placeLng!==''&&raw.placeLng!=null?Number(raw.placeLat):null,placeLng:Number.isFinite(Number(raw.placeLat))&&raw.placeLat!==''&&raw.placeLat!=null&&Number.isFinite(Number(raw.placeLng))&&raw.placeLng!==''&&raw.placeLng!=null?Number(raw.placeLng):null,coordinatorId:text(raw.coordinatorId),unitPrice,billable};
        detail.dietCount=number(raw.dietCount??0,0,3);if(!Number.isInteger(detail.dietCount))fail('Número de dietas no válido.');
        detail.vehicleExtra=money(number(raw.vehicleExtra||0,0,10000));detail.needsVehicle=raw.needsVehicle===true||raw.needsVehicle==='true'||detail.vehicleExtra>0;detail.clientAsk=text(raw.clientAsk,120);
        detail._billable=billable;detail._unitPrice=unitPrice;detail._day=tariff.unit==='day';
        validated.push(detail);
      }
      /* v108 · una línea por bloque y categoría (cantidad = personas, precio = por persona con sus horas),
         ordenadas por día y horario y, dentro, Crew Head → Forklifter → Hand C1 → B → M → A. */
      validated.sort((x,y)=>(x.date+x.start+x.end).localeCompare(y.date+y.start+y.end)||catOrder(x.role)-catOrder(y.role));
      for(const x of validated){
        const desc=x.serviceType+' · '+x.role+' · '+dmy(x.date)+' '+x.start+'–'+x.end+(x.locationName?' · '+x.locationName:'')+' · '+(x._day?'jornada':String(x._billable).replace('.',',')+' h por persona')+(x.dietCount?' · con dieta':'');
        lines.push({description:desc,quantity:x.quantity,price:money(x._day?x._unitPrice:x._billable*x._unitPrice),vat:config.vat});
        delete x._billable;delete x._unitPrice;delete x._day;
      }
      {const dr=await dietRatesFor(db,chosenSchedule);for(const x of validated)if(x.vehicleExtra)lines.push({description:'Vehículo de empresa · '+x.role.replace(/ sin veh[ií]culo/i,'')+' · '+dmy(x.date)+' '+x.start+'–'+x.end+' · '+x.quantity+' trabajador'+(x.quantity>1?'es':''),unit:'day',quantity:x.quantity,price:x.vehicleExtra,vat:config.vat});
       for(const x of validated)if(x.dietCount)lines.push({description:'Dietas · '+x.serviceType+' · '+x.role+' · '+dmy(x.date)+' '+x.start+'–'+x.end+' · '+x.quantity+' trabajador'+(x.quantity>1?'es':'')+(x.dietCount>1?' × '+x.dietCount:''),unit:'diet',quantity:x.quantity*x.dietCount,price:dr.clientRate,vat:config.vat});}
      const dates=validated.flatMap(x=>[x.date,x.endDate]).sort();
      const quoteData={id:old?.id,revision:old?.revision,clientId:client.id,date:input.date||now().slice(0,10),
        dueDate:input.dueDate||input.date||now().slice(0,10),notes:input.notes||'',lines};
      const saved=await saveEntity(db,actor,'quotes',quoteData);
      const full={...saved,contactName:text(input.contactName,120),contactPhone:text(input.contactPhone,40),staffPlan:validated,schedule:chosenSchedule,serviceName:text(input.serviceName,200),serviceVenue:text(input.serviceVenue,200),serviceVenueLat:Number.isFinite(Number(input.serviceVenueLat))&&input.serviceVenueLat!==''?Number(input.serviceVenueLat):null,serviceVenueLng:Number.isFinite(Number(input.serviceVenueLng))&&input.serviceVenueLng!==''?Number(input.serviceVenueLng):null,planStartDate:dates[0],planEndDate:dates[dates.length-1]};
      /* v225 · si la oficina hace su propio presupuesto para una petición, el borrador automático se archiva */
      if(input.requestId){const rq0=await db.get(key('clientRequests',text(input.requestId)));if(rq0?.autoQuoteId&&rq0.autoQuoteId!==full.id){const aq=await db.get(key('quotes',rq0.autoQuoteId));if(aq&&aq.status==='draft'&&!aq.archived)await db.put(key('quotes',aq.id),{...aq,archived:true,updatedAt:now()});}if(full.autoDraft)full.autoValidatedAt=now();}
      if(input.requestId){const rq=await db.get(key('clientRequests',text(input.requestId)));if(rq&&rq.clientId===full.clientId){full.requestId=rq.id;await db.put(key('clientRequests',rq.id),{...rq,status:'quoted',quoteId:full.id,handledBy:actor.name,handledAt:now(),revision:rq.revision+1,updatedAt:now()});}}
      await db.put(key('quotes',full.id),full);
      await audit(db,actor,'quote-plan-save','quotes',full.id);return {record:full};
    
}
/* v225 · factura (borrador) desde las líneas realizadas de un servicio */
async function invoiceFromService(db,actor,b){
    managerOnly(actor);const service=await record(db,'services',b.serviceId);if(service.archived||service.status==='cancelled')fail('Servicio inactivo.');
    const day=b.date?date(b.date):'';
    const existing=(await rows(db,'invoices')).filter(i=>i.serviceId===service.id&&!i.archived);
    if(existing.some(i=>!Array.isArray(i.assignmentIds)))fail('Este servicio ya tiene una factura completa o borrador.',409);
    const invoiced=new Set(existing.flatMap(i=>i.assignmentIds));
    const assignments=(await rows(db,'assignments')).filter(a=>a.serviceId===service.id&&!a.archived&&!invoiced.has(a.id)&&(!day||a.date===day)&&(a.clientUnits??a.billableHours??a.hours)>0&&(a.status!=='rejected'||a.noShowChargeApproved));
    if(!assignments.length)fail(day?'No queda personal pendiente de facturar ese día.':'Todo el personal de este servicio ya está facturado.',409);
    const config=await settings(db),workers=await rows(db,'workers'),dmy=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
    const pauseTxt=a=>{const ap=String(a.actualPause||'');if(/^\d{1,2}:\d{2}$/.test(ap)){const m=Number(ap.split(':')[0])*60+Number(ap.split(':')[1]);return m?'Pausa '+(m>=60?Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' min':''):m+' min'):'Sin pausa';}const h=Number(a.pause||0);return h>0?'Pausa '+(h>=1?(Math.floor(h)+' h'+(Math.round((h%1)*60)?' '+Math.round((h%1)*60)+' min':'')):Math.round(h*60)+' min'):'Sin pausa';};
    /* v125 · cada día se factura a la sociedad que eligió el cliente (servicio → día): una factura por sociedad. */
    const cli=await record(db,'clients',service.clientId);let billing=service.billing||null;
    if(!billing){const q=(await rows(db,'quotes')).find(x=>x.serviceId===service.id&&x.requestId);const rq=q?await db.get(key('clientRequests',q.requestId)):null;billing=rq?.billing||null;}
    const ents=new Map((cli.billingEntities||[]).map(e=>[e.id,e]));const entOf=a=>{const id=String((billing?.days||{})[a.date]??billing?.default??'');return ents.has(id)?id:'';};
    const groups=new Map();for(const a of assignments){const k=entOf(a);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(a);}
    const today=now().slice(0,10),due=new Date(Date.parse(today+'T12:00:00Z')+(await clientTerm(db,service.clientId,config))*86400000).toISOString().slice(0,10);
    const made=[];
    for(const [entId,group] of groups){
    const lines=[];
    for(const a of group.sort((x,y)=>(x.date+x.start).localeCompare(y.date+y.start))){
     const cs=Array.isArray(a.clientSchedule)&&a.clientSchedule.length?a.clientSchedule:null,segTxt=cs?cs.map(x=>x.start+'–'+x.end+(x.pause?' (pausa '+x.pause+' min)':'')).join(' + '):'';
     lines.push({description:cs?`${service.name} · ${dmy(a.date)} · ${a.role} · ${segTxt}${a.noShow?' · Cancelación pactada (no presentado)':''}`:`${service.name} · ${dmy(a.date)} · ${a.role} · ${a.start}–${a.end} · ${pauseTxt(a)==='Sin pausa'?'Sin pausa':pauseTxt(a)+' (no facturada)'}${a.noShow?' · Cancelación pactada (no presentado)':''}`,quantity:a.clientUnits??a.billableHours??a.hours,price:a.chargeRate,vat:config.vat,...(a.rateUnit==='day'?{unit:'day'}:{})});
     if(dietCharge(a)>0)lines.push({description:`Dietas · ${dmy(a.date)} ${a.start}–${a.end}`,unit:'diet',quantity:dietClientCount(a),price:Number(a.dietClientRate??DIET_DEFAULT.clientRate),vat:config.vat,sub:true});
    }
    const ent=entId?ents.get(entId):null,multi=groups.size>1;
    const saved=await saveEntity(db,actor,'invoices',{clientId:service.clientId,serviceId:service.id,date:today,dueDate:due,lines,notes:[day?'Cierre parcial del servicio · jornada del '+dmy(day):(existing.length?'Resto del servicio pendiente de facturar':''),multi?'Facturación a '+(ent?ent.legalName:(cli.legalName||cli.name))+' · días '+[...new Set(group.map(a=>dmy(a.date)))].join(', '):''].filter(Boolean).join(' · ')});
    const value={...saved,scope:day?'day':'service',serviceDate:day,assignmentIds:group.map(a=>a.id),...(ent?{billingEntityId:ent.id,customer:{...cli,...ent,id:cli.id,billingEntityId:ent.id}}:{})};
    await db.put(key('invoices',value.id),value);made.push(value);
    }
    return {record:made[0],records:made};
   
}
/* v211 · horas de trabajo de un turno (sin pausa) y tope de 12 h */
const SHIFT_MAX_H=12,DIET_MIN_H=7;
function workHours(start,end,pause){const m=t=>Number(String(t).slice(0,2))*60+Number(String(t).slice(3,5));const a=m(start),z=m(end);return ((z<=a?z+1440:z)-a)/60-Number(pause||0);}
export function checkShift(start,end,pause){const h=workHours(start,end,pause);/* v213 · más de 12 h se permite: la oficina lo confirma con un aviso al crear */if(h<=0)fail('La pausa no puede ser igual o mayor que el turno.');return h;}
export function createOfficeApi(storage,env={},ctx=null){
 globalThis.__novaEnv=env;
 /* v87 · avisos push: se envían después de guardar, sin bloquear la respuesta cuando es posible. */
 const sendPush=async(actor,events)=>{try{if(events.some(e=>(e.kind==='offers'&&!e.prev)||(e.kind==='assignments'&&e.next?.status==='pending'))&&storage.setAlarm){try{const cur=await storage.getAlarm?.();if(!cur||cur>Date.now()+URGENT_EVERY)await storage.setAlarm(Date.now()+URGENT_EVERY);}catch{}}const notes=await notesFrom(storage,actor,events);if(!notes.length)return;const job=deliver(storage,env,notes,env.__pushFetch||globalThis.fetch);await Promise.race([job,new Promise(r=>setTimeout(r,5000))]);}catch(e){console.error('NOVA push failed',e?.name);}};
 /* v104 · PRUEBAS, una sola vez (no es una regla): disponibilidad total para todos los trabajadores que existen hoy.
    Semanal de lunes a domingo 00:00–24:00 y los días ya marcados desde hoy pasan a disponibles todo el día.
    Copia de lo anterior en office/system/oneoff/avail-total-backup por si hay que deshacerlo. Los trabajadores nuevos no se tocan. */
 let officeCatsDone=false;
 /* v116 · una vez: las fichas de trabajador ya enlazadas a usuarios de oficina pasan a solo CREW HEAD / Coordinador de personal. */
 async function oneOffOfficeCats(){
  if(officeCatsDone||globalThis.NOVA_SKIP_ONEOFF)return;officeCatsDone=true;const F='office/system/oneoff/office-cats-v116';if(await storage.get(F))return;
  await storage.transaction(async db=>{if(await db.get(F))return;const cats=await officeWorkerCategories(db);let n=0;
   for(const u of await rows(db,'users')){if(u.role!=='manager'||!u.workerId)continue;const w=await db.get(key('workers',u.workerId));if(!w||w.officeCatsApplied)continue;await db.put(key('workers',w.id),{...w,categories:cats,defaultCatsApplied:true,officeCatsApplied:true,revision:(w.revision||0)+1,updatedAt:now()});n++;}
   await db.put(F,{at:now(),workers:n});});
 }
 let upperDone=false;
 /* v139 · una vez: nombres de trabajadores (y de sus usuarios) en MAYÚSCULAS. */
 async function oneOffUpperNames(){
  if(upperDone||globalThis.NOVA_SKIP_ONEOFF)return;upperDone=true;const F='office/system/oneoff/upper-names-v139';if(await storage.get(F))return;
  await storage.transaction(async db=>{if(await db.get(F))return;let n=0;
   for(const w of await rows(db,'workers')){const up=upperName(w.name);if(w.name&&up!==w.name){await db.put(key('workers',w.id),{...w,name:up,revision:(w.revision||0)+1,updatedAt:now()});n++;}}
   for(const u of await rows(db,'users')){if(!u.workerId)continue;const up=upperName(u.name);if(u.name&&up!==u.name){await db.put(key('users',u.id),{...u,name:up});n++;}}
   await db.put(F,{at:now(),changed:n});});
 }
 let oneOffDone=false;
 async function oneOffAvailability(){
  if(oneOffDone||globalThis.NOVA_SKIP_ONEOFF)return;oneOffDone=true;const F='office/system/oneoff/avail-total-20261129';if(await storage.get(F))return;
  await storage.transaction(async db=>{
   if(await db.get(F))return;
   const today=MADRID_DAY.format(new Date()),all=Array.from({length:24},(_,i)=>i),full={available:true,start:'00:00',end:'24:00',slots:all,morning:true,afternoon:true,night:true};
   const backup={weekly:{},days:{}};let workers=0,days=0;
   for(const w of await rows(db,'workers')){if(w.archived||w.external)continue;backup.weekly[w.id]=await db.get(key('weeklyAvailability',w.id))||null;
    await db.put(key('weeklyAvailability',w.id),{workerId:w.id,days:Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d=>[d,{...full}])),updatedAt:now(),updatedBy:'pruebas'});workers++;}
   for(const a of await rows(db,'availability')){if(!a.date||a.date<today)continue;backup.days[a.id]=a;await db.put(key('availability',a.id),{...a,status:'available',start:'00:00',end:'24:00',slots:all,revision:(a.revision||0)+1,updatedAt:now()});days++;}
   await db.put('office/system/oneoff/avail-total-backup',backup);await db.put(F,{at:now(),workers,days});
  });
 }
 /* v202 · lanza el análisis de IA de incidencias justo después de responder (alarma del objeto en 1,5 s) */
 /* v216 · NOVA IA revisa las bajas: decide, pide justificante o consulta a la oficina */
 async function runWithdrawAi(){const F=env.__pushFetch||globalThis.fetch;const users=await rows(storage,'users'),mgrs=users.filter(u=>u.role==='manager'&&u.active);if(!mgrs.length||!aiProvider(env))return {left:0};
  const bot={...mgrs[0],name:'NOVA IA'},notes=[],wUser=wid=>users.find(u=>u.workerId===wid&&u.active),svc=async id=>(await storage.get(key('services',id)))?.name||'el servicio';
  const r=await aiWithdrawals(storage,env,F,{
   resolve:async(id,status,note)=>{const al=await storage.get(key('staffAlerts',id));if(!al)return;try{await resolveStaffAlert(storage,bot,al,status,note);}catch(e){console.error('NOVA IA bajas resolver',e?.message);return;}
    const wu=wUser(al.workerId);if(wu&&status!=='removed')notes.push({userIds:[wu.id],title:status==='declined'?'❌ Baja no aceptada':status==='justified'?'✅ Baja justificada':'⚠️ Baja no justificada',body:(await svc(al.serviceId))+' · '+dmy(al.date)+'. '+String(note||'').replace(/^✨ NOVA IA: /,''),url:'/empleado#go=messages:',tag:'wd-'+al.id});
    else if(wu&&al.status==='open')notes.push({userIds:[wu.id],title:'✅ Baja aceptada',body:'Ya no estás en '+(await svc(al.serviceId))+' el '+dmy(al.date)+'.',url:'/empleado#go=messages:',tag:'wd-'+al.id});},
   askProof:async(al,msg)=>{const wu=wUser(al.workerId);if(!wu)return;const id=uid();await storage.put(key('messages',id),{id,senderId:bot.id,recipientId:wu.id,content:'📎 Justificante para tu baja de '+(await svc(al.serviceId))+' el '+dmy(al.date)+': '+msg+'\nAdjúntalo desde el aviso de Inicio en la app.',createdAt:now()});
    notes.push({userIds:[wu.id],title:'📎 Adjunta el justificante de tu baja',body:msg,url:'/empleado#go=wdproof:'+al.id,tag:'wdp-'+al.id,urgent:true});},
   askOffice:async(al,duda)=>{const w=await storage.get(key('workers',al.workerId));notes.push({userIds:mgrs.map(u=>u.id),title:'✨ NOVA IA tiene dudas con una baja',body:(w?.name||'Trabajador')+' · '+(await svc(al.serviceId))+' '+dmy(al.date)+': '+duda,url:'/',tag:'wdq-'+al.id,urgent:true});}
  });
  if(notes.length){try{await deliver(storage,env,notes,F);}catch{}}
  if(r.done){try{await storage.put('office/meta/rev',Number(await storage.get('office/meta/rev')||0)+1);}catch{}}
  return r;}
 async function kickAi(delay=1500){if(!storage.setAlarm)return;try{const cur=await storage.getAlarm?.();if(!cur||cur>Date.now()+delay)await storage.setAlarm(Date.now()+delay);}catch{}}
 /* v218 · análisis al momento: las incidencias (coordinación, Crew Control, trabajadores) y bajas se analizan nada más guardarse; la alarma queda de reserva */
 /* v225 · Borradores automáticos: cuando llega una petición de cliente, NOVA prepara el presupuesto; cuando un servicio queda realizado, prepara la factura.
    La oficina solo revisa y valida (envía el presupuesto o emite la factura). */
 let draftRunning=null;
 async function autoDrafts(){
  const users=await rows(storage,'users'),mgrs=users.filter(u=>u.role==='manager'&&u.active!==false&&!u.archived);if(!mgrs.length)return {done:0};
  const bot={...mgrs[0],name:'NOVA (automático)'},notes=[];let done=0;
  const catalog=await tariffCatalog(storage);
  for(const rq of (await rows(storage,'clientRequests')).filter(r=>r.type==='quote'&&r.status==='pending'&&!r.quoteId&&!r.autoQuoteId&&!r.autoQuoteError&&!r.archived&&Array.isArray(r.lines)&&r.lines.length).slice(0,5)){
   try{
    const client=await storage.get(key('clients',rq.clientId));if(!client||client.archived)continue;
    const schedule=client.tariffSchedule||'Tarifa estándar 2026',cat=catalog.filter(t=>t.active!==false&&(t.schedule||'Tarifa estándar 2026')===schedule);
    const handB=cat.find(t=>/^HAND B$/i.test(String(t.name).trim()))||cat.find(t=>/^HAND\\b/i.test(String(t.name)));const review=[];
    const plan=rq.lines.map(l=>{let categoryId=l.categoryId;if(categoryId==='HAND'||!cat.some(t=>t.id===categoryId)){if(categoryId==='HAND'&&handB){categoryId=handB.id;review.push('«HAND» puesto como '+handB.name);}else review.push('revisar categoría de '+(l.role||'un perfil'));}
     const w=workHours(l.start,l.end,l.pause||0);return {quantity:l.quantity||1,categoryId,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,pause:l.pause||0,serviceType:String(l.serviceType||'SERVICIO').toUpperCase(),team:l.team||'',locationName:l.locationName||rq.venue||'',locationAddress:l.locationName?(l.locationAddress||''):(rq.address||''),placeLat:l.locationName?(l.placeLat??''):(rq.venueLat??''),placeLng:l.locationName?(l.placeLng??''):(rq.venueLng??''),needsVehicle:!!l.needsVehicle,clientAsk:l.role||'',dietCount:w>=DIET_MIN_H?1:0};});
    const r=await storage.transaction(async db=>{const res=await quotePlanSave(db,bot,{clientId:rq.clientId,schedule,serviceName:rq.title,serviceVenue:[rq.venue,rq.address&&!String(rq.address).startsWith(rq.venue||'')?rq.address:''].filter(Boolean).join(', '),contactName:rq.contactName||'',contactPhone:rq.contactPhone||'',staffPlan:plan,notes:''});
     const q={...res.record,autoDraft:true,requestDraftFor:rq.id,autoReview:review};await db.put(key('quotes',q.id),q);
     const cur=await db.get(key('clientRequests',rq.id));if(cur)await db.put(key('clientRequests',rq.id),{...cur,autoQuoteId:q.id});return q;});
    done++;notes.push({userIds:mgrs.map(u=>u.id),title:'📄 Presupuesto preparado: '+rq.title,body:(client.name||'')+' · revísalo y envíalo al cliente'+(review.length?' (revisar: '+review.slice(0,2).join(', ')+')':''),url:'/#quotes',tag:'aq-'+rq.id});
   }catch(e){await storage.put(key('clientRequests',rq.id),{...rq,autoQuoteError:String(e?.message||'error').slice(0,200)});}
  }
  const invs=await rows(storage,'invoices');
  for(const s of (await rows(storage,'services')).filter(s=>s.settlementStatus==='confirmed'&&!s.archived&&s.status!=='cancelled'&&!s.autoInvoiceAt&&!invs.some(i=>i.serviceId===s.id&&!i.archived)).slice(0,5)){
   try{
    const r=await storage.transaction(async db=>{const res=await invoiceFromService(db,bot,{serviceId:s.id});for(const inv of res.records||[res.record])if(inv)await db.put(key('invoices',inv.id),{...inv,autoDraft:true});const cur=await db.get(key('services',s.id));if(cur)await db.put(key('services',s.id),{...cur,autoInvoiceAt:now()});return res;});
    done++;const total=(r.records||[r.record]).reduce((n,i)=>n+Number(i?.total||0),0);
    notes.push({userIds:mgrs.map(u=>u.id),title:'🧾 Factura preparada: '+s.name,body:'Servicio realizado'+(total?' · '+total.toLocaleString('es-ES',{style:'currency',currency:'EUR'}):'')+'. Revísala y emítela.',url:'/#invoices',tag:'ai-inv-'+s.id});
   }catch(e){await storage.put(key('services',s.id),{...s,autoInvoiceAt:now(),autoInvoiceError:String(e?.message||'error').slice(0,200)});}
  }
  if(notes.length){try{await deliver(storage,env,notes,env.__pushFetch||globalThis.fetch);}catch{}}
  if(done){try{await storage.put('office/meta/rev',Number(await storage.get('office/meta/rev')||0)+1);}catch{}}
  return {done};
 }
 function draftsNow(){if(draftRunning)return draftRunning;draftRunning=autoDrafts().catch(e=>console.error('NOVA borradores',e?.message)).finally(()=>{draftRunning=null;});try{ctx?.waitUntil?.(draftRunning);}catch{}return draftRunning;}
 let aiRunning=null;function aiNow(){if(aiRunning)return aiRunning;const F=env.__pushFetch||globalThis.fetch;aiRunning=(async()=>{try{await aiIncidents(storage,env,F,8);}catch(e){console.error('NOVA IA al momento',e?.message);}try{await runWithdrawAi();}catch(e){console.error('NOVA IA bajas al momento',e?.message);}})().finally(()=>{aiRunning=null;});try{ctx?.waitUntil?.(aiRunning);}catch{}return aiRunning;}
 async function rate(name,limit){const k='office/rate/'+await digest(name);await storage.transaction(async db=>{const r=await db.get(k);const t=Date.now();if(r&&r.until>t&&r.count>=limit)fail('Demasiados intentos. Espera 15 minutos.',429);await db.put(k,{until:r&&r.until>t?r.until:t+900000,count:r&&r.until>t?r.count+1:1});});}
 async function auth(req){const token=(req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-nova_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!token)fail('Inicia sesión para continuar.',401);const k='office/session/'+await digest(token),s=await storage.get(k);if(!s||s.expires<Date.now()) {if(s)await storage.delete(k);fail('La sesión ha caducado.',401);}const u=await storage.get(key('users',s.userId));if(!u?.active||u.version!==s.version)fail('La cuenta o sesión ya no está activa.',401);if(u.role==='client'){const c=await storage.get(key('clients',u.clientId));if(!c||c.archived||c.active===false)fail('La cuenta de cliente está desactivada.',401);}if(u.role==='worker'){const w=await storage.get(key('workers',u.workerId));if(!w?.active||w.archived)fail('La ficha de trabajador está inactiva.',401);}/* v88 · sesión deslizante: caduca tras 12 h sin uso (máximo 30 días), para no echar al gestor a mitad de trabajo. */
  if(s.expires-Date.now()<SESSION_IDLE-86400000&&Date.now()-(s.createdAt||0)<SESSION_MAX){try{await storage.put(k,{...s,expires:Date.now()+SESSION_IDLE,createdAt:s.createdAt||Date.now()});}catch{}}
  return {actor:u,sessionKey:k};}
 async function session(u){const token=random();await storage.put('office/session/'+await digest(token),{userId:u.id,version:u.version,expires:Date.now()+SESSION_IDLE,createdAt:Date.now()});return reply({ok:true,user:cleanUser(u)},200,{'set-cookie':cookie(token)});}
 /* v90 · alarma del Durable Object: recordatorios de urgentes cada 2 minutos mientras sigan sin cubrir. */
 handle.alarm=async()=>{if(aiRunning){try{await aiRunning;}catch{}}let left=0;let aiLeft=0;try{aiLeft=(await aiIncidents(storage,env,env.__pushFetch||globalThis.fetch)).left;}catch(e){console.error('NOVA IA alarm',e?.message);}try{aiLeft+=(await runWithdrawAi()).left;}catch(e){console.error('NOVA IA bajas alarm',e?.message);}if(aiLeft&&storage.setAlarm){try{await storage.setAlarm(Date.now()+20000);}catch{}}try{left=(await retryPending(storage,env,env.__pushFetch||globalThis.fetch)).left;}catch(e){console.error('NOVA push retry failed',e?.name);}try{const r=await urgentReminders(storage,env,env.__pushFetch||globalThis.fetch);if(storage.setAlarm&&(r.pending||left))await storage.setAlarm(Date.now()+(r.pending?URGENT_EVERY:60000));}catch(e){console.error('NOVA urgent reminders failed',e?.name);if(storage.setAlarm)try{await storage.setAlarm(Date.now()+URGENT_EVERY)}catch{}}};
 return handle;
 async function handle(req){try{
  const url=new URL(req.url),op=url.pathname.slice('/api/office/'.length)||'status';
  if(!['GET','POST'].includes(req.method))fail('Método no permitido.',405);
  if(req.method==='POST'){
   const origin=req.headers.get('origin');if(origin&&origin!==url.origin)fail('Origen no permitido.',403);
   if(!(req.headers.get('content-type')||'').startsWith('application/json'))fail('Se requiere JSON.',415);
   if(Number(req.headers.get('content-length'))>7500000)fail('El archivo supera el tamaño permitido.',413);
  }
  if(op==='status'&&req.method==='GET')return reply({ok:true,version:NOVA_VERSION,configured:Boolean(await storage.get('office/initialized')),setupAvailable:Boolean(env.NOVA_SETUP_TOKEN&&env.NOVA_SETUP_TOKEN.length>=24),setupState:!env.NOVA_SETUP_TOKEN?'missing':env.NOVA_SETUP_TOKEN.length<24?'too_short':'ready'});
  /* v181 · tarea programada (cada 5 min): recordatorios de turno. Solo llega desde el propio Worker (la ruta pública está bloqueada). */
  if(op==='__cron'&&req.headers.get('x-nova-internal')==='cron'){const r=await shiftReminders(storage,env,env.__pushFetch||globalThis.fetch);let ai={};try{ai=await aiIncidents(storage,env,env.__pushFetch||globalThis.fetch);}catch(e){console.error('NOVA IA cron',e?.message);}try{await runWithdrawAi();}catch(e){console.error('NOVA IA bajas cron',e?.message);}try{await autoDrafts();}catch(e){console.error('NOVA borradores cron',e?.message);}try{const t=Date.now();for(const [k,v] of await storage.list({prefix:'office/ops/'}))if(!v||t-Number(v.at||0)>3*864e5)await storage.delete(k);for(const [k,v] of await storage.list({prefix:'office/qr/'}))if(!v||Number(v.expires||0)<t-13*3600000)await storage.delete(k);}catch(e){console.error('limpieza',e?.message);}
   /* v207 · resumen de la mañana a las 7:30 (hora de Madrid) para la oficina */
   try{const hhmm=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()),day=madridToday(),F='office/ai/dailyPushed/'+day;
    const wd=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',weekday:'short'}).format(new Date());/* v237 · solo de lunes a viernes */
    if(!['Sat','Sun'].includes(wd)&&hhmm>='07:30'&&hhmm<'10:00'&&!(await storage.get(F))){await storage.put(F,{at:now()});const R=kind=>kind==='tariffs'?tariffCatalog(storage):rows(storage,kind),facts=await dailyFacts(R,day),text=await dailySummary(env,facts,env.__aiFetch||globalThis.fetch);
     await storage.put('office/ai/daily2/'+day,{day,facts,text,at:now(),ai:aiProvider(env)||''});
     const us=(await rows(storage,'users')).filter(u=>u.role==='manager'&&u.active!==false&&!u.archived).map(u=>u.id);
     if(us.length)await deliver(storage,env,[{userIds:us,title:'☀️ Resumen de hoy · NOVA IA',body:String(text).replace(/^- /gm,'• ').slice(0,220),url:'/#resumen',tag:'daily-'+day}],env.__pushFetch||globalThis.fetch);}}catch(e){console.error('NOVA IA resumen',e?.message);}return reply({ok:true,...r,ai});}
  const raw=req.method==='POST'?await req.text():'';if(raw.length>7500000)fail('Petición demasiado grande.',413);let b={};if(raw){try{b=JSON.parse(raw);}catch{fail('JSON incorrecto.');}}
  const ip=req.headers.get('cf-connecting-ip')||'local';
  if(op==='client-register'){
   /* v59 · Alta de clientes desde «Área Clientes». Crea la ficha de cliente (origen: web) y su acceso. */
   if(req.method!=='POST')fail('Método no permitido.',405);await rate('ip/'+ip,30);await rate('register/'+ip,6);
   const company=required(b.company,'el nombre de la empresa').slice(0,200),taxId=text(b.taxId,40).toUpperCase(),email=text(b.email,200),phone=text(b.phone,40),contact=required(b.contact,'la persona de contacto').slice(0,120);
   if(!/^\S+@\S+\.\S+$/.test(email))fail('Escribe un correo válido.');if(!phone)fail('Falta el teléfono.');
   const username=loginName(required(b.username,'el usuario'));if(username.length<3)fail('El usuario debe tener al menos 3 letras o números.');
   const credentials=await passwordFields(b.password);
   const u=await storage.transaction(async db=>{
    if(await db.get('office/username/'+username))fail('Ese usuario ya existe. Elige otro.',409);
    const c={id:uid(),name:company,legalName:company,taxId,email,billingEmail:email,phone,contact,address:'',notes:'Alta desde el Área Clientes',active:true,source:'portal',paymentDays:30,revision:1,createdAt:now(),updatedAt:now()};
    await db.put(key('clients',c.id),c);
    const user={id:uid(),username,name:contact,role:'client',active:true,workerId:'',clientId:c.id,version:1,revision:1,createdAt:now(),...credentials};
    await db.put(key('users',user.id),user);await db.put('office/username/'+username,user.id);
    const sid=uid();await db.put(key('clientRequests',sid),{id:sid,clientId:c.id,type:'signup',status:'pending',title:'Nuevo cliente registrado · '+company,notes:[contact,email,phone,taxId].filter(Boolean).join(' · '),lines:[],createdAt:now(),createdBy:user.id,revision:1});
    await audit(db,user,'client-register','clients',c.id,company);
    try{await db.put('office/meta/rev',Number(await db.get('office/meta/rev')||0)+1);}catch{}
    return user;});
   return session(u);
  }
  if(op==='setup'||op==='login'){
   if(req.method!=='POST')fail('Método no permitido.',405);
   await rate('ip/'+ip,30);
   if(op==='setup'){
    if(!env.NOVA_SETUP_TOKEN||env.NOVA_SETUP_TOKEN.length<24)fail('Configura NOVA_SETUP_TOKEN en los secretos del Worker de Cloudflare (mínimo 24 caracteres).',503);
    if(!equal(String(b.setupToken||''),env.NOVA_SETUP_TOKEN))fail('Clave de instalación incorrecta.',403);
    const credentials=await passwordFields(b.password);const username=required(b.username,'el usuario').toLowerCase();if(!/^[a-z0-9@._+-]{3,100}$/.test(username))fail('Usuario incorrecto.');
    const u={id:uid(),username,name:required(b.name,'el nombre'),role:'manager',active:true,workerId:'',version:1,revision:1,createdAt:now(),...credentials};
    await storage.transaction(async tx=>{if(await tx.get('office/initialized'))fail('La instalación ya está completada.',409);await tx.put(key('users',u.id),u);await tx.put('office/username/'+username,u.id);await tx.put('office/initialized',now());await audit(tx,u,'setup','users',u.id);});return session(u);
   }
   const username=text(b.username,100).toLowerCase().trim();await rate('login/'+username,12);
   const id=await storage.get('office/username/'+username)||await storage.get('office/username/'+loginName(username)),u=id?await storage.get(key('users',id)):null;
   // Derive a hash even for unknown users, avoiding a cheap username timing oracle.
   const hash=await passwordHash(String(b.password||'').slice(0,128),u?.salt||'nova-invalid-user',u?.iterations||100000);
   if(!u?.active||!equal(hash,u.passwordHash))fail('Usuario o contraseña incorrectos.',401);
   return session(u);
  }
  try{await oneOffAvailability();}catch(e){oneOffDone=false;}
  try{await oneOffOfficeCats();}catch(e){officeCatsDone=false;}
  try{await oneOffUpperNames();}catch(e){upperDone=false;}
  /* v138 · enlace de un solo uso (5 min) para abrir un documento o adjunto fuera de la app (visor del móvil). */
  if(req.method==='GET'&&op==='file'){const k=String(url.searchParams.get('k')||'');if(!/^[a-f0-9]{64}$/.test(k))fail('Enlace no válido.',404);const l=await storage.get('office/filelink/'+await digest(k));if(!l||l.exp<Date.now())fail('El enlace ha caducado. Vuelve a abrir el archivo desde la app.',410);
   const inner=new Request(url.origin+'/api/office/'+l.target,{method:'GET'});inner.__linkUser=l.userId;return handle(inner);}
  let {actor,sessionKey}=req.__linkUser?{actor:await (async()=>{const u=await storage.get(key('users',req.__linkUser));if(!u?.active)fail('La cuenta ya no está activa.',401);return u;})(),sessionKey:''}:await auth(req);
  if(op==='file-link'&&req.method==='POST'){const t=String(b.target||'');if(!/^(document|chat-file)\?id=[A-Za-z0-9_-]{1,80}(&view=1)?$/.test(t))fail('Archivo no válido.');const k=random();await storage.put('office/filelink/'+await digest(k),{userId:actor.id,target:t,exp:Date.now()+300000});return reply({ok:true,url:url.origin+'/api/office/file?k='+k});}
  /* v114 · «Modo trabajador»: un usuario de oficina con ficha de trabajador usa NOVA Crew con su misma cuenta.
     NOVA Crew envía x-nova-mode: worker y aquí actúa con permisos de trabajador (nunca más permisos). */
  /* v118 · Crew Control (también la parte original, que no envía la cabecera) usa siempre la ficha de trabajador del gestor. */
  if(actor.role==='manager'&&actor.workerId&&(req.headers.get('x-nova-mode')==='worker'||['crew-open','crew-snapshot'].includes(op))){const w=await storage.get(key('workers',actor.workerId));if(w&&w.active!==false&&!w.archived)actor={...actor,role:'worker',actingFrom:'manager'};}
  /* Una sola sesión por navegador: si en otra pestaña se entró como gestor o trabajador, el Área Clientes lo avisa claro. */
  if(actor.role!=='client'&&op.startsWith('client-')&&!['client-user','client-request-update','client-names-toggle','client-message-reply','client-messages-seen','client-day-report','client-change-seen','client-delete'].includes(op))fail('En este navegador has iniciado sesión con otra cuenta (gestor o trabajador). Vuelve a entrar en el Área Clientes con el usuario del cliente.',409);
  /* v87 · notificaciones push en este dispositivo (gestoría, trabajadores y clientes). */
  if(req.method==='GET'&&op==='push-key')return reply({ok:true,publicKey:(await vapidKeys(storage,env)).publicKey});
  /* v89 · diagnóstico de avisos: mis dispositivos, últimos envíos y aviso de prueba. */
  if(req.method==='GET'&&op==='whoami')return reply({ok:true,user:{role:actor.role,name:actor.name}});
  /* v151 · borrar mis notificaciones (bandeja de avisos propia) */
  if(req.method==='POST'&&op==='push-inbox-clear'){await storage.delete('office/pushInbox/'+actor.id);return reply({ok:true});}
  if(req.method==='GET'&&op==='push-inbox'){const since=Number(url.searchParams.get('since')||0);const box=((await storage.get('office/pushInbox/'+actor.id))||[]).filter(x=>x.at>since);return reply({ok:true,items:box.slice(-20),now:Date.now()});}
  if(req.method==='GET'&&op==='push-status'){const mine=await listSubscriptions(storage,actor.id),all=actor.role==='manager'?await listSubscriptions(storage):[];const log=((await storage.get('office/pushLog'))||[]).filter(l=>actor.role==='manager'||l.userId===actor.id).slice(0,30);const users=actor.role==='manager'?Object.fromEntries((await rows(storage,'users')).map(u=>[u.id,u.name])):{};return reply({ok:true,devices:mine.map(d=>({host:new URL(d.endpoint).host,createdAt:d.createdAt,userAgent:d.userAgent})),allDevices:all.length,byUser:actor.role==='manager'?Object.entries(all.reduce((m,d)=>{m[d.userId]=(m[d.userId]||0)+1;return m;},{})).map(([id,n])=>({name:users[id]||id,devices:n})):[],log:log.map(l=>({...l,user:users[l.userId]||''}))});}
  if(req.method==='POST'&&op==='push-test'){const r=await deliver(storage,env,[{userIds:[actor.id],title:'🔔 Aviso de prueba',body:'Si ves esto, los avisos de NOVA funcionan en este dispositivo.',url:actor.role==='client'?'/cliente':actor.role==='manager'?'/':'/empleado',tag:'nova-test'}],env.__pushFetch||globalThis.fetch);return reply({ok:true,sent:r.sent,results:(r.log||[]).map(l=>({host:l.host,status:l.status,detail:l.detail}))});}
  if(req.method==='POST'&&(op==='push-subscribe'||op==='push-unsubscribe')){const pb=b||{};if(op==='push-subscribe')await saveSubscription(storage,actor,pb.subscription,req.headers.get('user-agent')||'');else await removeSubscription(storage,actor,typeof pb.endpoint==='string'?pb.endpoint:'');return reply({ok:true});}
  if(req.method==='POST'&&op==='chat-file-upload'){
   const mime=chatMime(b.mime),kind=CHAT_MIMES[mime];if(!kind)fail('Ese tipo de archivo no se puede enviar por el chat.');
   const content=String(b.content||'');if(!/^[A-Za-z0-9+/]+={0,2}$/.test(content)||content.length%4!==0)fail('Archivo incorrecto.');
   const size=Math.floor(content.length*3/4)-(content.endsWith('==')?2:content.endsWith('=')?1:0);if(size<1||size>5*1024*1024)fail('El archivo debe ocupar como máximo 5 MB.');
   const name=(text(b.name,140)||(kind==='audio'?'Audio':kind==='image'?'Foto':'Archivo')).replace(/[\r\n/\\"]/g,'_');
   const id=uid(),chunks=Math.ceil(content.length/60000),duration=kind==='audio'?Math.max(0,Math.min(3600,Math.round(Number(b.duration)||0))):0;
   await storage.transaction(async db=>{for(let i=0;i<chunks;i++)await db.put('office/chatfile/'+id+'/'+i,content.slice(i*60000,(i+1)*60000));await db.put('office/chatFiles/'+id,{id,name,mime,kind,size,chunks,duration,createdBy:actor.id,createdAt:now()});});
   return reply({ok:true,file:{id,name,mime,kind,size,...(duration?{duration}:{})}});
  }
  if(req.method==='POST'&&op==='message-delete'){
   /* v111 · borrar un mensaje (para todos): quien lo envió o la oficina. */
   const kind=['messages','groupMessages','clientMessages'].includes(b.kind)?b.kind:fail('Tipo de mensaje incorrecto.');const id=text(b.id,80);
   await storage.transaction(async db=>{
    const m=await db.get(key(kind,id));if(!m)fail('Mensaje no encontrado.',404);
    const own=kind==='clientMessages'?(actor.role==='client'&&m.from==='client'&&m.clientId===actor.clientId):m.senderId===actor.id;
    if(actor.role!=='manager'&&!own)fail('Solo puedes borrar tus propios mensajes.',403);
    if(m.attachment?.id){const f=await db.get('office/chatFiles/'+m.attachment.id);if(f){for(let i=0;i<f.chunks;i++)await db.delete('office/chatfile/'+f.id+'/'+i);await db.delete('office/chatFiles/'+f.id);}}
    await db.delete(key(kind,id));await audit(db,actor,'message-delete',kind,id);
    try{await db.put('office/meta/rev',Number(await db.get('office/meta/rev')||0)+1);}catch{}
   });
   return reply({ok:true});
  }
  if(req.method==='GET'&&op==='chat-file'){
   const f=await storage.get('office/chatFiles/'+String(url.searchParams.get('id')||'').slice(0,80));if(!f)fail('Archivo no encontrado.',404);
   let ok=actor.role==='manager'||f.createdBy===actor.id;
   if(!ok&&actor.role==='client')ok=(await rows(storage,'clientMessages')).some(m=>m.attachment?.id===f.id&&m.clientId===actor.clientId);
   if(!ok&&actor.role!=='client'){ok=(await rows(storage,'messages')).some(m=>m.attachment?.id===f.id&&(m.senderId===actor.id||m.recipientId===actor.id));
    if(!ok){const gm=(await rows(storage,'groupMessages')).find(m=>m.attachment?.id===f.id);if(gm){const g=(await serviceGroups(storage)).find(x=>x.serviceId===gm.serviceId);ok=!!g&&!g.archived&&g.members.includes(actor.id);}}}
   if(!ok)fail('No tienes acceso a este archivo.',403);
   const parts=[];for(let i=0;i<f.chunks;i++){const s=await storage.get('office/chatfile/'+f.id+'/'+i);if(typeof s!=='string')fail('Archivo incompleto.',500);parts.push(s);}
   const bytes=Uint8Array.from(atob(parts.join('')),c=>c.charCodeAt(0)),inline=f.kind!=='file'||f.mime==='application/pdf';
   return new Response(bytes,{headers:{'content-type':f.mime,'content-disposition':(inline?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(f.name),'cache-control':'private, max-age=86400','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'"}});
  }
  /* El cliente solo accede a su área: nada de las operaciones de gestoría ni de trabajadores. */
  if(actor.role==='client'){
   if(req.method==='GET'&&op==='state')return reply(await clientArea.view(readOnce(storage),actor));
   if(req.method==='GET'&&op==='rev')return reply({ok:true,role:actor.role,user:actor.id,rev:Number(await storage.get('office/meta/rev')||0)});
   if(!(req.method==='POST'&&(op==='logout'||op==='password'||op.startsWith('client-'))))fail('Esta sección no está disponible en el área de cliente.',403);
   if(op==='client-geocode')await rate('geo/'+actor.id,120);
  }
  /* v207 · IA para la oficina: resumen diario, informe de trabajador, equipo, liquidación, presupuesto y mensajes (solo Gestoría) */
  if(op.startsWith('ai-')&&['ai-daily','ai-worker-report','ai-team-explain','ai-settlement-check','ai-quote-draft','ai-write','ai-course-questions','ai-office-assistant'].includes(op)){
   managerOnly(actor);if(op!=='ai-daily')await rate('ai/'+actor.id,150);const ro=readOnce(storage),R=kind=>kind==='tariffs'?tariffCatalog(ro):rows(ro,kind),F=env.__aiFetch||globalThis.fetch;
   /* v211 · «Pendiente hoy» se calcula en cada consulta: lo que ya está hecho desaparece solo */
   if(op==='ai-daily'){const day=madridToday(),facts=await dailyFacts(R,day),text=await dailySummary(env,facts,F);return reply({ok:true,day,facts,text,at:now(),ai:aiProvider(env)||''});}
   if(op==='ai-worker-report'){const id=required(b.workerId,'el trabajador'),K='office/ai/worker/'+id,cached=await storage.get(K);if(cached&&!b.refresh&&Date.now()-Date.parse(cached.at)<864e5)return reply({ok:true,...cached});
    const facts=await workerFacts(R,id);if(!facts)fail('Trabajador no encontrado.',404);const r=await workerReport(env,facts,F),v={...r,facts,at:now()};await storage.put(K,v);return reply({ok:true,...v});}
   if(op==='ai-team-explain')return reply({ok:true,...await teamExplain(env,R,required(b.serviceId,'el servicio'),(Array.isArray(b.workerIds)?b.workerIds:[]).map(String),F)});
   if(op==='ai-settlement-check')return reply({ok:true,...await settlementCheck(env,R,required(b.serviceId,'el servicio'),F)});
   if(op==='ai-quote-draft'){let txt=text(b.text,4000),lines=[];
    if(b.requestId){const r=(await rows(ro,'clientRequests')).find(x=>x.id===b.requestId);if(!r)fail('Petición no encontrada.',404);txt=[r.title,r.notes,r.venue&&'Lugar: '+r.venue,r.address].filter(Boolean).join('\n');lines=(r.lines||[]).map(l=>({pide:l.role,cantidad:l.quantity,fecha:l.date,fin:l.end,inicio:l.start,tipo:l.serviceType}));}
    if(!txt&&!lines.length)fail('No hay texto que interpretar.');
    const catalog=(await tariffCatalog(ro)).filter(t=>t.active!==false).map(t=>({id:t.id,name:t.name}));
    const d=await quoteDraft(env,{text:txt,catalog,lines},F).catch(e=>{console.error('NOVA IA presupuesto',e?.message);return null;});if(!d)fail('La IA no está disponible ahora mismo.',503);return reply({ok:true,...d});}
   if(op==='ai-course-questions'){let slides='';const fid=text(b.fileId,80);
    if(fid){const meta=await storage.get('office/courseFiles/'+fid);if(meta&&meta.kind==='pptx'){const parts=[];for(let i=0;i<meta.chunks;i++){const x=await storage.get(`office/file/${meta.id}/${i}`);if(typeof x!=='string'){parts.length=0;break;}parts.push(x);}if(parts.length)slides=await pptxText(Uint8Array.from(atob(parts.join('')),ch=>ch.charCodeAt(0))).catch(()=>'');}}
    const qs=await courseQuestions(env,{name:required(text(b.name,160),'el nombre del curso'),description:text(b.description,1500),slides,count:Number(b.count)||8,existing:(Array.isArray(b.existing)?b.existing:[]).map(x=>text(x,200)).slice(0,40)},F).catch(e=>{console.error('NOVA IA test',e?.message);return null;});
    if(!qs||!qs.length)fail('La IA no ha podido generar preguntas ahora mismo.',503);return reply({ok:true,questions:qs,fromSlides:!!slides});}
   if(op==='ai-office-assistant'){const K='office/ai/assistant/'+actor.id,conv=(await storage.get(K))||{messages:[]};
    if(b.load)return reply({ok:true,messages:conv.messages.slice(-30),ai:aiProvider(env)||''});
    if(b.reset){await storage.put(K,{messages:[]});return reply({ok:true,messages:[]});}
    const q=required(text(b.message,1500),'la pregunta');let answer='';
    try{answer=await officeQuick(R,q)||'';}catch(e){console.error('NOVA IA rápida',e?.message);}
    if(!answer)try{answer=await officeAnswer(env,await officeContext(R,new Date(),q),conv.messages,q,F);}catch(e){console.error('NOVA IA oficina',e?.message);}
    if(!answer)answer='Ahora mismo no puedo responder. Prueba en un momento.';
    const at=now(),messages=[...conv.messages,{role:'user',content:q,at},{role:'assistant',content:answer.slice(0,5000),at:now()}].slice(-30);
    await storage.put(K,{messages,updatedAt:at});return reply({ok:true,answer,messages});}
   if(op==='ai-write'){const t=await writeMessage(env,{instruction:text(b.instruction,1000),tone:text(b.tone,40),language:text(b.language,30),recipient:text(b.recipient,80),history:Array.isArray(b.history)?b.history.slice(-10):[],mode:['translate','reply','write'].includes(b.mode)?b.mode:'write'},F).catch(()=>null);if(!t)fail('La IA no está disponible ahora mismo.',503);return reply({ok:true,text:String(t).replace(/^["«]|["»]$/g,'').trim()});}
  }
  /* v203 · Nova, asistente virtual: historial por persona (últimos 40 mensajes) y respuesta con sus propios datos */
  if(op==='assistant'){
   const K='office/assistant/'+actor.id,conv=(await storage.get(K))||{messages:[]};
   if(req.method==='GET')return reply({ok:true,messages:conv.messages.slice(-40),ai:aiProvider(env)||''});
   if(b.reset){await storage.put(K,{messages:[]});return reply({ok:true,messages:[]});}
   const q=required(b.message,'la pregunta').slice(0,1500);await rate('assistant/'+actor.id,60);
   const st=await view(readOnce(storage),actor);let answer;
   try{answer=await assistantAnswer(env,st,conv.messages,q,env.__aiFetch||globalThis.fetch);}catch(e){console.error('NOVA asistente',e?.message);answer='';}
   if(!answer)answer='Uy, ahora mismo no puedo responder 😓. Prueba en un momento o escribe a tu coordinador desde «Mensajes».';
   const at=now(),messages=[...conv.messages,{role:'user',content:q,at},{role:'assistant',content:answer.slice(0,4000),at:now()}].slice(-40);
   await storage.put(K,{messages,updatedAt:at});return reply({ok:true,answer,messages});
  }
  if(req.method==='GET'){
   if(op==='state'&&actor.role==='manager'&&!(await storage.get('office/meta/refsBackfilled')))await storage.transaction(db=>backfillRefs(db));
   if(op==='rev')return reply({ok:true,role:actor.role,user:actor.id,rev:Number(await storage.get('office/meta/rev')||0)});
   const ro=op==='state'?readOnce(storage):storage;
   if(op==='state'&&actor.role==='manager'&&storage.getAlarm){try{if(!(await storage.getAlarm())&&[...(await ro.list({prefix:'office/offers/'})).values()].some(o=>o.status==='open')||[...(await ro.list({prefix:'office/assignments/'})).values()].some(a=>a.status==='pending'&&!a.archived))await storage.setAlarm(Date.now()+5000);}catch{}}
   /* v221 · datos móviles: si los datos de este usuario no han cambiado, se responde «igual» (unos bytes) en vez de volver a mandar todo */
   if(op==='state'){const v=await view(ro,actor),txt=JSON.stringify(v);let tag='';try{const h=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(txt));tag=[...new Uint8Array(h)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');}catch{}
    if(tag&&req.headers.get('x-state-tag')===tag)return reply({ok:true,same:true,stateTag:tag});
    return new Response(tag&&txt.endsWith('}')?txt.slice(0,-1)+',"stateTag":"'+tag+'"}':txt,{headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});}
   if(op==='employee-photo'){
     const workerId=text(url.searchParams.get('workerId')||actor.workerId);
     if(actor.role!=='manager'&&workerId!==actor.workerId)fail('No puedes consultar fotos de otros trabajadores.',403);
     const info=await storage.get(key('employeePhotos',workerId));if(!info)fail('Fotografía no encontrada.',404);
     const chunks=[];for(let i=0;i<info.chunks;i++)chunks.push(await storage.get('office/photoData/'+workerId+'/'+i));
     if(chunks.some(x=>typeof x!=='string'))fail('Fotografía incompleta.',500);
     const bytes=Uint8Array.from(atob(chunks.join('')),x=>x.charCodeAt(0));
     const ver=String(Date.parse(info.updatedAt||'')||1),cached=url.searchParams.get('v')===ver;
     return new Response(bytes,{headers:{'content-type':info.mime,'cache-control':cached?'private, max-age=31536000, immutable':'private, no-cache','x-content-type-options':'nosniff','content-disposition':'inline'}});
    }
    if(op==='course-file'){
     const c=(await allCourses(storage)).find(x=>x.id===url.searchParams.get('id'));if(!c?.file)fail('Este curso no tiene presentación.',404);
     if(actor.role!=='manager'&&!assignedTo(c,actor.workerId,actor.workerId?await storage.get(key('workers',actor.workerId)):null))fail('Curso no asignado.',403);
     const meta=await storage.get('office/courseFiles/'+c.file.id);if(!meta)fail('Presentación no encontrada.',404);
     const parts=[];for(let i=0;i<meta.chunks;i++){const x=await storage.get(`office/file/${meta.id}/${i}`);if(typeof x!=='string')fail('Presentación incompleta.',500);parts.push(x);}
     const bytes=Uint8Array.from(atob(parts.join('')),ch=>ch.charCodeAt(0)),ct=CONTENT_TYPE[meta.kind]||'application/octet-stream';
     return new Response(bytes,{headers:{'content-type':ct,'content-disposition':`${url.searchParams.get('download')==='1'?'attachment':'inline'}; filename*=UTF-8''${encodeURIComponent(meta.name)}`,'cache-control':'private, max-age=3600','x-content-type-options':'nosniff'}});
    }
    if(op==='document'){
    const d=await record(storage,'documents',url.searchParams.get('id'));if(actor.role!=='manager'){const shared=d.shareWithStaff&&actor.workerId&&(await rows(storage,'assignments')).some(a=>a.serviceId===d.serviceId&&a.workerId===actor.workerId&&!a.archived&&a.status!=='rejected');if(!actor.workerId||(d.workerId!==actor.workerId&&!shared))fail('No tienes acceso a este documento.',403);}
    const chunks=[];for(let i=0;i<d.chunks;i++){const s=await storage.get(`office/file/${d.id}/${i}`);if(typeof s!=='string')fail('Documento incompleto.',500);chunks.push(s);}const bytes=Uint8Array.from(atob(chunks.join('')),c=>c.charCodeAt(0));
    const inline=url.searchParams.get('view')==='1',ct=/\.pdf$/i.test(d.name)?'application/pdf':/\.png$/i.test(d.name)?'image/png':/\.jpe?g$/i.test(d.name)?'image/jpeg':'application/octet-stream';
    return new Response(bytes,{headers:{'content-type':inline?ct:'application/octet-stream','content-disposition':`${inline&&ct!=='application/octet-stream'?'inline':'attachment'}; filename*=UTF-8''${encodeURIComponent(d.name)}`,'cache-control':'no-store','x-content-type-options':'nosniff'}});
   }
   if(op==='backup'){managerOnly(actor);return reply({version:1,exportedAt:now(),data:await view(storage,actor)});}
   fail('Ruta no encontrada.',404);
  }
  if(op==='logout'){await storage.delete(sessionKey);return reply({ok:true},200,{'set-cookie':cookie('')});}
  if(op==='password'){
   if(!equal(await passwordHash(String(b.current||''),actor.salt,actor.iterations),actor.passwordHash))fail('Contraseña actual incorrecta.',403);
   const fields=await passwordFields(b.password);
   await storage.transaction(async tx=>{const current=await record(tx,'users',actor.id);await tx.put(key('users',actor.id),{...current,...fields,version:current.version+1,revision:current.revision+1});await audit(tx,actor,'password','users',actor.id);});return reply({ok:true,relogin:true},200,{'set-cookie':cookie('')});
  }
  if(op==='qr-issue'){b.qrToken=random();b.qrHash=await digest(b.qrToken);}
  if(op==='qr-redeem'){if(!/^[a-f0-9]{64}$/.test(String(b.token||'')))fail('Código QR no válido.');b.qrHash=await digest(b.token);}
  if(op==='user'&&b.record?.password){managerOnly(actor);b.passwordFields=await passwordFields(b.record.password);}
   if(op==='workers-import'){managerOnly(actor);const list=Array.isArray(b.rows)?b.rows.slice(0,25):[];if(!list.length)fail('No hay personas para importar.');b.importRows=[];for(const r of list){const name=upperName(text(r.name,120));if(name.length<3)continue;b.importRows.push({name,phone:text(r.phone,30).replace(/[^0-9+]/g,''),username:loginName(name),fields:await passwordFields(String(b.password||''))});}}
   if(op==='save'&&b.kind==='workers'&&b.record&&(b.record.external===true||b.record.external==='true'))b.record.createAccess=false;
   if(op==='save'&&b.kind==='workers'&&b.record?.createAccess!==false){managerOnly(actor);b.onboardingPassword=random().slice(0,32);b.onboardingPasswordFields=await passwordFields(b.onboardingPassword);}
  /* v222 · cambios hechos con mala conexión: cada cambio lleva un identificador; si llega dos veces (reintento), se aplica una sola vez y se devuelve la misma respuesta */
  const opKey=/^[A-Za-z0-9_-]{8,64}$/.test(String(b.opId||''))?'office/ops/'+actor.id+'/'+b.opId:'';
  if(opKey&&!READ_ONLY_POST.has(op)){const done=await storage.get(opKey);if(done)return reply({ok:true,...(done.res||{}),replayed:true});}
  const pushEvents=[];let aiKick=false;const extraNotes=[];
  const result=await storage.transaction(async db0=>{const db=watchDb(db0,pushEvents);
   const currentActor=await record(db,'users',actor.id);if(!currentActor.active||currentActor.version!==actor.version)fail('La sesión ha cambiado. Inicia sesión de nuevo.',401);
   if(actor.role==='client'&&op!=='client-geocode')return await clientArea.op(db,actor,op,b);
   if(op==='client-user'){
    managerOnly(actor);const c=await record(db,'clients',required(b.clientId,'el cliente'));const users=await rows(db,'users'),cur=users.find(u=>u.role==='client'&&u.clientId===c.id&&!u.archived);
    const username=loginName(required(b.username,'el usuario'));if(username.length<3)fail('Usuario demasiado corto.');
    const taken=await db.get('office/username/'+username);if(taken&&taken!==cur?.id)fail('Ese usuario ya existe.',409);
    const fields=b.password?await passwordFields(b.password):null;if(!cur&&!fields)fail('Escribe una contraseña inicial.');
    const value={...(cur||{id:uid(),role:'client',workerId:'',clientId:c.id,version:0,revision:0,createdAt:now()}),username,name:text(b.name,120)||c.contact||c.name,active:b.active!==false,...(fields||{}),version:(cur?.version||0)+1,revision:(cur?.revision||0)+1,updatedAt:now()};
    if(cur&&cur.username!==username)await db.delete('office/username/'+cur.username);
    await db.put(key('users',value.id),value);await db.put('office/username/'+username,value.id);await audit(db,actor,cur?'client-user-update':'client-user-create','users',value.id,c.name);
    const {passwordHash,salt,iterations,...safe}=value;return {record:safe};
   }
   if(op==='client-request-update'){
    managerOnly(actor);const rid=required(b.id,'la petición');
    /* v65 · Las altas antiguas se guardaron con una clave distinta de su id: se recolocan al gestionarlas. */
    if(!await db.get(key('clientRequests',rid))){for(const [k,v] of await db.list({prefix:'office/clientRequests/'}))if(v?.id===rid){await db.delete(k);await db.put(key('clientRequests',rid),v);break;}}
    const r=await record(db,'clientRequests',rid);revision(r,b);
    if(!['pending','in_review','quoted','done','rejected','accepted','cancelled'].includes(b.status))fail('Estado no válido.');
    const value={...r,status:b.status,managerNote:text(b.managerNote??r.managerNote,2000),handledBy:actor.name,handledAt:now(),revision:r.revision+1,updatedAt:now()};
    await db.put(key('clientRequests',r.id),value);await audit(db,actor,'client-request-'+b.status,'clientRequests',r.id,r.title);return {record:value};
   }
   if(op==='client-message-reply'){
    managerOnly(actor);const c=await record(db,'clients',required(b.clientId,'el cliente'));const t=text(b.text,3000).trim();if(!t&&!b.attachmentId)fail('Escribe la respuesta.');const attachment=await chatAttachment(db,actor,b.attachmentId);
    const priv=b.private===true||b.managerId===actor.id;
    let reply=null;if(b.replyTo){const o2=await db.get(key('clientMessages',text(b.replyTo,80)));if(o2&&o2.clientId===c.id&&(o2.managerId||'')===(priv?actor.id:''))reply=replyClip(o2,o2.authorName);}
    const m={id:uid(),clientId:c.id,from:'office',authorName:actor.name,text:t,...(attachment?{attachment}:{}),...(priv?{managerId:actor.id}:{}),...(reply?{reply}:{}),serviceId:text(b.serviceId),createdAt:now(),readByClient:false,readByOffice:true};await db.put(key('clientMessages',m.id),m);
    for(const x of (await rows(db,'clientMessages')).filter(x=>x.clientId===c.id&&x.from==='client'&&!x.readByOffice&&(x.managerId||'')===(priv?actor.id:'')))await db.put(key('clientMessages',x.id),{...x,readByOffice:true});
    await audit(db,actor,'client-message-reply','clients',c.id,t.slice(0,120));return {record:m};
   }
   if(op==='client-messages-seen'){managerOnly(actor);const th=b.private===true?actor.id:'';for(const x of (await rows(db,'clientMessages')).filter(x=>x.clientId===b.clientId&&x.from==='client'&&!x.readByOffice&&(x.managerId||'')===th))await db.put(key('clientMessages',x.id),{...x,readByOffice:true});return {};}
   if(op==='client-day-report'){
    /* Cierre provisional de un día para el cliente: horas facturables y dietas por turno, con lo gastado hasta ahora. */
    managerOnly(actor);const s=await record(db,'services',required(b.serviceId,'el servicio'));const d=date(b.date);
    /* v144 · también por turno: tipo de servicio + horario (como en la liquidación). */
    const shStart=text(b.start,5),shEnd=text(b.end,5),shType=text(b.serviceType,60).toUpperCase(),byShift=Boolean(shStart&&shEnd);
    const olines=new Map((await rows(db,'orderLines')).filter(l=>l.serviceId===s.id).map(l=>[l.id,l])),oblocks=new Map((await rows(db,'serviceBlocks')).filter(x=>x.serviceId===s.id).map(x=>[x.id,x]));
    const typeOf=a=>{const ln=olines.get(a.orderLineId),bk=ln?.blockId?oblocks.get(ln.blockId):null;return String(ln?.serviceType||bk?.serviceType||a.serviceType||'SERVICIO').toUpperCase();};
    const as=(await rows(db,'assignments')).filter(a=>a.serviceId===s.id&&a.date===d&&!a.archived&&a.status!=='rejected'&&(a.clientUnits??a.billableHours??a.hours)>0&&(!byShift||(a.start===shStart&&a.end===shEnd&&(!shType||typeOf(a)===shType))));
    if(!as.length)fail(byShift?'Ese turno no tiene horas para cerrar.':'Ese día no tiene horas para cerrar.');
    const shift=byShift?(shType?shType+' · ':'')+shStart+'–'+shEnd:'';
    const g=new Map();for(const a of as){const role=/^HAND (A|B|C1|M)$/i.test(a.role||'')?a.role:a.role;const cs=Array.isArray(a.clientSchedule)&&a.clientSchedule.length?a.clientSchedule:null,cst=cs?cs[0].start:a.start,cen=cs?cs[cs.length-1].end:a.end,lbl=cs&&cs.length>1?cs.map(x=>x.start+'–'+x.end).join(' + '):'';const k=[cst,cen,lbl,role].join('|');const x=g.get(k)||{start:cst,end:cen,label:lbl,role,people:0,hours:0,diets:0,amount:0};x.people++;const u=Number(a.clientUnits??a.billableHours??a.hours??0);x.hours=money(x.hours+u);x.diets+=a.noShow?0:Number(a.dietCount||0);x.amount=money(x.amount+u*Number(a.chargeRate||0)+dietCharge(a));g.set(k,x);}
    const rowsOut=[...g.values()].sort((a,b)=>a.start.localeCompare(b.start)),net=money(rowsOut.reduce((n,r)=>n+r.amount,0));
    const sameDay=(await rows(db,'clientDayReports')).filter(r=>r.serviceId===s.id&&r.date===d&&!r.archived);
    if(byShift&&sameDay.some(r=>!r.shift))fail('Ya enviaste el cierre de todo este día. Vuelve a enviar el del día para actualizarlo.',409);
    if(!byShift)for(const r of sameDay.filter(r=>r.shift))await db.put(key('clientDayReports',r.id),{...r,archived:true,replacedAt:now()});
    const old=sameDay.find(r=>(r.shift||'')===shift);
    const value={id:old?.id||uid(),serviceId:s.id,clientId:s.clientId,date:d,shift,rows:rowsOut,net,vat:Number((await settings(db)).vat??21),sentAt:now(),sentBy:actor.name,revision:(old?.revision||0)+1};
    await db.put(key('clientDayReports',value.id),value);await audit(db,actor,'client-day-report','services',s.id,d+' · '+net);return {record:value};
   }
   if(op==='client-change-seen'){managerOnly(actor);const s=await record(db,'services',required(b.serviceId,'el servicio'));await db.put(key('services',s.id),{...s,clientChangeUnseen:false});return {};}
   if(op==='client-names-toggle'){
    managerOnly(actor);const s=await record(db,'services',required(b.serviceId,'el servicio'));
    const value={...s,showWorkerNames:!!b.show,revision:s.revision+1,updatedAt:now()};await db.put(key('services',s.id),value);
    for(const r of (await rows(db,'clientRequests')).filter(r=>r.serviceId===s.id&&r.type==='names'&&['pending','in_review'].includes(r.status)))await db.put(key('clientRequests',r.id),{...r,status:'done',handledBy:actor.name,handledAt:now(),revision:r.revision+1});
    await audit(db,actor,b.show?'client-names-on':'client-names-off','services',s.id);return {record:value};
   }
   /* v234 · asignar varios puestos de una vez (propuesta de equipo): una sola petición en vez de una por persona */
   if(op==='assignments-batch'){managerOnly(actor);const recs=Array.isArray(b.records)?b.records.slice(0,200):[];const saved=[],errors=[];const offers=await rows(db,'offers');
     for(const rec of recs){try{const sv=await saveEntity(db,actor,'assignments',rec||{});saved.push(sv);if(sv.orderLineId&&sv.status!=='rejected')for(const o of offers.filter(o=>o.orderLineId===sv.orderLineId&&o.status==='open')){o.status='filled';await db.put(key('offers',o.id),{...o,filledBy:sv.workerId,closedAt:now(),closedBy:actor.id,revision:o.revision+1});}}catch(e){errors.push({workerId:rec?.workerId||'',error:e.message||String(e)});}}
     return {saved,errors};}
   if(op==='save'){
     const kind=text(b.kind),input=b.record||{},saved=await saveEntity(db,actor,kind,input);
     if(kind==='assignments'&&saved.orderLineId&&saved.status!=='rejected')for(const o of (await rows(db,'offers')).filter(o=>o.orderLineId===saved.orderLineId&&o.status==='open'))await db.put(key('offers',o.id),{...o,status:'filled',filledBy:saved.workerId,closedAt:now(),closedBy:actor.id,revision:o.revision+1});
     if(kind!=='workers'||input.createAccess===false||saved.external)return {record:saved};
     const existing=(await rows(db,'users')).find(u=>u.workerId===saved.id&&u.active);
     if(existing)return {record:saved,access:{username:existing.username,existing:true}};
     const username=text(input.username,100).toLowerCase()||('emp-'+random().slice(0,12));
     if(!/^[a-z0-9@._+-]{3,100}$/.test(username))fail('Usuario incorrecto.');
     if(await db.get('office/username/'+username))fail('Ese usuario ya existe.',409);
     const u={id:uid(),username,name:saved.name,role:'worker',active:saved.active,workerId:saved.id,version:1,revision:1,createdAt:now(),...b.onboardingPasswordFields};
     await db.put(key('users',u.id),u);await db.put('office/username/'+username,u.id);
     await audit(db,actor,'create-access','users',u.id);
     return {record:saved,access:{username,password:b.onboardingPassword,existing:false}};
    }
    if(op==='workers-import'){
     const out=[];const workers=await rows(db,'workers'),users=await rows(db,'users');
     for(const r of b.importRows){
      let w=workers.find(x=>!x.archived&&loginName(x.name)===r.username);let created=false;
      if(!w){w=await saveEntity(db,actor,'workers',{name:r.name,phone:r.phone,active:true});workers.push(w);created=true;}
      else if(r.phone&&!w.phone){const nw={...w,phone:r.phone,revision:w.revision+1,updatedAt:now()};await db.put(key('workers',w.id),nw);w=nw;}
      const has=users.find(u=>u.workerId===w.id&&u.active);
      if(has){out.push({name:r.name,username:has.username,status:'existing'});continue;}
      const taken=await db.get('office/username/'+r.username);if(taken){out.push({name:r.name,username:r.username,status:'conflict'});continue;}
      const u={id:uid(),username:r.username,name:w.name,role:'worker',active:true,workerId:w.id,version:1,revision:1,createdAt:now(),...r.fields};
      await db.put(key('users',u.id),u);await db.put('office/username/'+r.username,u.id);users.push(u);await audit(db,actor,'create-access','users',u.id,'importación');
      out.push({name:r.name,username:r.username,status:created?'created':'access'});
     }
     return {results:out};
    }
    if(op==='availability-weekly'){
     if(actor.role==='manager')fail('La disponibilidad habitual solo la puede cambiar el propio trabajador.',403);
     const targetId=actor.workerId;
     if(!targetId)fail('No tienes ficha de trabajador.',403);await record(db,'workers',targetId);
     const input=b.days||{};const days={};
     for(const d of ['mon','tue','wed','thu','fri','sat','sun']){
      const raw=input[d]||{},shift=raw.morning!=null||raw.afternoon!=null||raw.night!=null;
      // Mañana = 08:00–16:00, tarde = 16:00–24:00, noche = 00:00–08:00 (madrugada de ese día). Se guardan también como horas.
      const a=shift?{slots:[...(raw.night?Array.from({length:8},(_,i)=>i):[]),...(raw.morning?Array.from({length:8},(_,i)=>8+i):[]),...(raw.afternoon?Array.from({length:8},(_,i)=>16+i):[])]}:raw,slots=Array.isArray(a.slots)?[...new Set(a.slots.map(Number))].sort((x,y)=>x-y):null;
      if(slots&&slots.some(h=>!Number.isInteger(h)||h<0||h>23))fail('La hora seleccionada debe ser válida.');
      const available=slots?slots.length>0:a.available===true;
      const start=slots?.length?String(slots[0]).padStart(2,'0')+':00':a.start?time(a.start):'08:00';
      const end=slots?.length?String(slots.at(-1)+1).padStart(2,'0')+':00':a.end?time(a.end):'23:00';
      if(start>=end)fail('Horario semanal incorrecto en '+d);
      days[d]={available,start,end,...(slots?{slots}:{}),...(shift?{morning:raw.morning===true,afternoon:raw.afternoon===true,night:raw.night===true}:{})};
     }
     const value={workerId:targetId,days,updatedAt:now(),updatedBy:actor.id};
     await db.put(key('weeklyAvailability',targetId),value);
     await audit(db,actor,'availability-weekly','workers',targetId);return {record:value};
    }
    if(op==='employee-profile'){
     const isMgr=actor.role==='manager',wid=isMgr?required(b.workerId,'el trabajador'):actor.workerId;
     if(!wid)fail('No tienes ficha de trabajador.',403);
     const allowed=['nationality','postalCode','city','province','country','shirtSize','drivingLicense','ownVehicle','languages','skills','education','contactNotes','preferredPhone',
      'firstName','lastName1','lastName2','docId','sex','birthDate','disability','streetType','streetName','number','stair','floor','door','district','phone2','mobile','email','ssn',
      'unemployment','availabilityKind','pantsSize','shoeSize','licenses','skillsTech','skillsPro','skillsGeneral'];
     const LOCKED=['firstName','lastName1','lastName2','docId','birthDate','ssn'];
     const input=b.record||{},old=await db.get(key('employeeProfiles',wid))||{};
     revision(old.revision?old:null,input);
     const update={};for(const field of allowed)if(Object.hasOwn(input,field)){if(!isMgr&&LOCKED.includes(field)&&old[field])continue;update[field]=Array.isArray(input[field])?input[field].slice(0,30).map(x=>text(x,100)).filter(Boolean):text(input[field],250);}
     if(Array.isArray(input.vehicles))update.vehicles=input.vehicles.slice(0,10).map(v=>({type:text(v?.type,40),seats:text(v?.seats,4),model:text(v?.model,80),plate:text(v?.plate,20).toUpperCase()})).filter(v=>v.type||v.model||v.plate);
     if(Array.isArray(input.langLevels))update.langLevels=input.langLevels.slice(0,20).map(v=>({lang:text(v?.lang,40),level:text(v?.level,20)})).filter(v=>v.lang);
     if(update.docId)update.docId=update.docId.toUpperCase().replace(/\s+/g,'');
     if(update.langLevels)update.languages=update.langLevels.map(l=>l.lang);
     const value={...old,...update,workerId:wid,revision:(old.revision||0)+1,updatedAt:now()};
     await db.put(key('employeeProfiles',wid),value);
     const w=await db.get(key('workers',wid));if(w){const patch={};if(update.mobile&&update.mobile!==w.phone)patch.phone=update.mobile;if(update.email&&update.email!==w.email)patch.email=update.email;if(update.docId&&!w.taxId)patch.taxId=update.docId;
      if(update.streetName){const adr=[value.streetType,value.streetName,value.number,value.floor&&value.floor+'º',value.door].filter(Boolean).join(' ')+(value.postalCode||value.city?', '+[value.postalCode,value.city].filter(Boolean).join(' '):'');if(adr!==w.address)patch.address=adr;}
      if(Object.keys(patch).length)await db.put(key('workers',wid),{...w,...patch,revision:(w.revision||0)+1,updatedAt:now()});}
     await audit(db,actor,'employee-profile','workers',wid);return {record:value};
    }
    if(op==='message-send'){
     const recipientId=text(b.recipientId),content=String(b.content||'').trim();
     if(!content&&!b.attachmentId)fail('Escribe el mensaje.');if(content.length>2000)fail('El mensaje supera 2000 caracteres.');
     if(actor.role!=='manager'){
      const recipient=await record(db,'users',recipientId);if(recipient.role!=='manager'||!recipient.active)fail('Solo puedes escribir a NOVA.',403);
     }else{const recipient=await record(db,'users',recipientId);if(!recipient.active)fail('Destinatario inactivo.');}
     if(recipientId===actor.id)fail('Selecciona otro destinatario.');
     const attachment=await chatAttachment(db,actor,b.attachmentId);
     let reply=null;if(b.replyTo){const o=await db.get(key('messages',text(b.replyTo,80)));if(o&&!o.archived&&((o.senderId===actor.id&&o.recipientId===recipientId)||(o.senderId===recipientId&&o.recipientId===actor.id))){const w=o.senderId===actor.id?actor:await db.get(key('users',o.senderId));reply=replyClip(o,w?.name);}}
     const id=uid(),value={id,senderId:actor.id,recipientId,content:text(content,2000),...(attachment?{attachment}:{}),...(reply?{reply}:{}),createdAt:now()};
     await db.put(key('messages',id),value);await audit(db,actor,'send','messages',id);return {record:value};
    }
    if(op==='chat-mute'){
     /* v107 · silenciar / activar avisos de un chat (solo para quien lo pide). */
     managerOnly(actor);const k=text(b.key,90);if(!k)fail('Chat no indicado.');
     const cur=(await db.get('office/chatMutes/'+actor.id))||{};cur[k]=b.muted===true;await db.put('office/chatMutes/'+actor.id,cur);return {chatMutes:cur};
    }
    if(op==='chat-delete'){
     /* v107 · borrar un chat (para todos) desde NOVA Office: privado, cliente o grupo de servicio. */
     managerOnly(actor);const k=text(b.key,90);if(!k)fail('Chat no indicado.');
     const dropFile=async a=>{if(!a?.id)return;const f=await db.get('office/chatFiles/'+a.id);if(f){for(let i=0;i<f.chunks;i++)await db.delete('office/chatfile/'+f.id+'/'+i);await db.delete('office/chatFiles/'+f.id);}};
     let n=0;
     if(k.startsWith('g:')){const sid=k.slice(2);for(const m of await rows(db,'groupMessages'))if(m.serviceId===sid){await dropFile(m.attachment);await db.delete(key('groupMessages',m.id));n++;}
      await db.put(key('hiddenGroups',sid),{serviceId:sid,hiddenAt:now(),hiddenBy:actor.id});}
     else if(k.startsWith('c:')||k.startsWith('cp:')){const priv=k.startsWith('cp:'),cid=k.slice(priv?3:2);for(const m of await rows(db,'clientMessages'))if(m.clientId===cid&&(m.managerId||'')===(priv?actor.id:'')){await dropFile(m.attachment);await db.delete(key('clientMessages',m.id));n++;}}
     else{const peer=await record(db,'users',k),mgr=new Set((await rows(db,'users')).filter(u=>u.role==='manager').map(u=>u.id));
      for(const m of await rows(db,'messages')){const hit=peer.role==='manager'?((m.senderId===actor.id&&m.recipientId===k)||(m.senderId===k&&m.recipientId===actor.id)):((m.senderId===k&&mgr.has(m.recipientId))||(m.recipientId===k&&mgr.has(m.senderId)));if(hit){await dropFile(m.attachment);await db.delete(key('messages',m.id));n++;}}}
     await audit(db,actor,'chat-delete','messages',k,n+' mensaje(s)');return {deleted:n};
    }
    if(op==='my-worker-profile'){
     /* v114 · crea (o devuelve) la ficha de trabajador del usuario de oficina para el «Modo trabajador». */
     managerOnly(actor);const u=await record(db,'users',actor.id);
     if(u.workerId){const w=await db.get(key('workers',u.workerId));if(w&&!w.archived)return {workerId:w.id,created:false};}
     const cats=await officeWorkerCategories(db);
     const w0=await saveEntity(db,actor,'workers',{name:u.name||u.username,specialty:cats[0],costRate:0,createAccess:false,phone:u.phone||'',email:u.email||'',categories:cats});
     const w={...w0,categories:cats,defaultCatsApplied:true,officeCatsApplied:true};await db.put(key('workers',w.id),w);
     await db.put(key('users',u.id),{...u,workerId:w.id,revision:(u.revision||0)+1,updatedAt:now()});
     await audit(db,actor,'worker-mode-link','users',u.id,'Ficha '+w.id);return {workerId:w.id,created:true};
    }
    if(op==='group-message-send'){
     const serviceId=text(b.serviceId),content=String(b.content||'').trim();
     if(!content&&!b.attachmentId)fail('Escribe el mensaje.');if(content.length>2000)fail('El mensaje supera 2000 caracteres.');
     const g=(await serviceGroups(db)).find(x=>x.serviceId===serviceId);
     if(!g)fail('Este servicio no tiene chat de grupo.',404);
     if(g.archived)fail('El chat de este servicio está archivado.',409);
     if(actor.role!=='manager'&&!g.heads.includes(actor.id))fail('En este grupo solo escriben el Crew Head y el equipo NOVA.',403);
     const attachment=await chatAttachment(db,actor,b.attachmentId);
     let reply=null;if(b.replyTo){const o=await db.get(key('groupMessages',text(b.replyTo,80)));if(o&&o.serviceId===serviceId)reply=replyClip(o,o.senderName||'');}
     const id=uid(),value={id,serviceId,senderId:actor.id,senderName:actor.name||'',senderRole:actor.role==='manager'?'office':'crewhead',content:text(content,2000),...(attachment?{attachment}:{}),...(reply?{reply}:{}),createdAt:now()};
     await db.put(key('groupMessages',id),value);await audit(db,actor,'send','groupMessages',id);return {record:value};
    }
    if(op==='crew-open')return await crewBridge.open(db,actor,b);
    if(op==='crew-snapshot')return b.mode==='put'?await crewBridge.put(db,actor,text(b.code,10),b.payload):await crewBridge.get(db,actor,text(b.code,10));
    if(op==='message-broadcast'){
     managerOnly(actor);const content=required(b.content,'el mensaje');if(content.length>2000)fail('El mensaje supera 2000 caracteres.');
     const audience=b.audience||{},type=text(audience.type,20),value=text(audience.value,200);
     const users=(await rows(db,'users')).filter(u=>u.active&&u.role==='worker'&&u.workerId);
     const workers=new Map((await rows(db,'workers')).filter(w=>!w.archived&&w.active!==false).map(w=>[w.id,w]));
     let label='';let targets=users.filter(u=>workers.has(u.workerId));
     if(type==='all')label='Todos los trabajadores';
     else if(type==='service'){const sv=await record(db,'services',value);const ids=new Set((await rows(db,'assignments')).filter(a=>a.serviceId===sv.id&&!a.archived&&a.status!=='rejected').map(a=>a.workerId));targets=targets.filter(u=>ids.has(u.workerId));label='Personal de '+sv.name;}
     else if(type==='contract'){if(!['fixed','eventual'].includes(value))fail('Tipo de contrato incorrecto.');targets=targets.filter(u=>{const c=workers.get(u.workerId).contractType||'eventual';return value==='eventual'?c==='eventual':c!=='eventual';});label=value==='eventual'?'Trabajadores eventuales':'Trabajadores fijos';}
     else if(type==='category'){if(!value)fail('Elige una categoría.');const norm=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,' ');targets=targets.filter(u=>norm(workers.get(u.workerId).specialty)===norm(value));label='Categoría '+value;}
     else fail('Elige a quién enviar el mensaje.');
     if(!targets.length)fail('No hay trabajadores con acceso en ese grupo.',409);
     if(targets.length>1500)fail('Demasiados destinatarios en un solo envío.');
     const broadcastId=uid(),createdAt=now();
     for(const u of targets){const id=uid();await db.put(key('messages',id),{id,senderId:actor.id,recipientId:u.id,content,createdAt,broadcastId,audience:label});}
     await audit(db,actor,'broadcast','messages',broadcastId);return {broadcastId,sent:targets.length,audience:label};
    }
    if(op==='incident-report'){
     const service=await record(db,'services',required(b.serviceId,'el servicio'));
     if(actor.role!=='manager')await canCoordinate(db,actor,service.id);
     if(service.archived)fail('Servicio archivado.');
     const workerId=text(b.workerId);if(workerId){
      const assigned=(await rows(db,'assignments')).filter(a=>a.workerId===workerId&&a.serviceId===service.id&&!a.archived);
      if(!assigned.length)fail('Trabajador ajeno al servicio.',403);
      if(actor.role!=='manager'){
        let permitted=false;for(const a of assigned){try{await canCoordinateAssignment(db,actor,a);permitted=true;break}catch{}}
        if(!permitted)fail('No coordinas el turno de este trabajador.',403);
      }
     }
     const type=INCIDENT_TYPES.includes(b.type)?b.type:'general',severity=['low','medium','high'].includes(b.severity)?b.severity:'medium';
     let assignmentId='',requestedCategoryId='',requestedCategory='',currentCategory='';
     if(type==='category_change'){
      if(!workerId)fail('Indica el trabajador para solicitar el cambio de categoría.');
      const target=await record(db,'assignments',required(b.assignmentId,'el turno del trabajador'));
      if(target.workerId!==workerId||target.serviceId!==service.id||target.archived)fail('Turno incorrecto para este trabajador.',403);
      if(actor.role!=='manager')await canCoordinateAssignment(db,actor,target);
      const tariff=(await tariffCatalog(db)).find(t=>t.id===text(b.requestedCategoryId)&&t.active!==false);
      if(!tariff)fail('Categoría solicitada no válida.');
      if(tariff.id===target.categoryId)fail('El trabajador ya tiene esa categoría.',409);
      assignmentId=target.id;requestedCategoryId=tariff.id;requestedCategory=tariff.name;currentCategory=target.role||target.categoryId||'';
     }
     /* v202 · retraso: hora a la que ha llegado y minutos tarde respecto a su entrada prevista */
     const late=type==='delay'&&workerId?await lateInfo(db,service.id,workerId,b.arrivedAt,b.serviceDate):{};
     if(type==='delay'&&workerId&&!late.arrivedAt)fail('Indica la hora a la que ha llegado.');
     const id=uid(),value={id,serviceId:service.id,workerId,type,severity,measure:text(b.measure,1000),assignmentId,requestedCategoryId,requestedCategory,currentCategory,description:required(b.description,'la incidencia').slice(0,2000),...late,status:'open',createdAt:now(),createdBy:actor.id,revision:1};aiKick=true;
     await db.put(key('incidents',id),value);await audit(db,actor,'incident-report','incidents',id);return {record:value};
    }
    if(op==='responsible-set'){
     managerOnly(actor);const kind=b.kind==='quotes'?'quotes':'services',field=kind==='quotes'?'preparedBy':'closedBy';
     const r=await record(db,kind,b.id);revision(r,b);
     const userId=text(b.userId);let name='';
     if(userId){const u=await record(db,'users',userId);if(!u.active||u.role!=='manager')fail('Elige un usuario de Gestoría.');name=u.name;}
     const value={...r,[field]:userId,[field+'Name']:name,revision:r.revision+1,updatedAt:now()};
     await db.put(key(kind,r.id),value);await audit(db,actor,field==='preparedBy'?'set-prepared-by':'set-closed-by',kind,r.id,name||'Sin asignar');return {record:value};
    }
    if(op==='history'){
     managerOnly(actor);const kind=b.kind==='quotes'?'quotes':'services',r=await record(db,kind,b.id),ids=new Set([r.id]);
     if(kind==='services'){for(const k of ['assignments','orderLines','serviceBlocks','serviceDays','invoices','incidents','quotes'])for(const x of await rows(db,k))if(x.serviceId===r.id)ids.add(x.id);}
     const workers=await rows(db,'workers'),assigns=await rows(db,'assignments');
     const out=[];for(const e of (await db.list({prefix:'office/audit/'})).values())if(ids.has(e.recordId)){const as=e.kind==='assignments'?assigns.find(a=>a.id===e.recordId):null;out.push({...e,subject:as?workers.find(w=>w.id===as.workerId)?.name||'':''});}
     return {entries:out.sort((x,y)=>y.time.localeCompare(x.time)).slice(0,400)};
    }
    if(op==='worker-admin'){
     managerOnly(actor);const w=await record(db,'workers',required(b.id,'el trabajador'));const v={...w};
     if(b.internalNotes!=null)v.internalNotes=text(b.internalNotes,3000);
     if(b.sanction!=null){const sc=b.sanction||{};v.sanction=sc.active?{active:true,until:sc.until?date(sc.until):'',reason:text(sc.reason,300),since:w.sanction?.active?w.sanction.since:now(),by:actor.name}:{active:false};}
     if(b.vetoedClients!=null){const clients=new Set((await rows(db,'clients')).map(c=>c.id));v.vetoedClients=[...new Set((Array.isArray(b.vetoedClients)?b.vetoedClients:[]).map(String).filter(id=>clients.has(id)))];}
     v.revision=(w.revision||0)+1;v.updatedAt=now();await db.put(key('workers',w.id),v);
     await audit(db,actor,'worker-admin','workers',w.id,[b.sanction!=null?(v.sanction.active?'bloqueado':'desbloqueado'):'',b.vetoedClients!=null?'vetos '+v.vetoedClients.length:'',b.internalNotes!=null?'notas':''].filter(Boolean).join(' · '));return {record:v};
    }
    if(op==='offer-create'){
     managerOnly(actor);const l=await record(db,'orderLines',required(b.orderLineId,'el puesto'));const service=await record(db,'services',l.serviceId);
     if(['completed','cancelled'].includes(service.status))fail('El servicio está cerrado.',409);
     if((await rows(db,'assignments')).some(a=>a.orderLineId===l.id&&!a.archived&&a.status!=='rejected'))fail('Ese puesto ya está cubierto.',409);
     const audience=['all','fixed','eventual','category','workers'].includes(b.audience)?b.audience:'all';
     const users=(await rows(db,'users')).filter(u=>u.active&&u.role==='worker'&&u.workerId),withAccess=new Set(users.map(u=>u.workerId));
     const tariff=(await tariffCatalog(db)).find(t=>t.id===l.categoryId),category=tariff?.name||l.role||'';
     const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
     let targets=(await rows(db,'workers')).filter(w=>w.active!==false&&!w.archived&&withAccess.has(w.id)&&!(w.sanction?.active&&(!w.sanction.until||w.sanction.until>=l.date))&&!(Array.isArray(w.vetoedClients)&&w.vetoedClients.includes(service.clientId)));
     const urgent=b.urgent===true||b.urgent==='true',fixed=w=>['indefinite','fixed_discontinuous'].includes(w.contractType);
     const hasCat=w=>effectiveCategories(w).some(c=>norm(c)===norm(category)||norm(c)===norm(tariff?.id))||(!(w.categories||[]).length&&norm(w.specialty)===norm(category));
     /* Nunca se ofrece a quien ya tiene un turno (de este u otro servicio) que se solape con este horario. */
     const from=Date.parse(l.date+'T'+l.start+':00Z'),to=Date.parse((l.endDate||l.date)+'T'+l.end+':00Z');
     const already=new Set((await rows(db,'assignments')).filter(a=>!a.archived&&a.status!=='rejected'&&from<Date.parse((a.endDate||a.date)+'T'+a.end+':00Z')&&to>Date.parse(a.date+'T'+a.start+':00Z')).map(a=>a.workerId));
     targets=targets.filter(w=>!already.has(w.id));
     if(urgent){/* Urgente: a todo el personal, tenga o no la categoría. */}
     else{
      if(audience==='fixed')targets=targets.filter(fixed);
      if(audience==='eventual')targets=targets.filter(w=>!fixed(w));
      if(audience==='workers'){const ids=new Set(Array.isArray(b.workerIds)?b.workerIds.map(String):[]);targets=targets.filter(w=>ids.has(w.id));}
      else targets=targets.filter(hasCat);
     }
     if(!targets.length)fail(urgent?'Todo el personal con acceso ya tiene otro turno en ese horario.':'No hay trabajadores con esta categoría en ese grupo (sin contar a quien ya trabaja en ese horario).',409);
     const id=uid(),v={id,orderLineId:l.id,serviceId:service.id,audience:urgent?'all':audience,targets:targets.map(w=>w.id),message:text(b.message,500),urgent,
      info:{serviceName:service.name,venue:l.locationName||service.venue,date:l.date,endDate:l.endDate||l.date,start:l.start,end:l.end,category,serviceType:l.serviceType||'',callTime:service.callTime||''},
      responses:{},status:'open',createdBy:actor.id,createdByName:actor.name,createdAt:now(),revision:1};
     await db.put(key('offers',id),v);await audit(db,actor,'offer-create','orderLines',l.id,category+' · '+targets.length+' trabajadores');return {record:v};
    }
    if(op==='vehicle-save'){
     managerOnly(actor);const v=b.record||{},old=v.id?await record(db,'vehicles',v.id):null;revision(old,v);
     const value={...old,id:old?.id||uid(),name:required(v.name,'el nombre').slice(0,80),plate:text(v.plate,20).toUpperCase(),type:['furgoneta','turismo','camion','otro'].includes(v.type)?v.type:'furgoneta',seats:v.seats===''||v.seats==null?null:number(v.seats,1,60),notes:text(v.notes,500),active:v.active!==false&&v.active!=='false',revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),updatedAt:now(),updatedBy:actor.id};
     await db.put(key('vehicles',value.id),value);await audit(db,actor,old?'vehicle-update':'vehicle-create','vehicles',value.id,value.name);return {record:value};
    }
    if(op==='vehicle-delete'){managerOnly(actor);const v=await record(db,'vehicles',required(b.id,'el vehículo'));const value={...v,archived:true,revision:v.revision+1,updatedAt:now()};await db.put(key('vehicles',v.id),value);await audit(db,actor,'vehicle-delete','vehicles',v.id,v.name);return {record:value};}
    if(op==='vehicle-book'){
     managerOnly(actor);const v=b.record||{},vehicle=await record(db,'vehicles',required(v.vehicleId,'el vehículo'));if(vehicle.archived||vehicle.active===false)fail('Vehículo no disponible.');
     const old=v.id?await record(db,'vehicleBookings',v.id):null;revision(old,v);
     const d=date(v.date),endDate=date(v.endDate||v.date),start=time(v.start||'00:00'),end=time(v.end||'23:59');
     if(endDate+'T'+end<=d+'T'+start)fail('El final de la reserva debe ser posterior al inicio.');
     let serviceId=text(v.serviceId),service=null;if(serviceId&&serviceId!=='other'){service=await record(db,'services',serviceId);}else serviceId='';
     const other=text(v.other,200);if(!serviceId&&!other)fail('Elige el servicio o escribe para qué es (otro).');
     const from=Date.parse(d+'T'+start+':00Z'),to=Date.parse(endDate+'T'+end+':00Z');
     const clash=(await rows(db,'vehicleBookings')).find(x=>!x.archived&&x.id!==old?.id&&x.vehicleId===vehicle.id&&from<Date.parse(x.endDate+'T'+x.end+':00Z')&&to>Date.parse(x.date+'T'+x.start+':00Z'));
     if(clash)fail(`${vehicle.name} ya está reservada ${clash.date===clash.endDate?dmy(clash.date):dmy(clash.date)+'–'+dmy(clash.endDate)} de ${clash.start} a ${clash.end}${clash.serviceName?' para '+clash.serviceName:clash.other?' ('+clash.other+')':''}.`,409);
     const value={...old,id:old?.id||uid(),vehicleId:vehicle.id,date:d,endDate,start,end,serviceId,serviceName:service?((service.ref?service.ref+' · ':'')+service.name):'',other:serviceId?'':other,driver:text(v.driver,120),notes:text(v.notes,500),revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),createdBy:old?.createdBy||actor.id,updatedAt:now()};
     await db.put(key('vehicleBookings',value.id),value);await audit(db,actor,old?'vehicle-booking-update':'vehicle-book','vehicles',vehicle.id,vehicle.name+' · '+dmy(d)+' '+start+'–'+end+' · '+(value.serviceName||value.other));return {record:value};
    }
    if(op==='assignment-vehicle'){managerOnly(actor);const a=await record(db,'assignments',required(b.id,'la asignación'));if(a.archived)fail('Asignación retirada.',409);const value={...a,revision:a.revision+1,updatedAt:now()};await syncAssignmentVehicle(db,actor,value,String(b.vehicleId||''));await db.put(key('assignments',a.id),value);await audit(db,actor,'assignment-vehicle','assignments',a.id,value.vehicle==='external'?'Vehículo externo':value.vehicle?'Vehículo propio':'Sin vehículo');return {record:value};}
    if(op==='vehicle-unbook'){managerOnly(actor);const x=await record(db,'vehicleBookings',required(b.id,'la reserva'));const value={...x,archived:true,revision:x.revision+1,updatedAt:now()};await db.put(key('vehicleBookings',x.id),value);await audit(db,actor,'vehicle-unbook','vehicles',x.vehicleId,dmy(x.date)+' '+x.start+'–'+x.end);return {record:value};}
    if(op==='service-delete'){
     managerOnly(actor);const s=await record(db,'services',required(b.id,'el servicio'));revision(s,b);
     const as=(await rows(db,'assignments')).filter(a=>a.serviceId===s.id&&!a.archived);
     const invs=(await rows(db,'invoices')).filter(i=>i.serviceId===s.id&&!i.archived);
     /* v69 · Con fichajes o liquidación se puede borrar confirmando (force). Con factura emitida, nunca: es un documento contable. */
     if(invs.some(i=>i.status!=='draft'))fail('Este servicio tiene una factura emitida: no se puede eliminar (anula antes la factura con una rectificativa).',409);
     if(!b.force&&(as.some(a=>a.checkIn)||s.settlementStatus==='confirmed'))fail('Este servicio tiene fichajes o liquidación. Confirma el borrado definitivo.',428);
     for(const i of invs)await db.put(key('invoices',i.id),{...i,archived:true,revision:(i.revision||0)+1,updatedAt:now()});
     const stamp=now(),arch=async(kind,r)=>db.put(key(kind,r.id),{...r,archived:true,revision:(r.revision||0)+1,updatedAt:stamp});
     for(const a of as){if(a.vehicle)await syncAssignmentVehicle(db,actor,{...a,archived:true},'');await arch('assignments',a);}
     for(const kind of ['orderLines','serviceBlocks','serviceDays','servicePlaces','serviceBlockOperators','offers'])for(const r of (await rows(db,kind)).filter(r=>r.serviceId===s.id&&!r.archived))await arch(kind,r);
     for(const r of (await rows(db,'vehicleBookings')).filter(r=>r.serviceId===s.id&&!r.archived))await arch('vehicleBookings',r);
     /* v78 · Al borrar el servicio, su presupuesto queda anulado (el cliente lo ve en Históricos). */
     for(const q of (await rows(db,'quotes')).filter(q=>q.serviceId===s.id&&!q.archived))await db.put(key('quotes',q.id),{...q,status:'cancelled',cancelledAt:stamp,serviceId:'',revision:(q.revision||0)+1,updatedAt:stamp});
     await arch('services',s);await audit(db,actor,'service-delete','services',s.id,(s.ref?s.ref+' · ':'')+s.name);return {};
    }
    if(op==='assignment-regularize'){
     managerOnly(actor);const a=await record(db,'assignments',required(b.id,'el turno'));
     const list=[...(a.regularizations||[])];
     if(b.removeId){const i=list.findIndex(r=>r.id===b.removeId);if(i<0)fail('Regularización no encontrada.',404);list.splice(i,1);}
     else{const amount=money(number(b.amount,-100000,100000));if(!amount)fail('Indica un importe distinto de 0.');list.push({id:uid(),concept:required(b.concept,'el concepto').slice(0,200),amount,by:actor.name,at:now()});}
     const value={...a,regularizations:list,revision:a.revision+1,updatedAt:now()};await db.put(key('assignments',a.id),value);
     const s=await db.get(key('services',a.serviceId));if(s?.settlementStatus==='confirmed'){const delta=regPay(value)-regPay(a);await db.put(key('services',s.id),{...s,settlementCost:money(Number(s.settlementCost||0)+delta),revision:s.revision+1});}
     await audit(db,actor,'regularization','assignments',a.id,b.removeId?'Regularización eliminada':list.at(-1).concept+' · '+list.at(-1).amount);return {record:value};
    }
    if(op==='client-delete'){
     managerOnly(actor);const c=await record(db,'clients',required(b.id,'el cliente'));
     if((await rows(db,'invoices')).some(i=>i.clientId===c.id&&!i.archived&&i.status!=='draft'))fail('Este cliente tiene facturas emitidas: no se puede eliminar. Desactívalo en su ficha.',409);
     const stamp=now(),arch=async(kind,r)=>db.put(key(kind,r.id),{...r,archived:true,revision:(r.revision||0)+1,updatedAt:stamp});
     for(const s of (await rows(db,'services')).filter(s=>s.clientId===c.id&&!s.archived)){
      for(const a of (await rows(db,'assignments')).filter(a=>a.serviceId===s.id&&!a.archived)){if(a.vehicle)await syncAssignmentVehicle(db,actor,{...a,archived:true},'');await arch('assignments',a);}
      for(const kind of ['orderLines','serviceBlocks','serviceDays','servicePlaces','serviceBlockOperators','offers','vehicleBookings','invoices'])for(const r of (await rows(db,kind)).filter(r=>r.serviceId===s.id&&!r.archived))await arch(kind,r);
      await arch('services',s);}
     for(const kind of ['quotes','clientRequests','invoices'])for(const r of (await rows(db,kind)).filter(r=>r.clientId===c.id&&!r.archived))await arch(kind,r);
     for(const u of (await rows(db,'users')).filter(u=>u.role==='client'&&u.clientId===c.id&&u.active))await db.put(key('users',u.id),{...u,active:false,version:(u.version||1)+1});
     await arch('clients',c);await audit(db,actor,'client-delete','clients',c.id,c.name);return {};
    }
    if(op==='diet-rate-set'){
     managerOnly(actor);const schedule=required(b.schedule,'la tarifa').slice(0,100);
     if(!(await tariffCatalog(db)).some(t=>(t.schedule||'Tarifa estándar 2026')===schedule))fail('Tarifa no encontrada.');
     const cur=await dietRatesFor(db,schedule),v={id:schedule,schedule,workerRate:b.workerRate==null||b.workerRate===''?cur.workerRate:money(number(b.workerRate,0,1000)),clientRate:b.clientRate==null||b.clientRate===''?cur.clientRate:money(number(b.clientRate,0,1000)),updatedAt:now(),updatedBy:actor.id};
     await db.put(key('dietRates',schedule),v);await audit(db,actor,'diet-rate-set','tariffs',schedule,'Dieta '+schedule+' · '+v.workerRate+' € / '+v.clientRate+' €');return {record:v};
    }
    if(op==='line-update'){
     managerOnly(actor);const l=await record(db,'orderLines',required(b.id,'el puesto'));const service=await record(db,'services',l.serviceId);
     if(service.settlementStatus==='confirmed'||service.archived)fail('Servicio liquidado o archivado.',409);
     const start=time(b.start||l.start),end=time(b.end||l.end),pause=number(b.pause??l.pause??0,0,24),diets=b.diets==null?!!l.diets:(b.diets===true||b.diets==='true'||b.diets==='1');
     const categoryId=text(b.categoryId)||l.categoryId,catChanged=categoryId!==l.categoryId;
     let tariff=null;if(catChanged){tariff=await tariffLookup(db,categoryId);if(!tariff||tariff.active===false)fail('Categoría no disponible.');if(service.tariffSchedule&&(tariff.schedule||'Tarifa estándar 2026')!==service.tariffSchedule)fail('Esta categoría no pertenece a la tarifa del servicio.',409);}
     /* v193 · si el fin es anterior al inicio, el puesto acaba al día siguiente (turno nocturno) */
     if(end===start)fail('El fin debe ser distinto del inicio.');checkShift(start,end,pause);
     const lEnd=end<start?new Date(Date.parse(l.date+'T12:00:00Z')+86400000).toISOString().slice(0,10):l.date;
     const nl={...l,start,end,endDate:lEnd,pause,diets,...(catChanged?{categoryId:tariff.id,role:String(tariff.name||'').toLocaleUpperCase('es-ES')}:{}),revision:l.revision+1,updatedAt:now(),updatedBy:actor.id};
     await db.put(key('orderLines',l.id),nl);
     const a=(await rows(db,'assignments')).find(x=>x.orderLineId===l.id&&!x.archived&&x.status!=='rejected');let assignment=null;
     if(a){const dc=b.dietCount!=null&&b.dietCount!==''?number(b.dietCount,0,3):(b.diets==null?Number(a.dietCount||0):(diets?Math.max(1,Number(a.dietCount||0)):0));
      assignment=await saveEntity(db,actor,'assignments',{...a,coordAt:{...(a.coordAt||{}),start:Date.now(),end:Date.now(),dietCount:Date.now()},start:a.checkOut?a.start:start,end:a.checkOut?a.end:end,...(a.checkOut?{}:{endDate:lEnd}),pause,dietCount:dc,...(catChanged?{categoryId:tariff.id,role:'',costRate:'',chargeRate:'',incrementPercent:''}:{}),revision:a.revision});}
     await audit(db,actor,'line-update','orderLines',l.id,(catChanged?'Categoría '+nl.role+' · ':'')+start+'–'+end+(diets?' · con dietas':' · sin dietas'));
     return {record:nl,assignment};
    }
    if(op==='offer-respond'){
     if(actor.role!=='worker'||!actor.workerId)fail('Solo trabajadores.',403);
     const o=await record(db,'offers',required(b.id,'la oferta'));if(!o.targets.includes(actor.workerId))fail('Esta oferta no es para ti.',403);
     if(o.status!=='open')fail(o.status==='filled'?'Este puesto ya está cubierto. ¡Gracias!':'Esta oferta ya no está disponible.',409);
     const answer=b.answer==='yes'?'yes':'no';
     const v={...o,responses:{...o.responses,[actor.workerId]:{answer,at:now(),name:actor.name}},revision:o.revision+1,updatedAt:now()};
     await db.put(key('offers',o.id),v);await audit(db,actor,'offer-'+answer,'orderLines',o.orderLineId);return {record:{id:o.id,status:v.status,myAnswer:answer}};
    }
    if(op==='offer-close'){
     managerOnly(actor);const o=await record(db,'offers',required(b.id,'la oferta'));
     const status=b.status==='filled'?'filled':'cancelled';
     const v={...o,status,filledBy:text(b.workerId),closedAt:now(),closedBy:actor.id,revision:o.revision+1};
     await db.put(key('offers',o.id),v);await audit(db,actor,'offer-'+status,'orderLines',o.orderLineId);return {record:v};
    }
    if(op==='activity-by-service'){
     managerOnly(actor);const limit=Math.min(60,Math.max(5,Number(b.limit)||20));
     const users=await rows(db,'users'),managers=new Set(users.filter(u=>u.role==='manager').map(u=>u.id));
     const services=(await rows(db,'services')).filter(x=>!x.archived).sort((x,y)=>String(y.createdAt||y.date).localeCompare(String(x.createdAt||x.date))).slice(0,limit);
     const related=new Map();const link=(id,sid)=>{if(id)related.set(id,sid);};
     for(const sv of services)link(sv.id,sv.id);
     const sids=new Set(services.map(x=>x.id));
     for(const k of ['quotes','assignments','orderLines','serviceBlocks','serviceDays','invoices','incidents','offers'])for(const x of await rows(db,k))if(sids.has(x.serviceId))link(x.id,x.serviceId);
     const quotes=await rows(db,'quotes'),clients=await rows(db,'clients'),workers=await rows(db,'workers'),assigns=await rows(db,'assignments');
     const groups=new Map(services.map(sv=>[sv.id,[]]));
     for(const e of (await db.list({prefix:'office/audit/'})).values()){if(!managers.has(e.actor))continue;const sid=related.get(e.recordId);if(!sid)continue;const as=e.kind==='assignments'?assigns.find(a=>a.id===e.recordId):null;groups.get(sid).push({time:e.time,name:e.name,action:e.action,kind:e.kind,detail:e.detail||'',subject:as?workers.find(w=>w.id===as.workerId)?.name||'':''});}
     const createdBy=list=>list.filter(x=>x.action==='create').sort((a,c)=>a.time.localeCompare(c.time))[0]?.name||'';
     return {groups:services.map(sv=>{const es=groups.get(sv.id).sort((x,y)=>y.time.localeCompare(x.time)),q=quotes.find(x=>x.serviceId===sv.id);
      return {service:{id:sv.id,name:sv.name,date:sv.date,endDate:sv.endDate,status:sv.status,client:clients.find(c=>c.id===sv.clientId)?.name||''},
       quote:q?{id:q.id,number:q.number||'',preparedBy:q.preparedByName||users.find(u=>u.id===q.preparedBy)?.name||''}:null,
       serviceCreatedBy:createdBy(es.filter(x=>x.kind==='services')),closedBy:sv.closedByName||'',count:es.length,entries:es.slice(0,40)};})};
    }
    if(op==='oncall-set'){
     managerOnly(actor);const from=date(b.from),to=date(b.to||b.from);if(to<from)fail('La fecha final es anterior a la inicial.');
     const userId=text(b.userId);let u=null;if(userId){u=await record(db,'users',userId);if(u.role!=='manager'||!u.active)fail('La guardia debe hacerla un usuario de Gestoría.');}
     const days=datesBetween(from,to);if(days.length>370)fail('Máximo un año de guardias a la vez.');
     const wd=Array.isArray(b.weekdays)&&b.weekdays.length?new Set(b.weekdays.map(Number)):null,out=[];
     for(const d of days){if(wd&&!wd.has(new Date(d+'T12:00:00Z').getUTCDay()))continue;const k=key('onCall',d),old=await db.get(k);
      if(!u){if(old)await db.delete(k);continue;}
      const v={id:d,date:d,userId:u.id,name:u.name,phone:text(b.phone,40),notes:text(b.notes,300),updatedBy:actor.id,updatedAt:now(),revision:(old?.revision||0)+1};await db.put(k,v);out.push(v);}
     await audit(db,actor,u?'oncall-set':'oncall-clear','onCall',from,(u?u.name:'Sin guardia')+' · '+from+(to!==from?' → '+to:''));return {records:out};
    }
    if(op==='geocode'||op==='client-geocode'){
     if(actor.role!=='manager'&&!(actor.role==='client'&&op==='client-geocode'))fail('Solo Gestoría.',403);
     const q=required(b.q,'la búsqueda').slice(0,200);if(q.length<3)return {results:[]};
     const gkey=env?.GOOGLE_MAPS_API_KEY;
     try{
      if(gkey){
       const r=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':gkey,'X-Goog-FieldMask':'places.displayName,places.formattedAddress,places.location'},body:JSON.stringify({textQuery:q,languageCode:'es',regionCode:'ES',pageSize:6})});
       const j=await r.json();if(!r.ok)throw new Error('google '+r.status+' '+(j.error?.message||''));
       return {provider:'google',results:(j.places||[]).slice(0,6).map(x=>({name:x.displayName?.text||'',address:x.formattedAddress||'',lat:x.location?.latitude,lng:x.location?.longitude}))};
      }
      const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=es&countrycodes=es,ad,pt,fr&q='+encodeURIComponent(q),{headers:{'User-Agent':'NOVA-Crew/1.0 (gestion de personal de eventos)','Accept':'application/json'}});
      if(!r.ok)throw new Error('geo '+r.status);const j=await r.json();
      return {provider:'osm',results:(Array.isArray(j)?j:[]).map(x=>{const a=x.address||{};const name=x.name||a.amenity||a.building||a.road||x.display_name.split(',')[0];const street=[a.road,a.house_number].filter(Boolean).join(' ');const city=a.city||a.town||a.village||a.municipality||'';return {name,address:[street,a.postcode,city].filter(Boolean).join(', ')||x.display_name,lat:Number(x.lat),lng:Number(x.lon)};})};
     }catch(e){fail('El buscador de direcciones no responde ahora. Escribe la dirección a mano.',503);}
    }
    if(op==='tariff-category-create'){
     managerOnly(actor);const catalog=await tariffCatalog(db),name=required(b.name,'el nombre de la categoría').slice(0,100).toLocaleUpperCase('es-ES');
     const schedules=[...new Set(catalog.map(t=>t.schedule||'Tarifa estándar 2026'))];if(!schedules.length)schedules.push('Tarifa estándar 2026');
     const workerRate=b.workerRate===''||b.workerRate==null?null:number(b.workerRate,0,1e5),clientRate=b.clientRate===''||b.clientRate==null?(workerRate==null?null:money(workerRate*2)):number(b.clientRate,0,1e6);
     const out=[];for(const sc of schedules){if(catalog.some(t=>(t.schedule||'Tarifa estándar 2026')===sc&&catKey(t.name)===catKey(name)))continue;
      const id='cat-'+uid(),v={id,name,group:text(b.group)||'Personalizado',schedule:sc,unit:b.unit==='day'?'day':'hour',minHours:number(b.minHours??0,0,24),workerRate,clientRate,incrementPercent:0,active:true,source:'custom',notes:'',revision:1,createdAt:now(),updatedAt:now()};
      await db.put(key('tariffs',id),v);out.push(v);}
     if(!out.length)fail('Esa categoría ya existe en todas las tarifas.',409);
     await audit(db,actor,'tariff-category-create','tariffs',out[0].id,name+' · '+out.length+' tarifas');return {records:out};
    }
    if(op==='tariff-category-delete'){
     managerOnly(actor);const catalog=await tariffCatalog(db),from=catKey(required(b.name,'la categoría'));
     const matches=catalog.filter(t=>catKey(t.name)===from);if(!matches.length)fail('Categoría no encontrada.',404);
     const open=(await rows(db,'orderLines')).filter(l=>!l.archived&&l.status!=='cancelled'&&matches.some(t=>t.id===l.categoryId)),svcs=await rows(db,'services');
     if(open.some(l=>{const sv=svcs.find(x=>x.id===l.serviceId);return sv&&!['completed','cancelled'].includes(sv.status)&&(sv.endDate||sv.date)>=now().slice(0,10);}))fail('Hay servicios en curso o futuros con puestos de esta categoría. Cámbialos antes de eliminarla.',409);
     for(const t of matches){const stored=await db.get(key('tariffs',t.id));await db.put(key('tariffs',t.id),{...(stored||t),archived:true,active:false,revision:((stored||t).revision||0)+1,updatedAt:now()});}
     await audit(db,actor,'tariff-category-delete','tariffs',matches[0].id,b.name+' · '+matches.length+' tarifas');return {count:matches.length};
    }
    if(op==='tariff-schedules-align'){
     /* v76 · Deja todas las tarifas con las mismas categorías: añade a cada tarifa las que le falten (precios por definir). */
     managerOnly(actor);const catalog=await tariffCatalog(db),schedules=[...new Set(catalog.map(t=>t.schedule||'Tarifa estándar 2026'))];
     const only=b.name?catKey(b.name):'';const byKey=new Map();for(const t of catalog)if(!byKey.has(catKey(t.name)))byKey.set(catKey(t.name),t);
     const out=[];for(const [k,t] of byKey){if(only&&k!==only)continue;for(const sc of schedules){if(catalog.some(x=>(x.schedule||'Tarifa estándar 2026')===sc&&catKey(x.name)===k))continue;
      const id='cat-'+uid(),v={id,name:t.name,group:t.group||'Personalizado',schedule:sc,unit:t.unit||'hour',minHours:t.minHours||0,workerRate:null,clientRate:null,incrementPercent:0,active:t.active!==false,source:'custom',notes:'',revision:1,createdAt:now(),updatedAt:now()};
      await db.put(key('tariffs',id),v);out.push(v);}}
     await audit(db,actor,'tariff-schedules-align','tariffs',out[0]?.id||'',out.length+' categorías añadidas');return {records:out};
    }
    if(op==='tariff-category-sync'){
     managerOnly(actor);const catalog=await tariffCatalog(db),from=catKey(required(b.name,'la categoría')),rename=text(b.newName).slice(0,100).toLocaleUpperCase('es-ES');
     const matches=catalog.filter(t=>catKey(t.name)===from);if(!matches.length)fail('Categoría no encontrada.',404);
     for(const t of matches){const v={...t,...(rename?{name:rename}:{}),...(b.group!=null?{group:text(b.group)||'Personalizado'}:{}),...(b.unit?{unit:b.unit==='day'?'day':'hour'}:{}),...(b.minHours!=null&&b.minHours!==''?{minHours:number(b.minHours,0,24)}:{}),...(b.active!=null?{active:b.active===true}:{}),revision:(t.revision||0)+1,updatedAt:now()};await db.put(key('tariffs',t.id),v);}
     await audit(db,actor,'tariff-category-sync','tariffs',matches[0].id,b.name+(rename?' → '+rename:''));return {count:matches.length};
    }
    if(op==='coord-day-close'){
     if(actor.role!=='worker'||!actor.workerId)fail('Solo coordinadores.',403);
     const service=await record(db,'services',required(b.serviceId,'el servicio')),day=date(b.date),id=service.id+'_'+day+'_'+actor.id;
     const old=await db.get(key('coordClosures',id));if(old&&!old.archived)fail('Ya cerraste este día.',409);
     const mine=[];for(const a of (await rows(db,'assignments')).filter(a=>a.serviceId===service.id&&!a.archived&&a.status!=='rejected'&&assignmentDates(a).includes(day))){try{await canCoordinateAssignment(db,actor,a);mine.push(a);}catch{}}
     if(!mine.length)fail('No coordinas a nadie en este servicio ese día.',403);
     const open=mine.filter(a=>a.checkIn&&!a.checkOut&&!a.noShow);
     if(open.length)fail('Hay '+open.length+' persona(s) sin hora de fin. Regístrala antes de cerrar.',409);
     const unrated=mine.filter(needsRating);if(unrated.length)fail('Falta valorar a '+unrated.length+' persona(s). Pon sus valoraciones antes de cerrar el día.',409);
     const value={id,serviceId:service.id,date:day,assignmentIds:mine.map(a=>a.id),closedBy:actor.id,closedByName:actor.name,closedAt:now(),summary:{assigned:mine.length,attended:mine.filter(a=>a.checkIn).length,absent:mine.filter(a=>!a.checkIn).length},revision:(old?.revision||0)+1};
     await db.put(key('coordClosures',id),value);await audit(db,actor,'coord-day-close','services',service.id,day+' · '+mine.length+' personas');return {record:value};
    }
    if(op==='coord-day-reopen'){
     managerOnly(actor);const c=await record(db,'coordClosures',required(b.id,'el cierre'));
     await db.put(key('coordClosures',c.id),{...c,archived:true,reopenedBy:actor.id,reopenedAt:now(),revision:c.revision+1});await audit(db,actor,'coord-day-reopen','services',c.serviceId,c.date+' · '+c.closedByName);return {};
    }
    if(op==='crew-day-close'){
     if(actor.role!=='worker'||!actor.workerId)fail('Solo el Crew Head cierra el día.',403);
     const service=await record(db,'services',required(b.serviceId,'el servicio')),day=date(b.date);
     if(!(await crewHeadDays(db,actor)).has(service.id+'|'+day))fail('Solo el Crew Head asignado a este servicio y día puede cerrarlo.',403);
     const closureKey=key('crewDayClosures',service.id+'_'+day);
     if(await db.get(closureKey))fail('Este día ya está cerrado.',409);
     const staff=(await rows(db,'assignments')).filter(a=>a.serviceId===service.id&&!a.archived&&a.status!=='rejected'&&assignmentDates(a).includes(day));
     const open=staff.filter(a=>a.checkIn&&!a.checkOut&&!a.noShow);
     if(open.length)fail('Hay '+open.length+' fichaje(s) sin salida. Regístralos antes de cerrar el día.',409);
     const value={id:service.id+'_'+day,serviceId:service.id,date:day,closedBy:actor.id,closedByName:actor.name,closedAt:now(),notes:text(b.notes,2000),summary:{assigned:staff.length,attended:staff.filter(a=>a.checkIn).length,absent:staff.filter(a=>!a.checkIn).length},revision:1};
     await db.put(closureKey,value);await audit(db,actor,'crew-day-close','services',service.id);return {record:value};
    }
    if(op==='crew-day-reopen'){
     managerOnly(actor);const service=await record(db,'services',required(b.serviceId,'el servicio')),day=date(b.date);
     const closureKey=key('crewDayClosures',service.id+'_'+day);if(!await db.get(closureKey))fail('El día no está cerrado.',409);
     await db.delete(closureKey);await audit(db,actor,'crew-day-reopen','services',service.id);return {};
    }
    if(op==='worker-incident'){
     /* v217 · el trabajador sube una incidencia desde NOVA Crew: de un servicio, general, con compañeros o de la app. NOVA IA la filtra y avisa a la oficina si importa. */
     if(!actor.workerId)fail('No tienes ficha de trabajador.',403);
     const scope=['service','general','colleagues','software'].includes(b.scope)?b.scope:'general';
     let serviceId='';if(b.serviceId){const mine=(await rows(db,'assignments')).some(a=>a.workerId===actor.workerId&&a.serviceId===b.serviceId&&!a.archived);if(!mine)fail('Solo puedes elegir tus servicios.',403);serviceId=(await record(db,'services',b.serviceId)).id;}
     if(scope==='service'&&!serviceId)fail('Elige el servicio.');
     /* v219 · archivos adjuntos (fotos o PDF, hasta 5) */
     const fileIds=[...new Set([...(Array.isArray(b.fileIds)?b.fileIds:[]),b.photoId].map(x=>text(x,80)).filter(Boolean))].slice(0,5);for(const fid of fileIds){const d=await db.get(key('documents',fid));if(!d||d.workerId!==actor.workerId)fail('Archivo no válido.');}const photoId=fileIds[0]||'';
     const type=scope==='colleagues'?'colleagues':scope==='software'?'software':'general';
     const id=uid(),value={id,source:'worker',scope,serviceId,workerId:'',reporterWorkerId:actor.workerId,type,severity:'medium',colleague:scope==='colleagues'?text(b.colleague,120):'',device:scope==='software'?text(b.device,200):'',photoId,fileIds,description:required(b.description,'qué ha pasado').slice(0,2000),status:'open',createdAt:now(),createdBy:actor.id,revision:1};
     aiKick=true;await db.put(key('incidents',id),value);await audit(db,actor,'worker-incident','incidents',id,type);return {record:value};
    }
    if(op==='incident-ai-answer'){
     /* v202 · respuesta del coordinador a la pregunta del bot NOVA IA: se guarda y la incidencia se vuelve a analizar */
     const inc=await record(db,'incidents',required(b.id,'la incidencia'));
     if(inc.createdBy!==actor.id&&actor.role!=='manager')fail('Solo quien registró la incidencia puede responder.',403);
     if(inc.ai?.state!=='asked')fail('Esta incidencia ya no espera respuesta.',409);
     const answer=required(b.answer,'la respuesta').slice(0,1500);
     const value={...inc,ai:{...inc.ai,answer,answeredAt:now(),answeredBy:actor.id,state:'answered'},revision:(inc.revision||1)+1};
     await db.put(key('incidents',inc.id),value);await audit(db,actor,'incident-ai-answer','incidents',inc.id);aiKick=true;return {record:value};
    }
    if(op==='incident-resolve'){
     managerOnly(actor);const incident=await record(db,'incidents',b.id);revision(incident,b);
     if(incident.status==='resolved')return {record:incident};
     const value={...incident,status:'resolved',resolvedAt:now(),resolvedBy:actor.id,revision:incident.revision+1};
     await db.put(key('incidents',value.id),value);await audit(db,actor,'incident-resolve','incidents',value.id);return {record:value};
    }
    if(op==='employee-photo-upload'){
     if(actor.role!=='manager'&&!actor.workerId)fail('No tienes ficha de trabajador.',403);
     if(actor.role==='manager'&&b.workerId)await record(db,'workers',text(b.workerId));
     const mime=b.mime==='image/png'?'image/png':b.mime==='image/jpeg'?'image/jpeg':null;
     if(!mime)fail('La foto debe ser JPEG o PNG.');
     const content=String(b.content||'');
     if(!/^[A-Za-z0-9+/]+={0,2}$/.test(content)||content.length%4!==0||content.length>1400000)fail('La foto debe ocupar menos de 1 MB.');
     const head=atob(content.slice(0,64));
     if((mime==='image/jpeg'&&!head.startsWith('\xff\xd8\xff'))||(mime==='image/png'&&!head.startsWith('\x89PNG')))fail('Contenido de imagen no válido.');
     const workerId=actor.role==='manager'&&b.workerId?text(b.workerId):actor.workerId;if(!workerId)fail('Indica el trabajador.');const old=await db.get(key('employeePhotos',workerId));
     if(old)for(let i=0;i<old.chunks;i++)await db.delete('office/photoData/'+workerId+'/'+i);
     const chunks=Math.ceil(content.length/60000);for(let i=0;i<chunks;i++)await db.put('office/photoData/'+workerId+'/'+i,content.slice(i*60000,(i+1)*60000));
     await db.put(key('employeePhotos',workerId),{workerId,mime,chunks,updatedAt:now()});
     await audit(db,actor,'employee-photo','workers',workerId);return {ok:true};
    }
    if(op==='course-save'){
     managerOnly(actor);const id=text(b.id)||'course-'+uid(),old=(await allCourses(db)).find(c=>c.id===id);
     const fileId=text(b.fileId);let file=old?.file||null;
     if(b.removeFile)file=null;if(fileId){const meta=await db.get('office/courseFiles/'+fileId);if(!meta)fail('La presentación no se ha subido entera. Vuelve a subirla.');file={id:meta.id,name:meta.name,size:meta.size,kind:meta.kind};}
     const workerRows=await rows(db,'workers'),workers=new Set(workerRows.map(w=>w.id));
     const kind=KINDS.includes(b.kind)?b.kind:(old?.kind||'online');if(old?.default&&kind!=='online')fail('El curso de Montaje y eventos es online.');
     const catalog=new Map((await tariffCatalog(db)).filter(t=>t.active!==false).map(t=>[categoryKey(t.name),t.name]));
     const categories=[...new Set((Array.isArray(b.categories)?b.categories:[]).map(c=>catalog.get(categoryKey(c))).filter(Boolean))].slice(0,20);
     const appt=kind==='online'?{date:'',start:'',end:'',place:'',address:''}:{date:date(required(b.date,'la fecha')),start:/^\d{2}:\d{2}$/.test(b.start||'')?b.start:'',end:/^\d{2}:\d{2}$/.test(b.end||'')?b.end:'',place:text(b.place,160),address:text(b.address,300)};
     const prevAssigned=old?new Set(workerRows.filter(w=>assignedTo(old,w.id,w)).map(w=>w.id)):new Set();
     const value={...(old||{}),id,kind,categories,...appt,name:required(b.name,'el nombre del curso').slice(0,140),description:text(b.description,2000),assignAll:old?.default?true:b.assignAll===true,workerIds:(Array.isArray(b.workerIds)?b.workerIds:[]).map(String).filter(w=>workers.has(w)),
      passScore:Math.max(10,Math.min(100,Math.round(Number(b.passScore)||70))),questions:normalizeQuestions(b.questions,fail),file,active:b.active!==false,default:!!old?.default,createdAt:old?.createdAt||now(),updatedAt:now(),updatedBy:actor.id,revision:(old?.revision||0)+1};
     if(kind==='online'&&!value.questions.length)fail('Añade al menos una pregunta al test.');
     if(kind!=='online'){value.questions=[];value.file=b.removeFile?null:value.file;}
     await db.put(key('courses',id),value);
     /* avisa a quien se le acaba de asignar (cita médica, formación presencial o curso) */
     const fresh=workerRows.filter(w=>!w.archived&&assignedTo(value,w.id,w)&&!prevAssigned.has(w.id)).map(w=>w.id);
     if(fresh.length&&value.active!==false){const us=(await rows(db,'users')).filter(u=>u.workerId&&fresh.includes(u.workerId)&&u.active!==false).map(u=>u.id);
      const when=value.date?' · '+value.date.split('-').reverse().join('/')+(value.start?' '+value.start:''):'';
      if(us.length)extraNotes.push({userIds:us,title:kind==='medical'?'🩺 Cita médica'+when:kind==='presencial'?'🎓 Formación presencial'+when:'🎓 Nuevo curso de formación',body:value.name+(value.place?' · '+value.place:''),url:'/empleado#formacion',tag:'course-'+id});}await audit(db,actor,old?'course-update':'course-create','courses',id,value.name);return {record:value};
    }
    if(op==='course-delete'){
     managerOnly(actor);const id=required(b.id,'el curso');if(id===DEFAULT_COURSE_ID)fail('El curso de Montaje y eventos es obligatorio y no se puede borrar.',409);
     const c=await record(db,'courses',id);await db.put(key('courses',id),{...c,archived:true,updatedAt:now()});await audit(db,actor,'course-delete','courses',id,c.name);return {};
    }
    if(op==='course-upload'){
     managerOnly(actor);const index=Math.floor(Number(b.index)),total=Math.floor(Number(b.total));
     if(!(total>=1&&total*PART<=Math.ceil(MAX_COURSE_FILE*4/3)+PART&&index>=0&&index<total))fail('La presentación puede ocupar como máximo 40 MB.');
     const name=required(b.name,'el nombre del archivo').replace(/[\r\n/\\]/g,'_').slice(0,160),kind=fileKind(name);if(!kind)fail('Sube la presentación en PowerPoint (.pptx) o PDF.');
     const id=index===0?'cf-'+uid():text(b.uploadId);if(!/^cf-[\w-]+$/.test(id))fail('Subida incorrecta.');
     const content=String(b.content||'');
     if(index===0){const head=atob(content.slice(0,8));if((kind==='pdf'&&!head.startsWith('%PDF'))||(kind==='pptx'&&!head.startsWith('PK')))fail('El archivo no parece una presentación válida.');}
     const chunks=await storePart(db,{id,index,total,content},fail);
     if(chunks!=null){const size=(total-1)*PART*3/4+Math.floor(content.length*3/4)-(content.endsWith('==')?2:content.endsWith('=')?1:0);await db.put('office/courseFiles/'+id,{id,name,size,chunks,kind,createdAt:now(),by:actor.id});return {fileId:id,done:true,name,size,kind};}
     return {uploadId:id,done:false};
    }
    if(op==='course-view'||op==='course-submit'||op==='course-rsvp'){
     if(!actor.workerId)fail('No tienes ficha de trabajador.',403);
     const me=await db.get(key('workers',actor.workerId)),c=(await allCourses(db)).find(x=>x.id===text(b.courseId));if(!c||!assignedTo(c,actor.workerId,me))fail('Curso no asignado.',403);
     const rid=actor.workerId+'_'+c.id,old=await db.get(key('courseResults',rid))||{id:rid,courseId:c.id,workerId:actor.workerId,attempts:[]};
     if(op==='course-view'){const v={...old,viewedAt:old.viewedAt||now()};await db.put(key('courseResults',rid),v);return {record:v};}
     if(op==='course-rsvp'){if(c.kind==='online')fail('Este curso no tiene cita.');const v={...old,rsvp:b.going===false?'no':'yes',rsvpAt:now()};await db.put(key('courseResults',rid),v);await audit(db,actor,'course-rsvp','courses',c.id,v.rsvp);return {record:v};}
     if(c.kind&&c.kind!=='online')fail('Esta formación se completa con la asistencia.');
     const g=grade(c,b.answers),at=now();
     const v={...old,viewedAt:old.viewedAt||at,attempts:[...(old.attempts||[]),{at,score:g.score,passed:g.passed}].slice(-20),bestScore:Math.max(old.bestScore||0,g.score),passedAt:old.passedAt||(g.passed?at:'')};
     await db.put(key('courseResults',rid),v);await audit(db,actor,'course-test','courses',c.id,g.score+'%');
     let unlocked=[];if(g.passed&&me){const nw=unlockCategories(me,c);if(nw){unlocked=nw.categories.filter(x=>!(me.categories||[]).includes(x));await db.put(key('workers',me.id),nw);}}
     return {record:v,result:{...g,unlocked}};
    }
    if(op==='course-attendance'){
     /* v206 · formación presencial / cita médica: Gestoría marca quién asistió; al asistir se abren las categorías del curso */
     managerOnly(actor);const c=(await allCourses(db)).find(x=>x.id===text(b.courseId));if(!c||c.kind==='online')fail('Formación no encontrada.',404);
     const w=await record(db,'workers',required(b.workerId,'el trabajador'));if(!assignedTo(c,w.id,w))fail('Este trabajador no tiene esta formación asignada.',409);
     const rid=w.id+'_'+c.id,old=await db.get(key('courseResults',rid))||{id:rid,courseId:c.id,workerId:w.id,attempts:[]},at=now();
     const v=b.attended===false?{...old,attendedAt:'',passedAt:'',noShowAt:at}:{...old,attendedAt:at,passedAt:old.passedAt||at,noShowAt:''};
     await db.put(key('courseResults',rid),v);let unlocked=[];if(b.attended!==false){const nw=unlockCategories(w,c);if(nw){unlocked=nw.categories.filter(x=>!(w.categories||[]).includes(x));await db.put(key('workers',w.id),nw);}}
     await audit(db,actor,'course-attendance','courses',c.id,w.name+(b.attended===false?' · no asistió':' · asistió'));return {record:v,unlocked};
    }
    if(op==='training-ack'){
     if(!actor.workerId)fail('No tienes ficha de trabajador.',403);
     const doc=await record(db,'documents',b.documentId);
     if(doc.workerId!==actor.workerId||doc.type!=='training')fail('Formación no asignada.',403);
     const id=actor.workerId+'_'+doc.id,old=await db.get(key('trainingAcks',id));
     if(old)return {record:old};
     const value={id,workerId:actor.workerId,documentId:doc.id,acknowledgedAt:now()};
     await db.put(key('trainingAcks',id),value);await audit(db,actor,'training-ack','documents',doc.id);return {record:value};
    }
    
    
    
    
    if(op==='service-block-lead-update'){
      fail('El tipo de servicio y el equipo del bloque no se cambian desde aquí. El Crew Head solo ajusta horarios o abre una incidencia.',403);
      const block=await record(db,'serviceBlocks',b.id);revision(block,b);
      const permitted=(await rows(db,'serviceBlockOperators')).some(o=>o.blockId===block.id&&o.userId===actor.id&&o.kind==='crew_head'&&!o.archived);
      if(!permitted)fail('No eres Crew Head de este bloque.',403);
      const service=await record(db,'services',block.serviceId);
      if(block.archived||service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Turno cerrado.',409);
      const serviceType=required(b.serviceType,'el tipo de servicio'),team=text(b.team,100);
      const value={...block,serviceType,team,revision:block.revision+1,updatedAt:now()};
      await db.put(key('serviceBlocks',block.id),value);
      const slots=(await rows(db,'orderLines')).filter(l=>l.blockId===block.id&&!l.archived);
      for(const slot of slots)await db.put(key('orderLines',slot.id),{...slot,serviceType,team,revision:slot.revision+1});
      await audit(db,actor,'crew-head-block-update','serviceBlocks',block.id);
      return {record:value};
    }
    if(op==='block-coordinator-set'){
      managerOnly(actor);const block=await record(db,'serviceBlocks',required(b.blockId,'el bloque'));
      if(block.archived)fail('Bloque archivado.',409);
      const service=await record(db,'services',block.serviceId);
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
      const userId=text(b.userId);let u=null;
      if(userId){u=await record(db,'users',userId);if(!u.active||u.role!=='worker'||!u.workerId)fail('El coordinador debe ser un trabajador con acceso a la app.',403);
       const days=datesBetween(block.date,block.endDate||block.date);
       if(!(await rows(db,'assignments')).some(a=>a.workerId===u.workerId&&a.serviceId===service.id&&!a.archived&&a.status!=='rejected'&&assignmentDates(a).some(d=>days.includes(d))))fail('Solo puede coordinar alguien asignado a este servicio ese día.',409);}
      const v={...block,coordinatorId:u?.id||'',revision:block.revision+1,updatedAt:now()};await db.put(key('serviceBlocks',block.id),v);
      for(const o of (await rows(db,'serviceBlockOperators')).filter(o=>o.blockId===block.id&&o.kind==='coordinator'&&!o.archived))await db.put(key('serviceBlockOperators',o.id),{...o,archived:true,revision:o.revision+1});
      await audit(db,actor,'block-coordinator-set','serviceBlocks',block.id,u?u.name:'Sin coordinador');return {record:v};
    }
    if(op==='service-block-operator-save'){
      const input=b.record||{},block=await record(db,'serviceBlocks',required(input.blockId,'el bloque'));
      if(block.archived)fail('Bloque archivado.',409);
      const service=await record(db,'services',block.serviceId);
      if(service.archived||service.status==='completed'||service.status==='cancelled'||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
      const operators=await rows(db,'serviceBlockOperators');
      const leadAllowed=actor.role==='worker'&&operators.some(o=>o.blockId===block.id&&o.userId===actor.id&&o.kind==='crew_head'&&!o.archived);
      if(actor.role!=='manager'&&!leadAllowed)fail('Solo el gestor o el Crew Head autorizado para este bloque puede añadir coordinadores.',403);
      const kind=actor.role==='manager'&&input.kind==='crew_head'?'crew_head':'coordinator';
      const worker=await record(db,'users',required(input.userId,'el trabajador'));
      if(!worker.active||worker.role!=='worker'||!worker.workerId)fail('El coordinador debe ser un trabajador activo.',403);
      if(leadAllowed&&actor.role!=='manager'){
        const slots=(await rows(db,'orderLines')).filter(l=>l.blockId===block.id&&!l.archived);
        const assigned=await rows(db,'assignments');
        if(!assigned.some(a=>a.workerId===worker.workerId&&!a.archived&&slots.some(l=>l.id===a.orderLineId)))fail('El nuevo coordinador debe formar parte del personal asignado a tu bloque.',403);
      }
      const existing=operators.find(o=>o.blockId===block.id&&o.userId===worker.id&&!o.archived);
      if(existing){if(existing.kind===kind)return {record:existing};if(actor.role!=='manager')fail('El Crew Head no puede cambiar niveles de permisos.',403);const v={...existing,kind,revision:existing.revision+1};await db.put(key('serviceBlockOperators',existing.id),v);await audit(db,actor,'block-operator-update','serviceBlockOperators',v.id);return {record:v};}
      const value={id:uid(),blockId:block.id,serviceId:block.serviceId,userId:worker.id,kind,revision:1,createdAt:now()};
      await db.put(key('serviceBlockOperators',value.id),value);await audit(db,actor,'block-operator-add','serviceBlockOperators',value.id);return {record:value};
    }
    if(op==='service-block-operator-remove'){
      const old=await record(db,'serviceBlockOperators',b.id);revision(old,b);
      const block=await record(db,'serviceBlocks',old.blockId),operators=await rows(db,'serviceBlockOperators');
      const leadAllowed=actor.role==='worker'&&operators.some(o=>o.blockId===block.id&&o.userId===actor.id&&o.kind==='crew_head'&&!o.archived);
      if(actor.role!=='manager'&&!(leadAllowed&&old.kind==='coordinator'))fail('No tienes permiso para retirar este coordinador.',403);
      const value={...old,archived:true,revision:old.revision+1};
      await db.put(key('serviceBlockOperators',old.id),value);await audit(db,actor,'block-operator-remove','serviceBlockOperators',old.id);return {record:value};
    }
    if(op==='service-coordinator-save'){
      managerOnly(actor);const input=b.record||{},service=await record(db,'services',required(input.serviceId,'el servicio'));
      if(service.archived||service.settlementStatus==='confirmed')fail('Servicio no editable.',409);
      const user=await record(db,'users',required(input.userId,'el coordinador'));if(!user.active||user.role!=='worker'||!user.workerId)fail('Solo un trabajador puede coordinar servicios.',409);
      const prev=(await rows(db,'serviceCoordinators')).find(x=>x.serviceId===service.id&&x.userId===user.id&&!x.archived);
      if(prev)return {record:prev};
      const value={id:uid(),serviceId:service.id,userId:user.id,createdAt:now(),revision:1};
      await db.put(key('serviceCoordinators',value.id),value);await audit(db,actor,'coordinator-add','serviceCoordinators',value.id);return {record:value};
    }
    if(op==='service-coordinator-delete'){
      managerOnly(actor);const value=await record(db,'serviceCoordinators',b.id);revision(value,b);
      const service=await record(db,'services',value.serviceId);if(service.settlementStatus==='confirmed')fail('Servicio liquidado.',409);
      await db.put(key('serviceCoordinators',value.id),{...value,archived:true,revision:value.revision+1});
      await audit(db,actor,'coordinator-remove','serviceCoordinators',value.id);return {};
    }
    if(op==='service-block-save'){
      managerOnly(actor);const input=b.record||{},service=await record(db,'services',required(input.serviceId,'el servicio'));
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio no editable.',409);
      const old=input.id?await record(db,'serviceBlocks',input.id):null;revision(old,input);
      if(old&&old.serviceId!==service.id)fail('No puedes mover un bloque a otro servicio.');
      /* v42 · el bloque (LOAD IN, SHOW CALL…) no tiene horario propio: cada puesto lleva el suyo. */
      const d=date(input.date);
      const nextDay=x=>new Date(Date.parse(x+'T12:00:00Z')+86400000).toISOString().slice(0,10);
      const shift=(st,en)=>{const s0=time(st||'08:00'),e0=time(en||'18:00');return {start:s0,end:e0,endDate:e0<=s0?nextDay(d):d};};
      const cats=!old&&Array.isArray(b.categories)?b.categories:[];
      const spans=cats.map(c=>shift(c.start||input.start,c.end||input.end));
      const start=old?old.start:(spans.length?spans.map(x=>x.start).sort()[0]:time(input.start||'08:00')),end=old?old.end:(spans.length?spans.map(x=>x.end).sort().slice(-1)[0]:time(input.end||'18:00'));
      const last=old?(old.date===d?(old.endDate||d):d):(spans.some(x=>x.endDate!==d)?nextDay(d):d);
      const placeId=text(input.placeId),coordinatorId=text(input.coordinatorId);
      if(placeId){const place=await record(db,'servicePlaces',placeId);if(place.serviceId!==service.id||place.archived)fail('Ubicación ajena al servicio.');}
      if(coordinatorId){const u=await record(db,'users',coordinatorId);if(!u.active||u.role!=='worker'||!u.workerId)fail('El coordinador debe tener una ficha de trabajador.',409);}
      const serviceType=required(input.serviceType,'el tipo de servicio'),team=text(input.team);
      const slots=old?(await rows(db,'orderLines')).filter(l=>l.blockId===old.id&&!l.archived&&l.status!=='cancelled'):[];
      const changed=old&&['date','placeId'].some(k=>String(({date:d,placeId})[k])!==String(old[k]));
      if(changed){
        const assigned=await rows(db,'assignments');
        if(slots.some(l=>assigned.some(a=>a.orderLineId===l.id&&!a.archived&&a.status!=='rejected')))
          fail('Este bloque ya tiene personal asignado. Cambia los turnos individuales antes de mover sus fechas o ubicación.',409);
      }
      const value={...old,id:old?.id||uid(),serviceId:service.id,date:d,endDate:last,start,end,serviceType,team,placeId,coordinatorId,notes:text(input.notes,1500),...svcExtras(input,old),revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),updatedAt:now()};
      await db.put(key('serviceBlocks',value.id),value);
      for(const slot of slots){
        const moved=slot.date!==d,updated={...slot,...(moved?{date:d,endDate:(slot.endDate&&slot.endDate!==slot.date)?nextDay(d):d}:{}),serviceType,team,placeId,coordinatorId,revision:slot.revision+1};
        await db.put(key('orderLines',slot.id),updated);
      }
      const dates=[d],existingDays=await rows(db,'serviceDays');
      for(const x of dates)if(!existingDays.some(v=>v.serviceId===service.id&&v.date===x&&!v.archived)){
        const dayValue={id:uid(),serviceId:service.id,date:x,name:'Jornada',revision:1};
        await db.put(key('serviceDays',dayValue.id),dayValue);
      }
      await db.put(key('services',service.id),{...service,date:d<service.date?d:service.date,endDate:last>service.endDate?last:service.endDate,revision:service.revision+1,updatedAt:now()});
      if(!old){
        const categories=Array.isArray(b.categories)?b.categories:[];
        if(categories.length<1||categories.length>50)fail('Añade entre 1 y 50 categorías al bloque.');
        const count=categories.reduce((n,c)=>n+Number(c.quantity||0),0);
        if(count>200||count<1)fail('Máximo 200 puestos por bloque.');
        const created=[];
        for(const [ci,item] of categories.entries()){
          const amount=number(item.quantity,1,200);if(!Number.isInteger(amount))fail('Número de puestos incorrecto.');const sp=spans[ci];
          for(let i=0;i<amount;i++){
            const slot=await saveEntity(db,actor,'orderLines',{serviceId:service.id,categoryId:item.categoryId,
              serviceType,team,placeId,coordinatorId,date:d,endDate:sp.endDate,start:sp.start,end:sp.end,pause:item.pause??input.pause??0,diets:item.diets===true||item.diets==='true',notes:input.notes||''});
            const linked={...slot,blockId:value.id};await db.put(key('orderLines',slot.id),linked);created.push(linked);
          }
        }
        await audit(db,actor,'block-create','serviceBlocks',value.id);return {record:value,positions:created};
      }
      await audit(db,actor,'block-update','serviceBlocks',value.id);return {record:value};
    }
    if(op==='line-delete'){
      managerOnly(actor);const l=await record(db,'orderLines',required(b.id,'el puesto')),service=await record(db,'services',l.serviceId);
      if(['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('El servicio está cerrado.',409);
      const as=(await rows(db,'assignments')).filter(a=>a.orderLineId===l.id&&!a.archived);
      if(as.some(a=>a.checkIn))fail('Este puesto tiene fichajes. No se puede eliminar.',409);
      const stamp=now();
      for(const a of as){if(a.vehicle)await syncAssignmentVehicle(db,actor,{...a,archived:true},'');await db.put(key('assignments',a.id),{...a,archived:true,revision:a.revision+1,updatedAt:stamp});await audit(db,actor,'archive','assignments',a.id,'puesto eliminado');}
      await db.put(key('orderLines',l.id),{...l,archived:true,status:'cancelled',revision:l.revision+1,updatedAt:stamp});
      for(const o of (await rows(db,'offers')).filter(o=>o.orderLineId===l.id&&o.status==='open'))await db.put(key('offers',o.id),{...o,status:'cancelled',closedAt:stamp,revision:o.revision+1});
      await audit(db,actor,'line-delete','orderLines',l.id,(l.role||'')+' '+l.date+' '+l.start+'–'+l.end);return {};
    }
    if(op==='service-block-add-positions'){
      managerOnly(actor);const block=await record(db,'serviceBlocks',b.blockId),service=await record(db,'services',block.serviceId);
      if(block.archived||service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Bloque cerrado.',409);
      const categories=Array.isArray(b.categories)?b.categories:[];
      if(categories.length<1||categories.length>50)fail('Añade una categoría.');
      const positions=[];let total=0;
      let handA=null;
      for(const cat of categories){
        /* v105 · puesto de RESERVA: se crea como HAND A; si al liquidar sigue siendo reserva se paga y factura a 3 h. */
        const reserve=cat.reserve===true||cat.reserve==='true';
        if(reserve&&!handA){const sch=service.tariffSchedule||'Tarifa estándar 2026',cats=(await tariffCatalog(db)).filter(t=>t.active!==false&&roleKey(t.name)==='handa');handA=cats.find(t=>(t.schedule||'Tarifa estándar 2026')===sch)||cats[0];if(!handA)fail('No hay categoría HAND A en la tarifa para crear puestos de reserva.');}
        const quantity=number(cat.quantity,1,200);if(!Number.isInteger(quantity))fail('Cantidad incorrecta.');
        total+=quantity;if(total>200)fail('Máximo 200 puestos de una vez.');
        const cs=time(cat.start||block.start||'08:00'),ce=time(cat.end||block.end||'18:00'),ced=ce<=cs?new Date(Date.parse(block.date+'T12:00:00Z')+86400000).toISOString().slice(0,10):block.date;
        for(let i=0;i<quantity;i++){
          const raw=await saveEntity(db,actor,'orderLines',{serviceId:service.id,categoryId:reserve?handA.id:cat.categoryId,
            serviceType:block.serviceType,team:block.team,placeId:block.placeId,coordinatorId:block.coordinatorId,
            date:block.date,endDate:ced,start:cs,end:ce,pause:cat.pause??0,diets:cat.diets===true||cat.diets==='true'});
          const value={...raw,blockId:block.id,...(reserve?{reserve:true}:{})};await db.put(key('orderLines',value.id),value);positions.push(value);
        }
      }
      {const all=(await rows(db,'orderLines')).filter(l=>l.blockId===block.id&&!l.archived&&l.status!=='cancelled');if(all.length){const nb={...block,start:all.map(l=>l.start).sort()[0],end:all.map(l=>l.end).sort().slice(-1)[0],endDate:all.map(l=>l.endDate||l.date).sort().slice(-1)[0],revision:block.revision+1,updatedAt:now()};await db.put(key('serviceBlocks',block.id),nb);}}
      await audit(db,actor,'block-add-positions','serviceBlocks',block.id);return {positions};
    }
    if(op==='order-line-reserve'){
     /* v105 · marcar o quitar «reserva» en un puesto (antes de liquidar). */
     managerOnly(actor);const ln=await record(db,'orderLines',required(b.id,'el puesto'));const sv=await record(db,'services',ln.serviceId);
     if(sv.settlementStatus==='confirmed')fail('El servicio ya está liquidado.',409);
     const value={...ln,reserve:b.reserve===true,revision:(ln.revision||0)+1,updatedAt:now()};await db.put(key('orderLines',ln.id),value);
     await audit(db,actor,b.reserve===true?'reserve-on':'reserve-off','orderLines',ln.id);return {record:value};
    }
    if(op==='service-block-delete'){
      managerOnly(actor);const block=await record(db,'serviceBlocks',b.id);revision(block,b);
      const slots=(await rows(db,'orderLines')).filter(l=>l.blockId===block.id&&!l.archived&&l.status!=='cancelled');
      const assignments=await rows(db,'assignments');
      if(slots.some(l=>assignments.some(a=>a.orderLineId===l.id&&!a.archived&&a.status!=='rejected')))fail('Este bloque tiene trabajadores asignados.',409);
      for(const l of slots)await db.put(key('orderLines',l.id),{...l,archived:true,revision:l.revision+1});
      await db.put(key('serviceBlocks',block.id),{...block,archived:true,revision:block.revision+1});
      await audit(db,actor,'block-delete','serviceBlocks',block.id);return {};
    }
    if(op==='service-place-save'){
      managerOnly(actor);
      const input=b.record||{},service=await record(db,'services',required(input.serviceId,'el servicio'));
      if(service.archived||service.status==='cancelled'||service.settlementStatus==='confirmed')fail('Servicio no editable.',409);
      const old=input.id?await record(db,'servicePlaces',input.id):null;revision(old,input);
      if(old&&old.serviceId!==service.id)fail('No se puede cambiar una ubicación de servicio.');
      const lat=input.lat===''||input.lat==null?null:number(input.lat,-90,90);
      const lng=input.lng===''||input.lng==null?null:number(input.lng,-180,180);
      if((lat==null)!==(lng==null))fail('Introduce latitud y longitud juntas.');
      const mapsUrl=text(input.mapsUrl,700);
      if(mapsUrl){
        let url;try{url=new URL(mapsUrl)}catch{fail('Enlace de Maps no válido.');}
        if(url.protocol!=='https:'||!['www.google.com','google.com','maps.google.com','maps.app.goo.gl','www.google.es','google.es','www.google.co.uk','google.co.uk','www.google.fr','google.fr'].includes(url.hostname))fail('Introduce un enlace HTTPS de Google Maps.');
      }
      const value={...old,id:old?.id||uid(),serviceId:service.id,
        name:required(input.name,'el nombre de la ubicación'),address:text(input.address,500),
        mapsUrl,lat,lng,radiusMeters:number(input.radiusMeters??500,100,5000),
        revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),updatedAt:now()};
      await db.put(key('servicePlaces',value.id),value);await audit(db,actor,old?'place-update':'place-create','servicePlaces',value.id);
      return {record:value};
    }
    if(op==='service-place-delete'){
      managerOnly(actor);const place=await record(db,'servicePlaces',b.id);revision(place,b);
      const service=await record(db,'services',place.serviceId);
      if(service.settlementStatus==='confirmed')fail('Servicio liquidado.',409);
      if((await rows(db,'orderLines')).some(l=>l.placeId===place.id&&!l.archived&&l.status!=='cancelled'))fail('Esta ubicación tiene puestos asociados. Reasígnalos antes de eliminarla.',409);
      const value={...place,archived:true,revision:place.revision+1};await db.put(key('servicePlaces',place.id),value);
      await audit(db,actor,'place-delete','servicePlaces',place.id);return {record:value};
    }
    if(op==='service-day-save'){
      managerOnly(actor);
      const input=b.record||{},service=await record(db,'services',required(input.serviceId,'el servicio'));
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio no editable.',409);
      const d=date(input.date),old=input.id?await record(db,'serviceDays',input.id):null;revision(old,input);
      if(old&&old.serviceId!==service.id)fail('No se pueden mover jornadas entre servicios.');
      if(old&&old.date!==d&&(await rows(db,'orderLines')).some(l=>l.serviceId===service.id&&l.date===old.date&&!l.archived&&l.status!=='cancelled'))fail('La jornada tiene puestos: cambia primero sus fechas.',409);
      if((await rows(db,'serviceDays')).some(x=>x.id!==old?.id&&x.serviceId===service.id&&x.date===d&&!x.archived))fail('Esa jornada ya existe.',409);
      const value={...old,id:old?.id||uid(),serviceId:service.id,date:d,name:text(input.name,140)||'Jornada',notes:text(input.notes,800),revision:(old?.revision||0)+1};
      await db.put(key('serviceDays',value.id),value);
      const serviceNew={...service,date:d<service.date?d:service.date,endDate:d>service.endDate?d:service.endDate,revision:service.revision+1,updatedAt:now()};
      await db.put(key('services',service.id),serviceNew);
      await audit(db,actor,old?'day-update':'day-create','serviceDays',value.id);return {record:value,service:serviceNew};
    }
    if(op==='service-day-delete'){
      managerOnly(actor);const value=await record(db,'serviceDays',b.id);revision(value,b);
      const service=await record(db,'services',value.serviceId);if(service.settlementStatus==='confirmed')fail('Servicio liquidado.',409);
      /* v118 · solo se bloquea si hay alguien asignado; los puestos vacíos (y sus bloques) se borran con la jornada. */
      const dayLines=(await rows(db,'orderLines')).filter(l=>l.serviceId===service.id&&l.date===value.date&&!l.archived&&l.status!=='cancelled');
      const taken=new Set((await rows(db,'assignments')).filter(a=>!a.archived&&a.status!=='rejected').map(a=>a.orderLineId));
      if(dayLines.some(l=>taken.has(l.id)))fail('Esta jornada tiene trabajadores asignados. Quítalos primero.',409);
      for(const l of dayLines)await db.put(key('orderLines',l.id),{...l,archived:true,revision:(l.revision||0)+1,updatedAt:now()});
      for(const bk of (await rows(db,'serviceBlocks')).filter(x=>x.serviceId===service.id&&x.date===value.date&&!x.archived))await db.put(key('serviceBlocks',bk.id),{...bk,archived:true,revision:(bk.revision||0)+1,updatedAt:now()});
      for(const o of (await rows(db,'offers')).filter(o=>o.status==='open'&&dayLines.some(l=>l.id===o.orderLineId)))await db.put(key('offers',o.id),{...o,status:'cancelled',updatedAt:now()});
      await db.put(key('serviceDays',value.id),{...value,archived:true,revision:value.revision+1});
      await audit(db,actor,'day-delete','serviceDays',value.id);return {};
    }
    
    if(op==='quote-plan-save')return await quotePlanSave(db,actor,b.record||{});
    if(op==='tariff-schedule-create'){
      managerOnly(actor);
      const name=required(b.name,'el nombre de la tarifa').slice(0,100);
      const catalog=await tariffCatalog(db);
      if(catalog.some(t=>(t.schedule||'Tarifa estándar 2026').toLowerCase()===name.toLowerCase()))fail('Ya existe una tarifa con este nombre.',409);
      const source=text(b.source)||'Tarifa estándar 2026',base=catalog.filter(t=>(t.schedule||'Tarifa estándar 2026')===source);const increase=Number(b.increasePercent??0);if(!Number.isFinite(increase)||increase<=-100||increase>500)fail('El incremento debe estar entre -99 % y 500 %.');const applyTo=['client','worker','both'].includes(b.applyTo)?b.applyTo:'client';
      if(!base.length)fail('No hay categorías de la tarifa de origen.',409);
      if(base.length>100)fail('La tarifa supera 100 categorías.');
      const created=[];
      for(const item of base){
        const id='cat-'+uid(),v={...item,id,schedule:name,source:'custom',workerRate:item.workerRate==null?null:money(item.workerRate*(applyTo==='client'?1:1+increase/100)),clientRate:item.clientRate==null?null:money(item.clientRate*(applyTo==='worker'?1:1+increase/100)),revision:1,createdAt:now(),updatedAt:now()};
        await db.put(key('tariffs',id),v);created.push(v);
      }
      {const dr=await dietRatesFor(db,source);await db.put(key('dietRates',name),{id:name,schedule:name,workerRate:money(dr.workerRate*(applyTo==='client'?1:1+increase/100)),clientRate:money(dr.clientRate*(applyTo==='worker'?1:1+increase/100)),updatedAt:now()});}
      await audit(db,actor,'tariff-schedule-create','tariffs',created[0].id);
      return {records:created};
    }
    
    if(op==='service-create'){
      return await serviceCreateCore(db,actor,b);
    }
    if(op==='order-line-bulk'){
     managerOnly(actor);const count=number(b.quantity,1,100),created=[];
     for(let i=0;i<count;i++)created.push(await saveEntity(db,actor,'orderLines',b.record||{}));
     return {records:created};
    }
   if(op==='archive'){
    managerOnly(actor);const kind=text(b.kind);if(!['clients','workers','services','assignments','quotes','invoices','orderLines','externalCompanies'].includes(kind))fail('Tipo incorrecto.');const r=await record(db,kind,b.id);revision(r,b);
    if(kind==='invoices'&&r.status!=='draft')fail('Una factura emitida no se puede eliminar ni archivar.',409);
    if(kind==='quotes'&&r.invoiceId)fail('Este presupuesto ya está facturado: no se puede eliminar.',409);
    if(kind==='orderLines'&&(await rows(db,'assignments')).some(a=>a.orderLineId===r.id&&!a.archived&&a.status!=='rejected'))fail('Retira la asignación antes de eliminar la plaza.',409);
     if(kind==='assignments'&&(r.checkIn||(await record(db,'services',r.serviceId)).settlementStatus==='confirmed'))fail('No se puede retirar una asignación fichada o liquidada.',409);
    if(kind==='workers'){
     /* v58 · Archivar un trabajador = darlo de baja: pasa a Históricos (conserva su historial) y pierde el acceso. */
     const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(new Date());
     const future=(await rows(db,'assignments')).filter(a=>a.workerId===r.id&&!a.archived&&a.status!=='rejected'&&!a.checkIn&&(a.endDate||a.date)>=today);
     if(future.length)fail('Tiene '+future.length+(future.length===1?' turno pendiente':' turnos pendientes')+'. Retíralo de esos servicios antes de archivarlo.',409);
     const stamp=now();await db.put(key('workers',r.id),{...r,active:false,leftAt:stamp,endDate:r.endDate||today,revision:r.revision+1,updatedAt:stamp});
     for(const u of (await rows(db,'users')).filter(u=>u.workerId===r.id&&u.active))await db.put(key('users',u.id),{...u,active:false,version:(u.version||1)+1,revision:(u.revision||0)+1,updatedAt:stamp});
     await audit(db,actor,'archive','workers',r.id,'baja → históricos');return {};
    }
    if(kind==='clients'&&(await rows(db,'services')).some(s=>s.clientId===r.id&&!s.archived))fail('El cliente tiene servicios. Desactívalo en su ficha.',409);
    if(kind==='services'&&(await rows(db,'assignments')).some(a=>a.serviceId===r.id&&!a.archived))fail('Retira primero las asignaciones o cancela el servicio.',409);
    if(kind==='assignments'&&r.vehicle)await syncAssignmentVehicle(db,actor,{...r,archived:true},'');
    await db.put(key(kind,r.id),{...r,archived:true,revision:r.revision+1,updatedAt:now()});await audit(db,actor,'archive',kind,r.id);return {};
   }
   if(op==='user'){
    managerOnly(actor);const input=b.record||{},old=input.id?await record(db,'users',input.id):null;revision(old,input);
    const username=required(input.username,'el usuario').toLowerCase();if(!/^[a-z0-9@._+-]{3,100}$/.test(username))fail('Usa un usuario o correo válido.');
    const existing=await db.get('office/username/'+username);if(existing&&existing!==old?.id)fail('Ese usuario ya existe.',409);
    const role=input.role;if(!['manager','worker'].includes(role))fail('Solo existen los roles Gestor y Trabajador.');
    if(role==='worker'&&!input.workerId)fail('Vincula el usuario a una ficha de trabajador.');if(input.workerId)await record(db,'workers',input.workerId);
    const all=await rows(db,'users');if(input.workerId&&all.some(u=>u.id!==old?.id&&u.workerId===input.workerId&&u.active))fail('El trabajador ya tiene un usuario activo.',409);
    const active=input.active!==false;if(old?.role==='manager'&&(!active||role!=='manager')&&!all.some(u=>u.id!==old.id&&u.role==='manager'&&u.active))fail('Debe quedar al menos un gestor activo.',409);
    const fields=input.password?b.passwordFields:null;
    if(!old&&!fields)fail('Introduce la contraseña inicial.');
    const u={...old,...fields,id:old?.id||uid(),username,name:text(input.workerId)?upperName(required(input.name,'el nombre')):required(input.name,'el nombre'),role,active,workerId:text(input.workerId),version:(old?.version||0)+1,revision:(old?.revision||0)+1,createdAt:old?.createdAt||now()};
    if(old&&old.username!==username)await db.delete('office/username/'+old.username);await db.put('office/username/'+username,u.id);await db.put(key('users',u.id),u);await audit(db,actor,'user','users',u.id);return {record:cleanUser(u)};
   }
   /* v156 · objetivo mensual bruto de los fijos indefinidos (para el seguimiento y las propuestas) */
   if(op==='fixed-target'){managerOnly(actor);const amount=number(b.amount,0,20000);await db.put('office/system/fixedTarget',{amount,updatedAt:now(),by:actor.id});await audit(db,actor,'fixed-target','settings','fixedTarget');return {record:{amount}};}
   if(op==='settings'){
    managerOnly(actor);const old=await settings(db);revision(old.revision?old:null,b.record||{});const s=b.record||{};
    const prefix=required(s.invoicePrefix,'la serie');if(!/^[A-Za-z0-9-]{1,15}$/.test(prefix))fail('La serie solo admite letras, números y guiones.');
    const value={name:required(s.name,'la razón social'),taxId:required(s.taxId,'el NIF'),address:required(s.address,'la dirección'),email:text(s.email),phone:text(s.phone),iban:text(s.iban,60),invoicePrefix:prefix,vat:number(s.vat,0,100),paymentDays:termDays(s.paymentDays),footer:text(s.footer,3000),staffNotice:text(s.staffNotice,1500),emergencyPhone:text(s.emergencyPhone,40),revision:(old.revision||0)+1};await db.put('office/settings',value);await audit(db,actor,'settings','settings','company');return {};
   }
   if(op==='confirm'){
    const a=await record(db,'assignments',b.id);revision(a,b);if(actor.role!=='manager'&&a.workerId!==actor.workerId)fail('Solo puedes responder a tus asignaciones.',403);
    if(a.archived)fail('Asignación retirada.',409);if(!['confirmed','rejected'].includes(b.status))fail('Respuesta incorrecta.');
    if(actor.role!=='manager'&&a.status==='confirmed'&&b.status==='rejected')fail('Ya confirmaste este turno. Usa «No puedo asistir» e indica el motivo.',409);
    /* v92 · rechazar exige motivo (y justificante opcional). Si había marcado disponibilidad y era una asignación directa (no urgente ni oferta a un grupo), cuenta como «servicio rechazado». */
    let extra={};
    if(actor.role!=='manager'&&b.status==='rejected'){
     const category=required(b.category,'el motivo'),reason=required(b.reason,'la explicación del motivo').slice(0,1000);
     const proofId=text(b.proofId);if(proofId){const d=await db.get(key('documents',proofId));if(!d||d.workerId!==actor.workerId)fail('Justificante no válido.');}
     const fromOffer=(await rows(db,'offers')).some(o=>o.orderLineId&&o.orderLineId===a.orderLineId);
     extra={rejectCategory:text(category,60),rejectReason:reason,rejectProofId:proofId,rejectedAt:now(),rejectedWhileAvailable:!fromOffer&&await workerWasAvailable(db,a.workerId,a.date)};
     const mgr=(await rows(db,'users')).filter(u=>u.role==='manager'&&u.active);const sv=await db.get(key('services',a.serviceId));
     for(const m of mgr){const id=uid();await db.put(key('messages',id),{id,senderId:actor.id,recipientId:m.id,content:'❌ Rechaza el turno '+(sv?.name||'')+' del '+dmy(a.date)+' ('+a.start+'–'+a.end+'). Motivo: '+extra.rejectCategory+' — '+reason+(proofId?' · Adjunta justificante':' · Sin justificante')+(extra.rejectedWhileAvailable?' · Había marcado disponibilidad':''),createdAt:now()});break;}
    }
    await db.put(key('assignments',a.id),{...a,...extra,status:b.status,revision:a.revision+1,updatedAt:now()});await audit(db,actor,b.status,'assignments',a.id,extra.rejectReason||'');return {};
   }
   if(op==='assignment-withdraw'){
    /* v73 · Solicitud de baja de un turno confirmado. El turno NO se quita: la oficina lo revisa y decide.
       Por teléfono a guardia si faltan menos de 48 h, o si hoy es fin de semana y el turno es como tarde el lunes. */
    const a=await record(db,'assignments',required(b.id,'el turno'));if(!actor.workerId||a.workerId!==actor.workerId)fail('Solo puedes darte de baja de tus turnos.',403);
    if(a.archived||a.status==='rejected')fail('Este turno ya no está asignado.',409);if(a.checkIn)fail('Ya has fichado en este turno.',409);
    if(a.withdrawRequested)fail('Ya has enviado una solicitud de baja para este turno. Se está revisando.',409);
    if(withdrawNeedsCall(a,Date.now()))fail('Con menos de 48 h de antelación, o en fin de semana para un turno de hasta el lunes, tienes que avisar por teléfono a guardia: '+ON_CALL_PHONE+'.',409);
    const category=required(b.category,'el motivo'),reason=required(b.reason,'la explicación del motivo').slice(0,1000);
    const proofId=text(b.proofId);if(proofId){const d=await db.get(key('documents',proofId));if(!d||d.workerId!==actor.workerId)fail('Justificante no válido.');}
    const stamp=now(),value={...a,withdrawProofId:proofId,withdrawRequested:true,withdrawCategory:text(category,60),withdrawReason:reason,withdrawRequestedAt:stamp,revision:a.revision+1,updatedAt:stamp};
    await db.put(key('assignments',a.id),value);
    const s=await db.get(key('services',a.serviceId)),w=await db.get(key('workers',a.workerId));
    const alert={id:uid(),type:'withdrawal',proofId,status:'open',assignmentId:a.id,workerId:a.workerId,serviceId:a.serviceId,date:a.date,start:a.start,end:a.end,role:a.role,category:value.withdrawCategory,reason,createdAt:stamp};
    await db.put(key('staffAlerts',alert.id),alert);
    const mgr=(await rows(db,'users')).find(u=>u.role==='manager'&&u.active);
    if(mgr){const id=uid();await db.put(key('messages',id),{id,senderId:actor.id,recipientId:mgr.id,content:'⚠️ SOLICITUD DE BAJA: no podré asistir a '+(s?.name||'servicio')+' el '+dmy(a.date)+' ('+a.start+'–'+a.end+', '+(a.role||'')+'). Motivo: '+value.withdrawCategory+' — '+reason,createdAt:stamp});}
    await audit(db,actor,'withdraw-request','assignments',a.id,value.withdrawCategory+': '+reason.slice(0,120)+(w?' · '+w.name:''));aiKick=true;return {record:value};
   }
   if(op==='withdraw-proof'){
    /* v216 · el trabajador adjunta el justificante que le pide NOVA IA (o uno nuevo) */
    const al=await record(db,'staffAlerts',required(b.id,'la baja'));if(!actor.workerId||al.workerId!==actor.workerId)fail('No es tu baja.',403);
    if(!['open','removed'].includes(al.status))fail('Esta baja ya está resuelta.',409);
    const proofId=required(text(b.proofId),'el justificante'),d=await db.get(key('documents',proofId));if(!d||d.workerId!==actor.workerId)fail('Justificante no válido.');
    const v={...al,proofId,proofAddedAt:now(),...(al.ai&&!al.ai.needProof&&al.status==='open'?{ai:{...al.ai,at:''}}:{})};await db.put(key('staffAlerts',al.id),v);
    const cur=await db.get(key('assignments',al.assignmentId));if(cur)await db.put(key('assignments',cur.id),{...cur,withdrawProofId:proofId,revision:cur.revision+1,updatedAt:now()});
    await audit(db,actor,'withdraw-proof','staffAlerts',al.id,d.name);aiKick=true;return {record:{id:v.id,proofId}};
   }
   if(op==='assignment-withdraw-cancel'){
    const a=await record(db,'assignments',required(b.id,'el turno'));if(!actor.workerId||a.workerId!==actor.workerId)fail('Solo puedes gestionar tus turnos.',403);
    if(!a.withdrawRequested||a.status==='rejected')fail('No hay ninguna solicitud de baja pendiente.',409);
    const stamp=now(),value={...a,withdrawRequested:false,revision:a.revision+1,updatedAt:stamp};await db.put(key('assignments',a.id),value);
    for(const al of (await rows(db,'staffAlerts')).filter(x=>x.assignmentId===a.id&&x.status==='open'))await db.put(key('staffAlerts',al.id),{...al,status:'cancelled',resolvedAt:stamp,resolvedBy:actor.name});
    await audit(db,actor,'withdraw-cancel','assignments',a.id,'');return {record:value};
   }
   if(op==='staff-alert-resolve'){managerOnly(actor);const al=await record(db,'staffAlerts',required(b.id,'el aviso'));return await resolveStaffAlert(db,actor,al,b.status,b.note);}
   if(op==='qr-issue'){
    const a=await record(db,'assignments',b.id);if(!actor.workerId||a.workerId!==actor.workerId||a.archived)fail('Solo puedes generar tu propio QR.',403);
    const service=await record(db,'services',a.serviceId);if(service.archived||['completed','cancelled'].includes(service.status)||a.checkOut||a.status==='rejected')fail('La asignación no admite fichajes.',409);
    const token=b.qrToken,hash=b.qrHash;const old=await db.get('office/qr-active/'+a.id);if(old){const ot=await db.get('office/qr/'+old);if(ot&&!ot.supersededAt)await db.put('office/qr/'+old,{...ot,supersededAt:Date.now()});}
    await db.put('office/qr/'+hash,{assignmentId:a.id,expires:Date.now()+90000,action:a.checkIn?'out':'in'});await db.put('office/qr-active/'+a.id,hash);return {token,expiresAt:Date.now()+90000,action:a.checkIn?'out':'in'};
   }
   if(op==='qr-redeem'){
    if(actor.role==='worker'||actor.role==='coordinator'){const ticket=await db.get('office/qr/'+b.qrHash);if(!ticket)fail('QR no válido o caducado.',409);const assignment=await record(db,'assignments',ticket.assignmentId);await canCoordinateAssignment(db,actor,assignment);}
    /* v222 · QR escaneado sin cobertura: vale con la hora del escaneo si en ese momento era válido (se envía hasta 12 h después) */
    const ticket=await db.get('office/qr/'+b.qrHash);const scanAt=Number(b.scannedAt)>0&&Number(b.scannedAt)<=Date.now()+60000&&Number(b.scannedAt)>=Date.now()-12*3600000?Math.min(Number(b.scannedAt),Date.now()):Date.now();
    if(ticket?.usedAt){if(ticket.usedBy===actor.id&&ticket.result)return ticket.result;fail('Este QR ya se ha utilizado.',409);}
    if(!ticket||ticket.expires<scanAt||(ticket.supersededAt&&ticket.supersededAt<scanAt))fail('QR caducado, utilizado o sustituido. Genera uno nuevo.',409);
    const a=await record(db,'assignments',ticket.assignmentId);await canCoordinateAssignment(db,actor,a);await canService(db,actor,a.serviceId);const service=await record(db,'services',a.serviceId);if(actor.role!=='manager')if(a.certifiedAt)fail('Esta línea ya está realizada y no se puede modificar.',409);
    if(a.archived||service.archived||['completed','cancelled'].includes(service.status))fail('Servicio no disponible.',409);
    const effectivePlace=a.placeId?await db.get(key('servicePlaces',a.placeId)):null;
    validateGeofence(effectivePlace?.lat!=null?{venueLat:effectivePlace.lat,venueLng:effectivePlace.lng,radiusMeters:effectivePlace.radiusMeters}:service,b);
     const stamp=new Date(scanAt).toISOString();if(ticket.action==='in'&&a.checkIn||ticket.action==='out'&&(!a.checkIn||a.checkOut))fail('El estado del fichaje ha cambiado. Genera otro QR.',409);
    clockGuard(actor.role==='manager'?actor:{role:'x'},a,{...a,...(ticket.action==='in'?{checkIn:stamp}:{checkOut:stamp})});
    if(Number(a.coordAt?.[ticket.action==='in'?'realIn':'realOut']||0)>scanAt)fail('Ya hay un cambio más reciente en este fichaje.',409);
    await db.put(key('assignments',a.id),{...a,...(ticket.action==='in'?{checkIn:stamp,status:'confirmed',noShow:false,present:true}:{checkOut:stamp}),coordAt:{...(a.coordAt||{}),...(ticket.action==='in'?{realIn:scanAt,status:scanAt}:{realOut:scanAt})},revision:a.revision+1,updatedAt:stamp});
    await db.delete('office/qr-active/'+a.id);await audit(db,actor,'qr-'+ticket.action,'assignments',a.id,scanAt<Date.now()-60000?'escaneado sin cobertura a las '+madridHM(stamp):'');
    const w=await db.get(key('workers',a.workerId)),ln=a.orderLineId?await db.get(key('orderLines',a.orderLineId)):null,bk=ln?.blockId?await db.get(key('serviceBlocks',ln.blockId)):null;
    const qrRes={workerId:a.workerId,action:ticket.action,time:stamp,status:ticket.action==='in'?'present':'done',info:{name:w?.name||'',phone:w?.phone||'',role:a.role||ln?.role||'',serviceType:bk?.serviceType||ln?.serviceType||'',team:a.team||bk?.team||'',start:a.start,end:a.end,date:a.date,serviceName:service.name}};
    await db.put('office/qr/'+b.qrHash,{...ticket,usedAt:Date.now(),usedBy:actor.id,result:qrRes});return qrRes;
   }
   
    if(op==='crew-attendance'){
      if(actor.role!=='worker'||!actor.workerId)fail('Solo coordinadores trabajadores.',403);
      const a=await record(db,'assignments',b.id);revision(a,b);await requireCrewHead(db,actor,a);
      const service=await record(db,'services',a.serviceId);
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
      const reason=required(b.reason,'el motivo del fichaje manual').slice(0,400);
      const event=b.event;
      if(!['in','out','undo-in','undo-out'].includes(event))fail('Acción de fichaje inválida.');
      if(event==='in'&&a.checkIn)fail('Entrada ya registrada.',409);
      if(event==='out'&&(!a.checkIn||a.checkOut))fail('Registra primero una entrada abierta.',409);
      if(event==='undo-in'&&(!a.checkIn||a.checkOut))fail('No puede deshacerse esta entrada.',409);
      if(event==='undo-out'&&!a.checkOut)fail('No hay salida registrada.',409);
      const next={...a,revision:a.revision+1,updatedAt:now()};
      if(event==='in')next.checkIn=now();
      if(event==='out')next.checkOut=now();
      if(event==='undo-in')next.checkIn='';
      if(event==='undo-out')next.checkOut='';
      clockGuard(actor,a,next);
      await db.put(key('assignments',a.id),next);
      await audit(db,actor,'crew-attendance-'+event,'assignments',a.id);
      const id=uid();await db.put('office/crewAttendanceAudit/'+id,{id,assignmentId:a.id,actorId:actor.id,reason,event,before:{checkIn:a.checkIn,checkOut:a.checkOut},after:{checkIn:next.checkIn,checkOut:next.checkOut},createdAt:now()});
      return {record:publicAssignment(next,actor)};
    }
    if(op==='crew-team-save'){
      if(actor.role!=='worker'||!actor.workerId)fail('Solo trabajadores coordinadores.',403);
      const data=b.record||{},block=await record(db,'serviceBlocks',required(data.blockId,'el turno'));
      if(block.archived)fail('Turno archivado.',409);
      const service=await record(db,'services',block.serviceId);
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
      const crewDays=await crewHeadDays(db,actor);
      if(!datesBetween(block.date,block.endDate||block.date).some(d=>crewDays.has(block.serviceId+'|'+d)))fail('Solo el Crew Head de este servicio y día planifica equipos.',403);
      if(await db.get(key('crewDayClosures',block.serviceId+'_'+block.date)))fail('Este día ya está cerrado por el Crew Head.',409);
      const old=data.id?await record(db,'crewTeams',data.id):null;
      revision(old,data);if(old&&old.blockId!==block.id)fail('No se puede mover un equipo.',409);
      const name=required(data.name,'el nombre del equipo').slice(0,100);
      const others=(await rows(db,'crewTeams')).filter(t=>t.blockId===block.id&&!t.archived&&t.id!==old?.id);
      if(others.some(t=>t.name.toLowerCase()===name.toLowerCase()))fail('Equipo ya existente.',409);
      const value={...old,id:old?.id||uid(),blockId:block.id,serviceId:block.serviceId,name,capacity:number(data.capacity??20,1,200),
        vestColor:text(data.vestColor,30),revision:(old?.revision||0)+1,createdAt:old?.createdAt||now(),updatedAt:now()};
      await db.put(key('crewTeams',value.id),value);await audit(db,actor,'crew-team-save','crewTeams',value.id);return {record:value};
    }
    if(op==='crew-team-delete'){
      if(actor.role!=='worker'||!actor.workerId)fail('Solo coordinadores.',403);
      const old=await record(db,'crewTeams',b.id);revision(old,b);
      const slots=(await rows(db,'orderLines')).filter(l=>l.blockId===old.blockId&&!l.archived);
      const assigned=(await rows(db,'assignments')).filter(a=>!a.archived&&slots.some(l=>l.id===a.orderLineId));
      const teamBlock=await record(db,'serviceBlocks',old.blockId),crewDays=await crewHeadDays(db,actor);
      if(!datesBetween(teamBlock.date,teamBlock.endDate||teamBlock.date).some(d=>crewDays.has(teamBlock.serviceId+'|'+d)))fail('Solo el Crew Head de este servicio y día gestiona equipos.',403);
      if(assigned.some(a=>a.team===old.name))fail('Reasigna al personal antes de eliminar el equipo.',409);
      await db.put(key('crewTeams',old.id),{...old,archived:true,revision:old.revision+1});
      await audit(db,actor,'crew-team-delete','crewTeams',old.id);return {};
    }
    if(op==='crew-bulk-control'){
      if(actor.role!=='worker'||!actor.workerId)fail('Solo coordinadores trabajadores.',403);
      const items=Array.isArray(b.items)?b.items:[];
      if(!items.length||items.length>120)fail('Selecciona entre 1 y 120 trabajadores.');
      const seen=new Set(),prepared=[];
      const allowedFields=['team','vestColor','contacted','dietCount','pauseScheduledHours','pauseStart','pauseEnd','rating'];
      if(!allowedFields.includes(b.field))fail('Cambio masivo no permitido.');
      for(const item of items){
        if(seen.has(item.id))fail('Trabajador duplicado en la selección.',409);seen.add(item.id);
        const a=await record(db,'assignments',item.id);revision(a,item);
        await requireCrewHead(db,actor,a);
        const service=await record(db,'services',a.serviceId);
        if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
        let value=b.value;
        if(b.field==='team')value=text(value,100);
        if(b.field==='vestColor')value=text(value,30);
        if(b.field==='contacted')value=value===true;
        if(b.field==='dietCount')value=number(value,0,3);
        if(b.field==='pauseScheduledHours')value=number(value,0,3);
        if(b.field==='rating')value=number(value,0,5);
        if(b.field==='pauseStart'||b.field==='pauseEnd'){
          value=value?time(value):'';
          const start=b.field==='pauseStart'?value:(a.pauseStart||''),end=b.field==='pauseEnd'?value:(a.pauseEnd||'');
          if(start&&end&&(start>=end||start<a.start||end>a.end))fail('La pausa debe estar dentro del horario del trabajador.',409);
        }
        prepared.push({old:a,value});
      }
      // No writes occur until every worker, revision and permission is checked.
      const updated=[];
      for(const {old,value} of prepared){
        const next={...old,[b.field]:value,revision:old.revision+1,updatedAt:now()};
        await db.put(key('assignments',old.id),next);updated.push(publicAssignment(next,actor));
        await audit(db,actor,'crew-bulk-'+b.field,'assignments',old.id);
      }
      return {records:updated};
    }
    if(op==='assignment-history'){
     const a=await record(db,'assignments',b.id);if(actor.role!=='manager')await canCoordinateAssignment(db,actor,a);
     const out=[];for(const e of (await db.list({prefix:'office/audit/'})).values())if(e.recordId===a.id)out.push({time:e.time,name:e.name,action:e.action,detail:e.detail||''});
     return {entries:out.sort((x,y)=>y.time.localeCompare(x.time)).slice(0,100)};
    }
    if(op==='coord-update'||op==='coord-bulk'){
     const items=op==='coord-bulk'?(Array.isArray(b.items)?b.items:[]):[{id:b.id,revision:b.revision}];
     if(!items.length||items.length>200)fail('Selecciona entre 1 y 200 trabajadores.');
     if(new Set(items.map(i=>i.id)).size!==items.length)fail('Trabajador duplicado en la selección.',409);
     const all=(await rows(db,'assignments')).filter(x=>!x.archived),prepared=[];
     for(const item of items){
      const a=await record(db,'assignments',item.id);if(!b.at)revision(a,item);await requireCoordinatorEdit(db,actor,a);
      const service=await record(db,'services',a.serviceId);
      if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
      const name=op==='coord-bulk'?((await db.get(key('workers',a.workerId)))?.name||'Personal')+': ':'';
      /* v222 · cada campo guarda cuándo se cambió: un cambio más antiguo (p. ej. hecho sin cobertura y enviado después) no pisa uno más nuevo de otro coordinador */
      const at=Number(b.at)>0?Math.min(Number(b.at),Date.now()+60000):0,ch={...(b.changes||{})};
      if(at){for(const k of Object.keys(ch))if(Number(a.coordAt?.[k]||0)>at)delete ch[k];if(!Object.keys(ch).length){prepared.push({a,next:{...a},events:[]});continue;}}
      try{const r=coordApply(a,ch,all);if(at&&r.events.length)r.next.coordAt={...(a.coordAt||{}),...Object.fromEntries(Object.keys(ch).map(k=>[k,at]))};prepared.push({a,...r});}catch(e){if(e.status)e.message=name+e.message;throw e;}
     }
     // Nothing is written until every worker, revision and permission has been checked.
     const out=[];
     for(const {a,next} of prepared)clockGuard(actor,a,next);
     for(const {a,next,events} of prepared){
      if(!events.length){out.push(publicAssignment(a,actor));continue;}
      next.revision=a.revision+1;next.updatedAt=now();
      await db.put(key('assignments',a.id),next);
      if(next.checkIn!==a.checkIn||next.checkOut!==a.checkOut){const id=uid();await db.put('office/crewAttendanceAudit/'+id,{id,assignmentId:a.id,actorId:actor.id,reason:text((b.changes||{}).reason,400)||'Coordinación',event:'coord-edit',before:{checkIn:a.checkIn,checkOut:a.checkOut},after:{checkIn:next.checkIn,checkOut:next.checkOut},createdAt:now()});}
      await audit(db,actor,op==='coord-bulk'?'coord-bulk':'coord-update','assignments',a.id,events.join(' · '));
      out.push(publicAssignment(next,actor));
     }
     return op==='coord-bulk'?{records:out}:{record:out[0]};
    }
    if(op==='coordinator-control'){
     const a=await record(db,'assignments',b.id);revision(a,b);
     if(actor.role!=='manager'){if(['team','vestColor'].includes(b.field))await requireCrewHead(db,actor,a);else await requireCoordinatorEdit(db,actor,a);}
     const service=await record(db,'services',a.serviceId);
     if(service.archived||['completed','cancelled'].includes(service.status)||service.settlementStatus==='confirmed')fail('Servicio cerrado.',409);
     const update={};
     if(b.field==='contacted')update.contacted=b.value===true;
     else if(b.field==='team')update.team=text(b.value,100);
     else if(b.field==='vestColor')update.vestColor=text(b.value,30);
     else if(b.field==='dietCount')update.dietCount=number(b.value,0,3);
     else if(b.field==='pauseScheduledHours')update.pauseScheduledHours=number(b.value,0,3);
     else if(b.field==='rating')update.rating=number(b.value,0,5);
     else fail('Campo operativo no permitido.');
     const value={...a,...update,revision:a.revision+1,updatedAt:now()};
     await db.put(key('assignments',a.id),value);await audit(db,actor,'coordinator-'+b.field,'assignments',a.id);
     return {record:publicAssignment(value,actor)};
    }
    if(op==='coordinator-shift'){
     if(actor.role==='manager')fail('Usa Gestoría para modificar turnos.');
     const a=await record(db,'assignments',b.id);revision(a,b);await requireCrewHead(db,actor,a);
     const service=await record(db,'services',a.serviceId);
     if(service.settlementStatus==='confirmed'||service.status==='completed'||service.status==='cancelled')fail('Servicio cerrado.',409);
     if(a.checkOut)fail('No se modifica un turno ya fichado y finalizado.',409);
     const dateStart=date(b.date||a.date),dateEnd=date(b.endDate||a.endDate),start=time(b.start||a.start),end=time(b.end||a.end);
     const slot=a.orderLineId?await db.get(key('orderLines',a.orderLineId)):null,block=slot?.blockId?await db.get(key('serviceBlocks',slot.blockId)):null;
     if(!isCrewDay(await crewHeadDays(db,actor),{serviceId:a.serviceId,date:dateStart,endDate:dateStart}))fail('El nuevo horario debe empezar en un día en el que eres Crew Head de este servicio.',403);
     const difference=(Date.parse(dateEnd+'T'+end+':00Z')-Date.parse(dateStart+'T'+start+':00Z'))/3600000;
     if(difference<=0||difference>48)fail('Horario inválido.');
     const others=(await rows(db,'assignments')).filter(x=>x.workerId===a.workerId&&x.id!==a.id&&!x.archived);
     for(const other of others){
      const earlier=dateStart+'T'+start<other.endDate+'T'+other.end;
      const later=dateEnd+'T'+end>other.date+'T'+other.start;
      if(earlier&&later)fail('El trabajador ya tiene otro turno en ese horario.',409);
     }
     const hours=money(difference-a.pause);if(hours<=0)fail('Pausa superior a la duración del turno.');
     const value={...a,date:dateStart,endDate:dateEnd,start,end,hours,revision:a.revision+1,updatedAt:now()};
     await db.put(key('assignments',a.id),value);await audit(db,actor,'coordinator-shift','assignments',a.id);return {record:publicAssignment(value,actor)};
    }
    if(op==='attendance-adjust'){
    managerOnly(actor);const a=await record(db,'assignments',b.id);revision(a,b);required(b.reason,'el motivo de corrección');
    const checkIn=b.checkIn?new Date(b.checkIn).toISOString():'',checkOut=b.checkOut?new Date(b.checkOut).toISOString():'';
    if(checkOut&&(!checkIn||checkOut<=checkIn))fail('La salida debe ser posterior a la entrada.');
    await db.put(key('assignments',a.id),{...a,checkIn,checkOut,coordAt:{...(a.coordAt||{}),realIn:Date.now(),realOut:Date.now()},revision:a.revision+1,updatedAt:now()});
    const auditId=uid();await db.put(`office/audit/${now()}/${auditId}`,{id:auditId,time:now(),actor:actor.id,name:actor.name,action:'attendance-adjust',kind:'assignments',recordId:a.id,reason:text(b.reason,1000),before:{checkIn:a.checkIn,checkOut:a.checkOut},after:{checkIn,checkOut}});return {};
   }
   if(op==='quote-invoice'){
    managerOnly(actor);const q=await record(db,'quotes',b.id);if(q.status!=='accepted'||q.archived)fail('Acepta el presupuesto antes de crear una factura.');
    if(q.invoiceId)fail('Este presupuesto ya tiene una factura.',409);
    const config=await settings(db),day=now().slice(0,10),dueDate=new Date(Date.now()+(await clientTerm(db,q.clientId,config))*86400000).toISOString().slice(0,10);
    const invoice=await saveEntity(db,actor,'invoices',{clientId:q.clientId,serviceId:q.serviceId,date:day,dueDate,notes:q.notes,lines:q.lines});
    await db.put(key('quotes',q.id),{...q,invoiceId:invoice.id,revision:q.revision+1,updatedAt:now()});await audit(db,actor,'quote-invoice','quotes',q.id);return {record:invoice};
   }
   if(op==='clock'){
    const a=await record(db,'assignments',b.id);revision(a,b);const s=await record(db,'services',a.serviceId);
    if(a.archived||s.archived||['cancelled','completed'].includes(s.status))fail('El servicio no admite fichajes.',409);
    if(actor.role!=='manager')if(a.certifiedAt)fail('Esta línea ya está realizada y no se puede modificar.',409);
     if(actor.role!=='manager'&&actor.workerId===a.workerId&&b.mode==='geo'){
      /* v180 · la salida siempre se ficha con geolocalización (nadie escanea QRs al final de la jornada). */
      if(!(b.action==='out'&&a.checkIn)&&!(await geoClockAllowed(db,actor,a)))fail('Tu turno tiene coordinador: muéstrale tu QR para fichar.',403);
      if(b.latitude==null||b.longitude==null)fail('Activa la ubicación para fichar por geolocalización.',403);
     } else if(actor.role!=='manager'&&actor.workerId===a.workerId&&!(await geoClockAllowed(db,actor,a)))fail('Tu turno tiene coordinador: muéstrale tu QR para fichar.',403);
     /* v212 · salida tardía (30 min después del fin): se ficha sin comprobar el lugar (el fichaje es solo registro legal) */
     let lateOut=false;if(b.action==='out'&&a.checkIn&&!a.checkOut){let d=a.endDate||a.date;if(d===a.date&&a.end<=a.start)d=new Date(Date.parse(a.date+'T12:00:00Z')+864e5).toISOString().slice(0,10);lateOut=Date.now()>Date.parse(madridISO(d,a.end))+30*60000;}
     /* v212 · no se puede fichar la entrada de un turno con la salida de otro aún abierta */
     if(b.action==='in'&&actor.role!=='manager'){const open=(await rows(db,'assignments')).find(x=>x.id!==a.id&&x.workerId===a.workerId&&!x.archived&&x.checkIn&&!x.checkOut&&!x.noShow);if(open){const os=await db.get(key('services',open.serviceId));fail(`Primero ficha la salida de «${os?.name||'tu turno anterior'}» (${open.date} ${open.start}–${open.end}). Solo tienes que pulsar «Fichar salida».`,409);}}
     const effectivePlace=a.placeId?await db.get(key('servicePlaces',a.placeId)):null;
     if(!lateOut)validateGeofence(effectivePlace?.lat!=null?{venueLat:effectivePlace.lat,venueLng:effectivePlace.lng,radiusMeters:effectivePlace.radiusMeters}:s,b);
    if(actor.role!=='manager'&&a.workerId!==actor.workerId)fail('No puedes fichar a otra persona.',403);await canService(db,actor,a.serviceId);
    const stamp=now();let update={};if(b.action==='in'){if(a.checkIn)fail('Ya hay una entrada registrada.',409);if(a.status==='rejected')fail('La asignación está rechazada.');update={checkIn:stamp,status:'confirmed'};}
    else if(b.action==='out'){if(!a.checkIn||a.checkOut)fail('Debe existir una entrada abierta.',409);update={checkOut:stamp,...(lateOut?{lateCheckOut:true}:{})};}
    else fail('Fichaje incorrecto.');clockGuard(actor,a,{...a,...update});const tAt=Date.parse(stamp);await db.put(key('assignments',a.id),{...a,...update,coordAt:{...(a.coordAt||{}),...(b.action==='in'?{realIn:tAt,status:tAt}:{realOut:tAt})},revision:a.revision+1,updatedAt:stamp});await audit(db,actor,'clock-'+b.action,'assignments',a.id,b.mode==='geo'?'Geolocalización':'');return {};
   }
   if(op==='availability'){
    const workerId=actor.role==='manager'?b.workerId:actor.workerId;if(!workerId)fail('Tu cuenta no está vinculada a un trabajador.');await record(db,'workers',workerId);const day=date(b.date),id=workerId+'_'+day;const old=await db.get(key('availability',id));revision(old,b);const status=b.status;if(!['available','unavailable'].includes(status))fail('Disponibilidad incorrecta.');const slots=Array.isArray(b.slots)?[...new Set(b.slots.map(Number))].sort((x,y)=>x-y):null;
    if(slots&&slots.some(h=>!Number.isInteger(h)||h<0||h>23))fail('Hora seleccionada no válida.');
    const start=slots?.length?String(slots[0]).padStart(2,'0')+':00':b.start?time(b.start):'';
    const end=slots?.length?String(slots.at(-1)+1).padStart(2,'0')+':00':b.end?time(b.end):'';
    if(start&&end&&start>=end)fail('La hora final debe ser posterior a la inicial.');
    await db.put(key('availability',id),{id,workerId,date:day,status,start,end,...(slots?{slots}:{}),notes:text(b.notes,500),revision:(old?.revision||0)+1,updatedAt:now()});await audit(db,actor,'availability','availability',id);return {};
   }
   if(op==='settlement-reopen'){
     /* v92 · reabrir una liquidación realizada para corregirla (queda registrado). */
     managerOnly(actor);const s=await record(db,'services',b.serviceId);if(s.settlementStatus!=='confirmed')fail('La liquidación no está realizada.',409);
     const stamp=now();for(const a of (await rows(db,'assignments')).filter(a=>a.serviceId===s.id&&a.settlementStatus==='confirmed'))await db.put(key('assignments',a.id),{...a,settlementStatus:'',reopenedAt:stamp,revision:a.revision+1,updatedAt:stamp});
     await db.put(key('services',s.id),{...s,settlementStatus:'reopened',reopenedAt:stamp,reopenedBy:actor.name,revision:s.revision+1,updatedAt:stamp});
     await audit(db,actor,'settlement-reopen','services',s.id,text(b.reason,300));return {};
   }
   /* v142 · certificar líneas sueltas (trabajador y turno): quedan bloqueadas para Crew Control y coordinación. */
   if(op==='line-certify'){
     managerOnly(actor);const ids=Array.isArray(b.ids)?b.ids.map(String):[];if(!ids.length||ids.length>300)fail('Selecciona entre 1 y 300 líneas.');
     const on=b.certified!==false,stamp=now(),out=[];
     for(const id of ids){const a=await record(db,'assignments',id);if(a.archived)continue;
      if(on===Boolean(a.certifiedAt))continue;
      /* v211 · se puede certificar siempre: si el fichaje sigue abierto, se cierra a la hora prevista de fin (marcado como salida automática) */
      let auto={};if(on&&a.checkIn&&!a.checkOut&&!a.noShow){let d=a.endDate||a.date;if(d===a.date&&a.end<=a.start)d=new Date(Date.parse(a.date+'T12:00:00Z')+864e5).toISOString().slice(0,10);let o=madridISO(d,a.end);if(o<a.checkIn)o=a.checkIn;auto={checkOut:o,autoCheckOut:true};}
      const v={...a,...auto,certifiedAt:on?stamp:'',certifiedBy:on?actor.id:'',revision:a.revision+1,updatedAt:stamp};await db.put(key('assignments',a.id),v);out.push(v);
      await audit(db,actor,on?'line-certify':'line-uncertify','assignments',a.id);}
     /* v211 · cuando todas las líneas de un servicio están realizadas, el servicio pasa solo a «Realizadas» */
     const moved=[];if(on)for(const sid of new Set(out.map(a=>a.serviceId))){const sv=await db.get(key('services',sid));if(!sv||sv.archived||sv.status==='cancelled'||sv.settlementStatus==='confirmed')continue;
      const live=(await rows(db,'assignments')).filter(a=>a.serviceId===sid&&!a.archived&&(a.status!=='rejected'||a.noShowChargeApproved));
      if(live.length&&live.every(a=>a.certifiedAt)){await confirmSettlement(db,actor,sv);moved.push(sid);}}
     return {records:out,settled:moved};
   }
   if(op==='settlement-confirm'){
     managerOnly(actor);const s=await record(db,'services',b.serviceId);revision(s,b);
     /* v74 · La gestoría puede liquidar aunque el coordinador no haya cerrado el día ni el servicio esté marcado como finalizado. */
     if(s.status==='cancelled'||s.settlementStatus==='confirmed')fail('El servicio está cancelado o ya liquidado.',409);
     return await confirmSettlement(db,actor,s);

    }
    if(op==='quote-from-order'){
     managerOnly(actor);const service=await record(db,'services',b.serviceId);
     if(service.archived||service.status==='cancelled')fail('No se puede presupuestar un servicio cancelado.');
     const slots=(await rows(db,'orderLines')).filter(l=>l.serviceId===service.id&&!l.archived&&l.status!=='cancelled');
     if(!slots.length)fail('Primero añade plazas a la comanda.');
     const config=await settings(db),lines=[];
     if(slots.length>100)fail('El presupuesto supera 100 líneas. Divide la petición en varios documentos.');
     for(const slot of slots){
      const tariff=await tariffLookup(db,slot.categoryId);if(!tariff||tariff.clientRate==null)fail('Configura la tarifa cliente de '+slot.role+' antes de presupuestar.');
      const raw=money((Date.parse(slot.endDate+'T'+slot.end+':00Z')-Date.parse(slot.date+'T'+slot.start+':00Z'))/3600000-slot.pause);
      if(raw<=0)fail('Pausa excesiva en la plaza '+slot.role);
      const venueNorm=service.venue.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      const exception=tariff.id==='hand-montador'&&STANDARD_EXCEPTIONS.some(e=>venueNorm.includes(e.venueContains));
      const units=tariff.unit==='day'?1:Math.max(raw,exception?3:tariff.minHours);
      const price=money(tariff.clientRate*(1+(tariff.incrementPercent||0)/100));
      lines.push({description:service.name+' · '+slot.serviceType+' · '+slot.role+' · '+slot.date+' '+slot.start+'–'+slot.end,quantity:units,price,vat:config.vat});
     }
     const issuedDate=now().slice(0,10),dueDate=new Date(Date.parse(issuedDate+'T12:00:00Z')+30*86400000).toISOString().slice(0,10);
     return {record:await saveEntity(db,actor,'quotes',{clientId:service.clientId,serviceId:service.id,date:issuedDate,dueDate,notes:'Presupuesto generado desde comanda; revisar cantidades y condiciones.',lines})};
    }
    if(op==='assignment-diets'){
     /* v110 · dietas en el cierre: pago al trabajador y cobro al cliente. Con liquidación realizada se puede corregir el pago; el cobro, mientras no haya factura emitida. */
     managerOnly(actor);const a=await record(db,'assignments',required(b.id,'la asignación'));
     const wc=b.dietCount==null||b.dietCount===''?Number(a.dietCount||0):number(b.dietCount,0,3),cc=b.dietClientCount==null||b.dietClientCount===''?dietClientCount(a):number(b.dietClientCount,0,3);
     if(!Number.isInteger(wc)||!Number.isInteger(cc))fail('Número de dietas no válido.');
     const svc=await db.get(key('services',a.serviceId)),invoiced=(await rows(db,'invoices')).some(i=>i.serviceId===a.serviceId&&i.status!=='draft'&&!i.archived&&(!Array.isArray(i.assignmentIds)||i.assignmentIds.includes(a.id)));
     if(invoiced&&cc!==dietClientCount(a))fail('La factura ya está emitida: el cobro de dietas no se puede cambiar (haz una rectificativa).',409);
     const value={...a,dietCount:wc,dietClientCount:cc,revision:(a.revision||0)+1,updatedAt:now()};
     if(svc?.settlementStatus==='confirmed'){const dCost=dietPay(value)-dietPay(a),dRev=dietCharge(value)-dietCharge(a);await db.put(key('services',svc.id),{...svc,settlementCost:money(Number(svc.settlementCost||0)+dCost),settlementRevenue:money(Number(svc.settlementRevenue||0)+dRev),revision:svc.revision+1});}
     await db.put(key('assignments',a.id),value);await audit(db,actor,'assignment-diets','assignments',a.id,'Pago: '+wc+' · Cobro: '+cc);return {record:value};
    }
    if(op==='assignment-schedules'){
     /* v91 · horario que ve el trabajador (liquidación) y el que ve el cliente (factura), por separado. */
     managerOnly(actor);const a=await record(db,'assignments',required(b.id,'la asignación'));
     const seg=(list,label)=>{if(!Array.isArray(list))return [];if(list.length>8)fail('Máximo 8 tramos por horario.');return list.map((x,i)=>{const st=time(x.start),en=time(x.end);if(!st||!en)fail('Revisa las horas del '+label+' (tramo '+(i+1)+').');const p=Math.round(number(x.pause??0,0,600));let mins=(Number(en.slice(0,2))*60+Number(en.slice(3)))-(Number(st.slice(0,2))*60+Number(st.slice(3)));if(mins<=0)mins+=1440;if(p>=mins)fail('La pausa supera el tramo '+(i+1)+' del '+label+'.');return {start:st,end:en,pause:p,hours:money((mins-p)/60)};});};
     const ws=seg(b.worker,'horario del trabajador'),cs=seg(b.client,'horario del cliente');
     const sum=l=>money(l.reduce((n,x)=>n+x.hours,0));
     const svc=await db.get(key('services',a.serviceId)),invoiced=(await rows(db,'invoices')).some(i=>i.serviceId===a.serviceId&&i.status!=='draft'&&!i.archived);
     const same=(x,y)=>JSON.stringify((x||[]).map(z=>[z.start,z.end,z.pause]))===JSON.stringify((y||[]).map(z=>[z.start,z.end,z.pause]));
     let value;
     if(svc?.settlementStatus==='confirmed'||invoiced){
      /* v92 · con liquidación realizada o factura emitida se puede corregir el horario del trabajador (su pago); el del cliente ya no. */
      if(!same(cs,a.clientSchedule))fail(invoiced?'La factura ya está emitida: el horario del cliente no se puede cambiar (haz una rectificativa).':'Reabre la liquidación para cambiar el horario del cliente.',409);
      const actual=ws.length?sum(ws):((a.workerSchedule||[]).length?a.hours:a.actualHours);const wh=a.noShow?0:Math.max(Number(a.minimumHours||0),actual??a.hours);
      value={...a,workerSchedule:ws,actualHours:actual,workerHours:wh,workerUnits:a.rateUnit==='day'?(a.noShow?0:1):wh,revision:a.revision+1,updatedAt:now()};
      if(svc?.settlementStatus==='confirmed'){const before=Number(a.workerUnits??a.workerHours??a.hours??0)*Number(a.costRate||0),after=Number(value.workerUnits)*Number(a.costRate||0);await db.put(key('services',svc.id),{...svc,settlementCost:money(Number(svc.settlementCost||0)+after-before),revision:svc.revision+1});}
      await db.put(key('assignments',a.id),value);
     }else{
      const saved=await saveEntity(db,actor,'assignments',{...a,actualHours:ws.length?sum(ws):((a.workerSchedule||[]).length?a.hours:a.actualHours),clientHours:cs.length?sum(cs):((a.clientSchedule||[]).length?a.hours:a.clientHours),revision:a.revision});
      value={...saved,workerSchedule:ws,clientSchedule:cs,revision:saved.revision+1,updatedAt:now()};await db.put(key('assignments',a.id),value);
     }
     await audit(db,actor,'assignment-schedules','assignments',a.id,'Trabajador: '+(ws.map(x=>x.start+'–'+x.end).join(', ')||'como el turno')+' · Cliente: '+(cs.map(x=>x.start+'–'+x.end).join(', ')||'como el turno'));
     return {record:value};
    }
    if(op==='invoice-from-service')return await invoiceFromService(db,actor,b);
   if(op==='invoice-mark-sent'){
    managerOnly(actor);const r=await record(db,'invoices',b.id);revision(r,b);if(r.status==='draft')fail('Emite la factura antes de marcarla como enviada.',409);
    const value={...r,sentAt:now(),sentTo:text(b.to,200),revision:r.revision+1};await db.put(key('invoices',r.id),value);await audit(db,actor,'invoice-sent','invoices',r.id);return {record:value};
   }
   if(op==='issue'){
    managerOnly(actor);const kind=b.kind==='quotes'?'quotes':'invoices',r=await record(db,kind,b.id);revision(r,b);if(r.archived||r.status!=='draft')fail('El documento ya está emitido.',409);
    const config=await settings(db);if(!config.name||!config.taxId||!config.address)fail('Completa los datos fiscales de tu empresa en Ajustes.');const client0=await record(db,'clients',r.clientId);let client=client0;if(kind==='invoices'&&r.billingEntityId){const ent=(client0.billingEntities||[]).find(e=>e.id===r.billingEntityId);if(!ent)fail('La sociedad de facturación de esta factura ya no existe en la ficha del cliente.',409);client={...client0,...ent,id:client0.id,billingEntityId:ent.id};}if(!client.taxId||!client.address)fail('Completa el NIF y la dirección fiscal del cliente.');
    const year=r.date.slice(0,4),series=(kind==='quotes'?'P-':'')+config.invoicePrefix,counterKey=`office/counter/${kind}/${series}/${year}`,n=(await db.get(counterKey)||0)+1;
    const previous=(await rows(db,kind)).filter(i=>i.number&&i.date.startsWith(year)&&i.series===series).sort((a,b)=>b.date.localeCompare(a.date))[0];if(previous&&r.date<previous.date)fail('La fecha es anterior a la última emisión de esta serie.');
    const value={...r,series,number:`${series}-${year}-${String(n).padStart(5,'0')}`,status:'issued',issuer:config,customer:client,issuedAt:now(),revision:r.revision+1,updatedAt:now()};await db.put(counterKey,n);await db.put(key(kind,r.id),value);await audit(db,actor,'issue',kind,r.id);return {record:value};
   }
   if(op==='payment'){
    managerOnly(actor);const r=await record(db,'invoices',b.id);revision(r,b);if(!['issued','partial','paid'].includes(r.status))fail('Emite la factura antes de registrar un cobro.');const amount=money(number(b.amount,0.01)),paid=money(r.paid+amount);if(paid>r.total)fail('El cobro supera el importe pendiente.');const payments=[...r.payments,{id:uid(),date:date(b.date),amount,reference:text(b.reference),createdBy:actor.id}];await db.put(key('invoices',r.id),{...r,paid,payments,status:paid===r.total?'paid':'partial',revision:r.revision+1,updatedAt:now()});await audit(db,actor,'payment','invoices',r.id);return {};
   }
   if(op==='quote-status'){
    managerOnly(actor);const q=await record(db,'quotes',b.id);revision(q,b);
    /* v77 · Aceptar un presupuesto (también desde Office) crea el servicio con sus puestos. Un aceptado sin servicio se puede completar. */
    const linked=q.serviceId?await db.get(key('services',q.serviceId)):null;if(q.serviceId&&(!linked||linked.archived))q.serviceId='';
    const repair=q.status==='accepted'&&b.status==='accepted'&&!q.serviceId;
    if(!repair&&(q.status!=='issued'||!['accepted','rejected'].includes(b.status)))fail('Solo se puede responder a un presupuesto emitido.');
    if(!repair){await db.put(key('quotes',q.id),{...q,status:b.status,revision:q.revision+1,updatedAt:now()});await audit(db,actor,b.status,'quotes',q.id);}
    if(b.status==='accepted'&&!q.serviceId&&(q.staffPlan||[]).length){const res=await serviceCreateCore(db,actor,{quoteId:q.id,service:{notes:q.contactName?'Contacto del cliente: '+q.contactName+(q.contactPhone?' · '+q.contactPhone:''):''}});const sv=await db.get(key('services',res.record.id));if(sv&&q.requestId)await db.put(key('services',sv.id),{...sv,fromClientArea:true,contactName:q.contactName||'',contactPhone:q.contactPhone||''});return {service:res.record};}
    if(repair)fail('Este presupuesto no tiene plan de personal: crea el servicio desde «Nuevo servicio» eligiendo el presupuesto.',409);
    return {};
   }
   if(op==='document-upload'||op==='employee-document-upload'){
    const personal=op==='employee-document-upload';
    const dk=personal&&b.docKey?WORKER_DOC.get(String(b.docKey)):null;if(personal&&b.docKey&&!dk)fail('Tipo de documento desconocido.');if(dk)b.type=b.docKey==='dni'?'identity':b.docKey==='medico'?'medical':dk.group==='prl'?'training':'other';
    if(personal){if(!actor.workerId)fail('No tienes ficha de trabajador.',403);if(!['identity','training','medical','other','justification'].includes(b.type))fail('El trabajador no puede publicar contratos como documentos oficiales.',403);}
    else managerOnly(actor);
    const workerId=personal?actor.workerId:text(b.workerId),clientId=personal?'':text(b.clientId),serviceId=personal?'':text(b.serviceId);
    if(workerId)await record(db,'workers',workerId);if(clientId)await record(db,'clients',clientId);if(serviceId)await record(db,'services',serviceId);
    const content=String(b.content||'');if(!/^[A-Za-z0-9+/]+={0,2}$/.test(content)||content.length%4!==0)fail('Archivo incorrecto.');const size=atob(content).length;if(size>5*1024*1024||size<1)fail('El archivo debe ocupar entre 1 byte y 5 MB.');
    if(!personal&&(text(b.type)||'contract')==='contract'&&b.periodStart&&b.periodEnd&&date(b.periodEnd)<date(b.periodStart))fail('El fin del contrato es anterior al inicio.');
    let name=required(b.name,'el nombre de archivo').replace(/[\r\n/\\]/g,'_');if(dk){const ext=(name.match(/\.(pdf|png|jpe?g)$/i)||[''])[0].toLowerCase();name=dk.label.replace(/[\r\n/\\]/g,'-')+ext;}if(!/\.(pdf|png|jpg|jpeg)$/i.test(name))fail('Sube un PDF, PNG o JPEG.');const bytes=atob(content.slice(0,Math.min(content.length,80)));
    if((/\.pdf$/i.test(name)&&!bytes.startsWith('%PDF-'))||(/\.png$/i.test(name)&&!bytes.startsWith('\x89PNG'))||(/\.jpe?g$/i.test(name)&&!bytes.startsWith('\xff\xd8\xff')))fail('El contenido no corresponde al tipo de archivo.');
    const id=uid(),chunks=Math.ceil(content.length/60000);for(let i=0;i<chunks;i++)await db.put(`office/file/${id}/${i}`,content.slice(i*60000,(i+1)*60000));const d={id,name,size,chunks,workerId,clientId,serviceId,shareWithStaff:!personal&&!!serviceId&&!workerId&&(b.shareWithStaff===true||b.shareWithStaff==='on'),type:personal?text(b.type):(text(b.type)||'contract'),expires:b.expires?date(b.expires):'',...(!personal&&(text(b.type)||'contract')==='contract'?{contractKind:text(b.contractKind,80),periodStart:b.periodStart?date(b.periodStart):'',periodEnd:b.periodEnd?date(b.periodEnd):''}:{}),notes:text(b.notes,2000),...(dk?{docKey:String(b.docKey),docGroup:dk.group}:{}),source:personal?'employee':'manager',createdAt:now(),createdBy:actor.id,revision:1};await db.put(key('documents',id),d);await audit(db,actor,'upload','documents',id);return {record:d};
   }
   fail('Operación desconocida.',404);
  });if(opKey&&!READ_ONLY_POST.has(op)){try{let res=result;try{if(JSON.stringify(result).length>20000)res={};}catch{res={};}await storage.put(opKey,{at:Date.now(),op,res});}catch{}}if(!READ_ONLY_POST.has(op)){try{await storage.put('office/meta/rev',Number(await storage.get('office/meta/rev')||0)+1);}catch{}}if(pushEvents.length)await sendPush(actor,pushEvents);if(extraNotes.length){try{await deliver(storage,env,extraNotes,env.__pushFetch||globalThis.fetch);}catch{}}if(aiKick||op==='crew-snapshot'){aiNow();await kickAi(60000);}if(['settlement-confirm','line-certify','client-request-save'].includes(op))draftsNow();return reply({ok:true,...result});
 }catch(e){if(!e.status)console.error('NOVA Office request failed',e.name);return reply({ok:false,error:e.status?e.message:'No se ha podido guardar. Inténtalo de nuevo.'},e.status||500);}}
}
export class OfficeState {
 constructor(ctx,env){this.ctx=ctx;this.api=createOfficeApi(ctx.storage,env,ctx);}
 async fetch(req){
  /* v111 · autoreinicio: si el Worker ya está en otra versión, se atiende esta petición y el objeto se reinicia
     para que la siguiente use el código nuevo (Cloudflare no siempre reinicia un objeto que está siempre ocupado). */
  const want=req.headers.get('x-nova-version');
  const res=await this.api(req);
  if(want&&want!==NOVA_VERSION&&!this.restarting){this.restarting=true;setTimeout(()=>{try{this.ctx.abort('nueva versión '+want);}catch{}},50);}
  return res;
 }
 async alarm(){return this.api.alarm();}
}
/* v109 · misma clase con otro nombre: el cambio de nombre (migración v3) obliga a Cloudflare a arrancar el código nuevo conservando todos los datos. */
export class OfficeStateV2 extends OfficeState {}
export class OfficeStateV3 extends OfficeState {}
