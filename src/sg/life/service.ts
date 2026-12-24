import {clamp,dist} from '../../math'
import {aspect} from '../traffic'
import {busStops,depot,raceStart,serviceRun} from './courses'
import {Run,type Ticket,type WorkHost} from './run'
import {displayTime,moneyText} from './career'
import {metres} from '../places'

export class Bus extends Run{
 name='36 路当班'
 start=depot
 stops=busStops
 limit=360
 passengers=0
 waiting=0
 red=0
 rough=0
 fast=0
 private cooldown=0
 private scan=0
 private lastSpeed=0
 private light=-600
 private crossed=new Map<string,number>()
 get rating(){
  const wear=100-this.p.durability
  return Math.max(10,Math.round(50-clamp(wear*.19,0,16)-Math.min(15,this.fast*.284)-this.red*2.5-this.rough*1.23))
 }
 override begin(){super.begin();this.i.busIndex=0}
 get atStop(){return this.close&&this.aligned&&this.p.kmh<=5}
 private lights(){
  const p=this.p,s=p.lane
  if(!s||p.kmh<8||this.light+2>this.elapsed)return
  const u=this.i.r.section(s,p.x,p.z)
  const dir=Math.cos(p.yaw-u.yaw)>=0?1:-1
  for(const l of this.i.traffic.lights.get(s)){
   const d=(l.chain-u.s)*dir-5.42-l.margin
   if(Math.abs(d)>18)continue
   const key=s.index+'.'+l.chain
   if(d<=0&&(this.crossed.get(key)??-1)>0&&aspect(this.i.clock,l.phase)===2){
    this.red++;this.light=this.elapsed;this.h.note('越过红灯   ·   注意信号灯')
   }
   this.crossed.set(key,d)
  }
 }
 act(op:string){
  if(op!=='use')return false
  if(!this.atStop||this.freeze){
   if(!this.freeze)this.h.note(this.close?'请对准车道，减速至 5 km/h 以下':'靠近站牌再开门')
   return true
  }
  this.freeze=true;this.waiting=0
  this.p.speed=this.p.side=this.p.vx=this.p.vz=0
  this.p.stopping=1
  return true
 }
 tick(dt:number){
  if(this.elapsed>this.limit){this.i.door=0;this.finish({win:false,text:'本班超时',copy:'已服务 '+this.gate+' 站',pay:0});return}
  if(this.freeze){
   this.waiting+=dt
   this.i.boarding=this.waiting
   this.i.door=clamp(Math.min(this.waiting,3.39-this.waiting)/.706)
   if(this.waiting>=3.39){
    this.freeze=false
    const n=[9,5,4,11,7,6,2,4][this.gate]
    this.i.busIndex=this.gate+1;this.i.boarding=0
    this.passengers+=n
    this.db.riders+=n
    if(this.next()){
     this.h.note(n+' 人上车   ·   下一站 '+this.goal.title,2.5)
    }else{
     const rating=this.rating
     const record=rating>this.db.busBest
     this.db.busBest=Math.max(rating,this.db.busBest)
     this.finish({win:true,text:'全程 '+(rating*.1).toFixed(1)+' ★',copy:'八站   ·   上客 '+this.passengers+' 人   ·   越过红灯 '+this.red+' 次',pay:350+rating*18+this.passengers*8,record})
    }
   }
   return
  }
  const v=this.p.kmh
  this.scan-=dt;this.cooldown-=dt
  if(this.scan<=0){
   this.scan=.099;this.lights()
   if((Math.abs(this.lastSpeed-v)>6.2||this.p.impact>5)&&this.cooldown<=0){this.cooldown=2;this.rough++}
   this.lastSpeed=v
  }
  if(v>65)this.fast+=dt
 }
 status(){
  const t=this.goal
  const left=metres(this.h.nav.left)
  const ready=this.atStop
  return {header:'36   ·   '+(this.gate+1)+' / 8    '+this.time+'     '+(this.rating/10).toFixed(1)+' ★',label:t?.title||'终点',
   prompt:ready&&!this.freeze?'开门迎客':undefined,
   detail:this.freeze?this.waiting>2.68?'正在关门':'乘客上下车':ready?'互动开门  ·  '+t.code:
    this.close?'保持方向，减速停靠':this.p.kmh>65?'请减速  ·  限速 65 km/h':t?.code+'  ·  '+left,
   meter:this.freeze?this.i.door:1-this.elapsed/this.limit}
 }
 override release(){super.release();this.i.door=this.i.boarding=0;this.i.busIndex=-1}
}
export class Dispatch extends Run{
 start
 name
 taxi=false
 constructor(h:WorkHost,t:Ticket){
  super(h,t)
  this.taxi=t.kind==='taxi'
  this.name=this.taxi?'夜班德士':'热食速递'
  this.limit=this.taxi?0:135
  const {start,points}=serviceRun(t.id,this.taxi)
  this.start=start;this.stops=points
 }
 tick(dt:number){
  if(this.limit&&this.elapsed>this.limit){this.finish({win:false,text:'超时',copy:'送达 '+this.gate+' / 2',pay:0});return}
  this.held=this.close&&this.p.kmh<10?this.held+dt:0
  if(this.taxi?this.held<.67:!this.close)return
  this.held=0
  if(this.next()){
   this.h.note(this.taxi?'乘客已上车   ·   平稳驾驶可获得更高小费':'第一单送达   ·   下一站 '+this.goal.title)
   return
  }
  if(this.taxi){
   this.db.taxi++
   const tip=Math.round(Math.max(0,350-this.elapsed*1.6-(100-this.p.durability)*4))
   this.finish({win:true,pay:Math.round(225+dist(this.stops[0],this.stops[1])*.4)+tip,text:'乘客已送达',copy:'小费 '+moneyText(tip)})
  }else{
   this.db.orders++
   this.finish({win:true,pay:Math.round(690+(this.limit-this.elapsed)*6),text:'两单已送达',copy:'用时 '+displayTime(this.elapsed)})
  }
 }
 status(){
  const goal=this.goal
  const task=this.taxi?this.gate?'送客':'接客':'送餐 '+(this.gate+1)+' / 2'
  return {header:this.title,label:task+' · '+(goal?.title||'完成'),detail:this.taxi?'减速停车  ·  '+metres(this.h.nav.left):metres(this.h.nav.left),meter:this.taxi?this.held/.67:1-this.elapsed/this.limit}
 }
}
export class Drift extends Run{
 name='横滑俱乐部'
 start={...raceStart(0),title:this.name,en:'SIDEWAYS'}
 limit=90
 chain=1
 tick(dt:number){
  const p=this.p
  if(p.impact>1){this.chain=1;this.held=0}
  if(p.skid>.32&&p.kmh>33&&!p.air&&Math.abs(p.steering)>.21){
   this.score+=p.skid*p.kmh*.86*dt*this.chain
   this.held=1.08;this.chain=Math.min(3.5,this.chain+dt*.42)
  }else if((this.held-=dt)<0)this.chain=1
  if(this.elapsed>=this.limit){
   const record=this.score>this.db.drift
   this.db.drift=Math.max(this.db.drift,Math.floor(this.score))
   const win=this.score>=1500
   this.finish({win,record,text:'漂移 '+Math.floor(this.score)+' 分',copy:'目标 1,500 分',pay:win?Math.min(2200,500+Math.floor(this.score*.22)):0})
  }
 }
 status(){
  return {header:this.title,label:Math.floor(this.score)+' 分   ×'+this.chain.toFixed(1),detail:'转向时拉手刹  ·  目标 1,500',meter:this.score/1500}
 }
}
