import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {Cut} from '../../src/sg/cut'
import {detailing} from '../Forge/atelier'

test('court no. 07 reads from the outside and the tapes miss the chest badge',()=>{
 const b=new Batch(),s=(a:number,h:number,d=0):[number,number,number]=>[Math.sin(a),h,Math.cos(a)]
 detailing(3,new Cut(2),b,s,1160)
 const mesh=b.geometry()
 const p=mesh.getAttribute('position')
 let left=0,right=0,covered=0
 for(let n=0;n<p.count;n++){
  const x=p.getX(n),h=p.getY(n),z=p.getZ(n)
  if(z<-.857&&Math.abs(h-1240)<14.1&&Math.abs(x)>.083&&Math.abs(x)<.516){
   if(x<0)left++;else right++
  }
  if(z>0&&Math.abs(Math.atan2(x,z)-.705)<.221&&Math.abs(h-1364)<21)covered++
 }
 assert.ok(left>right*2,`bottom stroke of the zero on the wrong side, left=${left} right=${right}`)
 assert.equal(covered,0)
 mesh.dispose()
})
