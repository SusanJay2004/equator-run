import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {B} from '../../src/sg/cut'
import {Motion} from '../Sim/actor'

test('when stopped the player shows both open hands without crossing the face or pinning an elbow',()=>{
 for(let id=0;id<4;id++){
  const m=new Motion(id),p=m.actor
  const last=[new Vector3(),new Vector3()]
  for(let j=0;j<=60;j++){
   const halt=j/60
   m.sample({phase:.435,speed:0,street:true,clock:32+halt,halt})
   p.group.updateMatrixWorld(true)
   const at=(n:number)=>p.flex[n].getWorldPosition(new Vector3()).divideScalar(p.scale)
   const head=at(B.crown),neck=at(B.neck)
   for(let i=0;i<2;i++){
    const s=2*i-1,n=B.armL+4*i
    const palm=at(n+3),elbow=at(n+1)
    if(j)assert.ok(palm.distanceTo(last[i])<.054,'snap '+[id,i,j,palm.distanceTo(last[i])])
    last[i]=palm
    assert.ok(palm.distanceTo(head)>.216&&elbow.distanceTo(neck)>.211,'head clearance')
    if(j!==60)continue
    assert.ok(palm.y>head.y+.065&&s*palm.x>.254,'raised hand '+palm.toArray())
    assert.ok(elbow.y>1.196&&s*elbow.x>.29&&elbow.y<head.y-.12,'elbow '+elbow.toArray())
    const face=new Vector3(-s,0,0).transformDirection(p.flex[n+2].matrixWorld)
    assert.ok(face.z<-.789,'palm normal '+face.toArray())
   }
  }
 }
})
