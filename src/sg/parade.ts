import {linkJoint} from '../twoLinks'
import {TurnSteps} from './stride'
import {steps} from './rhythm'
import type {Pose} from '../math'
import * as T from 'three'
import {clamp,cos,sin,lerp,smooth,TAU} from '../math'
import {palette,cuts,cut} from '../wardrobe'
import {unitHash} from './atlas'
import type {GroundContacts} from './contacts'

export type TableBeat={
 side:number;hand:number;nod:number;smile:number;lean:number;tilt:number
 attend:number;speech:number;jaw:number
}
export interface Walker extends Pose{
 talk?:TableBeat
 seed:number;look:number;speed:number;phase:number
 role?:'clerk'|'security'|'delivery'
 response?:import('./encounter').Response
 style?:number;officer?:boolean
 phone?:boolean;umbrella?:boolean;idle?:number
 seat?:number;routine?:number;clockBias?:number;swim?:number
}
export const wardrobe=(a:Walker)=>a.style??cut(a.seed)
const stature=(seed:number,female:boolean)=>(female?.991:1.061)*(.955+.107*unitHash(seed+28))
function cycle(speed:number,run:number){
 // Distance per full left/right cycle, in unscaled body space. Cadence
 // increases first, then flight time as a walk becomes a run.
 const walk=.519+.674*smooth(.018,1.044,speed)+.108*smooth(1.117,1.77,speed)
 return lerp(walk,clamp(.483*speed+.371,1.71,2.822),run)
}
export function gait(a:Walker,meters:number){
 const height=stature(a.seed,!!cuts[wardrobe(a)][2])
 return meters*TAU/(height*cycle(a.speed,smooth(1.94,3.8,a.speed)))
}
// During support the planted foot moves by exactly the distance the root
// advanced. At the ends of support it rolls around the heel and toe. During
// swing a cubic return matches both velocities, with no pop at phase wrap.
const footfall={forward:0,ankle:0,lift:0}
function shoe(phase:number,k:number,m:number,run:number,length:number){
 let t=phase/TAU-(k>0?.25:.75)
 t-=Math.floor(t+.5)
 const support=Math.min(.61,.67/length)
 let forward=-t*length,ankle=0,lift=0
 if(Math.abs(t)<=support*.5){
  ankle=.226*smooth(.259,.335,forward)-.369*smooth(.255,.335,-forward)
 }else{
  const u=((t<0?t+1:t)-support*.5)/(1-support)
  forward+=length*(smooth(0,1,u)-(t<0?1:0))
  const swing=sin(Math.PI*u)
  lift=(.092+.188*run)*swing*swing*(1+.296*cos(Math.PI*u))
  const reach=support*.5*length
  const back=-.369*smooth(.255,.335,reach),front=.226*smooth(.259,.335,reach)
  ankle=lerp(back,front,smooth(.225,.864,u))-(.171+.599*run)*sin(Math.PI*smooth(0,.687,u))
 }
 const pivot=ankle>0?.073:-.185
 footfall.forward=m*(forward-.117*sin(ankle)+pivot*(cos(ankle)-1))+(1-m)*k*.061
 footfall.ankle=m*ankle
 footfall.lift=m*lift
 return footfall
}
const shoulder=new T.Vector3(),lap=new T.Vector3(),elbowPole=new T.Vector3(),gesture=new T.Vector3()
const armRest=new T.Vector3(0,-1,0),armUp=new T.Vector3(0,1,0),direction=new T.Vector3()
const v=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler()
const root=new T.Matrix4(),local=new T.Matrix4(),chest=new T.Matrix4(),working=new T.Matrix4(),hinge=new T.Matrix4(),prop=new T.Matrix4()
function part(m:T.Matrix4,x:number,y:number,z:number,a=0,b=0,c=0,s=1){
 return m.compose(v.set(x,y,z),q.setFromEuler(euler.set(a,b,c,'YXZ')),scale.setScalar(s))
}
// Chin height in the ribcage frame. The nape skin uses the same
// pivot when interpolating towards the collar in crowd.ts.
export const jawHeight=(female:boolean)=>female?.519:.515
export const jawForward=-.025
export const stride=53
export const room=272
const muted=[0x19374b,0x18232d,0xceccc0,0x324241,0x83574a,0xc7bc9c,0x73a2ab,0x6c2d2b,0x2c3451,0x22222b,0xc4d5dd,0x427261]
export function costume(seed:number,tint:number,role?:Walker['role']){
 const c=palette(seed,tint).slice()
 if(seed%7<4)c[0]=muted[seed%muted.length]
 if(seed%11===1)c[6]=0x867973
 if(role==='security')c.splice(0,6,0x102945,0x29506d,0xa4f5ff,0x10151b,0x1d354b,0x1a1d26)
 if(role==='clerk')c.splice(0,5,0xccc2ad,0x1d5654,0xffb667,0x191914,0x201e20)
 if(role==='delivery')c.splice(0,5,0xce4f12,0x253646,0xe0ee57,0x191914,0x202329)
 return c
}
export class Parade{
 data=new Float32Array(stride*4*room)
 private base=0
 private turns=new WeakMap<Walker,{track:TurnSteps;last:number}>()
 private pivot=[-1,1].map(k=>({x:k*.113,z:-k*.061,ankle:-k*.061,open:0,lift:0}))
 private palette=new Map<string,number[]>()
 private point=new T.Vector3()
 private write(j:number,m:T.Matrix4){
  const offset=this.base+j*12,a=this.data,e=m.elements
  for(let k=0;k<3;k++){
   const i=offset+4*k
   a[i]=e[k];a[i+1]=e[k+4];a[i+2]=e[k+8];a[i+3]=e[k+12]
  }
 }
 private collapse(p:Walker,contact:GroundContacts,female:boolean,build:number,clock:number,height:number){
  const r=p.response!,age=r.age,sign=r.turn,force=r.power
  const violent=smooth(.233,1.243,r.lift||0)
  const landed=.554+.227*violent
  const fallen=smooth(.026,.551,age),shock=smooth(.012,.154,age)*(1-smooth(.358,.71,age))
  const time=age-r.duration+1.452
  const brace=smooth(0,.554,time),fold=smooth(.21,.976,time),rise=smooth(.637,1.41,time)
  const lift=brace*(1-rise),roll=sign*fold*(1-rise)
  const after=Math.max(0,age-landed)
  const settle=(.019+.041*violent)*Math.max(-.146,sin(after*22))*Math.exp(-8.216*after)
  const down=fallen*(1-rise),active=down*(1-brace)
  const slopeX=(r.slopeX??0)*down,slopeZ=(r.slopeZ??0)*down
  const sx=sin(p.yaw),cz=cos(p.yaw)
  const pitchAt=Math.atan(sx*slopeX-cz*slopeZ)
  const bankAt=Math.atan((cz*slopeX+sx*slopeZ)*cos(pitchAt))
  const ground=(x:number,z:number)=>p.y+(x-p.x)*slopeX+(z-p.z)*slopeZ
  const plane=this.base+36*4
  // The dropped phone/umbrella frees one transform for the support plane.
  this.data[plane]=p.x;this.data[plane+1]=p.z
  this.data[plane+2]=slopeX;this.data[plane+3]=slopeZ
  part(root,p.x,p.y+(r.air||0),p.z,pitchAt,-p.yaw,bankAt,height)
  const hip=lerp(.877,.133+.007*force,down)+settle+.146*fold*(1-rise)
  const flat=1.629+.007*force
  const pitch=lerp(-.022,flat,fallen)+.098*shock-.792*brace-1.293*fold+(2.063-flat)*rise
  const breathing=(.015-.0114*active)*sin(clock*1.93)
  const twist=sign*(.081+.093*force)
  chest.multiplyMatrices(root,part(local,-.078*roll,hip,0,pitch+breathing,
    twist*down+.338*roll,-.065*active*sign+.222*roll+sign*shock*.227*violent))
  this.write(0,chest)
  const tuck=1-smooth(landed-.156,landed+.112,age)
  working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,
   (.096-.239*tuck)*active-.132*shock-.427*lift+.021,
   (.24+.198*force)*active*sign+.041*sin(clock),.074*sign*down))
  this.write(1,working)
  // Grounding is local: the skull, shoulder blades and heels aren't
  // covered by a single circular shadow when a body is horizontal.
  const grounded=1-smooth(.034,.554,r.air)
  contact.put(p.x,p.y,p.z,p.yaw,.438+.151*down,.503+.453*down,.604*grounded,0,false,pitchAt,bankAt)
  if(active*grounded>.03){
   const pt=this.point.set(0,.123,.012).applyMatrix4(working)
   contact.put(pt.x,ground(pt.x,pt.z),pt.z,p.yaw,.204,.216,active*grounded*.733,0,false,pitchAt,bankAt)
   pt.set(0,.373,.059).applyMatrix4(chest)
   contact.put(pt.x,ground(pt.x,pt.z),pt.z,p.yaw,.369,.267,active*grounded*.637,0,false,pitchAt,bankAt)
  }
  for(let j=0;j<2;j++){
   const side=2*j-1,k=side*sign,i=2+j*4
   const variation=unitHash(p.seed+31*j)*.05
   const length=lerp(k>0?.514+.131*force+variation:.76-.41*variation,.202,fold)
   const forward=lerp(.061*side,length,fallen)*(1-rise)+.061*side*rise
   const heel=lerp(.012,k>0?.516+.238*force:1.098+.149*force,active)
   const kick=shock*(k>0?.037+.147*violent:.094*violent)
   const y=.118*cos(heel)+.076*sin(heel)+kick
   const span=clamp(Math.hypot(hip-y,forward),.091,.7679)
   const u=.404,v=.364
   const a=Math.atan2(forward,hip-y)+Math.acos(clamp((u*u+span*span-v*v)/(2*u*span),-1,1))
   const knee=Math.acos(clamp((u*u+v*v-span*span)/(2*u*v),-1,1))-Math.PI
   working.multiplyMatrices(root,part(local,.088*side-.072*roll,hip,0,a,-side*(.174+.077*k)*down,.023*side))
   this.write(i,working)
   hinge.multiplyMatrices(working,part(local,0,-u,0,knee))
   this.write(i+1,hinge)
   working.multiplyMatrices(hinge,part(local,0,-v,0,heel-knee-a,-.083*side,side*.12*active))
   this.write(j+10,working)
   if(grounded>.08){
    const h=this.point.set(0,-.116,.063).applyMatrix4(working)
    const y=ground(h.x,h.z)
    contact.put(h.x,y,h.z,p.yaw,.119,.145,grounded*.692*(1-smooth(.015,.12,h.y-y)),0,false,pitchAt,bankAt)
   }
   const protect=k>0?1:0
   const arm=lerp(-.23,-.131+.064*protect,down)+1.02*shock+lift*(protect?.962:-.041)
   const elbow=.309-.149*down+.812*shock+.412*protect*active+.633*lift
   working.multiplyMatrices(chest,part(local,side*(female?.18:.194)*build,.416,0,
    arm,-.218*side*active,side*(.163+.39*shock+(.321+.186*k)*down+.147*lift)))
   this.write(i+2,working)
   hinge.multiplyMatrices(working,part(local,0,-.268,0,elbow,-.21*side*active,-side*.077))
   const plant=smooth(landed+.011,landed+.204,age)*(1-smooth(.603,.827,time))*grounded
   if(plant>.001&&!protect){
    // Put the heel of the hand on the local ground plane. Solve the
    // elbow in its flexion plane instead of shortening the forearm.
    const e=hinge.elements
    const a=e[5]-e[4]*slopeX-e[6]*slopeZ
    const b=e[9]-e[8]*slopeX-e[10]*slopeZ
    const h=e[13]-ground(e[12],e[14])-.037
    const delta=Math.atan2(b,a)+Math.acos(clamp(h/(.318*Math.hypot(a,b)),-1,1))
    hinge.multiply(local.makeRotationX(clamp(delta,.005-elbow,.627)*plant))
    const hand=this.point.set(0,-.318,0).applyMatrix4(hinge)
    const y=ground(hand.x,hand.z)
    contact.put(hand.x,y,hand.z,p.yaw,.096,.131,.706*plant*(1-smooth(.035,.143,hand.y-y)),0,false,pitchAt,bankAt)
   }
   this.write(i+3,hinge)
  }
 }
 pose(p:Walker,row:number,model:number,lod:number,t:number,contact:GroundContacts,face:number,identity=p){
  const seed=p.seed,run=smooth(1.94,3.8,p.speed)
  const action=p.response
  const alarm=action?.kind==='fall'?1:action?.kind==='flee'?(1-smooth(.65,action.duration,action.age))*.92:0
  const hello=action?.kind==='hello'?smooth(.06,.445,action.age)*(1-smooth(1.51,2.23,action.age)):0
  const flinch=action?.kind==='flee'?smooth(.041,.203,action.age)*(1-smooth(.24,.734,action.age)):0
  const female=!!cuts[model][2]
  const m=smooth(.044,.973,p.speed)
  const height=stature(seed,female)
  const build=(.881+.259*unitHash(seed+4))
  const clock=t+seed%361,phase=p.phase,s=sin(phase),c=cos(phase)
  const length=cycle(p.speed,run)
  const dance=p.routine?steps(t+(p.clockBias||0),p.routine,seed):undefined
  const swish=(dance?.sway??0)+(1-m)*sin(clock*.823)*.014+m*.023*s
  const seated=p.seat!==undefined
  const talk=seated&&!action?p.talk:undefined
  const rest=seated||dance||p.swim?0:1.-m,weight=seed%3===0?-1:1
  const walkingHip=.816+.057*s*s
  const movingHip=lerp(walkingHip,.747+.097*c*c,run)
  const hip=seated?(p.seat!+.098)/height:dance ? .862-dance.drop : lerp(.877+.0013*sin(clock*1.97),movingHip,m)
  const shrug=(dance?.angle??0)+m*.101*c
  this.base=row*stride*4
  const key=String(seed%23093)+'/'+(p.role||'')
  let colours=this.palette.get(key)
  if(!colours){
   colours=costume(seed,seed%12,p.role)
   if(this.palette.size>1200)this.palette.clear()
   this.palette.set(key,colours)
  }
  const data=this.data
  let i=this.base+39*4
  for(const c of colours){
   data[i++]=(c>>16&255)/255;data[i++]=(c>>8&255)/255;data[i++]=(c&255)/255;data[i++]=1
  }
  const blink=1-smooth(.004,.105,Math.abs(clock%(3.07+seed%7*.139)-1.516))
  data[i++]=p.y;data[i++]=seed%1993;data[i++]=blink;data[i++]=m
  data[i++]=build;data[i++]=face;data[i++]=[48.22,44.94,48.32,45.72][face];data[i++]=face%2
  data[i++]=unitHash(seed);data[i++]=unitHash(seed+17);data[i++]=alarm;data[i++]=lod===2?1:0
  // Facial motion is evaluated once per person, including while the
  // crowd list changes order. All passes see the same eyelids and jaw.
  const age=action?.age||0
  const call=action?.kind==='chase'?smooth(.027,.272,age)*(1-smooth(1.22,2.11,age)):0
  const spoken=hello+call
  const cadence=age*(17.71+.53*(seed%9))+.57*sin(age*4.13)
  const vowel=spoken*clamp(.284+.274*sin(cadence)+.142*sin(cadence*.397))
  const alarmed=flinch+.647*alarm*(1-flinch)
  const gaze=clock+.193*sin(clock*.653),j=Math.floor(gaze),u=smooth(.04,.139,gaze-j)
  data[i++]=Math.max(.741*flinch,vowel,talk?.jaw??0)
  data[i++]=Math.max(hello*(.67+.176*sin(clock*3.19)),talk?.smile??0)
  data[i++]=alarmed
  data[i]=lerp(sin((j-1)*2.472),sin(j*2.472),u)*(.946-.533*spoken)
  if(action?.kind==='fall'){
   data[this.base+49*4+2]=1-smooth(action.duration-1.52,action.duration-.66,action.age)
   this.collapse(p,contact,female,build,clock,height)
   return
  }
  part(root,p.x,p.y,p.z,0,-p.yaw,0,height)
  if(p.swim){
   // Roll the shoulders and recover each elbow on the opposite half
   // stroke. Keep the hips and flutter kick under the waterline.
   const wave=sin(phase),roll=.412*cos(phase),arm=1.346+.031*wave
   chest.multiplyMatrices(root,part(local,.037*wave,-.191+.03*cos(phase*2),0,-1.173,roll,.037*wave))
   this.write(0,chest)
   working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,.563,-.764*smooth(.44,.95,wave)-roll*.36,.055*wave))
   this.write(1,working)
   for(let k=0;k<2;k++){
    const d=k*2-1,j=2+k*4,z=phase+k*Math.PI
    working.multiplyMatrices(root,part(local,.089*d,-.208,0,-arm+.154*sin(z*3)))
    this.write(j,working)
    hinge.multiplyMatrices(working,part(local,0,-.404,0,-.197+.106*cos(z)))
    this.write(j+1,hinge)
    working.multiplyMatrices(hinge,part(local,0,-.364,0,-.951,.061*d,0))
    this.write(10+k,working)
    const air=smooth(-.138,.76,-sin(z))
    working.multiplyMatrices(chest,part(local,d*(female?.18:.194)*build,.417,0,Math.PI-z,.31*d*air,d*(.251+.775*air)))
    this.write(j+2,working)
    hinge.multiplyMatrices(working,part(local,0,-.268,0,.312+.598*air,.021*d,-.08*d))
    this.write(j+3,hinge)
   }
   return
  }
  const breath=sin(clock*(1.18+.073*(seed%5)))
  const settle=rest*sin(clock*.623+seed%8)
  const lean=seated?-.116+.021*sin(clock*1.565)-(talk?.lean??0):-.034-.052*m-.147*run+.009*breath-.031*rest*unitHash(seed+71)
  chest.multiplyMatrices(root,part(local,swish+.017*weight*rest,hip+.0027*breath*rest,0,lean,-shrug+rest*(.131+.062*sin(clock*.55))*weight,-.51*swish-.038*rest*weight-.029*settle))
  this.write(0,chest)
  const down=dance?dance.nod:seated?-.083+.062*sin(clock*.776):p.phone?-.37:-lean*.69-.028*rest-.033*settle
  working.multiplyMatrices(chest,part(local,0,jawHeight(female),jawForward,down+.03*sin(clock*2.35)+(talk?.nod??0)-.149*flinch-.107*hello*(.5+.5*cos((action?.age||0)*8.2)),shrug+p.look-.121*rest*weight+.052*settle+(seated?.212*sin(clock*.902):0),.018*cos(clock*1.43)+(talk?.tilt??0)))
  this.write(1,working)
  contact.put(p.x,p.y,p.z,p.yaw,.446,.531,.394)
  const pivot=lod>0&&!seated&&!dance&&p.speed<.87
  if(pivot){
   let memory=this.turns.get(identity)
   if(!memory)this.turns.set(identity,memory={track:new TurnSteps(),last:t})
   if(t<memory.last||t-memory.last>.23)memory.track.reset()
   memory.last=t
   for(let i=0;i<2;i++){
    const f=this.pivot[i],k=i*2-1
    f.x=k*.113;f.z=f.ankle=-k*.061;f.lift=f.open=0
   }
   memory.track.sample(p.yaw,t,p.speed,this.pivot)
  }
  for(let i=0;i<2;i++){
   const k=i?1:-1,a=c*k
   const strideFoot=dance?.foot(k)
   const track=shoe(phase,k,m,run,length)
   const turn=pivot?this.pivot[i]:undefined
   const step=strideFoot?strideFoot.step:seated ? .401+k*(.041+.055*cos(seed)) : track.forward-(turn?turn.ankle+k*.061:0)
   const lift=strideFoot?.lift??track.lift+(turn?.lift??0),ankle=seated||dance?0:track.ankle
   const sole=.117*cos(ankle)+(ankle>0?.073:-.185)*sin(ankle)
   const vertical=hip-sole-lift-.0011
   const x=swish+.088*k
   const across=(turn?.x??.113*k)-(.018*m+.009*run)*k-x
   const v=Math.hypot(vertical,across)
   const len=clamp(Math.hypot(step,v),.117,.404+.364-.00035)
   const knee=Math.acos(clamp((.404**2+.364**2-len*len)/(2*.404*.364),-1,1))-Math.PI
   const thigh=Math.atan2(step,v)+Math.acos(clamp((.404**2+len*len-.364**2)/(2*.404*len),-1,1))
   const a0=2+i*4
   const swing=Math.atan2(across,vertical)
   local.compose(this.point.set(x,hip,0),q.setFromEuler(euler.set(thigh,0,swing,'ZXY')),scale.setScalar(1))
   working.multiplyMatrices(root,local)
   this.write(a0,working)
   hinge.multiplyMatrices(working,part(local,0,-.404,0,knee))
   this.write(a0+1,hinge)
   // Keep the ankle connected even when the IK target is out of reach.
   const point=this.point.set(0,-.364,0).applyMatrix4(hinge)
   working.multiplyMatrices(root,part(local,0,0,0,ankle,-.064*k-(turn?.open??0),0)).setPosition(point)
   this.write(10+i,working)
   if(lod>0){
    const p2=this.point.set(0,-.108,-.052).applyMatrix4(working)
    contact.put(p2.x,p.y,p2.z,p.yaw,.117,.209,clamp(.736-6*(p2.y-p.y)),.31,true)
   }
   let upper=-a*(.496+.431*run)*m-.184-.264*run
   let elbow=.292+.219*m+(.821-.266*a)*run+.043*sin(clock*1.97)
   const item=(p.umbrella||p.phone)&&i===1
   if(seated&&!item&&!hello&&!flinch){
    // Both hands follow their own thigh as stature, chair and foot
    // position vary. The elbow pole keeps the sleeve outside the torso.
    const mid=.579+.063*sin(clock*.264+k+seed)
    shoulder.set(k*(female?.18:.194)*build,.416,0).applyMatrix4(chest)
    lap.set(x+.012*k,hip-.404*cos(thigh)*mid+.115,-.404*sin(thigh)*mid).applyMatrix4(root)
    if(talk&&k===talk.side&&talk.hand>.001){
     // Bend from the shoulder. Keep the right/left wrist clear of the
     // chest, behind the near rim of the smallest table and above it.
     gesture.set(k*(.227+.037*sin(4.172*t)),hip+.362+.06*sin(7.676*t+seed),-.312+.047*cos(4.865*t))
     gesture.applyMatrix4(root)
     lap.lerp(gesture,talk.hand)
    }
    elbowPole.set(.468*k,-1,.452).transformDirection(root)
    const bend=linkJoint(shoulder,lap,elbowPole,.268*height,.303*height)
    const limb=(a:T.Vector3,b:T.Vector3)=>{
     q.setFromUnitVectors(armRest,direction.subVectors(b,a).normalize())
     q.multiply(new T.Quaternion().setFromAxisAngle(armUp,-p.yaw))
     working.compose(a,q,scale.setScalar(height))
    }
    limb(shoulder,bend);this.write(a0+2,working)
    limb(bend,lap);this.write(a0+3,working)
    continue
   }
   if(item){upper=p.umbrella?.327:.374;elbow=p.umbrella?1.806:1.866}
   if(!item){
    upper+=rest*(-.101+.114*k*weight+.064*sin(.741*clock+k))
    elbow+=rest*(.239-.172*k*weight+.076*cos(clock*1.27+k))
   }
   let hand=seated?-.197*k:item?-.154*k:-(.107+.018*breath+.061*rest)*k
   let spread=0
   if(flinch){
    upper=lerp(upper,1.343,flinch);elbow=lerp(elbow,1.306,flinch)
    hand-=.332*flinch*k;spread=.431*flinch*k
   }
   if(hello&&i===1){
    upper=lerp(upper,1.312,hello);elbow=lerp(elbow,1.618,hello)
    spread=.64*hello
    hand+=hello*(-.119+.482*sin(action!.age*11.25))
   }
   const ax=(female?.18:.194)*build
   const wave=dance?.arm(k)
   if(wave){upper=wave.forward;elbow=wave.elbow}
   working.multiplyMatrices(chest,part(local,k*ax,.416-.012*rest-.005*breath*rest,.0,upper,wave?wave.roll:item?(p.umbrella?-.076:.297):(.077+.223*rest)*k,wave?wave.out:(.117+.052*run+.013*sin(.812*clock+k)+(item?0:rest*(.074+.013*breath)))*k+spread))
   this.write(a0+2,working)
   hinge.multiplyMatrices(working,part(local,0,-.268,0,elbow,.031*k,hand))
   this.write(a0+3,hinge)
   if(item){
    const grip=this.point.set(0,-.294,0).applyMatrix4(hinge)
    part(prop,grip.x,grip.y+(p.umbrella?0:.043),grip.z,p.umbrella?-.086:-.303,-p.yaw-.216,p.umbrella?.063:-.04,height)
    this.write(12,prop)
   }
  }
 }
}
