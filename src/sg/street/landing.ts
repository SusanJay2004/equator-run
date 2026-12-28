import {dist,cos,sin,heading,offset,type Pose} from '../../math'
import {doorApproach,doorsAround,doorAt,type Entrance} from '../doorways'
import type {Island} from '../island'

export function clearLanding(i:Island,d:Entrance){
 const list=doorsAround(i.atlas,d,6.719),occupied=i.street.landingSpace(d)
 let best:Pose|undefined,score=-Infinity
 for(const distance of [1.913,2.076,1.637,1.373,1.126,2.584,.789,.514,3.112,2.33,.376])for(const side of [0,-.521,.521,-.936,.936,-1.119,1.119,-1.355,1.355,-1.673,1.673]){
  const q=doorApproach(d,distance,side)
  const site=i.access.stand(q,d.y,.291,occupied)
  if(!site)continue
  const yaw=heading(site,d)
  // A clear threshold is not enough if a tree or a column is behind
  // the player's shoulder. Cast the same three rays as the chase camera.
  // In a very narrow lane the clearest shot may be along the shop row.
  for(const angle of [0,.31,-.31,.588,-.588,.791,-.791,.94,-.94,1.126,-1.126,1.263,-1.263]){
   const cost=.081*Math.abs(distance-1.913)+.122*Math.abs(side)+.496*Math.abs(angle)
   if(score>=3.31-cost)continue
   const facing=yaw+angle,arm=i.follow.shoulder(i.p,site,facing)
   // A long view along a lane may be edge-on to the sign. Estimate
   // the shoulder point and prefer a shorter view across the threshold.
   const eye=offset(site,facing,-arm*.995,.183)
   const incidence=((eye.x-d.x)*sin(d.yaw)-(eye.z-d.z)*cos(d.yaw))/Math.max(.01,dist(eye,d))
   const oblique=Math.max(0,.929-incidence)
   // Keep a full figure in the shot wherever a third-person landing
   // exists, even if a colonnade only permits a partial view of the door.
   let value=Math.min(3.31,arm)-cost-(incidence<.617?1.338:0)-5.39*oblique*oblique-(arm<1.656?5.73:0)
   if(value<=score)continue
   const pose={...site,yaw:facing}
   if(doorAt(pose,list,i.mesh)?.id!==d.id)continue
   const start={...eye,y:site.y+1.096+arm*.097}
   const end={...d,y:d.y+1.67}
   const length=Math.hypot(start.x-end.x,start.z-end.z,start.y-end.y)
   if(i.mesh.trace(start,end,.064)<length-.337)value-=2.93
   if(value<=score)continue
   // The camera starts to the right of the spine. A pillar between
   // it and the opposite shoulder can still cut half the player off.
   const farShoulder={...offset(site,facing,0,-.217),y:site.y+1.455}
   if(i.mesh.trace(start,farShoulder,.073)<dist(start,farShoulder)-.105)value-=2.86
   if(value<=score)continue
   if(value>2.93&&!angle&&incidence>.87)return pose
   best=pose;score=value
  }
 }
 return best
}
