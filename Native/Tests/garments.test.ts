import {test} from 'node:test'
import assert from 'node:assert/strict'
import {outfit} from '../Forge/outfit'
import {weld} from '../Forge/coachbuild'

test('all near outfits use continuous skin weights, matching sleeves and both feet',()=>{
 for(let who=0;who<16;who++){
  const {key,bones,parts}=outfit(who,2)
  assert.equal(bones.length,24)
  assert.equal(bones[2].name,'skull')
  assert.equal(parts[0].section,'Street')
  const mix=parts[0].binding!
  const limbs=new Set<number>()
  let split=0
  for(let j=0;j<mix.joints.length;j+=4){
   let sum=0
   for(let b=j;b<j+4;b++){
    const k=mix.joints[b],f=mix.weights[b]
    assert.ok(f>=0&&f<=1&&k<bones.length)
    if(f>0)limbs.add(k)
    if(f>0&&f<1)split++
    sum+=f
   }
   assert.ok(Math.abs(sum-1)<.0001)
  }
  assert.ok(split>150)
  for(let j=1;j<=12;j++)assert.ok(limbs.has(j),who+' lost '+j)
  for(let j=14;j<24;j++)assert.ok(limbs.has(j),who+' missing hand pivot '+j)
  for(const palm of [14,19]){
   assert.ok(bones[palm].name.startsWith('wrist'))
   assert.equal(bones[palm].parent,palm===14?6:10)
   assert.equal(bones[palm+4].parent,palm)
   for(let i=1;i<=3;i++)assert.equal(bones[palm+i].parent,palm+i-1)
   const distance=bones[palm].pos[2]-bones[palm+3].pos[2]
   assert.ok(distance>10&&distance<14)
  }
  const result=weld(key,bones,parts)
  assert.ok(result.tris>27000)
 }
})
