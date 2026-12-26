import * as T from 'three'
import {Batch} from '../../geometry'
import {baths} from '../../townPlan'
import {coralClub} from '../../coralClub'
import {attach} from './build'
import {F,type Fabric} from '../fabric'
import {sunlightFunctions,streetVertex} from '../helios'
import {L,value} from '../optics'
import {lip,roofVertex,poolStart,poolEnd,poolA,poolB,spans} from '../skyPath'
import {skyPool} from '../highTide'
import {basins,katong,waterLine} from './basin'
import type {Monuments,Studio} from '../atelier'

const ripple=`
uniform float basinY;
uniform vec4 uLaneTrail[6],basinSize,poolGuest;
varying vec3 w,p;
vec3 current(vec2 q){
 float t=clockTime;
 vec2 wind=vec2(.04,.31)*t;
 vec2 g=vec2(fb(q*2.47+wind)-.5,fb(q.yx*3.51-wind)-.5);
 g+=.77*vec2(fb(q.yx*12.35+t*.39)-.5,fb(q*16.79+t*.55)-.5);
 float a=q.x*.72-q.y*.86,b=q.y+.72*q.x;
 g.x+=.11*sin(15.*a+cos(b*7.1+t)+t*2.59);
 g.y+=.14*sin(b*10.+cos(a*15.-t)+t*3.4);
 float fizz=0.;
 if(poolGuest.z>.01){
  vec2 delta=w.xz-poolGuest.xy;
  float r=length(delta);
  float swirl=poolGuest.z*(1.-smoothstep(.16,1.9,r));
  float oscillation=sin(r*27.-t*7.9);
  g+=swirl*normalize(delta+.001)*oscillation*.937;
  fizz=swirl*oscillation*oscillation*.29;
 }
 if(basinSize.z>.5){
  int lane=int(clamp((q.x+7.5)*.4,.0,5.));
  vec4 l=uLaneTrail[lane];
  if(l.z>.01){
   vec2 delta=vec2(q.x-(float(lane)-2.5)*2.5,(q.y-l.x+basinSize.w)*l.y);
   float d=length(delta);
   float wake=exp(-.56*max(0.,delta.y))*(1.-smoothstep(.81,1.47,-delta.y));
   float edge=abs(delta.x)-max(.0,delta.y)*.331;
   float wave=sin(d*18.-t*10.)+.68*cos(21.*edge-t*7.);
   fizz=exp(-3.71*abs(edge))*wake*l.z;
   g+=normalize(delta+.0001)*wave*wake*.62*l.z;
   g*=1.+fizz*2.;
  }
 }
 return vec3(g*.089*(1.+.513*rain),fizz);
}
`
const top=sunlightFunctions+ripple+`
void main(){
 if(planar>.5)discard;
 vec3 V=normalize(cameraPosition-w);
 vec3 d=current(p.xz);
 vec3 N=normalize(vec3(d.x,1.,d.y));
 vec3 R=reflect(-V,N);
 float shade=shadeAt(w,N);
 vec3 reflected=reflection(w,d.xy*.421,.028,reflectSky(R,.089));
 float fresnel=.033+.92*power5(1.-sat(dot(N,V)));
 vec3 c=vec3(.013,.31,.39)*(.67*day+.3)+vec3(.02,.067,.139);
 c+=lamp(w,N,V,.193,.224)*vec3(.41,.81,1.);
 vec3 shine=spec(N,V,.164,vec3(.033))*shade*sunlight;
 float foam=d.z*smoothstep(.24,.87,fb(p.xz*22.+clockTime*.71));
 float opacity=sat((basinY>140.?.465:.33)+fresnel*.735+foam*.651);
 c=mix(c,reflected,fresnel/opacity);
 c+=vec3(.818,1.,1.)*foam*(.451+.367*day);
 gl_FragColor=vec4(c+shine,opacity);
}
`
// Light focused onto a glazed basin. The vector to the viewer shifts
// the image of the lane marks through the changing refracting surface.
const ceramic=sunlightFunctions+ripple+`
float caustic(vec2 r,float t){
 vec2 a=r*3.7+2.44*vec2(sin(r.y*2.31-t*.41),cos(r.x*1.62+t*.46));
 a+=vec2(.88*sin(a.y+t*1.79),.81*sin(a.x-t*1.41));
 float c=sin(a.y+sin(a.x*1.07+t*.528))+cos(a.x-.678*sin(a.y-.88*t));
 return 1./(1.+119.*c*c);
}
void main(){
 vec3 V=normalize(cameraPosition-w);
 float floorY=basinSize.y;
 float h=max(.0,basinY-w.y);
 vec2 q=p.xz;
 vec2 foot=q+V.xz*h/max(.1,V.y);
 vec3 d=current(foot);
 vec2 index=q+vec2(d.xy*1.281-V.xz*.265)*h;
 vec2 a=basinSize.z>.5?index:index.yx;
 float halfLength=basinSize.z>.5?floorY:basinSize.x;
 float span=max(1.,abs(basinSize.z));
 float halfWidth=basinSize.z>.5?basinSize.x:floorY;
 float center=(fract((a.x+halfWidth)/span)-.5)*span;
 float limit=halfLength-abs(a.y);
 float bar=max(abs(center)-.111,1.75-limit);
 float crossbar=max(abs(center)-.519,abs(limit-1.815)-.087);
 vec2 tileUV=index*7.5+vec2(h*4.);
 vec2 cell=abs(fract(tileUV)-.5);
 float grout=smoothstep(.444,.497,max(cell.x,cell.y))*(1.-smoothstep(.24,.827,fwidth(tileUV.x)));
 float light=caustic(index,clockTime)+.48*caustic(index*1.51+7.,-clockTime);
 float aa=clamp(.5*fwidth(center),.02,.141);
 float pattern=1.-smoothstep(-aa,aa,min(bar,crossbar));
 if(basinSize.z==.0)pattern=.33*(1.-smoothstep(.0,.054,abs(limit-.237)));
 vec3 c=mix(vec3(.065,.615,.739),vec3(.002,.038,.114),pattern);
 c*=.835+.179*hash21(floor(tileUV))-.257*grout;
 float sun=shadeAt(w+vec3(0.,h,0.),vec3(0.,1.,0.));
 c*=.657*day+.13+.37*day*sun;
 c+=vec3(.016,.123,.176)*(1.-day)*(.84-.45*pattern);
 c+=vec3(.328,.901,1.)*light*(.058+.22*sun*day)*(1.-pattern*.827);
 c+=vec3(.1,.35,.41)*d.z*(.566+.384*day);
 gl_FragColor=vec4(c,1.);
}
`
const vertex=`varying vec3 w,p;
void main(){
 p=position;
 w=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`
const floatVertex=streetVertex.replace('void main(){','uniform vec4 poolGuest; void main(){').replace(' worldPoint=w.xyz;',`
 vec2 off=w.xz-poolGuest.xy;
 float along=dot(off,vec2(sin(poolGuest.w),-cos(poolGuest.w)));
 float wide=dot(off,vec2(cos(poolGuest.w),sin(poolGuest.w)));
 float distanceToLane=length(vec2(along*.512,wide));
 float weight=1.-smoothstep(.266,.916,distanceToLane);
 w.y-=.433*weight*poolGuest.z;
 w.y+=.023*sin(clockTime*3.147+dot(w.xz,vec2(3.717,3.85)));
 worldPoint=w.xyz;`)
// Each basin keeps its own height and dimensions. Their materials live as
// long as the city so leaving the waterfront cannot evict a program that
// will be needed on the next approach.
const poolCache=new WeakMap<Fabric,ReturnType<typeof makePools>>()
function makePools(f:Fabric){
 const surfaces=(size:T.Vector4,y:number,roof=false)=>{
  const uniforms={...f.d.u,basinSize:value(size),basinY:value(y)}
  const lining=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:ceramic,side:roof?T.DoubleSide:T.BackSide})
  const liquid=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:top,transparent:true,side:roof?T.DoubleSide:T.FrontSide,depthWrite:false})
  if(roof)liquid.forceSinglePass=true
  return {lining,liquid}
 }
 const roof=surfaces(new T.Vector4(2400,2400,0,0),lip,true)
 const hotel=surfaces(new T.Vector4(.5*skyPool.width,.5*skyPool.length,0,baths.z),skyPool.y)
 const lanes=basins.map(({width,length,lanes},i)=>
  surfaces(new T.Vector4(.5*width,.5*length,i?-length/lanes:width/lanes,baths.z),waterLine))
 const floats=f.make(f.standard.fragmentShader,{},floatVertex)
 const shaders=[floats,...[roof,hotel,...lanes].flatMap(t=>[t.lining,t.liquid])]
 return {roof,hotel,lanes,floats,shaders}
}
export function poolMaterials(f:Fabric){
 let pool=poolCache.get(f)
 if(!pool)poolCache.set(f,pool=makePools(f))
 return pool
}
export function tank(q:Studio,i=-1){
 const resort=i<0
 const {x,z,width,length}=resort?skyPool:basins[i]
 const depth=resort?1.277:1.453,y=resort?skyPool.y:waterLine
 const bank=poolMaterials(q.f)
 const {lining,liquid}=resort?bank.hotel:bank.lanes[i]
 const walls=new T.BoxGeometry(width-.001,depth,length-.001)
 const plane=new T.PlaneGeometry(width,length).rotateX(-Math.PI/2)
 const well=new T.Mesh(walls,lining),skin=new T.Mesh(plane,liquid)
 well.position.set(x,y-depth*.5,z)
 skin.position.set(x,y,z)
 if(resort)well.rotation.y=skin.rotation.y=-skyPool.yaw
 skin.renderOrder=-2
 q.chunk.add(skin,L.sea,()=>plane.dispose())
 q.chunk.add(well,L.sea,()=>walls.dispose())
}
// A swimmer in free roam may cross any lane. Keep the endpoints
// anchored and let the linked floats submerge locally under the body.
function floats(q:Studio){
 const b=new Batch()
 for(const [i,{x,z,width,length,lanes}] of basins.entries()){
  const run=i?width:length,breadth=i?length:width
  b.place(x,waterLine+.013,z,i?Math.PI*.5:0,()=>{
   for(let j=1;j<lanes;j++){
    const u=(j/lanes-.5)*breadth
    const count=i?75:125
    b.tube([u,0,-run*.5],[u,0,run*.5],.023,0xe1e7f2,70,6)
    for(let k=0;k<count;k++){
     const v=run*((k+.5)/count-.5),h=run*.462/count
     const ink=run*.5-Math.abs(v)<3.55?0xcf381d:k%13===1?0xe1e7f2:j%3===0?0xffb21f:j%2?0x1376be:0x2db096
     b.tube([u,0,v-h],[u,0,v+h],.058,ink,70,6,.058,false)
     if(!i&&k%3===0)b.tube([u,0,v-.025],[u,0,v+.025],.063,0xf3f6eb,70,6,.063,false)
    }
   }
  })
 }
 const g=b.geometry(true)
 const mat=poolMaterials(q.f).floats
 q.chunk.add(new T.Mesh(g,mat),L.small,()=>g.dispose())
}
export function aquatic(m:Monuments){
 const {x,y,z}=katong
 m.site(x,z,721,q=>{
  floats(q)
  attach(q,katong,baths,(w,sc)=>coralClub(w,sc,false))
  const {b,w}=q
  const cream=0xe0d0ae,slate=0x104b68,teal=0x007b83
  const rim=(l:number,t:number,r:number,bottom:number,c=cream)=>{
   const h=y+.216
   if(r>l&&bottom>t)b.box((l+r)*.5,h*.5-.041,(t+bottom)*.5,r-l,h+.082,bottom-t,c,F.slab)
  }
  const xmin=x-21.5,xmax=x+21.5,north=z-25.5,south=z+25.5
  rim(xmin,north,xmax,z-12.5)
  rim(xmin,z+12.5,xmax,south)
  rim(xmin,z-12.5,x-7.5,z+12.5)
  rim(x+7.5,z-12.5,xmax,z+12.5)
  // Nine low risers and continuous stainless steel rails.
  for(const side of [-1,1]){
   const sz=side===1?south:north
   for(let j=0;j<9;j++){
    const h=(y+.216)*(9-j)/10
    b.box(x,h*.5-.071,sz+side*(j+.5)*.387,8,h+.142,.387,cream,F.slab)
    b.tile(x,h+.008,sz+side*(j+.816)*.387,7.886,.04,0xb0713c,F.steel)
    if(j===0||j===8)for(const k of [-1,1])b.cyl(x+3.87*k,h*.5+.486,sz+side*(j+.5)*.387,.034,h+.986,slate,F.steel,9)
   }
   for(const k of [-1,1]){
    const px=x+3.87*k
    b.tube([px,y+1.196,sz],[px,.988,sz+side*3.565],.057,0xecceb8,F.silver,9)
   }
  }
  for(let j=0;j<11;j++){
   const p=x+(j-5)*.787
   for(let i=0;i<10;i++){
    const tile=i===2&&j>2&&j<8
    b.box(p,-.087,south+3.858+i*.771,.78,.276,.762,tile?0xeca941:(i+j)%2?0xd8c4aa:0xcbb799,F.slab)
   }
   if(j===0||j===10){
    b.cyl(p,.679,south+4.2,.111,1.264,slate,F.steel,9)
    b.cyl(p,1.139,south+4.2,.124,.078,0x55fbff,F.bulb,9)
   }
  }
  q.place(x,y,z,0,()=>{
   b.box(0,4.284,22.21,8.112,1.379,.134,slate,F.paint)
   w.name(b,'加东游泳中心',0,4.536,22.288,4.377,.581,Math.PI,0xe3d5ac)
   w.name(b,'KATONG SWIMMING COMPLEX',0,3.988,22.288,5.441,.287,Math.PI,0x66f3ff)
   for(let j=0;j<3;j++)for(let k=-3;k<=3;k++){
    const seed=(791+j*71223+k*1176)>>>0
    if(seed%5>=3)continue
    q.guest(-11.091-1.776*j,.138+.395*j,k*.897,Math.PI*.5,seed,.46)
   }
  })
  let from=north
  for(let i=0;i<3;i++){
   tank(q,i)
   if(!i)continue
   const {x:px,z:pz,width,length,lanes}=basins[i]
   const t=pz-length*.5,lo=pz+length*.5
   const start=px-width*.5,end=px+width*.5
   rim(3767,from,xmin,t)
   rim(3767,t,start,lo)
   rim(end,t,xmin,lo)
   for(const side of [-1,1]){
    const left=side===1?end:start
    b.box(left+side*.211,waterLine-.033,pz,.422,.089,length+.836,teal,F.paint)
    b.box(px,waterLine-.039,pz+(length*.5+.206)*side,width,.092,.414,teal,F.paint)
    for(let j=0;j<lanes;j++){
     const v=pz+((j+.5)/lanes-.5)*length
     b.box(left+side*.766,waterLine+.238,v,.507,.529,.591,0xe8e9df,F.slab)
     b.box(left+side*.766,waterLine+.51,v,.658,.085,.739,slate,F.paint)
    }
    const pole=start-5.826
    const zf=pz+side*(length*.5-1.17)
    b.cyl(pole,waterLine+4.52,zf,.101,9.24,slate,F.steel,9)
    b.box(pole,waterLine+9.24,zf,1.617,.151,1.214,0x4896a1,F.paint)
    b.box(pole,waterLine+9.111,zf,1.39,.123,1.079,0xdbf8fc,F.bulb)
    q.light(pole,waterLine+7.9,zf,17.19,0xd4f7ff,1.35)
   }
   from=lo
  }
  rim(3767,from,xmin,from+3.713)
 })
}

// The hotel pool bends with the hull. Its outer rim is not a straight
// rectangle, so the floor, visible lining and the reflection share the
// actual roof stations. The mesh coordinates already lie in world space.
export function reflectingBasin(q:Studio){
 const well=new Batch(),water=new Batch()
 const y=lip
 for(let i=poolStart;i<poolEnd;i++){
  const f=(j:number,u:number,v:number)=>roofVertex(j/spans,u,v,true)
  const a=f(i,poolA,y),b=f(i+1,poolA,y),c=f(i+1,poolB,y),d=f(i,poolB,y)
  const floor=y-1.396
  const e=f(i,poolA,floor),g=f(i+1,poolA,floor),h=f(i+1,poolB,floor),k=f(i,poolB,floor)
  water.quad(a,b,c,d,0xffffff)
  well.quad(e,g,h,k,0xffffff)
  well.quad(a,b,g,e,0xffffff)
  well.quad(c,d,k,h,0xffffff)
  if(i===poolStart)well.quad(d,a,e,k,0xffffff)
  if(i===poolEnd-1)well.quad(b,c,h,g,0xffffff)
 }
 const {lining,liquid}=poolMaterials(q.f).roof
 const surface=water.mesh(liquid,true),back=well.mesh(lining,true)
 surface.renderOrder=-2
 q.chunk.add(surface,L.sea,()=>surface.geometry.dispose())
 q.chunk.add(back,L.sea,()=>back.geometry.dispose())
}
