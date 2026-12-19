import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World,signal} from '../src/world'
import {neutral} from '../src/vehicles'
import {front,right,serviceStops} from '../src/bus'
import {linePose} from '../src/line'
import {clamp,dist,heading,wrap} from '../src/math'
import {Driver} from '../src/vehicles'
import {BusFleet,aspect} from '../src/bus'
import {coachModel,lapLength,onLine,stops} from '../src/line'
import {mod,offset} from '../src/math'
import {cleanProfile,readProfile} from '../src/save'

test('A full double decker and its front door can reach all 12 platforms',()=>{
 const w=new World(),g=new Game(w)
 for(let s=0;s<lapLength;s+=1.25){
  const q=linePose(s)
  assert.ok(dist(q,linePose(s+.01))<.01001)
  assert.ok(w.canStand(q,1.49))
  assert.ok(w.road.nearest(q,true).d<8.1)
 }
 for(const a of stops){
  assert.ok(w.canStand(a.wait,.59),a.name)
  assert.ok(w.canStand(offset(a,a.yaw,4.43,-1.99),.4))
  assert.equal(w.inside(a,.82,3),false)
 }
 assert.ok(!g.parked.some(p=>onLine(p)))
})
test('A half hour of service, no deadlocks or overtaking, including stops and amber lights',()=>{
 const w=new World(),p=new Driver({x:0,y:0,z:0,yaw:0}),f=new BusFleet(w)
 const seen=f.buses.map(()=>stops.map(()=>0))
 for(let i=0;i<1800*30;i++){
  const last=f.buses.map(b=>b.station)
  f.update(1/30,i/30,p,null)
  for(const b of f.buses){
   const a=f.buses[(b.id+1)%f.buses.length]
   assert.ok(mod(a.s-b.s,lapLength)>15)
   assert.ok(b.door<=1&&b.door>=0)
   if(b.station<0)continue
   assert.equal(b.speed,0)
   if(last[b.id]!==b.station)seen[b.id][b.station]++
  }
 }
 for(const visits of seen)assert.ok(visits.every(n=>n>=3))
 for(const a of f.lights)for(let i=0;i<220;i++){
  const t=i*.1,q=(signal(a.n.x,a.n.z,t)+(a.vertical?0:11))%22
  assert.equal(aspect(a.n,a.vertical,t),q<9?'绿灯':q<11?'黄灯':'红灯')
 }
})
test('Ride the loop from the last stop, ring the bell, get off, and restart without retaining the bus',()=>{
 const g=new Game(new World()),k=neutral()
 g.setStory(false)
 assert.ok(g.arrive(stops[11].wait))
 assert.ok(g.interact.includes('36'))
 g.use()
 assert.ok(g.ride)
 for(let i=0;i<480;i++)g.update(k,1/90)
 assert.ok(!g.ride.canExit)
 g.toggleVehicle();assert.ok(g.ride.requested)
 g.use();assert.ok(!g.ride.requested)
 g.use()
 for(let i=0;i<10000&&g.ride;i++)g.update(k,1/90)
 assert.equal(g.ride,null)
 assert.equal(g.p.mode,'foot')
 assert.ok(dist(g.p,stops[0].wait)<.05)
 assert.ok(g.board(3))
 g.startJob('bus')
 assert.equal(g.ride,null)
 assert.ok(g.p.bus)
 assert.equal(g.board(0),false)
 const bus=g.job!.bus!
 g.use();assert.equal(bus.open,false)
 g.reset();assert.ok(g.job!.elapsed>=9)
 g.stopJob()
 assert.ok(!g.p.bus)
 assert.equal(g.profile.riders,0)
 const p=cleanProfile()
 p.model=coachModel;p.unlocked.push(coachModel)
 assert.notEqual(readProfile(JSON.stringify(p)).model,coachModel)
})
// Follow the lane with normalised steering, service brake, throttle, and E.
// No writes to position, timer, stop index, heat, traffic, money or statistics.
for(const careful of [true,false])test('Drive eight stops with '+(careful?'predictive':'late')+' braking',t=>{
 const g=new Game(new World())
 g.startJob('bus')
 g.prefs.weather=1
 const p=g.p,b=g.job!.bus!,dt=1/90
 let s=serviceStops[0].s-70
 let dev=0
 for(let i=0;i<90*368&&g.job;i++){
  const sp=linePose(s)
  s+=front(sp,p)
  const n=linePose(s),lat=right(n,p)
  dev=Math.max(Math.abs(lat),dev)
  const look=Math.max(7,p.speed*.97)
  const goal=linePose(s+look)
  let v=careful?14.5:15.3
  const d=b.target.s-s
  if(Math.abs(wrap(linePose(s+30).yaw-p.yaw))>.25)v=8.65
  if(d<50)v=Math.min(v,Math.sqrt(Math.max(0,d)*5))
  for(const light of g.fleet.lights){
   const gap=light.s-s-1
   if(gap>48||gap<-.25)continue
   const phase=signal(light.n.x,light.n.z,g.t+(careful?Math.min(1.63,Math.max(0,gap)/(p.speed+.01)):0))
   if(careful?(light.vertical?phase>9.92:phase<11||phase>20.92)||((signal(light.n.x,light.n.z,g.t)+(light.vertical?0:11))%22>=10):(light.vertical?phase>9.7:phase<11||phase>20.3)){
    if(gap>p.speed*p.speed/(careful?12.4:12)-(careful?.19:.06))v=Math.min(v,Math.sqrt(Math.max(0,gap)*6.57))
   }
  }
  for(const a of g.fleet.buses){
   const gap=a.s-s-14
   if(gap<-.1||gap>55)continue
   v=Math.min(v,Math.sqrt(Math.max(0,gap)*4.72))
  }
  if(b.ready(p)&&d<1&&!b.open)g.use()
  const steer=clamp(wrap(heading(p,goal)-p.yaw)*1.89,-1,1)
  const gas=clamp((v-p.speed)*1.65,-1,1)
  g.update({...neutral(),gas,steer},dt)
  g.events.length=0
 }
 t.diagnostic(g.result.copy+' · time '+g.t.toFixed(1)+' s · red '+b.red)
 assert.equal(g.result.win,true)
 assert.equal(b.boarded,62)
 assert.equal(b.index,8)
 assert.ok(b.perfect>=6)
 assert.equal(g.profile.riders,62)
 assert.equal(readProfile(JSON.stringify(g.profile)).busBest,g.profile.busBest)
 assert.ok(dev<3.44)
 if(careful)assert.ok(g.profile.busBest>=45&&b.red===0)
 assert.ok(!g.p.bus)
})
