// Scorpene-class submarine, traced from its side view: x and y are pixels of that picture (y grows downwards), z is the
// half-breadth in the same pixels (+ = starboard), taken from the stern view. One pixel is 39.5 mm, 66.4 m overall.
import * as T from 'three';
import { lerp, clamp, smooth, curve, patched, std, makeKit, makeFine, creaseLines } from '../comun/kit.js';
import { makeParts } from '../comun/piezas.js';
export const S = .06, WL = 491; // WL: line of the sea on the hull when it sails on the surface
export const P = (x, y, z = 0) => new T.Vector3((950 - x) * S, (WL - y) * S, z * S);
const V = (...a) => new T.Vector3(...a), PI = Math.PI, TAU = PI * 2, M = S / .0395, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

// ---- rubber-tiled skin: faint joints with relief, soft stains, salt under the waterline
const SKIN = `
 vec2 q=vec2(vP.x,atan(vP.z,vP.y+3.66)*4.8);float px=max(length(dFdx(vP)),length(dFdy(vP)));
 float n=vn(q*.35)*.5+vn(q*1.5)*.3+vn(q*8.)*.2*(1.-smoothstep(.05,.3,px));diffuseColor.rgb*=.76+.48*n;
 float st=smoothstep(.6,.9,vn(vec2(vP.x*1.5,vP.y*.35+4.))*.65+vn(vec2(vP.x*5.,vP.y*.8))*.35)*smoothstep(-6.,2.,vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.078,.074),st*.4);
 float wl=smoothstep(.5,.0,abs(vP.y+.1+.3*vn(vec2(vP.x*1.2,2.))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.07,.058),wl*.45);
 vec2 tl=abs(fract(q/vec2(1.3,.9))-.5)*vec2(1.3,.9);float e=min(.65-tl.x,.45-tl.y),g=(1.-smoothstep(.008,.022+px,e))*(1.-smoothstep(.03,.12,px))*(1.-smoothstep(45.,48.5,vP.x))*smoothstep(-46.,-42.,vP.x);
 diffuseColor.rgb*=1.-.22*g;bmp-=.006*g;bmp+=.004*vn(q*9.)*(1.-smoothstep(45.,48.5,vP.x))*(1.-smoothstep(.02,.06,px));
 roughnessFactor=clamp(roughnessFactor+(n-.5)*.3,.3,1.);`;
const SMOKE = ' float n=vn(vP.xy*1.3+vP.z)*.6+vn(vP.xy*6.+vP.z*3.)*.4;diffuseColor.rgb*=.8+.4*n;roughnessFactor=clamp(roughnessFactor+(n-.5)*.25,.25,1.);';
const BRONZE = ' float n=vn(vP.yz*3.)*.6+vn(vP.yz*14.+vP.x)*.4;diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.5*n),vec3(.1,.13,.09),smoothstep(.6,.85,n)*.3);roughnessFactor+=(n-.5)*.3;';
const mats = {
  skin: patched(std(0x3b3f43, .56, .06), SKIN), sail: patched(std(0x3a3e42, .55, .08), SMOKE), array: patched(std(0x303438, .48, .08), SMOKE), seam: std(0x08090a, .92), hole: std(0x030404, .9), grip: std(0x15171a, .95),
  dark: std(0x131517, .55, .2), light: std(0x3a3e41, .5, .25), panel: std(0x25282b, .55, .15), mast: patched(std(0x4f626c, .42, .35), SMOKE), head: std(0x23282c, .4, .35), radome: std(0x8a8f8c, .45), brass: std(0x8c6a35, .38, .7), glass: std(0x0a1a24, .08, .3),
  bronze: patched(std(0x94694c, .4, .7), BRONZE), steel: std(0x777d80, .35, .6), rail: std(0x55595b, .5, .4), white: std(0xe6e9e6, .6), lampG: std(0x20ff60, .4, 0, { emissive: 0x10e050, emissiveIntensity: .8 }), lampR: std(0xff3020, .4, 0, { emissive: 0xff2010, emissiveIntensity: 1 })
};
const Kit = makeKit(P, S, mats), Kit1 = makeKit(P, 1, mats), Fine = makeFine(Kit1), N = makeParts(1);
const fr = (x, y, z, yaw = 0) => N.frame(P(x, y, z), yaw, M); // metres: forward, up, right

// ---- hull: top line, bottom line and an egg-shaped section that turns round at both ends
const X0 = 109.5, X1 = 1753, sq = f => { const c = curve(f); return x => c(Math.sqrt(Math.max(0, x - X0))); };
const tBow = sq([[0, 547], [1.22, 532], [3.39, 509], [4.64, 497.5], [5.61, 490], [6.44, 483.5], [7.84, 473.5], [9.03, 467], [10.07, 462], [11.47, 456], [12.7, 452], [13.8, 448.6], [15.2, 446], [17.6, 444]]), bBow = sq([[0, 547], [1.22, 561], [3.39, 580], [4.64, 591.5], [5.61, 600], [6.44, 606], [7.84, 617], [9.03, 624], [10.07, 628.4], [11.47, 631.8], [12.7, 633]]);
const tAft = curve([[420, 444], [1235, 444], [1300, 446], [1340, 449], [1380, 453], [1420, 458.4], [1460, 465], [1500, 472.6], [1540, 481], [1580, 490], [1620, 500], [1660, 511], [1700, 522.5], [1733, 533], [1753, 536]]), bAft = curve([[260, 633], [1290, 633], [1340, 632.2], [1380, 630.8], [1420, 628.4], [1460, 625], [1500, 620.6], [1540, 615], [1580, 608], [1620, 600], [1660, 590], [1700, 579], [1733, 569], [1753, 567]]);
const cyl0 = curve([[X0, 547], [170, 551], [260, 552], [1753, 551.5]]), egg = curve([[0, 1], [10, .98], [17.7, .945], [25.8, .9], [34.5, .843], [44.4, .77], [54, .7], [63, .61], [72, .485], [79, .34], [85, .175], [90, 0]].map(([a, v]) => [a / 180 * PI, v]));
const topY = x => x < 420 ? tBow(x) : tAft(x), botY = x => x < 260 ? bBow(x) : bAft(x), up = x => cyl0(x) - topY(x), low = x => botY(x) - cyl0(x), wid = x => Math.min(low(x), up(x)) * .985, ovo = x => clamp((up(x) / Math.max(1e-6, wid(x)) - 1) / .35, 0, 1);
const zAt = (x, a) => wid(x) * lerp(Math.cos(a), egg(a), ovo(x)); // a: angle above the axis
const skinAt = (x, t) => { const a = Math.abs(t), s = Math.sign(t) || 1; return a <= PI / 2 ? P(x, cyl0(x) - up(x) * Math.cos(a), s * zAt(x, PI / 2 - a)) : P(x, cyl0(x) + low(x) * -Math.cos(a), s * wid(x) * Math.sin(a)); }; // t: turn from the top, + = starboard
const halfAt = (x, y) => { const h = cyl0(x) - y; return h > 0 ? zAt(x, Math.asin(Math.min(1, h / up(x)))) : wid(x) * Math.sqrt(Math.max(0, 1 - (h / low(x)) ** 2)); };
const deckAt = (x, z) => { let a = 0, b = PI / 2; z = Math.abs(z); for (let i = 0; i < 26; i++) { const m = (a + b) / 2; zAt(x, m) > z ? a = m : b = m; } return cyl0(x) - up(x) * Math.sin(a); };
const side = s => (x, y) => P(x, y, s * halfAt(x, y)), top = (x, z) => P(x, deckAt(x, z), z);

// ---- sail
const rear = y => lerp(785, 807, (y - 329) / 114), roof = curve([[0, 330.5], [1.2, 326], [2.2, 320], [3.3, 314.5], [4.4, 310], [6.4, 304.6], [8.9, 302.2], [10.9, 303.5], [13.6, 311.5], [14.8, 319.5], [15.3, 328]]), roofY = x => roof(Math.sqrt(Math.max(0, x - 551)));
const bodyW = u => u < .2 ? 27 * Math.sqrt(Math.max(0, 1 - ((.2 - u) / .2) ** 2)) : u < .5 ? 27 : lerp(27, 1.7, ((u - .5) / .5) ** 1.4);
const sailW = (x, y) => { const w = bodyW(clamp((x - 551) / (rear(Math.max(331, y)) - 551), 0, 1)); if (y >= 331) return w + 2.6 * smooth(434, 446, y); const q = clamp((331 - y) / (331 - roofY(x)), 0, 1); return w * (1 - q * q) ** .5; };
const sailS = s => (x, y) => P(x, y, s * sailW(x, y)), sailTop = (x, z) => { const w = bodyW(clamp((x - 551) / 234, 0, 1)), H = 331 - roofY(x); return P(x, 331 - H * Math.sqrt(Math.max(0, 1 - (z / w) ** 2)), z); };

// ---- drawing on surfaces
const dense = (a, b, st = 5) => range(0, 1, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st))).map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
const path = (p, closed = false) => { const o = []; for (let i = 0; i < p.length - (closed ? 0 : 1); i++) o.push(...dense(p[i], p[(i + 1) % p.length]).slice(0, -1)); if (!closed) o.push(p[p.length - 1]); return o; };
const soft = (p, r = 3) => p.flatMap((c, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], to = q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]), t = Math.min(.45, r / l); return [lerp(c[0], q[0], t), lerp(c[1], q[1], t)]; }, u = to(a), v = to(b); return [0, .33, .67, 1].map(t => [(1 - t) ** 2 * u[0] + 2 * t * (1 - t) * c[0] + t * t * v[0], (1 - t) ** 2 * u[1] + 2 * t * (1 - t) * c[1] + t * t * v[1]]); }); // rounded corners
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], oval = (x, y, a, b = a, n = 28) => range(0, TAU, n).slice(0, -1).map(t => [x + Math.cos(t) * a, y + Math.sin(t) * b]);
function strip(k, m, sf, pts, w = 1, closed = false, off = .22) {
  const p = pts.map(q => sf(...q)), n = p.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], [u, v] = pts[i], c = p[i], q = sf(u + .04, v).sub(c).cross(sf(u, v + .04).sub(c)).normalize(), o = V(0, c.y + 3.66, c.z); if (q.lengthSq() < .5) q.copy(o).normalize(); if (q.dot(o) < 0) q.negate(); const t = b.clone().sub(a).normalize().cross(q).multiplyScalar(w * S / 2), e = c.clone().addScaledVector(q, off * S); L.push(e.clone().add(t)); R.push(e.clone().sub(t)); }
  for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; k.quad(m, L[i], L[j], R[j], R[i]); }
}
// filled patch bounded by a convex outline
const patch = (k, m, sf, pts, off = .15) => { const c = [0, 1].map(i => pts.reduce((a, p) => a + p[i], 0) / pts.length), at = (q, t) => { const u = lerp(c[0], q[0], t), v = lerp(c[1], q[1], t), p = sf(u, v), n = sf(u + .04, v).sub(p).cross(sf(u, v + .04).sub(p)).normalize(); if (n.dot(V(0, p.y + 3.66, p.z)) < 0) n.negate(); return p.addScaledVector(n, off * S); }; k.grid(m, [.001, .2, .4, .6, .8, 1].map(t => [...pts, pts[0]].map(q => at(q, t)))); };
const turned = (k, m, prof, seg = 64, y0 = 551.5) => k.grid(m, prof.map(([x, r]) => range(0, TAU, seg).map(a => P(x, y0 - Math.cos(a) * r, Math.sin(a) * r))));
const post = (k, m, x, z, prof, seg = 28) => { for (let i = 0; i < prof.length - 1; i++) { const [a, b] = [prof[i], prof[i + 1]]; if (Math.abs(a[1] - b[1]) > 1e-3) k.cyl(m, P(x, a[1], z), P(x, b[1], z), a[0], b[0], seg); } };

// ---- wings: r runs from the hull axis outwards, x along the keel
const FOIL = range(0, 1, 14).map(u => u * u), thick = u => (1.55 * Math.sqrt(u) * (1 - u) + .55 * u * (1 - u) + .1 * u) / .76;
function wing(k, m, [dy, dz], { le, te, th, tip = r => 1, slope = 0 }) {
  const n = V(0, dz, dy), pt = (r, x, e) => { const c = clamp((x - le(r)) / (te(r) - le(r)), 0, 1); return P(x, 551.5 - dy * r + slope * Math.max(0, r - 100) / 37 * c, dz * r).addScaledVector(n, e * th(r) * tip(r) * thick(c) * S); };
  return (rs, x0, x1) => { // part of the wing between two lines x0(r), x1(r)
    const cs = x0 === le ? FOIL : range(0, 1, 8), at = (r, c, e) => pt(r, lerp(x0(r), x1(r), c), e);
    for (const e of [1, -1]) k.grid(m, rs.map(r => cs.map(c => at(r, c, e))));
    for (const r of [rs[0], rs[rs.length - 1]]) k.grid(m, [cs.map(c => at(r, c, 1)), cs.map(c => at(r, c, -1))]);
    for (const c of [0, 1]) k.grid(m, [rs.map(r => at(r, c, 1)), rs.map(r => at(r, c, -1))]);
  };
}
const rounded = (r1, d = 5) => r => Math.sqrt(Math.max(.02, 1 - clamp((r - (r1 - d)) / d, 0, 1) ** 2)), ends = (a, b, d = 5) => [...range(a, b - d, 10), ...[.35, .6, .8, .92, 1].map(t => b - d + d * t)];

function tail(k) {
  const te = r => 1691.5, hx = 1646.5;
  { // upper rudder
    const le = r => 1610.6 + clamp((r - 66) / 66, -.6, 1) * 9.4 - 13 * Math.max(0, 1 - (r - 44) / 26) ** 2 + 9 * Math.max(0, (r - 128) / 9) ** 2, w = wing(k, 'sail', [1, 0], { le, te, th: r => 7.4 + 3.5 * Math.max(0, 1 - (r - 40) / 22) ** 2, tip: rounded(137, 6), slope: 7.5 });
    w(ends(30, 137, 6), le, r => r > 121 ? 1640 : hx); w(ends(50, 136, 6), r => r > 122 ? 1642.5 : hx + 3, te); w([28, 38, 48.5], r => hx - 1, te); }
  { // lower rudder, shorter, with the heel under it
    const le = r => 1618.5 - 20 * Math.max(0, 1 - (r - 46) / 16) ** 2 + 5 * Math.max(0, (r - 76) / 8.5) ** 2, w = wing(k, 'sail', [-1, 0], { le, te, th: r => 7.4 + 3 * Math.max(0, 1 - (r - 36) / 20) ** 2, tip: rounded(84.5, 4) });
    w(ends(30, 84.5, 4), le, r => hx); w([75.5, 78, 80.5, 82, 83.4, 84.5], r => hx - 1, r => 1673); w([26, 34, 43], r => hx - 1, te); w(range(44.5, 74.2, 6), r => hx + 3, te); w([74.2, 78, 80.5, 82, 83.4, 84.5], r => 1675.5, te); }
  for (const s of [1, -1]) { // stern planes
    const le = r => lerp(1613, 1638, clamp((r - 40) / 85, 0, 1)) - 13 * Math.max(0, 1 - (r - 42) / 20) ** 2 + 8 * Math.max(0, (r - 116) / 9) ** 2, tb = r => 1705, w = wing(k, 'sail', [0, s], { le, te: tb, th: r => 7.6 + 5 * Math.max(0, 1 - (r - 40) / 22) ** 2, tip: rounded(125, 6) });
    w(ends(30, 125, 6), le, r => 1666.5); w(ends(47, 125, 6), r => 1669.5, tb); w([20, 34, 45.5], r => 1665, r => lerp(1700, 1705, r / 45)); }
}

export function buildSub() {
  const sub = new T.Group(), k = new Kit('casco'), q = new Kit1('piezas'), fino = new Fine(), spin = [];
  // ---- hull
  const xs = [...range(0, 17.6, 60).map(v => X0 + v * v), ...range(440, 1230, 56), ...range(1240, X1, 64)], ts = range(-PI, PI, 128);
  k.grid('skin', xs.map(x => ts.map(t => skinAt(x, t))));
  turned(k, 'panel', [[1733, 18.1], [1734, 18.5], [1752, 16.6], [1753.5, 15.5], [1753.5, 2]], 72);
  const ring = (x, a = -PI, b = PI, w = 1) => strip(k, 'seam', skinAt, range(a, b, Math.ceil((b - a) / .045)).map(t => [x, t]), w);
  for (const x of [475, 917, 1285]) ring(x); for (const s of [1, -1]) { ring(368, Math.min(s * 2.02, s * PI), Math.max(s * 2.02, s * PI), .8); ring(1500, Math.min(s * .3, s * PI), Math.max(s * .3, s * PI), .8); }

  for (const s of [1, -1]) {
    const f = side(s), line = (...p) => strip(k, 'seam', f, path(p), .9), loop = (p, r = 3, w = .9) => strip(k, 'seam', f, path(soft(p, r), true), w, true);
    // long joint with its butts, and the short frames above it
    line([365, 546], [365, 504], [1285, 504]); line([1285, 504], [1495, 509]); line([366, 477], [366, 475], [208, 475], [208, 466]); line([800, 452], [800, 484]); line([1036, 472], [1036, 503]); line([1163, 453], [1163, 482]);
    for (let x = 389; x < 1285; x += 53) strip(k, 'seam', f, [[x, 502], [x, 506]], .9); for (const x of [1343, 1396, 1449]) patch(k, 'hole', f, oval(x, 505, .9, .9, 10));
    for (const x of [379, 815, 1184]) { const h = [[x, 498.5], [x, 480], [x + 24, 457.5], [x + 58, 457.5], [x + 78.5, 479], [x + 78.5, 498.5]]; loop(h, 4, 1.1); }
    loop(box(1494.5, 1502, 500, 525), .6); strip(k, 'seam', f, oval(361, 488, 3.4, 5.6), .9, true); strip(k, 'seam', f, oval(1009, 481, 5, 9), .9, true);
    // bow: torpedo shutters, sonar windows, parting line
    line([111.5, 550], [149.5, 545], [225.6, 533.6], [268, 528]);
    loop([[149.5, 546], [225.6, 534.5], [276, 527.5], [277.5, 569.6], [266, 596], [241, 621.5], [224, 621], [159.3, 604.5]], 7, 1.1); loop([[149.5, 545], [158, 524], [172, 505], [187, 499.8], [226, 506.8], [225.6, 533.6]], 4, 1.1);
    for (const w of [[[129, 503.5], [140, 494], [164.5, 482.5], [163.5, 493]], [[121, 524.5], [126.5, 512], [167, 509], [149, 525]], [[122, 529.5], [118.5, 544], [111.8, 543], [114.6, 530.5]]]) { patch(k, 'array', f, path(soft(w, 1.5), true).flatMap((a, i, l) => { const b = l[(i + 1) % l.length]; return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]; }), .16); loop(w, 1.5, .9); }
    // flank array: a long raised panel
    { const hx = x => Math.min(smooth(354, 368, x), 1 - smooth(906, 919.5, x)), hy = y => Math.min(smooth(539, 547.5, y), 1 - smooth(586, 596, y)), g = (x, y) => { const p = f(x, y), n = V(0, p.y + 3.66, p.z).normalize(); return p.addScaledVector(n, (4.6 * Math.min(hx(x), hy(y)) + .05) * S); }, gx = [...range(354, 370, 10), ...range(380, 895, 40), ...range(904, 919.5, 10)], gy = [...range(539, 548, 7), ...range(551, 583, 8), ...range(586, 596, 7)];
      k.grid('array', gx.map(x => gy.map(y => g(x, y)))); strip(k, 'seam', f, path(soft(box(353, 920.5, 538, 597), 8), true), 1.3, true); strip(k, 'seam', g, path(soft(box(369.5, 904.5, 548, 585.5), 4), true), .9, true); for (const x of [448, 542, 636, 730, 824]) strip(k, 'seam', g, dense([x, 549], [x, 585], 3), .8); for (let x = 376; x < 904; x += 13.2) for (const y of [543, 591]) patch(k, 'hole', g, oval(x, y, .55, .55, 8), .2); }
    // edge of the walkway on the casing
    const dk = (...p) => strip(k, 'seam', top, path(p.map(([x, z]) => [x, s * z])), .9); dk([316, 17], [345, 38], [470, 40], [1240, 40], [1330, 38], [1452, 40], [1470, 22]); dk([345, 34], [470, 36], [1240, 36], [1330, 34], [1448, 34]); dk([345, 34], [345, 38]);
  }
  // ---- casing: rescue seat, hatches, mooring gear
  k.lathe('sail', 1036, 0, [[40, 482], [51, 470], [53, 455], [53, 446.4], [51.6, 444.6], [47, 443.6], [46.4, 443.9], [45.4, 443.9], [44.8, 443.5], [34, 443.3], [33.4, 443.6], [32.4, 443.6], [31.8, 443.2], [.01, 443]], 96);
  { const flat = (x, z) => P(x, 443, z), F = fr(1036, 443, 0); strip(k, 'seam', flat, path(soft(box(1012, 1060, -9, 9), 6), true), 1, true); strip(k, 'seam', flat, oval(1036, 0, 33, 33, 72), 1, true); strip(k, 'seam', flat, oval(1036, 0, 45.8, 45.8, 80), 1, true); N.bx(q, 'panel', F, -.82, .82, 0, .035, -.27, .27, .02); for (const e of [-1, 1]) N.hoop(fino, 'steel', F, [e * .45, .06, 0], .13, .016, 'u', 18); N.bolts(fino, F, [0, 0, 0], 1.55, 28, .024, .02, 'panel'); }
  const deckBox = (x0, x1, z0, z1, r = 3, m = 'panel') => { const p = path(soft(box(x0, x1, z0, z1), r), true); if (m) patch(k, m, top, p, .12); strip(k, 'seam', top, p, .9, true); };
  deckBox(405, 433, -9, 9, 5); deckBox(352, 372, -8, 8, 5); deckBox(1392, 1412, -10, 10, 4); deckBox(1104, 1122, 6, 16, 3); deckBox(1126, 1146, -16, -6, 3); deckBox(1080, 1106, 20, 29, 3); deckBox(1080, 1106, -29, -20, 3); deckBox(1360, 1384, 14, 24, 3); deckBox(1360, 1384, -24, -14, 3); deckBox(850, 884, -8, 8, 5);
  patch(k, 'panel', top, oval(1231, 0, 21, 21, 48), .1); strip(k, 'seam', top, oval(1231, 0, 21, 21, 48), 1, true);
  for (const [x0, x1] of [[1512, 1552], [1560, 1580]]) deckBox(x0, x1, -19, 19, 1.5);
  for (const [x, z] of [[412, 21], [424, 21], [1088, 14], [1100, 14], [1372, 30], [1382, 30], [1000, 28], [990, 28]]) for (const s of [1, -1]) { strip(k, 'seam', top, oval(x, s * z, 3.6, 3.6, 20), .8, true); patch(k, 'hole', top, oval(x, s * z, .9, .9, 10), .3); }
  for (const x of [300, 312, 324, 1424, 1436]) for (const s of [1, -1]) patch(k, 'hole', top, oval(x, s * 9, 1.4, 1.4, 14), .2);
  strip(k, 'seam', top, dense([285, 0], [345, 0]), 1.6);
  for (const x of [1418, 1430, 1442, 1454, 1466]) for (const s of [1, -1]) deckBox(x, x + 8, Math.min(s * 5, s * 17), Math.max(s * 5, s * 17), 1, 'hole'); // exhaust gratings
  for (const [x, z] of [[392, 27], [962, 27], [1148, 27], [1345, 25]]) for (const s of [1, -1]) { const F = fr(x, deckAt(x, z) + .3, s * z); N.bx(q, 'panel', F, -.36, .36, 0, .04, -.13, .13, .015); for (const e of [-.18, .18]) N.cy(q, 'light', F, [e, .02, 0], [e, .17, 0], .05, .05, 16); N.cy(q, 'light', F, [-.32, .17, 0], [.32, .17, 0], .036, .036, 12); for (const a of [-.31, .31]) for (const b of [-.09, .09]) N.cy(fino, 'steel', F, [a, .04, b], [a, .055, b], .015, .015, 6); }
  { const d = fr(1480, deckAt(1480, 0), 0); N.pipe(fino, 'steel', d, [[0, 0, 0], [0, .5, 0]], .025, 8); }

  // ---- sail
  { const us = [...range(0, 1, 12).map(v => .2 * v * v), ...range(.24, 1, 26)], half = (y, w) => us.map(u => { const x = lerp(551, rear(Math.max(y, 331)), u); return [x, w(x, y)]; });
    for (const s of [1, -1]) { k.grid('sail', [450, 446, 442, 439, 436, 433, 425, 400, 370, 345, 331].map(y => half(y, sailW).map(([x, z]) => P(x, y, s * z)))); k.grid('sail', range(0, PI / 2, 12).map(a => us.map(u => { const x = lerp(551, 785.4, u), H = 331 - roofY(x); return P(x, 331 - H * Math.sin(a), s * bodyW(u) * Math.cos(a)); }))); }
    k.grid('sail', [450, 436, 400, 331].map(y => [1, -1].map(s => P(rear(y), y, s * sailW(rear(y), y)))));
    // fillet on the casing ahead of the sail
    { const xr = range(510, 562, 22), rows = xr.map(x => { const t = (x - 510) / 41, h = 445.5 - 25 * clamp(t, 0, 1.2) ** 1.7, w = 2 + 14 * Math.min(1, t) ** 1.2; return range(-1, 1, 20).map(v => P(x, lerp(446.5, h, (1 - Math.abs(v)) ** 1.3 * .85 + .15 * (1 - v * v)), v * w)); }); k.grid('sail', rows); }
    for (const s of [1, -1]) { const f = sailS(s), line = (...p) => strip(k, 'seam', f, path(p), .9), loop = (p, r = 2, m) => { const o = path(soft(p, r), true); if (m) patch(k, m, f, o, .1); strip(k, 'seam', f, o, .9, true); };
      line([553, 331.5], [784, 331.5]); line([631, 319], [631, 443]); line([722, 319], [722, 443]); line([631, 319], [722, 319]); line([631, 351], [722, 351]); line([722, 345], [787, 345]); line([631, 409], [799, 409]); line([590, 435], [803, 435]); line([596.5, 443], [596.5, 388], [621, 377], [621, 366], [606, 358]); line([555, 388], [596, 388]); line([554, 358], [592, 358]); line([592, 318], [592, 333], [631, 333]); line([582.5, 349], [582.5, 357]);
      loop(box(609, 624.5, 403.5, 431.5), 3, 'panel'); loop(box(563.5, 570.5, 414.5, 427.5), 1.5, 'hole'); loop(box(590.5, 620.5, 346.5, 354.5), 3.9, 'array'); loop(box(748, 758.5, 332.8, 343.8), 1, 'hole'); loop(box(765.5, 781, 333, 343.6), 1, 'hole'); loop(box(773, 788.5, 346, 368.5), 1); loop(box(781.5, 796, 421.5, 435.5), 1, 'panel');
      for (const [y, a, b] of [[332.5, 552.4, 563], [350.5, 552.2, 562]]) loop(box(a, b, y - 2.4, y + 2.4), 2, 'glass');
      { const c = f(616, 417.5), F = N.frame(c, 0, M), W = (a, b = 0, e = 0) => F(a, e, s * b); W.s = M; N.pipe(fino, 'steel', W, [[-.18, 0, -.2], [-.18, .07, -.2], [-.18, .07, .2], [-.18, 0, .2]], .013, 8); for (let y = -.5; y <= .5; y += .5) N.bx(fino, 'light', W, .2, .3, 0, .03, y - .05, y + .05, .008); }
      // sail planes with the grip lattice on top
      const le = z => lerp(559.5, 567, (z - 20) / 58) + 6 * Math.max(0, (z - 72) / 6) ** 2, te = z => lerp(616, 606, (z - 20) / 58) - 4 * Math.max(0, (z - 73) / 5) ** 2, th = z => (4.2 + 4.6 * Math.max(0, 1 - (z - 25) / 13) ** 2) * rounded(78, 5)(z), pt = (x, z, e) => P(x, 371.3 - e * th(z) * thick(clamp((x - le(z)) / (te(z) - le(z)), 0, 1)), s * z), zs = ends(16, 78, 5);
      for (const e of [1, -1]) k.grid('sail', zs.map(z => FOIL.map(c => pt(lerp(le(z), te(z), c), z, e)))); k.grid('sail', [1, -1].map(e => FOIL.map(c => pt(lerp(le(78), te(78), c), 78, e))));
      const lat = (u, v) => { const z = lerp(37, 72, v / 10), x = lerp(le(z) + 6, te(z) - 5, u / 10); return pt(x, z, 1); }, up = (p, w = .7) => { for (let i = 0; i < p.length - 1; i++) { const a = lat(...p[i]), b = lat(...p[i + 1]), t = b.clone().sub(a).normalize().cross(V(0, 1, 0)).multiplyScalar(w * S / 2); a.y += .012; b.y += .012; k.quad('grip', a.clone().add(t), b.clone().add(t), b.clone().sub(t), a.clone().sub(t)); } };
      for (let i = -10; i <= 10; i += 2) for (const m of [1, -1]) { const p = range(0, 10, 10).map(v => [v, m > 0 ? v + i : 10 - v + i]).filter(([, v]) => v >= 0 && v <= 10); if (p.length > 1) up(p); } up(dense([0, 0], [10, 0], 1)); up(dense([0, 10], [10, 10], 1)); up(dense([0, 0], [0, 10], 1)); up(dense([10, 0], [10, 10], 1));
      k.cyl(s > 0 ? 'lampG' : 'lampR', f(600, 341), f(600, 341).add(V(0, 0, s * .06)), 1.6, 1.3, 16);
    }
    // bridge hatch and its cover
    { const y0 = roofY(612), F = fr(611, y0 - .2, 0); N.bx(q, 'panel', F, -.62, .62, -.34, .05, -.4, .4, .05); N.bx(q, 'light', F, -.5, .5, .04, .085, -.3, .3, .04); for (let i = 0; i < 7; i++) N.bx(q, 'hole', F, -.42 + i * .13, -.36 + i * .13, .08, .095, -.24, .24, .01); for (const e of [-1, 1]) for (const f of [-.55, 0, .55]) N.cy(fino, 'steel', F, [f, .045, e * .35], [f, .07, e * .35], .02, .02, 6); }
    k.cyl('white', P(784, 338), P(787.6, 338), 1.5, 1.2, 14); // stern light
  }

  // ---- masts: they slide into the sail
  const g = new Kit('mastiles');
  { const mast = (x, z, y, r) => { const p = sailTop(x, z), o = oval(x, z, r + 2.6, r + 2.2, 32); k.grid('dark', [1, 0].map(e => [...o, o[0]].map(([a, b]) => { const c = sailTop(a, b); c.y += e ? .045 : -1.5; return c; }))); patch(k, 'hole', sailTop, o, .25); strip(k, 'panel', sailTop, o, .9, true, .5); post(g, 'mast', x, z, [[r, 440], [r, y + 18], [r * .8, y]], 32); return WL - p.y / S; };
    mast(642, -9.5, 281, 5); post(g, 'head', 642, -9.5, [[4.2, 281], [5.2, 279], [5.2, 267], [4, 265]], 28); g.cyl('head', P(642, 273, -9.5), P(635, 273, -9.5), 4, 3.6, 24); g.cyl('glass', P(635.2, 273, -9.5), P(634.8, 273, -9.5), 2.9, 2.9, 24); g.cyl('head', P(642, 269, -9.5), P(648, 269, -9.5), 1.8, 1.8, 14);
    mast(642, 9.5, 273, 5); g.loft('head', box(636, 648, 4, 15).map(([x, z]) => P(x, 273, z)), box(637.5, 646, 5.5, 13.5).map(([x, z]) => P(x, 263.5, z))); g.quad('glass', P(636.4, 271, 6), P(636.4, 271, 13), P(637.3, 265.5, 12.4), P(637.3, 265.5, 6.6));
    mast(661, -9.5, 274, 5.2); post(g, 'head', 661, -9.5, [[4.6, 274], [5.7, 273], [5.7, 266], [5, 265]], 32); g.ball('radome', P(661, 265.4, -9.5), 4.9, .85);
    mast(661, 9.5, 262, 5.4); post(g, 'head', 661, 9.5, [[4.6, 262], [5.7, 261], [5.7, 255], [4.2, 254]], 32); post(g, 'radome', 661, 9.5, [[3, 254.4], [3, 250.5], [.4, 247.5]], 24); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.cyl('hole', P(661 + Math.cos(a) * 5.5, 258, 9.5 + Math.sin(a) * 5.5), P(661 + Math.cos(a) * 5.85, 258, 9.5 + Math.sin(a) * 5.85), .8, .8, 10); }
    mast(678.5, 0, 280, 4.2); g.ball('radome', P(678.5, 277, 0), 3.9, 1.05); mast(696, 0, 288, 3.8); post(g, 'head', 696, 0, [[3.4, 288.2], [3.4, 286], [2, 285]], 20); mast(713.5, 0, 280, 4); post(g, 'radome', 713.5, 0, [[3.3, 280.2], [3.3, 278], [.6, 273.5]], 24);
    mast(731, 0, 270, 4.2); post(g, 'head', 731, 0, [[2.6, 270.2], [2.6, 264]], 18); g.cyl('head', P(731, 265.5, -5), P(731, 265.5, 5), 1.7, 1.7, 14); }
  const mastiles = g.done(sub); let first = true, moving = false, h = 1;
  const tick = (dt, st) => { const to = +!!st.mastiles; h = first ? to : to > h ? Math.min(to, h + dt / 2.4) : Math.max(to, h - dt / 2.4); first = false; moving = h !== to; mastiles.position.y = (smooth(0, 1, h) - 1) * 62 * S; };

  // ---- tail
  tail(k);
  { const r = new Kit('helice', P(1766, 551.5)), R = 38.5; turned(r, 'bronze', [[1754, 2], [1754, 11], [1760, 9.8], [1772, 7.8], [1780, 6.2], [1786, 5.2], [1789.5, 4.6], [1790.5, 3.6], [1790.5, 0]], 48); turned(r, 'steel', [[1790.4, 2.4], [1791.4, 2.2], [1791.4, 0]], 24);
    const cs = range(-.5, .5, 14), chord = curve([[0, 17], [.3, 25], [.6, 31], [.8, 29], [.92, 20], [.98, 10], [1, 2]]), pitch = v => lerp(1.1, .62, v), vs = [...range(0, .85, 14), .9, .94, .97, .99, 1];
    for (let i = 0; i < 6; i++) { const at = (v, c, e) => { const rr = lerp(6.5, R, v), w = chord(v), a = i / 6 * TAU + .26 + .68 * v ** 1.7 + c * w * Math.cos(pitch(v)) / rr, x = 1766 + 4 * v * v + c * w * Math.sin(pitch(v)) + e * (1.5 * (1 - v) + .32) * Math.sqrt(Math.max(0, 1 - 4 * c * c)); return P(x, 551.5 - Math.cos(a) * rr, -Math.sin(a) * rr); }; for (const e of [1, -1]) r.grid('bronze', vs.map(v => cs.map(c => at(v, c, e)))); }
    spin.push([r.done(sub), 'x', 1.6]); }
  k.done(sub); q.done(sub); const edges = creaseLines(sub); fino.done(sub);
  return { group: sub, spin, edges, tick, busy: () => moving };
}
