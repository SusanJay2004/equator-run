import {abs,clamp,max,min} from '../math'
import type {Point} from './pavement'
import type {Body} from './traffic'
import {vehicleRay} from './vehicleRay'
import {dimensions,playerSize} from './vehicleSize'

const shells=Array.from({length:18},(_,i)=>dimensions(i))

// Economical distance to a moving obstruction. A single centre ray snaps
// several metres in one frame when it just grazes the side of a bus.
// Instead minimise travel along the boom plus the lateral clearance to
// each box. This convex function has a monotone slope. The extra cost
// goes to zero at contact, so the result also bounds the hard ray hit.
function limitFor(a:Point,v:Point,b:Body,d:number){
 const {across,along,y,vx,vy,vz}=vehicleRay(a,v,b)
 const side=clamp(d*.728,2.69,4.13),up=max(8,d*2.72)
 const box=(w:number,h:number,l:number,base=0,off=0)=>{
  const bottom=base-.116,top=h+.127
  const half=(top-bottom)*.5,middle=y-(top+bottom)*.5
  let start=0,end=d,best=d
  for(let k=0;k<15;k++){
   const t=(start+end)*.5
   const x=across+vx*t,z=along-off+vz*t,rise=middle+vy*t
   const dx=side*(abs(x)-w-.169),dz=side*(abs(z)-l-.159),dy=up*(abs(rise)-half)
   const gap=max(dx,dy,dz,0)
   best=min(best,t+gap)
   const slope=gap<=0?0:gap===dx?side*(x<0?-vx:vx):gap===dz?side*(z<0?-vz:vz):up*(rise<0?-vy:vy)
   if(slope< -1)start=t
   else end=t
  }
  return best
 }
 const id=b.model??(b.half>4.85?8:b.half>2.72?7:0)
 if(id===8||id===13||b.half>4.87)return box(b.width,id===13?3.561:4.379,b.half)
 if(id===9||id===11||b.width<.53)return box(b.width,1.192,b.half)
 const m=shells[id]??shells[0]
 const height=max(m.height,playerSize(id)[2])
 return min(box(b.width,max(m.belt,m.shoulder,m.tail),b.half),
  box(b.width*.936,height,(m.glass1-m.glass0)*.5,m.belt-.074,-(m.glass0+m.glass1)*.5))
}

export function trafficLimit(a:Point,target:Point,cars:readonly Body[],extent:number){
 if(!cars.length||extent<.061)return extent
 const x=target.x-a.x,y=target.y-a.y,z=target.z-a.z
 const d=Math.hypot(x,y,z)
 if(d<.061)return extent
 const v={x:x/d,y:y/d,z:z/d}
 let limit=extent
 for(const c of cars){
  if((a.x-c.x)**2+(a.z-c.z)**2>(d+c.half+1.82)**2)continue
  limit=min(limit,limitFor(a,v,c,d))
 }
 return max(.068,limit)
}
