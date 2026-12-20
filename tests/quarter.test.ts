import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Quarter,box,strips,line,lane,readDash,type RunEvent} from '../src/quarter'
import {World,water} from '../src/world'
import {Driver,modelsForSale} from '../src/vehicles'
import {dist,offset} from '../src/math'
import {cleanProfile,readProfile} from '../src/save'
const order={model:0,power:0,color:2,finish:1367}
function simulate(q:Quarter,hz:number,how='perfect'){
 q.click(.464)
 if(how==='fault')q.click()
 for(let i=0;i<45*hz&&!q.completed;i++){
  q.update(1/hz)
  if(how==='idle')continue
  if(q.phase==='launch'&&q.t>=.17)q.click()
  if(q.phase==='pull'&&q.a.ratio>(how==='early'?.47:.86)&&!q.a.maxGear)q.click()
  if(q.phase==='stop'&&q.a.error>=-1)q.click()
 }
 assert.equal(q.phase,'result')
 return q
}
test('All lanes, launch positions and stopping distances stay on a drivable, level street',()=>{
 const w=new World()
 for(const r of strips)for(const side of [-1,1])for(let j=-2;j<box+43;j+=.67){
  const a=offset(r,r.yaw,j,side*lane)
  assert.ok(!water(a.x,a.z));assert.ok(w.canStand(a,1.46));assert.ok(w.ground(a)<=.001)
 }
})
test('All 96 model, course and power choices reach gold under human reaction delay and manual shift rules',()=>{
 const p=new Driver({x:0,y:0,z:0,yaw:0})
 for(const model of modelsForSale)for(let power=0;power<4;power++)for(let track=0;track<3;track++){
  const setup={...order,model,power,finish:model===9?0:order.finish}
  const q=simulate(new Quarter(setup,track),30)
  assert.ok(q.gold,carspec(model,power,track)+' score '+q.a.score+' brake '+q.a.error)
  assert.equal(q.a.perfect,5)
  assert.ok(q.a.hundred>1.4&&q.a.hundred<q.a.time)
  assert.ok(q.a.trap>105&&q.a.trap<300)
  assert.ok(q.a.reaction>=.17&&q.a.reaction<.206)
  const finish=q.replay(true)!
  assert.ok(Math.abs(finish.a-line)<.012)
  q.a.pose(p,-1,q.t,.016,finish)
  const s=strips[q.track]
  assert.ok(dist(p,offset(s,s.yaw,line,-lane))<.012)
  const link=q.invite,tape=readDash(link)
  assert.ok(tape&&link.length<60,link)
  assert.deepEqual(tape.order,setup)
  assert.equal(tape.time,q.a.time)
  const replay=simulate(new Quarter({...setup,color:1},track,undefined,tape),47)
  assert.equal(replay.b.time,q.a.time)
  assert.equal(replay.b.trap,q.a.trap)
 }
})
const carspec=(m:number,p:number,t:number)=>[m,p,t].join('/')
test('Manual early shifts, a red light and a missed launch change timing and prevent unearned gold',()=>{
 const q=simulate(new Quarter(order,1),90)
 const r=simulate(new Quarter(order,1),90,'fault')
 assert.equal(r.invite,'')
 assert.ok(r.a.red&&!r.gold);assert.ok(Math.abs(r.a.score-r.a.time-.68)<1e-8)
 const a=simulate(new Quarter(order,1),90,'early')
 assert.ok(a.a.early>0);assert.ok(a.a.score>q.a.score+.3)
 const idle=simulate(new Quarter(order,1),90,'idle')
 assert.equal(readDash(idle.invite)?.time,idle.a.time)
 assert.equal(idle.a.perfect,0);assert.ok(idle.a.late>=4)
 assert.ok(!idle.gold);assert.ok(idle.a.final<box+40.5)
 const p=cleanProfile();r.settle(p)
 assert.equal(r.record,false);assert.equal(p.stripTimes[r.key],0);assert.deepEqual(p.stripGold,[])
})
test('Drag links accept just a bounded vehicle setup, launch, brake and feasible gear changes',()=>{
 const ok=simulate(new Quarter(order,0),60).invite
 const fields=ok.slice(8).split('.')
 for(const invalid of ['',ok+'Z',ok+' ',ok.replace('#dash=1','#dash=9'),'#dash=1.0.0.0.0.0.0.0.0',ok+'.zzzz']){
  assert.equal(readDash(invalid),undefined)
 }
 for(const [i,value] of [[0,'3'],[1,'6'],[1,'8'],[2,'4'],[3,'c'],[4,'1kw'],[5,'zz'],[6,'2'],[7,'5'],[8,fields[7]]] as const){
  const f=fields.slice();f[i]=value
  assert.equal(readDash('#dash=1.'+f.join('.')),undefined)
 }
})
test('A gold certificate pays once per course, records the fastest finish and never purchases a loan',()=>{
 const p=cleanProfile()
 const buy=(track:number)=>simulate(new Quarter({...order,model:3,power:2},track),60)
 const q=buy(1)
 assert.ok(q.settle(p));assert.equal(q.prize,280);assert.equal(q.settle(p),false)
 const r=buy(1)
 assert.equal(r.settle(p),false);assert.equal(r.prize,0);assert.equal(r.record,false)
 const o=buy(2)
 assert.ok(o.settle(p));assert.equal(o.prize,80)
 assert.equal(p.money,1960);assert.deepEqual(p.unlocked,[0])
 const b=readProfile(JSON.stringify(p))
 assert.deepEqual(b.stripGold,[13,23]);assert.deepEqual(b.stripTimes,p.stripTimes)
 assert.equal(b.stripTimes[13],Math.round(q.a.time*1000))
 const tamper=readProfile(JSON.stringify({...p,stripTimes:[123,-5,1e11,'bad',23013],stripGold:[0,-1,1,2,3,4,4,9,30,60]}))
 assert.deepEqual(tamper.stripGold,[4]);assert.equal(tamper.stripTimes.filter(Boolean).length,1)
 const old=readProfile(JSON.stringify({...p,stripGold:null,stripTimes:null}))
 assert.equal(old.stripTimes.length,30);assert.deepEqual(old.stripGold,[])
})
test('Tree, engine and photo replay obey pause and deliver one finish per run',()=>{
 const events:RunEvent[]=[]
 const q=new Quarter(order,0,e=>events.push(e))
 q.paused=true;q.click();q.update(.1);assert.equal(q.clock,0)
 q.paused=false;simulate(q,45)
 assert.deepEqual(events.filter(e=>e==='tree'||e==='go'),['tree','tree','tree','go'])
 assert.equal(events.filter(e=>e==='line').length,1)
 assert.equal(events.filter(e=>e==='done').length,1)
 assert.equal(events.filter(e=>e==='perfect').length,5)
 const t=q.t,frame=q.replay()
 q.paused=true;q.click();q.update(.1)
 assert.deepEqual(frame,q.replay());assert.equal(q.t,t)
 q.paused=false;q.update(.16);assert.equal(q.t,t)
 assert.notDeepEqual(q.replay(),frame)
})
