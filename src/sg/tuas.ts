import * as T from 'three'
import {RNG,TAU,sin,cos} from '../math'
import {Batch} from '../geometry'
import type {Studio,Monuments} from './atelier'
import {streetFunctions,streetVertex} from './helios'
import {F} from './fabric'
import {L} from './optics'
import {steel} from './freightSteel'
import {containerHeight as H,containers,stackMesh,berthPoint,eastGate,paving as slab} from './tuasPlan'

const yellow=0xffbb2c,red=0xef2923,iron=0x2f3942,teal=0x117b73
const signal=0x43fdd2,white=0xfff4df,grey=0x939aa2,black=0x1a242b
const pi=Math.PI

const concrete=streetFunctions+`
uniform sampler2D concrete;
void main(){
 clipMirror();
 vec3 up=vec3(0.,1.,0.),w=worldPoint;
 vec3 v=cameraPosition-w;
 float d=length(v);
 v/=d;
 vec2 p=w.xz;
 vec2 st=p*vec2(.153,.172);
 vec3 slab=texture2D(concrete,p*.128).rgb;
 vec2 seam=abs(fract(st)-.5);
 vec2 cut=smoothstep(.497-fwidth(st)*.2,.499+fwidth(st)*.3,seam);
 float groove=max(cut.x,cut.y)*(1.-smoothstep(.013,.12,max(fwidth(st.x),fwidth(st.y))));
 float pool=fb(p*.174+fb(p*.743)*.47);
 float grit=fb(p*46.852);
 vec3 n=normalMap(up,slab-.5,p,.216);
 float road=fb(vec2(p.x*3.62,p.y*.045));
 float edge=abs(p.x+25411.7);
 float dock=min(abs(p.y-4528.),abs(p.y-5307.));
 float wheels=1.-smoothstep(.11,.362,abs(edge-.882)+.161*road);
 float tread=1.-smoothstep(.088,.517,abs(edge-3.5));
 float tracks=1.-.206*max(tread,wheels)*(1.-smoothstep(4100.,4210.,p.y));
 float axle=(abs(fract((dock-47.48)/5.46+.5)-.5)*5.46-1.073);
 float rubber=1.-smoothstep(.184,.544,abs(axle+.336*(fb(p*.412)-.5)));
 float band=smoothstep(42.,45.,dock)*(1.-smoothstep(69.,74.,dock));
 tracks*=1.-rubber*band*(.19+.23*fb(p*vec2(.062,6.)));
 tracks*=1.-.46*(1.-smoothstep(.36,1.3,min(abs(dock-4.117),abs(dock-36.395))));
 vec3 base=vec3(.222,.209,.196)*(.76+.39*grit+.21*road)*(.779+.527*pool);
 base*=tracks*(1.-.732*groove);
 float gloss=wet*smoothstep(.164,.657,pool+wet*.207);
 vec3 tint=base*(1.-.56*wet);
 float light=shadeAt(w,up);
 vec3 lit=tint*(ambient+sunDiffuse(n,light)+headlights(w,n));
 float rough=.674-.564*gloss;
 lit+=sunlight*spec(n,v,rough,vec3(.034))*light;
 lit+=lamp(w,n,v,rough,.827)*(tint+.075);
 if(gloss>.04){
  vec2 ripple=(slab.xy-.5)*.036+vec2(.003,.001)*grit;
  vec3 mirror=reflection(w,ripple,rough,reflectSky(reflect(-v,n),rough));
  lit=mix(lit,mirror,gloss*(.036+.512*power5(sat(1.-dot(v,n)))));
 }
 gl_FragColor=vec4(fog(lit,-v,d,w.y),1.);
}
`
export function apron(q:Studio,x:number,z:number,w:number,d:number,y=slab){
 const surface=new T.ShaderMaterial({vertexShader:streetVertex,fragmentShader:concrete,uniforms:q.d.u})
 surface.userData.freightApron=true
 const floor=new Batch(),span=Math.ceil(w/46),n=Math.ceil(d/45)
 for(let i=0;i<span;i++)for(let j=0;j<n;j++){
  floor.tile(x-w*.5+w*(i+.5)/span,y,z-d*.5+d*(j+.5)/n,w/span+.002,d/n+.002,white,F.slab)
 }
 q.chunk.static(floor,surface,L.solid)
 q.chunk.cleanup(()=>surface.dispose())
}

function mast(q:Studio,x:number,z:number,h:number,c:number){
 const b=q.b
 b.cyl(x,h*.5,z,.357,h,grey,F.steel,7,.147)
 b.box(x,1.059,z,1.061,2.073,1.098,iron,F.steel)
 for(let i=0;i<3;i++)b.box(x,.418+.607*i,z,1.097,.231,1.147,yellow,F.paint)
 b.cyl(x,h,z,2.213,.247,iron,F.steel,10)
 b.cyl(x,h+.38,z,.191,.426,red,F.led,6)
 for(let j=0;j<10;j++){
  const a=j*TAU/10
  const u=x+1.877*sin(a),v=z+1.877*cos(a)
  b.box(u,h-.232,v,.878,.457,.613,black,F.steel,-a)
  b.box(u,h-.471,v,.763,.06,.489,c,F.bulb,-a)
 }
 q.light(x,h*.67,z,55.671,c,5.74)
}
function lane(q:Studio){
 const {b}=q,x=eastGate.x
 for(let i=0;i<68;i++){
  const z=4070+i*5
  if(z>4292&&z<4350)continue
  b.tile(x,.078,z,.156,2.63,white,F.paint)
  for(const s of [-1,1]){
   b.tile(x+s*7.932,.078,z,.166,5.01,yellow,F.paint)
   b.tile(x+s*8.31,.078,z,.091,5.01,white,F.paint)
  }
  if(i%6===2)for(const s of [-1,1]){
   const u=x+3.75*s
   b.tile(u,.079,z,.327,3.839,white,F.paint)
   for(const k of [-1,1])b.tile(u+.554*k,.08,z+1.3*s,.311,1.613,white,F.paint,-.71*k*s)
  }
 }
 for(let i=0;i<4;i++)mast(q,x+(i%2?1:-1)*10.471,4116+i*85.33,23.731,0xffe4ba)
 q.place(x,0,4213,0,()=>{
  for(const s of [-1,1]){
   b.box(8.77*s,4.892,0,.972,9.851,1.38,iron,F.steel)
   b.box(8.77*s,1.241,0,1.431,2.332,1.826,0x5e6668,F.stone)
   b.box(8.77*s,4.77,0,1.112,4.141,1.411,teal,F.steel)
   for(let i=0;i<4;i++)b.box(8.77*s,.37+i*.584,0,1.451,.261,1.853,yellow,F.paint)
   b.box(s*4.551,6.521,0,8.192,.211,.994,iron,F.steel)
   b.box(s*3.362,6.481,0,2.282,.29,1.159,signal,F.led)
  }
  b.box(0,8.219,0,19.271,3.021,1.416,teal,F.steel)
  b.box(0,8.157,0,18.734,2.571,1.512,0x1c2e3d,F.steel)
  b.box(0,9.856,0,19.371,.117,1.639,signal,F.led)
  b.box(0,6.712,0,19.262,.132,1.857,white,F.strip)
  q.w.name(q.sign,'TUAS PORT',0,8.194,-.801,13.46,2.063,0,white)
  q.w.name(q.sign,'EAST GATE',.874,8.183,.801,10.217,1.875,pi,white)
  q.w.name(q.sign,'F2',-6.771,8.151,.816,2.182,1.593,pi,yellow)
  q.light(0,6.394,1.963,16,0x72f7ff,1.217)
 })
}

// The yard gantry stands above five longitudinal cargo stacks. Power
// cabinets and stops sit clear of the lane reserved for the inspection car.
function yardCrane(q:Studio,width:number,side=1){
 const {b}=q
 for(const s of [-1,1]){
  const x=s*width*.5
  b.box(x,1.287,0,3.619,2.396,15.973,teal,F.steel)
  b.box(x,2.962,0,3.72,1.13,15.196,white,F.paint)
  b.box(x,3.604,0,3.861,.138,15.253,signal,F.strip)
  for(let k=-3;k<=3;k++){
   b.box(x,.679,k*2.064,3.917,1.179,1.36,black,F.rubber)
   b.box(x,1.766,k*2.064,3.897,.714,.642,yellow,F.paint)
  }
  for(const d of [-1,1]){
   const h=22.318
   b.beam([x,3.142,6.332*d],[x,h,4.858*d],1.983,teal,F.steel)
   b.beam([x,3.614,5.988*d],[x,h,3.982*-d],.573,0x128a78,F.steel)
   b.box(0,h,d*5.33,width+10.346,2.553,2.616,teal,F.steel)
   b.box(0,h+1.687,d*5.33,width+10.21,.129,2.773,grey,F.steel)
   b.box(0,h+1.049,d*6.703,width+10.042,.179,.23,0x2fdfcb,F.strip)
   b.box(x,h-.4,d*5.338,4.89,4.082,3.,teal,F.steel)
   b.box(x,h+2.072,d*5.513,.446,.491,.497,red,F.led)
   b.box(.312,h,d*6.679,15.86,2.236,.094,iron,F.steel)
   q.w.name(q.sign,'TUAS PORT',.32,h,d*6.794,12.226,1.832,d>0?pi:0,white)
  }
  b.box(x,14.62,0,1.969,1.024,9.979,white,F.steel)
  b.box(x,21.874,0,3.701,3.442,12.14,teal,F.steel)
  for(const d of [-1,1])b.box(x,19.182,d*3.65,1.963,.264,1.032,0xcaffff,F.bulb)
  q.light(x*.781,14.315,0,width*.749,0xaff1ff,3.571)
 }
 const x=side*width*.21
 b.box(x,24.545,0,8.491,2.468,13.936,yellow,F.steel)
 b.box(x,25.911,0,9.077,.523,14.063,white,F.paint)
 b.box(x,21.067,0,4.011,2.384,12.984,iron,F.steel)
 b.box(x,19.253,6.15,4.812,3.025,2.386,white,F.paint)
 b.box(x,19.186,6.153,4.867,2.04,2.488,0x2a434e,F.darkGlass)
 b.box(x,19.076,-3.55,2.619,.147,3.89,coldBlue,F.strip)
}
const coldBlue=0xa0f1fc
function inspect(q:Studio,pile:Batch){
 for(const t of containers){
  const {x,z}=berthPoint(t)
  stackMesh(pile,t)
  for(const s of [-1,1]){
   const u=x+s*7.38
   // Impact protection is recessed behind the face of every container.
   q.b.tile(u,slab+.014,z,1.19,15.374,yellow,F.paint)
   for(const a of [-1,1]){
    q.b.tile(u,slab+.018,z+a*7.11,.988,.551,iron,F.paint,.241)
    q.b.box(u,1.742,z+a*6.535,.221,3.414,.101,iron,F.steel)
    q.b.box(u,2.822,z+a*6.597,.092,.852,.063,s<0?0x23e9d7:0xffb33a,F.strip)
   }
  }
 }
 const b=q.b
 for(const [x,z,d,n] of [[-25454.5,4291,0,0],[-25550.5,4259.5,1,1],[-25502.5,4359.5,-1,2]]){
  const signZ=z+6.697*d
  const a=d===1?pi:d===-1?0:-pi/2
  const signX=x+(d?0:-7.692)
  q.place(signX,0,signZ,a,()=>{
   b.box(0,2.219,0,3.68,1.868,.289,0x18293a,F.steel)
   b.box(0,3.351,-.164,3.912,.25,.731,iron,F.steel)
   b.box(0,3.217,-.386,3.617,.064,.271,coldBlue,F.bulb)
   q.w.name(q.sign,['A 01','B 02','C 03'][n],0,2.25,-.183,2.848,1.389,0,yellow)
   q.light(0,3.324,-2.21,9.824,0xffb741,1.96)
  })
 }
 for(let j=0;j<3;j++){
  const r=-25514+j*44
  for(const k of [-1,1])mast(q,r,k<0?4234:4387,18.067,k===1?0x9bc7ff:0xffefbf)
 }
 for(const u of [-25572,-25514.5,-25435]){
  b.tile(u,.084,4311,.632,208.577,iron,F.steel)
  b.tile(u,.085,4311,.197,208.577,grey,F.paint)
 }
 q.place(-25543.25,0,4218.44,0,()=>yardCrane(q,57.5,1))
 q.place(-25474.75,0,4401.49,0,()=>yardCrane(q,79.5,-1))
}

// Stacked bay groups are single bottomless solids with per-container
// markings in the material. Empty service lanes remain open end to end.
function storage(q:Studio,x:number,z:number,w:number,d:number,sector:number){
 const freight=new Batch(),rng=new RNG(3267+sector*8719)
 apron(q,x,z,w,d)
 const court=z===4250&&sector===2
 if(court){
  inspect(q,freight)
  lane(q)
 }
 const columns=10,span=w/columns
 for(let i=0;i<columns;i++){
  const u=x-w*.5+(i+.5)*span
  if(z===4250&&u> -25585&&u< -25380)continue
  const h=2.5*14
  const line=z-(d*.5-45)
  const blocks=Math.floor((d-57)/65)
  for(let j=0;j<blocks;j++){
   const v=line+j*65
   for(let k=0;k<4;k++){
    if(rng.chance(.133))continue
    const height=H*(rng.int(4)+2)
    freight.box(u,slab+height*.5,v+13*k,h,height,13,white,8+rng.int(112),0,false)
   }
  }
  if(i%2===1){
   const y=z-d*.21+rng.range(-27,21)
   q.place(u,0,y,0,()=>yardCrane(q,42,i%4===1?-1:1))
  }
  if(i%3===2)mast(q,u+22.321,z+76.421,32.44,0xffe2a8)
  for(const s of [-1,1]){
   q.b.tile(u+18.171*s,slab+.014,z,.124,d-34.63,yellow,F.paint)
   q.b.tile(u+20.867*s,slab+.016,z,.327,d-34.63,iron,F.steel)
   q.b.tile(u+20.867*s,slab+.022,z,.108,d-34.63,grey,F.paint)
  }
 }
 q.chunk.static(freight,steel(q),L.solid,0,true)
}

export function tuas(m:Monuments){
 for(let j=0;j<4;j++){
  const x=-25768+500*j
  m.site(x,4250,2085,q=>storage(q,x,4250,500,367,j+1))
  m.site(x,3809,1812,q=>storage(q,x,3809,500,336,j+5))
 }
}
