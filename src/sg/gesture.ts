import * as T from 'three'
import {clamp,lerp,smooth} from '../math'
import {B} from './cut'
import {flinchTime} from './counter'
import {ribcage,placeHands} from './grip'
import type {Performer} from './performer'
import type {Gesture} from './streetHands'

const centre=new T.Vector3(),point=centre.clone(),aim=centre.clone()
const rot=new T.Quaternion(),glove=rot.clone(),e=new T.Euler()
export const supportBias=new T.Quaternion().setFromEuler(new T.Euler(1.278,-.176,-.264,'YXZ'))
export const supportPoint=new T.Vector3(-.043,-.011,-.018)
export const pistolBias=new T.Quaternion().setFromEuler(new T.Euler(1.554,0,.103,'YXZ'))

// Targets and bend poles are expressed in the actor's bind frame. The
// weapon is parented to the solved wrist, so the transition stays planted
// even in mid-stride, between aim and low ready, or when the view changes.
export function gesture(m:Performer,g:Gesture,eye?:T.PerspectiveCamera){
 const b=m.flex
 if(g.stagger){
  const t=flinchTime-g.stagger
  const kick=smooth(0,.079,t)*(1-smooth(.093,flinchTime,t))
  const side=g.staggerSide??1
  b[B.waist].rotation.x+=.132*kick
  b[B.chest].rotation.z+=side*.113*kick
  b[B.neck].rotation.x+=.147*kick
  b[B.crown].rotation.y-=side*.149*kick
 }
 const guard=g.guard,draw=g.draw
 const gain=Math.max(draw,guard)
 if(!gain)return
 const u=g.strike
 const drive=smooth(.117,.445,u)*(1-smooth(.47,.836,u))
 const wind=smooth(0,.161,u)*(1-smooth(.174,.328,u))
 const q=(drive-.29*wind)*guard
 const s=g.hand,r=g.recoil,f=g.focus
 const shift=draw*(.045+.044*f)+s*q*.279
 const waist=b[B.waist].rotation,chest=b[B.chest].rotation
 waist.x=lerp(waist.x,-.113-.214*q+.134*g.tilt*draw,gain)
 waist.y=lerp(waist.y,shift*.443-b[B.pelvis].rotation.y*.771,gain)
 waist.z=lerp(waist.z,.073*q*s-.024*draw,gain)
 chest.x=lerp(chest.x,.024+.162*g.tilt*draw-.167*q+.072*r,gain)
 chest.y=lerp(chest.y,shift*.61-b[B.pelvis].rotation.y*.229,gain)
 chest.z=lerp(chest.z,-.093*q*s+.032*draw,gain)
 b[B.neck].rotation.y-=shift*.464
 b[B.neck].rotation.x+=gain*(.072+.166*q)+draw*(-.094*f-.08*r)
 b[B.crown].rotation.y-=shift*.564
 b[B.crown].rotation.z+=.086*draw-.047*guard*s
 const frame=ribcage(m)
 centre.set(0,m.cut.shoulder-m.cut.rig[B.chest].point[1],0).applyMatrix4(frame)
 if(draw>0){
  const long=!!g.weapon,heavy=g.weapon==='rotary'
  const tilt=g.tilt-(long?.18:.094)*(1-f)+r*(heavy?.016:long?.041:.122)
  const reach=long?.281+.038*f-r*.021:.489+f*.062-r*.052
  if(eye){
   // Keep both sights collinear with the eye even when the stance,
   // character height and camera bob change. No second floating set of arms.
   const focus=smooth(0,1,f)
   const inverse=bias.copy(m.group.quaternion).invert()
   const at=point.subVectors(eye.position,m.group.position).applyQuaternion(inverse).divideScalar(m.scale)
   rot.copy(inverse).multiply(eye.quaternion)
   if(long)aim.set((heavy?.102:.074)*(1-focus),-(heavy?.255:.134)-.181*(1-focus)+.009*r,-.252-.031*focus+.017*r)
   else aim.set(.157*(1-focus),-.111-.135*(1-focus)+.038*r,-.447-.036*focus+.051*r)
   aim.applyQuaternion(rot).add(at)
   rot.multiply(glove.setFromEuler(e.set((long?.031:.132)*r,-.079*(1-focus),-.039*(1-focus),'YXZ')))
  }else{
   rot.setFromEuler(e.set(tilt+.063*(1-f)+r*.087,-.044,-.033,'YXZ'))
   aim.set(long?.092+.041*(1-f):.083+.107*(1-f),long?(heavy?-.243:-.041)-.159*(1-f):.011-.157*(1-f),-reach).applyAxisAngle(xAxis,tilt)
   aim.add(centre)
  }
  for(let j=0;j<2;j++){
   if(j){
    point.copy(aim)
    glove.copy(rot).multiply(pistolBias)
   }else{
    if(long)point.set(heavy?-.066:-.018,heavy?.182:.031,heavy?-.161:-.246)
    else point.copy(supportPoint)
    point.applyQuaternion(rot).add(aim)
    glove.copy(rot).multiply(supportBias)
   }
   placeHands(m,j,point,glove,draw,j?1.426:1.257,.561)
  }
 }else{
  for(let j=0;j<2;j++){
   const k=j?1:-1,own=k===s
   const punch=own?drive:0,cover=own?0:drive
   const y=.041+.012*k-.054*wind+.033*cover+.041*punch
   const d=.267+.041*k+punch*(.433-.04*k)-.103*wind-.034*cover
   point.set(k*(.143-.093*punch+.024*wind)+clamp(g.yaw,-.27,.27)*.51*punch,y,-d)
   point.add(centre)
   glove.setFromEuler(e.set(lerp(2.57,1.593,punch),k*.123,k*(.098-1.15*punch),'YXZ'))
   placeHands(m,j,point,glove,guard,1.63,.643+.72*punch)
  }
 }
}
const bias=rot.clone(),xAxis=new T.Vector3(1,0,0)

// Palms toward the street, fingers apart, elbows below the shoulders.
// This is a response to a sustained stop. It never consumes player input.
export function showHands(m:Performer,amount:number,t:number){
 const b=m.flex
 b[B.waist].rotation.x-=.086*amount
 b[B.chest].rotation.x+=.063*amount
 b[B.crown].rotation.x-=.121*amount
 ribcage(m)
 for(let i=0;i<2;i++){
  const s=2*i-1
  const delay=.076*(s>0?1:0)
  const w=clamp((amount-delay)/(1-delay))
  const breath=Math.sin(2.316*t+s)
  point.set(s*(.384+.016*breath),1.702+.017*s+.008*breath,-.158+.026*s)
  glove.set(s*Math.SQRT1_2,0,Math.SQRT1_2,0)
   .multiply(rot.setFromEuler(e.set(-.079,s*.131,s*.086)))
  placeHands(m,i,point,glove,w,.081,1.13,-.158)
 }
}
