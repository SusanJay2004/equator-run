import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {cityMap} from '../Sim/world'
import {Residence} from '../Sim/residence'
import {Island} from '../../src/sg/island'
import {Bumper} from '../../src/sg/bumper'
import {laneCount,laneOffset} from '../../src/sg/network'
import {coveredWalk} from '../../src/sg/gatewayRoute'
import {dist} from '../../src/math'
import {fareSites} from '../../src/sg/life/nightCab'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const a=cityMap(join(dir,'Survey'))
test('Bayfront Avenue is open to a full-size taxi and an upper deck through both carriageways',()=>{
 const i=new Island(a),region=new Residence(i,dir),{r,mesh}=i
 try{
  const end=fareSites[2].finish
  assert.ok(i.n.route(fareSites[2].pick,end))
  const hull=new Bumper()
  let checked=0
  for(const [id,chain] of [[180712,75.74],[184271,328.47]]){
   const s=a.streets[id],spot=r.at(s,chain)
   region.arrive(spot)
   for(const u of [0,1,2]){
    const off=laneOffset(s,Math.min(u,laneCount(s)-1),1)
    for(let j=-32;j<=32;j++){
     const d=chain+j*.29,p=r.at(s,d,off)
     const pitch=Math.atan2(r.at(s,d+1.5).y-r.at(s,d-1.5).y,3)
     const b=hull.set(p,2.461,.985,pitch)
     mesh.bump(p.x,p.y,p.z,.985,.31,1.58,false,b)
     assert.ok(b.push<.02,'rail through cab at '+[id,d,off,b.push])
     const tall=hull.set(p,6.15,1.32,pitch)
     mesh.bump(p.x,p.y,p.z,1.32,.347,4.37,false,tall)
     assert.ok(tall.push<.02,'low soffit over bus at '+[id,d,off,tall.push])
     checked++
    }
   }
  }
  assert.equal(checked,390)
  const wide=a.streets[184292]
  region.arrive(r.at(wide,0))
  for(let u=0;u<4;u++)for(let j=0;j<26;j++){
   const d=j*.24,off=laneOffset(wide,u,1),p=r.at(wide,d,off)
   const tall=hull.set(p,6.15,1.32,0)
   mesh.bump(p.x,p.y,p.z,1.32,.347,4.37,false,tall)
   assert.ok(tall.push<.02,'rail across widening '+[d,off,tall.push])
  }
 }finally{region.close()}
})
test('Sentosa walkers keep their shoes on the deck and do not spawn inside planters',()=>{
 const i=new Island(a),region=new Residence(i,dir),{r,crowd,mesh}=i
 try{
  let checked=0
  for(const z of [2560,2600,2660,2730,2800,2880,2950,3000,3040]){
   const deck=r.section(a.streets[coveredWalk],-3180,z)
   const p={x:deck.x,y:deck.height+.14,z,yaw:0}
   region.arrive(p);crowd.clear()
   for(let tick=0;tick<20;tick++){
    crowd.update(.033,tick*.033,p,[],3,0,1.2)
    if(tick%6)continue
    for(const w of crowd.people){
     if(dist(w,p)>51)continue
     const h=mesh.surface(w.x,w.z,w.y,1.68,1.81)
     if(!Number.isFinite(h))continue
     assert.ok(Math.abs(h-w.y)<.207,'standing inside deck '+[w.x,w.y,w.z,h,w.trail.key])
     checked++
    }
   }
  }
  assert.ok(checked>270,'boardwalk population '+checked)
 }finally{region.close()}
})

test('the Sentosa entrance stays clear along both edges of the pedestrian stream',()=>{
 const i=new Island(a),region=new Residence(i,dir),{mesh}=i
 try{
  region.arrive({x:-3189,z:3004})
  // Follow the surveyed walk from the deck onto the ramp. A fast
  // arm or a swinging shoe needs more clearance than the pelvis.
  for(let j=0;j<=64;j++){
   const z=2999+j*.125,y=5.511-(z-2998)*.1048
   for(const x of [-3195,-3194,-3191,-3188,-3186,-3184]){
    const h=mesh.bump(x,y,z,.551,.211,1.84,true)
    assert.ok(h.push<.001,'obstruction against pedestrian at '+[x,z,h.push])
   }
  }
 }finally{region.close()}
})
