import {factory} from '../../finish'
import {bay,pits} from '../servicePads'
import type {Marker} from '../guidance'
import {clamp,dist2} from '../../math'
import {challenges,tapeLines} from '../../content'
import type {Profile} from '../../save'
import {courts} from '../../hoops'
import type {Island} from '../island'
import type {Guidance} from '../guidance'
import type {Moment} from '../moment'
import {calendar} from './courses'
import {reels,cameras,type Pickup} from './radioSites'

export const awards=(a:Profile)=>{
 const people=a.cabs.every((v,j)=>j%2===1||v>0||a.cabs[j+1]>0)
 return [
  a.distance>=1000,a.top>=200,a.jump>24,a.passes>=5,a.escapes>0,a.found.length===reels.length,
  a.ending>=0,a.records.every((v,j)=>v>0&&v<=calendar[j].par),a.taxi>=3,a.unlocked.length>=4,
  a.traps.every(n=>n>0),a.distance>=50000,a.quiet>0,courts.every((c,j)=>a.baskets[j]>=c.goal),
  a.seaWins>0,a.rescues>=2,a.concertBest>=9000,a.busBest>=45,
  a.glides.some(n=>n>0),a.glides.every(n=>n>=7000),a.sparWins>0,a.parries>=5,
  a.bikeBest>0,a.airTricks>=3,a.relayRuns>0,a.relayClean>0,people,a.cabs.every(Boolean)
 ]
}
export class DriveLog{
 nearby:Marker[]=[]
 tape?:Pickup
 chain=1
 drift=0
 linger=0
 repair=0
 garage=''
 private next=0
 private scan=0
 private seen=-1
 private cooldown=0
 private passed=new Set<number>()
 private line=''
 private until=0
 private caption=''
 private captionTime=0
 private queue:string[]=[]
 constructor(readonly i:Island,readonly db:Profile,readonly nav:Guidance,private save:()=>void){}
 pins(){return [...reels.filter(p=>!this.db.found.includes(p.key)),...cameras,...pits]}
 reset(){
  this.queue.length=this.nearby.length=0
  this.tape=undefined;this.seen=-1
  this.line=this.caption=''
  this.cooldown=this.captionTime=this.until=this.drift=this.linger=this.next=this.scan=0
  this.repair=0;this.garage=''
  this.chain=1;this.passed.clear()
 }
 private earn(n:number,s:string){
  this.db.money+=n
  this.queue.push(s+(n?'    +$'+n:''))
 }
 check(){
  let changed=false
  awards(this.db).forEach((earned,id)=>{
   if(!earned||this.db.awards.includes(id))return
   this.db.awards.push(id);changed=true
   this.earn(200,'成就 · '+challenges[id][0])
  })
  return changed
 }
 private wheel(dt:number){
  const {i,db}=this,p=i.p
  const speed=p.kmh
  db.top=Math.max(db.top,speed)
  if(p.landed>6){
   db.jump=Math.max(db.jump,p.landed)
   this.earn(Math.min(320,Math.round(p.landed*3)),'飞跃 '+Math.round(p.landed)+' m')
  }
  if(p.skid>.32&&speed>33&&!p.air&&Math.abs(p.steering)>.21){
   this.drift+=p.skid*speed*.86*dt*this.chain
   this.linger=1.08;this.chain=Math.min(3.5,this.chain+dt*.42)
  }else if(this.drift>0&&(this.linger-=dt)<=0){
   if(this.drift>125)this.earn(Math.min(285,Math.round(this.drift*.14)),'漂移 '+Math.round(this.drift)+' 分')
   this.drift=0;this.chain=1
  }
  if(speed>80&&p.invuln<=0){
   for(const c of i.traffic.cars){
    const d=dist2(p,c)
    if(d>540){this.passed.delete(c.id);continue}
    if(d<13.1&&d>5.5&&Math.abs(p.y-c.y)<1.8&&!this.passed.has(c.id)){
     this.passed.add(c.id)
     db.passes++;p.boost=Math.min(100,p.boost+13)
     if(!this.queue.length)this.earn(0,'擦肩而过   ·   氮气 +13%')
    }
   }
  }
  if(this.cooldown<=0&&speed>12){
   for(const c of cameras){
    const x=p.x-c.x,z=p.z-c.z
    if(x*x+z*z>247||Math.abs(p.y-c.y)>2.62)continue
    if(Math.abs(Math.sin(c.yaw)*x-Math.cos(c.yaw)*z)>5.6||Math.abs(Math.cos(c.yaw)*x+Math.sin(c.yaw)*z)>c.span*.5+1.17)continue
    this.cooldown=3
    const best=db.traps[c.key]
    if(speed>best){
     db.traps[c.key]=speed
     this.earn(best?65:180,'测速纪录 · '+speed+' km/h')
     this.save()
    }else this.earn(0,'测速 '+speed+'   ·   个人最佳 '+best+' km/h')
   }
  }
 }
 step(dt:number,travel:number,locked=false,free=true){
  const {db,i}=this,p=i.p
  db.time+=dt
  db.distance+=Math.max(0,travel)
  this.cooldown-=dt;this.until-=dt;this.captionTime-=dt
  if(!locked&&p.mode==='car')this.wheel(dt)
  else{this.drift=0;this.chain=1}
  const pad=!locked&&free&&p.mode==='car'&&!p.air?bay(p):undefined
  this.garage=pad?.title??''
  if(pad&&this.nav.goal?.id===pad.id)this.nav.set()
  if(pad&&p.kmh<6&&(p.durability<100||p.boost<99||i.currentDamage?.glass||this.repair>0)){
   this.repair+=dt/1.5
   if(this.repair>=1){
    this.repair=0;p.durability=p.boost=100;p.dents=factory();i.currentDamage=undefined
    this.earn(0,'检修完成   ·   车损已修复，氮气已补足')
    this.save()
   }
  }else this.repair=0
  if((this.scan-=dt)<=0||this.seen!==i.revision){
   this.scan=.16;this.seen=i.revision;this.tape=undefined;this.nearby.length=0
   for(const t of reels)if(dist2(t,p)<160**2&&!db.found.includes(t.key)){
    this.nearby.push(t)
    if(!this.tape||dist2(t,p)<dist2(this.tape,p))this.tape=t
   }
   for(const t of cameras)if(dist2(t,p)<190**2)this.nearby.push(t)
   for(const t of pits)if(dist2(t,p)<190**2)this.nearby.push(t)
  }
  const t=this.tape
  if(t&&!locked&&dist2(t,p)<49&&Math.abs(p.y-t.y)<4.47&&(t.mode==='boat'?p.mode==='boat':p.mode==='foot'||p.mode==='car')){
   this.earn(250,'磁带 '+(db.found.length+1)+' / '+reels.length+' · '+t.title)
   db.found.push(t.key);this.line=t.title+'   '+tapeLines[t.key];this.until=6.526
   if(this.nav.goal?.id===t.id)this.nav.set()
   this.tape=undefined;this.scan=0
   this.check();this.save()
  }
  if((this.next-=dt)<=0){
   this.next=.53
   if(this.check())this.save()
  }
  if(this.captionTime<=0&&this.queue.length){
   this.caption=this.queue.shift()!;this.captionTime=this.queue.length>1?1.57:2.924
  }
 }
 apply(m:Moment):Moment{
  if(this.nearby.length)m.markers=[...(m.markers||[]),...this.nearby]
  if(this.until>0&&!m.body)m.body=this.line
  if(!m.label&&this.garage){
   m.header=this.garage;m.label=this.repair?'检修中   '+Math.round(this.repair*100)+'%':this.i.p.kmh>=6?'请停车':'车况良好'
   m.detail='可打开车库进行改装'
   if(this.repair)m.meter=this.repair
  }
  if(!m.label&&this.drift>20){
   m.header='漂移  × '+this.chain.toFixed(2)
   m.label=Math.floor(this.drift)+' 分';m.meter=clamp(this.linger/1.08)
  }
  if(this.captionTime>0)m.award=this.caption
  return m
 }
}
