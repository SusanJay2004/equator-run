import test from 'node:test'
import assert from 'node:assert/strict'
import {outfit} from '../Forge/outfit'

test('all sixteen close street patterns have an unbroken collar facing, bound fingers and adjustable luggage',()=>{
 for(let id=0;id<16;id++){
  const {bones,parts:[{mesh,binding}]}=outfit(id,2)
  const {coords,tags}=mesh
  assert.equal(bones.length,24)
  const facing=new Set<number>()
  let slider=0
  for(let i=0;i<tags.length/4;i++){
   const k=tags[4*i+3],j=i*5,x=coords[j],y=coords[j+1]-.877,z=coords[j+2]
   if(k===43){
    assert.ok(y>.45&&y<.53)
    assert.ok(Math.abs(x)<.149&&Math.abs(z)<.105)
    facing.add(Math.floor(16+Math.atan2(x,-z)*16/Math.PI)%32)
   }
   if(k===44)slider++
   let total=0
   for(let n=4*i;n<4*i+4;n++){
    total+=binding!.weights[n]
    assert.ok(binding!.joints[n]<bones.length)
   }
   assert.ok(Math.abs(total-1)<1e-5)
  }
  assert.ok(facing.size>=31,'open neckline '+id+' at '+facing.size+'/32 sectors')
  if([0,2,13].includes(id))assert.ok(slider>120,'unthreaded strap '+id)
  assert.ok(coords.every(Number.isFinite))
 }
})
