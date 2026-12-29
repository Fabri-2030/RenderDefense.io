// Rafale C, in metres. Lengths come from the side picture corrected for its perspective, the planform from the pictures and the published span.
// x = distance aft of the nose, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, smooth, std, makeKit, creaseLines } from '../comun/kit.js';
import { skinMaterial, jetMaterials, range, bez, facet, naca, foil, blade, wheel, seat, spindle, fins, gbu12 } from '../comun/avion.js';
import { pilot, pilotMats } from '../comun/piloto.js';
import { afterburner } from '../comun/fuego.js';
import { paint, SHEET } from './pintura.js';

export const S = 10, X0 = 7.6;
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, y * S, z * S);
const V = (...a) => new T.Vector3(...a);

const WS = 2.5, REAR = 6.17, END = 13.95, EY = 1.93, EZ = .52; // windscreen base, canopy end, end of the engine bays, engine axis
const top = curve([[0, 1.8], [.05, 1.83], [.1, 1.85], [.5, 1.98], [1, 2.11], [1.74, 2.27], [2.5, 2.45], [3, 2.79], [3.6, 3.08], [4.2, 3.23], [4.8, 3.23], [5.5, 3.13], [6.17, 3.02], [7.5, 2.9], [9, 2.82], [11, 2.75], [13, 2.69], [14.45, 2.64]]);
const sill = curve([[2.5, 2.44], [3, 2.45], [3.6, 2.51], [4.5, 2.57], [6.1, 2.6], [7.5, 2.53], [9, 2.47], [11, 2.42], [13, 2.36], [14.45, 2.33]]);
const belly = curve([[0, 1.8], [.05, 1.775], [.1, 1.76], [.5, 1.67], [1, 1.6], [1.74, 1.52], [2.5, 1.45], [3.5, 1.38], [4.5, 1.33], [5.2, 1.3], [7.4, 1.26]]);
const side = curve([[0, .003], [.05, .03], [.1, .052], [.5, .165], [1, .275], [1.74, .4], [2.5, .49], [3.5, .56], [4.5, .58], [5.5, .57], [7.4, .5]]);
const midY = curve([[0, 1.8], [1, 1.85], [1.74, 1.89], [2.5, 1.95], [4, 2.0], [7.4, 2.0]]);
const hipT = curve([[3.3, .43], [4.3, .47], [6.1, .45], [7.5, .37], [9, .3], [11, .23], [14.45, .18]]);
const hip = x => x <= WS ? 0 : x < 3.3 ? .43 * Math.sqrt(1 - (1 - (x - WS) / .8) ** 2) : hipT(x);
const edge = curve([[3, .54], [3.5, .59], [4, .69], [4.5, .83], [5.1, 1.02], [6, 1.18], [7, 1.28], [8, 1.33], [11, 1.3], [12.5, 1.19], [13.95, 1.04]]);
const edgeY = curve([[3, 2.08], [4, 2.16], [5, 2.24], [6.2, 2.18], [7.5, 2.0], [11, 1.97], [13.95, EY]]);
const nacB = curve([[5, 1.3], [5.8, 1.23], [7, 1.2], [9.5, 1.2], [11.5, 1.27], [13, 1.36], [13.95, 1.41]]);

const dome = (x, t, o = 0) => { const s = hip(x) + o, h = sill(x), H = top(x) - h + o; return [Math.max(0, s * Math.cos(t) ** .84), h + H * Math.sin(t) ** .95]; };
function body(x, t) {
  const s = hip(x), h = x <= WS ? top(x) : sill(x), w = side(x), m = midY(x), c = smooth(2.3, 3.4, x), b = belly(x);
  // round nose turning into panels: shoulder, upright side, canted lower side, flat keel
  const f = smooth(1.9, 3.6, x), a = (t - .5) * Math.PI, R = t < .5 ? bez([s, h], [s + .55 * (w - s), h - c * .22 * (h - m)], [w, m + .55 * (h - m)], [w, m], t * 2) : [w * Math.cos(a), m - (m - b) * Math.sin(a)];
  const Q = facet([[0, s, h, .03], [.25, lerp(s, w, .86), lerp(m, h, .52), .02], [.5, w, m, .02], [.8, w * .66, lerp(b, m, .16), .015], [1, 0, b]], t); return [lerp(R[0], Q[0], f), lerp(R[1], Q[1], f)];
}
// shoulder: from the canopy sill out to the canard and wing root, ending as the round top of each engine
const A0 = 2.2, skirt = (x, t) => {
  const s = hip(x), h = sill(x), w = edge(x), y = edgeY(x), k = smooth(3.2, 5.6, x), r = smooth(9.5, 13.4, x), d = h - y;
  const a = facet([[0, s, h, .02], [.5, lerp(s, w, .6), h - lerp(.55, .34, k) * d, .02], [1, w, y + .008]], t);
  const q = lerp(A0, 0, t), R = w - EZ, c = [EZ + R * Math.cos(q), y + .008 + R * Math.sin(q)]; const f = smooth(0, .12, t); c[0] = lerp(s, c[0], f); c[1] = lerp(h, c[1], f);
  return [lerp(a[0], c[0], r), lerp(a[1], c[1], r)];
};
// intake trunk and engine bay below the wing: rounded box in front, half circle at the nozzle
const ZI = .45, K1 = 16 / 44, K2 = 30 / 44, pod = (x, t, o = 0) => { const a = t * Math.PI / 2, r = Math.max(smooth(10.5, 13.6, x), 1 - smooth(5.3, 7.3, x)), e = lerp(.78, 1, smooth(7, 10, x)), zi = lerp(ZI, EZ, r), w = edge(x) - o, b = nacB(x) + o, y = edgeY(x) - o * .8, f = facet([[0, w, y, .02], [K1, w * .97, lerp(b, y, .42), .05], [K2, lerp(zi, w, .66), b + .05, .02], [1, zi, b]], t); return [lerp(f[0], zi + (w - zi) * Math.max(0, Math.cos(a)) ** e, r), lerp(f[1], y - (y - b) * Math.sin(a) ** e, r)]; };
// half-breadth of the trunk side at a given height, for the things fixed to it
const sideZ = (x, y) => { let a = 0, b = .8; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; pod(x, m)[1] > y ? a = m : b = m; } return pod(x, a)[0]; };
const lipX = y => 5.12 + (y - 1.3) * .36;
const onSkirt = (x, y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; skirt(x, m)[1] > y ? a = m : b = m; } return skirt(x, a)[0]; };
const bodyZ = (x, y) => { let a = .5, b = 1; if (y > midY(x)) { a = 0; b = .5; } for (let i = 0; i < 24; i++) { const m = (a + b) / 2; body(x, m)[1] > y ? a = m : b = m; } return body(x, a)[0]; };
const bodyY = (x, z) => { let a = .5, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; body(x, m)[0] > z ? a = m : b = m; } return body(x, a)[1]; };

export function buildJet(low = false) {
  const mats = {}; jetMaterials(mats, 0x8b9596); mats.skin = skinMaterial(paint(low), 0x8b9596, { x0: X0, ...SHEET, wing: 1.42, soot: 12.9 });
  Object.assign(mats, pilotMats(), { tank: std(0x83898a, .5, .1), mica: std(0xdcdedb, .38, .05), probe: std(0x9aa3a4, .4, .2), quilt: std(0x2b2320, .85), well: std(0xb9bfbc, .7), frame: std(0x8f9896, .6), radome: std(0x7d8687, .5), lens: std(0x1d4a40, .1, .5) });
  mats.glass3 = new T.MeshPhysicalMaterial({ color: 0x2b2a24, roughness: .02, metalness: .3, transparent: true, opacity: .36, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .02 });
  const Kit = makeKit(P, S, mats, 17), jet = new T.Group(), k = new Kit('celula'), lids = new Kit('tapas'), at = (x, [z, y], s) => P(x, y, z * s), n = low ? 90 : 160;

  for (const s of [1, -1]) {
    // ---- forebody, shoulders, spine
    const xs = [0, .01, .025, .05, .09, .14, ...range(.2, WS, 40), ...range(0, 1, 20).slice(1).map(u => WS + .01 + .8 * u ** 1.7), ...range(3.36, 7.3, 50)];
    k.skin('skin', xs.map(x => range(0, 1, 40).map(t => at(x, body(x, t), s))), V(0, -.2, s));
    k.skin('skin', range(3, END, n).map(x => range(0, 1, 36).map(t => at(x, skirt(x, t), s))), V(0, 1, s * .5));
    k.skin('skin', range(3, 5.9, 40).map(x => range(0, 1, 6).map(t => P(x, edgeY(x) - .004 - .05 * Math.sin(t * 1.57), s * lerp(edge(x), .5, t)))), V(0, -1, 0));
    k.skin('skin', range(3, 5.6, 40).map(x => range(0, 1, 5).map(t => { const a = (t - .5) * Math.PI; return P(x, edgeY(x) + Math.sin(a) * .008, s * (edge(x) + Math.cos(a) * .008)); })), V(0, 0, s));
    k.skin('skin', range(0, 1, n).map(u => range(0, Math.PI / 2, 24).map(t => { const x = lerp(REAR + .1 * Math.sin(t), 14.45, u); return at(x, dome(x, t), s); })), V(0, 1, s * .6));
    // ---- intake: trunk, lip, inner wall standing off the fuselage, duct
    const ts = range(0, 1, 44), x0 = ts.map(t => lipX(pod(5.3, t)[1]));
    // main wheel wells are real holes in it, closed by lids in flight
    const HT = 27, W0 = 8.7, W1 = 10.45, UP = 1.74, mid = x => [P(x, nacB(x), s * lerp(ZI, EZ, smooth(9.5, 13.4, x))), P(x, nacB(x), s * .22), P(x, nacB(x), 0)], trunk = (xa, b, m) => k.skin('skin', range(0, 1, m).map(u => [...ts.map((t, i) => { const x = lerp(xa(i), b, u); return at(x, pod(x, t), s); }), ...mid(lerp(xa(44), b, u)).slice(1)]), V(0, -.3, s));
    trunk(i => x0[i], W0, 50); trunk(() => W1, END, 50); const wx = range(W0, W1, 24), low1 = ts.slice(HT), lid = x => low1.map(t => at(x, pod(x, t), s));
    k.skin('skin', wx.map(x => ts.slice(0, HT + 1).map(t => at(x, pod(x, t), s))), V(0, 0, s)); k.skin('skin', wx.map(mid), V(0, -1, 0)); lids.skin('skin', wx.map(lid), V(0, -1, s * .5));
    { const zo = x => pod(x, ts[HT])[0], zi = x => pod(x, 1)[0], roof = x => [P(x, UP, s * zi(x)), P(x, UP, s * zo(x))]; for (const x of [W0, W1]) k.poly('well', [P(x, 1.5, s * .85), ...lid(x), ...roof(x), lid(x)[0]]); k.grid('well', wx.map(roof)); k.grid('well', wx.map(x => [lid(x)[0], roof(x)[1]])); k.grid('well', wx.map(x => [lid(x).at(-1), roof(x)[0]]));
      for (const x of [9.1, 9.55, 10.2]) k.cyl('frame', P(x, UP - .03, s * .5), P(x, UP - .03, s * 1.2), .025, .025, 8); for (const z of [.6, .7]) k.cyl('steel', P(W0, UP - .06, s * z), P(W1, UP - .06, s * z), .014, .014, 8); }
    const yT = edgeY(5.45) - .03, inner = range(0, 1, 16).map(u => { const y = lerp(nacB(5.2) + .01, yT, u), x = lipX(y); return [x, Math.max(ZI, bodyZ(x, y) + .055), y]; });
    const loop = o => { const a = ts.map((t, i) => { const [z, y] = pod(x0[i], t, o); return [x0[i], z, y]; }), b = inner.map(([x, z, y]) => [x, z + o * .8, clamp(y, nacB(5.2) + o, yT - o)]); return [...a, ...b, a[0]]; }, pt = ([x, z, y], dx = 0) => P(x + dx, y, s * z);
    const L0 = loop(0), L1 = loop(.012), L2 = loop(.032); k.grid('plain', [L0.map(p => pt(p, .03)), L0.map(p => pt(p)), L1.map(p => pt(p, -.02)), L2.map(p => pt(p, 0)), L2.map(p => pt(p, .12))]);
    k.grid('white', range(0, 1, 22).map(u => L2.map(p => { const a = Math.atan2(p[2] - 1.76, p[1] - .78), e = smooth(0, 1, u); return P(lerp(p[0] + .12, 8, u), lerp(p[2], 1.8 + .37 * Math.sin(a), e), s * lerp(p[1], .66 + .37 * Math.cos(a), e)); })));
    k.cyl('black', P(8, 1.8, s * .66), P(8.02, 1.8, s * .66), .38, .38, 40); k.cyl('steel', P(7.72, 1.8, s * .66), P(7.96, 1.8, s * .66), .01, .1, 24); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = a + .2, q = (r, w, x) => P(x, 1.8 + r * Math.sin(w), s * (.66 + r * Math.cos(w))); k.quad('steel', q(.09, a, 7.93), q(.37, a, 7.93), q(.37, b, 7.98), q(.09, b, 7.98)); }
    k.grid('plain', range(0, 1, 12).map(u => inner.map(([x, z, y]) => P(lerp(x, 7, u), y, s * z)))); k.grid('dark', range(0, 1, 8).map(u => inner.map(([x, z, y]) => P(5.95, y, s * lerp(z, .1, u)))));
    // green antenna on the trunk
    k.ball('lens', P(5.95, 1.52, s * sideZ(5.95, 1.52)), .085, .75, 1.1, .5);
    // ---- wing, canard, wingtip rail, flap fairings, tail strake
    foil(k, P, s, [[7.42, 13.62, 1.985, 1.1, .036], [7.72, 13.6, 1.98, 1.35, .036], [11.72, 13.42, 1.88, 5.0, .036], [11.78, 13.42, 1.879, 5.04, .02]]);
    k.loft('plain', [P(10.75, 1.87, s * 5.03), P(13.55, 1.87, s * 5.03), P(13.55, 1.87, s * 5.1), P(10.75, 1.87, s * 5.1)].map((p, i) => p.setY(i % 3 ? 18.3 : 18.6)), [P(10.98, 1.93, s * 5.03), P(13.5, 1.92, s * 5.03), P(13.5, 1.92, s * 5.1), P(10.98, 1.93, s * 5.1)]);
    foil(k, P, s, [[5.02, 6.8, 2.34, .9, .045], [5.2, 6.83, 2.34, 1.08, .045], [6.82, 7.16, 2.3, 2.52, .04], [6.9, 7.16, 2.3, 2.56, .02]]); k.ball('plain', P(5.9, 2.33, s * 1.02), .13, .75, 3.6, .75);
    for (const [z, a, b] of [[1.98, 12.1, 13.85], [3.5, 12.3, 13.72]]) { const y = 1.985 - (z - 1.1) * .027; k.grid('skin', range(0, 1, 16).map(u => range(0, 6.2832, 16).map(q => { const r = .07 * Math.sin(Math.PI * clamp(u * .96 + .02, 0, 1)) ** .6; return P(lerp(a, b, u), y - .07 + r * Math.sin(q) * 1.25, s * z + r * .7 * Math.cos(q)); }))); }
    k.loft('skin', [P(12.4, 1.9, s * 1.05), P(14.35, 1.92, s * 1.12), P(13.62, 1.93, s * 1.32), P(12.4, 1.92, s * 1.32)], [P(12.4, 2.03, s * 1.05), P(14.35, 1.95, s * 1.12), P(13.62, 1.98, s * 1.32), P(12.4, 2.03, s * 1.32)]);
    k.ball(s > 0 ? 'lampG' : 'lampR', P(11.78, 1.885, s * 5.02), .03, .7, 2, .8); k.ball(s > 0 ? 'lampG' : 'lampR', P(8.0, 1.86, s * (edge(8) - .005)), .035, .8, 1.8, .5);
    // spine intakes behind the canopy, side vents by the fin, air-data probes
    for (const x of [6.55, 6.86]) { const q = (x, t) => at(x, dome(x, t, .006), s); k.grid('black', range(x, x + .26, 4).map(a => range(.72, 1.42, 8).map(t => q(a, t)))); for (let i = 0; i < 5; i++) k.grid('steel', [0, .012].map(d => range(.72, 1.42, 8).map(t => at(x + .02 + i * .05 + d, dome(x + .02 + i * .05 + d, t, .011), s)))); }
    for (const x of [10.6, 11.0]) for (let i = 0; i < 6; i++) { const a = x + i * .045; k.quad('dark', at(a, dome(a, .25, .005), s), at(a + .025, dome(a + .025, .25, .005), s), at(a + .025, dome(a + .025, .8, .005), s), at(a, dome(a, .8, .005), s)); }
    for (const [x, y] of [[2.42, 1.86], [2.36, 1.6]]) { const z = bodyZ(x, y); blade(k, P, 'steel', [[x, y], [x + .2, y - .01]], [[x + .1, y + .015], [x + .17, y + .01]], .01, .004, s * (z - .01), s * (z + .13)); }
    k.cyl('steel', P(1.98, 1.78, s * .42), P(1.9, 1.76, s * .53), .012, .007, 10);
    // ---- M88 nozzle: outer and inner petals
    { const z = s * EZ, petal = (r, x, d = .02, m = 14) => range(0, 1, 170).map(u => { const a = u * 6.28319, w = Math.abs(((u * m) % 1) - .5) * 2, q = r * (1 - d * smooth(.75, .96, w)); return P(x, EY + q * Math.sin(a), z + q * Math.cos(a)); });
      spindle(k, P, 'steel', EY, z, [[13.8, .5], [13.95, .515], [14.03, .5], [14.05, .485]], 80); k.grid('burnt', [[.485, 14.03], [.475, 14.2], [.44, 14.45], [.395, 14.68], [.37, 14.8]].map(([r, x]) => petal(r, x))); k.grid('burnt', [petal(.37, 14.8), petal(.357, 14.81), petal(.345, 14.79)]);
      k.grid('hot', [[.345, 14.79], [.38, 14.55], [.41, 14.3], [.4, 14.0], [.4, 13.4]].map(([r, x]) => petal(r, x, .035))); k.cyl('black', P(13.4, EY, z), P(13.42, EY, z), .4, .4, 44); spindle(k, P, 'burnt', EY, z, [[13.4, .15], [13.65, .12], [13.9, .001]], 28);
      for (const r of [.19, .3]) spindle(k, P, 'burnt', EY, z, [[13.75, r], [13.79, r + .014], [13.83, r], [13.75, r]], 44); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.cyl('burnt', P(13.79, EY + .12 * Math.sin(a), z + .12 * Math.cos(a)), P(13.79, EY + .39 * Math.sin(a), z + .39 * Math.cos(a)), .008, .008, 6); } }
  }
  // rear wall around the nozzles, and the tail box over them
  { const h = s => [...range(0, 1, 30).map(t => at(END, skirt(END, t), s)), ...range(0, 1, 24).slice(1).map(t => at(END, pod(END, t), s))], a = h(1), b = h(-1).reverse(); k.poly('dark', [P(END, EY, 0), ...a, ...b, a[0]]); }
  { const x = 14.45, r = [1, -1].flatMap(s => { const q = range(0, Math.PI / 2, 16).map(t => at(x, dome(x, t), s)); return s > 0 ? q : q.reverse(); }); k.poly('plain', r); k.skin('skin', range(13, x, 10).map(a => [-1, 0, 1].map(z => P(a, sill(a) - .03 * (1 - z * z), z * hip(a)))), V(0, -1, 0)); k.cyl('black', P(x - .05, 2.48), P(x + .008, 2.48), .11, .11, 30); k.ball('lampW', P(x + .01, 2.33), .03); }
  // ---- fin with its dorsal fillet, electronic warfare pod and cap
  { const st = [[10.3, 13.98, 2.68, .02], [10.95, 14.05, 2.85, .035], [11.45, 14.12, 3.12, .042], [13.5, 14.88, 4.72, .042]], N = 30, sec = y => { let i = 0; while (i < st.length - 2 && y > st[i + 1][2]) i++; const q = clamp((y - st[i][2]) / (st[i + 1][2] - st[i][2]), 0, 1); return [0, 1, 3].map(c => lerp(st[i][c], st[i + 1][c], q)); };
    for (const s of [1, -1]) k.skin('skin', range(2.6, 4.74, 50).map(y => { const [le, te, t] = sec(y); return range(0, 1, N).map(i => { const u = (1 - Math.cos(i * Math.PI)) / 2; return P(lerp(le, te, u), y, s * (naca(u) * t * (te - le) + .002)); }); }), V(0, 0, s));
    const w = .1, ring = (x, k1 = 1) => range(0, 1, 32).map(t => { const a = t * 6.28319, c = Math.cos(a), q = Math.sin(a); return P(x, 4.85 + .14 * k1 * Math.sign(q) * Math.abs(q) ** .35, w * k1 * Math.sign(c) * Math.abs(c) ** .35); });
    k.grid('plain', [[13.36, .7], [13.38, .9], [13.43, 1], [15.18, 1], [15.21, .95]].map(([x, q]) => ring(x, q))); k.poly('plain', ring(13.36, .7)); k.poly('dark', ring(15.21, .95)); k.cyl('black', P(15.2, 4.87), P(15.27, 4.87), .05, .04, 20); for (const s of [1, -1]) { k.ball('black', P(14.52, 4.86, s * .1), .05, 1, 1, .7); k.cyl('steel', P(14.52, 4.86, s * .09), P(14.52, 4.86, s * .106), .066, .066, 24); }
    const cap = curve([[13.95, 4.98], [14.15, 5.13], [14.4, 5.29], [14.6, 5.34], [14.85, 5.31], [15.1, 5.18]]); for (const s of [1, -1]) k.skin('skin', range(13.95, 15.1, 30).map(x => range(0, 1, 10).map(t => P(x, lerp(4.96, cap(x), Math.sin(t * 1.5708)), s * (.055 * Math.cos(t * 1.5708) * smooth(13.85, 14.3, x) + .004)))), V(0, 0, s)); k.poly('plain', [P(15.1, 4.96, .055), P(15.1, 5.18, 0), P(15.1, 4.96, -.055)]);
    for (const s of [1, -1]) blade(k, P, 'plain', [[13.45, 4.42], [13.85, 4.42]], [[13.6, 4.42], [13.86, 4.42]], .012, .006, s * .03, s * .26);
    k.ball('lampW', P(14.98, 5.2), .03); }
  // ---- optronics ahead of the windscreen, refuelling probe, aerials
  k.ball('radome', P(2.08, 2.38, .13), .085, 1, 1.6, 1); k.ball('lens', P(2.0, 2.4, .13), .068, 1, .9, .95); k.ball('radome', P(2.14, 2.38, -.13), .075, 1, 1.8, 1); k.ball('lens', P(2.05, 2.39, -.13), .05);
  { const pts = [[2.42, 2.38, .3], [2.1, 2.62, .33], [1.72, 2.9, .34], [1.6, 2.955, .34], [1.46, 2.965, .34], [1.16, 2.965, .34]], r = [.075, .06, .05, .048, .046, .044]; for (let i = 0; i < 5; i++) { k.cyl('probe', P(...pts[i]), P(...pts[i + 1]), r[i], r[i + 1], 24); k.ball('probe', P(...pts[i + 1]), r[i + 1]); } spindle(k, P, 'mica', 2.965, .34, [[1.16, .046], [1.12, .058], [1.02, .058], [1.0, .045]], 24); spindle(k, P, 'black', 2.965, .34, [[1.0, .045], [.93, .042], [.91, .03], [.9, .001]], 24); k.ball('probe', P(2.42, 2.4, .3), .1, .7, 2, .8); }
  blade(k, P, 'plain', [[7.5, 2.87], [7.82, 2.84]], [[7.83, 3.24], [7.95, 3.24]], .02, .008); blade(k, P, 'plain', [[4.2, 1.36], [4.42, 1.36]], [[4.3, 1.14], [4.42, 1.14]], .014, .006); k.ball('dark', P(9.6, 2.8), .06, .7, 1.6, 1);
  // 30 mm gun, in the starboard trunk
  { const x = 6.5, y = 1.56, z = sideZ(x, y); k.ball('plain', P(x + .2, y, z - .03), .1, .8, 4, .8); k.cyl('black', P(x - .22, y, z + .03), P(x, y, z + .025), .03, .034, 18); }

  // ---- cockpit: one seat, the quilted cover behind it
  for (const s of [1, -1]) {
    k.grid('dark', range(WS + .1, REAR + .1, 60).map(x => [P(x, sill(x), s * hip(x)), P(x, sill(x) - .005, s * Math.max(0, hip(x) - .045)), P(x, sill(x) - .07, s * Math.max(0, hip(x) - .055)), P(x, 1.92, s * Math.max(0, hip(x) - .08)), P(x, 1.92, 0)]));
    k.loft('seat', [P(3.7, 2.1, s * .245), P(4.7, 2.1, s * .245), P(4.7, 2.1, s * .4), P(3.7, 2.1, s * .4)], [P(3.7, 2.34, s * .255), P(4.7, 2.42, s * .255), P(4.7, 2.42, s * .395), P(3.7, 2.34, s * .395)]); for (let i = 0; i < 5; i++) k.loft('black', [P(3.78 + i * .17, 2.35 + i * .014, s * .27), P(3.91 + i * .17, 2.36 + i * .014, s * .27), P(3.91 + i * .17, 2.36 + i * .014, s * .38), P(3.78 + i * .17, 2.35 + i * .014, s * .38)], [P(3.79 + i * .17, 2.368 + i * .014, s * .275), P(3.9 + i * .17, 2.378 + i * .014, s * .275), P(3.9 + i * .17, 2.378 + i * .014, s * .375), P(3.79 + i * .17, 2.368 + i * .014, s * .375)]);
    k.cyl('dark', P(3.86, 2.34, s * .31), P(3.83, 2.49, s * .3), .02, .028, 14);
  }
  k.grid('dark', range(0, 1, 14).map(u => range(-1, 1, 20).map(v => { const x = lerp(2.62, 3.56, u); return P(x, lerp(2.46, 2.76, u ** .75) - v * v * lerp(.03, .16, u), v * lerp(.12, .39, u)); })));
  { const x = 3.58, y = 2.36; k.loft('dark', [P(x - .02, y - .4, -.38), P(x, y - .4, -.38), P(x, y - .4, .38), P(x - .02, y - .4, .38)], [P(x - .03, y + .33, -.3), P(x - .01, y + .33, -.3), P(x - .01, y + .33, .3), P(x - .03, y + .33, .3)]);
    for (const [z, w, h, y1] of [[0, .1, .11, .2], [-.22, .072, .075, .13], [.22, .072, .075, .13]]) { k.quad('black', P(x + .006, y + y1 - h, z - w), P(x + .006, y + y1 - h, z + w), P(x, y + y1 + h, z + w), P(x, y + y1 + h, z - w)); k.quad('screen', P(x + .01, y + y1 - h * .8, z - w * .82), P(x + .01, y + y1 - h * .8, z + w * .82), P(x + .005, y + y1 + h * .8, z + w * .82), P(x + .005, y + y1 + h * .8, z - w * .82)); } }
  k.loft('dark', [P(3.2, 2.68, -.1), P(3.54, 2.76, -.1), P(3.54, 2.76, .1), P(3.2, 2.68, .1)], [P(3.26, 2.77, -.08), P(3.52, 2.81, -.08), P(3.52, 2.81, .08), P(3.26, 2.77, .08)]); k.quad('hud', P(3.36, 2.77, -.12), P(3.36, 2.77, .12), P(3.5, 2.99, .1), P(3.5, 2.99, -.1)); for (const s of [1, -1]) k.cyl('dark', P(3.34, 2.76, s * .122), P(3.5, 2.98, s * .103), .007, .007, 8);
  const crew = new Kit('tripulacion'); { const x = 4.32, y = 1.95; seat(k, P, x, y); pilot(crew, (f, u, r) => P(x + .1 - f * .88, y + .23 + u * .88, r * .88)); }
  k.loft('seat', [P(4.86, 1.95, -.36), P(5.1, 1.95, -.36), P(5.1, 1.95, .36), P(4.86, 1.95, .36)], [P(4.92, 2.62, -.3), P(5.1, 2.62, -.3), P(5.1, 2.62, .3), P(4.92, 2.62, .3)]);
  k.grid('quilt', range(0, 1, 90).map(u => range(0, Math.PI, 30).map(t => { const x = lerp(5.08, 6.22, u), w = Math.abs(Math.sin(u * Math.PI * 7)) ** .5 * .022, H = lerp(.1, top(x) - sill(x) - .09, smooth(0, .75, u)) + w; return P(x, sill(x) - .05 + H * Math.sin(t), (hip(x) - .07 + w) * Math.cos(t)); })));
  // ---- windscreen and canopy, hinged on the starboard sill
  const ta = range(0, Math.PI, 60), half = (x, t, o) => { const q = t <= Math.PI / 2 ? t : Math.PI - t, [z, y] = dome(x, q, o); return P(x, y, t <= Math.PI / 2 ? z : -z); };
  const F0 = t => 3.78 - .24 * Math.sin(t), F1 = t => 5.0 + .02 * Math.sin(t), F2 = t => REAR + .1 * Math.sin(t);
  const bow = (kk, f, a, b, h = .013) => kk.grid('plain', [[a, -.02], [a, h], [b, h], [b, -.02], [a, -.02]].map(([d, o]) => ta.map(t => half(f(t) + d, t, o)))), rail = (kk, xs) => { for (const s of [1, -1]) kk.grid('plain', xs.map(x => [[0, .009], [.025, .009], [.05, .009], [.05, -.012]].map(([d, o]) => { const p = half(x, Math.min(1.5, d / Math.max(.05, top(x) - sill(x)) * 1.1), o); p.z = Math.abs(p.z) * s; return p; }))); };
  k.grid('glass3', range(0, 1, 40).map(u => ta.map(t => half(lerp(WS + .012, F0(t), u ** 1.6), t, 0)))); bow(k, F0, -.05, .004); rail(k, range(0, 1, 24).map(u => WS + .02 + (3.74 - WS) * u ** 1.6));
  const can = new Kit('cabina', P(4.9, 2.58, .46)); for (const [a, b] of [[F0, F1], [F1, F2]]) can.grid('glass3', range(0, 1, 40).map(u => ta.map(t => half(lerp(a(t), b(t), u), t, 0)))); bow(can, F0, .01, .075); bow(can, F1, -.035, .035); bow(can, F2, -.06, .012); rail(can, range(3.82, 6.14, 40)); for (const x of [4.2, 5.5]) can.cyl('dark', P(x, sill(x) + .02, -.42), P(x + .1, sill(x) + .02, -.42), .02, .02, 10);
  // ---- landing gear
  const doors = new Kit('compuertas'), plate = (m, a, b, c, d, w = .014) => { const o = V(0, 0, w * S); doors.loft(m, [a, b, b.clone().add(o), a.clone().add(o)], [d, c, c.clone().add(o), d.clone().add(o)]); };
  const nose = new Kit('trenNariz', P(4.95, 1.3)), N = (m, a, b, r, r2 = r, q = 18) => nose.cyl(m, P(...a), P(...b), r, r2, q); for (const s of [1, -1]) wheel(nose, P, 5.06, .275, s * .19, .275, .15);
  N('leg', [4.95, 1.4], [4.98, .82], .078, .072, 26); N('leg', [4.98, .86], [4.98, .78], .095, .095, 24); N('steel', [4.98, .8], [5.0, .46], .045, .045, 20); N('leg', [5.0, .52], [5.05, .275], .06, .055, 20); N('leg', [5.06, .275, -.2], [5.06, .275, .2], .04, .04, 16); N('leg', [4.96, 1.02], [5.55, 1.3], .036, .036, 14); N('leg', [4.96, 1.12, -.17], [4.96, 1.12, .17], .04, .04, 14); for (const s of [1, -1]) { N('leg', [4.96, 1.12, s * .15], [4.95, 1.36, s * .2], .03, .03, 12); nose.ball('lampW', P(4.86, .98, s * .13), .06, 1, .5, 1); nose.cyl('dark', P(4.87, .98, s * .13), P(4.93, .98, s * .13), .062, .05, 18); } N('leg', [4.93, .76], [4.86, .62], .016, .016, 8); N('leg', [4.86, .62], [4.98, .48], .016, .016, 8); N('rubber', [4.93, 1.2, .08], [4.97, .5, .07], .009, .009, 6);
  const gear = [[nose.done(jet), V(0, 0, 1), -1.7]]; plate('plain', P(4.98, 1.0, -.32), P(5.95, 1.0, -.32), P(5.98, 1.27, -.22), P(4.92, 1.3, -.22)); plate('plain', P(4.98, 1.0, .306), P(5.95, 1.0, .306), P(5.98, 1.27, .206), P(4.92, 1.3, .206));
  doors.grid('black', range(4.75, 6, 10).map(x => range(-1, 1, 10).map(v => P(x, Math.min(bodyY(x, Math.abs(v) * .2), x > 5.13 ? nacB(x) : 9) - .005, v * .2))));
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(9.95, 1.35, s * .98)), G = (m, a, b, r, r2 = r, q = 18) => g.cyl(m, P(a[0], a[1], s * a[2]), P(b[0], b[1], s * b[2]), r, r2, q); wheel(g, P, 10.18, .395, s * 1.46, .395, .25);
    G('leg', [9.93, 1.74, .88], [10.04, .82, 1.13], .085, .075, 26); G('leg', [10.03, .86, 1.12], [10.05, .77, 1.145], .096, .096, 22); G('steel', [10.04, .82, 1.13], [10.1, .5, 1.21], .052, .052, 20); G('leg', [10.08, .56, 1.2], [10.18, .395, 1.3], .075, .065, 20); G('leg', [10.18, .395, 1.28], [10.18, .395, 1.4], .06, .06, 18); G('leg', [10.03, .88, 1.11], [9.1, 1.71, .72], .042, .042, 14); G('leg', [10.03, .92, 1.08], [10.15, 1.71, .55], .038, .038, 14); G('leg', [10.12, .78, 1.15], [10.28, .64, 1.18], .018, .018, 8); G('leg', [10.28, .64, 1.18], [10.16, .48, 1.22], .018, .018, 8); G('rubber', [9.88, 1.7, .97], [10.08, .5, 1.27], .01, .01, 6);
    g.loft('plain', [P(9.72, .72, s * 1.3), P(10.3, .72, s * 1.3), P(10.3, .72, s * 1.316), P(9.72, .72, s * 1.316)], [P(9.62, 1.3, s * 1.17), P(10.42, 1.3, s * 1.17), P(10.42, 1.3, s * 1.186), P(9.62, 1.3, s * 1.186)]); gear.push([g.done(jet), V(0, 0, 1), -1.55]);
    plate('plain', P(8.75, .86, s * .4), P(9.95, .86, s * .4), P(9.98, 1.215, s * .46), P(8.7, 1.2, s * .46));
  }
  // ---- stores
  const arms = new Kit('armamento');
  const drop = (x, y, z) => { const pr = [[0, .001], [.02, .03], [.15, .095], [.5, .22], [1, .33], [1.6, .385], [2.2, .395], [3.2, .39], [4, .35], [4.8, .27], [5.5, .15], [5.85, .05], [5.88, .001]]; arms.grid('tank', pr.map(([a, r]) => range(0, 6.2832, 52).map(q => P(x + a, y + .16 * smooth(2, 5.9, a) + r * Math.sin(q), z + r * Math.cos(q))))); for (const a of [1.35, 3.6]) arms.grid('dark', [0, .012].map(d => range(0, 6.2832, 52).map(q => { const r = interpR(pr, a + d) + .0015; return P(x + a + d, y + .16 * smooth(2, 5.9, a) + r * Math.sin(q), z + r * Math.cos(q)); }))); spindle(arms, P, 'mica', y, z, [[x - .02, .001], [x, .022], [x + .03, .036]], 20); };
  const interpR = (pr, a) => { let i = 0; while (i < pr.length - 2 && a > pr[i + 1][0]) i++; return lerp(pr[i][1], pr[i + 1][1], (a - pr[i][0]) / (pr[i + 1][0] - pr[i][0])); };
  const pylon = (z, a, b, y0, A, B, y1, w = .05) => arms.loft('plain', [P(a, y0, z - w), P(b, y0, z - w), P(b, y0, z + w), P(a, y0, z + w)], [P(A, y1, z - w), P(B, y1, z - w), P(B, y1, z + w), P(A, y1, z + w)]);
  const mica = (x, y, z, rot) => { const r = .08; spindle(arms, P, 'mica', y, z, [[x, .001], [x + .02, .018], [x + .12, .044], [x + .28, .068], [x + .45, r], [x + 3.02, r], [x + 3.08, .066]], 34); arms.cyl('black', P(x + 3.02, y, z), P(x + 3.085, y, z), .055, .055, 22); for (const a of [.5, 1.02, 2.3]) spindle(arms, P, 'dark', y, z, [[x + a, r + .001], [x + a + .008, r + .001]], 34); spindle(arms, P, 'band', y, z, [[x + .82, r + .001], [x + .86, r + .001]], 34); fins(arms, P, 'mica', x + 1.25, x + 2.45, x + 1.45, x + 2.45, y, z, r, .06, .006, rot); fins(arms, P, 'mica', x + 2.62, x + 2.98, x + 2.8, x + 3.0, y, z, r, .2, .006, rot); };
  drop(5.75, .74, 0); pylon(0, 7.3, 9.4, 1.1, 7.0, 9.7, 1.22, .06);
  for (const s of [1, -1]) {
    mica(10.42, 1.86, s * 5.2, .785);
    { const z = s * 2.42; drop(7.75, 1.33, z); pylon(z, 9.2, 12.2, 1.7, 9.0, 12.5, 1.95); }
    { const z = s * 3.55; pylon(z, 10.75, 12.4, 1.62, 10.6, 12.7, 1.92); arms.loft('sidew', [P(10.7, 1.52, z - .2), P(12.5, 1.52, z - .2), P(12.5, 1.52, z + .2), P(10.7, 1.52, z + .2)], [P(10.75, 1.64, z - .07), P(12.45, 1.64, z - .07), P(12.45, 1.64, z + .07), P(10.75, 1.64, z + .07)]); for (const d of [-.21, .21]) gbu12(arms, P, 9.95, 1.39, z + d); }
  }
  // targeting pod under the starboard trunk
  { const z = .92, y = .98, r = .165; spindle(arms, P, 'seeker', y, z, [[5.72, .001], [5.74, .07], [5.8, .115]], 32); spindle(arms, P, 'mica', y, z, [[5.8, .115], [5.88, .15], [6.05, r], [8.1, r], [8.22, .13], [8.26, .001]], 40); for (const x of [6.35, 7.2]) spindle(arms, P, 'dark', y, z, [[x, r + .001], [x + .01, r + .001]], 40); pylon(z, 6.5, 7.7, 1.12, 6.35, 7.85, 1.3, .045); }

  const A = arms.done(jet), D = doors.done(jet), L = lids.done(jet), C = can.done(jet), M = crew.done(jet); k.done(jet);
  jet.traverse(o => { if (o.userData.m === 'glass3') { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } if (o.userData.m === 'hud') o.castShadow = false; });
  const q = { gear: 0, can: 0 }, go = (v, t, r) => v + clamp(t - v, -r, r);
  const fire = afterburner(jet, P, S, [1, -1].map(s => ({ x: 14.81, y: EY, z: s * EZ, r: .35, len: 4.6, inner: [[14.78, .338], [14.55, .372], [14.3, .402], [14.0, .392], [13.6, .392]] })), low);
  const axis = P(3.8, sill(3.8), .46).sub(P(6.1, sill(6.1), .46)).normalize();
  function tick(dt, st, tm) {
    fire.tick(dt, st.posq, tm);
    q.gear = go(q.gear, +st.tren, dt / 1.6); q.can = go(q.can, +st.cabina, dt / 2); const up = 1 - smooth(0, 1, q.gear);
    for (const [g, a, r] of gear) { g.quaternion.setFromAxisAngle(a, r * up); g.scale.setScalar(up > .7 ? lerp(1, .45, (up - .7) / .3) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04; L.visible = !D.visible; A.visible = st.armas;
    C.quaternion.setFromAxisAngle(axis, smooth(0, 1, q.can) * 1.1); const f = st.mode === 'vuelo'; M.visible = st.piloto;
    if (f && st.move) { jet.rotation.set(Math.sin(tm * .31) * .2, 0, Math.sin(tm * .39 + 1) * .035 + .035); jet.position.y = 6 + Math.sin(tm * .47) * 1.1; }
  }
  return { group: jet, spin: [], edges: creaseLines(jet, 28), tick, busy: st => q.gear % 1 || q.can % 1 || fire.busy(st) };
}
