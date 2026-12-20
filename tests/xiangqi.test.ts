import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,initialBoard,legalMoves,applyMove,undoMove,red,black,Side,other,position,moveId,fromSquare,toSquare,square,notation,threatened} from '../src/xiangqi'
import {analyse} from '../src/xiangqiSearch'
import {readChess,TableGame,chessID,regulars,tableSites,tableNear} from '../src/teaHouse'
import {attack,checkingMoves,defend,studies,studyBoard} from '../src/studies'
import {scoreCode,readScore,decodeScore} from '../src/scorebook'
import {World} from '../src/world'
import {Game} from '../src/game'
import {dist} from '../src/math'
import {readProfile} from '../src/save'
import {neutral} from '../src/vehicles'

const move=(x:number,y:number,a:number,b:number)=>moveId(square(x,y),square(a,b))
const fresh=()=>new Match()
const simple=(...q:number[][])=>position([[3,9,1],[5,0,-1],...q])
const solve=(p:TableGame,m:number)=>{
 assert.equal(p.select(fromSquare(m)),true)
 assert.equal(p.select(toSquare(m)),true)
}
const tick=(a:TableGame,n=99)=>{for(let i=0;i<n;i++)a.tick(1/90)}
test('Opening move counts, mirrored side, captures and mutation-free undo through four plies',()=>{
 const start=initialBoard(),b=start.slice()
 const count=(d:number,s:Side):number=>{
  const l=legalMoves(b,s)
  if(d===1)return l.length
  let n=0
  for(const m of l){
   const t=applyMove(b,m)
   n+=count(d-1,other(s))
   undoMove(b,m,t)
  }
  return n
 }
 assert.deepEqual([1,2,3,4].map(i=>count(i,red)),[44,1920,79666,3290240])
 assert.equal(count(2,black),1920)
 assert.deepEqual(legalMoves(b,red,true).sort(),[move(1,7,1,0),move(7,7,7,0)].sort())
 assert.deepEqual(b,start)
})
test('River, eyes, legs, palace and soldiers on both banks',()=>{
 const has=(b:Int8Array,p:number[],s:Side=red)=>legalMoves(b,s).includes(move(p[0],p[1],p[2],p[3]))
 const b=simple([4,5,3],[5,6,7],[0,4,7],[2,4,-7],[3,5,-7],[7,5,4],[7,4,7],[4,8,2])
 for(const p of [[4,5,6,7],[4,5,2,3],[5,6,4,6],[5,6,5,7],[0,4,0,5],[7,5,8,3],[7,5,6,3],[4,8,4,9],[3,9,2,9]])assert.equal(has(b,p),false,p.join())
 for(const p of [[4,5,2,7],[0,4,1,4],[5,6,5,5],[7,5,5,4],[4,8,5,9],[3,9,3,8]])assert.equal(has(b,p),true,p.join())
 assert.equal(has(b,[2,4,1,4],black),false)
 assert.equal(has(b,[3,5,2,5],black),true)
 assert.equal(has(b,[2,4,2,5],black),true)
})
test('A flying general, cannon screens and horse checks constrain legal evasions',()=>{
 const b=position([[4,0,-1],[4,9,1],[4,5,5]])
 assert.equal(legalMoves(b,red).includes(move(4,5,3,5)),false)
 assert.equal(legalMoves(b,red).includes(move(4,5,4,4)),true)
 const c=simple([0,7,6],[0,6,-7],[0,3,-5],[0,0,-4])
 assert.deepEqual(legalMoves(c,red,true,square(0,7)),[move(0,7,0,3)])
 assert.equal(threatened(simple([3,3,-6]),red),false)
 assert.equal(threatened(simple([3,3,-6],[3,6,7]),red),true)
 assert.equal(threatened(simple([3,3,-6],[3,6,7],[3,5,-7]),red),false)
 assert.equal(threatened(simple([5,8,-4]),red),true)
 assert.equal(threatened(simple([5,8,-4],[4,8,2]),red),false)
})
test('Traditional notation counts from each side, distinguishes stacked pieces, and survives takeback',()=>{
 const a=fresh()
 assert.equal(a.play(move(1,7,4,7)),true)
 assert.equal(a.last.word,'炮八平五')
 assert.equal(a.play(move(7,0,6,2)),true)
 assert.equal(a.last.word,'马８进７')
 assert.equal(a.play(move(2,4,7,9)),false)
 assert.ok(a.undo()&&a.undo()&&!a.undo())
 assert.deepEqual(a,fresh())
 const b=simple([0,4,5],[0,5,5])
 assert.equal(notation(b,move(0,4,0,1)),'前车进三')
 assert.equal(notation(b,move(0,5,1,5)),'后车平八')
})
test('Stalemate loses, no attacking material draws, and the checking side loses a perpetual',()=>{
 const a=new Match(position([[4,0,-1],[3,9,1],[3,3,5],[5,3,5],[0,1,5]]),black)
 assert.deepEqual(a.result,{kind:'stalemate',winner:1})
 assert.equal(new Match(simple([3,0,-2],[5,9,2])).result?.kind,'bare')
 const b=new Match(position([[4,0,-1],[3,9,1],[5,2,5],[3,6,7]]))
 for(let k=0;k<2;k++)for(const m of [move(5,2,4,2),move(4,0,5,0),move(4,2,5,2),move(5,0,4,0)])assert.ok(b.play(m))
 assert.deepEqual(b.result,{kind:'perpetual',winner:-1})
 assert.equal(b.play(b.legal[0]),false)
 b.undo()
 assert.equal(b.result,undefined)
 const d=fresh()
 for(let k=0;k<2;k++)for(const m of [move(1,9,2,7),move(1,0,2,2),move(2,7,1,9),move(2,2,1,0)])assert.ok(d.play(m))
 assert.deepEqual(d.result,{kind:'draw',winner:0})
})
test('All ten original problems have the announced depth, survive every defence, and award only once',()=>{
 const log=readChess()
 let defences=0
 function verify(b:Int8Array,left:number){
  const a=attack(b,left)
  assert.ok(a.choice>=0)
  assert.equal(checkingMoves(b).includes(a.choice),true)
  const t=applyMove(b,a.choice)
  const replies=legalMoves(b,black)
  assert.ok(threatened(b,black))
  if(!replies.length)assert.equal(a.distance,1)
  for(const reply of replies){
   defences++
   const other=applyMove(b,reply)
   assert.ok(left>1)
   verify(b,left-1)
   undoMove(b,reply,other)
  }
  undoMove(b,a.choice,t)
 }
 for(const [i,study]of studies.entries()){
  const b=studyBoard(i)
  assert.equal(threatened(b,red)||threatened(b,black),false)
  assert.equal(attack(b,study.limit).distance,study.limit)
  assert.equal(attack(b,study.limit-1).choice,-1)
  verify(b,study.limit)
  assert.deepEqual(b,studyBoard(i))
  const q=new TableGame(i+5,log)
  for(const assisted of [true,false]){
   q.start(i+5);tick(q)
   while(!q.over&&q.match.history.length<7){
    assert.equal(q.turn,true)
    const best=attack(q.match.b,q.turnsLeft).choice
    if(assisted){
     q.suggest()
     assert.equal(q.hint,best)
     assert.equal(q.select(toSquare(best)),true)
    }else solve(q,best)
    tick(q,226)
   }
   assert.equal(q.match.result?.kind,'mate')
   assert.equal(q.reward,assisted?study.limit*120:0)
   assert.equal(log.studies[i],assisted?1:2)
   assert.deepEqual(decodeScore(scoreCode(q.id,q.match,1))?.game,q.match)
  }
 }
 assert.ok(defences>=10)
})
test('An incorrect check can be taken back, a quiet move is refused, and an illegal drop cannot damage the board',()=>{
 const q=new TableGame(5,readChess())
 tick(q)
 const initial=q.match.b.slice()
 assert.equal(q.select(43),true)
 assert.equal(q.select(42),false)
 assert.equal(q.select(44),false)
 assert.deepEqual(q.match.b,initial)
 let escaped=false
 for(let i=0;i<studies.length&&!escaped;i++){
  q.start(i+5);tick(q)
  for(const move of checkingMoves(q.match.b)){
   const b=q.match.b.slice()
   applyMove(b,move)
   if(Number.isFinite(defend(b,q.turnsLeft-1).distance))continue
   solve(q,move);tick(q,250)
   assert.equal(q.failed,true)
   assert.ok(q.back())
   assert.equal(q.helped,true)
   assert.deepEqual(q.match.b,studyBoard(i))
   escaped=true;break
  }
 }
 assert.ok(escaped)
})
test('Worker requests reject stale replies after an undo or a table change, and all search levels play legally',()=>{
 const q=new TableGame(3,readChess())
 tick(q);solve(q,move(1,7,4,7));tick(q)
 const request=q.request!,version=q.revision,b=request.start.slice()
 for(const level of [0,1,2,3]){
  const hint=analyse({...request,level})
  assert.ok(q.match.legal.includes(hint.move))
  assert.deepEqual(request.start,b)
 }
 const answer=analyse(request)
 assert.equal(q.reply(answer.move,version-1),false)
 assert.equal(q.reply(answer.move,version),true)
 assert.equal(q.reply(answer.move,version),false)
 tick(q);assert.equal(q.match.history.length,2)
 assert.ok(q.back())
 assert.equal(q.match.history.length,0)
 q.suggest()
 const stale=q.revision
 q.start(4)
 assert.equal(q.reply(move(1,7,4,7),stale),false)
 assert.equal(q.hint,-1)
})
test('Personal matches resume per table and survive damaged or older saves without accepting a fabricated win',()=>{
 const log=readChess(),duet=new TableGame(4,log)
 tick(duet);solve(duet,move(1,7,4,7));tick(duet)
 solve(duet,move(7,0,6,2));tick(duet)
 assert.ok(duet.back())
 assert.equal(duet.match.side,black)
 const freshSave=readProfile(JSON.stringify({version:1,chapter:0,unlocked:[0],chess:log}))
 const d=new TableGame(4,freshSave.chess)
 assert.equal(d.helped,true);assert.deepEqual(d.match,duet.match)
 d.start(1,true)
 assert.deepEqual(d.match,fresh())
 d.start(4,true);assert.deepEqual(d.match,duet.match)
 const bad=readChess({wins:['1',-1,null],rounds:[[0],[9001],[move(1,7,4,7),0],new Array(513).fill(1)],studies:[2,-3,10000,4.3]})
 assert.deepEqual(bad.wins,[0,0,0])
 assert.deepEqual(bad.studies.slice(0,4),[2,0,2,0])
 for(let i=1;i<=4;i++)assert.deepEqual(new TableGame(i,bad).match,fresh())
 assert.deepEqual(bad.rounds,[[],[],[],[]])
})
test('Verified score links preserve the selected ply, reject broken or impossible lines and isolate playable forks',()=>{
 const moves=[5827,654,7445,1732,6343,108]
 const rec=readScore(4,moves,2)!
 const href=scoreCode(rec.id,rec.game,rec.at)
 assert.deepEqual(decodeScore(href),rec)
 for(const invalid of [href+'x',href.replace('.','.000'),href+'%22',href.replace('02.','07.'),'#xq=1401.000','#xq=1f00.3kd','#xq=1400.'+'123'.repeat(513)])assert.equal(decodeScore(invalid),undefined,invalid.slice(0,16))
 const save=readChess({rounds:[[],[],[],moves]})
 const q=new TableGame(4,save)
 const old=structuredClone(save)
 q.visit(rec)
 assert.deepEqual(q.shown.moves,moves.slice(0,2))
 q.auto();tick(q,360);q.viewLog(50)
 assert.deepEqual(q.shown,rec.game)
 assert.equal(q.autoplay,false)
 q.viewLog(-4);assert.equal(q.branch(),true)
 assert.equal(q.practice,true)
 solve(q,q.match.legal.find(n=>n!==moves[2])!);tick(q)
 assert.deepEqual(save,old)
 q.start(4,true)
 assert.deepEqual(q.match.moves,moves)
})
test('Map shortcuts and physical seating agree in all three blocks, exit returns to the same stool and pays on immediate exit',()=>{
 const w=new World(),g=new Game(w)
 for(let i=0;i<=14;i++)assert.equal(chessID(i?'#chess='+i:'#chess'),i)
 for(const s of ['chess=3','#chess=0','#chess=-1','#chess=02','#chess=15','#chess=1.0'])assert.equal(chessID(s),-1)
 const doors=tableSites(w),pins=g.poi.filter(p=>p.kind==='chess')
 assert.equal(pins.length,3)
 for(const [i,q] of doors.entries()){
  assert.equal(tableNear(w,q.door),i)
  assert.equal(g.arrive(pins[i]),true)
  assert.ok(g.interact.includes(regulars[i].name))
  g.use()
  assert.equal(g.chess?.id,i+1)
  g.stopJob()
  assert.equal(g.p.mode,'foot')
  assert.ok(dist(g.p,q.door)<.04)
 }
 const balance=g.profile.money
 g.startJob('chess')
 g.chess!.start(5)
 for(let i=0;i<100;i++)g.update(neutral(),1/90)
 solve(g.chess!,move(7,4,7,0))
 g.stopJob()
 assert.equal(g.profile.money,balance+120)
 assert.equal(g.profile.chess.studies[0],2)
 g.online=true;g.startJob('chess',2)
 assert.equal(g.job,null)
})
test('A playable 37-ply score can be explored one turn before stalemate without awarding the guest or replacing a save',()=>{
 const sample='#xq=1110.4hv1sy68y0324ww0i664g1ed4qn1c44od00i14f19l1m31ov5qt1km4k405m12f0kq1h80fq2bd1wi26h2j93s921k2g82ob3xb1j242305m1tm'
 const rec=decodeScore(sample)!
 assert.equal(rec.game.history.length,37)
 assert.equal(rec.at,36)
 assert.equal(rec.game.last.word,'车一平五')
 const line=rec.game.moves
 const log=readChess({rounds:[[5827]]})
 const a=new TableGame(0,log)
 a.visit(rec)
 assert.equal(a.shown.history.length,36)
 assert.equal(a.branch(),true)
 solve(a,line[36])
 assert.equal(a.match.result?.kind,'stalemate')
 assert.equal(a.reward,0)
 assert.deepEqual(log.rounds[0],[5827])
 assert.equal(log.wins[0],0)
 a.start(1)
 for(let i=0;i<line.length;i++){
  tick(a,119)
  if(i%2)assert.equal(a.reply(line[i],a.revision),true)
  else solve(a,line[i])
 }
 assert.deepEqual(log.rounds[0],[])
 assert.deepEqual(log.best[0],line)
 assert.equal(log.wins[0],1)
 assert.equal(log.flawless[0],1)
 assert.equal(a.prize,470)
})
