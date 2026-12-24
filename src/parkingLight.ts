import * as T from 'three'
import {type UV} from './geometry'
import type {Display} from './render'
import {cars,modelsForSale} from './motion'
import {floorNames,market} from './spiral'

export const M={
 wall:0,road:5,metal:6,lamp:7,amber:8,warning:9,dash:10,
 ribbon:11,paint:12,print:13,stage:14,steel:15,glass:16,
 canopy:17,plant:18,paving:19,pointer:20,dots:21,brand:22,night:23,
 timber:24,soft:25,beacon:26,sign:27,pulse:28
}
export const led=[0xffab56,0x4af7de,0xb395ff,0xff647c]
export const plate=[0xda5b27,0x00867d,0x6652af,0xc93556]
export const signUV=(i:number):UV=>{
 const x=i%4*.25,y=.875-Math.floor(i/4)*.125
 return [x+.001,y+.001,x+.249,y+.124]
}
const warm='#fff1cc',sky='#8cfff1',red='#ff6947',sun='#ffc241',dark='#102232'
const color=(i:number)=>'#'+led[i].toString(16)
export function signs(){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=2048
 const g=canvas.getContext('2d')!
 for(let i=0;i<32;i++){
  const t=i%4
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{
   g.fillStyle=c;g.fillRect(x,y,w,h)
  }
  const msg=(s:string,x:number,y:number,w:number,h:number,c=warm,italic=false)=>{
   g.fillStyle=c;g.textBaseline='middle';g.textAlign='center'
   g.font=(italic?'italic ':'')+'900 '+h+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif'
   g.fillText(s,x,y,w)
  }
  const bolts=(x:number,y:number,num:number,c:string,h=48)=>{
   for(let k=0;k<num;k++){
    const u=x+k*h*.443
    g.fillStyle=c;g.beginPath();g.moveTo(u,y);g.lineTo(u+h*.31,y)
    g.lineTo(u+h*.67,y-h);g.lineTo(u+h*.36,y-h);g.closePath();g.fill()
   }
  }
  const c=color(t)
  g.save();g.translate(t*512,Math.floor(i/4)*256)
  g.beginPath();g.rect(0,0,512,256);g.clip()
  rect(0,0,512,256,dark)
  if(i<4){
   rect(0,0,512,19,c);rect(0,239,512,17,c)
   msg('P'+(i+1),114,133,200,151,c,true)
   msg(floorNames[i],352,106,232,56)
   msg(['HAWKER HALL','MOTOR CLUB','DRIVE LAB','SKY MEET'][i],352,166,232,36,c)
  }else if(i<8){
   rect(0,0,512,256,'#'+market[t].color.toString(16))
   for(let k=0;k<4;k++)for(let m=0;m<4;m++){
    const x=10+k*478,y=10+m*76
    g.beginPath();g.arc(x,y+5,5,0,7);g.fillStyle=warm;g.fill()
   }
   rect(24,26,464,2,warm);rect(24,230,464,2,warm)
   msg(market[t].name,256,99,445,94)
   msg(['SATAY   •   B.B.Q.','KOPI    /   TEH  TARIK','FISHBALL   NOODLES','FRESH   SUGAR  CANE'][t],257,184,436,42,warm,true)
  }else if(i<16){
   const model=modelsForSale[i-8],car=cars[model]
   const price=car.cost?'S$ '+car.cost:'FOUNDER'
   bolts(16,50,3,c,32)
   msg('0'+(i-7)+'   /   SOUTH   MOTOR   CLUB',268,36,395,30,c)
   rect(21,67,469,5,c)
   msg(car.name,252,124,466,79,warm,true)
   msg(car.cn,131,206,204,41);msg(price,375,206,209,39,c)
  }else if(i===16){
   rect(0,0,512,256,'#103238')
   bolts(22,67,4,red,47);msg('南   湾   环   楼',328,45,280,41)
   msg('SPIRAL',246,141,470,132,sky,true)
   rect(19,223,128,10,red);rect(370,223,119,10,red)
   msg('S  O  U  T  H',257,226,200,31)
  }else if(i===17||i===18||i===19){
   const route=i===17,way=route?sky:i===18?sun:warm
   rect(0,0,512,256,route?'#0b3a3e':i===18?'#4d271e':'#19345a')
   msg(route?'↑':i===18?'↓':'↗',90,127,151,208,way)
   msg(route?'上  行':i===18?'下  行':'出  口',323,86,287,76)
   msg(route?'UP  •  ROOF':i===18?'DOWN  •  P1':'WAY  OUT',320,178,299,52,way,true)
  }else if(i===20){
   rect(0,0,512,256,'#122439');msg('⇅',97,133,131,174,sky)
   msg('电 梯',332,83,227,86)
   msg('L I F T',329,179,230,56,sky)
  }else if(i===21){
   rect(0,0,512,256,'#183350')
   msg('P',106,140,128,192)
   msg('环 楼',347,85,228,76)
   msg('24 HRS',343,180,228,60,sun)
  }else if(i===22){
   rect(0,0,512,256,'#162333')
   msg('MAX   4.8 m',254,113,431,83)
   msg('限  高     •     慢  行',256,198,393,47,sun)
   for(let k=0;k<8;k++)rect(k*64,0,32,24,sun)
  }else if(i===23){
   rect(0,0,512,256,'#ad3026')
   msg('⊖',94,122,142,155)
   msg('禁止驶入',329,89,277,63)
   msg('NO   ENTRY',329,172,284,48)
  }else if(i===24){
   rect(0,0,512,256,'#372343');bolts(-30,262,2,'#724473',141)
   msg('DRIVE',248,84,435,116,'#d1baff',true)
   msg('L A B',250,194,424,102,warm,true)
  }else if(i===25){
   rect(0,0,512,256,'#512438')
   msg('NIGHT',243,81,433,112,'#ff9db4',true)
   msg('SHIFT',245,183,463,122,warm,true)
   bolts(414,240,3,red,59)
  }else if(i===26){
   msg('SOUND SYSTEM',253,40,422,38,sky)
   msg('103.6',243,146,447,143,warm,true)
   bolts(383,239,4,red,41)
  }else if(i===27){
   rect(0,0,512,256,'#294041')
   msg('维修站',256,85,412,93)
   msg('S E R V I C E',250,185,442,59,sky,true)
  }else{
   rect(0,0,512,256,'#'+plate[t].toString(16))
   msg('P'+(t+1),241,143,449,262,warm,true)
  }
  g.restore()
 }
 const a=new T.CanvasTexture(canvas);a.anisotropy=4;return a
}

export const vertexShader=`
 attribute vec3 tint;
 attribute float surface;
 varying vec3 rgb,n,world;
 varying vec2 tex;
 varying float id;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  world=p.xyz;
  n=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*p;
  rgb=tint;tex=uv;id=surface;
 }
`
export const fragmentShader=`
 varying vec3 rgb,n,world;
 varying vec2 tex;
 varying float id;
 uniform sampler2D uLogo;
 #ifdef SOUTH_COAST
 uniform mat4 harborLocal,mirrorClip;
 uniform vec4 mirrorState,conditions;
 uniform sampler2D streetMirror,concrete,tarNormal;
 uniform highp sampler2DShadow uShadowTex;
 #else
 uniform sampler2D uShadowTex;
 #endif
 uniform vec3 uSun,uHorizon,uLight,uCar,uHeading,uUnderglow;
 uniform float uShadows,uDay,uDusk,uTime,uWet,uRain,uFlash,uBrake,uBoost,uBike,uFog;
 uniform mat4 uShadowVP;
 float rand(vec2 q){vec3 j=fract(vec3(q.xyx)*.1031);j+=dot(j,j.yzx+33.33);return fract((j.x+j.y)*j.z);}
 float noise(vec2 q){
   vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
   return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
 }
 float shade(float inside){
   if(inside>.96)return .035;
   if(uShadows<.5)return 1.-inside;
   vec3 q=(uShadowVP*vec4(world,1.)).xyz*.5+.5;
   float z=q.z-.00029;
   if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.-inside;
   #ifdef SOUTH_COAST
   vec2 d=.921/vec2(textureSize(uShadowTex,0));
   z-=.000155;
   return .25*(texture(uShadowTex,vec3(q.xy+d,z))+texture(uShadowTex,vec3(q.xy-d,z))+
    texture(uShadowTex,vec3(q.x+d.x,q.y-d.y,z))+texture(uShadowTex,vec3(q.x-d.x,q.y+d.y,z)))*(1.-inside);
   #else
   vec2 d=vec2(.00045,.00071),f=vec2(-d.y,d.x);
   return .25*(step(z,texture2D(uShadowTex,q.xy+d).r)+step(z,texture2D(uShadowTex,q.xy-d).r)+
     step(z,texture2D(uShadowTex,q.xy+f).r)+step(z,texture2D(uShadowTex,q.xy-f).r))*(1.-inside);
   #endif
 }
 float seams(vec2 p,float w){
   vec2 d=.5-abs(fract(p)-.5);
   return smoothstep(.0,w+min(.21,.66*length(fwidth(p))),min(d.x,d.y));
 }
 float glow(vec2 d){return 1./(1.+dot(d,d));}
 vec2 panelGrid(vec2 p){
  return mod(p-vec2(295.577,515.47)+vec2(7.655,8.6625),vec2(15.31,17.325))-vec2(7.655,8.6625);
 }
 vec3 stripe(float level){
  if(level<.5)return vec3(1.,.482,.164);
  if(level<1.5)return vec3(.075,.875,.783);
  if(level<2.5)return vec3(.593,.319,1.);
  return vec3(1.,.105,.317);
 }
 void main(){
   vec3 p=world,N=normalize(n),v=normalize(cameraPosition-world),c=rgb;
   vec3 key=uSun;
   #ifdef SOUTH_COAST
   if(conditions.w>.5&&world.y<=mirrorState.y+.046)discard;
   p=(harborLocal*vec4(world,1.)).xyz;
   N=mat3(harborLocal)*N;
   v=mat3(harborLocal)*v;
   key=mat3(harborLocal)*key;
   #endif
   if(dot(N,v)<-.1)N=-N;
   float dist=length(cameraPosition-world),night=1.-uDay;
   vec2 st=abs(N.y)>.638?p.xz:vec2(abs(N.x)>.638?p.z:p.x,p.y);
   vec2 ring=p.xz-vec2(256.,567.5);
   float a=atan(-ring.y,ring.x),r=length(ring);
   float garage=min(min(p.x-282.45,370.86-p.x),61.-abs(ring.y));
   float nearRamp=smoothstep(-3.2,2.8,min(29.79-r,r-14.16))*(1.-smoothstep(281.,284.,p.x));
   float threshold=.188+6.8*clamp((abs(a)-.6655)/4.952,0.,1.)*sign(a)*nearRamp;
   float h=p.y-threshold;
   float floorNum=clamp(floor((h+.157)/6.8),0.,3.);
   float height=h-floorNum*6.8;
   float inside=max(nearRamp,smoothstep(-1.3,6.95,garage))*(1.-smoothstep(20.07,20.56,p.y));
   float sh=shade(inside),sunlight=max(0.,dot(N,key))*sh;
   vec2 grid=panelGrid(p.xz);
   vec3 rgbLed=stripe(floorNum),up=vec3(.22,1.,.86),dn=vec3(1.,.52,.122);
   vec3 amber=vec3(1.,.564,.248),aqua=vec3(.14,.716,1.);
   vec3 track=mix(up,dn,smoothstep(20.,24.,r));
   float warmth=1.-smoothstep(515.,536.,p.z);
   float hawker=warmth*(1.-smoothstep(4.2,6.8,p.y))*smoothstep(283.,292.,p.x);
   float near=1.-smoothstep(23.,136.,dist);
   float grit=(rand(floor(st*235.))-.5)*(1.-smoothstep(7.,23.,dist));
   float detail=noise(st*18.191),damp=noise(st*.682+detail*.164);
   float pool=glow(grid*vec2(.205,.272));
   vec3 strip=mix(vec3(.693,.847,1.),rgbLed,.29);
   float roof=smoothstep(20.,20.56,p.y);
   float wet=max(uWet,.65*uRain)*(1.-inside);
   vec3 bounce=mix(.111*rgbLed,.21*track,nearRamp);
   float rampPool=.61+.36*cos(24.*a);
   vec3 artificial=(.105+.895*inside)*(mix(.575*pool*strip,.464*rampPool*vec3(.714,.849,1.),nearRamp)+bounce);
   artificial+=.593*amber*hawker*(.59+.79*pool);
   float fest=roof*(1.-smoothstep(4.,45.,length(p.xz-vec2(327.,515.))));
   float wave=.49+.5*sin(uTime*2.8536+p.z*.634+sin(p.x*.236)*6.);
   artificial+=fest*mix(vec3(.88,.101,.244),vec3(.053,.6,.815),wave)*(.369+.58*night);
   vec3 reflection=reflect(-v,N),fres=vec3(pow(1.-min(1.,abs(dot(N,v))),4.));
   float spec=.022,emissive=0.;
   vec3 sheen=vec3(0.);
   int type=int(floor(id+.5));
   if(type==0||type==19){
     vec2 e=st*(type==0?vec2(.449,.657):vec2(.824,1.285));
     c*=(.87+.13*seams(e,.016)+.091*(damp-.5)+.11*grit+.048*(rand(floor(e))-.5));
     c*=.813+.187*smoothstep(.0,.46,height);
     spec=.057+.096*wet;
   }
   if(type==5||type==12||type==20){
     vec2 joint=st*.155;
     float crack=seams(joint,.005);
     float scuff=sin(.08*st.x+2.24*st.y)*.018+sin(.064*st.y+7.21*st.x)*.024;
     float polished=.343+.186*damp+.47*wet;
     float tracks=abs(fract((r-.42)*.155)-.5);
     float tyre=nearRamp*(.174-.174*smoothstep(.0,.092,tracks));
     c*=.906+.094*crack+.204*grit+.108*(damp-.5)+scuff+.143*(detail-.5)-tyre;
     if(type==12)c*=.71+.385*smoothstep(.11,.63,detail);
     if(type==20)c=mix(c,up,.46);
     if(type==5)c*=.95-.141*wet;
     float ao=1.-.312*(1.-smoothstep(.0,.769,min(abs(garage),min(abs(r-14.23),abs(29.83-r)))));
     c*=ao;
     spec=.147+.171*polished;
     if(N.y>.49&&near>.001){
       vec2 reflected=p.xz+reflection.xz*(5.449/max(.087,reflection.y))+(detail-.5)*vec2(.448,1.776);
       vec2 lamp=panelGrid(reflected);
       vec2 bars=max(vec2(.0),abs(lamp)-vec2(1.867,.056));
       float glint=glow(bars*vec2(1.491,1.662));
       float mark=glow(grid*vec2(.495,.323));
       float spread=.311+.67*polished;
       sheen+=inside*strip*(mix(.53*glint+.18*mark,.39*rampPool,nearRamp));
       vec2 mid=p.xz+reflection.xz*(1.27/max(.069,reflection.y))+(detail-.5)*.459-vec2(256.,567.5);
       float radius=length(mid);
       float rail=min(abs(radius-14.341),abs(radius-29.72));
       float neon=glow(vec2(rail*1.177,.0));
       sheen+=nearRamp*(.095+.54*neon)*mix(up,dn,step(22.,radius));
       sheen+=fest*mix(.62*rgbLed,.38*aqua,wave)*(.31+.681*polished);
       sheen+=hawker*.352*amber*glow(vec2(.36*(reflected.y-515.),.0));
       sheen*=near*spread*(.23+.887*fres);
       sheen+=wet*(.066+.38*fres)*uHorizon;
       #ifdef SOUTH_COAST
       vec2 uv=st*.173;
       vec3 finish=texture2D(concrete,uv*.767).rgb;
       vec2 grit=texture2D(tarNormal,uv).rg-.5;
       float brush=clamp(1.462*finish.r+.116,.35,1.08);
       float coating=clamp(inside*.736+wet,0.,1.);
       c*=mix(1.,.756+.291*brush+.26*grit.x,near);
       if(mirrorState.x>.5&&abs(world.y-mirrorState.y)<.25&&conditions.w<.5&&nearRamp<.24){
         vec4 clip=mirrorClip*vec4(world.x,mirrorState.y,world.z,1.);
         vec2 p=clip.xy/max(.001,clip.w)*.5+.5;
         float edge=smoothstep(.0,.067,min(min(p.x,p.y),1.-max(p.x,p.y)));
         float scrub=(1.25-brush)*(.69+.42*damp);
         float rough=(1.46-.76*coating)+1.86*scrub;
         vec2 ripple=vec2(.007,.019)*grit*(.65+.685*scrub);
         vec3 image=textureLod(streetMirror,clamp(p+ripple,vec2(.002),vec2(.998)),rough).rgb;
         sheen+=min(vec3(4.1),image)*edge*(.035+.25*coating)*(.99-.466*scrub)*(.75+fres*.97);
       }
       #endif
     }
   }
   if(type==6||type==15){spec=.665;c*=.886+.221*abs(dot(v,N))+.113*grit;}
   if(type==7||type==8)emissive=(type==8?1.595:1.27)+.823*night;
   if(type==9)c=mix(vec3(.087,.13,.178),rgb,step(.51,fract(st.x*.983-st.y*.493)));
   if(type==10)c=mix(vec3(.097,.1,.177),rgb,step(.41,fract(st.x*1.37+st.y*1.27)));
   if(type==11){
     float f=fract((a*.1591549*6.-uTime*.511)*sign(22.-r));
     emissive=.688+.371*night+1.732*pow(max(0.,1.-2.*abs(f-.5)),3.);
   }
   if(type==13||type==27||type==22){
     c*=texture2D(uLogo,tex).rgb;
     emissive=type==13?.261:.675+.262*night;
     if(type==22)c*=.941+.059*sin(tex.y*2111.+uTime*12.);
   }
   if(type==14||type==28){
     float col=floor(tex.x*44.);
     float h=.35+.25*sin(col*.39+uTime*4.)+.202*sin(col*2.38-uTime*3.85)+.163*sin(uTime*7.55+col);
     float q=(1.-step(h,tex.y))*step(.08,fract(tex.x*44.))*step(.128,fract(tex.y*18.));
     c=mix(vec3(.03,.077,.145),mix(vec3(.1,.926,1.),vec3(1.,.125,.352),tex.y),q);
     emissive=.74+.51*night;
   }
   if(type==16){
     spec=.418;c=c*.77+uHorizon*.127+.061*sign(reflection.y);
     sheen+=fres*vec3(.398,.591,.628);
   }
   if(type==17)c=mix(c,vec3(.953,.865,.612),step(.5,fract(st.x*1.676)));
   if(type==18)c*=.94+.289*detail+.22*grit;
   if(type==21){c*=.729+.271*step(.242,fract(st.x*4.8));emissive=1.;}
   if(type==23)emissive=.576+1.111*night;
   if(type==24){
     c*=.831+.128*seams(st*vec2(.7,4.34),.015)+.232*noise(st*vec2(3.68,19.39))+.086*grit;spec=.12;
   }
   if(type==25){gl_FragColor=vec4(rgb*rgb,1.);return;}
   if(type==26)emissive=.611+.957*wave;
   if(type==20)emissive=.664+.226*wave;
   vec3 car=p-uCar;
   float f=dot(car,uHeading),side=dot(car.xz,vec2(-uHeading.z,uHeading.x));
   float attenuation=1.-smoothstep(1.62,4.38,abs(car.y));
   if(attenuation>.001&&abs(f)<29.&&abs(side)<13.){
     vec2 bump=vec2(f*.411,side*.736);
     float head=smoothstep(1.,4.213,f)*(1.-smoothstep(4.3,23.5,f))*(1.-smoothstep(1.04,1.95+max(.0,f)*.297,abs(side)));
     float tail=glow(vec2(f+2.741,abs(side)-.71))*(.245+.683*uBrake);
     artificial+=attenuation*(head*(.733+.344*night)*vec3(.856,.949,1.)+tail*vec3(1.,.058,.04));
     sheen+=attenuation*(.185*head+.25*tail*vec3(1.,.136,.091)+glow(bump)*uUnderglow*.396);
   }
   float down=max(0.,-N.y);
   float weather=1.-.69*uRain;
   vec3 sky=mix(vec3(.275,.331,.441),vec3(.716,.741,.816),uDay);
   vec3 light=(sky*(.837+.164*N.y)+sunlight*(.131+.564*uDay)*weather*uLight)*(1.-.655*inside)+artificial*(1.13-.49*down);
   light+=vec3(.066,.071,.094)*inside+uFlash*.54*(1.-inside);
   float gloss=pow(max(0.,dot(reflection,key)),64.);
   vec3 glint=spec*(gloss*uLight*sunlight+fres*(.15*uHorizon+.34*artificial));
   #ifdef SOUTH_COAST
   // The decals and paint palette use sRGB. Account for only the light in
   // this pass; the city's common HDR film transform handles the display.
   c=clamp(c,0.,1.34);
   c=c*c*mix(vec3(.69),vec3(1.),min(c,vec3(1.)));
   light*=.837-.267*inside-.09*night;
   emissive*=.79;
   sheen*=.492;
   glint*=.431;
   #endif
   vec3 result=c*(light*(1.-min(.869,emissive))+emissive)+glint+sheen;
   float fog=1.-exp(-1.97e-6*dist*dist*uFog*(.731+1.513*uRain));
   gl_FragColor=vec4(mix(max(vec3(0.),result),uHorizon,fog),1.);
 }
`

export function parkingLight(d:Display){
 return new T.ShaderMaterial({
  vertexShader,fragmentShader,side:T.DoubleSide,
  uniforms:{...d.uniforms,uLogo:{value:signs()}}
 })
}
