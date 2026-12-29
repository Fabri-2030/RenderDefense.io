// Skin joints and markings of the C-130J, in metres: (x, y) on the sides and (x, z) from above.
import { L, L2, sheet, tex, tools } from '../comun/calcos.js';
export const SHEET = { lead: .4, len: 30.8, high: 12.1, half: 20.6 };
const INK = '#3a4046';
function star(g, X, Y, u) { // outline-only national insignia
  g.save(); g.translate(X, Y); g.scale(u, u); g.strokeStyle = g.fillStyle = INK; g.lineWidth = .1; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .38 : 1; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.stroke(); for (const s of [1, -1]) { g.strokeRect(s > 0 ? 1.02 : -2, -.28, .98, .56); g.fillRect(s > 0 ? 1.05 : -2, -.05, .92, .1); } g.restore();
}
function sideView(ppm, flip) {
  const { c, g, X } = sheet(SHEET, SHEET.high, ppm, flip), Y = y => (SHEET.high - y) * ppm, t = tools(g, X, Y, ppm, flip), { pl, fill, box, text, note } = t;
  pl([[1.3, 2.85], [1.42, 2.6], [1.67, 2.2], [1.68, .86]], L, .016);
  for (const x of [3.85, 5.9, 7.6, 9.4, 11.1, 12.9, 14.7, 16.5, 17.75, 19.3, 20.9, 22.5, 24.1, 25.7]) pl([[x, .3], [x, 5.6]], L2, .01);
  pl([[1.7, 2.22], [17.7, 2.22]], L2, .01); pl([[4, 3.45], [11, 3.45]], L2, .01); pl([[17.7, 3.4], [25, 4.6]], L2, .01); pl([[17.75, 1.62], [21.1, 2.55], [24.6, 3.75]], L, .016);
  for (const [a, b, d, e] of [[6.05, .95, 6.9, 1.2], [3.2, 1.5, 3.55, 2.05], [18.2, 1.75, 18.95, 2.95], [22.9, 4.2, 23.5, 4.55], [10.6, 2.7, 11.3, 3.2]]) box(a, b, d, e, L, .012);
  if (flip) box(4.8, .68, 5.72, 2.1, L, .014);
  // walkway and prop warning stripe
  pl([[8.7, .5], [8.7, 3.3]], '#a33a30', .03); box(16.85, .9, 17.7, 2.95, L, .014, .1);
  // fin
  pl([[26.6, 11.05], [28.5, 11.05]], L2, .012); pl([[24.35, 6.65], [28, 5.95]], L2, .012); pl([[25.7, 9.4], [28, 9.4]], L2, .012); pl([[25.1, 8.2], [28.0, 7.9]], L2, .012); pl([[28.9, 5.3], [28.35, 8.6]], L2, .012);
  { const b = [[24.85, 7.75], [29.13, 7.75], [29.23, 7.1], [24.55, 7.1]]; fill(b, '#e4e6e6'); pl(b, INK, .05, true); }
  text('THE ROCK', 26.6, 7.42, .46, INK, { w: 700, wide: 1.15 }); text('64636', 26.75, 6.55, .62, INK, { w: 700, wide: 1.1 }); text('AMC', 26.95, 8.4, .66, INK, { w: 700, wide: 1.15 });
  { const x = X(27.15) - .68 * ppm, y = Y(9.85), w = 1.36 * ppm, h = .8 * ppm; for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#dfe0df' : '#a8343b'; g.fillRect(x, y + i * h / 13, w, h / 13 + .5); } const cx = flip ? x + w * .6 : x; g.fillStyle = '#333c63'; g.fillRect(cx, y, w * .4, h * 7 / 13); g.fillStyle = '#e6e7e8'; for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(cx + w * .4 * (q + .5) / 6, y + h * 7 / 13 * (r + .5) / 5, .017 * ppm, 0, 7); g.fill(); } }
  text('U. S.  AIR  FORCE', 8.0, 3.72, .46, INK, { w: 700, wide: 1.2 }); text('4636', 4.25, 2.62, .26, INK, { w: 700, wide: 1.15 }); text('463 AG', 4.25, 2.36, .24, INK, { w: 700, wide: 1.1 });
  star(g, X(20.2), Y(3.45), .52 * ppm); text('RESCUE', 7.08, 1.85, .1, '#c9b24a', { wide: 1.1 });
  for (const [x, y, n, w] of [[5.9, 2.0, 3, .3], [10.2, 3.1, 3, .3], [18.4, 2.5, 3, .3], [3.3, 1.35, 2, .25], [22.3, 3.7, 2, .3]]) note(x, y, n, w);
  return tex(c);
}
function planView(ppm, under) {
  const { c, g, X } = sheet(SHEET, SHEET.half * 2, ppm, false), Y = z => (z + SHEET.half) * ppm, t = tools(g, X, Y, ppm, false), { pl, box } = t;
  const te = z => 16.8 - 1.4 * Math.max(0, (z - 5.2) / 14.1), le = z => 11.93 + .7 * Math.max(0, (z - 5.2) / 14.1);
  for (const s of [1, -1]) {
    const m = p => p.map(([x, z]) => [x, z * s]);
    pl(m([[le(2.4) + .5, 2.4], [le(5.2) + .5, 5.2], [le(19.6) + .4, 19.6]]), L, .016); pl(m([[15.45, 2.4], [15.42, 5.2], [14.95, 12.4]]), L, .022); pl(m([[14.95, 12.4], [14.6, 19.4], [15.4, 19.4]]), L, .022); pl(m([[te(12.4), 12.4], [14.95, 12.4]]), L, .022); pl(m([[14.2, 2.4], [14.0, 19.4]]), L2, .012); pl(m([[13.1, 2.4], [13.3, 19.4]]), L2, .012);
    for (const z of [3.6, 6.4, 7.6, 8.9, 11.4, 12.9, 14.4, 15.9, 17.4, 18.7]) pl(m([[le(z) + .5, z], [15.1, z]]), L2, .01);
    pl(m([[28.0, .6], [27.95, 7.7]]), L, .018); for (const z of [2.2, 4, 5.8]) pl(m([[25.6 + z * .13, z], [28, z]]), L2, .01); pl(m([[17.75, 1.5], [24.6, 1.0]]), L2, .012);
    if (!under) { box(12.6, s * 2.5, 15.3, s * 3.3, '#c9cdcf', .045, .02); for (const x of [6.5, 9.5, 19, 21]) pl(m([[x, 0], [x, 1.6]]), L2, .01); }
    else { pl(m([[21.1, 0], [21.1, 1.5]]), L, .02); pl(m([[17.75, 0], [17.75, 1.6]]), L, .02); pl(m([[2.7, .42], [4.3, .42]]), L, .014); }
  }
  // seen from above the nose points left; the under sheet reads the same way round
  star(g, X(13.9), Y(under ? 15.3 : -15.3), .95 * ppm); g.save(); g.translate(X(13.95), Y(under ? -15.3 : 15.3)); g.rotate(Math.PI / 2); if (!under) g.scale(-1, 1); g.fillStyle = INK; g.font = `700 ${1.7 * ppm}px "DIN Condensed","Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(1.25, 1); g.fillText('USAF', 0, 0); g.restore();
  return tex(c);
}
export const paint = low => { const a = low ? 64 : 128, b = low ? 48 : 92; return { port: sideView(a, false), starboard: sideView(a, true), top: planView(b, false), under: planView(b / 1.5, true) }; };
