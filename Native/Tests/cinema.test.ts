import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {station,stationAt} from '../Sim/excursion'
import {visit} from '../Sim/itinerary'
import {tickets} from '../Sim/passenger'
import {request} from '../Sim/wire'
import {neutral} from '../../src/motion'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function select(g:Driver,id:string,n=0){
 const v=station(id)!
 assert.ok(v&&visit(g,v),id)
 assert.equal(stationAt(g)?.id,id)
 const t=tickets(g,v).rows[n].go()
 if(!('start' in t))throw Error('No game at '+id)
 assert.ok(g.board(t))
 return t
}
function sample(g:Driver){
 const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
 g.tour!.compose(f,fixed);s.frame(g)
 assert.ok([...f.lens,...f.rig,...s.pieces,...s.lamps].every(Number.isFinite))
 assert.ok(f.lens[6]>10&&f.lens[6]<120)
 assert.ok(g.tour!.status().label)
 const keys=s.pieces.filter((_,i)=>i%12===0)
 assert.equal(new Set(keys).size,keys.length)
 return s.pieces.filter((_,i)=>i%12===1)
}

import {Rivoli} from '../Sim/cinema'
import {completeTrilogy} from '../../src/marquee'
import {keyboardHands} from '../Sim/cinema'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import {Vector3} from 'three'

test('both gloves follow the working part of the keyboard, with palms turned down',()=>{
 const model=new Motion(3),p=model.actor
 for(let i=0;i<80;i++){
  const phase=.117*i
  const raised=.59-.337*p.scale
  model.sample({clock:phase*.7,phase,speed:0,seated:1,rest:1,pitch:-.376})
  keyboardHands(p,phase,raised)
  for(const s of [-1,1]){
   const palm=p.flex[s>0?B.wristR:B.wristL]
   const top=palm.localToWorld(new Vector3(s*.043,0,0))
   const b=palm.getWorldPosition(new Vector3())
   assert.ok(top.y>b.y+.038,'thumb rotated under wrist')
   const last=p.flex[s>0?B.dipR:B.dipL]
   const tip=last.localToWorld(new Vector3(-s*.005,-.015,0))
   tip.y+=raised
   assert.ok(tip.z>-.663&&tip.z<-.467,'reach '+tip.z)
   assert.ok(tip.y>.807&&tip.y<.889,'key bed '+tip.y)
   assert.ok(tip.x*s>.074&&tip.x*s<.416)
  }
 }
})

test('Rivoli shoots on the expressway, East Coast sea and theatre terrace, with motion picture playback',()=>{
 const g=depot(),db=g.save.profile
 const money=db.money,old=g.i.trafficScale,actor=g.i.active
 for(let shot=0;shot<3;shot++){
  const u=select(g,'rivoli',shot) as Rivoli,f=u.f
  let poses=0
  for(let j=0;j<12800&&!u.finished;j++){
   const n=f.current
   if(n){
    f.aim=n.lane
    if(!n.hold&&f.clock>=n.t-.011)u.key(n.slot<0?'Space':['J','K','L'][n.slot])
   }
   u.step({...neutral(),brake:!!n?.hold&&f.clock>=n.t-n.hold-.012},fixed)
   if(j%377===91||f.id===0&&j%67===21&&f.pose().air){
    const mesh=sample(g)
    assert.ok(f.id===0?mesh.includes(458):f.id===1?g.i.p.model===12:mesh.includes(466)&&mesh.includes(469))
    if(f.id===0&&f.pose().speed>1)assert.equal(mesh.filter(m=>m===470).length,f.pose().air?0:1,'Hull generates a single opening fan of wake only in contact with the water')
    u.key('V');poses++
   }
  }
  assert.ok(poses>=8&&f.end&&u.finished)
  assert.equal(db.marquee.prints[shot],1)
  assert.ok(db.marquee.best[shot]>90,JSON.stringify(db.marquee))
  u.key('E')
  assert.equal(g.i.trafficScale,old)
  assert.equal(g.i.active,actor)
 }
 assert.ok(db.money>money&&completeTrilogy(db.marquee))
 const mark=db.money
 const v=station('rivoli')!,rows=tickets(g,v).rows
 assert.equal(rows.length,10)
 for(let film=0;film<3;film++)for(let kind=0;kind<2;kind++){
  const j=4+film*2+kind
  const take=select(g,'rivoli',j) as Rivoli
  const f=take.f
  assert.ok(f.replay)
  assert.equal(f.cut.length,kind?1:7)
  take.key('V')
  take.key('Space')
  const now=f.clock
  take.step(neutral(),.146);assert.equal(f.clock,now)
  take.key('Space');take.key('Right');take.key('Left')
  for(let k=0;k<12400&&!f.end;k++){
   take.step(neutral(),fixed)
   if(k%860===40)sample(g)
  }
  assert.ok(f.end)
  take.key('E')
 }
 const car=rows[3].go()
 assert.ok(!('start' in car)&&visit(g,car))
 assert.equal(g.i.p.mode,'car');assert.equal(g.i.p.model,12)
 assert.equal(mark,db.money)
 assert.deepEqual(db.marquee.prints,[1,1,1])
 g.dispose()
})
