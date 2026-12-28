/* v223 · Análisis técnico de justificantes (fotos y PDF) para detectar falsificaciones:
   - imágenes generadas o retocadas con IA (credenciales C2PA / «Content Credentials», metadatos de Stable Diffusion, Firefly, DALL·E, Midjourney…);
   - retoques con editores (Photoshop, Canva, Picsart, Snapseed…) e historial de edición en XMP;
   - PDF modificados después de crearse (varias revisiones, fechas de creación y modificación distintas, texto añadido encima,
     editores de PDF online, PDF «impreso» desde un editor de imágenes);
   - el mismo archivo usado en otra baja (de la misma persona o de otra).
   No acusa a nadie: da señales con su nivel (alto / medio / info) para que la IA y la oficina decidan. */

const AI_GEN = /(stable[ _-]?diffusion|comfyui|automatic1111|novelai|midjourney|dall[·.\- ]?e|openai|chatgpt|firefly|generative fill|google imagen|gemini|leonardo\.ai|ideogram|flux\.1|black forest labs|sdxl|dreamstudio|nightcafe|craiyon|bing image creator|copilot designer|grok)/i;
const IMG_EDITORS = /(adobe photoshop|photoshop|gimp|snapseed|canva|picsart|lightroom|pixlr|fotor|remini|faceapp|photopea|affinity photo|paint\.net|inshot|polarr|vsco|facetune|meitu|picmonkey|befunky)/i;
const PDF_EDITORS = /(ilovepdf|smallpdf|sejda|pdfescape|pdf24|pdffiller|dochub|sodapdf|foxit phantom|pdfelement|wondershare|nitro pro|pdf-xchange editor|pdf candy|pdfsimpli|formswift|pdfguru|lightpdf|xodo|pdf expert|adobe acrobat pro|acrobat pro|canva|photoshop|gimp|chatgpt|openai)/i;

export async function sha256Hex(bytes) {
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const latin1 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
const pdfDate = v => { const m = /D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/.exec(v || ''); return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}:00Z`) : NaN; };
const pdfStr = (txt, k) => { const m = new RegExp('/' + k + '\\s*\\(((?:\\\\.|[^\\\\)]){0,200})\\)').exec(txt); if (m) return m[1].replace(/\\(.)/g, '$1'); const x = new RegExp('<' + 'xmp:' + k + '>([^<]{0,200})<').exec(txt) || new RegExp('<pdf:' + k + '>([^<]{0,200})<').exec(txt); return x ? x[1] : ''; };

export function analyzeProof(bytes, name = '', refDate = '') {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const signals = [], meta = {};
  const add = (level, text) => { if (!signals.some(s => s.text === text)) signals.push({ level, text }); };
  const head = latin1(u8.subarray(0, Math.min(u8.length, 400000))), tail = u8.length > 400000 ? latin1(u8.subarray(Math.max(0, u8.length - 200000))) : '';
  const all = head + tail;
  const isPdf = head.startsWith('%PDF'), isPng = u8[0] === 0x89 && u8[1] === 0x50, isJpg = u8[0] === 0xff && u8[1] === 0xd8;
  meta.kind = isPdf ? 'pdf' : isPng ? 'png' : isJpg ? 'jpg' : 'otro';
  if (!isPdf && !isPng && !isJpg) add('medio', 'El archivo no es una foto ni un PDF normal (o tiene la extensión cambiada).');
  if (/\.pdf$/i.test(name) && !isPdf) add('alto', 'Dice ser un PDF pero por dentro no lo es (extensión cambiada).');

  /* Credenciales de contenido (C2PA) y marcas de IA */
  if (/c2pa|jumbf|\bjumb\b/i.test(all)) {
    meta.c2pa = true;
    if (/trainedAlgorithmicMedia/i.test(all) && !/compositeWithTrainedAlgorithmicMedia/i.test(all)) add('alto', 'Las credenciales del archivo (C2PA) dicen que la imagen está GENERADA con inteligencia artificial.');
    if (/compositeWithTrainedAlgorithmicMedia|algorithmicallyEnhanced/i.test(all)) add('alto', 'Las credenciales del archivo (C2PA) dicen que la imagen está EDITADA con inteligencia artificial.');
    if (/c2pa\.edited|c2pa\.color_adjustments|c2pa\.cropped/i.test(all)) add('medio', 'Las credenciales del archivo indican que se ha editado.');
  }
  if (/DigitalSourceType[^<>]{0,80}trainedAlgorithmicMedia/i.test(all)) add('alto', 'Los metadatos IPTC marcan la imagen como generada por IA.');
  if (isPng && /(tEXt|iTXt)[\s\S]{0,40}parameters[\s\S]{0,400}(Steps:|Sampler:|CFG scale|Seed:|Negative prompt)/i.test(head)) add('alto', 'La imagen lleva los parámetros de un generador de imágenes por IA (Stable Diffusion).');
  if (/"prompt"\s*:\s*\{[\s\S]{0,200}"class_type"/.test(head)) add('alto', 'La imagen lleva el flujo de trabajo de ComfyUI (generada por IA).');
  /* las marcas de IA solo se buscan en los metadatos (no en el texto del documento) */
  const xmp = (all.match(/<x:xmpmeta[\s\S]{0,60000}?<\/x:xmpmeta>/g) || []).join(' ');
  const pngText = isPng ? (head.match(/(?:tEXt|iTXt)[\x20-\x7e\n]{0,600}/g) || []).join(' ') : '';
  const exifSw = (/Software\0*[\s\S]{0,4}([\x20-\x7e]{3,60})/.exec(head.slice(0, 70000)) || [])[1] || '';
  const metaText = [xmp, pngText, exifSw, isPdf ? pdfStr(all, 'Producer') + ' ' + pdfStr(all, 'Creator') : ''].join(' ');
  const gen = AI_GEN.exec(metaText); if (gen && !signals.some(s => s.level === 'alto' && /IA/.test(s.text))) add('alto', `Los metadatos mencionan «${gen[1]}» (herramienta de IA).`);

  if (isPdf) {
    const producer = pdfStr(all, 'Producer'), creator = pdfStr(all, 'Creator') || pdfStr(all, 'CreatorTool');
    Object.assign(meta, { producer, creator });
    const created = pdfDate(pdfStr(all, 'CreationDate') || (/<xmp:CreateDate>([^<]+)</.exec(all) || [])[1]), modified = pdfDate(pdfStr(all, 'ModDate') || (/<xmp:ModifyDate>([^<]+)</.exec(all) || [])[1]);
    if (Number.isFinite(created)) meta.created = new Date(created).toISOString().slice(0, 10);
    if (Number.isFinite(modified)) meta.modified = new Date(modified).toISOString().slice(0, 10);
    const ed = PDF_EDITORS.exec(producer + ' ' + creator);
    if (ed) add(/photoshop|gimp|canva|chatgpt|openai/i.test(ed[1]) ? 'alto' : 'medio', `El PDF se ha hecho o modificado con «${ed[1]}»${/photoshop|gimp|canva/i.test(ed[1]) ? ' (un editor de imágenes/diseño: un justificante oficial no sale de ahí)' : ' (un editor de PDF)'}.`);
    const eofs = (all.match(/%%EOF/g) || []).length;
    if (eofs > 1) add('medio', `El PDF tiene ${eofs} versiones guardadas: se modificó después de crearse.`);
    if (Number.isFinite(created) && Number.isFinite(modified) && modified - created > 36 * 3600000) add('medio', `El PDF se creó el ${meta.created} y se modificó el ${meta.modified}.`);
    if (/\/Subtype\s*\/FreeText|\/Subtype\s*\/Stamp|\/Subtype\s*\/Square[\s\S]{0,200}\/IC/.test(all)) add('medio', 'El PDF tiene cuadros de texto o sellos añadidos encima (anotaciones).');
    if (/\/Subtype\s*\/Image/.test(all) && !/\/Font/.test(all)) add('info', 'El PDF solo contiene una imagen (foto o escaneo), sin texto real.');
    if (/xmpMM:History[\s\S]{0,2000}(saved|converted)[\s\S]{0,400}(Photoshop|Illustrator|Canva)/i.test(all)) add('alto', 'El historial del PDF muestra que pasó por un editor de imágenes.');
  } else {
    const sw = /Software\0*[\s\S]{0,4}([\x20-\x7e]{3,60})/.exec(head);
    const xsw = /<xmp:CreatorTool>([^<]{1,80})</.exec(all) || /photoshop:History|stEvt:softwareAgent="([^"]{1,80})"/.exec(all);
    const softwareText = (sw ? sw[1] : '') + ' ' + (xsw ? (xsw[1] || '') : '');
    const ie = IMG_EDITORS.exec(softwareText) || IMG_EDITORS.exec((/stEvt:softwareAgent="([^"]+)"/.exec(all) || [])[1] || '');
    if (ie) { meta.software = ie[1]; add('medio', `La imagen se ha guardado con «${ie[1]}» (programa de retoque).`); }
    if (/stEvt:action="(saved|derived|converted)"/.test(all) && /photoshop|gimp|affinity|canva/i.test(all)) add('medio', 'La imagen tiene historial de edición (XMP).');
    const dto = /(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(head);
    if (dto) { meta.taken = `${dto[1]}-${dto[2]}-${dto[3]}`; if (refDate && Math.abs(Date.parse(meta.taken) - Date.parse(refDate)) > 45 * 86400000) add('medio', `La foto se hizo el ${meta.taken}, lejos de la fecha de la baja.`); }
    if (isJpg && !/Exif/.test(head.slice(0, 2000)) && !/JFIF/.test(head.slice(0, 40))) add('info', 'La imagen no tiene datos de cámara (puede ser una captura de pantalla o un archivo regenerado).');
    if (u8.length < 25000 && (isJpg || isPng)) add('info', 'Imagen muy pequeña o muy comprimida: difícil de verificar.');
  }
  const risk = signals.some(s => s.level === 'alto') ? 'alto' : signals.filter(s => s.level === 'medio').length >= 2 ? 'alto' : signals.some(s => s.level === 'medio') ? 'medio' : 'bajo';
  return { risk, signals, meta };
}
