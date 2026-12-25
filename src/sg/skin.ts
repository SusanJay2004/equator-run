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
   // The commissures move separately from the centre of the lips.
   float mouth=exp(-pow(abs(localP.y-headShape.z)/13.,2.));
   float width=min(1.,abs(localP.x)*.046);
   float lift=(.47+.28*sin(clockTime*.883+1.97*headShape.w)+.22*sign(localP.x))*(1.-jaw);
   p.y+=width*width*mouth*lift*.00391*(1.-smoothstep(22.,38.,abs(localP.x)));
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
  float cleft=bump(a*.248)*bump((taste-11.4)/6.72);
  float weight=mix(9.7,10.8,step(1.7,idx)*(1.-man));
  float thick=(taste>0.?6.17+bow:weight)*max(.1,1.-.688*pow(t,2.4));
  float lips=near*(1.-smoothstep(thick-.83,thick+1.28,abs(taste)))*(1.-smoothstep(.84,1.082,t));
  vec3 lipstick=c*mix(vec3(.899,.364,.418),vec3(.893,.653,.714),man);
  if(idx>1.5&&idx<2.5)lipstick*=vec3(1.19,.52,1.11);
  float silk=bump((taste+4.4)/2.9)*lips;
  lipstick*=1.-.156*smoothstep(1.,4.61,taste)+.18*silk;
  c=mix(c,lipstick,lips);
  ao*=1.-.18*cleft-.13*bump((t-.912)/.169)*bump(taste/4.63);
  ao*=1.-.83*bump(taste/1.127)*lips;
  ao*=1.-.311*bump(taste/3.2)*lips;
  float topShade=smoothstep(2.,6.,eye.y)*(1.-smoothstep(6.,15.2,eye.y));
  float socket=exp(-dot2(eye/vec2(18.7,12.91)))*near;
  float blush=exp(-dot2((vec2(a,y)-vec2(42.,87.))/vec2(24.,15.2)))*near;
  float nasal=exp(-dot2((vec2(a,y)-vec2(8.5,72.))/vec2(3.9,2.7)))*near;
  ao*=1.-.24*socket-.169*topShade*socket-.56*nasal;
  c*=vec3(1.+.043*blush,1.-.156*blush-.21*socket,1.-.163*blush-.11*socket);
  c*=1.-.35*socket*topShade*(1.-.64*man);
  ao*=.62+.38*smoothstep(-.13,.56,n.y+.783);
  ao*=1.-.42*smoothstep(49.,76.,a)*smoothstep(102.,194.,y);
  float faceGlow=.2+.8*near;
  float small=1.-smoothstep(.77,2.39,length(fwidth(P)));
  float pore=hash21(floor(P.xy*3.84+P.z))-.5;
  float variation=fb(P.xy*.093+P.z*.021)-.46;
  float cheeks=exp(-dot2((vec2(a,y)-vec2(40.,95.))/vec2(23.,9.7)))*near;
  c*=1.+pore*.069*small+variation*vec3(.108,.15,.149);
  float bridge=near*bump(a/5.3)*bump((y-91.)/15.);
  float orbital=near*bump((eye.y-8.54+.0136*sqr(eye.x))/1.27)*bump(eye.x/15.14);
  float canthus=near*bump((abs(eye.x)-16.)/4.85)*bump(eye.y/3.5);
  float temple=smoothstep(36.,79.,a)*smoothstep(99.,145.,y);
  float contour=near*bump((a-48.)/22.)*bump((y-62.-.45*(a-39.))/12.31);
  float alar=near*bump((a-14.56+.36*(y-74.))/1.286)*bump((y-74.)/6.49);
  float jawline=smoothstep(-.012,.32,-n.y)*(1.-smoothstep(1.,36.,y));
  float fringe=smoothstep(121.,172.,y)*near;
  ao*=1.-.29*jawline-.141*contour-.12*alar-.29*orbital-.21*canthus;
  ao*=1.-.103*cheeks-.129*temple-(idx<.5?.371:.168)*fringe;
  c*=vec3(1.+blush*.043,1.-blush*.036-.06*orbital,1.-.028*blush);
  g+=vec3(.017,.012,.012)*(cheeks+bridge)+vec3(.014,.009,.006)*cleft;
  float speckle=fb(vec2(P.x*.94+P.z*.2,P.y*1.24))-.5;
  float grain=speckle*.115+pore*.106;
  c*=1.+grain*(.23+.77*small)*(.63+blush*.35);
  // Half-tones under the brows and on the underside of the jaw.
  float under=near*bump((y-69.3)/4.72)*bump(a/12.41);
  ao*=1.-.23*under;
  ao*=.47+.53*smoothstep(-10.,26.,y+16.*near);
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
  ks=.024+.033*lips+.013*cheeks+.008*bridge;
  ks*=1.+grain;
  g+=vec3(.127,.078,.078)*silk*bump((P.x-3.)*.086)*(.87+small*grain);
  g+=c*faceGlow*vec3(.056,.031,.028);
 }else if(k==201){
  if(expression.x>.959)discard;
  float radius=6.63-.32*man;
  vec2 p=(eye-vec2(side*expression.y,expression.z+.324))/radius;
  float d=length(p);
  float b=atan(p.y,p.x);
  float t=fb(vec2(b*21.,d*2.97))*.55+.45*fb(vec2(b*57.+d*1.36,d*4.));
  vec3 iris=c*(.648+1.76*t)*(1.-.552*p.y);
  iris+=vec3(.043,.016,.002)*t*bump((d-.55)/.18);
  iris*=mix(.069,1.,1.-smoothstep(.743,.978,d));
  iris=mix(vec3(.004,.0027,.006),iris,smoothstep(.322+.089*(1.-day),.441+.089*(1.-day),d));
  float red=.371*smoothstep(1.,2.7,d);
  c=mix(iris,vec3(.736,.762-red,.748-red),smoothstep(.92,1.04,d));
  ao=.355+.536*pow(1.-abs(coord.x*2.-1.),.391);
  ao*=.53+.46*(1.-smoothstep(.34,.961,coord.y));
  em=vec3(1.,.925,.789)*(1.82*bump(length(p-vec2(.341*side,.361))/.174)+.564*bump(length(p+vec2(.389*side,.26))/.083));
  em+=vec3(.006,.011,.016)*bump(d-.7);
  em+=vec3(.036,.043,.056)*bump((p.y-.43)/.18)*bump(p.x/.69);
  em+=vec3(.013,.011,.008)*bump((p.y+.544)/.17)*bump(p.x/.688)*iris;
  ao*=.864+.136*smoothstep(-.81,.052,p.y);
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
  float locks=fb(vec2(uv.x*11.08+sin(12.3*uv.y+1.397*uv.x)*.407,uv.y*2.34));
  float edgeLine=1.-smoothstep(.54,.998,uv.y);
  if(k==204&&h<1.53&&uv.y>.734&&locks+.319*st+edgeLine<.408*(1.-smoothstep(1.04,1.53,h)))discard;
  c*=.354+.29*wisp+.688*st+.244*mix(.48,filament,1.-smoothstep(.16,1.17,fwidth(stripe)));
  ao=k==205?.625:.463+.639*smoothstep(.0,.42,uv.y);
  if(k==204||k==207){
   vec3 tangent=normalize(fibre+vec3(.00003));
   vec3 hv=normalize(keyDir+v);
   float clump=.201*(wisp-.47)+.106*(st-.5);
   c*=.664+.836*locks;
   float spec=bump((abs(dot(tangent,hv))-.117+clump)/.194);
   float soft=bump((abs(dot(tangent,normalize(v+vec3(0.,.536,.05))))-.081+clump)/.202);
   float fib=.232+.917*st+.15*wisp+.528*locks;
   g+=vec3(.009,.012,.021)*(soft+.361)*fib;
   g+=vec3(.021,.023,.032)*soft*(.55+.895*day)*fib;
   g+=c*.163*soft*(.29+.723*day)*fib;
   float silky=bump((abs(dot(tangent,normalize(v+vec3(-.76,.227,.264))))-.186+clump*.631)/.093);
   g+=vec3(.016,.021,.032)*silky*(.4+.684*day)*fib;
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
 // Broad window light, warm street bounce and a soft secondary specular
 // lobe keep the face dimensional below viaducts and under cloud.
 vec3 bounce=hemi(n);
 vec3 frameN=normalize(mat3(viewMatrix)*n);
 vec3 wide=normalize(vec3(-.946,.574,.497));
 float wrap=sat((dot(frameN,wide)+.236)/1.236);
 float wash=pow(sat(dot(frameN,normalize(wide+mat3(viewMatrix)*v))),19.);
 float rim=pow(sat(dot(frameN,normalize(vec3(.973,.148,-.159)))),2.86);
 float facial=k<=203?1.:0.;
 float power=facial*(1.-.48*shade*day);
 bounce*=mix(vec3(1.),vec3(.587,.649,.761)+vec3(.969,.862,.761)*wrap,power);
 bounce+=power*vec3(.026,.014,.01)*sat(-n.y);
 g+=trans*ks*(wash*2.689+rim*2.42)*vec3(1.,.907,.839)*(.32+.683*day);
 g+=rim*(vec3(.044,.073,.123)*(.37+.719*day))*(.79-.46*facial);
 vec3 lit=c*ao*(bounce+direct+glow+headlights(p,n)+lamp(p,n,v,r,1.));
 lit+=c*.064*trans*ao+g*ao+edge*(.55+trans*.23);
 lit+=(fresnel+spec(n,v,r,vec3(ks))*sunlight)*shade*ao;
 if(k==200&&a<25.&&z>43.){float kLip=bump((y-headShape.z-1.1*sqr(a/21.))/1.071);lit=mix(lit,vec3(.043,.008,.011)*(.29+day),kLip*(1.-smoothstep(15.,22.,a)));}
 lit+=em;
 gl_FragColor=vec4(fog(lit,-v,h,p.y),1.);
}`
export function complexion(d:Optics,i:number,age=0){
 const expression=new T.Vector4(0,0,0,0)
 const headShape=new T.Vector4(i%2?31.64:30.85,i%2,[48.22,44.94,48.32,45.72][i],i)
 const material=new T.ShaderMaterial({uniforms:{...d.u,years:value(age),expression:value(expression),headShape:value(headShape)},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 return {material,expression}
}
