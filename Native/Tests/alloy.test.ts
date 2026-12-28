import {test} from 'node:test'
import assert from 'node:assert/strict'
import {forging} from '../../src/sg/rims'
import {Batch} from '../../src/geometry'
import {capture} from '../Sim/capture'
import {Matrix4,MeshBasicMaterial} from 'three'

test('four alloy sets share their tyre, barrel and rotor without gaps or duplicate triangles',()=>{
 const axis={r:.364,z:-1.351,track:.839,width:.24,arch:.44}
 const m=new Matrix4()
 const paint=new MeshBasicMaterial()
 for(const side of [-1,1]){
  let tyre:ReturnType<typeof capture>|undefined
  const styles=new Set<string>()
  for(let style=0;style<4;style++){
   const before=forging(axis,side,style,true,true)
   const layer=new Batch()
   const split=forging(axis,side,style,true,true,layer)
   const common=capture(split.rim,m,paint)
   const spokes=layer.pack(true)
   assert.ok(spokes.indices.length>720)
   assert.ok(common.indices.length>3600)
   assert.equal(spokes.indices.length+common.indices.length,before.rim.index?.count)
   assert.ok(common.indices.every(i=>i>=0&&i*5<common.coords.length))
   if(tyre)assert.deepEqual(common,tyre)
   else tyre=common
   styles.add(Buffer.from(spokes.coords.buffer).toString('base64'))
  }
  assert.equal(styles.size,4)
 }
})
