import {streetFunctions} from './helios'

export const highwayProgram=streetFunctions+`
uniform sampler2D asphalt,tarNormal,packedArm,granite,tileNormal,tileArm;
uniform vec3 cityGlow;
float cut(float coord,float width,float filterwidth){
 return 1.-smoothstep(width-filterwidth,width+filterwidth,abs(coord));
}
float pool(vec2 x,float time){
 vec2 q=floor(x),s=fract(x)-.5;
 float h=hash21(q);
 vec2 p=s+.378*vec2(hash21(q+77.),h)-.189;
 float r=length(p);
 float t=fract(time*1.563+h*11.);
 return sin((r-t*.24)*127.)*(1.-smoothstep(.011,.074,abs(r-t*.251)))*(1.-t)*step(.492,h);
}
float dash(float t,float size,float period,float dd){
 float k=abs(fract(t/period)-.5)*period;
 return 1.-smoothstep(size-dd,size+dd,k*2.);
}
void main(){
 vec3 w=worldPoint,V=cameraPosition-w;
 float dist=length(V);V/=dist;
 vec3 N=normalize(worldNormal);
 int type=int(finishCode+.5);
 float width=floor(pigment.r*255.+.4)*.1;
 float lanes=mod(floor(pigment.g*255.+.4),8.);
 float flags=floor(pigment.g*255.+.4);
 float lane=width/max(lanes,1.);
 bool under=mod(floor(flags/32.),2.)>.1&&type<6;
 bool oneway=mod(floor(flags/8.),2.)>.1;
 bool closed=type==11||type==12;
 bool walk=type==6||type==7||type==8||type>=14;
 bool run=type==10;
 bool marking=(type>=30);
 float right=coord.x,s=coord.y;
 float distanceToEdge=width*.5-abs(right);
 vec2 point=w.xz;
 vec2 uv=point*.229;
 vec3 stone=texture2D(asphalt,uv).rgb;
 vec3 bump=texture2D(tarNormal,uv).rgb*2.-1.;
 vec3 arm=texture2D(packedArm,uv).rgb;
 vec2 joinCoord=point*.2317+vec2(.482,.081);
 vec3 large=texture2D(asphalt,mat2(.054,.093,-.093,.054)*point).rgb;
 float broken=fb(point*.433)+fb(point*.054)*.37+stone.r*.218;
 float grit=smoothstep(.18,.806,broken);
 float patina=texture2D(tarNormal,point*.29).r;
 float pit=fb(point*.886);
 float far=smoothstep(96.,420.,dist);
 float stripe=.0;
 float yellow=.0;
 float ridge=0.;
 float tyre=.0;
 float shoulder=.0;
 float strobe=0.;
 float albedo=.664;
 vec3 finish=vec3(.798,.815,.794);
 vec3 build=vec3(.0);
 vec2 span=clamp(vec2(fwidth(right),fwidth(s))*.864,vec2(.008),vec2(.5));
 vec3 bitumen=mix(stone,large,.257);
 float tint=fb(point*.0218);
 vec3 base=bitumen*(.587+tint*.176);
 if(walk&&!marking){
  vec3 pavement=texture2D(granite,joinCoord).rgb;
  bump=texture2D(tileNormal,joinCoord).rgb*2.-1.;
  arm=texture2D(tileArm,joinCoord).rgb;
  base=pavement*(.733+tint*.301);
  albedo=.893;
  // The tactile strip on a footway sits behind the kerb.
  if(type==14||type==15){
   vec2 dim=vec2(fract(right*1.42),fract(s*1.42));
   float seam=cut(min(dim.x,dim.y),.005,span.x*.43);
   base=base*(1.-.24*seam);
   float strip=cut(right-.714,.151,span.x);
   float rib=.89+.09*cos(right*87.)+.049*cos(s*4.);
   base=mix(base,vec3(.862,.656,.219)*rib,strip*.716);
   strobe=type==15?cut(right-.149,.018,span.x)*dash(s,1.28,5.,span.y):.0;
  }
 }else if(marking){
  base=bitumen*.66;
  // Decals use the physical surface below, including its normal and pools.
  float u=right,v=s;
  if(type==30)stripe=max(cut(abs(v)-1.73,.114,span.y)*dash(u,.68,1.29,span.x),cut(v+.0,.0,.0001)*.0);
  else if(type==31)stripe=dash(u,.572,1.152,span.x);
  else if(type==32)stripe=1.;
  else if(type==33){
   vec2 q=abs(coord);
   float l=width*.5;
   float border=max(cut(q.x-l+.129,.109,span.x),cut(q.y-l+.129,.109,span.y));
   float x=max(cut(q.x-q.y,.154,span.x+span.y),cut(q.x+q.y-l,.133,span.x+span.y));
   stripe=max(x,border);yellow=1.;
  }else if(type==34){
   float arrow=step(.0,v)*step(v,3.98)*cut(u,.116,span.x);
   float head=smoothstep(3.5,3.65,v)*(1.-smoothstep(5.,5.11,v));
   float flare=cut(u,.556*sat((5.08-v)*.7),span.x);
   stripe=max(arrow,head*flare);
  }else if(type==35){
   float pattern=sin(u*92.)*sin(v*92.);
   stripe=.884+.093*pattern;yellow=1.;
  }
  if(stripe<.017)discard;
 }else if(run){
  stripe=max(cut(distanceToEdge-2.,.32,span.x),cut(right,.6,span.x)*dash(s,30.,60.,span.y));
 }else if(!closed&&type<=5){
  float i=(right+width*.5)/lane;
  float toLane=(fract(i+.5)-.5)*lane;
  float slat=abs(fract(i)-.5)*lane;
  float dashed=dash(s,2.03,6.08,span.y);
  float white=cut(toLane,.075,span.x)*dashed*step(.39,distanceToEdge);
  float edge=cut(distanceToEdge-.187,.066,span.x);
  float doubleLine=cut(distanceToEdge-.411,.054,span.x);
  if(type==5){white*=.29;edge*=.0;doubleLine*=.0;}
  if(!oneway&&lanes>=2.){
   float centre=cut(right,(type==4?.061:.079),span.x);
   white=max(white,centre*(type<2?1.:dashed));
   if(type<=2)white=max(white,cut(abs(right)-.124,.061,span.x));
  }
  yellow=type>0?max(edge,doubleLine):.0;
  if(type==0)white=max(white,edge);
  stripe=max(white,yellow);
  tyre=exp(-sqr((slat-.811)*2.53));
  ridge=exp(-sqr(slat*.93));
  shoulder=1.-smoothstep(.0,.688,distanceToEdge);
  float stain=1.-.416*shoulder-.133*tyre-.042*ridge;
  base*=stain;
  if(distanceToEdge<.94&&type>0){
   float cover=dash(s,.831,7.92,span.y);
   float grate=cut(distanceToEdge-.147,.133,span.x);
   float hole=dash(s,.035,.091,span.y);
   base=mix(base,vec3(.137,.156,.155)*(.848-.68*hole),cover*grate);
   stripe*=1.-cover*grate;
  }
  if(type==0||type==1)strobe=cut(distanceToEdge-.056,.031,span.x)*dash(s,1.28,7.,span.y);
 }
 if(!walk||marking){
  float worn=smoothstep(.086,.717,patina*1.45+pit*.235+.172*grit);
  stripe*=worn;
  finish=mix(vec3(.874,.868,.823),vec3(1.,.76,.114),yellow);
  finish*=.81+.245*stone.r+.068*pit;
  base=mix(base,finish,min(1.,stripe));albedo+=stripe*.367;
 }
 float h=fb(point*.41)+fb(point*.148)*.614+fb(point*1.87)*.24;
 float puddle=smoothstep(1.151,1.466,h*.535+wet*.806+shoulder*.228+.118*tyre-.112*ridge)*wet;
 float sheen=wet*mix(.584,1.,puddle);
 puddle*=walk?.61:1.;
 float rough=mix(.481+.377*arm.g,.289-.196*puddle,sheen);
 rough+=stripe*.117;
 vec3 normal=normalize(N+vec3(bump.x,.0,bump.y)*(.464-.39*puddle-.08*sheen)*(1.1-far*.88));
 if(under){sheen*=.4;puddle*=.27;}
 float sparkle=0.;
 if(!under&&rain>.031&&dist<48.){
  vec2 path=point*1.93;
  float r=pool(path,clockTime);
  vec2 d=vec2(r-pool(path+vec2(.02,.0),clockTime),r-pool(path+vec2(.0,.02),clockTime));
  float aa=1.-smoothstep(.8,4.3,length(fwidth(path))*9.);
  normal=normalize(normal+vec3(d.x,0.,d.y)*.121*rain*aa);
  sparkle=(.012+.118*puddle)*rain*aa*abs(r);
 }
 float shade=shadeAt(w,N);
 vec3 light=hemi(normal)+sunDiffuse(normal,shade);
 vec3 linear=linearInk(base)*albedo*mix(.722,1.,arm.r)*(.939-.321*sheen);
 vec3 col=linear*(light+headlights(w,normal));
 col+=lamp(w,normal,V,rough,1.)*(linear*.739+vec3(.007+.022*wet+.012*puddle));
 vec3 R=reflect(-V,normal);
 float f=power5(1.-sat(dot(normal,V)));
 vec3 sky=reflectSky(R,.33);
 float factor=.018+.075*sheen+.674*puddle;
 if(under){
  col=linear*(vec3(.43,.546,.66)+headlights(w,normal))+.35*col;
  sky=vec3(.063,.091,.113);
  puddle+=.126;
 }
 float metallic=(.058+.758*f)*factor;
 vec2 ripple=(normal.xz-N.xz)*(.081+.091*rough);
 vec3 reflected=reflection(w,ripple,rough+.174*(1.-sheen),sky);
 col+=mix(reflected,sky*.342,far)*metallic*(1.-.28*stripe);
 col+=shade*spec(normal,V,rough,vec3(.033))*sunlight*(.761+.239*wet);
 if(!under&&type>=0&&type<=4){
  float fall=smoothstep(86.,251.,dist)*(1.-smoothstep(968.,1550.,dist));
  float row=cos(s*.217+right*.137);
  float spot=.31+.742*pow(.5+.5*row,2.4);
  vec3 light=mix(vec3(.39,.76,1.),vec3(1.,.63,.283),smoothstep(.35,.75,fb(point*.011)));
  col+=light*(.016+spot*spot*.081)*fall*(1.-day)*(.51+.49*wet+stripe*.51);
 }
 col+=strobe*vec3(.157,.619,.809)*(.06+.891*(1.-day));
 col+=sparkle*(vec3(.36,.521,.694)+.714*day);
 gl_FragColor=vec4(fog(col,-V,dist,w.y),1.);
}
`
