import * as T from 'three'
import {streetFunctions,streetVertex} from './helios'
import {Optics,value} from './optics'
import {decodeFinish,pinstripe,Dent} from '../finish'
import {color} from '../geometry'
import {clamp} from '../math'
import {beading} from './beading'
import {lcd} from './kiteDisplay'

export const K={
 coat:210,carbon:211,gloss:212,silver:213,black:214,rubber:215,liner:216,alloy:217,brake:218,head:219,
 tail:220,driving:221,indicator:222,leather:223,display:224,label:225,mesh:226,ceramic:227,glass:228,plate:229,
 policeR:230,policeB:231,decal:232,diffuser:233,cross:234,licence:235,split:236,sky:237,turn:238,accent:239,screen:240,tracer:241,labelMark:242,gauge:243,tread:244,visor:245,rider:246
}
const include=`
varying vec3 panel;
uniform vec4 bruises,signals,options;
uniform vec2 lining;
uniform vec3 coat,fillet;
`
const vertex=include+streetVertex.replace('pigment=tint;',`
 pigment=tint;
 panel=position;
 #ifndef ROTATING
 vec2 blend=mix(bruises.xy,bruises.zw,smoothstep(-.67,.67,p.z));
 float strength=mix(blend.x,blend.y,smoothstep(-.57,.57,p.x));
 if(strength>.0){
  float k=smoothstep(1.47,2.296,abs(p.z));
  float f=smoothstep(.839,1.025,abs(p.x));
  float bruise=strength*(k*.77+.23*f);
  p.z-=sign(p.z)*bruise*(.154+.018*sin(p.x*21.));
  p.y+=bruise*.048*cos(23.*p.x+21.*p.y);
  p.x-=sign(p.x)*bruise*.068;
  n.x+=bruise*.366*sin(21.*p.x+16.*p.y);
 }
 #endif
`).replace('projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)')
const finish=include+streetFunctions+beading+lcd+`
uniform sampler2D words;
uniform sampler2D riders;
uniform float frameCode;
float stripe(float x,float a,float width){
 float d=fwidth(x)*.531+.0002;
 return 1.-smoothstep(width-d,width+d,abs(x-a));
}
float motif(vec3 p,vec3 n){
 int i=int(options.y+.1);
 float x=abs(p.x),z=p.z,y=p.y;
 float high=smoothstep(.382,.529,y);
 float edge=smoothstep(.53,.84,x);
 if(i==1)return high*(stripe(x,.141,.068)+stripe(x,.24,.007));
 if(i==2)return edge*stripe(y+.139*sin(z*1.94-1.97),.486,.056);
 if(i==3){
  float wave=.09*cos(z*4.720)+.081*sin(z*7.17);
  return stripe(y-.183*z-wave,.531,.027)*edge;
 }
 if(i==4){
  float d=abs(z-.263)-1.1*abs(y-.463);
  return smoothstep(.32,.61,y)*edge*stripe(d,.119,.057);
 }
 if(i==5)return edge*step(.5,mod(floor(z*6.5)+floor(y*6.5),2.))*(1.-smoothstep(.523,.84,y));
 vec2 point=vec2(z-.42,y-.63);
 float angle=atan(point.x,point.y+.00001);
 if(i==6){
  float petal=.43*pow(abs(sin(2.5*angle)),.62);
  return edge*stripe(length(point),petal,.056);
 }
 if(i==7){
  float map=fract((x+y+fb(vec2(z,y*2.)))*7.);
  return step(.889,map);
 }
 return .0;
}
vec3 garage(vec3 w,vec3 v,float r){
 vec3 outdoors=reflectSky(v,r);
 if(planar<.5&&r<.316&&v.y>.0)outdoors=highSky(v,1.+r*9.);
 vec3 base=mix(vec3(.023,.027,.038)*(.59+.54*day),outdoors,smoothstep(-.17,.07,v.y));
 vec3 sampleCity=reflectedCity(w,v,r,base,.953);
 // Softboxes approximate the extended sunlit sky and continuous rail
 // luminaires which are thinner than one texel in a cube reflection.
 float soft=exp(-sqr((v.y-.069)/(.033+r*.142)));
 vec3 cityLight=vec3(.124,.184,.251)*(.336+.664*day);
 sampleCity+=soft*cityLight*(1.-r);
 return sampleCity;
}
void main(){
 clipMirror();
 vec3 w=worldPoint,V=cameraPosition-w;
 float distanceToEye=length(V);
 V/=distanceToEye;
 vec3 n=normalize(worldNormal);
 float cNV=dot(n,V);
 if(cNV<.0)n=-n;
 float nv=abs(cNV),edge=power5(1.-nv);
 vec3 ref=reflect(-V,n);
 int k=int(finishCode+.5);
 vec3 base=linearInk(pigment),emit=vec3(0.);
 float rough=.468,ks=.038,metal=0.,ao=1.,visibility=1.;
 float night=1.-day;
 vec2 uv=coord;
 #ifdef WINDOWS
  bool front=k==240;
  bool interior=washer.y>.5;
  float deposition=interior?washer.w:max(rain*.872,smoothstep(.681,.953,wet)*.313);
  vec4 drops=vec4(0.);
  if(deposition>.013&&distanceToEye<11.)drops=drizzle(uv,front,deposition);
  if(interior){
   // Inside, only draw the water layer. Dry glass has no veil over the road.
   float density=drops.z;
   if(density<.007)discard;
   float lit=clamp(drops.w/max(.03,density),.0,1.25);
   vec3 glint=vec3(.113,.148,.174)*(.04+day)+vec3(.893,1.,1.)*(.273+.47*day)*lit;
   glint+=lamp(w,n,V,.219,1.)*.21;
   gl_FragColor=vec4(glint,sat(density*.38+drops.w*.56));return;
  }
  vec3 reflectance=garage(w,normalize(ref+.33*vec3(drops.x,drops.y,drops.y*.36)),.059);
  float opacity=.514+edge*.44;
  vec3 tint=base*hemi(n)*.195;
  float screen=k==237?1.:0.;
  opacity+=screen*.137;
  vec3 mirror=reflectance*(.219+.781*edge)*vec3(.793,.94,1.);
  float shade=shadeAt(w,n);
  vec3 sun=spec(n,V,.108,vec3(.058))*sunlight*shade;
  vec3 col=tint+mirror+sun+lamp(w,n,V,.123,1.)*.043;
  col+=vec3(.74,.874,1.)*(.142+.436*day)*drops.w;
  gl_FragColor=vec4(fog(col,-V,distanceToEye,w.y),opacity);
  return;
 #else
 // The inward-facing shell has an upholstered lining. Keep rain off the
 // headliner, door sill, knobs and underside of the A pillars.
 bool trim=lining.x>0.?panel.z>lining.y&&abs(panel.x)<lining.x:
   panel.y>1.075||(abs(panel.x)>.583&&panel.z>-.776&&panel.y<.838);
 if(k==210&&washer.y>.5&&trim){
  k=223;base=vec3(.017,.021,.027);
 }
 if(k==210){
  vec3 chroma=linearInk(coat);
  if(options.y>.5)chroma=mix(chroma,linearInk(fillet),motif(panel,n));
  rough=options.x==1.?.432:.127;
  if(options.x==2.)chroma=mix(chroma,chroma.zxy,.771*pow(1.-nv,1.427));
  // Base colour, metal flakes aligned with the primer and a smooth
  // dielectric clear coat have different roughness lobes.
  float flakes=hash21(floor(vec2(panel.x+.587*panel.z,panel.y+.217*panel.z)*782.));
  float fade=1.-smoothstep(.99,5.45,distanceToEye);
  float glow=pow(max(0.,flakes),19.)*fade*(options.x==3.?.854:.146);
  vec3 nn=normalize(n+vec3(flakes-.5,0.,.5-flakes)*glow*.228);
  float shade=shadeAt(w,n);
  float gloss=options.x==1.?.551:1.;
  float ground=.61+.39*smoothstep(.12,.61,panel.y);
  float matte=step(.42,rough);
  vec4 dew=vec4(.0);
  float load=max(.831*rain,.414*smoothstep(.59,.987,wet));
  if(load>.041&&distanceToEye<7.1&&planar<.5&&(washer.y<.5||panel.z<-.89)){
   vec2 place=vec2(panel.x+panel.y*.639,panel.z+.861*panel.y);
   dew=droplets(place*88.,load*(.42+.58*sat(.52+n.y)),0.);
  }
  vec3 wetNormal=normalize(ref+vec3(dew.x,dew.y*.908,dew.y)*.296);
  vec3 bounce=garage(w,wetNormal,rough);
  // The clear top coat catches strips of sky between the towers. The
  // translucent base is darker on the flanks and at the lower sills.
  float curve=sat(.33+n.y*.794);
  float under=smoothstep(.082,.537,panel.y);
  float volume=.828+.17*curve+.067*under;
  float shoulder=sat(1.-nv);
  vec3 pigmentEdge=chroma*chroma;
  chroma=mix(chroma,pigmentEdge,.149*(1.-matte)+.044*shoulder);
  chroma*=volume*mix(.846,1.,under);
  vec3 direct=sunDiffuse(n,shade);
  vec3 lamps=lamp(w,n,V,rough,1.)+headlights(w,n);
  vec3 flake=chroma*.311*spec(nn,V,.311,chroma*.674+vec3(.023));
  vec3 col=chroma*(.04+hemi(n)*.99+direct*.871+lamps*.829)*ground;
  col*=.847+.197*pow(nv,.7);
  col*=1.-smoothstep(.226,.977,1.-nv)*.212;
  col+=shade*sunlight*(flake+gloss*spec(n,V,rough,vec3(.06)));
  float eff=.087+.854*pow(1.-nv,2.781);
  float skySoft=pow(max(.0,dot(ref,normalize(vec3(.21,.59,-.775)))),8.);
  float edgeSoft=exp(-sqr((ref.y-.36)/.041));
  vec3 wash=vec3(.63,.86,1.)*(.274*skySoft+.199*edgeSoft)*(.42+.58*day);
  col*=.927;
  vec3 openSky=normalize(vec3(.184,.635,-.681));
  vec3 lightStrip=vec3(.739,.896,1.)*exp(-sqr((ref.y-.321)/.016))*(.229+.771*day);
  float horizon=exp(-sqr((ref.y-.014)/.072));
  float pigmentDepth=1.-smoothstep(.312,.921,nv);
  vec3 metalBand=(chroma*(.31+.661*curve)+vec3(.031))*horizon;
  metalBand*=.26+.74*smoothstep(.14,.65,dot(ref,openSky)+.33);
  col+=metalBand*(.14+.289*gloss)*(.33+.87*day);
  col+=lightStrip*(.056+.112*pigmentDepth)*gloss;
  col+=dew.w*(.217+.32*day)*vec3(.831,.941,1.);
  col*=1.-dew.z*.17;
  col+=gloss*(wash+bounce*.092)*(1.-.72*ground*nv);
  col+=bounce*(eff+chroma*(.241+.263*shoulder+.293*step(2.5,options.x)))*gloss;
  col+=glow*(bounce*.11+.262*direct)*(.264+chroma);
  col+=lamps*.042*gloss;
  gl_FragColor=vec4(fog(col,-V,distanceToEye,w.y),frameCode);
  return;
 }
 if(k==211){
  vec2 m=mat2(.8,-.6,.6,.8)*vec2(panel.x+.451*panel.z,panel.y-.98*panel.z)*326.;
  float f=step(1.,mod(floor(m.x)+floor(m.y),2.));
  float v=abs(fract(mix(m.x,m.y,f))-.5);
  float carbon=1.1+.59*f-1.22*v;
  base*=mix(1.,carbon,1.-smoothstep(.35,1.3,fwidth(v)+.157*distanceToEye));
  rough=.264;ks=.047;metal=.275;
 }else if(k==212||k==227){rough=k==212?.14:.257;metal=.422;ks=.057;}
 else if(k==213||k==217){metal=.881;rough=k==213?.139:.263;}
 else if(k==214||k==233){rough=.531;metal=.294;ao=k==233?.654:.771;}
 else if(k==246){
  base*=linearInk(texture2D(riders,uv).rgb);emit=base*(.19+.132*night);rough=.632;
 }else if(k==223){
  vec2 leather=vec2(panel.x+panel.z*.57,panel.y-panel.z*.62);
  float grain=fb(leather*536.)-.5;
  float fabric=1.-smoothstep(.0018,.0067,length(fwidth(leather)));
  rough=.436+grain*.146;
  base*=.969+.064*fb(panel.xy*97.)+fabric*grain*.34;
  ao=.739;
  emit=washer.y*vec3(.018,.029,.051)*(.23+.772*abs(n.x))*(.43+.57*day)*pow(1.-nv,1.61);
 }else if(k==243){
  base=vec3(.004,.007,.009);ks=.027;rough=.218;emit=bikeDash(uv);
 }else if(k==244){
  float d=(uv.y-.5)*2.;
  float side=abs(d);
  float a=fract(uv.x*23.+.615*side+.122*side*side+step(.0,d)*.5);
  float t=fract(uv.x*23.+.821*side+step(.0,d)*.5-.445);
  float sipe=smoothstep(.05,.15,side)*(1.-smoothstep(.534,.672,side));
  float fine=1.-smoothstep(.002,.0074,fwidth(uv.x));
  float cut=(1.-smoothstep(.013,.039,abs(a-.5)))*sipe;
  cut+=.666*(1.-smoothstep(.014,.034,abs(t-.5)))*smoothstep(.257,.33,side)*(1.-smoothstep(.45,.51,side));
  float wear=.5+.5*smoothstep(.47,.89,side);
  base*=.92-.41*wear-.39*cut*fine+.112*fb(uv*vec2(622.,109.));
  rough=.464+.107*wear+.15*cut;ks=.027;
 }else if(k==245){
  float rim=1.-nv;
  base=mix(vec3(.019,.031,.064),vec3(.051,.233,.354),rim*rim);
  rough=.083;metal=.643;ks=.139;
 }else if(k==215||k==216){
  rough=.716;ks=.021;
  if(k==215){
   float tread=abs(panel.x);
   float fine=1.-smoothstep(.031,.065,fwidth(uv.x));
   float groove=.4+.6*smoothstep(.06,.129,abs(fract(uv.x*74.+.778*sin(uv.y*6.281))-.5));
   float wear=1.-step(.47,abs(fract(uv.y*5.37)-.5));
   base*=mix(1.,groove*(.511+.489*wear),fine);
  }
  if(k==216)ao=.24;
 }else if(k==218){
  metal=.663;rough=.326;
  vec2 v=panel.yz;float r=length(v),t=atan(v.y,v.x);
  float d=length((fract(vec2(r*63.,t*4.463+.371*r*63.))-.5)*vec2(1.,2.17));
  base*=.784+.316*sin(r*614.)-.648*(1.-smoothstep(.072,.229,d));
 }else if(k==226){
  vec2 u=vec2((panel.x+panel.z)*46.,panel.y*54.);
  u.x+=.5*mod(floor(u.y),2.);
  float f=smoothstep(.343,.472,length(fract(u)-.5));
  base*=.138+.862*f;metal=.387;rough=.388;
 }else if(k==241){
  float pos=sat(.5-panel.x/.184);
  float on=step(pos,.032+washer.z/88.);
  emit=base*(.03+on*1.477);rough=.278;
  base*=.184;
 }else if(k==242){emit=base*.413;rough=.486;}
 else if(k==224){emit=base*(.714+.616*night);rough=.287;}
 else if(k==225||k==229||k==235||k==232){
  float text=texture2D(words,uv).a;
  if(text<.43)discard;
  emit=base*(k==232?.317:.057+.347*night);
  rough=.42;
 }else if(k==234){
  metal=.486;rough=.279;
 }else if(k==239){base=linearInk(fillet);rough=.279;metal=.374;}
 else if(k==236){
  base=k==236?linearInk(coat):base;emit=base*options.z;
 }else if(k==219||k==220||k==221||k==222||k==230||k==231||k==238){
  rough=.191;metal=.245;
  float mode=1.;
  if(k==219)mode=.736+3.62*max(night,signals.y);
  if(k==220)mode=.981+1.316*night+4.96*signals.x;
  if(k==221)mode=1.741+1.634*night;
  if(k==222||k==238){
   float blink=step(.03,sin(clockTime*8.));
   mode=.023+4.*blink*((signals.z*sign(panel.x)>.1||abs(signals.z)>1.5)?1.:0.);
  }
  if(k==230||k==231)mode=signals.w*step(.26,sin(17.5*clockTime)*(k==230?1.:-1.))*4.31;
  emit=base*mode;
 }
 float shade=shadeAt(w,n);
 vec3 lamps=lamp(w,n,V,rough,1.)+headlights(w,n);
 vec3 lit=(hemi(n)+sunDiffuse(n,shade)+lamps)*ao;
 vec3 col=base*(lit+.074)*(1.-metal*.711);
 if(rough<.349||metal>.51){
  vec3 r=garage(w,ref,rough);
  vec3 f0=mix(vec3(ks),base,metal);
  col+=ao*(r*(f0+(1.-f0)*edge)*(1.-rough*.42)+sunlight*spec(n,V,rough,f0)*shade+lamps*.063);
 }else col+=hemi(n)*vec3(.016,.024,.032)*pow(1.-nv,2.756)*ao;
 col+=emit;
 gl_FragColor=vec4(fog(col,-V,distanceToEye,w.y),visibility*frameCode);
 #endif
}
`
export class Lacquer{
 readonly frameCode=value(1)
 palette=new T.Vector3()
 stripe=new T.Vector3()
 lining=new T.Vector2()
 settings=new T.Vector4()
 damage=new T.Vector4(0,0,0,0)
 washer=new T.Vector4(0,0,0,0)
 signals=new T.Vector4(0,0,0,0)
 enamel:T.ShaderMaterial
 screen:T.ShaderMaterial
 rolling:T.ShaderMaterial
 constructor(readonly d:Optics){
  const uniforms={...d.u,lining:value(this.lining),riders:value(d.maps?.complexions),frameCode:this.frameCode,washer:value(this.washer),bruises:value(this.damage),coat:value(this.palette),fillet:value(this.stripe),options:value(this.settings),signals:value(this.signals)}
  const args={vertexShader:vertex,fragmentShader:finish,uniforms,side:T.DoubleSide}
  this.enamel=new T.ShaderMaterial(args)
  this.screen=new T.ShaderMaterial({...args,defines:{WINDOWS:1},transparent:true,depthWrite:false,forceSinglePass:true})
  this.rolling=new T.ShaderMaterial({...args,defines:{ROTATING:1}})
 }
 paint(c:number,finish=0){
  const s=decodeFinish(finish)
  this.palette.set(...color(c));this.stripe.set(...color(pinstripe[s.accent]))
  this.settings.set(s.coat,s.decal,+s.neon,0)
 }
 dispose(){this.enamel.dispose();this.rolling.dispose();this.screen.dispose()}
}
