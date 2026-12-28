// The world below the surface: blue haze that swallows the distance, light rippling over the hull, rays, drifting specks.
import * as T from 'three';
const SEA = `
uniform float uOn,uK,uT,uRunW,uDay;uniform vec3 uSunW;
float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
float web(vec2 p){float s=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.3+uT*.7),cos(p.x*1.1-uT*.6))*.55;s+=1.-abs(2.*wn(p+uT*.12*float(i+1))-1.);p=mat2(.8,.6,-.6,.8)*p*1.35;}return pow(s/3.,5.);} // bright net that waves focus
vec3 haze(vec3 d){float y=d.y;vec3 k=mix(vec3(.010,.075,.115),vec3(.002,.016,.034),smoothstep(.05,-.75,y));k=mix(k,vec3(.030,.20,.26),smoothstep(-.05,.95,y));k+=vec3(.10,.30,.29)*pow(max(dot(d,uSunW),0.),5.)*.55;return k*(.22+.78*uDay);}
`;
export function createDeep(low) {
  const U = { uOn: { value: 0 }, uK: { value: 1 }, uT: { value: 0 }, uRunW: { value: 0 }, uDay: { value: 1 }, uSunW: { value: new T.Vector3(0, 1, 0) } };
  const dome = new T.Mesh(new T.SphereGeometry(2400, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}', fragmentShader: SEA + `varying vec3 vD;
void main(){vec3 d=normalize(vD),k=haze(d);
 if(d.y>.02){vec2 p=(cameraPosition.xz+vec2(uRunW,0.)+d.xz/d.y*62.)/26.;float far=exp(-1.1/max(d.y,.02)+1.1),w=web(p),in_=smoothstep(.52,.80,d.y+(wn(p*2.+uT*.3)-.5)*.16);k+=(vec3(.08,.34,.36)*w*(.35+1.2*in_)+vec3(.10,.36,.38)*in_)*far*(.2+.8*uDay);}
 vec3 s=uSunW,a=normalize(cross(s,vec3(0.,0.,1.))),b=cross(s,a);float c=dot(d,s),an=atan(dot(d,b),dot(d,a));
 float r=wn(vec2(an*7.+uT*.05,uT*.16))*wn(vec2(an*17.-uT*.07,uT*.11+5.))+.5*wn(vec2(an*3.,uT*.08+9.))*wn(vec2(an*31.,uT*.2));k+=vec3(.10,.30,.29)*smoothstep(.22,.75,r)*smoothstep(-.35,.8,c)*(1.-smoothstep(.93,1.,c)*.6)*uDay*.75*(1.-.72*smoothstep(.0,.6,d.y));
 gl_FragColor=vec4(k,1.);}` }));
  dome.frustumCulled = false; dome.renderOrder = -1;
  // specks drifting past, always wrapped around the camera
  const n = low ? 500 : 1100, B = 170, p = new Float32Array(n * 3).map(() => Math.random() * B), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const dots = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uPx: { value: 800 } }, vertexShader: `uniform float uRunW,uT,uPx;varying float a;
void main(){vec3 q=position+vec3(-uRunW,sin(uT*.3+position.x)*.8,0.);q=mod(q-cameraPosition+${B / 2}.,${B}.)-${B / 2}.;vec4 v=viewMatrix*vec4(q+cameraPosition,1.);gl_Position=projectionMatrix*v;float z=max(-v.z,.1),s=(.05+.09*fract(position.y*7.3))*uPx/z;gl_PointSize=clamp(s,1.5,9.);a=min(1.,s/1.5)*smoothstep(3.,14.,z)*smoothstep(${B / 2}.,${B / 2 - 25}.,length(q))*.34;}`, fragmentShader: 'uniform float uDay;varying float a;void main(){vec2 c=gl_PointCoord-.5;gl_FragColor=vec4(vec3(.35,.75,.75)*(.3+.7*uDay)*a*smoothstep(.5,.1,length(c)),1.);}' }));
  dots.frustumCulled = false;
  const group = new T.Group(); group.add(dome, dots); group.visible = false;
  // teaches the model's materials to be seen through water
  const soak = root => { const done = new Set(); root.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial || done.has(m)) return; done.add(m); const f = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { f.call(m, s, r); Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SEA).replace('#include <tonemapping_fragment>', `
 if(uOn>0.){mat3 iv=transpose(mat3(viewMatrix));vec3 to=iv*(-vViewPosition),wp=cameraPosition+to,wN=iv*normal;float D=length(to)*uK;
  float net=web((wp.xz-uSunW.xz/max(uSunW.y,.3)*wp.y+vec2(uRunW,0.)*.35)/6.5);vec3 lit=diffuseColor.rgb*vec3(.55,1.05,1.)*net*smoothstep(-.15,.75,dot(wN,uSunW))*7.*uDay;
  gl_FragColor.rgb=(gl_FragColor.rgb+lit)*exp(-D*vec3(.0042,.0011,.0009));gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(normalize(to)),1.-exp(-D*.0024));}
#include <tonemapping_fragment>`); };
    m.customProgramCacheKey = () => 'agua' + key; }); };
  const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: U, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SEA + 'varying vec3 vD;void main(){vec3 d=normalize(vD);gl_FragColor=vec4(haze(d)*1.5+vec3(.12,.45,.47)*smoothstep(.45,.9,d.y)*(.2+.8*uDay),1.);}' })));
  return { U, group, soak, envScene, px: v => { dots.material.uniforms.uPx.value = v; } };
}
