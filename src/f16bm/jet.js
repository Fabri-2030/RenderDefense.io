// F-16BM. Side view read from the plan: 15.06 m probe to tail and 5.09 m high give 30.1 px/m along and 28.8 px/m up.
// The plan view on that sheet is drawn about 12% too long, so its lengths are scaled to agree with the side view.
// x = metres aft of the radome tip, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, smooth, std, makeKit, creaseLines } from '../comun/kit.js';
import { range, bez, naca, skinMaterial, jetMaterials, foil, blade, wheel, seat, pilot, spindle } from '../comun/avion.js';
import { paint, SHEET } from './pintura.js';

export const S = 10, X0 = 7;
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, y * S, z * S);
const V = (...a) => new T.Vector3(...a);

// ---- lines read from the drawing
const top = curve([[0, 1.665], [.04, 1.71], [.2, 1.78], [.789, 1.985], [1.703, 2.235], [2.326, 2.42], [2.51, 2.485], [2.95, 2.79], [3.364, 3], [3.9, 3.155], [4.65, 3.205], [5.648, 3.19], [6.27, 3.09], [6.81, 2.95], [7.558, 2.69], [8.1, 2.63], [9.2, 2.62], [11.34, 2.52], [12.58, 2.44], [13.2, 2.345]]);
const belly = curve([[0, 1.655], [.04, 1.62], [.2, 1.565], [.457, 1.505], [1.08, 1.45], [1.744, 1.462], [2.49, 1.49], [3.987, 1.56], [5, 1.6], [6.5, 1.72], [13.2, 1.8]]);
const side = curve([[0, .004], [.04, .042], [.2, .125], [.457, .215], [.789, .305], [1.08, .37], [1.744, .47], [2.49, .55], [3.4, .59], [5, .6], [13.2, .5]]);
const midY = curve([[0, 1.66], [1, 1.71], [1.744, 1.77], [2.5, 1.83], [4, 1.84], [13.2, 1.84]]);
const sill = curve([[2.51, 2.47], [3, 2.47], [3.6, 2.49], [5, 2.54], [6.2, 2.55], [7, 2.45], [8, 2.33], [9.2, 2.3], [11.3, 2.26], [12.6, 2.2], [13.2, 2.14]]);
const hipT = curve([[3.6, .445], [5, .465], [6.2, .45], [7.5, .43], [9.2, .45], [11.3, .45], [12.6, .40], [13.2, .40]]);
const hip = x => x <= 2.51 ? 0 : x < 3.6 ? .445 * Math.sqrt(1 - (1 - (x - 2.51) / 1.09) ** 2) : hipT(x);
const edge = curve([[2.6, .56], [3.4, .66], [4.42, .83], [5.54, 1.13], [6.2, 1.36], [6.73, 1.54], [7.3, 1.5], [8, 1.3], [9, 1.2], [10.9, 1.17], [11.7, 1.0], [12.7, .62], [13.2, .53]]);
const edgeY = curve([[2.6, 1.86], [5, 1.835], [8, 1.82], [11, 1.82], [13.2, 1.84]]);
const trT = curve([[4, 1.5], [4.6, 1.515], [5.6, 1.6], [6.6, 1.8], [8, 2.08], [10, 2.26], [12, 2.36], [13.2, 2.35]]);
const trB = curve([[4.1, 1.02], [5, .985], [7, .965], [9.5, .95], [11.3, .965], [12, 1.04], [13.2, 1.30]]);
const trW = curve([[4, .7], [5, .76], [6.6, .88], [8, .93], [10, .87], [11.3, .75], [12.3, .62], [13.2, .525]]);

const dome = (x, t, o = 0) => { const s = hip(x) + o, h = sill(x), H = top(x) - h + o; return [Math.max(0, s * Math.cos(t) ** lerp(.78, .95, smooth(6.3, 8, x))), h + H * Math.sin(t) ** lerp(.92, 1, smooth(6.3, 8, x))]; };
function body(x, t) {
  const s = hip(x), h = x <= 2.51 ? top(x) : sill(x), w = side(x), m = midY(x), c = smooth(2.2, 3.4, x), b = belly(x);
  if (t < .5) return bez([s, h], [s + .55 * (w - s), h - c * .22 * (h - m)], [w, m + .55 * (h - m)], [w, m], t * 2);
  const a = (t - .5) * Math.PI, e = lerp(1, .84, smooth(1.6, 3.4, x)); return [w * Math.cos(a) ** e, m - (m - b) * Math.sin(a) ** e];
}
// upper body: barrel in the middle, flowing out into the thin strake and wing root
const skirt = (x, t) => { const s = hip(x), h = sill(x), w = edge(x), y = edgeY(x), k = smooth(2.6, 4.2, x), r = smooth(11.2, 13, x), d = lerp(lerp(.55, .3, k), .55, r); return bez([s, h], [lerp(s + d * (w - s), s + .5 * (w - s), r), h - lerp(.3, .12, r) * (h - y) * lerp(.4, 1, k)], [lerp(w, lerp(s, w, lerp(.36, 1, r)), k), y + lerp(lerp(.45, .16, k), .55, r) * (h - y)], [w, y + .012], t); };
// intake trunk, blending from the smile-shaped mouth to the round engine bay
const trunk = (x, t, o = 0) => { const a = Math.PI * (.5 - t), T0 = trT(x) - o, B = trB(x) + o, W = trW(x) - o, e = lerp(.68, 1, smooth(9.5, 12.6, x)), sn = Math.sin(a), c = (T0 + B) / 2; return [W * Math.abs(Math.cos(a)) ** e, c + (T0 - c) * Math.sign(sn) * Math.abs(sn) ** e]; };
const lipX = y => 4.0 + (1.5 - y) * .5;
const onSkirt = (x, y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; skirt(x, m)[1] > y ? a = m : b = m; } return skirt(x, a)[0]; };

export function buildJet(low = false) {
  const mats = {}; jetMaterials(mats, 0x6d7276); mats.skin = skinMaterial(paint(low), 0x6d7276, { x0: X0, ...SHEET, wing: 1.6, soot: 12.1 });
  Object.assign(mats, { fin: std(0x43474b, .5, .1), amraam: std(0xd9dbda, .38, .05), nosecone: std(0xeae8e2, .3), sidew: std(0x55595c, .42, .2), bomb: std(0x4c5145, .7), band: std(0xb9a33a, .6), blue: std(0x2b5f9c, .5), seeker: std(0x0b0d10, .08, .5), tank: std(0x74797c, .44, .1) });
  mats.glass3 = new T.MeshPhysicalMaterial({ color: 0x3a2f20, roughness: .02, metalness: .55, transparent: true, opacity: .46, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .02, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [260, 420] });
  const Kit = makeKit(P, S, mats), jet = new T.Group(), k = new Kit('celula'), at = (x, [z, y], s) => P(x, y, z * s), n = low ? 90 : 170;

  for (const s of [1, -1]) {
    // ---- forebody, upper body, strake underside, spine
    const xs = [0, .008, .02, .04, .08, .14, ...range(.2, 2.5, 46), ...range(0, 1, 22).slice(1).map(u => 2.51 + 1.09 * u ** 1.7), ...range(3.65, 7.4, 60)];
    k.skin('skin', xs.map(x => range(0, 1, 40).map(t => at(x, body(x, t), s))), V(0, -.2, s));
    k.skin('skin', range(2.6, 13.2, n).map(x => range(0, 1, 30).map(t => at(x, skirt(x, t), s))), V(0, 1, s * .5));
    k.skin('skin', range(2.6, 11.4, 90).map(x => range(0, 1, 8).map(t => P(x, edgeY(x) - .012 - .05 * Math.sin(t * 1.57), s * lerp(edge(x), .5, t)))), V(0, -1, 0));
    k.skin('skin', range(2.6, 13.2, n).map(x => range(0, 1, 6).map(t => { const a = (t - .5) * Math.PI; return P(x, edgeY(x) + Math.sin(a) * .012, s * (edge(x) + Math.cos(a) * .01)); })), V(0, 0, s));
    k.skin('skin', range(0, 1, n).map(u => range(0, Math.PI / 2, 24).map(t => { const x = lerp(6.1 + .17 * Math.sin(t), 13.2, u); return at(x, dome(x, t), s); })), V(0, 1, s * .6));
    // ---- intake trunk, lip and duct
    const ts = range(0, 1, 56), x0 = ts.map(t => lipX(trunk(4.1, t)[1]));
    k.skin('skin', range(0, 1, 110).map(u => ts.map((t, i) => { const x = lerp(x0[i], 13.2, u ** 1.15); return at(x, trunk(x, t), s); })), V(0, -.3, s));
    const loop = (o, dx) => ts.map((t, i) => at(x0[i] + dx, trunk(x0[i], t, o), s)); k.grid('plain', [loop(0, 0), loop(.004, -.012), loop(.012, -.02), loop(.022, -.014), loop(.03, .01), loop(.036, .08)]);
    k.grid('white', range(0, 1, 26).map(u => ts.map((t, i) => { const [z, y] = trunk(x0[i], t, .036), a = Math.PI * (.5 - t), e = smooth(0, 1, u); return P(lerp(x0[i] + .08, 7.6, u), lerp(y, 1.5 + .46 * Math.sin(a), e), s * lerp(z, .46 * Math.cos(a), e)); })));
    // ---- tail shelf that carries the stabilators and speed brakes
    const shelf = x => { const w = lerp(1.17, 1.1, smooth(11, 13.9, x)), h = lerp(.115, .022, smooth(12.2, 13.9, x)), c = lerp(1.8, 1.74, smooth(11, 13.9, x)); return range(0, 1, 26).map(t => { const a = t * 6.2832; return P(x, c + h * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6, s * (lerp(.42, w, .5) + (w - .42) / 2 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .22)); }); };
    k.skin('skin', range(10.3, 13.9, 40).map(shelf), V(0, -1, 0)); k.poly('plain', shelf(13.9));
    // ---- wing, stabilator, ventral fin, rail
    foil(k, P, s, [[6.38, 10.14, 1.82, 1.08, .042], [6.73, 10.14, 1.82, 1.54, .042], [9.0, 10.14, 1.82, 4.52, .042], [9.05, 10.14, 1.82, 4.56, .03]]);
    foil(k, P, s, [[11.62, 14.02, 1.765, 1.13, .045], [13.02, 14.02, 1.52, 2.6, .04], [13.28, 13.86, 1.488, 2.8, .035]]);
    blade(k, P, 'skin', [[10.17, 1.0], [11.34, 1.02]], [[10.42, .49], [11.34, .69]], .03, .012, s * .44, s * .64);
    for (const [x, z] of [[9.35, 3.1], [9.6, 3.4]]) k.cyl('dark', P(x, 1.76, s * z), P(x + .6, 1.77, s * z), .022, .012, 10); // flap tracks
    k.loft('plain', [P(8.15, 1.79, s * 4.6), P(10.65, 1.79, s * 4.6), P(10.65, 1.79, s * 4.56), P(8.15, 1.79, s * 4.56)], [P(8.35, 1.865, s * 4.6), P(10.55, 1.865, s * 4.6), P(10.55, 1.865, s * 4.56), P(8.35, 1.865, s * 4.56)]);
    k.ball(s > 0 ? 'lampG' : 'lampR', P(4.62, 1.26, s * .742), .03, .7, 1.8, .5); k.ball(s > 0 ? 'lampG' : 'lampR', P(8.98, 1.83, s * 4.5), .026, .7, 2, .8);
    for (const [x, z] of [[10.14, 4.3], [10.14, 3.9], [10.14, 3.5]]) k.cyl('dark', P(x, 1.82, s * z), P(x + .16, 1.815, s * z), .005, .003, 5);
    for (const z of [2.45, 2.2]) k.cyl('dark', P(14.02, 1.55, s * z), P(14.17, 1.545, s * z), .005, .003, 5);
    k.cyl('steel', P(1.58, 1.68, s * .45), P(1.55, 1.68, s * .56), .022, .008, 12); // angle-of-attack cone
  }
  // round tail end, boundary-layer strut, probe
  k.loft('plain', [P(4.35, 1.48, -.03), P(6.4, 1.56, -.26), P(6.4, 1.56, .26), P(4.35, 1.48, .03)], [P(4.3, 1.6, -.03), P(6.4, 1.75, -.26), P(6.4, 1.75, .26), P(4.3, 1.6, .03)]);
  spindle(k, P, 'steel', 1.66, 0, [[.03, .03], [-.12, .02], [-.45, .014], [-.6, .009], [-.612, .001]], 18);
  for (let i = 0; i < 4; i++) { const x = 1.98 + i * .13; for (const z of [0]) k.loft('white', [P(x, top(x) - .02, -.055), P(x + .05, top(x) - .01, -.055), P(x + .05, top(x) - .01, .055), P(x, top(x) - .02, .055)], [P(x + .035, top(x) + .07, -.04), P(x + .055, top(x) + .07, -.04), P(x + .055, top(x) + .07, .04), P(x + .035, top(x) + .07, .04)]); }
  blade(k, P, 'plain', [[9.2, 2.6], [9.52, 2.62]], [[9.44, 2.9], [9.56, 2.9]], .016, .006); blade(k, P, 'plain', [[5.6, 1.0], [5.85, .98]], [[5.74, .82], [5.86, .82]], .012, .005);
  // gun port, port side, with its scorch painted on the skin
  { const x = 5.3, y = 2.08, z = -onSkirt(x, y); k.ball('plain', P(x + .1, y, z + .03), .1, .75, 3.2, .8); k.cyl('black', P(x - .2, y, z - .035), P(x + .1, y, z - .02), .036, .04, 20); }
  // ---- engine nozzle: overlapping petals, seals and the dark inside
  { const petal = (r, x, d = .02) => range(0, 1, 180).map(u => { const a = u * 6.28319, w = Math.abs(((u * 15) % 1) - .5) * 2, q = r * (1 - d * smooth(.72, .96, w)); return P(x, 1.825 + q * Math.sin(a), q * Math.cos(a)); });
    spindle(k, P, 'steel', 1.825, 0, [[13.12, .5], [13.2, .53], [13.3, .53], [13.32, .515]], 90); k.grid('burnt', [[.512, 13.31], [.505, 13.42], [.47, 13.6], [.415, 13.78], [.37, 13.89]].map(([r, x]) => petal(r, x))); k.grid('burnt', [petal(.37, 13.89), petal(.355, 13.895), petal(.345, 13.88)]);
    k.grid('hot', [[.345, 13.88], [.40, 13.68], [.43, 13.45], [.42, 13.1], [.42, 12.4]].map(([r, x]) => petal(r, x, .035))); k.cyl('black', P(12.4, 1.825), P(12.42, 1.825), .42, .42, 48); spindle(k, P, 'burnt', 1.825, 0, [[12.4, .16], [12.7, .13], [12.95, .001]], 30);
    for (const r of [.2, .32]) k.grid('burnt', [[r, 12.8], [r + .015, 12.84], [r, 12.88], [r, 12.8]].map(([q, x]) => range(0, 6.28319, 48).map(a => P(x, 1.825 + q * Math.sin(a), q * Math.cos(a))))); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.cyl('burnt', P(12.84, 1.825 + .13 * Math.sin(a), .13 * Math.cos(a)), P(12.84, 1.825 + .41 * Math.sin(a), .41 * Math.cos(a)), .008, .008, 6); } }
  // ---- fin: long root fairing, swept panel, cap
  { const h = curve([[9.05, 2.6], [9.72, 2.755], [10.55, 2.925], [10.96, 3.0], [12.2, 3.005], [13.5, 3.0]]), row = x => { const w = lerp(.02, .15, smooth(9.05, 11, x)), y0 = lerp(2.5, 2.25, smooth(9, 11, x)), H = h(x); return range(0, 1, 20).map(t => { const a = t * Math.PI; return P(x, y0 + (H - y0) * Math.sin(a) ** .5, w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5); }); };
    const rows = range(9.05, 13.46, 60).map(row); k.skin('skin', rows, V(0, 1, 0)); k.poly('fin', rows[60]); k.cyl('dark', P(13.44, 2.82), P(13.6, 2.82), .075, .06, 24); k.ball('dark', P(13.6, 2.82), .06); k.cyl('dark', P(13.44, 2.62), P(13.5, 2.62), .085, .085, 24);
    const st = [[10.98, 13.44, 2.9, .05], [11.06, 13.5, 3.0, .05], [13.03, 14.35, 4.93, .04]], N = 30, sec = y => { let i = 0; while (i < 1 && y > st[i + 1][2]) i++; const q = clamp((y - st[i][2]) / (st[i + 1][2] - st[i][2]), 0, 1); return [0, 1, 3].map(c => lerp(st[i][c], st[i + 1][c], q)); };
    for (const s of [1, -1]) k.skin('skin', range(2.92, 4.95, 44).map(y => { const [le, te, t] = sec(y); return range(0, 1, N).map(i => { const u = (1 - Math.cos(i * Math.PI)) / 2; return P(lerp(le, te, u), y, s * (naca(u) * t * (te - le) + .002)); }); }), V(0, 0, s));
    k.grid('fin', [[4.945, 13.05, 14.4, .034], [4.96, 13.06, 14.45, .042], [5.05, 13.16, 14.45, .042], [5.087, 13.22, 14.44, .03]].map(([y, a, b, w]) => range(0, 1, 40).map(t => { const q = t * 6.28319; return P(lerp(a, b, (1 - Math.cos(q)) / 2), y, w * Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** .7); }))); k.poly('fin', range(0, 1, 40).map(t => { const q = t * 6.28319; return P(lerp(13.22, 14.44, (1 - Math.cos(q)) / 2), 5.087, .03 * Math.sin(q)); }));
    k.ball('lampW', P(13.85, 5.09), .035, .8, 1.6, .8); for (const s of [1, -1]) k.ball('fin', P(12.35, 4.48, 0), .035, .7, 5, .9); for (const y of [4.5, 4.15]) k.cyl('dark', P(lerp(13.5, 14.35, (y - 3) / 1.93), y), P(lerp(13.5, 14.35, (y - 3) / 1.93) + .17, y), .005, .003, 5); }

  // ---- cockpits
  for (const s of [1, -1]) {
    k.grid('dark', range(2.62, 6.25, 60).map(x => [P(x, sill(x), s * hip(x)), P(x, sill(x) - .005, s * Math.max(0, hip(x) - .045)), P(x, sill(x) - .07, s * Math.max(0, hip(x) - .055)), P(x, 1.98, s * Math.max(0, hip(x) - .08)), P(x, 1.98, 0)]));
    for (const [a, b, y] of [[3.62, 4.5, 2.42], [5.0, 5.95, 2.48]]) { k.loft('seat', [P(a, y - .3, s * .245), P(b, y - .3, s * .245), P(b, y - .3, s * .39), P(a, y - .3, s * .39)], [P(a, y - .05, s * .255), P(b, y, s * .255), P(b, y, s * .385), P(a, y - .05, s * .385)]); for (let i = 0; i < 5; i++) k.loft('black', [P(a + .08 + i * .15, y - .04 + i * .009, s * .27), P(a + .2 + i * .15, y - .03 + i * .009, s * .27), P(a + .2 + i * .15, y - .03 + i * .009, s * .37), P(a + .08 + i * .15, y - .04 + i * .009, s * .37)], [P(a + .09 + i * .15, y - .025 + i * .009, s * .275), P(a + .19 + i * .15, y - .015 + i * .009, s * .275), P(a + .19 + i * .15, y - .015 + i * .009, s * .365), P(a + .09 + i * .15, y - .025 + i * .009, s * .365)]); }
    k.cyl('dark', P(3.74, 2.36, s * .3), P(3.72, 2.5, s * .3), .02, .026, 14); k.cyl('dark', P(5.14, 2.42, s * .3), P(5.12, 2.56, s * .3), .02, .026, 14);
  }
  const shade = (a, b, y0, y1, w0, w1) => k.grid('dark', range(0, 1, 10).map(u => range(-1, 1, 20).map(v => P(lerp(a, b, u), lerp(y0, y1, u ** .7) - v * v * .13 * lerp(.4, 1, u), v * lerp(w0, w1, u)))));
  shade(2.72, 3.42, 2.53, 2.72, .13, .35); shade(4.55, 4.92, 2.7, 2.8, .3, .36);
  for (const [x, y, h] of [[3.42, 2.29, .27], [4.92, 2.36, .28]]) { k.loft('dark', [P(x - .02, y - .33, -.37), P(x, y - .33, -.37), P(x, y - .33, .37), P(x - .02, y - .33, .37)], [P(x - .03, y + h, -.33), P(x - .01, y + h, -.33), P(x - .01, y + h, .33), P(x - .03, y + h, .33)]);
    for (const z of [-.19, .19]) { k.quad('black', P(x + .006, y + .0, z - .095), P(x + .006, y + .0, z + .095), P(x - .002, y + .2, z + .095), P(x - .002, y + .2, z - .095)); k.quad('screen', P(x + .01, y + .025, z - .072), P(x + .01, y + .025, z + .072), P(x + .003, y + .175, z + .072), P(x + .003, y + .175, z - .072)); }
    for (let i = 0; i < 3; i++) { k.cyl('black', P(x - .005, y + .17 - i * .12, 0), P(x + .012, y + .17 - i * .12, 0), .05, .05, 24); k.cyl('steel', P(x + .011, y + .17 - i * .12, 0), P(x + .013, y + .17 - i * .12, 0), .043, .043, 24); k.cyl('black', P(x + .012, y + .17 - i * .12, 0), P(x + .0145, y + .17 - i * .12, 0), .039, .039, 24); } }
  k.loft('dark', [P(3.02, 2.62, -.09), P(3.36, 2.7, -.09), P(3.36, 2.7, .09), P(3.02, 2.62, .09)], [P(3.08, 2.72, -.07), P(3.34, 2.76, -.07), P(3.34, 2.76, .07), P(3.08, 2.72, .07)]); k.quad('hud', P(3.16, 2.72, -.1), P(3.16, 2.72, .1), P(3.34, 3.0, .085), P(3.34, 3.0, -.085)); for (const s of [1, -1]) k.cyl('dark', P(3.14, 2.7, s * .102), P(3.34, 2.96, s * .088), .006, .006, 8);
  const crew = new Kit('tripulacion'); for (const [x, y] of [[4.02, 1.98], [5.5, 2.03]]) { seat(k, P, x, y); pilot(crew, P, x, y); }
  k.loft('dark', [P(5.95, 2.1, -.38), P(6.7, 2.2, -.36), P(6.7, 2.2, .36), P(5.95, 2.1, .38)], [P(6.02, 2.72, -.3), P(6.7, 2.62, -.3), P(6.7, 2.62, .3), P(6.02, 2.72, .3)]);
  // ---- canopy: frameless bubble, one bow behind the front seat, hinged at the back
  const ta = range(0, Math.PI, 64), half = (x, t, o) => { const q = t <= Math.PI / 2 ? t : Math.PI - t, [z, y] = dome(x, q, o); return P(x, y, t <= Math.PI / 2 ? z : -z); }, rear = t => 6.1 + .17 * Math.sin(t), mid = () => 4.65;
  const can = new Kit('cabina', P(6.15, 2.56)); const pane = (a, b) => can.grid('glass3', range(0, 1, 44).map(u => ta.map(t => half(lerp(a(t), b(t), u), t, 0))));
  can.grid('glass3', range(0, 1, 60).map(u => ta.map(t => half(2.512 + (4.65 - 2.512) * u ** 1.6, t, 0)))); pane(mid, rear);
  const bow = (f, w0, w1, h = .014) => can.grid('dark', [[w0, -.02], [w0, h], [w1, h], [w1, -.02], [w0, -.02]].map(([d, o]) => ta.map(t => half(f(t) + d, t, o)))); bow(mid, -.035, .035); bow(rear, -.06, .012);
  for (const s of [1, -1]) can.grid('plain', [...range(0, 1, 30).map(u => 2.53 + 1.1 * u ** 1.7), ...range(3.7, 6.1, 40)].map(x => [[0, .01], [.03, .01], [.065, .01], [.065, -.012]].map(([d, o]) => { const p = half(x, Math.min(1.5, d / Math.max(.05, top(x) - sill(x)) * 1.1), o); p.z = Math.abs(p.z) * s; return p; })));
  // ---- landing gear
  const nose = new Kit('trenNariz', P(4.62, 1.06)); wheel(nose, P, 4.73, .235, 0, .235, .15); nose.cyl('leg', P(4.63, .975), P(4.67, .6), .052, .046, 24); nose.cyl('steel', P(4.67, .62), P(4.69, .42), .032, .032, 18); nose.cyl('leg', P(4.66, .56), P(4.66, .62), .06, .06, 20); nose.cyl('leg', P(4.69, .44, 0), P(4.7, .4, .1), .03, .026, 14); nose.cyl('leg', P(4.7, .42, .1), P(4.73, .235, .105), .026, .03, 14); nose.cyl('leg', P(4.73, .235, .11), P(4.73, .235, 0), .03, .03, 14);
  nose.cyl('leg', P(4.64, .82), P(5.2, .97), .026, .026, 14); for (const s of [1, -1]) nose.cyl('leg', P(4.63, .86, s * .03), P(4.62, .98, s * .13), .02, .02, 10); nose.cyl('leg', P(4.72, .62), P(4.8, .53), .014, .014, 8); nose.cyl('leg', P(4.8, .53), P(4.73, .44), .014, .014, 8); nose.cyl('rubber', P(4.6, .97, .05), P(4.66, .5, .06), .008, .008, 6);
  const gear = [[nose.done(jet), V(0, 0, 1), -1.7]], doors = new Kit('compuertas'), plate = (m, a, b, c, d, w = .014) => { const o = V(0, 0, 1).multiplyScalar(w * S); doors.loft(m, [a, b, b.clone().add(o), a.clone().add(o)], [d, c, c.clone().add(o), d.clone().add(o)]); };
  plate('plain', P(4.78, .72, -.24), P(5.92, .72, -.24), P(5.96, .99, -.2), P(4.72, 1.0, -.2)); doors.ball('lampW', P(4.86, .84, -.17), .045, 1, .45, 1); doors.ball('lampW', P(4.86, .84, -.07), .045, 1, .45, 1); doors.cyl('dark', P(4.88, .84, -.22), P(4.88, .84, -.05), .02, .02, 10);
  doors.poly('black', [P(4.55, .992, -.18), P(5.95, .972, -.18), P(5.95, .972, .18), P(4.55, .992, .18)]);
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(8.3, 1.15, s * .55)); wheel(g, P, 8.74, .33, s * 1.18, .33, .2); g.cyl('leg', P(8.3, 1.18, s * .52), P(8.6, .62, s * .9), .062, .056, 24); g.cyl('steel', P(8.6, .62, s * .9), P(8.7, .42, s * 1.02), .042, .042, 20); g.cyl('leg', P(8.68, .45, s * 1.0), P(8.74, .33, s * 1.13), .062, .055, 18); g.cyl('leg', P(8.58, .64, s * .88), P(8.62, .57, s * .93), .072, .072, 20);
    g.cyl('leg', P(8.62, .58, s * .92), P(8.95, 1.0, s * .5), .03, .03, 14); g.cyl('leg', P(8.66, .5, s * .98), P(7.75, 1.0, s * .55), .028, .034, 14); g.cyl('steel', P(8.45, .92, s * .72), P(8.5, 1.05, s * .36), .024, .024, 12); g.cyl('rubber', P(8.32, 1.12, s * .58), P(8.7, .44, s * 1.07), .009, .009, 6); g.cyl('rubber', P(8.36, 1.12, s * .55), P(8.66, .5, s * 1.03), .007, .007, 6);
    gear.push([g.done(jet), V(0, 0, 1), 1.5]);
    plate('plain', P(7.75, .62, s * .98), P(9.15, .62, s * .98), P(9.2, 1.0, s * .8), P(7.7, 1.0, s * .8), .014); plate('plain', P(7.8, .7, s * .16), P(9.05, .7, s * .16), P(9.05, .955, s * .13), P(7.8, .955, s * .13), .012);
    doors.poly('black', [P(7.75, .955, s * .16), P(9.15, .948, s * .16), P(9.15, .962, s * .6), P(7.75, .966, s * .6)]);
  }
  // ---- stores
  const arms = new Kit('armamento');
  spindle(arms, P, 'tank', .60, 0, [[5.12, .001], [5.14, .02], [5.25, .075], [5.5, .16], [5.85, .24], [6.3, .3], [6.8, .325], [8.4, .325], [9.0, .29], [9.6, .2], [10.1, .1], [10.35, .035], [10.38, .001]], 64); for (const s of [1, -1]) blade(arms, P, 'tank', [[9.55, .6], [10.25, .6]], [[9.9, .6], [10.3, .6]], .012, .006); arms.loft('plain', [P(6.5, .9, -.05), P(8.6, .9, -.05), P(8.6, .9, .05), P(6.5, .9, .05)], [P(6.35, .99, -.06), P(8.75, .97, -.06), P(8.75, .97, .06), P(6.35, .99, .06)]);
  const cross = (m, x0, x1, X0t, X1t, y, z, r, h, w, rot = .785) => { for (let i = 0; i < 4; i++) { const a = rot + i * 1.5708, c = Math.cos(a), q = Math.sin(a), pt = (x, R, d) => P(x, y + q * R + c * d, z + c * R - q * d); for (const d of [-1, 1]) arms.quad(m, pt(x0, r, d * w), pt(x1, r, d * w), pt(X1t, r + h, d * w * .3), pt(X0t, r + h, d * w * .3)); arms.quad(m, pt(x1, r, -w), pt(x1, r, w), pt(X1t, r + h, w * .3), pt(X1t, r + h, -w * .3)); } };
  for (const s of [1, -1]) {
    // AIM-120 on the wingtip
    { const z = s * 4.72, y = 1.83, r = .089; spindle(arms, P, 'nosecone', y, z, [[7.2, .001], [7.215, .014], [7.32, .042], [7.5, .072], [7.68, r]], 36); spindle(arms, P, 'amraam', y, z, [[7.68, r], [10.7, r], [10.82, .078], [10.86, .06]], 36); arms.cyl('black', P(10.8, y, z), P(10.862, y, z), .055, .055, 24); for (const x of [8.35, 8.8, 9.7]) spindle(arms, P, 'blue', y, z, [[x, r + .0012], [x + .05, r + .0012]], 36); for (const x of [8.0, 8.6, 10.2]) spindle(arms, P, 'dark', y, z, [[x, r + .001], [x + .008, r + .001]], 36); cross('sidew', 9.05, 9.5, 9.42, 9.5, y, z, r, .16, .006); cross('sidew', 10.35, 10.75, 10.62, 10.78, y, z, r, .22, .007); }
    // AIM-9 on the outer pylon
    { const z = s * 3.92, y = 1.5, r = .064; arms.loft('plain', [P(8.55, y + .1, z - .035), P(10.3, y + .1, z - .035), P(10.3, y + .1, z + .035), P(8.55, y + .1, z + .035)], [P(8.75, 1.79, z - .025), P(10.0, 1.8, z - .025), P(10.0, 1.8, z + .025), P(8.75, 1.79, z + .025)]); spindle(arms, P, 'seeker', y, z, [[7.72, .001], [7.73, .025], [7.77, .042], [7.83, .05]], 30); spindle(arms, P, 'sidew', y, z, [[7.83, .05], [7.9, r], [10.6, r], [10.68, .055]], 32); spindle(arms, P, 'band', y, z, [[8.75, r + .001], [8.79, r + .001]], 32); cross('sidew', 8.08, 8.3, 8.24, 8.32, y, z, r, .16, .005); cross('sidew', 10.15, 10.62, 10.45, 10.64, y, z, r, .22, .006); }
    // GBU-12 on the two inner stations
    for (const zz of [2.95, 1.98]) { const z = s * zz, y = 1.33, r = .137, x = zz > 2.5 ? .35 : 0; arms.loft('plain', [P(7.9 + x, y + r - .01, z - .045), P(9.7 + x * .3, y + r - .01, z - .045), P(9.7 + x * .3, y + r - .01, z + .045), P(7.9 + x, y + r - .01, z + .045)], [P(7.7 + x, 1.8, z - .055), P(9.75 + x * .3, 1.8, z - .055), P(9.75 + x * .3, 1.8, z + .055), P(7.7 + x, 1.8, z + .055)]);
      spindle(arms, P, 'seeker', y, z, [[7.5 + x, .001], [7.51 + x, .035], [7.56 + x, .05], [7.62 + x, .052]], 28); spindle(arms, P, 'sidew', y, z, [[7.62 + x, .075], [7.66 + x, .075], [7.7 + x, .05], [7.95 + x, .06], [7.96 + x, .085], [8.2 + x, .09]], 28); spindle(arms, P, 'bomb', y, z, [[8.2 + x, .085], [8.4 + x, .115], [8.7 + x, r], [9.3 + x, r], [9.75 + x, .11], [10.05 + x, .07]], 40); spindle(arms, P, 'band', y, z, [[8.5 + x, .1255], [8.55 + x, .1295]], 40); spindle(arms, P, 'sidew', y, z, [[10.0 + x, .085], [10.6 + x, .085], [10.62 + x, .05]], 28); cross('sidew', 7.98 + x, 8.14 + x, 8.06 + x, 8.14 + x, y, z, .085, .12, .005); cross('sidew', 10.1 + x, 10.6 + x, 10.42 + x, 10.62 + x, y, z, .085, .2, .006); }
  }
  const A = arms.done(jet), D = doors.done(jet), C = can.done(jet), M = crew.done(jet); k.done(jet); M.visible = false;
  jet.traverse(o => { if (o.userData.m === 'glass3') { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } if (o.userData.m === 'hud') o.castShadow = false; });
  const q = { gear: 0, can: 0 }, go = (v, t, r) => v + clamp(t - v, -r, r);
  function tick(dt, st, tm) {
    q.gear = go(q.gear, +st.tren, dt / 1.6); q.can = go(q.can, +st.cabina, dt / 2); const up = 1 - smooth(0, 1, q.gear);
    for (const [g, a, r] of gear) { g.quaternion.setFromAxisAngle(a, r * up); g.scale.setScalar(up > .7 ? lerp(1, .45, (up - .7) / .3) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04; A.visible = st.armas;
    C.rotation.z = smooth(0, 1, q.can) * .5; const f = st.mode === 'vuelo'; M.visible = f;
    if (f && st.move) { jet.rotation.set(Math.sin(tm * .31) * .2, 0, Math.sin(tm * .39 + 1) * .035 + .035); jet.position.y = 6 + Math.sin(tm * .47) * 1.1; }
  }
  return { group: jet, spin: [], edges: creaseLines(jet, 28), tick, busy: () => q.gear % 1 || q.can % 1 };
}
