import test from 'node:test'
import assert from 'node:assert/strict'
import {establish,views} from '../Sim/establish'

test('production gameplay never selects the developer river or street cameras',()=>{
 const f=new Float64Array([1,2,3,4,5,6,7])
 for(const j of [-1,0,172,770,814,828,869,870+views.length,999])
  assert.equal(establish(f,j,119),false)
 assert.deepEqual([...f],[1,2,3,4,5,6,7])
})

test('fixed-step city cameras hold their exact survey marks at the centre of each track',()=>{
 const f=new Float64Array(7),yaw=Math.PI/180
 assert.ok(views.length>=16)
 assert.equal(new Set(views.map(q=>q.name)).size,views.length)
 views.forEach(({eye,heading,pitch,fov,hour},i)=>{
  assert.ok(hour>=0&&hour<24)
  let prior:number[]=[]
  for(let j=1;j<=452;j++){
   assert.equal(establish(f,870+i,j),true)
   assert.ok(f.every(Number.isFinite))
   if(j===228){
    assert.ok(Math.abs(f[0]+eye[1]*100)<.00001)
    assert.ok(Math.abs(f[1]-eye[0]*100)<.00001)
    assert.ok(Math.abs(f[2]-eye[2]*100)<.00001)
    assert.ok(Math.abs(f[3]-heading*yaw)<.000001)
    assert.ok(Math.abs(f[4]-pitch*yaw)<.000001)
    const horizontal=2*Math.atan(Math.tan(f[6]*yaw*.5)*16/9)/yaw
    assert.ok(Math.abs(horizontal-fov)<.000001)
   }
   if(j>1){
    const d=Math.hypot(f[0]-prior[0],f[1]-prior[1],f[2]-prior[2])
    assert.ok(d<46&&Math.abs(f[3]-prior[3])<.008&&Math.abs(f[4]-prior[4])<.008)
    if(j<=75||j>=382)assert.equal(d,0)
   }
   prior=[...f]
  }
 })
})
