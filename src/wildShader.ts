import {maxJoints} from './animalRig'

export const animalVS=`
attribute vec3 tint,jointPair;
attribute float surface,row;
uniform sampler2D skinning;
varying vec3 world,norm,rest,base;
varying vec2 st;
varying float layer,sole;
vec4 bone(int col){
 return texelFetch(skinning,ivec2(col,int(row)),0);
}
void main(){
 int a=int(jointPair.x)*3,b=int(jointPair.y)*3;
 vec4 x=bone(a),y=bone(a+1),z=bone(a+2),p=vec4(position,1.);
 vec4 props=bone(${maxJoints*3});
 vec4 bits=bone(${maxJoints*3+1});
 if(jointPair.z>0.){
  float f=jointPair.z;
  x=mix(x,bone(b),f);y=mix(y,bone(b+1),f);z=mix(z,bone(b+2),f);
 }
 world=vec3(dot(x,p),dot(y,p),dot(z,p));
 norm=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
 st=uv;layer=surface;
 rest=position;
 sole=(world.y-props.x)/props.y;
 base=tint*props.z;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 int k=int(surface+.5);
 if((k==11&&bits.x<.5)||(k==12&&bits.y<.5))gl_Position=vec4(2.,2.,2.,1.);
}`
export const animalFS=`
uniform vec3 uSun,uLight,uHorizon,uCar,uHeading;
uniform sampler2D uStreet,uNoise;
uniform float uDay,uDusk,uFlash,uRain,uTime;
varying vec3 world,norm,rest,base;
varying vec2 st;
varying float layer,sole;
float noise2(vec2 p){return texture2D(uNoise,p).g;}
void main(){
 vec3 ray=cameraPosition-world;
 float d=max(.001,length(ray));
 vec3 v=ray/d,n=normalize(norm);
 float facing=clamp(dot(n,v),0.,1.);
 float normalLight=.5+.5*n.y;
 float val=1.-smoothstep(14.,37.,d);
 float dawn=uDusk*.627+uDay;
 float direct=clamp(dot(n,uSun),0.,1.);
 vec3 local=texture2D(uStreet,(world.xz+1152.)/vec2(3744.,3456.)).rgb*(.373+.238*uDusk-.28*uDay);
 float key=max(0.,dot(n,normalize(vec3(-.39,.793,-.507))));
 float fill=max(0.,dot(n,normalize(vec3(.671,.223,.623))));
 vec3 light=vec3(.313,.299,.303)+vec3(.319,.366,.403)*normalLight+.14*uDay+.32*uFlash;
 light+=vec3(.166,.129,.087)*key+fill*vec3(.123,.122,.133);
 light+=direct*uLight*(.42*dawn+.17)*(1.-uRain*.43)+local;
 int id=int(layer+.5);
 vec3 ref=reflect(-v,n);
 float soft=clamp(1.-facing,0.,1.);
 float sparkle=max(0.,dot(ref,uSun));
 float hot=max(0.,dot(ref,vec3(-.415,.718,.561)));
 float glint=.95*pow(sparkle,97.)+.537*pow(hot,46.);
 float rim=pow(soft,2.61);
 float damp=max(.79*uRain,1.-smoothstep(-1.71,-1.298,world.y));
 vec3 coat=base;
 vec2 tex=vec2(rest.x+.652*rest.y,rest.z+.167*rest.x);
 float mottled=noise2(tex*.376+vec2(.33,.17));
 if(id==8){
  vec3 a=rest+vec3(.013*(mottled-.5),.007*(mottled-.5),.012*(mottled-.5));
  float ink=length((a-vec3(.043,.329,.112))/vec3(.207,.102,.088));
  float honey=length((a-vec3(-.042,.327,-.061))/vec3(.189,.086,.082));
  honey=min(honey,length((a-vec3(.038,.255,.186))/vec3(.156,.071,.056)));
  float cuff=1.-smoothstep(.177,.218,a.y);
  coat=mix(coat,vec3(.973,.447,.123),1.-smoothstep(.96,1.01,honey));
  coat=mix(coat,vec3(.14,.134,.173),1.-smoothstep(.96,1.02,ink));
  coat=mix(coat,base*.89,cuff);
 }
 if(id==9){
  vec2 cell=vec2((rest.x+rest.y)*13.,rest.z*21.);
  cell.y+=.5*floor(cell.x);
  float dotting=1.-smoothstep(.089,.235,length(fract(cell)-.5));
  coat=mix(coat,vec3(.853,.782,.483),dotting*.83);
 }
 #ifdef HABITAT_LIT
 float shadow=shadeAt(world,n);
 vec3 dye=coat*coat*mix(vec3(.693),vec3(1.),coat);
 vec3 illum=hemi(n)+(.94*direct+.064)*shadow*sunlight+headlights(world,n);
 illum+=lamp(world,n,v,.642,1.);
 illum+=vec3(.091,.064,.048)*key+.042*fill;
 damp=max(.69*uRain,1.-smoothstep(-1.37,-1.082,world.y));
 glint*=.26+.41*shadow;
 vec3 c=dye*illum;
 #else
 vec3 c=coat*light;
 #endif
 if(id==1||id==8||id==10){
  vec2 q=vec2(tex.x,tex.y+rest.y*.362);
  float grain=noise2(q*vec2(1.625,.389)+mottled*.003);
  float hairs=noise2(q*vec2(2.824,.477)+grain*.0131);
  float mask=1.-smoothstep(.001,.007,length(fwidth(q)));
  float gleam=pow(max(0.,1.-abs(dot(ref,vec3(-.1,.747,.657)))),6.);
  c*=1.+.134*(mottled-.5)+(.49*(grain-.5)+.26*(hairs-.5))*mask;
  c+=vec3(.131,.114,.094)*gleam*(.29+damp*.625)*normalLight;
  c+=glint*(.053+.279*damp)*(.48+hairs);
  c+=vec3(.129,.125,.099)*(.45+.61*grain)*rim*val;
 }else if(id==2){
  float striation=sin((tex.x+.466*tex.y)*1424.);
  c*=1.+(mottled-.5)*.166+.064*striation*(1.-smoothstep(.001,.003,length(fwidth(rest))));
  c+=vec3(.024,.074,.098)*pow(soft,1.8)+vec3(.046,.013,.071)*pow(hot,5.);
 }else if(id==3||id==9){
  vec2 q=vec2(tex.x*112.,tex.y*79.);
  q.x+=floor(q.y)*.5;
  float scaleLine=smoothstep(.387,.527,length(fract(q)-.5));
  c*=1.+(mottled-.47)*.231-.213*scaleLine*(1.-smoothstep(.115,.93,length(fwidth(q))));
  c+=vec3(.136,.132,.118)*rim+glint*.155;
 }else if(id==4||id==11||id==12||id==14){
  c+=vec3(.31,.328,.27)*(glint+.16*normalLight)+coat*.059;
 }else if(id==5||id==13){
  c=coat*(.841+.149*facing+.5*fill)+vec3(.073,.094,.123)*smoothstep(.187,.92,ref.y);
  c+=vec3(.27,.31,.35)*rim+vec3(.96,.94,.89)*glint;
 }else if(id==6)c=coat*1.46;
 #ifdef HABITAT_LIT
 // Break up the silhouette with short flecks aligned to the direction of the coat.
 if(id==1||id==8||id==10||id==2){
  vec2 p=vec2(rest.x+.356*rest.y+.063*mottled,rest.z+.526*rest.y);
  float band=dot(fwidth(p),vec2(.637,.481));
  float hair=sin(1662.*p.x+423.*p.y+13.*sin(p.y*49.));
  float flecks=sin(1847.*p.x-391.*p.y);
  c*=.896+.205*mottled+(.111*hair+.096*flecks)*(1.-smoothstep(.0007,.0038,band));
 }
 c+=hemi(n)*rim*.206;
 if(id==5||id==13)c=coat*coat*(illum*.76+.085)+.078*rim+vec3(.614,.78,.932)*glint;
 c+=sunlight*spec(n,v,id==5||id==13?.164:.467,vec3(.025+damp*.028))*shadow;
 c*=mix(.83,1.,uDay);
 #else
 c+=vec3(.144,.158,.187)*rim*(.56+.44*normalLight);
 #endif
 c/=1.+.28*max(vec3(0.),c-.44);
 c*=.626+.374*smoothstep(0.,.159,sole);
 vec3 delta=world-uCar;
 float forward=dot(delta,uHeading);
 c+=coat*(.52-.39*uDay)*smoothstep(.1,3.,forward)*(1.-smoothstep(20.,38.,forward))*(1.-smoothstep(2.,6.+.26*forward,length(delta-uHeading*forward)));
 gl_FragColor=vec4(mix(c,uHorizon,clamp((d-31.)*.0011,0.,.23)),1.);
}`
