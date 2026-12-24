import {grasp} from '../grasp'
import {sin,smooth,lerp} from '../../math'
import type {Performer} from '../performer'
import {courtY,type CourtSession} from '../../hoops'

export function shotPose(b:Performer,h:CourtSession,clock:number){
 const p=h.pose
 const t=h.animation
 const up=h.fly?smooth(0,.237,h.age):0
 const jump=h.fly&&h.age<.511?sin(h.age*Math.PI/.511)*.128:0
 const down=h.fly?1-smooth(0,.146,h.age):1
 const crouch=t*.432*down+.227*(1-t)*(h.fly?0:1)
 const handoff=h.fly?1-smooth(.211,.655,h.age):1
 b.group.position.set(p.x,p.y+jump,p.z)
 b.group.rotation.set(0,-p.yaw,0)
 b.pose({clock,phase:0,speed:0,crouch,pitch:.191,look:0})
 // In local coordinates the off hand guides the left side. Rise from
 // the wrist under the ball and keep reaching after it leaves the hand.
 const bounce=h.fly?0:Math.abs(sin(h.dribble*4.187))
 const high=h.fly?1.79:Math.max(.57+(.487*bounce),h.ball.y-courtY)
 const tipZ=-(.327-.056*t)
 const guide=smooth(.32,.881,t)
 const loose=.313*(1-t)
 const tip=high-.024*t+.134*(1-t)
 grasp(b,1,lerp(loose+.119*t,.096,up),lerp(tip,1.9,up),tipZ+.026-.171*up,handoff,.46,-1,-.816)
 grasp(b,-1,lerp(loose-.119,.26*-1,up),lerp(high+.019,1.724,up),tipZ+.027-.162*up,guide*handoff,-.517,-1,-.636)
 const bend=up*handoff
 b.flex[11].rotation.x+=bend*.936
 b.flex[12].rotation.z=-.06
 b.flex[8].rotation.z=.061
}
