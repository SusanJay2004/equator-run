import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Scene,Vector4} from 'three'
import {Swell} from '../src/swell'
import {seaSurface} from '../src/sg/coastline'
import {SeaState} from '../src/sg/seaState'

test('Marina Bay / the ocean starts below the pavement and still follows the active tile after a wake event',()=>{
 const scene=new Scene()
 for(const compact of [false,true]){
  const ocean=new SeaState(scene,{},'',compact)
  const m=ocean.mesh,plane=m.geometry,amp=m.material.uniforms.uSwell.value as Vector4
  assert.equal(amp.w,0)
  assert.equal(m.position.y,seaSurface)
  ocean.move(234,530)
  assert.deepEqual(m.position.toArray(),[234,seaSurface,530])
  const swell=new Swell()
  ocean.sea(swell,-3338,3711)
  assert.notEqual(m.geometry,plane)
  assert.equal(m.position.y,seaSurface)
  assert.equal(amp.w,swell.strength)
  const x=m.position.x
  ocean.move(-2337,3054)
  assert.equal(m.position.x,x)
  ocean.sea()
  assert.equal(amp.w,0)
  assert.equal(m.geometry,plane)
  ocean.move(179,514)
  assert.deepEqual(m.position.toArray(),[179,seaSurface,514])
  ocean.dispose()
  assert.equal(scene.children.length,0)
 }
})
