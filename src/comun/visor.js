import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { patched } from './kit.js';

/* cfg: { Water (class, only for the sea), group, spin, edges, floorY, frame, modes:[id], views, details, toggles, start, hour, tick }
   modes: mar | pista | vuelo | estudio. A view is [label, direction, width framed, target, mode it needs?]. */
export function createViewer(cfg) {
// The hull is drawn double-sided, so push the shadow lookup towards the light whichever way each face winds.
T.ShaderChunk.shadowmap_vertex = T.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', 'shadowWorldNormal * -sign( dot( shadowWorldNormal, vec3( directionalShadowMatrix[ i ][ 0 ][ 2 ], directionalShadowMatrix[ i ][ 1 ][ 2 ], directionalShadowMatrix[ i ][ 2 ][ 2 ] ) ) ) * directionalLightShadows[ i ].shadowNormalBias');
const $ = i => document.getElementById(i), cv = $('c'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const low = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4; // phones and small machines get lighter buffers
const fail = m => { let l = $('load'); if (!l) { l = document.createElement('div'); l.id = 'load'; document.body.append(l); } l.textContent = m; };
let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { fail('Este navegador no tiene WebGL activo, que es lo que dibuja el 3D. Probá con Chrome o Safari actualizados.'); throw e; }
let ratio = Math.min(devicePixelRatio, low ? 1.75 : 2), awake = 0; const wake = (n = 200) => { awake = Math.max(awake, n); }; R.setPixelRatio(ratio);
cv.addEventListener('webglcontextlost', () => fail('El navegador pausó la placa de video. Recuperando el modelo…')); cv.addEventListener('webglcontextrestored', () => location.reload());
 R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = true;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 6000), ctl = new OrbitControls(cam, cv);
Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: 14, maxDistance: 620, zoomSpeed: .8, autoRotateSpeed: .9, zoomToCursor: true });

const { group: ship, spin = [], edges = [] } = cfg; scene.add(ship);
const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -86, right: 86, top: 60, bottom: -60, near: 10, far: 420 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
const fill = new T.DirectionalLight(0xe6edf5, 0); scene.add(fill);

// ---- sky
const SKYF = `
uniform vec3 uSun,uZen,uHor,uSunC;uniform float uCl,uFly,uRun;uniform vec3 uLow;varying vec3 vD;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),c=max(dot(d,uSun),0.);
 vec3 k=mix(uHor,uZen,pow(smoothstep(0.,.75,y),.55));k+=uSunC*(pow(c,6.)*.10+pow(c,60.)*.22+pow(c,1500.)*6.);
 vec2 q=d.xz/(d.y+.16)*1.5;float f=fb(q+vec2(3.1,8.)),g=fb(q+uSun.xz*.22+vec2(3.1,8.));float m=smoothstep(.5,.78,f)*smoothstep(.015,.16,d.y)*.85;
 vec3 cl=mix(uHor*.72,vec3(1.)*(.55+uSunC*.42),clamp(.55+(f-g)*3.2,0.,1.));k=mix(k,cl,m*uCl);
 if(d.y<0.){if(uFly>.5){float y2=-d.y;vec2 p=d.xz/(y2+.02);p.x+=uRun;float a=fb(p*.55),b=fb(p*.55+uSun.xz*.16),z=fb(p*2.3);float den=smoothstep(.36,.6,a+(z-.5)*.16);vec3 g=mix(uZen*.32+vec3(0.,.015,.03),uHor*.8,exp(-y2*5.));vec3 w=mix(uHor*.62,vec3(.62)+uSunC*.5,clamp(.5+(a-b)*4.+(z-.5)*.5,0.,1.));k=mix(uHor,mix(g,w,den*.94),smoothstep(0.,.13,y2));}else k=mix(uHor,uLow,smoothstep(0.,-.25,d.y));}gl_FragColor=vec4(k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const skyU = { uSun: { value: new T.Vector3(0, 1, 0) }, uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uSunC: { value: new T.Color() }, uCl: { value: 1 }, uFly: { value: 0 }, uRun: { value: 0 }, uLow: { value: new T.Color(0x3c4a55) } };
const sky = new T.Mesh(new T.SphereGeometry(3000, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKYF })); scene.add(sky);
const pm = new T.PMREMGenerator(R), skyScene = new T.Scene(); skyScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), sky.material));
let seaEnv = null, room = null; const roomEnv = () => room ||= pm.fromScene(new RoomEnvironment(), .03).texture; // built the first time the studio opens

// ---- sea: tileable wave normals generated in code
function waveNormals(N = 512) {
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, W = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.floor(rnd() * rnd() * 26), a = (rnd() - .5) * 2.5; const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue; W.push([kx, ky, rnd() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), 1.12)]); }
  const h = new Float32Array(N * N), sn = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * Math.PI * 2));
  for (const [kx, ky, p, a] of W) { const o = p / 6.283 * 4096; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = sn[((kx * x + ky * y) * (4096 / N) + o | 0) & 4095]; h[y * N + x] += a * (1 - Math.abs(s)) * 1.5; } }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => h[((b + N) % N) * N + (a + N) % N], dx = (g(x - 1, y) - g(x + 1, y)) * 3.2, dy = (g(x, y - 1) - g(x, y + 1)) * 3.2, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
let water = null, wu = null;
if (cfg.modes.includes('mar')) {
water = new cfg.Water(new T.PlaneGeometry(5600, 5600), { textureWidth: low ? 512 : 1024, textureHeight: low ? 512 : 1024, waterNormals: waveNormals(), waterColor: 0x0b3040, clipBias: .002 });
water.rotation.x = -Math.PI / 2; water.position.y = 0; const wm = water.material; wu = wm.uniforms; wu.mirrorSampler.value.type = T.HalfFloatType; wu.uHor = skyU.uHor; wu.run = { value: 0 }; wu.go = { value: 1 };
wm.fragmentShader = wm.fragmentShader.replace(/void main\(\) \{[\s\S]*$/, `
uniform vec3 uHor;uniform float run,go;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 nt(vec2 u){return texture2D(normalSampler,u).xy*2.-1.;}
void main(){
 vec2 w=worldPosition.xz,m=w+vec2(run,0.);vec3 toE=eye-worldPosition.xyz;float D=length(toE);vec3 V=toE/D;
 vec2 s=nt(m/150.+time*vec2(.006,.003))*.55+nt(mat2(.8,.6,-.6,.8)*m/61.-time*vec2(.011,-.006))*.45+nt(mat2(.6,-.8,.8,.6)*m/19.+time*vec2(.02,.017))*.38+nt(m/6.3-time*vec2(.05,.02))*.22*exp(-D/220.);
 s*=.62/(1.+D/900.);
 // wake: bow wave arms and churned stern water
 float ax=66.-w.x,az=abs(w.y),k=0.;
 float hb=9.9*(1.-pow(1.-clamp(ax/62.,0.,1.),1.9))*step(w.x,66.);
 float t1=fb(m*vec2(.28,.75)),t2=fb(m*vec2(1.1,2.1)+4.);
 if(ax>0.){
  float side=smoothstep(0.,14.,ax)*smoothstep(-74.,-60.,w.x);
  float edge=az-hb;k+=side*exp(-max(edge,0.)/(.9+ax*.018))*(1.05-ax*.0034)*smoothstep(.18,.62,t2);
  float arm=az-(1.2+ax*.235+1.4*sin(ax*.07)+(t1-.5)*5.);k+=exp(-arm*arm/(1.4+ax*.055))*smoothstep(1.,18.,ax)*exp(-ax/150.)*smoothstep(.2,.8,t1*.55+t2*.5)*1.1;
  s.y+=sign(w.y)*.16*sin((az-ax*.235)*.9)*exp(-abs(arm)/9.)*exp(-ax/220.)*go;
 }
 float bx=-73.-w.x;if(bx>-3.){float ww=8.4+bx*.036,c=smoothstep(ww+2.5,ww-3.,az+(t1-.5)*5.);float fa=exp(-max(bx,0.)/190.);k+=c*fa*(.25+1.2*smoothstep(.36,.7,t2*.55+t1*.5))*(.65+.35*smoothstep(ww*.25,ww,az));s=mix(s,s*.6+(vec2(t1,t2)-.5)*.5,c*fa);}
 float cap=smoothstep(.76,.9,fb(m*.05+time*.03)+(t2-.5)*.4)*.18*exp(-D/500.);
 k=clamp(k*go+cap,0.,1.);
 vec3 N=normalize(vec3(s.x,1.,s.y));
 vec3 g=reflect(-V,N);vec2 off=s*(.045+1.6/D);
 vec3 rf=texture2D(mirrorSampler,mirrorCoord.xy/mirrorCoord.w+vec2(off.x*.6+off.y*.4,abs(off.y+off.x)*.8)).rgb;
 float c=max(dot(N,V),.03),F=.02+.98*pow(1.-c,5.)*.82;float sh=getShadowMask();
 float sd=max(sunDirection.y,0.);vec3 H=normalize(sunDirection+V);float sp=pow(max(dot(N,H),0.),420.)*14.+pow(max(dot(N,H),0.),60.)*.18;
 vec3 body=waterColor*(.35+.65*uHor)*(.45+.55*sd*mix(.45,1.,sh));body+=vec3(.02,.10,.10)*pow(max(dot(-V.xz,sunDirection.xz)*.5+.5,0.),3.)*max(s.x*.5+.35,0.)*sh;
 vec3 col=mix(body,rf,F)+sunColor*sp*sh*.8;
 vec3 foam=(uHor*.42+sunColor*(.12+.5*sd)*mix(.25,1.,sh))*(.72+.4*t2);
 col=mix(col,mix(col+vec3(.02,.09,.1)*uHor,foam,smoothstep(.1,.95,k)),smoothstep(0.,.75,k)*.9);
 col=mix(col,uHor*.92,smoothstep(500.,2700.,D)*.85);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`);
scene.add(water);
}

// ---- concrete apron
let apron = null;
if (cfg.modes.includes('pista')) {
  const m = patched(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .93 }), `
 vec2 q=vP.xz;float px=max(length(dFdx(q)),length(dFdy(q)));vec2 g=q/50.+.5,e=abs(fract(g-.5)-.5)*50.;float id=h21(floor(g));
 float n=vn(q*.05)*.5+vn(q*.21)*.3+vn(q*3.)*.2*(1.-smoothstep(.1,.6,px));
 vec3 k=vec3(.36,.355,.34)*(.78+.3*n+.08*id);k*=1.-.45*(1.-smoothstep(.12,.12+px*1.5+.1,min(e.x,e.y)))*(1.-smoothstep(.6,3.,px));
 k*=1.-.16*smoothstep(.62,.8,vn(q*vec2(.012,.09)+3.))*smoothstep(90.,20.,abs(q.y));
 float ln=1.-smoothstep(.75,.75+px+.02,abs(q.y));float bl=smoothstep(1.7+px,1.7,abs(q.y));k=mix(k,vec3(.05),bl*.75);k=mix(k,vec3(.72,.46,.05)*(.8+.3*n),ln);
 float gr=smoothstep(560.,566.,abs(q.y)+6.*vn(q*.04));k=mix(k,mix(vec3(.10,.13,.045),vec3(.17,.17,.075),vn(q*.02))*(.7+.5*vn(q*.3)),gr);
 diffuseColor.rgb=k;`, { uHor: skyU.uHor }, 'uniform vec3 uHor;');
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,uHor*.95,smoothstep(350.,2500.,length(vViewPosition)));\n#include <opaque_fragment>'); };
  apron = new T.Mesh(new T.CircleGeometry(2900, 96).rotateX(-Math.PI / 2), m); apron.position.y = cfg.floorY; apron.receiveShadow = true; scene.add(apron);
}

// ---- studio
const stU = { a: { value: new T.Color(0x9fabb3) }, b: { value: new T.Color(0x3a4650) } };
const dome = new T.Mesh(new T.SphereGeometry(2500, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: stU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(a,b,smoothstep(-.05,.65,abs(y)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
const floor = new T.Mesh(new T.CircleGeometry(400, 96).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .34 })); floor.position.y = cfg.floorY; floor.receiveShadow = true;
const grid = new T.GridHelper(400, 40, 0x18222a, 0x18222a); grid.material.transparent = true; grid.material.opacity = .16; grid.position.y = cfg.floorY + .02; scene.add(dome, floor, grid);

// ---- state
const st = { mode: '', hour: cfg.hour ?? 16, rot: false, move: !calm, lines: false, tags: false };
let envT = 0, ready = false; const out = () => st.mode !== 'estudio';
const C = (h) => new T.Color(h), mix3 = (t, a, b) => a.clone().lerp(b, t);
function light() {
  wake();
  const a = (st.hour - 6) / 12 * Math.PI, el = Math.max(.045, Math.sin(a) * 1.05), az = (330 - (st.hour - 6.5) * 27) * Math.PI / 180; // morning light on the port bow, afternoon on starboard
  const d = new T.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
  const day = T.MathUtils.smoothstep(el, .06, .62);
  skyU.uSun.value.copy(d); skyU.uZen.value.copy(mix3(day, C(0x2a4a78), C(0x1d5596))); skyU.uHor.value.copy(mix3(day, C(0xc99c86), C(0xa9c9dc))); skyU.uSunC.value.copy(mix3(day, C(0xffa066), C(0xfff0d8)));
  sun.color.copy(mix3(day, C(0xffc79a), C(0xfff3e2))); if (wu) { wu.sunColor.value.copy(sun.color); wu.sunDirection.value.copy(d); }
  if (out()) { sun.position.copy(d).multiplyScalar(200); sun.intensity = 1.7 + 1.9 * day; fill.intensity = 0; R.toneMappingExposure = 1.06; scene.environmentIntensity = .62;
    clearTimeout(envT); const go = () => { const t = pm.fromScene(skyScene, 0, 1, 100); seaEnv?.dispose(); seaEnv = t; if (out()) scene.environment = t.texture; }; seaEnv ? envT = setTimeout(go, 60) : go(); }
  else { const az2 = (st.hour - 6) / 12 * Math.PI * 2 + .55; sun.position.set(Math.cos(az2) * 130, 150, Math.sin(az2) * -130); sun.color.set(0xfff6ea); sun.intensity = 2; fill.position.set(-Math.cos(az2) * 100, -70, Math.sin(az2) * 100); fill.intensity = .6; scene.environment = roomEnv(); scene.environmentIntensity = .42; R.toneMappingExposure = 1.05; }
  const h = Math.floor(st.hour); $('hv').textContent = out() ? `${h}:${String(Math.round((st.hour - h) * 60)).padStart(2, '0')}` : `${Math.round((st.hour - 6) / 12 * 360)}°`; $('hl').textContent = out() ? 'Hora del día' : 'Giro de la luz';
}
const LOW = { mar: 0x3c4a55, pista: 0x6b6a62, vuelo: 0x8fa3b0, estudio: 0 }, NAME = { mar: 'Mar', pista: 'Pista', vuelo: 'Vuelo', estudio: 'Estudio' };
function mode(id) {
  st.mode = id; const o = out(); sky.visible = o; dome.visible = floor.visible = grid.visible = !o; if (water) water.visible = id === 'mar'; if (apron) apron.visible = id === 'pista';
  skyU.uFly.value = +(id === 'vuelo'); skyU.uLow.value.set(LOW[id]); ctl.maxPolarAngle = id === 'mar' ? 1.545 : id === 'pista' ? 1.56 : Math.PI;
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id));
  ship.position.set(0, 0, 0); ship.rotation.set(0, 0, 0); if (o && id !== 'vuelo' && cam.position.y < cfg.floorY + 2) go(cfg.start); if (o && seaEnv) scene.environment = seaEnv.texture; cfg.onMode?.(id, st); if (ready) sync(); light();
}

// ---- cameras: direction from target, width of ship to frame, target
const V3 = (...a) => new T.Vector3(...a), VIEWS = cfg.views, DET = cfg.details;
let fly = null;
function flyTo(dir, w, tgt) {
  const as = cam.aspect, f = Math.tan(cam.fov * Math.PI / 360), dist = Math.min(600, Math.max(w / 2 / f / as, w * (cfg.frame ?? .36) / 2 / f)), off = innerWidth > 760 && !document.body.classList.contains('min') ? innerWidth / (innerWidth - 224) : 1.04; const p1 = V3(...dir).normalize().multiplyScalar(dist * off).add(tgt);
  if (calm) { cam.position.copy(p1); ctl.target.copy(tgt); return; }
  const s0 = new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new T.Spherical().setFromVector3(p1.clone().sub(tgt)); let d = s1.theta - s0.theta; d -= Math.PI * 2 * Math.round(d / Math.PI / 2); fly = { t: 0, s0, s1, d, a: ctl.target.clone(), b: tgt.clone() }; ctl.enabled = false;
}
function go(id) { const v = VIEWS[id] || DET[id]; if (v[4] && !v[4].includes(st.mode)) mode(v[4][0]); flyTo(v[1], v[2], v[3]); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); }
document.title = $('h').textContent = cfg.title;
const btn = ([k, v]) => `<button data-v="${k}" aria-pressed="false">${v[0]}</button>`;
$('vis').innerHTML = Object.entries(VIEWS).map(btn).join(''); $('det').innerHTML = Object.entries(DET).map(btn).join('');
$('tags').innerHTML = Object.entries(DET).map(([k, v]) => `<button class="tag" data-v="${k}">${v[0]}</button>`).join('');
document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
$('modos').innerHTML = cfg.modes.map(m => `<button data-m="${m}">${NAME[m]}</button>`).join(''); $('modos').style.gridTemplateColumns = `repeat(${cfg.modes.length},auto)`; $('modos').onclick = e => e.target.dataset.m && mode(e.target.dataset.m); $('hora').value = st.hour; $('hora').oninput = e => { st.hour = +e.target.value; light(); };
const extra = Object.entries(cfg.toggles || {}); $('extra').innerHTML = extra.map(([k, v]) => `<button id="x-${k}">${v[0]}</button>`).join('');
const tog = (id, k, f) => { const b = $(id), s = () => { b.setAttribute('aria-pressed', st[k]); f?.(); }; b.onclick = () => { st[k] = !st[k]; s(); }; s(); };
for (const [k, v] of extra) { st[k] = !!v[1]; tog('x-' + k, k); } const sync = () => extra.forEach(([k]) => $('x-' + k).setAttribute('aria-pressed', st[k]));
tog('rot', 'rot', () => { ctl.autoRotate = st.rot; }); tog('mov', 'move'); tog('lin', 'lines', () => edges.forEach(l => { l.visible = st.lines; })); tog('ref', 'tags', () => { $('tags').hidden = !st.tags; if (st.tags) $('hint').classList.add('off'); });
$('pan').onclick = () => { const o = document.body.classList.toggle('min'); $('pan').setAttribute('aria-expanded', !o); $('pan').textContent = o ? 'Mostrar controles' : 'Ocultar controles'; size(); };
ctl.addEventListener('change', () => wake(2)); for (const e of ['pointerdown', 'pointermove', 'input', 'keydown', 'resize']) addEventListener(e, () => wake(), { passive: true });
ctl.addEventListener('start', () => { document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); $('hint').classList.add('off'); });
const grab = e => { if (e.target === cv && fly) { fly = null; ctl.enabled = true; } }; addEventListener('pointerdown', grab, true); addEventListener('wheel', grab, { capture: true, passive: true }); // the hand always wins over a camera move
addEventListener('keydown', e => { if (e.target.matches('input')) return; const k = e.key, i = +k - 1, ks = Object.keys(VIEWS); if (ks[i]) go(ks[i]); else if (/^Arrow/.test(k)) { e.preventDefault(); const s = new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); if (k === 'ArrowLeft') s.theta -= .1; if (k === 'ArrowRight') s.theta += .1; if (k === 'ArrowUp') s.phi -= .07; if (k === 'ArrowDown') s.phi += .07; s.phi = Math.min(ctl.maxPolarAngle, Math.max(.01, s.phi)); cam.position.setFromSpherical(s).add(ctl.target); } });

function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; const min = document.body.classList.contains('min'), wide = w > 760; cam.setViewOffset(w, h, min || !wide ? 0 : 112, min ? 0 : wide ? 46 : -h * .15, w, h); // keep the model clear of the panels
  cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
// If the machine cannot keep up, lower the resolution a step at a time instead of stuttering.
let slow = 0, seen = 0;
function pace(ms) {
  if (ms > 250) { slow = seen = 0; return; } // tab was hidden
  slow += ms; if (++seen < 45) return; const avg = slow / seen; slow = seen = 0;
  if (avg > 27 && ratio > .8) { ratio = Math.max(.8, ratio * .82); R.setPixelRatio(ratio); }
}
const tagEl = [...document.querySelectorAll('.tag')], tagD = Object.values(DET), tv = V3(); let last = 0, tm = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last || 0, dt = Math.min(.05, ms / 1000); last = now;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; const s = new T.Spherical(T.MathUtils.lerp(fly.s0.radius, fly.s1.radius, e), T.MathUtils.lerp(fly.s0.phi, fly.s1.phi, e), fly.s0.theta + fly.d * e); ctl.target.lerpVectors(fly.a, fly.b, e); cam.position.setFromSpherical(s).add(ctl.target); cam.lookAt(ctl.target); if (fly.t === 1) { fly = null; ctl.enabled = true; ctl.update(); } } else ctl.update(dt);
  if (st.move) { tm += dt; for (const [o, ax, v] of spin) o.rotation[ax] += v * dt; if (wu) { wu.time.value = tm; wu.run.value += dt * 9; } skyU.uRun.value += dt * .05; if (st.mode === 'mar') { ship.rotation.z = Math.sin(tm * .62) * .0065; ship.rotation.x = Math.sin(tm * .47 + 1) * .011; ship.position.y = Math.sin(tm * .7) * .16; } }
  cfg.tick?.(dt, st, tm); if (['mar', 'pista'].includes(st.mode) && cam.position.y < (st.mode === 'mar' ? 0 : cfg.floorY) + .7) cam.position.y = (st.mode === 'mar' ? 0 : cfg.floorY) + .7;
  if (!st.move && !fly && awake <= 0) { slow = seen = 0; return; } awake--; // nothing moved: keep the last picture
  pace(ms); R.render(scene, cam);
  if (st.tags) tagEl.forEach((el, i) => { tv.copy(tagD[i][3]); tv.y += tagD[i][5] ?? 4; tv.applyMatrix4(ship.matrixWorld).project(cam); const hid = tv.z > 1 || (tagD[i][4] && !tagD[i][4].includes(st.mode)); el.style.display = hid ? 'none' : ''; el.style.transform = `translate(-50%,-100%) translate(${(tv.x * .5 + .5) * innerWidth}px,${(-tv.y * .5 + .5) * innerHeight}px)`; });
}
{ const v = VIEWS[cfg.start]; const f = Math.tan(cam.fov * Math.PI / 360), d = Math.min(600, Math.max(v[2] / 2 / f / cam.aspect, v[2] * (cfg.frame ?? .36) / 2 / f)) * (innerWidth > 760 ? innerWidth / (innerWidth - 224) : 1.04); ctl.target.copy(v[3]); cam.position.copy(V3(...v[1]).normalize().multiplyScalar(d).add(v[3])); ctl.update(); } mode(cfg.modes[0]); ready = true; sync(); document.querySelector(`[data-v=${cfg.start}]`).setAttribute('aria-pressed', true);
const api = { st, mode, light, cam, ctl, scene, R, ship, go, VIEWS, DET, sun, edges, flyDone: () => { if (fly) fly.t = .999; } };
const begin = () => requestAnimationFrame(t => { last = t; wake(); frame(t); $('load')?.remove(); });
R.compileAsync(scene, cam).then(begin, begin); // shaders compile off the main thread
return api;
}
