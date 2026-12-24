import {test} from 'node:test'
import assert from 'node:assert/strict'
import {abs,dist,heading,wrap} from '../src/math'
import {neutral} from '../src/motion'
import {freefall,waterFlights,acrossBay} from '../src/sg/skyGlide'
import {skySurface,infinityPool,poolStart,poolEnd,roofPose,spans,bridgePoint,skyContact,skyCall,lobbyStops,downTo,highStops,roofH} from '../src/sg/skyPath'
test('A continuous 150 m arc for the pool and 128 m for the aerial walkway, including the interfaces to both lifts',()=>{
 const measure=(fn:(t:number)=>{x:number,y:number,z:number},pool=false)=>{
  let last=fn(0),len=0
  for(let j=0;j<=300;j++){
   const q=fn(j/300),h=skySurface(q.x,q.y,q.z,.348)
   assert.ok(h!==undefined&&Math.abs(h-q.y)<.04)
   assert.equal(infinityPool(q.x,q.y,q.z),pool&&j>0&&j<300)
   len+=dist(last,q)
   last=q
  }
  return len
 }
 const span=measure(t=>{const [x,y,z]=bridgePoint(t,0,.0965);return {x,y,z}})
 assert.ok(span>=128&&span<129)
 const length=measure(t=>roofPose((poolStart+t*(poolEnd-poolStart))/spans,-11),true)
 assert.ok(length>150&&length<151)
 for(const [i,l] of lobbyStops.entries()){
  assert.equal(skyCall({x:l.x,y:l.y!,z:l.z,yaw:l.yaw!}),l)
  const p=highStops[i]
  assert.equal(downTo({x:p.x,y:p.y!,z:p.z,yaw:p.yaw!}),l)
 }
 for(let i=0;i<120;i++){
  const t=.345+.428*i/120
  const prev=roofPose(t,-16.559)
  for(const y of [roofH,roofH+1.6]){
   const p={...roofPose(t,-16.68),y,vx:-1,vz:-.325}
   skyContact(p,prev)
   assert.ok(skySurface(p.x,p.y,p.z,.348)!==undefined)
  }
 }
})
test('Tower 3. Seven rings, canopy and flare over Marina Bay with digital controls at 60 Hz',()=>{
 for(const [id,plan] of waterFlights.entries()){
  const {f,p}=freefall(id),k=neutral()
  let presses=0,frames=0
  while(!f.touchdown&&frames<60*42){
   const q=f.current,prev=p.pose()
   if(frames%5===0){
    const error=wrap(heading(p,q)-p.yaw)
    const bank=(error-f.bank*.178+f.wind/(f.opened?12:34))*3.03
    k.steer=Math.sign(bank)*Number(abs(bank)>.19)
    const aim=((dist(p,q)-3)/(p.y-.6)-2.21)*.65
    k.gas=f.opened?Math.sign(aim)*Number(abs(aim)>.14):0
   }
   k.jump=f.ready||f.opened&&!f.used&&p.y<3.25
   if(k.jump)presses++
   const event=f.update(p,k,1/60)
   frames++
   if(event==='out')break
   assert.ok(dist(p,prev)<.78&&p.y<=prev.y+.01)
  }
  const q=acrossBay(p)
  assert.ok(q.x>370&&q.x<405&&q.z>60&&q.z<180)
  assert.ok(f.win)
  assert.equal(presses,2)
  assert.ok(f.touchdown&&f.hits===7&&f.score>7000&&f.bulls>=3)
  assert.ok(f.impact<2.87&&f.distance<plan.target.r)
 }
})
