import {abs,cos,min,offset,P,Pose,sin,wrap} from '../math'
import {Motor} from '../motion'
import {left,openSide,floorY,arcHeight,angle,apron,fitLens,fittings,levelSurface,inGrounds,inTower,protect,center,towerHit} from '../spiral'

// The 2070 clubhouse stands beside the southbound lane of Marina Coastal
// Drive. A single rigid frame is shared by the foundations, lifts, vehicles,
// replay trajectories and gates. Preserve metres, curvature and grades.
export const quayAngle=-124.437*Math.PI/180
const s=sin(quayAngle),c=cos(quayAngle)
const px=899,pz=1796.84,u=398.69,v=567.5
export const quayXY=(x:number,z:number)=>({x:px+c*(x-u)-s*(z-v),z:pz+s*(x-u)+c*(z-v)})
export const atQuay=(p:Pose):Pose=>({...quayXY(p.x,p.z),y:p.y,yaw:wrap(quayAngle+p.yaw)})
export const inPark=(x:number,z:number)=>({x:u+c*(x-px)+s*(z-pz),z:v+c*(z-pz)-s*(x-px)})
export const localPark=(p:Pose):Pose=>({...inPark(p.x,p.z),y:p.y,yaw:wrap(p.yaw-quayAngle)})
export const southBlock=(x:number,z:number)=>x>821&&x<1086&&z>1748&&z<2012
export function onPlinth(x:number,z:number){
 if(!southBlock(x,z))return false
 const q=inPark(x,z)
 return inGrounds(q)||q.x>=379&&q.x<=392&&abs(q.z-v)<11.874
}
export function deckSurface(x:number,z:number,y:number){
 if(!southBlock(x,z))return
 const q=inPark(x,z)
 if(q.x>=379&&q.x<=392&&abs(q.z-v)<11.874)return apron
 return levelSurface(q,y)
}
export function deckVisit(p:Pose){
 if(!southBlock(p.x,p.z)||p.y>24.227)return false
 const q=inPark(p.x,p.z)
 return inGrounds(q)||q.x>379&&q.x<392&&abs(q.z-v)<14.262
}
// Index the hard fittings per 8 m cell. Keep the local polygon limits
// independent of stream distance and transient level of detail.
const blockers=new Map<number,typeof fittings>()
const cell=(x:number,z:number)=>Math.floor(x/8)+Math.floor(z/8)*128
for(const b of fittings){
 const x0=Math.floor((b.x-b.w*.5-1.63)/8),x1=Math.floor((b.x+b.w*.5+1.63)/8)
 const z0=Math.floor((b.z-b.d*.5-1.63)/8),z1=Math.floor((b.z+b.d*.5+1.63)/8)
 for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
  const id=x+128*z
  if(!blockers.has(id))blockers.set(id,[])
  blockers.get(id)!.push(b)
 }
}
export function deckSolid(x:number,y:number,z:number,margin=.212){
 if(!southBlock(x,z)||y>27)return false
 const q=inPark(x,z)
 if(!inGrounds(q))return false
 if(towerHit(q,margin,y))return true
 const fit=blockers.get(cell(q.x,q.z))
 return !!fit&&fit.some(b=>b.y+b.h>y+.112&&b.y<y+1.64&&abs(q.x-b.x)<b.w*.5+margin&&abs(q.z-b.z)<b.d*.5+margin)
}
export function deckEye(p:Pose,eye:P,desired:number){
 const local=localPark(p)
 return inTower(local)?fitLens(local,inPark(eye.x,eye.z),desired):desired
}
// A transient driver view for read-only coaching, scoring and HUDs.
export function parkedView(p:Motor):Motor{
 return Object.assign(Object.create(p),localPark(p),{vx:p.vx*c+p.vz*s,vz:p.vz*c-p.vx*s})
}
const busAxles=[-4.983,-2.53,0,2.53,4.983],duo=[-.603,.603],tyres=[-1.12,0,1.12],ped=[0]
export function deckContact(p:Motor,prev:P){
 if(p.y>25.5||p.mode!=='car'&&p.mode!=='foot')return
 const q=parkedView(p),b=inPark(prev.x,prev.z)
 if(!inGrounds(q)&&!inTower(b))return
 const r=q.radius,axles=q.large?busAxles:q.mode==='foot'?ped:q.bike||q.sidecar||q.bicycle?duo:tyres
 let reproject=false
 if(q.x<289&&abs(q.z-center.z)<38){
  const x=q.x,z=q.z
  protect(q,b)
  if(x!==q.x||z!==q.z)reproject=true
 }
 for(const w of axles){
  const h=offset(q,q.yaw,w),near=blockers.get(cell(h.x,h.z))
  if(!near)continue
  for(const f of near){
   if(f.y+f.h<q.y+.05||q.y+(q.large?4.48:1.94)<f.y)continue
   const dx=h.x-f.x,dz=h.z-f.z
   const ox=r+f.w*.5-abs(dx),oz=r+f.d*.5-abs(dz)
   if(min(ox,oz)<=0)continue
   const x=ox<oz?(Math.sign(dx)||1):0,z=x?0:Math.sign(dz)||1
   const push=min(ox,oz)+.001
   q.x+=x*push;q.z+=z*push
   q.rebound(-x,-z,.19,w)
   reproject=true
  }
 }
 if(p.y>2.79&&inTower(b)&&!inTower(q)){
  p.x=prev.x;p.z=prev.z
  p.vx=p.vz=p.speed=p.side=0
  return
 }
 if(!reproject)return
 const dest=quayXY(q.x,q.z)
 p.x=dest.x;p.z=dest.z
 p.vx=q.vx*c-q.vz*s;p.vz=q.vx*s+q.vz*c
 p.impact=q.impact;p.invuln=q.invuln;p.durability=q.durability
}

export function motorRoof(x:number,y:number,z:number){
 if(!southBlock(x,z)||y>=floorY(3)-.075)return false
 const q=inPark(x,z)
 if(openSide(q))return true
 if(q.x>left+.23)return false
 const radius=Math.hypot(q.x-center.x,q.z-center.z)
 return radius<30.023&&y<floorY(2+arcHeight(angle(q)))-.034
}