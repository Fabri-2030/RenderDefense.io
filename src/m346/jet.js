// M-346 / T-346A, measured in metres from the three-view drawing (its scale bar gives 25.93 px per metre).
// x = distance aft of the nose, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, interp, smooth, patched, std, makeKit, creaseLines } from '../comun/kit.js';
import { paint } from './pintura.js';

export const S = 10;
export const P = (x, y, z = 0) => new T.Vector3((5.6 - x) * S, y * S, z * S);
const V = (...a) => new T.Vector3(...a);

// ---- lines read from the drawing
const top = curve([[0, 1.35], [.12, 1.43], [.4, 1.55], [1, 1.75], [1.735, 1.94], [2.12, 2.21], [2.58, 2.49], [3.2, 2.72], [3.89, 2.89], [4.43, 2.945], [5.28, 2.83], [5.74, 2.69], [6.32, 2.58], [7.32, 2.47], [8.17, 2.405], [9.9, 2.305], [11.52, 2.2]]);
const belly = curve([[0, 1.35], [.12, 1.28], [.4, 1.21], [1, 1.133], [1.93, 1.07], [3.66, 1.04], [5.2, 1.04], [6.3, 1.12], [8, 1.35], [9.7, 1.58], [10.9, 1.85], [11.52, 2.08]]);
const side = curve([[0, .004], [.12, .085], [.4, .19], [.9, .325], [1.735, .447], [2.5, .52], [3.354, .575], [8, .575], [9.6, .56], [10, .49], [10.755, .25], [11.52, .03]]);
const midY = curve([[0, 1.35], [1, 1.43], [2.5, 1.5], [5, 1.55], [8, 1.75], [9.9, 1.93], [11.52, 2.13]]);
const sill = curve([[1.72, 1.935], [2.2, 1.9], [2.85, 1.94], [3.9, 2.21], [4.93, 2.48], [5.35, 2.56], [6.32, 2.42], [7.32, 2.32], [8.17, 2.27], [9.9, 2.19], [11.52, 2.17]]);
const hipT = curve([[2.57, .45], [5, .45], [6, .41], [7, .36], [8, .31], [9.9, .22], [10.7, .13], [11.52, .02]]);
const hip = x => x <= 1.72 ? 0 : x < 2.57 ? .45 * Math.sqrt(1 - (1 - (x - 1.72) / .85) ** 2) : hipT(x);
const edge = curve([[3.3, .572], [3.66, .72], [4.05, .887], [4.43, 1.056], [4.82, 1.195], [5.25, 1.3], [5.6, 1.31], [7.6, 1.26], [8.3, 1.18], [8.62, 1.03], [9.77, .72], [10.05, .5], [10.755, .27], [11.52, .035]]);
const edgeY = curve([[3.3, 1.96], [5, 1.955], [8.4, 1.945], [10, 1.95], [11.52, 2.13]]);
const nacW = curve([[4.6, 1.13], [5.4, 1.18], [8, 1.17], [8.6, 1], [9.72, .74]]);
const nacB = curve([[4.7, 1.23], [5.15, 1.2], [5.6, 1.08], [6.2, .99], [7.2, .964], [8.29, 1.04], [9.33, 1.15], [9.72, 1.19]]);

const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(i => a[i] * u ** 3 + 3 * b[i] * u * u * t + 3 * c[i] * u * t * t + d[i] * t ** 3); };
// outer dome (canopy, then spine): t = 0 at the sill, PI/2 on the centreline
const dome = (x, t, o = 0) => { const s = hip(x) + o, h = sill(x), H = top(x) - h + o; return [Math.max(0, s * Math.cos(t) ** .82), h + H * Math.sin(t) ** (x > 5.3 ? 1 : .94)]; };
// body side from sill to belly
function body(x, t) {
  const s = hip(x), h = x <= 1.72 ? top(x) : sill(x), w = side(x), m = midY(x), c = smooth(1.6, 2.4, x), b = belly(x);
  if (t < .5) return bez([s, h], [s + .55 * (w - s), h - c * .25 * (h - m)], [w, m + .55 * (h - m)], [w, m], t * 2);
  const a = (t - .5) * Math.PI, e = lerp(1, .8, smooth(.8, 3, x)); return [w * Math.cos(a) ** e, m - (m - b) * Math.sin(a) ** e];
}
// blended shoulder from the sill out to the strake edge
const skirt = (x, t) => { const s = hip(x), h = sill(x), w = edge(x), y = edgeY(x), k = smooth(3.3, 3.9, x); return bez([s, h], [lerp(s + .55 * (w - s), s + .05 * (w - s), k), h - .36 * (h - y)], [lerp(w, lerp(s, w, .42), k), lerp(y + .3 * (h - y), y + .2 * (h - y), k)], [w, y + .012], t); };
const pod = (x, t, o = 0) => { const a = t * Math.PI / 2, e = .62, zi = .5, w = nacW(x) - o, b = nacB(x) + o; return [zi + (w - zi) * Math.cos(a) ** e, 1.935 - (1.935 - b) * Math.sin(a) ** e]; };
const lipX = y => 4.74 + (1.935 - y) * .64;

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const af = u => 5 * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4);

export function buildJet(low = false) {
  const tex = paint(low), mats = {}, U = { tL: { value: tex.port }, tR: { value: tex.starboard }, tT: { value: tex.top }, tB: { value: tex.under } };
  const SKIN = `
 vec3 vn3=normalize(vN);vec2 a=vec2(5.6-vP.x*.1,vP.y*.1);float zz=vP.z*.1;vec4 d;
 if(abs(zz)>1.36&&abs(vn3.y)<.6)d=vec4(0.);else if(abs(vn3.y)>.72||abs(zz)>1.36)d=vn3.y>0.?texture2D(tT,vec2(a.x/11.7,1.-(zz+5.1)/10.2)):texture2D(tB,vec2(a.x/11.7,1.-(zz+5.1)/10.2));
 else d=zz<0.?texture2D(tL,vec2(a.x/11.7,a.y/5.2)):texture2D(tR,vec2(1.-a.x/11.7,a.y/5.2));
 float px=length(fwidth(vP));float g=vn(vP.xy*.9+vP.z)*.5+vn(vP.xz*vec2(.25,1.3))*.3+vn(vP.xy*vec2(4.,14.))*.2*(1.-smoothstep(.02,.1,px));
 float soot=smoothstep(8.9,9.8,a.x)*smoothstep(1.95,1.4,a.y);
 diffuseColor.rgb*=.95+.08*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.105,.1),soot*.45);diffuseColor.rgb=diffuseColor.rgb*(1.-d.a)+d.rgb;roughnessFactor=clamp(roughnessFactor+(g-.5)*.14,.05,1.);`;
  mats.skin = patched(std(0x8f9698, .43, .12), SKIN, U, 'uniform sampler2D tL,tR,tT,tB;');
  mats.plain = std(0x8f9698, .45, .12); mats.white = patched(std(0xcfd3d3, .7), 'float dp=5.6-vP.x*.1;diffuseColor.rgb*=1.-.95*smoothstep(4.75,6.1,dp+(vP.y*.1-1.5)*.5);'); mats.dark = std(0x17191b, .75); mats.black = std(0x050607, .9); mats.tyre = std(0x141517, .88);
  mats.steel = std(0xb9bec1, .32, .7); mats.leg = std(0xc9cdcf, .42, .25); mats.burnt = std(0x4a443f, .38, .85); mats.seat = std(0x2c3029, .92); mats.pad = std(0x3f4438, .95); mats.red = std(0xb01d1d, .4); mats.helmet = std(0xd9dcdb, .25); mats.suit = std(0x47523c, .95); mats.visor = std(0x0a0c0e, .05, .6);
  mats.screen = std(0x061a14, .2, 0, { emissive: 0x2fae7c, emissiveIntensity: .35 }); mats.hud = std(0x9fe0c0, .05, 0, { transparent: true, opacity: .16, depthWrite: false });
  mats.glass3 = new T.MeshPhysicalMaterial({ color: 0x23211c, roughness: .03, metalness: 0, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1 });
  mats.lampR = std(0xff2a1a, .3, 0, { emissive: 0xff2010, emissiveIntensity: 1.2 }); mats.lampG = std(0x19d36a, .3, 0, { emissive: 0x10d060, emissiveIntensity: 1 }); mats.lampW = std(0xffffff, .3, 0, { emissive: 0xffffff, emissiveIntensity: .8 });
  const Kit = makeKit(P, S, mats), jet = new T.Group(), spin = [], k = new Kit('celula');
  const at = (x, [z, y], s) => P(x, y, z * s);

  // ---- fuselage, spine, shoulders
  const n = low ? 70 : 130;
  for (const s of [1, -1]) {
    const xs = [0, .01, .03, .06, .12, ...range(.2, 1.7, 26), ...range(1.72, 2.57, 26).map(x => 1.72 + (x - 1.72) ** 1.6 / .85 ** .6), ...range(2.6, 11.52, n)];
    k.skin('skin', xs.map(x => range(0, 1, 34).map(t => at(x, body(x, t), s))), V(0, -.2, s));
    k.skin('skin', range(3.3, 11.52, n).map(x => range(0, 1, 20).map(t => at(x, skirt(x, t), s))), V(0, 1, s * .5));
    k.skin('skin', range(3.3, 8.6, 70).map(x => range(0, 1, 6).map(t => P(x, edgeY(x) - .012 - .03 * Math.sin(t * 1.57), s * lerp(edge(x), .5, t)))), V(0, -1, 0));
    k.skin('skin', range(3.3, 11.52, n).map(x => [-1, 0, 1].map(t => P(x, edgeY(x) + t * .012, s * (edge(x) + (t ? 0 : .008))))), V(0, 0, s));
    // spine behind the canopy; its front edge follows the raked canopy rear
    k.skin('skin', range(0, 1, n).map(u => range(0, Math.PI / 2, 18).map(t => { const x = lerp(4.93 + .33 * Math.sin(t), 11.52, u); return at(x, dome(x, t), s); })), V(0, 1, s * .6));
    // ---- nacelle and intake
    const ts = range(0, 1, 30), x0 = ts.map(t => lipX(pod(5, t)[1]));
    const rows = range(0, 1, 70).map(u => [...ts.map((t, i) => { const x = lerp(x0[i], 9.72, u); return at(x, pod(x, t), s); }), P(lerp(x0[30], 9.72, u), nacB(lerp(x0[30], 9.72, u)), 0)]); k.skin('skin', rows, V(0, -.3, s));
    const inner = [[.625, 1.24], [.622, 1.4], [.62, 1.6], [.62, 1.8], [.64, 1.9], [.85, 1.915]];
    const loop = o => [...ts.map((t, i) => { const [z, y] = pod(x0[i], t, o); return [x0[i], Math.max(z, .625 + o * .3), Math.min(y, 1.915)]; }), ...inner.map(([z, y]) => [lipX(y), z + o * .3, Math.max(y, 1.24 + o)])];
    const L0 = loop(0), L1 = loop(.018), L2 = loop(.045), pt = ([x, z, y], dx = 0) => P(x + dx, y, z * s); const close = r => [...r, r[0]];
    k.grid('plain', [close(L0.map(p => pt(p))), close(L1.map(p => pt(p, -.022))), close(L2.map(p => pt(p, 0)))]);
    const duct = range(0, 1, 14).map(u => close(L2.map((p, i) => { const a = Math.atan2(p[2] - 1.56, p[1] - .86), e = smooth(.1, 1, u); return P(lerp(p[0], 6.5, u), lerp(p[2], 1.52 + .27 * Math.sin(a), e), s * lerp(p[1], .74 + .27 * Math.cos(a), e)); }))); k.grid('white', duct);
    k.cyl('black', P(6.49, 1.52, s * .74), P(6.52, 1.52, s * .74), .3, .3, 40); k.cyl('dark', P(6.3, 1.52, s * .74), P(6.5, 1.52, s * .74), .01, .09, 24);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = a + .2; k.quad('steel', P(6.44, 1.52 + .07 * Math.sin(a), s * (.74 + .07 * Math.cos(a))), P(6.44, 1.52 + .27 * Math.sin(a), s * (.74 + .27 * Math.cos(a))), P(6.48, 1.52 + .27 * Math.sin(b), s * (.74 + .27 * Math.cos(b))), P(6.48, 1.52 + .07 * Math.sin(b), s * (.74 + .07 * Math.cos(b)))); }
    k.quad('plain', P(4.77, 1.9, s * .6), P(5.17, 1.24, s * .6), P(5.9, 1.24, s * .575), P(5.9, 1.9, s * .575)); // boundary-layer splitter
    // ---- engine nozzle
    { const z = s * .37, y = 1.5; k.lathe; const ring = (r) => (x) => range(0, Math.PI * 2, 40).map(a => P(x, y + r * Math.sin(a), z + r * Math.cos(a)));
      k.grid('burnt', [[.33, 9.4], [.335, 9.62], [.32, 9.8], [.29, 9.95], [.28, 9.95], [.29, 9.8], [.29, 9.5]].map(([r, x]) => ring(r)(x))); k.cyl('black', P(9.48, y, z), P(9.5, y, z), .29, .29, 40); k.cyl('burnt', P(9.48, y, z), P(9.86, y, z), .13, .02, 28);
      for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; k.cyl('dark', P(9.64, y + .336 * Math.sin(a), z + .336 * Math.cos(a)), P(9.94, y + .292 * Math.sin(a), z + .292 * Math.cos(a)), .005, .005, 5); } }
    // ---- strake fences
    k.loft('skin', [P(5.28, 1.95, s * 1.3), P(6.2, 1.96, s * 1.3), P(6.2, 1.96, s * 1.275), P(5.28, 1.95, s * 1.275)], [P(6.17, 2.4, s * 1.292), P(6.26, 2.4, s * 1.292), P(6.26, 2.4, s * 1.284), P(6.17, 2.4, s * 1.284)]);
    // ---- wing: lofted sections with the outboard dogtooth
    const foil = (st, m = 'skin') => { const N = 26, up = [], dn = []; for (const [le, te, y, z, t] of st) { const a = [], b = []; for (let i = 0; i <= N; i++) { const u = (1 - Math.cos(i / N * Math.PI)) / 2, x = lerp(le, te, u), q = af(u) * t * (te - le); a.push(P(x, y + q, s * z)); b.push(P(x, y - q * .8, s * z)); } up.push(a); dn.push(b); }
      const fine = r => { const o = []; for (let i = 0; i < r.length - 1; i++) for (let j = 0; j < 6; j++) o.push(r[i].map((p, c) => p.clone().lerp(r[i + 1][c], j / 6))); o.push(r[r.length - 1]); return o; };
      k.skin(m, fine(up), V(0, 1, 0)); k.skin(m, fine(dn), V(0, -1, 0)); for (const e of [0, st.length - 1]) { const t = []; for (let i = 0; i < N; i++) t.push(up[e][i], up[e][i + 1], dn[e][i], dn[e][i], up[e][i + 1], dn[e][i + 1]); k.tris('plain', t); } };
    foil([[5.13, 8.44, 1.915, 1, .05], [5.374, 8.44, 1.915, 1.318, .05], [6.476, 8.435, 1.915, 3.184, .052]]);
    foil([[6.32, 8.435, 1.915, 3.184, .05], [7.42, 8.43, 1.92, 4.86, .05], [7.52, 8.42, 1.92, 4.92, .02]]);
    k.ball(s > 0 ? 'lampG' : 'lampR', P(7.62, 1.92, s * 4.915), .03, .7, 2.6, .8);
    for (const [z, l] of [[1.66, .62], [2.78, .55]]) k.loft('skin', [P(8.05, 1.86, s * z - .02), P(8.62, 1.9, s * z - .008), P(8.62, 1.9, s * z + .008), P(8.05, 1.86, s * z + .02)], [P(8.12, 1.8, s * z - .012), P(8.62 - (.62 - l), 1.68, s * z - .004), P(8.62 - (.62 - l), 1.68, s * z + .004), P(8.12, 1.8, s * z + .012)]);
    // ---- all-moving tail
    foil([[9.98, 11.5, 1.96, .3, .05], [10.06, 11.51, 1.945, .5, .05], [10.97, 11.51, 1.705, 2.4, .045], [11.06, 11.5, 1.7, 2.45, .015]]);
    // ventral strake at the tail root and small aerials
    k.loft('skin', [P(9.72, 1.6, s * .66), P(10.3, 1.86, s * .47), P(10.3, 1.86, s * .45), P(9.72, 1.6, s * .64)], [P(9.72, 1.9, s * .7), P(10.3, 1.93, s * .47), P(10.3, 1.93, s * .45), P(9.72, 1.9, s * .68)]);
    k.cyl('plain', P(1.62, 1.6, s * .43), P(1.7, 1.55, s * .52), .012, .006, 8); k.cyl('steel', P(1.63, 1.52, s * .515), P(1.72, 1.55, s * .52), .008, .008, 8);
    k.loft('plain', [P(10.02, 3.78, 0), P(10.22, 3.78, 0), P(10.22, 3.765, 0), P(10.02, 3.765, 0)], [P(10.12, 3.78, s * .3), P(10.2, 3.78, s * .3), P(10.2, 3.77, s * .3), P(10.12, 3.77, s * .3)]);
    k.ball('red', P(5.36, 1.72, s * 1.172), .034, .8, 1.6, .5);
  }
  // rear bulkhead between the nozzles
  { const r = []; for (const s of [1, -1]) { const h = range(0, 1, 16).map(t => at(9.7, pod(9.7, t), s)); r.push(s > 0 ? h : h.reverse()); } k.poly('dark', [P(9.7, 1.6, 0), ...r[0], ...r[1]]); }
  // ---- fin with dorsal scoop
  { const st = [[8.1, 10.75, 2.2, .055], [8.17, 10.72, 2.4, .055], [10.76, 11.5, 4.94, .055], [10.84, 11.5, 4.975, .02]], N = 24, lv = low ? 20 : 36;
    const sec = y => { let i = 0; while (i < st.length - 2 && y > st[i + 1][2]) i++; const q = clamp((y - st[i][2]) / (st[i + 1][2] - st[i][2]), 0, 1); return [0, 1, 3].map(c => lerp(st[i][c], st[i + 1][c], q)); };
    const ys = [...range(2.2, 4.94, lv), 4.96, 4.975];
    for (const s of [1, -1]) k.skin('skin', ys.map(y => { const [le, te, t] = sec(y); return range(0, 1, N).map(i => { const u = (1 - Math.cos(i * Math.PI)) / 2; return P(lerp(le, te, u), y, s * (af(u) * t * (te - le) + .001)); }); }), V(0, 0, s));
    k.poly('dark', range(0, 1, N).map(i => { const [le, te, t] = sec(4.975); return P(lerp(le, te, i), 4.975, af(i) * t * (te - le)); }).concat(range(1, 0, N).map(i => { const [le, te, t] = sec(4.975); return P(lerp(le, te, i), 4.975, -af(i) * t * (te - le)); })));
    const box = (x, y0, y1, w) => [P(x, y0, -w), P(x, y0, w), P(x, y1, w), P(x, y1, -w)]; k.loft('skin', box(8.02, 2.41, 2.58, .075), box(8.75, 2.36, 2.6, .045), 0); k.poly('black', box(8.07, 2.41, 2.575, .068));
    k.cyl('dark', P(7.72, 2.43), P(7.72, 2.47), .04, .035, 20); k.ball('lampR', P(7.72, 2.47), .034, .8); k.loft('plain', [P(5.52, 2.74, -.012), P(5.66, 2.7, -.012), P(5.66, 2.7, .012), P(5.52, 2.74, .012)], [P(5.64, 2.86, -.005), P(5.7, 2.86, -.005), P(5.7, 2.86, .005), P(5.64, 2.86, .005)]); k.ball('lampW', P(11.53, 2.15), .035); }
  // ---- cockpit tub
  for (const s of [1, -1]) {
    const cx = range(1.85, 5, 40); k.grid('dark', cx.map(x => [P(x, sill(x), s * hip(x)), P(x, sill(x) - .005, s * Math.max(0, hip(x) - .05)), P(x, sill(x) - .06, s * Math.max(0, hip(x) - .06)), P(x, x < 3.55 ? 1.42 : 1.7, s * Math.max(0, hip(x) - .1)), P(x, x < 3.55 ? 1.42 : 1.7, 0)]));
    for (const [a, b, y] of [[2.6, 3.4, 1.86], [3.72, 4.6, 2.12]]) k.loft('seat', [P(a, y - .3, s * .24), P(b, y - .3, s * .24), P(b, y - .3, s * .37), P(a, y - .3, s * .37)], [P(a, y - .06, s * .26), P(b, y + .04, s * .26), P(b, y + .04, s * .36), P(a, y - .06, s * .36)]);
  }
  k.loft('dark', [P(1.95, 1.89, -.22), P(2.48, 1.8, -.36), P(2.48, 1.8, .36), P(1.95, 1.89, .22)], [P(2, 1.97, -.12), P(2.52, 2.13, -.27), P(2.52, 2.13, .27), P(2, 1.97, .12)]);
  k.quad('dark', P(2.5, 1.55, -.36), P(2.5, 1.55, .36), P(2.53, 2.12, .28), P(2.53, 2.12, -.28)); k.quad('hud', P(2.32, 2.08, -.12), P(2.32, 2.08, .12), P(2.42, 2.36, .1), P(2.42, 2.36, -.1)); k.cyl('dark', P(2.34, 2.05), P(2.34, 2.1), .1, .1, 20);
  k.loft('dark', [P(3.42, 1.7, -.36), P(3.62, 1.7, -.36), P(3.62, 1.7, .36), P(3.42, 1.7, .36)], [P(3.42, 2.3, -.27), P(3.6, 2.36, -.27), P(3.6, 2.36, .27), P(3.42, 2.3, .27)]);
  for (const [x, y] of [[2.542, 1.86], [3.628, 2.08]]) for (const z of [-.18, 0, .18]) { k.quad('black', P(x, y - .1, z - .08), P(x, y - .1, z + .08), P(x + .004, y + .1, z + .08), P(x + .004, y + .1, z - .08)); k.quad('screen', P(x + .006, y - .075, z - .06), P(x + .006, y - .075, z + .06), P(x + .009, y + .075, z + .06), P(x + .009, y + .075, z - .06)); }
  const crew = new Kit('tripulacion');
  for (const [x, y] of [[3.0, 1.52], [4.12, 1.79]]) { // ejection seat, reclined
    k.loft('seat', [P(x - .28, y, -.22), P(x + .2, y, -.22), P(x + .2, y, .22), P(x - .28, y, .22)], [P(x - .3, y + .2, -.21), P(x + .18, y + .14, -.21), P(x + .18, y + .14, .21), P(x - .3, y + .2, .21)]); k.loft('pad', [P(x - .28, y + .2, -.17), P(x + .1, y + .15, -.17), P(x + .1, y + .15, .17), P(x - .28, y + .2, .17)], [P(x - .26, y + .24, -.15), P(x + .1, y + .2, -.15), P(x + .1, y + .2, .15), P(x - .26, y + .24, .15)]);
    k.loft('seat', [P(x + .12, y + .1, -.21), P(x + .3, y + .1, -.21), P(x + .3, y + .1, .21), P(x + .12, y + .1, .21)], [P(x + .3, y + .84, -.17), P(x + .46, y + .84, -.17), P(x + .46, y + .84, .17), P(x + .3, y + .84, .17)]); k.loft('pad', [P(x + .1, y + .2, -.15), P(x + .16, y + .2, -.15), P(x + .16, y + .2, .15), P(x + .1, y + .2, .15)], [P(x + .24, y + .74, -.13), P(x + .3, y + .74, -.13), P(x + .3, y + .74, .13), P(x + .24, y + .74, .13)]);
    k.loft('dark', [P(x + .24, y + .78, -.13), P(x + .44, y + .78, -.13), P(x + .44, y + .78, .13), P(x + .24, y + .78, .13)], [P(x + .29, y + 1.0, -.1), P(x + .44, y + 1.0, -.1), P(x + .44, y + 1.0, .1), P(x + .29, y + 1.0, .1)]); for (const s of [1, -1]) k.cyl('red', P(x - .29, y + .24, s * .05), P(x - .33, y + .3, s * .02), .012, .012, 8);
    k.cyl('dark', P(x - .38, y), P(x - .34, y + .36), .018, .022, 10);
    crew.loft('suit', [P(x - .02, y + .22, -.17), P(x + .18, y + .22, -.17), P(x + .18, y + .22, .17), P(x - .02, y + .22, .17)], [P(x + .02, y + .7, -.2), P(x + .24, y + .7, -.2), P(x + .24, y + .7, .2), P(x + .02, y + .7, .2)]); crew.ball('helmet', P(x + .13, y + .86), .135, 1.05, 1.1, .92); crew.ball('visor', P(x + .06, y + .865), .1, .75, .9, 1.05); crew.cyl('dark', P(x + .02, y + .78), P(x - .08, y + .6), .035, .03, 10);
    for (const s of [1, -1]) { crew.cyl('suit', P(x + .1, y + .64, s * .2), P(x - .08, y + .36, s * .25), .06, .05, 12); crew.cyl('suit', P(x - .08, y + .36, s * .25), P(x - .32, y + .36, s * .1), .05, .04, 12); crew.cyl('suit', P(x + .08, y + .27, s * .09), P(x - .32, y + .34, s * .12), .085, .07, 12); }
  }
  k.loft('dark', [P(4.6, 2.3, -.36), P(5.05, 2.45, -.36), P(5.05, 2.45, .36), P(4.6, 2.3, .36)], [P(4.62, 2.44, -.3), P(5.1, 2.6, -.3), P(5.1, 2.6, .3), P(4.62, 2.44, .3)]);
  // ---- transparencies: fixed windscreen, one-piece canopy hinged on the starboard sill
  const full = m => { const a = []; for (let i = 0; i <= m; i++) a.push([i / m * Math.PI]); return a.map(([t]) => t); }, half = (x, t, o) => { const q = t <= Math.PI / 2 ? t : Math.PI - t, [z, y] = dome(x, q, o); return P(x, y, t <= Math.PI / 2 ? z : -z); };
  const A = [t => 1.722, t => 2.85 - .27 * Math.sin(t), t => 3.82 + .07 * Math.sin(t), t => 4.93 + .33 * Math.sin(t)], ta = full(44);
  const pane = (kk, a, b, o = 0) => kk.grid('glass3', range(0, 1, 26).map(u => ta.map(t => { const x = lerp(a(t), b(t), u); return half(x, t, o); })));
  const bow = (kk, f, w0, w1, h = .012) => kk.grid('plain', [[w0, -.012], [w0, h], [w1, h], [w1, -.012]].map(([d, o]) => ta.map(t => half(f(t) + d, t, o))));
  const rail = (kk, x0, x1, w = .055) => { for (const s of [1, -1]) kk.grid('plain', range(x0, x1, 40).map(x => [[0, .008], [w * .5, .008], [w, .008], [w, -.01]].map(([d, o]) => { const t = Math.min(1.5, d / Math.max(.05, top(x) - sill(x))); const p = half(x, t, o); if (s < 0) p.z *= -1; return p; }))); };
  pane(k, A[0], A[1]); bow(k, A[1], -.055, .004); rail(k, 1.76, 2.85, .035);
  const hingeAt = P(3.9, 2.19, .46), can = new Kit('cabina', hingeAt); pane(can, A[1], A[2]); pane(can, A[2], A[3]); bow(can, A[1], .01, .07); bow(can, A[2], -.035, .035); bow(can, A[3], -.05, .012); rail(can, 2.86, 4.93);
  // ---- landing gear, each leg on its own pivot so it can retract
  const wheel = (kk, x, y, z, r, w) => { const pr = [[.55, -.5], [.93, -.5], [1, -.3], [1, .3], [.93, .5], [.55, .5]]; kk.grid('tyre', pr.map(([a, b]) => range(0, Math.PI * 2, 48).map(t => P(x + Math.cos(t) * r * a, y + Math.sin(t) * r * a, z + b * w)))); kk.cyl('leg', P(x, y, z - w * .36), P(x, y, z + w * .36), r * .56, r * .56, 36); for (const e of [-1, 1]) { kk.cyl('steel', P(x, y, z + e * w * .36), P(x, y, z + e * w * .5), r * .2, r * .16, 20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; kk.cyl('dark', P(x + Math.cos(a) * r * .38, y + Math.sin(a) * r * .38, z + e * w * .36), P(x + Math.cos(a) * r * .38, y + Math.sin(a) * r * .38, z + e * w * .375), r * .07, r * .07, 10); } } };
  const nose = new Kit('trenNariz', P(2.47, 1.1)); wheel(nose, 2.56, .235, 0, .235, .15); nose.cyl('leg', P(2.46, 1.12), P(2.5, .62), .05, .045, 20); nose.cyl('steel', P(2.5, .64), P(2.52, .44), .03, .03, 16); nose.cyl('leg', P(2.52, .5, -.1), P(2.52, .5, .1), .025, .025, 12); for (const s of [1, -1]) nose.cyl('leg', P(2.52, .5, s * .095), P(2.56, .235, s * .095), .022, .022, 12); nose.cyl('leg', P(2.44, .6), P(2.38, .5), .015, .015, 8); nose.cyl('leg', P(2.38, .5), P(2.5, .42), .015, .015, 8); nose.cyl('leg', P(2.48, .8), P(2.95, 1.08), .025, .025, 12); nose.cyl('leg', P(2.46, .82, -.11), P(2.46, .82, .11), .03, .03, 12); nose.ball('lampW', P(2.41, .82), .05, 1, .5, 1);
  const gear = [[nose.done(jet), V(0, 0, 1), 1.75]];
  const doors = new Kit('compuertas'); doors.loft('plain', [P(2.44, .84, -.235), P(3.78, .86, -.235), P(3.78, .86, -.222), P(2.44, .84, -.222)], [P(2.44, 1.09, -.21), P(3.78, 1.06, -.21), P(3.78, 1.06, -.198), P(2.44, 1.09, -.198)]); doors.loft('plain', [P(2.12, .86, .17), P(2.32, .86, .17), P(2.32, .86, .182), P(2.12, .86, .182)], [P(2.1, 1.09, .15), P(2.36, 1.09, .15), P(2.36, 1.09, .162), P(2.1, 1.09, .162)]);
  doors.poly('black', [P(2.2, 1.052, -.19), P(3.78, 1.03, -.19), P(3.78, 1.03, .15), P(2.2, 1.052, .15)]);
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(6.95, 1.2, s * 1)); wheel(g, 7.04, .345, s * 1.32, .345, .21); g.cyl('leg', P(6.93, 1.3, s * 1), P(7, .62, s * 1.08), .068, .062, 22); g.cyl('steel', P(7, .66, s * 1.08), P(7.02, .42, s * 1.1), .042, .042, 18); g.cyl('leg', P(7.03, .4, s * 1.07), P(7.04, .345, s * 1.24), .055, .05, 16); g.cyl('leg', P(6.98, .8, s * 1.06), P(6.62, 1.14, s * .92), .028, .028, 12); g.cyl('leg', P(6.98, .85, s * 1.06), P(7.2, 1.12, s * .75), .028, .028, 12); g.cyl('leg', P(7.06, .66, s * 1.1), P(7.18, .54, s * 1.1), .018, .018, 8); g.cyl('leg', P(7.18, .54, s * 1.1), P(7.06, .42, s * 1.11), .018, .018, 8); g.cyl('dark', P(6.94, 1.2, s * 1.06), P(7.02, .5, s * 1.16), .009, .009, 6);
    g.loft('plain', [P(7.12, .62, s * 1.19), P(7.4, .62, s * 1.19), P(7.4, .62, s * 1.205), P(7.12, .62, s * 1.205)], [P(7.06, 1.2, s * 1.13), P(7.42, 1.2, s * 1.13), P(7.42, 1.2, s * 1.145), P(7.06, 1.2, s * 1.145)]); gear.push([g.done(jet), V(s * .9, 0, .42).normalize(), 1.7]);
    doors.loft('plain', [P(6.7, 1.02, s * 1.38), P(7.32, 1.02, s * 1.38), P(7.32, 1.03, s * 1.39), P(6.7, 1.03, s * 1.39)], [P(6.7, 1.32, s * 1.17), P(7.32, 1.32, s * 1.17), P(7.32, 1.33, s * 1.18), P(6.7, 1.33, s * 1.18)]); doors.poly('black', [[6.7, .75], [7.32, .75], [7.32, 1.12], [6.7, 1.12]].map(([x, z]) => { const a = z < .8 ? nacB(x) - .006 : 1.17; return P(x, a, s * (z < .8 ? z : 1.12)); }));
  }
  const D = doors.done(jet), C = can.done(jet), M = crew.done(jet), body3 = k.done(jet); M.visible = false;
  jet.traverse(o => { if (o.userData.m === 'glass3') { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 5; } if (o.userData.m === 'hud') o.castShadow = false; });
  const axis = P(2.86, 1.94, .45).sub(P(4.93, 2.48, .45)).normalize(), q = { gear: 1, can: 0, bank: 0 };
  const go = (v, t, r) => v + clamp(t - v, -r, r);
  function tick(dt, st, tm) {
    q.gear = go(q.gear, +st.tren, dt / 1.6); q.can = go(q.can, +st.cabina, dt / 1.8); const e = smooth(0, 1, q.gear), up = 1 - e;
    for (const [g, a, r] of gear) { g.quaternion.setFromAxisAngle(a, r * up * (a.x ? -1 : 1)); g.scale.setScalar(up > .75 ? lerp(1, .5, (up - .75) * 4) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04;
    C.quaternion.setFromAxisAngle(axis, smooth(0, 1, q.can) * 1.15);
    const f = st.mode === 'vuelo'; M.visible = f; if (f && st.move) { jet.rotation.set(Math.sin(tm * .33) * .16, 0, Math.sin(tm * .41 + 1) * .035 + .03); jet.position.y = 6 + Math.sin(tm * .5) * 1.2; }
  }
  return { group: jet, spin, edges: creaseLines(jet, 28), tick, parts: { gear, canopy: C, doors: D } };
}
