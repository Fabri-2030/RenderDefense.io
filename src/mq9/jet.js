// MQ-9 Reaper. Every size comes from the dimensioned plan (in feet there, metres here).
// x = metres aft of the nose, y = height above the ground, z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, curve, smooth, std, makeKit, creaseLines } from '../comun/kit.js';
import { range, skinMaterial, jetMaterials, foil, blade, wheel, spindle, fins, gbu12 } from '../comun/avion.js';
import { paint, SHEET } from './pintura.js';

export const S = 10, X0 = 5.6;
export const P = (x, y, z = 0) => new T.Vector3((X0 - x) * S, y * S, z * S);
const V = (...a) => new T.Vector3(...a), TAU = Math.PI * 2;

// ---- lines read from the drawing
const top = curve([[0, 1.56], [.03, 1.6], [.17, 1.73], [.3, 1.85], [.55, 2.04], [1, 2.23], [1.47, 2.3], [2, 2.26], [2.95, 2.13], [3.3, 2.1], [9.3, 2.1], [9.8, 2.2], [10.12, 2.268]]);
const chine = curve([[0, 1.555], [1, 1.55], [9.3, 1.56], [9.8, 1.7], [10.12, 1.945]]);
const belly = curve([[0, 1.55], [.03, 1.53], [.15, 1.45], [.3, 1.39], [.64, 1.318], [1.35, 1.318], [2.2, 1.4], [3.3, 1.49], [4.2, 1.5], [9.3, 1.51], [9.8, 1.55], [10.12, 1.622]]);
const half = curve([[0, .004], [.03, .085], [.1, .19], [.23, .31], [.45, .43], [.7, .51], [1.08, .562], [1.6, .562], [4.5, .515], [9.3, .5], [9.7, .43], [10.12, .323]]);
const upper = (x, t) => { const a = t * Math.PI / 2, k = smooth(9.3, 10.12, x); return [half(x) * Math.sin(a) ** lerp(.72, 1, k), chine(x) + (top(x) - chine(x)) * Math.cos(a) ** lerp(.86, 1, k)]; };
const lower = (x, t) => { const a = t * Math.PI / 2, k = smooth(9.3, 10.12, x); return [half(x) * Math.cos(a) ** lerp(.8, 1, k), chine(x) - (chine(x) - belly(x)) * Math.sin(a) ** lerp(.9, 1, k)]; };

export function buildJet(low = false) {
  const mats = {}; jetMaterials(mats, 0x868e90); mats.skin = skinMaterial(paint(low), 0x868e90, { x0: X0, ...SHEET, wing: .7, soot: 9.9 });
  Object.assign(mats, { alu: std(0xc4c8ca, .24, .92), prop: std(0x191b1d, .5), tip: std(0xe0a51c, .5), hell: std(0x1b1d1a, .5), amber: std(0xd99a18, .55), ball: std(0xa3a9aa, .38, .1), lens: std(0x07090c, .04, .6),
    blur: new T.MeshBasicMaterial({ color: 0x15171a, transparent: true, opacity: .045, side: T.DoubleSide, depthWrite: false }), blurT: new T.MeshBasicMaterial({ color: 0xb98a20, transparent: true, opacity: .06, side: T.DoubleSide, depthWrite: false }) });
  const Kit = makeKit(P, S, mats), jet = new T.Group(), k = new Kit('celula');
  const ring = (x, y, ry, rz, e = 1, n = 48) => range(0, TAU, n).map(a => P(x, y + ry * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e, rz * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e));
  const xs = [0, .008, .02, .04, .07, .11, .16, ...range(.22, 3.4, 70), ...range(3.5, 9.3, low ? 60 : 110), ...range(9.34, 10.12, 20)];

  // ---- fuselage: bulged upper half over a flat keel, meeting at the chine
  for (const s of [1, -1]) {
    k.skin('skin', xs.map(x => range(0, 1, 40).map(t => { const [z, y] = upper(x, t); return P(x, y, s * z); })), V(0, 1, s * .6));
    k.skin('skin', xs.map(x => range(0, 1, 18).map(t => { const [z, y] = lower(x, t); return P(x, y, s * z); })), V(0, -1, s * .2));
    // ---- wing with its root fillet and the small upswept tip
    foil(k, P, s, [[4.42, 6.85, 1.735, .4, .125], [4.6, 6.66, 1.735, .53, .135], [4.72, 6.52, 1.735, .7, .14], [4.81, 6.45, 1.735, .95, .142], [5.17, 5.93, 1.79, 9.8, .15], [5.29, 5.97, 1.81, 12.72, .15], [5.33, 6.04, 1.835, 12.92, .13], [5.42, 6.13, 1.88, 13.05, .1], [5.62, 6.2, 1.92, 13.11, .06]]);
    // ---- V tail, 30 degrees up
    foil(k, P, s, [[8.2, 9.52, 1.8, .26, .11], [8.28, 9.51, 1.93, .49, .105], [8.98, 9.5, 3.58, 3.37, .10], [9.04, 9.48, 3.605, 3.41, .06]]);
    k.ball(s > 0 ? 'lampG' : 'lampR', P(5.4, 1.86, s * 13.0), .022, .7, 2, .7);
    // hinge fairings below wing and tail
    for (const [x, y, z, l] of [[5.9, 1.68, 3.9, .3], [5.78, 1.7, 6.9, .3], [5.68, 1.72, 9.75, .28]]) blade(k, P, 'plain', [[x - l, y + .03], [x + .16, y + .05]], [[x - .02, y - .1], [x + .16, y - .06]], .022, .014, s * z, s * z);
    for (const z of [1.25, 2.45]) { const y = 1.93 + (z - .49) * .573; blade(k, P, 'plain', [[9.05, y - .02], [9.5, y - .01]], [[9.3, y - .09], [9.52, y - .06]], .016, .01, s * z, s * z); }
    for (const z of [4.1, 7.4]) k.loft('plain', [P(5.05, 1.86, s * z), P(5.6, 1.875, s * (z + .05)), P(5.6, 1.875, s * (z + .075)), P(5.05, 1.86, s * (z + .025))], [P(5.12, 1.9, s * z), P(5.6, 1.9, s * (z + .05)), P(5.6, 1.9, s * (z + .075)), P(5.12, 1.9, s * (z + .025))]);
    for (const z of [11.2, 11.9, 12.5]) k.cyl('dark', P(5.95, 1.8, s * z), P(6.12, 1.795, s * z), .005, .003, 5);
  }
  // belly fairing between the wheel legs
  k.skin('skin', range(4.72, 6.6, 30).map(x => range(0, 1, 24).map(t => { const a = (t - .5) * Math.PI, d = .115 * smooth(4.72, 4.86, x) * (1 - smooth(5.55, 6.6, x)); return P(x, 1.53 - (d + .02) * Math.cos(a) ** .6, .44 * Math.sin(a)); })), V(0, -1, 0));
  // ---- ventral fin
  for (const s of [1, -1]) k.skin('skin', range(0, 1, 16).map(v => { const le = lerp(8.2, 8.79, v), te = 9.46, y = lerp(1.6, .5, v); return range(0, 1, 26).map(i => { const u = (1 - Math.cos(i * Math.PI)) / 2; return P(lerp(le, te, u), y, s * (Math.sin(Math.PI * u ** .7) * lerp(.05, .032, v) + .002)); }); }), V(0, 0, s));
  k.poly('plain', range(0, 1, 40).map(t => { const a = t * TAU, u = (1 - Math.cos(a)) / 2; return P(lerp(8.79, 9.46, u), .5, .032 * Math.sin(a)); })); k.ball('lampR', P(9.36, .48), .025);
  // ---- engine: intake, cowling, exhaust, spinner
  const cowl = [[7.62, 2.335, .105, .19], [7.625, 2.335, .118, .203], [7.65, 2.335, .13, .215], [7.9, 2.32, .205, .27], [8.3, 2.3, .285, .325], [8.65, 2.285, .32, .335], [9.1, 2.24, .325, .325], [9.5, 2.14, .28, .3], [9.87, 2.09, .275, .3], [10.12, 1.95, .32, .322]], cg = [1, 2, 3].map(i => curve(cowl.map(c => [c[0], c[i]])));
  k.skin('skin', [7.62, 7.625, 7.635, 7.65, ...range(7.7, 10.12, 60)].map(x => ring(x, ...cg.map(f => f(x)), .92)), V(0, 0, -1));
  k.grid('black', [[7.62, 2.335, .105, .19], [7.66, 2.335, .098, .182], [8.2, 2.28, .12, .18]].map(r => ring(...r, .92))); k.poly('black', ring(8.2, 2.28, .12, .18));
  for (const z of [-.06, .06]) k.cyl('dark', P(7.68, 2.24, z), P(7.68, 2.43, z), .006, .006, 6);
  k.loft('plain', [P(7.75, 2.05, -.02), P(8.3, 2.05, -.12), P(8.3, 2.05, .12), P(7.75, 2.05, .02)], [P(7.72, 2.22, -.02), P(8.3, 2.22, -.14), P(8.3, 2.22, .14), P(7.72, 2.22, .02)]);
  for (const s of [1, -1]) { const h = [[9.0, 2.4, .02, .05], [9.2, 2.41, .06, .1], [9.45, 2.395, .085, .115], [9.6, 2.38, .09, .115]], at = ([x, y, ry, rz]) => range(0, TAU, 28).map(a => P(x, y + ry * Math.sin(a) - .02, s * (.15 + rz * Math.cos(a)))); k.skin('skin', h.map(at), V(0, 0, -s)); k.grid('black', [at(h[3]), at([9.59, 2.38, .078, .1]), at([9.3, 2.37, .06, .09])]); k.poly('black', at([9.3, 2.37, .06, .09])); }
  // ---- aerials on the back, nose probe, sensor turret
  k.skin('skin', range(0, 1, 26).map(u => range(0, 1, 20).map(t => { const a = t * Math.PI, x = lerp(2.93, 3.72, u), h = .235 * Math.min(1, Math.sin(Math.PI * u ** .62)) ** .55, w = .16 * Math.sin(Math.PI * u ** .8) ** .5; return P(x, 2.08 + (h + .02) * Math.sin(a) ** .8, w * Math.cos(a)); })), V(0, 1, 0));
  blade(k, P, 'plain', [[4.0, 2.09], [4.26, 2.09]], [[4.1, 2.42], [4.24, 2.42]], .02, .012); k.loft('plain', [P(4.06, 2.415, -.012), P(4.56, 2.42, -.012), P(4.56, 2.42, .012), P(4.06, 2.415, .012)], [P(4.08, 2.435, -.01), P(4.56, 2.432, -.01), P(4.56, 2.432, .01), P(4.08, 2.435, .01)]);
  blade(k, P, 'plain', [[3.7, 1.5], [3.92, 1.5]], [[3.8, 1.33], [3.9, 1.33]], .014, .007); k.cyl('steel', P(.1, 1.66, -.03), P(-.42, 1.675, -.03), .016, .009, 14); k.cyl('steel', P(-.2, 1.668, -.09), P(-.2, 1.668, .03), .005, .005, 6); for (const z of [-.09, .03]) k.cyl('steel', P(-.24, 1.668, z), P(-.14, 1.668, z), .008, .008, 8); k.cyl('lens', P(.072, 1.72, 0), P(.03, 1.705, 0), .035, .035, 20);
  const eye = new Kit('sensor'); eye.cyl('ball', P(1.02, 1.36), P(1.02, 1.22), .2, .215, 40); eye.ball('ball', P(1.02, 1.09), .265); for (const s of [1, -1]) { eye.cyl('ball', P(1.02, 1.13, s * .23), P(1.02, 1.13, s * .285), .15, .12, 32); eye.cyl('dark', P(1.02, 1.13, s * .285), P(1.02, 1.13, s * .288), .05, .05, 20); }
  for (const [dy, dz, r] of [[.05, -.075, .082], [.04, .1, .055], [-.09, .02, .06]]) { const d = Math.sqrt(.262 ** 2 - dy * dy - dz * dz), a = V(-d, dy, dz), c = f => P(1.02 - d * f, 1.09 + dy * f, dz * f); eye.cyl('dark', c(.9), c(1.045), r * 1.18, r * 1.12, 30); eye.cyl('lens', c(1), c(1.052), r, r, 30); }

  // ---- landing gear, folding aft
  const nose = new Kit('trenNariz', P(3.11, 1.45)); wheel(nose, P, 2.27, .17, 0, .17, .12); nose.cyl('leg', P(3.11, 1.47), P(2.32, .62), .05, .04, 22); nose.cyl('leg', P(2.36, .67), P(2.19, .49), .055, .045, 20); nose.cyl('steel', P(2.19, .52), P(2.2, .36), .03, .03, 16); nose.cyl('leg', P(3.0, 1.47), P(2.5, .84), .02, .02, 10); for (const s of [1, -1]) nose.cyl('leg', P(2.2, .38, s * .03), P(2.27, .17, s * .09), .022, .018, 12); nose.cyl('leg', P(2.27, .17, -.1), P(2.27, .17, .1), .02, .02, 12); nose.cyl('lampW', P(2.36, .74, 0), P(2.31, .74, 0), .045, .05, 20); nose.cyl('dark', P(2.42, .75, 0), P(2.355, .74, 0), .035, .052, 20);
  const gear = [[nose.done(jet), V(0, 0, 1), -2.16, null, 0]], doors = new Kit('compuertas');
  for (const s of [1, -1]) {
    const g = new Kit('trenPrincipal', P(5.5, 1.45, s * .42)), pts = range(0, 1, 14).map(u => P(lerp(5.5, 5.32, u), 1.47 - 1.2 * u ** 1.12, s * (.42 + 1.24 * u ** .86))); wheel(g, P, 5.3, .21, s * 1.83, .21, .15);
    for (let i = 0; i < 14; i++) g.cyl('leg', pts[i], pts[i + 1], lerp(.055, .036, i / 14), lerp(.055, .036, (i + 1) / 14), 18); for (let i = 1; i < 14; i++) g.ball('leg', pts[i], lerp(.055, .036, i / 14)); g.cyl('leg', pts[14], P(5.3, .21, s * 1.77), .036, .034, 14); g.cyl('steel', P(5.3, .21, s * 1.72), P(5.3, .21, s * 1.8), .075, .075, 24); g.cyl('rubber', P(5.55, 1.4, s * .47), P(5.36, .3, s * 1.66), .008, .008, 6);
    gear.push([g.done(jet), V(0, 0, 1), -1.6, V(1, 0, 0), s * .785]);
    doors.loft('plain', [P(5.62, 1.4, s * .45), P(6.7, 1.44, s * .45), P(6.7, 1.44, s * .465), P(5.62, 1.4, s * .465)], [P(5.62, 1.16, s * .54), P(6.62, 1.2, s * .54), P(6.62, 1.2, s * .555), P(5.62, 1.16, s * .555)]); doors.poly('black', [P(5.62, 1.4, s * .06), P(6.6, 1.484, s * .06), P(6.6, 1.484, s * .4), P(5.62, 1.4, s * .4)]);
    doors.loft('plain', [P(3.2, 1.475, s * .13), P(4.1, 1.485, s * .13), P(4.1, 1.485, s * .142), P(3.2, 1.475, s * .142)], [P(3.2, 1.31, s * .17), P(4.05, 1.32, s * .17), P(4.05, 1.32, s * .182), P(3.2, 1.31, s * .182)]);
  }
  doors.poly('black', [P(3.02, 1.462, -.11), P(4.1, 1.484, -.11), P(4.1, 1.484, .11), P(3.02, 1.462, .11)]);

  // ---- stores: guided bombs inboard, paired missiles outboard
  const arms = new Kit('armamento');
  for (const s of [1, -1]) {
    const pylon = (z, x0, x1, y0, w = .05) => arms.loft('plain', [P(x0, y0, z - w), P(x1, y0, z - w), P(x1, y0, z + w), P(x0, y0, z + w)], [P(x0 - .12, 1.7, z - w * 1.1), P(x1 + .1, 1.72, z - w * 1.1), P(x1 + .1, 1.72, z + w * 1.1), P(x0 - .12, 1.7, z + w * 1.1)]);
    pylon(s * 2.05, 5.05, 6.1, 1.33); gbu12(arms, P, 3.95, 1.2, s * 2.05);
    pylon(s * 3.35, 5.08, 5.95, 1.42); arms.loft('sidew', [P(4.95, 1.36, s * 3.35 - .2), P(6.2, 1.36, s * 3.35 - .2), P(6.2, 1.36, s * 3.35 + .2), P(4.95, 1.36, s * 3.35 + .2)], [P(5.0, 1.43, s * 3.35 - .09), P(6.1, 1.43, s * 3.35 - .09), P(6.1, 1.43, s * 3.35 + .09), P(5.0, 1.43, s * 3.35 + .09)]);
    for (const d of [-.17, .17]) { const z = s * 3.35 + d, y = 1.25, r = .089, x = 4.72; spindle(arms, P, 'seeker', y, z, [[x, .001], [x + .008, .03], [x + .03, .054], [x + .07, .073], [x + .1, .08]], 30); spindle(arms, P, 'hell', y, z, [[x + .1, .083], [x + .16, r], [x + 1.6, r], [x + 1.63, .07]], 32); for (const b of [.42, .82]) spindle(arms, P, 'amber', y, z, [[x + b, r + .0012], [x + b + .06, r + .0012]], 32); arms.cyl('black', P(x + 1.6, y, z), P(x + 1.634, y, z), .06, .06, 20); fins(arms, P, 'hell', x + .3, x + .4, x + .36, x + .4, y, z, r, .06, .005); fins(arms, P, 'hell', x + 1.22, x + 1.58, x + 1.42, x + 1.58, y, z, r, .085, .006); }
  }

  // ---- propeller
  const HX = 10.24, HY = 1.945, R = 1.402, prop = new Kit('helice', P(HX, HY)); const at = (x, r, a, c = 0) => { const q = a + c / Math.max(r, .05) * 0; return P(x, HY + r * Math.cos(q) - c * Math.sin(q), r * Math.sin(q) + c * Math.cos(q)); };
  spindle(prop, P, 'alu', HY, 0, [[10.125, .322], [10.14, .324], [10.88, .135], [10.9, .13]], 72); spindle(prop, P, 'alu', HY, 0, [[10.9, .13], [10.93, .105], [11.0, .03], [11.034, .001]], 48); k.cyl('dark', P(10.08, HY), P(10.13, HY), .3, .3, 48); spindle(prop, P, 'dark', HY, 0, [[10.36, .2705], [10.366, .2695]], 72);
  const chord = curve([[.2, .1], [.4, .15], [.75, .205], [1.1, .185], [1.3, .13], [1.38, .07], [1.402, .012]]), pitch = curve([[.2, 1.1], [.6, .75], [1, .5], [1.402, .36]]);
  for (let b = 0; b < 3; b++) { const A = b * TAU / 3 + .5, sec = r => { const c = chord(r) / 2, h = lerp(.16, .06, smooth(.2, .8, r)) * c * 2, B = pitch(r); return range(0, 1, 24).map(t => { const u = t * TAU, p = c * Math.cos(u), q = h * .5 * Math.sin(u); return at(HX + p * Math.sin(B) + q * Math.cos(B), r, A, p * Math.cos(B) - q * Math.sin(B)); }); }; prop.grid('prop', range(.2, 1.24, 24).map(sec)); prop.grid('tip', [...range(1.24, 1.38, 8), 1.392, 1.4, R].map(sec)); }

  const G = prop.done(jet), A = arms.done(jet), D = doors.done(jet); eye.done(jet); k.done(jet);
  const edges = creaseLines(jet, 28), blurK = new Kit('helice'), F = blurK; blurK.g.position.copy(P(HX, HY)); blurK.pv = P(HX, HY);
  for (let b = 0; b < 3; b++) for (let i = 0; i < 26; i++) { const a = b * TAU / 3 + i * .026, w = r => chord(r) * .42; for (const [m, r0, r1] of [['blur', .3, 1.24], ['blurT', 1.24, 1.39]]) F.quad(m, at(HX + i * .0002, r0, a, -w(r0)), at(HX + i * .0002, r1, a, -w(r1)), at(HX + i * .0002, r1, a, w(r1)), at(HX + i * .0002, r0, a, w(r0))); }
  const B = blurK.done(jet), still = []; B.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.renderOrder = 4; } }); B.visible = false; G.traverse(o => { if (o.isMesh && ['prop', 'tip'].includes(o.userData.m)) still.push(o); });
  const q = { gear: 0 }, go = (v, t, r) => v + clamp(t - v, -r, r), q1 = new T.Quaternion(), q2 = new T.Quaternion();
  function tick(dt, st, tm) {
    q.gear = go(q.gear, +st.tren, dt / 2); const up = 1 - smooth(0, 1, q.gear);
    for (const [g, a, r, b, w] of gear) { g.quaternion.copy(q1.setFromAxisAngle(a, r * up)); if (b) g.quaternion.multiply(q2.setFromAxisAngle(b, w * smooth(0, .7, up))); g.scale.setScalar(up > .8 ? lerp(1, .6, (up - .8) / .2) : 1); g.visible = q.gear > .02; } D.visible = q.gear > .04; A.visible = st.armas;
    const f = st.mode === 'vuelo', run = f && st.move; B.visible = run; for (const o of still) o.visible = !run;
    if (run) { G.rotation.x += dt * 5; B.rotation.x -= dt * 17; jet.rotation.set(Math.sin(tm * .27) * .07, 0, Math.sin(tm * .33 + 1) * .02 + .02); jet.position.y = Math.sin(tm * .41) * .9; }
  }
  return { group: jet, spin: [], edges, tick, busy: () => q.gear % 1 };
}
