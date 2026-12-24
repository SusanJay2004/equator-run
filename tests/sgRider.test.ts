import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {TwoWheels} from '../src/sg/twoWheels'
import {Touring} from '../src/sg/touring'
import {Motor} from '../src/motion'

import type {Traveller} from '../src/sg/traveller'
test('2070 / four riders keep both palms on the bars and both shoes on the cranks',()=>{
const w={map:new Map()} as any,mat={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const p=new Motor({x:0,y:0,z:0,yaw:0})
const v=new T.Vector3(),target=v.clone()
const people=[0,1,2,3].map(id=>new Performer(id,mat,w,data,true))
for(const id of [9,10,11]){
 const rig=id>=9&&id<=11?new TwoWheels(mat.d,w,id,0xff6500):new Touring(mat.d,w,id,0xff6500)
 p.model=id
 for(const speed of [0,3,22]){
 let worst=0,pedal=0,roof=0,desc=""
 for(const m of people){
  for(let j=-12;j<=12;j++){
   p.steering=j/12;p.speed=speed
   for(let it=0;it<(id===11?16:1);it++){
   p.legs.angle=it*Math.PI/8
   rig.pose(p)
   if(rig instanceof TwoWheels)rig.drive(p as Traveller)
   rig.seat(m,1.026,p.steering,false)
   rig.group.updateMatrixWorld(true)
   for(let k=0;k<2;k++){
    const side=k?1:-1,riding=rig instanceof TwoWheels
    const anchor=riding?rig.bars:rig.helm
    target.set(side*(riding?id===9?.313:id===10?.272:.201:.166),riding?0:.033,0).applyQuaternion(anchor.quaternion).add(anchor.position)
    v.set(-.026*side,-.089,-.005).applyMatrix4(m.flex[7+k*4].matrixWorld)
    if(v.distanceTo(target)>worst){worst=v.distanceTo(target);desc=[m.id,side,j,v.toArray().map(n=>+n.toFixed(3)).join(","),target.toArray().map(n=>+n.toFixed(3)).join(",")].join(" ")}
    if(id===11){
     const a=p.legs.angle
     target.set(side*.119,.295+side*.169*Math.cos(a),.049-side*.169*Math.sin(a))
     v.set(0,-.113,-.075).applyMatrix4(m.flex[15+k*3].matrixWorld)
     pedal=Math.max(pedal,v.distanceTo(target))
    }
   }
   }
  }
  rig.leave(m)
 }

 assert.ok(worst<.0012,'handle gap on '+id+' @ '+speed+': '+worst+' / '+desc)
 assert.ok(pedal<.0012,'pedal gap '+pedal)
 }
 rig.dispose()
}
for(const m of people)m.dispose()
mat.standard.dispose()
})
