// Panel outlines, tape edges and low-visibility markings of the F-35A, in metres: (x, y) on the sides and (x, z) from above.
import { sheet, tex, tools } from '../comun/calcos.js';
export const SHEET = { lead: .4, len: 16.4, high: 4.7, half: 5.5 };
const L = 'rgba(24,27,29,.6)', L2 = 'rgba(24,27,29,.34)', TAPE = 'rgba(176,182,183,.30)', MARK = '#565b5d';
// straight run with saw teeth
const saw = (x0, y0, x1, y1, n, h) => { const o = [[x0, y0]], dx = (x1 - x0) / n, dy = (y1 - y0) / n, l = Math.hypot(dx, dy) || 1; for (let i = 0; i < n; i++) o.push([x0 + dx * (i + .5) - dy / l * h, y0 + dy * (i + .5) + dx / l * h], [x0 + dx * (i + 1), y0 + dy * (i + 1)]); return o; };
const hex = (a, b, c, d, k = .14) => [[a + k, b], [c - k, b], [c, (b + d) / 2], [c - k, d], [a + k, d], [a, (b + d) / 2]];
function star(g, X, Y, ppm, r) { g.save(); g.translate(X, Y); g.scale(r * ppm, r * ppm); g.fillStyle = MARK; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.fillRect(-2, -.3, 4, .6); g.fillStyle = '#7f8485'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .36 : .94; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.fill(); g.fillRect(-1.85, -.12, .8, .24); g.fillRect(1.05, -.12, .8, .24); g.restore(); }
function sideView(ppm, flip) {
  const { c, g, X } = sheet(SHEET, SHEET.high, ppm, flip), Y = y => (SHEET.high - y) * ppm, t = tools(g, X, Y, ppm, flip), panel = (p, w = .05) => { t.pl(p, TAPE, w, true); t.pl(p, L2, .009, true); };
  t.pl(saw(1.12, 1.2, 1.2, 2.2, 3, .06), TAPE, .06); t.pl(saw(1.12, 1.2, 1.2, 2.2, 3, .06), L, .01);
  for (const p of [hex(3.05, 1.5, 3.5, 2.0), hex(3.42, 1.42, 3.85, 1.9), hex(2.35, 1.42, 2.8, 1.72, .1), hex(5.85, 1.5, 6.5, 1.86), hex(6.65, 1.5, 7.7, 1.88), hex(7.85, 1.5, 8.9, 1.88), hex(10.0, 1.52, 10.7, 1.86)]) panel(p);
  t.pl(saw(11.9, .8, 12.2, 2.1, 4, .1), L, .01); 
  t.pl([[1.95, 2.28], [3.4, 2.41], [3.95, 2.5]], TAPE, .05); t.pl([[4.75, 2.45], [5.0, 3.02]], L2);
  star(g, X(2.95) + (flip ? -1 : 1) * 0, Y(1.78), ppm, .115); t.fill([[1.92, 1.88], [2.0, 1.88], [1.96, 1.8]], MARK);
  { const x = 2.45, y = 2.14, d = flip ? -1 : 1; t.pl([[x - .16 * d, y + .03], [x + .06 * d, y + .03], [x + .06 * d, y + .06], [x + .17 * d, y], [x + .06 * d, y - .06], [x + .06 * d, y - .03], [x - .16 * d, y - .03]], MARK, .009, true); t.text('RESCUE', x, y - .1, .06, MARK, { wide: 1.2 }); }
  for (const [x, y, n, w] of [[2.1, 1.6, 3, .16], [3.95, 1.75, 2, .14], [6.0, 1.95, 3, .2], [8.2, 1.4, 2, .18], [10.4, 1.7, 2, .16]]) t.note(x, y, n, w);
  return tex(c);
}
function planView(ppm, under) {
  const { c, g, X } = sheet(SHEET, SHEET.half * 2, ppm, false), Y = z => (z + SHEET.half) * ppm, t = tools(g, X, Y, ppm, false);
  t.pl(saw(1.12, -.6, 1.12, .6, 4, .07), TAPE, .06); t.pl(saw(1.12, -.6, 1.12, .6, 4, .07), L, .01);
  for (const s of [1, -1]) {
    const m = p => p.map(([x, z]) => [x, z * s]), both = (p, w = .05, cl) => { t.pl(m(p), TAPE, w, cl); t.pl(m(p), L2, .009, cl); };
    // leading-edge flap, flaperon, wing panels
    t.pl(m([[8.02, 2.05], [8.35, 2.42], [10.12, 5.1], [10.0, 5.28]]), L, .012); t.pl(m([[11.42, 1.85], [10.98, 4.68], [11.7, 4.72]]), L, .012); t.pl(m([[8.18, 2.42], [10.06, 5.3]]), TAPE, .05);
    if (!under) { both([[8.9, 2.1], [9.9, 3.5], [10.75, 3.5], [11.1, 2.1]], .05, true); both(saw(9.0, 1.86, 11.3, 1.86, 7, .08)); } both([[10.1, 3.7], [10.45, 4.5], [10.9, 4.5], [10.95, 3.7]], .05, true);
    // stabilator, booms
    t.pl(m([[14.25, 1.0], [14.05, 3.6]]), L2); both([[13.3, 1.3], [14.4, 1.3], [14.5, 2.3], [13.9, 2.4]], .05, true); both(saw(12.5, .72, 12.5, 1.6, 3, .09));
    if (!under) {
      both(hex(5.2, 1.0, 6.2, 1.42)); both(hex(7.0, .75, 8.3, 1.2, .2)); both(hex(10.5, .75, 11.4, 1.2, .2)); both([[4.9, .1], [6.4, .1], [6.55, .34], [6.4, .58], [4.9, .58]]); for (const x of [8.9, 10.4, 11.9]) t.pl(m([[x, 0], [x + .12, .3], [x, .6]]), L2);
      t.pl(m([[6.62, .36], [7.35, .2], [7.35, .02]]), 'rgba(205,208,206,.75)', .03); t.pl(m([[7.4, .2], [8.0, .2], [8.25, 0]]), L, .012); for (const x of [6.85, 7.1]) t.pl(m([[x, 0], [x, .24]]), 'rgba(205,208,206,.6)', .025);
      for (let i = 0; i < 9; i++) t.pl(m([[6.1 + i * .09, 1.48], [6.16 + i * .09, 1.62]]), L, .02);
    } else {
      const DARK = 'rgba(20,23,26,.2)', zone = (p, w = .05) => { t.fill(m(p), DARK); both(p, w, true); };
      // weapon bay doors with saw-tooth ends, wheel and nose doors, panels between them
      const teeth = (x, a, b, n, h) => saw(x, a, x, b, n, h), door = (a, b) => [...teeth(6.92, a, b, 3, .09), ...teeth(10.73, b, a, 3, .09)]; zone(door(.36, .71)); zone(door(.8, 1.15)); t.pl(m([[6.92, .755], [10.73, .755]]), L, .016);
      zone([[8.02, 1.3], [9.73, 1.3], [9.73, 1.69], [8.02, 1.69]], .035); zone(hex(7.05, 1.32, 7.9, 1.68, .1), .035); zone(hex(9.85, 1.32, 10.65, 1.68, .1), .035); zone(hex(5.95, .95, 6.75, 1.5, .16)); t.fill(m(hex(5.55, 1.08, 5.8, 1.34, .07)), 'rgba(20,23,26,.5)');
      zone([[2.98, .05], [4.52, .05], [4.52, .27], [2.98, .24]], .03); zone([[4.75, .06], [5.55, .06], [5.7, .3], [5.55, .5], [4.75, .5]]); both(teeth(1.95, 0, .42, 3, .08)); zone([[2.1, .05], [2.8, .05], [2.8, .34], [2.1, .28]], .03);
      zone([[7.2, .03], [8.6, .03], [8.6, .2], [7.2, .2]], .025); zone([[8.8, .03], [10.4, .03], [10.4, .2], [8.8, .2]], .025); both(teeth(10.92, .28, 1.3, 4, .1)); zone([[11.1, .26], [11.7, .26], [11.9, .5], [11.7, .8], [11.1, .8]]); both(teeth(12.75, 0, .7, 4, .1)); t.pl(m([[11.95, .24], [11.95, .85]]), L2);
      for (const [x, z] of [[10.95, .22], [11.0, 1.05]]) t.fill(m([[x, z - .09], [x, z + .09], [x + .16, z]]), 'rgba(16,18,20,.6)'); for (const [x, z] of [[11.6, 1.25], [12.6, 1.25]]) { t.pl(m(hex(x, z - .08, x + .2, z + .08, .05)), 'rgba(205,208,206,.55)', .035, true); }
      // wing: leading edge flap band, hexagonal access panel, root panels
      t.fill(m([[8.02, 2.1], [8.42, 2.42], [10.14, 5.1], [9.94, 5.28]]), DARK); zone(hex(9.35, 2.75, 10.35, 3.35, .2)); t.fill(m(hex(9.62, 2.93, 10.08, 3.17, .05)), 'rgba(16,18,20,.4)'); zone([[8.75, 2.05], [9.6, 2.05], [9.75, 2.35], [9.3, 2.6], [9.0, 2.5]]); zone([[9.8, 2.05], [11.1, 2.05], [11.05, 2.5], [10.0, 2.5]]);
      t.fill(m([[14.35, 1.15], [15.3, 1.15], [14.95, 3.55], [14.12, 3.55]]), DARK); if (s > 0) t.text('BEWARE OF BLAST', 12.95, .32, .05, 'rgba(205,208,206,.7)', { wide: 1.1 });
    }
    for (const [x, z] of [[9.3, 2.6], [10.6, 4.2], [13.9, 2.7]]) t.note(x, s * z, 2, .2);
  }
  if (!under) star(g, X(10.35), Y(-4.25), ppm, .2); else star(g, X(10.35), Y(4.25), ppm, .2);
  return tex(c);
}
export const paint = low => { const a = low ? 170 : 360, b = low ? 130 : 240; return { port: sideView(a, false), starboard: sideView(a, true), top: planView(b, false), under: planView(b / 1.5, true) }; };
