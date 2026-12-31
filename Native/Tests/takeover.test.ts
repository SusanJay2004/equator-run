import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {dist,offset} from '../../src/math'
import {newRun} from '../../src/sg/book'
import {sideOf} from '../../src/sg/takeover'
import {Commuter} from '../../src/sg/traffic'
import {seatChart,passengerLook} from '../../src/sg/trafficSeats'
import {fareSites} from '../../src/sg/life/nightCab'
import {cityMap} from '../Sim/world'
import {Driver,Keys} from '../Sim/driver'
import {FleetFrame} from '../Sim/convoy'
import {Quaternion,Vector3} from 'three'
import {Residents} from '../Sim/residents'
import type {Walker} from '../../src/sg/parade'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const atlas=cityMap(join(dir,'Survey'))
const step=(g:Driver,held=0,dt=1/60)=>g.step({held,dt,dx:0,dy:0,aspect:16/9})

function stage(model:number,run:(g:Driver,c:Commuter)=>void,side=1){
 const g=new Driver(atlas,dir,newRun()),i=g.i,p=i.p
 try{
  i.population=0;i.trafficScale=1
  const stop=fareSites[2].finish
  assert.ok(g.enter({point:stop,y:stop.y,yaw:stop.yaw,mode:'foot'}))
  const c=new Commuter(372,i.traffic.cars[0].route,model,0x1468b4)
  Object.assign(c,{x:stop.x,y:stop.y,z:stop.z,yaw:stop.yaw,pitch:0,roll:0,speed:0})
  c.slide={x:0,z:0,spin:0,age:0,force:3.11}
  const pos=offset(c,c.yaw,.26,side*(model===9?1.17:1.72))
  p.place({...pos,y:i.pavement.at(pos.x,pos.z,stop.y,.38),yaw:c.yaw-side*Math.PI*.5})
  i.stage?.(p);i.crowd.clear();i.street.clear()
  i.traffic.cars.length=0;i.trafficScale=0;i.traffic.cars.push(c);i.sync()
  step(g)
  assert.ok(i.nearest()===c)
  run(g,c)
 }finally{g.dispose()}
}

test('wanted driver can take the stopped car in stages and gains one star only on completion',()=>stage(5,(g,c)=>{
 const {i,career:{patrol}}=g,{p}=i
 patrol.alert(2,'shot')
 const car={x:c.x,z:c.z},fleet=new FleetFrame()
 for(const key of ['R','B']){g.key(key);assert.equal(p.mode,'foot');assert.ok(i.nearest()===c)}
 g.key('F')
 assert.ok(i.takeover)
 assert.equal(p.mode,'foot')
 const owner=i.takeover.owner
 assert.deepEqual(owner.passenger,passengerLook(5,seatChart[5][0]))
 const takes:string[]=[]
 let open=0,wide=-1,out=-1,close=-1,entered=-1,flagged=false
 for(let j=0;j<360;j++){
  if(j===21||j===86)for(const k of ['F','R','B','5','Q'])g.key(k)
  const a=step(g)
  takes.push(...g.sound.frame().filter(v=>!v[1]).map(v=>v[0]))
  assert.ok(a.place.every(Number.isFinite)&&a.rig.every(Number.isFinite)&&a.lens.every(Number.isFinite))
  if(!i.takeover){entered=j;break}
  assert.equal(patrol.heat,2)
  assert.ok(dist(c,car)<.025)
  assert.equal(i.street.hands.drawn,false)
  fleet.pack(g,a)
  const door=c.damage?.right??0
  if(door>.1){
   assert.ok(fleet.windows.length>=19)
   assert.equal(fleet.windows[18],door)
   open=Math.max(open,door)
  }
  if(door>.92&&wide<0)wide=j
  if((c.damage?.empty??0)&1&&out<0)out=j
  if(out>0&&door<.2&&close<0)close=j
  if(/！/.test(g.note))flagged=true
 }
 assert.ok(open>.95&&wide>4&&out>=wide-6&&close>out+30&&entered>close,JSON.stringify({open,wide,out,close,entered}))
 assert.ok(flagged,'driver protests')
 assert.equal(takes.filter(name=>name.startsWith('owner')).length,1)
 assert.equal(takes.filter(name=>name==='door').length,1)
 assert.equal(i.traffic.cars.includes(c),false)
 assert.equal(i.currentPlate,c.id);assert.equal(i.paintCode,c.color)
 assert.equal(p.mode,'car');assert.equal(p.model,5)
 assert.ok(i.street.displaced.includes(owner))
 assert.ok(dist(owner,p)>1.24)
 assert.equal(patrol.heat,3)
 assert.ok(!i.currentDamage?.right&&!i.currentDamage?.left)
 g.key('F');assert.equal(String(p.mode),'foot')
 g.key('F');assert.equal(String(p.mode),'car')
 assert.equal(patrol.heat,3)
 for(const k of ['R','B']){g.key(k);assert.equal(i.currentPlate,c.id)}
 patrol.hide=patrol.goal-.001
 p.speed=60;p.vx=60
 g.career.update(.02)
 assert.equal(patrol.heat,0)
 g.key('B');assert.equal(p.model,9)
 g.key('R');assert.equal(p.model,g.save.profile.model)
}))
test('a bike is a rider and a narrow frame, the rider steps off before the new driver takes control',()=>stage(9,(g,c)=>{
 const {i}=g,patrol=g.career.patrol
 assert.ok(c.half<1.51&&c.width<.61)
 patrol.start(5)
 g.key('F')
 const scene=i.takeover
 assert.ok(scene?.bike)
 const fleet=new FleetFrame()
 for(let j=0;j<240&&i.takeover;j++){
  const a=step(g,Keys.Run|Keys.Forward)
  fleet.pack(g,a)
  const row=fleet.raw.findIndex((x,k)=>k%24===0&&x===c.id)
  if(i.takeover)assert.ok(row>=0&&fleet.raw[row+18]===1,'uses the bike model, no missing static cab')
  assert.ok(!c.damage?.left&&!c.damage?.right)
  assert.ok(Math.abs(i.p.speed)<.001,'input cannot launch the bike early')
 }
 assert.equal(i.p.mode,'car');assert.equal(i.p.model,9)
 assert.equal(patrol.heat,5)
 assert.ok(i.street.displaced.includes(scene.owner))
 assert.ok(dist(i.p,scene.owner)>.86)
}))
test('a cruiser is also exactly one star, even with an existing incident cooldown',()=>stage(6,(g,c)=>{
 const {i,career:{patrol}}=g
 g.key('F')
 for(let j=0;j<360&&i.takeover;j++){
  if(i.takeover.elapsed>i.takeover.duration-.09&&!patrol.heat)patrol.alert(1,'shot')
  step(g)
 }
 assert.equal(i.currentPlate,c.id)
 assert.equal(patrol.heat,2)
}))
test('switching locations during a pull leaves no live door, duplicate driver or crime',()=>stage(14,(g,c)=>{
 const {i}=g
 g.key('F');assert.ok(i.takeover)
 for(let j=0;j<58;++j)step(g)
 assert.ok((c.damage?.right??0)>.1)
 const stop=fareSites[3].finish
 assert.ok(g.enter({point:stop,y:stop.y,yaw:stop.yaw,mode:'foot'}))
 assert.ok(!i.takeover&&!c.held&&!c.damage?.right&&!c.damage?.empty)
 assert.equal(g.career.patrol.heat,0)
 assert.equal(i.street.displaced.length,0)
}))
test('walking around the passenger side does not cut through the bonnet or boot',()=>stage(14,(g,c)=>{
 const {i}=g,p=i.p
 g.key('F')
 assert.ok(i.takeover)
 for(let j=0;j<420&&i.takeover;j++){
  step(g)
  if(!i.takeover||i.takeover.time>0)continue
  const x=p.x-c.x,z=p.z-c.z
  assert.ok(Math.abs(x*Math.cos(c.yaw)+z*Math.sin(c.yaw))>=c.width+.14||
   Math.abs(x*Math.sin(c.yaw)-z*Math.cos(c.yaw))>=c.half+.14)
 }
 assert.equal(i.currentPlate,c.id)
 assert.equal(g.career.patrol.heat,1)
},-1))

test('the open hand follows the moving handle and a low camera never hides the pull',()=>stage(2,(g,c)=>{
 const {i}=g
 i.follow.set(i.p.yaw,2)
 step(g)
 g.key('F')
 assert.ok(i.takeover)
 let checked=0
 const positions:number[][]=[]
 for(let j=0;j<230&&i.takeover;j++){
  const a=step(g)
  const scene=i.takeover
  if(!scene)break
  const t=scene.time
  if(t>.14&&t<.433){
   const {actor}=g.resolve(),hand=actor.flex[11]
   const v=hand.position.clone().set(-.026,-.089,-.005)
   hand.localToWorld(v)
   const grip=scene.knob()
   const err=Math.hypot(v.x-grip.x,v.y-grip.y,v.z-grip.z)
   assert.ok(err<.137,'handle error '+err+' at '+t)
   checked++
  }
  if(t>.42&&t<2.22){
   assert.ok(!a.hide)
   const x=a.lens[1]*.01-c.x,z=-a.lens[0]*.01-c.z
   assert.ok(x*Math.cos(c.yaw)+z*Math.sin(c.yaw)>c.width+.38)
  }
  if(t>.01)positions.push([...a.lens])
 }
 assert.ok(checked>13)
 for(let j=1;j<positions.length;j++){
  const u=positions[j],v=positions[j-1]
  assert.ok(Math.hypot(...u.slice(0,3).map((x,k)=>x-v[k]))<70,'a camera step should stay below 70cm')
 }
}))

test('the replay route supports both sides, all four actors and ordinary, service and sports traffic',async()=>{
 const {takeoverCue}=await import('../Sim/takeoverCue')
 const g=new Driver(atlas,dir,newRun())
 try{
  for(const model of [1,2,4,5,6,7,9,14,15,16,17]){
   for(const k of [1172,1173,1178,1179,1174]){
   g.career.patrol.clear()
   let entered=false
   for(let t=1;t<=433;t++){
    const c={id:t,argument:k,keys:[] as string[],held:0,dx:0,dy:0,dt:1/60,aspect:16/9,quality:2}
    takeoverCue(g,c,model)
    for(const key of c.keys)g.key(key)
    const a=g.step(c)
    assert.ok(a.rig.every(Number.isFinite)&&a.place.every(Number.isFinite)&&a.lens.every(Number.isFinite))
    if(t===81)assert.ok(g.i.takeover,'approach blocked '+model+' '+g.note)
    const interaction=g.i.takeover
    if(interaction){
     const {p}=g.i
     const {owner,time,elapsed}=interaction
     if(elapsed>.289){
      const [x,y,z,yaw,pitch]=a.lens
      const dx=p.x-y*.01,dz=p.z+x*.01
      const ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw),side=dx*Math.cos(yaw)+dz*Math.sin(yaw)
      const up=p.y+(interaction.bike?1.06:.985)-z*.01
      const height=up*Math.cos(pitch)-ahead*Math.sin(pitch)
      const depth=ahead*Math.cos(pitch)+up*Math.sin(pitch)
      assert.ok(!a.hide&&depth>.55&&Math.abs(side)<depth*.53&&Math.abs(height)<depth*.356,
       'player left frame on model '+model+' at '+time+' '+[a.hide,side,height,depth].join(' '))
     }
     if(interaction.grip>.999||interaction.shut>.999){
      const hand=g.resolve().actor.flex[11]
      const centre=hand.localToWorld(hand.position.clone().set(-.026,-.089,-.005))
      const at=interaction.knob(interaction.shut>.999)
      const gap=Math.hypot(centre.x-at.x,centre.y-at.y,centre.z-at.z)
      assert.ok(gap<.035,'latch gap '+[gap,model,k,time])
     }
     if(model===9&&time>1.29&&time<1.9||model===7&&time>1.83&&time<2.72){
      const {actor}=g.resolve()
      for(const j of model===7?[15,18]:[15]){
       const bone=actor.flex[j],car=interaction.car
       const sole=bone.localToWorld(bone.position.clone().set(0,-.113,-.075))
       const x=sideOf(car,sole),y=sole.y-car.y
       if(model===9&&Math.abs(x)<.194)assert.ok(y>.94,'boot hit saddle '+[k,time,x,y])
       if(model===7&&x>.806&&x<1.061)assert.ok(y>.825,'boot hit arch '+[j,k,time,x,y])
      }
     }
     if(owner.ride&&interaction.pull>.078){
      const separation=dist(owner,p)
      assert.ok(separation>.581,'crossing on model '+model+' at '+time+' distance '+separation)
     }
    }
    if(g.i.p.mode==='car'){
     assert.equal(g.i.p.model,model,'body changed at the wheel')
     assert.ok(g.career.patrol.heat>0)
     assert.ok(g.i.street.displaced.length>0)
     entered=true;break
    }
   }
   assert.ok(entered,'model '+model)
   }
  }
 }finally{g.dispose()}
})

test('an interrupted transfer leaves a walkable checkpoint and one seated owner',()=>stage(14,(g,c)=>{
 const {i}=g,start=i.p.pose()
 g.key('F')
 while(i.takeover&&i.takeover.time<2.45)step(g)
 assert.ok(i.takeover&&i.takeover.enter>.6)
 const {last}=JSON.parse(g.snapshot())
 assert.equal(last.mode,'foot')
 assert.ok(dist(start,last)<.02,'do not checkpoint a walker in the middle of the car')
 c.x+=.35
 step(g)
 assert.ok(!i.takeover&&!c.held&&!c.damage?.right)
 assert.ok(i.access.stand(i.p,i.p.y,.214,i.trafficNow),'return player to a free spot')
 assert.equal(g.career.patrol.heat,0)
 assert.equal(i.street.displaced.length,0)
}))

test('a tight passenger kerb limits the swing without blocking the clear driver side',()=>stage(5,(g,c)=>{
 const {i}=g
 const adjacent={...offset(c,c.yaw,0,-c.width-1.751),y:c.y,yaw:c.yaw,speed:0,half:2.431,width:.888}
 i.others.push(adjacent)
 i.sync(false)
 g.key('F')
 assert.ok(i.takeover,'a clear right side should remain available')
 let max=0
 while(i.takeover){
  const s=i.takeover
  step(g)
  max=Math.max(max,c.damage?.left??0)
  if(s.passenger&&s.passenger.ride&&s.passenger.ride.sitting<.07){
   const v=s.passenger
   assert.ok(i.access.stand(v,v.y,.19,[adjacent]))
  }
 }
 assert.ok(max>.32&&max<.89,'passenger door should stop short of the neighbour '+max)
 assert.equal(i.p.model,5)
 assert.equal(i.street.displaced.length,2)
}))

test('room between stopped lanes still permits a pull, nobody occupies the closing door',()=>stage(5,(g,c)=>{
 const {i}=g
 const adjacent={...offset(c,c.yaw,0,c.width+1.313+.863),y:c.y,yaw:c.yaw,speed:0,half:2.431,width:.863}
 i.others.push(adjacent)
 i.sync(false)
 g.key('F')
 const s=i.takeover
 assert.ok(s,'between two lanes')
 const {hinge:h,owner}=s
 for(let j=0;j<320&&i.takeover;j++){
  step(g)
  if(!owner.ride||s.pull<.377)continue
  const a=1.211*s.open
  const x=sideOf(c,owner)-h.x,z=(owner.z-c.z)*Math.cos(c.yaw)-(owner.x-c.x)*Math.sin(c.yaw)-h.z
  const u=Math.max(0,Math.min(h.back-h.z,x*Math.sin(a)+z*Math.cos(a)))
  assert.ok(Math.hypot(x-u*Math.sin(a),z-u*Math.cos(a))>.275,'door hit owner at '+s.time)
  assert.ok(dist(owner,i.p)>.556,'owner and player overlap at '+s.time)
  assert.ok(x+h.x<c.width+1.313-.275,'owner stepped into traffic')
 }
 assert.equal(i.p.mode,'car')
}))

test('a facing wall too close to the hinge leaves the traffic car untouched',()=>stage(2,(g,c)=>{
 const {i}=g
 const barrier={...offset(c,c.yaw,.162,c.width+.762+.568),y:c.y,yaw:c.yaw,speed:0,half:1.31,width:.568}
 i.others.push(barrier)
 i.sync(false)
 g.key('F')
 assert.ok(!i.takeover&&!c.held)
 assert.equal(g.career.patrol.heat,0)
 assert.equal(i.p.mode,'foot')
}))

function limbGap(crowd:Residents,w:Walker,time:number){
 const f=crowd.draw([[w]],new Vector3(w.x+2,w.y+1.62,w.z+3),new Vector3(0,0,-1),[0,0,0],time,1,3)
 const at=(n:number)=>{
  const j=28+7*n
  return new Vector3(f[j+1],f[j+2],-f[j]).multiplyScalar(.01)
 }
 let near=10
 for(let arm=5;arm<=9;arm+=4){
  const j=28+7*arm
  const axis=new Vector3(0,-1,0).applyQuaternion(new Quaternion(-f[j+4],-f[j+5],f[j+3],f[j+6]))
  const elbow=at(arm)
  for(const knee of [at(3),at(7)]){
   const along=Math.min(.371,Math.max(0,knee.clone().sub(elbow).dot(axis)))
   near=Math.min(near,knee.distanceTo(elbow.clone().addScaledVector(axis,along)))
  }
 }
 return near
}

test('occupants take their hands off the wheel above the knees on the way out',()=>{
 for(const model of [5,9,7,17])stage(model,g=>{
  const crowd=new Residents(),i=g.i
  g.key('F')
  assert.ok(i.takeover)
  let gap=10,count=0,point=''
  while(i.takeover){
   step(g)
   for(const w of i.takeover?.actors??[]){
    if(!w.ride||w.ride.stride<.025)continue
    const value=limbGap(crowd,w,i.clock)
    if(value<gap){gap=value;point=[model,w.ride.side,w.ride.stride].join('/')}
    count++
   }
  }
  assert.ok(count>23&&gap>.123,'hand to knee gap '+gap+' at '+point)
 })
})
