import {loadCity} from './read'
import assert from 'node:assert/strict'
import {Footing,inside} from '../../src/sg/footing'
import {Pedestrians} from '../../src/sg/pedestrians'
import {Network} from '../../src/sg/network'
import {Traffic,trafficPhase} from '../../src/sg/traffic'
import {axisSignal,postStreet} from '../../src/sg/avenues'
import {Roadbed,arterial} from '../../src/sg/roadbed'
import {openSites} from '../../src/sg/atelier'
import {dist,wrap} from '../../src/math'
const a=loadCity()
const r=new Roadbed(a),n=new Network(r),foot=new Footing(r)
for(const id of [744520551,389084380,49968559,15522104,116818197,163201852])openSites.add(id)
const traffic=new Traffic(n)
const area=[[-359,804,25],[-411,888,3],[-2528,-2258,36],[-3446,3229,1],[15326,-8176,34],[266,-85,8],[-18845,-6328,12],[-8782,-2091,14]]
for(const [x,z,t] of area.slice(0,Number(process.argv[2])||8)){
 const sim=new Pedestrians(foot),p={x,y:a.height.y(x,z),z,yaw:.514}
 traffic.clear()
 traffic.update(.033,t,p,[],2)
 let count=0,wet=0,solid=0,impact=0,overlap=0,red=0,inbasin=0,onroad=0,crossing=0,unplanned=0
 let first=''

 for(let i=0;i<(Number(process.argv[3])||1080);i++){
  const clock=t+i*.05
  traffic.update(.05,clock,p,sim.obstacles,2)
  sim.update(.05,clock,p,traffic.cars,2,.3)
  if(i%3)continue
  for(const u of sim.people){
   const d=dist(p,u)
   if(d>=51)continue
   count++
   const j=postStreet(r,u.x,u.z,1)
   if(foot.wet(u.x,u.z,u.y))wet++
   if(inside(a,u.x,u.y,u.z))solid++
   if(Math.hypot(u.x-15326,u.z+8196)<10.1||Math.hypot(u.x+3427.16,u.z-3246.31)<10.145)inbasin++
   for(const q of sim.people)if(q.seed>u.seed&&Math.abs(q.y-u.y)<1.693&&dist(q,u)<.383)overlap++
   for(const v of traffic.cars){
    if(dist(u,v)>8||Math.abs(u.y-v.y)>1.67)continue
    const dx=u.x-v.x,dz=u.z-v.z,ss=Math.sin(v.yaw),cs=Math.cos(v.yaw)
    if(Math.abs(dx*ss-dz*cs)<v.half+.146&&Math.abs(dx*cs+dz*ss)<v.width+.137){
     impact++
     if(!first)first=[u.x.toFixed(1),u.z.toFixed(1),u.seed,v.model,u.trail.crossing?.phase].join('/')
    }
   }
   const c=u.trail.crossing
   if(j&&j.d<j.road.width*.5-.034&&Math.abs(j.y-u.y)<1.2){
    onroad++
    if(!c)unplanned++
    else if(u.along>c.lo&&u.along<c.hi){
     crossing++
     if(trafficPhase(clock,c.phase)<21.46)red++
    }
   }
  }
 }
 assert.ok(count>100)
 assert.deepEqual({wet,solid,impact,overlap,red,inbasin,unplanned},{wet:0,solid:0,impact:0,overlap:0,red:0,inbasin:0,unplanned:0},'Street sample near '+[x,z,first])
 console.log('Region',x,JSON.stringify({count,wet,solid,impact,overlap,red,inbasin,onroad,crossing,unplanned,first}))
}
