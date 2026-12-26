import * as T from 'three'
import {streetFunctions,streetVertex} from './helios'
import {Optics,value} from './optics'

const local=`
varying vec3 bolt;
varying float limbPart;
`
const stitch=local+'\n#include <skinning_pars_vertex>\n'+streetVertex.replace('vec3 p=position,n=normal;',`
 bolt=position;
 limbPart=(skinIndex.x>=5.&&skinIndex.x<=12.||skinIndex.x>=21.)?1.:0.;
 vec3 transformed=position,objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec3 p=transformed,n=objectNormal;
`).replace('projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)')
const weave=local+streetFunctions+`
uniform sampler2D words;
uniform float armsOnly,clench;
// Soft self-occlusion in the garment's rest space. Short-range contact
// shadows follow the seams and waistband even in flat, rainy light.
float tuft(float v,float centre,float width){
 float t=(v-centre)/width;
 return exp2(-1.443*t*t);
}
float creaseLight(vec3 p,vec3 normal){
 float y=p.y,x=abs(p.x);
 float front=smoothstep(-.055,.086,p.z);
 float waist=tuft(y,1.059,.036);
 float collar=tuft(y,1.517,.083)*tuft(x,.0,.105);
 float pit=tuft(x,.176,.036)*tuft(y,1.348,.127)*tuft(p.z,.015,.098);
 float contact=.51*pit+.36*waist+.51*collar;
 float thighs=(1.-smoothstep(.03,.093,x))*smoothstep(.333,.792,y)*(1.-smoothstep(.895,1.07,y));
 contact+=thighs*(.21+.36*sat(-normal.x*sign(p.x)));
 contact+=.271*tuft(y,.87,.051)*smoothstep(.148,.245,x)+.28*tuft(y,.197,.04);
 contact+=.67*tuft(y,.015,.067);
 contact+=.19*front*tuft(y,1.395,.153)*tuft(x,.0,.037);
 return 1.-min(.81,contact);
}
// Local triplanar weave plus compressed folds. Project the screen-space
// height gradient onto the surface instead of tinting a flat pattern.
vec3 rippleNorm(vec3 w,vec3 n,float height){
 vec3 X=dFdx(w),Y=dFdy(w);
 vec3 A=cross(Y,n),B=cross(n,X);
 float det=dot(X,A);
 vec3 slope=sign(det)*(dFdx(height)*A+dFdy(height)*B);
 return normalize((abs(det)+.000000007)*n-slope);
}
float relief(vec3 p,vec2 f,int k,float pile,float grain,float fine,float low){
 float y=p.y,x=abs(p.x);
 float sleeve=smoothstep(.165,.198,x)*smoothstep(.87,1.05,y);
 float arm=tuft(y,1.18,.128)*sleeve;
 float waist=tuft(y,1.149,.109)*(.95-.68*sleeve);
 float shoulder=tuft(y,1.415,.139);
 float knee=tuft(y,.532,.177);
 float cuff=tuft(y,.24,.072);
 float pitch=fb(vec2(17.*x+2.*p.z,21.*y));
 float kink=sin(27.*(p.z-x)+11.*y);
 float crest=y*149.+.943*kink+1.15*pitch;
 float drape=sin(crest+46.*x)+.344*sin(1.72*crest-23.*p.z);
 // Finer relief on leather keeps the reflection coherent across a
 // fold, particularly on legs and gauntlets seen at grazing angles.
 float seated=tuft(y,.827,.106)*smoothstep(.033,.073,x);
 float heights=(k==162?.0011:.00135)*drape*(arm+waist+.279*shoulder+.95*knee+cuff);
 heights+=.00094*seated*(sin(y*102.-56.*x+pitch+1.2*kink)+.31*sin(y*174.+x*111.));
 heights+=.00069*sin((p.z+1.32*x-.48*y)*146.+pitch*2.)*(waist+.56*shoulder);
 float bias=k==161||k==162||k==164||k==168?1.:.0;
 return (heights+(k==162?.000178:.000371)*pile)*bias+(.000116*grain+.000014*fine*sin(f.x*3673.))*low;
}
void main(){
 clipMirror();
 if(armsOnly>.5&&limbPart<.51)discard;
 int k=int(finishCode+.41);
 if(clench>.5&&(k==175||k==176))discard;
 if(k==176)k=162;
 vec3 n=normalize(worldNormal);
 vec3 p=worldPoint,v=cameraPosition-worldPoint;
 float dist=length(v);
 v/=dist;
 float metal=0.,ks=.036,rough=.636,velvet=.327;
 vec3 c=linearInk(pigment),em=vec3(0.);
 vec2 uv=vec2(bolt.x+bolt.z*.66,bolt.y+.29*bolt.z);
 vec2 fibre=mat2(.8,.6,-.6,.8)*uv;
 vec2 dt=fwidth(fibre);
 float low=1.-smoothstep(.0012,.004,max(dt.x,dt.y));
 float fine=1.-smoothstep(.00033,.001,max(dt.x,dt.y));
 float field=max(dt.x,dt.y);
 float woven=1.-smoothstep(.0021,.011,field);
 float pile=(fb(fibre*174.)-.5)*woven+(fb(uv*68.)-.5)*.55*(1.-smoothstep(.005,.022,field));
 float grain=(fb(uv*938.)-.5)*low;
 float rib=cos(uv.x*3853.)*sin(uv.y*4373.);
 float stripe=cos((uv.x+uv.y*.46)*1594.);
 if(k==161||k==167){
  c*=1.+.118*pile+low*.069*stripe+.112*grain;
  rough=.556+pile*.094;ks=.036;
  if(k==167){rough=.42;velvet=.516;}
 }else if(k==162){
  c*=.957+.12*pile+.2*grain;
  rough=.446+pile*.063;
  ks=.045;velvet=.085;
 }else if(k==163||k==170||k==171){
  metal=k==170?.945:k==171?.327:.611;
  rough=k==170?.173:k==171?.346:.343;
  ks=.057;velvet=.0;
  c*=1.+grain*.181;
 }else if(k==164||k==168||k==173){
  float mesh=sin(uv.x*1183.)*cos(uv.y*1322.);
  if(k==173)mesh=sin(uv.y*1287.);
  if(k==164)mesh=sin(fibre.x*1332.);
  c*=.936+.121*pile+low*.314*mesh+fine*.28*rib+.16*grain;
  velvet=.296;rough=.734;ks=.019;
 }else if(k==165||k==166){
  ks=.051;velvet=.0;
  rough=.266;metal=.196;
  if(k==166)em=c*(1.537+2.771*(1.-day));
 }else if(k==175){rough=.567;velvet=.047;ks=.026;}
 else if(k==169){rough=.857;velvet=.034;ks=.019;}
 else if(k==172){
  float a=texture2D(words,coord).a;
  if(a<.362)discard;
  c*=1.099;
  velvet=.0;rough=.6;
 }else if(k==174){ks=.027;rough=.52;velvet=.0;}
 // Damp nylon and leather darken around upward-facing folds. Let
 // roughness respond to water before filtering subpixel highlights.
 if(k==161||k==162||k==164||k==168||k==173){
  float exposed=(.46+.48*sat(.29+n.y))*(.91+.26*pile);
  float damp=exposed*sat(wet*.487+rain*.714);
  c*=1.-damp*(k==162?.11:.219);
  rough-=damp*(k==162?.094:.163);
  ks+=damp*.014;
 }
 vec3 fabricNormal=rippleNorm(p,n,relief(bolt,fibre,k,pile,grain,fine,low));
 float fade=1.-smoothstep(6.,16.,dist);
 n=normalize(mix(n,fabricNormal,fade*(.67+.33*woven)));
 vec3 dx=dFdx(n),dy=dFdy(n);
 float variance=dot(dx,dx)+dot(dy,dy);
 rough=sqrt(sqrt(sqr(sqr(rough))+min(.083,.137*variance)));
 float occlusion=creaseLight(bolt,n);
 float shade=shadeAt(p,n);
 float facing=sat(dot(n,v)),rim=power5(1.-facing);
 vec3 f0=mix(vec3(ks),c*.78,metal);
 float gather=1.-.17*exp(-sqr((bolt.y-1.01)/.117))-.29*exp(-sqr((bolt.y-.07)/.09));
 vec3 indoor=hemi(n)*(.66+.513*sat(.5+.5*dot(n,normalize(vec3(.61,.733,-.59)))));
 vec3 lamps=lamp(p,n,v,rough,1.);
 vec3 lit=indoor+sunDiffuse(n,shade)+headlights(p,n)+lamps;
 lit*=.98+.083*(1.-day);
 vec3 col=c*(.887+.18*(1.-metal))*lit*gather;
 col+=spec(n,v,rough,f0)*sunlight*shade;
 // Blur the environment lobe with the weave. A binary reflectivity
 // cutoff turns every crease near the threshold into flashing white dots.
 float sheen=1.-smoothstep(.277,.633,rough);
 if(sheen>.0&&k!=175){
  vec3 r=reflect(-v,n);
  vec3 env=reflectedCity(p,r,rough,reflectSky(r,rough),.871);
  float clear=mix(sheen*sheen,sheen,metal)*(k==162?.69:1.);
  env=mix(hemi(r),env,clear);
  col+=env*(f0+(1.-f0)*rim*(1.-rough))*sheen;
 }
 col+=hemi(n)*(.062+velvet*.224)*pow(1.-facing,2.63);
 col+=mix(vec3(.035,.036,.041),c,.45)*(.181+.194*(1.-day));
 float grazing=pow(1.-facing,2.41);
 col+=lamps*mix(vec3(.044),vec3(.013),rough)*(.63+grazing);
 col+=indoor*velvet*sat(n.y*.58+.41)*(.038+.135*grazing);
 col*=occlusion;
 if(k==174){
  // Bare arms and hands use a wrapped key and warm bounce like the face.
  // Keep the collar occlusion local to the join under the jaw.
  vec3 frameN=normalize(mat3(viewMatrix)*n);
  float wrap=sat((dot(frameN,normalize(vec3(-.946,.574,.497)))+.236)/1.236);
  float diff=dot(n,keyDir);
  float back=1.-smoothstep(-.921,.167,dot(keyDir,v));
  float gain=day*(1.-shade*smoothstep(-.261,.327,diff));
  vec3 card=vec3(.544,.452,.438)*(.672+.329*wrap+.231*sat(frameN.y+.18))*(.368+.528*back+.351*gold);
  vec3 indirect=hemi(n)*mix(vec3(1.),vec3(.587,.649,.761)+vec3(.969,.862,.761)*wrap,1.-.48*shade*day);
  vec3 sun=mix(sunDiffuse(n,shade),sunlight*shade*sat((diff+.47)/1.47),.57);
  vec3 flush=vec3(.162,.052,.022)*sunlight*shade*sat(-diff+.191);
  float contact=(1.-.29*smoothstep(1.416,1.557,bolt.y))*mix(.394,1.,occlusion);
  vec3 dermis=c*(indirect+sun+flush+lamps+headlights(p,n)+.064+card*gain);
  dermis+=min(spec(n,v,rough,f0)*sunlight,vec3(.174)+c*.143)*shade;
  float plane=sat(dot(frameN,normalize(vec3(.79,.33,.69)))+.21);
  col=contact*(dermis*mix(1.,.747,day)*(.825+.264*plane)+vec3(.031,.042,.056)*grazing);
 }
 col+=em;
 gl_FragColor=vec4(fog(col,-v,dist,p.y),1.);
}`
export function sportswear(d:Optics){return new T.ShaderMaterial({uniforms:{...d.u,armsOnly:value(0),clench:value(0)},vertexShader:stitch,fragmentShader:weave,side:T.DoubleSide})}
