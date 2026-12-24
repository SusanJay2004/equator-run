import * as T from 'three'
import {streetFunctions,streetVertex} from './helios'
import {roofFinish} from './roofFinish'
import {wallProgram} from './facade'
import {Optics} from './optics'

// Common pigment codes also cover the props retained from earlier chapters.
export const F={
 dark:0,glass:3,stone:7,paint:9,steel:10,window:11,rubber:12,led:13,bulb:14,
 rear:15,front:16,blue:17,red:18,poster:19,sign:20,screen:21,leaf:23,wall:24,
 signalA:25,signalB:26,brake:27,plate:30,skin:31,cloth:32,strip:33,grate:38,
 frond:39,canopy:41,slab:42,tiles:45,curb:50,brass:89,silver:71,
 wood:60,perforated:84,flag:97,flute:90,
 conduit:129,whitebar:130,greenbar:131,darkGlass:132,palm:133,bark:134,
 woven:135,aqua:136,parking:137,redWalk:138,litWalk:139,
 worldLabel:140,inkLabel:141,shopLabel:142,express:143,billboard:144,dynamicAd:145,ringA:146,ringB:147,walkA:148,walkB:149,fascia:150,illumine:151,jet:152,ceramic:153,vortex:154,board:155,solar:156,clay:157,rotor:158,lawn:159
}
const common=streetFunctions+`
uniform vec4 focusAt;
uniform sampler2D concrete,rockMap,posters,words,billboards;
uniform vec4 controls;
vec3 softBox(vec3 n,vec3 v,float t){
 vec3 reflected=reflect(-v,n);
 vec3 env=reflectSky(reflected,t);
 float horizon=reflected.y;
 if(planar<.5&&t<.39&&horizon>-.09)env=highSky(reflected,t*8.);
 float road=smoothstep(-.14,.124,horizon);
 float lines=fb(vec2(atan(reflected.x,reflected.z)*9.,.3));
 float key=1.-smoothstep(.0,.34,abs(horizon-.163*lines));
 vec3 a=vec3(.075,.094,.124)*(.72+lines*.61);
 env=mix(env,a*(day+.614),key*.799);
 return reflectedCity(worldPoint,reflected,t,mix(deckLight*vec3(.302,.33,.35),env,road),.944);
}
vec3 traffic(float t,float offset){
 float turn=mod(clockTime+offset,46.);
 float k=turn<19.?0.:turn<21.45?.5:1.;
 float lit=1.-step(.15,abs(t-k));
 vec3 tint=t<.19?vec3(.077,1.,.534):t<.7?vec3(1.,.41,.016):vec3(1.,.043,.021);
 return tint*(.034+lit*4.);
}
void main(){
 clipMirror();
 int k=int(finishCode+.43);
 vec3 w=worldPoint,V=cameraPosition-w;
 float dist=length(V);V/=dist;
 float night=1.-day;
 vec3 n=normalize(worldNormal);
 vec3 tint=linearInk(pigment);
 vec3 em=vec3(.0);
 vec2 m=coord;
 float rough=.615,metal=.0,glass=.0,specular=.04,trans=.0;
 float ao=1.;
 if(k==3||k==11||k==58||k==78||k==132){rough=k==132?.165:.102;glass=1.;metal=.176;specular=.118;}
 else if(k==7||k==24||k==50||k==52||k==105||k==42||k==66||k==69||k==91||k==76){
  vec2 p=(abs(n.y)>.74?w.xz:vec2(dot(w.xz,vec2(-n.z,n.x)),w.y))*.153;
  vec3 marble=texture2D(concrete,p).rgb;
  tint*=marble*1.62+.21;
  if(dist<124.&&planar<.5){
   vec3 bump=texture2D(rockMap,p).xyz*2.-1.;
   n=normalMap(n,bump,p,.424);
  }
  if(k==42||k==69){
   float seam=step(.487,max(abs(fract(p.x*5.)-.5),abs(fract(p.y*5.)-.5)));
   tint*=1.-.32*seam;
  }
  rough=.65-.31*wet;
 }
 else if(k==33){rough=.39;metal=.197;specular=.048;em=tint*(.028+1.42*night);}
 else if(k==9||k==65||k==70||k==67){
  rough=.221;metal=.434;specular=.055;
 }
 else if(k==10||k==71||k==89||k==115||k==73||k==90||k==87||k==129){
  metal=k==71?.695:.909;rough=k==71?.353:k==129?.248:.137;
  if(k==90)tint*=.855+.145*cos(141.*(w.x*n.z-w.z*n.x));
 }
 else if(k==13||k==14||k==37||k==54||k==130||k==131||k==88){
  em=tint*(k==14?.958+night*2.33:k==13?.934+1.782*night:k==130?1.26+night*1.43:.397+night*1.24);
  rough=.2;
 }
 else if(k>=15&&k<=18||k==27){
  float h=k==15?.637+1.753*night:k==27?controls.x*3.5+.16:k==16?.42+2.67*night:step(.38,sin(clockTime*19.)*(k==17?1.:-1.))*3.84;
  em=tint*h;rough=.15;
 }
 else if(k==19||k==21){
  vec3 pic=texture2D(posters,m).rgb;
  tint=linearInk(pic);
  em=tint*(.72+night*1.355);rough=.189;
 }
 else if(k==23||k==39||k==61||k==133){
  trans=.62;specular=.021;rough=.479;
  if(k==39||k==133){
   float sa=.5+.5*sin(89.*m.y+abs(m.x-.5)*6.);
   tint*=.69+.41*sa;
  }
 }
 else if(k==25||k==26){
  em=traffic(pigment.r,k==25?.0:23.);
  tint=vec3(.014);rough=.228;
 }
 else if(k==38||k==84){
  tint*=mix(.274,.93,step(.21,fract(38.*m.y)));
  metal=.27;rough=.31;
 }
 else if(k==60||k==134){
  if(k==134&&dist<42.&&focusAt.w>.0){
   vec3 axis=focusAt.xyz-cameraPosition;
   float a=dot(w-cameraPosition,axis)/max(.012,dot(axis,axis));
   float cone=length(w-cameraPosition-axis*sat(a));
   if(a<.916&&cone<mix(1.367,focusAt.w*.815,sat(a)))discard;
  }
  vec2 suv=k==60?w.xz*vec2(1.,12.):vec2((w.x+w.z)*9.,w.y*3.6);
  tint*=.731+.36*fb(suv)+.12*fb(suv*3.1);
 }
 else if(k==45){
  tint*=.788+.148*sin(m.x*29.);
  rough=.411;
 }
 else if(k==135||k==32){
  tint*=.937+.082*fb(m*318.);
  specular=.018;rough=.86;
 }
 else if(k==31){
  trans=.244;specular=.026;rough=.483;
 }
 else if(k==136){
  float a=fb(w.xz*.864+clockTime*.416);
  n=normalize(n+.045*vec3(a,sin(a*11.),cos(a*16.)));
  rough=.141;glass=.61;
  em=tint*(.16+.51*night);
 }
 else if(k>=140&&k<=143){
  vec4 c=texture2D(words,m);
  if(k==140&&c.a<.35)discard;
  vec3 pattern=linearInk(c.rgb);
  tint=k==140?tint*pattern:mix(tint,pattern,c.a);
  em=tint*(k==141?.0:k==143?.122+night*.32:.64+night*1.493);
  rough=.285;
 }
 else if(k==144||k==145){
  vec2 p=m;
  if(k==145){
   vec2 raw=vec2(.25,.5);
   float time=clockTime*.067;
   float cycle=floor(time+hash21(floor(m/raw))*.91);
   vec2 cell=floor(m/raw);
   float id=mod(cell.x+(1.-cell.y)*4.+cycle,8.);
   vec2 dest=vec2(mod(id,4.),1.-floor(id*.25));
   vec2 uv=(m-cell*raw)/raw-.5;
   vec2 flow=uv*(.972+.024*sin(time*4.));
   p=(dest+flow+.5)*raw;
  }
  vec3 pic=texture2D(billboards,p).rgb;
  float display=1.+.041*cos(p.y*811.)+.037*sin(clockTime*4.+p.y*72.);
  tint=linearInk(pic)*display;
  em=tint*(.823+.574*night);rough=.262;
 }else if(k==146||k==147){
  float t=mod(clockTime+(k==146?.0:23.),46.);
  vec3 ink=t<19.?vec3(.053,1.,.56):t<21.45?vec3(1.,.51,.014):vec3(1.,.062,.025);
  em=ink*(1.45+night*.665);tint=vec3(.15);rough=.27;
 }else if(k==148||k==149){
  float t=mod(clockTime+(k==148?.0:23.),46.);
  vec3 ink=t<21.45?vec3(1.,.046,.02):vec3(.00,.952,.491);
  em=ink*(2.145+night*.683);tint=vec3(.074);rough=.211;
 }else if(k==150){
  float panel=step(.976,fract(m.x*.436));
  tint*=1.-.456*panel;rough=.25;metal=.42;
 }
 if(k==151){
  float angle=distance(w.xz,vec2(1328.,449.))*.133+w.y*.147;
  float wave=.5+.5*cos(angle-clockTime*1.49);
  vec3 spectral=.58+.42*cos(vec3(.3,2.6,4.9)+clockTime*.247-angle*.57);
  em=mix(tint,spectral*spectral,.60)*(.27+night*(1.311+2.688*wave));
  rough=.236;
 }
 if(k==153){
  float p=w.y*10.83+fb(w.xz*.27)*2.41+fb(w.xz*1.439)*.396;
  float v=smoothstep(.11,.42,fract(p))*(1.-smoothstep(.42,1.,fract(p)));
  float aa=1.-smoothstep(.146,.587,fwidth(p));
  tint*=.827+.159*fb(w.xz*.476)+(v-.337)*.247*aa;
  n=normalize(n+vec3(0.,sin(6.2831853*p)*.311*aa,0.));
  rough=.674;
 }
 if(k==154){
  float theta=m.x*6.2831853;
  vec2 pt=vec2(cos(theta),sin(theta));
  float phase=clockTime*(.81-.6*m.y)-m.y*7.8;
  vec2 v=vec2(cos(phase),sin(phase));
  vec2 st=mat2(v.x,-v.y,v.y,v.x)*pt*(1.+m.y*7.81);
  float ripple=fb(st*3.137)+.531*fb(st*13.91+clockTime*.83);
  float white=smoothstep(.856,1.537,ripple)*(.304+.714*(1.-m.y));
  n=normalize(n+.262*vec3(ripple-.61,0.,.41-fb(st*4.8)));
  tint=mix(vec3(.024,.178,.251),vec3(.756,1.,1.),white);
  glass=.762;rough=.143;
  em=tint*(.141+night*.776+.212*ripple)+vec3(.025,.18,.264)*white;
 }
 ${roofFinish}
 if(k==155){
  vec2 board=mat2(.527,-.85,.85,.527)*w.xz;
  float width=board.y*6.87;
  float u=fb(vec2(board.x*.371,width*2.79));
  float grain=fb(vec2(board.x*.793,width*17.76));
  float q=smoothstep(.016,.05,min(fract(width),1.-fract(width)));
  float joint=mix(.62+.38*q,.977,smoothstep(.197,1.,fwidth(width)));
  float span=board.x*.253+hash21(vec2(floor(width),1.495));
  float seam=min(fract(span),1.-fract(span));
  joint*=mix(.53+.47*smoothstep(.0009,.00214,seam),1.,smoothstep(.0024,.016,fwidth(board.x*.253)));
  tint*=joint*(.649+.442*grain+.226*u+.226*hash21(vec2(floor(width),floor(span))));
  rough=.411-.176*wet;
 }
 if(k==152){
  float foam=fb(vec2(m.x*5.,(m.y-clockTime*.67)*49.));
  vec2 flow=vec2(foam-.5,fb(m*33.-clockTime*6.)-.5);
  n=normalize(n+.43*vec3(flow,flow.y+flow.x));
  tint*=.662+.61*foam;
  glass=.198; rough=.179;
  em=tint*(.16+.485*night+.156*foam);
 }
 float shade=shadeAt(w,n);
 vec3 direct=sunDiffuse(n,shade);
 float nv=sat(dot(V,n)),edge=power5(1.-nv);
 vec3 col=tint*(hemi(n)*ao+direct)*(1.-metal*.665);
 if(trans>.0){
  col+=tint*(sunlight*shade*(.37*sat(-dot(n,keyDir)))+ambient*.11)*trans;
 }
 if(metal>.015||glass>.0||rough<.28){
  vec3 env=softBox(n,V,rough);
  vec3 f=mix(vec3(specular),tint*.714,metal);
  vec3 bounce=env*(f+(1.-f)*edge*(1.-rough));
  col=mix(col,col*.173+env*(tint*.941+.151+edge*.47)+night*tint*.33,glass);
  col+=bounce*(1.-.71*glass);
 }
 vec3 f0=mix(vec3(specular),tint*.78,metal);
 col+=sunlight*spec(n,V,rough,f0)*shade;
 col+=headlights(w,n)*tint;
 col+=lamp(w,n,V,rough,1.)*(tint+.052*(metal+glass));
 col+=em;
 gl_FragColor=vec4(fog(col,-V,dist,w.y),1.);
}`
export class Fabric{
 standard:T.ShaderMaterial
 walls:T.ShaderMaterial
 greens:T.ShaderMaterial
 constructor(public d:Optics){
  d.u.controls={value:new T.Vector4()}
  d.u.words={value:null}
  this.standard=this.make(common)
  this.greens=this.make(common,{SWAY:1})
  this.walls=this.make(wallProgram)
 }
 make(fragmentShader:string,defines:Record<string,number>={},vertexShader=streetVertex){
  return new T.ShaderMaterial({uniforms:this.d.u,side:T.DoubleSide,fragmentShader,vertexShader,defines})
 }
 dispose(){
  this.standard.dispose()
  this.greens.dispose()
  this.walls.dispose()
 }
}
