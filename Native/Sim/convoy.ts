import {Quaternion,Euler} from 'three'
import {clamp,dist2} from '../../src/math'
import {avatarPaint} from '../../src/sg/island'
import {atQuay,southBlock} from '../../src/sg/baySpace'
import {floorY,showroom,deckCars} from '../../src/spiral'
import {boundaries} from '../../src/training'
import {Strait} from '../../src/sg/life/strait'
import {guestAt} from '../../src/sg/inbetween'
import type {TrafficPose} from '../../src/sg/traffic'
import {parkedPitch} from '../../src/sg/impulse'
import {type CabinDamage,frontHinge,seatChart} from '../../src/sg/trafficSeats'
import {dimensions} from '../../src/sg/vehicleSize'
import type {SharedMotor} from './companions'
import {vehicleIndex} from './motor'
import {fixed,type Driver} from './driver'

export const STRIDE=24
// Eleven existing finish bits + thirteen livery identity bits. The full
// uint24 range is represented exactly in one IEEE-754 float.
export const registration=(finish:number,id:number)=>(finish&2047)|((id&8191)<<11)
const capacity=280
const exhibits=[...showroom.map(c=>({...c,y:c.y+.253})),...deckCars.map(c=>({...c,y:c.y+.219})),...boundaries.map(c=>({...c,y:floorY(2)+.029}))]
 .map(c=>({...atQuay(c),model:c.model}))
const displayPaint=[1,9,4,11,10,2,3,4,11,2,8,4,10,2,9,8,3,1]
const displayTrim=[1162,1446,1917,1384,1583,0]
const livery=(id:number,c:number)=>id===-1?0x009ba4:id===-2?0xb5c0c8:id===-3?0xd6dfdd:c
type Sample=ReturnType<Driver['step']>
/** Stable keys survive LOD switches. Each pose is relative to the hero,
 * retaining sub-centimetre precision at both ends of the island. */
export class FleetFrame{
 readonly raw=new Float32Array(capacity*STRIDE+160*7)
 readonly quat=new Quaternion()
 readonly euler=new Euler(0,0,0,'YXZ')
 readonly origin=new Float64Array(3)
 count=0
 parked=0
 joints=0
 // Sparse vehicle-indexed stream. The 24 float pose keeps all four dent
 // channels and seat masks, even on a change of driver or parking.
 readonly windows:number[]=[]
 private marks(row:number,damage?:CabinDamage){
  if(row>=this.count||!damage||!damage.glass&&!damage.wounded&&!damage.left&&!damage.right)return
  const chips=damage.chips??(damage.glass?[damage.glass]:[])
  this.windows.push(row)
  for(let j=0;j<4;j++){
   const g=chips[j]
   this.windows.push(g?.side??0,g?.along??0,g?.height??0)
  }
  const model=this.raw[row*STRIDE+1],axis=frontHinge(dimensions(model))
  this.windows.push(axis.x,axis.z,seatChart[model]?.[0].y??0,
   damage.slump??0,damage.left??0,damage.right??0)
 }
 private vehicle(key:number,id:number,x:number,y:number,z:number,q:Quaternion,color:number,finish:number,
   brake:number,lights:number,indicator:number,siren:boolean,wheel:number,steer:number,speed:number,shape:number,dents?:number[],tag=key){
  if(this.count>=capacity)return
  const f=this.raw,n=this.count++*STRIDE
  f[n]=key;f[n+1]=id
  f[n+2]=-z*100-this.origin[0];f[n+3]=x*100-this.origin[1];f[n+4]=y*100-this.origin[2]
  f[n+5]=q.z;f[n+6]=-q.x;f[n+7]=-q.y;f[n+8]=q.w
  f[n+9]=color;f[n+10]=registration(finish,tag);f[n+11]=brake;f[n+12]=lights;f[n+13]=indicator;f[n+14]=Number(siren)
  f[n+15]=wheel;f[n+16]=steer;f[n+17]=speed;f[n+18]=shape;f[n+19]=0
  for(let j=0;j<4;j++)f[n+20+j]=dents?.[j]??0
 }
 private road(c:TrafficPose,key:number){
  const q=this.quat.setFromEuler(this.euler.set(c.pitch,-c.yaw,c.roll,'YXZ'))
  const before=this.count
  this.vehicle(key,c.model,c.x,c.y,c.z,q,c.color,0,c.brake,c.lights,c.indicate,c.siren,c.wheel,c.steering,c.speed,c.model<0||c.model===9?1:0)
  if(this.count>before&&c.damage&&c.model>=0&&c.model!==9){
   this.marks(before,c.damage)
   const at=before*STRIDE
   this.raw[at+20]=c.damage.empty&65535
   this.raw[at+21]=c.damage.empty>>>16
   const wounded=c.damage.wounded&~c.damage.empty
   this.raw[at+22]=wounded&65535
   this.raw[at+23]=wounded>>>16
  }
 }
 pack(g:Driver,a:Sample,studio?:{color:number,trim:number},crew:SharedMotor[]=[]){
  const {i}=g,{sky}=i,{view:p,motor}=a
  this.count=0;this.joints=0;this.parked=0;this.windows.length=0
  this.origin.set(a.place.subarray(0,3))
  const fraction=clamp(g.remainder/fixed)
  const day=sky.sun.alt>=9&&sky.rain<=.2
  if(motor){
   const id=motor.bp.id
   const {position:m,quaternion:q}=motor.root
   const lights=studio?.872:day&&p.y>i.atlas.height.y(p.x,p.z)-1.6?.093:1
   this.vehicle(0,id,m.x,m.y,m.z,q,studio?avatarPaint(studio.color):g.tour?.truckPaint??livery(id,i.paintCode),studio?studio.trim:p.finish,p.stopping,lights,0,p.siren,p.wheel,p.steering,p.speed,2,p.dents,i.currentPlate)
   if(!studio&&id>=0)this.marks(0,i.currentDamage)
   this.raw[19]=(Math.max(-1,p.gear)+1)*8192+Math.round(clamp(p.rpm)*8191)
  }
  if(!studio){
  for(const c of crew){
   const {motor:r,state:s}=c
   const {position:v,quaternion:q}=r.root,id=r.bp.id
   this.vehicle(8223000+s.id,id,v.x,v.y,v.z,q,livery(id,s.tone??avatarPaint(s.color)),s.finish??0,s.stop??0,
    day?.105:1,0,false,c.wheel,s.steer??0,s.speed,c.at+3,s.dents)
  }
  if(southBlock(p.x,p.z))for(const [j,u] of exhibits.entries()){
   if(dist2(p,u)>189**2)continue
   const q=this.quat.setFromEuler(this.euler.set(0,-u.yaw,0,'YXZ')),db=g.save.profile
   const paint=j<8?db.colors[u.model]:displayPaint[j-8]??1
   const trim=j<8?db.finishes[u.model]:displayTrim[j-8]||0
   this.vehicle(8315000+j,u.model,u.x,u.y,u.z,q,avatarPaint(paint),trim,0,j<14?.661:.042,0,false,0,0,0,1)
  }
  for(const u of i.parked){
   if(dist2(p,u)>244**2)continue
   const model=vehicleIndex(u.mode,u.model)
   const pos=i.sampleParked(u,fraction)
   const pitch=model<0?0:parkedPitch(i.pavement,pos)
   const q=this.quat.setFromEuler(this.euler.set(pitch,-pos.yaw,0,'YXZ'))
   const row=this.count
   this.vehicle(-u.id,model,pos.x,pos.y,pos.z,q,livery(model,u.paintCode??avatarPaint(u.color)),u.finish??0,0,
     u.runningLights??0,0,false,pos.wheel,0,pos.speed,1,u.dents,u.plate??-u.id)
   this.marks(row,u.damage)
   ++this.parked
  }
  for(const c of g.shifts.run?.cars??g.career.patrol.cars)this.road(guestAt(c,i.clock,fraction),8000000+c.id)
  const regatta=g.shifts.run
  if(regatta instanceof Strait)for(const rival of regatta.rivals)if(dist2(p,rival.body)<927**2)this.road(guestAt(rival.body,i.clock,fraction),8120000+rival.id)
  const radius=[150,210,310,400][i.quality]
  for(const c of i.traffic.cars){
   if(dist2(p,c)>radius*radius)continue
   c.lights=day&&c.y>i.atlas.height.y(c.x,c.z)-2.47?.062:1
   this.road(c.samplePose(fraction),c.id)
  }
  }
  let used=this.count*STRIDE
  if(motor){
   const bones=motor.bones()
   this.joints=bones.length/7
   this.raw.set(bones,used)
   used+=bones.length
  }
  return this.raw.subarray(0,used)
 }
}


// Development-only exterior and seat-level shots of the nearest moving
// vehicle. Read the exact output transformation, never an earlier sim tick.
export function cabinProbe(a:Sample,fleet:FleetFrame,preset:number){
 if(preset<0||preset>15)return
 const {count,raw:q,origin}=fleet
 const type=preset<10?8:0
 let best=Infinity,k=-1
 for(let i=0;i<count*STRIDE;i+=STRIDE){
  const id=q[i+1]
  if(q[i+18]!==0 || id<0 || (type===8?id!==8:id===8))continue
  const d=q[i+2]**2+q[i+3]**2+q[i+4]**2
  if(d<best){k=i;best=d}
 }
 if(k<0)return
 const yaw=2*Math.atan2(q[k+7],q[k+8])
 const [fore,side,eye,x,y,z,fov]=[
  [6.738,2.33,1.53,4.857,.682,1.4,45],
  [2.324,-3.379,3.636,.376,-.67,3.548,53],
  [1.582,0,3.617,-1.566,0,3.567,79],
  [2.876,0,1.537,.643,-.706,1.359,68],
  [5.429,0,3.551,3.315,-.956,3.579,50],
  [6.97,-.581,3.781,4.598,.81,3.524,34],
  [7.03,3.5,2.089,3.31,0,2.093,56],
  [-1.124,0,3.62,-3.879,.67,3.547,47],
  [4.358,-.077,1.639,.5,-.4,1.41,78],
  [-1.953,-2.887,1.638,-3.089,-.83,1.222,45],
  [1.88,1.518,1.15,.05,.33,1.005,41],
  [.672,1.679,1.074,.01,.467,1.009,41],
  [2.936,.041,1.324,0,0,1.,44],
  [2.018,-1.317,1.172,.021,.44,1.013,39],
  [4.675,2.441,.493,0,0,.594,45],
  [-3.929,2.617,.576,0,0,.7,54]
 ][preset]
 const c=Math.cos(yaw),s=Math.sin(yaw)
 a.lens.set([origin[0]+q[k+2]+(c*fore-s*side)*100,origin[1]+q[k+3]+(c*side+s*fore)*100,
  origin[2]+q[k+4]+eye*100,yaw+Math.atan2(y-side,x-fore),Math.atan2(z-eye,Math.hypot(x-fore,y-side)),0,fov])
 a.hide=true
}


// Development probes for registration legibility on the physical mounts.
// Mirrors the actual rig root and catches reversed rear UVs and clipped
// front aprons. No custom view is exposed by the retail client.
export function bodyProbe(a:Sample,fleet:FleetFrame,step:number){
 const {count,raw:q,origin}=fleet
 if(!count||q[0]!==0)return
 const id=q[1],sidecar=id===10,bike=sidecar||id===9
 const [front,body,back,low,hub,wing,height]=[
  [2.423,.26,2.396,.448,1.358,.986,.365],
  [2.485,.469,2.485,.559,1.362,.967,.381],
  [2.17,.352,2.17,.462,1.188,.862,.322],
  [2.492,.194,2.428,.397,1.371,1.003,.365],
  [2.434,.344,2.434,.415,1.383,.913,.333],
  [2.457,.35,2.457,.429,1.386,.916,.331],
  [2.457,.35,2.457,.429,1.386,.916,.331],
  [2.894,.54,2.894,.579,1.707,.97,.361],
  [6.001,.552,6.001,.552,3.272,1.316,.537],
  [1,.643,.942,.819,.723,.142,.33],
  [1,.783,.962,.411,.702,.614,.329]
 ][id]??[2.6,.56,2.6,.56,1.51,.937,.321]
 const w=sidecar?.431:0
 const [fore,side,eye,x,y,z,fov]=[
  [front+1.579,-.303,body+.263,front,0,body+.059,39],
  [-back-(bike?.581:1.461),.148+w,low+.133,-back,w,low+.018,37],
  [-hub-.382,wing+1.288,height+.13,-hub,wing,height+.044,44],
  [-back-1.736,-2.266,low+.298,-back+.63,w,low+.266,59]
 ][Math.max(0,Math.min(3,Math.floor((step-72)/48)))]
 const yaw=2*Math.atan2(q[7],q[8])
 const c=Math.cos(yaw),s=Math.sin(yaw)
 a.lens.set([origin[0]+q[2]+(c*fore-s*side)*100,origin[1]+q[3]+(c*side+s*fore)*100,
  origin[2]+q[4]+eye*100,yaw+Math.atan2(y-side,x-fore),Math.atan2(z-eye,Math.hypot(x-fore,y-side)),0,fov])
 a.hide=true
}
