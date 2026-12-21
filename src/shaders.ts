import {swellVertex} from './swell'
import {watchLights} from './watchLights'
export const skyCommon=`
uniform float uTime,uDay,uDusk,uRain,uWet,uFlash;
uniform vec3 uSun,uHorizon,uZenith,uLight;
uniform sampler2D uNoise,uClouds;
float saturate(float v){return clamp(v,0.,1.);}
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec3 skyColor(vec3 v){
 float f=pow(saturate(v.y),.51), sun=max(0.,dot(v,uSun));
 vec3 sky=mix(uHorizon,uZenith,saturate(f*1.35));
 sky+=uLight*(.05+.22*uDusk)*pow(sun,6.)*(1.-uRain*.84);
 sky+=uLight*(.13+.33*uDusk)*pow(sun,48.)*(1.-uRain*.7);
 return sky;
}
vec3 cloudView(vec3 v){
 // A single sunward panorama and a higher, wind-sheared lee sky.
 // The rear coordinates are periodic at +/- pi. The two cloud banks meet
 // by density, without a reflected border in either horizon.
 vec2 az=v.xz/max(.0001,length(v.xz));
 vec2 dir=normalize(uSun.xz);
 float side=az.x*dir.y-az.y*dir.x,front=dot(az,dir);
 float angle=atan(side,front+.00001);
 float wind=sin(uTime*.007);
 float h=max(0.,v.y);
 vec2 uv=vec2(.5-angle*.384+.019*wind,h*1.52+.023);
 float lee=atan(-side,-front+.00001);
 vec2 leeward=vec2(.5-lee*.205+wind*.022,h*1.161+.105-.086*front);
 leeward+=vec2(.035*h*side,.032*side+.074*h*front);
 float cloudMix=smoothstep(.802,1.236,abs(angle)+.106*h+.024*side);
 vec3 pic=texture2D(uClouds,clamp(uv,.001,.999)).rgb;
 vec3 upper=texture2D(uClouds,clamp(leeward,.001,.999)).rgb;
 cloudMix=smoothstep(.028,.965,cloudMix+(.333*(upper.r-pic.r))*(1.-abs(2.*cloudMix-1.)));
 pic=mix(pic,upper*vec3(.934,.946,1.028),cloudMix);
 float grey=dot(pic,vec3(.299,.587,.114));
 vec3 day=mix(skyColor(v)*vec3(.91,1.,1.05),vec3(.95,.97,1.),smoothstep(.18,.84,grey)*.89);
 vec3 night=vec3(.034,.069,.15)+vec3(.125,.17,.267)*grey*grey;
 vec3 base=mix(night,day,uDay);
 pic=mix(pic,vec3(grey*.59,grey*.73,grey*.92),smoothstep(1.05,2.37,abs(angle))*.74);
 vec3 c=mix(base,pic,uDusk);
 return mix(c,skyColor(v),smoothstep(.51,.74,h));
}
`
export const skyVertex=`
varying vec3 vDir;
void main(){
 vDir=position;
 vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 gl_Position=p.xyww;
}
`
export const skyFragment=skyCommon+`
uniform vec3 uSolar,uMoon;
varying vec3 vDir;
void main(){
 vec3 v=normalize(vDir);
 vec3 sky=cloudView(v);
 float s=dot(v,uSolar),m=dot(v,uMoon);
 float rain=1.-uRain*.94;
 vec2 p=v.xz/(max(v.y,0.)+.11);
 float stars=hash(floor(v.xy*550.+v.z*273.));
 float spark=smoothstep(.9978,1.,stars)*(.4+.4*sin(stars*12345.+uTime*1.3));
 sky+=spark*(1.-uDay)*smoothstep(.02,.46,v.y)*rain;
 float moon=smoothstep(.036,.187,uMoon.y)*(1.-uDay);
 sky+=vec3(.71,.83,1.)*(.086*pow(max(0.,m),134.)+1.35*smoothstep(.999765,.99983,m))*moon*rain;
 sky+=vec3(1.6,1.45,1.14)*rain*smoothstep(-.034,.05,uSolar.y)*(pow(max(0.,s),460.)*.21+smoothstep(.99977,.99984,s)*1.25);
 vec2 tc=p*vec2(.116,.183)+vec2(.05,uTime*.00086);
 vec3 n=texture2D(uNoise,tc).rgb;
 float clouds=n.g*.71+.245*texture2D(uNoise,tc*2.44+vec2(.4,uTime*.0011)).g+.045*n.b;
 float cover=smoothstep(.43-.24*uRain,.69-.16*uRain,clouds)*smoothstep(.008,.095,v.y);
 vec3 c=mix(vec3(.07,.113,.18),vec3(.96,.96,.98),uDay);
 c=mix(c,vec3(.39,.33,.49)+vec3(.61,.34,.14)*max(0.,s)*max(0.,s),uDusk*.98);
 c=mix(c,mix(vec3(.11,.15,.23),vec3(.43,.5,.58),uDay),uRain);
 c*=.55+.53*smoothstep(.74,.38,clouds);
 c+=uLight*smoothstep(.63,.435,clouds)*pow(max(0.,s),9.)*.75*rain;
 sky=mix(sky,c,cover*(.066+.78*uRain));
 sky=mix(uHorizon*.96,sky,smoothstep(-.04,.035,v.y));
 sky+=uFlash*vec3(.75,.78,.97);
 gl_FragColor=vec4(sky,1.);
}`
export const cityVertex=`
#ifndef ER_PROP
${swellVertex}
#endif
attribute vec3 tint;
attribute float surface;
varying vec3 vWorld,vNormal,vTint;
varying float vSurf;
varying vec2 vTex;
uniform mat4 uShadowVP;
uniform float uTime;
varying vec3 vShadow;
void main(){
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 vTint=tint;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 n=mat3(instanceMatrix)*n;
 #ifdef USE_INSTANCING_COLOR
 vTint*=instanceColor;
 #endif
 #endif
 vec4 world=modelMatrix*p;
 if(abs(surface-97.)<.49){
  float k=uv.x;
  float phase=world.x*.72+world.z*.513+uTime*4.136;
  world.z+=k*(.223*sin(phase-7.*k)+.113*sin(phase*1.69-13.*k+uv.y));
  world.y+=k*.143*sin(phase*.914-k*7.1);
 }else if(abs(surface-98.)<.49)world.y+=.119*sin(world.x*.883+world.z*.49+uTime*1.997);
 #ifndef ER_PROP
 if(abs(surface-99.)<.49)seaState(world.xz,uv,world.y,n,vTint);
 #endif
 vWorld=world.xyz;
 vNormal=mat3(modelMatrix)*n;
 vTex=uv;vSurf=surface;
 vShadow=(uShadowVP*world).xyz*.5+.5;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
import {amberSurfaces} from './amberLight'
export const cityFragment=skyCommon+watchLights+`
uniform vec4 uLaunch[2],uClub;
uniform sampler2D uSigns,uAds,uShadowTex,uMirror,uInside,uStreet,uMurals,uFood,uPrint;
uniform sampler2D uGalleria,uPaving,uWay,uFestival,uGelam;
uniform mat4 uMirrorVP;
uniform float uMirrorOn,uMirrorY,uMirrorPass,uShadows,uBrake,uBoost,uFog,uAlert;
uniform vec3 uCar,uHeading,uPaint,uUnderglow;
uniform vec4 uLaneTrail[6];
uniform float uDownwash,uBike;
uniform vec4 uSwell;
varying vec3 vWorld,vNormal,vTint,vShadow;
varying float vSurf;
varying vec2 vTex;
float shadow(){
 if(uShadows<.5||uMirrorPass>.5)return 1.;
 vec3 q=vShadow;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.5||q.z>=1.||q.z<=0.)return 1.;
 vec2 d=vec2(.00047,.00069);
 float z=q.z-.00055;
 float a=step(z,texture2D(uShadowTex,q.xy+d).x)+step(z,texture2D(uShadowTex,q.xy-d).x)
 +step(z,texture2D(uShadowTex,q.xy+vec2(d.y,-d.x)).x)+step(z,texture2D(uShadowTex,q.xy+vec2(-d.y,d.x)).x);
 return mix(.25+.1875*a,1.,smoothstep(.42,.5,edge));
}
vec3 mirrored(vec3 sky,vec2 shift){
 if(uMirrorOn<.5||uMirrorPass>.5)return sky;
 // Reflect the ray about its own water level even if this frame's
 // mirror is centred on a wet pavement or a bridge.
 vec3 lookup=vWorld;
 if(abs(vSurf-6.)<.5||abs(vSurf-95.)<.5)lookup.y=2.*uMirrorY+1.73;
 vec4 clip=uMirrorVP*vec4(lookup,1.);
 vec2 uv=clip.xy/clip.w*.5+.5+shift;
 float fade=smoothstep(.5,.42,max(abs(uv.x-.5),abs(uv.y-.5)));
 return mix(sky,texture2D(uMirror,clamp(uv,.002,.998)).rgb,fade);
}
vec3 env(vec3 r){
 vec3 sky=skyColor(r);
 vec2 t=r.xz/(abs(r.y)+.18)*.12;
 float bands=hash(floor(r.xz*vec2(17.,21.)));
 vec3 ground=vec3(.12,.155,.2)*(.53+.47*uDay);
 vec3 towers=mix(vec3(.036,.075,.123),sky,.16+.35*bands)+vec3(.1,.073,.035)*step(.7,hash(floor(t*90.)));
 return mix(ground,mix(towers,sky,smoothstep(.055+.31*bands,.12+.31*bands,r.y)),smoothstep(-.16,.018,r.y));
}
float line(float x,float w){return 1.-smoothstep(w,w+max(.001,fwidth(x)),abs(x));}
void main(){
 int id=int(vSurf+.5);
 if(uMirrorPass>.5&&vWorld.y<max(.155,uMirrorY+.033))discard;
 vec3 v=cameraPosition-vWorld;
 float dist=length(v);
 v/=max(.001,dist);
 vec3 n=normalize(vNormal);
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float fres=pow(1.-max(0.,dot(v,n)),3.);
 float sun=dot(n,uSun);
 float night=1.-uDay;
 vec3 c=vTint;
 float sh=shadow();
 float up=n.y*.5+.5;
 vec3 amb=mix(vec3(.226,.247,.339),vec3(.54,.595,.665),uDay)*(.62+.49*up);
 amb+=vec3(.092,.072,.106)*uDusk;
 vec3 direct=(.58*uDay+.19*uDusk)*max(0.,sun)*uLight*sh*(1.-uRain*.66);
 vec3 street=vec3(0.);float ao=0.;
 if(vWorld.y<14.&&vWorld.y>-.5){
  vec4 mapLight=texture2D(uStreet,(vWorld.xz+1152.)/vec2(3744.,3456.));
  street=mapLight.rgb;ao=mapLight.a;
  street*=(1.-smoothstep(4.,14.,vWorld.y))*(.1+.73*night+.24*uDusk);
 }
 vec3 light=amb+direct+uFlash*.4+street;
 if(vWorld.x>857.5&&vWorld.x<987.5&&vWorld.y<19.39){
  vec2 hall=abs(vWorld.xz-vec2(922.5,-377.5));
  if(hall.x<64.95&&hall.y<34.97){
   float skylight=(1.-smoothstep(3.2,12.9,hall.y))*(1.-smoothstep(44.,54.,hall.x));
   vec3 room=mix(vec3(.73,.654,.542),vec3(.484,.54,.61)+.34*amb,skylight);
   light=mix(light,room*(.72+.35*up)+street*.12,.937);
  }
 }
 vec3 rgb=c*light;
 vec3 emission=vec3(0.);
 float shine=max(dot(r,uSun),0.);
 float spec=pow(shine,128.)*sh*(1.-uRain*.81);
 vec2 uv=vTex;
 float h=vWorld.y;
 vec3 nearCar=vWorld-uCar;
 float local=1.-smoothstep(28.,55.,length(nearCar));
 vec3 lamps=vec3(0.);
 if(local>.01){
  float f=dot(nearCar,uHeading);
  float side=abs(dot(nearCar,vec3(-uHeading.z,0.,uHeading.x)));
  float beam=smoothstep(.51,.08,abs(side-.85+.76*uBike)/(abs(f)+1.))*smoothstep(1.,2.8,f+uBike)*smoothstep(38.,3.,f);
  beam*=smoothstep(4.6,.3,abs(nearCar.y));
  lamps=vec3(.77,.86,.91)*beam*(.08+.62*night)*(1.-.296*uAlert);
  lamps+=vec3(.68,.025,.001)*smoothstep(4.-1.98*uBike,.3,length(vec3(side-.62+.57*uBike,nearCar.y,f+2.12-1.18*uBike)))*(.22+uBrake);
  if(uBike>1.05)lamps*=.259;
  lamps+=vec3(.04,.43,.85)*uBoost*smoothstep(5.-2.*uBike,.25,length(vec3(side-.6+.44*uBike,nearCar.y,f+2.5-1.4*uBike)));
 }
 switch(id){
 #ifdef ER_SHORE
 case 6: case 95: case 94: case 99: {
  if((id==6||id==95)&&uSwell.w>.0&&max(abs(vWorld.x-uSwell.x),abs(vWorld.z-uSwell.y))<214.)discard;
  float strand=uv.x*uv.y;
  if(id!=94||strand<10.){
  vec2 p=vWorld.xz;
  vec3 a=texture2D(uNoise,p*vec2(.017,.053)+uTime*vec2(.007,.013)).rgb;
  vec3 b=texture2D(uNoise,p*vec2(.027,.083)-uTime*vec2(.011,.015)).rgb;
  vec2 shift=vec2((a.g+b.g-1.)*.017,(a.b+b.b-1.)*.071+(a.g-.5)*.041);
  vec3 ref=mirrored(skyColor(r),shift*(1.+uRain));
  float sunTrail=pow(max(0.,dot(normalize(r.xz),normalize(uSun.xz))),94.)*smoothstep(.58,.14,abs(r.y-uSun.y))*smoothstep(.49,.8,a.b);
  rgb=mix(mix(vec3(.012,.085,.137),vec3(.055,.317,.36),uDay),ref,.38+.46*fres);
  rgb+=uLight*(sunTrail*.64+spec*.3)*smoothstep(.03,.31,uDay);
  rgb+=.03*(a.g+b.g-1.);
  if(id==6||id==95){
   // Resolve short wind ripples in world units, including at the
   // bottom of the screen where a planar reflection cannot reach.
   float fade=1.-smoothstep(57.,239.,dist);
   vec2 w=vec2(.956,.293),crosswind=vec2(-w.y,w.x);
   vec3 chop=texture2D(uNoise,p*vec2(.063,.172)+vec2(-.019,.057)*uTime+.163*b.gb).rgb;
   float u=dot(p,w),m=dot(p,crosswind);
   float freq=sin(2.14*u+.273*m-1.95*uTime+3.9*a.g);
   float crest=.38*sin(5.63*m+.117*u+uTime*3.8+b.b*5.7);
   vec2 tilt=(vec2(a.g-.46,b.g-.52)*.286+(chop.gb-.5)*.193+.039*(freq*w+crest*crosswind));
   tilt*=(.7+.87*uRain)*fade;
   vec3 norm=normalize(vec3(tilt.x,1.,tilt.y));
   float look=max(.0,dot(norm,v));
   float graze=pow(1.-look,4.);
   vec3 dir=reflect(-v,norm);
   float sparkle=pow(saturate(dot(dir,uSun)),487.);
   float shimmer=sin(3.4*m-2.14*uTime+1.7*freq+chop.g*7.1);
   float crestLight=saturate(.31+.27*shimmer+.37*freq+.12*crest);
   float white=smoothstep(.546,.91,chop.b*.77+.243*b.b)*crestLight;
   vec3 tint=mix(vec3(.009,.051,.098),vec3(.015,.248,.321),uDay);
   tint+=vec3(.019,.091,.087)*crestLight*(.25+.755*uDay);
   vec3 skyInk=skyColor(dir)*mix(.64,1.13,graze);
   vec3 shineCol=ref+mix(vec3(.0),skyInk-skyColor(r),.51*fade);
   vec3 ocean=mix(tint,shineCol,.336+.515*graze);
   ocean+=uLight*min(3.41,3.47*sparkle+.071*sunTrail)*(.13+.87*uDay)*(1.-uRain*.83);
   ocean+=vec3(.71,.93,.94)*white*(.09+.124*uDay);
   ocean*=.891+.109*sh;
   if(abs(p.x+89.5)<16.53&&abs(p.y+200.)<56.04){
    // Broad-beamed, low-speed launches. A narrow crest wraps the bow
    // before opening into two diverging trails behind the transom.
    for(int j=0;j<2;j++){
     vec4 boat=uLaunch[j];
     vec2 localBoat=p-boat.xy;
     float l2=dot(localBoat,localBoat);
     if(l2>276.)continue;
     float co=cos(boat.z),si=sin(boat.z);
     float aft=dot(localBoat,vec2(-si,co));
     float wing=abs(dot(localBoat,vec2(co,si)));
     float charge=smoothstep(.15,2.49,boat.w);
     float width=1.92-1.52*smoothstep(2.97,7.01,-aft)+.262*max(0.,aft-1.4);
     float cap=smoothstep(-6.86,-5.37,aft)*(1.-smoothstep(6.61,15.927,aft));
     float gap=wing-width;
     float side=1.-smoothstep(.01,.449+.099*abs(aft),abs(gap-.273*(chop.r-.5)-.125*freq));
     float ridge=.46+.54*sin(13.75*gap-uTime*2.842+2.52*b.b);
     float foam=cap*side*(.107+ridge*.874)*smoothstep(.16,.721,.437*chop.r+.563*a.b);
     float trail=smoothstep(4.72,6.07,aft)*(1.-smoothstep(7.,14.2,aft));
     float bubbles=trail*(1.-smoothstep(.052,2.41,wing))*(.13+.52*chop.g+.36*b.r);
     float shadow=(1.-smoothstep(1.35,2.756,wing))*(1.-smoothstep(3.67,7.77,abs(aft)));
     ocean*=1.-.631*shadow;
     ocean+=vec3(.03,.324,.322)*cap*side*(.153+.415*charge);
     ocean+=vec3(.607,.846,.811)*(.41+.619*uDay)*charge*(foam+bubbles*.844);
     ocean+=vec3(.499,.213,.065)*night*shadow*(.374+.626*fres)*(.372+chop.b);
    }
   }
   rgb=mix(rgb,ocean,fade);
  }
  if(id==95||id==94||id==99){
   // Signed metres to the strand are interpolated within individual
   // coast sections. The same phase reaches the wet sand in pass 94.
   float m=id==94?-strand:uv.y;
   float shoal=(1.-smoothstep(10.,130.,m))*(id==94||id==99?1.:smoothstep(0.,87.,uv.x));
   float glass=1.-smoothstep(.32,.85,fres);
   vec2 beds=p*vec2(.034,.049)+a.rg*.036;
   float shoals=texture2D(uNoise,beds).g;
   vec3 reef=mix(vec3(.024,.526,.546),vec3(.378,.801,.683),.8*shoals+.14*glass);
   vec3 ink=mix(vec3(.012,.128,.177),reef,uDay);
   float l=texture2D(uNoise,p*.114+uTime*.012).r;
   float net=1.-smoothstep(.0,.06,abs(l+b.g-1.));
   ink+=vec3(.122,.156,.079)*net*(.8+.3*sin(uTime*2.7+a.r))*uDay;
   rgb=mix(rgb,ink,shoal*(.21+.62*glass)*(.68+.32*uDay));
   float advance=m+.46*sin(.92*p.x)+.21*sin(1.96*p.x)+1.73*sin(.13*p.x+uTime*.71)+1.1*b.g;
   float wave=.5+.5*cos(advance*.655+uTime*1.52);
   float curl=smoothstep(.716,.974,wave+.17*(l-.56));
   float foam=(max(0.,a.b-.3)+.481*l+.17)*curl;
   foam+=.79*(1.-smoothstep(.0,1.74,m+a.g-.6));
   foam*=shoal*(1.-smoothstep(6.,34.,m))*(.21+.79*smoothstep(.161,.56,l));
   rgb+=mix(vec3(.032,.296,.296),vec3(.567,.552,.521),uDay)*foam;
   float blue=pow(max(.0,net),3.)*smoothstep(.46,.599,a.b)*shoal*(1.-smoothstep(4.,52.,m));
   rgb+=vec3(.018,.414,.578)*night*blue*(.23+curl);
  }
  if(id==99){
   vec2 cut=abs(p-uSwell.xy);
   float nearSea=1.-smoothstep(152.,213.,max(cut.x,cut.y));
   vec2 flow=p*.132+vec2(.084,.051)*uSwell.z;
   vec3 ripple=texture2D(uNoise,flow+a.gb*.047).rgb;
   vec2 detail=(vec2(ripple.r-ripple.b,ripple.g-.5)+vec2(b.g-a.r,b.r-a.g)*.51)*(.047+.041*uRain);
   vec3 crest=normalize(n+vec3(detail.x,0.,detail.y));
   vec3 ray=reflect(-v,crest);
   float grazing=pow(saturate(1.-dot(v,crest)),3.);
   float sunning=saturate(dot(ray,uSun));
   float spark=pow(sunning,308.)+pow(sunning,56.)*.15;
   vec3 reflects=mirrored(skyColor(ray),clamp((ray.xz-r.xz)*.153+n.xz*.074+shift,-.124,.124));
   float top=smoothstep(.07,.72,vTint.y);
   float lapis=smoothstep(.08,.49,vTint.z);
   float glint=dot(crest,uSun);
   float change=smoothstep(0.,.77,dot(-v.xz,uSun.xz));
   vec3 deep=mix(vec3(.01,.073,.137),vec3(.012,.271,.327),uDay);
   deep+=vec3(.024,.245,.188)*(.12+.52*uDay+.78*change)*top;
   deep+=vec3(.022,.108,.123)*(.49+.597*glint)*(.27+.73*uDay);
   vec3 glass=mix(deep,reflects,.19+.622*grazing+.135*lapis);
   glass+=uLight*min(2.3,3.71*spark+.029*sunTrail)*(.142+.858*uDay)*(1.-uRain*.79);
   vec2 white=texture2D(uNoise,p*vec2(.787,.481)+vec2(.12,-.17)*uSwell.z+ripple.rg*.048).rg;
   float lace=smoothstep(.311,.782,ripple.g*.46+white.y*.29+b.b*.32+vTint.x*.098);
   float chop=smoothstep(.53,.977,top*.38+lapis*.31+lace*.49+vTint.x*.66);
   float spume=chop*(.119+.627*lace)*(.51+.431*top)+vTint.x*(.119+lace*.421);
   spume*=.414+.741*white.x+.398*smoothstep(.281,.634,ripple.r);
   glass=mix(glass,vec3(.931,.997,.964)*(.29+.76*uDay)+vec3(.012,.244,.347)*night,clamp(spume,.0,.974));
   glass+=vec3(.007,.443,.51)*night*chop*(lapis+vTint.x);
   rgb=mix(rgb,glass,nearSea*smoothstep(0.,65.,uv.y));
   float self=length(vec2(dot(nearCar.xz,uHeading.xz)*.51,dot(nearCar.xz,vec2(-uHeading.z,uHeading.x))));
   float hull=(1.-smoothstep(.085,1.38,self))*(1.-smoothstep(.23,1.811,abs(nearCar.y)));
   rgb*=(.798+.202*sh)*(1.-hull*.47);
  }
  if(uDownwash>.01){
   float len=length(nearCar.xz);
   if(len<16.){
    vec3 grain=texture2D(uNoise,p*.125-uTime*.013).rgb;
    float radius=len-1.1*grain.g-.7*a.g;
    float ripple=sin(radius*4.7-uTime*17.+1.5*b.r);
    float wave=smoothstep(.2,.84,ripple*.32+grain.b*.76);
    float crest=smoothstep(1.7,6.5,radius)*(1.-smoothstep(6.,12.,radius));
    rgb+=uDownwash*(vec3(.54,.81,.91)*crest*(.034+wave*.63)+vec3(.27,.36,.35)*(1.-smoothstep(0.,5.,len)));
   }
  }
  }
  if(id==94){
   vec2 q=vWorld.xz;
   vec3 grit=texture2D(uNoise,q*1.493).rgb;
   vec3 wide=texture2D(uNoise,q*.047).rgb;
   float m=strand;
   vec3 ocean=rgb;
   float shore=1.-smoothstep(2.,19.,m);
   float edge=2.19+.46*sin(.92*q.x)+.21*sin(1.96*q.x)+1.73*sin(.13*q.x+uTime*.71)+1.31*sin(uTime*1.52+.081*q.x)+grit.g*.6;
   float wave=1.-smoothstep(edge,edge+1.27+wide.r*.6,m);
   float foam=1.-smoothstep(.12,1.37,abs(m-edge));
   float ridge=.041*sin(q.x*7.59+q.y*17.129+wide.g*14.916);
   float grain=texture2D(uPaving,q*.86).b-.47;
   float specks=step(.838,grit.g);
   float mortar=.95+.28*(grit.r-.5)+.149*(grit.g-.5)+.18*(wide.b-.493)+.123*grain;
   mortar+=(ridge-.11*specks)*(1.-smoothstep(8.,26.,dist));
   float wet=saturate(.49*uWet+.73*shore+.36*wave);
   vec3 sand=mix(c,c*vec3(.687,.65,.642),wet);
   rgb=sand*(.146+.803*light+.12*lamps)*mortar*(1.-.32*ao);
   rgb=mix(rgb,mirrored(skyColor(r),vec2(.0,.015*grit.b)),(.073+.414*fres)*wet*(.88+.17*wave));
   rgb=mix(rgb,vec3(.043,.386,.403)*(.468+.6*uDay),.39*wave);
   rgb+=vec3(.546,.617,.612)*(.24+uDay*.73)*foam*shore*smoothstep(.296,.709,grit.g);
   rgb=mix(ocean,rgb,smoothstep(.12,max(1.4,edge+1.173)+.447*grit.r,m));
  }
  break;
 }
 case 59: {
  vec2 at=vWorld.xz;
  float rings=length(nearCar.xz);
  float pulse=sin(14.*rings-6.37*uTime)*.5+.5;
  float ripple=(1.-smoothstep(.6,3.4,rings))*pulse*(uv.x>49.?.156:1.);
  vec3 a=texture2D(uNoise,at*vec2(.086,.377)+vec2(.031,.0043)*uTime).rgb;
  vec3 b=texture2D(uNoise,at*vec2(.187,.092)-uTime*vec2(.003,.045)).rgb;
  vec2 drift=(a.gb+b.gb-1.)*.22+ripple*.071;
  vec3 ref=skyColor(normalize(r+vec3(drift.x,drift.y,.0)));
  float caustic=smoothstep(.83,1.47,a.g+b.g);
  vec2 tile=fract((at+drift)*4.);
  vec3 bottom=mix(vec3(.005,.33,.44),vec3(.02,.79,.89),caustic)*(.94+.11*step(.07,min(tile.x,tile.y)));
  rgb=mix(bottom,ref,.21+fres*.655)+uLight*spec*.35+vec3(.08,.19,.21)*ripple;
  float rim=abs(uv.y-.5);
  rgb+=vec3(.03,.3,.42)*smoothstep(.39,.5,rim);
  if(uv.x>49.){
   // Refracted submerged lane lines and caustic cells. These UVs are local
   // metres, so the markings stay in place as the camera changes.
   vec2 spot=vec2(uv.x-50.,uv.y)-vec2(7.5,12.5);
   vec2 f=spot+drift*.43;
   float lane=abs(mod(f.x,2.5)-1.25);
   float edge=12.5-abs(f.y);
   float longitudinal=(1.-smoothstep(.084,.143,lane))*smoothstep(1.803,1.988,edge);
   float tee=(1.-smoothstep(.078,.146,abs(edge-2.01)))*(1.-smoothstep(.414,.528,lane));
   float stripe=max(tee,longitudinal);
   vec2 q=spot*.817;
   float wave=uTime*.931;
   q+=sin(q.yx*1.62+wave)*.336+cos(q*2.014-wave*.636)*.273;
   vec2 fold=vec2(sin(q.x*3.327+q.y*1.377+wave)+cos(q.y*4.081-wave),cos(q.y*2.7+q.x*1.481-wave)+sin(q.x*4.827+wave*.568));
   float causticLine=1.-smoothstep(.012,.278,min(abs(fold.x),abs(fold.y)));
   float highlight=(.127+.253*causticLine)*(.37+.613*caustic);
   float depth=smoothstep(0.,1.447,min(7.5-abs(f.x),edge));
   vec3 water=mix(vec3(.012,.731,.816),vec3(.009,.354,.467),depth);
   water=mix(water,vec3(.006,.072,.162),stripe*.939);
   water+=vec3(.29,.83,.89)*highlight*(1.-stripe*.813);
   water*=.952+.048*step(.042,min(tile.x,tile.y));
   water*=mix(vec3(1.),vec3(.216,.569,.811),night);
   vec3 shine=skyColor(normalize(r+vec3(drift.x,.1*drift.y,drift.y)));
   float shadow=1.-smoothstep(.019,.088,abs(lane-1.25+.141+drift.x*.318));
   rgb=mix(water,shine,.142+.756*fres)+uLight*spec*.338+lamps*.223+vec3(.24,.39,.43)*ripple;
   rgb*=1.-.139*shadow;
   rgb+=vec3(.327,.719,.788)*exp(-12.*abs(edge))*.434;
   // Local coordinates for one lane. The swimmer renders above water,
   // while refraction, a submerged shadow and a broken wake travel below.
   vec4 wakes=uLaneTrail[int(clamp(floor((uv.x-50.)*.4),0.,5.))];
   if(abs(wakes.y)>.1){
    float side=mod(uv.x-50.,2.5)-1.25;
    float along=(vWorld.z-wakes.x)*wakes.y;
    vec2 trail=vec2(side,along);
    float fade=smoothstep(-1.1,-.217,along)*(1.-smoothstep(1.1,3.832,along));
    float spread=.184+.186*max(along,0.);
    float wobble=sin(wakes.w*3.25-along*5.461)*.083;
    vec2 fluid=trail+vec2(.09*sin(7.*along+wave),.088*cos(side*16.-wave))+drift*.628;
    float plume=abs(side+wobble-.34*drift.y);
    float crest=1.-smoothstep(.028,.173,abs(abs(fluid.x)-.22-.272*along));
    float skirt=(1.-smoothstep(.189,.392,abs(plume-.457-.16*along)));
    float froth=1.-smoothstep(.153,spread+.134,plume);
    float shape=froth*fade+skirt*.4*fade;
    vec2 atHand=fluid-vec2(.341*sign(sin(wakes.w)),.36*cos(wakes.w)-.462);
    float drop=1.-smoothstep(.087,.379,length(atHand));
    float foot=1.-smoothstep(.133,.578,length((fluid-vec2(.0,.943))*vec2(1.732,1.)));
    float churn=(foot*.829+drop*.729+shape*.603+crest*fade*.464)*wakes.z;
    vec2 current=fluid*vec2(1.15,.736)-vec2(.156*wave,1.422*uTime);
    vec3 fizz=texture2D(uNoise,current*.453).rgb;
    vec2 air=fract(current*18.19+.99*fizz.rg)-.5;
    float ring=1.-smoothstep(.051,.17,abs(length(air)-.274));
    float speck=smoothstep(.27,.81,fizz.g+fizz.b*.44);
    float bubbles=clamp(churn*(.458*ring+speck)*speck,0.,.91);
    float mass=1.-smoothstep(.58,1.12,length(vec2((fluid.x-.048)*3.29,fluid.y*1.067)));
    float arm=1.-smoothstep(.084,.193,length(fluid-vec2(-.298*sign(sin(wakes.w)),.417*cos(wakes.w)-.412)));
    rgb*=1.-(.638*mass+.39*arm)*clamp(wakes.z*2.,0.,1.);
    rgb+=vec3(.083,.218,.211)*crest*fade*(.291+speck*.61)*wakes.z;
    rgb=mix(rgb,vec3(.78,.996,1.)*(.83+.17*uDay),bubbles);
   }
  }
  break;
 }
 case 96: {
  vec2 q=vWorld.xz;
  vec3 broad=texture2D(uNoise,q*.00718).rbg;
  vec2 skew=q+18.*broad.gb;
  vec3 macro=mix(texture2D(uNoise,skew*.042).rgb,texture2D(uNoise,mat2(.035,.025,-.025,.035)*q).rgb,.443);
  vec2 grain=texture2D(uNoise,q*vec2(.361,.617)).rg;
  float rough=texture2D(uPaving,q*.33).r;
  float grassTone=smoothstep(.427,.736,.2*grain.r+.42*macro.g+.38*broad.r);
  vec3 ground=mix(c*vec3(.641,.831,.941),c*vec3(1.24,1.11,.86),grassTone);
  float cliff=(1.-smoothstep(.458,.882,n.y+.41*(macro.b-.52)))*smoothstep(1.,4.,h);
  vec3 granite=mix(vec3(.252,.311,.255),vec3(.687,.647,.61),smoothstep(.289,.722,broad.b*.571+macro.r*.429));
  float cracks=texture2D(uPaving,q*vec2(.047,.154)+h*vec2(.054,.018)).b-.48;
  ground=mix(ground,granite*(.945+cracks*.642),cliff*.91);
  rgb=ground*(.057+.834*light+.104*lamps)*(.609+.271*macro.g+.3*grain.g+.33*rough)*(1.-ao*.66);
  break;
 }
 case 93: {
  vec2 q=vWorld.xz;
  vec3 grains=texture2D(uNoise,q*1.415).rgb;
  float wet=texture2D(uNoise,q*.099).g;
  float drift=sin(q.y*22.051+q.x*4.131+7.984*wet);
  float material=.885+.36*(grains.b-.489)+.19*(grains.r-.53)+.27*(wet-.433);
  material+=.066*drift*(1.-smoothstep(7.,24.,dist));
  float dryness=1.-.29*uWet*(.67+wet);
  rgb=c*(.13+.763*light+.053*lamps)*material*dryness*(1.-.41*ao);
  break;
 }
 #elif defined(ER_DETAIL)
 case 63: {
  vec4 ornament=texture2D(uFestival,vec2(uv.x,(2.+uv.y)/3.));
  if(ornament.a<.41)discard;
  float powered=step(.5,uv.y);
  float chase=sin(h*1.35+dot(vWorld.xz,vec2(.211,.157))-uTime*2.4);
  float lamp=pow(max(0.,chase),6.);
  vec3 base=ornament.rgb*(.52+light*.655+lamps*.38);
  vec3 lit=ornament.rgb*(1.04+night*.34+.42*lamp);
  lit+=vec3(.45,.26,.09)*smoothstep(.57,.88,ornament.g)*night*(1.+lamp);
  rgb=mix(base,lit,powered)*c;
  break;
 }
 case 66: {
  vec2 q=vWorld.xz*vec2(1.183,2.42);
  q.x+=.5*mod(floor(q.y),2.);
  vec2 edge=min(fract(q),1.-fract(q))/max(fwidth(q),.003);
  float seam=smoothstep(.02,.87,min(edge.x,edge.y));
  float age=texture2D(uPaving,vWorld.xz*.061).g;
  float grain=hash(floor(q));
  rgb=c*(.731+.2*age+.194*grain)*(.79+.21*seam)*(light+.041+.21*lamps);
  rgb=mix(rgb,env(r),min(.32,.06+fres*.28)*uWet);
  rgb+=uLight*pow(shine,38.)*.35*uWet;
  rgb*=1.-ao*.78;
  break;
 }
 case 67: case 68: {
  vec2 q=vec2(vWorld.x*.68+vWorld.z*.49,h);
  float grain=texture2D(uNoise,q*.17).g;
  float line=abs(sin(52.*q.y+grain*4.))*.052;
  vec3 fill=(amb*.82+direct+.17*street)+vec3(.064,.126,.137)*(.63+up);
  fill+=vec3(.476,.316,.159)*night*max(0.,dot(n,vec3(.54,-.74,-.38)));
  fill+=vec3(.038,.332,.363)*night*max(0.,dot(n,vec3(-.71,-.52,.48)));
  rgb=c*(fill+line+grain*.071);
  rgb=mix(rgb,env(r),(id==67?.128:.042)+.33*fres);
  rgb+=uLight*(.074+.93*spec)*(.26+fres)+vec3(.096,.11,.125)*pow(1.-abs(dot(n,normalize(vec3(.42,.57,.33)))),7.);
  break;
 }
 case 74: {
  // The central turntable, enamel safety marks and inset LEDs all share
  // one continuous wet floor. Work in the local coordinates of the pit.
  vec2 q=vWorld.xz-vec2(0.,-1520.);
  vec3 rough=texture2D(uNoise,q*.113).rgb;
  float grain=texture2D(uNoise,q*1.394).b-.5;
  float rad=length(q),a=atan(q.y,q.x);
  float disc=1.-smoothstep(3.47,3.483,rad);
  vec2 gaps=abs(fract(q*.55+.5)-.5);
  float seam=line(min(gaps.x,gaps.y),.0029);
  float dash=smoothstep(.3,.311,fract(a*20.37183));
  float hatch=step(.5,fract((q.y+q.x)*4.6));
  float sides=line(abs(q.x)-5.3,.14);
  vec3 dim=vec3(.02,.078,.095)*exp(-.411*abs(q.x-6.7))+vec3(.196,.039,.007)*exp(-.4*abs(q.x+6.3));
  vec3 epoxy=c*(1.-.43*seam)*(1.+grain*.53+rough.r*.37)+dim;
  epoxy=mix(epoxy,vec3(.142,.171,.187)*(.83+rough.g*.34+grain*.47),disc);
  epoxy=mix(epoxy,vec3(.997,.508,.113),.79*max(dash*line(rad-3.784,.039),sides*hatch));
  epoxy*=1.-.76*line(rad-3.49,.044);
  epoxy+=vec3(.316,.8,.86)*line(rad-3.369,.015)*(.42+.58*dash);
  epoxy+=vec3(1.57,.327,.04)*line(rad-3.596,.019);
  vec2 shift=(rough.xy-.5)*vec2(.014,.055)+grain*vec2(.01,.026);
  vec3 reflection=mirrored(vec3(.107,.181,.22)+dim,shift*(1.-.71*disc));
  float occl=length(vec2(max(0.,abs(q.y)-1.78),max(0.,abs(q.x)-.742)));
  if(uBike>.5)occl=length(vec2(max(0.,abs(q.y)-.82),max(0.,abs(q.x)-.15)));
  float contact=1.-smoothstep(0.,.79,occl);
  rgb=mix(epoxy+lamps*.29,reflection*(.8+grain*.24),.381+.308*fres+.114*disc+.043*rough.g);
  rgb*=1.-contact*.776;
  rgb+=uUnderglow*exp(-occl*2.49)*(.78+.276*rough.g)*(1.-.5*contact);
  break;
 }
 case 53: {
  float idx=floor(c.r*255.+.5);
  float time=uTime*.096+idx*.317;
  float tile=mod(idx+floor(time),6.);
  vec2 cell=vec2(mod(tile,3.),1.-floor(tile/3.));
  float shrink=.934+.043*cos(fract(time)*3.14159);
  vec2 sampleCoord=(cell+.5+(uv-.5)*shrink)/vec2(3.,2.);
  rgb=texture2D(uAds,vec2(sampleCoord.x,(11.+4.*sampleCoord.y)/15.)).rgb;
  float sweep=1.-smoothstep(.0,.116,abs(fract(time)*1.29-uv.y-.135));
  float scan=.88+.129*cos(uv.y*490.)*(1.-smoothstep(21.,79.,dist));
  rgb*=scan*(1.07+.38*night);
  rgb+=vec3(.082,.053,.034)*sweep;
  break;
 }
 case 78: {
  vec2 q=uv*vec2(68.,32.);
  float join=1.-smoothstep(.009,.041,min(fract(q.x),fract(q.y)));
  float sheet=1.-smoothstep(.21,1.2,max(fwidth(q.x),fwidth(q.y)));
  float edge=.189*join+.058*hash(floor(q));
  vec3 reflected=skyColor(r);
  float rim=smoothstep(-.33,.097,r.y);
  vec3 fill=mix(vec3(.37,.18,.08),vec3(1.13,.89,.287),.23+.671*up);
  fill+=vec3(.27,.104,.008)*(.701+.29*cos(q.x*6.283))*night;
  rgb=c*(light*.49+fill*(.46+.2*night)+mix(vec3(.31,.185,.108),reflected,rim)*.716);
  rgb+=vec3(1.,.8,.36)*pow(shine,28.)*.88*uDay+uLight*spec*2.1;
  rgb*=1.-sheet*edge;
  break;
 }
 case 100: {
  // A floral tile index lives in the red byte. Use derivatives from the
  // unwrapped coordinate so filtering doesn't dissolve every little joint.
  float key=floor(c.r*255.+.5);
  vec2 cell=vec2(1536.+304.*mod(key,4.),2768.-304.*floor(key*.25));
  vec2 f=fract(uv);
  float relief=1.-smoothstep(.038,.69,max(fwidth(uv.x),fwidth(uv.y)));
  vec2 g=min(f,1.-f);
  float seam=relief*(1.-smoothstep(.002,.029,min(g.x,g.y)));
  vec2 ua=(cell+vec2(5.)+294.*f)/3072.;
  vec3 tile=textureGrad(uGelam,ua,dFdx(uv)*.095703125,dFdy(uv)*.095703125).rgb;
  float grain=hash(floor(uv));
  tile*=.958+.088*grain;
  tile=mix(tile,vec3(.546,.498,.412),seam);
  vec3 glaze=env(r)*(.041+.135*fres)+vec3(.497,.476,.413)*spec*uDay;
  rgb=tile*(.825*light+.241+lamps*.583)+glaze*(1.-seam);
  rgb*=1.-.54*ao;
  break;
 }
 case 101: {
  // A few centimetres of recess behind plate glass. Keep the view within
  // this room even when seen from the end of the five-foot way.
  float key=floor(c.r*255.+.5);
  vec2 cell=vec2(1536.+416.*mod(key,2.),1440.-416.*floor(key*.5));
  vec2 shift=vec2(dot(v.xz,vec2(n.z,-n.x)),v.y);
  vec2 q=clamp((uv-.5)*.819+.5-.081*shift,.009,.991);
  vec3 room=texture2D(uGelam,(cell+q*416.)/3072.).rgb;
  vec2 border=min(uv,1.-uv);
  float lit=1.-smoothstep(.57,.863,c.g);
  float windowAO=.76+.24*smoothstep(.002,.092,min(border.x,border.y));
  vec3 lamp=vec3(.198,.107,.017)*night*lit*room.r;
  vec3 glass=env(r)*(.021+.176*fres)+spec*uDay*.13;
  rgb=room*(.46+light*.328+.31*lit+.142*night*lit)*windowAO+glass+lamp+.179*lamps;
  break;
 }
 case 102: {
  vec2 q=uv;
  float louvre=fract(q.y);
  float amount=1.-smoothstep(.13,.891,fwidth(q.y));
  float edge=smoothstep(.8,.91,louvre);
  float slat=.45+.701*smoothstep(.079,.91,louvre)+.22*edge;
  float stripe=texture2D(uNoise,vec2(q.x*.791,q.y*.652)).r;
  float varnish=mix(.812,slat-.418*step(.96,louvre),amount);
  rgb=c*(light+.134+.392*lamps)*varnish*(.917+.16*stripe);
  rgb+=.063*edge*amount*env(r);
  break;
 }
 case 103: {
  // Cast balusters. The lozenges remain hollow when viewed at a slant.
  vec2 gap=abs(fract(uv)-.5);
  float a=abs(gap.x-.4);
  float b=abs(length(vec2(gap.x,gap.y-.24))-.15);
  float d=abs(dot(gap,vec2(1.,.745))-.39);
  float bar=min(a,min(b,d));
  if(bar>.031+min(.043,.56*fwidth(bar)))discard;
  rgb=c*(light+.179+.65*lamps)*(.716+.31*smoothstep(.031,0.,bar))+env(r)*.129;
  break;
 }
 case 104: {
  vec2 face=vec2(uv.x*2.-1.,uv.y);
  float radius=length(face);
  if(radius>1.)discard;
  float spoke=abs(fract(atan(face.y,face.x)*2.865)-.5)*radius;
  float rib=1.-smoothstep(.026,.048,min(spoke,abs(radius-.637)));
  vec3 lead=vec3(.12,.077,.044)*light+.107*env(r);
  vec3 pane=c*(light*.546+.34+night*.48)+.115*env(r);
  rgb=mix(pane,lead,rib);
  break;
 }
  // The membranes breathe in colour at night. UV height follows the
  // canopy rather than the ground so its seams stay fixed in the skin.
  case 108: {
   float phase=uTime*.38+vWorld.z*.076+vWorld.x*.033;
   float wave=sin(uv.y*9.-phase*1.9);
   vec3 hue=.51+.49*cos(phase+vec3(.81,3.36,5.06)+.39*wave);
   vec3 tint=mix(c,hue,.59);
   vec2 cell=vec2(24.*uv.x,uv.y*7.);
   float edge=min(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5));
   float welt=.887+.113*smoothstep(.0,.12,edge);
   float pill=sin(cell.x*3.14159265)*sin(cell.y*3.14159265);
   vec3 lit=mix(vec3(.895,.971,.893),c,.241)*(amb*.49+direct*.16+.469);
   lit+=.101*skyColor(r)+.199*spec;
   float lampsOn=(1.-uDay*.976)*(.66+.29*wave+.15*pill);
   rgb=(lit*(.96-.69*night)+tint*lampsOn*(.62+.646*night))*welt;
   rgb+=vec3(.184,.262,.221)*night*pow(abs(wave),18.)*max(.0,uv.y);
   break;
  }
  case 109: {
   // A line of luminous acrylic along each rib shares the same phase.
   float phase=uTime*.38+vWorld.z*.076+vWorld.x*.033;
   float pulse=pow(.5+.5*cos(phase*3.-h*1.777),5.);
   vec3 spark=.693+.573*cos(phase+vec3(.81,3.36,5.06));
   rgb=c*(.23+.402*uDay)+spark*(.355+.83*night+.734*pulse);
   break;
  }
 case 110: {
  vec3 vinyl=texture2D(uAds,vec2(uv.x,uv.y/3.)).rgb;
  float coated=.077*spec+.126*fres;
  rgb=vinyl*(.678+.621*night+.388*light)+coated*skyColor(r)+lamps*.127;
  break;
 }
 case 111: case 112: {
  // The DJ screen and the floor are driven from the same musical clock.
  float beat=uClub.x;
  float kick=uClub.w;
  float color=uClub.y;
  float power=uClub.z;
  vec2 q=(uv-.5)*vec2(id==111?2.16:1.13,1.);
  vec2 t=uv*vec2(id==111?301.:57.,id==111?142.:59.);
  vec3 hue=.52+.48*cos(vec3(.1,2.256,4.172)+color*1.599+beat*.113+.318*kick);
  float phase=length(q)*29.-beat*1.27;
  float circle=.5+.5*sin(phase+2.71*q.x);
  float ring=smoothstep(.63,1.,circle);
  float bar=floor(abs(q.x)*42.);
  float gain=.177+.226*cos(bar*.177+beat*.636)+.124*sin(beat*1.21+bar*7.31)+kick*.101;
  float bands=(1.-smoothstep(.0,.025,abs(q.y)-gain))*(.411+.589*step(.228,fract(q.x*42.)));
  float kind=mod(floor(beat/32.+color),3.);
  float vignette=1.-smoothstep(.36,1.07,length(q*vec2(.731,1.1)));
  vec3 tube=mix(hue,vec3(.7,.935,.95)-.561*hue,ring);
  vec3 lightBoard=tube*(.226+.712*ring+kick*.211);
  if(id==111){
   float spiral=sin(atan(q.y,q.x)*5.+phase*.668+beat*.426);
   if(kind<.5)lightBoard=mix(tube*.117,lightBoard*1.24+.524*bands,bands);
   else if(kind<1.5)lightBoard*=.224+pow(abs(spiral),4.);
   else{
    // Slowly moving centre, radial stripes, a second rising sun.
    float disk=1.-smoothstep(.266,.269,length(q-vec2(.281*sin(.33*beat),.025)));
    float stripes=smoothstep(.17,.239,fract(uv.y*26.+.12*beat));
    lightBoard=mix(lightBoard*.417,mix(1.06*hue,vec3(1.,.43,.22),uv.y)*stripes,disk);
   }
   vec2 led=fract(t)-.5;
   float fine=1.-smoothstep(.16,.95,max(fwidth(t.x),fwidth(t.y)));
   float pitch=mix(1.,1.-.472*smoothstep(.193,.588,length(led)),fine);
   rgb=(lightBoard*(.581+.478*power)+.153*bands*hue)*pitch*vignette;
   rgb+=.042*light;
  }else{
   float lines=smoothstep(.443,.483,max(abs(fract(t.x)-.5),abs(fract(t.y)-.5)));
   float shine=pow(max(.0,cos(q.x*40.+sin(q.y*9.)+beat*.606)),9.);
   float pulse=pow(max(.0,cos(phase*.559)),22.);
   float grid=.538+.462*hash(floor(t));
   vec3 lit=tube*(.081+grid*(.039+.176*ring+(.546+.44*kick)*pulse+.29*shine));
   rgb=vec3(.015,.023,.039)+lit*(.158+.899*power)*(1.-.92*lines);
   rgb+=hue*.057*bands+.045*light;
   rgb+=.036*env(r)*(.368+fres);
  }
  break;
 }
 case 113: {
  float delay=dot(vWorld.xz,vec2(.519,.377))+h;
  float swing=.5+.5*sin(delay+uClub.x*1.57);
  vec3 tint=.5+.5*cos(uClub.x*.14+uClub.y*1.261+vec3(.564,4.,2.477));
  rgb=mix(c,tint,.347)*(.31+.52*swing+uClub.w*.87+uClub.z*.361);
  break;
 }
 case 107: {
  vec3 art=texture2D(uAds,vec2(uv.x,(5.+3.*uv.y)/15.)).rgb;
  float fold=sin(uv.x*107.)*.023+cos(uv.x*41.)*.033;
  float rim=.086*sin(uv.x*3.14159);
  rgb=art*(.875+rim+fold+.061*light+.047*lamps);
  break;
 }
 case 106: {
  // A warm paper diffuser with close bamboo ribs and a dark brass crown.
  float core=.48+.52*sqrt(max(0.,1.-n.y*n.y));
  float sliver=abs(sin(13.*atan(n.x,n.z)));
  float rib=pow(max(0.,cos(h*55.4)),7.)*.157+.09*(1.-smoothstep(.0,.178,sliver));
  float tint=.951+.058*texture2D(uNoise,vec2(h,vWorld.x+vWorld.z)*.554).b;
  float fade=1.-smoothstep(16.,60.,dist);
  float brightness=core*(.291+.596*uDusk+.814*night)+.21;
  rgb=c*(.471*light+brightness)*(1.-rib*fade)*tint;
  rgb+=vec3(.096,.056,.008)*core*night;
  break;
 }
 case 85: case 86: {
  vec2 tc=vec2(vWorld.x+vWorld.z,h);
  float weld=line(fract(tc.x*.124-.08*floor(h))-.5,.0016);
  float run=texture2D(uNoise,tc*vec2(.149,.019)).b;
  float fleck=.95+.065*run-.071*weld*(1.-smoothstep(8.,35.,dist));
  vec3 view=env(r);
  float sheen=.045+.39*fres+.021*uWet;
  float sea=1.-smoothstep(-1.63,1.14,h);
  float dab=mod(tc.x+175.,8.)-4.;
  float wash=(1.-smoothstep(0.,3.913,abs(dab)))*(.13+.41*smoothstep(1.,6.21,h));
  wash*=night*(1.-smoothstep(7.,12.,h));
  vec3 flood=vec3(.97,.689,.341)*wash;
  rgb=mix(c*(light+vec3(.181,.205,.297)*night+flood)*fleck,view,sheen)+uLight*spec*.76;
  rgb+=vec3(.043,.139,.145)*sea*(.8+.36*sin(vWorld.x*1.81+h*2.3+uTime*2.9));
  if(id==86){
   vec2 cell=vec2(uv.x,uv.y);
   float rad=length(fract(cell)-.5);
   float on=hash(floor(cell));
   float edge=clamp(.006+.63*fwidth(rad),.006,.16);
   float lit=smoothstep(.32,.405,on);
   vec3 suite=mix(vec3(.036,.071,.113),vec3(1.54,1.28,.76)*(.55+.64*on),lit*(.412+.65*night));
   vec3 rim=mix(vec3(.027,.04,.067),vec3(.97,.813,.571)*(.52+.23*night),step(fract(cell.y),.47));
   rgb=mix(rgb,rim,1.-smoothstep(.294-edge,.294+edge,rad));
   rgb=mix(rgb,suite+.24*view,1.-smoothstep(.254-edge,.254+edge,rad));
  }
  break;
 }
 case 87: {
  vec2 d=vWorld.xz-vec2(-175.,947.);
  vec2 u=vec2(d.x+d.y,d.y-d.x)*.39;
  vec2 q=abs(fract(u)-.5);
  float cut=line(max(q.x,q.y)-.493,.0037);
  vec3 ve=texture2D(uNoise,u*vec2(.19,.063)).rgb;
  float veins=smoothstep(.71,.82,.77*ve.y+.23*ve.x);
  float variation=.879+.138*ve.z+.065*hash(floor(u))-.23*veins;
  vec3 base=mix(c*variation,vec3(.82,.585,.283),cut*(1.-smoothstep(14.,43.,dist)));
  vec2 image=fract((d+r.xz*7./max(.32,r.y))*vec2(.133,.175))-.5;
  float glint=1.-smoothstep(.015,.19,length(image));
  float pool=1.-smoothstep(.13,.63,length(fract(d*vec2(.135,.159))-.5));
  vec3 glow=vec3(.24,.13,.032)*glint+vec3(.17,.11,.035)*pool;
  rgb=base*(light*.74+vec3(.424,.361,.304))+glow+.06*env(r)+fres*vec3(.269,.196,.118);
  break;
 }
 case 88: {
  vec2 u=(vWorld.xz-vec2(-175.,947.))*1.17;
  vec2 tile=floor(u)+.5;
  float a=length(tile)*.66-uTime*1.85;
  float value=.5+.5*cos(a+tile.y*.4);
  vec2 f=abs(fract(u)-.5);
  float cut=smoothstep(.448,.504,max(f.x,f.y));
  vec3 band=mix(vec3(.937,.132,.216),vec3(.023,.698,1.),.5+.5*sin(a*.51+tile.x*.18));
  rgb=(.18+.67*value)*band*(1.-cut*.73)+vec3(.081,.063,.115)+env(r)*(.048+.26*fres);
  break;
 }
 #else
 case 5: case 7: case 8: case 22: {
  vec2 p=vWorld.xz;
  vec3 noise=texture2D(uNoise,p*.051).rgb;
  float fine=texture2D(uNoise,p*.144).r;
  vec3 extra=vec3(0.);
  #ifndef ER_PROP
  if(id==5||id==22){
   float stone=texture2D(uPaving,p*.166).g;
   float close=1.-smoothstep(11.,80.,dist);
   float grain=(stone-.285)*close;
   float puddle=smoothstep(.56-uWet*.21,.74-uWet*.27,noise.g+.11*noise.b-.28*grain);
   float asphalt=.785+noise.r*.13+fine*.097+noise.b*.14+grain*.96;
   float rut=0.;
   if(id==5){
    float lane=abs(uv.x-10.);
    float wear=abs(fract((lane+.1*(noise.g-.5))*.208333)-.524)*4.8;
    rut=(1.-smoothstep(.15,.575,abs(wear-.846)))*(.64+.51*noise.g);
    float seam=1.-smoothstep(.012,.072,abs(lane-4.637+.091*noise.g));
    float kerb=smoothstep(8.61,10.,lane);
    asphalt*=(.986-.135*rut-.151*seam-.22*kerb+.059*noise.g);
   }else{
    asphalt*=.97-.39*smoothstep(.39,.73,.395*noise.g+.399*stone+.314*noise.b);
   }
   vec2 drift=vec2((noise.b-.5)*.013,(noise.r-.5)*.062+(noise.b-.5)*.048+grain*.115);
   float reflectivity=clamp(.011+(.18+.27*uWet)*fres+uWet*(.096+.41*puddle),0.,.78);
   vec3 ref=mirrored(skyColor(r),drift*(1.35-.88*puddle));
   rgb=rgb*asphalt*(1.-uWet*.22)+lamps;
   float pool=smoothstep(11.,.3,length(vec2(abs(uv.x-10.)-7.8,mod(uv.y+15.,30.)-15.)));
   if(id==5)rgb+=vec3(.095,.063,.034)*pool*night+street*.29;
   rgb=mix(rgb,ref*vec3(.75,.81,.88),reflectivity*(id==22?.27:1.)*(1.+.14*rut));
   rgb+=spec*uLight*(.08+.14*uWet);
   float blob=length(vec2(dot(nearCar,uHeading)*.43,dot(nearCar,vec3(-uHeading.z,0.,uHeading.x))));
   rgb*=1.-.47*smoothstep(1.45,.67,blob)*smoothstep(1.9,.23,abs(nearCar.y));
   if(blob<4.){
    float u=abs(dot(nearCar,uHeading));
    float v=abs(dot(nearCar,vec3(-uHeading.z,0.,uHeading.x)));
    float edge=length(vec2(max(0.,u-1.68),max(0.,v-.789)));
    float low=smoothstep(.73,.091,abs(nearCar.y));
    rgb+=uUnderglow*low*exp(-2.97*edge)*(.58+.51*noise.g);
   }
  }else
  #endif
  if(id==7){
   vec2 f=abs(fract(p*.72)-.5);
   float gap=max(f.x,f.y);
   float grid=(.76+.24*smoothstep(.5,.475,gap));
   vec2 id2=floor(p*.72);
   float stain=hash(id2);
   float grain=texture2D(uPaving,p*.23).g;
   rgb=rgb*(.647+.197*noise.g+.13*fine+.24*stain+.47*(grain-.282))*grid+lamps;
   rgb+=vec3(.054,.024,.012)*stain;
   rgb+=skyColor(r)*uWet*.15*fres;
  }else rgb=rgb*(.62+noise.g*.5+fine*.27)+lamps*.68;
  if(h<.81)rgb*=1.-ao*(.76+.24*uDay);
  break;
 }
 case 9: case 10: case 11: case 12: {
  vec3 echo=env(r);
  float carAO=.53+.47*up;
  if(id==9){
   if(c.g>.995&&c.b>.995&&c.r<.005)c=uPaint;
   if(dist<24.&&r.y>.035)echo=mix(echo,cloudView(r),smoothstep(.035,.41,r.y)*.77);
   rgb=c*(.38+.64*light+.51*max(sun,0.)*uDay)*carAO;
   rgb=mix(rgb,echo,.17+.49*fres)+pow(shine,430.)*uLight*1.6;
   rgb+=pow(1.-abs(dot(normalize(n),normalize(vec3(.31,.68,.59)))),7.)*vec3(.025,.065,.083);
   rgb+=vec3(1.,.78,.56)*pow(1.-abs(n.y-.48),16.)*.123;
  }else if(id==10)rgb=mix(c*.48,echo,.68)+spec*.9;
  else if(id==11)rgb=mix(vec3(.019,.045,.068),echo,.29+.53*fres)+spec*.63;
  else rgb*=.57+.46*up;
  break;
 }
 case 13: case 14: case 15: case 16: case 17: case 18: case 27: case 28: case 33: case 37: {
  float glow=id==13?1.56:id==14?.45+1.74*night+.85*uDusk:id==15?1.46:id==16?.88+1.32*night:
  id==27?1.4+2.4*uBrake:id==28?1.15+.32*sin(uTime*4.):id==33?.8+.47*night:id==37?.53+1.05*night:
  .26+2.84*step(0.,sin(uTime*17.)*(id==17?1.:-1.));
  rgb=c*glow;
  break;
 }
 case 60: {
  vec2 at=vWorld.xz*vec2(.36,4.95);
  at.x+=floor(at.y)*.371;
  vec2 f=fract(at);
  float groove=1.-smoothstep(.003,.011,min(f.x,.084*f.y));
  float vein=texture2D(uNoise,at*vec2(.085,.21)).g;
  float shade=.775+.243*hash(floor(at))+.28*vein-.42*groove;
  rgb*=mix(shade,.946,smoothstep(15.,50.,dist));
  rgb+=skyColor(r)*fres*(.076+.182*uWet)+lamps*.23;
  break;
 }
 case 69: case 70: case 71: {
  // Diffuse ceiling panels and long fluorescent highlights in covered stations.
  vec3 base=.38*amb+.38*direct+vec3(.46,.469,.469)*(.84+.164*up);
  float bar=pow(max(0.,1.-abs(r.z-.36)*3.),9.)+pow(max(0.,1.-abs(r.z+.36)*3.),9.);
  if(id==69){
   vec2 grid=vWorld.xz*1.33;
   vec2 joint=abs(fract(grid+.5)-.5);
   float seam=1.-smoothstep(.004,.01+max(.001,fwidth(grid.x)+fwidth(grid.y))*.43,min(joint.x,joint.y));
   float mottled=texture2D(uPaving,vWorld.xz*.278).g;
   rgb=c*base*(.99+.063*hash(floor(grid+.5))+.095*(mottled-.5)-.34*seam);
   rgb+=env(r)*(.049+.133*fres)+.072*bar;
  }else if(id==70)rgb=c*base+.128*c*bar+.08*fres+.061*env(r);
  else rgb=mix(c*base,env(r),.256+.23*fres)+.315*bar+.49*spec;
  break;
 }
 case 29: {
  rgb=c;
  break;
 }
 case 31: case 32: case 34: {
  // Ground bounce, a cool sky key and the warm rim from shop lights give
  // fabric, skin and hair volume even after the directional sun has set.
  float key=max(0.,dot(n,vec3(-.405,.761,.503)));
  float rim=max(0.,dot(n,vec3(.429,.552,-.715)));
  float closeUp=1.-smoothstep(4.,14.,dist);
  vec3 fill=vec3(.235,.215,.216)+vec3(.37,.407,.461)*up;
  fill+=vec3(.29,.255,.196)*key+.22*amb+.45*direct+.35*street;
  rgb=c*fill;
  rgb+=vec3(.09,.136,.146)*fres*(.47+up);
  rgb+=vec3(.98,.48,.172)*pow(rim,3.)*(.04+.148*night)*(.45+fres);
  if(id==31){
   rgb+=vec3(.141,.037,.008)*(.27+.73*fres)*(.3+up);
   rgb+=vec3(.16,.136,.12)*pow(max(0.,dot(r,vec3(-.405,.761,.503))),14.);
  }else if(id==32&&closeUp>.005){
   vec2 p=vec2(vWorld.x+vWorld.z,h);
   float stitch=sin(p.x*579.)*sin(p.y*555.)*smoothstep(6.,2.,dist);
   float crease=texture2D(uNoise,uv*vec2(.68,.131)).r-.5;
   rgb*=1.+(.039*stitch+.093*crease)*closeUp;
   rgb+=vec3(.074,.078,.095)*pow(key,9.)*closeUp;
  }
  break;
 }
 case 35: {
  rgb=mix(vec3(.14,.26,.31),vec3(.96,.8,.57),.6+.25*night)*(.57+.43*step(.18,fract(uv.x*.72)));
  break;
 }
 case 36: {
  rgb=c*(.65+.7*step(.45,fract(uv.y*.6+abs(uv.x-3.)*.26)));
  break;
 }
 case 38: {
  rgb*=.36+.5*step(.4,fract(uv.y*6.));
  break;
 }
 case 24: {
  vec2 wall=vec2(vWorld.x+vWorld.z,h);
  vec3 stucco=texture2D(uNoise,wall*.22).rgb;
  vec3 run=texture2D(uNoise,wall*vec2(.047,.012)).rgb;
  float streak=smoothstep(.51,.77,run.g*.67+.33*run.b);
  float rainline=(.5+.5*run.g)*(1.-smoothstep(.06,1.86,h));
  float worn=(.49*streak+.11*rainline+.059*run.b)*(1.-smoothstep(23.,85.,dist));
  rgb+=lamps*.6;
  rgb*=1.+(stucco.b-.5)*.22+.176*(stucco.r-.5)+.114*(stucco.g-.5);
  rgb*=vec3(1.)-vec3(.55,.50,.67)*worn;
  rgb*=.692+.308*smoothstep(0.,6.3,h);
  break;
 }
 #ifndef ER_PROP
 case 1: case 2: case 3: case 4: {
  // Pane IDs are stable across weather, time of day and view angle.
  vec2 tile=uv/(id==2?vec2(3.9,3.36):id==4?vec2(3.5,3.1):id==3?vec2(1.9,3.45):vec2(2.55,3.69));
  vec2 cell=floor(tile),f=fract(tile),aa=min(vec2(.16),fwidth(tile)*.6);
  float seed=hash(cell+floor(vWorld.xz*.023)*72.);
  float office=id==1?1.:0.;
  float floorLight=hash(vec2(cell.y+floor(c.b*387.),floor(tile.x*.19)));
  float group=hash(floor(cell*vec2(.269,1.)));
  float occupancy=mix(seed,.61*seed+.22*floorLight+.17*group,office);
  float lit=smoothstep(.727-.15*night,.814-.15*night,occupancy);
  vec2 border=abs(f-.5);
  vec2 size=id==4?vec2(.325,.276):id==2?vec2(.407,.334):vec2(.483,.416);
  vec2 pane=1.-smoothstep(size-aa,size+aa+.001,border);
  float glass=pane.x*pane.y;
  vec3 reflection=skyColor(normalize(r+vec3(.0,.08,0.)));
  vec3 window=mix(c*vec3(.36,.49,.63)*(.34+.66*uDay),reflection,.11+.21*fres+.14*saturate(h*.006));
  window*=.77+.23*seed;
  vec3 indoor=mix(vec3(1.,.57,.21),vec3(.67,.87,1.),smoothstep(.805,.836,seed));
  indoor=mix(indoor,vec3(1.,.865,.53),smoothstep(.93,.95,seed));
  indoor=mix(indoor,mix(vec3(1.,.793,.537),vec3(.63,.89,1.),smoothstep(.303,.651,floorLight)),office*.814);
  float blind=.44+.56*smoothstep(.13,.9,f.y);
  float curtain=mix(.41,1.,step(.21,fract(f.x*1.6+seed)));
  float blinds=.68+.28*smoothstep(.17,.44,f.y)+.31*smoothstep(.826,.864,f.y);
  window+=indoor*(lit*blind*curtain)*(.103+.837*night+.29*uDusk)*mix(1.,blinds,office);
  window+=vec3(.028,.052,.074)*office*night*(.46+floorLight);
  window+=uLight*spec*.57;
  vec3 wall=rgb*(id==1?.6:id==3?.51:1.);
  if(id==2||id==4)wall*=.74+.26*smoothstep(.035,.26,f.y);
  rgb=mix(wall,window,glass)*(.63+.37*smoothstep(0.,14.,h));
  rgb+=lamps*.25;
  break;
 }
 case 19: case 20: case 21: case 30: {
  vec3 tex=id==19?texture2D(uAds,vec2(uv.x,(11.+4.*uv.y)/15.)).rgb:texture2D(uSigns,uv).rgb;
  rgb=tex*(id==30?.77+.25*uDay:id==21?.6+.37*uDay:1.02+.16*night);
  break;
 }
 case 55: {
  vec2 f=fract(uv*13.5)-.5;
  float dots=1.-smoothstep(.19,.34,length(f));
  float clear=1.-smoothstep(7.,19.,dist);
  rgb=(rgb+lamps)*(.96+(.26-.83*f.y)*dots*clear-.14*step(.97,fract(uv.x*3.6)));
  break;
 }
 case 50: {
  float joint=abs(fract(uv.y*.93)-.5);
  float hue=.69+.19*hash(floor(vWorld.xz))+.43*texture2D(uPaving,vWorld.xz*.273).g;
  rgb=rgb*hue*(.69+.31*smoothstep(.012,.031,joint))+lamps;
  break;
 }
 case 51: {
  vec2 p=uv-.5;
  float d=length(p);
  float rough=texture2D(uPaving,vWorld.xz*.27).g;
  float metal=.31+.54*rough;
  if(c.r>.8){
   if(d>.49)discard;
   float rings=smoothstep(.24,.39,fract(d*29.));
   vec2 t=fract(vec2(p.x+p.y,p.y-p.x)*10.);
   float ridges=step(.55,max(t.x,t.y));
   float zone=smoothstep(.34,.38,d);
   metal*=mix(.64+.46*ridges,.74+.51*rings,zone);
   if(abs(d-.423)<.009||abs(d-.161)<.013)metal*=.31;
   if(abs(abs(p.x)-.286)<.034&&abs(p.y)<.025)metal=.04;
  }else if(abs(p.x)<.39&&abs(p.y)<.447){
   float grid=step(.43,fract(uv.y*14.))*step(.047,abs(p.x));
   metal*=.15+.71*grid;
  }
  rgb=(light+vec3(.059,.067,.09))*metal*(c.r>.8?.57:.52)+lamps*.55+spec*.28;
  break;
 }
 case 52: {
  vec2 coords=abs(n.y)>.945?vWorld.xz:uv;
  vec2 stone=fract(coords*vec2(.72,.38));
  float grout=step(.018,min(stone.x,stone.y));
  float grain=texture2D(uPaving,coords*.18).g;
  rgb*=mix(.59,.82+grain*.52,grout);rgb+=lamps*.58;
  break;
 }
 case 61: {
  vec2 f=vec2(vWorld.x+vWorld.z,vWorld.y);
  vec3 moss=texture2D(uNoise,f*vec2(.085,.037)).rgb;
  float detail=texture2D(uNoise,f*vec2(.73,.41)).b;
  rgb=mix(c,vec3(.48,.67,.127),smoothstep(.32,.74,moss.g))*light*(.53+detail);
  rgb+=vec3(.53,.076,.278)*smoothstep(.755,.845,moss.b)*detail;
  break;
 }
 case 62: {
  float band=fract(.035*h-.154*uTime+dot(vWorld.xz,vec2(.011,.002)));
  float pulse=smoothstep(.63,.94,band)*(1.-smoothstep(.94,1.,band));
  rgb=mix(c*vec3(.526,.51,.57),mix(c,vec3(.99,.79,.41),pulse)*(.99+.85*pulse),.27+night*.73);
  break;
 }
 case 64: {
  vec2 f=abs(fract(uv*vec2(5.,12.))-.5);
  float g=f.x+f.y;
  float border=abs(uv.y-.5);
  float gilt=step(.381,g)*step(g,.46)+step(g,.154);
  gilt=max(gilt,step(.409,border)*step(.36,fract(uv.y*35.)));
  vec3 gold=vec3(.991,.763,.347);
  float fold=.941+.088*cos(uv.x*48.)+.133*sin(uv.x*17.);
  rgb=mix(c,gold,.72*gilt*(1.-smoothstep(13.,29.,dist)))*fold*(.365+light*.84+lamps*.54);
  rgb+=gold*(.073*pow(1.+sin(uv.x*21.),2.)+gilt*fres*.16);
  break;
 }
 case 65: {
  vec4 tile=texture2D(uFestival,vec2(uv.x,(1.+uv.y)/3.));
  if(tile.a<.36)discard;
  vec3 gilt=vec3(.92,.49,.078)*smoothstep(.75,.98,tile.r)*smoothstep(.48,.77,tile.g);
  rgb=tile.rgb*c*(.507+.84*light+.35*lamps+night*.284);
  rgb+=gilt*(.11+fres*.31+spec);
  break;
 }
 case 58: {
  vec2 p=uv;
  float head=1.-smoothstep(.091,.106,length((p-vec2(.612,.48))*vec2(1.26,1.)));
  float shoulders=(1.-smoothstep(.17,.205,length((p-vec2(.602,.207))*vec2(1.,.47))))*step(p.y,.379);
  float seat=(1.-smoothstep(.096,.124,abs(p.x-.747)))*step(p.y,.418);
  float frame=step(.039,abs(p.x-.077))*step(.023,abs(p.x-.913))*step(p.y,.912);
  vec3 inside=mix(vec3(.05,.12,.16),vec3(.53,.63,.61),smoothstep(.065,.88,p.y));
  inside*=.36+.64*night;
  inside*=1.-.815*max(seat,max(shoulders,head));
  inside+=vec3(1.,.87,.61)*step(.809,p.y)*(.25+.77*night);
  vec3 reflection=skyColor(normalize(r+vec3(0.,.129,0.)));
  rgb=mix(vec3(.044,.083,.104),inside*.6+reflection*(.142+.517*fres)+lamps*.264,frame);
  rgb+=uLight*spec*.49;
  break;
 }
 case 72: {
  vec2 tread=uv;
  float across=abs(tread.y-.5);
  float blocks=fract(tread.x*47.+across*1.65);
  float grooves=smoothstep(.063,.019,abs(across-.18))+smoothstep(.027,.009,abs(across));
  float cuts=smoothstep(.37,.497,abs(blocks-.5))*(1.-smoothstep(.014,.046,fwidth(tread.x)));
  vec3 response=vec3(.54)+light*.62+street*.43;
  rgb=c*response*(1.-.42*grooves-.36*cuts)+.028*env(r)*(.63+.942*uWet)+.046*fres;
  break;
 }
 case 73: {
  rgb=c*(.61+light*.48)+env(r)*(.22+.51*fres)+spec*1.39;
  rgb+=vec3(.171,.121,.103)*pow(max(0.,1.-abs(n.y-.432)),12.);
  break;
 }
 case 75: {
  vec3 q=vWorld-vec3(0.,0.,-1520.);
  float grain=texture2D(uNoise,vec2(q.x+q.z,q.y)*.329).g;
  float topLight=exp(-abs(q.y-4.74))+.52*exp(-abs(q.y-.48));
  vec3 rim=vec3(.016,.323,.343)*smoothstep(-3.,8.,q.x)+vec3(.643,.123,.012)*smoothstep(-1.,-9.,q.x);
  vec3 studio=vec3(.372,.436,.47)*(.88+up*.56)+vec3(.346,.494,.549)*topLight+rim*(.34+topLight);
  float strip=pow(max(0.,1.-abs(abs(r.y)-.467)),21.);
  rgb=c*(studio+grain*.138)+(.039+.121*fres+strip*.139)*(studio+rim);
  rgb*=.612+.388*smoothstep(.04,.83,h);
  break;
 }
 case 56: case 57: {
  vec4 sign=texture2D(uWay,uv);
  if(sign.a<.36)discard;
  rgb=sign.rgb*c*(id==57?vec3(1.03+.28*night):.27+.83*light+.32*lamps);
  break;
 }
 case 49: case 54: {
  vec4 decal=texture2D(uPrint,uv);
  if(decal.a<.31)discard;
  rgb=decal.rgb*c*(id==54?vec3(1.1+.32*night):.34+.74*light+.19*lamps);
  break;
 }
 case 48: {
  float grain=texture2D(uNoise,vec2(dot(vWorld.xz,vec2(.23)),vWorld.y*.11)).r;
  float panel=fract(uv.x*3.41);
  float fade=1.-smoothstep(55.,147.,dist);
  float relief=smoothstep(.22,.33,panel)-smoothstep(.74,.87,panel);
  float lip=smoothstep(.73,.81,panel)-smoothstep(.81,.895,panel);
  float edge=min(uv.y,2.86-uv.y);
  float shadow=smoothstep(.027,.23,edge)*.34+.66;
  if(abs(n.y)>.7)shadow=1.;
  rgb=(c*(light+.084)+lamps*.48)*shadow*(.7+.33*grain);
  rgb*=mix(1.,.73+.48*relief+.58*lip,fade);
  rgb+=vec3(.14,.12,.08)*lip*(.39+fres)*fade;
  if(abs(n.z)>.8){
   float cut=abs(uv.x-1.435);
   rgb*=.45+.55*smoothstep(.013,.035,cut);
   if(edge<.067||cut>1.358)rgb+=vec3(.095);
  }
  rgb+=uWet*.092*fres+spec*.3;
  break;
 }
 case 47: {
  rgb=texture2D(uFood,vec2(uv.x,uv.y*.5+.5)).rgb*(.9+.19*night);
  break;
 }
 case 46: {
  rgb=texture2D(uMurals,uv).rgb*(.34+light*.55+lamps*.36);
  break;
 }
${amberSurfaces}
 case 40: {
  float tile=floor(c.r*255.+.5);
  vec2 cell=vec2(mod(tile,2.),3.-floor(mod(tile,8.)*.5));
  vec2 parallax=vec2(dot(v,vec3(n.z,0.,-n.x)),v.y);
  vec2 inner=uv*vec2(.83,.91)+vec2(.085,.045)-parallax*vec2(.083,.043);
  vec2 atlas=(cell+clamp(inner,.015,.985))/vec2(2.,4.);
  vec3 room;
  if(tile>=24.){
   float k=tile-24.;
   vec2 shop=vec2(mod(k,3.),11.-floor(k/3.));
   vec2 recess=clamp(uv*vec2(.86,.934)+vec2(.07,.033)-parallax*vec2(.071,.037),.024,.976);
   room=texture2D(uInside,(shop+recess)*vec2(1./3.,235./4074.)).rgb;
  }else if(tile<8.)room=texture2D(uInside,vec2(atlas.x,(2820.+1254.*atlas.y)/4074.)).rgb;
  else room=texture2D(uGalleria,vec2(atlas.x,atlas.y*.5+(tile<16.?.5:0.))).rgb;
  vec2 edge=abs(uv-.5)*2.;
  room*=1.-.32*smoothstep(.84,1.,max(edge.x,edge.y));
  rgb=mix(room*(.84+.22*night),env(r),.044+.61*fres)+lamps*.28;
  rgb+=vec3(.04,.055,.06)*step(.92,fract(uv.x*3.1+uv.y*.43));
  break;
 }
 case 41: {
  float stripe=step(.55,fract(uv.x*1.46));
  rgb=mix(c,vec3(.98,.91,.74),stripe)*(.2+.64*light);
  rgb*=.89+.11*cos(uv.x*18.35);
  break;
 }
 case 42: {
  vec2 tc=vWorld.xz*2.;
  vec2 pattern=abs(fract(tc)-.5);
  float edge=max(pattern.x,pattern.y);
  float diamonds=1.-smoothstep(.29,.34,pattern.x+pattern.y);
  vec3 enamel=mix(vec3(.92,.8,.63),c,diamonds+.4*step(.42,edge));
  enamel*=mix(.88,1.,hash(floor(tc)));
  enamel=mix(enamel,c*.92,.39*smoothstep(18.,45.,dist));
  vec3 ref=mirrored(skyColor(r),vec2(0.));
  rgb=mix(enamel*(light*.74+vec3(.21,.17,.12)),ref,.14+.25*uWet*fres)+.26*lamps;
  break;
 }
 case 43: {
  float slats=fract(uv.y*7.3);
  float detail=mix(.52,1.,smoothstep(.015,.83,slats));
  rgb=c*(light+.09)*mix(detail,.79,smoothstep(40.,94.,dist));
  break;
 }
 case 44: case 45: {
  vec2 tc=uv*(id==45?vec2(4.,2.7):vec2(2.4,4.8));
  tc.x+=mod(floor(tc.y),2.)*.5;
  vec2 f=fract(tc);
  float shade=id==45?.79+.2*sin(f.x*6.28):.94;
  float tile=step(.055,f.x)*step(.07,f.y);
  shade*=.78+.27*hash(floor(tc));
  rgb=mix((id==45?rgb*.54:light*.69),rgb*shade,tile);
  rgb=mix(rgb,c*light*.88,smoothstep(57.,145.,dist));
  break;
 }
 case 23: case 39: {
  if(id==39){
   float x=abs(uv.x-.5)*2.,t=uv.y;
   float teeth=fract(29.*(t-x*.096)+.16*sin(87.*t));
   if(x>.105&&teeth<x*.32&&dist<125.)discard;
   c*=.72+.28*teeth+.14*(1.-x);
  }
  rgb=(amb*1.13+direct*1.15+vec3(.065,.084,.038))*c*(.69+.31*up);
  break;
 }
 case 80: case 81: case 82: case 79: {
  vec3 tex=texture2D(uGelam,vec2(uv.x*.5,uv.y)).rgb;
  if(id==80){
   float lit=smoothstep(.23,.82,length(tex)*.702);
   rgb=tex*(.689+light*.389+night*.13+c.r*.141*lit);
   rgb+=skyColor(r)*(.034+.19*fres)+.36*lamps;
   rgb+=vec3(.101,.038,.006)*lit*lit*night;
  }else if(id==79){
   vec2 f=vec2(h,(vWorld.x+vWorld.z)*9.);
   float raised=.78+.19*sin(f.y)+.091*sin(f.y*2.13+f.x);
   rgb=c*tex*(light+.293+lamps*.39)*raised;
  }else if(id==82){
   float lit=smoothstep(.521,.811,max(tex.r,tex.g));
   rgb=tex*(.394+light*.54+lamps*.41+vec3(.281,.281,.211)*night+lit*c.r*(.337+.267*night));
  }else{
   rgb=c*tex*(light+.179+lamps*.47);
   rgb*=.787+.213*smoothstep(.13,.88,h);
  }
  break;
 }
 case 105: {
  vec2 q=vec2(vWorld.x+vWorld.z,h);
  vec3 patina=texture2D(uNoise,q*vec2(.41,.214)).rgb;
  float grit=texture2D(uNoise,q*1.85).g;
  float wear=.79+patina.r*.172+grit*.214;
  float wash=1.-.115*smoothstep(.55,.8,patina.g)*smoothstep(2.4,.23,h);
  rgb=c*(.841*light+vec3(.201,.189,.174)+lamps*.64)*wear*wash;
  rgb*=1.-.415*ao*(1.-smoothstep(.17,1.6,h));
  break;
 }
 case 83: {
  vec2 tile=vWorld.xz*vec2(2.48,4.96);
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 f=abs(fract(tile)-.5);
  float joint=smoothstep(.43,.498,max(f.x,.99*f.y));
  float wear=texture2D(uNoise,vWorld.xz*.137).r;
  float paver=.82+.217*hash(floor(tile))+.173*wear-.42*joint;
  rgb=(c*light+lamps*.41)*mix(paver,.941,smoothstep(11.,43.,dist));
  vec3 sheen=mirrored(skyColor(r),vec2(wear-.5,.73*wear-.303)*.009);
  float wet=uWet*(.465+.535*smoothstep(.14,.624,wear));
  rgb=mix(rgb,sheen,.036+wet*(.253+.487*fres));
  rgb*=1.-.59*ao;
  if(abs(vWorld.x+40.)<8.54&&abs(vWorld.z+200.)<69.82){
   // Coloured pools slide down Lantern Lane in time with the roof.
   float wash=1.-smoothstep(5.9,8.5,abs(vWorld.x+40.1));
   float phase=uTime*.38+vWorld.z*.076+vWorld.x*.033;
   float strobe=pow(.51+.49*sin(1.9*phase+vWorld.x*.358),4.);
   vec3 lamp=.57+.52*cos(phase+vec3(.81,3.36,5.06));
   rgb+=lamp*c*wash*(night+.553*uDusk)*(.196+.283*strobe);
  }
  break;
 }
 case 89: {
  float ref=dot(env(r),vec3(.36,.49,.15));
  float stripe=.57+.37*cos(13.*r.y+3.*r.x)+.076*sin(73.*r.y);
  float gilt=.72*ref+.55*stripe+.284+.32*fres+night*.18;
  rgb=c*(gilt+light*.242)+vec3(1.,.811,.419)*(.16*pow(stripe,7.)+2.37*spec);
  break;
 }
 case 92: {
  // Glazed tiles with matte grout. Fade the joint at grazing angles.
  vec3 normal=abs(n);
  vec2 q=(normal.y>max(normal.x,normal.z)?vWorld.xz:normal.x>normal.z?vWorld.zy:vWorld.xy)*11.75;
  vec2 f=abs(fract(q)-.5);
  float grain=hash(floor(q));
  float amount=1.-smoothstep(.09,.84,max(fwidth(q.x),fwidth(q.y)));
  float grout=smoothstep(.441,.492,max(f.x,f.y));
  vec3 tile=c*(.92+grain*.154);
  tile=mix(mix(c,vec3(.599,.481,.371),.054),mix(tile,vec3(.685,.623,.481),grout),amount);
  rgb=tile*(.798*light+vec3(.27,.213,.183))+(env(r)*(.039+.13*fres)+spec*.28*uDay)*(1.-grout*amount);
  break;
 }
 case 91: {
  vec2 q=vWorld.xz+vec2(.82,.59)*vWorld.y;
  vec3 grit=texture2D(uNoise,q*.862).rgb;
  float crust=texture2D(uNoise,q*.143+grit.bb*.011).g;
  float growth=smoothstep(.543,.773,crust*.76+grit.g*.24);
  float band=1.-smoothstep(-1.711,-1.41,h);
  vec3 stone=c*(.81+(grit.b-.5)*.38+crust*.44);
  stone=mix(stone,vec3(.277,.318,.129)*(grit.g+.4),growth*.84);
  rgb=stone*(light*.808+.137)*(1.-.36*band);
  rgb+=env(r)*(.024+.083*band+.085*fres)+vec3(.175,.153,.124)*spec;
  break;
 }
 case 90: {
  float edge=.5+.5*cos((vWorld.x+vWorld.z)*51.);
  float groove=mix(.62+.38*edge,.85,smoothstep(7.,33.,dist));
  float rail=mod(h-.34,6.);
  float bounce=1.-smoothstep(.13,1.75,min(rail,6.-rail));
  rgb=c*(.68*light+vec3(.397,.266,.231)+bounce*vec3(.85,.42,.19))*groove;
  rgb+=env(r)*(.048+.181*fres);
  break;
 }
 case 84: {
  vec2 q=vec2(vWorld.x+vWorld.z,h)*2.95;
  vec2 f=fract(q)-.5;
  float lattice=min(abs(f.x)+abs(f.y),max(abs(f.x),abs(f.y))*1.4);
  float cut=smoothstep(.41,.471,lattice)*(1.-smoothstep(.556,.657,lattice));
  cut=mix(cut,.51,smoothstep(.11,.74,max(fwidth(q.x),fwidth(q.y))));
  rgb=mix(vec3(.131,.117,.062)+vec3(.981,.645,.241)*night,c*(light+.18),cut);
  break;
 }
 case 77: {
  vec3 casement=texture2D(uFestival,vec2(uv.x,uv.y/3.)).rgb;
  vec2 pane=fract(uv*vec2(3.,2.));
  float inner=(1.-smoothstep(.131,.259,abs(pane.x-.5)))*smoothstep(.04,.25,pane.y)*(1.-smoothstep(.69,.953,pane.y));
  float warm=smoothstep(.039,.385,casement.g-.433*casement.b)*smoothstep(.032,.413,casement.r-.701*casement.b);
  float glass=1.-step(.5,uv.y)*step(.34,uv.x)*step(uv.x,.66);
  float lightOn=step(.642,c.r+.129*night+.09*uDusk);
  float open=lightOn*glass*inner*(.83*night+.283*uDusk)*(.51+.58*c.g);
  rgb=casement*(.081+.88*light+lamps*.36);
  rgb+=vec3(.202,.118,.059)*casement*(night+.558*uDusk)*(c.g+.041);
  rgb+=vec3(.931,.513,.109)*warm*open;
  rgb+=skyColor(r)*(.006+inner*.043)*(.23+.737*fres);
  break;
 }
 case 76: {
  float ph=mod(uTime+floor(uv.x)*.001,22.);
  bool walk=ph<11.;
  float glyph=walk?13.+floor(mod(ph*4.5,3.)):12.;
  float left=walk?ceil(11.-ph):0.;
  bool timer=uv.y<.5;
  vec2 cell=vec2(timer?left:glyph,0.);
  vec2 tile=vec2(fract(uv.x),fract(uv.y*2.))*.936+.032;
  vec3 diode=texture2D(uWay,(cell+tile)/vec2(16.,32.)).rgb;
  float dim=timer&&!walk?.012:!timer&&walk&&ph>7.?step(.22,fract(ph*1.69))*.81+.19:1.;
  rgb=diode*(1.31+.51*night)*dim;
  break;
 }
 case 25: case 26: {
  float ph=mod(uTime+floor(uv.x)*.001,22.);
  if(id==26)ph=mod(ph+11.,22.);
  float which=ph<9.?0.:ph<11.?1.:2.;
  vec2 local=fract(uv)*2.-1.;
  float rr=dot(local,local);
  float on=1.-step(.4,abs(which-floor(uv.y)));
  float lens=1.-smoothstep(.73,1.03,rr);
  float gridFilter=1.-.14*(1.-smoothstep(4.,15.,dist))*sin(local.x*49.)*cos(local.y*47.);
  rgb=mix(vec3(.016,.022,.033),c*(.127+on*(1.35+.86*night+.48*max(0.,1.-rr)))*gridFilter,lens);
  rgb+=vec3(.085,.127,.148)*lens*(1.-on)*max(0.,local.y);
  break;
 }
 #endif
 #endif
 default: rgb+=lamps*.6; break;
 }
 if(night>.013&&vWorld.x>337.&&vWorld.z>946.){
  vec3 rel=vWorld-vec3(911.,48.795,1532.);
  vec2 axis=vec2(cos(uTime*.539),-sin(uTime*.539));
  float behind=abs(dot(rel.xz,axis));
  float radial=length(vec2(dot(rel.xz,axis.yx*vec2(1.,-1.)),rel.y+.069*behind));
  float radius=1.42+.061*behind;
  float spot=1.-smoothstep(.21*radius,radius,radial);
  spot*=smoothstep(6.,26.,behind)*(1.-smoothstep(240.,616.,behind));
  rgb+=night*spot*(.18+.28*c)*vec3(1.,.873,.623);
 }
 if(uAlert>.01){
  vec3 patrol=responseLight(vWorld,n,uTime,uDay);
  rgb+=patrol*(.182+.582*c+.081*rgb+.082*fres*uWet);
 }
 float density=(.00065+.00032*night+.0003*uDusk+.0014*uRain)*uFog;
 float fog=1.-exp(-max(0.,dist-28.)*density);
 vec3 haze=mix(uHorizon,skyColor(-v),.36);
 rgb=mix(rgb,haze*.89,fog*.94);
 gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
}`
export const quadVertex=`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const bloomFragment=`
uniform sampler2D source;
uniform vec2 stride;
uniform float threshold;
varying vec2 vUv;
vec3 get(vec2 v){vec3 c=texture2D(source,v).rgb;return c*smoothstep(threshold-.16,threshold+.21,max(max(c.r,c.g),c.b));}
void main(){
 if(threshold< -2.){
  vec2 diagonal=vec2(-stride.x,stride.y);
  vec3 avg=texture2D(source,vUv).rgb+texture2D(source,vUv+stride).rgb+texture2D(source,vUv-stride).rgb;
  avg+=texture2D(source,vUv+diagonal).rgb+texture2D(source,vUv-diagonal).rgb;
  gl_FragColor=vec4(.2*avg,1.);
  return;
 }
 vec3 a=get(vUv)*.22;
 a+=(get(vUv+stride*1.38)+get(vUv-stride*1.38))*.25;
 a+=(get(vUv+stride*3.23)+get(vUv-stride*3.23))*.11;
 a+=(get(vUv+stride*5.48)+get(vUv-stride*5.48))*.03;
 gl_FragColor=vec4(a,1.);
}`
export const postFragment=`
uniform sampler2D source,bloom,zMap,wide;
uniform vec2 optics;
uniform vec4 lens;
uniform float quality,aoAmount;
uniform vec2 resolution;
uniform float time,strength,damage,speed,rain,grade;
varying vec2 vUv;
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 positionAt(vec2 uv){
 float depth=textureLod(zMap,uv,0.).x;
 float z=1./mix(lens.z,lens.w,depth);
 return vec3((uv-.5)*lens.xy,-1.)*z;
}
// Reconstruct the normal from neighbours on the same surface. Taking the
// shorter derivative on each axis avoids a dark rim on distant silhouettes.
float contact(vec2 uv){
 vec3 p=positionAt(uv);float z=-p.z;
 if(z>84.||z<.27)return 0.;
 vec2 dx=vec2(1./resolution.x,0.),dy=vec2(0.,1./resolution.y);
 vec3 l=p-positionAt(uv-dx),r=positionAt(uv+dx)-p;
 vec3 u=positionAt(uv+dy)-p,d=p-positionAt(uv-dy);
 vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(u.z)<abs(d.z)?u:d));
 float a=random(floor(gl_FragCoord.xy))*.79;
 vec2 ring=vec2(cos(a),sin(a));
 float size=clamp(.103*z,.28,1.32);
 vec2 reach=min(37./resolution,(size/z)/lens.xy);
 float acc=0.;
 for(int i=0;i<10;i++){
  float t=(float(i)+.57)*.1;
  vec3 ray=positionAt(uv+ring*(t*t*.844+.156)*reach)-p;
  float len=length(ray);
  float horizon=max(0.,(dot(ray,n)-(.002+.00036*z))/max(.0001,len)-.087);
  acc+=horizon*(1.-smoothstep(.12*size,size,len));
  ring=vec2(-.73737*ring.x-.67549*ring.y,.67549*ring.x-.73737*ring.y);
 }
 return min(.47,.187*acc)*(1.-smoothstep(42.,84.,z));
}
float luma(vec3 c){return dot(min(vec3(1.24),c),vec3(.272,.601,.127));}
vec3 aa(vec2 uv){
 vec2 d=1./resolution;
 vec3 c=texture2D(source,uv).rgb;
 vec3 n=texture2D(source,uv+vec2(0.,d.y)).rgb,s=texture2D(source,uv-vec2(0.,d.y)).rgb;
 vec3 w=texture2D(source,uv-vec2(d.x,0.)).rgb,e=texture2D(source,uv+vec2(d.x,0.)).rgb;
 float a=luma(c),ln=luma(n),ls=luma(s),lw=luma(w),le=luma(e);
 float lo=min(a,min(min(ln,ls),min(lw,le))),hi=max(a,max(max(ln,ls),max(lw,le)));
 float diff=hi-lo;
 if(diff<max(.049,hi*.12))return c;
 vec3 mean=(n+s+w+e)*.25;
 float blend=smoothstep(.121,.69,abs(a-luma(mean))/diff);
 if(quality<.5)return mix(c,mean,blend*.41);
 float nw=luma(texture2D(source,uv+vec2(-d.x,d.y)).rgb);
 float ne=luma(texture2D(source,uv+d).rgb);
 float sw=luma(texture2D(source,uv-d).rgb);
 float se=luma(texture2D(source,uv+vec2(d.x,-d.y)).rgb);
 vec2 axis=vec2(sw+se-nw-ne+2.*(ls-ln),ne+se-nw-sw+2.*(le-lw));
 vec2 dir=clamp(axis/(min(abs(axis.x),abs(axis.y))+.18*diff+.035),-5.,5.)*d;
 vec3 soft=(texture2D(source,uv-dir*.167).rgb+texture2D(source,uv+dir*.167).rgb)*.5;
 vec3 farPair=(texture2D(source,uv-dir*.5).rgb+texture2D(source,uv+dir*.5).rgb)*.5;
 vec3 smoothColor=(farPair+soft)*.5;
 float val=luma(smoothColor);
 if(val<lo||val>hi||abs(val-a)>.58*diff)smoothColor=soft;
 return mix(mix(c,smoothColor,.897),mean,.465*blend);
}
// Photographic defocus, in image-height units. A disc integrates radiance
// only from surfaces whose own circle of confusion can reach this pixel.
float defocus(float invZ){
 float coc=abs(1.-optics.x*invZ);
 return min(.021,.022*optics.y*max(0.,coc-.076));
}
vec3 aperture(vec2 pt,vec3 center){
 float invZ=mix(lens.z,lens.w,textureLod(zMap,pt,0.).r);
 float rad=defocus(invZ);
 if(rad*resolution.y<.48)return center;
 float phase=random(floor(gl_FragCoord.xy))*.583;
 vec2 dir=vec2(cos(phase),sin(phase));
 vec2 size=vec2(rad*resolution.y/resolution.x,rad);
 bool diffuse=rad*resolution.y>6.;
 int count=quality>1.5?36:(quality>.5?24:12);
 vec3 sum=center;
 float taps=1.;
 for(int i=0;i<36;i++){
  if(i>=count)break;
  float k=sqrt((float(i)+.612)/float(count));
  vec2 addr=pt+dir*size*k;
  float z=mix(lens.z,lens.w,textureLod(zMap,addr,0.).r);
  float blur=defocus(z);
  float accept=smoothstep(.62,1.085,blur/max(.000001,k*rad));
  vec3 col=diffuse?textureLod(wide,addr,0.).rgb:textureLod(source,addr,0.).rgb;
  // Weight small bright highlights as light rather than painted colour.
  float f=accept*(.82+1.14*smoothstep(.62,1.17,luma(col)));
  sum+=col*f;taps+=f;
  dir=vec2(-.73737*dir.x-.67549*dir.y,.67549*dir.x-.73737*dir.y);
 }
 return mix(center,sum/taps,smoothstep(.48,1.97,rad*resolution.y));
}
void main(){
 vec2 q=vUv-.5;float r=dot(q,q);
 vec3 c=aa(vUv);
 if(aoAmount>.001)c*=1.-aoAmount*contact(vUv);
 if(optics.x>0.&&optics.y>0.)c=aperture(vUv,c);
 if(speed>.03){
  vec2 a=q*speed*r*.036;
  c=mix(c,(texture2D(source,vUv-a).rgb+texture2D(source,vUv-a*2.).rgb+texture2D(source,vUv-a*3.).rgb)/3.,min(.57,r*speed*1.9));
 }
 c+=texture2D(bloom,vUv).rgb*strength;
 c=max(vec3(0.),(c-.36)*1.07+.37);
 c+=vec3(-.011,.007,.012)*(1.-smoothstep(.0,.38,c.r));
 c=mix(c,vec3(dot(c,vec3(.23,.62,.15))),-.095);
 if(grade==1.)c=c*vec3(1.15,1.,.84)+vec3(.018,.005,.04);
 if(grade==2.)c=c*vec3(.93,.99,1.15)+vec3(.04,.012,.052);
 if(grade==3.)c=vec3(dot(c,vec3(.299,.587,.114)))*1.1;
 if(grade==4.)c=c.bgr*vec3(.9,.78,1.3)+vec3(.14,.015,.12);
 c*=1.03-r*.53;
 // Gently roll off highlights so fine patterns survive in bright signage.
 vec3 excess=max(vec3(0.),c-.805);
 c=min(c,vec3(.805))+excess/(1.+excess*3.36);
 c+=vec3(.76,.014,.001)*damage*r*1.94;
 c+=(random(gl_FragCoord.xy+mod(floor(time*15.),20.))-.5)*.018;
 gl_FragColor=vec4(c,1.);
}`
