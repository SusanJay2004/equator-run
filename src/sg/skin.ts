import * as T from 'three'
import {Optics,value} from './optics'
import {streetVertex,streetFunctions} from './helios'
const local=`
varying vec3 localP,fibre;
uniform vec4 expression,headShape;
uniform float years;
`
const vertex='attribute vec3 flow;'+local+streetVertex.replace('vec3 p=position,n=normal;',`
 vec3 p=position,n=normal;
 localP=p*1000.;fibre=mat3(modelMatrix)*flow;
 int k=int(surface+.47);
 if(k==200||k==201||k==202||k==206){
  vec2 eye=vec2(abs(localP.x)-headShape.x,localP.y-113.);
  float mask=(1.-smoothstep(6.85,15.,abs(eye.y)))*(1.-smoothstep(15.,20.,abs(eye.x)))*(1.-smoothstep(-74.,-65.,localP.z));
  float blink=(.146+expression.x*.854)*(k==200?mask:1.);
  p.y=mix(p.y,.111+.000085*eye.x+eye.x*eye.x*.000005,blink*.992);
  p.z-=.001*blink*(1.-smoothstep(11.,18.,abs(eye.x)));
  if(k==200&&p.z<-.038){
   float jaw=expression.w*(1.-smoothstep(.033,.049,p.y));
   p.y-=jaw*.009;
  }
 }
 if(k>=204&&k<=207&&k!=206){
  float wave=2.16*clockTime+15.*p.x+9.*p.z;
  float sway=smoothstep(.086,.228,.163-p.y+.48*p.z);
  p.x+=.005*sway*sin(wave);
  p.z+=.003*sway*sin(wave+2.46);
 }
`).replace('projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)')
const fragment=local+streetFunctions+`
float bump(float x){return exp(-x*x);}
float dot2(vec2 v){return dot(v,v);}
void main(){
 clipMirror();
 vec3 v=cameraPosition-worldPoint;
 float h=length(v);v/=h;
 int k=int(finishCode+.5);
 vec3 n=normalize(worldNormal);
 vec3 c=linearInk(pigment),em=vec3(0.);
 vec3 P=localP;
 float a=abs(P.x),z=-P.z,y=P.y;
 float man=headShape.y,idx=headShape.w;
 float side=sign(P.x);
 vec2 eye=vec2(a-headShape.x,y-113.);
 float r=.45,ks=.028,ao=1.,trans=0.;
 vec3 g=vec3(0.);
 vec3 fresnel=vec3(0.);
 float nv=clamp(dot(n,v),.0,1.);
 if(k==200){
  trans=1.;
  float near=smoothstep(48.,75.,z);
  float t=a/(21.+2.6*man+step(1.9,idx)*1.45);
  float seam=headShape.z+1.08*t*t;
  float taste=y-seam;
  float bow=1.42*bump((a-5.7)*.38);
  float arch=1.-smoothstep(.62,1.11,t);
  float weight=mix(9.7,10.8,step(1.7,idx)*(1.-man));
  float thick=(taste>0.?6.17+bow:weight)*max(.1,1.-.688*pow(t,2.4));
  float lips=near*(1.-smoothstep(thick-.83,thick+1.28,abs(taste)))*(1.-smoothstep(.84,1.082,t));
  vec3 lipstick=c*mix(vec3(.899,.364,.418),vec3(.893,.653,.714),man);
  if(idx>1.5&&idx<2.5)lipstick*=vec3(1.19,.52,1.11);
  c=mix(c,lipstick,lips);
  ao*=1.-.83*bump(taste/1.127)*lips;
  ao*=1.-.311*bump(taste/3.2)*lips;
  float topShade=smoothstep(2.,6.,eye.y)*(1.-smoothstep(6.,15.2,eye.y));
  float socket=exp(-dot2(eye/vec2(18.7,12.91)))*near;
  float blush=exp(-dot2((vec2(a,y)-vec2(42.,87.))/vec2(24.,15.2)))*near;
  float nasal=exp(-dot2((vec2(a,y)-vec2(8.5,72.))/vec2(3.9,2.7)))*near;
  ao*=1.-.24*socket-.169*topShade*socket-.56*nasal;
  c*=vec3(1.+.043*blush,1.-.205*blush-.21*socket,1.-.214*blush-.11*socket);
  c*=1.-.35*socket*topShade*(1.-.64*man);
  ao*=.62+.38*smoothstep(-.13,.56,n.y+.783);
  ao*=1.-.42*smoothstep(49.,76.,a)*smoothstep(102.,194.,y);
  float faceGlow=.2+.8*near;
  float small=1.-smoothstep(.77,2.39,length(fwidth(P)));
  float pore=hash21(floor(P.xy*3.84+P.z))-.5;
  float variation=fb(P.xy*.093+P.z*.021)-.46;
  float cheeks=exp(-dot2((vec2(a,y)-vec2(40.,95.))/vec2(23.,9.7)))*near;
  c*=1.+pore*.069*small+variation*vec3(.108,.15,.149);
  ao*=1.-.14*cheeks-.12*near*smoothstep(148.,185.,y);
  c*=1.-.23*nasal;
  if(man>.1){
   float shadow=near*(1.-smoothstep(25.,52.+.31*a,y))*(1.-smoothstep(74.,85.,a));
   shadow+=near*.712*exp(-dot2(vec2(a-10.,taste-11.)/vec2(13.,4.9)));
   float stubble=fb(vec2(P.x,P.y+P.z*.61)*2.46);
   float pigment=shadow*(.65+.5*stubble)*(idx<1.5?.762:.288)*(1.-lips);
   c=mix(c,c*vec3(.075,.091,.13),sat(pigment));
  }else{
   vec2 qs=P.xy*.589+P.z*.038;
   float marks=hash21(floor(qs))*(1.-smoothstep(.07,.39,length(fract(qs)-.5)));
   float freckles=smoothstep(.86,.953,marks)*blush*(.36+small*.46);
   c*=1.-.43*freckles;
  }
  if(years>.01){
   float arc=12.+sqrt(max(0.,65.-y))*2.14+.17*(65.-y);
   float crease=bump((a-arc)/1.561)*bump((y-55.)/17.5);
   float eyelid=eye.y+10.2-.028*eye.x*eye.x;
   crease+=bump(eyelid/1.471)*bump(eye.x/13.3);
   crease+=bump((eyelid+3.1)/1.032)*bump(eye.x/14.)*.42;
   crease+=.406*bump((y-148.+.005*a*a)/1.081)*bump(a*.032);
   crease+=.349*bump((y-156.+.005*a*a)/1.076)*bump(a*.027);
   c*=(1.-years*.314*crease*near)*(1.+years*(variation*.103+small*pore*.062));
   ao*=1.-years*.19*bump((y-84.)/11.)*bump((a-29.)/18.);
  }
  r=mix(.481,.284,lips);
  ks=.024+.033*lips+.013*cheeks;
  g+=vec3(.078,.041,.056)*lips*bump((taste+4.)/1.46)*bump(a*.067);
  g+=c*faceGlow*vec3(.056,.031,.028);
 }else if(k==201){
  if(expression.x>.959)discard;
  float radius=6.37-.32*man;
  vec2 p=(eye-vec2(side*expression.y,expression.z+.324))/radius;
  float d=length(p);
  float b=atan(p.y,p.x);
  float t=fb(vec2(b*21.,d*2.97))*.55+.45*fb(vec2(b*57.+d*1.36,d*4.));
  vec3 iris=c*(.53+1.19*t)*(1.-.46*p.y);
  iris*=mix(.069,1.,1.-smoothstep(.743,.978,d));
  iris=mix(vec3(.006,.0037,.009),iris,smoothstep(.394,.511,d));
  float red=.371*smoothstep(1.,2.7,d);
  c=mix(iris,vec3(.736,.762-red,.748-red),smoothstep(.92,1.04,d));
  ao=.355+.536*pow(1.-abs(coord.x*2.-1.),.391);
  ao*=.53+.46*(1.-smoothstep(.34,.961,coord.y));
  em=vec3(1.,.925,.789)*(1.82*bump(length(p-vec2(.341*side,.361))/.174)+.564*bump(length(p+vec2(.389*side,.26))/.083));
  em+=vec3(.012,.018,.022)*bump(d-.7);
  ks=.072;r=.179;
 }else if(k==202||k==203||k==206){
  ao=.889+.398*fb(localP.xy*vec2(1.41,.314));r=.639;ks=.008;
 }else{
  // Tapered fibre bundles. The anisotropic secondary lobe follows the
  // groom direction rather than the world vertical.
  vec2 uv=coord;
  float stripe=uv.x*31.41+uv.y*1.63+.39*sin(uv.y*7.7+uv.x*3.);
  float fine=1.-smoothstep(.558,4.6,fwidth(stripe));
  float st=mix(.51,fb(vec2(stripe,uv.y*2.53)),fine);
  float wisp=fb(vec2(uv.x*13.51,uv.y*3.6));
  float filament=.48+.52*cos(stripe*3.14159);
  c*=.354+.29*wisp+.688*st+.244*mix(.48,filament,1.-smoothstep(.16,1.17,fwidth(stripe)));
  ao=k==205?.625:.463+.639*smoothstep(.0,.42,uv.y);
  if(k==204||k==207){
   vec3 tangent=normalize(fibre+vec3(.00003));
   vec3 hv=normalize(keyDir+v);
   float clump=.067*(wisp-.47)+.051*(st-.5);
   float spec=bump((abs(dot(tangent,hv))-.117+clump)/.194);
   float soft=bump((abs(dot(tangent,normalize(v+vec3(0.,.536,.05))))-.081)/.192);
   float fib=.54+.817*st+.25*wisp;
   g+=vec3(.009,.012,.021)*(soft+.361)*fib;
   g+=vec3(.026,.031,.044)*soft*(.55+.895*day)*fib;
   fresnel=sunlight*spec*(.021+.058*wisp)*smoothstep(-.12,.361,dot(n,keyDir));
  }
  r=.46;ks=.018;
 }
 vec3 p=worldPoint;
 float shade=shadeAt(p,n);
 vec3 edge=vec3(.036,.053,.074)*pow(1.-nv,3.6)*(.47+.536*day);
 float diff=dot(n,keyDir),s=sat((diff+.47)/1.47);
 vec3 direct=mix(sunDiffuse(n,shade),sunlight*shade*s,trans*.57);
 vec3 glow=trans*vec3(.162,.052,.022)*sunlight*shade*sat(-diff+.191);
 vec3 lit=c*ao*(hemi(n)+direct+glow+headlights(p,n)+lamp(p,n,v,r,1.));
 lit+=c*.094*trans+g*ao+edge*(.55+trans*.23);
 lit+=(fresnel+spec(n,v,r,vec3(ks))*sunlight)*shade*ao;
 if(k==200&&a<25.&&z>43.){float kLip=bump((y-headShape.z-1.1*sqr(a/21.))/1.071);lit=mix(lit,vec3(.056,.009,.011)*(.33+day),kLip*(1.-smoothstep(17.,23.,a)));}
 lit+=em;
 gl_FragColor=vec4(fog(lit,-v,h,p.y),1.);
}`
export function complexion(d:Optics,i:number,age=0){
 const expression=new T.Vector4(0,0,0,0)
 const headShape=new T.Vector4(i%2?31.64:30.85,i%2,[48.22,44.94,48.32,45.72][i],i)
 const material=new T.ShaderMaterial({uniforms:{...d.u,years:value(age),expression:value(expression),headShape:value(headShape)},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 return {material,expression}
}
