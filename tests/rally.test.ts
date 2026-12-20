import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RNG,dist} from '../src/math'
import {BirdFlight,baseline,inCourt,post,serviceLine,singles,strike,tape} from '../src/shuttle'
import {Rally,rallyLog} from '../src/rally'

const dt=1/90
test('doubles posts, low centre, legal lines and diagonal short service',()=>{
 assert.equal(tape(0),1.524);assert.equal(tape(post),1.55)
 for(const j of [-1,1]){
  assert.ok(inCourt({x:singles*j,z:-baseline}))
  assert.ok(!inCourt({x:(singles+.00001)*j,z:baseline}))
 }
 const origin={x:.79,z:2.672,y:1.1}
 const shot=(x:number,z:number,d=1.71)=>new BirdFlight(origin,{x,z},d,.128,true)
 assert.equal(shot(-2,-serviceLine).judge(0),'in')
 assert.equal(shot(-2,-1.97).judge(0),'short')
 assert.equal(shot(.194,-3).judge(0),'short')
 assert.equal(shot(-2.591,-4).judge(0),'out')
 assert.equal(shot(-1,-4,.44).judge(0),'net')
})
test('analytic shuttle descends and slows, reaches the exact same line with wind and different effort',()=>{
 const a={x:1.97,y:1.663,z:-4.759},b={x:-2.456,z:5.97}
 for(const t of [.67,1.46,2.147]){
  const f=new BirdFlight(a,b,t,.238)
  const start=f.at(0),end=f.at(t)
  assert.deepEqual(start,a)
  assert.ok(dist(end,b)<.00001&&end.y<.00001)
  assert.ok(Math.abs(f.at(f.cross).z)<.0001)
  assert.ok(dist(start,f.at(.01))>dist(end,f.at(t-.01))*3)
  assert.ok(f.peak<f.meet&&f.meet<=f.last&&f.last<t)
  const prev=f.at(f.last-.016)
  assert.ok(prev.y>f.at(f.last).y)
 }
})
test('clear, drop and smash give distinct angles and flight times, low late smashes clip the tape',()=>{
 const play=(kind:'clear'|'drop'|'smash',y=2.274)=>strike({x:-1,y,z:4.58},{side:0,aim:1,deep:0,quality:.923,wind:.476,serve:false,kind},new RNG(4764))
 const clear=play('clear'),net=play('drop'),power=play('smash')
 assert.ok(clear.high>4&&net.high<3.1&&power.speed>39)
 assert.ok(clear.duration>net.duration&&net.duration>power.duration)
 assert.ok(clear.end.z< -5&&net.end.z> -2)
 assert.equal(power.judge(0),'in')
 assert.equal(play('smash',.87).judge(0),'net')
})
function playGame(mode:number,seed:number,timing:'optimal'|'early'|'late',hz=90,film=false){
 const a=new Rally(mode,seed),log=rallyLog(),visits:number[]=[]
 for(let frame=0;frame<460*hz&&a.phase!=='done';frame++){
  if(a.phase==='point'){
   if(film&&!visits.length){
    const before=a.score.slice(),n=a.count
    assert.ok(a.replayPoint());assert.ok(a.replay)
    for(let j=0;j<18;j++){
     const view=a.picture();assert.ok(view.pair.length===2)
     assert.ok(Number.isFinite(view.ball.x+view.ball.y+view.ball.z))
     assert.equal(a.queue(0,'drop'),false)
     a.advance(1/hz)
    }
    if(a.replay)a.replayPoint()
    assert.equal(a.count,n);assert.deepEqual(a.score,before)
   }
   visits.push(a.lastWin)
   a.next()
  }
  const s=a.receiver
  if(a.ready&&(s===0||a.pair)&&!a.orders[s]){
   const target=a.players[1-s]
   const kind=a.power>1.921?'smash':target.z*(s===0?1:-1)<-3.97?'drop':'clear'
   const ideal=(a.plan?.contact(kind)??0)-.09
   if(a.phase==='serve'||a.age>(timing==='late'?1.31:timing==='early'?.227:ideal))
    a.queue(s,kind,target.x>0?-1:1,0)
  }
  a.advance(1/hz)
  assert.ok(a.players.every(q=>q.energy>=0&&q.energy<=1&&Math.abs(q.z)>=.47))
  assert.ok(a.ball.y>=0&&Number.isFinite(a.ball.z))
 }
 assert.equal(a.phase,'done')
 const card=a.result(log)!
 assert.deepEqual(card.history,visits)
 assert.ok(card.score[card.winner]>=a.target&&card.score[card.winner]<=a.target+2)
 assert.ok(Math.abs(card.score[1]-card.score[0])>=2||card.score[card.winner]===a.target+2)
 assert.deepEqual(rallyLog(log),log)
 const json=JSON.stringify(log)
 assert.equal(a.result(log),undefined)
 assert.equal(json,JSON.stringify(log))
 return {card,log}
}
test('precise footwork and placement can beat all three residents, watching a replay never changes the result',()=>{
 for(let id=0;id<3;id++){
  const result=playGame(id,713689,'optimal')
  assert.equal(result.card.winner,0);assert.equal(result.log.won[id],1)
  assert.ok(result.card.reward>=736)
  assert.deepEqual(playGame(id,713689,'optimal',90,true),result)
 }
})
test('early returns, very late swings and direct two-player matches end with bounded scores and distinct saves',()=>{
 const late=playGame(2,44,'late')
 assert.equal(late.card.winner,1)
 for(const rate of [30,60,90,120]){
  const match=playGame(4,2550612,'early',rate,rate===90)
  assert.equal(match.card.reward,0)
  assert.equal(match.log.pair,1)
  assert.deepEqual(match.log.won,[0,0,0])
 }
})
test('rallies require serving on the right side, and cannot silently reassign a queued service',()=>{
 const a=new Rally(0)
 assert.ok(!a.queue(1,'clear'))
 assert.ok(a.queue(0,'smash'));assert.equal(a.orders[0]?.kind,'clear')
 for(let t=0;t<36;t++){a.queue(0,'drop');a.advance(dt)}
 assert.equal(a.hitter,0);assert.equal(a.phase,'play')
 assert.equal(a.stroke,'clear');assert.equal(a.receiver,1)
 assert.equal(a.result(rallyLog()),undefined)
})
