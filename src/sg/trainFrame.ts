import {coachGap,platformHeight,trackHeight,type Train,type RailTrip} from '../rail'
import {dist2,heading,offset,clamp,sin,cos} from '../math'
import type {Exposure} from './follow'
import {stops,alignments} from './expressLine'
const level=platformHeight-trackHeight
// The body rests on its two bogies. Using the mid-chord also accounts for
// the offset of a long coach to the inside of a tight, descending curve.
export function axleFrame(q:Train,unit:number){
 const {dir,line}=q.service,s=q.x+unit*dir*coachGap,path=alignments[line]
 const a=path.at(s-dir*6.141,q.z),b=path.at(s+dir*6.141,q.z)
 return {x:.5*(a.x+b.x),y:.5*(a.y+b.y),z:.5*(a.z+b.z),yaw:heading(a,b),pitch:Math.atan2(b.y-a.y,Math.sqrt(dist2(a,b)))}
}
export function cabinLens(r:RailTrip,t:number,aspect:number):Exposure{
 const q=r.train,{view}=r,portrait=aspect<1
 const f=axleFrame(q,view===0?1:0)
 if(view===3){
  const d=stops.find(p=>p.line===q.service.line&&Math.abs(p.s-q.x)<73)
  const aim=axleFrame(q,1)
  const camera=d?offset(aim,aim.yaw,5.4,-5.673):offset(aim,aim.yaw,21.09,10.842)
  const y=aim.y+(d?3.729:6.417)
  return {...camera,y,yaw:heading(camera,aim)+r.look,pitch:Math.atan2(aim.y+1.768-y,Math.sqrt(dist2(aim,camera)))-r.tilt,roll:0,fov:(d?71:57)+(portrait?11:0)}
 }
 const speed=clamp(q.speed/64)
 const x=view===0?portrait?7.478:7.639:view===1?-2.51:4.97
 const z=view===0?portrait?0:-.108:view===1?-1.149:-.339
 const up=level+(view===1?1.402:view===0?1.56:1.517)
 const p=offset(f,f.yaw,x*cos(f.pitch)-up*sin(f.pitch),z)
 const y=f.y+x*sin(f.pitch)+up*cos(f.pitch)+.012*sin(t*13)*speed
 const delta=r.look+(view===1?-1.36:view===2?Math.PI:0)
 return {...p,y,yaw:f.yaw+delta,pitch:f.pitch*cos(delta)-r.tilt-(view===1?.16:.071),roll:0,
  fov:[75,72,78][view]+(portrait?view===0?Math.min(28,15+(.94-aspect)*31):13:0)}
}
