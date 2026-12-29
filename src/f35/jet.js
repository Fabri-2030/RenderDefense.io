// F-35A. Lines read from a public-domain three-view (50.7 px/m): 15.67 m long, 10.67 m span, 4.38 m high.
// x = metres aft of the radome tip, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, smooth, std, makeKit, creaseLines } from '../comun/kit.js';
import { range, bez, facet, naca, skinMaterial, jetMaterials, foil, wheel, seat, spindle, fins, gbu12 } from '../comun/avion.js';
import { pilot, pilotMats, STAND } from '../comun/piloto.js';
import { afterburner } from '../comun/fuego.js';
import { paint, SHEET } from './pintura.js';

export const S = 10, X0 = 7.6;
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, y * S, z * S);
const V = (...a) => new T.Vector3(...a), GREY = 0x787d7e;
const top = curve([[0, 1.785], [.05, 1.82], [.3, 1.92], [.63, 2.03], [1.03, 2.13], [1.5, 2.24], [1.9, 2.36], [2.3, 2.6], [2.7, 2.79], [3.05, 2.925], [3.4, 3.02], [3.8, 3.08], [4.58, 3.055], [5.36, 2.98], [6.35, 2.9], [8.5, 2.82], [11, 2.75], [12.2, 2.66], [13.35, 2.44]]);
const belly = curve([[0, 1.775], [.05, 1.735], [.3, 1.6], [.63, 1.46], [1.32, 1.27], [2.4, 1.18], [3.79, 1.09], [4.97, 1.0], [5.7, 1.0], [6.3, 1.12], [7, 1.35]]);
const chine = curve([[0, .004], [.05, .04], [.2, .1], [.51, .2], [.9, .31], [1.3, .4], [1.7, .48], [2.3, .6], [2.9, .73], [3.67, .86], [4.46, .97], [8, 1.0]]);
const chineY = curve([[0, 1.78], [1, 1.85], [2, 1.97], [3, 2.08], [4.24, 2.17], [8, 2.17]]);
const sill = curve([[1.9, 2.35], [2.5, 2.38], [3.6, 2.5], [4.6, 2.56], [6, 2.5], [8, 2.44], [11, 2.34], [12.2, 2.14], [13.35, 1.8]]);
const hipB = curve([[3.5, .56], [5, .6], [8, .64], [13.35, .64]]), hip = x => x <= 1.9 ? 0 : x < 3.5 ? .56 * Math.sqrt(1 - (1 - (x - 1.9) / 1.6) ** 2) : hipB(x);
const eo = curve([[4.2, 1.46], [5.44, 1.7], [6.8, 1.79], [10.7, 1.79], [11.6, 1.35], [12.4, .98], [13.35, .64]]), eoY = curve([[4.2, 2.03], [11, 2.03], [12.3, 1.95], [13.35, 1.8]]);
const keel = curve([[4.2, 1.2], [5.4, 1.12], [5.7, 1.09], [6.05, 1.06], [6.6, 1.1], [10.9, 1.11], [11.8, 1.05], [12.4, 1.0], [13.35, 1.16]]);
// canopy and spine: round glass that turns into a flat-topped spine with canted sides
const dome = (x, t, o = 0) => { const s = hip(x) + o, h = sill(x), H = top(x) - h + o, k = smooth(4.7, 6.4, x) * (1 - smooth(12, 13.2, x)), z = s * Math.cos(t) ** lerp(.86, 1, smooth(6, 12, x)), y = H * Math.sin(t) ** lerp(.95, 1, smooth(6, 12, x)), f = facet([[0, s, 0, .02], [.55, s * .6, H * .84, .01], [1, 0, H]], t / (Math.PI / 2)); return [Math.max(0, lerp(z, f[0], k)), h + lerp(y, f[1], k)]; };
// The airframe is made of panels meeting at hard edges: chine, canopy sill, lower corner and nacelle edge.
const fore = (x, t) => { const s = hip(x), h = x <= 1.9 ? top(x) : sill(x), f = smooth(1.2, 2.9, x); return facet([[0, s, h, lerp(.13, .045, f)], [1, chine(x), chineY(x)]], t); };
// lower forebody: canted side, corner, flat belly; with the diverterless bump ahead of the intake
const LC = .6, low = (x, a) => { const w = chine(x), c = chineY(x), b = belly(x), f = smooth(.15, 2.2, x), [z, y] = facet([[0, w, c, lerp(.1, .035, f)], [LC, w * lerp(.74, .64, f), lerp(b, c, lerp(.3, .13, f)), lerp(.12, .03, f)], [1, 0, b]], a / (Math.PI / 2)), g = .17 * Math.exp(-(((x - 4.7) / .62) ** 2) - ((y - 1.68) / .34) ** 2); return [z + g * Math.min(1, z / .3), y]; };
// upper deck from the spine out to the nacelle edge
const deck = (x, t) => {
  const s = hip(x), h = sill(x), e = eo(x), y = eoY(x), d = Math.max(0, e - s), k = smooth(4.65, 7.2, x), r = smooth(11.2, 13.2, x);
  const A = t < .5 ? fore(x, t * 2) : [lerp(chine(x), e, (t - .5) * 2), lerp(chineY(x), y, (t - .5) * 2)], B = facet([[0, s, h, .03], [.5, s + .46 * d, y + lerp(.5, .55, r) * (h - y), .025], [1, e, y]], t); return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
};
// underside, from the nacelle edge to the keel: canted wall, wheel shelf, raised weapon bay (outer bevel, flat door, inner bevel) and the channel
// between both bays. The bays start as a point behind the intake; aft of them the section shrinks to the round engine barrel.
const KT = [0, .22, .36, .44, .72, .8, 1], BAY = [6.9, 10.75], WELL = [8.0, 9.75], [, TW, TA, , , TB] = KT, TM = .58;
const trunk = (x, t, o = 0) => {
  const a = t * Math.PI / 2, r = smooth(11, 12.7, x), w = eo(x) - o, y = eoY(x), b = keel(x) + o, f = smooth(5.6, 7.6, x), q = clamp((x - 5.9) / 1, 0, 1) ** .65, d = .205 * smooth(5.9, 6.7, x) * (1 - smooth(10.8, 11.7, x)), zo = lerp(.8, 1.25, q), zi = lerp(.74, .26, q), v = lerp(.012, .075, q), e = .09 * f;
  const [z1, y1] = facet([[0, w, y, .015], [TW, w * lerp(.9, .97, f), lerp(b + .2 * (y - b), 1.42, f)], [TA, Math.min(zo, w * .8), b + e], [KT[3], Math.min(zo - v, w * .74), b - d], [KT[4], zi + v, b - d], [TB, zi, b], [1, 0, b]], t);
  return [lerp(z1, w * Math.max(0, Math.cos(a)), r), lerp(y1, y - (y - b) * Math.sin(a), r)];
};
const lip = (z, y) => 4.24 + (2.03 - y) * .8 + (1.46 - Math.max(.5, z)) * .8;

export function buildJet(lowQ = false) {
  const mats = {}; jetMaterials(mats, GREY); mats.skin = skinMaterial(paint(lowQ), GREY, { x0: X0, ...SHEET, wing: 2.3, soot: 14, smooth: 1 });
  Object.assign(mats, pilotMats(), { edge: std(0x6a6f71, .5, .1), mark: std(0xa9adab, .55), amraam: std(0xd0d3d2, .4, .05), nosecone: std(0xe6e4de, .35), blue: std(0x2b5f9c, .5), bay: std(0xdfe2e0, .55), strip: std(0xc9c79a, .5), duct: std(0x26292b, .8), eots: std(0x1c1420, .04, .85), nozzle: std(0x34373d, .42, .75), nozzle2: std(0x55514c, .45, .8) });
  mats.glass3 = new T.MeshPhysicalMaterial({ color: 0x4a3a1c, roughness: .02, metalness: .55, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .02, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [220, 380] });
  const Kit = makeKit(P, S, mats, 17), jet = new T.Group(), k = new Kit('celula'), at = (x, [z, y], s) => P(x, y, z * s), n = lowQ ? 80 : 150, closed = new Kit('bodegaCerrada'), lids = new Kit('tapas'), arms = new Kit('armamento'), bays = [];
  const rear = t => 3.92 + .74 * Math.sin(t) ** 1.15;
  for (const s of [1, -1]) {
    // ---- forebody, deck, nacelle with the weapon bay cut out
    const xs = [0, .008, .02, .05, .1, ...range(.17, 1.88, 34), ...range(0, 1, 26).map(u => 1.9 + 1.6 * u ** 1.7), ...range(3.55, 4.55, 20), 4.65].concat(2.95).sort((a, b) => a - b), NW = [2.95, 4.55], ia0 = 32, as = [...range(0, LC, 20), ...range(LC, .8, 13).slice(1), ...range(.8, 1, 9).slice(1)].map(v => v * Math.PI / 2);
    k.skin('skin', xs.map(x => range(0, 1, 30).map(t => at(x, fore(x, t), s))), V(0, 1, s * .4));
    { const X = [...xs, ...range(4.7, 7, 40)], L = (kit, A, B) => kit.skin('skin', A.map(x => B.map(a => at(x, low(x, a), s))), V(0, -.4, s)), side = as.slice(0, ia0 + 1), mid = as.slice(ia0); L(k, X, side); L(k, X.filter(x => x <= NW[0]), mid); L(k, X.filter(x => x >= NW[1]), mid); L(lids, X.filter(x => x >= NW[0] && x <= NW[1]), mid);
      // nose wheel well
      const W = X.filter(x => x >= NW[0] && x <= NW[1]), e = x => at(x, low(x, as[ia0]), s), R = 1.56, u = x => { const p = e(x); p.y = R * S; return p; }; k.grid('bay', W.map(x => [e(x), u(x), P(x, R, 0)])); for (const x of NW) k.grid('bay', [mid.map(a => at(x, low(x, a), s)), mid.map(a => { const p = at(x, low(x, a), s); p.y = R * S; return p; })]); for (const x of [3.3, 3.7, 4.05]) k.cyl('steel', u(x).setY(R * S - .3), P(x, R - .03, 0), .016, .016, 8); }
    k.skin('skin', range(0, 1, n).map(u => range(0, Math.PI / 2, 24).map(t => { const x = lerp(rear(t), 13.35, u); return at(x, dome(x, t), s); })), V(0, 1, s * .6));
    k.skin('skin', range(4.65, 13.35, n).map(x => range(0, .5, 18).map(t => at(x, deck(x, t), s))), V(0, 1, s * .3));
    const d0 = t => lerp(4.65, 4.24, (t - .5) * 2); k.skin('skin', range(0, 1, n).map(u => range(.5, 1, 18).map(t => { const x = lerp(d0(t), 13.35, u); return at(x, deck(x, t), s); })), V(0, 1, s * .3));
    const ts = KT.slice(1).flatMap((b, i) => [[KT[0], TW, 10], [TW, TA, 8], [TA, KT[3], 4], [KT[3], KT[4], 16], [KT[4], TB, 4], [TB, 1, 8]].slice(i, i + 1).flatMap(([p, q, m]) => range(p, q, m).slice(i ? 1 : 0))), iw = 10, ia = 18, ib = 42, iz = 50, x0 = ts.map(t => { const [z, y] = trunk(4.7, t); return lip(z, y); });
    const N = (us, a, b, kit = k) => kit.skin('skin', us.map(f => ts.slice(a, b + 1).map((t, i) => { const x = f(i + a); return at(x, trunk(x, t), s); })), V(0, -.6, s * .8)), run = (a, b, m) => range(a, b, m).map(x => () => x);
    N(range(0, 1, 44).map(u => i => lerp(x0[i], BAY[0], u)), 0, iz); N(run(...BAY, 50), 0, iw); N(run(BAY[0], WELL[0], 14), iw, ia); N(run(WELL[1], BAY[1], 14), iw, ia); N(run(...WELL, 20), iw, ia, lids); N(run(...BAY, 50), ib, iz); N(run(BAY[1], 13.35, 60), 0, iz);
    N(run(...BAY, 50), ia, ib, closed);
    // main wheel well: roof, ends and outer wall (the weapon bay wall closes the inner side)
    { const e = (x, t) => at(x, trunk(x, t), s), up = p => p.clone().setY(17.2), X = range(...WELL, 12), T2 = ts.slice(iw, ia + 1); k.grid('bay', X.map(x => [e(x, TW), up(e(x, TW)), up(e(x, TA)), e(x, TA)])); for (const x of WELL) k.grid('bay', [T2.map(t => e(x, t)), T2.map(t => up(e(x, t)))]); for (const x of [8.35, 8.75, 9.5]) k.cyl('steel', up(e(x, TW)).setY(16.8), up(e(x, TA)).setY(16.8), .018, .018, 8); }
    // ---- intake: sharp swept lips, throat narrowing to the engine
    const D = range(.5, 1, 14), ring = (dx, o) => [...D.map(t => { const x = d0(t) + dx, [z, y] = deck(x, t); return [x, z - o * (t > .95 ? 1 : .2), y - o]; }), ...ts.slice(1).map((t, i) => { const x = x0[i + 1] + dx, [z, y] = trunk(x, t, o); return [x, z, Math.min(y, 2.03 - o)]; })].map(([x, z, y]) => P(x, y, s * z));
    k.grid('edge', [ring(0, 0), ring(-.012, .006), ring(-.008, .018), ring(.03, .03), ring(.2, .045)]);
    k.grid('duct', range(0, 1, 18).map(u => ring(.2, .045).map((p, i, A) => { const a = lerp(.9, -4.0, i / (A.length - 1)), q = smooth(.1, 1, u), c = P(lerp(5, 6.85, u), 1.62 + .4 * Math.sin(a), s * (1.05 + .4 * Math.cos(a))); return V(lerp(p.x, P(6.85, 0).x, u), lerp(p.y, c.y, q), lerp(p.z, c.z, q)); })));
    k.poly('black', [P(6.84, 2.0, s * .4), ...ts.map(t => { const [z, y] = trunk(6.84, t, .03); return P(6.84, Math.min(y, 2.0), s * z); }).filter(p => Math.abs(p.z) > 4), P(6.84, 1.0, s * .4)]);
    // warning triangle on the outer face of the intake
    { const on = (x, y) => { let a = 0, b = TW; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; trunk(x, m)[1] > y ? a = m : b = m; } return P(x, y, s * (trunk(x, a)[0] + .004)); }, A = [[4.55, 1.93], [4.98, 1.42], [5.6, 1.72]], c = [5.03, 1.7], I = A.map(([x, y]) => [lerp(x, c[0], .2), lerp(y, c[1], .2)]); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; k.skin('mark', range(0, 1, 12).map(u => [0, .5, 1].map(v => on(...mix(mix(A[i], A[j], u), mix(I[i], I[j], u), v)))), V(0, 0, s)); } }
    // ---- tail booms beside the engine
    { const z1 = curve([[10.2, 1.77], [10.7, 1.797], [12.4, 1.71], [14.35, 1.56]]), z0 = curve([[10.2, .85], [14.35, .84]]), yo = curve([[10.2, 1.46], [10.7, 1.41], [11.6, 1.52], [12.6, 1.72], [14.35, 1.94]]), yt = curve([[10.2, 2.1], [10.6, 2.12], [12.5, 2.1], [14.35, 2.0]]), yb = curve([[10.2, 1.26], [10.7, 1.26], [11.5, 1.36], [12.5, 1.58], [13.5, 1.77], [14.35, 1.91]]), C = 1.97;
      const row = (x, y, a, b, o) => { const q = [[z0(x), C], [z0(x) + a, y], [z1(x) - b, y], ...(o ? [[z1(x) - .05, o]] : []), [z1(x), C]]; return q.slice(1).flatMap((p, i) => range(0, 1, 5).slice(i ? 1 : 0).map(u => P(x, lerp(q[i][1], p[1], u), s * lerp(q[i][0], p[0], u)))); }, X = range(10.2, 14.35, 56), up = X.map(x => row(x, yt(x), .1, .18)), dn = X.map(x => row(x, yb(x), .12, .42, yo(x))); k.skin('skin', up, V(0, 1, 0)); k.skin('skin', dn, V(0, -1, 0)); k.poly('edge', [...up[up.length - 1], ...dn[dn.length - 1].slice().reverse()]); }
    // ---- wing, stabilator, canted fin
    foil(k, P, s, [[7.05, 12.42, 2.03, 1.68, .034], [7.7, 12.33, 2.03, 2.05, .036], [8.0, 12.26, 2.03, 2.39, .038], [9.94, 11.6, 2.035, 5.29, .036], [10.02, 11.58, 2.035, 5.34, .02]]);
    foil(k, P, s, [[12.5, 15.62, 1.95, .98, .036], [13.14, 15.34, 1.95, 2.15, .036], [14.05, 14.98, 1.95, 3.59, .034], [14.12, 14.95, 1.95, 3.63, .02]]);
    const F = (u, v, o = 0) => { const le = lerp(11.42, 13.53, v), te = lerp(13.92, 14.9, v), q = naca(u) * lerp(.05, .036, v) * (te - le) + .002; return P(lerp(le, te, u), lerp(2.0, 4.38, v) - .332 * (q * Math.sign(o || 1) + (o ? o * .004 : 0)) , s * (lerp(1.4, 2.22, v) + .943 * (q * Math.sign(o || 1) + (o ? o * .004 : 0)))); };
    const us = range(0, 1, 28).map(i => (1 - Math.cos(i * Math.PI)) / 2), Fm = (u, v, o) => F(u, v, o);
    for (const o of [1, -1]) {
      const side = (u, v) => { const p = Fm(u, v, o); return p; }; k.skin('skin', range(0, 1, 34).map(v => us.map(u => side(u, v))), V(0, -.33 * o, .94 * s * o));
      const line = (m, a, b, w) => k.grid(m, range(0, 1, 16).map(i => [-1, 1].map(e => Fm(lerp(a[0], b[0], i) + e * w, lerp(a[1], b[1], i), o * 1.6)))); line('dark', [.7, .1], [.7, .985], .0035); line('dark', [.7, .1], [1, .1], .002); line('strip', [.38, .42], [.38, .68], .02);
    }
    k.tris('edge', us.slice(0, -1).flatMap((u, i) => { const v = us[i + 1]; return [F(u, 1, 1), F(v, 1, 1), F(u, 1, -1), F(v, 1, 1), F(v, 1, -1), F(u, 1, -1)]; }));
    k.grid('skin', range(11.2, 14, 26).map(x => range(0, 6.28319, 20).map(a => { const u = (x - 11.2) / 2.8, r = .15 * Math.sin(Math.PI * u) ** .95 + .001; return P(x, 2.08 + r * .85 * Math.sin(a), s * (1.42 + r * Math.cos(a))); })));
    // hinge fairings, lights, formation strips, distributed cameras
    k.grid('skin', range(8.55, 10.4, 30).map(x => range(0, Math.PI, 16).map(a => { const u = (x - 8.55) / 1.85, r = .14 * Math.sin(Math.PI * u ** .55) + .001; return P(x, 2.18 + r * .75 * Math.sin(a), s * (1.42 + r * Math.cos(a))); })));
    k.ball(s > 0 ? 'lampG' : 'lampR', P(10.75, 2.035, s * 5.33), .035, .6, 3, .5); k.ball(s > 0 ? 'lampG' : 'lampR', P(4.75, 1.62, s * 1.46), .03, 1, 2, .4);
    { const q = (x, z) => P(x, 2.075 + .045, s * z); k.quad('strip', q(9.45, 3.15), q(9.55, 3.15), q(9.95, 3.85), q(9.85, 3.85)); }
    { const x = 1.55, p = low(x, .35), q = low(x + .16, .35), g = low(x, .62), h = low(x + .16, .62), o = .014, f = ([z, y], X) => P(X, y, s * (z + o)); k.quad('eots', f(p, x), f(q, x + .16), f(h, x + .16), f(g, x)); }
    // ---- weapon bay: walls, frames, bombs and missiles
    const zz = [.26, 1.25], bx = (x, y, z) => P(x, y, s * z), H = 1.72, cs = ts.slice(ia, ib + 1);
    k.quad('bay', bx(BAY[0], H, zz[0]), bx(BAY[1], H, zz[0]), bx(BAY[1], H, zz[1]), bx(BAY[0], H, zz[1])); for (const t of [TA, TB]) k.grid('bay', run(...BAY, 30).map(f => { const x = f(), [z, y] = trunk(x, t); return [bx(x, y + .002, z), bx(x, H, z)]; })); for (const x of BAY) k.grid('bay', [cs.map(t => at(x, trunk(x, t), s)), cs.map(t => at(x, [trunk(x, t)[0], H], s))]);
    for (let i = 1; i < 9; i++) { const x = lerp(...BAY, i / 9); k.loft('bay', [bx(x - .02, H, .27), bx(x + .02, H, .27), bx(x + .02, H, 1.27), bx(x - .02, H, 1.27)], [bx(x - .02, H - .06, .27), bx(x + .02, H - .06, .27), bx(x + .02, H - .06, 1.27), bx(x - .02, H - .06, 1.27)]); }
    for (const [z, y, r, m] of [[.31, 1.66, .02, 'steel'], [.38, 1.67, .014, 'dark'], [1.2, 1.62, .022, 'steel'], [1.15, 1.66, .012, 'brass']]) k.cyl(m, bx(7, y, z), bx(10.65, y, z), r, r, 8);
    arms.loft('plain', [bx(7.9, 1.42, .83), bx(9.6, 1.42, .83), bx(9.6, 1.42, .97), bx(7.9, 1.42, .97)], [bx(7.8, 1.7, .85), bx(9.7, 1.7, .85), bx(9.7, 1.7, .95), bx(7.8, 1.7, .95)]); gbu12(arms, P, 7.25, 1.3, s * .9);
    { const y = 1.14, z = s * .5, r = .089; spindle(arms, P, 'nosecone', y, z, [[7.0, .001], [7.015, .014], [7.12, .042], [7.3, .072], [7.48, r]], 32); spindle(arms, P, 'amraam', y, z, [[7.48, r], [10.5, r], [10.62, .078], [10.66, .06]], 32); for (const x of [8.15, 8.6, 9.5]) spindle(arms, P, 'blue', y, z, [[x, r + .0012], [x + .05, r + .0012]], 32); fins(arms, P, 'sidew', 8.85, 9.3, 9.22, 9.3, y, z, r, .12, .006); fins(arms, P, 'sidew', 10.15, 10.55, 10.42, 10.58, y, z, r, .13, .007); arms.loft('plain', [bx(8, y + .08, .44), bx(10, y + .08, .44), bx(10, y + .08, .5), bx(8, y + .08, .5)], [bx(8, 1.7, .36), bx(10, 1.7, .36), bx(10, 1.7, .44), bx(8, 1.7, .44)]); }
    for (const [ta, tb, h, a] of [[TA, TM, TA, 1.5], [TM, TB, TB, -1.6]]) { const [hz, hy] = trunk(8, h), dk = new Kit('compuerta', P(8, hy, s * hz)), saw = (x, i) => x, rows = (o, m) => dk.skin(m, range(BAY[0] + .02, BAY[1] - .02, 30).map(x => ts.filter(t => t >= Math.min(ta, tb) - 1e-6 && t <= Math.max(ta, tb) + 1e-6).map(t => { const [z, y] = trunk(x, t); return P(x, y + o, s * z); })), V(0, o ? 1 : -1, 0)); rows(0, 'plain'); rows(.035, 'bay'); for (const t of [ta, tb]) dk.grid('bay', range(BAY[0] + .02, BAY[1] - .02, 20).map(x => { const [z, y] = trunk(x, t); return [P(x, y, s * z), P(x, y + .035, s * z)]; })); for (let i = 1; i < 6; i++) { const x = lerp(...BAY, i / 6), [z0, y0] = trunk(x, ta), [z1, y1] = trunk(x, tb); dk.loft('bay', [P(x - .03, y0 + .03, s * z0), P(x + .03, y0 + .03, s * z0), P(x + .03, y1 + .03, s * z1), P(x - .03, y1 + .03, s * z1)], [P(x - .02, y0 + .06, s * z0), P(x + .02, y0 + .06, s * z0), P(x + .02, y1 + .06, s * z1), P(x - .02, y1 + .06, s * z1)]); } bays.push([dk.done(jet), a * s]); }
  }
  k.skin('skin', range(10.95, 13, 40).map(x => { const w = .19 * Math.min(1, (x - 10.95) / .4 + .02, (13 - x) / .55 + .02), y = trunk(x, 1)[1], q = [[-w, y + .05], [-w * .55, y - .1 * w / .19], [w * .55, y - .1 * w / .19], [w, y + .05]]; return q.slice(1).flatMap((p, i) => range(0, 1, 5).slice(i ? 1 : 0).map(u => P(x, lerp(q[i][1], p[1], u), lerp(q[i][0], p[0], u)))); }), V(0, -1, 0));
  // gun blister over the port intake, faceted targeting window, tail hook fairing
  k.grid('skin', range(5.3, 7.9, 40).map(x => range(0, Math.PI, 18).map(a => { const u = (x - 5.3) / 2.6, r = Math.sin(Math.PI * u ** .8) ** .7 + .001; return P(x, 2.17 + .15 * r * Math.sin(a), -(1.22 + .17 * r * Math.cos(a))); }))); k.ball('black', P(5.52, 2.25, -1.22), .035, .8, 2.2, 1);
  { const f = (x, y, z) => P(x, y, z), a = [[1.2, 1.31, .1], [1.72, 1.27, .17]], b = [[1.34, 1.1, .05], [1.66, 1.08, .09]]; for (const s of [1, -1]) k.quad('eots', f(1.2, 1.33, s * .11), f(1.76, 1.27, s * .2), f(1.68, 1.09, s * .1), f(1.36, 1.1, s * .06)); k.quad('eots', f(1.2, 1.33, -.11), f(1.2, 1.33, .11), f(1.36, 1.1, .06), f(1.36, 1.1, -.06)); k.quad('eots', f(1.36, 1.1, -.06), f(1.36, 1.1, .06), f(1.68, 1.09, .1), f(1.68, 1.09, -.1)); k.quad('edge', f(1.68, 1.09, -.1), f(1.68, 1.09, .1), f(1.95, 1.23, .2), f(1.95, 1.23, -.2)); for (const s of [1, -1]) k.quad('edge', f(1.76, 1.27, s * .2), f(1.95, 1.23, s * .2), f(1.68, 1.09, s * .1), f(1.7, 1.12, s * .12)); }
  k.quad('eots', P(1.62, top(1.62) + .004, -.05), P(1.62, top(1.62) + .004, .05), P(1.78, top(1.78) + .004, .06), P(1.78, top(1.78) + .004, -.06));
  // ---- engine nozzle: fifteen petals with saw-tooth edges
  { const Y = 1.8, saw = u => 1 - Math.abs(((u * 15) % 1) - .5) * 2, U = range(0, 1, 240), ring = (r, x, tooth = 0, d = .015) => U.map(u => { const a = u * 6.28319, w = saw(u), q = r * (1 - d * smooth(.12, .02, w)); return P(x + tooth * w, Y + q * Math.sin(a), q * Math.cos(a)); });
    k.grid('nozzle2', [ring(.645, 13.3), ring(.65, 13.36, .1, 0)]); k.grid('nozzle', [ring(.632, 13.34), ring(.62, 13.45), ring(.56, 13.62), ring(.48, 13.8), ring(.4, 13.95, .13)]); k.grid('nozzle', [ring(.4, 13.95, .13), ring(.385, 13.945, .13), ring(.42, 13.75), ring(.5, 13.5), ring(.52, 13.2), ring(.5, 12.4)]);
    k.cyl('black', P(12.4, Y), P(12.42, Y), .5, .5, 48); spindle(k, P, 'burnt', Y, 0, [[12.42, .2], [12.7, .16], [12.95, .001]], 30); for (const r of [.24, .37]) k.grid('burnt', [[r, 12.8], [r + .015, 12.84], [r, 12.88], [r, 12.8]].map(([q, x]) => range(0, 6.28319, 48).map(a => P(x, Y + q * Math.sin(a), q * Math.cos(a))))); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.cyl('burnt', P(12.84, Y + .15 * Math.sin(a), .15 * Math.cos(a)), P(12.84, Y + .48 * Math.sin(a), .48 * Math.cos(a)), .009, .009, 6); } }

  // ---- cockpit: tub, one wide display, side stick and throttle
  const fl = 1.78, sx = 3.62;
  for (const s of [1, -1]) {
    k.grid('dark', range(2.0, 4.6, 40).map(x => [P(x, sill(x), s * hip(x)), P(x, sill(x) - .005, s * Math.max(0, hip(x) - .05)), P(x, sill(x) - .08, s * Math.max(0, hip(x) - .06)), P(x, fl, s * Math.max(0, hip(x) - .09)), P(x, fl, 0)]));
    k.loft('seat', [P(3.2, 2.0, s * .25), P(4.2, 2.0, s * .25), P(4.2, 2.0, s * .47), P(3.2, 2.0, s * .47)], [P(3.2, 2.23, s * .26), P(4.2, 2.29, s * .26), P(4.2, 2.29, s * .46), P(3.2, 2.23, s * .46)]); for (let i = 0; i < 5; i++) k.quad('black', P(3.55 + i * .13, 2.258 + i * .008, s * .29), P(3.65 + i * .13, 2.264 + i * .008, s * .29), P(3.65 + i * .13, 2.264 + i * .008, s * .43), P(3.55 + i * .13, 2.258 + i * .008, s * .43));
    k.cyl('dark', P(3.3, 2.2, s * .33), P(3.27, 2.36, s * .32), .022, .028, 14); k.ball('dark', P(3.27, 2.37, s * .32), .032);
  }
  k.grid('dark', range(0, 1, 12).map(u => range(-1, 1, 20).map(v => P(lerp(2.15, 2.98, u), lerp(2.4, 2.6, u ** .7) - v * v * .14 * lerp(.3, 1, u), v * lerp(.16, .42, u))))); k.loft('dark', [P(2.93, 2.0, -.42), P(2.98, 2.0, -.42), P(2.98, 2.0, .42), P(2.93, 2.0, .42)], [P(2.9, 2.5, -.4), P(2.96, 2.5, -.4), P(2.96, 2.5, .4), P(2.9, 2.5, .4)]);
  k.quad('black', P(2.995, 2.22, -.31), P(2.995, 2.22, .31), P(2.97, 2.49, .31), P(2.97, 2.49, -.31)); for (const s of [1, -1]) k.quad('screen', P(3.0, 2.24, s * .01), P(3.0, 2.24, s * .295), P(2.977, 2.47, s * .295), P(2.977, 2.47, s * .01));
  seat(k, P, sx, fl); k.loft('dark', [P(4.05, 2.0, -.42), P(4.9, 2.1, -.3), P(4.9, 2.1, .3), P(4.05, 2.0, .42)], [P(4.2, 2.62, -.34), P(4.66, 2.8, -.2), P(4.66, 2.8, .2), P(4.2, 2.62, .34)]);
  const crew = new Kit('tripulacion'); pilot(crew, (f, u, r) => P(sx + .1 - f * .9, fl + .23 + u * .9, r * .9));
  // the same pilot standing by the nose
  const foot = new Kit('pilotoEnTierra'), yw = .5, cx = 2.6, cz = -2.7; pilot(foot, (f, u, r) => { const a = -Math.PI / 2 + yw; return P(cx - (f * Math.cos(a) - r * Math.sin(a)), u + .005, cz + f * Math.sin(a) + r * Math.cos(a)); }, STAND);

  // ---- canopy: one piece with an inner bow, hinged at the front
  const ta = range(0, Math.PI, 60), half = (x, t, o = 0) => { const q = Math.min(t, Math.PI - t), [z, y] = dome(x, q, o); return P(x, y, t <= Math.PI / 2 ? z : -z); }, can = new Kit('cabina', P(2.0, 2.33)), rt = t => rear(Math.min(t, Math.PI - t));
  can.grid('glass3', range(0, 1, 70).map(u => ta.map(t => half(1.903 + (rt(t) - 1.903) * u ** 1.5, t, .002)))); const bow = (f, w0, w1, h = .008, m = 'dark') => can.grid(m, [[w0, -.022], [w0, h], [w1, h], [w1, -.022], [w0, -.022]].map(([d, o]) => ta.map(t => half(f(t) + d, t, o)))); bow(t => 2.98 - .1 * Math.sin(t), -.03, .03, -.002); bow(rt, -.07, .004, .008, 'edge');
  for (const s of [1, -1]) can.grid('edge', [...range(0, 1, 30).map(u => 1.91 + 1.6 * u ** 1.7), ...range(3.55, 3.95, 12)].map(x => [[0, .008], [.03, .008], [.06, .008], [.06, -.012]].map(([d, o]) => { const p = half(x, Math.min(1.5, d / Math.max(.05, top(x) - sill(x)) * 1.1), o); p.z = Math.abs(p.z) * s; return p; })));

  // ---- landing gear
  const doors = new Kit('compuertas'), gear = [], plate = (m, a, b, c, d, w = .02) => { const o = V(0, 0, w * S); doors.loft(m, [a, b, b.clone().add(o), a.clone().add(o)], [d, c, c.clone().add(o), d.clone().add(o)]); };
  { const g = new Kit('trenNariz', P(4.2, 1.2)); wheel(g, P, 4.33, .29, 0, .29, .2); for (const s of [1, -1]) { g.cyl('leg', P(4.3, .62, s * .02), P(4.33, .3, s * .14), .034, .028, 16); g.cyl('leg', P(4.33, .29, s * .15), P(4.33, .29, s * .09), .045, .045, 16); g.cyl('leg', P(4.24, .95, s * .04), P(3.6, 1.5, s * .16), .024, .024, 12); }
    g.cyl('leg', P(4.16, 1.55), P(4.28, .72), .07, .064, 24); g.cyl('steel', P(4.28, .74), P(4.31, .56), .044, .044, 18); g.cyl('leg', P(4.29, .66), P(4.31, .54), .07, .07, 20); g.cyl('leg', P(4.35, .7), P(4.44, .6), .016, .016, 8); g.cyl('leg', P(4.44, .6), P(4.36, .5), .016, .016, 8); g.cyl('rubber', P(4.16, 1.2, .07), P(4.27, .6, .08), .009, .009, 6);
    for (const s of [1, -1]) { g.cyl('dark', P(4.2, .86, s * .11), P(4.13, .86, s * .11), .055, .06, 18); g.cyl('lampW', P(4.13, .86, s * .11), P(4.125, .86, s * .11), .05, .05, 18); } gear.push([g.done(jet), V(0, 0, 1), 1.6]);
    const lo = x => low(x, .8 * Math.PI / 2); for (const s of [1, -1]) plate('plain', P(3.0, lo(3)[1] - .34, s * (lo(3)[0] + .1)), P(4.5, lo(4.5)[1] - .3, s * (lo(4.5)[0] + .1)), P(4.55, lo(4.55)[1], s * lo(4.55)[0]), P(2.95, lo(2.95)[1], s * lo(2.95)[0])); }
  const at2 = (x, [z, y], s) => P(x, y, z * s);
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(9.15, 1.35, s * 1.5)), w = 2.08; wheel(g, P, 9.45, .42, s * w, .42, .3); g.cyl('leg', P(9.06, 1.71, s * 1.46), P(9.1, 1.4, s * 1.48), .09, .09, 26); g.cyl('leg', P(9.1, 1.4, s * 1.48), P(9.28, .82, s * 1.7), .09, .08, 26); g.cyl('steel', P(9.28, .84, s * 1.7), P(9.36, .6, s * 1.79), .056, .056, 20); g.cyl('leg', P(9.34, .66, s * 1.77), P(9.45, .42, s * 1.86), .085, .08, 20); g.cyl('leg', P(9.45, .42, s * 1.84), P(9.45, .42, s * 1.96), .1, .1, 22);
    g.cyl('leg', P(9.28, .84, s * 1.7), P(8.35, 1.66, s * 1.5), .038, .042, 14); g.cyl('leg', P(9.24, .95, s * 1.65), P(9.5, 1.66, s * 1.36), .034, .034, 14); g.cyl('leg', P(9.38, .84, s * 1.72), P(9.52, .7, s * 1.8), .02, .02, 8); g.cyl('leg', P(9.52, .7, s * 1.8), P(9.46, .52, s * 1.86), .02, .02, 8); for (const d of [.07, -.07]) g.cyl('rubber', P(9.12 + d, 1.3, s * 1.55), P(9.36 + d, .55, s * 1.84), .01, .01, 6); gear.push([g.done(jet), V(0, 0, 1), 1.5]);
    const [A, B] = WELL, h = (x, t) => at2(x, trunk(x, t), s); plate('plain', P(A + .05, .98, s * 2.2), P(B - .05, .98, s * 2.2), h(B, TW), h(A, TW)); plate('plain', P(A + .05, .62, s * 1.3), P(B - .05, .62, s * 1.3), h(B, TA), h(A, TA));
  }
  const D = doors.done(jet), C = can.done(jet), M = crew.done(jet), G = foot.done(jet), Q = closed.done(jet), W = arms.done(jet), U = lids.done(jet); k.done(jet);
  jet.traverse(o => { if (o.userData.m === 'glass3') { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } });
  const q = { gear: 0, can: 0, bay: 0 }, go = (v, t, r) => v + clamp(t - v, -r, r);
  const fire = afterburner(jet, P, S, [{ x: 13.99, y: 1.8, z: 0, r: .385, len: 5.6, inner: [[13.93, .38], [13.75, .41], [13.5, .49], [13.2, .51], [12.62, .49]] }], lowQ);
  function tick(dt, st, tm) {
    fire.tick(dt, st.posq, tm);
    q.gear = go(q.gear, +st.tren, dt / 1.6); q.can = go(q.can, +st.cabina, dt / 2); q.bay = go(q.bay, +st.bodegas, dt / 1.8); const up = 1 - smooth(0, 1, q.gear), b = smooth(0, 1, q.bay);
    for (const [g, a, r] of gear) { g.quaternion.setFromAxisAngle(a, r * up); g.scale.setScalar(up > .7 ? lerp(1, .45, (up - .7) / .3) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04; U.visible = !D.visible; Q.visible = q.bay < .01; W.visible = !Q.visible; for (const [d, a] of bays) { d.visible = !Q.visible; d.rotation.x = a * b; }
    C.rotation.z = -smooth(0, 1, q.can) * .62; const f = st.mode === 'vuelo'; M.visible = st.piloto; G.visible = st.piloto && !f;
    if (f && st.move) { jet.rotation.set(Math.sin(tm * .31) * .2, 0, Math.sin(tm * .39 + 1) * .035 + .035); jet.position.y = 6 + Math.sin(tm * .47) * 1.1; }
  }
  return { group: jet, spin: [], edges: creaseLines(jet, 28), tick, busy: st => q.gear % 1 || q.can % 1 || q.bay % 1 || fire.busy(st) };
}
