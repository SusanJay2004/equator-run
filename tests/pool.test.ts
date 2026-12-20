import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Driver,neutral} from '../src/vehicles'
import {World} from '../src/world'
import {dist} from '../src/math'
import {baths,bathDoor} from '../src/townPlan'
import {katongEntry} from '../src/eastTravel'
import {laneDepth,surround,surface,laneX,immersed} from '../src/bathPlan'
import {ShortCourse,readSwim,mine,swimTime} from '../src/shortCourse'
import {swimKey} from '../src/poolHUD'

const w=new World(),dt=1/90
test('Five paths across the baths can enter the water, swim free and climb back onto the dry deck',()=>{
 assert.equal(laneDepth(baths,baths),7.5)
 assert.equal(immersed(baths,baths),1)
 assert.equal(immersed(bathDoor,baths),0)
 for(const [dx,dz,yaw,len,jump] of [[0,21.96,0,37.45,-1],[13.071,0,-Math.PI*.5,22,-1],[11.416,1.6,-Math.PI*.5,21,16],[0,-14.91,Math.PI,32,-1],[-8.974,-5,Math.PI*.612,22,-1]]){
  const p=new Driver({x:baths.x+dx,z:baths.z+dz,y:surround,yaw}),k=neutral()
  p.mode='foot';k.gas=1;k.view=yaw
  let high=0,air=0
  const start=p.pose()
  for(let i=0;i<2200;i++){
   k.jump=i===jump
   p.update(w,k,.1,dt)
   if(p.air)air++
   if(p.swim>.97){high++;assert.ok(laneDepth(p,baths)>0)}
   if(dist(p,start)>=len&&p.swim===0)break
  }
  assert.ok(dist(p,start)>=len&&high>519)
  if(jump>=0)assert.ok(air>7)
  assert.equal(p.swim,0)
  assert.equal(p.y,surround)
  assert.ok(!w.inside(p,.308))
 }
})
test('A false start costs time, a pre-buffered signal is accepted and the next arm only changes on a real pull',()=>{
 const a=new ShortCourse(0),b=new ShortCourse(0),c=new ShortCourse(0)
 for(const q of [a,b,c]){
  assert.ok(swimKey(q,'Space'))
  assert.equal(q.mode,'count')
  assert.equal(q.result(readSwim()),undefined)
 }
 for(let i=0;i<398;i++){
  if(i===180)swimKey(a,'Space')
  if(i===296)swimKey(b,'Space')
  for(const q of [a,b,c])q.advance(dt)
 }
 assert.equal(a.falseStart,true);assert.equal(b.falseStart,false)
 assert.ok(a.me.launchTime>c.me.launchTime&&b.me.launchTime<.07)
 assert.ok(b.me.path>c.me.path&&c.me.path>a.me.path)
 assert.equal(b.side,'left')
 swimKey(b,'KeyK');assert.equal(b.me.strokes,0);assert.equal(b.misses,1)
 for(let i=0;i<16;i++)b.advance(dt)
 swimKey(b,'ArrowLeft');swimKey(b,'ArrowRight')
 assert.equal(b.me.strokes,1);assert.equal(b.side,'right')
 for(let i=0;i<50;i++)b.advance(dt)
 swimKey(b,'KeyD');assert.equal(b.me.strokes,2)
 swimKey(b,'ShiftLeft');assert.equal(b.me.gas,true)
 swimKey(b,'KeyL');assert.equal(b.me.gas,false)
 for(let i=0;i<4;i++)swimKey(b,'KeyV')
 assert.equal(b.camera,0);assert.ok(!swimKey(b,'Digit9'))
})

function runEvent(index:number,seed:number,plan:'pace'|'tired'|'miss'|'drift'='pace',hz=90){
 const a=new ShortCourse(index,seed),m=a.me,book=readSwim()
 let spent=false
 a.hit('push')
 for(let i=0;i<hz*190&&a.mode!=='over';i++){
  if(a.mode==='race'&&plan!=='drift'){
   if(!m.ready&&a.time>.173)a.hit('push')
   if(a.atWall&&!m.push&&a.wallIn<.214&&plan!=='miss')a.hit('push')
   if(m.catching&&a.next<.045){
    if(!m.spent&&!m.gas&&(a.distance-m.path<11||m.energy>.94||plan==='tired'))a.boost()
    if(plan!=='tired'&&m.gas&&m.energy<.49&&a.distance-m.path>11)a.boost()
    a.hit(a.side)
   }
   if(m.spent){spent=true;a.boost();assert.equal(m.gas,false)}
  }
  a.advance(1/hz)
  assert.equal(m.x,baths.x+laneX(mine));assert.equal(m.y,surface)
  assert.ok(m.energy>=0&&m.energy<=1&&m.path<=a.distance)
 }
 assert.equal(a.cues.filter(q=>q==='length').length,a.event.lengths-1)
 assert.equal(a.cues.filter(q=>q==='dive').length,a.event.lengths)
 assert.equal(a.cues.filter(q=>q==='go').length,1)
 assert.equal(a.cues.filter(q=>q==='end').length,1)
 assert.equal(a.cues.filter(q=>q==='catch').length,a.perfect)
 const r=a.result(book)!
 assert.equal(a.result(book),undefined)
 assert.equal(r.times.length,6)
 assert.ok(r.times.every(t=>t>6&&Number.isFinite(t)))
 assert.equal(r.splits.length,a.event.lengths)
 assert.equal(m.path,a.distance)
 assert.equal(r.rank,1+r.times.filter(t=>t<m.finish).length)
 assert.equal(book.starts[index],1)
 assert.equal(r.first,r.rank===1)
 assert.equal(book.times[index],r.time)
 assert.equal(book.streak,r.best)
 return {r,spent}
}
test('All six lanes finish at 30, 60, 90 and 120 Hz, with judged splits and single-use rewards',()=>{
 for(const hz of [30,60,90,120])for(const i of [0,1,2]){
  const {r}=runEvent(i,39013,'pace',hz)
  assert.equal(r.walls,r.splits.length-1)
  assert.equal(r.rank,1);assert.ok(r.perfect>=10*r.splits.length)
  assert.equal(r.mistakes,0)
  assert.ok(r.splits.every((n,j)=>n>(r.splits[j-1]||0)))
 }
 const {r}=runEvent(2,39013,'drift')
 assert.equal(r.rank,6)
 assert.equal(r.best,0);assert.equal(r.walls,0)
 assert.ok(r.time>106)
})
test('Saving energy in the middle lengths and preparing turns both matter over 100 m',()=>{
 const pace=runEvent(2,4737),tired=runEvent(2,4737,'tired'),miss=runEvent(2,4737,'miss')
 assert.ok(!pace.spent&&tired.spent)
 assert.ok(pace.r.time<tired.r.time)
 assert.ok(pace.r.time+2<miss.r.time)
 assert.equal(miss.r.walls,0)
 assert.deepEqual(pace,runEvent(2,4737))
})
test('Door, pause, invalid requests, retry, quit and full reward flow keep the pool reachable',()=>{
 const g=new Game(w),k=neutral()
 assert.ok(g.visitEast(katongEntry('#pool'),true))
 assert.equal(g.easternDoor?.key,'pool')
 g.use();assert.equal(g.east.page,'pool')
 g.startJob('splash',2)
 const old=g.swimRace!
 for(const i of [-1,NaN,1.3,3,7,Infinity])g.startJob('splash',i)
 g.startJob('splash',2,true);g.online=true;g.startJob('splash',0);g.online=false
 assert.equal(g.swimRace,old)
 g.reset();assert.notEqual(g.swimRace,old)
 assert.equal(g.swimRace?.course,2)
 g.stopJob()
 assert.ok(dist(g.p,bathDoor)<.01)
 const money=g.profile.money
 g.startJob('splash',1)
 const a=g.swimRace!,m=a.me
 a.start();a.boost()
 for(let i=0;i<7900&&g.swimRace;i++){
  if(a.mode==='race'){
   if(!m.ready&&a.time>.113)a.hit('push')
   if(m.catching&&a.next<.056)a.hit(a.side)
   if(a.atWall&&!m.push&&a.wallIn<.211)a.hit('push')
   if(m.gas&&m.energy<.33&&a.distance-m.path>11)a.boost()
  }
  g.update(k,dt)
 }
 const r=g.east.poolCard!
 assert.equal(g.swimRace,undefined)
 assert.equal(g.east.page,'medal')
 assert.equal(g.pausedFor,'east')
 assert.equal(r.event,1)
 assert.ok(r.prize>0&&r.record)
 for(let j=0;j<10;j++)g.update(k,dt)
 assert.equal(g.profile.money,money+r.prize)
 assert.deepEqual(g.profile.aquatic.starts,[0,1,0])
 assert.ok(g.autoSave&&dist(g.p,bathDoor)<.01)
 assert.equal(g.easternDoor?.key,'pool')
})
test('Imported swim cards cap totals, discard non-finite and impossible times, and roll minutes over',()=>{
 assert.deepEqual(readSwim({times:[-1,20.98137,Infinity],starts:[1.3,4,1e8],wins:[55,2,-5],turns:-1,streak:NaN}),
  {times:[0,20.981,0],starts:[1,4,99999],wins:[1,2,0],turns:0,streak:0})
 assert.equal(swimTime(59.997),'1′00.00')
 assert.equal(swimTime(0),'—')
 assert.equal(swimTime(12.518),'12.52')
})
