import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {B} from '../../src/sg/cut'
import {Motion} from '../Sim/actor'
import {stepMetres} from '../../src/sg/stride'
import {TAU} from '../../src/math'

test('step frequency builds from the walk through a steady run to the sprint',()=>{
 let prior=0
 for(let v=1.2;v<9.47;v+=.05){
  const cadence=v*60/stepMetres(v)
  assert.ok(cadence>prior-.42,'step rate reverses at '+v)
  prior=cadence
 }
 for(const [v,min,max] of [[1.83,124,157],[3.12,153,185],[5.72,181,211],[9.46,230,280]]){
  const rate=v*60/stepMetres(v)
  assert.ok(rate>min&&rate<max,'steps/min at '+v+': '+rate)
 }
})
test('a forward run finishes the drive behind the hip, then recovers the heel smoothly before touch-down',()=>{
 for(const id of [0,1,2,3])for(const speed of [5.72,9.46]){
  const m=new Motion(id),p=m.actor,step=stepMetres(speed)
  const at=(j:number)=>p.flex[j].getWorldPosition(new Vector3()).divideScalar(p.scale)
  const frames=[]
  for(let n=0;n<160;n++){
   const w=n/160
   m.sample({phase:TAU*w,speed,clock:w*2*step/speed,street:true})
   p.group.updateMatrixWorld(true)
   const hip=at(B.pelvis),heel=at(B.ankleR),knee=at(B.kneeR),wrist=at(B.wristR)
   const thigh=at(B.thighR),arm=at(B.armR),elbow=at(B.elbowR)
   const bend=Math.PI-thigh.sub(knee).angleTo(heel.clone().sub(knee))
   frames.push({w,heel,knee,hip,wrist,bend,clearance:arm.y-elbow.y})
  }
  const stride=frames.filter(p=>p.w>.19&&p.w<.52)
  const swing=frames.filter(p=>p.w>.35&&p.w<.64)
  const rear=Math.max(...stride.map(p=>p.heel.z-p.hip.z))
  const trail=Math.max(...stride.map(p=>p.knee.z-p.hip.z))
  const fold=Math.max(...swing.map(p=>p.heel.y))
  const label=[id,speed,rear,trail,fold].map(v=>v.toFixed(3)).join(' ')
  // Avoid a locked shin on the final downswing and a rear elbow at shoulder height.
  assert.ok(frames.every(p=>p.w<.9&&p.w>.06||p.bend>.291),'stiff landing '+label)
  assert.ok(frames.every(p=>p.clearance>.061),'high rear elbow '+label)
  assert.ok(rear>.474&&trail>.112,'rear drive '+label)
  assert.ok(fold>.54&&fold<.796,'recovery '+label)
  assert.ok(frames.every(({wrist})=>wrist.y>.762&&wrist.y<1.61),'free arm range '+label)
 }
})

import {roofLevel} from '../../src/sg/impulse'
import {boundsOf} from '../../src/sg/access'
test('a shoe over the curved taxi roof clears the lamp through the landing blend and a crouch',()=>{
 const cab={...boundsOf({x:0,y:0,z:0,yaw:0},5),mobile:true}
 for(let id=0;id<4;id++){
  const m=new Motion(id),p=m.actor
  let worst=0,place=''
  for(const side of [-.642,-.53,-.25,-.058,.122,.312,.53,.615]){
   const y=roofLevel(cab,side,0,false,.145)!
   const floorAt=(x:number,z:number)=>Math.min(.287,Math.max(-.21,(roofLevel(cab,x+side,z)??1.2)-y))
   for(let n=0;n<24;n++){
    const action={street:true,onRoof:true,phase:n*.116,speed:.026,clock:n/60,floorAt,
     left:floorAt(-.14,-.043),right:floorAt(.14,-.043),
     air:n<10?.54*Math.exp(-.27*n):0,crouch:n<11?0:(n-11)/12}
    m.sample(action)
    p.group.updateMatrixWorld(true)
    for(const bone of [B.ankleL,B.ankleR])for(const x of [-.038,0,.038]){
     for(const [h,z] of [[.107,-.156],[.108,.074],[.096,-.026]]){
      const a=new Vector3(x,-h,z).applyMatrix4(p.flex[bone].matrixWorld)
      const surface=roofLevel(cab,a.x+side,a.z,false)
      if(surface===undefined||Math.abs(a.x+side)>.77)continue
      const lamp=Math.abs(a.x+side)<.296&&Math.abs(a.z-.04)<.122
      const gap=y+a.y-(lamp?1.586:surface)
      if(gap<worst){worst=gap;place=[id,side,n,bone,h,z].join('/')}
     }
    }
   }
  }
  assert.ok(worst>-.007,'foot below roof by '+(-worst)+' at '+place)
 }
})
