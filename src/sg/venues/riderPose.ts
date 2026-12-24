import {sin,clamp,smooth,lerp} from '../../math'
import type {Relay} from '../../relay'
import type {Performer} from '../performer'
import {B} from '../cut'
import {grasp} from '../grasp'

export function relayPose(body:Performer,r:Relay){
 const b=body.flex,arc=r.leapArc,wind=clamp(r.train.speed/22)
 const slide=smooth(0,.14,r.slide)*smooth(1.124,.862,r.slide)
 const flight=clamp(4*r.jump*(1-r.jump)+arc)
 const hold=smooth(0,.218,r.lift)*(1-r.boarding)
 const reach=sin(Math.PI*clamp(r.snatch/.546))
 body.pose({clock:r.t,phase:r.step,speed:Math.abs(r.pace),lean:r.vx*.136,crouch:slide*.873+reach*.851,
  slide,air:flight,pitch:reach*.199,look:-.079*r.vx})
 const hip=b[B.pelvis]
 hip.position.y-=slide*.314
 hip.rotation.x+=slide*.731-.19*reach
 hip.rotation.z+=clamp(r.stun)*.462
 b[B.waist].rotation.x-=.134*wind+.181*slide+.521*reach+.127*flight
 b[B.crown].rotation.x+=.084*wind-.239*slide-.381*hold
 for(let j=0;j<2;j++){
  const arm=j?B.armR:B.armL,leg=j?B.thighR:B.thighL,s=j?1:-1
  b[arm].rotation.z+=s*(.122*wind+.677*flight+.387*arc)
  b[arm].rotation.x+=s*flight*.63-.219*wind
  b[leg].rotation.x+=s*flight*.635-slide*.657
  b[leg+1].rotation.x-=flight*(.781+s*.254)-slide*.312
  if(hold){
   b[leg].rotation.x=lerp(b[leg].rotation.x,.38+s*.148+.121*sin(4.2*r.t),hold)
   b[leg+1].rotation.x=lerp(b[leg+1].rotation.x,-.77+s*.289,hold)
   b[arm+2].rotation.set(-.328,-s*.978,s*.139)
   b[arm+3].rotation.z=-s*.868
   grasp(body,s,s*.173,1.771,-.176,hold,s*.669,-.188,-.977)
  }else if(reach&&s===1)grasp(body,s,s*.237,.368,-.543,reach,s*.77,.109,.319)
 }
}
