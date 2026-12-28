// Panel lines and markings, drawn on canvases that the shader projects onto the skin.
// Coordinates are metres: (x aft of the nose, y height) for the sides, (x, z) for the planform.
import * as T from 'three';
const L = 'rgba(42,47,50,.62)', L2 = 'rgba(42,47,50,.34)', INK = '#2b2f31';
function canvas(w, h, ppm, flip) {
  const c = document.createElement('canvas'); c.width = w * ppm; c.height = h * ppm; const g = c.getContext('2d'); g.lineJoin = 'round';
  const X = x => (flip ? w - x : x) * ppm;
  return { c, g, ppm, X };
}
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; t.premultiplyAlpha = true; return t; };
const roundel = (g, x, y, r) => { for (const [k, c] of [[1, '#b3262b'], [.68, '#e9ebea'], [.36, '#1f7a4a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); } };

function sideView(ppm, flip) {
  const { c, g, X } = canvas(11.7, 5.2, ppm, flip), Y = y => (5.2 - y) * ppm, dir = flip ? -1 : 1;
  const pl = (pts, col = L, w = .009, close) => { g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); close && g.closePath(); g.stroke(); };
  const box = (x0, y0, x1, y1, col, w) => pl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col, w, true);
  const text = (s, x, y, h, o = {}) => { g.save(); g.translate(X(x), Y(y)); g.transform(1, 0, o.sk || 0, 1, 0, 0); g.font = `${o.w || 700} ${h * ppm}px "Arial Narrow","Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.line) { g.lineWidth = o.line * ppm; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.fillStyle = '#90979a'; g.fillText(s, 0, 0); } else { g.fillStyle = INK; g.fillText(s, 0, 0); } g.restore(); };
  // fuselage frames and access panels
  pl([[1, 1.05], [1, 1.8]], L, .011); pl([[1.93, 1], [1.93, 1.86]]); pl([[3.02, 1.02], [3.02, 1.9]]); pl([[3.13, 1.02], [3.13, 1.92]]); pl([[1.93, 1.23], [4.95, 1.23]], L2);
  pl([[3.18, 1.24], [3.27, 1.66], [4.5, 1.66], [4.5, 1.24]], L2, .009, true); pl([[3.95, 1.24], [3.95, 1.66]], L2); pl([[4.5, 1.64], [4.95, 1.64]], L2);
  box(5.4, 1.24, 5.66, 1.62, L2); box(5.68, 1.2, 6.14, 1.62, L2); box(6.2, 1.02, 6.62, 1.42, L2); box(6.64, .98, 7.24, 1.44); pl([[7.24, .96], [7.24, 1.9]]); pl([[8.3, 1], [8.3, 1.9]], L2); pl([[9.33, 1.1], [9.33, 2.3]]); pl([[9.9, 1.6], [9.9, 2.34]], L); pl([[10.72, 1.8], [10.72, 2.3]], L2); pl([[6.3, 2.02], [6.3, 2.58], [7.3, 2.46], [7.3, 2.02]], L2); pl([[5.74, 2.1], [5.74, 2.68]], L2); pl([[4.93, 2.46], [5.74, 2.52], [6.3, 2.5]], L2);
  for (const [x, y] of [[5.8, 1.5], [6, 1.36], [6.48, 1.55]]) { g.strokeStyle = L; g.lineWidth = .008 * ppm; g.beginPath(); g.arc(X(x), Y(y), .055 * ppm, 0, 7); g.stroke(); }
  // fin: leading edge, rudder, black cap
  pl([[8.6, 2.4], [10.62, 4.38], [11.32, 4.38]]); pl([[9.91, 2.28], [10.99, 4.38]], L, .013); pl([[9.55, 2.4], [10.72, 4.38]], L2);
  g.fillStyle = '#2c3032'; g.beginPath(); [[10, 4.72], [11.7, 4.72], [11.7, 5.2], [10, 5.2]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.fill();
  g.fillStyle = L; for (let i = 0; i < 60; i++) { const t = i / 60; g.fillRect(X(8.66 + 1.96 * t) - 1, Y(2.4 + 1.98 * t), .012 * ppm, .012 * ppm); }
  { const x = X(9.98), y = Y(3.33), r = .19 * ppm; g.fillStyle = '#4b5153'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#8f9698'; g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.fill(); g.strokeStyle = '#8f9698'; g.setLineDash([r * .12, r * .1]); g.lineWidth = r * .1; g.beginPath(); g.arc(x, y, r * .86, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#3a4042'; g.beginPath(); g.moveTo(x - dir * r * .6, y + r * .05); g.quadraticCurveTo(x, y - r * .5, x + dir * r * .55, y - r * .3); g.quadraticCurveTo(x + dir * r * .1, y, x + dir * r * .4, y + r * .45); g.quadraticCurveTo(x - dir * r * .1, y + r * .3, x - dir * r * .6, y + r * .05); g.fill(); }
  // markings
  const strip = (x0, x1, y0, y1) => { const a = Math.min(X(x0), X(x1)), w = Math.abs(X(x1) - X(x0)); g.fillStyle = '#1b1d1e'; g.fillRect(a, Y(y1), w, (y1 - y0) * ppm); const b = .024 * ppm; g.fillStyle = '#e3d84a'; g.fillRect(a + b, Y(y1) + b, w - 2 * b, (y1 - y0) * ppm - 2 * b); };
  strip(1.16, 1.68, 1.44, 1.55); strip(9.42, 9.72, 1.8, 1.89);
  text('61-04', 2.52, 1.42, .4, { sk: -.12, line: .03 });
  { const x = 3.12, y = 1.74; g.fillStyle = INK; g.beginPath(); [[x - .12, y + .1], [x + .12, y + .1], [x, y - .12]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); g.fill(); text('DANGER', x, y + .072, .034); g.fillStyle = '#c9cdce'; g.font = `700 ${.034 * ppm}px Arial`; g.textAlign = 'center'; g.fillText('DANGER', X(x), Y(y + .055)); }
  { g.save(); g.translate(X(3.7), Y(1.76)); g.rotate(flip ? .24 : -.24); const u = .01 * ppm * dir; g.strokeStyle = INK; g.lineWidth = .018 * ppm; g.beginPath(); [[-20, -4], [8, -4], [8, -8], [20, 0], [8, 8], [8, 4], [-20, 4]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * u, b * u * dir)); g.closePath(); g.stroke(); g.fillStyle = INK; g.font = `700 ${.05 * ppm}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DANGER', -5 * u, 0); g.restore(); }
  text('DANGER', 5.55, 1.13, .06, { sk: -.15 }); text('T-346A', 8.55, 1.72, .13); text('MM 55155', 8.55, 1.57, .13);
  return tex(c);
}
function planView(ppm, under) {
  const { c, g } = canvas(11.7, 10.2, ppm, false), X = x => x * ppm, Z = z => (z + 5.1) * ppm;
  const pl = (pts, col = L, w = .01) => { for (const s of [1, -1]) { g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z * s))); g.stroke(); } };
  pl([[7.88, 1.2], [7.88, 3.12], [8.44, 3.12]], L, .014); pl([[7.88, 3.12], [8.17, 4.82], [8.44, 4.82]], L, .014); pl([[7.88, 3.12], [7.42, 3.12], [6.93, 3.33], [7.04, 3.6], [7.9, 3.36]], L2);
  pl([[5.92, 1.32], [6.71, 3.08], [6.48, 3.18]], L, .014); pl([[6.71, 3.08], [7.59, 4.9]], L, .014); pl([[8.36, 4.0], [8.36, 4.24], [8.44, 4.24]], L);
  for (const x of [6.4, 6.9, 7.4]) pl([[x, 1.3], [x + .28, 3.0]], L2, .007); pl([[6.6, 2.2], [7.88, 2.2]], L2, .007); pl([[7.1, 3.9], [8.02, 3.9]], L2, .007);
  pl([[10.45, .55], [11.16, 2.44]], L2, .008); pl([[11.3, .3], [11.3, 2.44]], L2, .008);
  if (under) { pl([[2.2, .16], [3.78, .16], [3.78, 0]], L, .012); pl([[2.2, .16], [2.2, 0]], L); pl([[6.62, .1], [6.62, 1.1], [7.36, 1.1], [7.36, .1], [6.62, .1]], L, .013); pl([[7.7, .12], [7.7, .75], [9.3, .62], [9.3, .12], [7.7, .12]], L2); pl([[4.4, 0], [4.4, .5]], L2); pl([[5.6, 0], [5.6, 1]], L2); }
  else { pl([[6.25, .4], [6.25, 1.1], [7.26, 1.1], [7.26, .4]], L, .012); for (const x of [5.66, 5.99]) for (let i = 0; i < 4; i++) pl([[x, .5 + i * .13], [x + .2, .5 + i * .13], [x + .2, .6 + i * .13], [x, .6 + i * .13], [x, .5 + i * .13]], L2, .008); pl([[8.77, .55], [9.26, .55], [9.26, .7], [8.77, .7], [8.77, .55]], L2); pl([[7.26, .42], [7.62, .42], [7.62, .75], [7.26, .75]], L2); }
  for (const s of [1, -1]) {
    roundel(g, X(7.3), Z(s * 4.02), .26 * ppm); if (under) continue;
    roundel(g, X(8.72), Z(s * .62), .165 * ppm); g.fillStyle = '#121416'; g.beginPath(); g.ellipse(X(9.12), Z(s * .5), .1 * ppm, .055 * ppm, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,22,24,.85)'; for (let i = 0; i < 5; i++) g.fillRect(X(9.42 + i * .06), Z(s * .42) - .06 * ppm, .03 * ppm, .12 * ppm);
  }
  if (!under) { pl([[5.74, .43], [5.74, .95]], L2); pl([[8.3, .3], [8.3, 1.1]], L2); pl([[9.33, .25], [9.33, .8]]); pl([[9.9, .2], [9.9, .6]]); }
  return tex(c);
}
export const paint = low => { const a = low ? 175 : 350, b = low ? 150 : 300; return { port: sideView(a, false), starboard: sideView(a, true), top: planView(b, false), under: planView(b / 1.5, true) }; };
