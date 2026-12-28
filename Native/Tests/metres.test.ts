import test from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../../tools/sg/read'
import {gps,xy} from '../../src/sg/atlas'
import {goldenShoe} from '../../src/sg/island'
import {byId,landing} from '../../src/sg/places'
import {uePoint,sgPoint,dirToRot,meshFrame,localMetres} from '../Sim/space'

test('north and east land on Unreal X and Y, elevation uses Z, centimetres exactly once',()=>{
 assert.deepEqual(uePoint({x:4.3,y:2.17,z:-85}),[8500,430,217])
 assert.deepEqual(uePoint({x:0,y:0,z:0}),[0,0,0])
 assert.equal(dirToRot(0),0)
 assert.equal(dirToRot(Math.PI/2),90)
 assert.equal(dirToRot(-Math.PI/2),-90)
 const n=meshFrame([0,1,0])
 assert.deepEqual(n,[0,0,1])
 assert.deepEqual(meshFrame([0,0,-1]),[1,0,0])
})
test('full island precision at origin and both ends, with a centimetre-local vertex stream',()=>{
 const a=loadCity()
 for(const id of ['street','ntu','nus','uss','merlion','jewel','sands','sentosa']){
  const p=landing(byId(id)!).point
  const {longitude,latitude}=gps(p)
  const q=xy(longitude,latitude),h=a.height.y(q.x,q.z),origin={x:Math.floor(q.x/192)*192,y:0,z:Math.floor(q.z/192)*192}
  const absolute=uePoint({...q,y:h}),result=sgPoint(absolute)
  assert.ok(Math.hypot(result.x-p.x,result.z-p.z,result.y-h)<1e-6,id)
  const relative=localMetres({...q,y:h},origin),base=uePoint(origin)
  assert.ok(Math.max(...relative.map(Math.abs))<192.01,id)
  relative.forEach((v,i)=>assert.ok(Math.abs(Math.fround(v)*100+base[i]-absolute[i])<.002))
 }
 const p=uePoint({...goldenShoe,y:0})
 assert.deepEqual(p.slice(0,2),[-88710,-41246])
})
