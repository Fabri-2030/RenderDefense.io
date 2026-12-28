// Aircraft parts shared by the jets: painted skin, wings, wheels, seats and crew.
// Coordinates are metres: x aft of the nose, y above the ground, z half-breadth (+ = starboard).
import * as T from 'three';
import { lerp, patched, std } from './kit.js';
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
export const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(i => a[i] * u ** 3 + 3 * b[i] * u * u * t + 3 * c[i] * u * t * t + d[i] * t ** 3); };
export const naca = u => 5 * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4);

// Paint: four decal sheets projected from the sides, above and below, plus wear, panel tone, relief and dirt.
// o: { x0: scene x of the nose / 10, len, high, half (sheet sizes in m), wing: z beyond which only plan sheets apply }
export function skinMaterial(tex, color, o) {
  const f = v => v.toFixed(3), U = { tL: { value: tex.port }, tR: { value: tex.starboard }, tT: { value: tex.top }, tB: { value: tex.under } };
  return patched(std(color, .47, .1), `
 vec3 vn3=normalize(vN);vec2 a=vec2(${f(o.x0)}-vP.x*.1,vP.y*.1);float zz=vP.z*.1;vec4 d;bool plan=abs(vn3.y)>.70||abs(zz)>${f(o.wing)};
 vec2 pu=vec2((a.x+${f(o.lead)})/${f(o.len)},1.-(zz+${f(o.half)})/${f(o.half * 2)}),su=vec2((a.x+${f(o.lead)})/${f(o.len)},a.y/${f(o.high)});
 vec4 dT=texture2D(tT,pu),dB=texture2D(tB,pu),dL=texture2D(tL,su),dR=texture2D(tR,vec2(1.-su.x,su.y));
 if(abs(zz)>${f(o.wing)}&&abs(vn3.y)<.6)d=vec4(0.);else if(plan)d=vn3.y>0.?dT:dB;else d=zz<0.?dL:dR;
 vec2 q=plan?vec2(a.x,zz):a;float px=length(fwidth(vP)),nearK=1.-smoothstep(.02,.12,px),midK=1.-smoothstep(.08,.5,px);
 float cloud=vn(q*1.7+3.)*.6+vn(q*5.3)*.4,streak=vn(vec2(q.x*1.1,q.y*23.)+9.),fine=vn(q*vec2(60.,90.));
 vec2 cell=floor(q*vec2(1.35,2.1)+vec2(.3,.6));float tone=h21(cell+7.);
 diffuseColor.rgb*=.90+.12*cloud+.05*(tone-.5)+.07*(streak-.5)*midK+.05*(fine-.5)*nearK;
 float under=smoothstep(.2,-.8,vn3.y),soot=smoothstep(${f(o.soot)},${f(o.soot + 1.6)},a.x)*(.35+.65*streak);diffuseColor.rgb*=1.-.10*under*cloud;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.068,.066),soot*.38);
 // rivet rows follow the frames
 vec2 rv=q*vec2(24.,24.),ri=abs(fract(rv)-.5);float row=step(.955,fract(q.x*2.05))+step(.955,fract(q.y*3.1+.4));float riv=(1.-smoothstep(.13,.24,length(ri)))*min(row,1.)*nearK*(1.-d.a);diffuseColor.rgb*=1.-.13*riv;
 float ink=d.a;vec3 dc=min(d.rgb*pow(max(d.a,.02),-1.2),max(d.rgb,vec3(d.a*.6)));diffuseColor.rgb=diffuseColor.rgb*(1.-d.a)+dc*(.94+.1*cloud);roughnessFactor=clamp(roughnessFactor+(cloud-.5)*.16+(streak-.5)*.10*midK+soot*.2,.05,1.);
 bmp=-ink*.022*midK*(1.-smoothstep(.12,.3,dot(dc,vec3(.333))/max(ink,.02)))-riv*.012+vn(q*2.6)*.035+vn(q*8.)*.006;`, U, 'uniform sampler2D tL,tR,tT,tB;');
}
export function jetMaterials(mats, paint) {
  Object.assign(mats, {
    plain: std(paint, .5, .1), white: std(0xcfd3d3, .6), dark: std(0x17191b, .72), black: std(0x040505, .95), tyre: std(0x26282a, .92), rubber: std(0x0c0d0e, .7), steel: std(0xb9bec1, .28, .8), leg: std(0xd2d5d6, .38, .2), burnt: std(0x6d675f, .4, .88), hot: std(0x7d6a58, .5, .7),
    seat: std(0x24271f, .92), pad: std(0x3f4438, .95), red: std(0xb01d1d, .4), helmet: std(0xb9bdbd, .22), suit: std(0x47523c, .95), visor: std(0x0a0c0e, .04, .7), strap: std(0x8d8a72, .9), sidew: std(0x55595c, .42, .2), bomb: std(0x4c5145, .7), band: std(0xb9a33a, .6), seeker: std(0x0b0d10, .08, .5), brass: std(0xa8844a, .35, .9),
    screen: std(0x04120e, .15, 0, { emissive: 0x2fae7c, emissiveIntensity: .5 }), hud: std(0x9fe0c0, .05, 0, { transparent: true, opacity: .16, depthWrite: false }),
    lampR: std(0xff2a1a, .3, 0, { emissive: 0xff2010, emissiveIntensity: 2.2 }), lampG: std(0x19d36a, .3, 0, { emissive: 0x10d060, emissiveIntensity: 1.8 }), lampW: std(0xffffff, .3, 0, { emissive: 0xffffff, emissiveIntensity: 1.4 })
  });
}
// lofted wing sections: [leading x, trailing x, y, z, thickness ratio]
export function foil(k, P, s, st, m = 'skin', N = 30) {
  const up = [], dn = []; for (const [le, te, y, z, t] of st) { const a = [], b = []; for (let i = 0; i <= N; i++) { const u = (1 - Math.cos(i / N * Math.PI)) / 2, x = lerp(le, te, u), q = naca(u) * t * (te - le); a.push(P(x, y + q, s * z)); b.push(P(x, y - q * .85, s * z)); } up.push(a); dn.push(b); }
  const fine = r => { const o = []; for (let i = 0; i < r.length - 1; i++) for (let j = 0; j < 8; j++) o.push(r[i].map((p, c) => p.clone().lerp(r[i + 1][c], j / 8))); o.push(r[r.length - 1]); return o; };
  k.skin(m, fine(up), new T.Vector3(0, 1, 0)); k.skin(m, fine(dn), new T.Vector3(0, -1, 0));
  for (const e of [0, st.length - 1]) { const t = []; for (let i = 0; i < N; i++) t.push(up[e][i], up[e][i + 1], dn[e][i], dn[e][i], up[e][i + 1], dn[e][i + 1]); k.tris('plain', t); }
}
// flat fin between two chords given as [leading, trailing] points, with a sharp section
export function blade(k, P, m, root, tip, w0, w1, z0 = 0, z1 = 0) {
  const sec = ([[a, ya], [b, yb]], w, z) => [[0, 0], [.18, 1], [.8, .8], [1, .08]].map(([t, h]) => [lerp(a, b, t), lerp(ya, yb, t), h * w, z]);
  const A = sec(root, w0, z0), B = sec(tip, w1, z1), pt = ([x, y, h, z], s) => P(x, y, z + s * h);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const q = [pt(A[i], s), pt(A[i + 1], s), pt(B[i + 1], s), pt(B[i], s)]; const [a, b, c, d] = s * (root[0][1] - tip[0][1]) > 0 ? q : q.reverse(), t = range(0, 1, 5); k.grid(m, t.map(u => t.map(v => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)))); }
  k.poly(m, [...B.map(p => pt(p, 1)), ...B.map(p => pt(p, -1)).reverse()]);
}
export function wheel(k, P, x, y, z, r, w) {
  const ring = (m, pr, n = 64) => k.grid(m, pr.map(([a, b]) => range(0, Math.PI * 2, n).map(t => P(x + Math.cos(t) * r * a, y + Math.sin(t) * r * a, z + b * w))));
  ring('tyre', [[.56, -.44], [.62, -.5], [.8, -.52], [.92, -.46], [.985, -.34], [1, -.2], [1, -.13]]); ring('tyre', [[1, -.13], [.975, -.12], [.975, -.09], [1, -.08], [1, .08], [.975, .09], [.975, .12], [1, .13]]); ring('tyre', [[1, .13], [1, .2], [.985, .34], [.92, .46], [.8, .52], [.62, .5], [.56, .44]]);
  for (const e of [-1, 1]) { ring('leg', [[.57, .44], [.54, .47], [.5, .4], [.44, .3], [.24, .3], [.2, .42], [.12, .46], [0, .46]].map(([a, b]) => [a, b * e])); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.cyl('dark', P(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35, z + e * w * .28), P(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35, z + e * w * .315), r * .055, r * .055, 14); k.cyl('steel', P(x + Math.cos(a + .35) * r * .16, y + Math.sin(a + .35) * r * .16, z + e * w * .4), P(x + Math.cos(a + .35) * r * .16, y + Math.sin(a + .35) * r * .16, z + e * w * .48), r * .02, r * .02, 6); } }
}
// reclined ejection seat with its harness; y is the cockpit floor
export function seat(k, P, x, y) {
  const b = (m, x0, x1, y0, w0, X0, X1, y1, w1) => k.loft(m, [P(x0, y0, -w0), P(x1, y0, -w0), P(x1, y0, w0), P(x0, y0, w0)], [P(X0, y1, -w1), P(X1, y1, -w1), P(X1, y1, w1), P(X0, y1, w1)]);
  b('seat', x - .3, x + .2, y, .22, x - .32, x + .16, y + .2, .21); b('pad', x - .3, x + .08, y + .2, .17, x - .28, x + .08, y + .25, .15);
  b('seat', x + .1, x + .3, y + .08, .21, x + .38, x + .52, y + .86, .17); b('pad', x + .07, x + .13, y + .2, .14, x + .31, x + .36, y + .76, .12); b('dark', x + .33, x + .52, y + .8, .13, x + .42, x + .54, y + 1.02, .1); b('pad', x + .325, x + .36, y + .82, .1, x + .4, x + .43, y + .98, .085);
  for (const s of [1, -1]) { k.quad('strap', P(x + .05, y + .27, s * .05), P(x + .05, y + .27, s * .09), P(x + .3, y + .76, s * .1), P(x + .3, y + .76, s * .06)); k.cyl('steel', P(x + .24, y + .05, s * .215), P(x + .5, y + .9, s * .175), .014, .014, 8); }
  k.cyl('red', P(x - .31, y + .25, -.04), P(x - .35, y + .31, 0), .012, .012, 8); k.cyl('red', P(x - .31, y + .25, .04), P(x - .35, y + .31, 0), .012, .012, 8);
}
export function pilot(c, P, x, y) {
  c.loft('suit', [P(x - .04, y + .24, -.17), P(x + .15, y + .24, -.17), P(x + .15, y + .24, .17), P(x - .04, y + .24, .17)], [P(x + .06, y + .7, -.2), P(x + .28, y + .7, -.2), P(x + .28, y + .7, .2), P(x + .06, y + .7, .2)]);
  c.ball('helmet', P(x + .2, y + .87), .135, 1.08, 1.12, .94); c.ball('visor', P(x + .135, y + .885), .105, .72, .85, 1.08); c.ball('dark', P(x + .075, y + .78), .06, .9, 1, .8); c.cyl('dark', P(x + .05, y + .76), P(x - .04, y + .5, .06), .02, .018, 10);
  for (const s of [1, -1]) { c.ball('suit', P(x + .17, y + .68, s * .19), .075); c.cyl('suit', P(x + .16, y + .67, s * .2), P(x - .02, y + .4, s * .25), .06, .05, 14); c.cyl('suit', P(x - .02, y + .4, s * .25), P(x - .3, y + .38, s * .2), .05, .04, 14); c.ball('dark', P(x - .31, y + .38, s * .2), .045); c.cyl('suit', P(x + .06, y + .3, s * .09), P(x - .34, y + .36, s * .12), .085, .07, 14); c.cyl('suit', P(x - .34, y + .36, s * .12), P(x - .6, y + .06, s * .12), .065, .05, 14); }
}
// body of revolution along the fuselage axis: profile [[x, radius], ...]
export function spindle(k, P, m, y, z, prof, seg = 40) { k.grid(m, prof.map(([x, r]) => range(0, Math.PI * 2, seg).map(a => P(x, y + r * Math.sin(a), z + r * Math.cos(a))))); }
// four fins around a store
export function fins(k, P, m, x0, x1, X0t, X1t, y, z, r, h, w, rot = .785) { for (let i = 0; i < 4; i++) { const a = rot + i * 1.5708, c = Math.cos(a), q = Math.sin(a), pt = (x, R, d) => P(x, y + q * R + c * d, z + c * R - q * d); for (const d of [-1, 1]) k.quad(m, pt(x0, r, d * w), pt(x1, r, d * w), pt(X1t, r + h, d * w * .3), pt(X0t, r + h, d * w * .3)); k.quad(m, pt(x1, r, -w), pt(x1, r, w), pt(X1t, r + h, w * .3), pt(X1t, r + h, -w * .3)); } }
// laser-guided bomb, x at the tip of its seeker
export function gbu12(k, P, x, y, z) { const r = .137; spindle(k, P, 'seeker', y, z, [[x + 0, .001], [x + 0.01, .035], [x + 0.06, .05], [x + 0.12, .052]], 28); spindle(k, P, 'sidew', y, z, [[x + 0.12, .075], [x + 0.16, .075], [x + 0.2, .05], [x + 0.45, .06], [x + 0.46, .085], [x + 0.7, .09]], 28); spindle(k, P, 'bomb', y, z, [[x + 0.7, .085], [x + 0.9, .115], [x + 1.2, r], [x + 1.8, r], [x + 2.25, .11], [x + 2.55, .07]], 40); spindle(k, P, 'band', y, z, [[x + 1, .1255], [x + 1.05, .1295]], 40); spindle(k, P, 'sidew', y, z, [[x + 2.5, .085], [x + 3.1, .085], [x + 3.12, .05]], 28); fins(k, P, 'sidew', x + 0.48, x + 0.64, x + 0.56, x + 0.64, y, z, .085, .12, .005); fins(k, P, 'sidew', x + 2.6, x + 3.1, x + 2.92, x + 3.12, y, z, .085, .2, .006); }
