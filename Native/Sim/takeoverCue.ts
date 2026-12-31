import {offset} from '../../src/math'
import {Commuter} from '../../src/sg/traffic'
import {fareSites} from '../../src/sg/life/nightCab'
import {Keys,type Driver} from './driver'
import type {Command} from './wire'

// Development replays drive the ordinary keys. No alternate animation,
// camera, hand-edited poses or scripted police outcome.
export function takeoverCue(g:Driver,c:Pick<Command,'argument'|'id'|'held'|'keys'>,override?:number){
 const {i}=g,t=c.id,k=c.argument-1172
 const model=override??[5,9,14,6,7,2,17,9][k]
 const left=k===2,hot=k===3||k===6
 if(t===1){
  const stop=fareSites[2].finish
  i.sky.setTime('hold',[16.46,8.17,14.8,17.96,10.27,14.39,19.37,17.61][k])
  i.sky.weather=k===6?'after':'clear'
  i.population=0;i.trafficScale=1
  if(!g.enter({point:stop,y:stop.y,yaw:stop.yaw,mode:'foot'}))throw Error('No street')
  const route=i.traffic.cars[0]?.route
  if(!route)throw Error('Missing lane')
  const car=new Commuter(372+k,route,model,[0x177994,0x8b2025,0xb47a3a,0xf6ffff,0x268484,0xc32726,0xf9cb3b,0x12746a][k])
  car.slide={x:0,z:0,spin:0,age:0,force:3.1}
  Object.assign(car,{x:stop.x,z:stop.z,y:stop.y,yaw:stop.yaw,pitch:0,roll:0,speed:0})
  const at=offset(car,car.yaw,-.545,(left?-1:1)*(model===9?1.589:1.934))
  i.p.place({...at,y:i.pavement.at(at.x,at.z,stop.y,.38),yaw:car.yaw+(left?1:-1)*1.122})
  i.stage?.(i.p)
  i.traffic.cars.length=0;i.trafficScale=0
  i.crowd.clear();i.street.clear();i.traffic.cars.push(car)
  i.sync()
  i.follow.set(i.p.yaw,k===5?2:0)
 }
 if(t===2)c.keys.push(String(1+k%4))
 if(hot&&t===29)g.career.patrol.alert(2,'shot')
 if(hot&&t===49)c.keys.push('B')
 if(t===80)c.keys.push('F')
 // The bike reaches the junction first. Ease off the throttle and
 // follow the lane as it bends right beyond the crossing.
 if(t>=94&&t<(k===1?292:388))c.held=Keys.Forward
 if(k===1&&t>=281&&t<286)c.held|=Keys.Right
}
