import {test} from 'node:test'
import assert from 'node:assert/strict'
import {airlinerAt,hall,runwayX} from '../src/airfield'
import {passengerCount,visitor,luggage} from '../src/passengers'
import {World,helipads} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {dist,offset,TAU,abs} from '../src/math'
const world=new World()
test('Four ground entrances are walkable up to the circular pool, with a roof above',()=>{
 for(let k=0;k<4;k++){
  const yaw=k*TAU/4
  const p=new Driver({...offset(hall,yaw,k===3?-103:-59),y:.14,yaw})
  p.mode='foot'
  const input={...neutral(),gas:1,view:yaw,boost:true}
  for(let i=0;i<90*14;i++)p.update(world,input,0,1/90)
  assert.ok(dist(hall,p)>8.15&&dist(hall,p)<9.36,'blocked approach '+k+' at '+p.x+','+p.z)
 }
 const q=offset(hall,0,27)
 assert.ok(world.canStand(q))
 assert.ok(world.inside(q,.1,25))
 assert.ok(!world.inside(q,.1,36))
})
test('Passenger paths, including wheeled luggage, stay clear for five minutes',()=>{
 for(let i=0;i<passengerCount;i++){
  for(let t=0;t<300;t+=.33){
   const q=visitor(i,t)
   assert.ok(world.canStand(q,.27),'walker '+i+' at '+t)
   if(q.caseColor)assert.ok(world.canStand(luggage(q),.18),'luggage '+i+' at '+t)
  }
 }
})
test('Aircraft reaches rotation on the runway, climbs before the bridge, and lands with extended gear',()=>{
 let prev=airlinerAt(0),rotated=false,cruise=false
 for(let i=1;i<=88*90;i++){
  const a=airlinerAt(i/90)
  assert.ok(a.y>=.17&&a.gear>=0&&a.gear<=1)
  if(a.visibility&&prev.visibility)assert.ok(dist(a,prev)<3.4,'discontinuous at '+i)
  if(a.y<7){
   assert.equal(a.gear,1)
   assert.equal(a.x,runwayX)
   assert.ok(a.z>=-814&&a.z<-657)
   assert.ok(dist(a,helipads[0])>30)
  }
  if(a.y>70){cruise=true;assert.equal(a.gear,0)}
  if(a.pitch>.14)rotated=true
  const road=world.road.nearest(a,true)
  if(road.d<12&&road.e.kind>0&&a.visibility)assert.ok(a.y>road.y+16)
  prev=a
 }
 assert.ok(rotated&&cruise)
 assert.equal(prev.y,.18)
})
