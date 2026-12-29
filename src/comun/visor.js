import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { patched } from './kit.js';
import { createDeep } from './fondo.js';
import { createSky } from './cielo.js';
import { createImage } from './imagen.js';

/* cfg: { Water (class, only for the sea), group, spin, edges, floorY, frame, modes:[id], views, details, toggles, start, hour, tick, reach (half size covered by shadows), far (furthest camera), wake: [x of the stem, half beam, distance to the stern, length of the entry, length of the stern taper] at the waterline }
   modes: mar | pista | vuelo | estudio. A view is [label, direction, width framed, target, mode it needs?]. */
export function createViewer(cfg) {
// The hull is drawn double-sided, so push the shadow lookup towards the light whichever way each face winds.
T.ShaderChunk.shadowmap_vertex = T.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', 'shadowWorldNormal * -sign( dot( shadowWorldNormal, vec3( directionalShadowMatrix[ i ][ 0 ][ 2 ], directionalShadowMatrix[ i ][ 1 ][ 2 ], directionalShadowMatrix[ i ][ 2 ][ 2 ] ) ) ) * directionalLightShadows[ i ].shadowNormalBias');
const $ = i => document.getElementById(i), cv = $('c'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const low = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 4; // phones and small machines get lighter buffers
const fail = m => { let l = $('load'); if (!l) { l = document.createElement('div'); l.id = 'load'; document.body.append(l); } l.textContent = m; };
let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { fail('Este navegador no tiene WebGL activo, que es lo que dibuja el 3D. Probá con Chrome o Safari actualizados.'); throw e; }
// Soft shadow edges: a small rotated disc of samples. The fraction of the radius carries the frame number, so a still averages it out.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))[\s\S]*?(#elif defined\( SHADOWMAP_TYPE_VSM \))/, `$1
 float rr = floor(shadowRadius), sd = floor(fract(shadowRadius) * 100. + .5), an = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + sd * 5.588238, vec2(.06711056, .00583715)))); vec2 ts = rr / shadowMapSize; shadow = 0.;
 for (int i = 0; i < 4; i++) { float t = float(i) * 1.5707963 + an * .25; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * ts * 1.15, shadowCoord.z); }
 if (shadow > .5 && shadow < 3.5) { // only the edge needs the full set
  shadow = 0.; for (int i = 0; i < 12; i++) { float fi = float(i), r = sqrt((fi + .5) / 12.), t = fi * 2.3999632 + an; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * ts, shadowCoord.z); } shadow /= 12.; } else shadow = step(2., shadow);
$2`);
let dirty = 2; const wake = (light = true) => { still = 0; if (light) dirty = 2; }; // light: something that casts a shadow may have changed
 let still = 0;
cv.addEventListener('webglcontextlost', () => fail('El navegador pausó la placa de video. Recuperando el modelo…')); cv.addEventListener('webglcontextrestored', () => location.reload());
 R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 6000), ctl = new OrbitControls(cam, cv);
Object.assign(ctl, { enableDamping: true, dampingFactor: .06, minDistance: 14, maxDistance: (cfg.far ?? 600) + 20, zoomSpeed: .8, autoRotateSpeed: .9 });

const { group: ship, spin = [], edges = [] } = cfg; scene.add(ship);
const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -(cfg.reach ?? 86), right: cfg.reach ?? 86, top: cfg.reach ?? 60, bottom: -(cfg.reach ?? 60), near: 10, far: 420 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 3; scene.add(sun, sun.target);
const fill = new T.DirectionalLight(0xe6edf5, 0); scene.add(fill); const bounce = new T.HemisphereLight(0x000000, 0xc9c5bd, 0); scene.add(bounce); // light coming back up from the ground, the sea or the clouds

// ---- sky
const sky3 = createSky(R, low), skyU = sky3.U, sky = sky3.mesh; scene.add(sky);
const pm = new T.PMREMGenerator(R), skyScene = new T.Scene(); skyScene.add(sky3.env);
const image = createImage(R, low, cfg.shade ?? 8);
let seaEnv = null, room = null; const roomEnv = () => room ||= pm.fromScene(new RoomEnvironment(), .03).texture; // built the first time the studio opens

// ---- sea: tileable wave normals generated in code
function waveNormals(N = 512) {
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, W = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.floor(rnd() * rnd() * 26), a = (rnd() - .5) * 2.5; const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue; W.push([kx, ky, rnd() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), 1.12)]); }
  const h = new Float32Array(N * N), sn = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * Math.PI * 2));
  for (const [kx, ky, p, a] of W) { const o = p / 6.283 * 4096; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = sn[((kx * x + ky * y) * (4096 / N) + o | 0) & 4095]; h[y * N + x] += a * (1 - Math.abs(s)) * 1.5; } }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => h[((b + N) % N) * N + (a + N) % N], dx = (g(x - 1, y) - g(x + 1, y)) * 3.2, dy = (g(x, y - 1) - g(x, y + 1)) * 3.2, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let water = null, wu = null;
if (cfg.modes.includes('mar')) {
water = new cfg.Water(new T.PlaneGeometry(5600, 5600), { textureWidth: low ? 512 : 1024, textureHeight: low ? 512 : 1024, waterNormals: waveNormals(), waterColor: 0x0b3040, clipBias: .002 });
water.rotation.x = -Math.PI / 2; water.position.y = 0; const wm = water.material; wu = wm.uniforms; wu.mirrorSampler.value.type = T.HalfFloatType; wu.uHor = skyU.uHor; wu.run = { value: 0 }; wu.go = { value: 1 }; const wk = cfg.wake ?? [66, 9.9, 73, 62, 0]; wu.uShip = { value: new T.Vector4(...wk) }; wu.uTap = { value: wk[4] };
wm.fragmentShader = wm.fragmentShader.replace(/void main\(\) \{[\s\S]*$/, `
uniform vec3 uHor;uniform float run,go,uTap;uniform vec4 uShip;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 nt(vec2 u){return texture2D(normalSampler,u).xy*2.-1.;}
void main(){
 vec2 w=worldPosition.xz,m=w+vec2(run,0.);vec3 toE=eye-worldPosition.xyz;float D=length(toE);vec3 V=toE/D;
 vec2 s=nt(m/150.+time*vec2(.006,.003))*.55+nt(mat2(.8,.6,-.6,.8)*m/61.-time*vec2(.011,-.006))*.45+nt(mat2(.6,-.8,.8,.6)*m/19.+time*vec2(.02,.017))*.38+nt(m/6.3-time*vec2(.05,.02))*.22*exp(-D/220.);
 s*=.62/(1.+D/900.);
 // wake: bow wave arms and churned stern water
 float ax=uShip.x-w.x,az=abs(w.y),k=0.;
 float hb=uShip.y*(1.-pow(1.-clamp(ax/uShip.w,0.,1.),1.9))*step(w.x,uShip.x);if(uTap>0.)hb*=sqrt(clamp((w.x+uShip.z)/uTap,.02,1.));
 float t1=.5,t2=clamp(.5+s.x*1.6,0.,1.);if(az<26.+max(ax,0.)*.3&&ax>-6.&&w.x>-520.){t1=fb(m*vec2(.28,.75));t2=fb(m*vec2(1.1,2.1)+4.);} // fine foam only around the ship and its wake
 if(ax>0.){
  float side=smoothstep(0.,14.,ax)*smoothstep(-uShip.z-1.,-uShip.z+13.,w.x);
  float edge=az-hb;k+=side*exp(-max(edge,0.)/(.9+ax*.018))*(1.05-ax*.0034)*smoothstep(.18,.62,t2);
  float arm=az-(1.2+ax*.235+1.4*sin(ax*.07)+(t1-.5)*5.);k+=exp(-arm*arm/(1.4+ax*.055))*smoothstep(1.,18.,ax)*exp(-ax/150.)*smoothstep(.2,.8,t1*.55+t2*.5)*1.1;
  s.y+=sign(w.y)*.16*sin((az-ax*.235)*.9)*exp(-abs(arm)/9.)*exp(-ax/220.)*go;
 }
 float bx=-uShip.z-w.x;if(bx>-3.){float ww=uShip.y*.8485+bx*.036,c=smoothstep(ww+2.5,ww-3.,az+(t1-.5)*5.);float fa=exp(-max(bx,0.)/190.);k+=c*fa*(.25+1.2*smoothstep(.36,.7,t2*.55+t1*.5))*(.65+.35*smoothstep(ww*.25,ww,az));s=mix(s,s*.6+(vec2(t1,t2)-.5)*.5,c*fa);}
 float cap=smoothstep(.76,.9,(D<1100.?fb(m*.05+time*.03):0.)+(t2-.5)*.4)*.18*exp(-D/500.);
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

// ---- below the surface: the model stays put and the sea climbs over it, so the camera and every view keep working
const deep = cfg.modes.includes('sumergido') ? createDeep(low) : null; if (deep) { deep.soak(ship); scene.add(deep.group); }
// s runs from 0 (surface) to 1 (deep): slow while the hull goes under, then quick until the sea passes the camera
const dive = { on: false, s: 0, level: 0, under: false }, DIVE = 5; let deepEnv = null;
const seaLevel = s => s < .75 ? 19 * (s / .75) ** 1.6 : 19 + (Math.max(60, cam.position.y + 10) - 19) * ((s - .75) / .25) ** 1.2;
function wet(u) { dive.under = u; image.ao.value = +!u; deep.U.uOn.value = +u; deep.group.visible = u; sky.visible = !u; water.visible = !u; ctl.maxPolarAngle = st.mode === 'mar' && !dive.on ? 1.545 : Math.PI; light(); }
function diveStep(dt) {
  const down = st.mode === 'sumergido'; dive.s = T.MathUtils.clamp(dive.s + (down ? dt : -dt) / DIVE, 0, 1); dive.level = seaLevel(dive.s); if (dive.s === +down) dive.on = false;
  water.position.y = dive.level; wu.go.value = T.MathUtils.clamp(1 - dive.level / 14, 0, 1); ship.rotation.z += Math.sin(Math.PI * dive.s) * (down ? -.07 : .05);
  const u = dive.on ? dive.level > cam.position.y : down; if (u !== dive.under || !dive.on) wet(u);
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
let envT = 0, ready = false; const out = () => st.mode !== 'estudio', atSea = () => st.mode === 'mar' || st.mode === 'sumergido';
const C = (h) => new T.Color(h), mix3 = (t, a, b) => a.clone().lerp(b, t);
function light() {
  wake();
  const a = (st.hour - 6) / 12 * Math.PI, el = Math.max(.045, Math.sin(a) * 1.05), az = (330 - (st.hour - 6.5) * 27) * Math.PI / 180; // morning light on the port bow, afternoon on starboard
  const d = new T.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
  const day = T.MathUtils.smoothstep(el, .06, .62);
  skyU.uSun.value.copy(d); skyU.uZen.value.copy(mix3(day, C(0x2f4c78), C(0x2a62a3))); skyU.uHor.value.copy(mix3(day, C(0xc99c86), C(0xa9c9dc))); skyU.uSunC.value.copy(mix3(day, C(0xff9c60), C(0xffeed6)));
  sun.color.copy(mix3(day, C(0xffc79a), C(0xfff3e2))); if (wu) { wu.sunColor.value.copy(sun.color); wu.sunDirection.value.copy(d); }
  if (deep) { deep.U.uSunW.value.set(d.x * .55, Math.max(.75, d.y), d.z * .55).normalize(); deep.U.uDay.value = .25 + .75 * day; }
  if (dive.under) { sun.position.copy(deep.U.uSunW.value).multiplyScalar(200); sun.color.set(0x9fe6e4); sun.intensity = 1.2 + 3.4 * day; fill.intensity = 0; bounce.intensity = .5 * (.3 + .7 * day); R.toneMappingExposure = 1.25; deepEnv?.dispose(); deepEnv = pm.fromScene(deep.envScene, 0, 1, 100); scene.environment = deepEnv.texture; scene.environmentIntensity = 1.15; }
  else if (out()) { sun.position.copy(d).multiplyScalar(200); sun.intensity = 2.2 + 1.9 * day; fill.intensity = 0; R.toneMappingExposure = 1.02; scene.environmentIntensity = .8; bounce.intensity = { pista: 1.3, vuelo: 1.9, mar: .7 }[st.mode === 'sumergido' ? 'mar' : st.mode] * (.15 + .85 * day);
    clearTimeout(envT); const go = () => { sky3.bake(); const t = pm.fromScene(skyScene, 0, 1, 100); seaEnv?.dispose(); seaEnv = t; if (out() && !dive.under) scene.environment = t.texture; wake(); }; seaEnv ? envT = setTimeout(go, 60) : go(); }
  else { const az2 = (st.hour - 6) / 12 * Math.PI * 2 + .55; sun.position.set(Math.cos(az2) * 130, 150, Math.sin(az2) * -130); sun.color.set(0xfff6ea); sun.intensity = 2; fill.position.set(-Math.cos(az2) * 100, -70, Math.sin(az2) * 100); fill.intensity = .6; bounce.intensity = 0; scene.environment = roomEnv(); scene.environmentIntensity = .42; R.toneMappingExposure = 1.08; }
  const hr = $('hora'); $('reg').style.setProperty('--p', (st.hour - hr.min) / (hr.max - hr.min) * 100 + '%'); const h = Math.floor(st.hour); $('hv').textContent = out() ? `${h}:${String(Math.round((st.hour - h) * 60)).padStart(2, '0')}` : `${Math.round((st.hour - 6) / 12 * 360)}°`; $('hl').textContent = out() ? 'Hora del día' : 'Giro de la luz';
}
const LOW = { mar: 0x3c4a55, sumergido: 0x3c4a55, pista: 0x6b6a62, vuelo: 0x8fa3b0, estudio: 0 }, NAME = { mar: 'Mar', sumergido: 'Sumergido', pista: 'Pista', vuelo: 'Vuelo', estudio: 'Estudio' };
function mode(id) {
  const was = st.mode, o = id !== 'estudio'; st.mode = id; sky.visible = o; dome.visible = floor.visible = grid.visible = !o; if (water) water.visible = id === 'mar'; if (apron) apron.visible = id === 'pista';
  skyU.uFly.value = +(id === 'vuelo'); skyU.uLow.value.set(LOW[id]); ctl.maxPolarAngle = id === 'mar' ? 1.545 : id === 'pista' ? 1.56 : Math.PI;
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id));
  ship.position.set(0, 0, 0); ship.rotation.set(0, 0, 0); if (o && id !== 'vuelo' && id !== 'sumergido' && cam.position.y < cfg.floorY + 2) go(cfg.start); if (o && seaEnv) scene.environment = seaEnv.texture; cfg.onMode?.(id, st); if (ready) sync();
  if (deep) { // sail down or up when coming from the sea; anything else, or reduced motion, cuts straight there
    const down = id === 'sumergido'; if (was !== id) { dive.on = !calm && ready && o && was !== 'estudio'; if (!dive.on) dive.s = +down; }
    dive.level = seaLevel(dive.s);
    water.position.y = dive.level; wu.go.value = T.MathUtils.clamp(1 - dive.level / 14, 0, 1); image.ao.value = 1; if (!o) { dive.under = false; deep.U.uOn.value = 0; deep.group.visible = water.visible = false; light(); } else wet(dive.on ? dive.level > cam.position.y : down);
  } else light();
}

// ---- cameras: direction from target, width of ship to frame, target
const V3 = (...a) => new T.Vector3(...a), VIEWS = cfg.views, DET = cfg.details;
let fly = null;
function flyTo(dir, w, tgt) {
  const as = cam.aspect, f = Math.tan(cam.fov * Math.PI / 360), dist = Math.min(cfg.far ?? 600, Math.max(w / 2 / f / as, w * (cfg.frame ?? .36) / 2 / f)), off = innerWidth > 760 && !document.body.classList.contains('min') ? innerWidth / (innerWidth - 224) : 1.04; const p1 = V3(...dir).normalize().multiplyScalar(dist * off).add(tgt);
  if (calm) { cam.position.copy(p1); ctl.target.copy(tgt); return; }
  const s0 = new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new T.Spherical().setFromVector3(p1.clone().sub(tgt)); let d = s1.theta - s0.theta; d -= Math.PI * 2 * Math.round(d / Math.PI / 2); fly = { t: 0, s0, s1, d, a: ctl.target.clone(), b: tgt.clone() }; ctl.enabled = false;
}
function go(id) { const v = VIEWS[id] || DET[id]; if (v[4] && !v[4].includes(st.mode)) mode(v[4][0]); flyTo(v[1], v[2], DET[id] && st.mode === 'vuelo' ? ship.localToWorld(v[3].clone()) : v[3]); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); }
document.title = $('h').textContent = cfg.title;
const btn = ([k, v]) => `<button data-v="${k}" aria-pressed="false">${v[0]}</button>`;
$('vis').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}" aria-pressed="false"><span class="tk" aria-hidden="true">${'<i></i>'.repeat(10)}</span>${v[0]}</button>`).join(''); $('det').innerHTML = '<span class="lab">Detalles</span>' + Object.entries(DET).map(btn).join('');
$('tags').innerHTML = Object.entries(DET).map(([k, v]) => `<button class="tag" data-v="${k}">${v[0]}</button>`).join('');
document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
$('modos').innerHTML = cfg.modes.map(m => `<button data-m="${m}">${NAME[m]}</button>`).join(''); $('modos').style.gridTemplateColumns = `repeat(${cfg.modes.length},auto)`; $('modos').onclick = e => e.target.dataset.m && mode(e.target.dataset.m); $('hora').value = st.hour; $('hora').oninput = e => { st.hour = +e.target.value; light(); };
const extra = Object.entries(cfg.toggles || {}); $('extra').innerHTML = extra.map(([k, v]) => `<button id="x-${k}">${v[0]}</button>`).join('');
const tog = (id, k, f) => { const b = $(id), s = () => { b.setAttribute('aria-pressed', st[k]); f?.(); }; b.onclick = () => { st[k] = !st[k]; s(); }; s(); };
for (const [k, v] of extra) { st[k] = !!v[1]; tog('x-' + k, k); } const sync = () => extra.forEach(([k]) => $('x-' + k).setAttribute('aria-pressed', st[k]));
// worked out a few at a time, so the page keeps responding
const showLines = () => { const t = performance.now(); let left = false; for (const l of edges) { if (st.lines && l.userData.make) { if (performance.now() - t > 12) { left = true; break; } l.userData.make(); } l.visible = st.lines; } wake(); if (left) requestAnimationFrame(showLines); };
tog('rot', 'rot', () => { ctl.autoRotate = st.rot; }); tog('mov', 'move'); tog('lin', 'lines', () => showLines()); tog('ref', 'tags', () => { $('tags').hidden = !st.tags; if (st.tags) $('hint').classList.add('off'); });
$('pan').onclick = () => { const o = document.body.classList.toggle('min'); $('pan').setAttribute('aria-expanded', !o); $('pt').textContent = o ? 'Mostrar' : 'Ocultar'; size(); };
// Trackpad: two fingers sliding turn the model (with Shift they move it), a pinch zooms; no click needed. Every gesture adds to a
// pending move that eases out, instead of jumping a step. Browsers report a pinch as a wheel with Ctrl; Safari has its own events.
const ease = { zoom: 0, th: 0, ph: 0, x: 0, y: 0 }, sph = new T.Spherical(), tmpV = new T.Vector3(), overModel = e => !e.target.closest?.('#side,#bar,#top');
const letGo = () => { if (fly) { fly = null; ctl.enabled = true; } }, zoomBy = z => { letGo(); ease.zoom = T.MathUtils.clamp(ease.zoom + z, -1.1, 1.1); wake(false); }, moved = () => { document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); $('hint').classList.add('off'); };
addEventListener('wheel', e => {
  if (e.ctrlKey) e.preventDefault(); if (!overModel(e)) return; e.preventDefault(); e.stopImmediatePropagation(); letGo(); moved();
  const u = e.deltaMode === 1 ? 18 : 1, c = d => T.MathUtils.clamp(d * u, -160, 160);
  if (e.ctrlKey) return zoomBy(T.MathUtils.clamp(e.deltaY * u * 6, -160, 160) * .0016);
  if (e.shiftKey) { ease.x += c(e.deltaX); ease.y += c(e.deltaY); } else { ease.th += c(e.deltaX) * .0034; ease.ph += c(e.deltaY) * .0034; } wake(false);
}, { capture: true, passive: false });
if (!matchMedia('(pointer: coarse)').matches) { let was = 1; for (const n of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(n, e => { e.preventDefault(); if (n === 'gesturestart') was = 1; if (e.scale > 0 && overModel(e)) { zoomBy(-Math.log(e.scale / was)); was = e.scale; moved(); } }, { passive: false }); }
function glide(dt) {
  if (Math.abs(ease.zoom) + Math.abs(ease.th) + Math.abs(ease.ph) + (Math.abs(ease.x) + Math.abs(ease.y)) * .002 < 2e-4) { for (const n in ease) ease[n] = 0; return; }
  const k = 1 - Math.exp(-dt * 12);
  if (ease.x || ease.y) { const p = 2 * cam.position.distanceTo(ctl.target) * Math.tan(cam.fov * Math.PI / 360) / innerHeight * k, d = tmpV.set(ease.x * p, -ease.y * p, 0).applyQuaternion(cam.quaternion); cam.position.add(d); ctl.target.add(d); }
  sph.setFromVector3(tmpV.copy(cam.position).sub(ctl.target)); sph.radius = T.MathUtils.clamp(sph.radius * Math.exp(ease.zoom * k), ctl.minDistance, ctl.maxDistance); sph.theta += ease.th * k; sph.phi = T.MathUtils.clamp(sph.phi + ease.ph * k, .01, ctl.maxPolarAngle);
  for (const n in ease) ease[n] *= 1 - k; cam.position.setFromSpherical(sph).add(ctl.target);
}
for (const e of ['click', 'input', 'resize']) addEventListener(e, () => wake(), { passive: true }); // turning the camera is noticed on its own
ctl.addEventListener('start', moved);
addEventListener('pointerdown', e => { if (e.target === cv) letGo(); }, true); // the hand always wins over a camera move
addEventListener('keydown', e => { if (e.target.matches('input')) return; const k = e.key, i = +k - 1, ks = Object.keys(VIEWS); if (ks[i]) go(ks[i]); else if (/^[-+=]$/.test(k) && !e.metaKey && !e.ctrlKey) zoomBy(k === '-' ? .2 : -.2); else if (/^Arrow/.test(k)) { e.preventDefault(); wake(false); if (k === 'ArrowLeft') ease.th -= .16; if (k === 'ArrowRight') ease.th += .16; if (k === 'ArrowUp') ease.ph -= .1; if (k === 'ArrowDown') ease.ph += .1; } });

function size() { const w = innerWidth, h = innerHeight; const dpr = Math.min(devicePixelRatio, 2), px = Math.min(1, Math.sqrt((low ? 2.6e6 : 8.5e6) / (w * h * dpr * dpr))) * dpr; R.setPixelRatio(px); R.setSize(w, h, false); deep?.px(h * px / (2 * Math.tan(cam.fov * Math.PI / 360))); image.size(cv.width, cv.height); wake(); cam.aspect = w / h; const min = document.body.classList.contains('min'), wide = w > 760; cam.setViewOffset(w, h, min || !wide ? 0 : 126, min ? 0 : wide ? 24 : -40, w, h); // keep the model clear of the panels
  cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
// Moving pictures get lighter if the machine falls behind and sharpen again when it catches up. A still is always full size.
let beatS = 0, bad = 0, hold = 0, wait = 90, skip = 20; const beat = [], seenCam = new T.Matrix4(); if (devicePixelRatio > 1.4) image.shift(1);
function pace(ms) {
  if (skip-- > 0) return; skip = 0; beat.push(ms); if (beat.length < 20) return;
  const mid = beat.sort((a, b) => a - b).slice(0, 18).reduce((a, b) => a + b) / 18; beat.length = 0; // without the two worst, so one hiccup changes nothing
  if (mid > 18.6) { hold = 0; if (++bad > 1 || mid > 24) { bad = 0; if (image.shift(mid > 30 ? 2 : 1)) { skip = 5; wait = Math.min(wait * 1.6, 900); } } } else { bad = 0; if (mid < 17.4 && (hold += 20) > wait) { hold = 0; if (image.shift(-1)) skip = 5; } }
}
const fino = ship.children.filter(o => o.userData.near);
const tagEl = [...document.querySelectorAll('.tag')], tagD = Object.values(DET), tv = V3(); let last = 0, tm = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last || 0, dt = Math.min(.05, ms / 1000); last = now;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; const s = new T.Spherical(T.MathUtils.lerp(fly.s0.radius, fly.s1.radius, e), T.MathUtils.lerp(fly.s0.phi, fly.s1.phi, e), fly.s0.theta + fly.d * e); ctl.target.lerpVectors(fly.a, fly.b, e); cam.position.setFromSpherical(s).add(ctl.target); cam.lookAt(ctl.target); if (fly.t === 1) { fly = null; ctl.enabled = true; ctl.update(); } } else { glide(dt); ctl.update(dt); }
  if (st.move) { tm += dt; for (const [o, ax, v] of spin) o.rotation[ax] += v * dt; if (wu) { wu.time.value = tm; wu.run.value += dt * 9; } skyU.uRun.value += dt * .035; if (atSea()) { ship.rotation.z = Math.sin(tm * .62) * .0065; ship.rotation.x = Math.sin(tm * .47 + 1) * .011; ship.position.y = Math.sin(tm * .7) * .16; } }
  if (dive.on) { if (!st.move) ship.rotation.z = 0; diveStep(dt); } if (dive.under && st.move) { deep.U.uT.value = tm; deep.U.uRunW.value += dt * 7; }
  if (dive.under) deep.U.uK.value = Math.min(1, 230 / cam.position.distanceTo(ctl.target)); // a far camera (a phone held upright) still gets to see the boat
  cfg.tick?.(dt, st, tm); if (!dive.on && ['mar', 'pista'].includes(st.mode) && cam.position.y < (st.mode === 'mar' ? 0 : cfg.floorY) + .7) cam.position.y = (st.mode === 'mar' ? 0 : cfg.floorY) + .7;
  for (const g of fino) g.visible = g.userData.near.distanceToPoint(cam.position) < (low ? 42 : 80); // fine detail is only drawn where it can be seen
  // redraw in full while anything moves; otherwise refine the still and then rest
  const baking = out() && !dive.under && sky3.step(low ? 1 : 2); cam.updateMatrixWorld(); const same = cam.matrixWorld.elements.every((v, i) => Math.abs(v - seenCam.elements[i]) < 1e-9); /* not exact: the controls can wobble in the last decimal for ever */ seenCam.copy(cam.matrixWorld);
  const alive = !same || fly || baking || dive.on || (st.move && (atSea() || st.mode === 'vuelo' || spin.length)) || cfg.busy?.(st); still = alive ? 0 : still + 1;
  if (still > 6 && image.count >= image.max) return; if (alive && !baking) pace(ms); else { beat.length = 0; skip = 4; }
  // shadows only change when the model or the light does, not when the camera turns
  const turning = cfg.busy?.(st) || dive.on || (st.move && (atSea() || st.mode === 'vuelo' || spin.length)); if (turning && ++beatS % 3 === 0) dirty = 1; // slow motions: every third frame is enough
  if (dirty) { dirty--; R.shadowMap.needsUpdate = true; } sun.shadow.radius = (out() ? 3 : 6) + (still > 6 ? image.count % 32 : 0) / 100;
  image.render(scene, cam, still > 6);
  if (st.tags) tagEl.forEach((el, i) => { tv.copy(tagD[i][3]); tv.y += tagD[i][5] ?? 4; tv.applyMatrix4(ship.matrixWorld).project(cam); const hid = tv.z > 1 || (tagD[i][4] && !tagD[i][4].includes(st.mode)); el.style.display = hid ? 'none' : ''; el.style.transform = `translate(-50%,-100%) translate(${(tv.x * .5 + .5) * innerWidth}px,${(-tv.y * .5 + .5) * innerHeight}px)`; });
}
{ const v = VIEWS[cfg.start]; const f = Math.tan(cam.fov * Math.PI / 360), d = Math.min(cfg.far ?? 600, Math.max(v[2] / 2 / f / cam.aspect, v[2] * (cfg.frame ?? .36) / 2 / f)) * (innerWidth > 760 ? innerWidth / (innerWidth - 224) : 1.04); ctl.target.copy(v[3]); cam.position.copy(V3(...v[1]).normalize().multiplyScalar(d).add(v[3])); ctl.update(); } mode(cfg.modes[0]); ready = true; sync(); document.querySelector(`[data-v=${cfg.start}]`).setAttribute('aria-pressed', true);
const api = { image, get share() { return image.share; }, sky3, st, mode, light, cam, ctl, scene, R, ship, go, VIEWS, DET, sun, edges, dive, flyDone: () => { if (fly) fly.t = .999; } };
const begin = () => requestAnimationFrame(t => { last = t; wake(); frame(t); $('load')?.remove(); });
R.compileAsync(scene, cam).then(begin, begin); // shaders compile off the main thread
return api;
}
