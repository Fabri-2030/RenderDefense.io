// Fighter pilot with a wide-visor helmet, oxygen mask, life preserver, harness vest and g-suit, posed by its joints.
// Joints are metres in the pilot's own frame: (forward, up, right).
import * as T from 'three';
import { curve, lerp, smooth, std } from './kit.js';
const V = (...a) => new T.Vector3(...a), range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
export const pilotMats = () => ({
  suit: std(0x7a7f7c, .92), vest: std(0x626764, .9), web: std(0x3f4442, .85), helmet: std(0x50565a, .5, .1), shell: std(0x24282a, .55, .1), visor: std(0x1b2023, .06, .75), mask: std(0x141617, .6), skinTone: std(0xb5825f, .6), hose: std(0x2c7a7c, .55), glove: std(0x454b4d, .85), boot: std(0x222526, .55), pad: std(0x3f4438, .95), card: std(0xdcdedb, .7), buckle: std(0xaab0b3, .3, .85)
});
export const SIT = { hip: [0, .1, .085], neck: [-.17, .63], head: [-.118, .782], tilt: .02, sh: [-.15, .565, .185], elbow: [-.03, .31, .285], hand: [.25, .285, .27], grip: [1, -.12, -.05], knee: [.45, .18, .135], ankle: [.76, -.13, .125], toe: [.62, .78] };
export const STAND = { hip: [0, .93, .09], neck: [-.015, 1.5], head: [.012, 1.656], tilt: 0, sh: [-.012, 1.435, .185], elbow: [-.02, 1.19, .33], hand: [.05, .97, .43], grip: [.15, -1, .3], knee: [.03, .5, .135], ankle: [-.02, .1, .165], toe: [1, -.12] };
// map turns (forward, up, right) into a scene point
export function pilot(k, map, pose = SIT) {
  const J = (p, s = 1) => V(p[0], p[1], (p[2] || 0) * s), M = v => map(v.x, v.y, v.z);
  const grid = (m, rows) => k.grid(m, rows.map(r => r.map(M)));
  // tube through points: radii [across, deep] at each one, across follows ref; fold = depth of the cloth creases
  function sweep(m, pts, R, o = {}) {
    const n = o.n || (pts.length - 1) * 6, q = o.seg || 20, c = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : new T.LineCurve3(...pts), L = pts.length - 1, ra = curve(R.map((r, i) => [i / L, r[0] ?? r])), rb = curve(R.map((r, i) => [i / L, r[1] ?? r])), ref = o.ref || V(0, 0, 1), rows = [], fo = o.fold || 0, e = o.e || 1;
    range(0, 1, n).forEach((u, i) => {
      const p = c.getPoint(u), t = c.getTangent(u).normalize(), a = ref.clone().addScaledVector(t, -ref.dot(t)).normalize(), b = t.clone().cross(a), rib = o.rib ? 1 + (i % 2 ? .12 : -.06) : 1;
      const ring = w => range(0, 6.28319, q).map(h => { const f = 1 + fo * (Math.sin(u * 31 + Math.sin(h * 2 + L) * 2.2) * .6 + Math.sin(u * 17 - h * 3) * .4), C = Math.cos(h), S = Math.sin(h); return p.clone().addScaledVector(a, w * ra(u) * rib * f * Math.sign(C) * Math.abs(C) ** e).addScaledVector(b, w * rb(u) * rib * f * Math.sign(S) * Math.abs(S) ** e); });
      if (!i && !o.open) rows.push(ring(.001)); rows.push(ring(1)); if (i === n && !o.open) rows.push(ring(.001));
    }); grid(m, rows);
  }
  // ellipsoid on three axes
  const ell = (m, c, a, b, d, [ra, rb, rd]) => grid(m, range(-Math.PI / 2, Math.PI / 2, 14).map(v => range(0, 6.28319, 22).map(h => c.clone().addScaledVector(a, ra * Math.cos(v) * Math.cos(h)).addScaledVector(d, rd * Math.cos(v) * Math.sin(h)).addScaledVector(b, rb * Math.sin(v)))));
  // soft box: a on the local axes with rounded edges
  const box = (m, c, a, b, d, [ra, rb, rd]) => { const p = (w, h) => range(0, 6.28319, 16).map(t => { const C = Math.cos(t + .3927), S = Math.sin(t + .3927); return c.clone().addScaledVector(d, h * rd).addScaledVector(a, w * ra * Math.sign(C) * Math.abs(C) ** .35).addScaledVector(b, w * rb * Math.sign(S) * Math.abs(S) ** .35); }); grid(m, [p(.001, -1), p(.88, -1), p(1, -.6), p(1, .6), p(.88, 1), p(.001, 1)]); };
  const hip = J([pose.hip[0], pose.hip[1]]), neck = J(pose.neck), up = neck.clone().sub(hip).normalize(), R = V(0, 0, 1), fw = up.clone().cross(R).multiplyScalar(up.clone().cross(R).x < 0 ? -1 : 1), TL = neck.distanceTo(hip);
  const C = (a, b, c) => hip.clone().addScaledVector(fw, a).addScaledVector(up, b * TL / .56).addScaledVector(R, c);
  // ---- torso: flight suit, then the vest over it
  sweep('suit', [C(0, -.09, 0), C(0, 0, 0), C(.005, .12, 0), C(.005, .28, 0), C(0, .42, 0), C(-.005, .5, 0), C(0, .575, 0), C(.002, .615, 0)], [[.125, .1], [.17, .118], [.158, .108], [.17, .115], [.183, .108], [.135, .085], [.07, .07], [.064, .066]], { fold: .022, n: 44, seg: 34, e: .88 });
  sweep('vest', [C(.004, .09, 0), C(.006, .16, 0), C(.01, .28, 0), C(.006, .4, 0), C(0, .475, 0)], [[.166, .122], [.168, .126], [.18, .134], [.182, .126], [.145, .1]], { n: 26, seg: 34, e: .82, fold: .008 });
  sweep('web', [C(.004, .085, 0), C(.004, .115, 0)], [[.171, .126], [.171, .126]], { n: 2, seg: 34, e: .82 });
  for (const s of [1, -1]) {
    // life preserver lobes round the neck and down the chest
    sweep('suit', [C(-.08, .545, -s * .008), C(-.068, .55, s * .06), C(-.005, .54, s * .102), C(.075, .47, s * .102), C(.122, .38, s * .085), C(.135, .29, s * .078), C(.13, .24, s * .076)], [[.03, .03], [.036, .034], [.04, .034], [.042, .032], [.04, .026], [.038, .024], [.03, .016]], { n: 34, seg: 16, ref: V(0, 0, 1), fold: .02 });
    // harness: shoulder strap, hardware, pouches
    sweep('web', [C(-.11, .4, s * .1), C(-.075, .49, s * .118), C(0, .517, s * .135), C(.085, .46, s * .135), C(.137, .33, s * .125), C(.13, .16, s * .11)], [.022, .022, .022, .022, .022, .022].map(a => [a, .0045]), { n: 28, seg: 10 });
    box('buckle', C(.137, .37, s * .131), R, up, fw, [.022, .03, .008]); box('buckle', C(.136, .2, s * .113), R, up, fw, [.02, .014, .008]);
    box('vest', C(.13, .17, s * .062), R, up, fw, [.042, .05, .022]); box('web', C(.147, .195, s * .062), R, up, fw, [.043, .012, .008]);
    box('vest', C(.03, .2, s * .178), fw, up, R, [.06, .07, .02]); box('web', C(.03, .235, s * .19), fw, up, R, [.061, .012, .011]);
    // ---- arm: sleeve with creases, cuff, glove with fingers
    const sh = J(pose.sh, s), el = J(pose.elbow, s), ha = J(pose.hand, s), arm = sh.clone().lerp(el, .5), fore = el.clone().lerp(ha, .55), dir = ha.clone().sub(el).normalize();
    ell('suit', C(0, .462, s * .135), R, up, fw, [.085, .052, .07]); ell('suit', sh.clone().addScaledVector(R, -s * .012), R, up, fw, [.078, .078, .08]);
    sweep('suit', [sh, arm, el, fore, ha.clone().addScaledVector(dir, -.035)], [[.07, .074], [.061, .064], [.053, .055], [.048, .047], [.034, .033]], { n: 44, seg: 22, fold: .055, ref: V(0, 0, 1) });
    box('vest', sh.clone().lerp(el, .4).addScaledVector(R, s * .056), el.clone().sub(sh).normalize(), fw, R, [.05, .036, .01]);
    const g = J(pose.grip, s).normalize(), side = V(0, 0, s), pal = side.clone().addScaledVector(g, -side.dot(g)).normalize(), nor = g.clone().cross(pal);
    sweep('glove', [ha.clone().addScaledVector(dir, -.055), ha.clone().addScaledVector(dir, -.01), ha.clone().addScaledVector(g, .035), ha.clone().addScaledVector(g, .075)], [[.048, .046], [.034, .031], [.042, .024], [.041, .018]], { n: 14, seg: 16, ref: pal });
    const down = nor.y > 0 ? nor.clone().negate() : nor.clone(), curl = pose === SIT ? down : pal.clone().negate();
    for (let i = 0; i < 4; i++) { const b = ha.clone().addScaledVector(g, .07).addScaledVector(pal, (i - 1.5) * .021), l = [.068, .078, .074, .058][i]; sweep('glove', [b, b.clone().addScaledVector(g, l * .5).addScaledVector(curl, .008), b.clone().addScaledVector(g, l * .8).addScaledVector(curl, .034), b.clone().addScaledVector(g, l * .7).addScaledVector(curl, .058)], [.0115, .011, .0105, .009], { n: 10, seg: 10, ref: pose === SIT ? pal : nor }); }
    { const b = ha.clone().addScaledVector(g, .02).addScaledVector(pal, -.03); sweep('glove', [b, b.clone().addScaledVector(g, .035).addScaledVector(pal, -.022).addScaledVector(curl, .012), b.clone().addScaledVector(g, .066).addScaledVector(pal, -.016).addScaledVector(curl, .032)], [.015, .0125, .01], { n: 8, seg: 10, ref: nor }); }
    // ---- leg: suit, g-suit bladder and zip, kneeboard, pocket, boot
    const hp = J(pose.hip, s), kn = J(pose.knee, s), an = J(pose.ankle, s), th = hp.clone().lerp(kn, .5), ca = kn.clone().lerp(an, .38), td = kn.clone().sub(hp).normalize(), cd = an.clone().sub(kn).normalize();
    const front = d => { const f = R.clone().cross(d); if (f.y + f.x < 0) f.negate(); return f.normalize(); }, tf = front(td), cf = front(cd);
    sweep('suit', [hp.clone().addScaledVector(td, -.06), hp, th, kn, ca, an.clone().addScaledVector(cd, -.07)], [[.08, .085], [.094, .1], [.084, .09], [.062, .066], [.062, .066], [.045, .047]], { n: 52, seg: 26, fold: .04 });
    sweep('vest', [hp.clone().lerp(kn, .3), hp.clone().lerp(kn, .5), hp.clone().lerp(kn, .76)], [[.097, .104], [.092, .098], [.077, .082]], { n: 16, seg: 26, fold: .014 }); sweep('vest', [kn.clone().lerp(an, .2), ca, kn.clone().lerp(an, .7)], [[.067, .072], [.07, .075], [.057, .061]], { n: 16, seg: 26, fold: .014 });
    sweep('web', [hp.clone().lerp(kn, .3).addScaledVector(R, s * .098), hp.clone().lerp(kn, .76).addScaledVector(R, s * .078)], [[.006, .004], [.006, .004]], { n: 6, seg: 8, ref: tf });
    const sf = hp.clone().lerp(kn, .72); box('card', sf.clone().addScaledVector(tf, .088), R, td, tf, [.05, .07, .007]); box('web', sf.clone().addScaledVector(tf, .096).addScaledVector(td, -.062), R, td, tf, [.045, .009, .006]); for (const e of [-.035, .04]) sweep('web', [sf.clone().addScaledVector(td, e - .012), sf.clone().addScaledVector(td, e + .012)], [[.083, .087], [.08, .084]], { n: 2, seg: 26 });
    box('vest', ca.clone().addScaledVector(R, s * .066), cd, cf, R, [.07, .045, .014]);
    const toe = V(pose.toe[0], pose.toe[1], s * .06).normalize(), sole = toe.clone().cross(R); if (sole.dot(cd) < 0) sole.negate();
    sweep('boot', [an.clone().addScaledVector(cd, -.11), an.clone().addScaledVector(cd, -.05), an.clone().addScaledVector(cd, .005)], [[.057, .06], [.051, .056], [.044, .06]], { n: 12, seg: 20, fold: .012 });
    const heel = an.clone().addScaledVector(sole, .045).addScaledVector(toe, -.055); sweep('boot', [heel, heel.clone().addScaledVector(toe, .07).addScaledVector(sole, -.012), heel.clone().addScaledVector(toe, .15), heel.clone().addScaledVector(toe, .215).addScaledVector(sole, .008), heel.clone().addScaledVector(toe, .262).addScaledVector(sole, .014)], [[.035, .036], [.042, .053], [.046, .041], [.047, .031], [.03, .02]], { n: 24, seg: 20 });
    sweep('web', [heel.clone().addScaledVector(sole, .034).addScaledVector(toe, -.022), heel.clone().addScaledVector(sole, .037).addScaledVector(toe, .1), heel.clone().addScaledVector(sole, .037).addScaledVector(toe, .2), heel.clone().addScaledVector(sole, .034).addScaledVector(toe, .275)], [[.034, .009], [.036, .009], [.046, .009], [.027, .008]], { n: 14, seg: 14, e: .6 });
  }
  box('buckle', C(.142, .3, 0), R, up, fw, [.026, .026, .01]); sweep('web', [C(.14, .3, -.13), C(.146, .3, 0), C(.14, .3, .13)], [.016, .016, .016].map(a => [a, .005]), { n: 12, seg: 10, ref: up }); sweep('web', [C(.128, .43, 0), C(.137, .12, 0)], [[.005, .003], [.005, .003]], { n: 4, seg: 8 });
  sweep('vest', [C(.09, .0, -.1), C(.118, -.03, 0), C(.09, .0, .1)], [.03, .034, .03].map(a => [a, .012]), { n: 12, seg: 12, ref: up });
  // ---- head: skin, helmet shell, brow unit, visor, mask and hose
  const hd = J(pose.head), hf = V(Math.cos(pose.tilt), Math.sin(pose.tilt), 0), hu = V(-hf.y, hf.x, 0), H = (a, b, c = 0) => hd.clone().addScaledVector(hf, a).addScaledVector(hu, b).addScaledVector(R, c);
  sweep('skinTone', [C(-.002, .52, 0), H(-.02, -.08), H(-.005, -.02)], [[.062, .064], [.058, .062], [.06, .07]], { n: 12 }); ell('skinTone', H(.012, -.012), hf, hu, R, [.1, .118, .08]);
  const sph = (az, el, g = 1) => { const c = Math.cos(el), f = Math.cos(az); return H(c * f * (f > 0 ? .132 : .152) * g - .004, Math.sin(el) * (el > 0 ? .14 : .135) * g + .008, c * Math.sin(az) * .119 * g); };
  const rim = az => { const a = Math.abs(az); return lerp(lerp(.2, -.92, smooth(.85, 1.3, a)), -.62, smooth(1.9, 2.7, a)); }, az = range(-Math.PI, Math.PI, 72);
  grid('helmet', range(0, 1, 26).map(u => az.map(a => sph(a, lerp(rim(a), Math.PI / 2, u))))); for (const [g0, g1] of [[1, 1.025], [1.025, 1.025], [1.025, .93]]) grid('shell', [0, 1].map(j => az.map(a => sph(a, rim(a) + (g0 === g1 && j ? .07 : g0 !== g1 ? 0 : 0) + (g0 < g1 ? .07 : 0), j ? g1 : g0))));
  grid('visor', range(0, 1, 12).map(u => range(-1.12, 1.12, 40).map(a => { const lo = -.36 + .2 * Math.exp(-((a / .3) ** 2)) - .1 * smooth(.5, 1, Math.abs(a)); return sph(a, lerp(lo, .42, u), 1.055 + .03 * Math.sin(u * Math.PI)); })));
  grid('shell', [[.37, 1.0], [.37, 1.085], [.5, 1.095], [.66, 1.075], [.74, 1.0]].map(([e, g]) => range(-1.2, 1.2, 44).map(a => sph(a, e - .12 * smooth(.7, 1.2, Math.abs(a)), g + .025 * Math.exp(-((a / .22) ** 2))))));
  grid('shell', range(-.1, .1, 4).map(w => range(.7, 2.75, 26).map(e => { const p = sph(0, Math.min(e, Math.PI / 2), 1.022 - w * w * 2), q = sph(Math.PI, Math.PI - Math.max(e, Math.PI / 2), 1.022 - w * w * 2), o = e < Math.PI / 2 ? p : q; return o.addScaledVector(R, w * .22); })));
  for (const s of [1, -1]) {
    ell('shell', H(-.012, -.018, s * .112), hf, hu, R, [.05, .058, .02]); ell('helmet', H(-.012, -.018, s * .124), hf, hu, R, [.033, .038, .014]); box('shell', H(.05, .05, s * .117), hf, hu, R, [.026, .014, .012]); k.cyl('buckle', M(H(.052, .005, s * .108)), M(H(.052, .005, s * .127)), .008, .008, 12);
    sweep('web', [H(.1, -.058, s * .045), H(.075, -.045, s * .092), H(.035, -.03, s * .118)], [.009, .009, .009].map(a => [a, .004]), { n: 10, seg: 8, ref: hu }); sweep('web', [H(.09, -.09, s * .038), H(.05, -.082, s * .082), H(.02, -.062, s * .11)], [.007, .007, .007].map(a => [a, .004]), { n: 10, seg: 8, ref: hu });
    ell('mask', H(.108, -.078, s * .036), hf, hu, R, [.024, .022, .018]);
  }
  sweep('mask', [H(.075, -.055), H(.105, -.058), H(.135, -.066), H(.158, -.076), H(.168, -.08)], [[.058, .062], [.054, .055], [.041, .042], [.03, .03], [.024, .024]], { n: 18, seg: 24 }); k.cyl('shell', M(H(.166, -.08)), M(H(.176, -.083)), .02, .018, 20); k.cyl('buckle', M(H(.175, -.082)), M(H(.179, -.083)), .011, .011, 16);
  sweep('mask', [H(.125, -.085), H(.13, -.115), H(.122, -.135)], [.021, .021, .02], { n: 8 });
  const hose = [H(.122, -.13), H(.125, -.175, -.012), C(.178, .37, -.03), C(.176, .25, -.075), C(.155, .12, -.135), C(.09, .05, -.195)]; sweep('hose', hose, hose.map(() => .0155), { n: 96, seg: 14, rib: true });
  box('shell', C(.075, .045, -.2), fw, up, R, [.035, .028, .022]); k.cyl('buckle', M(C(.085, .06, -.2)), M(C(.096, .078, -.196)), .017, .017, 16);
}
