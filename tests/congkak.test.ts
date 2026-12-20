import assert from 'node:assert/strict'
import {test} from 'node:test'
import {RNG,dist} from '../src/math'
import {candidates,columnOf,fullBoard,market,moves,owner,paired,pickSeed,pitAt,sow,storeOf} from '../src/congkak'
import {dailySeed,readLedger,shellDay,ShellMatch} from '../src/shellMatch'
import {shellKey} from '../src/shellHUD'
import {World} from '../src/world'
import {Game} from '../src/game'
import {lodges,shellDoors} from '../src/townPlan'
import {katongEntry} from '../src/eastTravel'
import {neutral} from '../src/vehicles'
import {eastShelter} from '../src/eastLots'

test('Clockwise from the player’s right, skip the far store, relay, extra turn, capture and empty-row sweep',()=>{
 const b=fullBoard()
 assert.equal(pitAt(0,0),6);assert.equal(pitAt(0,6),0)
 assert.equal(pitAt(1,0),8);assert.equal(pitAt(1,6),14)
 for(const i of [0,1] as const)for(let j=0;j<7;j++){
  const h=pitAt(i,j)
  assert.equal(columnOf(h),j);assert.equal(owner(h),i)
  assert.equal(columnOf(paired(h)),j)
  assert.ok(!market(h));assert.ok(market(storeOf(i)))
 }
 for(const i of [NaN,-1,.6,7,8,15,16,998])assert.equal(sow(b,i),undefined)
 const first=sow(b,0,true)!
 assert.ok(first.replay);assert.equal(first.board.turn,0)
 assert.equal(first.gain,1);assert.equal(first.relays,0)
 assert.deepEqual(first.steps.map(j=>j.to),[-1,1,2,3,4,5,6,7])
 const long=sow(b,5,true)!
 assert.ok(long.relays>=1)
 assert.equal(long.steps.filter(t=>t.to===15).length,0)
 assert.deepEqual(b,fullBoard())
 b.pits[3]=1;b.pits[4]=0;b.pits[10]=13
 const take=sow(b,3,true)!
 assert.equal(take.capture,14);assert.equal(take.board.pits[4],0);assert.equal(take.board.pits[10],0)
 assert.equal(take.board.pits[7],14);assert.equal(take.board.turn,1)
 b.pits[10]=0
 assert.equal(sow(b,3)!.capture,0)
 const ending=fullBoard()
 for(let i=0;i<6;i++)ending.pits[i]=0
 ending.pits[6]=1;ending.pits[7]=48
 const fin=sow(ending,6,true)!
 assert.equal(fin.board.closed,true);assert.equal(fin.replay,false)
 assert.equal(fin.board.pits[7],49);assert.equal(fin.board.pits[15],49)
 assert.deepEqual(moves(fin.board),[])
})

test('Conservation after each deposit, including captures, passes and the final sweep across 160 complete games',()=>{
 for(let seed=1;seed<=160;seed++){
  let b=fullBoard()
  const rng=new RNG(seed*59811)
  for(let turn=0;turn<120&&!b.closed;turn++){
   const i=turn%9===0?pickSeed(b,seed%3,rng):rng.pick(moves(b))
   const q=sow(b,i,true)!,p=b.pits.slice()
   assert.ok(q.steps.length<1960)
   let hand=0
   for(const s of q.steps){
    if(s.from<0)hand-=s.n
    else p[s.from]-=s.n
    if(s.to<0)hand+=s.n
    else p[s.to]+=s.n
    assert.ok(hand>=0&&p.every(v=>v>=0))
    assert.equal(p.reduce((a,b)=>a+b,hand),98)
   }
   assert.equal(hand,0)
   assert.deepEqual(p,q.board.pits)
   assert.equal(q.gain,p[storeOf(b.turn)]-b.pits[storeOf(b.turn)])
   b=q.board
  }
  assert.ok(b.closed);assert.equal(b.pits[7]+b.pits[15],98)
 }
})
test('One best hand in every Singapore-day puzzle, repeatable with no clock or locale dependency',()=>{
 const last=Date.UTC(2025,5,21,15,59,59,999)
 assert.equal(shellDay(last)+1,shellDay(last+1))
 for(let d=19000;d<22650;d++){
  const q=dailySeed(d)
  const list=moves(q.b)
  assert.ok(list.length>=3)
  const winners=list.filter(n=>sow(q.b,n)!.gain===q.target)
  assert.deepEqual(winners,[q.best])
  assert.equal(q.target,Math.max(...list.map(n=>sow(q.b,n)!.gain)))
  assert.equal(q.b.pits.reduce((a,b)=>a+b),98)
  if(d%167===0)assert.deepEqual(dailySeed(d),q)
 }
})
function finish(a:ShellMatch,rate=90){
 const rng=new RNG(4687)
 for(let j=0;j<240*rate&&!a.finished;j++){
  if(a.ready)a.choose(pickSeed(a.board,1,rng))
  a.tick(1/rate)
  assert.equal(a.hand+a.table.reduce((s,n)=>s+n),98)
  assert.ok(a.hand>=0&&a.table.every(n=>n>=0))
  a.sounds.length=0
 }
 assert.ok(a.finished)
 const ledger=readLedger(),out=a.finish(ledger)!
 assert.equal(a.finish(ledger),undefined)
 assert.ok(!a.ready)
 return {out,ledger}
}
test('A single legal turn can be rewound across AI moves. Animation speed, help and pauses preserve the board',()=>{
 const a=new ShellMatch(1,568)
 a.suggest();assert.equal(a.hint,candidates(a.board,3)[0].i)
 assert.equal(shellKey(a,'Enter'),'pit'+a.hint)
 const b=a.board
 a.choose(3);assert.equal(a.moving,true)
 assert.equal(a.choose(4),false)
 a.help();a.tick(200);assert.equal(a.step,0);a.help()
 for(let i=0;i<4000&&!a.ready;i++)a.tick(1/60)
 assert.ok(a.ready&&a.turns>=2)
 const after=a.board,turns=a.turns
 a.undo()
 assert.deepEqual(a.board,b)
 assert.equal(a.turns,0)
 assert.ok(a.helped)
 a.choose(3);a.pace();a.pace()
 for(let i=0;i<4000&&!a.ready;i++)a.tick(1/60)
 assert.deepEqual(a.board,after);assert.equal(a.turns,turns)
 assert.equal(a.speed,9);a.pace();assert.equal(a.speed,1)
 const m=new ShellMatch(4,478),n=new ShellMatch(9,478)
 m.pace();m.pace()
 m.suggest();assert.equal(m.hint,-1)
 assert.deepEqual(finish(m,30),finish(n,120))
})

test('Both covered tables pay a shared daily prize only once and leave the player at a reachable door',()=>{
 const w=new World(),g=new Game(w)
 assert.ok(g.visitEast(katongEntry('#congkak'),true))
 assert.equal(g.easternDoor?.key,'seeds')
 g.use();assert.equal(g.east.page,'seeds')
 const before=g.profile.money
 for(const id of [3,8]){
  g.startJob('congkak',id)
  const a=g.congkak!
  assert.ok(eastShelter(g.p))
  assert.equal(g.p.mode,'foot')
  assert.ok(!w.inside(g.p,.28))
  assert.equal(g.interact,'')
  assert.ok(dist(g.p,lodges[a.venue])<3)
  const q=dailySeed(a.day)
  a.suggest();assert.equal(a.hint,-1)
  g.startJob('congkak',10);assert.equal(g.congkak,a)
  g.startJob('congkak',-1);assert.equal(g.congkak,a)
  g.startJob('congkak',1.4);assert.equal(g.congkak,a)
  assert.ok(a.choose(q.best))
  for(let i=0;i<1203&&!a.score;i++)g.update(neutral(),1/90)
  assert.equal(a.score?.winner,0)
  assert.equal(g.profile.money,before+270)
  assert.equal(g.profile.cowries.solved,1)
  assert.equal(a.score?.reward,id===3?270:0)
  g.stopJob()
  assert.ok(dist(g.p,shellDoors[a.venue])<.1)
  assert.equal(g.easternDoor?.i,a.venue)
 }
 const friend=new ShellMatch(4,556)
 const r=finish(friend)
 assert.equal(r.out.reward,0);assert.equal(r.ledger.friends,1)
 const bad=readLedger({won:[500,3,1],played:[0,1,NaN],high:[-1,111,1.9],day:-50})
 assert.deepEqual(bad.won,[0,1,0]);assert.deepEqual(bad.high,[0,98,1])
 assert.equal(bad.day,0)
})
