import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import {TAU} from '../../src/math'
import {footing} from '../../src/sg/stride'

test('the last step before a wall leaves room for the toe, knee, elbow and free hand',()=>{
 const probe=new Vector3()
 let worst=0,label='',steps=0,shift=0
 for(let id=0;id<4;id++){
  const m=new Motion(id),p=m.actor
  for(const speed of [0,1.14,5.72,9.46])for(let j=0;j<12;j++)for(let n=0;n<20;n++){
   const angle=TAU*j/12,x=Math.sin(angle),z=-Math.cos(angle)
   const phase=TAU*n/20,range=[.247,.33,.452,.679][(n+j)%4]
   const axisX=n%3===0?x:0,axisF=n%3===0?-z:1
   const feet=[-1,1].map(side=>footing(phase,speed,side,id,axisX,axisF))
   const step={street:true,clock:n/8,phase,speed,axisX,axisF,feet,driveLean:.23,crossLean:.13}
   m.sample(step,{x,z,range})
   p.group.updateMatrixWorld(true)
   const near=(k:number,d:number,x0=0,y0=0,z0=0)=>{
    probe.set(x0,y0,z0).applyMatrix4(p.flex[k].matrixWorld)
    const depth=probe.x*x+probe.z*z+d-range
    if(depth>worst){worst=depth;label=[id,speed,j,n,k,range,probe.x,probe.z].join(' ')}
   }
   for(let i=0;i<=1;i++){
    near(B.ankleL+i*3,.051,0,-.074,-.149)
    near(B.ankleL+i*3,.058,0,-.066,.047)
    near(B.kneeL+i*3,.073)
    near(B.elbowL+i*4,.061)
    near(B.wristL+i*4,.049)
    near(B.pipL+i*3,.037)
    near(B.dipL+i*3,.033)
   }
   near(B.crown,.131)
   shift=Math.max(shift,Math.hypot(p.flex[0].position.x,p.flex[0].position.z))
   steps++
  }
 }
 assert.equal(steps,3840)
 assert.ok(worst<.012,'wall contact '+worst+' at '+label)
 assert.ok(shift<.279,'movement too far from collision centre '+shift)
})

test('a runner parallel to a wall keeps a stable line as the near arm passes the hip',()=>{
 for(let id=0;id<4;id++)for(const x of [-1,1]){
  const m=new Motion(id),p=m.actor
  const line:number[]=[]
  for(let n=0;n<52;n++){
   m.sample({street:true,clock:n/60,phase:n*.203,speed:9.46},{x,z:0,range:.247})
   line.push(p.flex[B.pelvis].position.x)
  }
  const delta=Math.max(...line.slice(1).map((v,i)=>Math.abs(v-line[i])))
  const width=Math.max(...line)-Math.min(...line)
  assert.ok(delta<.013&&width<.074,'hip sway '+[id,x,delta,width])
 }
})
