import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cleanProfile} from '../src/save'
import {dist} from '../src/math'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {Guidance} from '../src/sg/guidance'
import {Career} from '../src/sg/life/career'
import {onSite,story,finales,harbour,marks} from '../src/sg/life/story'
import {landing} from '../src/sg/places'

const db=cleanProfile(),i=new Island(loadCity(),db),n=new Guidance(i),p=i.p
let notes:string[]=[],saved=0
const c=new Career(i,()=>db,n,{save:()=>saved++,note:s=>notes.push(s),open:()=>{},refresh:()=>{}})
function start(chapter=0,stage=0){
 db.chapter=chapter;db.stage=stage
 c.stop()
 const start=c.prepare()
 assert.ok(i.visit(landing(start.at)),[chapter,stage,start.at.title].join(' '))
 c.begin()
 return start
}
test('2070 / every chapter checkpoint resumes on a usable layer with the correct transport',()=>{
 let count=0,road=0
 story.forEach((part,j)=>part.stages.forEach((s,h)=>{
  count++
  const {at,stage}=start(j,h),expected=part.stages[stage]
  assert.equal(c.stage,expected)
  assert.equal(n.goal,c.goal)
  assert.equal(p.mode,at.mode)
  assert.ok(dist(p,at)<6.6,JSON.stringify({j,h,at,p:p.pose()}))
  assert.ok(Math.abs((at.y??0)-p.y)<.56,[j,h,at.y,p.y].join(' '))
  if(c.stage?.mode==='car'&&c.goal&&!c.stage.trigger&&c.stage===s){
   const r=n.route
   assert.ok(r,j+' / '+h+' route')
   assert.ok(r.walkIn<9&&r.walkOut<9,j+' / '+h+' '+r.walkIn+' '+r.walkOut)
   assert.ok(r.length<dist(p,s)*12+800,'unexpected detour '+j+' / '+h+' '+r.length)
   road+=r.length
  }
 }))
 assert.equal(count,37)
 console.log('Road distance between atomic starts and next car gate',Math.round(road))
})
test('2070 / play both branches, retry timers, advance at each gate once, and award exactly once',()=>{
 for(const ending of [0,1]){
  saved=0;notes=[]
  const before=db.money
  start(0,0)
  for(let j=0;j<story.length;j++){
   const part=story[j]
   for(let h=0;h<part.stages.length;h++){
    const s=part.stages[h]
    if(s.trigger==='escape'&&c.stage!==s)continue
    assert.equal(c.stage?.title,s.title)
    if(s.trigger==='escape'){
     assert.ok(c.patrol.heat)
     p.vx=65
     for(let t=0;t<850&&c.patrol.heat;t++)c.update(1/60)
     p.vx=0
     assert.equal(c.patrol.heat,0)
     continue
    }
    if(s.seconds){
     assert.equal(c.timer,s.seconds)
     c.update(s.seconds+.04)
     assert.equal(c.page,'retry')
     start(j,h)
    }
    if(s.trigger==='land'){
     assert.ok(i.visit({point:s,mode:'heli',y:120}))
     assert.equal(c.use(),false)
    }
    if(s.trigger!=='launch'&&s.trigger!=='lift'){
     assert.ok(i.visit({...landing(s),y:s.altitude?s.altitude+2:s.y}),s.title)
     if(s.altitude){p.y=s.altitude-10;c.update(.02);assert.equal(c.stage,s);p.y=s.altitude+2}
    }
    assert.ok(onSite(p,s),s.title+' '+JSON.stringify(p.pose()))
    c.update(.02)
    if(s.trigger==='choice'){
     assert.equal(c.page,'choice');c.choose(3)
     assert.equal(c.stage,s)
     c.choose(ending);c.choose(ending)
    }else if(s.trigger&&s.trigger!=='foot')assert.equal(c.use(),true,s.title)
    assert.notEqual(c.stage,s)
   }
  }
  assert.equal(c.playing,false);assert.equal(db.ending,ending);assert.equal(c.page,'end')
  assert.equal(db.money-before,story.reduce((sum,k)=>sum+k.pay,finales[ending].reward))
  assert.equal(db.chapter,8);assert.equal(db.stage,0);assert.ok(saved>=36)
 }
})
test('2070 / waterway leaves six metres either side for the entire bay crossing',()=>{
 const points=[marks(harbour),...story[3].stages.slice(1)]
 let count=0
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],d=dist(a,b)
  for(let l=0;l<=d;l++){
   for(const h of [-6,0,6]){
    const x=a.x+(b.x-a.x)*l/d-(b.z-a.z)*h/d,z=a.z+(b.z-a.z)*l/d+(b.x-a.x)*h/d
    assert.ok(i.pavement.wet(x,z,-1.35,true))
    count++
   }
  }
 }
 assert.ok(count>4600)
})
test('2070 / maintain road layer during a stop, give up on a fast car, respect a wall and a second deck',()=>{
 const watch=c.patrol
 const idle=(seconds:number)=>{
  for(let t=0;t<seconds*60;t++){
   const e=watch.update(1/60)
   if(e)return e
  }
 }
 start();watch.start(2)
 assert.ok(watch.cars.length)
 assert.equal(idle(13),'caught')
 start();watch.start(3)
 p.vx=60
 assert.equal(idle(18),'escaped')
 start();watch.start(2)
 const old=i.mesh.trace
 i.mesh.trace=()=>.08
 idle(3.2)
 assert.equal(watch.sight,0)
 i.mesh.trace=old
 start();watch.start(2)
 p.y+=14
 assert.equal(idle(15),'escaped')
})
