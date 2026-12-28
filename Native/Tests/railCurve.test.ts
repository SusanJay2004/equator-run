import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Matrix4,Mesh,InstancedMesh,MeshBasicMaterial,BoxGeometry} from 'three'
import {RailArchive} from '../Forge/railCurve'

test('a rail bake preserves pitch and bank, each cabin and the exact position at midnight',()=>{
 const archive=new RailArchive()
 const root=new Object3D()
 const train=new InstancedMesh(new BoxGeometry(2,3,4),new MeshBasicMaterial(),2)
 const tower=new Mesh(new BoxGeometry(1,2,.25),train.material)
 root.add(train,tower)
 train.userData.route=['Sentosa',6,8,800]
 tower.userData.route=['Clock',12,3,313,true]
 tower.position.set(37,15,-88)
 const update=(seconds:number,hour:number)=>{
  tower.rotation.z=hour*Math.PI/6
  for(let j=0;j<2;j++){
   const angle=seconds*Math.PI/3+j
   train.setMatrixAt(j,new Matrix4().makeRotationX(.081).setPosition(7*Math.cos(angle),18+j,7*Math.sin(angle)))
  }
 }
 update(0,0)
 const skip=archive.capture(root,update,()=>0)
 assert.equal(skip.length,2)
 assert.equal(archive.groups.length,2)
 const cars=archive.groups[0]
 assert.equal(cars.period,6)
 assert.equal(cars.streams.length,2)
 assert.equal(cars.frames,48)
 for(const [j,keys] of cars.streams.entries()){
  for(let i=0;i<cars.frames;i++){
   const b=i*10,ang=i*2*Math.PI/48+j
   assert.ok(Math.abs(keys[b]+700*Math.sin(ang))<.001)
   assert.ok(Math.abs(keys[b+1]-700*Math.cos(ang))<.001)
   assert.ok(Math.abs(keys[b+2]-100*(18+j))<.001)
   assert.ok(Math.abs(Math.hypot(...keys.subarray(b+3,b+7))-1)<.00001)
   assert.deepEqual(Array.from(keys.subarray(b+7,b+10)),[1,1,1])
  }
 }
 const face=archive.groups[1]
 assert.equal(face.clock,true)
 assert.ok(Math.abs(face.streams[0][10*face.frames/4+3]-.7071)<.001)
 const data=archive.encode()
 assert.equal(data.toString('ascii',0,4),'ERT6')
 assert.equal(data.readUInt32LE(4),2)
})
