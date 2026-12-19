import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {abs,clamp,dist,heading,offset,wrap} from '../src/math'
import {bikeModel,Driver,Input,modelRadius,neutral} from '../src/vehicles'
import {cleanProfile,readProfile} from '../src/save'
import {meetStart,meetTime,StuntRun} from '../src/stunt'
import {resolveVehicle} from '../src/traffic'
import {Room} from '../server/room'
import {blend,packet,validState} from '../src/link'
const w=new World(),dt=1/90
test('Old saves gain a motorcycle slot and can buy, park and remount a bike',()=>{
 const old=cleanProfile()
 old.colors.pop();old.tune.pop()
 const g=new Game(w,readProfile(JSON.stringify(old)))
 assert.equal(g.profile.colors[bikeModel],2)
 assert.equal(g.service(bikeModel,11,0),true)
 assert.equal(g.profile.money,150)
 assert.equal(g.service(bikeModel,1,1),false)
 assert.equal(g.p.bike,true)
 g.toggleVehicle()
 assert.equal(g.p.bike,false)
 assert.equal(g.p.mode,'foot')
 assert.equal(g.parked[0].color,11)
 g.toggleVehicle()
 assert.equal(g.p.bike,true)
 assert.equal(g.p.color,11)
 assert.ok(new Game(w,readProfile(JSON.stringify(g.profile))).p.bike)
})
test('Lift needs power and grip. Rear brake sets down the front, roll follows a turn, and reset levels both',()=>{
 const p=new Driver(meetStart);p.model=bikeModel
 const throttle:Input={...neutral(),gas:1,lift:-1}
 for(let i=0;i<125;i++)p.update(w,{...throttle,gas:0},0,dt)
 assert.equal(p.wheelie,0)
 for(let i=0;i<140;i++)p.update(w,throttle,0,dt)
 assert.ok(p.wheelie>.44&&p.wheelie<.59)
 assert.ok(p.frontWheel<p.wheel)
 for(let i=0;i<27;i++)p.update(w,{...neutral(),steer:-1,brake:true},.6,dt)
 assert.ok(p.wheelie<.05&&p.roll>.26)
 assert.ok(p.skid>.45)
 p.move(meetStart)
 assert.deepEqual([p.roll,p.wheelie,p.frontWheel,p.trick],[0,0,0,0])
 for(let i=0;i<90;i++)p.update(w,throttle,.1,dt)
 for(let i=0;i<35;i++)p.update(w,{...throttle,steer:1},.1,dt)
 assert.ok(p.roll<-.39&&p.wheelie<.33)
})
test('Narrow passing gaps work for both parked bikes and moving motorcycles',()=>{
 const p=new Driver(meetStart);p.model=bikeModel
 assert.ok(modelRadius(p.model)<.51)
 for(const side of [-1,1]){
  const parked={...p.car(),...offset(p,p.yaw,0,side*1.36)}
  const q=p.pose()
  resolveVehicle(p,parked,0)
  assert.deepEqual(p.pose(),q)
  resolveVehicle(p,{...parked,model:0},0)
  assert.ok(dist(p,q)>.09)
  p.move(meetStart)
 }
})
test('Showcase route includes three usable launches and its rescue does not duplicate points',()=>{
 const b=new StuntRun(w)
 assert.ok(b.length>3700&&b.length<3720)
 assert.equal(b.gates.length,33)
 for(const a of b.gates){
  assert.ok(w.canStand(a,.55))
  if(a.type==='launch')assert.ok(b.launchPads.some(p=>dist(p,a)<28))
 }
 const g=new Game(w)
 g.startJob('bike')
 g.toggleVehicle()
 assert.ok(g.p.bike&&g.jobWaiting&&!g.service(0,0,1))
 for(let i=0;i<800&&g.job?.index===0;i++)g.update({...neutral(),gas:1,lift:-1},dt)
 const job=g.job!,score=job.score,t=job.elapsed
 g.reset()
 assert.equal(job.elapsed,t+6)
 assert.equal(job.score,score)
 assert.equal(job.index,1)
 g.stopJob()
 assert.equal(g.p.bike,false);assert.deepEqual(g.profile.unlocked,[0])
 g.startJob('bike');g.job!.elapsed=meetTime
 g.update(neutral(),dt)
 assert.equal(g.result.win,false);assert.equal(g.result.pay,0)
 assert.deepEqual(g.profile.unlocked,[0]);assert.equal(g.p.bike,false)
})
test('Missing a gate resets the chain and still navigates to the next one',()=>{
 const b=new StuntRun(w),p=new Driver(meetStart)
 p.model=bikeModel
 p.x=b.target.x-8;p.z+=9;p.speed=25
 assert.equal(b.update(p,1,.02),'')
 p.x+=9
 assert.equal(b.update(p,1.1,.02),'miss')
 assert.equal(b.chain,0);assert.equal(b.index,1);assert.equal(b.score,0)
 assert.equal(b.update(p,1.2,.02),'')
 assert.equal(b.index,1)
})
// Digital inputs at 7.5 decisions/sec, through the actual 90 Hz game loop.
// The controller never sets position, velocity, score or checkpoint state.
function drive(p:Driver,b:StuntRun):Input{
 const s=b.distance,v=p.speed
 const turn=s>825&&s<1610||s>2770&&s<3220
 const look=clamp(v*(turn?.63:.452),11,38)
 const q=b.guide(s+look)
 const error=wrap(heading(p,q)-p.yaw)
 const required=clamp(error*(turn?2.26:2.437),-1,1)-p.steering*.191
 const max=turn?32:s>=1560&&s<2040?44:s<600?47:s>3180?47:49
 return {...neutral(),gas:v>max+.7?-1:v>max?0:1,steer:abs(required)<.129?0:Math.sign(required),
  lift:s<70||p.air||p.onRamp?-1:0}
}
for(const rain of [false,true])test('A full 3.71 km run wins the Kite with digital controls in '+(rain?'monsoon':'sunset'),()=>{
 const g=new Game(w);g.startJob('bike')
 g.prefs.weather=rain?3:1;g.wet=rain?1:.54
 const b=g.job!.bike!
 let input=neutral(),highest=0,flights=0
 for(let i=0;i<14500&&g.job;i++){
  if(i%12===0)input=drive(g.p,b)
  g.update(input,dt)
  if(g.p.landed>0)flights++
  highest=Math.max(highest,g.p.trick)
  assert.ok(Number.isFinite(g.p.x+g.p.y+g.p.z+g.p.roll))
 }
 assert.equal(g.result.win,true)
 assert.equal(b.hits,33);assert.equal(flights,3)
 assert.ok(b.stunts===3&&highest>.94)
 assert.ok(b.clock<106&&b.clock>72)
 assert.equal(b.grade,'S')
 assert.equal(g.p.durability,100)
 assert.equal(g.profile.model,bikeModel)
 assert.equal(g.profile.bikeBest,b.score)
 assert.ok(g.result.pay>2200)
 assert.equal(g.profile.airTricks,3)
 assert.ok(g.profile.awards.includes(22)&&g.profile.awards.includes(23))
 const p=readProfile(JSON.stringify(g.profile))
 assert.equal(p.airTricks,3);assert.equal(p.bikeBest,b.score)
 assert.ok(new Game(w,p).p.bike)
})
test('LAN publishes bounded bike attitudes and rejects corrupt lean angles',()=>{
 const room=new Room();room.enter()
 const p=new Driver(meetStart);p.model=bikeModel;p.roll=-.64;p.pitch=.2;p.wheelie=.38
 const state=packet(p)
 assert.ok(validState(state))
 assert.equal(validState({...state,roll:NaN}),false)
 assert.equal(validState({...state,pitch:1.22}),false)
 assert.equal(validState({...state,wheelie:'bad'}),false)
 room.message(0,{type:'pose',state},140)
 const m=room.tick(150).states[0]
 assert.deepEqual([m.model,m.pitch,m.roll,m.wheelie],[bikeModel,.2,-.64,.38])
 const q=blend({...m,roll:0,wheelie:0},m,.5)
 assert.equal(q.roll,-.32);assert.equal(q.wheelie,.19)
 room.message(0,{type:'pose',state:{...state,wheelie:3}},180)
 assert.equal(room.tick(193).states[0].wheelie,.38)
})
