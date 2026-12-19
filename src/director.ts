import * as T from 'three'
import {abs,at,clamp,clock,cos,dist,lerp,max,min,mod,offset,Pose,round,sin,TAU,wrap} from './math'
import {Game} from './game'
import {City} from './scene'
import {Driver,neutral} from './vehicles'
import {el,html,show} from './hud'
import {button,Panels,roundBtn} from './panels'
import {icon} from './icons'
import {spawn,water} from './world'
import {heading} from './math'
import {views,viewNear,inFrame} from './postcards'

type Moment=Pose&{vx:number;vz:number;vy:number;roll:number;pitch:number;speed:number;steering:number;air:boolean;boost:number;durability:number;wheel:number;wheelie:number;trick:number;frontWheel:number;skid:number;onRamp:boolean;safe:Pose}
export class Rewind{
 private log:Moment[]=[]
 private sampleAt=0;private accum=0
 active=false
 clear(){this.log.length=0;this.active=false;this.accum=0;this.sampleAt=0}
 apply(g:Game,down:boolean,dt:number){
  const p=g.p
  if(p.mode!=='car'||g.inRun){if(this.log.length||this.active)this.clear();return false}
  if(down&&this.log.length){
   this.active=true;this.accum+=dt*54
   let frame:Moment|undefined
   while(this.accum>=1&&this.log.length){this.accum--;frame=this.log.pop()}
   if(frame){
    Object.assign(p,frame);p.boosting=false;p.impact=0;p.invuln=.72;g.damage=0;g.boost=0
    g.navigate()
   }
   return true
  }
  this.active=false;this.accum=0
  if(!down&&g.t>=this.sampleAt){
   this.sampleAt=g.t+1/30
   const {vx,vz,vy,speed,steering,roll,pitch,air,boost,durability,wheel,wheelie,trick,frontWheel,skid,onRamp,safe}=p
   this.log.push({...p.pose(),vx,vz,vy,speed,steering,roll,pitch,air,boost,durability,wheel,wheelie,trick,frontWheel,skid,onRamp,safe})
   if(this.log.length>171)this.log.shift()
  }
  return false
 }
 get seconds(){return this.log.length/30}
}
export const filters=['原色','暖胶片','蓝调','黑白','霓虹']
export class Director{
 angle=0;pitch=.15;distance=8;lookY=.84;fov=55;filter=0;hour=18.42;weather=0;hidden=false
 viewId=-1;framed=false
 private savedUntil=0
 private forward=new T.Vector3()
 private rot=0
 private prev=-1
 private car?:Driver
 private aim=new T.Vector3()
 constructor(public city:City,public panels:Panels){}
 open(g:Game){
  const cam=this.city.cam
  this.angle=cam.yaw;this.pitch=.18;this.hour=g.hour;this.weather=0;this.filter=0;this.hidden=false
  this.distance=g.p.mode==='foot'?4:g.p.mode==='heli'?17:8.3;this.lookY=g.p.mode==='foot'?1.07:.85;this.fov=52
  this.viewId=viewNear(g.p);this.savedUntil=0
  if(this.viewId>=0&&(g.p.y<25||g.p.deck))this.focus(g)
  this.info()
 }
 focus(g:Game){
  const v=views[this.viewId]
  if(!v)return
  this.distance=g.p.mode==='foot'?6.7:9.7
  const p=g.p,b=v.subject,elevation=Math.atan2(b.y-p.y-2.42,dist(p,b)+this.distance)
  this.angle=heading(p,b);this.pitch=clamp(-elevation,-.58,.7)
  this.lookY=2.42-sin(this.pitch)*this.distance;this.fov=v.zoom??54
 }
 info(){
  const b=el('photo')
  b.innerHTML='<div class="photoInfo">'+icon('camera')+' 拖动环视　滚轮变焦　Q / E 升降　H 隐藏界面</div>'+
   (this.viewId>=0?'<div class="stampPanel">'+button('focusView',views[this.viewId].name+'　对准 T','pin','simple')+button('stamp','<span id="stampState"></span>','camera','primary')+'</div>':'')+
   '<div class="photoBar">'+roundBtn('photoBack','back','返回游戏')+button('filter',filters[this.filter],'settings','simple')+
   '<span id="photoTime">'+clock(this.hour)+'</span><input type="range" min="0" max="1439" value="'+Math.floor(this.hour*60)+'" data-setting="photoHour" aria-label="拍摄时间">'+
   button('sky',['当前天气','晴朗','雨后','暴雨'][this.weather],this.weather>1?'rain':'sun','simple')+
   roundBtn('near','plus','拉近镜头')+roundBtn('far','minus','拉远镜头')+button('snap','保存照片','camera','primary')+'</div>'
 }
 zoom(delta:number){this.distance=clamp(this.distance*Math.exp(delta*.0012),1.4,164)}
 drag(dx:number,dy:number){
  this.angle+=dx*.005;this.pitch=clamp(this.pitch+dy*.004,-.58,1.44)
 }
 private orient(p:Pose,d:number,angle:number,pitch:number,h:number,fov:number){
  const cam=this.city.display.camera,q=offset(p,angle,-d*cos(pitch))
  let y=max(water(q.x,q.z)?-1.16:this.city.world.ground(q)+.24,p.y+h+d*sin(pitch))
  cam.position.set(q.x,y,q.z);cam.lookAt(p.x,p.y+h,p.z);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 draw(g:Game,dt:number){
  this.orient(g.p,this.distance,this.angle,this.pitch,this.lookY,this.fov)
  const s=g.state;s.hour=this.hour;s.filter=this.filter;s.damage=0;s.boost=0
  if(this.weather){s.wet=[g.wet,.06,.91,1][this.weather];s.rain=this.weather===3?.93:0}
  this.city.draw(g.p,g.traffic,g.parked,s,dt,false,true,g)
  if(this.viewId>=0){
   const camera=this.city.display.camera
   this.framed=inFrame(g.w,this.viewId,camera.position,camera.getWorldDirection(this.forward),camera.fov,camera.aspect)
   const text=el('stampState')
   if(performance.now()>this.savedUntil)html('stampState',!this.framed?'调整镜头，目标未入镜':g.profile.pictures[this.viewId]?'重拍　空格':'收录明信片　空格')
   if(text)text.parentElement!.toggleAttribute('disabled',!this.framed)
  }
 }
 garage(g:Game,dt:number){
  const ui=this.panels,c=this.city
  if(!this.car)this.car=new Driver({x:64,y:.016,z:459.4,yaw:Math.PI*.5})
  const p=this.car
  p.model=ui.car;p.color=ui.paint
  const camera=c.display.camera,wide=innerWidth>innerHeight
  camera.setViewOffset(innerWidth,innerHeight,wide?innerWidth*.183:0,wide?0:innerHeight*.22,innerWidth,innerHeight)
  this.orient(p,p.bike?(wide?3.65:5.87):(wide?6.7:9.8),p.yaw+ui.yaw,.154,p.bike?.68:.79,wide?43:52)
  const s=g.state;s.hour=18.54;s.wet=.84;s.rain=0;s.time+=this.rot;s.damage=s.alert=s.boost=s.braking=0
  this.rot+=dt
  c.draw(p,g.traffic,[],s,dt,false,true)
 }
 leave(){this.city.display.camera.clearViewOffset()}
 capture(g:Game,download=true){
  this.draw(g,0)
  const c=this.city.display.canvas
  if(this.viewId>=0&&this.framed){
   const photo=document.createElement('canvas')
   photo.width=384;photo.height=216
   const ratio=min(c.width/photo.width,c.height/photo.height),w=photo.width*ratio,h=photo.height*ratio
   photo.getContext('2d')!.drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,photo.width,photo.height)
   const pay=g.stampPicture(this.viewId,photo.toDataURL('image/jpeg',.85))
   this.savedUntil=performance.now()+1800
   html('stampState','已收录'+(pay?'　+ S$ '+pay:''))
  }else if(!download)return
  if(download){
   const a=document.createElement('a');a.download='Equator-Run-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.png'
   a.href=c.toDataURL('image/png');a.click()
  }
  el('photo').animate([{opacity:.15},{opacity:1}],{duration:280})
 }
}
