import * as T from 'three'
import {smooth,sin} from '../math'
import type {Performer} from './performer'
import {B} from './cut'
import {placeHands,ribcage} from './grip'

const shoulder=new T.Matrix4(),hand=new T.Vector3(),attitude=new T.Quaternion()
const angle=new T.Euler(),frame=new T.Quaternion()

// Model-space contact poses for the turntable and photo mode. Recompute
// the anchor after the pose, so rotating the head does not leave the
// fingers behind or drive the glove through a cheek.
export function stance(m:Performer,amount:number,clock:number){
 const w=smooth(.017,.827,amount)
 if(!w)return
 const b=m.flex,id=m.id,phase=sin(clock*1.718+id)
 for(const i of [0,1]){
  const arm=B.armL+4*i,dir=i?1:-1
  const loose=dir*(.178+.009*phase+.016*id)
  const relax=(j:number,x:number,y:number,z:number)=>{
   attitude.setFromEuler(angle.set(x,y,z,'ZXY'))
   b[j].quaternion.slerp(attitude,w)
  }
  relax(arm,-.14+dir*.049+.019*phase,.087*dir,loose)
  relax(arm+1,.276+.081*dir-.016*phase,-.148*dir,-.128*dir)
  relax(arm+2,-.113,-.083*dir,-.031*dir)
  relax(arm+3,.147,-.022*dir,-.26*dir)
 }
 const chest=ribcage(m)
 function grip(i:number,space:T.Matrix4,x:number,y:number,z:number,tilt:number,turn:number,roll:number,curl:number,wing:number,pole:number){
  hand.set(x,y,z).applyMatrix4(space)
  frame.setFromRotationMatrix(space)
  attitude.setFromEuler(angle.set(tilt,turn,roll,'ZYX')).premultiply(frame)
  placeHands(m,i,hand,attitude,w,curl,wing,pole)
 }
 if(id===0){
  // Keep the ear on the same side of the shoulder as the hand during
  // an orbit. Beyond this range the viewer is seeing the back of the bob.
  for(const j of [B.neck,B.crown]){
   const y=b[j].rotation.y,limit=j===B.neck?.104:.272
   b[j].rotation.y+=w*(limit*Math.tanh(y/limit)-y)
  }
  b[B.neck].updateMatrix()
  b[B.crown].updateMatrix()
  shoulder.copy(chest).multiply(b[B.neck].matrix).multiply(b[B.crown].matrix)
  grip(0,shoulder,-.117,.053,-.048,3.968,.078,-.218,.278,.316,-.842)
 }else if(id===1){
  grip(1,chest,.093,.111+.002*phase,-.181,2.573,1.46,.368,.411,.187,-.818)
 }else if(id===2){
  grip(1,b[B.pelvis].matrix,.163,.042,-.054,.541,.099,-.38,.327,.832,.309)
 }else{
  // Stagger the arms in depth as well as height across the placket.
  grip(0,chest,.192,.054,-.214,1.478,-1.373,.055,.52,.327,-1.819)
  grip(1,chest,-.169,-.063,-.163,1.773,1.386,-.196,.551,.439,-1.214)
 }
}
