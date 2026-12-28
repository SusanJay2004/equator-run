import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {canStand} from '../../src/sg/street/plan'
import {clearLanding} from '../../src/sg/street/landing'
import {addresses,doorsAround,placeOf,type Place} from '../../src/sg/doorways'
import {Driver,Keys} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {decodeTally} from '../Forge/parcel'
import {Shop} from '../Sim/indoor'
import {wire} from '../Sim/wire'

const wk=process.env.EQUATOR_WORK!,dir=join(wk,'..','Equator','Content','IsleData')
test('every establishment has a buildable room, one-shot mesh, lit ceiling and matching printed goods',()=>{
 const island=cityMap(join(dir,'Survey'))
 const prints:Record<string,number>=JSON.parse(readFileSync(join(dir,'Stationery','index.json'),'utf8'))
 const found=new Set<Place>()
 for(const tower of island.towers)for(const door of addresses(island,tower)){
  const kind=placeOf(door)
  if(found.has(kind))continue
  found.add(kind)
  const room=new Shop(door,false,prints)
  const info=room.describe()
  assert.equal(info.kind,kind)
  assert.ok(info.menu>0)
  assert.ok(info.pips.length>=6)
  assert.ok(canStand(room.plan,room.position.x,room.position.z))
  const mesh=room.take()!
  assert.equal(room.take(),undefined)
  const stats=decodeTally(mesh)
  const msg=wire({room:info},[new Float32Array([1,2,3])],mesh)
  assert.ok(mesh.equals(msg.subarray(msg.length-mesh.length)))
  assert.ok(stats.vertices>3000)
  assert.ok(mesh.length<32000000)
  console.log(kind,stats.vertices,stats.indices/3,mesh.length,room.patrons.length)
  if(room.plan.host){
   Object.assign(room.position,room.plan.host)
   assert.equal(room.action,'greet')
  }
  if(room.plan.lift){
   Object.assign(room.position,room.plan.lift)
   assert.equal(room.action,'lift')
   const suite=new Shop(door,false,prints,true)
   assert.equal(suite.plan.place,'apartment')
   assert.ok(suite.describe().menu>0)
   assert.ok(suite.plan.upper>=0)
  }
 }
 assert.equal(found.size,10)
})
test('enter a live address with E, move next to furniture, switch lens, leave and re-enter',()=>{
 const game=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  assert.ok(game.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
  const i=game.i,step=(held=0,dx=0)=>game.step({dt:1/60,held,dx,dy:0,aspect:16/9})
  step()
  for(const d of doorsAround(i.atlas,i.p,118)){
   const pose=clearLanding(i,d)
   if(!pose)continue
   i.p.place(pose);i.follow.set(pose.yaw);i.sync(false);step()
   if(game.threshold()?.id===d.id)break
  }
  const d=game.threshold()
  assert.ok(d)
  game.key('E')
  const room=game.room
  assert.ok(room)
  assert.equal(room.door.id,d.id)
  const standing={x:i.p.x,z:i.p.z}
  const clock=i.clock,warp=game.warp
  const p=step()
  assert.ok(!p.hide)
  assert.ok(Math.abs(p.place[2]-100*(d.y+room.plan.upper))<.01)
  game.key('V')
  assert.ok(step().hide)
  for(let j=0;j<227;j++){
   const f=step(Keys.Forward|Keys.Run,j<115?.016:0)
   assert.ok(f.lens.every(Number.isFinite)&&f.rig.every(Number.isFinite))
   assert.ok(canStand(room.plan,room.position.x,room.position.z,.296))
  }
  assert.equal(i.p.x,standing.x)
  assert.equal(i.p.z,standing.z)
  assert.ok(i.clock>clock+3)
  game.key('Escape')
  assert.ok(!game.room)
  assert.ok(game.warp>warp)
  step()
  assert.ok(Math.hypot(i.p.x-d.x,i.p.z-d.z)<3.4)
  i.p.yaw=d.yaw+Math.PI
  i.follow.set(i.p.yaw)
  game.key('E')
  assert.ok(game.room)
  for(let j=0;j<66;j++)step(Keys.Back|Keys.Run)
  assert.ok(!game.room)
 }finally{game.dispose()}
})
