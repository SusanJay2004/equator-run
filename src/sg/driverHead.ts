import {Batch,V,add,between,color,tone,type SurfacePoint} from '../geometry'
import {TAU,cos,sin,smooth} from '../math'
import {conform,surfaceMesh,type Faces} from './facialMesh'
import {showDetail} from './screenDetail'
import {pipe,sculpt,smoothChain,pi,bezier} from './loft'
import {G} from './bodies'

// The occupants are part of the instanced car. Cache the same four heads
// across models. The draw range keeps about 2,160 triangles per face.
function build(data:Faces,id:number,lite:boolean){
 const {quads,points:heads,rims}=data.heads
 const pts=heads[id],project=conform(pts,quads)
 const mesh=surfaceMesh(pts,quads,0xffffff,G.face)
 const count=showDetail(mesh,(lite?36:32)+id,true),first=mesh.drawRange.start
 const ns=mesh.getAttribute('normal'),src=mesh.index!.array
 const lut:SurfacePoint[]=[],corners:SurfacePoint[]=[]
 const toneMap=[0xfde8e9,0xd9cbca,0xfffbe8,0xe9ddd1][id]
 const crease=[.048,.045,.048,.046][id]
 for(let j=first;j<first+count;j++){
  const k=src[j]
  if(!lut[k]){
   const v=pts[k],p:V=[v[0],v[1],v[2]-.017*(1-smooth(-.024,.047,v[1]))*smooth(.011,.061,v[2])],n:V=[ns.getX(k),ns.getY(k),ns.getZ(k)]
   const [s,t]=data.uv[k],c=color(toneMap)
   const a=Math.abs(p[0]),h=p[1]-crease
   const mouth=p[2]<-.064?(1-smooth(.013,.024,a))*(1-smooth(.003,.008,Math.abs(h))):0
   const shadow=smooth(.015,.91,data.occlusion[id][k])
   const exposure=1-.346*shadow-.27*mouth*(1-smooth(.0002,.00173,Math.abs(h)))-.117*smooth(.134,.179,p[1])
   c[0]*=exposure
   c[1]*=exposure*(1-.11*shadow-.232*mouth)
   c[2]*=exposure*(1-.12*shadow-.101*mouth)
   lut[k]={p,n,c,u:(s+(id%2))*.5,v:(t+1-Math.floor(id/2))*.5}
  }
  corners.push(lut[k])
 }
 mesh.dispose()
 const eyes=[-1,1].map(side=>{
  const [hi,lo]=rims.map(r=>smoothChain(r.slice(...(side>0?[0,r.length/2]:[r.length/2])).map(i=>pts[i])))
  const centre=between(hi(.5),lo(.5),.5)
  const socket=(u:number,v:number):V=>{
   const p=between(lo(u),hi(u),v)
   p[2]-=.00059+.00141*sin(pi*u)*sin(pi*v)
   return p
  }
  const brow=(u:number,v:number):V=>{
   const x=side*(.0128+.042*u),y=.126+.0041*sin(u*2.985)-.0013*u+(v-.5)*(id%2?.007:.005)*(.218+.82*sin(u*2.71+.42))
   return [x,y,project(x,y)-.00076]
  }
  return {side,centre,socket,brow,hi}
 })
 return {corners,eyes}
}
const cache=new WeakMap<Faces,Map<number,ReturnType<typeof build>>>()
const dye=[0x26181e,0x18131b,0x4b241e,0x211d21,0x0f101b,0x443339,0x372127,0x685d58]
type CarArtist={
 style:(id:number,passenger:boolean)=>{skin:number;hair:number;form:number},
 draw:(b:Batch,id:number,passenger:boolean,nod?:number)=>void
}
// The asset cooker can bake the higher-detail native cast without
// pulling the source atlas or geometry optimiser into the simulator.
let stylist:CarArtist|undefined
export const dressTraffic=(value:CarArtist)=>{stylist=value}
export function driverStyle(id:number,lite=false){
 if(stylist)return stylist.style(id,lite)
 const form=([0,3,1,2,0,1,3,1,2,3,1,2,0,0,3,1,2,1] as const)[id%18]
 const hair=dye[(id*5+Math.floor(id/8))%dye.length]
 const skin=[0xe7af94,0xb97452,0xb57e60,0xd49d81][form]
 return {form,hair,skin}
}

export function driverHead(b:Batch,data:Faces|undefined,id:number,lite=false,nod=0){
 if(stylist){stylist.draw(b,id,lite,nod);return}
 const {form,hair,skin}=driverStyle(id,lite),short=form%2===1
 if(data){
  let pool=cache.get(data)
  if(!pool)cache.set(data,pool=new Map())
  const key=form+(lite?4:0)
  let shape=pool.get(key)
  if(!shape)pool.set(key,shape=build(data,form,lite))
  const {corners,eyes}=shape
  for(let k=0;k<corners.length;k+=3)b.patch(corners[k],corners[k+1],corners[k+2],lite?G.rider:G.face)
  for(const {side,centre,socket,brow,hi} of eyes){
   if(lite){
    b.oval(...centre,.015,.005,.004,0x39231f,G.cushion,6,3)
    b.tube(brow(.084,.5),brow(.918,.5),.0027,0x311e1c,G.cushion,4,.002)
    continue
   }
   sculpt(b,socket,12,4,(u,v)=>{
    const p=socket(u,v),d=Math.hypot(p[0]-centre[0]+side*.0012,p[1]-centre[1]-.0008)
    return d<.0061?d<.00327?0x160f14:0x553528:0xb8a49b
   },G.groom,side>0)
   pipe(b,t=>add(hi(t),[0,.00017,-.00071]),9,.00073,0x241621,G.groom,4)
   sculpt(b,brow,7,1,tone(hair,.816),G.groom,side>0)
  }
 }else{
  b.oval(0,.113,.001,.081,.108,.099,skin,G.groom,12,9)
  for(const k of [-1,1])b.oval(.032*k,.113,-.091,.014,.006,.002,0x201621,G.groom,6,4)
 }

 const hue=tone(hair,1.414),curl=id%5===3
 const scalp=(u:number,v:number):V=>{
  const a=TAU*u,front=cos(a),side=sin(a)
  const end=2.389-1.173*smooth(-.52,.973,front)+.061*sin(4*a)
  const t=v*end,w=short?.089:.096
  const bump=1+(curl?.059:.015)*sin(7*a+t*6)*sin(t*6)
  return [bump*w*side*sin(t),.121+bump*(short?.117:.122)*cos(t),.011-bump*.12*front*sin(t)]
 }
 if(lite){
  sculpt(b,scalp,13,6,hair,G.cushion)
  sculpt(b,(u,v)=>between(scalp(u,1),[0,.108,.003],v),13,1,hair,G.cushion)
  if(!short)b.oval(0,.071,.077,.096,.126,.059,hair,G.cushion,8,5)
  if(id%5===4){
   for(const k of [-1,1])b.oval(.034*k,.113,-.106,.033,.018,.008,0x26343a,G.glass,6,3)
  }
  return
 }
 sculpt(b,(u,v)=>between(scalp(u,1),[0,.111,.005],v),24,1,hair,G.groom)
 sculpt(b,scalp,24,10,(u,v)=>tone(hair,1.026+.129*sin(u*47+v*4)),G.groom)
 const part=id%3===2?-1:1
 // Swept front edge, tapering into each temple.
 for(let j=-4;j<=4;j++){
  const f=j/8
  const curve=bezier([.044*f,.218,-.026],[.104*f,.215,-.082],
   [.138*f-.018*part,.173,-.108+.062*f*f],[.139*f+.013*part,.151+.014*sin(j*1.12+id),-.092+.071*f*f])
  pipe(b,curve,7,t=>.011*(.157+.843*sin(t*2.99+.15)),tone(hair,1+.139*sin(j*2.1)),G.groom,5)
 }
 for(const side of [-1,1]){
  const left=side===part
  const top=add(scalp(-part*.047,.334),[.009*part,.001,-.002])
  const y=!short?.092:curl?.138:.135
  for(let k=0;k<6;k++){
   const dest:V=[side*(.068+.003*k),y+.005*k,.011*k-.062]
   const section=bezier(top,[.041*side,.211+.005*k,-.112+.007*k],[.084*side,.153+.009*k,-.086+.009*k],dest)
   pipe(b,section,8,t=>(left?.014:.011)*(.051+.921*sin(t*2.486+.628)),k%3===2?hue:hair,G.groom,5,true)
  }
  b.tube([side*.069,.154,-.044],[side*.079,.095,-.033],.012,hair,G.groom,6,.005)
  if(!short){
   b.oval(side*.064,.077,.051,.041,.124,.059,hair,G.groom,8,6)
   b.oval(side*.079,.094,-.007,.0045,.008,.0045,0xffbc6c,G.pins,5,4)
  }
  if(id%5===2||id===6){
   b.oval(.035*side,.112,-.107,.034,.02,.008,0x282938,G.lens,9,5)
   b.tube([.063*side,.118,-.103],[.086*side,.132,.012],.0028,0x38343a,G.pins,4)
   b.box(0,.119,-.109,.018,.003,.003,0x807069,G.pins)
  }
 }
 if(!short)b.oval(0,.067,.097,.084,.124,.047,hair,G.groom,10,5)
}
