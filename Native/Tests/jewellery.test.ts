import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {jewellery,pendant,metals} from '../Forge/jewellery'

test('earpieces meet the lobe or concha and clear brows, collars and helmets',()=>{
 for(let who=0;who<4;who++){
  const batch=new Batch()
  jewellery(batch,who,0)
  const g=batch.geometry()
  const p=g.getAttribute('position'),n=g.getAttribute('normal')
  const ids=g.getAttribute('surface')
  const max=[.114,.093,.097,.094][who]
  const touched=[false,false],moving=[0,0],surfaces=new Set<number>()
  let nearest=1.
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   assert.ok(Number.isFinite(x+y+z))
   assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.003)
   const s=Number(x>0),l=Math.abs(x),tag=ids.getX(i)
   assert.ok(tag>0&&tag<256)
   surfaces.add(tag)
   if(z>.088&&who===2){
    assert.ok(y>.169&&y<.27&&l<.052&&z<.162,'bound ponytail clasp')
    continue
   }
   assert.ok(l>.062&&l<max,who+': width '+l)
   assert.ok(y>.009&&y<.165&&Math.abs(z)<.05,who+': earpiece range')
   if(l<.089&&l>.069&&y>.065&&y<.114&&Math.abs(z)<.02)touched[s]=true
   if(tag>=pendant){
    assert.equal(who,2)
    moving[s]++
    nearest=Math.min(nearest,Math.hypot(l-.086,y-.059,z+.006))
   }
  }
  assert.deepEqual(touched,[true,true])
  assert.ok(surfaces.size>=4)
  assert.ok(surfaces.has(metals.emitter))
  if(who===2){
   assert.ok(moving.every(t=>t>100))
   assert.ok(nearest<.0031)
  }
  assert.ok(g.index!.count/3<24300)
  g.dispose()
 }
})
test('athletic kits have no long free-swinging pendants',()=>{
 const b=new Batch()
 jewellery(b,2,14)
 const g=b.geometry()
 const tags=g.getAttribute('surface')
 assert.ok(Array.from(tags.array).every(k=>Number(k)<pendant))
 g.dispose()
})
