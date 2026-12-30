import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {traceCabin} from '../src/sg/streetHands'
import {seatChart} from '../src/sg/trafficSeats'
import {boundsOf} from '../src/sg/access'
import type {TrafficPose} from '../src/sg/traffic'

const fleet=[1,2,4,5,6,7,8,14,15,16,17]
function scenario(model:number,pitch:number,roll:number){
 const origin={yaw:1.719,x:1867.37,y:8.931,z:-490.33}
 const car:TrafficPose={...boundsOf(origin,model),id:319,model,pitch,roll,wheel:0,color:8845,brake:0,steering:0,indicate:0,lights:0,siren:false}
 const e=new Euler(pitch,-car.yaw,roll,'YXZ')
 const across=(x:number,h:number,z:number,fire=true)=>{
  const a=new Vector3(Math.sign(x)*5,h,z).applyEuler(e).add(new Vector3(car.x,car.y,car.z))
  const v=new Vector3(-Math.sign(x),0,0).applyEuler(e)
  return traceCabin(a,v,car,25,fire)
 }
 return {across,car}
}
test('each passenger window, including the upper deck, lines up with the same seat on slopes and bends',()=>{
 let samples=0
 for(const [pitch,roll] of [[0,0],[.156,-.059],[-.151,.048],[.045,.018]])for(const model of fleet){
  const {across}=scenario(model,pitch,roll)
  for(const seat of seatChart[model]){
   const height=seat.y+.484
   const s=across(seat.x,height,seat.z),g=s?.pane?.glass
   const label=[model,seat.index,pitch,roll].join('/')
   assert.equal(s?.passenger?.seat.index,seat.index,'seat '+label)
   assert.ok(g&&g.side===Math.sign(seat.x)&&Math.abs(g.along-seat.z)<.001&&Math.abs(g.height-height)<.001,'glass '+label)
   const solid=across(seat.x,.617,seat.z)
   assert.ok((solid?.solid??30)<5&&!solid?.passenger&&!solid?.pane,'body '+label)
   assert.ok(!across(seat.x,height,seat.z,false)?.passenger,'fist '+label)
   samples++
  }
 }
 assert.ok(samples>100)
})
