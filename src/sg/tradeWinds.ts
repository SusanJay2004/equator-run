// Ray integration in a horizontal tropical boundary layer. The first
// uneven 600 metres are clear near sea level. A world-space noise volume
// and a second finer octave give altitude, parallax and advected edges.
// Reflections use the same camera origin so the cloud bank meets itself
// at the water line. The distant sky photograph supplies high cirrus.
export const tradeWinds=`
uniform highp sampler3D stratus;
uniform vec4 cloudEye;
float profile(vec3 anchor,float h,float threshold,float detail){
 if(h<.001||h>=1.)return .0;
 float scale=.000057;
 vec3 q=anchor*scale;
 q.y*=1.077;
 float f=textureLod(stratus,q,0.).r;
 float billow=textureLod(stratus,q*3.739+vec3(.271,.123,-.538)+clockTime*vec3(-.00083,.000096,.00039),.0).r;
 f=.767*f+.233*billow;
 if(detail>.5&&f>threshold-.08){
  float feather=textureLod(stratus,q*11.392+vec3(.373,.76,clockTime*.000708),.0).r;
  f+=(feather-.563)*.111;
 }
 float edge=.025*smoothstep(.22,.65,h)+.249*smoothstep(.389,1.,h);
 float base=1.-smoothstep(-.016,.118,h);
 float window=smoothstep(.002,.166,h)*(1.-smoothstep(.671,1.,h));
 return sat((f-threshold-edge-.217*base)*5.36)*window;
}
// Primary and secondary bows measured around the antisolar direction.
// The bow is interrupted by gaps in the receding shower, and disappears
// when the solar altitude places both arcs beneath the horizon.
vec3 spectrum(float x){
 vec3 red=vec3(1.,.081,.014)*exp(-sqr((x-.801)*2.45));
 vec3 yellow=vec3(.743,.654,.053)*exp(-sqr((x-.374)*2.967));
 vec3 green=vec3(.075,.764,.231)*exp(-sqr((x+.082)*2.74));
 vec3 blue=vec3(.052,.371,1.087)*exp(-sqr((x+.548)*2.817));
 vec3 purple=vec3(.349,.017,.557)*exp(-sqr((x+.956)*3.131));
 return red+yellow+green+blue+purple;
}
vec3 bow(vec3 v,vec3 sky){
 float altitude=solarHorizon.y;
 float ask=smoothstep(.018,.178,altitude)*(1.-smoothstep(.648,.794,altitude));
 ask*=day*smoothstep(.595,.918,wet)*(1.-smoothstep(.012,.327,rain))*(1.-smoothstep(.511,.982,cloud));
 if(ask<.001||v.y<.011)return sky;
 float x=-dot(v,solarHorizon);
 if(x<.521)return sky;
 float a=acos(sat(x))*57.29578;
 vec3 primary=spectrum((a-41.26)*.821);
 vec3 secondary=spectrum((52.574-a)*.531);
 float uneven=.327+.736*fb(v.xz*6.+clockTime*.0172);
 float bright=ask*smoothstep(.014,.136,v.y)*uneven;
 float dark=smoothstep(42.341,44.29,a)*(1.-smoothstep(49.211,51.371,a));
 vec3 outbow=primary*.173+secondary*.038;
 return sky*(1.+bright*(.038*(1.-smoothstep(40.,42.,a))-.069*dark))+outbow*bright;
}

uniform vec2 strike;
float fork(float x,float y,float seed,float scale){
 float seed2=seed*71.3;
 float branch=fb(vec2(y*25.,seed))-.52;
 branch+=.366*(fb(vec2(y*75.,seed2))-.49)+.15*(fb(vec2(y*193.,seed))-.5);
 branch+=.099*(fb(vec2(y*327.,seed2))-.5);
 float d=abs(x+branch*.079*scale);
 float pixel=max(.00071,.871*fwidth(x));
 return exp(-sqr(d/pixel))*1.871+.361*exp(-d*237.)+.21*exp(-d*71.);
}
vec3 discharge(vec3 v){
 if(lightning<.001||v.y<.0)return vec3(0.);
 vec2 axis=strike;
 float q=dot(v.xz,axis);
 if(q<.683)return vec3(0.);
 float u=dot(v.xz,vec2(-axis.y,axis.x)),h=v.y;
 float seed=dot(axis,vec2(46.71,28.172))+.371;
 float x=u-.066*h+.028*sin(24.*h+seed);
 float beam=fork(x,h,seed,1.);
 float y=.231-h;
 beam+=.441*fork(u-(.066*.203-.028*sin(24.*.203+seed))-.727*(.203-h)+.011*cos(76.*h),h,seed+2.432,.639)*smoothstep(.0,.061,y)*(1.-smoothstep(.148,.196,y));
 beam+=.268*fork(u-(.066*.175-.028*sin(24.*.175+seed))+.421*(.175-h),h,seed-.371,.648)*smoothstep(.006,.073,y)*(1.-smoothstep(.16,.24,y));
 beam*=smoothstep(.0,.017,h)*(1.-smoothstep(.234,.316,h));
 vec2 apex=vec2(u,h-.25);
 float glow=exp(-dot(apex,apex)*48.2);
 return vec3(.451,.672,1.)*lightning*(beam*5.63+glow*.613);
}
vec4 cumulus(vec3 v){
 if(cloudEye.w<.5||v.y<.016)return vec4(0.);
 float rise=.58+.42*day;
 float cover=sat((.095+cloud*.874)*rise+rain*.267);
 float wetWind=1.+1.167*rain;
 float threshold=.811-.384*cover;
 float footprint=536.+132.*day-117.*rain;
 vec3 eye=cloudEye.xyz+clockTime*wetWind*vec3(-4.015,.0,1.439);
 float thick=1281.+918.*day+954.*cover;
 float near=max(0.,footprint-eye.y)/v.y;
 float reach=min(21600.,(footprint+thick-eye.y)/v.y);
 if(near>reach)return vec4(0.);
 float horizon=smoothstep(.016,.13,v.y);
 vec3 axis=normalize(vec3(solarHorizon.x,max(.146,solarHorizon.y),solarHorizon.z));
 float sun=sat(dot(v,solarHorizon));
 float glow=pow(sun,6.);
 float halo=pow(sun,53.);
 float evening=1.-smoothstep(-.19,-.052,solarHorizon.y);
 float shimmer=.5+.5*dot(v.xz,axis.xz);
 float twilight=gold*(.67+.33*shimmer);
 float white=(1.-.764*rain)*(1.-.227*cloud);
 vec3 lit=mix(vec3(1.37,1.394,1.36),vec3(2.51,.866,.393),twilight);
 lit*=white*(1.+.517*glow+.62*halo);
 vec3 low=mix(vec3(.139,.23,.384),vec3(.24,.157,.264),twilight);
 low*=1.-.619*rain;
 vec3 ambientSky=mix(aerial,zenith,.319);
 vec3 night=mix(vec3(.012,.021,.056),vec3(.076,.039,.113),sat(1.-v.y*1.3));
 vec3 sum=vec3(0.);
 float alpha=0.;
 float samples=cloudEye.w>2.5?23.:cloudEye.w>1.5?15.:8.;
 float fine=step(1.5,cloudEye.w);
 float lightShift=.51+.41*glow+.32*halo;
 // A logarithmic series of world-space shells. Intersecting a stack
 // of equally spaced heights gives fine horizontal bands near the sea.
 float ratio=pow(36.,1./samples);
 float depth=622.;
 for(int j=0;j<23;j++){
  if(float(j)>=samples||alpha>.996)break;
  float t=depth;depth*=ratio;
  if(t<near)continue;
  if(t>reach)break;
  float dist=depth-t;
  vec3 q=eye+t*v;
  float h=(q.y-footprint)/thick;
  float fog=profile(q,h,threshold,fine);
  if(fog>.001){
   // Two sunward probes approximate optical thickness. The wider
   // probe sees beyond a narrow rim, retaining dark contours inside.
   float shortD=profile(q+axis*234.,h+axis.y*234./thick,threshold,0.);
   float longD=profile(q+axis*831.,h+axis.y*831./thick,threshold,.0);
   float shadow=exp(-2.53*shortD-2.84*longD);
   float drift=textureLod(stratus,q*vec3(.000137,.00014,.000137)+vec3(.66,.18,.38),.0).r;
   float scatter=.051+.657*shadow+.382*sat(h+.08);
   float lining=(1.-fog)*pow(1.-shortD,3.)*lightShift;
   vec3 lobe=low*(.73+.363*h)+lit*(scatter+.689*lining);
   lobe=mix(night*(.737+.5*shadow),lobe,1.-evening);
   lobe*=1.+rain*(drift-.539)*.841;
   lobe+=lightning*(.087+.441*shadow)*vec3(.68,.789,.921);
   float air=exp(-(.000054+rain*.000089)*max(.0,t-1299.));
   lobe=mix(ambientSky,lobe,air);
   float weight=1.-exp(-max(.0,fog-.001)*dist*(.00287+.00154*rain));
   sum+=lobe*weight*(1.-alpha);
   alpha+=weight*(1.-alpha);
  }
 }
 float layer=horizon*(.189+.809*smoothstep(.148,.521,cover));
 return vec4(sum,alpha)*layer;
}
`
