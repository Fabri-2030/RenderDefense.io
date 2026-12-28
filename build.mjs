// Builds one self-contained HTML per model into dist/ (works offline, double click to open).
import { buildSync } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const MODELS = {
  fcx20: ['FCX20', 'Visor 3D interactivo del buque FCX20, modelado a partir de su plano lateral y su plano en perspectiva. Se gira 360 grados y se recorre por vistas y detalles, sobre el mar o en un estudio que deja ver la quilla. Maqueta virtual, modelo de barco, 3D ship viewer.'],
  m346: ['M-346', 'Visor 3D interactivo del avión de entrenamiento M-346 (T-346A), modelado a partir de su plano de tres vistas. Se gira 360 grados en pista, en vuelo o en estudio, con cabina que se abre y tren retráctil. Maqueta virtual, 3D aircraft viewer.']
};
mkdirSync('dist', { recursive: true });
const tpl = readFileSync('src/comun/plantilla.html', 'utf8');
for (const [id, [title, desc]] of Object.entries(MODELS)) {
  const js = buildSync({ entryPoints: [`src/${id}/main.js`], bundle: true, minify: true, format: 'iife', write: false, target: 'es2021' }).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = tpl.replaceAll('__TITLE__', title).replace('__DESC__', desc).replace('<!--JS-->', () => `<script>${js}</script>`);
  writeFileSync(`dist/${id}.html`, html); console.log(`dist/${id}.html ${(html.length / 1e6).toFixed(2)} MB`);
}
