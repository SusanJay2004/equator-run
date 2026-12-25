import * as T from 'three'
import {streetFunctions,streetVertex} from './helios'
import {Optics,value} from './optics'

const local=`
varying vec3 bolt;
`
const stitch=local+'\n#include <skinning_pars_vertex>\n'+streetVertex.replace('vec3 p=position,n=normal;',`
 bolt=position;
 vec3 transformed=position,objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec3 p=transformed,n=objectNormal;
`).replace('projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)')
const weave=local+streetFunctions+`
uniform sampler2D words;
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
 float heights=.00135*drape*(arm+waist+.279*shoulder+.95*knee+cuff);
 heights+=.00069*sin((p.z+1.32*x-.48*y)*146.+pitch*2.)*(waist+.56*shoulder);
 float bias=k==161||k==162||k==164||k==168?1.:.0;
 return (heights+.000371*pile)*bias+(.000116*grain+.000014*fine*sin(f.x*3673.))*low;
}
void main(){
 clipMirror();
 int k=int(finishCode+.41);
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
 float pile=fb(fibre*174.)+fb(uv*68.)*.55-.775;
 float grain=(fb(uv*938.)-.5)*low;
 float rib=cos(uv.x*3853.)*sin(uv.y*4373.);
 float stripe=cos((uv.x+uv.y*.46)*1594.);
 if(k==161||k==167){
  c*=1.+.118*pile+low*.069*stripe+.112*grain;
  rough=.478+pile*.133;ks=.046;
  if(k==167){rough=.356;velvet=.536;}
 }else if(k==162){
  c*=.957+.12*pile+.2*grain;
  rough=.336+pile*.134;
  ks=.051;velvet=.046;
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
 vec3 fabricNormal=rippleNorm(p,n,relief(bolt,fibre,k,pile,grain,fine,low));
 float fade=1.-smoothstep(6.,16.,dist);
 n=normalize(mix(n,fabricNormal,fade));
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
 if(rough<.648&&k!=175){
  vec3 r=reflect(-v,n);
  vec3 env=reflectedCity(p,r,rough,reflectSky(r,rough),.871);
  float sheen=1.-smoothstep(.33,.644,rough);
  col+=env*(f0+(1.-f0)*rim*(1.-rough))*(.162+.838*sheen);
 }
 col+=hemi(n)*(.062+velvet*.224)*pow(1.-facing,2.63);
 col+=mix(vec3(.035,.036,.041),c,.45)*(.181+.194*(1.-day));
 float grazing=pow(1.-facing,2.41);
 col+=lamps*mix(vec3(.044),vec3(.013),rough)*(.63+grazing);
 col+=indoor*velvet*sat(n.y*.58+.41)*(.038+.135*grazing);
 col*=occlusion;
 if(k==174)col*=.326+.461*smoothstep(1.58,1.633,bolt.y);
 col+=em;
 gl_FragColor=vec4(fog(col,-v,dist,p.y),1.);
}`
export function sportswear(d:Optics){return new T.ShaderMaterial({uniforms:d.u,vertexShader:stitch,fragmentShader:weave,side:T.DoubleSide})}
