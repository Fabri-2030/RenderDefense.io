// F-16BM. Side view read from the plan: 15.06 m probe to tail and 5.09 m high give 30.1 px/m along and 28.8 px/m up.
// The plan view on that sheet is drawn about 12% too long, so its lengths are scaled to agree with the side view.
// x = metres aft of the radome tip, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, smooth, std, makeKit, creaseLines } from '../comun/kit.js';
import { range, bez, naca, skinMaterial, jetMaterials, foil, blade, wheel, seat, spindle, fins, gbu12 } from '../comun/avion.js';
import { pilot, pilotMats } from '../comun/piloto.js';
import { afterburner } from '../comun/fuego.js';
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
const trT = curve([[4, 1.5], [4.6, 1.515], [5.6, 1.6], [6.6, 1.78], [8, 1.93], [10, 1.97], [11.4, 2.08], [12.4, 2.28], [13.2, 2.35]]);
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
// wheel wells: [x0, x1] and the fractions of the trunk section they open
const tAtZ = (x, z) => .5 + Math.acos((z / trW(x)) ** (1 / .68)) / Math.PI, NW = [4.55, 5.95], MW = [7.7, 9.2], TN = tAtZ(5.2, .19), TO = tAtZ(8.4, .74), TI = tAtZ(8.4, .15);
const lipX = y => 4.0 + (1.5 - y) * .5;
const onSkirt = (x, y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; skirt(x, m)[1] > y ? a = m : b = m; } return skirt(x, a)[0]; };

export function buildJet(low = false) {
  const mats = {}; jetMaterials(mats, 0x6d7276); mats.skin = skinMaterial(paint(low), 0x6d7276, { x0: X0, ...SHEET, wing: 1.6, soot: 12.1 });
  Object.assign(mats, pilotMats(), { fin: std(0x43474b, .5, .1), amraam: std(0xd9dbda, .38, .05), nosecone: std(0xeae8e2, .3), blue: std(0x2b5f9c, .5), bay: std(0xc9cdcb, .6), seam: std(0x3b3f43, .8), glass2: std(0x101a2c, .14, .55), strip: std(0x6f767a, .5, .1), duct1: std(0x9fa4a5, .65), duct2: std(0x686d70, .7), duct: std(0x35393c, .75), tank: std(0x74797c, .44, .1) });
  mats.glass3 = new T.MeshPhysicalMaterial({ color: 0x3a2f20, roughness: .02, metalness: .55, transparent: true, opacity: .46, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .02, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [260, 420] });
  const Kit = makeKit(P, S, mats, 26), jet = new T.Group(), k = new Kit('celula'), at = (x, [z, y], s) => P(x, y, z * s), n = low ? 90 : 170, lids = new Kit('tapas');
  // raised doubler plate on a surface f(x, t): flat top, short bevel, rounded corners
  const plateOn = (f, x0, x1, t0, t1, h, s, hint) => {
    const E = [0, .012, .024, .045], mid = (x0 + x1) / 2, A = f(mid, t0), B = f(mid, t1), lx = x1 - x0, lt = Math.hypot(A[0] - B[0], A[1] - B[1]), list = l => [...E, ...range(.07, l - .07, 6), ...E.map(e => l - e).reverse()], R = .07;
    const pt = (x, t) => at(x, f(x, t), s), rows = list(lx).map(a => list(lt).map(b => {
      const x = x0 + a, t = lerp(t0, t1, b / lt), p = pt(x, t), n = pt(x + .01, t).sub(p).cross(pt(x, t + .01).sub(p)).normalize(); if (n.dot(hint) < 0) n.negate();
      const dx = Math.max(0, R - Math.min(a, lx - a)), dy = Math.max(0, R - Math.min(b, lt - b)), d = R - Math.hypot(dx, dy); return p.addScaledVector(n, S * lerp(-.006, h, clamp((d + .002) / .02, 0, 1))); }));
    k.skin('skin', rows, hint);
    // dark sealant line around it
    const seam = []; for (const [cx, ct, a0] of [[lx - R, lt - R, 0], [R, lt - R, 1], [R, R, 2], [lx - R, R, 3]]) for (const a of range(0, 1, 6)) { const w = (a0 + a) * Math.PI / 2; seam.push([cx + R * Math.cos(w), ct + R * Math.sin(w), Math.cos(w), Math.sin(w)]); } seam.push(seam[0]);
    const fine = seam.slice(1).flatMap((q, i) => range(0, 1, Math.max(1, Math.ceil(Math.hypot(q[0] - seam[i][0], q[1] - seam[i][1]) / .06))).slice(i ? 1 : 0).map(u => q.map((v, c) => lerp(seam[i][c], v, u))));
    k.grid('seam', fine.map(([a, b, na, nb]) => [0, .009].map(o => { const x = x0 + a + na * o, t = lerp(t0, t1, (b + nb * o) / lt), p = pt(x, t), n = pt(x + .01, t).sub(p).cross(pt(x, t + .01).sub(p)).normalize(); if (n.dot(hint) < 0) n.negate(); return p.addScaledVector(n, .02); })));
  };

  for (const s of [1, -1]) {
    // ---- forebody, upper body, strake underside, spine
    const xs = [0, .008, .02, .04, .08, .14, ...range(.2, 2.5, 46), ...range(0, 1, 22).slice(1).map(u => 2.51 + 1.09 * u ** 1.7), ...range(3.65, 7.4, 60)];
    k.skin('skin', xs.map(x => range(0, 1, 40).map(t => at(x, body(x, t), s))), V(0, -.2, s));
    k.skin('skin', range(2.6, 13.2, n).map(x => range(0, 1, 30).map(t => at(x, skirt(x, t), s))), V(0, 1, s * .5));
    k.skin('skin', range(2.6, 11.4, 90).map(x => range(0, 1, 8).map(t => P(x, edgeY(x) - .012 - .05 * Math.sin(t * 1.57), s * lerp(edge(x), .5, t)))), V(0, -1, 0));
    k.skin('skin', range(2.6, 13.2, n).map(x => range(0, 1, 6).map(t => { const a = (t - .5) * Math.PI; return P(x, edgeY(x) + Math.sin(a) * .012, s * (edge(x) + Math.cos(a) * .01)); })), V(0, 0, s));
    k.skin('skin', range(0, 1, n).map(u => range(0, Math.PI / 2, 24).map(t => { const x = lerp(6.1 + .17 * Math.sin(t), 13.2, u); return at(x, dome(x, t), s); })), V(0, 1, s * .6));
    // ---- intake trunk, lip and duct
    const ts = [...range(0, TO, 40), ...range(TO, TN < TI ? TN : TI, 12).slice(1), ...range(Math.min(TN, TI), Math.max(TN, TI), 2).slice(1), ...range(Math.max(TN, TI), 1, 4).slice(1)], x0 = ts.map(t => lipX(trunk(4.1, t)[1])), ix = t => ts.reduce((b, v, i) => Math.abs(v - t) < Math.abs(ts[b] - t) ? i : b, 0), iO = ix(TO), iN = ix(TN), iI = ix(TI), E = ts.length - 1;
    const N = (a, b, m, i, j, kit = k) => kit.skin('skin', range(0, 1, m).map(u => ts.slice(i, j + 1).map((t, c) => { const x = lerp(a < 0 ? x0[c + i] : a, b, u); return at(x, trunk(x, t), s); })), V(0, j > iO + 2 && i >= iO ? -1 : -.3, s * (i >= iO ? .2 : 1)));
    N(-1, NW[0], 14, 0, E); N(...NW, 24, 0, iN); N(...NW, 24, iN, E, lids); N(NW[1], MW[0], 24, 0, E); N(...MW, 24, 0, iO); N(...MW, 24, iO, iI, lids); N(...MW, 24, iI, E); N(MW[1], 13.2, 50, 0, E);
    { const box = (W, a, b, R) => { const X = range(...W, 16), T2 = ts.slice(a, b + 1), e = (x, t) => at(x, trunk(x, t), s), up = p => p.clone().setY(R * S); k.grid('bay', X.map(x => [e(x, ts[a]), up(e(x, ts[a])), up(e(x, ts[b])), e(x, ts[b])])); for (const x of W) k.grid('bay', [T2.map(t => e(x, t)), T2.map(t => up(e(x, t)))]); };
      box(NW, iN, E, 1.13); box(MW, iO, iI, 1.46); for (const x of [8.0, 8.62, 8.95]) { k.cyl('steel', P(x, 1.43, s * .16), P(x, 1.43, s * .72), .018, .018, 8); } for (const z of [.3, .58]) k.cyl('dark', P(7.72, 1.42, s * z), P(9.18, 1.42, s * z), .012, .012, 6); for (const x of [5.0, 5.4, 5.75]) k.cyl('steel', P(x, 1.11, 0), P(x, 1.11, s * .18), .012, .012, 6); }
    const loop = (o, dx) => ts.map((t, i) => at(x0[i] + dx, trunk(x0[i], t, o), s)); k.grid('plain', [loop(0, 0), loop(.004, -.008), loop(.01, -.012), loop(.018, -.006), loop(.024, .01), loop(.034, .06)]);
    { const D = range(0, 1, 40).map(u => ts.map((t, i) => { const [z, y] = trunk(x0[i], t, .036), a = Math.PI * (.5 - t), e = smooth(0, 1, u), x = lerp(x0[i] + .06, 7.6, u); return P(x, lerp(y, 1.6 + .43 * Math.sin(a), e) + .13 * smooth(4.2, 4.55, x) * (1 - smooth(6, 7, x)) * Math.max(0, -Math.sin(a)) ** 2, s * lerp(z, .43 * Math.cos(a), e)); })); k.grid('white', D.slice(0, 7)); k.grid('duct1', D.slice(6, 12)); k.grid('duct2', D.slice(11, 18)); k.grid('duct', D.slice(17)); }
    // ---- tail shelf that carries the stabilators and speed brakes
    const shelf = x => { const w = lerp(1.17, 1.1, smooth(11, 13.9, x)), h = lerp(.115, .022, smooth(12.2, 13.9, x)), c = lerp(1.8, 1.74, smooth(11, 13.9, x)); return range(0, 1, 26).map(t => { const a = t * 6.2832; return P(x, c + h * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6, s * (lerp(.42, w, .5) + (w - .42) / 2 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .22)); }); };
    k.skin('skin', range(10.3, 13.9, 40).map(shelf), V(0, -1, 0)); k.poly('plain', shelf(13.9));
    // ---- wing, stabilator, ventral fin, rail
    foil(k, P, s, [[6.38, 10.14, 1.82, 1.08, .042], [6.73, 10.14, 1.82, 1.54, .042], [9.0, 10.14, 1.82, 4.52, .042], [9.05, 10.14, 1.82, 4.56, .03]]);
    foil(k, P, s, [[11.62, 14.02, 1.765, 1.13, .045], [13.02, 14.02, 1.52, 2.6, .04], [13.28, 13.86, 1.488, 2.8, .035]]);
    blade(k, P, 'skin', [[10.17, 1.0], [11.34, 1.02]], [[10.42, .49], [11.34, .69]], .03, .012, s * .44, s * .64);
    for (const [x, z] of [[9.35, 3.1], [9.6, 3.4]]) k.cyl('dark', P(x, 1.76, s * z), P(x + .6, 1.77, s * z), .022, .012, 10); // flap tracks
    k.loft('plain', [P(8.3, 1.765, s * 4.635), P(10.5, 1.765, s * 4.635), P(10.6, 1.765, s * 4.52), P(8.45, 1.765, s * 4.52)], [P(7.95, 1.885, s * 4.635), P(10.85, 1.885, s * 4.635), P(10.7, 1.885, s * 4.52), P(8.15, 1.885, s * 4.52)]);
    k.ball(s > 0 ? 'lampG' : 'lampR', P(4.62, 1.26, s * .742), .03, .7, 1.8, .5); k.ball(s > 0 ? 'lampG' : 'lampR', P(8.98, 1.83, s * 4.5), .026, .7, 2, .8);
    for (const [x, z] of [[10.14, 4.3], [10.14, 3.9], [10.14, 3.5]]) k.cyl('dark', P(x, 1.82, s * z), P(x + .16, 1.815, s * z), .005, .003, 5);
    for (const z of [2.45, 2.2]) k.cyl('dark', P(14.02, 1.55, s * z), P(14.17, 1.545, s * z), .005, .003, 5);
    // doubler plates over the centre fuselage, as on the late blocks
    for (let i = 0; i < 7; i++) { const x = 7.12 + i * .585; for (const [a, b] of [[.1, .4], [.45, .78]]) plateOn(skirt, x, x + .5, a, b, .011, s, V(0, 1, s * .6)); }
    for (const [a, b, c, d] of [[11.45, 12.05, .12, .55], [12.15, 12.6, .12, .5], [7.12, 7.95, .82, .93]]) plateOn(skirt, a, b, c, d, .009, s, V(0, 1, s * .6)); for (const [a, b] of [[7.5, 8.0], [8.7, 9.0]]) plateOn((x, t) => dome(x, t), a, b, .45, 1.05, .009, s, V(0, 1, s * .3));
    // nose: radar-warning blister, lightning strips on the radome, static probe
    { const w = x => body(x, .5)[0], on = (x, t, o) => { const [z, y] = body(x, t), c = midY(x), l = Math.hypot(z, y - c) || 1; return P(x, y + (y - c) / l * o, s * (z + z / l * o)); }; k.ball('skin', on(2.12, .4, -.012), .072, .8, 2.7, .8); for (const t of [.12, .4, .66]) k.grid('strip', range(.45, 1.62, 24).map(x => [[-.0045, -.002], [-.003, .005], [.003, .005], [.0045, -.002]].map(([d, o]) => on(x, t + d / w(x), o))));
      k.cyl('steel', on(1.9, .66, 0), on(1.93, .66, .07), .014, .01, 10); k.cyl('steel', on(1.93, .66, .07), on(1.8, .66, .075), .01, .007, 10); }
    // fin root: warning-receiver blisters
    k.ball('fin', P(12.15, 2.82, s * .13), .06, .8, 3.6, .55); k.ball('fin', P(13.25, 2.7, s * .15), .05, .8, 2.4, .5);
    k.cyl('steel', P(1.58, 1.68, s * .45), P(1.55, 1.68, s * .56), .022, .008, 12); // angle-of-attack cone
  }
  // engine face at the end of the duct, splitter strut in the mouth
  k.cyl('black', P(7.58, 1.6), P(7.6, 1.6), .44, .44, 40); k.cyl('steel', P(7.35, 1.6), P(7.57, 1.6), .01, .11, 24); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, q = (r, w, x) => P(x, 1.6 + r * Math.sin(w), r * Math.cos(w)); k.quad('steel', q(.1, a, 7.54), q(.42, a, 7.53), q(.42, a + .2, 7.57), q(.1, a + .2, 7.57)); }
  k.loft('white', [P(4.42, 1.05, -.012), P(4.95, 1.05, -.02), P(4.95, 1.05, .02), P(4.42, 1.05, .012)], [P(4.2, 1.5, -.012), P(4.95, 1.5, -.02), P(4.95, 1.5, .02), P(4.2, 1.5, .012)]);
  // round tail end, boundary-layer strut, probe
  k.loft('plain', [P(4.35, 1.48, -.03), P(6.4, 1.56, -.26), P(6.4, 1.56, .26), P(4.35, 1.48, .03)], [P(4.3, 1.6, -.03), P(6.4, 1.75, -.26), P(6.4, 1.75, .26), P(4.3, 1.6, .03)]);
  spindle(k, P, 'steel', 1.66, 0, [[.03, .03], [-.12, .02], [-.45, .014], [-.6, .009], [-.612, .001]], 18);
  for (let i = 0; i < 4; i++) { const x = 1.98 + i * .13; for (const z of [0]) k.loft('white', [P(x, top(x) - .02, -.055), P(x + .05, top(x) - .01, -.055), P(x + .05, top(x) - .01, .055), P(x, top(x) - .02, .055)], [P(x + .035, top(x) + .07, -.04), P(x + .055, top(x) + .07, -.04), P(x + .055, top(x) + .07, .04), P(x + .035, top(x) + .07, .04)]); }
  blade(k, P, 'plain', [[9.2, 2.6], [9.52, 2.62]], [[9.44, 2.9], [9.56, 2.9]], .016, .006); blade(k, P, 'plain', [[5.6, 1.0], [5.85, .98]], [[5.74, .82], [5.86, .82]], .012, .005);
  // gun port, port side, with its scorch painted on the skin
  { const x = 5.3, y = 2.08, z = -onSkirt(x, y); k.ball('plain', P(x + .1, y, z + .03), .1, .75, 3.2, .8); k.cyl('black', P(x - .2, y, z - .035), P(x + .1, y, z - .02), .036, .04, 20); }
  // ---- engine nozzle: overlapping petals, seals and the dark inside
  { const petal = (r, x, d = .02) => range(0, 1, 180).map(u => { const a = u * 6.28319, w = Math.abs(((u * 15) % 1) - .5) * 2, q = r * (1 - d * smooth(.72, .96, w)); return P(x, 1.825 + q * Math.sin(a), q * Math.cos(a)); });
    spindle(k, P, 'tank', 1.825, 0, [[13.12, .5], [13.2, .53], [13.3, .53], [13.32, .515]], 90); k.grid('burnt', [[.512, 13.31], [.505, 13.42], [.47, 13.6], [.415, 13.78], [.37, 13.89]].map(([r, x]) => petal(r, x))); k.grid('burnt', [petal(.37, 13.89), petal(.355, 13.895), petal(.345, 13.88)]);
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
  const crew = new Kit('tripulacion'); for (const [x, y] of [[4.02, 1.98], [5.5, 2.03]]) { seat(k, P, x, y); pilot(crew, (f, u, r) => P(x + .1 - f * .88, y + .23 + u * .88, r * .88)); }
  k.loft('dark', [P(5.95, 2.1, -.38), P(6.7, 2.2, -.36), P(6.7, 2.2, .36), P(5.95, 2.1, .38)], [P(6.02, 2.72, -.3), P(6.7, 2.62, -.3), P(6.7, 2.62, .3), P(6.02, 2.72, .3)]);
  // ---- canopy: frameless bubble, one bow behind the front seat, hinged at the back
  const ta = range(0, Math.PI, 64), half = (x, t, o) => { const q = t <= Math.PI / 2 ? t : Math.PI - t, [z, y] = dome(x, q, o); return P(x, y, t <= Math.PI / 2 ? z : -z); }, rear = t => 6.1 + .17 * Math.sin(t), mid = () => 4.65;
  const can = new Kit('cabina', P(6.15, 2.56)); const pane = (a, b) => can.grid('glass3', range(0, 1, 44).map(u => ta.map(t => half(lerp(a(t), b(t), u), t, 0))));
  can.grid('glass3', range(0, 1, 60).map(u => ta.map(t => half(2.512 + (4.65 - 2.512) * u ** 1.6, t, 0)))); pane(mid, rear);
  const bow = (f, w0, w1, h = .014) => can.grid('dark', [[w0, -.02], [w0, h], [w1, h], [w1, -.02], [w0, -.02]].map(([d, o]) => ta.map(t => half(f(t) + d, t, o)))); bow(mid, -.035, .035); bow(rear, -.06, .012);
  for (const s of [1, -1]) can.grid('plain', [...range(0, 1, 30).map(u => 2.53 + 1.1 * u ** 1.7), ...range(3.7, 6.1, 40)].map(x => [[0, .01], [.03, .01], [.065, .01], [.065, -.012]].map(([d, o]) => { const p = half(x, Math.min(1.5, d / Math.max(.05, top(x) - sill(x)) * 1.1), o); p.z = Math.abs(p.z) * s; return p; })));
  // ---- landing gear
  const nose = new Kit('trenNariz', P(4.62, 1.06)); wheel(nose, P, 4.73, .235, 0, .235, .15); nose.cyl('leg', P(4.62, 1.12), P(4.67, .6), .052, .046, 24); nose.cyl('steel', P(4.67, .62), P(4.69, .42), .032, .032, 18); nose.cyl('leg', P(4.66, .56), P(4.66, .62), .06, .06, 20); nose.cyl('leg', P(4.69, .44, 0), P(4.7, .4, .1), .03, .026, 14); nose.cyl('leg', P(4.7, .42, .1), P(4.73, .235, .105), .026, .03, 14); nose.cyl('leg', P(4.73, .235, .11), P(4.73, .235, 0), .03, .03, 14);
  nose.cyl('leg', P(4.64, .82), P(5.2, 1.11), .026, .026, 14); for (const s of [1, -1]) nose.cyl('leg', P(4.63, .86, s * .03), P(4.62, 1.1, s * .13), .02, .02, 10); nose.cyl('leg', P(4.72, .62), P(4.8, .53), .014, .014, 8); nose.cyl('leg', P(4.8, .53), P(4.73, .44), .014, .014, 8); nose.cyl('rubber', P(4.6, .97, .05), P(4.66, .5, .06), .008, .008, 6);
  const gear = [[nose.done(jet), V(0, 0, 1), -1.7]], doors = new Kit('compuertas'), plate = (m, a, b, c, d, w = .014) => { const o = V(0, 0, 1).multiplyScalar(w * S); doors.loft(m, [a, b, b.clone().add(o), a.clone().add(o)], [d, c, c.clone().add(o), d.clone().add(o)]); };
  plate('plain', P(4.62, .66, -.27), P(5.86, .7, -.27), P(5.95, .99, -.19), P(4.55, .99, -.19)); doors.ball('lampW', P(4.86, .84, -.17), .045, 1, .45, 1); doors.ball('lampW', P(4.86, .84, -.07), .045, 1, .45, 1); doors.cyl('dark', P(4.88, .84, -.22), P(4.88, .84, -.05), .02, .02, 10);
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(8.3, 1.15, s * .55)); wheel(g, P, 8.74, .33, s * 1.18, .33, .2); g.cyl('leg', P(8.28, 1.45, s * .42), P(8.3, 1.18, s * .52), .062, .062, 24); g.cyl('leg', P(8.3, 1.18, s * .52), P(8.6, .62, s * .9), .062, .056, 24); g.cyl('steel', P(8.6, .62, s * .9), P(8.7, .42, s * 1.02), .042, .042, 20); g.cyl('leg', P(8.68, .45, s * 1.0), P(8.74, .33, s * 1.13), .062, .055, 18); g.cyl('leg', P(8.58, .64, s * .88), P(8.62, .57, s * .93), .072, .072, 20);
    g.cyl('leg', P(8.62, .58, s * .92), P(9.05, 1.42, s * .42), .03, .03, 14); g.cyl('leg', P(8.66, .5, s * .98), P(7.85, 1.4, s * .42), .028, .034, 14); g.cyl('steel', P(8.45, .92, s * .72), P(8.5, 1.4, s * .26), .024, .024, 12); g.cyl('rubber', P(8.32, 1.12, s * .58), P(8.7, .44, s * 1.07), .009, .009, 6); g.cyl('rubber', P(8.36, 1.12, s * .55), P(8.66, .5, s * 1.03), .007, .007, 6);
    gear.push([g.done(jet), V(0, 0, 1), 1.5]);
    // doors: a big curved outer one with its ribs, a flat inner one
    { const arc = (x, v, o) => { const [z, y] = trunk(x, TO), a = v * 1.35, r = .36; return P(x, y - (r - o) * Math.sin(a) * 1.08, s * (z + (r - o) * (1 - Math.cos(a)) * .9 + o * .6)); }, X = range(...MW, 24), W = range(0, 1, 14); doors.skin('plain', X.map(x => W.map(v => arc(x, v, 0))), V(0, 0, s)); doors.skin('bay', X.map(x => W.map(v => arc(x, v, .025))), V(0, 0, -s)); doors.grid('plain', X.map(x => [arc(x, 1, 0), arc(x, 1, .025)])); for (const x of MW) doors.grid('plain', [W.map(v => arc(x, v, 0)), W.map(v => arc(x, v, .025))]); for (const x of [7.95, 8.3, 8.65, 9.0]) doors.grid('bay', [[-.02, .02], [-.02, .05], [.02, .05], [.02, .02]].map(([d, o]) => W.map(v => arc(x + d, v, o)))); }
    { const h = x => trunk(x, TI), [a, b] = MW; plate('plain', P(a + .05, .7, s * .17), P(b - .05, .7, s * .17), P(b, h(b)[1], s * h(b)[0]), P(a, h(a)[1], s * h(a)[0]), .012); }
  }
  // ---- stores
  const arms = new Kit('armamento');
  spindle(arms, P, 'tank', .60, 0, [[5.12, .001], [5.14, .02], [5.25, .075], [5.5, .16], [5.85, .24], [6.3, .3], [6.8, .325], [8.4, .325], [9.0, .29], [9.6, .2], [10.1, .1], [10.35, .035], [10.38, .001]], 64); for (const s of [1, -1]) blade(arms, P, 'tank', [[9.55, .6], [10.25, .6]], [[9.9, .6], [10.3, .6]], .012, .006); arms.loft('plain', [P(6.5, .9, -.05), P(8.6, .9, -.05), P(8.6, .9, .05), P(6.5, .9, .05)], [P(6.35, .99, -.06), P(8.75, .97, -.06), P(8.75, .97, .06), P(6.35, .99, .06)]);
  // targeting pod on the starboard cheek of the intake
  { const y = .79, z = .5; arms.loft('plain', [P(5.0, y + .08, z - .04), P(5.9, y + .08, z - .04), P(5.9, y + .08, z + .04), P(5.0, y + .08, z + .04)], [P(4.9, 1.06, z - .05), P(6.0, 1.06, z - .05), P(6.0, 1.06, z + .05), P(4.9, 1.06, z + .05)]); spindle(arms, P, 'tank', y, z, [[4.82, .118], [4.86, .125], [6.2, .125], [6.32, .1], [6.34, .001]], 36); spindle(arms, P, 'dark', y, z, [[4.5, .001], [4.51, .04], [4.55, .085], [4.62, .112], [4.7, .122], [4.82, .118]], 36); arms.ball('glass2', P(4.63, y, z), .126, 1, 1.05, 1); for (const x of [5.05, 5.6, 6.0]) spindle(arms, P, 'dark', y, z, [[x, .126], [x + .012, .126]], 36); for (let i = 0; i < 4; i++) arms.loft('dark', [P(5.1 + i * .1, y - .03, z + .118), P(5.15 + i * .1, y - .03, z + .118), P(5.15 + i * .1, y + .04, z + .118), P(5.1 + i * .1, y + .04, z + .118)], [P(5.1 + i * .1, y - .03, z + .13), P(5.15 + i * .1, y - .03, z + .13), P(5.15 + i * .1, y + .04, z + .124), P(5.1 + i * .1, y + .04, z + .124)]); }
  const cross = (...a) => fins(arms, P, ...a);
  for (const s of [1, -1]) {
    // AIM-120 on the wingtip
    { const z = s * 4.72, y = 1.83, r = .089; spindle(arms, P, 'nosecone', y, z, [[7.2, .001], [7.215, .014], [7.32, .042], [7.5, .072], [7.68, r]], 36); spindle(arms, P, 'amraam', y, z, [[7.68, r], [10.7, r], [10.82, .078], [10.86, .06]], 36); arms.cyl('black', P(10.8, y, z), P(10.862, y, z), .055, .055, 24); for (const x of [8.35, 8.8, 9.7]) spindle(arms, P, 'blue', y, z, [[x, r + .0012], [x + .05, r + .0012]], 36); for (const x of [8.0, 8.6, 10.2]) spindle(arms, P, 'dark', y, z, [[x, r + .001], [x + .008, r + .001]], 36); cross('sidew', 9.05, 9.5, 9.42, 9.5, y, z, r, .16, .006); cross('sidew', 10.35, 10.75, 10.62, 10.78, y, z, r, .22, .007); }
    // AIM-9 on the outer pylon
    { const z = s * 3.92, y = 1.5, r = .064; arms.loft('plain', [P(8.55, y + .1, z - .035), P(10.3, y + .1, z - .035), P(10.3, y + .1, z + .035), P(8.55, y + .1, z + .035)], [P(8.75, 1.79, z - .025), P(10.0, 1.8, z - .025), P(10.0, 1.8, z + .025), P(8.75, 1.79, z + .025)]); spindle(arms, P, 'seeker', y, z, [[7.72, .001], [7.73, .025], [7.77, .042], [7.83, .05]], 30); spindle(arms, P, 'sidew', y, z, [[7.83, .05], [7.9, r], [10.6, r], [10.68, .055]], 32); spindle(arms, P, 'band', y, z, [[8.75, r + .001], [8.79, r + .001]], 32); cross('sidew', 8.08, 8.3, 8.24, 8.32, y, z, r, .16, .005); cross('sidew', 10.15, 10.62, 10.45, 10.64, y, z, r, .22, .006); }
    // GBU-12 on the two inner stations
    for (const zz of [2.95, 1.98]) { const z = s * zz, y = 1.33, r = .137, x = zz > 2.5 ? .35 : 0; arms.loft('plain', [P(7.9 + x, y + r - .01, z - .045), P(9.7 + x * .3, y + r - .01, z - .045), P(9.7 + x * .3, y + r - .01, z + .045), P(7.9 + x, y + r - .01, z + .045)], [P(7.7 + x, 1.8, z - .055), P(9.75 + x * .3, 1.8, z - .055), P(9.75 + x * .3, 1.8, z + .055), P(7.7 + x, 1.8, z + .055)]);
      gbu12(arms, P, 7.5 + x, y, z); }
  }
  const A = arms.done(jet), D = doors.done(jet), U = lids.done(jet), C = can.done(jet), M = crew.done(jet); k.done(jet); 
  jet.traverse(o => { if (o.userData.m === 'glass3') { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } if (o.userData.m === 'hud') o.castShadow = false; });
  const q = { gear: 0, can: 0 }, go = (v, t, r) => v + clamp(t - v, -r, r);
  const fire = afterburner(jet, P, S, [{ x: 13.9, y: 1.825, z: 0, r: .355, len: 5.4, inner: [[13.87, .34], [13.68, .392], [13.45, .422], [13.1, .412], [12.62, .412]] }], low);
  function tick(dt, st, tm) {
    fire.tick(dt, st.posq, tm);
    q.gear = go(q.gear, +st.tren, dt / 1.6); q.can = go(q.can, +st.cabina, dt / 2); const up = 1 - smooth(0, 1, q.gear);
    for (const [g, a, r] of gear) { g.quaternion.setFromAxisAngle(a, r * up); g.scale.setScalar(up > .7 ? lerp(1, .45, (up - .7) / .3) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04; U.visible = !D.visible; A.visible = st.armas;
    C.rotation.z = smooth(0, 1, q.can) * .5; const f = st.mode === 'vuelo'; M.visible = st.piloto;
    if (f && st.move) { jet.rotation.set(Math.sin(tm * .31) * .2, 0, Math.sin(tm * .39 + 1) * .035 + .035); jet.position.y = 6 + Math.sin(tm * .47) * 1.1; }
  }
  return { group: jet, spin: [], edges: creaseLines(jet, 28), tick, busy: st => q.gear % 1 || q.can % 1 || fire.busy(st) };
}
