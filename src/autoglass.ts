import * as T from 'three'
import {abs,max,min,sin} from './math'
import {skyCommon} from './shaders'
import {watchLights} from './watchLights'
import {color} from './geometry'
import {decodeFinish,pinstripe} from './finish'
import type {Display,Lighting} from './render'
import type {Driver} from './vehicles'

// Local surface numbers on the detailed car. They never enter the city atlas.
export const auto={glass:80,satin:81,projector:82,reflector:83,indicator:84,carbon:85,led:86,trim:87,badge:88,perforated:89,deep:90,plate:91}
const vertex=`
attribute float surface;
attribute vec3 tint;
uniform mat4 uShadowVP;
uniform vec4 uDents;
uniform vec3 uPanel;
varying vec3 localPos,wPt,wNorm,pigment,shadePos;
varying vec2 coords;
varying float materialCode,bend;
void main(){
 vec3 q=position;
 localPos=q;coords=uv;materialCode=surface;pigment=tint;
 float side=smoothstep(-.61,.61,q.x);
 float nose=smoothstep(-.95,.95,-q.z);
 bend=mix(mix(uDents.z,uDents.w,side),mix(uDents.x,uDents.y,side),nose);
 float edge=smoothstep(.52,.96,abs(q.x));
 float end=smoothstep(.64,1.,abs(q.z)/uPanel.x);
 float low=1.-smoothstep(.76,1.41,q.y);
 float weight=max(edge,end)*low*bend;
 float crease=cos(q.y*15.+q.x*3.+q.z*4.);
 q.x-=sign(q.x)*edge*weight*(.073+.028*crease);
 q.z-=sign(q.z)*end*weight*(.287+.034*crease);
 q.y+=end*weight*(q.y-.52)*.22+weight*crease*.036;
 vec3 n=normal;
 n.y+=weight*(.276*sin(q.y*19.+q.z*13.)+.137*sin(19.*q.x));
 vec4 w=modelMatrix*vec4(q,1.);
 wPt=w.xyz;wNorm=mat3(modelMatrix)*n;
 shadePos=(uShadowVP*w).xyz*.5+.5;
 gl_Position=projectionMatrix*viewMatrix*w;
}`

const fragment=skyCommon+watchLights+`
uniform sampler2D uShadowTex,uStreet,uSigns;
uniform samplerCube uLocalSky;
uniform vec3 uPaint,uStripe,uPanel,uCar;
uniform vec4 uFinish;
uniform float uExposure,uShadows,uBoost,uBrake,uAlert,uBlink,uShowroom;
varying vec3 localPos,wPt,wNorm,pigment,shadePos;
varying vec2 coords;
varying float materialCode,bend;
float band(float a,float b){
 float w=max(.00045,.57*fwidth(a));
 return 1.-smoothstep(b-w,b+w,abs(a));
}
float surfaceShadow(){
 if(uShadows<.5||abs(shadePos.x-.5)>.485||abs(shadePos.y-.5)>.485)return 1.;
 return .27+.73*step(shadePos.z-.00092,texture2D(uShadowTex,shadePos.xy).r);
}
vec3 reflectCity(vec3 dir,float satin){
 vec3 picture=textureCube(uLocalSky,dir).rgb;
 vec3 base=mix(vec3(.069,.08,.112)*(.64+.43*uDay),cloudView(dir),smoothstep(-.19,.17,dir.y));
 float a=smoothstep(-.138,-.01,dir.y)-smoothstep(.15,.53,dir.y);
 float tower=hash(floor(dir.xz*vec2(11.,13.)));
 base=mix(base,vec3(.061,.13,.17)+.21*tower,a*(.95-.34*uDay));
 if(satin>.01){
  vec3 stepR=vec3(.065,.043,.034)*satin;
  picture=picture*.38+.155*(textureCube(uLocalSky,dir+stepR).rgb+textureCube(uLocalSky,dir-stepR).rgb+
    textureCube(uLocalSky,dir-stepR.yzx).rgb+textureCube(uLocalSky,dir+stepR.yzx).rgb);
 }
 vec3 result=mix(base,picture*(1.23+.54*(1.-uDay)),uExposure);
 result+=uShowroom*.65*vec3(.66,.89,.99)*band(abs(dir.x+.25*dir.z)-.58,.042)*smoothstep(.21,.32,dir.y);
 result+=vec3(.54,.68,.85)*band(dir.y-.035,.013)*(1.-satin)*.071;
 if(uAlert>.01)result+=responseLight(wPt,dir,uTime,uDay)*.53;
 return result;
}
vec3 graphics(vec3 p){
 int kind=int(uFinish.y+.5);
 vec3 c=uPaint;
 if(kind==0)return c;
 vec2 plane=p.zy;
 float x=abs(p.x),y=p.y,z=p.z;
 float alpha=0.,shade=0.;
 float lower=smoothstep(.66,.96,x)*(1.-smoothstep(.86,1.12,y));
 if(kind==1){
  float r=x+.028*z;
  alpha=max(band(r-.236,.132),band(r-.404,.009));
  shade=band(r-.425,.011)+band(r-.064,.008);
 }else if(kind==2){
  float u=sin(1.53*z+.52)*.156;
  float h=y-.592-u;
  alpha=(band(h,.079)+band(h-.122,.014))*lower;
  shade=band(h+.156,.034)*lower;
  alpha+=band(x-.556-.078*sin(2.*z),.033)*(1.-lower);
 }else if(kind==3){
  float dx=z-y*.671;
  float bolt=band(dx+.08,.31)+band(dx-.358,.056);
  shade=band(dx+.597,.117)+band(dx-.473,.013);
  alpha=bolt;
 }else if(kind==4){
  float m=x-.558+z*.123;
  alpha=band(m,.06)+band(m+.109,.014);
  float slash=abs(y-.903+z*.11);
  alpha+=lower*band(slash-.098,.03);
  shade=lower*band(slash-.048,.016);
 }else if(kind==5){
  vec2 grid=vec2(z*4.4,(y+x*.97)*5.8);
  alpha=step(.5,mod(floor(grid.x)+floor(grid.y),2.))*smoothstep(-.82,.36,z);
  shade=band(z+.67,.032);
 }else if(kind==6){
  vec2 q=vec2(z+.18,(lower>.36?y-.673:x-.357)*1.06);
  float size=.302+.118*cos(atan(q.y,q.x)*5.+.235);
  alpha=smoothstep(size+.008,size-.008,length(q));
  shade=band(length(q)-size-.044,.011);
  alpha+=band(length(q)-.052,.043);
  shade+=band(length(q)-.094,.021);
  alpha+=lower*band(y-.356,.04);
 }else{
  float delta=z+.17*sin((x+y)*5.3)+.092*cos((x-y)*6.12);
  float streams=abs(fract(delta*4.26)-.5);
  alpha=band(streams,.065);
  shade=band(streams-.11,.025);
 }
 float l=dot(c,vec3(.299,.587,.114));
 c=mix(c,mix(vec3(.048,.074,.091),vec3(.95,.92,.84),1.-smoothstep(.28,.46,l)),saturate(shade));
 return mix(c,uStripe,saturate(alpha));
}
void main(){
 int id=int(materialCode+.5);
 vec3 p=localPos,n=wNorm*inversesqrt(max(1.e-7,dot(wNorm,wNorm))),eye=cameraPosition-wPt,v=normalize(eye);
 if(dot(n,v)<0.)n=-n;
 float close=1.-smoothstep(7.,18.,length(eye));
 float edge=smoothstep(.586,1.,abs(p.x));
 float tail=smoothstep(.54,.998,abs(p.z)/uPanel.x);
 float wear=max(edge,tail)*bend;
 float metalMask=float(id==9||id==10||id==80||id==81||id==87);
 vec2 atlas=vec2(p.z*.93+p.x*.42,p.y*.937+p.x*.607);
 float grain=texture2D(uNoise,atlas*1.08).b;
 float flake=hash(floor(atlas*448.));
 float wet=(1.-uShowroom)*metalMask*close*saturate(uRain*1.9+uWet*.28-.12);
 float drop=0.;
 if(wet>.01){
  vec2 q=atlas*69.;
  vec2 cell=floor(q),seed=vec2(hash(cell),hash(cell.yx+27.));
  vec2 disp=fract(q)-.5+(seed-.5)*.51;
  drop=smoothstep(.179,.052,length(disp))*step(.54,seed.x)*wet;
  n=normalize(n+drop*vec3(disp.x,.24,disp.y)*.91);
 }
 vec3 r=reflect(-v,n);
 float nv=saturate(dot(n,v)),rim=pow(1.-nv,4.),up=n.y*.5+.5;
 float sun=dot(n,uSun),night=1.-uDay;
 float sh=surfaceShadow(),shine=max(dot(r,uSun),0.);
 float satin=0.;
 if(id==9&&uFinish.x>.5&&uFinish.x<1.5)satin=.94;
 if(id==81)satin=.74;
 vec3 sky=reflectCity(r,satin);
 vec3 ambient=mix(vec3(.256,.312,.458),vec3(.72,.805,.89),uDay)*(.54+.51*up);
 ambient+=vec3(.189,.109,.112)*uDusk;
 vec3 street=texture2D(uStreet,(wPt.xz+1152.)/vec2(3744.,3456.)).rgb*(.11+night)*smoothstep(16.,2.,wPt.y);
 vec3 lit=ambient+uLight*sh*max(sun,0.)*(.77*uDay+.36*uDusk)*(1.-.67*uRain)+street;
 lit+=uFlash*.62;
  if(abs(wPt.x-300.)<71.2&&abs(wPt.z-567.5)<61.238&&wPt.y<24.){
   float deck=1.-smoothstep(20.11,20.66,wPt.y);
   float accent=.5+.5*sin(wPt.z*.12+wPt.x*.158);
   vec3 teal=vec3(.106,.956,.896),sunset=vec3(1.,.342,.166);
   vec3 local=mix(teal,sunset,accent);
   if(deck<.3)local=mix(vec3(.986,.13,.467),vec3(.098,.817,1.),.5+.5*sin(uTime*1.762+wPt.z*.21));
   float indoor=smoothstep(.33,2.69,min(71.32-abs(wPt.x-300.),61.28-abs(wPt.z-567.5)));
   lit=mix(lit,vec3(.29,.326,.384)+vec3(.671,.76,.85)*up*up,indoor*deck*.941);
   lit+=local*(.151+.301*rim)*(.687+night*.339);
   vec2 bars=mod(wPt.xz+r.xz*4.75/max(.117,r.y)+vec2(3.213,4.28),vec2(7.642,8.694))-vec2(3.821,4.347);
   vec2 cone=max(abs(bars)-vec2(1.496,.097),vec2(0.));
   sky+=.112*local+step(.032,r.y)*deck*vec3(.786,.861,1.)/(1.+67.*dot(cone,cone));
  }
 if(uShowroom>.5&&wPt.z< -1490.){
  vec3 warm=vec3(.712,.236,.073)*max(0.,dot(n,vec3(-.857,.153,.491)));
  vec3 cold=vec3(.122,.419,.513)*max(0.,dot(n,vec3(.892,.322,-.324)));
  lit=vec3(.49,.532,.6)*(.66+up*.51)+vec3(.61,.636,.64)*up*up+warm+cold;
 }
 float occlusion=.52+.48*smoothstep(.13,.79,p.y);
 vec3 c=pigment,outputColor=c*lit;
 float alpha=1.;
 if(id==9){
  bool mainPaint=c.r<.012&&c.g>.99&&c.b>.99;
  if(mainPaint)c=graphics(p);
  int coat=int(uFinish.x+.5);
  if(coat==2&&mainPaint){
   vec3 shift=.518+.474*cos(vec3(.6,3.6,5.645)+6.28*nv+2.16*c+1.07*n.z);
   c=mix(c,shift,.84-.38*nv);
  }
  float metallic=coat==3?.65:coat==2?.31:.13;
  vec3 base=c*(lit*.78+.26)*occlusion;
  float face=.57+.43*nv;
  base*=1.-.22*metallic;
  vec3 bounce=sky*mix(vec3(1.),c,metallic*.62);
  float edgeLight=pow(max(0.,1.-abs(n.y-.387)),15.)*.148+pow(max(0.,1.-abs(n.y-.753)),28.)*.14;
  float factor=(.171+.16*metallic+.574*rim+.047*uWet)*(1.-.68*satin);
  outputColor=mix(base*face,bounce,min(.92,factor))+base*.107;
  outputColor+=sh*pow(shine,405.-satin*352.)*uLight*(2.5-satin*2.)*(1.-.68*uRain);
  outputColor+=vec3(1.,.803,.699)*edgeLight*(.48+.68*uDusk)*(.57+.43*rim);
  outputColor+=satin*.11*c*grain;
  outputColor+=c*vec3(1.,1.,1.14)*(flake-.42)*metallic*close*(.09+.13*shine);
  if(uFinish.w>.5)outputColor+=uStripe*max(0.,.37-p.y)*.91;
 }else if(id==10||id==81||id==87){
  outputColor=c*(lit*.216+.038)+sky*(id==87?.215:.77)+sh*pow(shine,115.)*.93;
 }else if(id==11){
  outputColor=mix(vec3(.021,.037,.063),sky*vec3(.79,.91,1.04),.361+rim*.48);
 }else if(id==80){
  float lower=smoothstep(.31,.925,1.-coords.y);
  float seal=max(band(1.-coords.y,.043),band(coords.y,.093));
  float coating=clamp(.266+.516*rim+.152*lower+.38*seal,0.,.922);
  outputColor=mix(vec3(.037,.09,.126),sky*vec3(.822,.954,1.02),coating)+pow(shine,357.)*sh*.813;
  if(p.z>.53&&abs(p.x)<.67)outputColor+=vec3(.44,.22,.118)*band(fract(coords.y*11.)-.5,.013)*.36;
  alpha=clamp(.53+.323*rim+.48*seal+.101*lower,.45,1.);
  if(wear>.57){
   vec2 uv=atlas-vec2(-.148,1.);
   float crack=band(sin(atan(uv.y,uv.x)*6.5+grain*1.9),.047)*smoothstep(.91,.09,length(uv));
   outputColor+=crack*.43;
  }
 }else if(id==85){
  vec2 weave=floor(atlas*151.);
  outputColor=c*(.31+.21*mod(weave.x+weave.y,2.))*lit+sky*(.061+.171*rim);
 }else if(id==12||id==89||id==90){
  float weave=id==89?smoothstep(.21,.34,length(fract(coords*76.)-.5)):1.;
  outputColor=c*lit*(id==90?.34:.66)*(.16+.84*weave)+.025*rim;
 }else if(id==16||id==82||id==83||id==86||id==27||id==15||id==84||id==33){
  float power=id==82?3.41+2.*night:id==83?.45+.37*night:id==27?1.26+uBrake*3.41:
    id==84?.27+2.31*uBlink:id==86?.81+uBrake*2.69:id==33?.91:1.24+1.57*night;
  if(wear>.56)power*=wear>.81?.078:.68+.32*step(.2,sin(uTime*27.+p.x*3.));
  outputColor=c*power+rim*.135;
 }else if(id==30||id==20||id==91){
  outputColor=texture2D(uSigns,coords).rgb*(.92+.29*uBrake);
 }else if(id==88){
  outputColor=(.32+lit*.39)*c+sky*.47+rim*.28;
 }
 if(wear>.12&&id!=80){
  float scrape=texture2D(uNoise,vec2(atlas.x*.183,atlas.y*6.84+sin(atlas.x*1.9)*.21)).r;
  float low=1.-smoothstep(.71,.99,p.y);
  float scuff=smoothstep(.54,.81,grain*.42+scrape*.56+wear*.38-.161);
  outputColor=mix(outputColor,vec3(.32,.337,.358)*lit+sky*.19,low*scuff*min(.91,wear*1.57));
  outputColor*=1.-.21*wear;
 }
 if(id==80){
  float inside=1.-smoothstep(.6,1.,length(cameraPosition.xz-uCar.xz));
  inside*=smoothstep(.65,.89,cameraPosition.y-uCar.y)*(1.-smoothstep(1.44,1.78,cameraPosition.y-uCar.y));
  alpha=mix(clamp(alpha+.063,0.,1.),.094+rim*.234,inside);
 }
 if(uAlert>.01)outputColor+=(.26+.38*outputColor+.31*rim)*responseLight(wPt,n,uTime,uDay);
 gl_FragColor=vec4(clamp(outputColor+drop*vec3(.148,.18,.214),0.,16.),alpha);
}`

// A rolling cubemap avoids redrawing all six faces in a single frame. Swap
// only complete maps so that fast turns don't expose half of a new capture.
const faceDir=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
const makeCube=()=>new T.WebGLCubeRenderTarget(160,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
export class Enamel{
 readonly paint:T.ShaderMaterial
 readonly glass:T.ShaderMaterial
 private active=makeCube()
 private next=makeCube()
 private lens=new T.PerspectiveCamera(90,1,1.09,640)
 private anchor=new T.Vector3(5000,0,0)
 private refHour=-1
 private cursor=0
 private tick=0
 private needsCapture=true
 private exposure=0
 private u:any
 constructor(public d:Display){
  const u=this.u={...d.uniforms,uLocalSky:{value:this.active.texture},
   uStripe:{value:new T.Vector3()},uFinish:{value:new T.Vector4()},uDents:{value:new T.Vector4()},
   uPanel:{value:new T.Vector3()},uExposure:{value:0},uShowroom:{value:0},uBlink:{value:0}}
  const opts={vertexShader:vertex,fragmentShader:fragment,uniforms:u,side:T.DoubleSide}
  this.paint=new T.ShaderMaterial(opts)
  this.glass=new T.ShaderMaterial({...opts,transparent:true,depthWrite:false,forceSinglePass:true})
 }
 showroom=false
 other(){
  // Reuse city lights, the local reflection and the shader program. Only
  // exterior options vary from one nearby car to another.
  const u={...this.u,uPaint:{value:new T.Vector3()},uStripe:{value:new T.Vector3()},uFinish:{value:new T.Vector4()},
   uDents:{value:new T.Vector4()},uPanel:{value:new T.Vector3()},uExposure:{value:.361},uShowroom:{value:0},
   uBrake:{value:0},uBlink:{value:0}}
  const options={uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment}
  return {u,body:new T.ShaderMaterial(options),glass:new T.ShaderMaterial({...options,transparent:true,depthWrite:false,forceSinglePass:true})}
 }
 update(p:Driver,state:Lighting){
  if(p.mode!=='car'||p.bus||p.bike||p.sidecar||this.d.inCar)return
  const d=this.d,u=this.u,f=decodeFinish(p.finish)
  const time=state.time
  u.uStripe.value.set(...color(pinstripe[f.accent]))
  u.uFinish.value.set(f.coat,f.decal,f.rim,f.neon?1:0)
  u.uDents.value.set(...p.dents)
  u.uPanel.value.set(p.model===1||p.model===7?2.54:p.model===2?1.99:2.306,p.model,p.steering)
  u.uShowroom.value=+this.showroom
  u.uBlink.value=abs(p.steering)>.48&&p.kmh<58&&sin(time*7.63)>.04?1:0
  const dist=d.camera.position.distanceToSquared(u.uCar.value)
  const allow=d.quality>0&&dist<32*32
  const delta=this.anchor.distanceToSquared(u.uCar.value)
  const hourShift=abs(state.hour-this.refHour)
  if(delta>54*54||hourShift>.97){
   this.exposure=0;this.needsCapture=true;this.cursor=0
   this.anchor.copy(u.uCar.value);this.refHour=state.hour
  }
  if(allow){
   this.tick++
   if(delta>5.2||hourShift>.067||this.tick%93===0)this.needsCapture=true
   if(this.needsCapture&&(this.cursor||!this.exposure||this.tick%(d.quality===2?3:7)===0)){
    // The lower quality tier spreads a rolling bake over more frames.
    if(!this.exposure||this.tick%(d.quality===2?2:3)===0)this.face(p,state)
   }
   if(this.exposure>0)this.exposure=min(1,this.exposure+.174)
  }
  u.uExposure.value=allow?this.exposure:0
 }
 private face(p:Driver,state:Lighting){
  const i=this.cursor,c=this.lens,d=this.d,u=this.u,dir=faceDir[i]
  const clip=this.showroom&&p.z< -1490?39:640
  if(c.far!==clip){c.far=clip;c.updateProjectionMatrix()}
  if(i===0){this.anchor.copy(u.uCar.value);this.refHour=state.hour}
  c.layers.set(0);c.layers.enable(4);c.layers.enable(1)
  if(this.showroom)c.layers.enable(5)
  c.position.copy(this.anchor);c.position.y+=1.16
  c.up.set(0,i===2||i===3?0:-1,i===2?1:i===3?-1:0)
  c.lookAt(c.position.x+dir[0],c.position.y+dir[1],c.position.z+dir[2]);c.updateMatrixWorld()
  const mirror=u.uMirrorOn.value
  u.uMirrorOn.value=0
  d.renderer.setRenderTarget(this.next,i)
  d.renderer.render(d.scene,c)
  u.uMirrorOn.value=mirror
  this.cursor++
  if(this.cursor<6)return
  this.cursor=0;this.needsCapture=false
  const old=this.active;this.active=this.next;this.next=old
  u.uLocalSky.value=this.active.texture
  this.exposure=max(.088,this.exposure)
 }
}
