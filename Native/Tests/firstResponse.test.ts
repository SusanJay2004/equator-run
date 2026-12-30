import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,Keys} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {Prop} from '../Sim/setPieces'
import {goldenShoe} from '../../src/sg/island'
import {dist,offset} from '../../src/math'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const atlas=cityMap(join(dir,'Survey'))
function drive(){
 const game=new Driver(atlas,dir,newRun())
 game.i.sky.weather='after'
 game.i.sky.setTime('hold',14)
 assert.ok(game.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
 return game
}
test('the weapon selection is reachable on foot and Q still holsters either gun',()=>{
 const g=drive()
 try{
  const {hands}=g.i.street
  for(const [key,id] of [['6','rotary'],['5','ak']]){
   g.key(key)
   assert.equal(hands.weapon,id)
   assert.ok(hands.drawn)
   g.key('Q')
   assert.ok(!hands.drawn)
   g.key('Q')
   assert.ok(hands.drawn)
   g.key('Q')
  }
 }finally{g.dispose()}
})
test('custody has real scenery, holds the player inside and restores a valid street position',()=>{
 const g=drive()
 try{
  const scene=new SceneProps()
  const {i}=g
  const next=()=>g.step({dt:1/60,held:Keys.Forward|Keys.Attack,dx:.03,dy:0,aspect:16/9})
  g.career.detain(2)
  const from=i.p.pose()
  const exit=g.career.custody!.exit
  assert.ok(dist(exit,from)>4)
  for(const key of ['B','R','F','Q','E','1','5'])g.key(key)
  for(let n=0;n<100;n++)next()
  assert.ok(dist(from,i.p)<.01&&!i.street.hands.armed)
  scene.frame(g)
  const ids=scene.pieces.filter((_,k)=>k%12===1)
  assert.ok(ids.includes(Prop.cell))
  const save=JSON.parse(g.snapshot())
  assert.ok(save.profile.detained>0&&dist(save.last,exit)<.01)
  for(let n=0;n<500&&g.career.custody;n++)next()
  assert.ok(!g.career.live&&dist(i.p,exit)<.1)
  assert.ok(!i.mesh.bump(i.p.x,i.p.y,i.p.z,.23,.27,1.71,false).push)
  scene.frame(g)
  assert.ok(scene.pieces.filter((_,j)=>j%12===1).includes(Prop.hillStation))
 }finally{g.dispose()}
})
test('aid and wallet models make it to the player frame, not only to the simulation',()=>{
 const g=drive()
 try{
  const scene=new SceneProps(),{i}=g,p=i.p,s=i.street
  i.traffic.clear();i.crowd.clear()
  const a={...p.pose(),...offset(p,p.yaw,6),seed:74,look:0,phase:0,speed:0}
  const b={...a,...offset(a,p.yaw,0,3.4),seed:601}
  s.hosts=new Set([[a,b]])
  s.knock(a,'shot',p.yaw,.7)
  s.knock(b,'shot',p.yaw,.7)
  s.knock(b,'shot',p.yaw,.7)
  const seen=new Set<number>()
  for(let j=1;j<1500;j++){
   s.step(1/60)
   if(j%13)continue
   scene.frame(g)
   const keys=scene.pieces.filter((_,k)=>k%12===0)
   assert.equal(keys.length,new Set(keys).size)
   for(let k=1;k<scene.pieces.length;k+=12)seen.add(scene.pieces[k])
  }
  for(const id of [Prop.wallet,Prop.ambulance,Prop.gurney])assert.ok(seen.has(id),'missing '+id)
 }finally{g.dispose()}
})
test('a captured mouse operates the driving camera without holding a button',()=>{
 const source=readFileSync('Native/Equator/Source/Equator/StreetInput.cpp','utf8')
 const gate=source.slice(source.lastIndexOf('if(',source.indexOf('PC->GetInputMouseDelta')),source.indexOf('PC->GetInputMouseDelta'))
 assert.ok(gate.includes('!Pointer')&&gate.includes('!bWaitUp')&&!gate.includes('MouseButton'))
 const g=drive()
 try{
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  for(let j=0;j<30;j++)g.step({dt:1/60,held:0,dx:.04,dy:.005,aspect:1.8})
  assert.ok(g.i.follow.pan>1)
 }finally{g.dispose()}
})
