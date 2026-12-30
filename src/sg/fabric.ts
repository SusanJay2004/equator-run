import * as T from 'three'
import {streetFunctions,streetVertex} from './helios'
import {crossingSigns} from './crossingSigns'
import {roofFinish} from './roofFinish'
import {laminateFragment} from './laminate'
import {wallProgram} from './facade'
import {Optics} from './optics'
import {shipSurfaces} from './shipSurfaces'

// Common pigment codes also cover the props retained from earlier chapters.
export const F={
 dark:0,glass:3,stone:7,paint:9,steel:10,window:11,rubber:12,led:13,bulb:14,
 rear:15,front:16,blue:17,red:18,poster:19,sign:20,screen:21,leaf:23,wall:24,
 signalA:25,signalB:26,brake:27,plate:30,skin:31,cloth:32,strip:33,grate:38,
 frond:39,acrylic:40,canopy:41,slab:42,tiles:45,curb:50,brass:89,silver:71,
 wood:60,embroidery:64,perforated:84,flag:97,flute:90,
 conduit:129,whitebar:130,greenbar:131,darkGlass:132,palm:133,bark:134,
 woven:135,aqua:136,parking:137,redWalk:138,litWalk:139,
 worldLabel:140,inkLabel:141,shopLabel:142,express:143,billboard:144,dynamicAd:145,ringA:146,ringB:147,walkA:148,walkB:149,fascia:150,illumine:151,jet:152,ceramic:153,vortex:154,board:155,solar:156,clay:157,rotor:158,lawn:159,mosaic:160,ceramicWall:161,shutter:162,store:163,mural:164,lantern:165,silk:166,crown:167,bleachers:168,pitch:169,porcelain:170,deck:171,beacon:172,brick:173,skyline:174,crownGlass:175,towerName:176,scales:177,shell:178,trellis:179,enamel:180,titanium:181,transitTap:182,curbA:183,curbB:184,reliefs:185,
 breeze:186,heatScreen:187,industrial:188,parkSoffit:189,railPane:190,impeller:191,concourse:192,seatCove:193,shutterPane:194,runway:197,apron:198,pierGuide:199,meadow:200,mulch:243
}
const common=streetFunctions+`
uniform vec4 focusAt;
#ifdef TIDELINE
uniform vec4 poolGuest;
#endif
uniform sampler2D concrete,rockMap,posters,words,billboards,windows,murals;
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
${crossingSigns}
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
 #ifdef AMBER_MILE
 // Terrazzo and vaults follow the angled footprint, in local metres.
 if(k==65){k=0;rough=.39;em=tint*vec3(.49,.389,.283);}
 if(k==116||k==117||k==1||k==2)k=7;
 if(k==70&&abs(n.y)<.38&&w.y<16.86&&abs(w.z+1849.3)<67.){k=0;rough=.384;em=tint*.089;}
 if(k==20||k==30){
  vec2 uv=vec2(m.x,m.y*36./14.);
  tint=linearInk(texture2D(words,uv).rgb);
  rough=.208;em=tint*(k==20?.839+.693*night:.127);
 }else if(k==40||k==101){
  float pane=floor(pigment.r*255.+.5);
  vec2 slope=vec2(dot(V,vec3(-n.z,0.,n.x)),V.y);
  vec2 inner=clamp(m+.057*slope*min(1.,4.*min(min(m.x,m.y),min(1.-m.x,1.-m.y))),.009,.991);
  if(k==40){
   pane=clamp(pane-48.,0.,11.);
   vec2 uv=(vec2(mod(pane,3.),3.-floor(pane/3.))+inner)/vec2(3.,4.);
   tint=linearInk(texture2D(windows,uv).rgb);
  }else{
   vec2 uv=(vec2(mod(pane,2.),3.-floor(pane/2.))+inner)/vec2(2.,4.);
   tint=linearInk(texture2D(murals,uv).rgb)*vec3(.858,.85,.749);
  }
  em=tint*(k==40?.725+.46*night:.131+night*smoothstep(.18,.36,pigment.g));
  rough=.126;glass=.092;specular=.028;
 }else if(k==114){
  vec2 local=mat2(.79776,.60297,-.60297,.79776)*(w.xz-vec2(1455.7,-1849.3));
  vec2 p=local*1.838;
  vec2 seam=abs(fract(p)-.5);
  float tile=max(seam.x,seam.y);
  float f=min(.253,.5*length(fwidth(p)));
  float line=smoothstep(.484-f,.496+f,tile);
  float grain=texture2D(concrete,.43*p).r;
  float onyx=1.-smoothstep(.043-f,.089+f,abs(abs(local.y)-10.73));
  tint=mix(tint,vec3(.139,.052,.034),onyx)*(.775+.394*grain-.352*line);
  em=tint*vec3(.129,.089,.055);
  rough=.212+.093*grain;metal=.089;
 }
 #endif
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
  vec2 ray=m-.5;
  float d=length(ray),aa=clamp(.761*length(fwidth(m)),.001,.23);
  float lens=1.-smoothstep(.367-aa,.392+aa,d);
  float gasket=1.-smoothstep(.432-aa,.456+aa,d);
  if(d>.488)discard;
  vec3 lamp=traffic(pigment.r,k==25?.0:23.);
  float disk=lampMatrix(m*46.,smoothstep(3.,19.,dist));
  float fleck=pow(max(.0,1.-length(ray-vec2(-.128,.147))*4.77),2.);
  em=lamp*lens*disk*(.764+.236*smoothstep(.263,.38,d));
  em+=vec3(.386,.441,.63)*fleck*(.19+.512*day);
  tint=mix(vec3(.116),vec3(.011),gasket)+vec3(.011,.019,.03)*lens;
  metal=.26;rough=.222-.086*lens;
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
  // Saw-cut blocks. Use the world plane so a paver never resets on
  // tessellation boundaries, curved paths or triangular roof caps.
  vec2 u=abs(n.y)>.68?mat2(.844,-.536,.536,.844)*w.xz:vec2(dot(w.xz,vec2(-n.z,n.x)),w.y);
  vec2 block=u*vec2(1.248,2.496);
  vec2 aa=clamp(fwidth(block),.001,.25);
  block.x+=.5*mod(floor(block.y),2.);
  vec2 dist2=.5-abs(fract(block)-.5);
  vec2 grout=smoothstep(vec2(.005,.009)-aa,vec2(.005,.009)+aa,dist2);
  float noise=hash21(floor(block));
  float joint=1.-min(grout.x,grout.y);
  float visibility=1.-smoothstep(.114,.241,max(aa.x,aa.y));
  vec3 stone=texture2D(concrete,u*.664).rgb;
  tint*=(.582+.581*stone)*(.86+visibility*(.237*(noise-.5)-.45*joint));
  if(dist<79.&&planar<.5)n=normalMap(n,texture2D(rockMap,u*.664).xyz*2.-1.,u,.284);
  rough=.662-.41*wet+.074*joint;
  glass=wet*(.1+.061*noise);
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
  em=pedestrianHead(t,m,dist);tint=vec3(.007,.011,.014);rough=.18;metal=.37;
 }else if(k==182){
  float d=length(m-.5),aa=clamp(fwidth(d),.001,.113);
  float ring=1.-smoothstep(.023,.039+aa,abs(d-.427));
  float plus=min(stroke(m,vec2(.281,.499),vec2(.715,.499)),stroke(m,vec2(.5,.281),vec2(.5,.715)));
  em=tint*(ring*.647+1.-smoothstep(.036,.078+aa,plus))*(1.279+.181*sin(clockTime*2.));
  tint=vec3(.019);metal=.41;rough=.217;
 }else if(k==183||k==184){
  float t=mod(clockTime+(k==183?.0:23.),46.);
  float pulse=t>36.528?.747+.253*sin(clockTime*7.94):1.;
  vec3 ink=t>=22.18&&t<44.928?vec3(.01,1.,.44)*pulse:vec3(1.,.026,.0);
  em=ink*(.618+1.672*night);
  tint=ink*.134;rough=.18;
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
 // Perforated breeze blocks, timber sunshades and standing seams on
 // the upper storeys. Fade the pattern before it becomes subpixel.
 if(k==186){
  vec2 p=m*vec2(2.93,3.437);
  vec2 q=fract(p)-.5;
  float f=clamp(length(fwidth(p))*.451,.001,.63);
  float aa=1.-smoothstep(.139,.543,f);
  float r=length(q*vec2(.89,1.));
  float cut=min(abs(r-.272)-.084,abs(q.x*q.y)-.013);
  float hole=smoothstep(-.024-f,.004+f,cut);
  float joint=smoothstep(.464-f,.496+f,max(abs(q.x),abs(q.y)));
  vec3 tangent=vec3(-n.z,0.,n.x);
  n=normalize(n+(tangent*q.x+vec3(0.,q.y,0.))*aa*(.24+1.123*hole)*sign(r-.272));
  tint*=mix(.742,1.-.861*hole-.103*joint,aa);
  em=tint*night*.257*aa*hole;
  rough=.562;
 }else if(k==187||k==188){
  float x=k==187?m.x*7.657:m.x*2.346;
  float a=clamp(fwidth(x),.0004,.596);
  float fade=1.-smoothstep(.173,.669,a);
  float u=fract(x);
  float rib=smoothstep(.118-a,.19+a,abs(u-.5));
  float groove=k==187?smoothstep(.261-a,.371+a,abs(u-.5)):1.-smoothstep(.041-a,.064+a,abs(u-.5));
  vec3 tangent=vec3(-n.z,0.,n.x);
  n=normalize(n+tangent*fade*(.416*sign(u-.5)*(1.-rib)));
  tint*=.896+.162*hash21(vec2(floor(x),2.))-(k==187?.632:.414)*fade*groove;
  rough=k==187?.41:.275;metal=k==187?.28:.719;
 }
 // Each lift core carries an original set of abstract reliefs. Cut lines
 // follow the cylinder in metres, without pinching toward the back seam.
 if(k==185){
  float turn=atan(n.z,n.x)/6.283185307;
  float waves=turn*7.+w.y*.445;
  vec2 z=vec2(turn*13.,w.y*1.128);
  float phase=sin(waves*6.2831853+2.448*fb(w.yz*.491));
  vec2 uv=fract(z)-.5;
  vec2 aa=clamp(fwidth(z),.001,.33);
  float tile=hash21(floor(z)+floor(w.xz*.0431));
  float l=length(uv*vec2(1.,1.407));
  float groove=abs(l-.31-.049*phase);
  float echo=abs(abs(uv.x)*.831+abs(uv.y)-.312);
  float s=mix(groove,echo,step(.498,tile));
  float a=.5*length(aa);
  float mark=(1.-smoothstep(.019-a,.025+a,s))*(1.-smoothstep(.044,.148,a));
  float eye=1.-smoothstep(.006,.058+a,abs(l-.082));
  vec3 t=vec3(-n.z,0.,n.x);
  n=normalize(n+mark*.269*(t*uv.x+vec3(0.,uv.y*.913,0.))*sign(l-.31));
  tint*=.747+.371*texture2D(concrete,vec2(turn*4.,w.y*.481)).r;
  tint*=1.+(tile-.5)*.093-.451*mark-.338*eye;
  em=vec3(.73,.291,.092)*night*step(.853,tile)*(.641*eye+.216*mark);
  rough=.562;
 }
 if(k==153){
  float p=w.y*10.83+fb(w.xz*.27)*2.41+fb(w.xz*1.439)*.396;
  float v=smoothstep(.11,.42,fract(p))*(1.-smoothstep(.42,1.,fract(p)));
  float aa=1.-smoothstep(.146,.587,fwidth(p));
  tint*=.827+.159*fb(w.xz*.476)+(v-.337)*.247*aa;
  n=normalize(n+vec3(0.,sin(6.2831853*p)*.311*aa,0.));
  if(w.x< -18760.&&w.z< -6298.&&abs(n.y)<.73){
   float x=atan(n.z,n.x)*2.546479;
   float dia=min(.5,.52*fwidth(x));
   float seam=1.-smoothstep(.0002,.009+dia,abs(fract(x+.5)-.5));
   tint*=.916+.213*texture2D(concrete,vec2(x*.652,w.y*.192)).r-.313*seam*(1.-smoothstep(.011,.12,dia));
  }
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
 if(k==173){
  // Stretchers and recessed lime mortar, in metres. Fade the joints
  // in the distance so the brickwork does not shimmer as the car moves.
  vec2 cell=vec2(m.x*4.327,w.y*10.917);
  float aa=max(fwidth(cell.x),fwidth(cell.y));
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 st=fract(cell)-.5;
  float edge=max(abs(st.x)*.966,abs(st.y)*1.024);
  float joint=smoothstep(.453-min(.191,aa*.463),.484+min(.191,aa*.463),edge);
  float grit=fb(w.xz*35.41+w.yy*28.51);
  float detail=1.-smoothstep(.143,.842,aa);
  tint*=.81+.252*hash21(floor(cell))+.126*grit;
  tint=mix(tint,vec3(.293,.229,.184),mix(.116,joint,detail));
  if(dist<42.&&planar<.5){
   vec3 bevel=vec3(-n.z,0.,n.x)*st.x+vec3(0.,st.y,0.);
   n=normalize(n+bevel*.66*joint*detail);
  }
  rough=.83-.331*wet;
 }
 if(k==172){
  // Glass light flutes. Vertical sweeps transition through saturated
  // jade, ultramarine and pearl as the sun drops below the horizon.
  vec2 delta=w.xz-vec2(-3350.5,3027.8);
  float z=w.y/88.;
  float phi=atan(delta.y,delta.x+.00001);
  float t=clockTime*.68;
  float p=phi*.31831+z*1.32;
  float stripe=.5+.5*sin(40.72*z+4.*phi-3.18*t);
  float pearl=pow(stripe,9.);
  float cascade=fract(.19*t-.679*z+.123*sin(phi+p*4.+t));
  float sparkle=pow(max(0.,1.-abs(cascade-.38)*7.),2.);
  vec3 arc=mix(vec3(.036,.041,.613),vec3(.031,.907,.823),.5+.5*sin(1.26*t+7.*z+phi));
  arc=mix(arc,vec3(1.,.253,.048),smoothstep(.5,.94,sin(z*9.4-1.19*t)));
  arc=mix(arc,vec3(.862,.893,1.),pearl*.71);
  float gain=.077+.183*stripe+sparkle;
  tint=mix(tint,arc,.388+.49*night);
  em=arc*gain*(.542+3.731*night)+vec3(1.,.944,.751)*pearl*(.118+1.897*night);
  metal=.712;rough=.124;glass=.39;
 }
 if(k==171){
  // Marine decking. Dimensions are in metres so the same plank pitch
  // survives ramps, long spans and differently tessellated lookouts.
  vec2 p=mat2(.983,-.183,.183,.983)*w.xz;
  vec2 uv=p*vec2(.267,3.861);
  vec2 deriv=clamp(fwidth(uv)*.55,.0009,.45);
  float lane=floor(uv.y);
  uv.x+=mod(lane,3.)*.33333333;
  float timber=hash21(floor(uv));
  vec2 cell=abs(fract(uv)-.5);
  vec2 groove=smoothstep(vec2(.4987,.483)-deriv,vec2(.4999,.493)+deriv,cell);
  float fade=1.-smoothstep(.053,.42,deriv.y);
  float seam=max(groove.x,groove.y)*fade;
  vec2 samplePoint=vec2(p.x*.192+timber,p.y*6.5+.062*sin(p.x*1.781));
  float grain=.782+.314*fb(samplePoint)+.209*fb(samplePoint*3.97);
  float silver=smoothstep(.281,.858,fb(p*.126));
  tint=mix(tint,vec3(.376,.287,.207),silver*.421);
  tint*=mix(1.,grain*(.789+.286*timber),.42+.58*fade)*(1.-.77*seam);
  if(dist<42.&&planar<.5){
   vec3 bump=texture2D(rockMap,p*vec2(.098,.329)).xyz*2.-1.;
   n=normalMap(n,bump,p,.213);
   vec2 bead=vec2((.5-cell.x)*3.746,(.5-cell.y)*.259);
   float rivet=1.-smoothstep(.005,.012+deriv.y*.187,length(bead-vec2(.061,.043)));
   tint=mix(tint,vec3(.151,.126,.116),rivet*fade);
  }
  rough=.49-.229*wet+.156*seam;glass=.039+wet*.119;
 }
 if(k==170){
  vec2 tile=fract(m)-.5;
  float aa=clamp(length(fwidth(m)),.003,.44);
  vec2 xy=abs(tile);
  float r=length(tile);
  float angle=atan(tile.y,tile.x+.00001);
  float grout=smoothstep(.472-aa,.488+aa,max(xy.x,xy.y));
  float frame=smoothstep(.378-aa,.421+aa,max(xy.x,xy.y));
  float blossom=.233+.068*cos(8.*angle);
  float petal=1.-smoothstep(blossom-aa,blossom+aa,r);
  float leaf=1.-smoothstep(.078-aa,.095+aa,length(xy-.28));
  vec3 flora=mix(vec3(.929,.791,.583),tint,frame);
  flora=mix(flora,vec3(.029,.264,.182),leaf);
  flora=mix(flora,mix(tint,vec3(.813,.129,.113),.27+.12*sin(angle*8.)),petal);
  flora=mix(flora,vec3(.973,.652,.143),1.-smoothstep(.037-aa,.076+aa,r));
  flora*=1.-.43*grout;
  tint=mix(flora,.33*vec3(.792,.652,.537)+.52*tint,smoothstep(.202,.426,aa));
  rough=.229+.162*grout;glass=.068;
 }
 if(k==160||k==161){
  vec2 cell=k==160?mat2(.846,-.534,.534,.846)*w.xz*2.42:m*5.81;
  vec2 uv=abs(fract(cell)-.5);
  float aa=max(.005,min(.45,max(fwidth(cell).x,fwidth(cell).y)));
  float edge=max(uv.x,uv.y);
  float border=smoothstep(.487-aa,.487+aa,edge);
  float tile=hash21(floor(cell));
  float accent=step(.5,mod(floor(cell.x)+floor(cell.y),2.));
  float motif=1.-smoothstep(.04-aa,.04+aa,abs(length(uv-.304)-.171));
  float scale=1.-smoothstep(.192,.441,aa);
  tint*=.779+.229*tile+.131*fb(w.xz*11.);
  if(k==160){
   float lace=abs(fract((length(w.xz-vec2(-166.4,595.4))+.311)*.124)-.5);
   float stone=(1.-smoothstep(.034,.064,lace))*.76;
   tint=mix(tint,vec3(.101,.153,.143),stone);
   tint*=1.-scale*(.123*accent+.119*motif);
   rough=.327;glass=.069;
  }else{
   tint=mix(tint,vec3(.833,.707,.408),scale*(motif+.23*accent));
   rough=.331;
  }
  tint=mix(tint,vec3(.064,.058,.041),scale*border*.92);
 }
 if(k==174){
  float chase=.4+.6*smoothstep(.63,.994,sin(m.x*.07+m.y*.036+clockTime*.51));
  metal=.38;rough=.22;
  em=tint*(.202+(2.047+.646*chase)*night);
 }
 if(k==175){
  int typ=int(floor(m.y));
  float height=fract(m.y);
  float aa=clamp(fwidth(m.x)*.091,.006,.468);
  float curtain=abs(fract(m.x*.243)-.5);
  float blade=1.-smoothstep(.382-aa,.382+aa,curtain);
  float strip=.5+.5*sin(m.x*.244-height*3.);
  float leak=pow(1.-height,3.)+pow(height,8.);
  float lamp=.042+leak*.25;
  if(typ==1||typ==4||typ==7)lamp=.189+strip*.234+leak*.27;
  if(typ==3||typ==8||typ==11)lamp=.063+.271*strip;
  if(typ==2||typ==5)lamp=.003+.079*step(.542,strip);
  if(typ==9)lamp=.021+leak*.129;
  em=tint*night*lamp*(.273+.727*blade);
  tint=tint*.302+vec3(.021,.035,.047);
  metal=.642;rough=.287;glass=.274;
 }

 if(k==179){
  // Expanded metal in five reds, on the same metre grid around all four
  // rounded corners. At a distance use the mean coverage of the weave.
  vec2 p=m/vec2(1.01,1.824);
  vec2 fw=clamp(.73*fwidth(p),.0007,.32);
  vec2 ab=abs(fract(p)-.5);
  vec2 bar=smoothstep(vec2(.49)-fw,vec2(.496)+fw,ab);
  float blur=smoothstep(.148,.524,max(fw.x,fw.y));
  float sep=max(bar.x,bar.y)*(1.-blur);
  float roll=hash21(floor(p));
  vec3 paint=vec3(.648,.024,.018);
  if(roll<.2)paint=vec3(.524,.037,.016);
  if(roll>.4)paint=vec3(.969,.045,.036);
  if(roll>.622)paint=vec3(.814,.024,.068);
  if(roll>.807)paint=vec3(.974,.132,.066);
  vec2 wire=mat2(1.,-.551,1.,.551)*m*7.11;
  vec2 footprint=fwidth(wire);
  float clear=1.-smoothstep(.18,.674,max(footprint.x,footprint.y));
  vec2 cell=abs(fract(wire)-.5);
  float hole=1.-smoothstep(.147,.26,max(cell.x,cell.y));
  float dotWeight=.705+.241*sin(p.x*1.913);
  float view=pow(1.-sat(abs(dot(n,V))),2.);
  float crosshatch=mix(.776,1.-hole*.871,clear);
  float shade=1.-smoothstep(.145,.5,ab.y)*.21*(1.-blur);
  vec3 coat=mix(paint,vec3(.682,.045,.031),.43+blur*.424)*tint;
  tint=coat*(.741+.212*dotWeight)*crosshatch*shade*(.943-.492*sep);
  float highlight=.5+.5*cos(m.x*.742);
  float level=pow(1.-fract(m.y/14.072),2.);
  em=coat*night*(.128+.482*highlight*level+.151*view)*crosshatch*(1.-.637*sep);
  metal=.297;rough=.41;trans=.137;
 }
 if(k==181){
  // Rolled titanium soffits. A slow white tracer washes across the
  // brushed surface between the warm rail and the cold inlaid strip.
  float u=m.x*.577;
  float fw=clamp(fwidth(u),.00001,.46);
  float fade=1.-smoothstep(.084,.52,fw);
  float joint=smoothstep(.493-fw,.497+fw,abs(fract(u)-.5))*fade;
  float slot=smoothstep(.576,.601,m.y)-smoothstep(.813,.821,m.y);
  float rib=(.5+.5*sin(153.*m.y))*(1.-smoothstep(.005,.039,fwidth(m.y)));
  float sweep=fract(m.x*.013-clockTime*.095);
  float light=pow(max(.0,1.-abs(sweep-.5)*2.),9.);
  tint*=mix(vec3(.928,.901,.827),vec3(.48,.562,.714),m.y);
  tint*=.94+.053*rib-.458*joint-.596*slot;
  rough=.251+.139*joint+.109*slot;
  metal=.571;
  em=tint*(.089+.327*night+light*.67)*(1.-slot);
  em+=vec3(.327,.756,1.)*light*night*.56;
 }
 if(k==180){
  // Curved ceramic intake cowls. Raked light runs from the base out to
  // each lip. Foreshortening the seams keeps the petals calm in motion.
  float width=clamp(fwidth(m.x)*12.212,.003,.492);
  float seam=smoothstep(.484-width,.49+width,abs(fract(12.*m.x)-.5));
  float fade=1.-smoothstep(.103,.48,width);
  float layer=.728+.284*pow(.5+.5*sin(m.x*22.),2.);
  float lamp=.44+.384*pow(1.-m.y,1.293)+.538*pow(m.y,8.);
  float red=smoothstep(.103,.421,tint.r-tint.g);
  vec3 lift=mix(vec3(.545,.36,.296),vec3(1.,.611,.34),red);
  tint*=.95-.409*seam*fade;
  em=tint*lift*(.092+night*lamp*layer*1.644);
  rough=.284;metal=.314;
 }
 if(k==178){
  // Pale limestone end panels. Open joints shade one edge of the
  // return, with a gentle gradient from narrow architectural uplights.
  vec2 uv=m/vec2(1.548,1.754545);
  vec2 df=clamp(.69*fwidth(uv),.0006,.24);
  vec2 cell=abs(fract(uv)-.5);
  vec2 groove=smoothstep(vec2(.491)-df,vec2(.496)+df,cell);
  float seam=max(groove.x,groove.y)*(1.-smoothstep(.093,.491,df.x+df.y));
  float tile=hash21(floor(uv+43.91));
  float atten=1.-smoothstep(.073,.31,df.x);
  float stone=texture2D(concrete,m*.167).r;
  float strut=.089*pow(.5+.5*cos(m.x*5.013),2.);
  float relief=.681+.092*tile+.393*stone-.358*seam;
  tint*=mix(.875,relief,.559+.441*atten)-strut;
  float source=fract(m.y/35.09);
  float uplight=pow(1.-source,3.)*.682+.295*pow(source,3.);
  float channel=.154+.423*pow(.5+.5*cos(m.x*1.47),3.);
  em=tint*vec3(1.,.695,.415)*night*(.042+.224*uplight*channel);
  rough=.461;metal=.085;
 }
 if(k==177){
  // Staggered, embossed scales. Keep the directional glint at skyline
  // distances, then resolve the individual folded seams on approach.
  vec2 p=m*vec2(.847,.938);
  vec2 df=fwidth(p);
  p.x+=.5*mod(floor(p.y),2.);
  vec2 plate=fract(p)-.5;
  float seam=max(.896*abs(plate.x),abs(plate.y-.506*plate.x*plate.x+.046));
  float aa=clamp(.43*max(df.x,df.y),.003,.4);
  float bands=1.-smoothstep(.432-aa,.458+aa,seam);
  float f=1.-smoothstep(.33,.932,max(df.x,df.y));
  float panel=hash21(floor(p));
  float cell=clamp(bands*(.826+plate.y*.353+plate.x*.22+.26*panel),.03,1.14);
  float flow=.5+.5*sin(.115*m.x-.46*m.y+clockTime*.176);
  float edge=pow(1.-sat(dot(V,n)),3.);
  float beam=pow(.5+.5*sin(m.x*.337+m.y+.65*dot(V,vec3(18.,4.,6.))),4.);
  float lamp=.185+.151*edge+.313*flow+.277*beam;
  em=tint*(.08+night*.822)*lamp*mix(.748,cell,f);
  tint*=mix(.864,cell,f);
  metal=.682;rough=.265;
 }
 if(k==176){
  float a=texture2D(words,m).a;
  float coverage=smoothstep(.036,.71,a);
  if(a<.035)discard;
  em=tint*coverage*(.313+1.838*night);
  tint*=coverage;
  rough=.227;
 }
 if(k==167){
  float angle=atan(w.x-2481.2,w.z+2037.9);
  vec3 outward=normalize(w-vec3(2481.2,-124.71,-2037.9));
  n=(dot(outward,V)<.0?-1.:1.)*outward;
  float h=atan(outward.y,length(outward.xz));
  vec2 cell=vec2(angle*48./6.2831853,h*27.);
  float aa=clamp(.017+max(fwidth(cell.x),fwidth(cell.y))*.432,.017,.384);
  float line=smoothstep(.452-aa,.474+aa,max(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5)));
  float spin=angle*2.+h*7.+clockTime*.639;
  float glow=pow(max(.0,sin(spin)),3.);
  float red=.5+.5*sin(angle*4.+h*11.+.431*clockTime);
  vec3 lit=mix(vec3(.232,.486,1.),vec3(1.,.027,.011),smoothstep(.211,.734,red));
  tint*=.891+.089*fb(cell*.41)-.223*line;
  em=night*(.131+.893*glow)*lit*(1.-.537*line);
  metal=.619;rough=.337;trans=.375;
 }
 if(k==168){
  vec2 f=fract(m);
  float aa=1.-smoothstep(.28,1.528,max(fwidth(m.x),fwidth(m.y)));
  float seat=smoothstep(.04,.29,f.y)*(1.-smoothstep(.814,.956,f.y));
  seat*=.64+.36*smoothstep(.017,.137,f.x);
  float stripe=step(.333,fract(w.x*.011+w.z*.009));
  vec3 fabric=mix(tint,vec3(.919,.781,.708),step(.932-.263*stripe,hash21(floor(m))));
  tint=mix(tint*.731+.071,mix(vec3(.05,.046,.04),fabric,seat),aa);
  em=tint*(.216+.153*night);rough=.519;
 }
 if(k==169){
  float green=.665+.126*step(.5,fract((m.y-7.5)/10.5))+.209*fb(w.xz*.62);
  tint*=green;
  if(dist<88.)tint*=.936+.187*fb(w.xz*28.);
  em=tint*(.127+.391*night);rough=.796;
 }
 if(k==64){
  // Gilt silk brocade, rim sheen from the fibre tips.
  float incidence=sat(abs(dot(n,V)));
  float sheen=(1.-incidence)*(1.-incidence);
  tint*=.895+.216*sheen;
  em=tint*(.045+night*(.186+.14*sheen));
  metal=.115;
  rough=.428;
  trans=.239;
 }
 if(k==166){
  vec2 st=m*vec2(507.,441.);
  float weave=.593+.411*step(.5,fract(st.x))*step(.5,fract(st.y));
  float incidence=abs(dot(n,V));
  float pearl=.933-.31*incidence;
  float phase=.893+.107*sin(clockTime*.66+w.x*.138+w.z*.244);
  vec3 dye=tint;
  tint=mix(tint,vec3(.982,.884,.784),.83*day+.043)*pearl;
  tint*=mix(weave,1.,smoothstep(.071,.693,fwidth(st.x)));
  em=tint*.11+night*(tint*.344+dye*.254)*phase;
  trans=.672;
  rough=.739;
 }
 if(k==165){
  float p=w.y*26.;
  float stripe=(1.-smoothstep(.014,.09,abs(fract(p)-.5)))*(1.-smoothstep(.016,.649,fwidth(p)));
  float rim=pow(max(0.,1.-abs(dot(n,V))),2.);
  float grain=.82+.13*fb(w.xz*49.)+.15*fb(w.zy*26.);
  tint*=grain*(1.-stripe*.23);
  em=tint*(.14+night*1.827)*(1.-.517*rim);
  rough=.8;
 }
 if(k==164){
  vec2 p=vec2(dot(w.xz,vec2(-n.z,n.x)),w.y)*.42;
  vec3 img=texture2D(murals,m).rgb;
  vec3 stucco=texture2D(concrete,p).rgb;
  tint=img*img*(.69+stucco*.563);
  if(dist<38.&&planar<.5)n=normalMap(n,texture2D(rockMap,p).xyz*2.-1.,p,.417);
  rough=.926-.18*wet;
  em=tint*.07*night;
 }
 if(k==163){
  vec2 size=vec2(.5,.25);
  vec2 low=floor(m/size)*size;
  vec2 ray=vec2(dot(V,vec3(-n.z,0.,n.x)),V.y);
  vec2 st=clamp(m+ray*vec2(.038,-.021),low+.004,low+size-.004);
  vec3 image=textureLod(windows,st,max(.0,log2(max(1.,dist)*.084))).rgb;
  tint=image*image;
  em=tint*(.089+.489*night);
  glass=.188;rough=.231;
 }
 if(k==162){
  float rib=fract(m.y*11.66);
  float detail=1.-smoothstep(.025,.111,fwidth(m.y));
  tint*=1.-detail*(.14+.35*rib+.23*smoothstep(.79,1.,rib));
  rough=.45;
 }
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
 ${shipSurfaces}
 float shade=shadeAt(w,n);
 vec3 direct=sunDiffuse(n,shade);
 float nv=sat(dot(V,n)),edge=power5(1.-nv);
 vec3 col=tint*(hemi(n)*ao+direct)*(1.-metal*.665);
 if(trans>.0){
  col+=tint*(sunlight*shade*(.37*sat(-dot(n,keyDir)))+ambient*.11)*trans;
 }
 if(metal>.015||glass>.0||rough<.28){
  vec3 env=softBox(n,V,rough);
  #ifdef TIDELINE
  // A glossy cabin floor reflects the brass-lit ceiling. Limit the
  // high-energy sky reflection to windows and outdoor surfaces.
  vec3 panel=vec3(.24,.14,.071)*(.36+.83*pow(max(0.,n.y),6.));
  env=mix(env,panel+env*.28,interior*(1.-glass)*.863);
  #endif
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
 laminate:T.ShaderMaterial
 walls:T.ShaderMaterial
 greens:T.ShaderMaterial
 constructor(public d:Optics){
  d.u.controls={value:new T.Vector4()}
  d.u.words={value:null}
  this.standard=this.make(common)
  this.greens=this.make(common,{SWAY:1})
  this.walls=this.make(wallProgram)
  this.standard.userData.earlyZ=this.walls.userData.earlyZ=true
  this.laminate=this.make(laminateFragment)
  this.laminate.transparent=true
  this.laminate.userData.pane=true
  this.laminate.depthWrite=false
 }
 make(fragmentShader:string,defines:Record<string,number>={},vertexShader=streetVertex){
  return new T.ShaderMaterial({uniforms:this.d.u,side:T.DoubleSide,fragmentShader,vertexShader,defines})
 }
 dispose(){
  this.standard.dispose()
  this.greens.dispose()
  this.walls.dispose()
  this.laminate.dispose()
 }
}
