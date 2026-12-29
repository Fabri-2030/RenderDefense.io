// Geometry toolkit shared by every model: simple solids and lofted skins, merged per material.
import * as T from 'three';
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const interp = (tb, x) => {
  if (x <= tb[0][0]) return tb[0][1];
  for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const [a, b] = [tb[i - 1], tb[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); }
  return tb[tb.length - 1][1];
};
// monotone cubic through a table: smooth, no overshoot
export function curve(tb) {
  const n = tb.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((tb[i + 1][1] - tb[i][1]) / (tb[i + 1][0] - tb[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { if (x <= tb[0][0]) return tb[0][1]; if (x >= tb[n - 1][0]) return tb[n - 1][1]; let i = 0; while (x > tb[i + 1][0]) i++; const h = tb[i + 1][0] - tb[i][0], t = (x - tb[i][0]) / h, u = 1 - t; return tb[i][1] * u * u * (1 + 2 * t) + m[i] * h * t * u * u + tb[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u; };
}
const NOISE = `
varying vec3 vP;varying vec3 vN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
export function patched(mat, body, uniforms = {}, decl = '') {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + decl).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (body.includes('bmp') ? 'float bmp=0.;\n' : '') + body);
    if (body.includes('bmp')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvec3 bumped(vec3 p,vec3 n,float h,float fd){vec3 sx=dFdx(p),sy=dFdy(p);vec3 a=cross(sy,n),b=cross(n,sx);float det=dot(sx,a)*fd;float lx=length(sx)*.5,ly=length(sy)*.5;vec3 g=sign(det)*(clamp(dFdx(h),-lx,lx)*a+clamp(dFdy(h),-ly,ly)*b);return normalize(abs(det)*n-g);}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumped(-vViewPosition,normal,bmp,faceDirection);'); // bmp: surface relief in scene units
  };
  mat.customProgramCacheKey = () => body;
  return mat;
}
export const std = (c, r, m = 0, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: T.DoubleSide, ...o });

// Number for every vertex, the same for those that share a position (rounded to 1/q). A flat hash table: strings as keys took most of the loading time.
function weld(p, q) {
  const n = p.length / 3, id = new Int32Array(n); let size = 16; while (size < n * 2) size *= 2; const mask = size - 1, slot = new Int32Array(size).fill(-1), K = new Int32Array(n * 3); let count = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.round(p[i * 3] * q) | 0, y = Math.round(p[i * 3 + 1] * q) | 0, z = Math.round(p[i * 3 + 2] * q) | 0; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & mask;
    for (;;) { const c = slot[h]; if (c < 0) { slot[h] = count; K[count * 3] = x; K[count * 3 + 1] = y; K[count * 3 + 2] = z; id[i] = count++; break; } if (K[c * 3] === x && K[c * 3 + 1] === y && K[c * 3 + 2] === z) { id[i] = c; break; } h = h + 1 & mask; }
  }
  return { id, count };
}
// Each corner averages only the faces that meet it at less than the crease angle.
function hardEdges(g, cos) {
  const p = g.attributes.position.array, ix = g.index.array, nf = ix.length / 3, F = new Float64Array(nf * 4), { id, count } = weld(p, 2e3), from = new Int32Array(count + 1);
  for (let f = 0; f < nf; f++) {
    const a = ix[f * 3] * 3, b = ix[f * 3 + 1] * 3, c = ix[f * 3 + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.hypot(x, y, z); if (l < 1e-9) continue;
    const o = f * 4; F[o] = x / l; F[o + 1] = y / l; F[o + 2] = z / l; F[o + 3] = l; for (let j = 0; j < 3; j++) from[id[ix[f * 3 + j]] + 1]++;
  }
  for (let i = 0; i < count; i++) from[i + 1] += from[i]; const next = from.slice(), faces = new Int32Array(from[count]); // faces around each vertex, one after another
  for (let f = 0; f < nf; f++) if (F[f * 4 + 3]) for (let j = 0; j < 3; j++) faces[next[id[ix[f * 3 + j]]]++] = f;
  const P = new Float32Array(nf * 9), N = new Float32Array(nf * 9);
  for (let f = 0; f < nf; f++) { const a = F[f * 4], b = F[f * 4 + 1], c = F[f * 4 + 2]; for (let j = 0; j < 3; j++) {
    const i = ix[f * 3 + j], o = f * 9 + j * 3, v = id[i]; let x = 0, y = 0, z = 0;
    for (let e = from[v]; e < from[v + 1]; e++) { const q = faces[e] * 4; if (a * F[q] + b * F[q + 1] + c * F[q + 2] > cos) { const w = F[q + 3]; x += F[q] * w; y += F[q + 1] * w; z += F[q + 2] * w; } }
    const l = Math.hypot(x, y, z) || 1; P[o] = p[i * 3]; P[o + 1] = p[i * 3 + 1]; P[o + 2] = p[i * 3 + 2]; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l;
  } }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); return r;
}
// Growing list of numbers, stored the way the graphics card takes them.
class Floats {
  constructor() { this.a = new Float32Array(1536); this.n = 0; }
  room(k) { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b; } }
  attribute() { return new T.BufferAttribute(this.a.slice(0, this.n), 3); }
}

// P maps a model's own coordinates to scene units, S is its scale.
export function makeKit(P, S, mats, crease = 0) { // crease: degrees past which a bend inside a smooth grid stays a hard edge
return class Kit {
  constructor(name, pivot = new T.Vector3()) { this.g = new T.Group(); this.g.name = name; this.g.position.copy(pivot); this.pv = pivot; this.b = {}; }
  add(m, geo) {
    const o = this.b[m] ||= { p: new Floats(), n: new Floats() };
    const p = geo.attributes.position.array, n = geo.attributes.normal.array, ix = geo.index?.array, len = ix ? ix.length : p.length / 3, { x: X, y: Y, z: Z } = this.pv; o.p.room(len * 3); o.n.room(len * 3); const op = o.p.a, on = o.n.a; let k = o.p.n;
    for (let i = 0; i < len; i += 3) { const A = (ix ? ix[i] : i) * 3, B = (ix ? ix[i + 1] : i + 1) * 3, C = (ix ? ix[i + 2] : i + 2) * 3; // triangles without area have no normal and would shine as stray dots
      const ax = p[B] - p[A], ay = p[B + 1] - p[A + 1], az = p[B + 2] - p[A + 2], bx = p[C] - p[A], by = p[C + 1] - p[A + 1], bz = p[C + 2] - p[A + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z); if (!(l > 1e-9)) continue;
      for (let q = 0, j = A; q < 3; q++, j = q === 1 ? B : C) { const ok = Math.hypot(n[j], n[j + 1], n[j + 2]) > .5; op[k] = p[j] - X; op[k + 1] = p[j + 1] - Y; op[k + 2] = p[j + 2] - Z; on[k] = ok ? n[j] : x / l; on[k + 1] = ok ? n[j + 1] : y / l; on[k + 2] = ok ? n[j + 2] : z / l; k += 3; }
    }
    o.p.n = o.n.n = k;
  }
  tris(m, pts) { const g = new T.BufferGeometry().setFromPoints(pts); g.computeVertexNormals(); this.add(m, g); }
  quad(m, a, b, c, d) { this.tris(m, [a, b, c, a, c, d]); }
  poly(m, v) { const t = []; for (let i = 1; i < v.length - 1; i++) t.push(v[0], v[i], v[i + 1]); this.tris(m, t); }
  loft(m, bot, top, caps = 3) {
    for (let i = 0; i < bot.length; i++) { const j = (i + 1) % bot.length; this.quad(m, bot[i], bot[j], top[j], top[i]); }
    if (caps & 1) this.poly(m, top); if (caps & 2) this.poly(m, bot);
  }
  // symmetric frustum: [xAft,xFwd,zHalf,Y] bottom and top, optional z centre
  fr(m, b, t, z0 = 0) { const r = ([a, f, z, y]) => [P(a, y, z0 - z), P(f, y, z0 - z), P(f, y, z0 + z), P(a, y, z0 + z)]; this.loft(m, r(b), r(t)); }
  // plan polygon given as starboard half [[X,z],...] aft->fwd, mirrored
  sym(m, h1, y1, h2, y2) { const f = (h, y) => [...h.map(([x, z]) => P(x, y, z)), ...h.slice().reverse().map(([x, z]) => P(x, y, -z))]; this.loft(m, f(h1, y1), f(h2, y2)); }
  cyl(m, a, b, r1, r2 = r1, seg = 16, cap = true) {
    const d = b.clone().sub(a), g = new T.CylinderGeometry(r2 * S, r1 * S, d.length(), seg, 1, !cap);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.add(m, g);
  }
  ball(m, c, r, sy = 1, sx = 1, sz = 1) { const g = new T.SphereGeometry(r * S, 32, 20); g.scale(sx, sy, sz); g.translate(c.x, c.y, c.z); this.add(m, g); }
  lathe(m, X, Z, prof, seg = 64) { const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r * S, P(0, y, 0).y)), seg); g.translate(P(X, 0, 0).x, 0, Z * S); this.add(m, g); }
  // smooth grid of points rows[i][j]
  grid(m, rows) {
    const g = new T.BufferGeometry(), v = [], ix = [], n = rows[0].length;
    rows.forEach(r => r.forEach(p => v.push(p.x, p.y, p.z)));
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); if (crease) return this.add(m, hardEdges(g, Math.cos(crease * Math.PI / 180))); g.computeVertexNormals(); this.add(m, g);
  }
  // same, with normals turned to face the hint direction (needed to tell upper from lower skin)
  skin(m, rows, hint) {
    const a = rows[rows.length >> 1], b = rows[(rows.length >> 1) + 1] || rows[(rows.length >> 1) - 1], q = a.length >> 1, sg = rows[(rows.length >> 1) + 1] ? 1 : -1;
    const n = b[q].clone().sub(a[q]).multiplyScalar(sg).cross(a[q + 1].clone().sub(a[q - 1] || a[q]));
    this.grid(m, n.dot(hint) < 0 ? rows.map(r => r.slice().reverse()) : rows);
  }
  // rectangle in (u,v) on a quad a(0,0) b(1,0) c(1,1) d(0,1), pushed out by off
  pane(m, [a, b, c, d], u0, u1, v0, v1, off = .03, skew = 0) {
    const at = (u, v) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); const mid = at(.5, .5);
    if (n.dot(mid.clone().sub(new T.Vector3(mid.x + (mid.x > 0 ? -3 : 3), mid.y, 0))) < 0) n.negate();
    const q = [at(u0, v0), at(u1 - skew, v0), at(u1, v1), at(u0, v1)].map(p => p.addScaledVector(n, off)); this.quad(m, ...q); return q;
  }
  done(parent) {
    for (const m in this.b) {
      const g = new T.BufferGeometry(); g.setAttribute('position', this.b[m].p.attribute()); g.setAttribute('normal', this.b[m].n.attribute());
      const me = new T.Mesh(g, mats[m]); me.castShadow = m !== 'net' && m !== 'rail'; /* rail: tubes thinner than a shadow texel, their shadow would break into dots */ me.receiveShadow = true; me.userData.m = m; this.g.add(me);
    } parent.add(this.g); return this.g;
  }
};
}
// Small parts that only matter from close by, split along the hull so the viewer can leave out the far ones.
export function makeFine(Kit, span = 20) {
  return class Fine extends Kit {
    constructor() { super('fino'); this.part = {}; }
    add(m, geo) { const i = Math.floor(geo.attributes.position.array[0] / span); (this.part[i] ||= new Kit('fino' + i)).add(m, geo); }
    done(parent) { for (const i in this.part) { const g = this.part[i].done(parent); g.traverse(o => { o.castShadow = false; }); const b = new T.Box3().setFromObject(g); g.userData.near = b; } }
  };
}
// Edges sharper than the angle, plus open borders: what three's EdgesGeometry gives, several times faster.
function sharpEdges(geo, angle) {
  if (geo.index) geo = geo.toNonIndexed(); const p = geo.attributes.position.array, n = p.length / 3, { id, count } = weld(p, 1e4), cos = Math.cos(Math.PI / 180 * angle), seen = new Map(), out = [], N = new Float64Array(n), put = (a, b) => out.push(p[a * 3], p[a * 3 + 1], p[a * 3 + 2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2]);
  for (let i = 0; i < n; i += 3) {
    if (id[i] === id[i + 1] || id[i + 1] === id[i + 2] || id[i + 2] === id[i]) continue;
    const a = i * 3, x1 = p[a + 6] - p[a + 3], y1 = p[a + 7] - p[a + 4], z1 = p[a + 8] - p[a + 5], x2 = p[a] - p[a + 3], y2 = p[a + 1] - p[a + 4], z2 = p[a + 2] - p[a + 5], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, s = x * x + y * y + z * z, l = s > 0 ? 1 / Math.sqrt(s) : 0; N[i] = x * l; N[i + 1] = y * l; N[i + 2] = z * l;
    for (let j = 0; j < 3; j++) { const v = i + j, w = i + (j + 1) % 3, back = id[w] * count + id[v], o = seen.get(back); if (o >= 0) { const f = o - o % 3; if (N[i] * N[f] + N[i + 1] * N[f + 1] + N[i + 2] * N[f + 2] <= cos) put(v, w); seen.set(back, -1); } else { const k = id[v] * count + id[w]; if (!seen.has(k)) seen.set(k, v); } }
  }
  for (const v of seen.values()) if (v >= 0) put(v, v - v % 3 + (v % 3 + 1) % 3);
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(out, 3));
}
// The lines start hidden, so each one is only worked out (line.userData.make) the first time they are shown.
export function creaseLines(group, angle = 24) {
  const mat = new T.LineBasicMaterial({ color: 0x0b1a26, transparent: true, opacity: .8 }), list = [], out = [];
  group.traverse(o => { if (o.isMesh && !['net', 'glass3'].includes(o.userData.m)) list.push(o); });
  for (const o of list) { const l = new T.LineSegments(new T.BufferGeometry(), mat); l.visible = false; l.userData.make = () => { l.geometry = sharpEdges(o.geometry, angle); l.userData.make = null; }; o.add(l); out.push(l); } return out;
}
