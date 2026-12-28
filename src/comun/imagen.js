// Image pipeline: HDR with multisampling -> contact shading -> glow -> film curve -> sharpening.
// Two sets of buffers: a light one with multisampling for motion, whose size follows the speed of the machine,
// and a full-size one for stills, which needs no multisampling because it adds up slightly shifted frames.
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fragmentShader, uniforms, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const AO = `
uniform sampler2D tD;uniform vec2 px;uniform mat4 iP;uniform float rad,kp,seed;uniform int rays;varying vec2 v;
vec2 tx(vec2 u){return (floor(clamp(u,vec2(0.),vec2(.9999))/px-.25)+.5)*px;} // always read a whole depth texel, never between two
float dz(vec2 u){return texture2D(tD,u).r;}
vec3 pos(vec2 u){u=tx(u);float z=dz(u);vec4 p=iP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
void main(){
 float z0=dz(tx(v));vec3 p=pos(v);if(z0>=1.||-p.z>900.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
 vec3 a=pos(v+vec2(px.x,0.))-p,b=p-pos(v-vec2(px.x,0.)),c=pos(v+vec2(0.,px.y))-p,d=p-pos(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy+seed*5.588238,vec2(.06711056,.00583715)))),occ=0.;
 float R=min(rad*kp/-p.z,.22);
 for(int i=0;i<rays;i++){float an=(float(i)+ign)*3.1415927/float(rays);vec2 dir=vec2(cos(an),sin(an)*px.y/px.x);
  for(int s=-1;s<=1;s+=2)for(int j=1;j<=4;j++){float t=(float(j)-fract(ign*7.+float(i)*.37))/4.;vec3 q=pos(v+dir*float(s)*R*t*t)-p;float l=length(q);occ+=max(dot(q/max(l,1e-4),n)-.12,0.)*(1.-smoothstep(rad*.35,rad,l));}}
 gl_FragColor=vec4(clamp(1.-occ/float(rays*8)*2.7,0.,1.),-p.z/6000.,0.,1.);}`;
const BLUR = `
uniform sampler2D tA;uniform vec2 dir;varying vec2 v;
void main(){vec2 c=texture2D(tA,v).rg;float s=c.r,w=1.;for(int i=1;i<=3;i++)for(int k=-1;k<=1;k+=2){vec2 q=texture2D(tA,clamp(v+dir*float(i*k),0.,.999)).rg;float g=exp(-abs(q.g-c.g)*6000./(.25+c.g*18.))*(1.-float(i)*.2);s+=q.r*g;w+=g;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`;
const DOWN = `
uniform sampler2D tC;uniform vec2 px;uniform float cut;varying vec2 v;
vec3 g(vec2 o){vec3 c=min(texture2D(tC,clamp(v+o*px,0.,.998)).rgb,vec3(12.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-cut,0.)/max(l,1e-4);c/=1.+l*.08;}return c;}
void main(){gl_FragColor=vec4(g(vec2(0.))*.25+(g(vec2(-1.))+g(vec2(1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625,1.);}`;
const GRADE = `
uniform sampler2D tC,tA,tB,tB2;uniform float expo,ao,glow;varying vec2 v;
vec3 film(vec3 c){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
void main(){vec3 c=texture2D(tC,v).rgb;float o=texture2D(tA,v).r,l=dot(c,vec3(.2,.7,.1));o=mix(o,1.,smoothstep(.35,1.6,l)*.6);c*=mix(vec3(1.),mix(vec3(o),vec3(1.),.12*vec3(1.,.9,.8)),ao);
 c+=(texture2D(tB,v).rgb*.6+texture2D(tB2,v).rgb*.6)*glow;vec2 e=v-.5;c*=1.-dot(e,e)*.28;
 c=film(c*expo/.6);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
 float y=dot(c,vec3(.3,.6,.1));c=mix(vec3(y),c,1.05);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const ADD = 'uniform sampler2D tC,tP;uniform float k;varying vec2 v;void main(){gl_FragColor=mix(texture2D(tP,v),texture2D(tC,v),k);}';
const SHOW = `
uniform sampler2D tC;uniform vec2 px;uniform float sharp;varying vec2 v;
vec3 t(vec2 o){return texture2D(tC,clamp(v+o*px,vec2(0.),1.-px*.5)).rgb;}
void main(){vec3 c=t(vec2(0.)),a=t(vec2(0.,1.)),b=t(vec2(0.,-1.)),d=t(vec2(1.,0.)),e=t(vec2(-1.,0.));vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
 vec3 w=-sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(1e-3)),0.,1.))*sharp;c=clamp((c+(a+b+d+e)*w)/(1.+4.*w),0.,1.);
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`;

const STEPS = [1, .86, .74, .63, .54, .46];
export function createImage(R, low, radius = 8) {
  const V = () => ({ value: new T.Vector2() }), tex = () => ({ value: null });
  const mAO = mat(AO, { tD: tex(), px: V(), iP: { value: new T.Matrix4() }, rad: { value: radius }, kp: { value: 1 }, seed: { value: 0 }, rays: { value: 2 } }), mBl = mat(BLUR, { tA: tex(), dir: V() }), mDn = mat(DOWN, { tC: tex(), px: V(), cut: { value: 0 } });
  const mGr = mat(GRADE, { tC: tex(), tA: tex(), tB: tex(), tB2: tex(), expo: { value: 1 }, ao: { value: 1 }, glow: { value: .5 } }), mAd = mat(ADD, { tC: tex(), tP: tex(), k: { value: 1 } }), mSh = mat(SHOW, { tC: tex(), px: V(), sharp: { value: .1 } });
  const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)), { type: T.HalfFloatType, depthBuffer: false, ...o });
  // everything one picture needs at w x h
  function set(w, h, samples) {
    const main = rt(w, h, { depthBuffer: true, samples, format: T.RGBFormat }); main.texture.internalFormat = 'R11F_G11F_B10F'; main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    const rg = { format: T.RGFormat }, s = { w, h, main, a1: rt(w / 2, h / 2, rg), a2: rt(w / 2, h / 2, rg), b1: rt(w / 4, h / 4), b2: rt(w / 8, h / 8), b3: rt(w / 16, h / 16), fin: rt(w, h, samples ? { type: T.UnsignedByteType } : {}) };
    if (!samples) s.acc = [rt(w, h), rt(w, h)]; return s;
  }
  const drop = s => { if (s) for (const t of Object.values(s).flat()) { t.depthTexture?.dispose(); t.dispose?.(); } };
  const q = new FullScreenQuad(); let W = 4, H = 4, n = 0, cur = 0, step = 0, move = null, rest = null;
  const run = (m, target) => { R.setRenderTarget(target); q.material = m; q.render(R); };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  return {
    max: low ? 24 : 40, get count() { return n; }, ao: mGr.uniforms.ao, glow: mGr.uniforms.glow, get share() { return STEPS[step]; },
    // one step lighter (+1) or sharper (-1) while moving; false when there is nowhere left to go
    shift(d) { const k = Math.min(STEPS.length - 1, Math.max(0, step + d)); if (k === step) return false; step = k; drop(move); move = null; return true; },
    size(w, h) { if (w === W && h === H) return; W = w; H = h; drop(move); drop(rest); move = rest = null; n = 0; },
    render(scene, cam, still) {
      if (!still) n = 0; const s = still ? rest ||= set(W, H, 0) : move ||= set(Math.round(W * STEPS[step]), Math.round(H * STEPS[step]), 4), { w, h } = s;
      const keep = cam.projectionMatrix.clone(), keepI = cam.projectionMatrixInverse.clone();
      if (still && n) { cam.projectionMatrix.elements[8] += (halton(n, 2) - .5) * 2 / w; cam.projectionMatrix.elements[9] += (halton(n, 3) - .5) * 2 / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
      R.setRenderTarget(s.main); R.clear(); R.render(scene, cam);
      if (mGr.uniforms.ao.value > 0) { const u = mAO.uniforms; u.tD.value = s.main.depthTexture; u.px.value.set(1 / w, 1 / h); u.iP.value.copy(cam.projectionMatrixInverse); u.kp.value = cam.projectionMatrix.elements[5] * .5 * h / w; u.seed.value = still ? n % 32 : 0; u.rays.value = still ? 3 : 2; run(mAO, s.a1);
        mBl.uniforms.tA.value = s.a1.texture; mBl.uniforms.dir.value.set(2 / w, 0); run(mBl, s.a2); mBl.uniforms.tA.value = s.a2.texture; mBl.uniforms.dir.value.set(0, 2 / h); run(mBl, s.a1); }
      const dn = (src, dst, k, cut) => { mDn.uniforms.tC.value = src.texture; mDn.uniforms.px.value.set(k / w, k / h); mDn.uniforms.cut.value = cut; run(mDn, dst); }; dn(s.main, s.b1, 2, 1.1); dn(s.b1, s.b2, 5, 0); dn(s.b2, s.b3, 10, 0);
      const g = mGr.uniforms; g.tC.value = s.main.texture; g.tA.value = s.a1.texture; g.tB.value = s.b1.texture; g.tB2.value = s.b3.texture; g.expo.value = R.toneMappingExposure; run(mGr, s.fin); cam.projectionMatrix.copy(keep); cam.projectionMatrixInverse.copy(keepI);
      let out = s.fin;
      if (still) { mAd.uniforms.tC.value = s.fin.texture; mAd.uniforms.tP.value = s.acc[cur].texture; mAd.uniforms.k.value = 1 / (n + 1); cur ^= 1; run(mAd, s.acc[cur]); out = s.acc[cur]; if (++n < 8) { R.setRenderTarget(null); return; } } // the first few are still rough: leave the last moving picture up
      mSh.uniforms.tC.value = out.texture; mSh.uniforms.px.value.set(1 / w, 1 / h); mSh.uniforms.sharp.value = still && n > 8 ? .17 : .12; run(mSh, null);
    }
  };
}
