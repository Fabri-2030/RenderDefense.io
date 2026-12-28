// Sky with ray-marched clouds. It is expensive, so it is drawn once into a cube map and then only looked up:
// a small one at once, then a sharp one a few tiles per frame.
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const BAKE = `
uniform vec3 uSun,uZen,uHor,uSunC,uLow;uniform float uFly;uniform int uFace;uniform float uSteps;uniform highp sampler3D uN;varying vec2 q;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/64.).r;}
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float dens(vec3 p,bool fine){
 float b=n3(p*.33+7.)*.55+n3(p*.9)*.3+n3(p*2.3+3.)*.15,h;
 if(uFly>.5){h=(p.y+1.7)/1.2;float big=n3(vec3(p.x*.16,.5,p.z*.16)+20.);float w=n3(vec3(p.x*.5,3.5,p.z*.5)+5.);float hill=clamp(big*.9+w*.55-.42,0.,1.);b=(hill-h)*1.15+(b-.5)*.95;}
 else{h=(p.y-1.6)/1.3;float big=n3(vec3(p.x*.13,.5,p.z*.13)+31.);b=b*.9+big*.55-.70-pow(abs(h-.2),1.3)*.3;b*=smoothstep(0.,.12,h);}
 if(b<=0.)return 0.;
 if(fine)b-=(1.-n3(p*5.2))*.15+(1.-n3(p*12.))*.09+(1.-n3(p*27.))*.06+(1.-n3(p*61.))*.03;
 return clamp(b*6.5,0.,1.)*step(0.,h)*step(h,1.);}
vec3 air(vec3 d){float c=max(dot(d,uSun),0.),y=max(d.y,0.);
 vec3 k=mix(uHor,uZen,pow(smoothstep(0.,.8,y),.6));k+=uSunC*(pow(c,5.)*.07+pow(c,48.)*.2+pow(c,900.)*2.5+smoothstep(.99994,.99997,c)*30.*step(0.,d.y));
 if(d.y<0.)k=uFly>.5?mix(uHor,mix(uZen*.45,vec3(.07,.12,.16),.6),smoothstep(0.,-.55,d.y)):mix(uHor,uLow,smoothstep(0.,-.2,d.y));return k;}
void main(){
 vec2 p=q;vec3 d=uFace==0?vec3(1.,-p.y,-p.x):uFace==1?vec3(-1.,-p.y,p.x):uFace==2?vec3(p.x,1.,p.y):uFace==3?vec3(p.x,-1.,-p.y):uFace==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.);
 d=normalize(d);vec3 k=air(d);bool fly=uFly>.5;float s=fly?-d.y:d.y;
 if(s>.006){
  float a=(fly?.5:1.6)/s,b=(fly?1.7:2.9)/s;b=min(b,a+(fly?9.:7.));
  if(a<70.){float N=uSteps,st=(b-a)/N,t=a+st*(.25+.5*hash(gl_FragCoord.xy)),Tr=1.;vec3 L=vec3(0.);float mu=dot(d,uSun),ph=.62+.9*pow(max(mu,0.),8.)+.18*mu,far=0.,w=0.;
   for(float i=0.;i<N;i++){vec3 x=d*t;float r=dens(x,true);
    if(r>.003){float o=0.,l=.09;for(int j=0;j<5;j++){o+=dens(x+uSun*l,j<2)*l;l*=1.75;}
     float h=fly?(x.y+1.7)/1.2:(x.y-1.6)/1.3;float be=exp(-o*8.)*.82+exp(-o*1.5)*.18;
     vec3 c=uSunC*be*ph*1.55+mix(uHor*(fly?vec3(.17,.175,.19):vec3(.42,.43,.45)),mix(uHor,uZen,.35)*.46,clamp(h*1.2,0.,1.));
     float ex=exp(-r*st*9.);L+=Tr*(1.-ex)*c;far+=Tr*(1.-ex)*t;w+=Tr*(1.-ex);Tr*=ex;if(Tr<.01)break;}
    t+=st;}
   if(w>0.){vec3 c=L/w;float hz=1.-exp(-(far/w)*(fly?.035:.04));c=mix(c,air(vec3(d.x,abs(d.y)*.15,d.z)),hz);k=mix(k,c,(1.-Tr)*(1.-smoothstep(40.,70.,a)));}
  }}
 gl_FragColor=vec4(min(k,vec3(40.)),1.);}`;
// Flight: the cloud deck slides below by blending two shifted lookups, so it flows without ever jumping.
const SHOW = `
uniform samplerCube uA;uniform float uFly,uRun,uGray;varying vec3 vD;
void main(){vec3 d=normalize(vD),k;
 if(uFly>.5&&d.y<-.01){float y=-d.y;vec2 p=d.xz/y;float a=fract(uRun),b=fract(uRun+.5);vec3 k1=textureCube(uA,vec3(p.x+(a-.5)*.5,-1.,p.y)).rgb,k2=textureCube(uA,vec3(p.x+(b-.5)*.5,-1.,p.y)).rgb;k=mix(k1,k2,smoothstep(0.,1.,abs(2.*a-1.)));k=mix(textureCube(uA,d).rgb,k,smoothstep(.01,.06,y));}
 else k=textureCube(uA,d).rgb;
 k=mix(k,vec3(dot(k,vec3(.25,.6,.15)))*vec3(1.,1.,1.01),uGray);if(uGray>0.)k=min(k,vec3(6.));
 gl_FragColor=vec4(k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function createSky(R, low) {
  let r = 7; const N = 64, d = new Uint8Array(N ** 3); for (let i = 0; i < d.length; i++) d[i] = (r = (r * 16807) % 2147483647) >> 8 & 255;
  const noise = new T.Data3DTexture(d, N, N, N); Object.assign(noise, { format: T.RedFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
  const U = { uSun: { value: new T.Vector3(0, 1, 0) }, uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uSunC: { value: new T.Color() }, uLow: { value: new T.Color() }, uFly: { value: 0 }, uRun: { value: 0 }, uN: { value: noise }, uFace: { value: 0 }, uSteps: { value: 40 } };
  const quad = new FullScreenQuad(new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE }));
  const cube = n => { const t = new T.WebGLCubeRenderTarget(n, { format: T.RGBFormat, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }); t.texture.internalFormat = 'R11F_G11F_B10F'; return t; };
  const big = low ? 1024 : 1792, cuts = low ? 5 : 6, small = cube(256), fine = cube(big), uA = { value: small.texture };
  const show = gray => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uA, uFly: U.uFly, uRun: U.uRun, uGray: { value: gray } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SHOW });
  // tiles draw the whole face and let the scissor keep one piece
  const tile = (rt, face, i, j, c) => { const n = rt.width, s = Math.ceil(n / c), old = R.getRenderTarget(); rt.viewport.set(0, 0, n, n); rt.scissor.set(i * s, j * s, Math.min(s, n - i * s), Math.min(s, n - j * s)); rt.scissorTest = true; U.uFace.value = face; R.setRenderTarget(rt, face); quad.render(R); R.setRenderTarget(old); };
  let queue = [], timer = 0;
  return {
    U, mesh: new T.Mesh(new T.SphereGeometry(3000, 48, 24), show(0)), env: new T.Mesh(new T.SphereGeometry(50, 32, 16), show(.9)),
    // quick version now; the sharp one starts once the light has settled
    bake() { U.uSteps.value = 28; for (let f = 0; f < 6; f++) tile(small, f, 0, 0, 1); uA.value = small.texture; queue = []; clearTimeout(timer); timer = setTimeout(() => { for (let f = 0; f < 6; f++) for (let i = 0; i < cuts; i++) for (let j = 0; j < cuts; j++) queue.push([f, i, j]); }, 120); },
    step(n = 3) { if (!queue.length) return false; U.uSteps.value = low ? 48 : 110; while (n-- && queue.length) tile(fine, ...queue.shift(), cuts); if (!queue.length) uA.value = fine.texture; return true; },
    get busy() { return queue.length > 0; }
  };
}
