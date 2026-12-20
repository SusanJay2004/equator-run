import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {neutral,Driver} from '../src/vehicles'
import {eastVisits} from '../src/eastTravel'
import {eastShelter} from '../src/eastLots'
import {eastLife} from '../src/eastLife'
import {abs} from '../src/math'
import {precincts,surf} from '../src/katong'
import {garageEast,lineAt,scooterStands,studioDesk} from '../src/townPlan'
import {atRope,beachApproaches,beachLife,cycleZ,walkZ,routeEast,routeWest,waterline} from '../src/marinePark'
import {greeneryPlan} from '../src/eastGroves'
const w=new World()
test('Both sides of every east street and all arcade queues clear the trees and benches, day, night and in rain',()=>{
 let seen=0
 for(const p of precincts)for(let i=0;i<162;i++){
  eastLife(p,130,i*2.417,[9.45,20.37,3.06][i%3],i%4===1?.78:.046,q=>{
   seen++
   if(q.sit||q.swim)return
   assert.ok(!w.inside(q,.349,q.y),'Walker '+q.seed+' at '+q.x+','+q.z)
  })
 }
 assert.ok(seen>150000)
 for(const p of eastVisits)assert.ok(w.canStand(p,.484))
 for(const q of greeneryPlan){
  for(const a of q.trees)assert.ok(w.inside(a,.172,.14))
  for(const a of q.chairs)assert.ok(w.inside(a,.171,.14))
 }
})
test('Pandan showroom has an open aisle from the street, six solid displays and a working counter',()=>{
 const g=new Game(w),p=g.p
 assert.ok(g.visitEast(4))
 for(let k=-30;k<=-5.44;k+=.13){
  const q=lineAt(garageEast,0,k)
  assert.ok(w.canStand(q,.513))
  if(k< -19.48)assert.ok(!eastShelter(q))
  if(k> -17.54)assert.ok(eastShelter(q))
 }
 for(const q of scooterStands)assert.ok(w.inside(lineAt(garageEast,q.x,q.z),.191,.14))
 assert.equal(scooterStands.length,6)
 p.move(studioDesk)
 g.use();assert.equal(g.east.page,'ride')
 assert.ok(g.hireSidecar())
 assert.ok(p.sidecar)
})
test('Dual park lanes have an unbroken three-metre riding clearance on each side, clear joggers and swimmers',()=>{
 let swimmers=0,runners=0
 for(let x=routeWest;x<routeEast;x+=.476){
  for(let z=cycleZ(x)-3.04;z<=cycleZ(x)+3.05;z+=.253)assert.ok(w.canStand({x,z},.473))
  for(let z=walkZ(x)-1.56;z<walkZ(x)+1.56;z+=.319)assert.ok(w.canStand({x,z},.481))
 }
 for(let i=0;i<211;i++)beachLife({x:1937,z:734},560,i*1.679,15,.02,p=>{
  if(p.swim){swimmers++;assert.ok(atRope(p)&&waterline(p)>0)}
  else if(!p.sit){
   assert.ok(!w.inside(p,.366,p.y))
   if(p.speed>2)runners++
  }
 })
 assert.ok(swimmers>9000&&runners>3500)
})
test('Run from all five park entrances, swim to the buoys and return on foot. A motorboat stops outside the rope',()=>{
 for(const x of beachApproaches){
  const p=new Driver({x,y:.14,z:652.753,yaw:Math.PI});p.mode='foot'
  const go={...neutral(),boost:true,gas:1,view:Math.PI}
  for(let i=0;i<53*60;i++){
   p.update(w,go,.3,1/60);assert.ok(!p.drowned)
  }
  assert.ok(p.swim>.99&&waterline(p)>64.91&&atRope(p))
  go.view=0
  for(let i=0;i<52*60&&p.z>653.56;i++){
   p.update(w,go,.3,1/60);assert.ok(!p.drowned)
  }
  assert.ok(abs(p.z-653)<.671&&p.swim<.001&&abs(p.y-.14)<.012)
  const boat=new Driver({x,y:-1.74,z:surf(x)+124.91,yaw:0})
  boat.mode='boat'
  for(let i=0;i<800;i++){
   boat.update(w,go,.075,1/60)
   assert.ok(waterline(boat)>67.54)
  }
 }
})
