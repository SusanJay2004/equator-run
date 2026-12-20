import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Inlay,murals,readCeramics,restored} from '../src/inlay'
import {readProfile} from '../src/save'
import {World} from '../src/world'
import {Game} from '../src/game'
import {point} from '../src/apartment'

function finish(a:Inlay){
 for(let m=0;m<128&&!a.done;m++){
  a.mark()
  const i=a.hint,j=a.mate
  if(i===j){
   if(a.index===0)assert.ok(a.pick(a.cursor))
   else assert.ok(a.rotate())
  }else{
   assert.ok(!a.pick(i))
   assert.equal(a.chosen,i)
   assert.ok(a.pick(j))
  }
 }
 assert.ok(a.done)
}
test('Tiles retain a unique position and obey the distinct rotation, swap and joint rules',()=>{
 const p=readCeramics()
 for(let i=0;i<3;i++){
  const a=new Inlay(p,i),start=[...a.cells]
  assert.equal(a.placed,0);assert.equal(a.m.n,3+i)
  a.step(-1,0)
  assert.equal(a.cursor,a.m.n-1)
  a.step(0,-1)
  assert.equal(a.cursor,a.cells.length-1)
  if(i===1){
   assert.ok(!a.rotate());a.pick(0);a.pick(0);assert.equal(a.q.moves,0)
   a.pick(0);a.pick(1)
   assert.deepEqual(a.cells.slice(0,2),[start[1],start[0]])
  }else{
   a.pick(0)
   if(i===2){assert.equal(a.chosen,0);a.pick(0)}
   assert.equal(a.cells[0]>>2,start[0]>>2)
   assert.equal(a.cells[0]%4,(start[0]+1)%4)
  }
  assert.ok(a.undo());assert.deepEqual(start,a.cells)
  assert.ok(!a.undo())
  a.peek=true;assert.ok(!a.rotate()&&!a.pick(0));a.peek=false
  finish(a);assert.equal(a.payout,murals[i].price)
  assert.equal(a.q.best,a.q.moves+4*a.q.helps)
  const best=a.q.best
  assert.ok(!a.undo()&&!a.rotate()&&!a.pick(0))
  const b=new Inlay(readCeramics(JSON.parse(JSON.stringify(p))),i)
  assert.ok(b.done&&!b.payout)
  b.reset();assert.deepEqual(b.cells,start);finish(b)
  assert.equal(b.payout,0);assert.equal(b.q.solved,2)
  assert.ok(b.q.best<=best)
 }
 assert.equal(restored(p),3)
})
test('Bad rotations, duplicate pieces, impossible completed drafts and partial arrays cannot corrupt a puzzle',()=>{
 const valid=readCeramics(),broken=readCeramics()
 broken[0].cells[2]=broken[0].cells[6]
 broken[1].cells[0]+=1
 broken[2].cells=broken[2].cells.map((_,i)=>i*4)
 assert.deepEqual(readCeramics(broken),valid)
 assert.deepEqual(readCeramics([{},null,{cells:[-1,4]}]),valid)
 assert.deepEqual(readCeramics(null),valid)
 assert.deepEqual(readCeramics([null,{cells:Array(16)},null]),valid)
 assert.throws(()=>new Inlay(valid,4))
})
test('A half-complete painting can be resumed, paid once, installed at home and reopened from the villa',()=>{
 const w=new World(),g=new Game(w)
 g.visitEast(3,true);g.use()
 const e=g.east
 e.tile(g,'art2');e.tile(g,'pos3');e.tile(g,'pos14');e.tile(g,'left')
 const copy=readProfile(JSON.stringify(g.profile))
 assert.deepEqual(copy.ceramics,g.profile.ceramics)
 assert.equal(copy.ceramics[2].moves,2)
 const h=new Game(w,copy),d=h.east
 h.visitEast(3,true);h.use();d.tile(h,'art2')
 const a=d.inlay!,cash=copy.money
 for(let repeat=0;repeat<2;repeat++){
  for(let r=0;r<150&&!a.done;r++){
   d.tile(h,'help');const i=a.hint,j=a.mate
   if(i===j)d.tile(h,'right')
   else {d.tile(h,'pos'+i);d.tile(h,'pos'+j)}
  }
  assert.equal(copy.money,cash+murals[2].price)
  if(!repeat){d.tile(h,'restart');d.tile(h,'restart')}
 }
 assert.equal(a.q.solved,2);assert.equal(d.tile(h,'wall'),'home')
 assert.ok(h.home);assert.equal(h.home.view,1)
 assert.deepEqual(h.p.pose(),point(1.873,-2.542,-Math.PI/2))
 h.stopJob();h.visitEast(3,true);h.use();d.tile(h,'art2')
 assert.ok(d.inlay?.done)
 assert.equal(d.inlay?.payout,0)
})
