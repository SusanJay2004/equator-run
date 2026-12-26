import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RNG,TAU} from '../src/math'
import {Pavement} from '../src/sg/pavement'
import {Bumper} from '../src/sg/bumper'
import {entropy} from '../src/sg/atlas'

test('a rain tree at a tile seam blocks feet, the bumper and a camera in the next tile',()=>{
 const mesh=new Pavement(),root={x:5.986,y:0,z:2.4,height:1,yaw:.794,kind:0}
 const drop=mesh.vegetation([root])
 const angle=new RNG(entropy(523)).range(0,TAU)+root.yaw
 for(const y of [.332,.77,1.31]){
  const t=(y+.4)/1.86
  const x=root.x+Math.cos(angle)*.107*t,z=root.z+Math.sin(angle)*.107*t
  const radius=.443+(.265-.443)*t
  const hit=mesh.trace({x:x+2,y,z},{x:x+radius*.6,y,z})
  assert.ok(Math.abs(hit-(2-radius))<.002,'trace at '+y+'m: '+hit)
  const gap=mesh.bump(x+radius+.159,0,z,.244,y,y+.02).push
  assert.ok(gap>.082&&gap<.092,'ankle at '+y+'m: '+gap)
  const p={x:x+radius+.87,y:0,z,yaw:0}
  const car=mesh.bump(p.x,0,p.z,.964,y,y+.01,false,new Bumper().set(p,2.22,.964))
  assert.ok(car.push>.09&&car.push<.099,'clearance at '+y+'m: '+car.push)
 }
 drop()
 assert.equal(mesh.bump(root.x+.21,0,root.z,.25).push,0)
 assert.equal(mesh.trace({x:8,y:.36,z:root.z},{x:4,y:.36,z:root.z}),4)
})

test('a rotated, scaled palm blocks a ray at the actual curve, not at a vertical extension',()=>{
 const mesh=new Pavement(),k=1.77,kind=3
 const lean=new RNG(entropy(kind*773+523)).range(-.684,1.133)
 for(const yaw of [0,.413,2.211,3.4]){
  const drop=mesh.vegetation([{x:0,y:.04,z:0,height:k,kind,yaw}])
  for(let j=0;j<8;j++){
   const u=j/8,v=u+.125,r=k*((.189+.177)*.5-.07*u)
   const along=k*lean*(u*u+v*v)/2,y=k*8.363*(u+.0625)
   const x=along*Math.cos(yaw),z=along*Math.sin(yaw)
   const mid=mesh.trace({x,y,z:z+2},{x,y,z:z-2})
   assert.ok(Math.abs(mid-(2-r))<.002,'segment '+j+' had distance '+mid)
  }
  assert.equal(mesh.bump(0,k*9,0,.314).push,0)
  drop()
 }
})
