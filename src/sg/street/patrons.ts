import * as T from 'three'
import {cos,sin,smooth,lerp} from '../../math'
import type {Performer} from '../performer'
import {B} from '../cut'
import {ribcage,placeHands} from '../grip'
import {Kit} from './kit'
import {F} from './finish'
import type {FloorPlan} from './plan'
import type {Seat} from './seating'

const tip=[0,.153,.078] as const
export function personalItem(plan:FloorPlan,s:Seat){
 if(s.job==='conversation')return
 const b=new Kit(plan)
 if(s.job==='drink'){
  b.turn(0,0,0,[[.029,-.068],[.032,-.062],[.041,.057],[.04,.061]],0xe5dac1,F.ceramic,22)
  b.cyl(0,-.066,0,.031,.006,b.ink,F.plain,22)
  b.cyl(0,0,0,.041,.066,0x205958,F.paper,22,.038)
  b.cyl(0,.061,0,.043,.011,b.ink,F.lacquer,24)
  b.cyl(0,.067,0,.038,.007,0xffcca5,F.lacquer,24,.039)
  for(const k of [-1,1])b.cyl(0,k*.024,0,.0416,.002,0xe3af62,F.bronze,24)
  b.oval(0,0,-.042,.014,.015,.002,0xf9ebd8,F.ceramic,14,6)
  b.tube([0,.064,.019],[0,.116,.029],.0047,b.ink,F.lacquer,9)
  b.tube([0,.114,.028],[...tip],.0047,b.ink,F.lacquer,9)
 }else{
  // Ceramic shell, twin cameras and a raised set of keys. The lit side
  // faces the owner, so the same prop works seen from behind the sofa.
  b.round(0,0,0,.084,.166,.013,.006,plan.scheme%2?0x143645:0x726365,F.chrome)
  b.round(0,0,.006,.08,.161,.005,.0023,0x193548,F.lacquer)
  b.round(0,.048,.008,.071,.029,.0028,.001,0x2584aa,F.led)
  for(let i=0;i<6;i++){
   const x=i%3===2?.007:-.01
   b.box(x,.017-.014*i,.0086,.041+.01*(i%2),.007,.001,i%3===2?0x73b291:0xb8dcee,F.led)
  }
  b.box(0,-.071,.0086,.027,.002,.002,0xe5dbee,F.led)
  for(const i of [0,1]){
   b.oval(.023,.064-i*.023,-.006,.01,.01,.004,b.ink,F.chrome,14,6)
   b.oval(.023,.064-i*.023,-.01,.006,.006,.002,0x173042,F.lacquer,14,6)
   b.box(-.042,.029-i*.02,0,.002,.014,.005,0xb7b8ae,F.chrome)
  }
 }
 return b.geometry()
}

const lip=new T.Vector3(),palm=lip.clone()
const grip=new T.Quaternion(),el=new T.Euler()
function pulse(t:number,a:number,b:number,span=.42){return smooth(a-span,a,t)*(1-smooth(b,b+span,t))}

// Keep body, phone and drink in one unscaled space. The fitted shoe and
// seat heights are world measurements so short and tall actors still sit.
export function posePatron(m:Performer,s:Seat,clock:number,item?:T.Object3D){
 const t=s.phase+clock,u=t%10.9,b=m.flex
 const reading=s.job==='reader',drinking=s.job==='drink',lounge=s.kind==='sofa'
 const sip=drinking?pulse(u,2.367,3.584,.791):0
 const speech=reading?0:drinking?pulse(u,6.12,9.32):pulse(u,.81,4.63)
 const words=speech*(.51+.31*sin(19*t)+.15*sin(31*t))
 const turn=reading?pulse(u,7.77,8.55,.52):0
 const nod=sin(t*5.63)*pulse(u,drinking?.81:7.23,drinking?1.33:8.05)
 const head=reading?-.462+turn*.48:-.029+.056*nod-.127*sip+.067*speech
 const gaze=reading?turn*(s.slot===0?.615:-.615):(.091+.076*sin(t*1.56))*(1-sip)
 m.pose({clock:t+s.slot,phase:0,speed:0,seated:1,talk:words,look:gaze,pitch:head})

 const scale=m.scale,h=s.height/scale+.091
 b[B.pelvis].position.set(0,h,0)
 b[B.pelvis].rotation.set(0,0,0)
 b[B.waist].rotation.set((lounge?.097:-.107)-speech*.058-sip*.044+.013*sin(t*1.93),0,.015*sin(.91*t))
 b[B.chest].rotation.set((reading?-.054:.041)+.011*sin(t*2.21),.046*sin(t*1.8),.012*cos(t*1.8))
 const {pelvis,knee,ankle}=m.cut
 const len1=Math.hypot(pelvis-knee,.022),len2=Math.hypot(knee-ankle,.027)
 for(let i=0;i<2;i++){
  const k=i*2-1,n=B.thighL+i*3
  const tibia=lounge?.323+.244*k:s.kind==='table'?-.241+k*.104:-.144+.182*k
  const hip=Math.acos((h-.107-len2*cos(tibia))/len1)-Math.atan2(.022,pelvis-knee)
  const shin=tibia+Math.atan2(.027,knee-ankle)
  b[n].rotation.set(hip,-k*(.067+.069*m.cut.male+(lounge?.064:0)),0,'YXZ')
  b[n+1].rotation.set(shin-hip,0,0)
  b[n+2].rotation.set(-shin,-k*.086,0)
 }
 const frame=ribcage(m)
 if(item){
  if(drinking){
   // Track the actual inner lip, including speech, nod and head turn.
   b[B.neck].updateMatrix();b[B.crown].updateMatrix()
   lip.fromArray(m.face.data.heads.points[m.id][520])
    .applyMatrix4(b[B.crown].matrix).applyMatrix4(b[B.neck].matrix).applyMatrix4(frame)
   lip.y-=tip[1];lip.z-=tip[2]
   item.position.set(.032*sin(t),.957/scale+.01*sin(t*2.2),-.391-.015*sin(t*1.6)).lerp(lip,sip)
   item.rotation.set(0,0,0)
  }else{
   item.position.set(.018*sin(.83*t),.953/scale+.017*cos(1.49*t)-.037*turn,(lounge?-.339:-.387)+.017*sin(t*1.74))
   item.rotation.set(-.499+.066*sin(.974*t),-.076*sin(t),.056*cos(t*1.331))
  }
 }
 for(let i=0;i<2;i++){
  const k=i*2-1
  let curl=.442
  if(item&&reading){
   const swipe=.5+.5*sin(t*4.05)
   palm.set(.039*k,i?-.023+.014*swipe:-.022,.006).applyQuaternion(item.quaternion).add(item.position)
   grip.setFromEuler(el.set(1.711+i*.148,.279*k,.041*k,'YXZ'))
   curl=.812
  }else if(item){
   palm.copy(item.position);palm.x+=.038*k;palm.y+=.013*k
   grip.setFromEuler(el.set(1.647+.211*sip,.336*k,.069*k,'YXZ'))
   curl=.745
  }else{
   const emphasis=(.62+.38*sin(t*4.16-k))*speech
   const beat=i?emphasis:emphasis*.409
   palm.set(k*(.166+.066*beat+.017*sin(t*2.13)),(.866+.174*beat)/scale,-.454+.085*beat+.039*sin(t*1.452+k))
   grip.setFromEuler(el.set(1.663+beat*.497,k*(.201+.126*beat),k*(.212+1.046*beat),'YXZ'))
  }
  placeHands(m,i,palm,grip,1,curl,.539,.069)
 }
}
