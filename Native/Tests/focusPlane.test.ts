import test from 'node:test'
import assert from 'node:assert/strict'
import {PhotoCamera,projectedDepth,layoutPhoto} from '../Sim/photoCamera'

test('focal plane is perpendicular to a camera even with an off-axis sitter',()=>{
 assert.equal(projectedDepth([150.,150.,0.,0.,0.],[300.,100.,100.]),1.5)
 assert.equal(projectedDepth([1,2,3,0,0],[-400,1,2]),undefined)
 assert.equal(projectedDepth([2,3,4,0,0],[NaN,0,0]),undefined)
 for(const yaw of [-2.64,-1.37,.1,1.52,2.846]){
  for(const ratio of [.64,1.33,16/9,2.45,3.53])for(const code of [1,2,3]){
   const eye:[number,number,number]=[1126967,-1862451,214.9]
   const p=layoutPhoto(eye,yaw,code,ratio)
   const dep=projectedDepth(p,eye)!
   assert.ok(dep>.47&&dep<4)
   const dx=eye[0]-p[0],dy=eye[1]-p[1],dz=eye[2]-p[2]
   const edge=100*dep*Math.tan(p[6]*Math.PI/360),fc=Math.cos(p[3]),fs=Math.sin(p[3])
   const x=(-fs*dx+fc*dy)/(ratio*edge)
   const y=(-Math.sin(p[4])*(fc*dx+fs*dy)+Math.cos(p[4])*dz)/edge
   assert.ok(Math.abs(x)<.59&&Math.abs(y)<.833,JSON.stringify({yaw,code,ratio,x,y}))
   if(code===2&&ratio>1.41)assert.ok(x>.22)
  }
 }
})
test('repeated nudges respect the original free-camera box and reset the lens',()=>{
 const photo=new PhotoCamera(),base=[111,222,333,1.2,-.55,.11,62]
 photo.enter(base)
 for(let i=0;i<360;i++)photo.move(529,0,0,.1,-110,false)
 const result=photo.lens
 assert.ok(Math.abs(result[0]-111)<=7750&&Math.abs(result[1]-222)<=7750&&result[2]<=8083)
 assert.equal(result[6],14)
 photo.reset()
 assert.deepEqual(Array.from(photo.lens),base)
})
