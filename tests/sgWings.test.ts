import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {Motor,neutral} from '../src/motion'
import {byId,landing} from '../src/sg/places'
import {dist} from '../src/math'
import {packet,validState} from '../src/link'

const start={x:1000,y:180,z:200,yaw:0}
const hold=(p:Motor,seconds:number,keys:Partial<ReturnType<typeof neutral>>)=>{
 const k={...neutral(),...keys}
 for(let u=0;u<seconds*90;u++)p.integrateVelocity(1/90,k,0,false)
}
test('a fixed wing needs airspeed, turns by banking and cruises at 400–500 km/h',()=>{
 const p=new Motor({...start,y:0})
 p.mode='plane'
 hold(p,1,{lift:1})
 assert.equal(p.y,0,'stationary aircraft must not hover')
 hold(p,7,{gas:1,lift:1})
 assert.ok(p.y>12,'must rotate before leaving the strip')
 hold(p,17,{gas:1})
 assert.ok(p.kmh>=400&&p.kmh<=500,p.kmh+' km/h')
 const level=p.y,cruise=p.kmh
 hold(p,4,{steer:1})
 assert.ok(p.roll<-.31&&p.yaw>.49)
 assert.ok(p.kmh>cruise*.8)
 assert.ok(Math.abs(p.y-level)<6)
 hold(p,3,{lift:-1})
 assert.ok(p.y<level-30)
 hold(p,12,{gas:1,boost:true})
 assert.ok(p.kmh>=470&&p.kmh<=500)
 assert.ok(validState(packet({...p.pose(),mode:p.mode,model:0,color:0,speed:p.speed,roll:p.roll,pitch:p.pitch})))
})
test('a faster helicopter still has independent collective, lateral travel and hover',()=>{
 const h=new Motor(start)
 h.mode='heli'
 hold(h,5,{gas:1});assert.ok(h.kmh>=185&&h.kmh<=245)
 hold(h,6,{gas:1,boost:true});assert.ok(h.kmh>=280&&h.kmh<=326)
 hold(h,2,{brake:true});assert.ok(h.kmh<2)
 hold(h,2,{lift:-1,strafe:-1});assert.ok(h.y<150&&h.vx< -8)
})
test('Tekong has a local road network and named dry landing without inventing a sea bridge',()=>{
 const i=new Island(loadCity()),p=i.p
 const west={x:19926,z:-13527},east={x:24230,z:-13547}
 assert.ok(i.n.near(east,{radius:22}).length,'Tekong Highway')
 assert.ok(i.n.route(west,east),'west to east')
 assert.ok(i.n.route(east,west),'east to west')
 assert.ok(!i.n.route(east,{x:210,z:-135}),'no route across open water')
 for(const point of [west,east,{x:21830,z:-12020}]){
  assert.ok(i.visit({point,onLane:true,mode:'car'}))
  assert.ok(!i.pavement.wet(p.x,p.z,p.y)&&dist(p,point)<800)
 }
 for(const id of ['tekong','tekong-base','petrel']){
  const d=byId(id);assert.ok(d)
  assert.ok(i.visit(landing(d)),id)
  assert.ok(dist(p,d)<20)
  assert.ok(!i.pavement.wet(p.x,p.z,p.y))
 }
 assert.equal(p.mode,'plane')
})
