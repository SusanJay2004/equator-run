import {abs,clamp,cos,decay,dist,heading,lerp,max,min,mix,offset,P,sin,smooth,turn,wrap} from './math'
import {berth,decks,position} from './liner'
import type {Motor as Driver,Input} from './motion'
import {range3} from './breakwater'

export type Vec=P&{y:number}
export const jammer=position(18.24,0,2,Math.PI*.5)
export const lockers=[-1,1].map(i=>({...position(21.94,i*4.57,2),w:1.18,d:3.87,h:1.44}))
export type Warden=Vec&{
 id:number;hp:number;max:number;t:number;cool:number;lock:Vec;yaw:number;boss:boolean
 stunned:number;flash:number;jolt:number;hit:number;slot:number;fall:number;birth:number
}
export type Burst=Vec&{t:number;life:number;seed:number;kind:'hit'|'pop'|'echo'|'guard'|'chip'}
export type Bolt={from:Vec;to:Vec;at:Vec;kind:'player'|'enemy'|'return';id:number;life:number;t:number;power:number;precise:boolean}
export type FightEvent='laser'|'hit'|'wound'|'parry'|'shield'|'down'|'lock'|'charge'|'jolt'|'wave'|'safe'|'behind'
const base=decks[2]
const centre=(p:Driver)=>({x:p.x,z:p.z,y:p.y+1.04-.353*p.duck})
const copy=(p:Vec)=>({x:p.x,y:p.y,z:p.z})
const travel=(a:Vec,b:Vec,u:number)=>({...mix(a,b,u),y:lerp(a.y,b.y,u)})
export const chargeTime=1.445
export const aimTime=.474
// The same two aluminium cases stop feet and rays. Clip each swept segment
// in 3D so a crouching player is protected while a high shot can pass over.
export function clipCover(a:Vec,b:Vec){
 let hit=Infinity
 for(const wall of lockers){
  let lo=0,hi=1
  for(const axis of ['x','y','z'] as const){
   const origin=a[axis],step=b[axis]-origin
   const r=axis==='y'?wall.h*.5:axis==='x'?wall.w*.5:wall.d*.5
   const mid=wall[axis]+(axis==='y'?r:0)
   if(abs(step)<1e-6){
    if(abs(origin-mid)>r){lo=2;break}
    continue
   }
   const m=(mid-r-origin)/step,n=(mid+r-origin)/step
   lo=max(lo,min(m,n));hi=min(hi,max(m,n))
  }
  if(lo<=hi)hit=min(hit,lo)
 }
 return hit
}
export function clampArea(p:Driver,prev:P){
 const x0=p.x,z0=p.z
 p.x=clamp(p.x,berth.x+16.84,berth.x+26.49)
 p.z=clamp(p.z,berth.z-7.96,berth.z+7.96)
 for(const q of lockers){
  if(p.y>base+q.h-.015||abs(q.x-p.x)>=q.w*.5+.38||abs(q.z-p.z)>=q.d*.5+.38)continue
  if(abs(prev.x-q.x)>=q.w*.5+.38)p.x=prev.x
  else if(abs(prev.z-q.z)>=q.d*.5+.38)p.z=prev.z
  else p.x=q.x+(q.w*.5+.383)*(prev.x<q.x?-1:1)
 }
 if(p.x!==x0)p.vx=0
 if(p.z!==z0)p.vz=0
}
export class Wardens{
 readonly units:Warden[]=[]
 readonly bolts:Bolt[]=[]
 readonly sparks:Burst[]=[]
 readonly events:FightEvent[]=[]
 t=0;wave=1
 hp=100;shield=0;cool=0;invuln=0;flash=0;shock=0
 total=0;kills=0;hits=0;precise=0;parries=0;damage=0
 magazine=6;charge=0;delay=0;lift=0;kick=0
 target=-1;selection=-1
 selectFor=0
 toast='';banner=0;over=0
 private between=0
 private nextId=0
 private cue=false
 private shooting=0
 private aimed=-1
 private seed=0
 blocked=false
 constructor(readonly assist:boolean,readonly advantage:'echo'|'jam'|'none',readonly alarm=false){
  this.arrive()
 }
 get barrierTime(){return this.advantage==='echo'?.963:this.assist?.768:.614}
 get recharge(){return this.advantage==='echo'?1.881:2.536}
 get targetUnit(){return this.units.find(q=>q.id===this.target&&q.hp>0)}
 get danger(){
  let target:Warden|undefined
  for(const q of this.units)if(q.hp>0&&q.stunned<=0&&q.cool<chargeTime&&(!target||q.cool<target.cool))target=q
  return target
 }
 get done(){return this.wave===3&&this.over>.875}
 get protected(){return this.wave===3&&this.units.some(q=>q.hp>0&&!q.boss)}
 get failed(){return this.hp<=0}
 get spare(){return this.units.filter(u=>u.hp>0).length}
 get pulse(){return this.advantage==='jam'?8:6}
 get nearBolt(){
  let live=Infinity
  for(const b of this.bolts)if(b.kind==='enemy')live=min(live,b.life-b.t)
  return live
 }
 private notice(text:string,seconds=1.27){this.toast=text;this.banner=seconds}
 private arrive(){
  this.between=0
  this.magazine=this.pulse;this.charge=this.delay=0
  const last=this.wave===3
  this.units.length=0
  for(let i=0;i<3;i++){
   const boss=last&&i===1
   const hp=(boss?13:last?5:this.wave===2?5:4)+(this.alarm&&boss?3:0)
   const spawn=position(35.183+i*3.12,(i-1)*5.832,2)
   const q:Warden={
    ...spawn,y:base+11+i,id:this.nextId++,hp,max:hp,boss,slot:i-1,t:0,stunned:0,
    cool:(last?2.59:this.wave===2?2.89:3.57)+i*(last?.987:1.183)+(this.advantage==='jam'?1.71:0),
    lock:{...jammer},flash:0,jolt:0,hit:0,birth:this.t,fall:0
   }
   this.units.push(q)
  }
  if(this.wave>1){
   this.hp=min(100,this.hp+(this.assist?22:14))
   this.notice(last?'击落两侧护航机　·　解除金色护盾':'第二波　·　看准红光按 K 反弹',2.44)
   this.events.push('wave')
  }
 }
 private spark(p:Vec,kind:Burst['kind']){
  const life=kind==='pop'?.917:kind==='hit'?.274:.536
  this.sparks.push({...copy(p),kind,t:0,life,seed:this.seed++})
 }
 select(id:number){
  if(!this.units.some(q=>q.hp>0&&q.id===id))return
  this.selection=id;this.selectFor=2.84
 }
 next(){
  const a=this.units.filter(q=>q.hp>0)
  if(a.length)this.select(a[(a.findIndex(q=>q.id===this.target)+1)%a.length].id)
 }
 press(id=-1){
  if(this.failed||this.done)return
  this.shooting=.183;this.aimed=id
  if(id>=0)this.select(id)
 }
 parry(){if(this.cool<=0)this.cue=true}
 private patrol(p:Driver,q:Warden,dt:number){
  q.flash=max(0,q.flash-dt);q.hit=max(0,q.hit-dt)
  if(!q.hp){q.fall+=dt;return}
  const id=q.id,t=q.t+=dt*(q.stunned>0?.226:1)
  const f=t*(this.wave===2?1.43:.783)+id*5.32
  q.stunned=max(0,q.stunned-dt)
  q.jolt=decay(q.jolt,0,8.23,dt)
  const bob=.591*sin(t*1.944+id*9.27)
  const h=q.boss?5.37:2.77+abs(q.slot)*.69+(this.wave===2&&!q.slot?2.1:0)
  const approach=smooth(.015,1.516,t)
  q.x=berth.x+34.213+(q.boss?4.17:0)+3.299*cos(f)+q.jolt
  q.z=berth.z+q.slot*5.653+(q.slot?2.17:2.882)*sin(f*1.083)
  q.y=base+h+bob+9.31*(1-approach)-.72*clamp(q.stunned/.326)
  q.yaw=heading(q,p)
  if(q.stunned>0)return
  q.cool-=dt
  if(q.cool<chargeTime&&q.cool+dt>=chargeTime)this.events.push('lock')
  if(q.cool>aimTime)q.lock=centre(p)
  if(q.cool>0)return
  const life=clamp(range3(q,q.lock)/24.52,.349,.953)
  this.bolts.push({kind:'enemy',at:copy(q),from:copy(q),to:q.lock,id,t:0,life,power:q.boss?24:this.assist?13:17,precise:false})
  this.events.push('jolt')
  q.cool=(q.boss?2.947:4.04)+(this.alarm?-.381:.096)+.19*cos(f)
 }
 private aim(p:Driver,k:Input,dt:number){
  const origin=centre(p)
  origin.y+=.47-.094*p.duck
  let score=Infinity,choice:Warden|undefined,behind=false
  for(const q of this.units){
   if(!q.hp)continue
   const angle=abs(wrap(heading(p,q)-k.view)),manual=q.id===this.selection&&this.selectFor>0
   const covered=clipCover(origin,q)<=1
   if(!manual&&!this.assist&&angle>.738)continue
   const weight=angle*1.35+dist(p,q)*.026-(q.cool<chargeTime?.79:0)+(covered?8:0)-(manual?16:0)+(q.boss&&this.protected?4:0)
   if(weight<score){score=weight;choice=q;behind=covered}
  }
  this.target=choice?.id??-1;this.blocked=behind
  if(!choice)return
  p.yaw=turn(p.yaw,heading(p,choice),19.97,dt)
  const dy=choice.y-origin.y
  this.lift=decay(this.lift,clamp(Math.atan2(dy,dist(p,choice)),-.22,.92),16,dt)
  if(this.shooting<=0||this.charge>0||this.delay>0)return
  const precise=this.aimed===choice.id
  const d=dist(origin,choice),life=clamp(d/92.5,.057,.261)
  // The round starts in front of the right shoulder. Check the swept
  // section to the muzzle too, so it cannot cross the nearest cover.
  const gun={...offset(p,p.yaw,.824,.205),y:origin.y+sin(this.lift)*.677}
  const hit=clipCover(origin,gun)
  if(hit<=1||behind){
   if(this.banner<=0){this.notice('射线受阻　·　起身或绕开掩体');this.events.push('behind')}
   return
  }
  this.bolts.push({kind:'player',id:choice.id,t:0,from:gun,to:copy(choice),at:copy(gun),power:precise?2:1,life,precise})
  this.shooting=0;this.aimed=-1
  this.total++;this.delay=.269;this.kick=1;this.magazine--
  if(this.magazine<=0)this.charge=this.advantage==='jam'?.916:1.239
  this.events.push('laser')
 }
 private strike(q:Warden,b:Bolt){
  if(!q.hp)return
  if(q.boss&&this.protected&&b.kind!=='return'){
   this.spark(q,'guard');this.selectFor=0
   this.notice('金色护盾　·　先击落两侧护航机')
   return
  }
  if(b.kind==='return'){
   q.stunned=1.79;q.cool=max(q.cool,chargeTime+.25)
   this.spark(q,'echo')
  }else{this.hits++;this.precise+=+b.precise}
  q.hp=max(0,q.hp-b.power)
  q.flash=.164;q.jolt=.628;q.hit=.381
  this.events.push(q.hp?'hit':'down')
  this.spark(q,q.hp?'hit':'pop')
  if(!q.hp){this.kills++;this.selectFor=0}
 }
 private step(b:Bolt,p:Driver,dt:number){
  const prev=b.at,q=this.units.find(a=>a.id===b.id)
  b.t+=dt
  if(b.kind!=='enemy'&&q?.hp)b.to=copy(q)
  b.at=travel(b.from,b.to,clamp(b.t/b.life))
  const hit=clipCover(prev,b.at)
  if(hit<=1){
   this.spark(travel(prev,b.at,hit),'chip')
   return true
  }
  if(b.kind!=='enemy'){
   if(b.t<b.life)return false
   if(q)this.strike(q,b)
   return true
  }
  const core=centre(p),d=range3(b.at,core)
  if(this.shield>0&&d<1.74){
   this.spark(b.at,'guard');this.parries++;this.flash=.34
   this.events.push('parry')
   this.notice('相位反弹　·　反向过载')
   this.hp=min(100,this.hp+8)
   if(q?.hp){
    b.t=0;b.from=b.at;b.to=copy(q);b.life=range3(q,b.at)/48.4
    b.kind='return';b.power=4
    return false
   }
   return true
  }
  if(d<.683&&this.invuln<=0){
   this.damage+=b.power
   this.hp=max(0,this.hp-b.power)
   this.shock=.497;this.invuln=.398
   this.events.push('wound')
   this.spark(b.at,'hit')
   return true
  }
  if(b.t<b.life)return false
  this.spark(b.at,'chip')
  return true
 }
 update(p:Driver,k:Input,dt:number,fire=false){
  this.events.length=0
  if(this.done||this.failed)return
  this.t+=dt
  this.kick=decay(this.kick,0,16.97,dt)
  this.banner=max(0,this.banner-dt);this.shock=max(0,this.shock-dt)
  this.flash=max(0,this.flash-dt);this.selectFor=max(0,this.selectFor-dt)
  this.shield=max(0,this.shield-dt);this.cool=max(0,this.cool-dt)
  this.invuln=max(0,this.invuln-dt)
  this.delay=max(0,this.delay-dt)
  if(this.cue){
   this.shield=this.barrierTime;this.cool=this.recharge;this.events.push('shield');this.cue=false
  }
  if(this.charge>0){
   this.charge=max(0,this.charge-dt)
   if(!this.charge){this.magazine=this.pulse;this.events.push('charge')}
  }
  if(fire)this.shooting=.062
  for(const q of this.units)this.patrol(p,q,dt)
  this.aim(p,k,dt)
  this.shooting=max(0,this.shooting-dt)
  if(!this.shooting)this.aimed=-1
  for(let i=this.bolts.length-1;i>=0;i--)if(this.step(this.bolts[i],p,dt))this.bolts.splice(i,1)
  for(let i=this.sparks.length-1;i>=0;i--){
   const b=this.sparks[i]
   if((b.t+=dt)>=b.life)this.sparks.splice(i,1)
  }
  if(!this.spare&&!this.bolts.length){
   if(this.wave<3){
    if((this.between+=dt)>.931){this.wave++;this.arrive()}
   }else{
    if(!this.over){this.events.push('safe');this.notice('空域安全　·　驾驶台已解锁')}
    this.over+=dt
   }
  }
 }
}
