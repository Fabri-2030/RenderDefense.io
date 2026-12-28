// Painted steel shared by the ships: plating seams, grain and large tonal patches.
export const STEEL = `
 vec3 an=abs(normalize(cross(dFdx(vP),dFdy(vP))));
 vec2 q=an.y>.7?vP.xz:(an.x>.7?vP.zy:vP.xy);
 float px=max(length(dFdx(q)),length(dFdy(q)));float gk=1.-smoothstep(.04,.16,px); float grain=mix(.5,vn(q*vec2(1.1,5.))*.5+vn(q*vec2(5.,.9))*.5,gk);
 float big=vn(q*.35+7.);
 vec2 g=q/vec2(2.8,1.4); vec2 fw=fwidth(g); vec2 e=abs(fract(g-.5)-.5)/max(fw,vec2(1e-4));
 float seam=(1.-min(min(e.x,e.y),1.))*(1.-smoothstep(.08,.3,max(fw.x,fw.y)));
 diffuseColor.rgb*=.93+.07*grain+.07*big-.09*seam;
 roughnessFactor=clamp(roughnessFactor+(grain-.5)*.16,.05,1.);`;
