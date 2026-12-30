import { serviceGroups } from './office.mjs';
/* NOVA · notificaciones push (Web Push con VAPID y cifrado aes128gcm, RFC 8291/8292).
   Llegan al móvil aunque la app esté cerrada: Android (Chrome) y iPhone con NOVA añadida a la pantalla de inicio.
   Las claves VAPID se generan una sola vez y se guardan en el almacenamiento del servicio (nunca en el repositorio). */
const enc = new TextEncoder();
const b64u = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = String(str).replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s + '='.repeat((4 - s.length % 4) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const concat = (...parts) => { const n = parts.reduce((t, p) => t + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const subtle = () => globalThis.crypto.subtle;

export async function vapidKeys(storage, env = {}) {
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_JWK) return { publicKey: env.VAPID_PUBLIC_KEY, privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK) };
  let k = await storage.get('office/system/vapid');
  if (!k) {
    const pair = await subtle().generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    k = { publicKey: b64u(await subtle().exportKey('raw', pair.publicKey)), privateJwk: await subtle().exportKey('jwk', pair.privateKey), createdAt: new Date().toISOString() };
    const existing = await storage.get('office/system/vapid');
    if (existing) k = existing; else await storage.put('office/system/vapid', k);
  }
  return k;
}

async function vapidHeader(endpoint, keys, subject) {
  const aud = new URL(endpoint).origin;
  const header = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject || 'mailto:avisos@nova-crew.app' })));
  const priv = await subtle().importKey('jwk', keys.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await subtle().sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, enc.encode(header + '.' + claims));
  return 'vapid t=' + header + '.' + claims + '.' + b64u(sig) + ', k=' + keys.publicKey;
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await subtle().importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/* Cifra el mensaje para una suscripción (RFC 8291, aes128gcm). */
export async function encryptPayload(subscription, text) {
  const uaPublic = unb64u(subscription.keys.p256dh), authSecret = unb64u(subscription.keys.auth);
  const local = await subtle().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await subtle().exportKey('raw', local.publicKey));
  const uaKey = await subtle().importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await subtle().deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await subtle().importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

const subPrefix = userId => 'office/pushSubs/' + userId + '/';
async function subId(endpoint) { return b64u(await subtle().digest('SHA-256', enc.encode(endpoint))).slice(0, 32); }

export async function saveSubscription(storage, user, sub, userAgent = '') {
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 1000 || !sub.keys?.p256dh || !sub.keys?.auth) throw Object.assign(new Error('Suscripción no válida.'), { status: 400 });
  const id = await subId(sub.endpoint);
  /* Un dispositivo solo avisa a la última persona que inició sesión en él. */
  for (const [k, v] of await storage.list({ prefix: 'office/pushSubs/' })) if (v?.id === id && v.userId !== user.id) await storage.delete(k);
  await storage.put(subPrefix(user.id) + id, { id, userId: user.id, role: user.role, endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) }, userAgent: String(userAgent).slice(0, 200), createdAt: new Date().toISOString() });
  return id;
}
export async function removeSubscription(storage, user, endpoint) {
  if (!endpoint) { for (const k of (await storage.list({ prefix: subPrefix(user.id) })).keys()) await storage.delete(k); return; }
  await storage.delete(subPrefix(user.id) + await subId(endpoint));
}

/* Envía avisos. notes: [{userIds:[], title, body, url, tag, urgent}] · fetchImpl permite probarlo sin red. */
/* v119 · un aviso que falla por un problema pasajero (red, 429, 5xx del servicio de avisos) se reintenta
   desde la alarma del Durable Object: 1, 3, 10 y 30 min. Así no se pierden avisos con la app cerrada. */
export const RETRY_DELAYS = [60000, 180000, 600000, 1800000];
const retryKey = id => 'office/pushRetry/' + id;

/* v248 · avisos sin emojis: el emoji inicial se convierte en un tipo de icono (lo dibuja la app con vectores) */
const EMO_RE = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu;
const EMO_KIND = [['doc', /[🧾📄📝📃💶💰💳📑]/u], ['sun', /[🌅☀🌞📊📈]/u], ['check', /[✅✔☑🏁]/u], ['pin', /[📍🗺]/u], ['clock', /[⏰⏱⏳⌛🕐]/u], ['alert', /[⚠🚨❗❌⛔🆘]/u], ['msg', /[💬✉📩📨📬]/u], ['cal', /[📅🗓📆]/u], ['people', /[👥👷🧑👤🙋]/u], ['star', /[⭐🌟]/u], ['spark', /[✨🤖]/u]];
export function noEmoji(t) { return String(t ?? '').replace(EMO_RE, '').replace(/\s{2,}/g, ' ').replace(/^\s*[·:\-]\s*/, '').trim(); }
export function emojiKind(t) { const s = String(t || ''); for (const [k, re] of EMO_KIND) if (re.test(s)) return k; return ''; }
export async function deliver(storage, env, notes, fetchImpl = globalThis.fetch, only = null) {
  if (!notes?.length) return { sent: 0 };
  for (const n of notes) { if (!n.kind) n.kind = emojiKind(n.title); n.title = noEmoji(n.title); n.body = noEmoji(n.body); }
  let keys; try { keys = await vapidKeys(storage, env); } catch { return { sent: 0 }; }
  let sent = 0, retries = 0; const jobs = [], log = [];
  /* v120 · bandeja de avisos por persona (4 días): si el móvil estaba apagado o sin cobertura, Apple/Google solo
     entregan el último aviso; al recibirlo, el service worker recoge de aquí los que se perdió y los muestra. */
  if (!only) for (const n of notes) n.id = n.id || Math.random().toString(36).slice(2, 12);
  if (!only) for (const userId of new Set(notes.flatMap(n => n.userIds || []))) {
    try {
      const k = 'office/pushInbox/' + userId, cut = Date.now() - 4 * 86400000;
      const box = ((await storage.get(k)) || []).filter(x => x.at > cut);
      for (const n of notes) if ((n.userIds || []).includes(userId)) box.push({ id: n.id, at: Date.now(), title: n.title, body: n.body, kind: n.kind || '', url: n.url || '/', tag: n.tag || '' });
      await storage.put(k, box.slice(-40));
    } catch {}
  }
  for (const n of notes) for (const userId of new Set(n.userIds || [])) {
    let subs = [...(await storage.list({ prefix: subPrefix(userId) })).values()];
    if (only) subs = subs.filter(s => s.id === only);
    for (const s of subs) jobs.push((async () => {
      const retry = async status => {
        const attempt = Number(n.attempt || 0);
        if (attempt >= RETRY_DELAYS.length) return;
        const id = (n.id || Math.random().toString(36).slice(2)) + '-' + s.id;
        try { await storage.put(retryKey(id), { id, at: Date.now() + RETRY_DELAYS[attempt], subId: s.id, userId, status, note: { id: n.id, title: n.title, body: n.body, url: n.url, tag: n.tag, urgent: !!n.urgent, attempt: attempt + 1 } }); retries++; } catch {}
      };
      try {
        const body = await encryptPayload(s, JSON.stringify({ id: n.id || '', at: Date.now(), title: n.title, body: n.body, url: n.url || '/', tag: n.tag || '', urgent: !!n.urgent, ...(n.actions?.length ? { actions: n.actions.slice(0, 2) } : {}) }));
        const res = await fetchImpl(s.endpoint, { method: 'POST', headers: { TTL: '345600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await vapidHeader(s.endpoint, keys, env.VAPID_SUBJECT) }, body });
        let detail = ''; if (!res.ok) { try { detail = (await res.text()).slice(0, 160); } catch {} }
        log.push({ at: new Date().toISOString(), userId, title: n.title, host: new URL(s.endpoint).host, status: res.status, detail });
        if (res.status === 404 || res.status === 410) await storage.delete(subPrefix(userId) + s.id);
        else if (res.ok) sent++;
        else if (res.status === 429 || res.status >= 500 || res.status === 0) await retry(res.status);
      } catch (e) { await retry(0); log.push({ at: new Date().toISOString(), userId, title: n.title, host: (() => { try { return new URL(s.endpoint).host } catch { return '' } })(), status: 0, detail: String(e?.message || e).slice(0, 160) }); }
    })());
  }
  await Promise.allSettled(jobs);
  if (retries && storage.setAlarm) { try { const cur = await storage.getAlarm?.(); if (!cur || cur > Date.now() + RETRY_DELAYS[0]) await storage.setAlarm(Date.now() + RETRY_DELAYS[0]); } catch {} }
  /* Registro de los últimos envíos (diagnóstico en la app). */
  if (log.length) { try { const prev = (await storage.get('office/pushLog')) || []; await storage.put('office/pushLog', [...log, ...prev].slice(0, 60)); } catch {} }
  return { sent, log, retries };
}
/* Reintentos pendientes que ya tocan (los llama la alarma). Devuelve cuántos quedan. */
export async function retryPending(storage, env, fetchImpl = globalThis.fetch) {
  const now = Date.now(); let left = 0;
  for (const [k, r] of await storage.list({ prefix: 'office/pushRetry/' })) {
    if (!r || !r.note) { await storage.delete(k); continue; }
    if (r.at > now) { left++; continue; }
    await storage.delete(k);
    await deliver(storage, env, [{ ...r.note, userIds: [r.userId] }], fetchImpl, r.subId);
  }
  for (const r of (await storage.list({ prefix: 'office/pushRetry/' })).values()) if (r?.at > now) left++;
  return { left };
}

/* Observa lo que se guarda en una operación y decide a quién avisar. */
const WATCH = /^office\/(messages|groupMessages|clientMessages|staffAlerts|clientRequests|offers|assignments|quotes|invoices|services)\//;
export function watchDb(db, events) {
  return new Proxy(db, {
    get(target, prop) {
      if (prop === 'put') return async (k, v, ...rest) => {
        if (typeof k === 'string' && WATCH.test(k) && v && typeof v === 'object') { const prev = await target.get(k); const r = await target.put(k, v, ...rest); events.push({ kind: k.split('/')[1], prev: prev || null, next: v }); return r; }
        return target.put(k, v, ...rest);
      };
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });
}

const clip = (s, n = 140) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const dmy = d => d ? String(d).split('-').reverse().join('/') : '';

/* v106 · texto del aviso cuando el mensaje lleva adjunto */
const withAtt = (t, a) => t || (a ? (a.kind === 'image' ? '📷 Foto' : a.kind === 'audio' ? '🎤 Audio' : a.kind === 'video' ? '🎬 Vídeo' : '📎 ' + (a.name || 'Archivo')) : '');
export async function notesFrom(storage, actor, events) {
  if (!events.length) return [];
  const users = [...(await storage.list({ prefix: 'office/users/' })).values()].filter(u => u && u.active !== false && !u.archived);
  const managers = users.filter(u => u.role === 'manager').map(u => u.id);
  const ofWorker = wid => users.filter(u => u.workerId && u.workerId === wid).map(u => u.id);
  const ofClient = cid => users.filter(u => u.role === 'client' && u.clientId === cid).map(u => u.id);
  const urlFor = id => { const u = users.find(x => x.id === id); return u?.role === 'client' ? '/cliente' : u?.role === 'manager' ? '/' : '/empleado'; };
  const svcName = async id => (id && (await storage.get('office/services/' + id))?.name) || 'servicio';
  const workerName = async id => (id && (await storage.get('office/workers/' + id))?.name) || 'Un trabajador';
  const out = [];
  const add = (ids, n) => { const list = [...new Set(ids)].filter(id => id && id !== actor?.id); if (list.length) out.push({ ...n, userIds: list }); };
  const svcCache = {}, asgAll = [];
  for (const { kind, prev, next } of events) {
    /* v90 · trabajador: le quitan del servicio (baja aceptada, puesto borrado, cambio de trabajador, servicio borrado). */
    if (kind === 'assignments' && next.workerId && prev && !prev.archived && prev.status !== 'rejected' && (next.archived || next.status === 'rejected')) {
      add(ofWorker(next.workerId), { title: '❌ Servicio cancelado', body: clip((await svcName(next.serviceId)) + ' · ' + dmy(next.date) + ' ' + next.start + '–' + next.end), url: '/empleado#go=services', tag: 'chg-' + next.id, urgent: true });
      continue;
    }
    if (kind === 'services' && prev && !prev.archived) {
      const changes = [];
      if (next.archived || (next.status === 'cancelled' && prev.status !== 'cancelled')) changes.push('cancelled');
      else { if (prev.venue !== next.venue) changes.push('lugar: ' + (next.venue || '')); if ((prev.callTime || '') !== (next.callTime || '')) changes.push('hora de citación: ' + (next.callTime || '—')); if (prev.name !== next.name) changes.push('nombre: ' + next.name); }
      if (changes.length) {
        if (!asgAll.length) asgAll.push(...[...(await storage.list({ prefix: 'office/assignments/' })).values()]);
        const ids = asgAll.filter(a => a.serviceId === next.id && !a.archived && a.status !== 'rejected' && !a.checkOut).flatMap(a => ofWorker(a.workerId));
        if (changes[0] === 'cancelled') add(ids, { title: '❌ Servicio cancelado', body: clip((prev.name || 'Servicio') + ' · ' + dmy(prev.date)), url: '/empleado#go=services', tag: 'svc-' + next.id, urgent: true });
        else add(ids, { title: 'Cambio en tu servicio', body: clip((next.name || 'Servicio') + ' · ' + changes.join(' · ')), url: '/empleado#go=svc:' + next.id, tag: 'svc-' + next.id });
      }
      continue;
    }
    if (next.archived) continue;
    if (kind === 'messages' && !prev && next.recipientId) {
      const from = users.find(u => u.id === next.senderId);
      add([next.recipientId], { muteKey: next.senderId, muteDefault: from?.role !== 'manager', title: '💬 Mensaje de ' + (from?.name || 'NOVA'), body: clip(withAtt(next.content, next.attachment)), url: urlFor(next.recipientId) + '#chat=' + encodeURIComponent(next.senderId), tag: 'msg-' + next.id });
    } else if (kind === 'groupMessages' && !prev) {
      /* v103 · chat de grupo del servicio: avisa a los del grupo (y a la oficina si escribe el Crew Head). */
      const g = (await serviceGroups(storage)).find(x => x.serviceId === next.serviceId);
      if (g) {
        const n = { title: '👥 ' + g.name, body: clip((next.senderName ? next.senderName + ': ' : '') + withAtt(next.content, next.attachment)), tag: 'grp-' + next.serviceId + '-' + next.id };
        const dual = new Set(users.filter(u => u.role === 'manager' && u.workerId).map(u => u.id));
        add(g.members.filter(id => !managers.includes(id) || dual.has(id)), { ...n, url: '/empleado#chat=' + encodeURIComponent('g:' + next.serviceId) });
        if (next.senderRole !== 'office') add(managers.filter(id => !(dual.has(id) && g.members.includes(id))), { ...n, muteKey: 'g:' + next.serviceId, muteDefault: true, url: '/#chat=' + encodeURIComponent('g:' + next.serviceId) });
      }
    } else if (kind === 'clientMessages' && !prev) {
      const th = next.managerId ? 'cp:' + next.clientId : 'c:' + next.clientId;
      if (next.from === 'client') add(next.managerId ? [next.managerId] : managers, { muteKey: next.managerId ? th : 'c:' + next.clientId, muteDefault: false, title: (next.managerId ? 'Mensaje privado de cliente · ' : 'Mensaje de cliente · ') + (next.authorName || ''), body: clip(withAtt(next.text, next.attachment)), url: '/#chat=' + encodeURIComponent(th), tag: 'cmsg-' + next.id });
      else add(ofClient(next.clientId), { title: '💬 ' + (next.managerId ? (next.authorName || 'Nuevo mensaje') : 'Nuevo mensaje'), body: clip(withAtt(next.text, next.attachment)), url: '/cliente#chat' + (next.managerId ? '=' + encodeURIComponent('m:' + next.managerId) : ''), tag: 'cmsg-' + next.id });
    } else if (kind === 'staffAlerts' && !prev) {
      add(managers, { title: 'Baja: ' + await workerName(next.workerId), body: clip((await svcName(next.serviceId)) + ' · ' + dmy(next.date) + ' ' + (next.start || '') + ' · ' + (next.category || '') + ' — ' + (next.reason || '')), url: '/#go=svc:' + next.serviceId, tag: 'alert-' + next.id, urgent: true });
    } else if (kind === 'clientRequests' && !prev && next.status === 'pending') {
      const T = { quote: 'Nueva petición de servicio', change: 'Cambio en un servicio', names: 'Piden la lista de personal', signup: 'Nueva alta de cliente', rating: 'Valoración de un servicio', 'quote-response': 'Respuesta a un presupuesto' };
      /* v200 · las peticiones de clientes llegan siempre a toda la oficina (silenciar el chat del cliente no las silencia) */
      add(managers, { title: T[next.type] || 'Nueva petición de cliente', body: clip(next.title || ''), url: '/#go=req:' + next.id, tag: 'req-' + next.id });
    } else if (kind === 'offers' && !prev && next.status === 'open') {
      const ids = (next.targets || []).flatMap(ofWorker), i = next.info || {};
      add(ids, offerNote(next));
    } else if (kind === 'assignments' && next.workerId && next.status !== 'rejected') {
      const ids = ofWorker(next.workerId);
      if (!prev && ['pending', 'confirmed'].includes(next.status)) add(ids, { title: '📌 Nueva asignación', body: clip((await svcName(next.serviceId)) + ' · ' + dmy(next.date) + ' ' + next.start + '–' + next.end), url: '/empleado#go=shift:' + next.id, tag: 'shift-' + next.id });
      else if (prev && prev.status !== 'rejected' && !next.checkOut && (prev.date !== next.date || prev.start !== next.start || prev.end !== next.end)) add(ids, { title: '🕒 Cambio de horario', body: clip((await svcName(next.serviceId)) + ' · ' + dmy(next.date) + ' ' + next.start + '–' + next.end), url: '/empleado#go=shift:' + next.id, tag: 'chg-' + next.id });
      else if (prev && prev.status !== 'rejected' && !next.checkIn) {
        const what = [];
        if ((prev.categoryId || prev.role) !== (next.categoryId || next.role)) what.push('categoría: ' + (next.role || next.categoryId || ''));
        if ((prev.team || '') !== (next.team || '')) what.push('equipo/escenario: ' + (next.team || '—'));
        if ((prev.placeId || '') !== (next.placeId || '')) what.push('ubicación');
        if (Number(prev.pause || 0) !== Number(next.pause || 0)) what.push('pausa: ' + (next.pause || 0) + ' h');
        if ((prev.vehicle || '') !== (next.vehicle || '')) what.push('vehículo');
        if ((prev.serviceId || '') !== (next.serviceId || '')) what.push('servicio');
        if (what.length) add(ids, { title: 'Cambio en tu servicio', body: clip((await svcName(next.serviceId)) + ' · ' + dmy(next.date)), url: '/empleado#go=shift:' + next.id, tag: 'chg-' + next.id });
      }
    } else if (kind === 'quotes' && next.status === 'issued' && prev?.status !== 'issued' && next.clientId) {
      add(ofClient(next.clientId), { title: 'Nuevo presupuesto', body: clip((next.serviceName || next.number || 'Presupuesto') + ': revísalo y respóndelo en NOVA Clientes.'), url: '/cliente#go=quote:' + next.id, tag: 'quote-' + next.id });
    } else if (kind === 'invoices' && next.status === 'issued' && prev?.status !== 'issued' && next.clientId) {
      add(ofClient(next.clientId), { title: 'Nueva factura', body: clip((next.number || 'Factura') + ' · ya la tienes disponible en NOVA Clientes.'), url: '/cliente#go=invoice:' + next.id, tag: 'inv-' + next.id });
    }
  }
  /* v107 · la oficina puede silenciar chats: por defecto los trabajadores y los grupos de servicio, no clientes ni oficina. Las bajas siempre avisan. */
  const mutes = {};
  for (const n of out) {
    if (!n.muteKey) continue;
    const keep = [];
    for (const id of n.userIds) {
      if (!managers.includes(id)) { keep.push(id); continue; }
      /* v200 · oficina + trabajador: lo que le llega como trabajador (mensajes de compañeros, coordinadores, su grupo) suena por defecto, aunque esté en modo Office */
      const dualUser = users.find(u => u.id === id && u.workerId);
      if (!(id in mutes)) mutes[id] = (await storage.get('office/chatMutes/' + id)) || {};
      const m = mutes[id][n.muteKey];
      if (!(m === undefined ? (dualUser && n.muteDefault && !String(n.muteKey).startsWith('c:') ? false : n.muteDefault) : m)) keep.push(id);
    }
    n.userIds = keep;
  }
  return out.filter(n => n.userIds.length).map(({ muteKey, muteDefault, ...n }) => n);
}

export async function listSubscriptions(storage, userId) { return [...(await storage.list({ prefix: userId ? subPrefix(userId) : 'office/pushSubs/' })).values()]; }

/* Aviso de «buscamos personal». Los urgentes llevan URGENTE en mayúsculas y el nombre del servicio. */
export function offerNote(o) {
  const i = o.info || {};
  const when = dmy(i.date) + ' ' + (i.start || '') + '–' + (i.end || '');
  return o.urgent
    ? { title: '🚨 URGENTE · ' + String(i.serviceName || 'SERVICIO').toUpperCase(), body: clip('Buscamos personal URGENTEMENTE · ' + when + (i.category ? ' · ' + i.category : '') + (i.venue ? ' · ' + i.venue : '') + '. Entra en NOVA Crew para aceptarlo.'), url: '/empleado#go=offer:' + o.id, tag: 'offer-' + o.id, urgent: true }
    : { title: '📣 Buscamos personal · ' + (i.serviceName || ''), body: clip(when + (i.category ? ' · ' + i.category : '') + (i.venue ? ' · ' + i.venue : '')), url: '/empleado#go=offer:' + o.id, tag: 'offer-' + o.id };
}

/* v92 · Recordatorios (alarma del servicio cada 2 min):
   · ofertas urgentes: cada 2 minutos · ofertas a un grupo: cada 10 minutos (a quien no ha respondido, mientras el hueco siga sin cubrir)
   · turnos asignados sin aceptar ni rechazar: cada 1 h 30 min. */
export const URGENT_EVERY = 120000, GROUP_EVERY = 600000, CONFIRM_EVERY = 5400000;
export async function urgentReminders(storage, env, fetchImpl = globalThis.fetch) {
  /* v200 · también la oficina con ficha de trabajador («Modo trabajador») */
  const users = [...(await storage.list({ prefix: 'office/users/' })).values()].filter(u => u && u.active !== false && !u.archived && (u.role === 'worker' || u.workerId));
  const asg = [...(await storage.list({ prefix: 'office/assignments/' })).values()];
  const now = Date.now(), notes = [];
  const startMs = (d, t) => Date.parse((d || '') + 'T' + (t || '00:00') + ':00Z') - 3600000; // hora de Madrid (aprox.)
  const last = async k => { const v = await storage.get('office/reminders/' + k); return v ? Date.parse(v) : 0; };
  const mark = k => storage.put('office/reminders/' + k, new Date(now).toISOString());
  let pending = 0;
  for (const o of [...(await storage.list({ prefix: 'office/offers/' })).values()]) {
    if (!o || o.status !== 'open' || o.archived) continue;
    const i = o.info || {}, st = startMs(i.date, i.start);
    const covered = asg.some(a => a.orderLineId === o.orderLineId && !a.archived && a.status !== 'rejected');
    const svc = await storage.get('office/services/' + o.serviceId);
    if (covered || !svc || svc.archived || svc.status === 'cancelled' || (Number.isFinite(st) && now > st + 3600000)) continue;
    pending++;
    const every = o.urgent ? URGENT_EVERY : GROUP_EVERY, lk = 'offer-' + o.id;
    const prev = Math.max(await last(lk), Date.parse(o.createdAt || 0) || 0);
    if (now - prev < every - 15000) continue;
    const answered = new Set(Object.keys(o.responses || {}));
    const ids = users.filter(u => (o.targets || []).includes(u.workerId) && !answered.has(u.workerId)).map(u => u.id);
    if (ids.length) notes.push({ ...offerNote(o), userIds: ids });
    await mark(lk);
  }
  for (const a of asg) {
    if (!a || a.archived || a.status !== 'pending' || !a.workerId) continue;
    const st = startMs(a.date, a.start); if (Number.isFinite(st) && now > st) continue;
    pending++;
    const lk = 'confirm-' + a.id, prev = Math.max(await last(lk), Date.parse(a.createdAt || 0) || 0);
    if (now - prev < CONFIRM_EVERY - 15000) continue;
    const ids = users.filter(u => u.workerId === a.workerId).map(u => u.id);
    const svc = await storage.get('office/services/' + a.serviceId);
    if (ids.length) notes.push({ userIds: ids, title: '⏳ Confirma tu servicio', body: clip((svc?.name || 'Servicio') + ' · ' + dmy(a.date) + ' ' + a.start + '–' + a.end + '. Acéptalo o recházalo.'), url: '/empleado#go=shift:' + a.id, tag: 'confirm-' + a.id, urgent: true });
    await mark(lk);
  }
  if (notes.length) await deliver(storage, env, notes, fetchImpl);
  return { pending };
}

/* v181 · Recordatorios de turno (cada 5 min por tarea programada; cada aviso se envía una sola vez):
   · la noche anterior a las 22:00 · 3 h antes del inicio · 15 min antes: «ficha la entrada»
   · al coordinador / Crew Head, a la hora de acabar: «cierra el día (con valoraciones)». */
const MADRID_PARTS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const madridOffset = ts => { const p = Object.fromEntries(MADRID_PARTS.formatToParts(new Date(ts)).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ts / 60000) * 60000; };
export const madridMs = (d, t = '00:00') => { const [y, m, dd] = String(d || '').split('-').map(Number), [h, mi] = String(t || '00:00').split(':').map(Number); if (!y) return NaN; const g = Date.UTC(y, m - 1, dd, h || 0, mi || 0); return g - madridOffset(g - madridOffset(g)); };
const addDay = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const isCrewHeadRole = r => /crew\s*head/i.test(String(r || ''));
export async function shiftReminders(storage, env, fetchImpl = globalThis.fetch, nowMs = Date.now()) {
  const users = [...(await storage.list({ prefix: 'office/users/' })).values()].filter(u => u && u.active !== false && !u.archived);
  const all = [...(await storage.list({ prefix: 'office/assignments/' })).values()].filter(a => a && !a.archived && a.status !== 'rejected' && a.workerId && a.date);
  const svcs = {}; const svc = async id => (svcs[id] ??= await storage.get('office/services/' + id));
  const sent = async k => Boolean(await storage.get('office/reminders/' + k));
  const mark = k => storage.put('office/reminders/' + k, new Date(nowMs).toISOString());
  const ofWorker = wid => users.filter(u => u.workerId === wid).map(u => u.id);
  const notes = [], outLists = {};
  /* v212 · quién escanea el QR de un turno: coordinador del bloque → del servicio → Crew Head del día. Sin nadie = bolo sin coordinador. */
  const scOf = {}, lineOf = {}, blkOf = {};
  const allOps = [...(await storage.list({ prefix: 'office/serviceBlockOperators/' })).values()].filter(o => o && !o.archived && o.kind === 'coordinator');
  const allSc = [...(await storage.list({ prefix: 'office/serviceCoordinators/' })).values()].filter(c => c && !c.archived);
  async function whoScans(a, s) {
    const line = a.orderLineId ? (lineOf[a.orderLineId] ??= await storage.get('office/orderLines/' + a.orderLineId)) : null;
    const blk = line?.blockId ? (blkOf[line.blockId] ??= await storage.get('office/serviceBlocks/' + line.blockId)) : null;
    const me = ofWorker(a.workerId), ok = id => id && !me.includes(id);
    if (blk && !blk.archived) { const c = blk.coordinatorId || allOps.find(o => o.blockId === blk.id)?.userId; if (c) return ok(c) ? [c] : []; }
    const sc = s.coordinatorId || allSc.find(c => c.serviceId === s.id)?.userId; if (sc) return ok(sc) ? [sc] : [];
    const heads = all.filter(x => x.serviceId === a.serviceId && x.workerId !== a.workerId && isCrewHeadRole(x.role) && x.date <= (a.endDate || a.date) && (x.endDate || x.date) >= a.date);
    return [...new Set(heads.flatMap(h => ofWorker(h.workerId)))];
  }
  for (const a of all) {
    const s = await svc(a.serviceId); if (!s || s.archived || ['cancelled', 'completed'].includes(s.status)) continue;
    const ids = ofWorker(a.workerId); if (!ids.length) continue;
    const coords = await whoScans(a, s), solo = !coords.length;
    const clockAct = [{ action: 'clock', title: '⏱️ Fichar', url: '/empleado#go=clock:' + a.id }];
    /* v212 · salida: aviso al acabar y repeticiones (+30 min, +2 h; en bolos sin coordinador también +10 min y +1 h). La hora real la ajusta el coordinador. */
    if (a.checkIn && !a.checkOut && !a.noShow) {
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.parse(a.checkIn)));
      let e = madridMs(day, a.end); if (e <= madridMs(day, a.start)) e += 86400000;
      if (Number.isFinite(e) && nowMs >= e && nowMs < e + 4 * 3600000) {
        const stages = solo ? [0, 10, 30, 60, 120] : [0, 30, 120], late = (nowMs - e) / 60000;
        const due = stages.filter(m => late >= m).pop();
        if (due != null && !(await sent('out-' + a.id + '-' + day + '-' + due))) {
          for (const m of stages) if (m <= due) await mark('out-' + a.id + '-' + day + '-' + m);
          notes.push({ userIds: ids, title: due ? `⏰ Sigues sin fichar la salida (${due >= 60 ? due / 60 + ' h' : due + ' min'})` : '🏁 Tu turno ha terminado: ficha la salida', body: clip((s.name || 'Servicio') + ' · ' + a.start + '–' + a.end + '. Toca para fichar la salida.' + ''), url: '/empleado#go=clock:' + a.id, tag: 'out-' + a.id, urgent: true, actions: [{ action: 'clock', title: '⏱️ Fichar salida', url: '/empleado#go=clock:' + a.id }] });
        }
        /* a los 20 min, el coordinador recibe la lista de quién sigue sin fichar la salida */
        if (!solo && late >= 20) for (const uid of coords) { const k = 'coordout-' + a.serviceId + '-' + day + '-' + uid; (outLists[k] ??= { uid, s, day, names: [] }).names.push(a.workerName || (await storage.get('office/workers/' + a.workerId))?.name || 'Trabajador'); }
      }
    }
    const st = madridMs(a.date, a.start); if (!Number.isFinite(st) || nowMs > st + 30 * 60000) continue;
    const place = a.placeId ? (await storage.get('office/servicePlaces/' + a.placeId))?.name : '';
    const where = place || s.venue || '';
    const what = (s.name || 'Servicio') + ' · ' + a.start + '–' + a.end + (where ? ' · ' + where : '');
    const eve = madridMs(addDay(a.date, -1), '22:00');
    if (nowMs >= eve && nowMs < st - 3 * 3600000 && !(await sent('eve-' + a.id))) { notes.push({ userIds: ids, title: '🗓️ Mañana tienes servicio', body: clip(what), url: '/empleado#go=shift:' + a.id, tag: 'rem-' + a.id }); await mark('eve-' + a.id); }
    if (nowMs >= st - 3 * 3600000 && nowMs < st - 60 * 60000 && !(await sent('h3-' + a.id))) { notes.push({ userIds: ids, title: '⏰ Tu servicio empieza en 3 horas', body: clip(what), url: '/empleado#go=shift:' + a.id, tag: 'rem-' + a.id }); await mark('h3-' + a.id); }
    if (solo && nowMs >= st - 60 * 60000 && nowMs < st - 15 * 60000 && !(await sent('h1-' + a.id))) { notes.push({ userIds: ids, title: '🚶 Tu servicio empieza en 1 hora', body: clip(what + '. Al llegar, ficha la entrada desde la app.'), url: '/empleado#go=shift:' + a.id, tag: 'rem-' + a.id }); await mark('h1-' + a.id); }
    /* v212 · entrada: a los −15 min; en bolos sin coordinador también a la hora y a los +10 min si aún no ha fichado */
    if (!a.checkIn && !a.noShow) {
      const inStages = solo ? [-15, 0, 10] : [-15], m0 = (nowMs - st) / 60000, due = inStages.filter(m => m0 >= m).pop();
      if (due != null && m0 < 30 && !(await sent(due === -15 ? 'in15-' + a.id : 'in' + due + '-' + a.id))) {
        for (const m of inStages) if (m <= due) await mark(m === -15 ? 'in15-' + a.id : 'in' + m + '-' + a.id);
        notes.push({ userIds: ids, title: due > 0 ? '⚠️ Aún no has fichado la entrada' : due === 0 ? '📍 Empieza tu turno: ficha la entrada' : '📍 Ficha tu entrada', body: clip((s.name || 'Tu servicio') + (due > 0 ? ' empezó a las ' + a.start + '. Ficha la entrada ahora.' : ' empieza a las ' + a.start + '. Recuerda fichar la entrada' + (solo ? ' con la ubicación.' : ' con tu QR.'))), url: '/empleado#go=clock:' + a.id, tag: 'rem-' + a.id, urgent: true, actions: clockAct });
      }
    }
  }
  for (const [k, o] of Object.entries(outLists)) { if (await sent(k)) continue; await mark(k); notes.push({ userIds: [o.uid], title: `🕒 ${o.names.length} sin fichar la salida`, body: clip((o.s.name || 'Servicio') + ' · ' + dmy(o.day) + ': ' + o.names.join(', ') + '. Recuérdales que fichen la salida.', 200), url: '/empleado#go=coordination:', tag: k, urgent: true }); }
  // Fin del día de servicio: aviso a coordinadores y Crew Head que aún no lo han cerrado.
  const days = new Map();
  for (const a of all) for (let d = a.date; d <= (a.endDate || a.date); d = addDay(d, 1)) { const k = a.serviceId + '|' + d; if (!days.has(k)) days.set(k, []); days.get(k).push(a); if (d > '2100') break; }
  const blocksOf = {}; const ops = [...(await storage.list({ prefix: 'office/serviceBlockOperators/' })).values()].filter(o => o && !o.archived && o.kind === 'coordinator');
  const svcCoords = [...(await storage.list({ prefix: 'office/serviceCoordinators/' })).values()].filter(c => c && !c.archived);
  for (const [k, rows] of days) {
    const [sid, d] = k.split('|'); const s = await svc(sid); if (!s || s.archived || ['cancelled', 'completed'].includes(s.status)) continue;
    const end = Math.max(...rows.map(a => { let e = madridMs(a.endDate || a.date, a.end); if (e <= madridMs(a.date, a.start)) e += 86400000; return e; }));
    if (!(nowMs >= end && nowMs < end + 6 * 3600000) || await sent('close-' + k)) continue;
    const to = [];
    const crewHeads = rows.filter(a => isCrewHeadRole(a.role));
    if (crewHeads.length && !(await storage.get('office/crewDayClosures/' + sid + '_' + d))) for (const a of crewHeads) for (const id of ofWorker(a.workerId)) to.push([id, '/crew-control/?service=' + encodeURIComponent(sid) + '&date=' + d]);
    const coordIds = new Set();
    for (const a of rows) { if (!a.orderLineId) continue; const line = await storage.get('office/orderLines/' + a.orderLineId); if (!line?.blockId) continue; const blk = blocksOf[line.blockId] ??= await storage.get('office/serviceBlocks/' + line.blockId); if (!blk || blk.archived) continue; if (blk.coordinatorId) coordIds.add(blk.coordinatorId); ops.filter(o => o.blockId === blk.id).forEach(o => coordIds.add(o.userId)); }
    if (s.coordinatorId) coordIds.add(s.coordinatorId); svcCoords.filter(c => c.serviceId === sid).forEach(c => coordIds.add(c.userId));
    for (const uid of coordIds) { const u = users.find(x => x.id === uid); if (!u || u.role === 'manager' && !u.workerId) continue; const c = await storage.get('office/coordClosures/' + sid + '_' + d + '_' + uid); if (c && !c.archived) continue; if (!to.some(t => t[0] === uid)) to.push([uid, '/empleado#go=coordination:']); }
    for (const [uid, url] of to) notes.push({ userIds: [uid], title: '✅ Cierra el día de servicio', body: clip((s.name || 'Servicio') + ' · ' + dmy(d) + ' ha terminado. Revisa horas, pon las valoraciones y cierra el día.'), url, tag: 'close-' + k, urgent: true });
    await mark('close-' + k);
  }
  if (notes.length) await deliver(storage, env, notes, fetchImpl);
  return { sent: notes.length };
}
