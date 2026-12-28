// Weathered naval surfaces with real relief. Everything is computed from the position on the model, so it stays sharp at any distance
// and fades out before it could shimmer. px = metres covered by one pixel.
const HEAD = `
 vec3 an=abs(normalize(cross(dFdx(vP),dFdy(vP))));
 vec2 q=an.y>.7?vP.xz:(an.x>.7?vP.zy:vP.xy);
 float px=max(length(dFdx(q)),length(dFdy(q)));float nr=1.-smoothstep(.006,.03,px),md=1.-smoothstep(.03,.13,px);float up=step(.7,an.y);`;
// Painted plating: staggered plates with raised welds, frames showing through, dirt runs and a little rust under the seams.
export const PLATING = HEAD + `
 vec2 pl=q/vec2(6.4,2.1);float row=floor(pl.y);pl.x+=h21(vec2(row,3.))*.9;vec2 id=floor(pl);vec2 e=min(fract(pl),1.-fract(pl))*vec2(6.4,2.1);float ds=min(e.x,e.y);
 float bead=exp(-ds*ds/.0007),line=(1.-smoothstep(.012,.012+max(.02,px*1.2),ds))*md;
 float big=vn(q*.23+7.),mid=vn(q*1.1+3.),fine=vn(q*7.)*.6+vn(q*23.)*.4;
 float dish=(.5+.5*cos(q.x*7.854))*(.35+.9*vn(q*.31+11.));
 float run=smoothstep(.55,.9,vn(vec2(q.x*2.7,q.y*.13)))*smoothstep(.38,.75,vn(q*vec2(.21,.12)+9.))*(1.-up);
 float cx=q.x/1.35,ci=floor(cx),y0=(row+1.)*2.1,r1=h21(vec2(ci,row+5.)),r2=h21(vec2(ci+9.,row));
 float wob=(vn(vec2(q.y*3.,ci))-.5)*.05,rx=abs(fract(cx)-.2-.6*r2)*1.35+wob,ry=y0-q.y;
 float rust=step(.86,r1)*smoothstep(.9,1.3,vP.y)*(1.-smoothstep(.012+.03*r2,.05+.06*r2,rx))*(1.-smoothstep(.1,.35+1.1*r2,ry))*smoothstep(.25,.7,vn(q*vec2(17.,5.))+.25)*(1.-up)*(1.-smoothstep(.04,.2,px));
 float wet=(1.-smoothstep(.3,1.1+.9*vn(vec2(q.x*.8,2.)),vP.y))*step(-.4,vP.y)*(1.-up);
 diffuseColor.rgb*=.9+.13*big+.07*mid+(fine-.5)*.09*nr+(h21(id)-.5)*.055;
 diffuseColor.rgb*=(1.-.16*run)*(1.-.17*line)*(1.-.22*wet);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.035),rust*.62);
 roughnessFactor=clamp(roughnessFactor+(mid-.5)*.2+rust*.25-wet*.14+(fine-.5)*.12*nr,.05,1.);
 bmp=bead*.0075*nr+dish*.0042*md+(fine-.5)*.0016*nr;`;
// Non-skid deck: coarse grit, worn walkways, stains and weld lines.
export const NONSKID = HEAD + `
 float grit=vn(q*31.)*.55+vn(q*67.)*.45,big=vn(q*.19+2.),mid=vn(q*.9+5.);
 vec2 pl=q/vec2(5.2,2.4),e=min(fract(pl),1.-fract(pl))*vec2(5.2,2.4);float ds=min(e.x,e.y);
 float stain=smoothstep(.6,.86,vn(q*.75+31.))*.5+smoothstep(.72,.9,vn(q*2.6+13.))*.35;
 float worn=smoothstep(.5,.8,vn(q*vec2(.16,.7)+17.));
 diffuseColor.rgb*=.84+.2*big+.1*mid+(grit-.5)*.34*nr+.1*worn;diffuseColor.rgb*=(1.-.26*stain)*(1.-.12*(1.-smoothstep(.015,.015+max(.02,px*1.2),ds))*md);
 roughnessFactor=clamp(roughnessFactor-.16*worn-.12*stain,.3,1.);
 bmp=grit*.0065*nr+exp(-ds*ds/.0008)*.005*nr;`;
// Smaller fittings: paint texture, grime settling low and thin dirt runs.
export const FITTING = HEAD + `
 float mid=vn(q*2.3+4.),fine=vn(q*9.)*.5+vn(q*29.)*.5;float run=smoothstep(.56,.9,vn(vec2(q.x*7.,q.y*.5)))*(1.-up);
 diffuseColor.rgb*=.92+.12*mid+(fine-.5)*.09*nr;diffuseColor.rgb*=1.-.15*run*md;
 roughnessFactor=clamp(roughnessFactor+(mid-.5)*.2+(fine-.5)*.1*nr,.05,1.);
 bmp=(fine-.5)*.0014*nr;`;
// Woven safety net.
export const MESH = `
 vec3 an=abs(normalize(cross(dFdx(vP),dFdy(vP))));vec2 q=an.x>.7?vP.zy:(an.y>.7?vP.xz:vP.xy);vec2 g=q/.16,fw=max(fwidth(g),vec2(1e-4)),e=abs(fract(g-.5)-.5);
 vec2 l=1.-smoothstep(vec2(.11),vec2(.11)+fw,e);float ln=max(l.x,l.y);diffuseColor.a*=mix(ln,.36,smoothstep(.35,1.,max(fw.x,fw.y)));`;
