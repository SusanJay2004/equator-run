import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {helmetShell,jetHelmet} from '../../src/sg/riderHelmet'

test('the jet shell sits outside every passenger crown and leaves the moving mouth and eyes visible',()=>{
 for(let k=0;k<16;k++){
  const head=readFileSync(join(process.env.EQUATOR_WORK!,'Cast','Cameo'+k+'.cage'))
  const count=head.readUInt32LE(0)
  let checked=0
  for(let j=0;j<count;j++){
   const x=head.readFloatLE(8+12*j),y=head.readFloatLE(12+12*j),z=head.readFloatLE(16+12*j)
   if(y<.07||z<-.065&&y<.158)continue
   const [rx,ry,rz,cy,cz]=helmetShell
   const ellipsoid=Math.hypot(x/rx,(y-cy)/ry,(z-cz)/rz)
   assert.ok(ellipsoid<.97,'head '+k+' extends through the padded shell '+ellipsoid)
   checked++
  }
  assert.ok(checked>200)
 }
 const versions=[0,1,2].map(n=>jetHelmet(n))
 for(const {coords,indices} of versions){
  assert.ok(indices.length>150&&coords.every(Number.isFinite))
  for(let i=0;i<coords.length;i+=5){
   const x=coords[i],y=coords[i+1],z=coords[i+2]
   assert.ok(Math.abs(x)>.067||z>-.084||y>.143||y<.021,'eye and mouth opening')
  }
 }
 assert.ok(versions[0].indices.length>versions[1].indices.length)
 assert.ok(versions[2].indices.length<versions[1].indices.length*.55)
})
