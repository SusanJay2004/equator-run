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
  rough=.589;ks=.038;
  if(k==167){rough=.414;velvet=.536;}
 }else if(k==162){
  c*=.957+.12*pile+.2*grain;
  rough=.387+pile*.114;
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
 }else if(k==169){rough=.857;velvet=.034;ks=.019;}
 else if(k==172){
  float a=texture2D(words,coord).a;
  if(a<.362)discard;
  c*=1.099;
  velvet=.0;rough=.6;
 }else if(k==174){ks=.027;rough=.52;velvet=.0;}
 n=normalize(n+vec3(grain,-pile,grain)*.033);
 float shade=shadeAt(p,n);
 float facing=sat(dot(n,v)),rim=power5(1.-facing);
 vec3 f0=mix(vec3(ks),c*.78,metal);
 float gather=1.-.17*exp(-sqr((bolt.y-1.01)/.117))-.29*exp(-sqr((bolt.y-.07)/.09));
 vec3 lit=hemi(n)+sunDiffuse(n,shade)+headlights(p,n)+lamp(p,n,v,rough,1.);
 lit*=.98+.083*(1.-day);
 vec3 col=c*(.887+.18*(1.-metal))*lit*gather;
 col+=spec(n,v,rough,f0)*sunlight*shade;
 if(rough<.425){
  vec3 r=reflect(-v,n);
  vec3 env=reflectedCity(p,r,rough,reflectSky(r,rough),.871);
  col+=env*(f0+(1.-f0)*rim*(1.-rough));
 }
 col+=hemi(n)*(.062+velvet*.224)*pow(1.-facing,2.63);
 col+=mix(vec3(.035,.036,.041),c,.45)*(.181+.194*(1.-day));
 col+=em;
 gl_FragColor=vec4(fog(col,-v,dist,p.y),1.);
}`
export function sportswear(d:Optics){return new T.ShaderMaterial({uniforms:d.u,vertexShader:stitch,fragmentShader:weave,side:T.DoubleSide})}
