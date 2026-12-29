// node build.mjs            -> dist/     the website: menu, one page per model, shared code in hashed files
// node build.mjs --offline  -> offline/  one self-contained HTML per model (double click to open)
import { build } from 'esbuild';
import { createHash } from 'crypto';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'fs';
import { MODELS, GROUPS } from './src/comun/modelos.js';
const ids = Object.keys(MODELS), read = f => readFileSync(f, 'utf8');
const common = { bundle: true, minify: true, target: 'es2022', legalComments: 'none' };
const ICON = `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#000"/><path d="M16 5l10 5.5v11L16 27 6 21.500v-11zM6 10.500l10 5.500 10-5.500M16 16v11" fill="none" stroke="#fafafa" stroke-width="2" stroke-linejoin="round"/></svg>')}">`;
const page = (id, head, menu, js) => read('src/comun/plantilla.html').replaceAll('__TITLE__', MODELS[id].title).replace('__DESC__', MODELS[id].desc).replace('__KIND__', MODELS[id].kind).replace('<!--HEAD-->', ICON + head).replace('<!--MENU-->', menu).replace('<!--JS-->', () => js);
// Geist and Geist Mono (OFL), latin only: hashed files on the website, embedded in the offline pages
const FONTS = [['Geist', 'geist'], ['Geist Mono', 'geist-mono']].map(([name, f]) => ({ name, f, data: readFileSync(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`) }));
const fonts = url => `<style>${FONTS.map(f => `@font-face{font-family:"${f.name}";font-weight:100 900;font-display:swap;src:url(${url(f)}) format("woff2")}`).join('')}</style>`;
const save = (f, s) => { writeFileSync(f, s); console.log(f, (s.length / 1024).toFixed(0) + ' KB'); };

if (process.argv.includes('--offline')) {
  mkdirSync('offline', { recursive: true });
  for (const id of ids) {
    const r = await build({ ...common, entryPoints: [`src/${id}/main.js`], format: 'iife', write: false });
    save(`offline/${id}.html`, page(id, fonts(f => 'data:font/woff2;base64,' + f.data.toString('base64')), '', `<script>${r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`));
  }
} else {
  rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/assets', { recursive: true });
  const r = await build({ ...common, entryPoints: Object.fromEntries(ids.map(id => [id, `src/${id}/main.js`])), format: 'esm', splitting: true, outdir: 'dist/assets', entryNames: '[name]-[hash]', chunkNames: 'comun-[hash]', metafile: true });
  const files = {}; // everything each model needs, entry first
  for (const [f, o] of Object.entries(r.metafile.outputs)) { console.log(f, (o.bytes / 1024).toFixed(0) + ' KB'); const id = ids.find(i => o.entryPoint === `src/${i}/main.js`); if (id) files[id] = [f, ...o.imports.filter(i => i.kind === 'import-statement').map(i => i.path)].map(p => p.replace('dist', '')); }
  const img = f => { const b = readFileSync(`img/${f}.webp`), n = `/assets/${f}-${createHash('sha256').update(b).digest('hex').slice(0, 8)}.webp`; writeFileSync('dist' + n, b); return n; };
  const fontUrl = Object.fromEntries(FONTS.map(({ f, data }) => { const n = `/assets/${f}-${createHash('sha256').update(data).digest('hex').slice(0, 8)}.woff2`; writeFileSync('dist' + n, data); return [f, n]; }));
  const type = Object.values(fontUrl).map(u => `<link rel="preload" as="font" type="font/woff2" href="${u}" crossorigin>`).join('') + fonts(f => fontUrl[f.f]);
  const pages = () => { for (const id of ids) save(`dist/${id}.html`, page(id, type + files[id].slice(1).map(f => `<link rel="modulepreload" href="${f}">`).join(''), '<a id="menu" href="/">Volver al menú</a>', `<script type="module" src="${files[id][0]}"></script>` + REG)); };
  const card = id => { const m = MODELS[id]; return `<a href="/${id}" data-id="${id}"><picture><source media="(max-width:760px)" srcset="${img(id + '-movil')}"><img src="${img(id)}" alt="" width="1920" height="620"${id === ids[0] ? ' fetchpriority="high"' : ' loading="lazy"'}></picture><div class="t"><h3>${m.title}</h3><p>${m.kind}. ${m.scenes}.</p><span class="go">Ver en 3D</span></div></a>`; };
  // stored in the browser: every model's code and the fonts ahead of time, covers as they are seen
  const REG = "<script>addEventListener('load',()=>setTimeout(()=>navigator.connection?.saveData||navigator.serviceWorker?.register('/sw.js').catch(()=>{}),1500))</script>";
  const of = g => ids.filter(id => MODELS[id].group === g), names = Object.entries(GROUPS), num = n => `<span class="n">${n}</span>`;
  const cards = names.map(([g, name]) => `<section id="s-${g}" aria-labelledby="t-${g}"><h2 class="g" id="t-${g}">${name}</h2>${of(g).map(card).join('\n')}</section>`).join('\n');
  const tabs = [['', 'Todos', ids.length], ...names.map(([g, name]) => [g, name, of(g).length])].map(([g, name, n]) => `<button data-g="${g}" aria-pressed="${!g}">${name}${num(n)}</button>`).join('');
  save('dist/index.html', read('src/menu.html').replace('<!--HEAD-->', ICON + type).replace('<!--CARDS-->', cards).replace('<!--TABS-->', tabs).replace('/*FILES*/{}', JSON.stringify(files)).replace('</body>', () => REG + '</body>'));
  pages();
  const all = readdirSync('dist/assets').sort().map(f => '/assets/' + f);
  save('dist/sw.js', read('src/sw.js').replace('__KEEP__', JSON.stringify(all)).replace('__FIRST__', JSON.stringify(all.filter(f => !f.endsWith('.webp')))));
  save('dist/404.html', `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Página no encontrada</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;text-align:center;background:#000;color:#fafafa;font:500 18px system-ui"><div>Esta página no existe.</div><a href="/" style="color:inherit">Ver los modelos 3D</a>`);
}
