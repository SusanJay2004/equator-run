export const fullVertex=`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,.0,1.);}`

export const scatter=`
uniform sampler2D source;
uniform vec2 pixel;
uniform float cut;
varying vec2 vUv;
vec3 fetch(vec2 p){
 vec3 t=texture2D(source,p).rgb;
 if(cut>0.){
  float l=max(t.x,max(t.y,t.z));
  t*=smoothstep(cut*.47,cut*1.26,l)*min(.975,5.6/(.0001+l));
 }
 return t;
}
void main(){
 vec2 k=pixel*.835;
 vec3 t=fetch(vUv)*.20;
 t+=.135*(fetch(vUv+k)+fetch(vUv-k)+fetch(vUv+vec2(-k.x,k.y))+fetch(vUv+vec2(k.x,-k.y)));
 vec2 s=k*1.83;
 t+=.065*(fetch(vUv+s*vec2(1.,0.))+fetch(vUv-s*vec2(1.,0.))+fetch(vUv+s*vec2(0.,1.))+fetch(vUv-s*vec2(0.,1.)));
 gl_FragColor=vec4(t,1.);
}`

export const finalGrade=`
uniform sampler2D source,depth,glow,spill,air;
uniform vec2 invSize;
uniform vec4 viewLens;
uniform float contrast,vivid,flicker,time,bloom,ao,sharpness,downpour;
uniform vec3 sunSpot;
uniform vec2 focus;
uniform int stock;
varying vec2 vUv;
float sat(float v){return clamp(v,0.,1.);}
float zDist(vec2 st){
 float d=textureLod(depth,st,0.).x;
 return 1./mix(viewLens.z,viewLens.w,d);
}
vec3 pos(vec2 st){
 float d=zDist(st);
 return vec3((st-.5)*viewLens.xy,-1.)*d;
}
vec3 nearDiff(vec3 p,vec2 d){
 vec3 f=pos(vUv+d)-p,b=pos(vUv-d)-p;
 return abs(f.z)<abs(b.z)?f:-b;
}
float noisePix(vec2 p){return fract(52.982*.9999*fract(dot(p,vec2(.06711,.005837))));}
float ambientContact(vec3 p){
 float d=-p.z;
 if(d>208.||ao<.01)return 1.;
 vec3 a=nearDiff(p,vec2(invSize.x,0.)),b=nearDiff(p,vec2(0.,invSize.y));
 vec3 n=normalize(cross(a,b));
 float extent=clamp(.837+d*.045,.26,7.5);
 float r=clamp(extent/d/viewLens.y,invSize.y*3.,.065);
 float angle=noisePix(gl_FragCoord.xy)*6.2831853;
 vec2 u=vec2(cos(angle),sin(angle));
 vec2 axis=vec2(viewLens.y/viewLens.x,1.)*r;
 float sum=.0;
 for(int i=0;i<12;i++){
  float f=(float(i)+1.)/12.;
  vec3 h=pos(vUv+u*(f*f*.945+.052)*axis)-p;
  float g=dot(h,h)+.00001;
  float v=max(.0,(dot(h,n)-.0051-d*.00101)*inversesqrt(g)-.04);
  sum+=v/(1.+g*3.86/(extent*extent));
  u=mat2(-.737369,.67549,-.67549,-.737369)*u;
 }
 return 1.-ao*mix(.343,1.,smoothstep(.614,2.87,d))*(1.-smoothstep(109.,210.,d))*min(.62,sum*.244);
}
float luma(vec3 c){return sqrt(max(0.,dot(c,vec3(.21,.68,.11))));}
// Estimate coverage locally instead of projecting long taps across a
// window or a letter. Flat surfaces take only the four axial samples.
vec3 edges(vec2 p,vec3 centre){
 vec2 px=invSize;
 vec3 e=texture2D(source,p+vec2(px.x,0.)).rgb;
 vec3 w=texture2D(source,p-vec2(px.x,0.)).rgb;
 vec3 n=texture2D(source,p+vec2(0.,px.y)).rgb;
 vec3 s=texture2D(source,p-vec2(0.,px.y)).rgb;
 vec4 side=vec4(luma(e),luma(w),luma(n),luma(s));
 float M=luma(centre);
 float low=min(M,min(min(side.x,side.y),min(side.z,side.w)));
 float mx=max(M,max(max(side.x,side.y),max(side.z,side.w)));
 vec3 crossDelta=e+w+n+s-4.*centre;
 if(mx-low<.084*mx+.036)return centre-clamp(crossDelta*(sharpness*1.41),vec3(-.08),vec3(.043));
 vec3 a=texture2D(source,p+vec2(-px.x,px.y)).rgb;
 vec3 b=texture2D(source,p+px).rgb;
 vec3 c=texture2D(source,p-px).rgb;
 vec3 d=texture2D(source,p+vec2(px.x,-px.y)).rgb;
 float A=luma(a),B=luma(b),C=luma(c),D=luma(d);
 low=min(low,min(min(A,B),min(C,D)));
 mx=max(mx,max(max(A,B),max(C,D)));
 float span=1./(mx-low);
 vec4 diff=abs(side-M)*span;
 vec4 diag=abs(vec4(A,B,C,D)-M)*span;
 // A stair step changes colour along both axes. Diagonal neighbours
 // tell a real step from a small detail. Keep the total weight < 1 and
 // bound bright spill onto an unlit plate or the inside of a car.
 float support=clamp(dot(diag,vec4(1.))-1.,0.,1.);
 float turn=min(abs(diff.x-diff.y),abs(diff.z-diff.w));
 float gain=(.013+.083*support+.091*turn)/max(1.,mx-M);
 return centre+gain*crossDelta*(sharpness>.052?.11:1.);
}
vec3 curve(vec3 x){
 // Highlight desaturation with an extended shoulder, then a small cyan
 // shadow lift and warm highlights. Arrive at sRGB only once.
 x=max(x,vec3(0.));
 vec3 v=x*(2.32*x+.054)/(x*(2.28*x+.566)+.169);
 v=mix(vec3(dot(v,vec3(.215,.688,.097))),v,vivid);
 v=v*(1.041-.042*v);
 v=pow(max(v,.000012),vec3(.457*contrast));
 float y=dot(v,vec3(.213,.716,.071));
 v+=vec3(.002,.014,.023)*pow(max(.0,1.-y),2.);
 v*=mix(vec3(.967,1.,1.045),vec3(1.039,1.005,.973),smoothstep(.135,.92,y));
 return v;
}

// Lens-space refraction from a sparse population of water beads. Keep
// the centre frame free enough to read the road and signal heads.
vec4 lensBeads(vec2 uv,float scale,float pace){
 vec2 st=uv*vec2(invSize.y/invSize.x,1.)*scale;
 st=vec2(st.x+uv.y*.094,st.y);
 vec2 cell=floor(st);
 float seed=fract(sin(dot(cell,vec2(138.124,76.771)))*13283.391);
 float t=time*pace*(.286+.745*seed)+seed*14.;
 vec2 p=fract(st)-vec2(.319+.349*fract(seed*14.12),.362+.28*fract(seed*87.63));
 float slide=smoothstep(.43,.976,fract(t));
 p.y+=slide*.228;
 p.x+=slide*.028*cos(p.y*21.+seed);
 float fade=smoothstep(.0,.091,fract(t))*(1.-smoothstep(.472,.856,fract(t)));
 float r=mix(.035,.124,seed)*(.456+.679*fade);
 vec2 point=p*vec2(1.,.805-.27*slide)/r;
 float rr=dot(point,point);
 float alpha=(1.-smoothstep(.39,1.321,rr))*fade;
 float glint=exp(-17.*dot(point-vec2(.05,-.49),point-vec2(.05,-.49)));
 return vec4(-point*alpha*r/scale,glint*alpha,alpha);
}
void main(){
 vec2 p=vUv;vec2 o=p-.5;
 vec4 bead=vec4(0.);
 if(downpour>.061){
  vec4 large=lensBeads(p,8.97,.453);
  vec4 fine=lensBeads(p+vec2(.487,.138),27.94,.872);
  bead=(large+fine*.58)*downpour*(.17+.91*smoothstep(.016,.281,dot(o,o)));
  p+=bead.xy*3.14*vec2(invSize.x/invSize.y,1.);
 }
 vec3 positionV=pos(p);
 float d=-positionV.z;
 vec3 base=texture2D(source,p).rgb;
 vec3 lit=edges(p,base);
 lit*=ambientContact(positionV);
 if(focus.y>.0){
  float coc=min(1.,abs(1.-focus.x/max(d,.065))*focus.y);
  if(coc>.036){
   vec3 sum=lit;float n=1.;
   float spin=6.28318531*noisePix(gl_FragCoord.xy);
   vec2 dir=vec2(sin(spin),cos(spin));
   float sensor=clamp(.0109/invSize.y,5.,26.);
   float blur=coc*sensor;
   for(int i=0;i<29;i++){
    float a=sqrt((float(i)+.7)/29.);
    vec2 q=p+dir*(.22+blur*a)*invSize;
    float h=zDist(q);
    float gate=mix(1.,smoothstep(.0,.683,abs(1.-focus.x/max(.09,h))*focus.y),step(h,d*.862));
    vec3 tap=textureLod(source,q,0.).rgb;
    float shine=1.+.533*smoothstep(.39,3.,dot(tap,vec3(.22,.71,.07)));
    sum+=tap*shine*gate;
    n+=gate*shine;
    dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   }
   lit=mix(lit,sum/n,smoothstep(.21,1.9,blur));
  }
 }
 if(bloom>0.){
  vec3 f=texture2D(glow,p).rgb;
  vec3 h=texture2D(spill,p).rgb;
  vec3 v=texture2D(air,p).rgb;
  vec2 s=vec2(invSize.x*17.,0.);
  vec3 streak=texture2D(spill,p-s).rgb+texture2D(spill,p+s).rgb;
  lit+=bloom*(f*.36+h*.425+v*.629+streak*vec3(.035,.04,.066));
 }
 // Ray shafts from the fraction of open sky along a short radial line.
 // The explicit sun taps test both the depth of the skyline and the
 // radiance of the actual cloud layer before adding any lens reflection.
 if(sunSpot.z>.01){
  vec2 sun=sunSpot.xy;
  vec2 offset=sun-p;
  vec2 ratio=vec2(invSize.y/invSize.x,1.);
  vec2 r=offset*ratio;
  float radius=length(r);
  float jitter=noisePix(gl_FragCoord.xy);
  float beam=.0;
  float incidence=sunSpot.z;
  float w=1.-smoothstep(.044,.944,radius);
  for(int i=0;i<12;i++){
   float a=(float(i)+jitter)/12.;
   vec2 s=p+offset*(.007+.417*a*a);
   float gap=smoothstep(.999993,.999999,textureLod(depth,s,0.).r);
   beam+=gap*(1.-a*.389);
  }
  float veil=beam*w*w;
  lit+=incidence*vec3(1.,.724,.446)*(.00257+.0063*w)*veil;
  vec2 mask=smoothstep(vec2(.0),vec2(.062),min(sun,1.-sun));
  float cover=mask.x*mask.y;
  if(cover>.01){
   float disk=textureLod(depth,sun,.0).r;
   float mid=smoothstep(.999993,.999999,disk);
   float rad=luma(textureLod(source,sun,0.).rgb);
   vec3 density=textureLod(air,sun,.0).rgb;
   float caught=cover*mid*smoothstep(.736,1.472,rad+.266*luma(density))*incidence;
   vec2 axis=(sun-.5)*ratio;
   vec2 q=o*ratio;
   float shade=.64+.36*smoothstep(.05,.211,length(axis));
   vec2 a=q+.434*axis;
   vec2 b=q+1.138*axis;
   vec2 c=q-.562*axis;
   float glass=exp(-abs(length(b)-.119)*95.)*.141+exp(-dot(b,b)*37.)*.064;
   vec3 light=vec3(.051,.344,.307)*(exp(-dot(a,a)*199.)*.277+glass);
   light+=vec3(.178,.139,.112)*(exp(-dot(c,c)*171.)*.186+exp(-radius*6.38)*.914);
   light+=vec3(.286,.198,.113)*exp(-abs(r.y)*186.)*exp(-abs(r.x)*5.783);
   light+=vec3(.066,.124,.13)*exp(-dot(q+axis*.144,q+axis*.144)*985.);
   lit+=light*caught*shade;
  }
 }
 lit=lit*(1.-.24*bead.w)+bead.z*vec3(.54,.69,.86);
 float vignette=1.-smoothstep(.055,.547,dot(o,o))*.234;
 vec3 fin=curve(lit*vignette*flicker);
 if(stock>0){
  float l=dot(fin,vec3(.229,.665,.106));
  float f=smoothstep(.04,.96,l);
  if(stock==1){
   fin=fin*vec3(1.113,1.023,.92)+vec3(.046,.021,.028)*(1.-f);
   fin=mix(vec3(l),fin,.837);
   fin=fin*.934+.029;
  }else if(stock==2){
   fin=fin*vec3(.824,.993,1.21)+vec3(.001,.021,.061)*(1.-f);
   fin=mix(vec3(l),fin,1.085);
  }else if(stock==3){
   fin=vec3(smoothstep(.026,.934,l)*.739+l*.249+.013);
  }else if(stock==4){
   fin=mix(vec3(l),fin,1.487)+mix(vec3(.065,-.018,.103),vec3(.084,.042,-.021),f);
   fin.g+=.066*(1.-f)*smoothstep(.08,.336,l);
  }
  fin+=(noisePix(gl_FragCoord.yx)-.5)*.021;
 }
 fin+=vec3((noisePix(gl_FragCoord.xy)-.5)*.0061);
 gl_FragColor=vec4(fin,1.);
}`
