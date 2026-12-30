import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fitCoach,hulls} from '../Sim/framing'
test('all turntables keep the body between the controls and the right edge',()=>{
 for(const ratio of [1.25,4/3,1.6,16/9,21/9,32/9]){
  for(const [id,box] of hulls.entries()){
   for(let j=0;j<36;j++)for(const pitch of [-.032,.171,.33,.783]){
    const az=j*Math.PI/18
    const pose=fitCoach(id,ratio,az,pitch,1,false,false)
    const {x,y,z,yaw,fov}=pose
    const c=Math.cos(yaw),s=Math.sin(yaw),h=Math.cos(pitch),v=Math.sin(pitch)
    const th=Math.tan(fov*Math.PI/360)
    assert.ok(Math.hypot(x,y)<17.744&&z>0&&z<10.4,JSON.stringify({pose,id,ratio}))
    for(let k=0;k<8;k++){
     const a=box[k&1?3:0]/100-x,b=box[k&2?4:1]/100-y,e=box[k&4?5:2]/100-z
     const f=h*(a*c+b*s)-v*e
     const u=(-s*a+c*b)/(f*th*ratio),t=(v*(c*a+s*b)+h*e)/(f*th)
     assert.ok(f>0&&u>-.351&&u<.958&&t>-.681&&t<.821,JSON.stringify({id,pose,ratio,u,t}))
    }
   }
  }
 }
})

import {eyeMounted} from '../Sim/framing'
test('a cutaway cannot show an isolated first person torso on the road',()=>{
 const at={x:24438.51,y:31.32,z:-13335.87}
 const lens=Float64Array.of(-at.z*100,at.x*100,at.y*100,0,0,0,45)
 assert.equal(eyeMounted(lens,at),true)
 for(let d=0;d<3;d++){
  lens[d]+=80
  assert.equal(eyeMounted(lens,at),false)
  lens[d]-=80
 }
})
