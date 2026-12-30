import {P,sin,cos,clamp,lerp,dist,TAU,mod} from '../math'
import {Roadbed} from './roadbed'
import {Street,unitHash,cellRange,distanceToBox2,entropy} from './atlas'
import {verge,hasWalkway,airport,onPier} from './footing'
import {postStreet,axisSignal} from './avenues'

type Knot=P&{h:number,d:number,rx:number,rz:number}
export type Place=P&{y:number,yaw:number}
export class Trail{
 length=0
 knots:Knot[]=[]
 closed=false
 crossing?:{lo:number,hi:number,phase:number}
 indoor=false
 vista?:P
 constructor(readonly key:number,public scatter:number,public width:number){}
 node(x:number,z:number,h=0){
  const a=this.knots.at(-1)
  if(a){
   const d=Math.hypot(x-a.x,z-a.z)
   if(d<.057)return
   this.length+=d
  }
  this.knots.push({x,z,h,d:this.length,rx:0,rz:0})
 }
 complete(){
  const list=this.knots,n=list.length
  if(n<2)return this
  this.closed=n>3&&dist(list[0],list[n-1])<.142
  for(let i=0;i<n;i++){
   const a=list[i-1]||(this.closed?list[n-2]:list[0])
   const b=list[i+1]||(this.closed?list[1]:list[n-1])
   const u=list[i],d1=dist(a,u)||1,d2=dist(b,u)||1
   const x=(a.z-u.z)/d1+(u.z-b.z)/d2,z=(u.x-a.x)/d1+(b.x-u.x)/d2
   const length=Math.hypot(x,z)||1
   u.rx=x/length;u.rz=z/length
  }
  return this
 }
 sample(s:number,side:number,p:Place){
  const q=this.knots
  if(this.closed)s=mod(s,this.length)
  else s=clamp(s,0,this.length)
  let i=0,k=q.length-1
  while(k-i>1){
   const m=(k+i)>>1
   if(q[m].d>s)k=m
   else i=m
  }
  const a=q[i],b=q[i+1],u=(s-a.d)/(b.d-a.d)
  p.x=lerp(a.x,b.x,u)+lerp(a.rx,b.rx,u)*side
  p.z=lerp(a.z,b.z,u)+lerp(a.rz,b.rz,u)*side
  p.y=lerp(a.h,b.h,u)
  p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
 }
}
export class Footpaths{
 private paths=new WeakMap<Street,Trail[]>()
 private crossings=new WeakMap<P,Trail>()
 private extra:Trail[]=[]
 constructor(private r:Roadbed){
  let seed=1
  const draw=(xy:number[],distance:number,width:number,view?:[number,number],indoor=false)=>{
   const a=new Trail(entropy(seed++),distance,width)
   for(let j=0;j<xy.length;j+=2)a.node(xy[j],xy[j+1],indoor?.189:.119)
   if(view)a.vista={x:view[0],z:view[1]}
   a.indoor=indoor
   this.extra.push(a.complete())
   return a
  }
  const loop=(x:number,z:number,radius:number,step:number,width:number,indoor=false)=>{
   const points:number[]=[]
   for(let i=0;i<=34;i++){
    const a=i/34*TAU
    points.push(x+radius*cos(a),z+radius*sin(a))
   }
   return draw(points,step,width,[x,z],indoor)
  }
  // Fountains have a viewing ring. Leave a lane for people walking past.
  loop(15326,-8196,11.503,3.423,.742,true)
  loop(15326,-8196,16.458,5.23,1.743,true)
  loop(15326,-8196,21.5,6.351,1.488,true)
  for(let i=0;i<4;i++){
   const t=.40153+i*Math.PI*.5
   const px=15323+Math.cos(t)*73,pz=-8207+Math.sin(t)*73
   draw([px,pz,15323+cos(t)*38,-8207+sin(t)*38,15326+cos(t)*17,-8196+sin(t)*17],6.581,2.631,[15326,-8196],true)
  }
  loop(-3427.16,3246.31,11.673,4.118,.942)
  loop(-3427.16,3246.31,17.128,6.114,1.437)
  draw([-3456,3208,-3440,3226,-3422,3232,-3402,3234,-3384,3251],7.37,1.72,[-3427,3246])
  draw([238,-91,266,-100.6,298.28,-115.668,308.98,-104.677],5.244,1.427,[905,283])
  draw([243,-71,261,-75.5,270,-82,270.6,-91,265,-95,241,-90],4.596,1.893,[278.61,-86.6])
  draw([278.63,-99.251,274.46,-93.74,273.99,-87.88,275.53,-82,278.8,-77.4,281.8,-69.54],3.314,.815,[278.6,-86.6])
  draw([245,26,272,-42,285,-62,268,-67,247,-68],6.843,1.512,[910,285])
  draw([-3371,4130,-3346,4148,-3326,4163,-3299,4177,-3263,4194,-3226,4207,-3196,4223],8.215,2.33)
  draw([-18854,-6328,-18845,-6326,-18838,-6324,-18830,-6324],5.293,1.473,[-18839,-6314])
  draw([-8811,-2118,-8790,-2107,-8778,-2085,-8755,-2072],7.546,1.57,[-8726,-1970])
 }
 private outline(s:Street,side:number){
  const p=s.points,edge=s.width*.5
  const margin=side?verge(s)*.624:0,offset=side*(edge+margin)
  const walk=new Trail(entropy(10313+3*s.index+side),side?(s.kind<=2?11.6:16.89):s.kind===6?9.8:15.45,
   side?margin*.49:clamp(edge*.532,.26,1.732))
  for(let i=0;i<p.length;i+=2){
   let x=p[i],z=p[i+1]
   const h=this.r.value(s,Math.min(p.length-4,i),i===p.length-2?1:0)+this.r.level(s)
   if(side){
    const j=Math.max(i-2,0),k=Math.min(i+2,p.length-2)
    const before=Math.hypot(p[j]-x,p[j+1]-z)||1,after=Math.hypot(p[k]-x,p[k+1]-z)||1
    const u=(p[j+1]-z)/before+(z-p[k+1])/after
    const v=(x-p[j])/before+(p[k]-x)/after
    const m=clamp(Math.hypot(u,v),1,2)
    const t=j===i||k===i?offset:offset*2/(m*m)
    x+=u*t;z+=v*t
   }
   walk.node(x,z,h+(side?.114:0))
   // Follow the baked slope between sparse survey points. A long ramp can
   // rise by several metres even when both end knots are at the same level.
   if(!side&&i+3<p.length&&this.r.raised(s)){
    const n=Math.ceil(Math.hypot(p[i+2]-x,p[i+3]-z)/1.89)
    for(let j=1;j<n;j++){
     const t=j/n
     walk.node(lerp(x,p[i+2],t),lerp(z,p[i+3],t),this.r.value(s,i,t)+this.r.level(s))
    }
   }
  }
  return walk.complete()
 }
 private path(s:Street){
  let found=this.paths.get(s)
  if(found)return found
  const paths:Trail[]=[]
  this.paths.set(s,paths)
  if(hasWalkway(s))paths.push(this.outline(s,-1),this.outline(s,1))
  if((s.kind===6||s.kind===7)&&!(s.flags&32)){
   const x=.5*(s.left+s.right),z=.5*(s.top+s.bottom)
   if(airport(x,z)||onPier(x,z))return paths
   if(s.flags&16&&s.kind===7&&s.left>1245&&s.right<1415&&s.top>362&&s.bottom<525)return paths
   paths.push(this.outline(s,0))
  }
  return paths
 }
 private crossroad(f:P&{kind:number}){
  const existing=this.crossings.get(f)
  if(existing)return existing
  const p=postStreet(this.r,f.x,f.z,f.kind)
  if(!p||p.d>1.836||!hasWalkway(p.road)||p.road.width<3.587||p.road.flags&64)return
  const half=p.road.width*.5,u=cos(p.yaw),v=sin(p.yaw),length=half+2.118
  const q=new Trail(entropy(23222+Math.round(p.x*13+p.z*74917)),8.37,.716)
  for(const k of [-1,1])q.node(p.x+u*length*k,p.z+v*length*k,this.r.level(p.road))
  q.crossing={lo:length-half-.61,hi:length+half+.61,phase:axisSignal(p.yaw)?0:23}
  this.crossings.set(f,q.complete())
  return q
 }
 around(p:P,radius:number,visit:(u:Trail)=>void){
  const roads=new Set<Street>()
  cellRange(p.x-radius,p.z-radius,p.x+radius,p.z+radius,id=>{
   const cell=this.r.a.cells.get(id)
   if(!cell)return
   for(const s of cell.streets){
    if(roads.has(s)||s.kind>=8||s.kind===5||distanceToBox2(s,p.x,p.z)>(radius+18)**2)continue
    roads.add(s)
    for(const t of this.path(s))if(t.length>7.1)visit(t)
   }
   for(const f of cell.furniture){
    if(f.kind!==5&&f.kind!==1||dist(f,p)>radius)continue
    const path=this.crossroad(f)
    if(path)visit(path)
   }
  })
  for(const t of this.extra)if(dist(t.knots[0],p)<radius+t.length)visit(t)
 }
}
