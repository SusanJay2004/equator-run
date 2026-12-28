import {clamp,lerp,smooth} from '../../src/math'
import type {Walker} from '../../src/sg/parade'
import {unitHash} from '../../src/sg/atlas'

export interface Partner{x:number;y:number;z:number}

/** A small, persistent neck and eye controller. The target exists in the
 * street, independent of the view. All calculations are relative to this
 * person's origin before converting the finished pose to UE coordinates. */
export class Regard{
 private time=-1
 private yaw=0
 private pitch=0
 private weight=0
 private glanceX=0
 private glanceY=0
 x=0
 y=0
 follow(a:Float32Array,w:Walker,t:number,other?:Partner,reading=false,attention=0){
  const dt=t-this.time
  if(this.time<0||dt<0||dt>.26){
   this.yaw=this.pitch=this.weight=this.glanceX=this.glanceY=0
   this.time=t
  }
  const step=t-this.time
  this.time=t
  const baseX=a[211]*1.48,baseY=.63*Math.sin(.78*t+w.seed)
  this.x=baseX
  this.y=baseY
  const r=w.response
  if(w.routine||w.swim||r?.kind==='fall'){
   this.yaw=this.pitch=this.weight=this.glanceX=this.glanceY=0
   return
  }
  const speaking=r?.kind==='hello'||r?.kind==='chase'
  reading=reading&&!speaking&&r?.kind!=='flee'
  const seed=w.seed
  let turn=0,tip=0,attend=0
  if(reading||other){
   const x=(reading?a[147]:other!.x-w.x)-a[15]
   const y=(reading?a[151]:other!.y-w.y)-a[19]
   const z=(reading?a[155]:other!.z-w.z)-a[23]
   // Aim from the bridge of the nose rather than the hinge of the neck.
   const scale=Math.hypot(a[12],a[16],a[20])
   const right=(a[12]*x+a[16]*y+a[20]*z)/scale
   const up=(a[13]*x+a[17]*y+a[21]*z)/scale-.112*scale
   const front=-(a[14]*x+a[18]*y+a[22]*z)/scale-.099*scale
   const length=Math.hypot(right,front)
   turn=Math.atan2(right,front)
   tip=Math.atan2(up,length)
   if(reading)attend=1
   else if(front>.04&&length<7&&r?.kind!=='flee'){
    // A passing glance has an individual onset and dwell. Greeting lasts
    // through the exchange. Do not try to look over a shoulder.
    const beat=(t+unitHash(seed+387)*9.91)%(4.37+3.526*unitHash(seed+82))
    const interest=smooth(0,.153,beat)*(1-smooth(.64,1.237,beat))
    const arc=1-smooth(.747,1.343,Math.abs(turn))
    const vertical=1-smooth(.38,.814,Math.abs(tip))
    const range=(1-smooth(speaking?4.8:2.46,speaking?6.9:4.24,length))*smooth(.181,.582,length)
    const focus=speaking?smooth(.03,.237,r.age)*(1-smooth(r.duration-.57,r.duration,r.age)):
     interest*(w.officer?.923:.674)*(1-smooth(1.98,4.24,w.speed))
    attend=arc*vertical*Math.max(attention,focus)*range
   }
  }
  const eyes=1-Math.exp(-step*29)
  const neck=1-Math.exp(-step*8.6)
  this.weight=lerp(this.weight,attend,eyes)
  const limit=step*2.048
  const side=clamp(turn*(reading?.713:.682),-.484,.484)*attend
  const rise=clamp(tip*.567,reading?-.157:-.211,.21)*attend
  this.yaw+=clamp((side-this.yaw)*neck,-limit,limit)
  this.pitch+=clamp((rise-this.pitch)*neck,-limit,limit)
  const lx=clamp(10.4*Math.sin(turn-this.yaw),-3.24,3.24)
  const ly=clamp(10.1*Math.sin(tip-this.pitch),-2.16,1.83)
  this.glanceX=lerp(this.glanceX,lx*attend,eyes)
  this.glanceY=lerp(this.glanceY,ly*attend,eyes)
  this.x=baseX*(1-.847*this.weight)+this.glanceX
  this.y=baseY*(1-.831*this.weight)+this.glanceY
  if(Math.abs(this.yaw)+Math.abs(this.pitch)<.00001)return
  // Postmultiply the skull basis only. The nape pivot and the planted
  // feet stay in place, and headwear and the groom inherit the turn.
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw)
  const cp=Math.cos(this.pitch),sp=Math.sin(this.pitch)
  for(let i=12;i<24;i+=4){
   const x=a[i],y=a[i+1],z=a[i+2],back=cy*z-sy*x
   a[i]=cy*x+sy*z
   a[i+1]=cp*y+sp*back
   a[i+2]=cp*back-sp*y
  }
 }
}
