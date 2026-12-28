// Geometry is written in the pixel coordinates of the side-view plan:
// X = plan x (bow at 1574), Y = plan y (down), Z = half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, clamp, interp, patched, std, makeKit, creaseLines } from '../comun/kit.js';
export const S = 0.1;
export const P = (X, Y, Z = 0) => new T.Vector3((X - 820) * S, (520 - Y) * S, Z * S);

export const mats = {};
const STEEL = `
 vec3 an=abs(normalize(cross(dFdx(vP),dFdy(vP))));
 vec2 q=an.y>.7?vP.xz:(an.x>.7?vP.zy:vP.xy);
 float px=max(length(dFdx(q)),length(dFdy(q)));float gk=1.-smoothstep(.04,.16,px); float grain=mix(.5,vn(q*vec2(1.1,5.))*.5+vn(q*vec2(5.,.9))*.5,gk);
 float big=vn(q*.35+7.);
 vec2 g=q/vec2(2.8,1.4); vec2 fw=fwidth(g); vec2 e=abs(fract(g-.5)-.5)/max(fw,vec2(1e-4));
 float seam=(1.-min(min(e.x,e.y),1.))*(1.-smoothstep(.08,.3,max(fw.x,fw.y)));
 diffuseColor.rgb*=.93+.07*grain+.07*big-.09*seam;
 roughnessFactor=clamp(roughnessFactor+(grain-.5)*.16,.05,1.);`;
const HELI = `
 vec2 h=vec2(vP.x/.1+820.,520.-vP.y/.1);
 float c=smoothstep(.48,.54,vn(h*.055+3.)*.7+vn(h*.13)*.3);
 diffuseColor.rgb=mix(vec3(.21,.22,.26),vec3(.085,.09,.105),c);
 bool gl=(h.x>247.&&h.x<270.&&h.y>411.+(h.x-247.)*.02&&h.y<416.+(h.x-247.)*.5&&h.y<425.&&(h.x<257.5||h.x>259.));
 gl=gl||(h.y>415.5&&h.y<425.&&((h.x>196.&&h.x<204.)||(h.x>217.&&h.x<224.)));
 if(gl){diffuseColor.rgb=vec3(.006,.014,.018);roughnessFactor=.06;}`;
mats.grey = patched(std(0x7b8286, .55, .12), STEEL);
mats.deck = patched(std(0x71777a, .8, .05), STEEL);
mats.black = std(0x0c0d0e, .6);
mats.boot = patched(std(0x222526, .55), STEEL);
mats.red = patched(std(0x641818, .62), STEEL);
mats.glass = std(0x04080a, .06, .3);
mats.dark = std(0x24272a, .5, .4);
mats.brass = std(0xb08d3c, .32, .85);
mats.gold = std(0xc09a55, .45, .5);
mats.heli = patched(std(0xffffff, .38, .2), HELI);
mats.rotor = std(0x1b1d20, .55, .1);
mats.light = std(0x8f9598, .5, .1);
mats.net = std(0xaab3b8, .8, 0, { transparent: true, opacity: .16, depthWrite: false });
mats.line = std(0x43484b, .8);

const Kit = makeKit(P, S, mats);

// ---- hull lines -------------------------------------------------------
const TOP = [[69, 446], [436, 446], [452, 346], [836, 346], [841, 362], [1152, 362], [1168, 387], [1252, 387], [1266, 405], [1435, 405], [1525, 413], [1574, 429]];
const top = x => interp(TOP, x);
const kn = x => x < 860 ? 485 : (() => { const l = 461 - (x - 1230) * 31 / 344; if (x > 1150) return l; const t = (x - 860) / 290; return lerp(485, 468.2, t * t * (3 - 2 * t) * .55 + t * t * .45); })();
const wk = x => { const s = clamp((1574 - x) / 600, 0, 1); return (x < 400 ? lerp(107, 110, (x - 69) / 331) : 110) * (1 - (1 - s) ** 2.1); };
export const sideZ = (x, y) => Math.max(0, wk(x) - .24 * (kn(x) - y) * clamp((1574 - x) / 80, 0, 1));
const wwl = x => (x < 500 ? lerp(88, 101, clamp((x - 90) / 410, 0, 1)) : 101);
const keel = x => x > 318 ? 579 : interp([[90, 533], [150, 535], [195, 541], [230, 549], [275, 562], [300, 571], [318, 579]], x);
const STEM = [[430, 1574], [513, 1484], [520, 1478], [527, 1478], [535, 1484], [543, 1493], [552, 1498], [562, 1495.5], [570, 1488], [576, 1473], [579, 1450]];
const stem = y => interp(STEM, y);
const tran = y => 69 + clamp(y - 446, 0, 87) * .385;
const ease = q => 1 - (1 - clamp(q, 0, 1)) ** 1.9;
function under(x, y) {
  const s = Math.max(0, stem(y) - x), t = clamp((y - 527) / (keel(x) - 527), 0, 1), q = clamp((1480 - x) / 620, 0, 1);
  const main = wwl(x) * ease(s / 700) * Math.pow(Math.max(0, 1 - Math.pow(t, 1.12 + .75 * q)), .66);
  const b = 14 * Math.sqrt(Math.max(0, 1 - ((y - 555) / 25) ** 2)) * Math.sqrt(clamp(s / 45, 0, 1)) * clamp((x - 1180) / 160, 0, 1);
  return Math.cbrt(main ** 3 + b ** 3);
}

function hull(k) {
  const st = new Set(); for (let x = 69; x <= 1574; x += 7) st.add(x); TOP.forEach(a => st.add(a[0])); [840, 1150, 1480, 1540, 1560, 1568].forEach(x => st.add(x));
  const xs = [...st].sort((a, b) => a - b), u = x => (x - 69) / 1505;
  const map = (x, y) => lerp(tran(y), stem(y), u(x));
  for (const s of [1, -1]) {
    const l0 = xs.map(x => P(x, top(x), s * sideZ(x, top(x))));
    const l1 = xs.map(x => { const X = lerp(tran(485), 1574, u(x)); return P(X, kn(X), s * wk(X)); });
    // flare between knuckle and boot-top, concave towards the bow
    const N = 8, fl = xs.map((x, i) => { const r = []; for (let j = 0; j <= N; j++) { const t = j / N, a = l1[i], X2 = map(x, 513), z2 = wwl(X2) * ease((1484 - X2) / 700) + 1.5 * clamp((1484 - X2) / 40, 0, 1);
      const bow = clamp((x - 900) / 500, 0, 1), tt = lerp(t, 1 - (1 - t) ** 1.55, bow); r.push(new T.Vector3(lerp(a.x, (X2 - 820) * S, t), lerp(a.y, .7, t), lerp(a.z, s * z2 * S, tt))); } return r; });
    k.grid('grey', xs.map((_, i) => [l0[i], l0[i].clone().lerp(l1[i], .5), l1[i]])); k.grid('grey', fl);
    k.grid('boot', xs.map((x, i) => [fl[i][N], P(map(x, 520), 520, s * wwl(map(x, 520)) * ease((1478 - map(x, 520)) / 700)), P(map(x, 527), 527, s * under(map(x, 527), 527))]));
    const lv = [527, 529, 531, 532.2, 533.1, 535, 539, 543, 548, 552, 557, 562, 566, 570, 573, 576, 577.5, 579];
    k.grid('red', xs.map(x => lv.map(y => { const X = map(x, y), Y = Math.min(y, keel(X)); return P(X, Y, s * (Y >= keel(X) - .01 ? 0 : under(X, Y))); })));
  }
  // transom
  const yy = [446, 485, 513, 520, 527, 529, 531, 532.2, 533.1, 533.24], zz = yy.map((y, i) => i === 0 ? sideZ(69, 446) : i === 1 ? wk(84) : y <= 520 ? 88.6 : y >= 533.2 ? 0 : under(tran(y), y)), tm = ['grey', 'grey', 'boot', 'boot', 'red', 'red', 'red', 'red', 'red'];
  for (let i = 0; i < 9; i++) k.quad(tm[i], P(tran(yy[i]), yy[i], -zz[i]), P(tran(yy[i]), yy[i], zz[i]), P(tran(yy[i + 1]), yy[i + 1], zz[i + 1]), P(tran(yy[i + 1]), yy[i + 1], -zz[i + 1]));
}
function deck(k, m, x0, x1, yf = top, z0 = null, z1 = null, step = 10) {
  const xs = [x0]; for (let x = Math.ceil(x0 / step) * step + .01; x < x1; x += step) xs.push(x); xs.push(x1);
  k.grid(m, xs.map(x => { const y = yf(x), w = sideZ(x, y); return [P(x, y, z0 ?? -w), P(x, y, z1 ?? w)]; }));
}
const sideLine = (k, x0, y0, x1, y1, w = .7) => { for (const s of [1, -1]) { const q = (x, y) => P(x, y, s * (sideZ(x, y) + .25)); y0 === y1 ? k.quad('line', q(x0, y0), q(x1, y1), q(x1, y1 + w), q(x0, y0 + w)) : k.quad('line', q(x0, y0), q(x0 + w, y0), q(x1 + w, y1), q(x1, y1)); } };

function decoy(k, X, Y, Z, s, dir = 1) {
  k.loft('grey', [P(X - 7, Y, Z - 5), P(X + 8, Y, Z - 5), P(X + 8, Y, Z + 5), P(X - 7, Y, Z + 5)], [P(X - 5, Y - 7, Z - 4), P(X + 7, Y - 13, Z - 4), P(X + 7, Y - 13, Z + 4), P(X - 5, Y - 7, Z + 4)]);
  for (let i = 0; i < 7; i++) for (const r of [-2.4, 2.4]) { const a = (i - 3) * .09; const b = P(X - 6 + i * 2, Y - 8 - i * .7, Z + r); k.cyl('light', b, b.clone().add(new T.Vector3(a * dir, 1, s * .35).normalize().multiplyScalar(1.35)), .85, .85, 8); }
}

export function buildShip() {
  const ship = new T.Group(), k = new Kit('casco'), spin = [];
  hull(k);
  // ---- decks & hangar block
  k.quad('grey', P(436, 446, -sideZ(436, 446)), P(436, 446, sideZ(436, 446)), P(452, 346, sideZ(452, 346)), P(452, 346, -sideZ(452, 346)));
  const HF = [P(436, 446, -99), P(436, 446, 99), P(452, 346, 77), P(452, 346, -77)];
  // hangar door: shallow frame + slats
  const dz = z => (z + 88) / 176;
  k.pane('light', HF, dz(-47), dz(47), 0, .84, .05); k.pane('grey', HF, dz(-45), dz(45), 0, .825, .09);
  for (let i = 1; i < 5; i++) k.pane('line', HF, dz(-45), dz(45), i * .165, i * .165 + .004, .11);
  for (const [a, b] of [[-73, -64], [-62, -53]]) k.pane('glass', HF, dz(a), dz(b), .74, .88, .08);
  for (const z of [58, 64]) k.cyl('light', P(436, 446, z), P(451, 352, z * .97), .5, .5, 6); for (let i = 1; i < 18; i++) { const t = i / 18; k.cyl('light', P(435.6 + 15 * t, 446 - 94 * t, 58), P(435.6 + 15 * t, 446 - 94 * t, 63.6), .4, .4, 5); }
  deck(k, 'deck', 452, 836);
  const wr = 75; k.quad('grey', P(836, 346, -sideZ(836, 346)), P(836, 346, sideZ(836, 346)), P(838, 388, 86), P(838, 388, -86));
  deck(k, 'deck', 838, 968, () => 388); deck(k, 'deck', 962, 1152, () => 362.4);
  for (const s of [1, -1]) { k.grid('grey', [841, 880, 920, 963].map(x => [P(x, 362, s * (sideZ(x, 362) - 2)), P(x, 388, s * (sideZ(x, 362) - 2))])); k.grid('grey', [841, 880, 920, 963].map(x => [P(x, 362, s * sideZ(x, 362)), P(x, 362, s * (sideZ(x, 362) - 2))])); }
  // boat bays / side doors
  sideLine(k, 598, 431, 701, 431); sideLine(k, 701, 445, 715, 445); sideLine(k, 715, 416, 715, 445); sideLine(k, 723, 442, 826, 442); sideLine(k, 826, 400, 826, 442); sideLine(k, 906, 445, 938, 445); sideLine(k, 938, 427, 938, 445);
  // ---- aft launcher pedestal
  k.sym('grey', [[453, 37], [519, 37]], 346, [[456, 32], [515, 32]], 327);
  k.fr('light', [466, 508, 21, 327], [469, 505, 19, 323]); for (const [x, z] of [[468, 20], [506, 20], [468, -20], [506, -20]]) k.cyl('grey', P(x, 327, z), P(x, 321.5, z), 3.5);
  k.cyl('grey', P(487, 324, 0), P(487, 312, 0), 12); k.cyl('light', P(487, 312, 0), P(487, 309, 0), 14);
  for (const s of [1, -1]) k.loft('light', [P(477, 311, s * 13), P(496, 311, s * 13), P(496, 311, s * 17), P(477, 311, s * 17)], [P(481, 286, s * 13), P(492, 286, s * 13), P(492, 286, s * 16), P(481, 286, s * 16)]);
  { const pr = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .196, c = Math.cos(a), q = Math.sin(a); pr.push([Math.sign(c) * Math.abs(c) ** .6 * 12.2, Math.sign(q) * Math.abs(q) ** .6 * 11.3]); }
    k.loft('grey', pr.map(([z, y]) => P(462.5, 289 + y, z)), pr.map(([z, y]) => P(510.5, 289 + y, z)));
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (const x of [510.8]) k.cyl('dark', P(x - .2, 281.5 + a * 7.3, -7.5 + b * 7.5), P(x + .2, 281.5 + a * 7.3, -7.5 + b * 7.5), 2.7, 2.7, 14); }
  decoy(k, 587, 346, 62, 1); decoy(k, 587, 346, -58, -1);
  k.cyl('light', P(616, 346, -66), P(613, 191, -70), 1, .3, 8); k.ball('light', P(613, 191, -70), .8);
  // ---- aft deckhouse + small mast
  k.sym('grey', [[635, 37], [716, 48]], 346, [[641, 31], [718, 36]], 304);
  k.fr('grey', [650, 668, 9, 304], [657, 665, 3.5, 259]); k.cyl('light', P(662, 260), P(662, 226), 2, 1.5); k.cyl('light', P(662, 226), P(662, 222), 2.4, 1); k.ball('light', P(662, 220), 1.7);
  k.fr('light', [664, 685, 1, 263], [664, 685, 1, 261]); k.fr('light', [660, 664, 22, 263], [660, 664, 22, 260.5]); k.cyl('light', P(683, 262), P(683, 251), .7);
  for (const z of [-21, -11, 11, 21]) k.cyl('light', P(662, 261, z), P(662, Math.abs(z) > 15 ? 244 : 250, z), .5);
  k.loft('grey', [P(655, 283, -3), P(655, 283, 3), P(654, 276, 3), P(654, 276, -3)], [P(643, 277, -3), P(643, 277, 3), P(643, 274, 3), P(643, 274, -3)]); k.ball('light', P(649, 269), 3.6);
  for (const s of [1, -1]) {
    k.loft('grey', [P(668, 330, s * 36), P(690, 330, s * 38), P(690, 304, s * 33), P(664, 304, s * 32)], [P(674, 306, s * 50), P(682, 306, s * 50), P(684, 303.5, s * 54), P(667, 303.5, s * 54)]);
    k.lathe('light', 675.5, s * 46, [[0, 282], [3.5, 282.6], [6.6, 285], [8.7, 288.5], [9.5, 293], [9.2, 298], [8.4, 303.5]], 40);
  }
  // ---- funnel
  k.sym('grey', [[709, 57], [837, 54]], 346, [[715, 40], [813.5, 32]], 271);
  { const b = [P(715, 271, 40), P(813.5, 271, 32), P(813.5, 271, -32), P(715, 271, -40)], t = [P(713, 259, 39), P(812, 270, 32), P(812, 270, -32), P(713, 259, -39)]; k.loft('black', b, t);
    const y = x => 259 + (x - 713) / 9; k.quad('grey', P(724, y(724) - .25, 27), P(811, y(811) - .25, 30), P(811, y(811) - .25, -30), P(724, y(724) - .25, -27));
    const ring = (x, z, r, h) => { k.cyl('gold', P(x, y(x), z), P(x, y(x) - h, z), r, r, 40, false); k.cyl('gold', P(x, y(x), z), P(x, y(x) - h, z), r * .84, r * .84, 40, false); const g = new T.RingGeometry(r * .84 * S, r * S, 40); g.rotateX(-Math.PI / 2); const c = P(x, y(x) - h, z); g.translate(c.x, c.y, c.z); k.add('gold', g); k.cyl('black', P(x, y(x) - .3, z), P(x, y(x) - .6, z), r * .84, r * .84, 40); };
    ring(776, 3, 11.5, 2.6); ring(748, -7, 3.8, 1.2); ring(748, 7, 3.8, 1.2); }
  for (const s of [1, -1]) {
    k.loft('grey', [P(802, 314, s * 45), P(824, 314, s * 43), P(820, 298, s * 38), P(800, 298, s * 40)], [P(804, 302, s * 55), P(818, 302, s * 55), P(819, 296, s * 56), P(802, 296, s * 56)]);
    k.lathe('light', 809.5, s * 48, [[0, 283], [2.6, 283.6], [4.8, 286], [5.3, 290], [4.9, 296]], 28);
    // side gun platforms
    const pl = [[775, 78], [776, 101], [786, 106], [836, 106], [838, 78]].map(([x, z]) => [x, z * s]);
    k.loft('grey', pl.map(([x, z]) => P(x, 353, z)), pl.map(([x, z]) => P(x, 350.5, z)));
    k.loft('grey', [P(812, 393, s * 90), P(838, 393, s * 90), P(838, 353, s * 81), P(776, 353, s * 80)], [P(814, 385, s * 93), P(837, 385, s * 93), P(836, 353, s * 105), P(786, 353, s * 105)]);
    for (const h of [335, 343]) for (let i = 0; i < 4; i++) k.cyl('light', P(pl[i][0], h, pl[i][1]), P(pl[i + 1][0], h, pl[i + 1][1]), .5, .5, 6);
    for (const [x, z] of [...pl, [803, 106 * s], [820, 106 * s]]) k.cyl('light', P(x, 351, z), P(x, 335, z), .5, .5, 6);
    k.cyl('grey', P(804, 351, s * 91), P(804, 345, s * 91), 9, 7); k.loft('light', [P(791, 345, s * 80), P(817, 345, s * 80), P(817, 345, s * 101), P(791, 345, s * 101)], [P(796, 319, s * 82), P(812, 319, s * 82), P(810, 325, s * 97), P(798, 325, s * 97)]);
    k.cyl('dark', P(804, 332, s * 97), P(804, 331, s * 119), 1.4, 1); k.ball('light', P(795, 316, s * 84), 2.6);
  }
  // ---- inclined canister racks, one facing each side
  for (const [x0, x1, s] of [[870, 887, 1], [907, 923, -1]]) for (const x of [x0, x1]) for (const l of [0, 1]) {
    const e = .5, d = P(820, 520 - Math.sin(e) * 100, s * Math.cos(e) * 100).multiplyScalar(.1).normalize(), a = P(x, 379 - l * 13.6, -s * (32 + l * 6)), at = t => a.clone().addScaledVector(d, t);
    k.cyl('grey', a, at(7.8), 5.6, 5.6, 24); for (const t of [.1, 2.1, 4.2, 6.3, 7.5]) k.cyl('light', at(t), at(t + .32), 6.7, 6.7, 24); k.cyl('dark', at(7.82), at(7.86), 4.6, 4.6, 24);
  }
  for (const [x0, x1, s] of [[864, 893, 1], [901, 929, -1]]) { for (const x of [x0, x1]) { k.cyl('dark', P(x, 388, s * 26), P(x, 344, s * 24), 1.3, 1.3, 8); k.cyl('dark', P(x, 388, -s * 14), P(x, 368, -s * 12), 1.3, 1.3, 8); k.cyl('dark', P(x, 388, -s * 12), P(x, 350, s * 24), 1, 1, 8); } k.cyl('dark', P(x0, 348, s * 24), P(x1, 348, s * 24), 1.3, 1.3, 8); }
  // ---- bridge block
  k.sym('grey', [[963, 78], [1150, 78], [1169, 52]], 388, [[964, 67], [1122, 75], [1142, 33]], 343);
  { const b = [[964, 67], [1115, 75], [1141, 33]], t = [[968, 66], [1120, 76], [1150, 35]]; k.sym('grey', b, 343, t, 318);
    for (const s of [1, -1]) {
      const sd = [P(964, 343, s * 67), P(1115, 343, s * 75), P(1120, 318, s * 76), P(968, 318, s * 66)], an = [P(1115, 343, s * 75), P(1141, 343, s * 33), P(1150, 318, s * 35), P(1120, 318, s * 76)];
      const ux = x => (x - 966) / 151; k.pane('glass', sd, ux(1072), ux(1085), .24, .78); k.pane('glass', sd, ux(1088.5), ux(1101), .24, .78); k.pane('glass', sd, ux(1104), ux(1117), .24, .78, .03, .035);
      k.pane('glass', an, .08, .47, .24, .78); k.pane('glass', an, .54, .93, .24, .78);
      k.pane('line', sd, ux(1030), ux(1031), .02, .8); k.pane('line', sd, ux(1043), ux(1044), .02, .8); k.pane('line', sd, ux(1030), ux(1044), .79, .81);
      for (const x of [1007, 1013]) k.cyl('light', P(x, 343, s * 70.5), P(x, 318, s * 70), .45, .45, 6); for (let i = 1; i < 7; i++) k.cyl('light', P(1007, 343 - i * 3.6, s * 70.5), P(1013, 343 - i * 3.6, s * 70.5), .4, .4, 5);
      // bridge wings
      const o = [[963, 80], [963, 102], [1120, 104], [1146, 72]].map(([x, z]) => [x, z * s]), low = [[966, 80], [967, 95], [1120, 97], [1146, 72]].map(([x, z]) => [x, z * s]);
      k.poly('deck', low.map(([x, z]) => P(x, 359, z))); k.poly('grey', low.map(([x, z]) => P(x, 363, z)));
      for (let i = 0; i < 3; i++) { const q = [P(low[i][0], 363, low[i][1]), P(low[i + 1][0], 363, low[i + 1][1]), P(o[i + 1][0], 343, o[i + 1][1]), P(o[i][0], 343, o[i][1])]; k.quad('grey', ...q); k.cyl('light', q[3], q[2], .8, .8, 6); }
      k.quad('grey', P(963, 363, s * 60), P(963, 343, s * 60), P(963, 343, s * 81), P(966, 363, s * 81));
      decoy(k, 1022, 318, s * 52, s); k.cyl('light', P(1068, 318, s * 44), P(1068, 230, s * 46), .8, .25, 8);
    }
    const fr = [P(1141, 343, -33), P(1141, 343, 33), P(1150, 318, 35), P(1150, 318, -35)]; for (let i = 0; i < 4; i++) k.pane('glass', fr, .03 + i * .245, .03 + i * .245 + .21, .24, .78);
  }
  k.sym('grey', [[1010, 42], [1108, 38], [1122, 22]], 318, [[1010, 32], [1098, 28], [1107, 16]], 298); k.sym('grey', [[1010, 32], [1066, 24]], 298, [[1010, 26], [1051, 18]], 278);
  // ---- integrated mast
  k.sym('grey', [[964, 38], [1034, 38]], 343, [[980, 17], [1018, 17]], 228);
  { const oct = (r, y) => Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * Math.PI * 2; return P(998.5 + Math.cos(a) * r, y, Math.sin(a) * r); });
    k.loft('grey', oct(21, 228), oct(42, 217)); k.loft('grey', oct(42, 217), oct(39.5, 207)); }
  k.lathe('light', 998.5, 0, [[34, 207], [34, 204.5]]); k.lathe('light', 998.5, 0, [[33.4, 204.5], [9.5, 157.5]]); k.lathe('line', 998.5, 0, [[9.8, 158], [9.6, 156.8]]); k.lathe('light', 998.5, 0, [[9.3, 156.8], [5.2, 147.5], [0, 147]]); k.lathe('line', 998.5, 0, [[34.3, 205], [33.9, 204.2]]);
  k.cyl('light', P(998, 148), P(998, 128), 1.4); k.ball('light', P(998, 137), 2.5); k.cyl('light', P(998, 129), P(998, 119), 2.9);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { k.cyl('light', P(998, 144), P(998 + dx * 7.5, 143, dz * 7.5), .6); k.cyl('light', P(998 + dx * 7.5, 146.5, dz * 7.5), P(998 + dx * 7.5, 140, dz * 7.5), 1.5); }
  for (const s of [1, -1]) {
    k.loft('grey', [P(989, 208, s * 38), P(1008, 208, s * 38), P(1008, 217, s * 38), P(989, 217, s * 38)], [P(993, 206, s * 87), P(1000, 206, s * 87), P(1000, 209, s * 87), P(993, 209, s * 87)]);
    k.loft('grey', [P(990, 276, s * 24), P(1006, 276, s * 24), P(1003, 290, s * 26), P(993, 290, s * 26)], [P(992, 275, s * 56), P(1004, 275, s * 56), P(1003, 278, s * 56), P(993, 278, s * 56)]);
    k.cyl('light', P(998, 276, s * 52), P(998, 260, s * 52), .6); k.cyl('light', P(998, 264, s * 52), P(998, 259, s * 52), 1.4); k.cyl('light', P(998, 230, s * 24), P(998, 240, s * 24), 1.6, 2.6);
  }
  k.loft('grey', [P(976, 278, -8), P(976, 278, 8), P(973, 291, 6), P(973, 291, -6)], [P(951, 278, -6), P(951, 278, 6), P(954, 284, 5), P(954, 284, -5)]); k.cyl('light', P(957, 278), P(957, 262), .6); k.cyl('light', P(957, 267), P(957, 261), 1.5);
  k.loft('grey', [P(1019, 258, -11), P(1019, 258, 11), P(1020, 267, 9), P(1020, 267, -9)], [P(1054, 258, -6), P(1054, 258, 6), P(1052, 263, 5), P(1052, 263, -5)]); k.cyl('light', P(1045, 258), P(1045, 250), 4);
  { const r = new Kit('radarNav', P(1045, 248)); r.fr('light', [1025.5, 1064.5, 2, 249.5], [1025.5, 1064.5, 1.2, 246.5]); spin.push([r.done(ship), 'y', 1.6]); }
  // tracking radar
  k.cyl('grey', P(1100, 298), P(1100, 294), 9, 8); k.fr('grey', [1093, 1107, 10, 295], [1096, 1105, 9, 272]);
  { const g = new T.SphereGeometry(13.5 * S, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5); g.scale(1, .95, 1); g.rotateZ(-1.25); const c = P(1102, 277); g.translate(c.x, c.y, c.z); k.add('light', g); k.cyl('grey', P(1090, 281), P(1102, 277), 8, 13.4, 32); }
  k.ball('light', P(1115, 300, 9), 6.3); k.cyl('grey', P(1115, 309, 9), P(1115, 300, 9), 6, 6); for (const s of [1, -1]) { k.cyl('light', P(1144, 318, s * 26), P(1144, 314, s * 26), 1); k.ball('light', P(1144, 312, s * 26), 3.4); }
  // ---- foredeck
  deck(k, 'deck', 1140, 1180); deck(k, 'deck', 1240, 1252); deck(k, 'deck', 1180, 1240, top, null, -16); deck(k, 'deck', 1180, 1240, top, 70, null);
  k.poly('deck', [P(1186, 404, -14), P(1240, 404, -14), P(1240, 404, 69), P(1186, 404, 69)]);
  { const a = [[1180, -16], [1240, -16], [1240, 70], [1180, 70]], b = [[1186, -14], [1240, -14], [1240, 69], [1186, 69]]; k.loft('grey', b.map(([x, z]) => P(x, 404, z)), a.map(([x, z]) => P(x, 387, z)), 0); }
  k.fr('grey', [1230, 1256, 56, 387], [1234, 1253, 54, 384.5]);
  deck(k, 'deck', 1252, 1266, top, null, null, 4); deck(k, 'deck', 1266, 1574, top, null, null, 6);
  k.cyl('dark', P(1311, 406), P(1311, 400), 13, 17, 40); k.cyl('grey', P(1311, 400), P(1311, 396.5), 19.5, 19.5, 40);
  { const g = new Kit('canon', P(1311, 396)); g.sym('grey', [[1284, 14], [1290, 24], [1328, 23], [1340, 11]], 396.5, [[1292, 9], [1296, 14], [1314, 14], [1322, 7]], 364.5);
    g.cyl('dark', P(1330, 382), P(1343, 382), 3); g.cyl('dark', P(1343, 382), P(1356, 382), 1.9, 1.5); g.cyl('dark', P(1356, 382), P(1397, 382), 1.4, 1.1); g.cyl('dark', P(1394, 382), P(1398, 382), 1.7); g.done(ship); }
  for (const s of [1, -1]) {
    for (const x of [1395, 1470]) { const y = top(x), z = s * (sideZ(x, y) - 8); for (const d of [-3, 3]) { k.cyl('dark', P(x + d, y, z), P(x + d, y - 4.5, z), 1.5); k.cyl('dark', P(x + d, y - 4.5, z), P(x + d, y - 5.3, z), 2.1); } }
    k.cyl('grey', P(1432, 405, s * 12), P(1432, 398, s * 12), 4.5, 3.5); k.cyl('grey', P(1432, 398, s * 12), P(1432, 396.5, s * 12), 5);
    // anchor pocket
    const zf = (x, y) => { const a = wk(x), t = (y - kn(x)) / (513 - kn(x)), X2 = x, b = wwl(X2) * ease((1484 - X2) / 700); return lerp(a, b, lerp(t, 1 - (1 - t) ** 1.55, clamp((x - 900) / 500, 0, 1))); };
    const q = (x, y, o = 1.6) => P(x, y, s * (zf(x, y) + o)); k.quad('line', q(1351, 473), q(1363, 463), q(1376, 470), q(1364, 482)); k.cyl('dark', q(1357, 475, 3), q(1369, 468, 3), 1.6); k.cyl('dark', q(1354, 471, 3), q(1361, 480, 3), 1.8);
  }
  k.fr('grey', [1352, 1366, 7, 405], [1353, 1365, 6, 403]); k.fr('grey', [1385, 1395, 5, 405], [1386, 1394, 4, 403.5]);
  // ---- flight-deck nets
  const rail = (a, b, o) => { const up = P(820, 432 + 88), h = y => new T.Vector3(0, (520 - y) * S, 0); const p = (v, y) => new T.Vector3(v.x, (520 - y) * S, v.z); const L = a.distanceTo(b), d = b.clone().sub(a).normalize(); const A = a.clone().addScaledVector(d, .08), B = b.clone().addScaledVector(d, -.08);
    for (const y of [432, 445.5, 455.5]) k.cyl('light', p(A, y), p(B, y), .55, .55, 6); for (const e of [A, B]) k.cyl('light', p(e, 432), p(e, 455.5), .55, .55, 6); k.quad('net', p(A, 432), p(B, 432), p(B, 445.5), p(A, 445.5)); k.quad('grey', p(A, 446), p(B, 446), p(B, 455), p(A, 455)); };
  for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const a = 67 + i * 28.35, f = x => P(x, 446, s * (sideZ(Math.max(69, x), 446) + 3)); rail(f(a), f(a + 28.35)); }
  for (let i = 0; i < 7; i++) rail(P(65, 446, -98 + i * 28), P(65, 446, -70 + i * 28));
  // ---- underwater gear
  for (const s of [1, -1]) {
    const z = s * 46; k.loft('red', [P(103, 579, z - 1), P(124, 579, z - 2), P(126, 579, z), P(124, 579, z + 2), P(103, 579, z + 1)], [P(103, 529, z - 1.5), P(130, 529, z - 4), P(134, 529, z), P(130, 529, z + 4), P(103, 529, z + 1.5)]);
    k.cyl('red', P(172, 573.5, z), P(400, 560, z), 2.4, 2.4, 16); k.lathe; k.cyl('red', P(171, 573.6, z), P(190, 572.4, z), 5.2, 5.2, 24); k.cyl('red', P(190, 572.4, z), P(202, 571.6, z), 5.2, 2.6, 24); k.cyl('red', P(276, 567.4, z), P(302, 566, z), 5, 5.5, 20);
    for (const a of [-1, 1]) k.loft('red', [P(176, 571, z + a * 3 - .8), P(188, 571, z + a * 3 - .8), P(188, 571, z + a * 3 + .8), P(176, 571, z + a * 3 + .8)], [P(182, 533, z + a * 17 - .8), P(194, 533, z + a * 17 - .8), P(194, 533, z + a * 17 + .8), P(182, 533, z + a * 17 + .8)]);
    const c = P(163, 574.2, z), pr = new Kit('helice', c); pr.cyl('brass', P(170, 574, z), P(156, 574.3, z), 5.4, 5, 28); pr.cyl('brass', P(156, 574.3, z), P(147, 574.6, z), 5, 2.6, 28);
    for (let b = 0; b < 5; b++) { const rows = []; for (let i = 0; i <= 14; i++) { const t = i / 14, r = lerp(4.5, 30.5, t), ch = 11.5 * Math.pow(Math.sin(Math.PI * clamp(.2 + t * .8, 0, 1)), .62) + .15, pit = lerp(1.05, .42, t) * s, row = []; for (let j = 0; j <= 6; j++) { const u = (j / 6 - .5) * 2 * ch * .85, an = b / 5 * Math.PI * 2 + (u * Math.cos(pit)) / Math.max(r, 8) + t * t * .3 * s; row.push(P(163 + u * Math.sin(pit) - t * 2, 574.2 - Math.cos(an) * r, z + Math.sin(an) * r)); } rows.push(row); } pr.grid('brass', rows); }
    spin.push([pr.done(ship), 'x', 2.2 * s]);
    // fin stabilisers
    k.loft('red', [P(966, 560, s * 58), P(994, 560, s * 58), P(994, 563, s * 56), P(966, 563, s * 56)], [P(970, 575, s * 92), P(988, 575, s * 92), P(988, 576.5, s * 91), P(970, 576.5, s * 91)]);
  }
  k.done(ship);
  // ---- flight deck with painted markings (measured from the perspective plan)
  { const W = 2048, H = 1152, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), sx = W / 370, sz = H / 208, U = (x, z) => [(x - 68) * sx, (z + 104) * sz];
    g.fillStyle = '#35373a'; g.fillRect(0, 0, W, H); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(rnd() * W, rnd() * H, 2.2, 2.2); }
    g.strokeStyle = g.fillStyle = '#f1f2ef'; g.lineWidth = 13; const ln = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...U(...q))); g.stroke(); };
    ln([84, -84], [84, 90], [303, 90], [303, -84], [84, -84], [84, -60]); ln([303, 3], [440, 3]); ln([262, 90], [262, 56]); ln([262, -84], [262, -56]);
    g.beginPath(); g.ellipse(...U(178, 3), 46 * sx, 46 * sz, 0, 0, 7); g.stroke(); g.lineWidth = 9; ln([98, -44], [98, -72], [120, -72], [120, -44]);
    g.save(); g.translate(...U(109, -57)); g.rotate(Math.PI / 2); g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 0, 0); g.restore();
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const z = s > 0 ? 54 + i * 9.5 : -48 - i * 9.5; const [x, y] = U(221, z); g.fillRect(x - 26, y - 14, 52, 13); g.fillRect(x - 6, y - 14, 13, 40); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; const v = [], uv = [], ix = [], n = 24; for (let i = 0; i <= n; i++) { const x = lerp(69, 437, i / n), w = sideZ(x, 446); for (const z of [-w, w]) { const p = P(x, 445.6, z); v.push(p.x, p.y, p.z); uv.push((x - 68) / 370, 1 - (z + 104) / 208); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals(); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map: t, roughness: .92, side: T.DoubleSide })); m.receiveShadow = true; m.userData.m = 'deck'; ship.add(m); }
  // ---- helicopter
  const heli = new T.Group(); heli.name = 'helicoptero'; const h = new Kit('fuselaje');
  { const TP = [[40, 409], [60, 410], [70, 410], [120, 407.5], [143, 405], [155, 401], [170, 396], [186, 393.5], [205, 394], [220, 397], [236, 401], [252, 406.5], [264, 413], [274, 420], [281, 425], [285, 429], [286.5, 431.5]], BT = [[40, 420], [118, 420.5], [128, 426], [140, 434], [150, 439], [165, 441], [265, 441], [276, 439.5], [283, 436.5], [286.5, 432.5]], WZ = [[40, 2], [70, 4], [118, 6.5], [135, 11], [152, 16], [175, 18], [240, 18], [258, 16], [272, 11.5], [281, 6.5], [286.5, .6]], rows = [];
    for (let i = 0; i <= 110; i++) { const t = i / 110, x = lerp(42, 286.5, t < .9 ? t * 1.02 : .918 + (t - .9) * .82), sm = (T_) => (interp(T_, x - 3) + 2 * interp(T_, x) + interp(T_, x + 3)) / 4, a = sm(TP), b = sm(BT), w = sm(WZ), row = []; for (let j = 0; j <= 40; j++) { const q = j / 40 * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); const up = s > 0, e = .62, yy = Math.sign(s) * Math.abs(s) ** (up ? .85 : .6); const ta = up ? 1 - .42 * Math.pow(Math.max(0, yy), 1.6) * clamp((x - 140) / 20, 0, 1) : 1; row.push(P(x, lerp((a + b) / 2 + (b - a) * .1, up ? a : b, Math.abs(yy)), Math.sign(c) * Math.abs(c) ** e * w * ta)); } rows.push(row); }
    h.grid('heli', rows); h.poly('heli', rows[0].slice(0, -1)); }
  h.loft('heli', [P(44, 421, -1.6), P(72, 420, -2.4), P(72, 410, -2.4), P(58, 405, -1.6)], [P(44, 421, 1.6), P(72, 420, 2.4), P(72, 410, 2.4), P(58, 405, 1.6)]); h.loft('heli', [P(44, 421, -1.6), P(58, 405, -1.6), P(50, 389, -1.4), P(37, 392, -1.4)], [P(44, 421, 1.6), P(58, 405, 1.6), P(50, 389, 1.4), P(37, 392, 1.4)]);
  h.loft('heli', [P(46, 418, 2), P(66, 418, 2), P(66, 420, 2), P(46, 420, 2)], [P(44, 420, 32), P(58, 420, 32), P(58, 421, 32), P(44, 421, 32)]);
  for (const s of [1, -1]) { h.ball('heli', P(170, 436, s * 17), 6, .85, 3.4, 1); h.cyl('dark', P(178, 441, s * 19), P(178, 441, s * 23), 4.4, 4.4, 24); h.cyl('dark', P(270, 442.6, s * 1.2), P(270, 442.6, s * 3), 2.6, 2.6, 20); h.ball('dark', P(158, 400.5, s * 8.5), 3, 1, 1.5, .8); h.ball('dark', P(232, 402, s * 8), 2.4, 1, 1.4, .8); }
  h.cyl('dark', P(270, 442), P(270, 436), 1); h.cyl('dark', P(201, 396), P(201, 385), 2.4); h.done(heli);
  { const r = new Kit('rotor', P(201, 386)); r.cyl('rotor', P(201, 388), P(201, 384.5), 5.5, 5.5, 24); r.cyl('rotor', P(201, 383.5), P(201, 382), 9.5, 8, 32); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .62, c = Math.cos(a), s = Math.sin(a), at = (d, w, y) => P(201 + c * d - s * w, y, s * d + c * w), dr = d => 386 + (d / 95) ** 2 * 5; r.cyl('rotor', at(4, 0, 386), at(20, 0, 386.2), 1.5, 1.2, 10); const rows = []; for (let j = 0; j <= 14; j++) { const d = lerp(16, 95, j / 14), w = j === 14 ? 2 : 3.4; rows.push([at(d, -w, dr(d) + .5), at(d, -w * .3, dr(d) - .5), at(d, w, dr(d) - .2)]); } r.grid('rotor', rows); } spin.push([r.done(heli), 'y', 1.1]); }
  { const c = P(44, 388.5, 5), r = new Kit('rotorCola', c); r.cyl('rotor', P(44, 388.5, 0), P(44, 388.5, 7), 2.6, 2.6, 16); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5, u = Math.cos(a), v = Math.sin(a), at = (d, w) => P(44 + u * d - v * w, 388.5 - v * d - u * w, 5); r.loft('rotor', [at(2, -.8), at(7, -.8), at(7, .8), at(2, .8)].map(p => p), [at(2, -.8), at(7, -.8), at(7, .8), at(2, .8)].map(p => p.clone().add(new T.Vector3(0, 0, .1)))); r.loft('rotor', [at(6, -2.1), at(21, -2.1), at(21, 2.1), at(6, 2.1)], [at(6, -2.1), at(21, -2.1), at(21, 2.1), at(6, 2.1)].map(p => p.add(new T.Vector3(0, 0, .06)))); } spin.push([r.done(heli), 'z', 2.4]); }
  ship.add(heli);
  return { group: ship, spin, edges: creaseLines(ship) };
}
