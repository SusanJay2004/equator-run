import {steps} from './rhythm'
import type {Pose} from '../math'
import * as T from 'three'
import {clamp,cos,sin,lerp,smooth,TAU} from '../math'
import {palette,cuts,cut} from '../wardrobe'
import {unitHash} from './atlas'
import type {GroundContacts} from './contacts'

export interface Walker extends Pose{
 seed:number;look:number;speed:number;phase:number
 role?:'clerk'|'security'|'delivery'
 style?:number
 phone?:boolean;umbrella?:boolean;idle?:number
 seat?:number;routine?:number;clockBias?:number;swim?:number
}
export const wardrobe=(a:Walker)=>a.style??cut(a.seed)
export function gait(a:Walker,meters:number){
 const step=.264+.094*smooth(1.94,3.8,a.speed)
 return meters*TAU/(4*step)
}
const v=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler()
const root=new T.Matrix4(),local=new T.Matrix4(),chest=new T.Matrix4(),working=new T.Matrix4(),hinge=new T.Matrix4(),prop=new T.Matrix4()
function part(m:T.Matrix4,x:number,y:number,z:number,a=0,b=0,c=0,s=1){
 return m.compose(v.set(x,y,z),q.setFromEuler(euler.set(a,b,c,'YXZ')),scale.setScalar(s))
}
export const stride=52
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
 private palette=new Map<string,number[]>()
 private point=new T.Vector3()
 private write(j:number,m:T.Matrix4){
  const offset=this.base+j*12,a=this.data,e=m.elements
  for(let k=0;k<3;k++){
   const i=offset+4*k
   a[i]=e[k];a[i+1]=e[k+4];a[i+2]=e[k+8];a[i+3]=e[k+12]
  }
 }
 pose(p:Walker,row:number,model:number,lod:number,t:number,contact:GroundContacts,face:number){
  const seed=p.seed,run=smooth(1.94,3.8,p.speed)
  const female=!!cuts[model][2]
  const m=smooth(.046,1.235,p.speed)
  const height=(female?.961:1.023)*(.959+.096*unitHash(seed+28))
  const build=(.881+.259*unitHash(seed+4))
  const clock=t+seed%361,phase=p.phase,s=sin(phase),c=cos(phase),walk=m*(1-run)
  const gait=m*(.264+.094*run)
  const dance=p.routine?steps(t+(p.clockBias||0),p.routine,seed):undefined
  const swish=(dance?.sway??0)+(1-m)*sin(clock*.823)*.014+m*.023*s
  const seated=p.seat!==undefined
  const hip=seated?(p.seat!+.098)/height:.862-(dance?.drop??0)-(.023+.029*cos(phase*2))*walk+run*(.016*cos(2*phase)-.052)-.011*(1-m)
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
  data[i++]=unitHash(seed);data[i++]=unitHash(seed+17);data[i++]=0;data[i]=0
  part(root,p.x,p.y,p.z,0,-p.yaw,0,height)
  if(p.swim){
   // Roll the shoulders and recover each elbow on the opposite half
   // stroke. Keep the hips and flutter kick under the waterline.
   const wave=sin(phase),roll=.412*cos(phase),arm=1.346+.031*wave
   chest.multiplyMatrices(root,part(local,.037*wave,-.191+.03*cos(phase*2),0,-1.173,roll,.037*wave))
   this.write(0,chest)
   working.multiplyMatrices(chest,part(local,0,.537,-.019,.563,-.764*smooth(.44,.95,wave)-roll*.36,.055*wave))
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
  const lean=seated?-.116+.021*sin(clock*1.565):-.026-.052*m-.147*run+.009*sin(clock*2.42)
  chest.multiplyMatrices(root,part(local,swish,hip,0,lean,-shrug,-.51*swish))
  this.write(0,chest)
  const down=dance?dance.nod:seated?-.083+.062*sin(clock*.776):p.phone?-.29:-lean*.67
  working.multiplyMatrices(chest,part(local,0,.537,-.019,down+.03*sin(clock*2.35),shrug+p.look+(seated?.212*sin(clock*.902):0),.018*cos(clock*1.43)))
  this.write(1,working)
  contact.put(p.x,p.y,p.z,p.yaw,.446,.531,.394)
  for(let i=0;i<2;i++){
   const k=i?1:-1,a=c*k,b=s*k
   const push=gait*lerp(.678*Math.asin(.991*a),a,.19+run*.75)
   const foot=dance?.foot(k)
   const stride=foot?foot.step:seated?.401+k*(.041+.055*cos(seed)) :push+(1-m)*k*.067
   const swing=m*Math.max(0,-b)
   const lift=(foot?.lift??0)+(.089+.128*run)*swing*(1-.531*a)
   const ankle=m*(.093*a-swing*(.237+.631*run)*(1.-a))
   const sole=.117*cos(ankle)+(ankle>0?.076:-.191)*sin(ankle)
   const vertical=hip-sole-lift-.002
   const u=.404,v=.364,len=clamp(Math.hypot(stride,vertical),.117,u+v-.00035)
   const knee=Math.acos(clamp((u*u+v*v-len*len)/(2*u*v),-1,1))-Math.PI
   const thigh=Math.atan2(stride,vertical)+Math.acos(clamp((u*u+len*len-v*v)/(2*u*len),-1,1))
   const a0=2+i*4
   const x=swish+.088*k
   working.multiplyMatrices(root,part(local,x,hip,0,thigh,0,-swish*.53+.027*k))
   this.write(a0,working)
   hinge.multiplyMatrices(working,part(local,0,-u,0,knee))
   this.write(a0+1,hinge)
   working.multiplyMatrices(hinge,part(local,0,-v,0,ankle-thigh-knee,-.064*k,swish*.421-.026*k))
   this.write(10+i,working)
   if(lod>0){
    const p2=this.point.set(0,-.108,-.052).applyMatrix4(working)
    contact.put(p2.x,p.y,p2.z,p.yaw,.117,.209,clamp(.736-6*(p2.y-p.y)),.31,true)
   }
   let upper=-a*(.551+.342*run)*m-.184+.068*run
   let elbow=.292+.219*m+.848*run+.043*sin(clock*1.97)
   const item=(p.umbrella||p.phone)&&i===1
   if(seated){
    const raise=sin(clock*1.93+k)*.5+.5
    upper=.743+.088*sin(clock*1.26+k)
    elbow=1.167+.152*raise+(i===1&&seed%4===0?.576*raise**3:0)
   }
   if(item){upper=p.umbrella?.3:.413;elbow=p.umbrella?1.978:1.929}
   const hand=seated?-.197*k:item?-.154*k:.108*k
   const ax=(female?.18:.194)*build
   const wave=dance?.arm(k)
   if(wave){upper=wave.forward;elbow=wave.elbow}
   working.multiplyMatrices(chest,part(local,k*ax,.416,.0,upper,wave?wave.roll:item?.316:.024*k,wave?wave.out:.096*k))
   this.write(a0+2,working)
   hinge.multiplyMatrices(working,part(local,0,-.268,0,elbow,.031*k,hand))
   this.write(a0+3,hinge)
   if(item){
    const grip=this.point.set(0,-.294,0).applyMatrix4(hinge)
    part(prop,grip.x,grip.y+(p.umbrella?0:.043),grip.z,p.umbrella?-.086:-.426,-p.yaw-.216,p.umbrella?.063:-.04,height)
    this.write(12,prop)
   }
  }
 }
}
