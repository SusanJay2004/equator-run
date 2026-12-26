import {streetFunctions} from './helios'

// Curtain wall units are metres, not normalized lot UVs. Storeys meet at
// shared heights even on bays narrower than a single window.
export const wallProgram=streetFunctions+`
uniform sampler2D skylineRooms,windows,concrete,workplaces,apartments,retail,passage;
uniform vec2 occupied;
float cutLine(float q,float width,float dd){return 1.-smoothstep(width-dd,width+dd,abs(fract(q+.5)-.5));}
vec3 suite(vec2 cell,vec2 id,vec3 v,vec3 n,float seed,float dist){
 // Project onto the inner back wall, ceiling, floor and two jambs.
 vec2 d=vec2(dot(v,vec3(-n.z,0.,n.x)),v.y)/max(.15,abs(dot(v,n)));
 vec2 ray=cell-.5;
 vec2 span=1./max(abs(d),vec2(.0001));
 vec2 bound=(.5+ray*sign(d))*span;
 float travel=min(.415,min(bound.x,bound.y));
 vec2 p=ray-d*travel;
 float side=step(travel,.41499);
 float u=hash21(id+vec2(594.31,11.071)+seed);
 vec2 tile=floor(vec2(fract(u*4.),u)*4.);
 vec2 st=(tile+clamp(p+.5,.014,.986))*.25;
 vec3 rear=textureLod(skylineRooms,st,clamp(log2(max(dist,1.)*.094),0.,6.)).rgb;
 float light=mix(.026,1.41,step(.361,hash21(id+seed)));
 vec3 c=rear*rear*(.098*day+light*(.32+.74*(1.-day)));
 float slat=step(.74,u)*step(1.-fract(u*38.)*.78,cell.y);
 vec3 blinds=vec3(.516,.469,.384)*(.454+.463*abs(sin(cell.y*94.2)*(1.-smoothstep(12.,38.,dist))))*(.124+.251*light);
 vec3 frame=mix(vec3(.048,.036,.027),vec3(.01,.017,.027),day)*(.61+.33*sin(p.x*14.));
 return mix(mix(c,frame,side*.864),blinds,slat);
}
void main(){
 clipMirror();
 vec3 w=worldPoint,V=cameraPosition-w;float dist=length(V);V/=dist;
 vec3 n=normalize(worldNormal);
 float kind=floor(finishCode+.5)-120.;
 bool landmark=finishCode>207.5;
 bool domestic=kind>=20.&&kind<=23.;
 float profile=0.;
 bool upper=kind>9.;
 if(domestic){profile=kind-20.;kind=1.;upper=false;}
 else if(kind>=40.){
  float packedType=kind-40.;
  upper=mod(packedType,24.)>11.5;
  kind=packedType>=24.?3.:2.;
  profile=mod(packedType,12.);
 }else if(upper)kind-=10.;
 // Recover the exact byte palette before hashing. Tiny interpolation
 // errors on tall, oblique panes otherwise make the lamps shimmer.
 vec3 key=floor(pigment*255.+.5)/255.;
 float seed=floor((dot(key,vec3(21.21,41.64,67.93))+profile*27.473)*512.+.5)/512.;
 vec3 ink=linearInk(pigment);
 float shade=shadeAt(w,n);
 float sunNL=sat(dot(n,keyDir));
 vec3 light=hemi(n)+sunDiffuse(n,shade);
 vec3 coat=vec3(0.);
 vec2 uv=coord;
 if(finishCode>247.5&&finishCode<249.5){
  // The integer portion selects a shop. Project the inner wall through
  // the opening when the geometry has collapsed to a distant flat pane.
  float theme=floor(coord.x);
  bool physical=finishCode>248.5;
  vec2 offset=vec2(dot(V,vec3(-n.z,0.,n.x)),V.y);
  vec2 unit=fract(coord);
  float deep=physical?.018:.089;
  float bound=min(min(unit.x,1.-unit.x),min(unit.y,1.-unit.y));
  vec2 sampleAt=clamp(unit+deep*min(1.,6.*bound)*offset,.01,.99);
  float cell=mod(theme,8.);
  vec2 st=(vec2(mod(cell,2.),floor(cell*.5))+sampleAt)*vec2(.5,.25);
  float lod=clamp(log2(.069*max(1.,dist)),.0,5.9);
  vec3 albedo=theme>=16.?textureLod(passage,st,lod).rgb:
    theme>=8.?textureLod(retail,st,lod).rgb:textureLod(windows,st,lod).rgb;
  vec3 view=linearInk(albedo)*(.022+.978*linearInk(pigment));
  float falloff=power5(1.-sat(dot(n,V)));
  float ao=.62+.38*smoothstep(.0,.127,bound);
  coat=view*(.536+(1.-day)*1.219)*ao+view*light*.076;
  if(!physical){
   vec3 ray=reflect(-V,n);
   vec3 bounce=reflectedCity(w,ray,.139,reflectSky(ray,.126),.948);
   coat=coat*(.838-.377*falloff)+bounce*(.105+.473*falloff)+sunlight*shade*spec(n,V,.167,vec3(.047));
  }
  gl_FragColor=vec4(fog(coat,-V,dist,w.y),1.);
  return;
 }
 // A whole room sits behind each of the panes at water level. Their
 // interior lights cast a much warmer band than the offices overhead.
 if(finishCode>245.5){
  vec2 local=fract(uv);
  vec2 id=floor(uv+.001);
  float night=1.-day,falloff=power5(1.-sat(dot(n,V)));
  bool irHotel=finishCode>249.5;
  float useLight=irHotel?.184+.816*step(.58,hash21(id+31.234)):finishCode>246.5?1.:.54+.46*occupied.y;
  float sun=shade*sat(dot(n,keyDir));
  vec3 v=reflect(-V,n);
  vec3 bounced=reflectSky(v,.163);
  if(dist<341.&&planar<.5&&v.y>-.2)bounced=highSky(v,2.13);
  bounced=reflectedCity(w,v,.139,bounced,.873);
  vec3 view=suite(local,id,V,n,37.,dist);
  float edge=smoothstep(.34,.5,abs(local.x-.5));
  float high=smoothstep(.68,.98,local.y);
  float shadeBlind=smoothstep(.46,.5,abs(local.y-.5));
  float lamp=.187+.274*edge+.371*high;
  if(finishCode<246.5||irHotel)lamp*=.144+.729*step(.31,hash21(id+231.));
  vec3 room=mix(vec3(.93,.59,.31),ink,.58)*(.9+sun*.28);
  vec3 inside=(view*vec3(2.18,1.59,1.17)+lamp*room*(1.-.43*shadeBlind));
  // A recessed pane sees the reflected canopy and the pavement below.
  // Keep low sun out of the interior layer to preserve variation across
  // neighbouring rooms and shade the upper edge beneath the slab.
  float eave=(1.-smoothstep(.42,1.,local.y)*.62);
  float nearField=.738+.164*hash21(id+913.);
  bounced*=mix(vec3(.864,.915,.978),vec3(.32,.45,.56),day*(.926-.482*falloff));
  if(irHotel){
   bounced*=1.852;
   inside*=.572+.126*hash21(id+47.213);
  }
  coat=inside*(.166+.583*night)*useLight*(1.-.61*falloff)*eave;
  coat+=bounced*(.099+.556*falloff+.169*day)*nearField*eave;
  coat+=ink*light*.023+sunlight*shade*spec(n,V,.146,vec3(.049));
  gl_FragColor=vec4(fog(coat,-V,dist,w.y),1.);
  return;
 }
 if(kind>7.5||abs(n.y)>.52){
  vec2 p=w.xz*.124;
  vec2 edge=abs(fract(p)-.5);
  vec3 stone=texture2D(concrete,p*.59).rgb;
  float grout=smoothstep(.484,.499,max(edge.x,edge.y));
  coat=(stone*.52+.323)*(.69-.293*grout)*ink*light;
  float fres=power5(1.-sat(n.y*V.y));
  coat+=reflectSky(reflect(-V,n),.4)*wet*(.016+.038*fres);
  coat+=spec(n,V,.35,vec3(.031))*shade*sunlight;
 }else{
  float heritage=1.-step(.47,abs(kind-1.));
  float home=1.-step(.47,abs(kind-2.));
  float commercial=1.-step(.47,abs(kind-3.));
  float plant=1.-step(.47,abs(kind-4.));
  float shop=1.-step(.47,abs(kind-6.));
  float civic=1.-step(.47,abs(kind-5.));
  float height=max(.0,landmark?w.y:coord.y);
  float storey=mix(3.77,3.176,home)+.24*shop+.56*plant+.13*heritage;
  float width=2.38+fract(seed)*.82+home*.49+heritage*.28+plant*1.28;
  bool apartment=landmark&&(profile==3.||profile==4.);
  if(landmark){
   width=apartment?2.28:2.76;
   storey=apartment?3.31:profile==0.?5.08:profile==1.?4.607:profile==7.?4.39:4.282;
  }
  if(domestic){
   storey=3.31;
   width=profile==3.?2.16:3.655;
  }
  vec2 unit=vec2(uv.x/width,height/storey);
  vec2 block=vec2(floor(fract(seed*.3916)*64.),floor(fract(seed*.743)*64.));
  vec2 facadeUV=(unit+block)/64.;
  vec4 tenant=home>.5||domestic||apartment?texture2D(apartments,facadeUV):texture2D(workplaces,facadeUV);
  float coarse=smoothstep(.106,.586,max(fwidth(unit).x*.682,fwidth(unit).y));
  vec2 id=floor(unit),cell=fract(unit);
  vec2 fw=clamp(fwidth(unit)*.69,.0007,.376);
  float perRow=hash21(vec2(id.y,seed)),rnd=hash21(id+vec2(seed,434.83));
  float fade=1.-smoothstep(235.,968.,dist);
  float vertical=cutLine(unit.x,.026+.076*home+.127*heritage+.054*civic,fw.x);
  vertical=max(vertical,cutLine(unit.x*2.,.020,fw.x*2.)*.945*commercial);
  float seam=cutLine(unit.y,.036+.138*heritage+.084*home+.041*plant+.043*civic,fw.y);
  float gasket=cutLine(unit.y+.105,.015,fw.y)*commercial;
  float sill=cutLine(unit.y+.087,.072,fw.y)*(commercial+.62*shop+civic);
  float span=(1.-vertical)*(1.-seam)*(1.-gasket*.79);
  if(domestic){
   float axis=cutLine(unit.x,.083+.052*step(profile,2.5),fw.x);
   float sash=cutLine(unit.x*3.,.017,fw.x*3.);
   float rows=cutLine(unit.y,.141,fw.y);
   float bar=cutLine(unit.y-.687,.013,fw.y);
   span=(1.-axis)*(1.-rows)*(1.-sash*.84)*(1.-bar*.83);
   if(profile==3.)span=mix(span,(1.-axis)*(1.-rows),.577);
   vertical=axis;
  }
  float core=.0;
  float series=mod(profile,4.);
  float marker=fract(seed*.7125);
  if(home>.5){
   float terrace=step(1.5,series);
   float wing=3.+mod(profile,3.);
   core=1.-step(.5,mod(id.x,wing));
   float strut=cutLine(unit.x*3.,.024,fw.x*2.)*(1.-smoothstep(121.,411.,dist));
   float roll=step(.92,rnd);
   float stack=smoothstep(.731,.937,cell.y);
   span=(1.-vertical*.92)*(1.-seam*.942)*(1.-strut*.75)*(1.-roll*stack);
   span*=1.-core*(series<.5?.69:.89);
   float belt=cutLine(unit.y-.298,.109,fw.y);
   span*=1.-belt*terrace*.584;
  }
  if(commercial>.5){
   float pillars=cutLine(unit.x/(3.+mod(profile,4.)),.034+step(8.,profile)*.041,fw.x*.36);
   float band=cutLine((unit.y+.24)/(3.+mod(profile,3.)),.044,fw.y*.448);
   float pick=step(3.5,profile);
   span*=1.-pillars*pick*.85;
   span*=1.-band*step(7.5,profile)*.79;
  }
  if(landmark){
   float frame=cutLine(unit.x,.022,fw.x);
   float mullion=cutLine(unit.y,.027,fw.y);
   float stack=cutLine(unit.x*.5,.016,fw.x*.49);
   float bands=cutLine(unit.y+.092,.075,fw.y);
   span=(1.-frame*.96)*(1.-mullion);
   sill=bands;
   if(profile==1.||profile==4.)span*=1.-.383*bands;
   if(profile==3.||profile==5.||profile==8.)span*=1.-.726*stack;
   if(profile==7.)span*=1.-.86*cutLine(unit.x,.173,fw.x);
   if(profile==9.||profile==11.)span*=1.-.723*cutLine(unit.x,.061,fw.x);
  }
  // At sub-pixel size the prefiltered atlas contains its own mullions.
  span=mix(span,mix(.81,.468,home),coarse*(commercial+home)*.816);
  if(landmark&&profile==7.)span*=.82;
  float frame=1.-span;
  float wetGlass=.24+.75*commercial+.52*shop;
  float bias=smoothstep(-.15,8.,height);
  float ao=.59+.405*bias;
  float textureFac=texture2D(concrete,uv*.116).r;
  float weathered=.789+.315*textureFac+.083*fb(w.xz*.232);
  float f=power5(1.-sat(abs(dot(V,n))));
  vec3 tile=ink*(.73+.38*commercial)*weathered;
  tile=mix(tile,vec3(.126,.116,.093),sill*.54);
  if(home>.5){
   vec3 hue=marker<.34?vec3(.062,.149,.171):marker<.65?vec3(.318,.171,.116):vec3(.06,.079,.118);
   float base=1.-smoothstep(3.2,6.314,height);
   float inset=cutLine(unit.y-.413,.27,fw.y);
   float stripe=step(.75,fract(id.y*.167));
   float panel=max(core*mix(.568,.886,inset),(.57+.32*stripe)*inset);
   tile=mix(tile,hue,step(.5,series)*panel);
   tile*=.864+.18*perRow+.146*stripe-.43*base;
  }
  vec3 stud=mix(tile,vec3(.055,.074,.091),commercial*(.214+.59*vertical));
  coat=stud*light*ao;
  vec3 lowTint=vec3(.017,.025,.036)*(.75+.47*perRow);
  vec3 glazing=normalize(n+vec3(0.,(rnd-.5)*.015,0.));
  vec3 v=reflect(-V,glazing);
  float elevation=v.y;
  vec3 reflected=reflectSky(v,.194);
  if(dist<426.&&planar<.5&&v.y>-.2)reflected=highSky(v,2.75);
  float horizontal=dot(v,vec3(-n.z,0.,n.x));
  float h=fb(vec2(floor((horizontal+seed)*9.),seed))*.44-.35;
  float skyline=smoothstep(h-.018,h+.013,elevation);
  reflected*=mix(vec3(.176,.24,.336),vec3(.71,.901,1.01),skyline);
  reflected=reflectedCity(w,v,.167,reflected,.869);
  vec3 specular=spec(glazing,V,.113,vec3(.083))*shade*sunlight;
  vec3 base=lowTint*light*ao*1.41;
  float hue=fract(seed*.353);
  reflected*=mix(vec3(.647,.775,.886),vec3(1.,.92,.728),hue);
  float transmission=(.071+.26*wetGlass+.27*f)*(.701+.298*tenant.a)*(.282+.82*fract(seed));
  vec3 inside=vec3(0.);
  float night=1.-day;
  if(dist<183.&&planar<.5){
   inside=suite(cell,id,V,n,seed,dist)*(.925-.498*day);
  }
  float operating=apartment||domestic?occupied.y:mix(occupied.x,occupied.y,home);
  float bank=mix(.24,1.,smoothstep(perRow-.11,perRow+.11,operating));
  float awake=mix(bank,operating,coarse);
  float mixRoom=fract(seed*.349);
  vec3 lampTone=mix(vec3(1.21,.655,.453),vec3(.592,.946,1.219),mixRoom);
  lampTone=mix(lampTone,vec3(.811,1.163,1.),step(.806,marker)*commercial);
  vec3 artificial=tenant.rgb*lampTone*(.918+.978*fract(seed*.2334));
  float blind=smoothstep(.791,.97,tenant.a);
  vec3 distant=artificial*(night+.071)*awake+blind*vec3(.091,.087,.073)*(.038+.613*day);
  inside=mix(inside,distant,planar>.5?1.:smoothstep(79.,183.,dist));
  if(landmark){
   vec3 tone=profile==11.?vec3(1.14,.91,.708):(profile==2.||profile==8.?vec3(.669,.80,1.013):vec3(.571,.957,.99));
   transmission=.27+.53*f+.064*tenant.a;
   reflected*=tone;
   inside*=1.236;
  }
  vec3 glass=base+reflected*transmission*ao+inside*(1.-f)*.704+specular;
  glass*=1.-.436*sill;
  if(home>.5){
   glass=mix(glass,glass*vec3(.51,.731,.78)+vec3(.129,.147,.15)*light,.316*step(.842,rnd));
   glass+=step(.952,rnd)*vec3(.031,.021,.012)*day;
  }
  if(plant>.5)glass=mix(tile*light*.617,glass,step(.63,cell.y));
  if(domestic){
   float scrim=1.-smoothstep(.17,.202,cell.x)+smoothstep(.798,.83,cell.x);
   float shade=.461+.179*perRow+.293*vertical;
   glass=glass*vec3(.707,.771,.784)+inside.rgb*(.085+night*.431);
   glass+=light*vec3(.078,.072,.053)*(scrim*.939+.172);
   coat*=shade+.263*cell.y;
  }else if(heritage>.5){
   float shutter=sin(unit.y*135.)*.12*(1.-smoothstep(.009,.056,fw.y));
   glass=ink.brg*(.38+shutter)*light+inside.rgb*vec3(.324,.223,.135)*night;
  }
  if(!upper&&!domestic&&height<4.17&&dist<230.&&plant<.5&&home<.5&&civic<.5&&kind<6.5){
   vec2 entry=vec2(uv.x/7.44,height/3.76);
   vec2 st=fract(entry);
   float block=hash21(vec2(floor(entry.x),seed));
   float cassette=floor(block*8.);
   vec3 draw=textureLod(windows,(vec2(mod(cassette,2.),floor(cassette*.5))+clamp(st,.005,.995))*vec2(.5,.25),max(.0,log2(max(1.,dist)*.09))).rgb;
   float cut=max(cutLine(entry.x*4.,.036,fw.x),cutLine(entry.y,.051,fw.y));
   draw*=mix(vec3(.118,.173,.24),vec3(1.),step(.431,block));
   draw=mix(draw,draw*vec3(.41,.74,.89),step(.826,block));
   vec3 show=draw*draw*(.353+night*.751)*(1.-.43*f)+reflected*(.061+f*.24);
   glass=mix(glass,mix(show,vec3(.022,.028,.036)*light,cut),1.-smoothstep(3.27,3.751,height));
   span=mix(.976,span,smoothstep(3.05,3.802,height));
  }
  coat=mix(coat,glass,span);
  coat+=sunlight*shade*spec(n,V,.424,vec3(.08))*frame;
  float led=step(.952,perRow)*cutLine(unit.y-.13,.007,fw.y*.37);
  coat+=led*(commercial+shop+civic)*mix(vec3(.1,1.04,1.23),vec3(1.41,.82,.328),step(.53,rnd))*(.13+1.79*night)*fade;
  coat+=(headlights(w,n)*.69+lamp(w,n,V,.34,.27))*ink;
 }
 gl_FragColor=vec4(fog(coat,-V,dist,w.y),1.);
}`
