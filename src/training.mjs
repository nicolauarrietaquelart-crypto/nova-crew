/* v204 · Formación: cursos con presentación (PowerPoint o PDF) y test final.
   - Gestoría crea cursos, sube la presentación (en trozos: hasta 40 MB), escribe el test y elige a quién se asigna.
   - «Montaje y eventos» existe siempre y está asignado a todo el mundo.
   - El trabajador ve la presentación y hace el test; las respuestas correctas nunca salen del servidor. */
export const PART = 3000000;           // caracteres base64 por petición de subida (≈2,2 MB)
const PER_KEY = 60000, KEYS_PER_PART = PART / PER_KEY;
export const MAX_COURSE_FILE = 40 * 1024 * 1024;
export const DEFAULT_COURSE_ID = 'course-montaje-eventos';

export const DEFAULT_COURSE = {
  id: DEFAULT_COURSE_ID, name: 'Montaje y eventos', default: true, assignAll: true, workerIds: [], passScore: 70, active: true,
  description: 'Curso básico obligatorio para todo el personal: seguridad en montajes, EPI, manipulación de cargas y normas de trabajo en eventos.',
  questions: [
    { q: '¿Qué EPI es obligatorio llevar siempre en un montaje?', options: ['Calzado de seguridad', 'Gorra', 'Gafas de sol', 'Ninguno si hace calor'], correct: 0 },
    { q: 'Para levantar una carga pesada del suelo debes…', options: ['Doblar la espalda con las piernas rectas', 'Flexionar las rodillas y mantener la espalda recta', 'Levantarla de golpe', 'Girar el tronco mientras la subes'], correct: 1 },
    { q: 'Si una carga pesa demasiado para una persona…', options: ['La arrastro como pueda', 'Pido ayuda o uso medios mecánicos', 'Espero a que se vaya el coordinador', 'La dejo donde está sin avisar'], correct: 1 },
    { q: '¿Qué haces si ves una situación de riesgo (cables sueltos, carga mal amarrada…)?', options: ['Nada, no es mi tarea', 'Lo comento al acabar el día', 'Aviso enseguida al coordinador o al responsable', 'Lo grabo con el móvil'], correct: 2 },
    { q: 'Al llegar al servicio, lo primero es…', options: ['Fichar la entrada y presentarme al coordinador', 'Empezar a trabajar en lo que vea', 'Ir a por un café', 'Esperar en la furgoneta'], correct: 0 },
    { q: 'Cuando trabaja una carretilla elevadora cerca…', options: ['Paso por delante para ir más rápido', 'Me mantengo fuera de su zona de trabajo', 'Me subo a las horquillas', 'No pasa nada si llevo chaleco'], correct: 1 },
    { q: 'Si no puedes acudir a un turno confirmado…', options: ['No digo nada', 'Aviso cuanto antes desde la app o por teléfono', 'Mando a un amigo', 'Aviso al día siguiente'], correct: 1 },
    { q: 'El uniforme y la imagen en un evento…', options: ['Da igual, nadie se fija', 'Son parte del trabajo: ropa indicada, limpia y sin distintivos ajenos', 'Solo importan en la cena', 'Los decide cada uno'], correct: 1 }
  ]
};

const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function normalizeQuestions(list, fail) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const [i, q] of list.entries()) {
    const text = clean(q?.q, 400); if (!text) continue;
    const options = (Array.isArray(q.options) ? q.options : []).map(o => clean(o, 200)).filter(Boolean).slice(0, 6);
    if (options.length < 2) fail(`La pregunta ${i + 1} necesita al menos 2 respuestas.`);
    const correct = Number(q.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) fail(`Marca la respuesta correcta de la pregunta ${i + 1}.`);
    out.push({ id: clean(q.id, 40) || 'q' + (i + 1) + '-' + Math.random().toString(36).slice(2, 7), q: text, options, correct });
  }
  if (out.length > 60) fail('Máximo 60 preguntas por test.');
  return out;
}

const catKey = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase().replace(/\s+/g, ' ');
/* v206 · un curso ligado a categorías se asigna solo a quien tenga abierta alguna de ellas (y tiene que hacerlo) */
export const byCategory = (c, worker) => !!worker && (c.categories || []).length > 0 && (worker.categories || []).some(x => (c.categories || []).some(k => catKey(k) === catKey(x)));
export const assignedTo = (c, workerId, worker = null) => !!workerId && c.active !== false && !c.archived && (c.assignAll || (c.workerIds || []).includes(workerId) || byCategory(c, worker));
export const KINDS = ['online', 'presencial', 'medical'];
/* Al aprobar (test o asistencia) se abren las categorías del curso en la ficha del trabajador. */
export function unlockCategories(worker, course) {
  const own = Array.isArray(worker.categories) ? worker.categories : [], keys = new Set(own.map(catKey));
  const add = (course.categories || []).filter(c => !keys.has(catKey(c)));
  return add.length ? { ...worker, categories: [...own, ...add], defaultCatsApplied: worker.defaultCatsApplied ?? false, revision: (worker.revision || 0) + 1, updatedAt: new Date().toISOString() } : null;
}

/* Lo que ve cada persona: Gestoría todo; el trabajador sus cursos sin las respuestas correctas. */
export function coursesFor(courses, actor, worker = null) {
  const list = courses.filter(c => !c.archived);
  if (actor.role === 'manager') return list;
  return list.filter(c => assignedTo(c, actor.workerId, worker)).map(({ questions, workerIds, ...c }) => ({ ...c, questions: (questions || []).map(({ correct, ...q }) => q) }));
}

export function grade(course, answers) {
  const qs = course.questions || [], a = Array.isArray(answers) ? answers : [];
  const wrong = []; let ok = 0;
  qs.forEach((q, i) => { if (Number(a[i]) === q.correct) ok++; else wrong.push(i); });
  const score = qs.length ? Math.round(ok * 100 / qs.length) : 0;
  return { score, correctCount: ok, total: qs.length, wrong, passed: qs.length > 0 && score >= (Number(course.passScore) || 70) };
}

/* Subida en partes: cada parte se guarda en claves de 60 000 caracteres como el resto de archivos. */
export async function storePart(db, { id, index, total, content }, fail) {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(content) || content.length % 4 !== 0) fail('Archivo incorrecto.');
  if (index < total - 1 && content.length !== PART) fail('Parte de archivo incorrecta.');
  if (content.length > PART) fail('Parte demasiado grande.');
  for (let j = 0; j * PER_KEY < content.length; j++) await db.put(`office/file/${id}/${index * KEYS_PER_PART + j}`, content.slice(j * PER_KEY, (j + 1) * PER_KEY));
  return index === total - 1 ? (total - 1) * KEYS_PER_PART + Math.ceil(content.length / PER_KEY) : null;
}

export function fileKind(name) {
  if (/\.pdf$/i.test(name)) return 'pdf';
  if (/\.pptx$/i.test(name)) return 'pptx';
  if (/\.ppt$/i.test(name)) return 'ppt';
  if (/\.(key)$/i.test(name)) return 'key';
  return '';
}
export const CONTENT_TYPE = { pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ppt: 'application/vnd.ms-powerpoint', key: 'application/x-iwork-keynote-sffkey' };
