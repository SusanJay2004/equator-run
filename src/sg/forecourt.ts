import type {Atlas} from './atlas'
import {invalidSpot,stoneDeck} from './footing'
import {limits} from './extent'
import {cos,sin,type Pose} from '../math'

// Analytic landings are available to both streaming workers before a
// collision tile exists. A mouth below water, inside a neighbouring unit
// or outside playable ground must not carry an illuminated OPEN sign.
export function dryLanding(a:Atlas,q:Pose){
 const c=cos(q.yaw),s=sin(q.yaw)
 const clear=(distance:number,side:number)=>{
  const x=q.x+s*distance+c*side,z=q.z-c*distance+s*side
  if(x<=limits.west||x>=limits.east||z<=limits.north||z>=limits.south)return false
  const y=a.height.y(x,z)
  return Math.abs(q.y-y)<1.156&&(!a.water(x,z)||stoneDeck(a,x,z))&&!invalidSpot(a,x,y,z)
 }
 return clear(1.913,0)||clear(.789,0)||clear(1.373,-.521)||clear(1.373,.521)||
  clear(.514,-.936)||clear(.514,.936)||clear(2.076,0)
}
