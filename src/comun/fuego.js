// Afterburner: a flame volume behind the nozzle, marched along the view ray, plus the glow inside the engine.
// jets: [{ x, y, z, r, len, inner: [[x, radius], ...] from the exit to the flame holder }] in metres. Time comes from the viewer, so a paused scene holds still.
import * as T from 'three';
import { clamp, smooth } from './kit.js';
const NOISE = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const VS = 'varying vec3 vL,vE;void main(){vL=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// local frame in nozzle radii: x runs aft, the axis is y = z = 0
const FLAME = steps => `
uniform float t,pw,len,seed;varying vec3 vL,vE;${NOISE}
void main(){
 const float R=1.7;vec3 d=normalize(vL-vE),o=vL;float b=dot(o.yz,d.yz),a=max(dot(d.yz,d.yz),1e-5),c=dot(o.yz,o.yz)-R*R,far=(-b+sqrt(max(b*b-a*c,0.)))/a;
 float cap=d.x>0.?(len-o.x)/max(d.x,1e-5):-o.x/min(d.x,-1e-5);far=min(far,cap);if(far<=0.)discard;
 float L=len*(.25+.75*pw)*(1.+.05*sin(t*37.+seed)+.04*sin(t*61.+seed*2.)),st=far/float(${steps}),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 sum=vec3(0.);float den=0.;
 for(int i=0;i<${steps};i++){
  vec3 p=o+d*(float(i)+j)*st;float s=p.x/L;if(s>1.||s<0.)continue;
  // the gas streams aft; the edge tears more the further it goes
  float n=n3(vec3(p.x*1.1-t*30.,p.yz*2.6+seed)),m=n3(vec3(p.x*2.6-t*46.,p.yz*5.5-seed));float wob=.05+.55*s;p.yz+=(vec2(n,n3(vec3(p.x*1.1-t*30.,p.zy*2.6+9.+seed)))-.5)*wob*.7;
  float r=length(p.yz),ph=p.x/2.15,env=mix(1.02,.42,pow(s,.75))*(1.+.07*cos(ph*6.2832)*exp(-s*3.));
  float body=smoothstep(env,env*.25,r)*(1.-smoothstep(.45,1.,s+(n-.5)*.4)),shell=exp(-pow((r-env*.72)/.17,2.))*(1.-smoothstep(.2,.85,s));
  float core=exp(-r*r/(.10+.05*s))*(1.-smoothstep(.25,.8,s)),kn=pow(.5+.5*cos((ph-.42)*6.2832),7.)*exp(-r*r/.075)*exp(-s*4.6)*step(.12,ph);
  vec3 hot=mix(vec3(1.25,.44,.12),vec3(1.3,.24,.03),smoothstep(.05,.6,s));den+=(body*(.35+.5*m)+shell*.25)*st;
  sum+=(hot*body*(.32+.75*m)+vec3(.16,.17,.95)*shell*(.25+.5*n)*(1.-s)*(1.-s)+vec3(1.5,.72,.30)*core*.55+vec3(1.9,1.35,1.0)*kn*5.)*st;
 }
 gl_FragColor=vec4(sum*pw*pw*.88*(1.+.07*sin(t*83.+seed)),(1.-exp(-den*1.3))*pw*.9);}`;
// inside: burning ring seen through the flame holder, light creeping along the petals
const GLOW = `
uniform float t,pw,seed;varying vec2 v;${NOISE}
void main(){float a=v.y*6.2832,f=n3(vec3(cos(a)*3.,sin(a)*3.,v.x*3.-t*14.+seed)),g=n3(vec3(cos(a)*7.,sin(a)*7.,t*22.+seed)),k=smoothstep(0.,1.,v.x);
 vec3 c=mix(vec3(.55,.09,.015),vec3(1.9,.72,.2),k)*(.12+k*(.7+.6*f)+.25*g*k);gl_FragColor=vec4(c*pw*pw*(1.+.08*sin(t*71.+seed)),1.);}`;
export function afterburner(parent, P, S, jets, low) {
  const U = { t: { value: 0 }, pw: { value: 0 } }, g = new T.Group(), o = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }; g.name = 'postquemador'; let pw = 0;
  const lights = [];
  jets.forEach((J, i) => {
    const seed = { value: i * 3.7 }, len = J.len / J.r, geo = new T.CylinderGeometry(1.7, 1.7, len, 40, 1); geo.rotateZ(-Math.PI / 2); geo.translate(len / 2, 0, 0);
    const f = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FLAME(low ? 14 : 26), uniforms: { ...U, seed, len: { value: len } }, ...o, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); f.position.copy(P(J.x, J.y, J.z)); f.rotation.y = Math.PI; f.scale.setScalar(J.r * S); f.renderOrder = 7;
    // lining and end disc as one surface: v.x goes from 0 at the exit to 1 at the burner
    const n = 48, prof = [...J.inner, [J.inner.at(-1)[0], .001]], x0 = J.inner[0][0], x1 = J.inner.at(-1)[0], p = [], uv = [], ix = []; prof.forEach(([x, r], a) => { for (let b = 0; b <= n; b++) { const h = b / n * 6.28319, q = P(x, J.y + r * Math.sin(h), J.z + r * Math.cos(h)); p.push(q.x, q.y, q.z); uv.push(clamp((x0 - x) / (x0 - x1), 0, 1), b / n); if (a && b) { const e = a * (n + 1) + b; ix.push(e - n - 2, e - 1, e - n - 1, e - n - 1, e - 1, e); } } });
    const ig = new T.BufferGeometry(); ig.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ig.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ig.setIndex(ix);
    const m = new T.Mesh(ig, new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: GLOW, uniforms: { ...U, seed }, side: T.DoubleSide, ...o })); m.renderOrder = 6;
    for (const e of [f, m]) { e.castShadow = e.receiveShadow = false; e.userData.m = 'glass3'; g.add(e); }
  });
  const c = jets.reduce((a, J) => a.add(P(J.x + J.r * 2.2, J.y, J.z)), new T.Vector3()).divideScalar(jets.length), lamp = new T.PointLight(0xff8a3c, 0, 75, 1.6); lamp.position.copy(c); g.add(lamp); parent.add(g);
  return {
    tick(dt, on, tm) { pw += clamp(+on - pw, -dt / .5, dt / .8); if (Math.abs(on - pw) < 1e-6) pw = +on; U.t.value = tm % 600; U.pw.value = smooth(0, 1, pw) * (on && pw < 1 ? 1 + .25 * Math.sin(pw * Math.PI) : 1); for (const e of g.children) if (e !== lamp) e.visible = pw > .003; lamp.intensity = U.pw.value * 260 * (1 + .1 * Math.sin(tm * 53) + .08 * Math.sin(tm * 87)); },
    busy: st => pw % 1 > 0 || (pw === 1 && st.move)
  };
}
