import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pile} from '../Forge/pile'
import {mammal} from '../../src/mammals'

for(const cat of [false,true])test((cat?'calico':'otter')+' coat follows the same skin as the supporting patches',()=>{
 const rig=mammal(cat).plan,base=rig.geometry(),g=pile(base,cat)
 const extra=g.index!.count/3-base.index!.count/3
 assert.ok(extra>25000&&extra<195000,'additional faces '+extra)
 const p=g.attributes.position,n=g.attributes.normal,b=g.attributes.jointPair,mat=g.attributes.surface
 assert.ok(p.count<560000)
 for(let j=0;j<p.count;j++){
  assert.ok(Math.max(Math.abs(p.getX(j)),Math.abs(p.getY(j)),Math.abs(p.getZ(j)))<1)
  assert.ok(rig.limbs[b.getX(j)]&&rig.limbs[b.getY(j)]&&b.getZ(j)>=0&&b.getZ(j)<=1)
  assert.ok(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))>.98)
  assert.ok(Number.isInteger(mat.getX(j)))
 }
 const idx=g.index!
 for(let j=0;j<idx.count;j+=3){
  const a=idx.getX(j),c=idx.getX(j+1),d=idx.getX(j+2)
  assert.ok(a>=0&&c>=0&&d>=0&&Math.max(a,c,d)<p.count)
  assert.equal(mat.getX(a),mat.getX(c));assert.equal(mat.getX(a),mat.getX(d))
 }
})
