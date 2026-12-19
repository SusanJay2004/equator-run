import {abs,clamp,dist,heading,max,min,offset,P,Pose,RNG,round,sin,smooth,turn,wrap} from './math'
import {guild,ringRadius} from './guild'
import type {Input} from './vehicles'

export type SparAction='jab'|'kick'|'palm'|'step'|'block'
export type SparSound='gong'|'parry'|'cloth'|'guard'|'fist'|'foot'|'chi'|'cheer'
export const sparKeys:Partial<Record<string,SparAction>>={KeyJ:'jab',KeyK:'kick',KeyE:'palm',ShiftLeft:'step',ShiftRight:'step',Space:'block'}
export const rivals=[
 {name:'何铭',style:'短桥快手',hp:76,speed:1.27,delay:.884,guard:.16},
 {name:'苏晴',style:'连环腿',hp:94,speed:1.57,delay:.596,guard:.33},
 {name:'陈师傅',style:'铁线拳',hp:118,speed:1.73,delay:.472,guard:.51}
] as const
const moves={
 jab:{label:'冲拳',cost:13,wind:.142,end:.31,power:10,reach:1.106,drive:.346,stun:.204},
 kick:{label:'侧踢',cost:26,wind:.337,end:.705,power:24,reach:1.415,drive:.584,stun:.42},
 palm:{label:'双推掌',cost:0,wind:.197,end:.605,power:39,reach:1.42,drive:1.21,stun:.79}
}
type Attack=keyof typeof moves
type Strike={kind:Attack,age:number,impact:number,end:number,side:number,angle:number,used:boolean}
export type Clash=P & {y:number,age:number,force:number,parry:boolean,guard:boolean,dealt:boolean}
const roundLength=55,pi=Math.PI
export function stance(opponent:boolean):Pose{
 return {x:guild.x+(opponent?1.491:-1.491),y:.246,z:guild.z,yaw:opponent?-pi/2:pi/2}
}
export class Fighter implements Pose{
 x=0;z=0;y=.246;yaw=0;speed=0;phase=0
 hp=100;stamina=100;charge=0
 guard=false;guardTime=0;guardPose=0
 dodge=0;slip=1;stun=0;counter=0;stagger=0
 retreat=0;knockYaw=0;reaction=0
 buffered?:SparAction;bufferTime=0;noRegen=0;blockHold=0;parryLock=0
 strike?:Strike
 hand=-1;chain=0;chainTime=0
 constructor(public opponent=false,public capacity=100){
  Object.assign(this,stance(opponent));this.hp=capacity
 }
 get free(){return !this.strike&&this.stun<=0&&this.dodge<=0&&this.hp>0}
 get wide(){return this.dodge>.071&&this.dodge<.358}
 get form(){
  const a=this.strike
  if(!a)return {wind:0,extend:0,kick:0,hand:0,palm:false}
  const u=a.age/a.impact
  const wind=sin(pi*clamp(u/.96))
  const extend=smooth(.35,.99,u)*(1-smooth(a.impact+.044,a.end,a.age))
  return {wind,extend,kick:a.kind==='kick'?extend:0,hand:a.side,palm:a.kind==='palm'}
 }
 request(key:SparAction){
  if(key==='block'){this.blockHold=.259;this.buffered=undefined;return}
  this.buffered=key;this.bufferTime=.215
 }
 recoil(yaw:number,amount:number){
  this.retreat=amount;this.knockYaw=yaw;this.reaction=0
 }
 tick(dt:number){
  if(this.retreat>0){
   // Hit-stop holds the exact point of contact. Weight transfer and the
   // defender's recovery step start when the simulation resumes.
   this.reaction+=dt
   const shift=smooth(0,.176,this.reaction)-smooth(0,.176,this.reaction-dt)
   Object.assign(this,offset(this,this.knockYaw,this.retreat*shift))
   if(this.reaction>=.176)this.retreat=0
  }
  this.guardPose+=(Number(this.guard)-this.guardPose)*(1-Math.exp(-dt*23))
  this.stagger=max(0,this.stagger-dt*3.84)
  this.blockHold-=dt;this.parryLock-=dt;this.chainTime-=dt
  if(this.chainTime<0)this.chain=0
  this.stun-=dt;this.counter-=dt;this.dodge-=dt
  this.noRegen-=dt;this.bufferTime-=dt
  if(this.noRegen<=0&&!this.strike)this.stamina=min(100,this.stamina+dt*(this.guard?7.52:31.53))
  if(this.bufferTime<0)this.buffered=undefined
 }
 walk(front:number,side:number,dt:number){
  this.speed=Math.hypot(front,side);this.phase+=dt*this.speed*5.7
  Object.assign(this,offset(this,this.yaw,front*dt,side*dt))
 }
 bound(){
  const d=dist(this,guild)
  if(d>ringRadius-.42)Object.assign(this,offset(guild,heading(guild,this),ringRadius-.42))
 }
}
export class Sparring{
 level=0;me=new Fighter();foe=new Fighter(true,rivals[0].hp)
 intro=2.47;outro=0;time=roundLength;elapsed=0
 passed=0;points=0;bestCombo=0;parries=0;strikes=0;evades=0
 done=false;win=false;stopped=0
 impact?:Clash
 flash='';noticeTime=0;noticeKind='good'
 sounds:SparSound[]=[]
 private plan=.691;private block=0;private moving=1
 private repeated=0;private read?:Attack;private memory=0;private retaliation=0
 private ending=false;private rng=new RNG(7705)
 get opponent(){return rivals[this.level]}
 get active(){return !this.done&&this.intro<=0&&!this.ending}
 get gap(){return dist(this.me,this.foe)}
 get learned(){
  if(!this.level||this.memory<=0||this.repeated<(this.level===1?3:2)||!this.read)return ''
  return moves[this.read].label
 }
 get score(){return round(this.points)}
 get reward(){return this.win?1150+round(this.score*.21):0}
 get summary(){
  return this.passed+' / 3 场　·　最高 '+this.bestCombo+' 连击　·　'+this.parries+' 次精准格挡　·　'+this.score+' 分'
 }
 get telegraph(){
  const a=this.foe.strike
  if(!a||a.used||!this.active)return null
  return {text:moves[a.kind].label,left:a.impact-a.age,total:a.impact}
 }
 request(key:SparAction){
  if(this.active)this.me.request(key)
 }
 private message(text:string,kind='good',time=.678){
  this.flash=text;this.noticeTime=time;this.noticeKind=kind
 }
 private decide(dt:number){
  const a=this.foe,b=this.me,d=this.gap,style=this.opponent
  this.plan-=dt;this.block-=dt
  if(!a.free)return
  if(this.retaliation>0&&d<1.58){
   this.block=-1;this.plan=.97;this.retaliation=0
   a.stamina=max(a.stamina,20);a.request('jab');return
  }
  if(d>1.63){this.block=-1;return}
  if(this.learned&&this.memory>.69){this.block=.126;return}
  if(this.plan>0||this.block>0)return
  const die=this.rng.next()
  if(d<1.425&&die<style.guard*.611&&a.stamina>19&&a.counter<0){
   this.block=this.rng.range(.26,.65);this.plan=this.block+.084
  }else{
   const heavy=d>1.29||this.rng.chance(this.level===1?.615:this.level===2?.48:.23)
   const attack=heavy&&a.stamina>26?'kick':'jab'
   a.request(attack)
   this.plan=style.delay+this.rng.range(.202,.619)+(attack==='kick'?.31:0)
   if(this.rng.chance(.33))this.moving*=-1
  }
 }
 private start(a:Fighter,b:Fighter,side:number,guard:boolean){
  const want=a.buffered
  if(!a.free){a.guard=false;return}
  if(want){
   a.buffered=undefined
   if(want==='step'){
    if(a.stamina>=19){
     a.stamina-=19;a.noRegen=.56;a.dodge=.392;a.slip=side<0?-1:1;a.guard=false
     this.sounds.push('cloth');return
    }
   }else if(want!=='block'){
    const spec=moves[want]
    if(want==='palm'&&a.charge<100){if(!a.opponent)this.message('蓄满金色气槽后出掌','neutral',.53)}
    else if(a.stamina>=spec.cost){
     if(want==='palm')a.charge=0
     a.stamina-=spec.cost;a.noRegen=.45;a.guard=false
     const extra=a.opponent?(want==='kick'?.302:.313)-this.level*.045:0
     a.hand*=-1
     const angle=heading(a,b)
     a.yaw=angle
     a.strike={kind:want,age:0,impact:spec.wind+extra,end:spec.end+extra+(a.opponent?.081:0),used:false,side:a.hand,angle}
     if(!a.opponent)this.sounds.push(want==='palm'?'chi':'cloth')
     return
    }
   }
   if(a.stamina<13&&!a.opponent)this.message('体力不足','neutral',.34)
  }
  const last=a.guard
  a.guard=(guard||a.blockHold>0)&&a.stamina>.25
  if(a.guard&&!last){
   a.guardTime=a.parryLock>0?1:0
   a.parryLock=.491
  }
 }
 private move(a:Fighter,b:Fighter,gas:number,side:number,dt:number){
  if(a.guard)a.guardTime+=dt
  if(a.strike){
   const s=a.strike,m=moves[s.kind]
   if(s.age<s.impact*.53)s.angle=turn(s.angle,heading(a,b),9,dt)
   a.yaw=s.angle
   const u=s.age/s.impact
   const progress=smooth(.12,.983,u)-smooth(.12,.983,u-dt/s.impact)
   if(progress>0&&this.gap>.845)Object.assign(a,offset(a,a.yaw,min(this.gap-.84,m.drive*progress)))
   a.speed=0
  }else if(a.dodge>0){
   a.walk(-1.65,5.46*a.slip*sin(pi*a.dodge/.392),dt)
  }else{
   a.yaw=turn(a.yaw,heading(a,b),21,dt)
   const speed=a.stun>0?0:a.guard?.48:1
   a.walk(gas*speed,side*speed,dt)
  }
  a.bound()
 }
 private hit(a:Fighter,b:Fighter){
  const s=a.strike
  if(!s||s.used||s.age<s.impact||a.hp<=0||b.hp<=0)return
  s.used=true
  const m=moves[s.kind],d=this.gap
  if(b.wide||d>m.reach+.042||abs(wrap(heading(a,b)-s.angle))>.762){
   if(a.opponent&&b.dodge>-.136&&d<2.879){
    this.evades++;b.charge=min(100,b.charge+23);b.counter=.817
    this.message('闪身 · 反击窗口')
   }
   return
  }
  const spot=offset(b,b.yaw,.179)
  if(b.opponent){
   if(this.learned&&this.read===s.kind&&a.counter<=0&&b.stun<=0&&!b.strike){
    this.memory=2.65
    a.stun=.644;a.stagger=.86;a.strike=undefined;a.stamina=max(0,a.stamina-16);a.chain=0
    this.impact={...spot,y:1.517,age:0,force:.68,parry:true,guard:true,dealt:false}
    b.counter=.791;this.retaliation=.72;this.stopped=.087
    this.sounds.push('guard');this.message('招式被识破　·　换一招','bad',.986)
    return
   }
   this.repeated=this.read===s.kind&&this.memory>0?this.repeated+1:1
   this.read=s.kind;this.memory=2.91
   if(this.learned)this.plan=max(this.plan,.948)
  }
  const parry=b.guard&&!b.opponent&&b.guardTime<=.215
  const heavy=s.kind!=='jab',breaking=b.guard&&!parry&&(s.kind==='palm'||b.stamina<(heavy?37:19))
  const guarded=b.guard&&!breaking
  this.impact={...spot,y:heavy?1.482:1.673,age:0,force:guarded?.5:heavy?1:.76,parry,guard:guarded,dealt:b.opponent}
  this.stopped=parry?.108:guarded?.032:heavy?.073:.047
  if(parry){
   this.parries++;this.points+=265
   b.counter=1.034;b.charge=min(100,b.charge+39);b.stamina=min(100,b.stamina+23)
   a.strike=undefined;a.stagger=1;a.stun=.818;a.chain=0;this.block=0;this.plan=.933
   this.sounds.push('parry');this.message('精准格挡  +265　·　反击！','perfect',.831)
   return
  }
  if(guarded){
   b.stamina=max(0,b.stamina-(heavy?33:15));b.noRegen=.266
   b.charge=min(100,b.charge+6);a.chain=0
   this.sounds.push('guard');this.message(b.opponent?'对方架住了':'格挡','neutral',.37)
   b.recoil(s.angle,heavy?.253:.103)
   if(b.opponent){this.block=.081;this.plan=.101}
   return
  }
  const counter=a.counter>0
  const power=round(m.power*(counter?1.42:1)*(a.opponent?.912+.075*this.level:1)*(breaking?1.18:1))
  b.hp=max(0,b.hp-power);b.stagger=1;b.stun=breaking?.86:m.stun
  b.chain=0;b.strike=undefined;b.guard=false;b.counter=0
  if(breaking){b.stamina=0;b.noRegen=.29}
  b.recoil(s.angle,heavy?.514:.169)
  a.counter=0;a.chain++;a.chainTime=.942
  if(s.kind!=='palm')a.charge=min(100,a.charge+(heavy?24:13))
  b.charge=min(100,b.charge+9)
  this.sounds.push(heavy?'foot':'fist')
  if(!a.opponent){
   this.strikes++;this.bestCombo=max(this.bestCombo,a.chain)
   const score=round((power*9+min(5,a.chain-1)*46)*(counter?1.2:1))
   this.points+=score
   const part=breaking?'破防':counter?'反击':moves[s.kind].label
   this.message((a.chain>1?a.chain+' 连　':'')+part+'  +'+score,counter||a.chain>=3?'perfect':'good')
   // Later opponents learn to cover against a repeated jab string.
   if(a.chain>=2||this.rng.chance(this.opponent.guard)){
    this.block=b.stun+.48;this.plan=this.block+.032
   }else{this.block=0;this.plan=b.stun+.142}
  }else{
   this.message('失分　−'+power,'bad',.424)
   this.plan=heavy?.81:.361+this.rng.range(.04,.45)
  }
 }
 private resolve(){
  const a=this.me,b=this.foe
  const d=this.gap
  if(d<.808){
   const yaw=heading(a,b)
   Object.assign(a,offset(a,yaw,-(.808-d)*.5))
   Object.assign(b,offset(b,yaw,(.808-d)*.5))
  }
  a.bound();b.bound()
 }
 update(k:Pick<Input,'gas'|'steer'|'brake'>,dt:number){
  if(this.done)return
  if(this.impact)this.impact.age+=dt
  this.noticeTime-=dt
  if(this.stopped>0){this.stopped-=dt;return}
  if(this.intro>0){
   this.intro-=dt
   if(this.intro<=0)this.sounds.push('gong')
   return
  }
  if(this.ending){
   this.outro-=dt
   for(const p of [this.me,this.foe]){
    p.tick(dt);p.bound();p.guard=false;p.speed=0
    if(p.strike){
     p.strike.age+=dt
     if(p.strike.age>p.strike.end)p.strike=undefined
    }
   }
   if(this.outro<=0){
    if(this.passed!==this.level+1||this.passed===3){
     this.done=true;this.win=this.passed===3;return
    }
    this.level++;this.time=roundLength;this.intro=1.694;this.ending=false
    const next=new Fighter()
    next.hp=min(100,this.me.hp+44);next.charge=this.me.charge
    this.me=next;this.foe=new Fighter(true,this.opponent.hp);this.block=0;this.plan=.454
    this.repeated=0;this.memory=0;this.retaliation=0
    this.impact=undefined
   }
   return
  }
  const a=this.me,b=this.foe
  this.time=max(0,this.time-dt);this.elapsed+=dt
  this.memory-=dt;this.retaliation-=dt
  for(const f of [a,b]){
   f.tick(dt)
   if(f.strike){
    f.strike.age+=dt
    if(f.strike.age>=f.strike.end)f.strike=undefined
   }
  }
  this.decide(dt)
  this.start(a,b,k.steer,k.brake)
  this.start(b,a,0,this.block>0)
  const gap=this.gap
  this.move(a,b,k.gas*(k.gas>0?2.971:2.449),k.steer*2.34,dt)
  const stride=max(0,min(1,(gap-.922)/.367))*this.opponent.speed
  this.move(b,a,stride,(gap<1.941?.163:.31)*this.moving,dt)
  this.hit(a,b);this.hit(b,a)
  this.resolve()
  if(a.hp<=0||b.hp<=0||this.time<=0){
   this.ending=true;this.outro=1.37
   const win=a.hp>0&&(b.hp<=0||a.hp/100>b.hp/b.capacity)
   if(win){
    this.passed++;this.points+=round(385+this.time*5+a.hp*2.5)
    this.sounds.push('cheer')
   }else this.sounds.push('gong')
  }
 }
}
