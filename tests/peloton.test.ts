import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Peloton,readPeloton,veloMark,startFlag,length,races} from '../src/peloton'
import {cycleModel,neutral,Driver,Input} from '../src/vehicles'
import {Legs} from '../src/pedals'
import {cycleZ} from '../src/marinePark'

const dt=1/90
function run(id:number,drive:(a:Peloton,p:Driver,k:Input)=>void,rate=90){
 const a=new Peloton(id,4),p=new Driver(veloMark(startFlag,1)),book=readPeloton()
 p.model=cycleModel
 const k={...neutral(),gas:1},cues:string[]=[]
 for(let frame=0;frame<149*rate;frame++){
  drive(a,p,k)
  const event=a.tick(p,k,1/rate)
  if(event)cues.push(event)
  if(a.time<0){
   assert.equal(p.speed,0);assert.equal(a.self.s,0)
  }
  assert.ok(p.boost>=0&&p.boost<=100)
  assert.ok(Number.isFinite(p.yaw+p.roll+p.wheel+p.legs.cadence+p.legs.angle))
  assert.ok(Math.abs(p.z-cycleZ(p.x))<2.59)
  for(const x of a.group)for(const y of a.group){
   if(x.id>=y.id||x.s>=length||y.s>=length)continue
   assert.ok(Math.abs(x.s-y.s)>1.86||Math.abs(x.lane-y.lane)>.765,
    'overlap at '+a.time+' '+x.id+' '+y.id)
  }
  if(a.finished)break
 }
 assert.ok(a.finished)
 const r=a.result(book)!
 const saved=JSON.stringify(book)
 assert.equal(a.result(book),undefined)
 assert.equal(JSON.stringify(book),saved)
 assert.equal(cues.filter(c=>c==='go').length,1)
 return {a,p,r,cues,book}
}
test('cadence uses road gearing, air resistance, drafting and finite sprint reserves',()=>{
 function train(grade=0,draft=0,boost=false){
  let speed=0,recover=100
  const legs=new Legs(),k={...neutral(),gas:1,boost}
  for(let i=0;i<90*32;i++){
   const r=legs.drive(speed,k,dt,recover,0,false,grade,0,draft)
   speed=r.v;recover=r.bar
  }
  return {speed,legs,recover}
 }
 const flat=train(),boost=train(0,0,true)
 assert.ok(flat.speed>10&&flat.speed<12&&flat.legs.cadence>72&&flat.legs.cadence<102)
 assert.ok(train(.049).speed<flat.speed*.73)
 assert.ok(train(0,1).speed>flat.speed*1.09)
 assert.ok(boost.recover<.3&&boost.legs.fatigue)
 assert.equal(boost.legs.drive(9,{...neutral(),gas:1,boost:true},dt,1,0,false).sprint,false)
 boost.legs.drive(9,{...neutral(),gas:1},dt,12,0,false)
 assert.equal(boost.legs.drive(9,{...neutral(),gas:1,boost:true},dt,12,0,false).sprint,true)
})
test('time trial rewards paced sprint intervals and saved bests',()=>{
 const steady=run(0,()=>{})
 assert.equal(steady.r.stars,1)
 const {a,r,book}=run(0,(a,p,k)=>{k.boost=!p.legs.fatigue&&(a.time<5.15||a.time%5.34<.912&&a.self.s<687)})
 assert.equal(r.stars,3)
 assert.ok(r.personal&&r.won&&r.time>60000&&r.time<65280)
 assert.equal(book.best[0],r.time);assert.equal(r.lines.length,1)
 assert.equal(r.kit,4)
 assert.equal(a.delta,0)
})
test('headwind pursuit awards the third star for an actual draft and pass',()=>{
 const {r,book}=run(1,(a,p,k)=>{
  const s=a.self.s,h=141,leader=a.group[1]
  k.boost=!p.legs.fatigue&&(s>h&&s<h+115||s>601)
  k.steer=s<h?Math.sign(leader.lane-a.self.lane)*.87:s<h+42?Math.sign(-leader.lane):0
 })
 assert.equal(r.rank,1)
 assert.ok(r.draft>=5.9&&book.draft>=59)
 assert.equal(r.stars,3)
 assert.equal(r.cards[0].name,'林岚')
})
test('green jersey resolves three sprints and a double finish including trailing riders',()=>{
 const {a,r,cues,book}=run(2,(a,p,k)=>{k.boost=!p.legs.fatigue&&(a.time<8||a.delta<42)})
 assert.equal(r.points,25);assert.equal(r.stars,3)
 assert.equal(book.points,25);assert.equal(cues.filter(c=>c==='score').length,3)
 assert.equal(r.cards.reduce((s,q)=>s+q.points,0),55)
 assert.ok(a.group.some(q=>q.s<length-14))
 for(const q of a.group){
  assert.equal(q.crossed.length,4)
  assert.ok(q.crossed.every((t,i,ts)=>i===0||ts[i-1]<t))
  assert.equal(q.points,q.crossed.reduce((s,t,i)=>s+([5,3,2,1,0,0][a.group.filter(b=>b.crossed[i]<t).length])*(i===3?2:1),0))
 }
 assert.deepEqual(r.cards.map(c=>c.rank),[1,2,3,4,5,6])
})
test('lane changes, pack bunching and hard braking cannot cross wheels even at variable step sizes',()=>{
 for(const rate of [20,30,60,90,144]){
  const {a,r}=run(2,(a,p,k)=>{
   k.brake=a.time%17>16.4
   k.boost=a.time%20>12&&!p.legs.fatigue
   k.steer=Math.sign(Math.sin(a.time*4.64))
  },rate)
  assert.equal(r.cards.reduce((s,q)=>s+q.points,0),55)
  assert.ok(r.time>62000&&a.index===4)
 }
})
test('DNF cannot mint cash or overwrite the book, malformed records are bounded',()=>{
 for(let id=0;id<races.length;id++){
  const {r,cues,book}=run(id,(_a,_p,k)=>{k.gas=0})
  assert.equal(cues.at(-1),'timeout');assert.equal(r.reward,0);assert.equal(r.stars,0);assert.equal(r.time,0)
  assert.deepEqual(book,readPeloton())
 }
 assert.deepEqual(readPeloton({kit:77,best:[-1,Infinity,NaN],stars:[1,7],draft:5.8,points:711}),
  {kit:5,best:[0,0,0],stars:[1,3,0],runs:[0,0,0],draft:6,points:25})
})
