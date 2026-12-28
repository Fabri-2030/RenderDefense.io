// Panel lines and markings of the F-16BM, in metres: (x, y) on the sides and (x, z) seen from above.
import * as T from 'three';
export const SHEET = { lead: .8, len: 15.6, high: 5.3, half: 5.1 };
const L = 'rgba(22,24,26,.72)', L2 = 'rgba(22,24,26,.42)', PALE = '#c9cdcf', DARK = '#3f4347', DOME = '#8d9498';
function sheet(h, ppm, flip) {
  const c = document.createElement('canvas'); c.width = Math.round(SHEET.len * ppm); c.height = Math.round(h * ppm); const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const X = x => (flip ? SHEET.len - x - SHEET.lead : x + SHEET.lead) * ppm; return { c, g, X };
}
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.premultiplyAlpha = true; return t; };
function tools(g, X, Y, ppm, flip) {
  const path = (pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); close && g.closePath(); };
  const pl = (pts, col = L, w = .008, close) => { g.strokeStyle = col; g.lineWidth = w * ppm; path(pts, close); g.stroke(); }, fill = (pts, col) => { g.fillStyle = col; path(pts, true); g.fill(); };
  const box = (x0, y0, x1, y1, col = L2, w = .008, r = .04) => { const a = Math.min(X(x0), X(x1)), b = Math.min(Y(y0), Y(y1)); g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); g.roundRect(a, b, Math.abs(X(x1) - X(x0)), Math.abs(Y(y1) - Y(y0)), r * ppm); g.stroke(); };
  const ring = (x, y, r, col = L2, w = .007) => { g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); g.arc(X(x), Y(y), r * ppm, 0, 7); g.stroke(); };
  const text = (s, x, y, h, col = PALE, o = {}) => { g.save(); g.translate(X(x), Y(y)); if (o.rot) g.rotate(o.rot); if (o.sk) g.transform(1, 0, o.sk, 1, 0, 0); if (o.wide) g.scale(o.wide, 1); g.font = `${o.w || 600} ${h * ppm}px "DIN Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  // low-visibility cockade
  const cockade = (x, y, r) => { for (const [k, c] of [[1, PALE], [.74, '#6d7276'], [.36, PALE]]) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r * k * ppm, 0, 7); g.fill(); } };
  // tiny stencil notes
  const note = (x, y, n = 3, w = .16) => { for (let i = 0; i < n; i++) { let a = x; while (a < x + w * (1 - .2 * (i % 2))) { const l = .012 + .02 * Math.abs(Math.sin(a * 91 + i * 7)); g.strokeStyle = 'rgba(201,205,207,.75)'; g.lineWidth = .007 * ppm; g.lineCap = 'butt'; path([[a, y - i * .022], [a + l, y - i * .022]]); g.stroke(); a += l + .01; } } g.lineCap = 'round'; };
  return { pl, fill, box, ring, text, cockade, note };
}
function sideView(ppm, flip) {
  const { c, g, X } = sheet(SHEET.high, ppm, flip), Y = y => (SHEET.high - y) * ppm, dir = flip ? -1 : 1, { pl, fill, box, ring, text, note } = tools(g, X, Y, ppm, flip);
  fill([[-.1, 1], [1.744, 1], [1.744, 2.6], [-.1, 2.6]], DOME); pl([[1.744, 1.3], [1.744, 2.4]], L, .012);
  for (const [a, b] of [[1.9, 1.66], [2.0, 1.86], [2.02, 1.52]]) pl([[.25, b], [1.7, a === 2 ? 2.0 : a === 1.9 ? 1.71 : 1.56]], 'rgba(60,64,68,.45)', .008);
  // frames and access panels, forebody to tail
  for (const [x, a, b] of [[2.49, 1.3, 2.46], [3.4, 1.86, 2.44], [4.77, 1.3, 2.5], [5.32, 1.7, 2.5], [6.1, 1.9, 2.55], [7.2, 1.86, 2.75], [11.36, 1.1, 2.95], [11.67, 1.1, 2.55], [12.62, 1.2, 2.5], [12.98, 1.2, 2.45]]) pl([[x, a], [x, b]], x === 11.36 ? L : L2, x === 11.36 ? .011 : .008);
  pl([[2.49, 2.37], [3.4, 2.36], [6.1, 2.43], [7.2, 2.36]], L2); pl([[2.49, 2.0], [4.4, 2.02], [6.9, 2.06], [11.36, 2.04], [12.9, 1.98]], L2); pl([[4.2, 1.44], [7.6, 1.5], [11.3, 1.4]], L2);
  for (const [a, b, d, e] of [[2.62, 1.6, 3.2, 1.92], [3.5, 2.08, 4.25, 2.32], [4.86, 2.1, 5.24, 2.4], [5.42, 2.12, 6.0, 2.36], [6.25, 2.1, 6.7, 2.4], [6.8, 2.1, 7.12, 2.42], [11.75, 2.1, 12.2, 2.4], [12.27, 2.1, 12.56, 2.36], [4.9, 1.12, 5.7, 1.36], [6.1, 1.1, 6.9, 1.4], [9.4, 1.08, 10.1, 1.4], [10.3, 1.1, 11.2, 1.45], [11.8, 1.3, 12.5, 1.62]]) box(a, b, d, e);
  ring(2.75, 1.52, .05); ring(12.42, 1.98, .06); ring(6.02, 2.0, .045); box(12.68, 1.92, 12.9, 2.12, L); fill([[3.15, 1.35], [3.3, 1.35], [3.3, 1.38], [3.15, 1.38]], '#202325');
  // gun gas stain, port side only
  if (!flip) { const a = X(5.08), b = Y(2.08), r = 1.1 * ppm, q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, 'rgba(12,12,13,.85)'); q.addColorStop(.3, 'rgba(14,14,15,.62)'); q.addColorStop(1, 'rgba(16,16,17,0)'); g.save(); g.translate(a, b); g.scale(1.1, .36); g.translate(-a, -b); g.fillStyle = q; g.fillRect(a - r, b - r, 2 * r, 2 * r); g.restore(); }
  // fin and its fairing are darker
  fill([[9.0, 2.62], [9.72, 2.7], [10.9, 2.62], [13.7, 2.4], [15, 5.3], [11, 5.3]], DARK);
  pl([[11.36, 2.6], [11.36, 3.0]], 'rgba(10,11,12,.7)'); pl([[10.9, 3.0], [13.6, 3.0]], 'rgba(10,11,12,.7)', .01); pl([[11.55, 3.02], [13.2, 4.72]], 'rgba(120,125,130,.6)'); pl([[12.79, 3.0], [13.92, 4.86]], 'rgba(8,9,10,.9)', .014); pl([[12.72, 3.0], [13.85, 4.86]], 'rgba(130,135,140,.55)', .006); pl([[12.0, 3.0], [13.45, 4.7]], 'rgba(10,11,12,.45)');
  { const y0 = 4.77, h = .055, w = .062; for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { const x = 12.9 + r * .04 + i * w; if ((i + r) % 2 || x > 14.3) continue; fill([[x, y0 + r * h], [x + w, y0 + r * h], [x + w, y0 + (r + 1) * h], [x, y0 + (r + 1) * h]], PALE); } }
  { const x = 13.22, y = 4.38; for (const d of [.075, -.075]) fill([[x - .17, y + d - .035], [x + .17, y + d - .035], [x + .17, y + d + .035], [x - .17, y + d + .035]], PALE); fill([[x - .025, y - .035], [x + .025, y - .035], [x + .025, y + .035], [x - .025, y + .035]], PALE); }
  { g.save(); g.translate(X(12.82), Y(3.83)); g.scale(dir * ppm * .5, ppm * .5); g.fillStyle = PALE; g.beginPath(); g.moveTo(-.46, .05); g.quadraticCurveTo(-.42, -.1, -.28, -.16); g.quadraticCurveTo(-.2, -.44, .06, -.46); g.quadraticCurveTo(.34, -.45, .4, -.12); g.quadraticCurveTo(.42, .16, .52, .48); g.quadraticCurveTo(.2, .4, .02, .36); g.quadraticCurveTo(-.14, .3, -.12, .16); g.quadraticCurveTo(-.3, .1, -.36, .1); g.lineTo(-.42, .18); g.quadraticCurveTo(-.48, .14, -.46, .05); g.fill(); g.fillStyle = DARK; g.beginPath(); g.arc(-.1, -.16, .045, 0, 7); g.fill(); g.strokeStyle = DARK; g.lineWidth = .03; g.beginPath(); g.moveTo(-.28, -.02); g.quadraticCurveTo(-.2, .02, -.12, -.02); g.moveTo(.1, -.1); g.quadraticCurveTo(.14, .1, .06, .24); g.moveTo(.24, -.1); g.quadraticCurveTo(.3, .12, .26, .32); g.stroke(); g.restore(); }
  text('M-1008', 12.22, 3.16, .27, PALE, { wide: 1.25, sk: flip ? 0 : 0 });
  // forward markings
  text('1008', 2.16, 1.7, .13, PALE, { wide: 1.2 }); { const y = 2.04; pl([[2.72, y + .055], [3.16, y + .055], [3.16, y + .1], [3.34, y], [3.16, y - .1], [3.16, y - .055], [2.72, y - .055]].map(([x, v]) => flip ? [6.06 - x, v] : [x, v]), PALE, .01, true); text('RESCUE', 2.95 + (flip ? .16 : 0), y - .004, .085, PALE, { wide: 1.15 }); }
  for (const [x, y] of [[4.44, 2.24], [5.83, 2.28]]) { fill([[x - .11, y + .09], [x + .11, y + .09], [x, y - .11]], PALE); text('PELIGRO', x, y + .058, .035, '#7d1f1f'); fill([[x - .02, y + .03], [x + .02, y + .03], [x, y - .05]], '#7d1f1f'); }
  for (const [x, y, n, w] of [[2.6, 2.3, 2, .2], [3.55, 2.27, 5, .24], [3.55, 2.0, 3, .3], [4.05, 2.24, 4, .2], [4.62, 2.0, 2, .24], [6.32, 2.3, 2, .16], [7.36, 2.42, 2, .2], [8.2, 1.99, 2, .2], [9.4, 2.42, 2, .16], [10.2, 2.36, 2, .2], [5.0, 1.3, 2, .2], [6.3, 1.32, 3, .2], [11.9, 2.32, 2, .16]]) note(x, y, n, w);
  return tex(c);
}
function planView(ppm, under) {
  const { c, g, X } = sheet(SHEET.half * 2, ppm, false), { pl, fill, box, ring, cockade, note } = tools(g, X, z => (z + SHEET.half) * ppm, ppm, false);
  fill([[-.7, -.8], [1.744, -.8], [1.744, .8], [-.7, .8]], DOME); pl([[1.744, -.6], [1.744, .6]], L, .012);
  for (const s of [1, -1]) {
    const m = p => p.map(([x, z]) => [x, z * s]), wing = z => 6.73 + (z - 1.54) * .762;
    // leading edge flap, flaperon, spars and ribs
    pl(m([[7.3, 1.2], [7.36, 1.56], [9.27, 4.52]]), L, .011); pl(m([[9.28, 1.2], [9.72, 3.55], [9.72, 3.62], [10.14, 3.62]]), L, .013); pl(m([[9.72, 3.62], [9.86, 4.52]]), L2); pl(m([[8.2, 1.2], [9.5, 4.52]]), L2); pl(m([[8.75, 1.2], [9.62, 4.52]]), L2);
    for (const z of [1.9, 2.45, 2.95, 3.45, 3.92, 4.3]) pl(m([[wing(z) + .62 - (z - 1.54) * .1, z], [9.3 + (z - 1.2) * .19, z]]), L2); pl(m([[wing(2.45), 2.45], [wing(2.45) + .55, 2.45]]), L2); pl(m([[6.7, 1.0], [10.3, 1.0]]), L);
    if (!under) { cockade(9.12, s * 3.2, .3); for (const [x, z] of [[8.4, 2.2], [9.0, 2.7], [9.3, 4.1]]) note(x, s * z, 2, .2); }
    else if (s > 0) cockade(9.12, s * 3.2, .3);
    // stabilator and strake
    pl(m([[12.35, 1.2], [13.4, 2.6]]), L2); pl(m([[13.6, 1.2], [13.7, 2.7]]), L2); pl(m([[12.8, 1.2], [12.8, 1.7], [13.9, 1.7]]), L2); pl(m([[4.6, .55], [4.6, .85]]), L2); pl(m([[5.6, .55], [5.6, 1.12]]), L2); pl(m([[6.38, .5], [6.38, 1.4]]), L2);
    pl(m([[12.95, .45], [12.95, 1.16]]), L, .012); pl(m([[11.36, .1], [11.36, 1.16]]), L);
    if (!under) { for (let i = 0; i < 7; i++) for (const [z0, z1] of [[.12, .42], [.47, .86]]) box(7.15 + i * .58, s * z0, 7.66 + i * .58, s * z1, L, .011, .07); pl(m([[7.05, .06], [13.1, .06]]), L2); }
    else { pl(m([[4.5, .19], [5.96, .19], [5.96, 0]]), L, .01); pl(m([[7.7, .15], [9.2, .15], [9.2, .64], [7.7, .64]]), L, .011, true); for (const x of [6.4, 7.2, 9.6, 10.4, 11.4, 12.2]) pl(m([[x, 0], [x, .7]]), L2); for (const [x, z] of [[6.8, .3], [10, .3], [11, .25], [12.6, .2]]) ring(x, s * z, .06); }
  }
  // refuelling receptacle guide marks
  if (!under) { fill([[8.02, -.13], [8.34, -.13], [8.34, .13], [8.02, .13]], '#1b1d1f'); for (const s of [1, -1]) { pl([[7.6, s * .26], [7.6, s * .14], [7.95, s * .14]], PALE, .022); pl([[8.42, s * .26], [8.42, s * .15], [8.7, s * .26]], PALE, .022); } }
  return tex(c);
}
export const paint = low => { const a = low ? 190 : 400, b = low ? 140 : 270; return { port: sideView(a, false), starboard: sideView(a, true), top: planView(b, false), under: planView(b / 1.6, true) }; };
