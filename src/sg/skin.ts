import * as T from 'three'
import {Optics,value} from './optics'
import {streetVertex,streetFunctions} from './helios'
const local=`
varying vec3 localP,fibre;
uniform vec4 expression,headShape,gesture;
uniform float years;
`
// Move the lids in front of the cornea. Lashes turn around the rim
// instead of collapsing into a line, and the iris stays circular.
export const lidMotion=`
vec2 moveLid(vec3 p,vec2 anchor,int k,float amount,float dx){
 float closeY=.11138+.077*dx+5.*dx*dx;
 float easeZ=1.-smoothstep(.011,.018,abs(dx));
 vec2 base=p.yz;
 vec2 fibre=vec2(0.);
 if(k==202||k==206||k==208){
  base=vec2(anchor.x,-abs(anchor.y))*.001;
  fibre=p.yz-base;
  if(anchor.y<0.){
   float a=amount*(k==206?1.142:.583);
   fibre=mat2(cos(a),-sin(a),sin(a),cos(a))*fibre;
  }
 }
 vec2 centre=vec2(closeY,base.y-.001*easeZ);
 return mix(base,centre,amount*.995)+fibre;
}
`
const vertex='attribute vec3 flow;'+local+lidMotion+streetVertex.replace('vec3 p=position,n=normal;',`
 vec3 p=position,n=normal;
 localP=p*1000.;fibre=mat3(modelMatrix)*flow;
 int k=int(surface+.47);
 if(k==200)fibre=flow;
 if((k==200||k==203)&&p.z<-.031){
  float q=abs(localP.x);
  float ridge=exp(-pow(abs(localP.y-129.)/8.4,2.))*(1.-smoothstep(42.,64.,q))*smoothstep(4.,16.,q);
  float raise=(gesture.y-.17*gesture.z)*(.51+.46*sign(p.x));
  p.y+=ridge*raise*.0031;
  if(k==200){
   float cheek=exp(-pow(abs(localP.y-88.)/15.3,2.)-pow(abs(q-33.)/24.,2.));
   p.y+=gesture.x*cheek*.00233;
   p.z-=gesture.x*cheek*.00169;
  }
 }
 if(k==200||k==201||k==202||k==206||k==208){
  vec2 eye=vec2(abs(localP.x)-headShape.x,localP.y-113.);
  float mask=(1.-smoothstep(6.85,15.,abs(eye.y)))*(1.-smoothstep(15.,20.,abs(eye.x)))*(1.-smoothstep(-74.,-65.,localP.z));
  float blink=mix(.026+.051*gesture.x+.057*gesture.z,1.,expression.x)*(k==200?mask:1.);
  p.yz=moveLid(p,uv,k,blink,eye.x*.001);
  if(k==201)localP.y=p.y*1000.;
  if(k==200&&p.z<-.009){
   float jaw=expression.w*flow.y;
   p.y-=jaw*.00733;
   p.z+=jaw*.00182;
   float x=abs(localP.x);
   float bow=exp(-pow(abs(x-6.67)/4.86,2.))-.682*exp(-pow(x/5.17,2.));
   float peak=exp(-pow(abs(localP.y-headShape.z)/6.82,2.));
   p.y+=.000382*bow*peak;
   p.z-=.00035*peak*bow;
   // The commissures move separately from the centre of the lips.
   float mouth=exp(-pow(abs(localP.y-headShape.z)/13.,2.));
   float width=min(1.,abs(localP.x)*.046);
   float lift=(.279+.106*sin(clockTime*.883+1.97*headShape.w)+.159*sign(localP.x)+.922*gesture.x)*(1.-.47*jaw);
   p.x+=sign(p.x)*width*mouth*(.00028+.00184*gesture.x)*(1.-smoothstep(24.,39.,abs(localP.x)));
   p.y+=width*width*mouth*lift*.00359*(1.-smoothstep(22.,38.,abs(localP.x)));
  }
 }
 if(k>=204&&k<=207&&k!=206){
  float wave=2.16*clockTime+15.*p.x+9.*p.z;
  float sway=smoothstep(.086,.228,.163-p.y+.48*p.z);
  // The ponytail moves about the tie. Free ends inherit hip rotation
  // and footfall, while eye strands and close cuts stay attached.
  float tail=smoothstep(.119,.167,p.z)*(1.-smoothstep(.07,.229,p.y))*step(1.5,headShape.w)*(1.-step(2.5,headShape.w));
  float run=gesture.z,phase=gesture.w;
  p.x+=.0038*sway*sin(wave)+(.031*tail+.006*sway)*run*sin(phase-.85+3.2*p.y);
  p.z+=.0032*sway*sin(wave+2.46)+tail*(.069+.029*sin(phase*2.+p.y*7.1))*run;
  p.y+=sway*run*.005*sin(phase*2.)+tail*run*(.037+.017*cos(phase*2.-1.4));
 }
`).replace('projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)')
// Shared lighting for the skinned hero and instanced pedestrians.
export const portraitLighting=`
uniform sampler2D complexions;
float bump(float x){return exp(-x*x);}
float dot2(vec2 v){return dot(v,v);}
vec3 renderPortrait(vec3 localP,vec3 fibre,vec3 scalpTint,vec4 headShape,vec4 expression,vec4 gesture,float years){
 vec3 v=cameraPosition-worldPoint;
 float h=length(v);v/=h;
 int k=int(finishCode+.5);
 vec3 n=normalize(worldNormal);
 vec3 c=linearInk(pigment),em=vec3(0.);
 vec3 P=localP;
 float a=abs(P.x),z=-P.z,y=P.y;
 float man=headShape.y,idx=headShape.w;
 float side=sign(P.x);
 vec2 eye=vec2(a-headShape.x,y-113.);
 float r=.45,ks=.028,ao=1.,trans=0.;
 vec3 g=vec3(0.);
 vec3 fresnel=vec3(0.);
 float nv=clamp(dot(n,v),.0,1.);
 if(k==200){
  trans=1.;
  float near=smoothstep(44.,77.,z);
  vec2 storeUV=.5*(coord+vec2(mod(idx,2.),1.-floor(idx*.5)));
  vec3 tex=texture2D(complexions,storeUV).rgb;
  // This swatch already contains fine grain. Separate it from the albedo
  // before adding geometric pores, especially under raking light.
  if(idx>1.5&&idx<2.5){
   vec3 mean=textureLod(complexions,storeUV,1.89).rgb;
   float nearField=1.-smoothstep(.991,3.38,h);
   vec3 fine=clamp(tex-mean,vec3(-.075),vec3(.075));
   tex=mix(tex,mean+fine*.257,nearField*.879);
  }
  // Relative albedo preserves individual tones, including street residents.
  vec3 base=idx<.5?vec3(.928,.755,.650):idx<1.5?vec3(.888,.605,.419):idx<2.5?vec3(.682,.489,.404):vec3(.932,.719,.607);
  vec3 detail=clamp(tex/base,vec3(.113),vec3(1.47));
  float mapWeight=smoothstep(1.,21.,y);
  c*=mix(vec3(1.),pow(detail,vec3(1.91,1.92,1.83)),mapWeight*.88);
  float t=a/(21.3+man*2.55+step(1.9,idx)*1.1);
  float taste=y-(headShape.z+1.06*t*t);
  float bow=1.16*bump((a-5.7)*.386);
  float thick=mix(8.51-man*.72,6.46+bow,smoothstep(-2.,2.,taste))*max(.08,1.-.702*pow(t,2.52));
  float lips=near*(1.-smoothstep(thick-1.65,thick+1.46,abs(taste)))*(1.-smoothstep(.77,1.071,t));
  float cleft=near*bump(a*.18)*bump((taste-11.)/5.87);
  ao*=1.-(.12+.182*gesture.x)*near*bump((a-22.12-man*1.9)/2.51)*bump((taste-.89)/2.51);
  ao*=1.-.119*gesture.x*near*bump((a-19.54+.29*(y-63.))/1.69)*bump((y-63.)/11.72);
  float silk=bump((taste+4.5)/2.41)*lips;
  vec3 lipstick=mix(vec3(1.,.728,.782),vec3(.995,.925,.929),man);
  if(idx>1.5&&idx<2.5)lipstick*=vec3(1.1,.785,1.);
  c*=mix(vec3(1.),lipstick,lips);
  ao*=1.-.097*cleft-.127*bump((t-.913)/.13)*bump(taste/3.92)*near;
  ao*=1.-.259*bump((taste+.24)/.94)*lips*(1.-.78*expression.w);
  float vermilion=smoothstep(.107,.73,fibre.z);
  c=mix(c,vec3(.139,.024,.042),vermilion);
  ao*=1.-vermilion*.626;
  float socket=exp(-dot2(eye/vec2(21.,12.72)))*near;
  float blush=exp(-dot2((vec2(a,y)-vec2(41.,90.))/vec2(26.,16.2)))*near;
  float nasal=exp(-dot2((vec2(a,y)-vec2(9.2,71.))/vec2(3.3,2.))) *near;
  float bridge=near*bump(a/5.23)*bump((y-91.)/15.);
  float cheeks=exp(-dot2((vec2(a,y)-vec2(39.,95.))/vec2(26.,9.1)))*near;
  float orbital=near*bump((eye.y-8.0+.014*sqr(eye.x)-.043*eye.x)/1.09)*bump(eye.x/12.87);
  float tear=near*bump((eye.y+6.67-.018*sqr(eye.x)-.076*eye.x)/1.61)*bump(eye.x/11.14);
  float browT=(a-12.8)/41.6;
  float browBase=(man>.5?125.7:126.5)+.47*side;
  float ridgeY=browBase+smoothstep(.066,.708,browT)*mix(idx>1.5?5.88:5.,3.5,man)-5.39*smoothstep(.645,1.064,browT);
  float ridgeW=mix(2.45,3.34,man)*max(.23,1.-pow(sat(browT),3.));
  float brow=near*smoothstep(-.06,.13,browT)*(1.-smoothstep(.861,1.04,browT))*bump((y-ridgeY)/ridgeW);
  c*=mix(vec3(1.),vec3(.148,.129,.151),brow);
  float fold=bump((eye.y-6.3+.021*eye.x*eye.x-.081*eye.x)/.84)*bump(eye.x/11.8)*near;
  vec3 powder=vec3(.719,.521,.498)*smoothstep(-2.,5.,eye.y)*socket;
  c*=vec3(1.)-powder*(.47-.197*man)-fold*.243;
  float temple=smoothstep(47.,79.,a)*smoothstep(99.,145.,y);
  float jawline=smoothstep(-.012,.32,-n.y)*(1.-smoothstep(1.,36.,y))*smoothstep(-17.,-1.,y);
  float fringe=smoothstep(134.,182.,y)*near;
  ao*=1.-.079*socket-.172*orbital-.069*tear-.11*nasal;
  float cavity=smoothstep(.015,.94,fibre.x);
  ao*=1.-.623*cavity;
  c*=mix(vec3(1.),vec3(1.,.841,.826),cavity);
  ao*=1.-.28*jawline-.128*temple-(idx<.5?.382:.202)*fringe;
  ao*=.514+.486*smoothstep(-26.,31.,y+18.*near);
  float hollow=bump((y+1.3)/16.)*smoothstep(4.,35.,z);
  ao*=1.-.26*hollow;
  c*=vec3(1.+blush*.066,1.-blush*.128-.106*socket,1.-.106*blush-.023*socket);
  c*=1.-.126*socket*smoothstep(2.,6.,eye.y);
  float small=1.-smoothstep(.68,2.43,length(fwidth(P)));
  // Use an arc coordinate at the temples. A frontal projection smears
  // stubble, pores and freckles into horizontal lines on a profile.
  vec2 arc=vec2(atan(P.x+.0001,z+11.7)*86.,P.y);
  float pore=hash21(floor(arc*3.68))-.5;
  float variation=fb(arc*.071)-.46;
  float grain=(fb(arc*vec2(1.14,1.19))-.5)*.093+pore*.048;
  c*=1.+grain*(.139+.861*small)+variation*.064;
  g+=vec3(.013,.009,.008)*(cheeks+bridge);
  if(man>.1){
   float shadow=near*(1.-smoothstep(24.,47.+.29*a,y))*(1.-smoothstep(74.,85.,a));
   shadow+=near*.599*exp(-dot2(vec2(a-9.,taste-11.)/vec2(11.,4.6)));
   float stubble=fb(arc*vec2(2.38,2.22));
   float pigment=shadow*(.76+.42*stubble)*(idx<1.5?.511:.218)*(1.-lips);
   c=mix(c,c*vec3(.071,.099,.126),sat(pigment));
  }else{
   vec2 qs=arc*.487;
   float marks=hash21(floor(qs))*(1.-smoothstep(.12,.372,length(fract(qs)-.5)));
   float freckles=smoothstep(.858,.951,marks)*blush*(.32+small*.46);
   c*=1.-.408*freckles;
  }
  if(years>.01){
   float arc=12.+sqrt(max(0.,65.-y))*2.14+.17*(65.-y);
   float crease=bump((a-arc)/1.561)*bump((y-55.)/17.5);
   float eyelid=eye.y+10.2-.028*eye.x*eye.x;
   crease+=bump(eyelid/1.471)*bump(eye.x/13.3);
   crease+=bump((eyelid+3.1)/1.032)*bump(eye.x/14.)*.42;
   crease+=.406*bump((y-148.+.005*a*a)/1.081)*bump(a*.032);
   crease+=.349*bump((y-156.+.005*a*a)/1.076)*bump(a*.027);
   c*=(1.-years*.314*crease*near)*(1.+years*(variation*.091+small*pore*.047));
   ao*=1.-years*.19*bump((y-84.)/11.)*bump((a-29.)/18.);
  }
  float furrow=fb(vec2(P.x*1.637+.062*taste*P.x,P.y*.263));
  float lipTone=(.828+.356*furrow)*(.826+.219*(1.-smoothstep(-3.22,4.01,taste)));
  c*=mix(1.,lipTone,lips);
  r=mix(.512,.315+.08*furrow,lips);
  ks=(.019+.018*lips+.011*cheeks+.012*bridge)*(1.+grain);
  g+=vec3(.061,.044,.038)*silk*bump((P.x-3.)*.093)*(.552+.97*furrow+small*grain);
  g+=c*near*vec3(.041,.016,.018);
  // Dye stops at the hairline. Follow this particular scalp right to the
  // temple and nape instead of fitting a second ellipsoid over the head.
  float qa=atan(a+.001,z+6.);
  float frontEdge=174.+3.7*bump((a-25.)/20.)+man*3.4+side*1.15;
  float band=mix(frontEdge,141.+man*3.58,smoothstep(.42,1.079,qa));
  band-=22.9*bump((qa-1.167)/.139);
  band=mix(band,128.-6.*man,smoothstep(1.17,1.43,qa));
  band=mix(band,31.+man*9.,smoothstep(1.67,2.532,qa));
  band+=2.87*sin(16.*qa+idx)+1.97*sin(6.1*qa+side);
  float roots=fb(vec2(P.x*1.92+P.z*1.17,P.y*.329+sin(P.x*.083)+P.z*.142));
  float sprouts=fb(vec2(P.x*.279+P.z*.166,P.y*.097-P.z*.012));
  float diffY=y-band+(roots-.5)*6.72+(sprouts-.5)*6.1;
  float fadeCut=man*smoothstep(.46,1.54,qa);
  float coat=smoothstep(-6.,6.62+fadeCut*31.,diffY)*smoothstep(0.,14.,y);
  coat*=1.-smoothstep(76.,81.,a)*(1.-smoothstep(116.,124.,y));
  vec3 dye=scalpTint*(.364+.727*roots+.632*sprouts);
  float shadowFringe=smoothstep(-16.,5.,diffY);
  c*=1.-shadowFringe*.093;
  c=mix(c,dye,coat);
  g*=1.-coat*.746;
  ao*=1.-.114*coat;
  ks=mix(ks,.008,coat);
  r=mix(r,.788,coat);
  trans=1.-coat;
 }else if(k==201){
  if(expression.x>.957)discard;
  float radius=6.191-.171*man;
  // A tiny inward verge keeps near focus comfortable. Only shift the
  // iris, leaving the upper lid shadow anchored to the eye socket.
  float verge=idx<.5?.467:idx<1.5?.31:idx<2.5?.29:.364;
  vec2 p=(eye-vec2(side*expression.y-verge,expression.z+.437))/radius;
  float d=length(p);
  float b=atan(p.y,p.x);
  float t=fb(vec2(b*21.,d*2.97))*.55+.45*fb(vec2(b*57.+d*1.36,d*4.));
  float ring=1.-smoothstep(.779,1.002,d);
  vec3 iris=c*(.65+2.279*t)*(1.-.457*p.y);
  iris+=vec3(.056,.018,.004)*t*bump((d-.53)/.17);
  iris*=mix(.099,1.,ring);
  iris=mix(vec3(.0026,.0017,.0034),iris,smoothstep(.39+.087*(1.-day),.476+.087*(1.-day),d));
  float red=.224*smoothstep(.95,2.6,d);
  vec3 sclera=vec3(.482,.445-red*.461,.423-red*.452);
  float margin=1.-smoothstep(.022,.281,min(coord.y,1.-coord.y));
  float edgeDist=min(coord.x,1.-coord.x);
  float redEdge=(1.-smoothstep(.03,.234,edgeDist))+.42*margin;
  float vessel=abs(sin(9.67*eye.y+6.13*fb(eye*.916)+.24*eye.x));
  float vein=(1.-smoothstep(.015,.219,vessel))*smoothstep(1.31,2.477,d);
  sclera.gb*=1.-.117*vein-.174*redEdge;
  // Lacrimal lake, the inner pink fold, then the clear tear film.
  float edge=.107+.031*bump((coord.y-.26)/.39);
  float corner=1.-smoothstep(edge-.024,edge+.023,coord.x);
  sclera=mix(sclera,vec3(.352,.106,.095),corner);
  sclera*=1.-.326*redEdge;
  c=mix(iris,sclera,smoothstep(.911,1.04,d));
  float duct=1.-smoothstep(.277,.522,abs(coord.x-.51));
  ao=mix(.365,.936,duct);
  ao*=.821+.179*(1.-bump((coord.x-.103)/.149));
  ao*=.278+.722*(1.-smoothstep(.274,.951,coord.y));
  ao*=.51+.49*smoothstep(0.,.277,coord.y);
  // The larger catchlight follows the sky while the smaller reflection
  // remains aligned with the cornea as the pupil shifts.
  vec2 key=vec2(.328*side,.374)+.039*vec2(side*keyDir.x,keyDir.y);
  vec2 glint=(p-key)*vec2(.937,1.16);
  float broad=bump(length(glint)/.214)*.367;
  vec2 highlight=abs(glint)*vec2(.88,1.16);
  float core=1.-smoothstep(.052,.139,mix(length(highlight),max(highlight.x,highlight.y),.48));
  float fill=bump(length(p+vec2(.301*side,.231))/.067)*.38;
  em=vec3(.994,.971,.935)*(.562+.523*day)*(broad+core+fill);
  float strip=bump((p.y-.328+.114*p.x*p.x)/.084)*bump(p.x/1.009);
  em+=vec3(.018,.027,.043)*(strip+1.38*bump((p.y-.397)/.256)*bump(p.x/.797));
  em+=vec3(.15,.159,.186)*bump((p.y+.517)/.249)*bump(p.x/.694)*iris;
  float tearFilm=bump((coord.y-.055)/.033)*(.731+.269*sin(eye.x*.857+side));
  float lake=bump((coord.y-.318)/.144)*bump((coord.x-.089)/.047);
  em+=vec3(.085,.068,.061)*(tearFilm*bump(eye.x/11.86)+lake);
  em+=ao*c*vec3(.161,.155,.159)*(.746+.254*day);
  ks=.011;r=.243;
 }else if(k==209){
  float gap=1.-smoothstep(3.,22.,a);
  ao=(.216+.467*gap)*(.515+.487*(1.-smoothstep(0.,.497,coord.y)));
  r=.372;ks=.003;
 }else if(k==208){
  // A low-contrast, moist meniscus. Its highlights fade under the
  // eyelids instead of drawing a bright white outline at distance.
  c=c*vec3(.671,.483,.423)+vec3(.038,.009,.006);
  trans=.73;ao=.774;r=.321;ks=.021;
 }else if(k==202||k==203||k==206){
  ao=.889+.398*fb(localP.xy*vec2(1.41,.314));r=.639;ks=.008;
 }else{
  // Tapered fibre bundles. The anisotropic secondary lobe follows the
  // groom direction rather than the world vertical.
  vec2 uv=coord;
  float scale=k==207?2.1:61.39;
  float stripe=uv.x*scale+uv.y*1.92+.831*sin(uv.y*7.4+uv.x*3.7);
  float fine=1.-smoothstep(.57,4.78,fwidth(stripe));
  float st=mix(.51,fb(vec2(stripe,uv.y*2.85)),fine);
  float wisp=fb(vec2(uv.x*16.75,uv.y*2.11));
  float filament=.48+.52*cos(stripe*3.14159);
  float locks=fb(vec2(uv.x*17.08+sin(12.3*uv.y+1.397*uv.x)*.407,uv.y*2.64));
  float edgeLine=1.-smoothstep(.46,.947,uv.y);
  if(k==204&&h<1.941&&uv.y>.649&&locks+.314*st+edgeLine<.535*(1.-smoothstep(1.11,1.941,h)))discard;
  float separations=.271+.539*wisp+.612*st+.319*mix(.48,filament,1.-smoothstep(.16,1.17,fwidth(stripe)));
  float along=smoothstep(.066,.413,uv.y+.099*st);
  // Darker regrowth at the nape below the silver lengths.
  if(idx>2.5)along*=.21+.789*smoothstep(114.,203.,y+24.*st);
  c=mix(scalpTint*.714,c,along);
  c*=separations;
  ao=k==205?.591:.428+.534*along;
  if(k==204||k==207){
   vec3 tangent=normalize(fibre+vec3(.00003));
   vec3 hv=normalize(keyDir+v);
   float clump=.143*(wisp-.47)+.139*(st-.5);
   c*=.528+.877*locks;
   float lobe=bump((dot(tangent,hv)-.074+clump)/.153);
   float soft=bump((dot(tangent,normalize(v+vec3(0.,.536,.05)))+.119+clump)/.231);
   float fib=.146+.696*st+.136*wisp+.597*locks;
   float sheen=.354+.704*day;
   g+=vec3(.0134,.015,.0243)*(.197+soft)*fib*sheen;
   g+=c*.143*soft*sheen*fib;
   float silky=bump((dot(tangent,normalize(v+vec3(-.76,.227,.264)))+.155+clump*.661)/.101);
   g+=vec3(.017,.019,.025)*silky*sheen*fib;
   fresnel=sunlight*lobe*(.018+.045*wisp)*smoothstep(-.47,.61,dot(n,keyDir));
   fresnel*=.88+.341*st;
  }
  r=.681;ks=.0058;
 }
 vec3 p=worldPoint;
 float shade=shadeAt(p,n);
 vec3 edge=vec3(.036,.053,.074)*pow(1.-nv,3.6)*(.47+.536*day);
 float diff=dot(n,keyDir),s=sat((diff+.47)/1.47);
 vec3 direct=mix(sunDiffuse(n,shade),sunlight*shade*s,trans*.57);
 vec3 glow=trans*vec3(.162,.052,.022)*sunlight*shade*sat(-diff+.191);
 // Broad window light, warm street bounce and a soft secondary specular
 // lobe keep the face dimensional below viaducts and under cloud.
 vec3 bounce=hemi(n);
 vec3 frameN=normalize(mat3(viewMatrix)*n);
 vec3 wide=normalize(vec3(-.946,.574,.497));
 float wrap=sat((dot(frameN,wide)+.236)/1.236);
 float wash=pow(sat(dot(frameN,normalize(wide+mat3(viewMatrix)*v))),19.);
 float rim=pow(sat(dot(frameN,normalize(vec3(.973,.148,-.159)))),2.86);
 float facial=k<=203?1.:0.;
 float power=facial*(1.-.48*shade*day);
 bounce*=mix(vec3(1.),vec3(.587,.649,.761)+vec3(.969,.862,.761)*wrap,power);
 bounce+=power*vec3(.026,.014,.01)*sat(-n.y);
 g+=trans*ks*(wash*2.689+rim*2.42)*vec3(1.,.907,.839)*(.32+.683*day);
 g+=rim*(vec3(.044,.073,.123)*(.37+.719*day))*(k>=204?.274:.79-.46*facial);
 vec3 lit=c*ao*(bounce+direct+glow+headlights(p,n)+lamp(p,n,v,r,1.));
 lit+=c*.064*trans*ao+g*ao+edge*(k>=204?.139:.55+trans*.23);
 vec3 reflection=spec(n,v,r,vec3(ks))*sunlight;
 // Thin hairs and lip edges have subpixel highlights at grazing angles.
 // Bound their specular lobe before temporal filtering.
 if(k==200||k==201)reflection=min(reflection,vec3(.174)+c*.143);
 if(k==202||k==203||k==206)reflection=min(reflection,vec3(.013));
 if(k==204||k==205||k==207)reflection=min(reflection,vec3(.027)+c*.208);
 lit+=(fresnel+reflection)*shade*ao;

 if(k==200){
  // Indirect daylight from the opposite facade and the ground. Catch
  // only the side turned away from direct light, retaining the rim.
  float opposite=1.-smoothstep(-.921,.167,dot(keyDir,v));
  float diffuseGain=day*(1.-shade*smoothstep(-.261,.327,diff));
  float extent=(.672+.329*wrap+.231*sat(frameN.y+.18))*(.368+.528*opposite+.351*gold);
  vec3 reflectionCard=vec3(.544,.452,.438)*extent*(1.-.314*rain);
  lit+=diffuseGain*ao*(c*reflectionCard+vec3(.014,.01,.007)*nv);
  float plane=sat(dot(frameN,normalize(vec3(.79,.33,.69)))+.21);
  lit*=mix(1.,.727,day)*(.77+.318*plane);
  lit*=mix(vec3(1.),vec3(.957,.946,.964),smoothstep(55.,85.,z));
 }
 if(k==200){
  // Warm transmitted light along the vermilion edge. It fades inside
  // the mouth as the jaw opens, keeping teeth darker than the face.
  float depth=smoothstep(.13,.716,fibre.z);
  lit*=1.-.652*depth;
  lit+=vec3(.046,.0085,.0102)*depth*(.38+.62*day)*(1.-.88*expression.w);
 }
 if(k==209){
  float cut=1.-smoothstep(.036,.576,coord.y);
  lit=lit*.826+vec3(.249,.223,.199)*ao*(.658+.512*cut)*(.42+.577*day);
  lit*=.091+.909*smoothstep(.034,.316,expression.w);
 }
 if(k==201){
  // Soft translucency limits the left-to-right jump in the white
  // of an eye under an overhang or a very bright window.
  vec3 diffuse=c*ao*(.927*hemi(vec3(0.,.134,0.))+.23*sunlight*shade+.185);
  lit=mix(lit,diffuse,.31)*(.782+.053*shade);
 }
 if(k==208)lit=lit*.843+vec3(.032,.008,.006)*(.36+.64*day);
 lit+=em;
 if(k==201||k==208)lit=mix(lit,vec3(.029,.011,.018),smoothstep(.713,.973,expression.x));
 return fog(lit,-v,h,p.y);
}
`
const fragment=local+streetFunctions+portraitLighting+`
uniform vec3 scalpTint;
void main(){
 clipMirror();
 gl_FragColor=vec4(renderPortrait(localP,fibre,scalpTint,headShape,expression,gesture,years),1.);
}`
export function complexion(d:Optics,i:number,age=0,roots=0x1b131b){
 const expression=new T.Vector4(0,0,0,0),gesture=new T.Vector4()
 const headShape=new T.Vector4(i%2?31.64:30.85,i%2,[48.22,44.94,48.32,45.72][i],i)
 const material=new T.ShaderMaterial({uniforms:{...d.u,scalpTint:value(new T.Color(roots)),complexions:value(d.maps?.complexions),years:value(age),expression:value(expression),gesture:value(gesture),headShape:value(headShape)},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 return {material,expression,gesture}
}
