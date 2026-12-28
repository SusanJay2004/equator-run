import type {Footing} from './stride'
import {curlDigits} from './grip'
import {stance} from './stance'
import {gesture} from './gesture'
import type {Gesture} from './streetHands'
import {streetPose} from './walkRig'
import {steps} from './rhythm'
import type {GroundContacts} from './contacts'
import * as T from 'three'
import {clamp,sin,cos,TAU,smooth,lerp,decay} from '../math'
import {Optics} from './optics'
import {Fabric} from './fabric'
import {Lettering} from './wordmarks'
import {Portrait} from './portrait'
import {Faces} from './facialMesh'
import {actorLayers,castStyles} from './costume'
import {sportswear} from './fibres'
import {B,Cut} from './cut'
import {jacket,setPalette} from './jacket'
import {tailoring,type Passenger} from './attire'
import {teamKit,type Team} from './teamKit'
import {trousers} from './trousers'
export interface Action{
 flight?:{lead:number;vy:number;compression:number}
 clock:number;phase:number;speed:number;street?:boolean;feet?:Footing[];axisX?:number;axisF?:number
 eye?:T.PerspectiveCamera;gesture?:Gesture;greeting?:number;waveSide?:number;routine?:number;slide?:number;rest?:number;crouch?:number;air?:number;swim?:number;seated?:number;steer?:number;lean?:number
 kerb?:number;floorAt?:(x:number,z:number)=>number;driveLean?:number;crossLean?:number;look?:number;pitch?:number;talk?:number;left?:number;right?:number;stride?:number;portrait?:number
}
export type FittedActor={body:T.BufferGeometry;head:T.BufferGeometry[];kit?:number}
export class Performer{
 group=new T.Group()
 body:T.SkinnedMesh
 face:Portrait
 skeleton:T.Skeleton
 flex:T.Bone[]=[]
 cut:Cut
 material:T.ShaderMaterial
 readonly scale:number
 constructor(readonly id:number,f:Fabric,words:Lettering,data:Faces,fine=true,guest?:Passenger,team?:Team,fit?:FittedActor){
  this.scale=castStyles[id].height
  const c=this.cut=new Cut(id,fine)
  if(fit){this.outfit=fit.kit??0;setPalette(c,this.outfit)}
  else{
   if(team)teamKit(c,data,team)
   else{
    if(guest)tailoring(c,data,guest)
    else jacket(c,words,data)
    trousers(c,!guest)
   }
  }
  const g=fit?.body??c.bind()
  this.material=sportswear(f.d)
  this.body=new T.SkinnedMesh(g,this.material)
  this.body.frustumCulled=false
  this.group.add(this.body)
  for(const {point,parent} of c.rig){
   const b=new T.Bone()
   b.position.set(...point)
   if(parent>=0){
    const p=c.rig[parent].point
    b.position.x-=p[0];b.position.y-=p[1];b.position.z-=p[2]
    this.flex[parent].add(b)
   }else this.body.add(b)
   this.flex.push(b)
  }
  this.skeleton=new T.Skeleton(this.flex)
  this.body.bind(this.skeleton)
  this.face=new Portrait(id,f,data,fine,guest,team,fit?.head)
  this.flex[B.crown].add(this.face.group)
  this.group.scale.setScalar(this.scale)
  actorLayers(this.group)
  this.pose({clock:0,phase:0,speed:0})
 }
 private outfit=0
 // Recut only the skinned clothing. All looks share the performer's
 // existing joints, eye tracking, hair, portrait atlas and gait.
 wear(kit:number,words:Lettering,data:Faces){
  if(this.outfit===kit)return
  const c=new Cut(this.id,this.cut.fine)
  setPalette(c,kit)
  jacket(c,words,data)
  trousers(c)
  const garment=c.bind()
  this.body.geometry.dispose()
  this.body.geometry=garment
  this.cut=c
  this.outfit=kit
 }
 // Two-link IK under the pelvis keeps stance feet on the road. Both
 // feet have independent height offsets for kerbs, ramps and stairs.
 pose(p:Action){
  const {clock:t,phase:a,speed}=p
  const dance=p.routine?steps(t,p.routine):undefined
  const {male,pelvis,knee,ankle}=this.cut
  const b=this.flex
  const moving=smooth(.014,1.61,Math.abs(speed)),running=smooth(2.94,6.16,Math.abs(speed)),turn=p.lean||0
  const sit=p.seated||0,rest=p.rest||0,slide=p.slide||0,air=p.air||0,crouch=p.crouch||0,swim=p.swim||0
  const gait=(1-sit)*(1-swim)*(1-.714*air)*moving
  const idle=(1-gait)*(1-air)*(1-sit)*(1-swim)
  const pose=idle*(p.portrait||0)
  const breathe=cos(t*2.36+.72*this.id)
  const c=cos(a),s=sin(a)
  const shift=(dance?.sway??0)+idle*(.022+.004*sin(t*1.43))+.061*pose+.031*gait*s
  const hipRock=(dance?.angle??0)+gait*.095*c
  const drop=(dance?.drop??0)+.011+.019*pose+idle*(.0005+.00083*sin(2.72*t))+.319*crouch+sit*.615+.099*air+.448*swim
  const beat=a*.897+.446*t
  const drive=smooth(.262,1.927,Math.abs(speed))*swim
  const high=pelvis-drop+gait*lerp(-.029-.027*cos(2*a),-.009+.069*cos(2*a),running)
  b[0].position.set(shift,high,.024*idle-.078*gait+.062*crouch)
  b[0].rotation.set(-.031-moving*.052-.037*crouch-1.17*swim,hipRock+.078*idle-.138*pose,.043*pose-.05*shift-.009*gait*s)
  b[1].rotation.set(-.013-.181*running-.169*crouch+.075*sit,-hipRock*.91-.061*idle+.241*pose,-.066*pose+.034*s*gait-turn*.148)
  b[2].rotation.set(.052+breathe*.011-.084*crouch+.058*sit,-hipRock*1.313-.029*idle+.022*sin(t*.762),.032*idle-.047*gait*s-turn*.067)
  const yaw=.066*sin(.818*t)*idle-(p.look||0)+pose*(.453+.063*sin(t*.702))
  b[3].rotation.set(-.08+.046*(gait+running)+.167*crouch+.683*swim,yaw*.27,.014*idle)
  b[4].rotation.set((dance?.nod??0)+.062+.037*crouch+.109*running+(p.pitch||0)+.016*breathe,yaw*.73+hipRock*1.24,-.029*idle+.025*s*gait+.034*turn)
  const l1=Math.hypot(pelvis-knee,.022),l2=Math.hypot(knee-ankle,.027)
  for(let i=0;i<2;i++){
   const k=i?1:-1,thigh=B.thighL+i*3,arm=B.armL+i*4,u=s*k,step=c*k
   const rem=i?p.right||0:p.left||0
   const swingPhase=gait*Math.max(0,-u)
   const length=(.287+.117*running)*gait*(p.stride??1)
   const walk=.666*Math.asin(clamp(step*.996,-1,1))
   const foot=dance?.foot(k)
   const aim=foot?.step??lerp(walk,step,.157+.731*running)*length+idle*(k*.085-.019)+pose*(k*.082+.041)+.022*crouch
   const lift=(foot?.lift??0)+swingPhase*(.092+.269*running)*(.894-.57*step)+(.11+.097*k)*air
   const pitch=gait*(.087*step-.111*smooth(.46,.969,-step)-swingPhase*(.307+.576*running)*(1.-step))
   const sole=.107*cos(pitch)+(pitch>0?.066:-.149)*sin(pitch)
   const v=Math.max(.203,high-sole-lift-rem-.001)
   const d=clamp(Math.hypot(v,aim),Math.abs(l1-l2)+.01,l1+l2-.00042)
   const kneeAngle=Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))-Math.PI
   const theta=Math.atan2(aim,v)+Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))
   const tibia=Math.atan2(.027,knee-ankle),femur=Math.atan2(.022,pelvis-knee)
   let hip=theta-femur-b[0].rotation.x
   let bend=kneeAngle+femur+tibia
   let joint=pitch-hip-bend-b[0].rotation.x
   if(air){hip+=air*(.31+.19*k);bend-=.403*air;joint+=air*.053}
   hip=lerp(hip,1.562-.093*k+.068*rest,sit)
   bend=lerp(bend,-1.137+.113*k-.413*rest,sit)
   joint=lerp(joint,-.325,sit)
   if(slide){
    hip=lerp(hip,1.734+.042*k,slide)
    bend=lerp(bend,-.253-.035*k,slide)
    joint=lerp(joint,-.378,slide)
   }
   hip=lerp(hip,.143+.314*step,swim);bend=lerp(bend,-.2-.127*step,swim)
   b[thigh].rotation.set(hip,-k*(.043+.062*idle+.156*sit),k*(.047+.098*sit+.065*crouch+.042*pose)-shift*.71,'YZX')
   b[thigh+1].rotation.set(bend,0,0)
   b[thigh+2].rotation.set(joint+.026,-k*.041,shift*.69-(.046+.042*pose)*k)
   // Reset scapular reach from the last pose (handlebar, guard or aim).
   const mount=this.cut.rig[arm].point
   b[arm].position.set(mount[0],mount[1]-this.cut.rig[B.chest].point[1],mount[2]-this.cut.rig[B.chest].point[2])
   const elbow=.251+moving*.397+running*.741+.383*air
   const swing=-step*gait*(.536+.346*running)
   let upper=swing-elbow*.47-.038*idle+.076*crouch+.163*running
   let fore=elbow+gait*.117*step+.041*breathe
   let abduct=k*(.084+.019*male+.081*air+.063*running+.059*crouch+.013*breathe)
   if(sit){
    upper=lerp(upper,1.029+k*.142*(p.steer||0),sit);fore=lerp(fore,1.014,sit)
    abduct*=1.-.762*sit
    upper=lerp(upper,.326+.067*k+.028*breathe,rest)
    fore=lerp(fore,1.07-.037*k+.009*breathe,rest)
    abduct+=.034*k*rest
   }
   if(slide){
    upper=lerp(upper,-.113+.164*k,slide);fore=lerp(fore,.313+.11*Math.sin(9*t),slide)
    abduct+=.587*k*slide
   }
   if(swim){
    upper=lerp(upper,.82+1.86*step,swim)
    fore=lerp(fore,.571+.319*u,swim)
    abduct=lerp(abduct,k*(1.093+.737*u),swim)
   }
   const hand=pose*(k>0?1:0)
   upper+=-.543*hand+.122*pose
   abduct+=.373*hand-.02*pose
   const wave=dance?.arm(k)
   if(wave){upper=wave.forward;fore=wave.elbow;abduct=wave.out}
   const greet=p.greeting||0
   const hi=(!sit&&k===(p.waveSide??1)?smooth(.0,.33,greet)*(1-smooth(2.201,2.55,greet)):0)*(1.-swim)
   if(hi){
    upper=lerp(upper,.38,hi)
    abduct=lerp(abduct,k*(1.79+sin(greet*11.25)*.098),hi)
    fore=lerp(fore,.241,hi)
   }
   b[arm].rotation.set(upper,wave?.roll??k*(.046+.355*sit+.36*running)+hand*.326,abduct,'ZXY')
   b[arm+1].rotation.set(fore+hand*1.19,.064*k,-.075*k-.084*k*running-.516*hand)
   if(hi)b[arm+1].rotation.z+=hi*k*(1.321+.31*sin(greet*11.25))
   b[arm+2].rotation.set(-.089+.112*running,-.126*k,.036*k+hi*k*.251*cos(greet*11.25))
   b[arm+3].rotation.set(.078+running*.233,0,-k*(.173+.377*gait+.183*sit))
   b[19+i].rotation.set(-.186-.301*gait-Math.max(0,-step)*.616*gait-.36*air-.734*sit-.076*sin(t*3.735+k)*gait,.128*k,.098*k)
  }
  if(swim>.004){
   const stroke=.383*cos(beat)*drive,breath=smooth(.311,.926,sin(beat-.817))*drive
   const a=b[0].rotation
   a.x=lerp(a.x,-.339-1.001*drive,swim)
   a.y+=stroke
   b[0].position.y+=swim*(-.224+.13*drive+.022*sin(2*beat))
   b[1].rotation.y+=.21*stroke
   b[3].rotation.x+=swim*(.12*drive-.403)
   b[4].rotation.y-=.927*breath
   b[4].rotation.x+=.154*drive
   for(let j=0;j<2;j++){
    const k=j*2-1,arm=5+j*4,leg=13+j*3
    const w=beat+j*Math.PI,z=Math.max(0,-sin(w))
    const target=Math.PI-w
    const set=.417+.203*cos(w)
    const sweep=set+Math.atan2(sin(target-set),cos(target-set))*drive
    const rot=b[arm].rotation
    rot.set(lerp(rot.x,sweep,swim),k*.069*swim,lerp(rot.z,k*(.789+(.476*z-.627)*drive),swim),'XYZ')
    b[arm+1].rotation.set(lerp(b[arm+1].rotation.x,.516+drive*(.189*sin(w)+.657*z),swim),0,-k*.238*swim)
    b[arm+2].rotation.y+=1.112*k*swim
    const kick=sin(2*beat+j*Math.PI)
    b[leg].rotation.x=lerp(b[leg].rotation.x,.254-.131*drive+.189*kick,swim)
    b[leg+1].rotation.x=lerp(b[leg+1].rotation.x,-.211-.139*kick,swim)
    b[leg+2].rotation.x=lerp(b[leg+2].rotation.x,-.856,swim)
   }
  }
  streetPose(this,p)
  if(pose>0)stance(this,pose,t)
  if(p.gesture)gesture(this,p.gesture,p.eye)
  curlDigits(this,0)
  curlDigits(this,1)
  this.face.glance(t,p.talk,Math.min(1,pose*[.79,.38,.93,.31][this.id]+(p.greeting?.64:0)),gait*running,a)
 }
 private spot=new T.Vector3()
 contact(g:GroundContacts,y:number,alpha=1,left=0,right=0){
  const center=this.group.position
  this.group.updateMatrixWorld()
  const amount=clamp(1.-Math.max(0,center.y-y)*.608)*alpha
  if(amount<=.01)return
  g.put(center.x,y,center.z,-this.group.rotation.y,.679,.693,.427*amount)
  for(let i=0;i<2;i++){
   const ankle=this.flex[i?B.ankleR:B.ankleL].matrixWorld
   const p=this.spot.set(0,-.104,-.045).applyMatrix4(ankle),h=y+(i?right:left)
   const k=amount*clamp(1.-(p.y-h-.012)*6.)
   const a=Math.atan2(-ankle.elements[8],ankle.elements[10])
   g.put(p.x,h,p.z,a,.193,.227,.434*k)
   g.put(p.x,h,p.z,a,.092,.179,.756*k,.488,true)
  }
 }
 dispose(){
  this.group.removeFromParent()
  this.face.dispose()
  this.skeleton.dispose()
  this.material.dispose()
  this.body.geometry.dispose()
 }
}
