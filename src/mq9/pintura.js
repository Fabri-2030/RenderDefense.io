// Panel lines and low-visibility markings of the MQ-9, in metres: (x, y) on the sides and (x, z) seen from above.
import { L, L2, PALE, sheet, tex, tools } from '../comun/calcos.js';
export const SHEET = { lead: .3, len: 11.6, high: 3.8, half: 13.3 };
const INK = '#2f3538', KEEL = '#4a5154', RED = '#8c2f2c';
const star = (n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, r = i % 2 ? .382 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; });
// star and bars; sx, sy turn it to face the way it is read
function insignia(t, x, y, r, sx, sy, swap) {
  const at = (u, v) => swap ? [x + v * r * sy, y + u * r * sx] : [x + u * r * sx, y + v * r * sy], box = (a, b, c, d, col) => t.fill([at(a, b), at(c, b), at(c, d), at(a, d)], col), disc = Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * 6.2832), Math.sin(i / 48 * 6.2832)]);
  box(-2.1, -.32, 2.1, .52, INK); box(-1.98, -.2, 1.98, .4, '#8f9799'); box(-1.98, .02, 1.98, .18, INK); t.fill(disc.map(([a, b]) => at(a * 1.08, b * 1.08)), INK); t.fill(star().map(([a, b]) => at(a, b)), '#9aa2a4');
}
function sideView(ppm, flip) {
  const { c, g, X } = sheet(SHEET, SHEET.high, ppm, flip), Y = y => (SHEET.high - y) * ppm, d = flip ? -1 : 1, t = tools(g, X, Y, ppm, flip), { pl, fill, box, ring, text, note } = t;
  fill([[-.3, 1.548], [9.4, 1.555], [9.8, 1.68], [10.2, 1.7], [10.2, 1.2], [-.3, 1.2]], KEEL);
  // radome, frames, access panels
  pl([[.18, 1.745], [2.62, 1.745], [2.95, 2.03], [2.95, 2.2]], L, .011);
  for (const x of [3.62, 4.45, 6.7, 7.55]) pl([[x, 1.55], [x, 2.12]], L2); pl([[8.36, 1.56], [8.36, 2.02]], L, .01); pl([[7.9, 2.02], [10.12, 2.02]], L, .01); pl([[8.32, 2.02], [8.32, 2.62]], L); pl([[9.62, 1.7], [9.62, 2.4]], L2);
  for (const [a, b, e, f] of [[3.05, 1.66, 3.5, 1.96], [3.78, 1.66, 4.2, 1.9], [6.82, 1.68, 7.4, 1.96], [7.68, 1.66, 8.2, 1.92], [8.6, 1.68, 9.2, 1.92], [8.45, 2.12, 8.95, 2.42]]) box(a, b, e, f); for (const x of [1.0, 1.6, 2.2]) ring(x, 1.65, .035); ring(4.32, 1.72, .04); ring(6.5, 1.72, .04);
  // unit badge, insignia, stencils
  { const x = 4.32, y = 1.9; const x0 = 4.05; void x; for (const [r, col] of [[.125, INK], [.108, '#8f9799'], [.09, INK]]) { g.fillStyle = col; g.beginPath(); g.arc(X(x0), Y(y - .06), r * ppm, 0, 7); g.fill(); } fill([[x0 - .06, y - .1], [x0 + .06, y - .1], [x0, y + .01]], PALE); }
  insignia(t, 7.1, 1.82, .12, d, 1);
  for (const [x, y, n, w] of [[3.15, 1.9, 2, .2], [6.9, 1.63, 2, .16], [7.75, 1.86, 2, .2], [8.7, 1.86, 2, .2], [2.7, 1.66, 2, .18]]) note(x, y, n, w);
  for (const x of [4.8, 6.6]) fill([[x - .03, 1.64], [x + .03, 1.64], [x + .03, 1.67], [x - .03, 1.67]], RED);
  // ventral fin: hinge, rudder and serial
  fill([[8.1, 1.5], [9.6, 1.5], [9.6, .4], [8.6, .4]], KEEL); pl([[9.2, 1.5], [9.2, .6], [9.46, .6]], 'rgba(8,9,10,.9)', .012); text('AF', 8.64, 1.4, .1, INK, { wide: 1.1 }); text('05', 8.64, 1.29, .1, INK, { wide: 1.1 }); text('015', 8.9, 1.345, .22, INK, { wide: 1.2 });
  return tex(c);
}
function planView(ppm, under) {
  const { c, g, X } = sheet(SHEET, SHEET.half * 2, ppm, false), t = tools(g, X, z => (z + SHEET.half) * ppm, ppm, false), { pl, fill, box, ring, note } = t;
  if (under) fill([[-.3, -.58], [10.2, -.5], [10.2, .5], [-.3, .58]], KEEL);
  for (const s of [1, -1]) {
    const m = p => p.map(([x, z]) => [x, z * s]), le = z => 4.81 + (z - .95) * .0402, te = z => z < 9.8 ? 6.45 - (z - .95) * .0588 : 5.93, hinge = z => te(z) - lerp(z);
    function lerp(z) { return .28 - z * .008; }
    pl(m([[hinge(.62), .62], [hinge(9.8), 9.8], [te(9.8), 9.8]]), 'rgba(16,18,20,.85)', .014); for (const z of [2.45, 5.1, 8.1]) pl(m([[hinge(z), z], [te(z), z]]), L, .012); pl(m([[5.27, 12.75], [6.05, 12.75]]), L, .012);
    pl(m([[le(1) + .42, 1], [le(12.7) + .2, 12.7]]), L2); for (const z of [1.5, 3.0, 4.4, 5.8, 7.2, 8.6, 10, 11.4]) pl(m([[le(z) + .02, z], [hinge(Math.min(z, 9.8)) - .01, z]]), L2); for (const z of [2.2, 3.7, 6.5]) box(5.3, s * z, 5.62, s * (z + .28));
    // V tail: ruddervator hinge and dark band near the tip
    pl(m([[9.24, .5], [9.34, 3.4]]), 'rgba(16,18,20,.85)', .014); pl(m([[9.33, 2.55], [9.5, 2.55]]), L); if (!under) fill(m([[8.7, 3.12], [9.6, 3.12], [9.6, 3.26], [8.7, 3.26]]), INK);
    for (const z of [1.2, 2.2]) pl(m([[8.45 + z * .1, z], [9.26, z]]), L2);
    if (!under) { for (const [x, z] of [[4.9, 1.0], [5.5, 1.1], [5.2, 3.1]]) fill(m([[x, z], [x + .1, z], [x + .1, z + .06], [x, z + .06]]), RED); note(5.4, s * 1.6, 2, .2); }
  }
  if (!under) { insignia(t, 5.52, -8.9, .2, 1, 1, true); for (const [x, z, col] of [[4.6, .16, RED], [4.75, -.18, '#dfe3e3'], [5.0, .1, '#dfe3e3'], [5.3, -.12, RED], [5.55, .2, '#dfe3e3'], [6.0, -.2, '#dfe3e3'], [6.2, .14, RED], [6.6, .1, '#dfe3e3'], [6.9, -.16, RED]]) { ring(x, z, .05, L); fill(Array.from({ length: 20 }, (_, i) => [x + .036 * Math.cos(i / 3.183), z + .036 * Math.sin(i / 3.183)]), col); } pl([[2.95, -.5], [2.95, .5]], L); for (const x of [4.45, 6.7, 7.55]) pl([[x, -.5], [x, .5]], L2); }
  else { insignia(t, 5.52, 8.9, .2, 1, -1, true); for (const x of [2.7, 4.5, 6.9, 8.1]) pl([[x, -.5], [x, .5]], L2); }
  return tex(c);
}
export const paint = low => { const a = low ? 170 : 340, b = low ? 75 : 150; return { port: sideView(a, false), starboard: sideView(a, true), top: planView(b, false), under: planView(b * .7, true) }; };
