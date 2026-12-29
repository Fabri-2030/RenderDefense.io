// F-110 frigate (Bonifaz class). Positions along the ship were measured on the overhead picture (8.1 pixels per metre), heights on the perspectives, in metres:
// x = metres aft of the bow tip, y = height above the top of the black band, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, smooth, curve, interp, patched, std, makeKit, makeFine, creaseLines } from '../comun/kit.js';
import { PLATING, NONSKID, FITTING, MESH } from '../comun/acero.js';
import { makeParts } from '../comun/piezas.js';
import { seahawk, heliMats } from '../comun/seahawk.js';
export const S = 1, X0 = 72.5, DRAFT = .3;
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, (y + DRAFT) * S, z * S);
const V = (...a) => new T.Vector3(...a), TAU = Math.PI * 2, range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), up = h => V(0, h * S, 0);

export const mats = { ...heliMats(),
  grey: patched(std(0x868c8e, .6, .06), PLATING), deck: patched(std(0x4d4e53, .9), NONSKID), red: patched(std(0x8c1c1a, .66), PLATING), boot: patched(std(0x161718, .6), PLATING),
  light: patched(std(0x929899, .55, .1), FITTING), rail: std(0x8d959e, .55, .1), panel: patched(std(0x767c7f, .68, .05), FITTING), spy: std(0x54595b, .5, .08), shut: patched(std(0x6b7072, .6, .1), FITTING), flagR: std(0xb01822, .8), flagY: std(0xf0b400, .8), line: std(0x4a4e53, .8), glass: std(0x04060a, .07, .3), dark: patched(std(0x282b2e, .55, .35), FITTING), black: std(0x0c0c0d, .6), brass: std(0xb8953f, .3, .85), white: patched(std(0xe4e6e2, .34), FITTING), radome: patched(std(0x7f8a86, .42), FITTING), soot: patched(std(0x121213, .85), FITTING), chain: patched(std(0x26251f, .7, .3), FITTING), alert: std(0xa82a1f, .6),
  lampR: std(0xff3020, .4, 0, { emissive: 0xff2010, emissiveIntensity: 1.2 }), lampG: std(0x20ff60, .4, 0, { emissive: 0x10e050, emissiveIntensity: 1 }), net: patched(std(0x3b3d3e, .8, 0, { transparent: true, depthWrite: false }), MESH)
};
const Kit = makeKit(P, S, mats), Fine = makeFine(Kit), N = makeParts(S), fr = (x, y, z = 0, yaw = 0, s = 1) => N.frame(P(x, y, z), yaw, s), side = s => s > 0 ? 0 : Math.PI;
let fino; // fine detail, drawn only from close by
// ---- hull lines
const LEN = 145, WA = 10.2, WB = 143.4, DK = 10.2, TOP = 11.3, FD = 4.6;
const kny = curve([[0, 8.2], [10, 7.3], [20, 6.45], [30, 5.75], [38, 5.3], [50, 4.95], [70, 4.7], [90, FD], [145, FD]]), knz = curve([[0, .06], [2, 1.5], [5, 3.2], [10, 5.2], [16, 6.9], [24, 8.3], [34, 9.1], [46, 9.4], [70, 9.4], [125, 9.3], [145, 9]]);
const wwl = curve([[10.2, .03], [12.5, .8], [16.5, 2], [22, 3.7], [32, 6.2], [45, 7.9], [60, 8.6], [85, 8.8], [115, 8.6], [135, 8.2], [145, 7.9]]), top = x => kny(x) + 1.05;
const keel = curve([[8, -6.9], [11, -7.2], [17, -7.2], [23, -6], [28, -5], [100, -4.9], [115, -4.3], [130, -2.6], [139, -1.45], [145, -1.1]]), stem = curve([[-7.2, 11.6], [-6.8, 9.9], [-6, 9.1], [-5, 9], [-3.8, 9.4], [-2, 9.9], [0, 10.2]]), tran = y => WB + y * (y > 0 ? 1.6 / FD : .6);
const flare = (t, x) => 1 - (1 - t) ** lerp(1.75, 1, smooth(10, 52, x)), sweep = (u, t) => 3.2 * t * (1 - t) * (1 - u) ** 12;
export function hz(x, y) {
  if (y >= kny(x)) return Math.max(.03, knz(x) - .21 * smooth(31, 38, x) * (y - kny(x)));
  let u = clamp(x / LEN, 0, 1), t = 0; for (let i = 0; i < 9; i++) { t = clamp(1 - y / kny(u * LEN), 0, 1); u = clamp((x - WA * t - sweep(u, t)) / (LEN - (WA + LEN - WB) * t), 0, 1); } const a = u * LEN; return lerp(knz(a), wwl(lerp(WA, WB, u)), flare(t, a));
}
function under(x, y) {
  const s = Math.max(0, x - stem(y)), t = clamp(-y / -keel(x), 0, 1), w = wwl(Math.max(WA, x)) * Math.max(0, 1 - t ** lerp(1.3, 3, smooth(17, 62, x))) ** .56;
  const b = 2.1 * Math.sqrt(Math.max(0, 1 - ((y + 5.25) / 1.97) ** 2)) * Math.sqrt(clamp(s / 4.4, 0, 1)) * (1 - smooth(16, 28, x)); return Math.cbrt((w * clamp(s / 1.5, 0, 1)) ** 3 + b ** 3);
}
const pt = (x, y, s, o = 0) => P(x, y, s * (hz(x, y) + o));
function hull(k) {
  const us = [...range(0, .08, 26), ...range(.085, .3, 44), ...range(.31, 1, 64)];
  for (const s of [1, -1]) {
    k.grid('grey', us.map(u => { const a = u * LEN, b = lerp(WA, WB, u); return range(0, 1, 16).map(t => P(lerp(a, b, t) + sweep(u, t), lerp(kny(a), 0, t), s * lerp(knz(a), wwl(b), flare(t, a)))); }));
    const xs = range(0, 1, 120).map(t => t ** 1.35), at = (u, y) => { const x = lerp(stem(y), tran(y), u), Y = Math.max(y, keel(x)); return P(x, Y, s * (y <= keel(x) + 1e-3 ? 0 : y >= 0 ? wwl(x) : under(x, y))); };
    k.grid('boot', xs.map(u => [0, -.3, -.6].map(y => at(u, y)))); k.grid('red', xs.map(u => [-.6, -1, -1.4, -1.9, -2.4, -2.9, -3.4, -3.8, -4.15, -4.45, -4.65, -4.8, -4.87, -4.9, -5.05, -5.4, -5.8, -6.2, -6.6, -6.9, -7.1, -7.2].map(y => at(u, y))));
    // bulwark with its cap and stiffeners
    const bx = range(0, 29.5, 76); k.grid('grey', bx.map(x => [P(x, kny(x), s * knz(x)), P(x, top(x), s * knz(x))])); k.grid('light', bx.map(x => [P(x, top(x), s * knz(x)), P(x, top(x), s * Math.max(0, knz(x) - .18))])); k.grid('grey', bx.map(x => [P(x, top(x), s * Math.max(0, knz(x) - .18)), P(x, kny(x), s * Math.max(0, knz(x) - .18))]));
    for (let x = 2.2; x < 29; x += 1.15) { const y = kny(x), z = knz(x) - .17; k.tris('light', [P(x, y, s * z), P(x, top(x) - .05, s * z), P(x, y, s * (z - .6))]); }
  }
  const rim = [FD, 2.3, 0, -.3, -.6, -1, -1.4].map(y => { const x = tran(y), Y = Math.max(y, keel(x)); return [x, Y, y > 0 ? hz(x, y) : y === 0 ? wwl(x) : Y > y ? 0 : under(x, y)]; });
  for (let i = 0; i < 6; i++) { const [a, b] = [rim[i], rim[i + 1]]; k.quad(i < 2 ? 'grey' : i < 4 ? 'boot' : 'red', P(a[0], a[1], -a[2]), P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), P(b[0], b[1], -b[2])); }
  const door = (z0, z1, y0, y1) => { const q = [[y0, z0], [y0, z1], [y1, z1], [y1, z0]].map(([y, z]) => P(tran(y) + .03, y, z)); k.quad('shut', ...q); for (let n = 0; n < 4; n++) k.cyl('light', q[n], q[(n + 1) % 4], .05, .05, 6); };
  door(-1.9, 1.9, 1.3, 4); for (const s of [1, -1]) { door(s * 5.4, s * 6.2, 3.1, 3.7); door(s * 5.3, s * 6.4, 1.7, 2.25); }
}
const deck = (k, m, xs, y, wf) => k.grid(m, xs.map(x => { const Y = typeof y === 'function' ? y(x) : y, w = wf ? wf(x, Y) : hz(x, Y); return [P(x, Y, -w), P(x, Y, 0), P(x, Y, w)]; }));
const rail = (k, pts, h, rows, step, r) => N.rail(k, fino, pts, h, rows, step, r);
const box = (k, m, x, y, z, l, h, w, t = 0) => N.bx(k, m, fr(x, y, z), -l / 2, l / 2, 0, h, -w / 2, w / 2, .035, t);
const cupola = (r, y0, y1) => [...range(0, Math.PI / 2, 14).map(a => [Math.sin(a) * r, y1 - r + Math.cos(a) * r]), [r, y0]];
const outline = (half, y) => [...half.map(([x, z]) => P(x, y, z)), ...half.slice().reverse().map(([x, z]) => P(x, y, -z))]; // half plan, aft to bow
const dome = (k, x, y, z, r, h) => { k.cyl('light', P(x, y, z), P(x, y + h * .35, z), r * .6, r * .8, 18); k.lathe('white', x, z, cupola(r, y + h * .3, y + h), 28); };
function decal(text, x, y, s, w, h) {
  const c = document.createElement('canvas'); c.width = 480; c.height = 288; const g = c.getContext('2d'); g.font = '900 270px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(420 / g.measureText(text).width, 0, 0, 1.25, 240, 144);
  g.fillStyle = 'rgba(0,0,0,0)'; g.fillText(text, 8, 14); g.fillStyle = '#26282b'; g.fillText(text, 0, 6); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const v = [], uv = [], ix = [], n = 16, m = 8;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const X = x + (i / n - .5) * w, Y = y + (j / m - .5) * h, p = pt(X, Y, s, .05); v.push(p.x, p.y, p.z); uv.push(s > 0 ? 1 - i / n : i / n, j / m); if (i < n && j < m) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals(); const me = new T.Mesh(ge, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); me.receiveShadow = true; me.userData.m = 'net'; return me;
}
export function buildShip() {
  const ship = new T.Group(), k = new Kit('casco'), spin = []; fino = new Fine(); hull(k);
  const pan = (...a) => N.accessPanel(k, fino, ...a), win = (...a) => N.window(k, fino, ...a), wallOf = (a, b, c, out) => N.onWall(a, b, c, out);
  // side walls flush with the hull. Corners: aft-low, fwd-low, fwd-high, aft-high; 'k' follows the deck edge
  const wall = (a, b, c, d, sides = [1, -1]) => { for (const s of sides) k.grid('grey', range(0, 1, Math.max(1, Math.ceil(Math.abs(a[0] - b[0]) / 4))).map(u => range(0, 1, 3).map(v => { const x = lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v), lo = a[1] === 'k' ? kny(x) : lerp(a[1], b[1], u); return pt(x, lerp(lo, lerp(d[1], c[1], u), v), s); }))); };
  const plate = (q, m = 'panel') => { k.quad(m, ...q); for (let i = 0; i < 4; i++) k.cyl('line', q[i], q[(i + 1) % 4], .025, .025, 4, false); };
  const door = (x, y, s) => N.door(k, fino, wallOf(pt(x + .7, y, s), pt(x - .7, y, s), pt(x + .7, y + 1.9, s), V(0, 0, s)), .7, .1);
  const louvre = (q4, u0, u1, v0, v1, m = 'dark') => { const q = k.pane(m, q4, u0, u1, v0, v1, .05); for (let i = 0; i < 4; i++) k.cyl('light', q[i], q[(i + 1) % 4], .045, .045, 5, false); for (let i = 1; i < 8; i++) k.cyl('panel', q[0].clone().lerp(q[3], i / 8), q[1].clone().lerp(q[2], i / 8), .05, .05, 4, false); };
  const ladder = (a, b, w) => { const n = Math.round(a.distanceTo(b) / S / .35); for (const e of [-1, 1]) k.cyl('rail', a.clone().addScaledVector(w, e), b.clone().addScaledVector(w, e), .035, .035, 5); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); k.cyl('rail', p.clone().addScaledVector(w, -1), p.clone().addScaledVector(w, 1), .025, .025, 4); } };
  const cells = (x0, x1, w, y, nx, nz) => N.cells(k, fino, fr((x0 + x1) / 2, y), x1 - x0, 2 * w, nx, nz);
  const seal = (x, y0, y1, s = 0) => { for (const e of s ? [s] : [1, -1]) k.quad('grey', P(x, y0, 0), pt(x, y0, e), pt(x, y1, e), P(x, y1, 0)); }; // cross wall from side to side, or one half of it
  const whip = (x, y, z, h, dx = .6) => { k.cyl('light', P(x, y, z), P(x, y + .7, z), .17, .13, 12); k.cyl('dark', P(x, y + .7, z), P(x + dx, y + h, z), .05, .018, 8); };
  const raft = (x, y, z) => N.raft(k, fino, fr(x, y, z));
  // satellite dish on its pedestal: dir 1 looks aft, -1 forward
  const dish = (x, y, z, r, dir) => N.director(k, fino, fr(x, y, z, dir > 0 ? Math.PI : 0, r / 1.25), .5);
  const inner = (x, y, s) => pt(x, y, s, -.16), oct = (cx, y, a, b, c = .42) => [[a, b * c], [a * c, b], [-a * c, b], [-a, b * c], [-a, -b * c], [-a * c, -b], [a * c, -b], [a, -b * c]].map(([f, z]) => P(cx - f, y, z));
  // roller shutter that follows the leaning side
  const shutter = (x0, x1, y0, y1, s) => { const q = [pt(x1, y0, s, .05), pt(x0, y0, s, .05), pt(x0, y1, s, .05), pt(x1, y1, s, .05)], n = Math.round((y1 - y0) / .28); k.quad('shut', ...q); for (let i = 0; i < 4; i++) k.cyl('light', q[i], q[(i + 1) % 4], .09, .09, 8); for (let i = 1; i < n; i++) k.cyl('panel', q[0].clone().lerp(q[3], i / n), q[1].clone().lerp(q[2], i / n), .035, .035, 5, false); };
  const hatchway = (x0, x1, y0, y1, s) => plate([pt(x1, y0, s, .04), pt(x0, y0, s, .04), pt(x0, y1, s, .04), pt(x1, y1, s, .04)], 'shut');
  const flag = (x, y, l, h) => { k.cyl('light', P(x, y, 0), P(x, y + 3, 0), .04, .03, 8); for (const [m, a, b] of [['flagR', 0, .25], ['flagY', .25, .75], ['flagR', .75, 1]]) k.grid(m, range(0, 1, 12).map(u => [a, b].map(v => P(x + u * l, y + 2.9 - h + v * h - u * .08, Math.sin(u * 7) * .09 * u)))); };

  // ---- foredeck, launch cells and gun
  deck(k, 'deck', range(.8, 38, 46), kny, x => Math.max(.02, knz(x) - .02));
  k.fr('light', [32.8, 25.4, 3.6, kny(32) - .3], [32.7, 25.5, 3.5, 6.75]); cells(25.7, 32.5, 3.3, 6.75, 4, 4);
  N.gun127(k, fino, fr(18.6, kny(18.6) + .1, 0, 0, 1)); k.cyl('light', P(18.6, kny(20) - .2, 0), P(18.6, kny(18.6) + .14, 0), 1.75, 1.7, 48);
  { const y = x => kny(x) + .03, c = [[15, -2.9], [9.6, -2.6], [9.6, 2.6], [15, 2.9]]; const ln = (a, b, w = .07) => { const A = P(a[0], y(a[0]), a[1]), B = P(b[0], y(b[0]), b[1]), d = B.clone().sub(A).normalize(), n = V(-d.z, 0, d.x).multiplyScalar(w); k.quad('white', A.clone().add(n), B.clone().add(n), B.clone().sub(n), A.clone().sub(n)); }; for (let i = 0; i < 4; i++) ln(c[i], c[(i + 1) % 4]); for (let z = -4.6; z < 4.4; z += 1.3) ln([12.4, z], [12.4, z + .8]); }

  // ---- side walls: one leaning surface from the hangar to the bridge
  wall([115.6, 'k'], [59, 'k'], [59, TOP], [113.9, TOP]); wall([59, 'k'], [48.6, 'k'], [48.6, 13.2], [59, 13.2]); wall([48.6, 'k'], [37, 'k'], [37.8, 10.9], [48.6, 10.9]);
  for (const s of [1, -1]) {
    // bulwark along the roof: inner face, cap and stays
    const xs = range(59, 113.9, 20); k.grid('grey', xs.map(x => [inner(x, DK, s), inner(x, TOP, s)])); k.grid('light', xs.map(x => [pt(x, TOP, s), inner(x, TOP, s)])); for (let x = 60.5; x < 113; x += 1.7) k.tris('light', [inner(x, DK, s), inner(x, TOP - .08, s), inner(x, DK, s).add(V(0, 0, -s * .5))]);
    // the side sweeps down from the bridge to the bow bulwark
    { const xs = range(29.5, 37.4, 26), h = x => kny(x) + 1.05 + (8.8 - kny(37) - 1.05) * Math.max(0, (x - 29.5) / 7.9) ** 2.4, face = o => xs.map(x => range(0, 1, 4).map(v => pt(x, lerp(kny(x), h(x), v), s, o))); k.grid('grey', face(0)); k.grid('grey', face(-.18)); k.grid('light', xs.map(x => [pt(x, h(x), s), pt(x, h(x), s, -.18)])); }
    // openings of the side
    shutter(96.2, 104.9, 5.35, 9.9, s); shutter(73.4, 82.2, 5.35, 9.9, s); hatchway(88.1, 89.4, 5.3, 7.2, s); hatchway(62.4, 63.6, 5.5, 7.8, s); hatchway(63.6, 71.6, 5.9, 6.7, s); hatchway(62.2, 65.2, 8.5, 9.4, s); hatchway(54.4, 56, 10.1, 11, s); hatchway(52.4, 54, 10.1, 11, s); hatchway(44.9, 45.8, 5.6, 7.5, s);
    for (const x of [111, 86, 59.5]) k.pane('black', [pt(x + .4, 2.8, s), pt(x, 2.8, s), pt(x, 3.1, s), pt(x + .4, 3.1, s)], 0, 1, 0, 1, .03); for (const [x, y] of [[14.8, 5.2], [11.4, 5.5], [18.2, 5]]) hatchway(x, x + .8, y - .5, y, s);
  }
  deck(k, 'deck', range(48, 113.9, 40), DK, (x, y) => hz(x, y) - .14);
  k.quad('grey', pt(59, DK, -1), pt(59, DK, 1), pt(59, 13.2, 1), pt(59, 13.2, -1)); // rear of the raised part, mostly hidden by the tower

  // ---- hangar: two shutters, landing officer's cabin, ladder and doors
  { const f = (y, z, o = 0) => P(lerp(115.6, 113.9, (y - FD) / (TOP - FD)) + o, y, z), e = y => hz(lerp(115.6, 113.9, (y - FD) / (TOP - FD)), y); k.grid('grey', range(FD, TOP, 6).map(y => range(-1, 1, 8).map(u => f(y, u * e(y))))); k.quad('grey', f(DK, -7), f(DK, 7), f(TOP, 7), f(TOP, -7)); k.quad('light', f(TOP, -e(TOP)), f(TOP, e(TOP)), P(113.7, TOP, e(TOP)), P(113.7, TOP, -e(TOP))); k.quad('grey', P(113.7, TOP, -e(TOP)), P(113.7, TOP, e(TOP)), P(113.7, DK, e(DK)), P(113.7, DK, -e(DK)));
    for (const s of [1, -1]) { const q = [f(FD + .02, s * 2.4, .06), f(FD + .02, s * 7.6, .06), f(9.4, s * 7.2, .06), f(9.4, s * 2.4, .06)]; k.quad('shut', ...q); for (let i = 1; i < 18; i++) k.cyl('panel', q[0].clone().lerp(q[3], i / 18), q[1].clone().lerp(q[2], i / 18), .045, .045, 5, false); for (const [a, b] of [[0, 3], [1, 2]]) k.cyl('light', q[a], q[b], .12, .12, 8); k.loft('light', [f(9.4, s * 2.1), f(9.4, s * 7.6), f(9.4, s * 7.6, .35), f(9.4, s * 2.1, .35)], [f(9.65, s * 2.1), f(9.65, s * 7.6), f(9.65, s * 7.6, .35), f(9.65, s * 2.1, .35)]); }
    const W = N.onWall(f(FD, -2.2), f(FD, 2.2), f(TOP, -2.2), V(-1, 0, 0)); N.door(k, fino, W, .9 + .55); N.door(k, fino, W, 3.6); N.flood(k, W, .4, 6.1); N.flood(k, W, 4, 6.1); { const p = f(6.1, .3, .1), t = new T.TorusGeometry(.36, .09, 10, 28); t.rotateY(Math.PI / 2); t.translate(p.x, p.y, p.z); k.add('alert', t); } ladder(f(FD + .1, -1.95, .16), f(TOP + .2, -1.95, .16), V(0, 0, .22));
    const lo = [f(8.1, -.7), f(8.1, 1.4), f(8.1, 1.2, .7), f(8.1, -.5, .7)], m0 = [f(8.9, -.9), f(8.9, 1.6), f(8.9, 1.5, 1.2), f(8.9, -.8, 1.2)], m1 = [f(9.7, -.9), f(9.7, 1.6), f(9.7, 1.5, 1.35), f(9.7, -.8, 1.35)]; k.loft('light', lo, m0); k.loft('light', m0, m1); for (const [u, v] of [[.05, .33], [.37, .63], [.67, .95]]) win([m0[3], m0[2], m1[2], m1[3]], u, v, .15, .85, .04); win([m0[2], m0[1], m1[1], m1[2]], .1, .9, .15, .85, .04); win([m0[0], m0[3], m1[3], m1[0]], .1, .9, .15, .85, .04);
    for (const z of [-7.4, -4.6, 4.6, 7.4]) k.cyl('white', f(10.3, z, .02), f(10.25, z, .3), .13, .17, 12); }

  // ---- after deckhouse over the hangar
  const block = (xa, xf, w, y0, ta, tf, tw, y1) => { k.fr('grey', [xa, xf, w, y0], [ta, tf, tw, y1]); k.quad('deck', P(ta - .06, y1 + .02, -tw + .06), P(tf + .06, y1 + .02, -tw + .06), P(tf + .06, y1 + .02, tw - .06), P(ta - .06, y1 + .02, tw - .06)); return s => N.onWall(P(xa, y0, s * w), P(xf, y0, s * w), P(ta, y1, s * tw), V(0, 0, s)); };
  { const A = block(112.4, 97.5, 4.4, DK, 111.6, 97.5, 3.8, 14.2), B = block(98.2, 86.6, 4.3, DK, 97.4, 88.6, 3.4, 17);
    for (const s of [1, -1]) { const W = A(s), U = B(s); for (const x of [6.2, 8.6, 11, 13.6]) N.door(k, fino, W, x); for (const x of [3.4, 7]) N.door(k, fino, U, x); N.dress(k, fino, W, 51 + s, { keep: [[5.6, 14.3]] }); N.flood(k, W, 3.2, 3.2); N.flood(k, U, 5.2, 5.6); rail(k, [P(97.8, 14.2, s * 3.7), P(111.5, 14.2, s * 3.7), P(111.5, 14.2, 0)], 1, 3, 1.6); rail(k, [P(97.2, 17, s * 3.3), P(88.8, 17, s * 3.3), P(88.8, 17, 0)], 1, 3, 1.4); whip(103.4, DK, s * 7.2, 10, .4); whip(91.4, DK, s * 7.2, 9, .4); }
    for (const [u, v] of [[.06, .28], [.36, .58]]) louvre([P(98.2, DK, 4.3), P(86.6, DK, 4.3), P(88.6, 17, 3.4), P(97.4, 17, 3.4)], u, v, .66, .84);
    ladder(P(86.8, DK + .3, 2.4).add(V(.12, 0, 0)), P(88.5, 17.2, 2.4).add(V(.12, 0, 0)), V(0, 0, .22)); dish(94.6, 17, 0, 1.3, 1); dome(k, 90.2, 17, 1.7, .85, 2.7); dome(k, 90.6, 17, -1.9, .62, 2.6); k.cyl('light', P(92, 17, 0), P(92, 21.8, 0), .16, .1, 12);
    // air intake grille, small dome, aerials and an optical sight on the low roof
    k.fr('light', [101.6, 97.9, 2.2, 14.2], [101.5, 98, 2.1, 14.9]); for (let x = 98.3; x < 101.4; x += .32) k.cyl('dark', P(x, 14.95, -1.9), P(x, 14.95, 1.9), .06, .06, 6); dome(k, 103.6, 14.2, .4, .7, 1.7); box(k, 'light', 107.4, 14.2, 0, 1.1, 1.2, 1.4, .15); for (const [y, l] of [[15.4, 1.7], [16.1, 1.4], [16.8, 1.7]]) box(k, 'dark', 107.4, y, 0, l, .45, 1.6, .06); N.vent(k, fino, fr(110.2, 14.2, 1.6), 1.1); N.hatch(k, fino, fr(105.4, 14.2, -1.8)); }
  // remote guns on the hangar corners and along the sides
  for (const s of [1, -1]) { k.cyl('light', P(110.9, DK, s * 6.4), P(110.9, DK + .75, s * 6.4), .7, .6, 28); N.gun25(k, fino, fr(110.9, DK + .75, s * 6.4, Math.PI - s * .5, .85)); for (const x of [107.6, 106, 95, 93.4, 84.6, 71, 69.4]) raft(x, DK, s * 6.9); for (const x of [99, 86.4, 78]) N.locker(k, fino, fr(x, DK, s * 6.9, side(s)), 1.5, 1.1, .8); for (const x of [101.6, 74]) N.vent(k, fino, fr(x, DK, s * 6.7), 1.1); N.hatch(k, fino, fr(84, DK, s * 2.6), 1.3, 1.1); N.hatch(k, fino, fr(64.6 + s, DK, s * 1.4), 1.3, 1.1); }

  // ---- funnel house: louvres, exhaust and two domes on pillars
  { const C = block(83.4, 78.6, 4.3, DK, 83, 78.6, 3.9, 13.3), D = block(80.2, 66.4, 4.3, DK, 79.4, 68.2, 3.5, 16.2), q = s => [P(80.2, DK, s * 4.3), P(66.4, DK, s * 4.3), P(68.2, 16.2, s * 3.5), P(79.4, 16.2, s * 3.5)]; void C;
    for (const s of [1, -1]) { for (const [u, v] of [[.06, .19], [.23, .36]]) for (const w of [.3, .62]) louvre(q(s), u, v, w, w + .25, 'spy'); louvre(q(s), .54, .74, .56, .9, 'spy'); const W = D(s); N.door(k, fino, W, 6.9); N.door(k, fino, W, 6.6, 3.7); N.flood(k, W, 11, 4.4); rail(k, [P(79.3, 16.2, 0), P(79.3, 16.2, s * 3.4), P(70.2, 16.2, s * 3.4)], 1, 3, 1.4); whip(82.2, 13.3, s * 2.6, 8, .5);
      k.loft('grey', [P(70.2, 14.6, s * 1.5), P(66.7, 14.6, s * 1.5), P(66.7, 14.6, s * 3.6), P(70.2, 14.6, s * 3.6)], [P(69.4, 18.4, s * 1.7), P(67.7, 18.4, s * 1.7), P(67.7, 18.4, s * 3.1), P(69.4, 18.4, s * 3.1)]); k.cyl('light', P(68.5, 18.4, s * 2.4), P(68.5, 18.6, s * 2.4), 1.05, 1.05, 28); dome(k, 68.5, 18.6, s * 2.4, .72, 2.4); }
    k.cyl('dark', P(75.4, 16.2), P(75.4, 17, 0), 1.95, 1.8, 48, false); k.cyl('soot', P(75.4, 17), P(75.4, 15.4, 0), 1.8, 1.7, 48, false); k.cyl('black', P(75.4, 15.6), P(75.4, 15.65, 0), 1.7, 1.7, 40); for (const a of range(0, TAU, 8).slice(0, 8)) k.cyl('soot', P(75.4 + Math.cos(a) * 1.75, 16.9, Math.sin(a) * 1.75), P(75.4, 16.9, 0), .05, .05, 5); dome(k, 72, 16.2, 0, .75, 1.8); N.vent(k, fino, fr(77.9, 16.2, 2), 1); N.vent(k, fino, fr(77.9, 16.2, -2), 1);
    k.cyl('light', P(81.6, 13.3), P(81.6, 13.8), .35, .3, 18); box(k, 'light', 81.6, 13.8, 0, .7, .7, 1.5, .08); }
  // missile canisters, crosswise ahead of the funnel
  for (const s of [1, -1]) N.canisters(k, fino, fr(63.4 - s * .9, DK, s * 4.9, s * Math.PI / 2));

  // ---- tower: eight faces, radar arrays on the four diagonals
  { const T1 = 23, lo = [[60, 3.3], [56, 7.5], [48.4, 7.5], [43.8, 3.3]], hi = [[56.2, 2.3], [53.8, 4.7], [50, 4.7], [47.2, 2.4]], A = (i, s) => P(lo[i][0], DK, s * lo[i][1]), B = (i, s) => P(hi[i][0], T1, s * hi[i][1]), f = (i, j, s) => [A(i, s), A(j, s), B(j, s), B(i, s)];
    const arr = (q, u, v, w, h, m = 'spy') => { const a = q[1].clone().sub(q[0]).normalize(), n = a.clone().cross(q[3].clone().sub(q[0])).normalize(), c = q[0].clone().lerp(q[1], u).lerp(q[3].clone().lerp(q[2], u), v); if (n.dot(c.clone().sub(P(52.4, 16, 0))) < 0) n.negate(); const b = a.clone().cross(n).normalize(), o = (g, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => c.clone().addScaledVector(a, x * (w + g)).addScaledVector(b, y * (h + g)).addScaledVector(n, d)); k.loft('light', o(.14, -.05), o(.08, .1)); k.poly(m, o(-.02, .115)); };
    for (const s of [1, -1]) { for (const [i, j] of [[0, 1], [2, 3]]) { const q = f(i, j, s); k.quad('grey', ...q); arr(q, .5, .44, 1.55, 1.6); arr(q, .5, .85, 1.25, .42); arr(q, .5, .16, .5, .6, 'shut'); } const q = f(1, 2, s); k.quad('grey', ...q); arr(q, .5, .84, .95, .72, 'shut'); arr(q, .5, .66, .5, .42, 'shut');
      // step at the side with its dome
      { const z = s * hz(52, 13.2), a = [pt(59, 13.2, s), pt(48.6, 13.2, s), P(48.6, 13.2, s * 3), P(59, 13.2, s * 3)]; k.poly('grey', a); k.quad('grey', pt(48.6, DK - .4, s), P(48.6, DK - .4, s * 4), P(48.6, 13.2, s * 4), pt(48.6, 13.2, s)); k.loft('grey', [P(54.6, 13.2, z - s * .3), P(51.4, 13.2, z - s * .3), P(51.4, 13.2, s * 5.2), P(54.6, 13.2, s * 5.2)], [P(53.8, 15.3, z - s * 1), P(52.2, 15.3, z - s * 1), P(52.2, 15.3, s * 5.2), P(53.8, 15.3, s * 5.2)]); dome(k, 53, 15.3, z - s * 1.5, .62, 2.1); }
      // big domes on the shoulders
      k.lathe('white', 52, s * 3.75, [[.95, T1], [.8, T1 + .35], [.85, T1 + .6], ...range(-.85, Math.PI / 2, 20).map(t => [Math.cos(t) * 1.3, T1 + 1.55 + Math.sin(t) * 1.3])], 44); rail(k, [B(3, s), B(2, s), P(50.6, T1, s * 4.7)], .95, 3, 1.2); rail(k, [P(53.6, T1, s * 4.7), B(1, s), B(0, s)], .95, 3, 1.2); }
    k.quad('grey', A(0, -1), A(0, 1), B(0, 1), B(0, -1)); k.quad('grey', A(3, -1), A(3, 1), B(3, 1), B(3, -1)); k.poly('deck', [0, 1, 2, 3].map(i => B(i, 1)).concat([3, 2, 1, 0].map(i => B(i, -1)))); N.door(k, fino, wallOf(A(0, -1), A(0, 1), B(0, -1), V(-1, 0, 0)), 3.3);
    // sensor arm on the forward face
    k.loft('light', [P(45.2, 17.2, -1.3), P(45.2, 17.2, -.8), P(45.4, 17.8, -.8), P(45.4, 17.8, -1.3)], [P(42.6, 17.6, -1.2), P(42.6, 17.6, -.9), P(42.6, 17.75, -.9), P(42.6, 17.75, -1.2)]); box(k, 'dark', 42.8, 17.75, -1.05, .7, .4, .4, .05);
    // forward block with the second director
    k.fr('grey', [51, 47, 2.3, T1], [50.8, 48, 1.8, 26.4]); k.quad('deck', P(50.8, 26.42, -1.75), P(48.05, 26.42, -1.75), P(48.05, 26.42, 1.75), P(50.8, 26.42, 1.75)); dish(49.3, 26.4, 0, 1.3, -1); for (const s of [1, -1]) pan([P(51, T1, s * 2.3), P(47, T1, s * 2.3), P(48, 26.4, s * 1.8), P(50.8, 26.4, s * 1.8)], .3, .55, .1, .7, .04); }
  // ---- upper tower, warfare arrays and mast
  { const cx = 52.8, sec = [[23, 2.7, 2.2], [31.4, 1.5, 1.35]], O = sec.map(([y, a, b]) => oct(cx, y, a, b)); k.loft('grey', O[0], O[1]); for (const i of [0, 2, 4, 6]) { const j = (i + 1) % 8, q = [O[0][i], O[0][j], O[1][j], O[1][i]]; for (const [v, w, m] of [[.35, .1, 'shut'], [.62, .08, 'spy'], [.84, .07, 'spy']]) k.pane(m, q, .22, .78, v, v + w, .05); }
    ladder(P(cx + 2.75, 23.3, 0), P(cx + 1.6, 31.2, 0), V(0, 0, .22));
    k.cyl('light', P(cx, 31.4), P(cx, 31.8), 1.5, 1.8, 40); k.cyl('light', P(cx, 31.8), P(cx, 32.7), 1.8, 1.8, 40); k.loft('grey', oct(cx, 32.7, 1.3, 1.3), oct(cx, 34.6, 1.15, 1.15)); const a = oct(cx, 32.8, 1.35, 1.35), b = oct(cx, 33.3, 1.95, 1.95), c = oct(cx, 34, 1.95, 1.95), d = oct(cx, 34.5, 1.35, 1.35); for (const [p, q] of [[a, b], [b, c], [c, d]]) k.loft('dark', p, q, 0); k.poly('dark', a); k.poly('dark', d); for (let i = 0; i < 8; i++) k.cyl('light', b[i], c[i], .05, .05, 6);
    k.loft('grey', oct(cx, 34.4, 1.15, 1.1), oct(cx + .1, 38.6, .6, .55)); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + .5, p = (r, y) => P(cx + Math.cos(t) * r, y, Math.sin(t) * r); k.cyl('light', p(.6, 37.7), p(1.7, 37.7), .07, .07, 8); const e = p(1.8, 37.45); k.cyl('dark', e, e.clone().add(up(.55)), .32, .32, 4); }
    k.loft('light', [P(cx + .9, 38.5, -.5), P(cx - .7, 38.5, -.5), P(cx - .7, 38.5, .5), P(cx + .9, 38.5, .5)], [P(cx + 1.3, 38.8, -1), P(cx - 2.3, 38.8, -1), P(cx - 2.3, 38.8, 1), P(cx + 1.3, 38.8, 1)]); rail(k, [P(cx + 1.2, 38.8, -.9), P(cx - 2.2, 38.8, -.9), P(cx - 2.2, 38.8, .9), P(cx + 1.2, 38.8, .9), P(cx + 1.2, 38.8, -.9)], .85, 2, 1); dome(k, cx - 1.4, 38.8, 0, .6, 1.9);
    // raked pole with the navigation radar and the upper aerials
    const mx = y => cx + .5 + (y - 38.8) * .13; k.cyl('grey', P(mx(38.8), 38.8), P(mx(45.4), 45.4), .34, .16, 18); k.loft('light', [P(mx(41.2), 40.9, -.12), P(mx(41.2), 40.9, .12), P(mx(41.2), 41.2, .12), P(mx(41.2), 41.2, -.12)], [P(cx - 1.4, 41.6, -.3), P(cx - 1.4, 41.6, .3), P(cx - 1.4, 41.72, .3), P(cx - 1.4, 41.72, -.3)]); k.cyl('white', P(cx - 1.1, 41.72), P(cx - 1.1, 42.1), .2, .17, 14); const n = new Kit('radarmastil', P(cx - 1.1, 42.2)); n.fr('white', [cx - .98, cx - 1.22, 1.2, 42.1], [cx - 1.02, cx - 1.18, 1.15, 42.33]); spin.push([n.done(ship), 'y', 2.4]);
    k.cyl('light', P(mx(43.6), 43.4), P(mx(43.6), 43.75), .5, .62, 28); k.cyl('light', P(mx(43.6), 43.75), P(mx(43.6), 44), .62, .5, 28); for (const [e, g] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = mx(45), p = P(x + e * 1, 45, g * 1); k.cyl('light', P(x, 45), p, .05, .05, 8); k.cyl('light', p.clone().add(up(-.35)), p.clone().add(up(.6)), .09, .08, 10); } k.cyl('light', P(mx(45.4), 45.4), P(mx(45.4), 46.7), .09, .07, 10); k.cyl('light', P(mx(45.4), 46.6), P(mx(45.4), 46.75), .55, .55, 28); k.cyl('dark', P(mx(45.4), 46.75), P(mx(45.4), 48.6), .03, .015, 6);
    // signal yards and halyards
    for (const s of [1, -1]) { k.loft('light', [P(cx + 1, 28.4, s * 1.4), P(cx + .6, 28.4, s * 1.4), P(cx + .6, 28.9, s * 1.4), P(cx + 1, 28.9, s * 1.4)], [P(cx + 1, 28.8, s * 6.4), P(cx + .6, 28.8, s * 6.4), P(cx + .6, 29.1, s * 6.4), P(cx + 1, 29.1, s * 6.4)]); for (const [z, x, y, w] of [[6.2, 62.5, TOP, 5], [5.2, 62, TOP, 4.4]]) k.cyl('rail', P(cx + .8, 28.8, s * z), P(x, y, s * w), .018, .018, 5, false); for (const z of [3.4, 4.8, 6.2]) k.cyl('light', P(cx + .8, 28.95, s * z), P(cx + .8, 29.8, s * z), .05, .03, 8); box(k, 'light', cx + .8, 27.6, s * 3.2, .4, .8, .4, .05); } }

  // ---- bridge: front wall flush with the sides, wings behind a bulwark, windows all round
  { const WG = 9.8, fx = y => lerp(37, 37.8, (y - kny(37)) / (10.9 - kny(37))), ys = [kny(37) - .05, 7, 8.6, 10.9]; k.grid('grey', ys.map(y => range(-1, 1, 8).map(u => P(fx(y), y, u * hz(fx(y), y))))); deck(k, 'deck', range(37.9, 48.6, 8), WG, (x, y) => hz(x, y) - .14);
    { const F = [P(37, ys[0], -8.6), P(37, ys[0], 8.6), P(37.8, 10.9, 7.9), P(37.8, 10.9, -7.9)]; for (const [u, v] of [[.12, .16], [.18, .22], [.3, .34], [.36, .4], [.6, .64], [.66, .7], [.78, .82], [.84, .88]]) plate(k.pane('shut', F, u, v, .3, .72, .04)); }
    for (const s of [1, -1]) { const xs = range(37.8, 48.6, 8), e = x => hz(x, 10.9); k.grid('grey', xs.map(x => [inner(x, WG, s), inner(x, 10.9, s)])); k.grid('light', xs.map(x => [pt(x, 10.9, s), inner(x, 10.9, s)]));
      // ledge that carries the wing slightly outboard
      k.loft('light', [P(48.4, 9.5, s * (e(48) - .1)), P(38.6, 9.5, s * (e(38.6) - .1)), P(38.6, 9.5, s * 6), P(48.4, 9.5, s * 6)], [P(48.4, 10.15, s * (e(48) + .55)), P(38.2, 10.15, s * (e(38.2) + .5)), P(38.2, 10.15, s * 6), P(48.4, 10.15, s * 6)]); k.grid('light', [[48.4, 10.15], [38.2, 10.15]].map(([x, y]) => [P(x, y, s * (e(x) + .55)), P(x, 10.95, s * (e(x) + .55)), P(x, 10.95, s * (e(x) - .15))]));
      for (const x of [47.4, 39.4]) { k.cyl('light', P(x, WG, s * 7.2), P(x, 11.2, s * 7.2), .06, .06, 10); k.cyl('dark', P(x - .2, 11.35, s * 7.2), P(x + .2, 11.35, s * 7.2), .2, .2, 16); } k.cyl('light', P(43.4, WG, s * 7.1), P(43.4, 11, s * 7.1), .12, .1, 12); box(k, 'light', 43.4, 11, s * 7.1, .45, .4, .4, .05); raft(46, WG, s * 7); }
    const lo = [[48, 6], [41.6, 6], [38, 4.5]], hi = [[48, 5.7], [41.8, 5.7], [38.5, 4.3]], ro = [[48, 6], [41.7, 6], [38.05, 4.5]], a = outline(lo, WG), b = outline(hi, 13.1), c = outline(ro, 13.05), d = outline(ro, 13.35); k.loft('grey', a, b); k.loft('light', c, d); k.poly('deck', outline(ro.map(([x, z]) => [x + .05, z - .08]), 13.37));
    for (const [i, l] of [[2, [[.02, .13], [.16, .27], [.3, .41], [.44, .56], [.59, .7], [.73, .84], [.87, .98]]], [1, [[.05, .33], [.37, .64], [.68, .95]]], [3, [[.05, .32], [.36, .63], [.67, .95]]], [0, [[.62, .8], [.83, .97]]], [4, [[.03, .17], [.2, .38]]]]) for (const [u, v] of l) win([a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]], u, v, .5, .86, .05);
    for (const s of [1, -1]) { N.door(k, fino, wallOf(P(48, WG, s * 6), P(41.6, WG, s * 6), P(48, 13.1, s * 5.7), V(0, 0, s)), 2.3); rail(k, [P(47.6, 13.35, s * 5.8), P(41.8, 13.35, s * 5.8), P(38.3, 13.35, s * 4.4), P(38.3, 13.35, 0)], 1, 3, 1.4); k.ball(s > 0 ? 'lampG' : 'lampR', P(44, 12.9, s * 6.1), .12); whip(47, 13.35, s * 5.2, 7, .4); N.decoy(k, fino, fr(44.8, 13.35, s * 4.5, side(s), .85)); }
    k.fr('grey', [45.4, 41.8, 2.1, 13.35], [45.2, 42.4, 1.6, 16]); k.quad('deck', P(45.15, 16.02, -1.55), P(42.45, 16.02, -1.55), P(42.45, 16.02, 1.55), P(45.15, 16.02, 1.55)); dome(k, 43.4, 16, .4, .7, 2.2); k.cyl('light', P(40.4, 13.35), P(40.4, 14.7), .42, .3, 20); box(k, 'light', 40.4, 14.7, 0, .7, .8, 1, .1); k.cyl('glass', P(40.05, 15.1, .22), P(40, 15.1, .22), .19, .19, 20); k.cyl('glass', P(40.05, 15.1, -.22), P(40, 15.1, -.22), .14, .14, 20); }
  flag(144.3, FD, 1.7, 1.15); flag(1.2, kny(1), .95, .7);
  // ---- foredeck fittings
  for (const s of [1, -1]) { for (const x of [5.5, 9.5, 14, 23.6]) N.bollard(k, fino, fr(x, kny(x) - .02, s * (knz(x) - 1.25)));
    const z = s * 1.2; N.capstan(k, fino, fr(8.6, kny(8.6) - .03, z, 0, .72)); N.chain(k, range(4, 8.1, 22).map(x => P(x, kny(x) + (Math.abs(x - 6) < .4 ? .3 : .13), z * lerp(.75, 1, (x - 4) / 4.1)))); N.stopper(k, fino, fr(6, kny(6) - .02, z * .87, 0, .8)); N.locker(k, fino, fr(23.6, kny(23.6) - .02, s * 1.6, side(s)), 1, .9, .9); N.vent(k, fino, fr(22.4, kny(22.4) - .02, s * 5), 1); N.hatch(k, fino, fr(34.6, kny(34.6) - .02, s * 5.6)); N.vent(k, fino, fr(30.4, kny(30.4) - .02, s * 6.6), 1.1); }
  N.hatch(k, fino, fr(23.4, kny(23.4) - .02, 3.6), .95, .85); N.hatch(k, fino, fr(3.4, kny(3.4) - .02), .8, .7); k.cyl('light', P(1, kny(1)), P(1, 12.6, 0), .05, .03, 8);
  // anchors: one on the stem, one in its starboard pocket
  { const A = (o, fw, sd, dn) => { const at = (a, b, c) => o.clone().addScaledVector(fw, a * S).addScaledVector(sd, b * S).addScaledVector(dn, c * S); k.cyl('panel', at(-.5, 0, 0), at(.2, 0, 0), .85, .7, 8); k.cyl('light', at(.25, 0, -.1), at(.5, 0, 1.4), .16, .14, 12); k.cyl('light', at(.5, -.95, 1.4), at(.5, .95, 1.4), .23, .23, 14); for (const e of [-1, 1]) k.cyl('light', at(.5, e * .8, 1.4), at(.7, e * .95, .1), .23, .05, 12); };
    A(P(3.1, 6.2), V(.8, -.6, 0), V(0, 0, 1), V(-.6, -.8, 0)); const o = pt(7.6, 5.6, 1), a = pt(8, 5.6, 1).sub(pt(7.2, 5.6, 1)).normalize(), b = pt(7.6, 5.2, 1).sub(pt(7.6, 6, 1)).normalize(), n = a.clone().cross(b).normalize(); if (n.z < 0) n.negate(); A(o, n, a, b); }
  // ---- net fences around the flight deck and mooring gear on the quarterdeck
  for (const s of [1, -1]) { const xs = range(116.4, 144.6, 12); for (let i = 0; i < 12; i++) { const a = P(xs[i] + .06, FD + .1, s * (knz(xs[i]) - .05)), b = P(xs[i + 1] - .06, FD + .1, s * (knz(xs[i + 1]) - .05)), o = V(0, .16, s * 1.25); k.quad('net', a, b, b.clone().add(o), a.clone().add(o)); for (const [p, q] of [[a, b], [a.clone().add(o), b.clone().add(o)], [a, a.clone().add(o)], [b, b.clone().add(o)]]) k.cyl('light', p, q, .045, .045, 6); }
  }
  { const zs = range(-9, 9, 8); for (let i = 0; i < 8; i++) { const a = P(145, FD + .1, zs[i] + .06), b = P(145, FD + .1, zs[i + 1] - .06), o = V(-1.2, .16, 0); k.quad('net', a, b, b.clone().add(o), a.clone().add(o)); for (const [p, q] of [[a, b], [a.clone().add(o), b.clone().add(o)], [a, a.clone().add(o)], [b, b.clone().add(o)]]) k.cyl('light', p, q, .045, .045, 6); } }
  // ---- below the waterline: bilge keels, stabiliser fins, shafts, propellers and rudders
  for (const s of [1, -1]) {
    const w = x => under(x, -3.8), bk = range(50, 98, 14); for (let i = 0; i < 14; i++) { const [a, b] = [bk[i], bk[i + 1]], h = x => .8 * Math.sin(Math.PI * clamp((x - 48.5) / 51, 0, 1)) ** .4; if (a > 77 && a < 81) continue; k.loft('red', [P(a, -3.75, s * (w(a) - .1)), P(b, -3.75, s * (w(b) - .1)), P(b, -3.9, s * (w(b) - .15)), P(a, -3.9, s * (w(a) - .15))], [P(a, -3.8 - h(a) * .7, s * (w(a) + h(a) * .7)), P(b, -3.8 - h(b) * .7, s * (w(b) + h(b) * .7)), P(b, -3.86 - h(b) * .7, s * (w(b) + h(b) * .66)), P(a, -3.86 - h(a) * .7, s * (w(a) + h(a) * .66))]); }
    { const o = P(79, -3.7, s * (w(79) - .2)), d = V(0, -.72, s * .69), n = V(0, .69, s * .72), at = (l, c, t) => o.clone().addScaledVector(d, l * S).add(V(-c * S, 0, 0)).addScaledVector(n, t * S), sec = (l, c0, c1, t) => range(0, 1, 16).map(i => { const a = i * TAU, u = (1 - Math.cos(a)) / 2; return at(l, lerp(c0, c1, u), Math.sin(a) * t * (1 - u * .5)); }).slice(0, -1); k.loft('red', sec(0, -1.1, 1.1, .2), sec(2.9, -.7, .9, .1)); }
    const z = s * 3.7, PX = 133.4, PY = -4.3, sy = x => lerp(PY, -4, (PX - x) / 22); k.cyl('dark', P(PX - .6, sy(PX - .6), z), P(113, sy(113), z), .22, .22, 18); k.cyl('red', P(117.6, sy(117.6), z), P(111.4, sy(111.4) + .15, z), .42, .7, 24); k.ball('red', P(111.4, sy(111.4) + .15, z), .7, 1, 2.2);
    for (const [x, l] of [[131.8, 1.2], [122.6, 1]]) { k.cyl('red', P(x + l, sy(x), z), P(x - l, sy(x), z), .48, .4, 20); for (const e of [-1, 1]) k.loft('red', [P(x + .42, sy(x), z + e * .28 - .07), P(x - .42, sy(x), z + e * .28 - .07), P(x - .42, sy(x), z + e * .28 + .07), P(x + .42, sy(x), z + e * .28 + .07)], [P(x + .1, keel(x) + .6, z + e * 1.4 - .07), P(x - .7, keel(x) + .6, z + e * 1.4 - .07), P(x - .7, keel(x) + .6, z + e * 1.4 + .07), P(x + .1, keel(x) + .6, z + e * 1.4 + .07)]); }
    const foil = (xa, xf, y, t) => range(0, 1, 16).map(i => { const a = i * TAU, u = (1 - Math.cos(a)) / 2; return P(lerp(xf, xa, u), y, z + Math.sin(a) * t * (1 - u * .5)); }).slice(0, -1); k.loft('red', foil(140.6, 138.3, -5.2, .15), foil(141.5, 138, -.9, .3));
    const C = P(PX, PY, z), p = new Kit('helice', C); p.cyl('brass', P(PX - .7, PY, z), P(PX + .6, PY, z), .45, .42, 28); p.cyl('brass', P(PX + .6, PY, z), P(PX + 1.4, PY, z), .42, .08, 28); for (let b = 0; b < 5; b++) p.grid('brass', range(0, 1, 16).map(t => { const r = lerp(.38, 2.15, t), ch = .86 * Math.sin(Math.PI * clamp(.2 + t * .8, 0, 1)) ** .62 + .01, pit = lerp(1.05, .42, t), tw = t * t * .55; return range(-1, 1, 8).map(j => { const u = j * ch, an = b / 5 * TAU + s * (u * Math.cos(pit) / Math.max(r, .6) + tw); return P(PX + u * Math.sin(pit) + t * .15, PY + Math.cos(an) * r, z + Math.sin(an) * r); }); })); spin.push([p.done(ship), 'x', 2.2 * s]);
  }
  seahawk(ship, Kit, N, fr(132.8, FD + .03), { fino, name: 'ARMADA', num: '01' });
  k.done(ship);
  for (const s of [1, -1]) ship.add(decal('F 110', 139.6, 2.7, s, 5, 1.9));
  // ---- flight deck with its painted lines
  { const W = 2048, H = 1344, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), x0 = 115.2, l = 29.9, sx = W / l, sz = H / 20, U = (x, z) => [(x - x0) * sx, (z + 10) * sz]; g.fillStyle = '#505256'; g.fillRect(0, 0, W, H); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 170; i++) { const X = rnd() * W, Y = rnd() * H, R = 40 + rnd() * 170, q = g.createRadialGradient(X, Y, 0, X, Y, R), o = rnd() > .5 ? '255,255,255' : '20,20,24'; q.addColorStop(0, `rgba(${o},.05)`); q.addColorStop(1, `rgba(${o},0)`); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); } for (let i = 0; i < 90000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(rnd() * W, rnd() * H, 2.2, 2.2); }
    g.strokeStyle = g.fillStyle = '#e4e6e4'; g.lineWidth = 14; const ln = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...U(...q))); g.stroke(); }; ln([126.2, -7.8], [143, -7.8], [143, 7.8], [126.2, 7.8], [126.2, -7.8]); ln([116, 0], [143, 0]); g.beginPath(); g.ellipse(...U(132.8, 0), 3.5 * sx, 3.5 * sz, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(...U(132.8, 0), .5 * sx, .5 * sz, 0, 0, 7); g.fill(); for (const s of [1, -1]) for (const d of [-.7, .7]) ln([132.8 + d, s * 6.6], [132.8 + d, s * 8.8]); g.setLineDash([44, 34]); ln([132.8, -8.8], [132.8, 8.8]); g.setLineDash([]);
    g.strokeStyle = 'rgba(16,16,18,.9)'; g.lineWidth = 20; for (const z of [-5.2, 5.2]) ln([115.6, z], [122, z], [132.8, 0]);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; const v = [], uv = [], ix = [], n = 40, xs = range(115.2, 144.98, n); xs.forEach((x, i) => { const w = knz(x) - .01; for (const z of [-w, w]) { const p = P(x, kny(x) + .02, z); v.push(p.x, p.y, p.z); uv.push((x - x0) / l, 1 - (z + 10) / 20); } if (i < n) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals(); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map: t, roughness: .92, side: T.DoubleSide })); m.receiveShadow = true; m.userData.m = 'deck'; ship.add(m); }
  const edges = creaseLines(ship); fino.done(ship); return { group: ship, spin, edges };
}
