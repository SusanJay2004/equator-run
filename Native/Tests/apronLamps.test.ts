import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groundLights} from '../Sim/groundLights'
import {cape,fieldXY} from '../../src/sg/cape'
import type {SceneProps} from '../Sim/sceneProps'
import type {P} from '../../src/math'

function collect(sun:number,d=0){
 const rows:{id:number;x:number;z:number;y:number;power:number;range:number}[]=[]
 const s={lamp(id:number,p:P,y:number,_colour:number,power:number,range:number){
  rows.push({id,...fieldXY(p),y:y-cape.y,power,range})
 }} as SceneProps
 groundLights(s,{x:cape.x+d,z:cape.z},sun)
 return rows
}
test('the operations canopy, tower and four apron masts actually cast light after dusk',()=>{
 const lamps=collect(-8)
 for(const z of [-113,37,108,187]){
  const pole=lamps.find(r=>Math.abs(r.z-z)<.2&&Math.abs(r.x-97)<3&&r.y>14)
  assert.ok(pole&&pole.power>3000&&pole.range>=1.51*pole.y)
 }
 assert.ok(lamps.some(p=>p.z> -31.43&&p.z< -28.3&&p.x>66&&p.x<77&&p.y<3.72))
 assert.ok(lamps.some(p=>p.z< -38&&p.z> -50&&p.y>=6.3&&p.y<20&&p.power>500))
 assert.ok(lamps.length<=44)
 assert.equal(lamps.length,new Set(lamps.map(r=>r.id)).size)
 const day=collect(36)
 assert.ok(day.length<lamps.length&&day.every(p=>p.y<10))
 assert.equal(collect(-8,921).length,0)
})
