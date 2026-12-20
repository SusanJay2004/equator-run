import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {neutral} from '../src/vehicles'
import {World} from '../src/world'
import {dist} from '../src/math'
import {courtsEast,shuttleDoors} from '../src/townPlan'
import {katongEntry} from '../src/eastTravel'
import {Rally,rallyLog} from '../src/rally'
import {rallyKey} from '../src/rallyKeys'

const w=new World(),dt=1/90
const door=katongEntry('#shuttle')
test('Entering the club on foot, trying a game on each court and returning to the same playable door',()=>{
 const g=new Game(w)
 assert.ok(door>=0&&g.visitEast(door,true))
 assert.equal(g.easternDoor?.key,'court')
 assert.equal(courtsEast.length,3)
 assert.match(g.interact,/羽毛球/)
 g.use();assert.equal(g.pausedFor,'east');assert.equal(g.east.page,'court')
 for(let i=0;i<6;i++){
  g.startJob('shuttle',i)
  const q=g.rally!
  assert.equal(g.pausedFor,null)
  assert.equal(q.id,i%3)
  assert.equal(q.pair,i>=3)
  assert.ok(!g.visitEast(door,true))
  assert.equal(g.interact,'')
  g.use();assert.equal(q.orders[0]?.kind,'drop')
  for(let frame=0;frame<50;frame++)g.update(neutral(),dt)
  assert.equal(q.phase,'play')
  assert.ok(g.events.some(ev=>ev.volley==='serve'))
  assert.equal(g.p.mode,'foot')
  assert.ok(dist(g.p,courtsEast[q.id])<8)
  g.reset()
  assert.notEqual(g.rally,q)
  assert.equal(g.rally?.mode,i)
  assert.deepEqual(g.rally?.score,[0,0])
  g.stopJob()
  assert.ok(dist(g.p,shuttleDoors[q.id])<.02)
  assert.equal(g.easternDoor?.key,'court')
  assert.equal(g.easternDoor?.i,q.id)
  assert.ok(!w.inside(g.p,.28))
 }
 assert.deepEqual(g.profile.swings,rallyLog())
})
test('Invalid court ids, group requests and the online guard cannot interrupt the current match',()=>{
 const g=new Game(w)
 g.startJob('shuttle',2)
 const old=g.rally!
 for(const i of [NaN,-1,.5,6,77,Number.POSITIVE_INFINITY])g.startJob('shuttle',i)
 g.startJob('shuttle',1,true)
 assert.equal(old,g.rally)
 g.online=true
 g.startJob('shuttle',0)
 assert.equal(old,g.rally)
})
test('Paired players hold opposite directions, use different strokes and switch views independently from the court logic',()=>{
 const a=new Rally(3)
 const down=new Set(['KeyA','KeyW','ArrowRight','ArrowDown'])
 const key=(k:string)=>rallyKey(a,k,(code)=>Number(down.has(code)))
 key('KeyV');key('KeyQ');assert.equal(a.camera,1);assert.equal(a.manual,false)
 assert.ok(!key('Numpad2'))
 assert.ok(key('KeyJ'))
 assert.deepEqual(a.orders[0],{kind:'clear',x:-1,z:1,t:0})
 for(let j=0;j<19;j++)a.advance(dt)
 assert.equal(a.receiver,1)
 assert.ok(!key('KeyL'))
 assert.ok(key('Digit2'))
 assert.deepEqual(a.orders[1],{kind:'drop',x:1,z:-1,t:a.age})
 assert.ok(key('Numpad3'));assert.equal(a.orders[1]?.kind,'smash')
 key('KeyV');key('KeyV');assert.equal(a.camera,0)
 const solo=new Rally(1)
 rallyKey(solo,'KeyQ',()=>0);assert.equal(solo.manual,true)
 assert.ok(!rallyKey(solo,'Digit1',()=>0))
 assert.ok(rallyKey(solo,'Space',()=>0))
 for(let i=0;i<53;i++){solo.setAxes(0,-1,0);solo.advance(dt)}
 assert.ok(solo.players[0].x<0)
})
function fullMatch(g:Game,mode:number){
 const money=g.profile.money
 g.startJob('shuttle',mode)
 const a=g.rally!,k=neutral()
 for(let i=0;g.rally&&i<48000;i++){
  if(a.phase==='point')a.next()
  const h=a.receiver
  if(a.ready&&(h===0||a.pair)&&!a.orders[h]){
   const goal=a.players[1-h],aim=goal.x>0?-1:1
   const kind=a.power>1.921?'smash':goal.z*(h===1?-1:1)<-3.97?'drop':'clear'
   if(a.phase==='serve'||a.age>(a.plan?.contact(kind)??0)-.096)a.queue(h,kind,aim,0)
  }
  g.update(k,dt)
 }
 assert.ok(!g.rally)
 const result=g.east.match!
 assert.equal(g.pausedFor,'east');assert.equal(g.east.page,'award')
 assert.equal(g.profile.money,money+result.reward)
 assert.ok(g.autoSave)
 assert.equal(result.id,mode%3)
 assert.equal(result.history.length,result.score[0]+result.score[1])
 assert.deepEqual(result.score,a.score)
 assert.ok(dist(g.p,shuttleDoors[result.id])<.02)
 for(let j=0;j<10;j++)g.update(k,dt)
 assert.equal(g.profile.money,money+result.reward)
 return result
}
test('A full match pays once, a friend match records no cash, and the next visitor gets their own log',()=>{
 const g=new Game(w)
 const r=fullMatch(g,0)
 assert.equal(r.winner,0)
 assert.ok(r.first&&r.reward>=736)
 assert.equal(g.profile.swings.games[0],1)
 assert.ok(g.profile.swings.best[0]>0)
 const prev={...g.profile.swings,pair:1}
 const q=fullMatch(g,4)
 assert.ok(q.pair&&!q.first&&q.reward===0)
 assert.deepEqual(g.profile.swings,prev)
 const clean=new Game(w)
 assert.deepEqual(clean.profile.swings,rallyLog())
})
test('Stale score sheets and oversized local scores are sanitised on read',()=>{
 assert.deepEqual(rallyLog({games:[-1,5.91,Infinity],won:[3,9,0,2],best:[14,-1,NaN],smash:5013,clean:344,pair:-5}),
  {games:[0,5,0],won:[0,5,0],best:[14,0,0],smash:520,clean:7,pair:0})
})
