import test from 'node:test'
import assert from 'node:assert/strict'
import {groundLights} from '../Sim/groundLights'
import {cape,fieldPoint,fieldXY} from '../../src/sg/cape'
import {SceneProps} from '../Sim/sceneProps'

test('a hangar has a stable pair of work light rows, separate from the gate and apron',()=>{
 const s=new SceneProps()
 const scan=(x:number,z:number,sun:number)=>{
  s.lamps.length=0
  groundLights(s,fieldPoint(x,z),sun)
  const keys=new Set<number>(),list=[]
  for(let j=0;j<s.lamps.length;j+=8){
   const [key,w,u,y,,energy,radius]=s.lamps.slice(j,j+8)
   assert.ok(!keys.has(key));keys.add(key)
   list.push({...fieldXY({x:u*.01,z:-w*.01}),y:y*.01-cape.y,energy,radius:radius*.01})
  }
  return list
 }
 const night=scan(120,69,-16)
 const shed=night.filter(l=>l.x>109&&l.x<152&&Math.abs(l.z-69)<22)
 assert.equal(shed.length,6)
 assert.ok(shed.every(l=>l.y>7&&l.y<9&&l.radius<20&&l.energy>1200))
 for(const sign of [-1,1])assert.equal(shed.filter(l=>Math.sign(l.z-69)===sign).length,3)
 assert.ok(scan(140,20,-2).length>=2)
 assert.ok(scan(120,69,65).reduce((n,l)=>n+l.energy,0)<night.reduce((n,l)=>n+l.energy,0))
 assert.equal(scan(1843,0,-12).length,0)
})
