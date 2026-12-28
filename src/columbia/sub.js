// Columbia-class submarine. Sizes were recovered from nine reference pictures by solving the camera of each one, in metres:
// x = metres aft of the edge of the bow dome's nose, y = height above the hull axis, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, smooth, curve, patched, std, makeKit, creaseLines } from '../comun/kit.js';
export const S = .82, X0 = 84, WL = 1.7; // WL: height of the sea on the hull when it sails on the surface
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, (y - WL) * S, z * S);
const V = (...a) => new T.Vector3(...a), PI = Math.PI, TAU = PI * 2, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const HX = 55.1, HP = 3.4, HZ = 2.05, HR = 1.16; // missile hatches: first centre, pitch, offset from the centreline, bore

// ---- paint: black above, red below, plating rings, scuffs, and the open bores of the hatches cut out
const f = v => v.toFixed(4);
const SKIN = `
 float mx=${f(X0)}-vP.x/${f(S)},my=vP.y/${f(S)}+${f(WL)},mz=vP.z/${f(S)};
 if(my>5.){float hi=clamp(floor((mx-${f(HX)})/${f(HP)}+.5),0.,7.);if(length(vec2(mx-${f(HX)}-hi*${f(HP)},abs(mz)-${f(HZ)}))<${f(HR)})discard;}
 float an=atan(mz,my),px=max(length(dFdx(vP)),length(dFdy(vP)))/${f(S)};vec2 q=vec2(mx,an*6.7);
 vec3 blk=diffuseColor.rgb,red=vec3(.155,.032,.022);
 float n=vn(q*.3)*.5+vn(q*1.3)*.3+vn(q*7.)*.2*(1.-smoothstep(.05,.3,px));
 blk*=.72+.56*n;red*=.74+.5*n;
 float band=smoothstep(.35,.8,my/6.7)*(1.-smoothstep(.75,.95,my/6.7))+.55*smoothstep(.0,.25,my/6.7)*(1.-smoothstep(.3,.6,my/6.7));
 float sc=smoothstep(.56,.86,vn(vec2(mx*.32,my*.5))*.6+vn(vec2(mx*2.6,my*.7+9.))*.4);blk=mix(blk,vec3(.115,.112,.095),sc*band*.55);
 red=mix(red,vec3(.05,.03,.022),smoothstep(.55,.9,vn(vec2(mx*1.4,my*.25+3.)))*.35);
 float w=max(fwidth(my),.004),r=smoothstep(w,-w,my+.1);diffuseColor.rgb=mix(blk,red,r);
 float sx=abs(fract(mx/6.8+.27)-.5)*6.8,sa=min(abs(abs(an)-.98),abs(abs(an)-1.9))*6.7;float ln=1.-smoothstep(.03,.03+px*1.2,sx);
 diffuseColor.rgb*=1.-.4*ln*(1.-smoothstep(.25,.9,px));
 vec2 tl=abs(fract(q/vec2(.85,.62))-.5)*vec2(.85,.62);float gr=1.-smoothstep(.0,.02+px,.5*min(.85,.62)-max(tl.x-.115,tl.y));diffuseColor.rgb*=1.-.1*gr*(1.-smoothstep(.04,.2,px));
 roughnessFactor=clamp(roughnessFactor+(n-.5)*.3-.1*sc*band,.25,1.);`;
const SMOKE = ' diffuseColor.rgb*=.8+.4*vn(vP.xy*1.7+vP.z);';
export const mats = {
  skin: patched(std(0x23262a, .58, .08), SKIN), fin: patched(std(0x24272b, .56, .1), SMOKE), lid: patched(std(0x292c2f, .56, .1), SMOKE), dome: std(0x7d8180, .27, .12), plug: std(0x64705f, .45, .15), bore: std(0x2f342c, .6, .2), cell: std(0x767c63, .5, .25), hole: std(0x040505, .8),
  dark: std(0x101214, .6, .2), mast: std(0x3f4345, .45, .3), steel: std(0x6a6f70, .4, .4), blade: std(0x4a4433, .55, .45), hub: std(0x4a4434, .42, .5), seam: std(0x0b0c0d, .9), chalk: std(0x5f6363, .8), white: std(0xe6e9e6, .6), lampG: std(0x20ff60, .4, 0, { emissive: 0x10e050, emissiveIntensity: .8 }), lampR: std(0xff3020, .4, 0, { emissive: 0xff2010, emissiveIntensity: 1 })
};
const Kit = makeKit(P, S, mats);

// ---- lines of the hull and of the raised deck
const rTail = curve([[24, 6.7], [116, 6.7], [128.5, 6.54], [137, 6.05], [146, 4.95], [154, 3.55], [160, 2.45], [163.5, 1.75]]), rBow = curve([[0, 0], [.7, 1.74], [1.32, 3.13], [1.844, 4.11], [2.627, 5.3], [3.302, 6.03], [3.924, 6.45], [4.405, 6.63], [4.94, 6.7]]); // the bow runs on the root of the distance, so the nose is round
export const rad = x => x < 24 ? rBow(Math.sqrt(Math.max(0, x + .4))) : rTail(x);
const ty = curve([[11, 5.7], [15, 6.35], [20, 6.88], [24, 7.27], [28, 7.6], [34, 7.7], [45, 7.72], [80, 7.8], [104, 7.76], [112, 7.62], [118, 7.36], [122, 6.98], [125, 6.6], [128.5, 6.05]]);
const tw = curve([[11, .3], [15, .9], [20, 1.75], [26, 2.65], [33, 3.2], [40, 3.3], [108, 3.3], [114, 3], [118, 2.6], [122, 2.05], [126, 1.5], [128.5, .9]]), tf = curve([[11, 1], [15, 2], [20, 3.15], [27, 4.2], [33, 4.65], [40, 4.82], [94, 4.8], [109, 4.45], [118, 3.7], [122, 2.95], [128.5, 1.6]]);
const hullY = (x, z) => Math.sqrt(Math.max(0, rad(x) ** 2 - z * z));
const humpY = (x, z) => { if (x < 11 || x > 128.5) return -9; const a = Math.abs(z), w = tw(x), h = ty(x), e = w - .45; return a < e ? h : a < w + .25 ? h - .5 * ((a - e) / .7) ** 2 : lerp(h - .5, hullY(x, tf(x)) - .15, (a - w - .25) / (tf(x) - w - .25)); };
export const deckY = (x, z) => Math.max(hullY(x, z), humpY(x, z));
const top = (x, z) => P(x, deckY(x, z), z), side = s => (x, y) => P(x, y, s * Math.sqrt(Math.max(0, rad(x) ** 2 - y * y)));
const away = p => V(0, p.y + WL * S, p.z).normalize();
// thin strip of paint laid along a path on a surface
function strip(k, m, sf, pts, w, closed = false, off = .018) {
  const p = pts.map(q => sf(...q)), n = p.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], [u, v] = pts[i], c = p[i], N = sf(u + .05, v).sub(c).cross(sf(u, v + .05).sub(c)).normalize(); if (N.dot(away(c)) < 0) N.negate(); const t = b.clone().sub(a).normalize().cross(N).multiplyScalar(w * S / 2), o = c.clone().addScaledVector(N, off * S); L.push(o.clone().add(t)); R.push(o.clone().sub(t)); }
  for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; k.quad(m, L[i], L[j], R[j], R[i]); }
}
const arc = (x, z, r, a0 = 0, a1 = TAU, n = 40) => range(a0, a1, n).map(a => [x + Math.cos(a) * r, z + Math.sin(a) * r]), dense = (a, b, st = 1.2) => range(0, 1, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st))).map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
// solid turned around an axis parallel to the keel
const turned = (k, m, prof, seg = 64, y0 = 0, z0 = 0) => k.grid(m, prof.map(([x, r]) => range(0, TAU, seg).map(a => P(x, y0 + Math.cos(a) * r, z0 + Math.sin(a) * r))));
// upright turned solid: [[r, y], ...]
const post = (k, m, x, z, prof, seg = 28) => { for (let i = 0; i < prof.length - 1; i++) { const [a, b] = [prof[i], prof[i + 1]]; if (Math.abs(a[1] - b[1]) > 1e-4) k.cyl(m, P(x, a[1], z), P(x, b[1], z), a[0], b[0], seg); } };
// closed wing section, xa aft, xf forward, thickness t, blunt nose
const FOIL = [...range(0, 1, 12)].map(u => u * u), thick = u => 1.55 * Math.sqrt(u) * (1 - u) + .55 * u * (1 - u) + .12 * u;

function decal(list, w, h, x, s, y0, step) { // white draft marks painted on the plating
  const c = document.createElement('canvas'), px = 128; c.width = 256; c.height = px * list.length; const g = c.getContext('2d'); g.fillStyle = '#dfe3e0'; g.font = '700 118px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; list.forEach((t, i) => g.fillText(t, 128, px * (i + .54)));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const v = [], uv = [], ix = []; let k = 0; const sf = side(s);
  list.forEach((_, i) => { const y = y0 - i * step, r = rad(x), cy = Math.sqrt(1 - (y / r) ** 2); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const p = sf(x + a * w / 2, y + b * h / 2 * cy), n = away(p); p.addScaledVector(n, .025 * S); v.push(p.x, p.y, p.z); uv.push((s < 0 ? a : -a) * .5 + .5, 1 - (i + .5 - b * .5) / list.length); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; });
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals(); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; m.userData.m = 'net'; return m;
}

function fins(k) {
  for (const [sy, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const u = V(0, sy, sz).normalize(), n = V(0, sz * sy, -1).normalize(), R0 = 1.6, R1 = 8.48;
    const le = r => { const t = (r - R0) / (R1 - R0); return lerp(150.9, 155.8, t) - 1.9 * Math.max(0, 1 - (r - 2.6) / 1.5) ** 2 * (r < 4.1 ? 1 : 0); }, te = r => lerp(160.4, sy < 0 ? 159.9 : 160.1, (r - R0) / (R1 - R0)), th = r => lerp(.44, .23, (r - R0) / (R1 - R0));
    const pt = (r, c, side) => { const a = le(r), b = te(r), p = P(lerp(a, b, c), u.y * r, u.z * r); return p.addScaledVector(n, side * th(r) * thick(clamp(c, 0, 1)) * S * .95); };
    const slab = (rs, c0, c1) => { const cs = c0 === 0 ? FOIL.map(v => v * c1) : range(c0, c1, 6); for (const s of [1, -1]) k.grid('fin', rs.map(r => cs.map(c => pt(r, c, s)))); for (const r of [rs[0], rs[rs.length - 1]]) for (let i = 0; i < cs.length - 1; i++) k.quad('fin', pt(r, cs[i], 1), pt(r, cs[i + 1], 1), pt(r, cs[i + 1], -1), pt(r, cs[i], -1)); for (const c of [cs[0], cs[cs.length - 1]]) for (let i = 0; i < rs.length - 1; i++) k.quad('fin', pt(rs[i], c, 1), pt(rs[i + 1], c, 1), pt(rs[i + 1], c, -1), pt(rs[i], c, -1)); };
    slab(range(R0, 7.45, 12), 0, .6); slab([7.45, 7.7, 8.1, R1], 0, .6); slab([7.62, 8, R1], .6, 1); slab([6.9, 7.2, 7.55], .52, .6 + .06); slab(range(2.7, 7.5, 6), .625, 1);
    for (const s of [1, -1]) { k.quad('seam', pt(2.7, .598, s), pt(7.5, .598, s), pt(7.5, .628, s), pt(2.7, .628, s)); }
    if (sy < 0) { const c = P(0, u.y * 8.05, u.z * 8.05), a = P(157.2, 0), b = P(161.2, 0); k.cyl('fin', V(a.x, c.y, c.z), V(b.x, c.y, c.z), .3, .3, 24); k.ball('fin', V(a.x, c.y, c.z), .3, 1, 1.8); k.cyl('steel', V(b.x, c.y, c.z), V(b.x - .02, c.y, c.z), .25, .25, 24); }
  }
}

export function buildSub() {
  const sub = new T.Group(), k = new Kit('casco'), spin = [];
  // ---- pressure hull, bow dome and raised deck
  const xs = [...range(1.844, 4.94, 26).map(v => v * v - .4), ...range(26, 116, 60), ...range(117.5, 163.5, 46)], ring = x => range(0, TAU, 128).map(a => P(x, Math.cos(a) * rad(x), Math.sin(a) * rad(x)));
  k.grid('skin', xs.map(ring)); k.grid('dome', range(0, 1.844, 22).map(v => ring(v * v - .4))); turned(k, 'seam', [[2.96, 4.115], [3.04, 4.13]], 128);
  const cut = x => { const w = tw(x), h = ty(x), e = w - .45, foot = tf(x), fy = hullY(x, foot) - .15, half = [...range(0, e, 6).map(z => [z, h]), ...range(.12, 1, 7).map(t => [e + .7 * t, h - .5 * t * t]), ...range(.12, 1, 7).map(t => [lerp(w + .25, foot, t), lerp(h - .5, fy, t)])]; return [...half.slice(1).reverse().map(([z, y]) => P(x, y, -z)), ...half.map(([z, y]) => P(x, y, z))]; };
  k.grid('skin', [...range(11, 34, 34), ...range(36, 106, 40), ...range(107, 128.5, 34)].map(cut));
  // fairings that run aft from the end of the deck
  for (const s of [1, -1]) { const c = range(0, 1, 40).map(t => { const x = lerp(121.4, 146, t), z = lerp(2.72, 2.35, t); return [x, hullY(x, z) + .06, s * z]; }), r = t => .4 * Math.min(1, Math.sqrt(Math.max(0, 1 - t) * 14)) + .001; k.grid('skin', c.map(([x, y, z], i) => range(0, TAU, 16).map(a => P(x, y + Math.cos(a) * r(i / 40), z + Math.sin(a) * r(i / 40) * 1.1)))); }
  // ---- deck markings
  const line = (a, b, w = .05, m = 'chalk') => strip(k, m, top, dense(a, b), w);
  line([45.6, 0], [81.1, 0], .06); line([82.8, 0], [117.2, 0], .06);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; strip(k, 'white', top, arc(44.74, 0, .62, a + .1, a + .68, 6), .1); } for (const [a, b] of [[1, 1], [1, -1]]) for (const s of [1, -1]) line([44.74 + s * .1 * a, s * .1 * b], [44.74 + s * .33 * a, s * .33 * b], .1, 'white');
  for (const x of [81.95, 118.03]) { strip(k, 'chalk', top, arc(x, 0, .7, 0, TAU, 48).slice(0, -1), .05, true); strip(k, 'chalk', top, arc(x, 0, .3, 0, TAU, 24).slice(0, -1), .035, true); for (const a of [.6, 2.7, 4.8]) line([x + Math.cos(a) * .1, Math.sin(a) * .1], [x + Math.cos(a) * .52, Math.sin(a) * .52], .04); }
  for (const x of [49.6, 88.6, 95.4, 102.2, 109]) line([x, -4.2], [x, 4.2], .05, 'seam'); for (const x of [131.6, 138.4]) line([x, -2.1], [x, 2.1], .05, 'seam'); line([113, -1.9], [126, -1.1], .04, 'seam'); line([113, 1.9], [126, 1.1], .04, 'seam');
  for (const s of [1, -1]) { // walkway edge around the sail, lights, tie-down plates
    for (const [a, b] of [[[19.6, .95], [26.3, 1.75]], [[26.3, 1.75], [27.1, 1.3]], [[27.1, 1.3], [40.4, 1.5]], [[40.4, 1.5], [40.4, .9]], [[40.4, .9], [43.6, .75]]]) line([a[0], s * a[1]], [b[0], s * b[1]], .05);
    const lamp = (x, z, l, w) => { const g = [[x - l, z - w], [x + l, z - w], [x + l, z + w], [x - l, z + w]].map(q => top(q[0], s * q[1])).map(p => p.addScaledVector(away(p), .035 * S)); k.quad('white', ...g); }; lamp(15.4, 2.2, .16, .26); lamp(122.2, 1.92, .2, .13); lamp(138.2, .26, .13, .09); lamp(159, .42, .2, .14);
    for (const [x, z] of [[13.2, .85], [18.4, .95], [16.4, 1.15]]) { strip(k, 'chalk', top, arc(x, s * z, .24, 0, TAU, 20).slice(0, -1), .05, true); strip(k, 'seam', top, arc(x, s * z, .1, 0, TAU, 12).slice(0, -1), .1, true); }
    // torpedo tube shutters, two on each flank
    const sf = side(s), door = (x0, x1, yt, yb, m) => { const c = (yt + yb) / 2, h = (yt - yb) / 2, o = [...dense([x1, yb], [x1, yt], .3), ...dense([x1, yt], [x0 + h * 1.5, yt], .5), ...range(PI / 2, PI * 1.5, 16).slice(1, -1).map(a => [x0 + h * 1.5 + Math.cos(a) * h * 1.5, c + Math.sin(a) * h]), ...dense([x0 + h * 1.5, yb], [x1, yb], .5)].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > .02); strip(k, m, sf, o.slice(0, -1), .09, true); }; door(12.6, 17.9, -.75, -1.95, 'seam'); door(15.4, 20.4, -2.75, -3.75, 'seam');
  }
  strip(k, 'chalk', top, [...arc(23, 0, 1, -PI / 2, PI / 2, 20), ...dense([22.4, 1], [21.4, 1], .4), ...dense([21.4, .7], [21.4, -.7], .4), ...dense([21.4, -1], [22.4, -1], .4)], .06, true); strip(k, 'chalk', top, arc(22.8, 0, .36, 0, TAU, 28).slice(0, -1), .06, true); strip(k, 'seam', top, arc(22.8, 0, .16, 0, TAU, 16).slice(0, -1), .16, true);
  k.cyl('dark', P(13, 6.1), P(13, 6.78), .34, .32, 28); k.ball('dark', P(13, 6.78), .32, 1.1);
  for (const s of [1, -1]) { sub.add(decal(['42', '40', '38', '36', '34', '32', '30', '28', '26', '24', '22', '20'], .62, .34, 18.2, s, 5.15, .46), decal(['36', '34', '32', '30', '28', '26'], .56, .3, 70.55, s, 4.06, .61), decal(['38', '36', '34', '32', '30', '28', '26', '24'], .56, .3, 128.55, s, 5.3, .6)); }

  // ---- missile tubes and their hinged covers
  const lids = [];
  for (let i = 0; i < 16; i++) {
    const s = i < 8 ? 1 : -1, x = HX + (i % 8) * HP, z = s * HZ, y = ty(x), depth = y - 1.6;
    { const o = range(0, TAU, 48).map(q => [x + Math.cos(q) * (HR + .015), z + Math.sin(q) * (HR + .015)]); k.grid('bore', [o.map(([u, v]) => P(u, deckY(u, v) - .01, v)), o.map(([u, v]) => P(u, depth, v))]); } strip(k, 'dark', top, arc(x, z, HR + .05, 0, TAU, 40).slice(0, -1), .1, true, .01);
    k.cyl('cell', P(x, depth - .2, z), P(x, depth, z), HR + .06, HR + .06, 40); for (let j = 0; j < 7; j++) { const a = j * PI / 3 + PI / 6, r = j ? .72 : 0, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r; k.cyl('cell', P(cx, depth, cz), P(cx, depth + .14, cz), .36, .34, 24, false); k.cyl('hole', P(cx, depth, cz), P(cx, depth + .02, cz), .32, .32, 24); }
    // cover: round towards the centreline, straight at the hinge
    const hy = y + .02, hz = s * 3.36, g = new Kit('tapa', P(x, hy, hz)), bend = v => v > 2.85 ? -.5 * ((v - 2.85) / .7) ** 2 : 0, vs = [...range(0, PI / 2, 14).map(t => HZ - 1.34 * Math.cos(t)), ...range(HZ + .2, 3.36, 9)], half = v => v < HZ ? Math.sqrt(Math.max(0, 1.34 ** 2 - (HZ - v) ** 2)) : 1.34, face = o => vs.map(v => range(-1, 1, 12).map(u => P(x + u * half(v), hy + o + bend(v), s * v))), up = face(.035), dn = face(-.16);
    g.grid('lid', up); g.grid('lid', dn); for (const j of [0, 12]) g.grid('lid', up.map((r, n) => [r[j], dn[n][j]])); g.grid('lid', up[vs.length - 1].map((q, n) => [q, dn[vs.length - 1][n]]));
    strip(k, 'seam', top, [...range(PI, TAU, 28).map(q => [x + Math.cos(q) * 1.37, s * (HZ + Math.sin(q) * 1.37)]), [x + 1.37, s * 2.5], [x + 1.37, s * 2.9], [x + 1.37, s * 3.15], [x + 1.37, s * 3.38]], .05); strip(k, 'seam', top, [2.05, 2.5, 2.9, 3.15, 3.38].map(v => [x - 1.37, s * v]), .05); strip(k, 'seam', top, dense([x - 1.37, s * 3.39], [x + 1.37, s * 3.39], .5), .05);
    g.cyl('plug', P(x, hy - .17, z), P(x, hy - .42, z), 1.08, 1.02, 40); g.cyl('lid', P(x, hy - .42, z), P(x, hy - .425, z), .82, .82, 36); g.cyl('plug', P(x, hy - .42, z), P(x, hy - .46, z), .72, .7, 36); for (const e of [-.62, .62]) { const q = (y, z0, z1) => [P(x + e - .1, y, s * z1), P(x + e + .1, y, s * z1), P(x + e + .1, y, s * z0), P(x + e - .1, y, s * z0)]; g.loft('lid', q(hy - .4, 2.75, 3.05), q(hy - .15, 2.65, 3.12)); }
    lids.push({ g: g.done(sub), s, four: i % 8 > 5, wait: (i % 8) * .09, a: 0 });
  }
  const goal = (l, st) => +(st.todas || (st.tapas && l.four)); let moving = false, first = true;
  const tick = (dt, st) => { moving = false; for (const l of lids) { const to = goal(l, st); if (first) l.a = to; if (l.to !== to) { l.to = to; l.t = first ? 0 : l.wait; } if (l.a !== to) { moving = true; if ((l.t -= dt) <= 0) l.a = to > l.a ? Math.min(to, l.a + dt / 1.6) : Math.max(to, l.a - dt / 1.6); } l.g.rotation.x = l.s * smooth(0, 1, l.a) * 1.6; } first = false; };

  // ---- sail
  { const F = [0, .004, .015, .035, .065, .1, .15, .22, .32, .45, .6, .75, .88, 1], wid = u => u < .22 ? Math.sqrt(1 - ((.22 - u) / .22) ** 2) : u < .5 ? 1 : lerp(1, .1, ((u - .5) / .5) ** 1.25), sec = (y, ins = 0, fw = 0) => { const a = 28.05 - fw + ins, b = 39.2 - ins * .5, h = 1.18 - ins + fw * .22, L = F.map(u => [lerp(a, b, u), wid(u) * h]); return [...L.slice(1).reverse().map(([x, z]) => P(x, y, -z)), ...L.map(([x, z]) => P(x, y, z))]; };
    const yt = 15.72, rows = [6.6, 7.2, 7.6, 7.9, 8.3, 8.8, 9.5, 11, 13, 14.6, 15.25].map(y => sec(y, 0, 1.05 * Math.max(0, 1 - (y - 7.2) / 2.1) ** 2.2)); for (let i = 1; i <= 6; i++) { const a = i / 6 * PI / 2; rows.push(sec(15.25 + Math.sin(a) * (yt - 15.25), (1 - Math.cos(a)) * .46)); } k.grid('fin', rows);
    const cap = rows[rows.length - 1], n = F.length - 1; for (let i = 0; i < n; i++) k.quad('fin', cap[i], cap[i + 1], cap[2 * n - i - 1], cap[2 * n - i]); for (const r of [rows]) for (let i = 0; i < r.length - 1; i++) k.quad('fin', r[i][0], r[i + 1][0], r[i + 1][2 * n], r[i][2 * n]);
    // mast wells and small openings
    k.sym('hole', [[36, .5], [30.1, .62]], yt + .004, [[36, .5], [30.1, .62]], yt + .012); k.cyl('hole', P(28.0, 13.1), P(28.05, 13.1), .11, .11, 16);
    for (const s of [1, -1]) { k.cyl('dark', P(30.3, 13.87, s * 1.1), P(30.3, 13.87, s * 1.3), .2, .2, 20); k.ball(s > 0 ? 'lampG' : 'lampR', P(30.3, 13.87, s * 1.3), .12); for (let i = 0; i < 6; i++) k.cyl('hole', P(37.1 + i * .32, 15.02, s * .1), P(37.1 + i * .32, 15.02, s * (wid((37.1 + i * .32 - 28.05) / 11.15) * 1.18 + .012)), .075, .075, 12); strip(k, 'seam', (x, y) => P(x, y, s * wid((x - 28.05) / 11.15) * 1.185), [...dense([35.4, 8.2], [35.4, 11.2], .5), ...dense([36.6, 11.2], [36.6, 8.2], .5)], .035, false, .006);
      for (const x of [30.6, 33.9]) k.loft('dark', [P(x - .3, 15.45, s * 1), P(x + .3, 15.45, s * 1), P(x + .3, 15.45, s * 1.08), P(x - .3, 15.45, s * 1.08)], [P(x - .22, 16.3, s * 1.18), P(x + .22, 16.3, s * 1.18), P(x + .22, 16.3, s * 1.24), P(x - .22, 16.3, s * 1.24)]);
      // sail planes
      const pt = (t, c, e) => { const a = lerp(30.75, 31.62, t), b = lerp(34.9, 33.9, t), z = lerp(.9, 6, t); return P(lerp(a, b, c), 12.67 + e * lerp(.4, .23, t) * thick(c), s * z); }, ts = range(0, 1, 8); for (const e of [1, -1]) k.grid('fin', ts.map(t => FOIL.map(c => pt(t, c, e)))); k.grid('fin', [0, .35, .7, 1].map(v => FOIL.map(c => { const p = pt(1, c, 1).lerp(pt(1, c, -1), v); p.z += s * .16 * Math.sin(v * PI) * S; return p; }))); k.cyl('fin', P(32.7, 12.67, s * .9), P(32.7, 12.67, s * 1.3), .75, .6, 32); }
    // masts, from bow to stern
    post(k, 'dark', 29.4, 0, [[.1, 15.6], [.1, 17.3]]); { const r = range(0, 1, 12), lens = (y, q) => r.map(t => range(0, TAU, 28).map(a => P(29.4 + Math.cos(a) * .5 * t, y + q * (1 - t * t), Math.sin(a) * .96 * t))); k.grid('dark', lens(17.4, .34)); k.grid('mast', lens(17.4, -.14)); }
    for (const s of [1, -1]) { post(k, 'dark', 31.4, s * .54, [[.3, 15.5], [.28, 17.35]]); post(k, 'steel', 31.4, s * .54, [[.13, 17.3], [.13, 19.2]]); post(k, 'mast', 31.4, s * .54, [[.27, 19.1], [.27, 19.45], [.21, 19.5], [.29, 19.62], [.22, 19.9], [.29, 19.95], [.22, 20.22], [.27, 20.27], [.17, 20.65], [.08, 20.7], [.08, 20.92], [.05, 21.05]]); for (let i = 0; i < 6; i++) k.cyl('hole', P(31.4 + Math.cos(i * PI / 3) * .262, 19.28, s * .54 + Math.sin(i * PI / 3) * .262), P(31.4 + Math.cos(i * PI / 3) * .275, 19.28, s * .54 + Math.sin(i * PI / 3) * .275), .05, .05, 10); }
    post(k, 'dark', 33, -.48, [[.36, 15.5], [.34, 16.9]]); post(k, 'mast', 33, -.48, [[.24, 15.6], [.23, 19.5]]); post(k, 'steel', 33, -.48, [[.24, 19.45], [.3, 19.6], [.42, 20.6], [.4, 21], [.28, 21.22], [.05, 21.26]], 36);
    post(k, 'dark', 33.3, .5, [[.27, 15.5], [.25, 17.15]]); post(k, 'steel', 33.3, .5, [[.1, 17.1], [.1, 20], [.13, 20.02], [.13, 20.92]]); post(k, 'dark', 35.15, .3, [[.24, 15.5], [.24, 16.25], [.36, 16.3], [.38, 16.75], [.28, 16.98]]); post(k, 'dark', 37.03, 0, [[.13, 15.5], [.12, 15.9], [.055, 15.95], [.045, 21.85]]); k.ball('dark', P(37.03, 21.93), .11);
  }

  // ---- tail: X rudders and shrouded propulsor
  fins(k);
  { const seg = 72, duct = [[162.25, 2.92], [162.35, 3.02], [162.7, 3.09], [163.6, 3.06], [164.8, 2.88], [165.7, 2.7], [166.2, 2.58], [166.22, 2.54], [165.6, 2.56], [164.4, 2.68], [163.2, 2.78], [162.5, 2.84], [162.25, 2.92]]; turned(k, 'fin', duct, seg);
    turned(k, 'fin', [[163.4, 1.76], [163.9, 1.68], [163.9, .2]], seg);
    const vane = (kit, m, N, x0, x1, tw0, tw1, r0, r1, t) => { for (let i = 0; i < N; i++) for (const e of [1, -1]) kit.grid(m, range(0, 1, 8).map(v => { const r = lerp(r0, r1, v), a0 = i / N * TAU, w = lerp(tw0, tw1, v); return range(0, 1, 8).map(c => { const a = a0 + (c - .5) * w / r + e * t * Math.sin(PI * c) / r; return P(lerp(x0, x1, c), Math.cos(a) * r, Math.sin(a) * r); }); })); };
    vane(k, 'fin', 9, 162.45, 163.3, .25, .3, 1.6, 2.86, .05);
    const g = new Kit('rotor', P(165, 0)); turned(g, 'hub', [[163.95, .2], [163.95, 1.62], [164.6, 1.5], [165.6, 1.28], [166.4, .98], [167, .62], [167.45, .3], [167.62, .02]], 48); vane(g, 'blade', 13, 164.1, 165.5, .75, .95, 1.35, 2.56, .035); spin.push([g.done(sub), 'x', -1.3]); }
  k.done(sub);
  return { group: sub, spin, edges: creaseLines(sub), tick, busy: () => moving };
}
