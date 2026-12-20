import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Slide,bySteps,tail,landingPad,hoops,rideAt,landAt,fraction,finishAt,floatPose,readSlide,slideY,slideZ} from '../src/playground'
import {World} from '../src/world'
import {Game} from '../src/game'
import {readProfile} from '../src/save'
import {dist} from '../src/math'
import {neutral} from '../src/vehicles'
import {dragon} from '../src/residents'
import {shoppingGroups} from '../src/streetLife'
import {tableSites} from '../src/teaHouse'

const w=new World()
const run=(q:Slide,g:Game,aim:(time:number,i:number)=>boolean,frame=1/90)=>{
 q.hit()
 for(let i=0;i<Math.ceil(finishAt/frame)+4;i++){
  if(q.next>=0&&aim(hoops[q.next].t-q.t,q.next))q.hit()
  if(q.tick(g.p,frame))return
 }
 throw Error('The slide should return to the sand')
}
test('Character and arches agree at every timing mark. Stairs, porch, sitting and landing form a continuous path',()=>{
 let old=floatPose(0)
 for(const h of hoops){
  const p=floatPose(h.t)
  assert.ok(dist(h,p)<1e-6)
  assert.ok(Math.abs(p.y-h.y-.063)<1e-5)
 }
 let min=Infinity,max=0
 for(let n=1;n<=Math.ceil(finishAt*180);n++){
  const t=n/180,p=floatPose(t)
  const step=Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)
  assert.ok(step<.04,'position jump at '+t+' ('+step+')')
  assert.ok(Math.abs(p.yaw-old.yaw)<.067)
  if(t>rideAt&&t<landAt){
   assert.equal(p.fold,1)
   assert.ok(p.z<old.z)
   assert.ok(p.y<=old.y)
   assert.ok(Math.abs(p.y-.296-slideY(fraction(t)))<1e-5)
   assert.ok(Math.abs(p.z-dragon.z-slideZ(fraction(t)))<1e-5)
   min=Math.min(min,step*180);max=Math.max(max,step*180)
  }
  old=p
 }
 assert.ok(min<1.97&&max>5.7)
 assert.ok(dist(landingPad,old)<1e-5)
 assert.equal(old.fold,0)
})
test('A note is scored once, hits have three grades, and missed notes time out independently',()=>{
 const g=new Game(w),log=readSlide(),q=new Slide(log)
 q.tick(g.p,14)
 assert.equal(q.ready,true)
 const shifts=[.05,.151,.251,2,-.064]
 run(q,g,(time,i)=>time<-shifts[i])
 assert.deepEqual(q.stamp,[3,2,1,-1,3])
 assert.equal(q.score,900);assert.equal(q.hits,4)
 assert.deepEqual(log,{visits:1,best:900,perfect:false})
 assert.equal(q.award,120)
 q.hit();assert.equal(q.tick(g.p,2),false)
 assert.equal(log.visits,1)
 const second=new Slide(log)
 run(second,g,d=>d<.001)
 assert.equal(second.award,650)
 assert.deepEqual(log,{visits:2,best:1500,perfect:true})
 for(const frame of [1/30,1/60,1/144]){
  const repeat=new Slide(log)
  run(repeat,g,d=>d<=0,frame)
  assert.equal(repeat.score,1500)
  assert.equal(repeat.award,0)
 }
 const empty=new Slide(log)
 run(empty,g,()=>false)
 assert.equal(empty.score,0)
 assert.equal(log.best,1500)
})
test('The entrance can be approached on foot, paused, cancelled and retried. Only a completed run pays',()=>{
 assert.ok(w.canStand(tail,.295)&&w.canStand(landingPad,.295))
 const g=new Game(w),money=g.profile.money
 const pin=g.poi.find(p=>p.kind==='dragon')!
 assert.ok(g.arrive(pin)&&g.atSlide&&bySteps(g.p))
 assert.match(g.interact,/海龙/)
 g.use();g.use()
 const tick=()=>g.update(neutral(),1/90)
 for(let i=0;i<147;i++)tick()
 const first=g.dragon!.t
 g.dragon!.focus=true
 tick()
 assert.equal(g.dragon?.t,first)
 g.stopJob()
 assert.equal(g.profile.slide.visits,0)
 assert.ok(dist(g.p,tail)<.05)
 g.use();g.use()
 const q=g.dragon!
 for(let k=0;k<1350;k++){
  if(q.next>=0&&q.t>=hoops[q.next].t)g.use()
  tick()
 }
 assert.ok(q.done&&q.perfect)
 assert.equal(g.profile.money,money+770)
 const p=readProfile(JSON.stringify(g.profile))
 assert.deepEqual(p.slide,{visits:1,best:1500,perfect:true})
 g.stopJob()
 assert.ok(dist(g.p,landingPad)<.05)
 assert.deepEqual(readSlide({best:1501,visits:-12}),readSlide())
 g.online=true;g.startJob('dragon')
 assert.equal(g.job,null)
})
test('All three named opponents occupy the same seat before the player joins them',()=>{
 for(const [i,t]of tableSites(w).entries()){
  let checked=0
  shoppingGroups(w,t,5,18.43,a=>{
   if(a.regular===undefined)return
   assert.equal(a.regular,i)
   assert.ok(dist(a,t)>.9&&dist(a,t)<1)
   assert.ok(dist(a,t.door)>3)
   checked++
  })
  assert.equal(checked,1)
 }
})
