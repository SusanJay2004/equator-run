import {abs,at,atan2,clamp,cos,dist,dist2,heading,lerp,max,min,mod,offset,P,Pose,sin,smooth,TAU,turn,wrap} from './math'
import {boundaries} from './training'
import type {Motor as Driver,Input} from './motion'

export const bayPark=at(300,567.5)
export const center=at(256,bayPark.z),inner=14.21,outer=29.83,orbit=22.02
export const left=282.45,right=370.86,north=506.5,south=628.5
export const street=400,apron=.188,storey=6.8,levels=4
export const busHeight=4.48
export const slab=.47
export const centreX=(left+right)*.5
export const halfGap=Math.sqrt(outer**2-(left-center.x)**2)
export const decks=[0,1,2,3]
export const floorY=(level:number)=>apron+level*storey
export const levelOf=(y:number)=>clamp(Math.round((y-apron)/storey),0,levels-1)
export const openSide=(p:P)=>p.x>left&&p.x<right&&p.z>north&&p.z<south
export const angle=(p:P)=>mod(atan2(center.z-p.z,p.x-center.x),TAU)
export const lane=(a:number,r=orbit)=>at(center.x+r*cos(a),center.z-r*sin(a))
export const tangent=(a:number,up=true)=>wrap(-a+(up?0:Math.PI))
export const spiralBlock=(p:P)=>p.x===bayPark.x&&p.z===bayPark.z
export const inGrounds=(p:P)=>abs(p.x-300)<79.956&&abs(p.z-bayPark.z)<80.195
export const inTower=(p:P)=>openSide(p)||abs(p.z-center.z)<outer&&dist2(p,center)<outer**2
export const onHelix=(p:P)=>p.x<left&&abs(p.x-center.x)<outer&&abs(p.z-center.z)<outer&&dist2(p,center)<outer*outer&&dist2(p,center)>inner**2
export const floorNames=['南岸食阁','私人车展','泊车学校','天台车聚']
export const localPose=(x:number,z:number,yaw:number,level=0):Pose=>({x,y:floorY(level),z,yaw})
export const entrance=localPose(385.5,bayPark.z,-Math.PI/2)
export const entranceFoot=localPose(378.914,558.832,-1.52)
export const booth=at(368.88,554.069)
export const porters=at(348.23,608.32)
export const lift=at(295.17,611.31)
export const liftDoor=(l:number)=>localPose(lift.x+6,lift.z,Math.PI*.5,l)
export const playerGate=(l:number)=>localPose(325.78,582.861,-Math.PI*.5,l)
export const carGate=(l:number)=>localPose(347.182,bayPark.z,-Math.PI*.5,l)

// The circular roadway is flat beside each floor. The rest is a constant
// incline with two tangent easements. The parameter is continuous for laps.
export const joinAngle=.552,ease=.227
export function arcHeight(a:number){
 const q=mod(a,TAU),s=q>Math.PI?TAU-q:q
 const k=max(0,s-joinAngle),blend=k<ease?k*k/(2*ease):k-.5*ease
 const t=blend/(TAU-joinAngle*2-ease)
 return q>Math.PI?1-t:t
}
export function rise(p:P,prior:number){
 const t=arcHeight(angle(p)),n=Math.round((prior-apron)/storey-t)
 return floorY(clamp(n+t,0,3))
}
export function levelSurface(p:P,y=0){
 if(!inGrounds(p))return
 if(openSide(p))return floorY(levelOf(y))
 if(onHelix(p))return rise(p,y)
 return apron
}
export function helixPose(a:number,turns:number,up=true,r=orbit):Pose{
 const v=lane(a,r)
 return {...v,y:floorY(turns+arcHeight(a)),yaw:tangent(a,up)}
}

export type Wall=P&{w:number;d:number;h:number;y:number;kind:'rail'|'column'|'lift'|'office'|'stall'|'planter'|'fan'|'room'|'block'}
export const fittings:Wall[]=[]
const box=(kind:Wall['kind'],x:number,z:number,w:number,d:number,h:number,y=apron)=>fittings.push({kind,x,z,w,d,h,y})
export const market=[
 {x:297.76,z:512.668,name:'老港沙爹',color:0xac271e},
 {x:309.13,z:512.668,name:'南岸冰室',color:0x297069},
 {x:320.51,z:512.668,name:'潮州鱼丸',color:0xcc5927},
 {x:331.92,z:512.668,name:'美玲果汁',color:0x265788}
]
export const marketRows=[521.773,528.325]
export const clubs=[295.41,313.42,332.37,350.47]
export const pillarsX=[288.052,309.842,340.723,363.731]
export const pillarsZ=[510.912,536.427,553.776,581.224,598.57,624.087]
export const curb=.328,wallHeight=1.28
export const gapX=325.7,northX=352.212,gapWidth=10.9,entranceWidth=11.768
export const entryX=(side:number)=>side<0?northX:gapX
const border=(value:number,a:number,b:number,x:boolean,y:number)=>{
 const u=(a+b)*.5,d=b-a
 if(d>0)box('rail',x?value:u,x?u:value,x?curb:d,x?d:curb,wallHeight,y)
}
for(const n of decks){
 const y=floorY(n)
 if(n===0){
  for(const z of [north,south]){
   const x=entryX(z-bayPark.z)
   border(z,left,x-gapWidth,false,y)
   border(z,x+gapWidth,right,false,y)
  }
  border(right,north,bayPark.z-entranceWidth,true,y)
  border(right,bayPark.z+entranceWidth,south,true,y)
 }else{
  for(const z of [north,south])border(z,left,right,false,y)
  border(right,north,south,true,y)
 }
 border(left,north,bayPark.z-halfGap,true,y)
 border(left,bayPark.z+halfGap,south,true,y)
}
for(const n of [0,3]){
 const z=bayPark.z+(n===0?1:-1)*12.497
 border(z,center.x+6.52,left+.056,false,floorY(n))
}
const shaft=floorY(3)+4.17
box('lift',lift.x,lift.z,7.67,8.029,shaft-apron)
for(const x of pillarsX)for(const z of pillarsZ){
 box('column',x,z,1.01,1.024,floorY(3)-apron)
}
box('office',booth.x,booth.z,5.672,6.481,3.329)
for(const {x,z}of market){
 box('stall',x,z,9.08,6.034,3.35)
 for(const z of marketRows)for(const s of [-1,1])box('planter',x+s*2.73,z,2.534,2.332,1.127)
}
box('room',348.23,615.781,17.96,8.42,3.712)
for(const z of [532.17,604.59])box('planter',379.273,z,3.879,35.439,1.19)
for(const x of [244.861,258.76,272.54]){
 for(const z of [512.69,622.31])box('planter',x,z,10.842,8.937,1.11)
}

// Static plinths keep pedestrian collision and the actual display in sync.
export const salonModels=[0,9,2,1,4,3,5,7]
export const showroom=salonModels.map((model,i)=>({
 ...localPose(clubs[i%4],i<4?543.859:591.183,(i<4?Math.PI:0)+(i%2?.233:-.233),1),
 model
}))
export const stage=at(326.254,514.407)
export const deckCars=[0,3,4,2,1,9].map((model,i)=>({
 ...localPose(296.288+(i%3)*24.242,i<3?545.147:589.467,(i<3?Math.PI:0)+.632,3),model
}))
for(const p of showroom)box('block',p.x,p.z,3.673,5.756,2.049,p.y)
for(const p of deckCars)box('block',p.x,p.z,4.402,5.421,1.884,p.y)
box('block',stage.x,stage.z,30.463,10.172,2.678,floorY(3))

// Each practice neighbour is a short chain of boxes along its wheelbase.
// Narrow gaps remain usable on foot and oblique bays do not gain solid corners.
for(const p of boundaries){
 const h=p.model===7||p.model===1?2.53:p.model===2?2.041:2.31
 for(const a of [-1,0,1]){
  const q=offset(p,p.yaw,(h-.957)*a)
  box('block',q.x,q.z,1.961,1.914,1.598,floorY(2))
 }
}
export type Volume=(x:number,z:number,w:number,d:number,h:number,lo?:number)=>void
export function spiralVolumes(add:Volume){
 for(const a of fittings)add(a.x,a.z,a.w,a.d,a.h+a.y,a.y<.5?undefined:a.y)
 for(let n=1;n<4;n++)add(centreX,bayPark.z,right-left,south-north,floorY(n)-.045,floorY(n)-slab)
 add(center.x,center.z,17.245,17.245,23.761)
}
export function towerHit(p:P,r:number,y:number){
 if(!inGrounds(p))return false
 const d=dist(p,center)
 if(y<floorY(3)+3&&d<inner+r)return true
 if(p.x<left&&abs(d-outer)<r+.137&&y<23)return true
 if(p.x<left&&d<outer&&y<rise(p,y)-1.554)return true
 return false
}
export function protect(v:Driver,from:P){
 const r=v.radius
 if(v.x>left+6||abs(v.z-center.z)>outer+6)return
 const was=dist2(from,center)<outer**2||openSide(from)
 for(const offsetZ of v.bus?[-4.983,-2.53,0,2.53,4.983]:v.sidecar?[-.25,.25]:v.bike?[-.603,.603]:v.mode==='car'?[-1.12,1.12]:[0]){
  const p=offset(v,v.yaw,offsetZ)
  if(p.x>=left)continue
  const d=dist(p,center)
  if(d<.0001||d>outer+r+1.23)continue
  const nx=(p.x-center.x)/d,nz=(p.z-center.z)/d
  const m=(was?clamp(d,inner+r+.137,outer-r-.137):max(d,outer+r+.137))-d
  if(!m)continue
  v.x+=nx*m;v.z+=nz*m
  v.rebound(-nx*Math.sign(m),-nz*Math.sign(m),.077,offsetZ)
 }
}

// Smoothly catch the one-way entry when approaching along the main aisle.
// The middle decks have two choices and always leave the turn to the driver.
function approach(v:Driver,k:Input){
 const deck=levelOf(v.y)
 if(deck!==0&&deck!==3||v.x<276.3||v.x>374||abs(v.z-center.z)>10.694||sin(v.yaw)>-.574)return
 const up=deck===0?1:-1,speed=abs(v.speed)
 const lane=center.z+up*6.416
 const target=at(max(278.161,v.x-6.821),lane-up*max(0,291.63-v.x)**2*.0524)
 const rate=v.bus?.82:1.88/(1+speed*.024)
 const maxSpeed=min(32.76,8.52+.469*max(v.x-288,0))
 const power=clamp((maxSpeed-speed)*.468+.145,-1,1)
 const desired=heading(v,target)
 const steer=clamp(wrap(desired-v.yaw)*3.939/rate,-1,1)
 return {...k,steer,gas:min(k.gas,power)}
}

// Feed-forward curvature plus radial and heading errors. Deliberate stick /
// handbrake / boost input immediately hands steering back to the driver.
export function bend(v:Driver,k:Input,allowed=true){
 if(!allowed||k.steer||k.brake||k.boost||k.gas<=.075||v.speed<-.1||v.mode!=='car'||v.air||!inGrounds(v))return k
 const entry=approach(v,k)
 if(entry)return entry
 const theta=angle(v)
 const d=dist(v,center),side=cos(v.yaw+theta)
 const a=v.y>floorY(3)-1.035&&v.z>center.z-3.5&&v.z<center.z+27
 const b=v.y<floorY(0)+1.035&&v.z<center.z+3.5&&v.z>center.z-27
 const exit=(a||b)&&v.x>center.x+10.46&&v.x<left+16.8&&sin(v.yaw)>.406
 if(!exit&&(v.x>left||d<inner||d>outer||abs(side)<.648))return k
 const up=side>0,sign=up?-1:1
 const speed=abs(v.speed)
 let desired=tangent(theta,up)+sign*(clamp((d-orbit)*.127,-.51,.51)+.092)
 let yawRate=sign*speed/orbit
 if(exit){
  const target=at(max(left+6.95,v.x+8),center.z)
  desired=heading(v,target)
  yawRate=0
 }
 const target=exit?13.782:v.bus?11.4:17.33
 const feed=clamp((target-speed)*.398+.201,-.631,1)
 const maxRate=v.bus?.81:1.88/(1+speed*.024)
 const steer=clamp((yawRate+wrap(desired-v.yaw)*4.186)/maxRate,-1,1)
 return {...k,steer,gas:min(k.gas,feed)}
}

export function camSlope(p:P,y:number,yaw:number,len=4){
 if(!onHelix(p))return 0
 const f=offset(p,yaw,len),b=offset(p,yaw,-len)
 return (rise(f,y)-rise(b,y))/(len*2)
}
export function fitLens(p:Pose,eye:P,desired:number){
 const inRing=onHelix(p)
 const ground=levelSurface(p,p.y)??apron
 const isOutside=inRing&&(!onHelix(eye)&&!openSide(eye))
 const lo=inRing?rise(eye,ground):ground
 const high=inRing||ground<floorY(3)-.1?lo+storey-slab-.491:lo+41
 return clamp(desired,lo+(isOutside?1.53:.461),high)
}
