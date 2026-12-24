import * as T from 'three'
import {clamp,cos,smooth} from '../../math'
import {fightPose} from '../../fightPose'
import type {Fighter} from '../../spar'
import type {Athlete} from './athlete'

const up=new T.Vector3(0,1,0),face=new T.Quaternion(),plant=new T.Quaternion()
const tip=new T.Vector3(),size=new T.Vector3()
export function kickPose(view:Athlete,p:Fighter,t:number,bow:number){
 const scale=view.body.scale
 fightPose(p,view,scale,t,bow)
 const f=p.form
 for(const side of [-1,1]){
  const m=view.samples[side<0?10:11]
  const kick=p.strike?.kind==='kick'&&f.hand===side
  const rise=kick?smooth(.011,.591,Math.max(f.kick,f.wind)):0
  const step=.074*Math.max(0,side*cos(p.phase))*clamp(p.speed/2)
  m.decompose(tip,face,size)
  const floor=p.y+(.113+step)*scale
  tip.y=floor+(Math.max(floor,tip.y)-floor)*rise
  plant.setFromAxisAngle(up,-p.yaw+side*(side===1?-.51:-.086))
  m.compose(tip,plant.slerp(face,rise),size)
 }
 view.solve(t,.083,undefined,p.yaw)
}
