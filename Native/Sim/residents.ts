import * as T from 'three'
import {rider} from '../../src/sg/takeover'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {Parade,room,wardrobe,type Walker} from '../../src/sg/parade'
import {cuts,palette} from '../../src/wardrobe'
import {walkAt,motionTime} from '../../src/sg/inbetween'
import {unitHash} from '../../src/sg/atlas'
import type {GroundContacts} from '../../src/sg/contacts'
import type {Driver} from './driver'
import {alignMobile} from './handset'
import {Regard,type Partner} from './regard'
import {tableBeat} from './conversation'
import {clamp} from '../../src/math'
import {uncovered,budgets,nearLimit} from './fibreView'

export const PERSON=120
type Candidate={person:Walker,pose:Walker,d:number}
type Stamp={id:number,lod:number,last:number,face:number,model:number,fibre:boolean,attention?:Regard}
const packed=(a:Float32Array,j:number)=>Math.round(a[j]*255)*65536+Math.round(a[j+1]*255)*256+Math.round(a[j+2]*255)
const marker={put(){}} as unknown as GroundContacts
const grey=new Set([2,4,9,14])

/** People are selected against the actual camera. A small hysteresis band
 * around each LOD keeps a conversation from switching faces as we breathe.
 * Resolve local motion around zero before reducing the transforms to f32. */
export class Residents{
 private readonly riders:Walker[]=[]
 private readonly pose=new Parade()
 private readonly frame=new Float32Array(room*PERSON)
 private readonly prev=new WeakMap<Walker,Stamp>()
 private readonly temp:T.Matrix4=new T.Matrix4()
 private readonly rotation=new T.Quaternion()
 private readonly eye=new T.Vector3()
 private readonly origin=new T.Vector3()
 private readonly sorted:Candidate[]=[]
 private readonly items:Candidate[]=[]
 private readonly actor:Walker={x:0,y:0,z:0,yaw:0,seed:0,phase:0,speed:0,look:0}
 private serial=1
 count=0
 nearCount=0
 private readonly skin:number[]=[]
 constructor(dir?:string){
  if(!dir)return
  const tones:number[][]=JSON.parse(readFileSync(join(dir,'Pigments.json'),'utf8'))
  for(const tone of tones){
   const v=tone.map(c=>Math.round(255*(c*.915)**(1/2.2)))
   this.skin.push(v[0]*65536+v[1]*256+v[2])
  }
  if(this.skin.length!==16)throw Error('Missing character pigments')
 }
 collect(g:Driver,extra:Walker[][]=[]){
  const {i,lens}=g
  const t=i.clock+g.remainder
  const view=motionTime(i.clock,1/60,clamp(g.remainder*60))
  this.riders.length=0
  for(const c of i.traffic.cars)if(c.model===9&&c!==i.takeover?.car&&!((c.damage?.empty??0)&1)){
   this.riders.push(rider(c,c.samplePose(clamp(g.remainder*60))))
  }
  const street=[this.riders,i.crowd.people,i.street.responders,i.street.casualties,i.street.displaced,i.takeover?.actors??[],...(i.street.hosts??[])]
  const list=g.room?[g.room.patrons,...street.map(group=>group.filter(p=>!g.room!.contains(p))),...extra]:[...street,...extra]
  // Rooms, telephoto views, stage and chase cameras can be kilometres
  // from the follow camera. Use the lens actually delivered to Unreal.
  const yaw=lens[3],pitch=lens[4],flat=Math.cos(pitch)
  this.origin.set(lens[1]*.01,lens[2]*.01,-lens[0]*.01)
  this.eye.set(Math.sin(yaw)*flat,Math.sin(pitch),-Math.cos(yaw)*flat)
  return this.draw(list,this.origin,this.eye,g.place,t,view,i.quality,lens[6],
    i.p.mode==='foot'&&!g.tour?{x:g.place[1]*.01,y:g.place[2]*.01+1.543*g.place[7],z:-g.place[0]*.01}:undefined,
    i.p.mode==='car'&&i.follow.inside?0:g.camera.aspect)
 }
 draw(groups:readonly (readonly Walker[])[],pos:T.Vector3,dir:T.Vector3,base:ArrayLike<number>,clock:number,interp:number,quality:number,vertical=54,partner?:Partner,aspect=0){
  const reach=[64,98,145,190][quality]
  // Enclose all four screen corners in a cone, with extra room for
  // shadows, arm motion and turns. Inside a vehicle the mirror has its
  // own view. Keep the original wide set there and for custom cameras.
  const halfWidth=Math.max(Math.tan(8*Math.PI/180),Math.tan(clamp(vertical,1,155)*Math.PI/360)*aspect)
  const halfAngle=aspect>0?Math.atan(halfWidth*Math.hypot(1,1/aspect)):Math.PI
  const cone=aspect>0?Math.cos(halfAngle+.154):-1
  const list=this.sorted
  list.length=0
  for(const group of groups)for(const p of group){
   if(p.removed||p.response?.cabin&&!p.response.cabin.progress)continue
   const w=walkAt(p,interp)
   const x=w.x-pos.x,z=w.z-pos.z,y=w.y+.94-pos.y
   const dist=x*x+y*y+z*z
   if(dist>reach*reach)continue
   const d=Math.sqrt(dist)
   const depth=x*dir.x+y*dir.y+z*dir.z
   if(d>18&&depth<-.047*d || d>32&&depth<cone*d-9.25)continue
   const entry=this.items[list.length]??={person:p,pose:w,d}
   entry.person=p;entry.pose=w;entry.d=d
   list.push(entry)
  }
  list.sort((a,b)=>a.d-b.d)
  this.count=Math.min(list.length,[38,71,132,211][quality])
  this.nearCount=0
  const high=[6.4,10.7,15.5,21.9][quality]
  const medium=[17,26,42,59][quality]
  const f=this.frame
  let places:number=budgets[quality]
  const limit=nearLimit(quality,vertical)
  for(let r=0;r<this.count;r++){
   const {person,pose:w,d}=list[r]
   const model=wardrobe(w)
   let stamp=this.prev.get(person)
   if(!stamp||stamp.model!==model){
    const face=w.passenger?.face??((Math.floor(unitHash(w.seed+19419)*8)%8)*2+Number(!!cuts[model][2]))
    stamp={id:this.serial++,face,model,last:-100,lod:0,fibre:false}
    this.prev.set(person,stamp)
   }
   const last=clock-stamp.last<.65?stamp.lod:-1
   const lod=d<high+(last===2?1.6:0)&&r<[3,7,16,27][quality]?2:
    d<medium+(last>=1?3:0)&&r<[14,26,54,84][quality]?1:0
   if(lod===2)this.nearCount++
   if(last<0)stamp.attention=undefined
   stamp.last=clock;stamp.lod=lod
   const actor=this.actor
   actor.seed=w.seed;actor.yaw=w.yaw;actor.phase=w.phase;actor.look=w.look
   actor.speed=w.speed;actor.role=w.role;actor.style=w.style;actor.officer=w.officer
   actor.response=w.response;actor.idle=w.idle;actor.seat=w.seat;actor.routine=w.routine
   actor.clockBias=w.clockBias;actor.swim=w.swim;actor.board=w.board
   // Pose the whole chain relative to the walker, including the handle.
   // Project the bed with the same interpolation used for its rider.
   if(w.care){
    const target=w.care.cot
    const b='seed' in target?walkAt(target as Walker,interp):target
    const hand=w.care.contact
    actor.care={tend:w.care.tend,grip:w.care.grip,reach:w.care.reach,
     contact:hand?{x:hand.x-w.x,y:hand.y-w.y,z:hand.z-w.z,yaw:hand.yaw}:undefined,
     cot:{x:b.x-w.x,y:b.y-w.y,z:b.z-w.z,yaw:b.yaw}}
   }else actor.care=undefined
   const talk=w.seat?tableBeat(person,clock):undefined
   actor.talk=talk;actor.ride=w.ride;actor.speech=w.speech
   const fallen=w.response?.kind==='fall'
   actor.phone=!fallen&&!w.swim&&!w.umbrella&&w.phone
   actor.umbrella=!fallen&&!w.swim&&w.umbrella
   const inFront=(w.x-pos.x)*dir.x+(w.y+1.439-pos.y)*dir.y+(w.z-pos.z)*dir.z
   stamp.fibre=lod===2&&places>0&&!w.officer&&!w.helmet&&inFront>.184*d&&
    d<limit*(stamp.fibre&&last===2?1.247:1.)&&uncovered.includes(model)
   if(stamp.fibre)places--
   const flags=Number(!!actor.umbrella)+2*Number(!!actor.phone)+4*Number(!!w.officer)+8*Number(stamp.fibre)+16*Number(!!w.swim)
   this.pose.pose(actor,0,model,lod,clock,marker,(stamp.face%2?0:1),person)
   const a=this.pose.data
   if(actor.phone)alignMobile(a,!!cuts[model][2])
   const watch=lod===2||d<12.7?stamp.attention??=new Regard():undefined
   watch?.follow(a,w,clock,talk?.focus??partner,!!actor.phone,talk?.attend)
   const o=PERSON*r
   // Equipment, two 9-bit hand poses and the helmet occupy exactly 24 bits.
   const palm=this.pose.gesture
   const left=Math.round(palm[0]*255)&511,right=Math.round(palm[1]*255)&511
   f[o]=stamp.id;f[o+1]=model;f[o+2]=lod;f[o+3]=stamp.face;f[o+4]=flags|(left<<5)|(right<<14)|(w.helmet?1<<23:0)
   f[o+5]=-w.z*100-base[0];f[o+6]=w.x*100-base[1];f[o+7]=w.y*100-base[2]
   const size=Math.hypot(a[0],a[4],a[8])
   f[o+8]=size;f[o+9]=a[200]
   f[o+10]=a[198];f[o+11]=a[208];f[o+12]=a[209];f[o+13]=a[210];f[o+14]=watch?.x??a[211]*1.48;f[o+15]=watch?.y??.63*Math.sin(.78*clock+w.seed)
   for(let i=0;i<10;i++)f[o+16+i]=packed(a,156+4*i)
   if(w.passenger){
    const c=w.passenger.coat,face=w.passenger.face
    f[o+16]=f[o+17]=c
    f[o+22]=palette((face+1)*89,(face*5+9)%12)[6]
   }
   if(this.skin[stamp.face])f[o+23]=this.skin[stamp.face]
   if(grey.has(stamp.face))f[o+22]=stamp.face===14?0x807976:stamp.face===4?0x514c50:0x363034
   f[o+26]=fallen?1:0
   f[o+27]=w.role==='security'?1:w.role==='delivery'?2:w.role==='clerk'?3:0
   for(let j=0;j<13;j++){
    const idx=o+28+j*7,b=j*12
    if(j===12&&!(flags&3)){
     f.fill(0,idx,idx+6);f[idx+6]=1
     break
    }
    const s=1/size
    this.temp.set(
     a[b]*s,a[b+1]*s,a[b+2]*s,0,a[b+4]*s,a[b+5]*s,a[b+6]*s,0,
     a[b+8]*s,a[b+9]*s,a[b+10]*s,0,0,0,0,1)
    const q=this.rotation.setFromRotationMatrix(this.temp).normalize()
    f[idx]=-a[b+11]*100*s;f[idx+1]=a[b+3]*100*s;f[idx+2]=a[b+7]*100*s
    f[idx+3]=q.z;f[idx+4]=-q.x;f[idx+5]=-q.y;f[idx+6]=q.w
   }
   f[o+119]=w.speed
  }
  return f.subarray(0,this.count*PERSON)
 }
}
