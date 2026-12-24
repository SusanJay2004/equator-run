import {abs,max,min,Pose} from './math'
import type {Motor as Driver,Input} from './motion'
import type {World} from './world'
import {landing} from './liner'
import {Backbeat,stepKeys,Tuner} from './backbeat'
import {Breakwater} from './breakwater'
import {clampArea,jammer,Wardens} from './wardens'
import {Phase,routeGoals,festival,transfers,tripwires,proximity,turntable,doorway,transducer,payout,intro,theft,ending} from './undertow'
import {Purser} from './purser'

export type RaidCue='note'|'step'|'mistake'|'radar'|'breach'|'laser'|'down'|'cell'|'parry'|'hurt'|'mark'|'alarm'|'take'|'cut'|'lift'|'lock'|'flare'|'hit'|'rocket'|'chord'|'orient'
const pulses={laser:'laser',hit:'hit',wound:'hurt',parry:'parry',shield:'cell',down:'down',lock:'radar',charge:'note',jolt:'rocket',wave:'breach',safe:'chord',behind:'mistake'} as const
const chaseSounds={takeoff:'lift',gate:'mark',direct:'mark',flare:'flare',evade:'parry',wound:'hurt',lock:'lock',rocket:'rocket',wreck:'breach',end:'take',late:'alarm'} as const
const arrows:Record<string,string>={ArrowUp:'W',ArrowLeft:'A',ArrowDown:'S',ArrowRight:'D'}
export class TideRaid{
 phase:Phase='prologue'
 age=0;clock=0;time=0
 entry=0;route=0
 pilot=new Purser()
 dance?:Backbeat
 dial?:Tuner
 fight?:Wardens
 chase?:Breakwater
 alarm=false;resets=0
 broken='';failure:'fight'|'chase'='fight'
 voice='';until=0;impact=0;snapped=false
 sounds:RaidCue[]=[]
 assistedWalk=false
 private light=0
 private waiting=false
 private fork=-1
 constructor(public assist:boolean,private depart?:(air:boolean,assist:boolean)=>Breakwater){}
 get card(){return this.phase==='invite'||this.phase==='choice'}
 get movie(){return this.phase==='prologue'||this.phase==='needle'||this.phase==='finale'}
 get subtitle(){
  const t=this.phase==='prologue'?intro:this.phase==='needle'?theft:ending
  return t.find(a=>a[0]<=this.age&&this.age<a[1])||t[t.length-1]
 }
 get stopped(){return this.phase==='down'||this.phase==='clear'}
 get slot(){return this.entry*2+this.route}
 get gameOver(){return this.phase==='clear'}
 get perk(){
  return this.dance?.passed?'echo':this.dial&&!this.alarm&&this.dial.errors<=1?'jam':'none'
 }
 get bonus(){return this.perk==='echo'?'回声　·　相位盾延长':this.perk==='jam'?'静默　·　脉冲匣增容':'身份暴露　·　领机增援'}
 get goal(){return this.phase==='exit'?transfers[this.route]:routeGoals[this.phase]}
 get guided(){return !!this.goal&&this.phase!=='wire'}
 get closest(){return this.pilot.active?this.pilot.next:this.goal?.p}
 get phrase(){
  if(this.phase==='wire')return 'X 蹲下　·　按住 W 穿过红光'
  if(this.phase==='exit')return '出口已锁定　·　跟随金色指引'
  if(this.phase==='array')return this.bonus
  return this.pilot.active?'Shift 加快　·　WASD 接手':'U 领航　·　T 甲板图'
 }
 get hour(){
  if(this.phase==='finale')return 24.0167
  return min(23.997,23.7833+this.time*.00141)
 }
 get reactive(){return !!this.fight&&['fight','bridge','needle','choice','exit','chase','finale'].includes(this.phase)}
 get step(){return this.phase==='groove'?this.dance?.pose||1:0}
 get locksCamera(){return this.movie||this.card||this.phase==='groove'||this.phase==='tune'||this.stopped}
 get hit(){return max(this.phase==='fight'?this.fight?.shock||0:0,this.phase==='chase'?this.chase?.warning||0:0,this.impact)}
 get progress(){
  if(this.phase==='chase'||this.phase==='finale')return 4
  if(this.phase==='exit'||this.phase==='choice')return 3
  if(this.phase==='bridge'||this.phase==='needle')return 2
  if(this.phase==='fight'||this.phase==='array')return 1
  return 0
 }
 get alerted(){return this.alarm||!!this.dance&&!this.dance.passed}
 get amber(){return this.light>0}
 receipt(first:boolean){
  const w=this.fight!,c=this.chase!
  return payout({dancer:this.dance,dial:this.dial,alarm:this.alarm,hits:w.hits,shots:w.total,damage:w.damage,
   parry:w.parries,centre:c.centre,rings:c.gates.length,evaded:c.evaded,strikes:c.strikes,retries:this.resets,
   entry:this.entry,route:this.route,time:this.time},first)
 }
 near(p:Driver){
  const q=this.goal
  return !!q&&p.mode==='foot'&&!p.air&&p.swim<.12&&proximity(p,q)
 }
 private say(text:string,t=4.4){
  this.voice=text;this.until=t
 }
 private cut(phase:Phase,cue?:RaidCue){
  this.pilot.cancel()
  this.phase=phase;this.age=0;this.until=0;this.waiting=false
  if(cue)this.sounds.push(cue)
  if(this.assistedWalk&&this.guided&&phase!=='exit')this.waiting=true
  if(phase==='choice'||phase==='invite')this.fork=-1
 }
 private face(p:Driver,point:Pose){
  p.mode='foot';p.move(point);p.durability=100
  this.snapped=true
 }
 private choose(p:Driver,n:number){
  if(n!==0&&n!==1)return
  this.fork=n
  if(this.phase==='invite'){
   this.entry=n
   this.cut(n?'service':'floor','cut')
   this.face(p,landing)
   this.say(n?'沈雁　｜　海图桌在船头。别碰门上的红线。':'沈雁　｜　看见玻璃顶了吗？来舞池中央找我。',4.08)
  }else if(this.phase==='choice'){
   this.route=n
   this.cut('exit','alarm')
   p.yaw=Math.PI*-.5;this.snapped=true
   this.say(n?'沈雁　｜　去二层，直升机在船尾。':'沈雁　｜　一层的船尾有快艇，往下走！',3.98)
   if(this.assistedWalk)this.waiting=true
  }
 }
 private startFight(p:Driver){
  this.fight=new Wardens(this.assist,this.perk,this.alerted)
  this.cut('fight','breach');this.face(p,jammer)
  this.say('林岚　｜　我来拦住它们，你去开驾驶台。',2.738)
 }
 private startChase(p:Driver){
  this.chase=this.depart?.(!!this.route,this.assist)??new Breakwater(!!this.route,this.assist)
  this.chase.begin(p)
  this.snapped=true
  this.cut('chase','lift')
  this.say(this.route?'空域开放　·　正在自动起飞':'穿过十道浮标　·　小心后面的追踪机',2.88)
 }
 private launch(p:Driver){
  const d=this.dance
  this.cut('array','chord')
  p.yaw=d?Math.PI*.5:0;p.crouch=false
  this.snapped=true
  this.say(this.perk==='echo'?'沈雁　｜　干得漂亮！鞋跟里的回声片能让护盾多撑一会。':
   this.perk==='jam'?'沈雁　｜　信号很干净。我给你多留了两个脉冲单元。':
   '沈雁　｜　他们发现我们了。注意金色那架！',4.416)
 }
 private trip(){
  if(this.alarm)return
  this.alarm=true;this.light=1.26;this.impact=.54
  this.sounds.push('alarm')
  this.say('红外线已触发　·　继续前进，能拿到母盘',2.736)
 }
 private goalReached(p:Driver){
  if(!this.near(p))return false
  switch(this.phase){
   case 'floor':
    this.cut('groove','note')
    this.dance=new Backbeat(this.clock,this.assist)
    this.face(p,festival)
    break
   case 'service':
    this.cut('wire','orient')
    this.face(p,doorway)
    this.say('沈雁　｜　蹲下会更安全。',2.17)
    break
   case 'wire':
    this.cut('tune','cell')
    this.dial=new Tuner(this.assist)
    this.face(p,transducer)
    break
   case 'array':this.startFight(p);break
   case 'bridge':
    this.cut('needle','take')
    this.face(p,turntable)
    break
   case 'exit':this.startChase(p);break
  }
  return true
 }
 private fall(cause:string,where:'chase'|'fight'){
  this.broken=cause;this.failure=where;this.cut('down','alarm')
 }
 reset(p:Driver,manual=true){
  const q=this.phase==='down'?this.failure:this.phase
  if(this.movie||this.card||this.gameOver)return
  if(manual||q==='fight'||q==='chase'){this.resets++;this.time+=4}
  this.pilot.cancel()
  if(q==='fight'){this.startFight(p);return}
  if(q==='chase'){
   this.chase!.recover(p);this.snapped=true
   this.cut('chase','lift');return
  }
  if(q==='groove'||q==='tune'){
   if(q==='groove')this.dance=new Backbeat(this.clock,this.assist)
   else this.dial=new Tuner(this.assist)
   this.age=0;this.sounds.push('note');return
  }
  const loc=q==='wire'?doorway:q==='bridge'?jammer:q==='array'?this.entry?transducer:festival:q==='exit'?turntable:landing
  this.face(p,{...loc,yaw:q==='exit'?-Math.PI*.5:loc.yaw})
  this.age=0;this.say('回到检查点　·　计时 +4 秒',2.35)
 }
 guide(p:Driver){
  this.waiting=false
  if(this.phase==='chase'){
   const c=this.chase!
   c.coPilot=!c.coPilot
   this.sounds.push('orient')
   this.say(c.coPilot?'副驾驶接管转向　·　按住 W 前进，Shift 加速':'手动驾驶',2.85)
   return
  }
  const q=this.goal
  if(!q||this.phase==='wire'||p.air)return
  this.sounds.push('orient')
  if(this.pilot.active){
   this.pilot.cancel();this.assistedWalk=false;this.waiting=false
  }else if(!this.near(p)){
   this.assistedWalk=this.pilot.leadTo(p,q.p)>=0
   if(!this.assistedWalk)this.say('先走到舱门外，再按 U。',2.5)
  }
 }
 use(p:Driver){
  if(this.phase==='prologue'){this.cut('invite','note');return}
  if(this.phase==='needle'){this.cut('choice','breach');return}
  if(this.phase==='finale'){this.cut('clear','chord');return}
  if(this.phase==='down'){this.reset(p);return}
  if(this.phase==='tune'){
   const correct=this.dial!.press()
   if(correct!==undefined)this.sounds.push(correct?'note':'mistake')
   return
  }
  if(this.goal&&!this.goalReached(p))this.say('靠近金色标记　·　'+this.goal.title,1.38)
 }
 key(p:Driver,key:string){
  if(key==='KeyR'){this.reset(p);return true}
  if(key==='KeyU'){this.guide(p);return true}
  if(this.card){
   if(/^(Digit|Numpad)[12]$/.test(key))this.choose(p,Number(key.slice(-1))-1)
   if(key==='ArrowLeft'||key==='ArrowRight')this.fork=key==='ArrowLeft'?0:1
   if(key==='Enter'||key==='KeyE')this.choose(p,max(0,this.fork))
   return true
  }
  if(this.phase==='groove'){
   const ch=arrows[key]||key.replace(/^Key/,'')
   if(stepKeys.includes(ch)){
    const cue=this.dance!.press(ch)
    if(cue)this.sounds.push(cue==='good'||cue==='perfect'?'step':'mistake')
   }
   return true
  }
  if(key==='KeyE'||key==='KeyF'&&this.phase==='exit'||(key==='Space'||key==='Enter')&&(this.movie||this.stopped||this.dial&&this.phase==='tune')){
   if(p.mode==='foot'||this.stopped||this.movie)this.use(p)
   return true
  }
  if(this.phase==='fight'){
   if(key==='KeyJ')this.fight!.press()
   if(key==='KeyK')this.fight!.parry()
   if(key==='KeyQ')this.fight!.next()
  }
  if(this.phase==='chase'&&(key==='KeyK'||key==='KeyJ'))this.chase!.decoy()
  if(key==='KeyX'&&!p.air&&p.mode==='foot'&&!this.locksCamera)p.crouch=!p.crouch
  return this.locksCamera||!['KeyP','KeyY','KeyV','KeyN','Space'].includes(key)
 }
 get focus(){return this.fork}
 update(w:World,p:import('./vehicles').Driver,k:Input,dt:number,clock:number){
  this.advance(p,k,dt,clock,(u,wet)=>p.update(w,u,wet,dt))
 }
 advance(p:Driver,k:Input,dt:number,clock:number,move:(u:Input,wet:number)=>void){
  this.clock=clock
  this.age+=dt
  this.until=max(0,this.until-dt)
  this.impact=max(0,this.impact-dt);this.light=max(0,this.light-dt)
  if(this.movie){
   const last=this.phase==='prologue'?16.49:this.phase==='needle'?9.22:8.44
   if(this.age>=last)this.use(p)
   return
  }
  if(this.card||this.stopped)return
  this.time+=dt
  if(this.phase==='groove'){
   const d=this.dance!
   if(d.update(dt)==='miss')this.sounds.push('mistake')
   if(d.done)this.launch(p)
   return
  }
  if(this.phase==='tune'){
   const a=this.dial!
   a.update(dt)
   if(a.done)this.launch(p)
   return
  }
  if(this.phase==='fight'){
   const a=this.fight!,prev=p.pose()
   move(k,.076);clampArea(p,prev)
   a.update(p,k,dt,!!k.fire)
   for(const cue of a.events)this.sounds.push(pulses[cue])
   if(a.failed)this.fall('阵列失守','fight')
   else if(a.done){
    this.cut('bridge','chord')
    this.say('沈雁　｜　驾驶台开了。母盘在那台金色唱机上。')
   }
   return
  }
  if(this.phase==='chase'){
   const c=this.chase!
   move(c.control(p,k,dt),.534)
   const ev=c.update(p,dt)
   if(ev)this.sounds.push(chaseSounds[ev])
   if(ev==='end'){
    this.cut('finale','chord')
    p.speed=p.vx=p.vz=p.vy=0
   }
   if(ev==='late'||ev==='wreck')this.fall(ev==='late'?'广播窗口已过':'载具损坏','chase')
   return
  }
  const q=this.goal
  if(!q)return
  if(this.waiting&&this.age>.247){
   this.waiting=false
   if(!k.gas&&!k.steer)this.guide(p)
  }
  if(this.pilot.active){
   const guide=this.pilot.input(p,k,dt)
   if(guide==='arrived'){
    this.pilot.cancel();this.sounds.push('mark')
    p.yaw=q.p.yaw;this.snapped=true
   }else if(guide==='lost')this.say('领航暂停　·　走出窄处再按 U',2.71)
   else{
    if(!this.pilot.active)this.assistedWalk=false
    k=guide
   }
  }
  const prev=p.pose()
  move(k,.16)
  if(this.phase==='service'&&p.z>=tripwires[0].p.z-.36&&abs(p.x-doorway.x)<2.1&&abs(p.y-doorway.y)<1.9){
   this.cut('wire')
  }
  if(this.phase==='wire')for(const beam of tripwires){
   if(abs(p.z-beam.p.z)>.326||abs(p.x-beam.p.x)>beam.half||abs(p.y-beam.p.y)>1.784)continue
   if(p.y+1.767-.436*p.duck>beam.p.y+beam.h&&p.y<beam.p.y+beam.h)this.trip()
  }
  if(p.z<872||p.drowned||p.z<884&&abs(p.x-landing.x)>6.94){
   p.move(prev)
   if(this.age>1.89&&this.until<=0)this.say('登船桥在南侧　·　按 U 带路',2.2)
  }
 }
}
