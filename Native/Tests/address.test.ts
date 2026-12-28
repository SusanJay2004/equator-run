import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {Lineup} from '../Sim/lineup'

test('find real entrances and visit all ten uses, night window, upper suite and restored street',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),l=new Lineup()
 try{
  const ranges=process.env.EQUATOR_LONG?[60,70,80,90]:[60,77,88,89,91]
  for(const base of ranges)for(let j=0;j<(process.env.EQUATOR_LONG?10:1);j++){
   const take=base+j
   for(let f=0;f<20;f++){
    l.scene(g,take)
    const a=g.step({dt:1/60,held:0,dx:0,dy:0,aspect:16/9})
    if(f===2)assert.ok(g.room)
    g.room?.take()
    assert.ok(a.place.every(Number.isFinite)&&a.lens.every(Number.isFinite)&&a.rig.every(Number.isFinite))
   }
   if(take>=90)assert.equal(g.room,undefined)
   else{
    assert.ok(g.room)
    assert.ok(g.room.desc.menu)
    if(take===87||take===88)assert.ok(g.room.upper)
   }
   console.log(take,g.room?.desc.title,g.room?.desc.kind,g.room?.desc.floor,g.room?.desc.menu)
  }
 }finally{g.dispose()}
})
