import {solarFilter} from './sunbreak'
import {tradeWinds} from './tradeWinds'
import {firmament} from './firmament'
import {cityReflection} from './probe'
import {lampLight} from './lights'
// All lighting calculations below use linear HDR scene values. Only the
// display pass maps to a monitor. The same sky is sampled by glass and water.
export const timeUniforms=`
uniform vec3 keyDir,solarHorizon,sunlight,ambient,deckLight,aerial,zenith;
uniform vec4 conditions;
uniform vec4 weather;
uniform float clockTime;
uniform sampler2D domeDay,domeDawn;
#define day weather.x
#define gold weather.y
#define wet weather.z
#define rain weather.w
#define cloud conditions.x
#define haze conditions.y
#define lightning conditions.z
#define planar conditions.w
float sat(float f){return clamp(f,0.,1.);}
float power5(float f){float a=f*f;return a*a*f;}
float sqr(float a){return a*a;}
float hash21(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float fb(vec2 p){
 vec2 k=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash21(k),hash21(k+vec2(1,0)),f.x),mix(hash21(k+vec2(0,1)),hash21(k+1.),f.x),f.y);
}
vec3 hemi(vec3 n){
 return mix(deckLight,ambient,sat(.4+n.y*.6));
}
vec3 skyApprox(vec3 v){
 float aim=sat(dot(solarHorizon,v));
 return mix(aerial,zenith,smoothstep(-.04,.76,v.y))+
  sunlight*(.09*pow(aim,4.)+.66*pow(aim,45.));
}
vec3 highSky(vec3 v,float lod){
 // Rotate the photographic HDR vault about the astronomical sun. The
 // direct disk is evaluated at the calculated height, not at the source's.
 float height=clamp(v.y,.005,.99999);
 vec2 axis=normalize(solarHorizon.xz+vec2(.0001));
 float lng=atan(dot(v.xz,axis.yx*vec2(1.,-1.)),dot(axis,v.xz))*.159154943;
 float lat=asin(height)*.31830989;
 float drift=sin(clockTime*.0027)*.006;
 vec3 noon=textureLod(domeDay,vec2(.6001+lng+drift,.5+lat),lod).rgb;
 vec3 dusk=textureLod(domeDawn,vec2(.61279+lng+drift*.74,.5+lat),lod).rgb*.75;
 float facing=pow(sat(dot(v,solarHorizon)),5.);
 float lowSun=1.-smoothstep(.085,.51,solarHorizon.y);
 float veil=sat((cloud-.25)*1.3);
 vec3 pic=mix(min(noon,vec3(3.)),min(dusk,vec3(3.2)),lowSun);
 float whites=sat((pic.r-.21)*1.38);
 vec3 seaBlue=mix(zenith*vec3(.69,.764,.929),vec3(.386,.648,1.032),sat(.928-1.71*v.y));
 vec3 clearSky=mix(seaBlue,vec3(1.18,1.26,1.34),whites*.083);
 vec3 blue=mix(clearSky,pic*vec3(.698,.849,1.081),sat(.069+cloud*.939));
 blue*=mix(vec3(.616,.834,1.069),vec3(1.017,1.025,1.),smoothstep(.12,.59,pic.r));
 vec3 burn=mix(vec3(.044,.112,.307),vec3(1.19,.401,.24),pow(1.-height,6.));
 vec3 tangerine=mix(burn,dusk*vec3(2.37,1.246,.76)*(.354+.95*facing),sat(whites*.68+.24));
 tangerine+=vec3(1.96,.64,.16)*(.041+facing)*smoothstep(.33,.71,whites);
 blue=mix(blue,tangerine,gold*.96);
 vec3 shade=vec3(.003,.007,.021)+pow(dusk,vec3(.85))*vec3(.017,.029,.074);
 shade+=vec3(.108,.023,.074)*pow(1.-height,6.);
 vec3 sky=mix(shade,blue,day);
 float grey=dot(pic,vec3(.33,.5,.17));
 vec3 storm=mix(vec3(.013,.025,.058),vec3(.58,.716,.859),day)*(.34+.44*grey+.51*(1.-height))*(1.-rain*.5);
 sky=mix(sky,storm,sat(veil*(.5+.5*rain)+rain*.33));
 float sun=sat(dot(solarHorizon,v));
 float through=(1.-.94*rain)*(1.-.57*veil)*smoothstep(-.045,.026,solarHorizon.y);
 sky+=mix(vec3(1.12,.944,.72),vec3(2.23,.61,.168),gold)*through*
  (.36*pow(sun,16.)+1.9*pow(sun,380.)+4.6*pow(sun,3000.)+13.*smoothstep(.99992,.999981,sun));
 return mix(aerial,sky,smoothstep(-.049,.063,v.y))+lightning*vec3(.249,.334,.563);
}
vec3 fog(vec3 lit,vec3 dir,float dist,float high){
 float h=sat((high+cameraPosition.y)*.00118);
 float d=dist*(.000242+rain*.00109+haze*.000358)*(1.-.53*h);
 float axial=pow(sat(dot(dir,solarHorizon)),6.);
 vec3 glow=sunlight*axial*(.119+.148*gold);
 vec3 veil=mix(aerial,zenith,sat(dir.y*.824))+glow+lightning*vec3(.135,.197,.341);
 return mix(lit,veil,1.-exp(-d*(.61+.38*sat(dist*.004))));
}`

export const celestial=`
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`
export const atmosphere=timeUniforms+firmament+tradeWinds+`
varying vec3 ray;
void main(){
 vec3 v=normalize(ray);
 vec3 sky=highSky(v,0.);
 float clouds=sat(cloud*.417+rain*.619);
 sky+=nightField(v,clouds);
 sky=moonLight(v,sky,1.-clouds);
 vec4 volume=cumulus(v);
 sky=sky*(1.-volume.a)+volume.rgb;
 sky=bow(v,sky)+discharge(v);
 gl_FragColor=vec4(sky,1.);
}`
export const streetVertex=`
attribute vec3 tint;
attribute float surface;
varying vec3 worldPoint,worldNormal,pigment;
varying vec2 coord;
varying float finishCode;
uniform float clockTime;
void main(){
 vec3 p=position,n=normal;
 pigment=tint;
 #ifdef USE_INSTANCING
 p=(instanceMatrix*vec4(p,1.)).xyz;
 n=mat3(instanceMatrix)*n;
 #ifdef USE_INSTANCING_COLOR
 pigment*=instanceColor;
 #endif
 #endif
 vec4 w=modelMatrix*vec4(p,1.);
 #ifdef SWAY
 if(surface>22.5&&surface<23.5||surface>38.5&&surface<39.5) w.xz+=vec2(.1,.044)*sin(clockTime*1.93+dot(w.xyz,vec3(.4,.37,.17)))*smoothstep(.1,6.,w.y);
 #endif
 worldPoint=w.xyz;worldNormal=normalize(mat3(modelMatrix)*n);
 coord=uv;finishCode=surface;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
 #ifdef COVERAGE_ONLY
 // Lamp discs, foliage close to the lens and cutout lettering discard
 // individual fragments. The regular colour pass owns their depth.
 int tag=int(surface+.5);
 // Road markings 30-35 contain holes (zebra stripes, arrows and box
 // junctions). Their rectangle must not erase the asphalt below it.
 if(tag==25||tag==26||tag>=30&&tag<=35||tag==60||tag==134||tag==140||tag==176)gl_Position=vec4(2.,2.,2.,1.);
 #endif
}`
export const sunlightFunctions=timeUniforms+lampLight+cityReflection+solarFilter+`
uniform highp sampler2DShadow nearDepth,farDepth;
uniform sampler2D streetMirror;
uniform highp sampler2D mirrorDepth;
uniform vec4 mirrorDrift;
uniform vec4 shadows;
uniform mat4 nearSun,farSun,mirrorClip;
uniform vec4 mirrorState;
uniform vec3 headPos,headDir;
uniform float headOn;
// Four hardware comparisons each filter four depth tests. Offsets are
// defined in light texels so the kernel remains stable while driving.
float penumbra(highp sampler2DShadow tex,vec3 p,float dx,float width){
 vec3 x=vec3(.953,.564,0.)*dx*width;
 vec3 y=vec3(-.564,.953,0.)*dx*width;
 return (texture(tex,p+x)+texture(tex,p-x)+texture(tex,p+y)+texture(tex,p-y))*.25;
}
float shadeAt(vec3 w,vec3 n){
 float sunVis=sunbreak(w);
 if(shadows.x<.5||planar>.5)return sunVis;
 float q=1.-abs(dot(n,keyDir));
 vec3 pp=(nearSun*vec4(w+n*(.046+.12*q),1.)).xyz*.5+.5;
 vec3 ww=max(abs(pp-.5)*2.,vec3(.0));
 float edge=smoothstep(.855,.998,max(ww.x,max(ww.y,ww.z)));
 float vis=1.;
 if(edge<1.){
  pp.z-=.000055+.000178*q;
  vis=penumbra(nearDepth,pp,shadows.z,.66);
 }
 if(edge>.0&&shadows.y>.5){
  vec3 d=(farSun*vec4(w+n*(.23+.61*q),1.)).xyz*.5+.5;
  d.z-=.000156+.000357*q;
  if(all(lessThan(abs(d-.5),vec3(.495)))){
   float a=penumbra(farDepth,d,shadows.w,.802);
   vis=mix(vis,mix(a,1.,smoothstep(.857,.991,max(abs(d.x-.5),abs(d.y-.5))*2.)),edge);
  }else vis=mix(vis,1.,edge);
 }else if(shadows.y<.5)vis=mix(vis,1.,edge);
 return vis*sunVis;
}
vec3 reflection(vec3 w,vec2 ripple,float rough,vec3 fallback){
 if(planar>.5||mirrorState.x<.5)return fallback;
 vec4 q=mirrorClip*vec4(w.x,mirrorState.y,w.z,1.);
 if(q.w<=0.)return fallback;
 vec2 st=q.xy/max(.01,q.w)*.5+.5;
 // Express the mirrored eye, the water point and its infinite extension
 // in the last mirror camera. For a finite reflector at view depth z,
 // its old UV is the lerp of infinity and the water point at q.w / z.
 if(mirrorDrift.w>.5&&q.w-mirrorDrift.z>.11){
  vec2 farUV=(q.xy-mirrorDrift.xy)/(q.w-mirrorDrift.z)*.5+.5;
  vec2 ray=farUV-st;
  float z=textureLod(mirrorDepth,st,0.).r;
  float d=sat(q.w*mix(mirrorState.z,mirrorState.w,z));
  vec2 probe=farUV-d*ray;
  float r=textureLod(mirrorDepth,probe,0.).r;
  float nearer=sat(q.w*mix(mirrorState.z,mirrorState.w,r));
  // A disoccluded bumper may not be part of the wall behind it. Only
  // apply a second depth refinement if it agrees with the first hit.
  st=probe+(d-nearer)*(1.-smoothstep(.06,.43,abs(d-nearer)))*ray;
 }
 vec2 k=abs(st-.5);
 float edge=1.-smoothstep(.44,.5,max(k.x,k.y));
 if(edge<.001)return fallback;
 vec3 v=textureLod(streetMirror,clamp(st+ripple,vec2(.001),vec2(.999)),rough*3.41).rgb;
 return mix(fallback,v,edge);
}
vec3 spec(vec3 n,vec3 v,float rough,vec3 f0){
 vec3 h=normalize(v+keyDir);
 float nh=sat(dot(n,h)),vh=sat(dot(v,h)),nv=sat(dot(n,v)),nl=sat(dot(n,keyDir));
 float a=max(.026,rough*rough);
 float d=sqr(a)/max(.00005,3.14159265*sqr(nh*nh*(a*a-1.)+1.));
 vec3 f=f0+(1.-f0)*power5(1.-vh);
 float g=.5/max(.01,nl*mix(nv,1.,a)+nv*mix(nl,1.,a));
 return min(vec3(5.),f*d*g*nl);
}
vec3 headlights(vec3 w,vec3 n){
 if(headOn<.001||planar>.5)return vec3(0.);
 vec3 delta=w-headPos;
 float ahead=dot(delta,headDir);
 float f=smoothstep(.0,1.45,ahead)*(1.-smoothstep(12.,44.,ahead));
 float angle=(length(delta-headDir*ahead)-.73)/max(.1,ahead);
 return headOn*f*(1.-smoothstep(.05,.39,angle))*vec3(.765,.976,1.22)*(.176+.62*sat(dot(-headDir,n))+.66/(1.+ahead*.08));
}
vec3 reflectSky(vec3 v,float r){
 vec3 sky=skyApprox(v);
 float y=smoothstep(-.15,.11,v.y);
 sky=mix(deckLight*.61,sky,y);
 return sky;
}
`

export const streetFunctions=sunlightFunctions+`
varying vec3 worldPoint,worldNormal,pigment;
varying vec2 coord;
varying float finishCode;
vec3 normalMap(vec3 n,vec3 bump,vec2 uv,float amt){
 vec3 up=dFdx(worldPoint),side=dFdy(worldPoint);
 vec2 a=dFdx(uv),b=dFdy(uv);
 vec3 pu=cross(side,n),pv=cross(n,up);
 vec3 tangent=pu*a.x+pv*b.x,bitangent=pu*a.y+pv*b.y;
 float inv=inversesqrt(max(.000000000001,max(dot(tangent,tangent),dot(bitangent,bitangent))));
 return normalize(n+(tangent*bump.x+bitangent*bump.y)*inv*amt);
}
vec3 linearInk(vec3 ink){return ink*ink*mix(vec3(.69),vec3(1.),ink);}
vec3 sunDiffuse(vec3 n,float l){
 return sunlight*(sat(dot(n,keyDir))*.944+.029)*l;
}
void clipMirror(){
 if(planar>.5&&worldPoint.y<mirrorState.y-.11)discard;
}`
