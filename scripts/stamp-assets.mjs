// v146 · Cada archivo de /assets lleva como versión (?v=) la huella de su propio contenido.
// Así, al publicar, el móvil solo vuelve a descargar los archivos que han cambiado de verdad
// (antes todos compartían la misma versión y se bajaba toda la app en cada publicación).
// Uso: node scripts/stamp-assets.mjs   (lo ejecuta también el despliegue antes de subir)
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'..','public');
const pages=[...readdirSync(root).filter(f=>f.endsWith('.html')).map(f=>join(root,f)),join(root,'crew-control','index.html')].filter(existsSync);
const memo=new Map();
const hashOf=path=>{
 if(!memo.has(path)){const file=join(root,path);memo.set(path,existsSync(file)?createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,10):null);}
 return memo.get(path);
};
let changed=0;
for(const page of pages){
 const before=readFileSync(page,'utf8');
 const after=before.replace(/(["'(])(\/assets\/[A-Za-z0-9/._-]+\.(?:js|css))\?v=[A-Za-z0-9._-]+/g,(m,q,path)=>{const h=hashOf(path);return h?`${q}${path}?v=${h}`:m;});
 if(after!==before){writeFileSync(page,after);changed++;}
}
console.log(`stamp-assets: ${changed} página(s) actualizada(s)`);
