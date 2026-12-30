import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {cityMap} from '../Sim/world'
import {Residence} from '../Sim/residence'
import {Island} from '../../src/sg/island'
import {neutral} from '../../src/motion'
import {byId,landing} from '../../src/sg/places'
import {cape,fieldPoint,fieldXY} from '../../src/sg/cape'
import {dist} from '../../src/math'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const a=cityMap(join(dir,'Survey'))
test('a driver can leave Tekong Highway, cross the gate and take a parked trainer without clipping',()=>{
 const i=new Island(a),r=new Residence(i,dir),p=i.p
 try{
  assert.ok(i.visit(landing(byId('tekong')!)))
  assert.ok(dist(p,fieldPoint(295,20))<10&&p.mode==='car')
  const yaw=cape.yaw-Math.PI*.5
  for(let x=295;x>=48;x-=.62){
   const spot=fieldPoint(x,20)
   if(x>294.9||Math.abs(x%46)<.62)r.arrive(spot)
   const y=i.mesh.surface(spot.x,spot.z,cape.y,.412,.52)
   assert.ok(Math.abs(y-cape.y)<.32,'unbridged entry at '+x+' / '+y)
   assert.ok(i.access.clear({...spot,y,yaw},0),'blocked apron at '+x)
  }
  assert.ok(i.visit(landing(byId('tekong-base')!)))
  assert.ok(Math.abs(p.y-cape.y)<.19)
  const plane=i.parked.find(v=>v.mode==='plane')
  assert.ok(plane)
  const door=fieldPoint(fieldXY(plane).x,fieldXY(plane).z+6.4)
  p.place({...door,y:cape.y,yaw})
  assert.ok(i.nearest()===plane)
  assert.equal(i.toggle().effect,'enter')
  assert.equal(String(p.mode),'plane')
  assert.equal(i.toggle().effect,'exit')
 }finally{r.close()}
})
test('takeoff and approach stay clear along the runway, including night beacons and tree trunks',()=>{
 const i=new Island(a),r=new Residence(i,dir),p=i.p
 try{
  const k={...neutral(),gas:1,lift:1}
  for(const z of [-480,-330,-170,0,180,337,485]){
   r.arrive(fieldPoint(0,z))
   for(const x of [-11,0,11])for(let d=-40;d<=40;d+=1.49){
    const q=fieldPoint(x,z+d),h=i.mesh.surface(q.x,q.z,cape.y,.42,.31)
    assert.ok(Math.abs(h-cape.y)<.11,'runway '+[x,z+d,h])
    assert.ok(i.mesh.bump(q.x,h,q.z,5.407,.24,3.74,false).push<.02)
   }
  }
  assert.ok(i.visit(landing(byId('petrel')!)))
  assert.ok(p.grounded)
  for(let t=0;t<12*60;t++){
   if(t%46===0)r.arrive(p)
   p.travel(k,.5,1/60,i.trafficNow,[])
   if(t===30)assert.ok(p.grounded)
   if(t===360)assert.ok(!p.grounded&&p.y>cape.y+10)
   assert.equal(p.durability,100)
  }
  assert.ok(p.kmh>418&&p.y>160)
  assert.ok(!i.toggle().effect)
 }finally{r.close()}
})

import {Driver} from '../Sim/driver'
import {JourneyMap} from '../Sim/itinerary'
import {newRun} from '../../src/sg/book'
import {gps} from '../../src/sg/atlas'
test('map pins and typed coordinates reach the top of the raised air base without snapping to the highway',()=>{
 const g=new Driver(a,dir,newRun()),map=new JourneyMap(g),p=g.i.p
 try{
  for(const [x,z] of [[0,0],[0,319],[80,34],[160,20],[208,20],[62,-197]]){
   const point=fieldPoint(x,z),gc=gps(point)
   for(const click of [true,false]){
    if(click)assert.equal(map.pin(point.x,point.z),'')
    else map.filter(gc.latitude.toFixed(6)+', '+gc.longitude.toFixed(6))
    assert.equal(map.travel(16/9),'')
    assert.ok(dist(p,point)<3.5&&p.y>=cape.y-.13&&p.y<cape.y+.36,
      JSON.stringify({x,z,click,at:fieldXY(p),y:p.y,mode:p.mode}))
    assert.equal(p.mode,'foot')
    for(let j=0;j<12;j++)g.step({dt:1/60,aspect:16/9,held:0,dx:0,dy:0})
    assert.ok(p.y>=cape.y-.13&&p.swim<.01)
   }
  }
 }finally{g.dispose()}
})

test('the relief airframe can be boarded and both stands have wing clearance to taxi to the runway',()=>{
 const i=new Island(a),r=new Residence(i,dir),p=i.p
 try {
  assert.ok(i.visit(landing(byId('tekong-base')!)))
  const twins=i.parked.filter(v=>v.mode==='plane')
  assert.equal(twins.length,2)
  for (const frame of twins){
   const bay=fieldXY(frame)
   for(let x=bay.x;x>0;x-=.5){
    const b=fieldPoint(x,bay.z)
    const h=i.mesh.surface(b.x,b.z,cape.y,.41,.31)
    assert.ok(Math.abs(h-cape.y)<.13,[x,bay.z,h].join('/'))
    assert.ok(i.mesh.bump(b.x,h,b.z,5.633,.343,3.835,false).push<.01,'wing obstruction '+[x,bay.z])
   }
   const entry=fieldPoint(bay.x,bay.z+6.528)
   r.arrive(entry)
   p.place({...entry,y:cape.y,yaw:frame.yaw})
   assert.ok(i.nearest()===frame,'outside stand '+bay.z)
   assert.equal(i.toggle().effect,'enter')
   assert.ok(p.grounded)
   assert.equal(i.toggle().effect,'exit')
   assert.ok(!i.mesh.bump(p.x,p.y,p.z,.246,.344,1.731,true).push)
  }
 }finally{r.close()}
})
