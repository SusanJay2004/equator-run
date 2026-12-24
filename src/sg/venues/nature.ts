import {Fieldwork,gate} from '../../fieldwork'
import {WildBoard} from '../../wildBoard'
import type {Input} from '../../motion'
import {heading} from '../../math'
import {refuges} from '../refuges'
import type {Session} from '../client/main'
import {toast} from '../client/dom'
import type {Interior} from './stage'
import {byId,landing} from '../places'

export class NatureVisit implements Interior{
 readonly wild:Fieldwork
 readonly profile
 private finder=new WildBoard()
 get yaw(){return this.a.point.yaw}
 get id(){return 'wild='+(this.wild.site.id+1)}
 constructor(readonly a:Session,id:number){
  this.profile=a.db
  this.wild=new Fieldwork(id,a.db.fieldbook,refuges)
  a.r.v.habitats.lens=this.wild
  this.light()
 }
 private light(){
  const {sky,p}=this.a.i
  sky.weather='after'
  sky.setTime('hold',this.wild.site.hour)
  sky.step(p,0)
  this.a.r.d.invalidate()
 }
 fieldSite(index:number,action=-1){
  const a=this.a,t=byId('wild='+(index+1))
  if(!t||!a.i.visit(landing(t)))return
  a.i.populate()
  a.r.restartRate()
  this.wild.choose(index,action)
  this.light()
  a.save()
 }
 photograph(src:string){
  const shot=this.wild.expose(src)
  if(shot?.verdict.improved){this.profile.money+=shot.verdict.pay;this.a.save()}
  return shot
 }
 key(code:string){
  if(this.finder.key(code,this,this)==='walk')this.a.rooms.exit()
 }
 command(cmd:string){
  if(cmd.startsWith('lens-')&&this.finder.press(cmd.slice(5),this,this)==='walk')this.a.rooms.exit()
 }
 tick(k:Input,dt:number){
  const c=this.a.controls
  this.wild.update(dt,c.has('KeyD')-c.has('KeyA')+c.axis(0),k.gas,c.has('KeyE')-c.has('KeyQ'),k.boost)
 }
 drag(x:number,y:number){this.finder.drag(this.wild,x,y)}
 zoom(d:number){this.wild.zoomBy(-Math.sign(d)*.106)}
 draw(dt:number){
  this.a.r.reflow()
  const sky=this.a.i.sky
  if(sky.mode!=='hold'||Math.abs(sky.hour-this.wild.site.hour)>1e-7||sky.weather!=='after')this.light()
  this.finder.draw(this,this,dt,this.a.touch)
 }
 viewWild(dt:number,print:boolean){
  const {d,v}=this.a.r,l=this.wild.lens(),q=l.eye,b=l.target
  const h=print?1:gate(d.camera.aspect).height
  const yaw=heading(q,b),pitch=Math.atan2(b.y-q.y,Math.hypot(b.x-q.x,b.z-q.z))
  const fov=2*Math.atan(Math.tan(l.angle*.5)/h)*180/Math.PI
  d.stock=this.wild.filter;d.focus.aperture=l.aperture;d.focus.focal=l.focal
  v.render(dt,{steady:true,hide:true,pose:{...q,yaw,pitch,roll:0,fov}})
 }
 printWild(){
  const out=document.createElement('canvas'),d=this.a.r.d,q=d.quality,s=d.scale
  out.width=1800;out.height=1200
  try{
   d.resize(q<2?2:q,1,out.width,out.height,true)
   this.viewWild(0,true)
   out.getContext('2d')!.drawImage(d.canvas,0,0)
  }catch(e){
   toast('冲印失败，请重试');throw e
  }finally{
   d.resize(q,s);d.invalidate()
   this.viewWild(0,false)
   this.a.r.restartRate()
  }
  return out
 }
 close(){
  const {r}=this.a
  r.v.habitats.lens=undefined
  this.finder.hide()
  r.d.focus.focal=r.d.focus.aperture=r.d.stock=0
  r.apply(false,true)
 }
}
