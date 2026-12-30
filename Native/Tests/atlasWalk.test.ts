import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as yieldToIO} from 'node:timers/promises'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {places} from '../../src/sg/places'
import {Driver} from '../Sim/driver'
import {JourneyMap} from '../Sim/itinerary'
import {cityMap} from '../Sim/world'

test('map IDs resolve to their actual street, station, harbour or flight after collision streams in',async()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 const book=new JourneyMap(g),i=g.i,issues:string[]=[]
 const run=process.env.EQUATOR_LONG?places:
   places.filter(p=>['robinson','street','ntu','uss','nus','sands','jewel','merlion','sentosa','hill-police','tekong','tekong-base','petrel','petrel-bay'].includes(p.id))
 let peak=0,offset=0,furthest='',drift=0,driftAt=''
 try{
  i.sky.weather='clear'
  i.sky.setTime('hold',13)
  assert.equal(new Set(places.map(p=>p.id)).size,places.length)
  assert.ok(run.length>=7)
  for(const [entry,p] of places.entries()){
   book.filter(p.id.toUpperCase())
   assert.equal(book.dest?.id,p.id)
   if(!run.includes(p))continue
   const aspect=[4/3,16/9,21/9][entry%3]
   const failure=book.travel(aspect)
   if(failure){issues.push(p.id+' '+failure);continue}
   if(i.p.mode!==p.mode)issues.push(p.id+' wrong mode '+i.p.mode)
   const delta=Math.hypot(i.p.x-p.x,i.p.z-p.z)
   if(delta>offset){offset=delta;furthest=p.id}
   if(!Number.isFinite(delta)||delta>6)issues.push(p.id+' displaced by '+delta)
   const start={x:i.p.x,z:i.p.z,y:i.p.y,yaw:i.p.yaw}
   // Strait Patrol starts in flight. Test its scheduled travel separately
   // from collision correction, including lateral drift at every step.
   const patrol=p.id==='petrel-bay'
   if(patrol)assert.equal(i.p.speed,107)
   if(p.id==='petrel')assert.equal(i.p.speed,0)
   const frames=process.env.EQUATOR_LONG?30:6
   for(let j=0;j<frames;j++){
    const pose=g.step({dt:1/60,aspect,held:0,dx:0,dy:0})
    if(patrol){
     start.x+=107/60*Math.sin(start.yaw);start.z-=107/60*Math.cos(start.yaw)
     const miss=Math.hypot(i.p.x-start.x,i.p.z-start.z,i.p.y-start.y)
     if(miss>.02)issues.push(p.id+' unexpected deviation '+miss+' m at '+j)
    }else if(p.id==='petrel'&&Math.hypot(i.p.x-start.x,i.p.z-start.z)>.02)issues.push('runway creep at '+j)
    for(const values of [pose.lens,pose.rig,pose.place])
     if(!values.every(Number.isFinite))issues.push(p.id+' non-finite pose')
   }
   const d=Math.hypot(i.p.x-start.x,i.p.z-start.z)
   if(d>drift){drift=d;driftAt=p.id}
   if(!Number.isFinite(d)||!Number.isFinite(i.p.y)||d>8)issues.push(p.id+' moved '+d+' m without input')
   if(i.p.mode!==p.mode)issues.push(p.id+' forced into '+i.p.mode)
   peak=Math.max(peak,g.index.live.size)
   await yieldToIO()
  }
  console.log('Atlas',run.length,'trips',g.index.loads,'loads, peak',peak,'largest offset',offset.toFixed(2),'m at',furthest,'uncommanded drift after streaming',drift.toFixed(2),'m at',driftAt)
  assert.equal(g.index.errors,0)
  assert.deepEqual(issues,[])
 }finally{g.dispose()}
})
