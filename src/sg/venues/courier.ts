import {lerp,sin,cos,clamp,smooth} from '../../math'
import {grasp} from '../grasp'
import {B} from '../cut'
import type {Gelam} from '../gelamCourse'
import type {Motor} from '../../motion'
import type {Performer} from '../performer'

export function courier(body:Performer,p:Motor,r:Gelam){
 const b=body.flex,climb=r.climbing,t=r.clock
 const stretch=r.through,slide=p.duck
 const contact=r.mantle?sin(r.vault*Math.PI):0
 const reach=r.line?smooth(0,.24,r.line.elapsed)*(1-smooth(.921,1,r.timeOnLine)):0
 const hang=clamp(stretch+reach)
 const hands=Math.max(hang,climb?smooth(0,.23,climb):0,contact)
 const flying=p.air&&!r.line?smooth(0,.18,t-r.jumpTime):0
 if(!(r.line||climb||slide>.009||contact||flying))return
 const s=sin(p.step)
 body.pose({clock:t,phase:p.step,speed:r.line||climb?0:p.speed,air:flying,slide,crouch:slide*.74})
 const hips=b[B.pelvis]
 hips.position.y-=.414*slide
 hips.rotation.x+=.821*slide
 b[B.waist].rotation.x-=.313*slide+.254*contact
 b[B.crown].rotation.x-=.227*slide+.319*hands
 if(flying){
  const rise=clamp(.5+p.vy/15)
  b[B.waist].rotation.x-=.223*flying
  b[B.thighR].rotation.x+=flying*(.218+.766*rise)
  b[B.kneeR].rotation.x-=flying*(.618+.191*rise)
  b[B.thighL].rotation.x-=.715*flying*rise
  b[B.kneeL].rotation.x-=.437*flying*(1-rise)
  b[B.armR].rotation.x-=.473*flying*rise
  b[B.armL].rotation.x+=.487*flying*rise
 }
 if(slide){
  // The knees should point out along the tiles while the upper body
  // leans back. Counterrotate the legs out of the pelvis' local pitch.
  for(const j of [B.thighL,B.thighR]){
   b[j].rotation.x-=.911*slide
   b[j+2].rotation.x+=.414*slide
  }
 }
 if(!hands)return
 hips.rotation.set(hang*.216-.149*contact,climb?.132*s:0,hang*.068*sin(t*4.11))
 hips.position.x=climb?.065*s:0
 hips.position.z=.023
 hips.position.y=lerp(hips.position.y,body.cut.pelvis-.068*hang,hands)
 b[B.waist].rotation.y*=1-hands
 b[B.chest].rotation.y*=1-hands
 for(const j of [0,1]){
  const arm=j?B.armR:B.armL,leg=j?B.thighR:B.thighL,k=j?1:-1
  const up=s*k,ankle=climb?cos(p.step)*k:0
  const angle=climb?1.592+.624*up:contact?1.52-1.19*r.vault:2.325
  const bend=climb?.673-.239*up:contact?.798*contact:.742
  const armJoint=b[arm].rotation
  armJoint.set(lerp(armJoint.x,angle,hands),k*.069,k*(climb?.064:-.067),'XYZ')
  b[arm+1].rotation.set(lerp(b[arm+1].rotation.x,bend,hands),k*.156,0)
  b[arm+2].rotation.set(-.278,-k*.935,k*.087)
  b[arm+3].rotation.z=-k*.967
  if(hang>.01)grasp(body,k,k*.177,1.802,-.134,hang,k*.66,-.15,-.997)
  if(climb>.281){
   const v=p.y+1.509+.194*up
   const y=Math.round((v-.331)/.351)*.351+.331
   grasp(body,k,k*.26,y-p.y,-.469,.884*smooth(.28,.39,climb),k*.59,-1,.461)
  }
  const thigh=climb?.743-.564*up:hang?.632+.225*k+.07*sin(t*2.39):1.05+k*.351
  b[leg].rotation.x=lerp(b[leg].rotation.x,thigh,hands)
  b[leg+1].rotation.x=lerp(b[leg+1].rotation.x,climb?-1.031+.671*up:-1.164-.238*k,hands)
  b[leg+2].rotation.x=lerp(b[leg+2].rotation.x,.304-.14*ankle,hands)
 }
}
