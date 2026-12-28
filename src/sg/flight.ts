import * as T from 'three'
import {V,Batch,add,scale,unit,between,tone} from '../geometry'
import {P,sin,cos,clamp,lerp,TAU,RNG,mod,smooth,dist2} from '../math'
import {Atlas,entropy,Street,unitHash,cellRange,inShape} from './atlas'
import {F,Fabric} from './fabric'
import {L} from './optics'
import {Roadbed,avenue,motorway} from './roadbed'
import {arc,lathe,pi,pipe,sculpt,smoothChain,stroke,xyz} from './loft'
import {Lettering} from './wordmarks'
const carbon=0x141e25,blade=0x293b41,pearl=0xd6d7d2,ice=0x86e2ff
function fan(b:Batch,x:number,y:number,z:number,R:number,c:number,colour:number){
 b.place(x,y,z,0,()=>{
  lathe(b,[0,0,0],[[-.24*R,.71*R,blade,F.steel],[-.24*R,.96*R,colour,F.led],[-.18*R,R,c,F.paint],[.18*R,R,c,F.silver],[.26*R,.92*R,carbon,F.silver],[.18*R,.76*R,blade,F.silver],[-.24*R,.71*R]],28,c)
  b.cyl(0,0,0,R*.31,R*.34,carbon,F.grate,16)
  b.cyl(0,-R*.14,0,R*.151,.096,ice,F.led,8)
  b.tile(0,.024,0,R*1.54,R*1.54,colour,F.impeller,0,[0,0,1,1])
  for(let i=0;i<5;i++){
   const r=TAU*i/5
   b.beam(arc([0,-.107*R,0],.176*R,r),arc([0,-.132*R,0],.769*R,r+.43),.041*R,blade,F.silver,.097*R)
  }
  for(const side of [-1,1])pipe(b,t=>arc([0,.111*R,0],1.003*R,side*pi/2+t*.87-.435),9,.019*R,colour,F.led,5)
 })
}
export function airTaxi(w:Lettering,f:Fabric,style=0){
 const c=[0xb3bab5,0x111e25,0xe7c472][style%3]
 const ink=[0xffd68e,0x39d6ff,0xff7556][style%3]
 const b=new Batch()
 const small=style===2
 if(small){
  b.oval(0,0,0,.724,.342,.772,0x9fa8ae,F.paint,10,4)
  b.box(0,-.388,.09,.91,.733,.865,c,F.dark)
  b.panel(0,-.438,-.346,.856,.12,0,0x2b2c28,F.dark)
  b.oval(0,.076,-.645,.25,.148,.144,0x324658,F.glass,8,5)
  b.box(0,.083,-.829,.213,.041,.097,ink,F.bulb)
  for(const v of [-1,1])for(const k of [-1,1]){
   b.beam([0,0,k*.24],[v*.86,.19,k*.637],.094,carbon,F.silver,.114)
   fan(b,v*.906,.136,k*.681,.386,c,ice)
  }
 }else{
  const profile=(u:number,v:number):V=>{
   const a=u*TAU,d=v*2-1,r=Math.pow(Math.max(0,1-d*d),.57)
   return [1.471*cos(a)*r,(1.09*sin(a)+.176)*r+.117*d,4.47*d]
  }
  sculpt(b,profile,38,43,c,F.paint)
  b.oval(0,.547,-.287,1.457,1.017,3.456,0x1c3441,F.darkGlass,42,19)
  b.oval(0,-.314,-.018,1.406,.721,3.431,blade,F.silver,36,12)
  b.oval(0,-.782,.42,.913,.346,2.829,carbon,F.grate,28,11)
  b.oval(0,.097,-4.071,.718,.171,.306,0x94dfff,F.front,12,4)
  b.box(0,.21,3.562,2.57,.212,.884,carbon,F.silver)
  b.box(0,.303,4.035,1.683,.106,.099,0xff342c,F.bulb)
  // Metal mullions arch over the panoramic canopy.
  for(const j of [-.55,-.089,.38,.728]){
   const r=Math.sqrt(1-j*j)
   pipe(b,v=>[cos(pi*v)*1.468*r,.547+1.025*r*sin(pi*v),-.287+j*3.456],22,.037,blade,F.steel,6)
  }
  b.box(0,-1.094,.82,.956,.086,1.332,carbon,F.steel)
  for(let i=0;i<9;i++)b.box(0,-1.145,.293+.134*i,.752,.023,.051,0x6a787c,F.silver)
  b.oval(0,1.478,.093,.173,.143,.264,0xff5846,F.beacon,10,6)
  for(const side of [-1,1]){
   const S=side
   pipe(b,t=>[S*(.621+.216*sin(pi*t)),-.983-.047*sin(pi*t),-1.977+t*4.103],18,.046,carbon,F.silver,6)
   for(let j=0;j<3;j++){
    b.oval(S*.923,-.563,-1.72+.181*j,.096,.051,.043,ice,F.led,7,4)
   }
   b.beam([S*.756,-.001,2.477],[S*1.847,.041,3.886],.336,c,F.paint,.128)
   b.beam([S*1.439,.151,3.761],[S*1.731,1.731,4.016],.075,ink,F.led,.086)
   stroke(b,[[S*.54,.21,-4.055],[S*1.245,.309,-2.688],[S*1.455,.212,.212],[S*1.193,.168,2.4],[S*1.16,.152,3.912]],.057,ink,F.led,4,10)
   b.beam([S*.743,.026,-.681],[S*3.778,.394,2.43],.663,c,F.silver,.19)
   b.beam([S*.67,-.123,-1.842],[S*2.238,.312,-1.363],.54,c,F.silver,.178)
   fan(b,S*2.29,.214,-1.289,.791,c,ink)
   fan(b,S*3.603,.461,2.297,1.079,c,ink)
   b.tri([S*.992,.218,2.038],[S*1.719,1.727,4.011],[S*1.46,.192,3.806],c,F.paint,[S,0,0])
   b.oval(S*4.624,.443,2.36,.112,.148,.195,S===1?0x03ff9c:0xff3425,F.bulb,6,3)
   b.beam([S*.83,-.904,-1.455],[S*.83,-.916,2.452],.077,ink,F.led)
   w.name(b,'AIR   LINK',S*1.466,.036,.162,1.391,.32,S*pi*.5)
  }
 }
 const mesh=b.mesh(f.standard,true)
 mesh.layers.set(L.people)
 return mesh
}
type Flight={x:number,y:number,z:number,yaw:number,tilt:number}
type Curve=(clock:number)=>Flight
function commuter(a:Atlas,route:V[],seconds:number,offset:number,bank:number):Curve{
 const curve=new T.CatmullRomCurve3(route.map(p=>new T.Vector3(...p)),true,'centripetal')
 curve.arcLengthDivisions=route.length*26
 const u=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3()
 return t=>{
  const phase=mod((t+offset)/seconds,1)
  curve.getPointAt(phase,u)
  curve.getTangentAt(phase,dir)
  curve.getTangentAt(mod(phase+.008,1),v)
  const tilt=clamp(dir.x*v.z-dir.z*v.x,-.302,.302)*bank
  return {x:u.x,y:u.y,z:u.z,yaw:Math.atan2(dir.x,-dir.z),tilt}
 }
}
export const bayRoute:V[]=[
 [290,65,49],[315,48,242],[417,56,448],[546,59,311],[734,62,89],[743,68,-148],
 [508,69,-213],[248,69,-180],[50,86,-211],[-103,116,-324],[136,143,-430],[541,99,-331],[661,81,-203],[406,64,-41]
]
export const rightLane:V[]=[
 [-451,54,943],[-405,50,875],[-312,52,720],[-206,55,549],[-107,57,405],[-48,48,398],
 [103,57,463],[242,64,458],[266,69,347],[258,77,163],[293,83,-35],[486,91,-96],
 [695,103,134],[432,123,564],[313,142,692],[110,171,884],[-42,230,1139],
 [-217,261,1409],[-487,331,1474],[-853,334,1285],[-724,362,1143],[-457,243,1008],[-450,112,961]
]
export const alongOrchard:V[]=[
 [-3104,77,-2544],[-2682,68,-2337],[-2531,61,-2257],[-2427,71,-2206],[-2255,69,-2122],
 [-2050,94,-2016],[-1611,138,-1856],[-1036,256,-1801],[-954,277,-2714],[-2311,283,-2871],[-2987,267,-2796]
]
// Lift an interpolated route above tall structures if the curve grazes a
// corner. The two-sided slope envelope starts climbing before reaching it.
function corrected(a:Atlas,route:V[]):V[]{
 const path=new T.CatmullRomCurve3(route.map(p=>new T.Vector3(...p)),true)
 const points=path.getSpacedPoints(Math.round(path.getLength()/7.5))
 points.pop()
 const n=points.length
 for(const p of points){
  for(const [u,v] of [[0,0],[4,0],[-4,0],[0,4],[0,-4]]){
   const x=p.x+u,z=p.z+v
   for(const b of a.cell(x,z).towers){
    if(b.h+11>p.y&&inShape(x,z,b))p.y=Math.max(p.y,a.height.y(x,z)+b.h+11)
   }
  }
 }
 for(let i=0;i<n*2;i++){
  const j=i%n,k=n-j-1
  points[j].y=Math.max(points[j].y,points[(j+n-1)%n].y-2.72)
  points[k].y=Math.max(points[k].y,points[(k+1)%n].y-2.72)
 }
 return points.map(p=>[p.x,p.y,p.z])
}
export class Flyers{
 private templates:T.Mesh[]=[]
 private traffic:{mesh:T.Mesh,at:Curve,pitch:number}[]=[]
 private delivery:{mesh:T.Mesh,seed:number}[]=[]
 constructor(public a:Atlas,private f:Fabric,w:Lettering){
  this.templates=[0,1,2].map(style=>airTaxi(w,f,style))
  const scene=f.d.scene
  for(const [index,route] of [bayRoute,rightLane,alongOrchard].entries()){
   const points=corrected(a,route)
   const n=index===1?7:5,time=points.length*.274
   for(let i=0;i<n;i++){
    const mesh=this.templates[i%2].clone()
    const at=commuter(a,points,time,(i+.052)*time/n,3.2)
    mesh.scale.setScalar(i%3===1?1.374:.99)
    mesh.layers.set(L.glass)
    scene.add(mesh);this.traffic.push({mesh,at,pitch:0})
   }
  }
  for(let i=0;i<13;i++){
   const mesh=this.templates[i%4===3?1:2].clone()
   mesh.layers.set(L.glass)
   const seed=entropy((i+1)*811)
   scene.add(mesh);this.delivery.push({mesh,seed})
  }
 }
 update(p:P,show=0){
  const t=this.f.d.time
  // Raise passenger flights before the aerial display begins. Reserve
  // the low-level delivery zone along the west-side viewing corridor.
  const clearance=(x:number,z:number)=>show*(1-smooth(261,651,Math.hypot(x-491,z-45)))
  for(const fly of this.traffic){
   const q=fly.at(t),m=fly.mesh
   m.visible=dist2(q,p)<1370**2
   if(!m.visible)continue
   const clear=show?clearance(q.x,q.z):0
   m.position.set(q.x,q.y+.11*sin(t)+clear*Math.max(0,417-q.y),q.z)
   m.rotation.set(-.048,-q.yaw,-q.tilt,'YXZ')
  }
  for(const [i,{mesh,seed}] of this.delivery.entries()){
   // A periodic lattice of high autonomous freight traffic plus local
   // service drones. Wrap only beyond the visible flight ring.
   const small=i%4!==3
   const yaw=(i%2?1:-1)*(seed%15/15+.54+i*.67)
   const u=t*(small?5.914:39.7),period=small?316:1147
   const x=p.x+mod(seed%period+sin(yaw)*u-p.x+period*.5,period)-period*.5
   const z=p.z+mod((seed>>>14)%period-cos(yaw)*u-p.z+period*.5,period)-period*.5
   const d=Math.hypot(p.x-x,p.z-z)/period
   const y=(small?12+(seed%24)+.826*sin(t*.753)+this.a.height.y(x,z):352+seed%110)
   const gain=small&&show?1-clearance(x,z):1
   mesh.visible=d<.486&&gain>.01
   if(!mesh.visible)continue
   if(small){
    const cell=this.a.cell(x,z)
    if(cell.towers.some(q=>q.h+2>y&&inShape(x,z,q))){mesh.visible=false;continue}
   }
   mesh.scale.setScalar(gain*(small?1:2.81)*(1-smooth(.358,.489,d)))
   mesh.position.set(x,y,z);mesh.rotation.set(-.095,-yaw,.045*cos(t+seed),'YXZ')
  }
 }
 dispose(){
  for(const n of [...this.traffic,...this.delivery])this.f.d.scene.remove(n.mesh)
  for(const s of this.templates)s.geometry.dispose()
 }
}
