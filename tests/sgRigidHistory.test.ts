import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {RigidHistory} from '../src/sg/rigidHistory'

function screen(angle:number,x:number){
 const c=new T.PerspectiveCamera(58,16/9,.078,1900)
 c.position.set(x,4.971,-6138)
 c.rotation.set(-.038,angle,0,'YXZ')
 c.updateMatrixWorld(true)
 return new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
}
test('vehicle history / rotations and camera motion reproject vertices at island scale',()=>{
 const old=screen(.067,17201.3),now=screen(-.053,17201.75)
 const history=new RigidHistory(),key={},parked={}
 const a=new T.Matrix4().makeRotationY(.63).setPosition(17201.83,2.81,-6150.22)
 const b=new T.Matrix4().makeRotationY(.812).setPosition(17202.24,2.88,-6150.7)
 history.begin()
 assert.equal(history.mark(key,a),2)
 history.mark(parked,a)
 history.begin()
 assert.equal(history.mark(parked,a),1,'parked cars can use camera-only history')
 const code=history.mark(key,b)
 assert.equal(history.mark(key,b),code)
 assert.equal(history.upload(old,now.clone().invert()),1)
 const table=new T.Matrix4().fromArray(history.table.image.data as Float32Array)
 for(const x of [-1,1])for(const y of [0,1.41])for(const z of [-2.34,2.34]){
  const p=new T.Vector3(x,y,z)
  const target=p.clone().applyMatrix4(a).applyMatrix4(old)
  const prior=p.clone().applyMatrix4(b).applyMatrix4(now).applyMatrix4(table)
  assert.ok(target.distanceTo(prior)<.00006,'subpixel error at 4K')
 }
 history.begin();history.begin()
 assert.equal(history.mark(key,b),2,'offscreen rows cannot borrow old colours')
 history.reset()
 assert.equal(history.mark(parked,a),2)
 history.dispose()
})
