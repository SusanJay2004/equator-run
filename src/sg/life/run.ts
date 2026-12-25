import type {Input} from '../../motion'
import type {Profile} from '../../save'
import type {TrafficPose} from '../traffic'
import {Guidance,type Marker} from '../guidance'
import type {Island} from '../island'
import type {Moment} from '../client/hud'
import {type Stop} from './courses'
import {type Echo} from './echo'
import {displayTime} from './career'
import {dist,wrap} from '../../math'

export type Activity='race'|'taxi'|'courier'|'drift'|'bus'|'heat'|'sea'|'rescue'|'bike'|'cab'|'yard'
export interface Ticket{kind:Activity;id:number;challenge?:Echo}
export type Report={win:boolean;text:string;copy:string;pay:number;code?:string;record?:boolean}
export type WorkHost={
 i:Island
 nav:Guidance
 db:Profile
 note:(s:string,t?:number)=>void
}
export abstract class Run{
 elapsed=0
 gate=0
 score=0
 held=0
 limit=0
 cars:TrafficPose[]=[]
 markers:Marker[]=[]
 report?:Report
 wait=0
 loan=false
 freeze=false
 abstract start:Stop
 abstract name:string
 stops:Stop[]=[]
 constructor(readonly h:WorkHost,readonly ticket:Ticket){}
 get i(){return this.h.i}
 get db(){return this.h.db}
 get p(){return this.i.p}
 get ready(){return this.wait<=0&&!this.report}
 get locked(){return this.freeze||!this.ready}
 get time(){return this.wait>0?String(Math.ceil(this.wait)):displayTime(this.limit?Math.max(0,this.limit-this.elapsed):this.elapsed)}
 get goal(){return this.stops[this.gate]}
 get close(){
  const g=this.goal
  return !!g&&dist(this.p,g)<=g.radius&&(g.y===undefined||Math.abs(g.y-this.p.y)<3.7)
 }
 get aligned(){return this.goal.yaw===undefined||Math.abs(wrap(this.p.yaw-this.goal.yaw))<.525}
 get title(){return this.name+'    '+this.time}
 begin(){
  this.h.nav.set(this.goal)
  this.loan=this.start.model!==undefined
 }
 step(dt:number,k:Input){
  if(this.report)return
  if(this.wait>0){this.wait=Math.max(0,this.wait-dt);return}
  this.elapsed+=dt;this.tick(dt,k)
 }
 finish(r:Report){
  if(this.report)return
  this.report=r
  this.db.money+=r.pay
  this.h.nav.set()
 }
 next(){
  if(++this.gate>=this.stops.length)return false
  this.h.nav.set(this.goal)
  return true
 }
 act(command:string){return false}
 control(k:Input){return k}
 release(){this.h.nav.set()}
 abstract tick(dt:number,k:Input):void
 abstract status():Moment
}
