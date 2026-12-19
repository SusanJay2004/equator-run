import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readProfile} from '../src/save'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {pilotControls} from '../src/pilot'
import {dist,at,along,heading} from '../src/math'
import {getaway,exhibits,pickup,Infiltration,entry,relays,vision,yardLimit} from '../src/harbor'
const w=new World()
function play(careful:boolean){
 const g=new Game(w),p=g.p
 g.startJob('yard')
 const y=g.stealth!
 let input=neutral(),index=-1,pulses=0
 const escape=[...relays,at(-175,90),pickup]
 let corner=0
 for(let n=0;n<90*(yardLimit+1)&&g.job&&!g.pausedFor;n++){
  const j=g.job
  index=j.index
  if(n%3===0){
   input=neutral()
   if(g.stealth){
    const end=j.points[index]
    if(careful&&y.exposure>.3&&!y.cooldown){g.pulse();pulses++}
    if(y.copying){}
    else if(index<3&&dist(p,end)<3){g.use()}
    else if(index===3&&dist(p,getaway)<5.2){g.toggleVehicle()}
    else{
     const q=along(g.gps,1.6)
     input.gas=1
     input.boost=!careful
     p.crouch=careful
     input.view=heading(p,q)
    }
   }else{
    if(dist(p,escape[corner])<22)corner=(corner+1)%escape.length
    const dest=g.current!
    const route=w.road.route(p.pose(),dest)
    if(g.heat&&dist(p,dest)<90&&corner===0&&!careful)route.push(...w.road.route(dest,escape[(corner+1)%escape.length]).slice(1))
    input=pilotControls(p,route,g.heat?59:37,-4.9)
    input.boost=g.heat>0&&dist(p,dest)>100
   }
  }
  g.update(input,1/90);g.events.length=0
 }
 assert.equal(g.pausedFor,'result')
 assert.equal(g.result.win,true,g.result.copy)
 assert.equal(g.profile.vaults,1)
 assert.equal(g.profile.quiet,Number(careful))
 assert.ok(g.profile.yardBest>50&&g.profile.yardBest<yardLimit)
 assert.equal(g.heat,0)
 assert.equal(g.p.mode,'car')
 assert.ok(dist(p,pickup)<20)
 assert.equal(readProfile(JSON.stringify(g.profile)).quiet,g.profile.quiet)
 if(careful){
  assert.ok(pulses>0)
  assert.equal(y.alarms,0)
  assert.ok(g.result.pay>=3400)
 }else{
  assert.ok(y.alarms>0)
  assert.ok(g.result.pay>=2200&&g.result.pay<3400)
 }
}
test('Complete a silent freight run on foot and by car with one or more pulses',()=>play(true))
test('Sprint through the same yard and escape a higher alert to hand over the tape',()=>play(false))
test('Patrol sight, noise, cover, crouching and pulse recovery agree',()=>{
 const y=new Infiltration(w),a=y.guards[0]
 assert.ok(y.visible(a,at(-751,580),0,false))
 assert.equal(y.visible(a,at(-767,580),0,true),false)
 assert.equal(y.visible(a,at(-735,580),0,false),false)
 assert.ok(y.visible(a,at(-735,580),8,false))
 a.z=567.5
 const occluded=at(-766.5,567.5)
 assert.equal(y.visible(a,occluded,8,false),false)
 assert.ok(y.beam(a,a.yaw)<5)
 a.z=580
 assert.equal(y.beam(a,a.yaw),vision)
 assert.ok(y.pulse(a)>=1)
 assert.equal(y.pulse(a),-1)
 assert.equal(y.visible(a,a,0,false),false)
 const g=new Game(w)
 for(let i=0;i<90*13;i++)y.update(1/90,i/90,0,g.p)
 assert.ok(y.pulse(a)>0)
})
test('Patrol loops and the walking path keep clear of the stacks',()=>{
 const y=new Infiltration(w)
 for(let t=0;t<500;t++){
  for(const a of y.guards){
   a.update(.144,true)
   assert.ok(w.canStand(a,1.22))
  }
 }
 let from=entry
 for(const target of [...exhibits,getaway]){
  const ps=y.route(from,target)
  for(let i=1;i<ps.length;i++)assert.ok(y.clear(ps[i-1],ps[i],.38))
  from={...from,...target}
 }
})
test('Walking away cancels an unfinished pickup. Reset cannot skip the evidence or restart the timer',()=>{
 const g=new Game(w)
 g.startJob('yard')
 g.toggleVehicle()
 assert.equal(g.p.mode,'foot')
 g.p.move({...entry,...exhibits[0]})
 g.use()
 assert.ok(g.stealth!.copying)
 for(let i=0;i<90;i++)g.update({...neutral(),boost:true,gas:1,view:Math.PI/2},1/90)
 assert.equal(g.stealth!.copying,false)
 g.reset()
 assert.equal(g.job!.index,0);assert.ok(g.job!.elapsed>.95)
 assert.equal(g.p.mode,'foot')
 assert.equal(g.p.x,entry.x)
 g.job!.elapsed=yardLimit;g.update(neutral(),1/90)
 assert.equal(g.result.win,false)
 assert.equal(g.result.pay,0)
 assert.equal(g.profile.vaults,0)
})
