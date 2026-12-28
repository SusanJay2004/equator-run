import test from 'node:test'
import assert from 'node:assert/strict'
import {Kit} from '../../src/sg/street/kit'
import {F} from '../../src/sg/street/finish'
import {floorPlan} from '../../src/sg/street/plan'
import type {Entrance,Place} from '../../src/sg/doorways'
import {roomDetails} from '../Sim/roomDetails'
const sample=(place:Place,seed:number)=>{
 const d={seed,kind:'terrace',span:seed%2===0?3.511:16} as Entrance
 const plan=floorPlan(d,place),kit=new Kit(plan)
 roomDetails(kit)
 return {plan,...kit.pack()}
}
test('hand-set reliefs, sconces and planters stay in the wall and ceiling strips',()=>{
 for(const place of ['cafe','restaurant','hotel','lobby'] as const)for(const seed of [0,1,19,63,96,121]){
  const {plan,coords,tags,indices}=sample(place,seed)
  assert.ok(indices.length>300,place)
  assert.ok(coords.length/5<90000,place+' too many vertices '+coords.length/5)
  const kinds=new Set<number>()
  for(let j=0,i=0;j<coords.length;j+=5,i+=4){
   const x=Math.abs(coords[j]),y=coords[j+1],z=coords[j+2],tag=tags[i+3]
   assert.ok(x<plan.width*.5+.006&&z<0&&z> -plan.depth)
   assert.ok(y>1.017&&y<=plan.height+.003)
   assert.ok(plan.width*.5-x < (y>2.169?.894:.252),place+' inside walk or sightline '+[x,y,z])
   kinds.add(tag)
  }
  for(const f of [F.bronze,F.ceramic,F.glow,F.leaf])assert.ok(kinds.has(f))
 }
})
test('decor in one venue is repeatable and clear of the menu and its brass edge',()=>{
 const p=sample('cafe',42)
 assert.deepEqual(p.coords,sample('cafe',42).coords)
 assert.notDeepEqual(p.tags,sample('restaurant',42).tags)
 const {side,width,depth}=p.plan
 for(let i=0;i<p.coords.length;i+=5){
  const x=p.coords[i]*side,y=p.coords[i+1],z=p.coords[i+2]
  assert.ok(x<0||Math.abs(z+depth*.5)>1.34||y<1.521||y>2.946||width*.5-x<.07)
 }
 assert.equal(sample('fashion',19).indices.length,0)
})
