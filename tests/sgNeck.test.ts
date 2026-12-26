import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackFaces,refine} from '../src/sg/facialMesh'

const {heads}=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
test('The neck widens into the shoulder yoke, but stays inside the raised collar',()=>{
 for(const [i,base] of heads.points.entries()){
  const points=refine(base,heads.quads).points
  const side=(a:number,b:number,sign:number)=>{
   const xs=points.filter(([x,y,z])=>y>a&&y<b&&z>-.031&&x*sign>0)
   assert.ok(xs.length>=9)
   return Math.max(...xs.map(p=>Math.abs(p[0])))
  }
  const nape=points.filter(([x,y,z])=>y>-.018&&y<.04&&Math.abs(x)<.021&&z>0)
  for(const sign of [-1,1]){
   const low=side(-.044,-.029,sign),mid=side(-.007,.004,sign)
   assert.ok(low-mid>.005&&low-mid<.018,'taper '+[i,sign,low,mid])
   assert.ok(low<(i%2?.060:.054)&&mid>(i%2?.041:.034))
  }
  assert.ok(Math.max(...nape.map(p=>p[2]))<(i%2?.071:.064))
 }
})
test('Turning the head keeps the front neck behind the jawline',()=>{
 for(const [i,points] of heads.points.entries()){
  for(const [x,y,z] of points){
   assert.ok(Number.isFinite(x+y+z))
   if(y<-.009)assert.ok(z>-.051&&z<.079,JSON.stringify([i,x,y,z]))
  }
 }
})
