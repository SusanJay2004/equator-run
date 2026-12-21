// Warm compact fluorescent panels, a rubbed brass handrail and aggregate
// concrete. Only the deck that owns this frame's reflection plane samples it.
export const amberSurfaces=`
 case 114: {
  vec2 p=vWorld.xz-vec2(922.5,-377.5),q=abs(p);
  vec2 grid=p*1.14,cell=abs(fract(grid+.5)-.5);
  float seam=1.-smoothstep(.001,.005+.62*fwidth(grid.x)+.36*fwidth(grid.y),min(cell.x,cell.y));
  vec3 grit=texture2D(uPaving,p*.191).rgb;
  float pore=.943+.146*(grit.g-.49)+.057*hash(floor(grid+.5))-.191*seam;
  float window=1.-smoothstep(.0,4.17,abs(q.y-22.83));
  float shade=1.-.34*window-.38*(1.-smoothstep(.09,1.7,abs(q.y-10.46)+min(abs(q.x-14.),abs(q.x-41.))));
  vec3 wash=vec3(.749,.684,.624)+vec3(.232,.155,.062)*window;
  float strip=min(abs(q.y-12.98),abs(q.y-19.63));
  vec3 edge=mix(c,vec3(.18,.281,.246),line(strip,.18)*step(q.x,56.));
  edge=mix(edge,vec3(1.,.762,.391),line(strip-.246,.033)*step(q.x,56.));
  vec3 base=edge*wash*shade*pore;
  vec3 sheen=vec3(.34,.278,.239);
  if(abs(uMirrorY-vWorld.y)<.127)
   sheen=mirrored(sheen,(grit.rg-.49)*.012);
  float hot=pow(1.-saturate((abs(abs(p.y+r.z*5.64/max(.012,r.y))-16.21))*.57),3.);
  rgb=mix(base,sheen,.143+.326*fres)+vec3(.12,.105,.072)*hot+lamps*.351;
  break;
 }
 case 115: {
  float ring=pow(.5+.5*cos(16.*r.y+3.*r.x),6.);
  float shine=.36+.26*abs(r.y)+.16*n.y+.81*ring;
  vec3 glint=vec3(.96,.87,.66)*pow(max(0.,1.-abs(r.y-.168)*.781),37.);
  rgb=c*(shine+.26*light)+glint*.76+.19*env(r)*c+.46*spec;
  break;
 }
 case 116: {
  vec2 plane=vec2(vWorld.x+vWorld.z,h);
  vec3 grit=texture2D(uPaving,plane*.281).rgb;
  float grain=texture2D(uNoise,plane*.486).r;
  float relief=mix(.926,1.12,grit.g)+.24*(grain-.5);
  float joint=line(fract(h*.325)-.5,.008);
  float wear=.94+.121*sin(plane.x*.771+grain*.538)+.027*grit.r;
  rgb=c*(.047+light+.149*lamps)*relief*wear*(1.-.143*joint);
  break;
 }
 case 117: {
  vec2 p=vWorld.xz*vec2(1.612,.806);
  vec2 edge=abs(fract(p)-.5);
  float seam=line(.5-max(edge.x,edge.y),.011);
  float groove=.935+.047*cos(56.549*p.x)*(1.-smoothstep(.042,.126,fwidth(p.x)));
  rgb=c*vec3(.755,.698,.634)*groove*(1.-.269*seam)+.11*c*light;
  break;
 }`
