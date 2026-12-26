export const roomVertex=`
 attribute vec3 tint;
 attribute float surface;
 varying vec3 at,dir,dye;
 varying vec2 st;
 flat varying int finish;
 void main(){
  vec4 v=modelMatrix*vec4(position,1.);
  at=v.xyz;
  dir=mat3(modelMatrix)*normal;
  dye=tint;
  st=uv;
  finish=int(surface+.5);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`

export const roomFragment=`
 precision highp sampler2DArray;
 precision highp sampler2DShadow;
 varying vec3 at,dir,dye;
 varying vec2 st;
 flat varying int finish;
 uniform sampler2DArray pigment,relief;
 uniform sampler2D paper,contact,reflection,glassImage;
 uniform sampler2DShadow overhead,windowSun;
 uniform mat4 overheadVP,windowVP,reflectVP,glassVP;
 uniform float ready,mirror,lightCount,shadowSize,frame;
 uniform vec3 extent,warm;
 uniform vec3 lights[8];
 uniform vec4 fixtures[6];
 uniform float fittingCount,vanity;
 uniform vec4 weather,actor;
 uniform vec3 solar;
 float sat(float x){return clamp(x,0.,1.);}
 const vec2 Poisson[8]=vec2[8](vec2(-.68,.452),vec2(.13,.989),vec2(.628,-.756),vec2(.436,.343),
  vec2(-.954,-.126),vec2(.14,-.249),vec2(-.27,-.65),vec2(.867,.156));
 float pcf(sampler2DShadow tex,mat4 transform,vec3 p,float spread){
  vec3 u=(transform*vec4(p,1.)).xyz*.5+.5;
  float a=texture(tex,u);
  for(int i=0;i<8;i++)a+=texture(tex,vec3(u.xy+Poisson[i]*spread,u.z));
  return a/9.;
 }
 vec3 specular(vec3 v,vec3 l,vec3 n,float rough,vec3 f){
  vec3 h=normalize(l+v);
  float nh=sat(dot(n,h)),nl=sat(dot(n,l)),nv=sat(dot(n,v)),vh=sat(dot(v,h));
  float a=rough*rough,b=max(a*a,.004);
  float den=nh*nh*(b-1.)+1.;
  float g=(rough+1.)*(rough+1.)*.125;
  float d=.07958*b/max(.00004,den*den*mix(nl,1.,g)*mix(nv,1.,g));
  return (f+(1.-f)*pow(1.-vh,5.))*nl*d;
 }
 // Physical repeats are independent of triangle size and of the room dimensions.
 void material(int k,inout vec3 base,inout vec3 n,inout float rough){
  int slot=k==30?5:k-10;
  vec3 a=abs(n);
  vec3 tangent=a.y>max(a.x,a.z)?vec3(1.,0.,0.):(a.z>a.x?vec3(sign(n.z),0.,0.):vec3(0.,0.,-sign(n.x)));
  vec3 bitangent=normalize(cross(n,tangent));
  tangent=cross(bitangent,n);
  if(slot==1&&a.y<.65){vec3 t=bitangent;bitangent=-tangent;tangent=t;}
  vec2 uv=vec2(dot(at,tangent),dot(at,bitangent));
  float scale=slot==0?.274:slot==1?.664:slot==2?.386:slot==3?.342:slot==4?.516:slot==5?1.735:slot==6?.539:1.17;
  vec3 uvw=vec3(uv*scale,float(slot));
  float amt=slot==0?.895:slot==1?.647:slot==4?.494:slot==5?.67:slot==6?.87:.812;
  if(ready>.5){
   vec3 tex=texture(pigment,uvw).rgb;
   vec3 avg=slot==0?vec3(.473,.354,.244):slot==1?vec3(.228,.166,.112):slot==2?vec3(.532,.422,.337):
    slot==3?vec3(.333,.322,.314):slot==4?vec3(.491,.415,.320):slot==5?vec3(.491,.578,.694):slot==6?vec3(.236,.219,.074):vec3(.541,.492,.366);
   base*=mix(vec3(1.),clamp(tex/avg,.235,1.94),amt);
   if(ready>1.5){
    vec3 arm=texture(relief,uvw).rgb;
    vec2 slope=(arm.rb-.502)*2.;
    n=normalize(n+(slope.x*tangent+slope.y*bitangent)*(slot==5?.74:slot<=1?.826:.571));
    rough=clamp(rough+(arm.g-.526)*.304,.155,.962);
   }
  }
  if(slot==2||slot==3){
   vec2 tile=uv*(slot==2?1.048:.621);
   vec2 seam=abs(fract(tile-.5)-.5);
   vec2 edge=1.-smoothstep(vec2(.0007),fwidth(tile)*.736+.00164,seam);
   float grout=max(edge.x,edge.y)*(1.-smoothstep(.007,.041,length(fwidth(tile))));
   base*=1.-grout*.422;
   rough+=.211*grout;
  }
 }
 float pupil(vec3 v,vec3 n,float rough){
  return .45*pow(sat(dot(reflect(-v,n),normalize(vec3(.37,.66,.5)))),mix(69.,8.,rough));
 }
 // The light entering the front panes is interrupted by transoms and mullions.
 float bars(float u,float h,float feather){
  return smoothstep(.012,.038+feather,abs(fract(u+.5)-.5)*h);
 }
 void main(){
  int k=finish;
  vec3 p=at,n=normalize(dir),base=dye;
  if(dot(n,cameraPosition-p)<0.)n=-n;
  vec3 v=normalize(cameraPosition-p);
  float day=weather.x,dusk=weather.y;
  vec3 sky=mix(vec3(.127,.203,.348),vec3(.847,.946,1.163),day);
  sky=mix(sky,vec3(1.22,.725,.465),dusk*.837);
  if(k==22||k==23||k==35){
   float energy=k==22?5.47:k==35?2.379:1.932;
   gl_FragColor=vec4(base*base*energy,1.);
   return;
  }
  float rough=k==10?.322:k==11?.432:k==12?.322:k==13?.199:k==14?.787:k==15||k==30?.944:
   k==20?.286:k==21?.232:k==31?.191:k==29?.132:k==32?.174:k==33?.669:k==28?.23:k==27?.471:.592;
  if(k>=10&&k<=17||k==30)material(k,base,n,rough);
  if(k==25||k==26)base=texture(paper,st).rgb;
  if(k==28){
   vec2 uv=vec2(abs(n.x)>.5?p.z:p.x,abs(n.y)>.5?p.z:p.y)*vec2(4.45,8.9);
   uv.x+=floor(uv.y)*.5;
   vec2 f=abs(fract(uv)-.5),d=fwidth(uv);
   float joint=smoothstep(.468-min(.15,max(d.x,d.y))*.24,.498,max(f.x,f.y));
   base=mix(base*(.956+.041*sin(dot(floor(uv),vec2(12.79,1.38)))),vec3(.764,.735,.679),joint*.659);
  }
  if(k==27)base*=.963+.187*smoothstep(.093,.47,abs(st.x-.5));
  base=pow(clamp(base,0.,1.146),vec3(2.12));
  vec3 diffuse=base,spec=vec3(0.);
  float metal=k==20?.776:k==31?.867:k==29?.27:.018;
  vec3 f0=mix(vec3(.041),base,metal);
  float rim=pow(1.-sat(dot(v,n)),4.);
  vec2 uv=p.xz/extent.xz+vec2(.5,1.);
  float floorAO=texture(contact,uv).r;
  vec2 d=p.xz-actor.xz;
  float hero=actor.w*exp2(-dot(d,d)*3.177);
  float seam=min(extent.x*.5-abs(p.x),min(-p.z,p.z+extent.z));
  vec3 dim=vec3(extent.x*.5-abs(p.x),min(extent.y-p.y,p.y),min(-p.z,p.z+extent.z));
  float joint=max(0.,min(max(dim.x,dim.y),min(max(dim.y,dim.z),max(dim.x,dim.z))));
  float occ=(.646+.354*smoothstep(.0,.564,joint));
  occ*=mix(1.,floorAO*(1.-hero*.728),1.-smoothstep(.014,.48,p.y));
  vec3 face=p+n*.014;
  float skylight=pcf(overhead,overheadVP,face,.0049+shadowSize*.39);

  float wash=exp2(p.z*.281);
  vec3 lit=(.178+.031*n.y+skylight*.102)*mix(vec3(1.,.844,.676),vec3(1.,.947,.914),day);
  lit+=sky*(.146+.317*sat(n.z))*(.287+wash);
  // Soft reflected light from the timber floor and concealed perimeter strips.
  lit+=warm*((.191+.241*sat(-n.y))*(1.-smoothstep(.1,.991,seam))*smoothstep(.71,.974,p.y/extent.y)
   +.079*sat(-n.y));
  for(int i=0;i<8;i++){
   if(float(i)>=lightCount)break;
   vec3 delta=lights[i]-p;
   float dl=dot(delta,delta)+.344;
   vec3 l=delta*inversesqrt(dl);
   float cone=sat((l.y+.037)*1.236);
   float intensity=4.227*cone*(.256+cone*cone*cone*cone)/(.793+dl);
   float key=.152+.848*skylight;
   lit+=warm*intensity*sat(dot(n,l))*key;
   spec+=warm*specular(v,l,n,max(.193,rough),f0)*intensity*key;
  }
  for(int i=0;i<6;i++){
   if(float(i)>=fittingCount)break;
   vec3 delta=fixtures[i].xyz-p;
   float sq=dot(delta,delta);
   float intensity=fixtures[i].w/(.068+sq);
   vec3 l=normalize(delta);
   vec3 energy=warm*vec3(1.,.836,.615)*intensity;
   lit+=energy*(.032+.837*sat(dot(n,l)));
   spec+=specular(v,l,n,max(.319,rough),f0)*energy;
  }
  float facing=max(.0,solar.z);
  vec3 sunlight=normalize(vec3(solar.x*.653,.481+.246*max(.0,solar.y),1.));
  vec2 onWindow=p.xy-sunlight.xy*p.z/sunlight.z;
  float soft=.027-.035*p.z;
  float win=smoothstep(-soft,.326+soft,extent.x*.5-abs(onWindow.x))*
   smoothstep(-soft,.296+soft,min(onWindow.y-.168,extent.y-.442-onWindow.y));
  if(win>.001){
   float occlusion=pcf(windowSun,windowVP,face,.0032+shadowSize*.66);
   float slats=bars((abs(onWindow.x)-.951)/1.53,1.53,soft)*smoothstep(.022,.071+soft,abs(onWindow.y-2.278));
   vec3 energy=mix(vec3(1.053,.994,.912),vec3(1.376,.661,.291),dusk);
   energy*=win*day*(1.-weather.w*.831)*(.53+1.727*facing)*(.17+.83*slats)*occlusion;
   lit+=sat(dot(sunlight,n))*energy*(.49+.45*sat(n.z));
   spec+=specular(v,sunlight,n,rough,f0)*energy;
  }
  vec3 ray=reflect(-v,n);
  float facingWindow=sat(ray.z);
  vec2 projected=p.xy-ray.xy*p.z/max(.021,ray.z);
  float visible=smoothstep(-.865,.412,extent.x*.5-abs(projected.x))*smoothstep(-.588,.612,min(projected.y,extent.y-projected.y));
  vec3 refl=sky*visible*facingWindow*1.378+mix(vec3(.129,.078,.052),warm*.441,ray.y*.5+.5);
  refl+=pupil(v,n,rough)*warm;
  if(mirror>.5&&p.y<.044&&n.y>.764){
   vec4 projected=reflectVP*vec4(p,1.);
   vec2 uv=projected.xy/max(.001,projected.w)*.5+.5+n.xz*.025;
   vec3 mirrored=textureLod(reflection,uv,clamp((rough-.142)*8.24+1.,.5,6.2)).rgb;
   float limit=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
   refl=mix(refl,mirrored,smoothstep(.0,.032,limit));
  }
  spec+=refl*(f0+(1.-f0)*rim)*(1.-rough*.866)*(p.y<.031?1.617:1.);
  float around=1.-smoothstep(.21,1.,abs(p.y-1.284));
  if(p.y<.04)lit*=.894-.063*(1.-day);
  else if(k==20||k==32)lit+=warm*.16*around;
  vec3 col=(diffuse*(1.-metal)*lit+spec)*occ;
  if(k==15)col+=base*rim*.271+.026*rim;
  if(k==26)col=mix(col,base*(.812+.117*day),.891);
  if(k==27)col+=base*sat(-n.z)*wash*.351;
  if(k==29)col+=mix(vec3(.124,.118,.091),sky*.473,ray.y*.5+.5);
  if(k==31)col+=smoothstep(.329,.395,ray.y)*.125*base;
  if(k==36&&vanity>.5){
   vec4 proj=glassVP*vec4(p,1.);
   vec2 uv=proj.xy/max(.0001,proj.w)*.5+.5;
   vec3 image=texture(glassImage,uv).rgb;
   col=mix(image*vec3(.939,.966,.97)+.009,col,.046+.458*rim);
  }
  if(k==33)col+=base*1.274;
  gl_FragColor=vec4(col,1.);
 }
`
export const paneFragment=`
 varying vec3 at,dir,dye;
 uniform vec3 warm;
 uniform vec4 weather;
 uniform float frame;
 void main(){
  vec3 v=normalize(cameraPosition-at);
  float edge=pow(1.-abs(v.z),4.);
  float band=abs(sin(2.711*at.x+1.38*v.x));
  float sparkle=pow(max(.0,sin(9.434*at.y-1.87*v.y)),72.)*smoothstep(.97,1.,band);
  vec3 hue=mix(warm,vec3(.59,.756,.883),weather.x);
  vec2 uv=at.xy*vec2(164,11.);
  uv.y+=.41*frame;
  float drop=pow(max(.0,cos(uv.x+sin(uv.y*.3)*.216)),98.)*pow(max(.0,sin(uv.y+34.*cos(floor(uv.x*.158)))),9.);
  gl_FragColor=vec4(hue*(.399+sparkle+edge),.056+.15*edge+.111*sparkle+weather.w*drop*.63);
 }
`
