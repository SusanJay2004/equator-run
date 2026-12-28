import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {Driver} from '../Sim/driver'
import {FleetFrame} from '../Sim/convoy'
import {cityMap} from '../Sim/world'
import {SceneProps} from '../Sim/sceneProps'
import {Prop} from '../Sim/setPieces'
import {assignments} from '../Sim/shifts'
import {Desk} from '../Sim/desk'
import {Dials} from '../Sim/dials'
import {JourneyMap} from '../Sim/itinerary'

test('original contracts enter with the correct rig and cannot replace a free-roam save with a loan',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const start={point:goldenShoe,mode:'car' as const,yaw:goldenShoe.yaw}
 const dials=new Dials(),frame=new FleetFrame(),scene=new SceneProps()
 try{
  g.i.sky.weather='after'
  const paths=assignments(g.save.profile)
  assert.equal(new Set(paths.map(j=>j.ticket.kind)).size,11)
  for(const {ticket} of paths){
   assert.ok(g.enter(start))
   const home=JSON.parse(g.snapshot()).last
   assert.equal(g.shifts.start(ticket),'',JSON.stringify(ticket))
   const work=g.shifts.run!
   assert.equal(work.ticket.kind,ticket.kind)
   const mode=work.start.mode
   assert.equal(g.i.p.mode,mode)
   if(work.start.model!==undefined)assert.equal(g.i.p.model,work.start.model)
   assert.ok(new JourneyMap(g).travel(16/9))
   for(let k=0;k<5;k++){
    const a=g.step({dx:0,dy:0,dt:1/30,aspect:16/9,held:0})
    assert.ok(a.lens.every(Number.isFinite))
    assert.ok(frame.pack(g,a).every(Number.isFinite))
    assert.ok(dials.frame(g).task)
    scene.frame(g)
    assert.equal(scene.pieces.length%12,0)
    assert.ok(scene.pieces.every(Number.isFinite))
    const ids=scene.pieces.filter((n,j)=>j%12===0)
    const styles=scene.pieces.filter((n,j)=>j%12===1)
    assert.equal(new Set(ids).size,ids.length)
    if(ticket.kind==='bike')assert.ok(styles.includes(Prop.gate)||styles.includes(Prop.parkway))
    if(ticket.kind==='sea'){
     assert.ok(styles.includes(Prop.buoyL))
     assert.equal(scene.occupants.length,2)
    }
    if(ticket.kind==='yard')assert.ok(styles.includes(Prop.scanner))
    assert.ok(scene.fan.every(Number.isFinite))
   }
   assert.deepEqual(JSON.parse(g.snapshot()).last,home)
   const sum=g.save.profile.money
   work.finish({win:true,pay:79,text:'ok',copy:''})
   work.finish({win:true,pay:79,text:'duplicate',copy:''})
   assert.equal(g.save.profile.money,sum+79)
   g.shifts.leave()
   assert.ok(!g.shifts.run)
   assert.equal(g.i.ramps.length,0)
   assert.equal(g.i.others.length,0)
  }
  assert.ok(g.enter(start))
  const desk=new Desk(g,true,dir)
  desk.key('Y')
  assert.equal(desk.page,'jobs')
  desk.key('Enter')
  assert.equal(desk.page,undefined)
  assert.equal(g.shifts.run?.ticket.kind,'race')
  desk.key('Y')
  desk.key('End')
  desk.key('Enter')
  assert.equal(g.shifts.run,undefined)
 }finally{g.dispose()}
})
