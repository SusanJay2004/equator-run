import {Flat,type HomeHost} from '../../flat'
import {HomeUI} from '../../homeUI'
import {HomeView} from '../../homeView'
import {building105,high,fromRoof} from '../../apartment'
import {Motor,type Input} from '../../motion'
import {roof105} from './terrace'
import {Stage,type Interior} from './stage'
import type {Session} from '../client/main'

export class StudioVisit implements Interior,HomeHost{
 readonly id='home'
 readonly p=new Motor(fromRoof)
 readonly stage:Stage
 readonly view:HomeView
 readonly home:Flat
 sleeve=-1
 playAt=-30
 get t(){return this.a.i.clock}
 get profile(){return this.a.db}
 get prefs(){return this.a.rooms.prefs}
 get hour(){return this.a.i.sky.hour}
 set hour(h:number){
  this.a.g.clock='hold'
  this.a.g.hour=h
  this.a.changed(true)
  this.a.r.d.invalidate()
 }
 get nourished(){return this.a.rooms.nourished}
 set nourished(n:number){this.a.rooms.nourished=n}
 sound(name:Parameters<HomeHost['sound']>[0]){this.a.rooms.sound(name)}
 save(){this.a.save()}
 get yaw(){return this.home.roomYaw}
 constructor(private a:Session,private ui:HomeUI){
  this.p.mode='foot'
  const {x,y,z}=roof105
  this.stage=new Stage(a,x,y,z,{x:building105.x,y:high,z:building105.z})
  this.view=new HomeView(this.stage)
  this.view.mat.defines.HARDWARE_PCF=1
  this.view.mat.uniforms.uNest.value.set(x,y,z)
  this.home=new Flat(this)
 }
 tick(k:Input,dt:number){
  const h=this.home,c=this.a.controls
  if(h.walking||h.seated)h.roomYaw+=(c.has('KeyT')-c.has('KeyQ'))*dt*1.81
  h.tick(k,dt)
 }
 draw(dt:number){
  const {stage:s,view:v,home:h,a}=this
  s.reflow()
  a.r.v.cast.previewKit=h.displayKit
  v.camera(h,dt)
  v.update(this,dt)
  s.draw(dt,actor=>{
   if(!h.showBody)return
   const body=actor.group,bench=h.page==='bench',sofa=h.page==='couch'
   body.visible=true
   const wardrobe=h.page==='wardrobe'
   const x=bench?14.44:sofa?-5.514:wardrobe?-7.699:h.area.x
   const z=bench?11.334:sofa?5.57:wardrobe?-.185:h.area.z
   const angle=sofa?-Math.PI/2:bench?Math.PI:this.p.yaw
   body.position.set(roof105.x+x,roof105.y+(h.seated?.715-.346*actor.scale:0),roof105.z+z)
   body.rotation.set(0,-angle,0,'YXZ')
   actor.pose({clock:a.i.clock,speed:h.moving,phase:this.p.step,seated:+h.seated,rest:+h.seated,portrait:wardrobe?.843:0,look:h.seated?.27*Math.sin(h.elapsed*.54):0})
  })
  this.ui.present(this,s.lens,a.touch)
 }
 close(){
  this.a.r.v.cast.previewKit=undefined
  this.ui.hide()
  const u=this.view.mat.uniforms
  u.uHomeMap.value.dispose();u.uPost.value.dispose()
  this.stage.dispose()
 }
 key(code:string){if(this.ui.key(code,this)==='leave')this.a.rooms.exit()}
 command(id:string){
  if(id.startsWith('house-')&&this.ui.control(id.slice(6),this)==='leave')this.a.rooms.exit()
 }
 drag(dx:number,dy:number){this.ui.drag(this.home,dx,dy)}
 zoom(d:number){if(this.home.page==='scope')this.home.act(d<0?'plus':'minus')}
}
