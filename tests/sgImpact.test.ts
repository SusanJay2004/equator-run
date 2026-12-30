import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island,type Parked} from '../src/sg/island'
import {boundsOf} from '../src/sg/access'
import {neutral} from '../src/motion'
import {Batch} from '../src/geometry'
import {dist,offset} from '../src/math'
import {separation} from '../src/sg/traveller'
import type {Walker} from '../src/sg/parade'

const i=new Island(loadCity()),p=i.p,home=p.pose()
i.population=i.trafficScale=0
const dt=1/60
function reset(model=5){
 assert.ok(i.visit({point:home,mode:'car',yaw:home.yaw,model}))
 i.others.length=0
 p.invuln=0
 i.street.hosts=undefined
 return p.pose()
}
function park(a:number,b:number,model:number){
 const v:Parked={...p.pose(),...offset(p,p.yaw,a,b),mode:'car',model,durability:100,color:0,boost:100,power:0,id:102+i.parked.length}
 i.parked.push(v)
 i.sync(false)
 return v
}
function launch(speed:number){
 p.speed=speed;p.vx=speed*Math.sin(p.yaw);p.vz=-speed*Math.cos(p.yaw)
}
function shunt(model:number,offset=0,hz=60,agent=5){
 reset(agent)
 const target=park(model===8?9.44:5.64,offset,model)
 const start={...target}
 launch(16)
 let peakOverlap=0
 for(let j=0;j<hz*2;j++){
  i.advance(neutral(),1/hz)
  peakOverlap=Math.max(peakOverlap,separation(p.body(),boundsOf(target,model))?.push??0)
 }
 assert.ok(peakOverlap<.071,'panels interpenetrate by '+peakOverlap)
 return {d:dist(target,start),yaw:Math.abs(target.yaw-start.yaw)}
}
test('a taxi can push a sedan, a bus resists and a motorbike has less leverage',()=>{
 const car=shunt(5),bus=shunt(8),bike=shunt(5,0,60,9)
 assert.ok(car.d>2,'sedan displacement '+car.d)
 assert.ok(bus.d<car.d*.45&&bus.d>.025,'bus displacement '+bus.d)
 assert.ok(bike.d<car.d*.42,'bike displacement '+bike.d)
 assert.ok(Math.abs(shunt(5,0,120).d-car.d)<.74)
 assert.ok(shunt(5,1.193).yaw>.02,'off-centre impulse has a moment')
})
test('the next parked car absorbs momentum without a route or a pose reset',()=>{
 reset()
 const first=park(5.34,0,5),second=park(10.81,0,5),point={...second}
 launch(23.1)
 for(let n=0;n<169;n++){
  i.advance(neutral(),dt)
  assert.ok((separation(boundsOf(first,5),boundsOf(second,5))?.push??0)<.04)
 }
 assert.ok(dist(second,point)>1.1)
 const last={...first}
 i.sync(false)
 i.advance(neutral(),dt)
 assert.ok(dist(first,last)<.17)
})
test('a running jump lands on a roof, the character stays there and can step off',()=>{
 const a=reset()
 const target=park(0,0,5)
 p.mode='foot'
 p.place({...a,...offset(target,target.yaw,0,-2.158)})
 const input={...neutral(),view:a.yaw,cameraFoot:true,steer:1}
 for(let n=0;n<81;n++)i.advance({...input,jump:n===0,steer:n<18?1:0},dt)
 assert.ok(!p.air&&Math.abs(p.y-target.y-1.52)<.142,'roof y '+(p.y-target.y))
 assert.ok(dist(p,target)<1)
 for(let n=0;n<77;n++)i.advance(input,dt)
 assert.ok(!p.air&&p.y-target.y<.31&&dist(p,target)>3)
})
test('collision persists with mission input restrictions, even when the player is not armed',()=>{
 reset()
 const w:Walker={...p.pose(),...offset(p,p.yaw,3.7),seed:774,phase:0,speed:0,look:0}
 i.street.hosts=new Set([[w]])
 let alarm=0
 i.street.report=()=>alarm++
 launch(20)
 for(let n=0;n<9;n++)i.advance(neutral(),dt,true,false)
 assert.equal(w.response?.kind,'fall')
 assert.equal(alarm,0)
})
test('a struck traffic vehicle cannot snap to the spline on the next tick',()=>{
 reset()
 i.trafficScale=.8;i.populate()
 const c=i.traffic.cars.find(a=>a.model!==8&&a.model!==6)!
 assert.ok(c)
 i.traffic.cars.splice(0,i.traffic.cars.length,c)
 i.trafficScale=0
 const spot={...c,...offset(c,c.yaw,0,-4.1),yaw:c.yaw+Math.PI/2}
 p.place(spot);c.speed=0
 const from={...c}
 launch(19)
 let lateral=0
 for(let n=0;n<95;n++){
  const prev={x:c.x,z:c.z}
  i.advance(neutral(),dt)
  assert.ok(dist(prev,c)<.53,'route snapped')
  lateral=Math.max(lateral,(c.x-from.x)*Math.cos(from.yaw)+(c.z-from.z)*Math.sin(from.yaw))
 }
 assert.ok(lateral>1.22,'side travel '+lateral)
})

import {roofLevel} from '../src/sg/impulse'
test('each boot follows the roof skin, not an invisible full-width taxi lamp or lightbar',()=>{
 const yaw=1.248
 for(const model of [5,6,14]){
  const body={...boundsOf({x:17,y:.7,z:-2,yaw},model),mobile:true,pitch:0,roll:0}
  const level=(side:number,z:number)=>{
   const q=offset(body,body.yaw,-z,side)
   return roofLevel(body,q.x,q.z)!-body.y
  }
  assert.ok(Math.abs(level(.22,.42)-1.411)<.022,'upper shell '+model+' '+level(.22,.42))
  assert.ok(level(.64,.26)<1.376&&level(.64,.26)>1.312)
  assert.ok(Math.abs(level(0,.04)-(model===5?1.586:model===6?1.553:1.421))<.011)
  assert.ok(level(.43,.04)>(model===6?1.532:1.333))
  if(model===5)assert.ok(level(.43,.04)<1.417)
  assert.ok(level(0,-1.61)>.86&&level(0,-1.61)<1.03)
  const old=level(.32,.58)
  body.pitch=.082;body.roll=.066
  assert.ok(Math.abs(level(.32,.58)-old+.58*body.pitch-.32*body.roll)<.002)
 }
})

test('the two bumpers meet on the same tick before either car moves away',()=>{
 for(const hz of [30,60,120]){
  reset()
  const target=park(5.465,0,5)
  launch(17.1)
  let gap=99
  for(let j=0;j<16;j++){
   i.advance(neutral(),1/hz)
   gap=Math.min(gap,dist(p,target)-p.body().half-boundsOf(target,5).half)
  }
  assert.ok(gap>=-.01&&gap<.012,'closest bumper approach '+gap+'m at '+hz+'Hz')
 }
})
test('a rolling parked car follows camera interpolation and the wheels turn with its travel',()=>{
 reset()
 const target=park(5.343,0,5)
 launch(17.1)
 let rolling=0
 for(let n=0;n<27;n++){
  const pos={...target}
  i.advance(neutral(),dt)
  const step=dist(target,pos)
  if(step<.02)continue
  const mid=i.sampleParked(target,.5)
  assert.ok(Math.abs(dist(mid,pos)-step/2)<.0001)
  assert.ok(Math.abs(dist(mid,target)-step/2)<.0001)
  assert.ok(Math.abs(mid.wheel)>.005&&mid.speed>0)
  rolling++
 }
 assert.ok(rolling>11)
})
test('a shunted car hits the bystander in front of it even with mission controls',()=>{
 reset()
 const target=park(5.672,0,5)
 const w:Walker={...p.pose(),...offset(p,p.yaw,9.8),seed:34,phase:0,speed:0,look:0}
 i.street.hosts=new Set([[w]])
 const alarm=i.street.report
 let seen=0
 try{
  i.street.report=()=>seen++
  launch(22.5)
  for(let n=0;n<23;n++)i.advance(neutral(),dt,true,false)
  assert.ok(dist(target,p)>4.86)
  assert.ok(dist(w,p)>3.6,'only the shunted car is in range')
  assert.equal(w.response?.kind,'fall')
  assert.equal(seen,0)
 }finally{i.street.report=alarm}
})

test('a glancing motorbike clears the pedestrian before the wider bars reach their body',()=>{
 for(const speed of [4.5,6.3,8.9,13,19.6])for(const s of [-1,1])for(const turn of [0,.79]){
  for(const x of (turn||speed>9?[.57,.72]:[.31,.43,.57])){
   reset(9)
   const w:Walker={...p.pose(),...offset(p,p.yaw,2.818,x*s),yaw:p.yaw+Math.PI,seed:372,phase:0,speed:0,look:0}
   i.street.hosts=new Set([[w]])
   let reports=0,note=0,minimum=9,peak=0
   i.street.report=()=>reports++;i.street.remark=()=>note++
   launch(speed)
   for(let n=0;n<73;n++){
    const a={x:w.x,z:w.z}
    i.advance({...neutral(),steer:turn*s},dt)
    const u=w.x-p.x,v=w.z-p.z,c=Math.cos(p.yaw),k=Math.sin(p.yaw)
    if(Math.abs(u*k-v*c)<.795)minimum=Math.min(minimum,Math.abs(u*c+v*k))
    peak=Math.max(peak,dist(w,a))
   }
   if(w.response?.kind==='fall'){
    // Turning directly onto the pedestrian's centre is a front impact.
    assert.ok(turn&&reports>0)
    continue
   }
   assert.equal(reports,0)
   assert.ok(note<=1)
   assert.ok(peak<.165,'step too abrupt '+[speed,x,turn,peak])
   assert.ok(minimum>.61,'handlebar clearance '+[speed,x,turn,minimum])
  }
 }
})

test('the rider yields if a wall leaves a walker nowhere to step',()=>{
 const start=reset(9)
 const side=.476
 const w:Walker={...p.pose(),...offset(p,p.yaw,2.88,side),seed:88,phase:0,speed:0,look:0}
 i.street.hosts=new Set([[w]])
 const wall=new Batch(),u=offset(start,start.yaw,2,.842)
 wall.box(u.x,start.y+1.02,u.z,.164,2.33,8,0x585858,10,start.yaw)
 const geometry=wall.geometry(true),remove=i.mesh.register(geometry)
 let closest=Infinity,stopped=false,alarm=0
 try{
  i.street.report=()=>alarm++
  i.mesh.update(p)
  launch(7.22)
  for(let j=0;j<49;j++){
   i.advance(neutral(),dt)
   const x=w.x-start.x,z=w.z-start.z,lateral=x*Math.cos(start.yaw)+z*Math.sin(start.yaw)
   assert.ok(lateral<.53,'walker pushed through wall '+lateral)
   closest=Math.min(closest,dist(p,w))
   if(Math.abs(p.speed)<.1)stopped=true
  }
  assert.equal(alarm,0)
  assert.ok(stopped&&closest>.754,'rider should leave room to pass '+closest)
 }finally{remove();geometry.dispose();i.mesh.update(p)}
})
