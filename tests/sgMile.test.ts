import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {buildHall} from '../src/amberHall'
import {buildTerraces} from '../src/amberTower'
import {beltPose,belts,landing,visitSky} from '../src/amberPlan'
import {aliases} from '../src/amberVisit'
import {mileMesh} from '../src/sg/amber'
import {Island} from '../src/sg/island'
import {mileAt,mileDoors,toBeach,toMile,golden,mileLink} from '../src/sg/goldenMile'
import {neutral} from '../src/motion'
import {dist} from '../src/math'
import {FINE} from '../src/layers'
const city=new Island(loadCity())
for(const build of [buildHall,buildTerraces])build({attach(b,layer,range,x,z,role){
 if(role!=='leaf'&&layer!==FINE&&!(build===buildTerraces&&layer))city.mesh.register(mileMesh(b))
}})
city.mesh.update(golden)

test('2070 / North entrance faces Beach Road and each of ten landings fits the measured building',()=>{
 const gap=city.atlas.distanceToStreet(mileDoors[0].point.x,mileDoors[0].point.z,45,s=>s.kind<5)
 assert.equal(gap.road?.name,'Beach Road')
 for(const [i,d] of mileDoors.entries()){
  const t=mileLink(aliases[i])!
  const q=toMile(t.x,t.z,t.y,t.yaw)
  assert.ok(dist(q,d.q)<.00001)
  assert.ok(Math.abs(q.y-d.q.y)<.00001)
  assert.equal(mileAt(d.point),i)
  const h=city.access.stand(t,t.y)
  assert.ok(h,aliases[i])
  assert.ok(Math.abs(h.y-d.point.y)<.247,d.name)
 }
 for(const side of [-1,1])for(let n=0;n<4;n++){
  const p=toBeach(visitSky(n,side))
  assert.ok(city.access.stand(p,p.y),'lift '+side+' '+n)
 }
})
test('2070 / All eight escalators carry a stationary player between actual storeys in both directions',()=>{
 const p=city.p,k=neutral()
 p.mode='foot'
 const errors:string[]=[]
 for(const b of belts)for(const up of [true,false])for(const fps of [24,60,120]){
  const start=toBeach(beltPose(b,up,.15))
  const end=toBeach(beltPose(b,up,2*landing+.406))
  p.place(start)
  k.view=p.yaw
  let air=0
  for(let j=0;j<fps*13.5;j++){
   p.travel(k,.06,1/fps)
   if(p.air)air++
  }
  if(air||dist(end,p)>.166||Math.abs(end.y-p.y)>.092)
   errors.push([b.u,up,fps,air,dist(end,p).toFixed(3),(end.y-p.y).toFixed(3)].join(' '))
 }
 assert.deepEqual(errors,[])
})
