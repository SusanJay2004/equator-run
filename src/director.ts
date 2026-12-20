import * as T from 'three'
import {abs,at,clamp,clock,cos,dist,lerp,max,min,mod,offset,Pose,round,sin,TAU,wrap} from './math'
import {Game} from './game'
import {City} from './scene'
import {cars,paint,Driver,neutral} from './vehicles'
import {el,html,show} from './hud'
import {button,Panels,roundBtn} from './panels'
import {icon} from './icons'
import {spawn,water} from './world'
import {heading} from './math'
import {gazers} from './paths'
import {starLand} from './star'
import {decodeFinish,finishes,alloys,pinstripe,liveries} from './finish'
import {locations,Workshop} from './workshop'
import {views,viewNear,inFrame} from './postcards'

export const filters=['原色','暖胶片','蓝调','黑白','霓虹']
export class Director{
 angle=0;pitch=.15;distance=8;lookY=.84;fov=55;filter=0;hour=18.42;weather=0;hidden=false
 viewId=-1;framed=false;scope=-1
 aperture=0
 private savedUntil=0
 private forward=new T.Vector3()
 private rot=0
 private prev=-1
 private car?:Driver
 private studio?:Workshop
 private savedFar=0
 private aim=new T.Vector3()
 constructor(public city:City,public panels:Panels){}
 open(g:Game,scope=-1){
  this.scope=gazers[scope]?scope:-1
  const cam=this.city.cam
  this.angle=cam.yaw;this.pitch=.18;this.hour=g.hour;this.weather=0;this.filter=0;this.hidden=false
  this.distance=g.p.mode==='foot'?4:g.p.mode==='heli'?17:8.3;this.lookY=g.p.mode==='foot'?1.07:.85;this.fov=52
  this.viewId=g.home?-1:viewNear(g.p);this.savedUntil=0;this.aperture=0
  if(g.home){this.angle=g.home.roomYaw;this.distance=2.331;this.fov=68;this.lookY=1.208}
  if(this.viewId>=0&&(g.p.y<25||g.p.deck))this.focus(g)
  if(this.scope>=0){
   this.viewId=-1;this.fov=25;this.angle=gazers[this.scope].yaw
   this.pitch=[-.048,.025,.052,-.028,-.051][this.scope];this.lookY=1.796
  }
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
  if(this.scope>=0){
   const title=this.scope<3?'RAIN BELL   /   雨铃山':'EAST POINT   /   东岬'
   b.innerHTML='<div class="ssLens"><div class="ssGauge"><small>'+title+'　 •　0'+(this.scope+1)+'</small><b id="ssBearing"></b><i></i></div><mark></mark></div>'+
    '<div class="photoBar">'+roundBtn('photoBack','back','离开望远镜')+
    '<b>拖动环视</b>'+roundBtn('near','plus','放大')+roundBtn('far','minus','缩小')+
    '<span id="photoTime">'+clock(this.hour)+'</span><input type="range" min="0" max="1439" value="'+Math.floor(this.hour*60)+'" data-setting="photoHour" aria-label="拍摄时间">'+
    button('sky',['当前天气','晴朗','雨后','暴雨'][this.weather],this.weather>1?'rain':'sun','simple')+
    button('snap','保存照片','camera','primary')+'</div>'
   return
  }
  b.innerHTML='<div class="photoInfo">'+icon('camera')+' 拖动环视　滚轮变焦　Q / E 升降　H 隐藏界面</div>'+
   (this.viewId>=0?'<div class="stampPanel">'+button('focusView',views[this.viewId].name+'　对准 T','pin','simple')+button('stamp','<span id="stampState"></span>','camera','primary')+'</div>':'')+
   '<div class="photoBar">'+roundBtn('photoBack','back','返回游戏')+button('filter',filters[this.filter],'settings','simple')+
   '<span id="photoTime">'+clock(this.hour)+'</span><input type="range" min="0" max="1439" value="'+Math.floor(this.hour*60)+'" data-setting="photoHour" aria-label="拍摄时间">'+
   button('sky',['当前天气','晴朗','雨后','暴雨'][this.weather],this.weather>1?'rain':'sun','simple')+
   button('iris',['全景深','ƒ / 5.6','ƒ / 2.8','ƒ / 1.4'][this.aperture]+'　F','camera','simple')+
   roundBtn('near','plus','拉近镜头')+roundBtn('far','minus','拉远镜头')+button('snap','保存照片','camera','primary')+'</div>'
 }
 zoom(delta:number){
  if(this.scope>=0)this.fov=clamp(this.fov*Math.exp(delta*.00154),5,49)
  else this.distance=clamp(this.distance*Math.exp(delta*.0012),1.4,164)
 }
 drag(dx:number,dy:number){
  const rate=this.scope>=0?this.fov/61:1
  this.angle+=dx*.005*rate;this.pitch=clamp(this.pitch+dy*.004*rate,-.58,1.44)
 }
 private orient(p:Pose,d:number,angle:number,pitch:number,h:number,fov:number){
  const cam=this.city.display.camera,q=offset(p,angle,-d*cos(pitch))
  let y=max(water(q.x,q.z)?-1.16:this.city.world.ground(q)+.24,p.y+h+d*sin(pitch))
  cam.position.set(q.x,y,q.z);cam.lookAt(p.x,p.y+h,p.z);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 draw(g:Game,dt:number){
  if(this.scope>=0){
   const q=gazers[this.scope],cam=this.city.display.camera
   // Put the eye beyond the two real barrels. Limit the pivot to avoid
   // pointing into the mounting column or the visitor at its eyepiece.
   const a=q.yaw+clamp(wrap(this.angle-q.yaw),-1.33,1.33)
   this.angle=a;this.pitch=clamp(this.pitch,-.724,.53)
   const h=starLand(q.x,q.z)+1.827
   const center=offset(q,q.yaw,.364),target=offset(center,a,10)
   cam.position.set(center.x,h,center.z)
   cam.lookAt(target.x,h-Math.tan(this.pitch)*10,target.z);cam.fov=this.fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   const bearing=mod(round(a*360/TAU),360)
   const cardinal=['N','NE','E','SE','S','SW','W','NW'][round(bearing/45)%8]
   html('ssBearing',cardinal+'　'+String(bearing).padStart(3,'0')+'°　 ·　'+(Math.tan(.504)/Math.tan(this.fov*Math.PI/360)).toFixed(1)+' ×')
  }else this.orient(g.p,this.distance,this.angle,this.pitch,this.lookY,this.fov)
  const s=g.state;s.hour=this.hour;s.filter=this.filter;s.damage=0;s.boost=0
  if(this.aperture&&this.scope<0){
   const pos=this.city.display.camera.position
   s.focal=Math.hypot(dist(pos,g.p),pos.y-g.p.y-this.lookY)
   s.aperture=[0,.321,.675,1.159][this.aperture]
  }
  if(this.weather){s.wet=[g.wet,.06,.91,1][this.weather];s.rain=this.weather===3?.93:0}
  this.city.draw(g.p,g.traffic,g.parked,s,dt,false,true,g,true)
  if(this.viewId>=0){
   const camera=this.city.display.camera
   this.framed=inFrame(g.w,this.viewId,camera.position,camera.getWorldDirection(this.forward),camera.fov,camera.aspect)
   const text=el('stampState')
   if(performance.now()>this.savedUntil)html('stampState',!this.framed?'调整镜头，目标未入镜':g.profile.pictures[this.viewId]?'重拍　空格':'收录明信片　空格')
   if(text)text.parentElement!.toggleAttribute('disabled',!this.framed)
  }
 }
 garage(g:Game,dt:number,poster=false){
  const ui=this.panels,c=this.city
  const site=locations[ui.location],inside=ui.location===0
  if(inside&&!this.studio)this.studio=new Workshop(c.display)
  if(this.studio)this.studio.group.visible=inside
  const p=this.car??=new Driver(site)
  p.move(site);p.model=ui.car;p.color=ui.paint;p.finish=ui.finish;p.steering=p.bike?0:-.28
  const camera=c.display.camera,w=innerWidth,h=innerHeight
  this.savedFar||=camera.far;camera.far=inside?39:this.savedFar
  const rect=document.querySelector<HTMLElement>('.garagePanel')!.getBoundingClientRect()
  const bottom=rect.left<w*.23,sw=poster||bottom?w:rect.left,sh=poster||!bottom?h:rect.top
  const x=(w-sw)*.5,y=(h-sh)*.5
  camera.setViewOffset(w,h,x,y,w,h)
  const k=ui.car===7?1.087:ui.car===1?1.057:1
  const d=p.bike?3.92:6.86,aim=p.bike?.668:ui.car===7?1.102:ui.car===1?.94:.826
  const size=p.bike?max(2.64*h/sh,3.76*h/sw):max(4.23*h/sh,6.59*h/sw)*k
  const fov=2*Math.atan(size/(2*d*ui.zoom))*180/Math.PI
  this.orient(p,d,p.yaw+ui.yaw,clamp(ui.pitch,-.071,inside?.521:1.09),aim,fov)
  const s=g.state;s.hour=site.hour;s.wet=site.wet;s.rain=ui.location===2?.34:0;s.time+=this.rot;s.damage=s.alert=s.boost=s.braking=s.flash=0
  this.rot+=dt
  c.draw(p,g.traffic,[],s,dt,false,true)
 }
 leave(){
  const c=this.city.display.camera
  if(this.studio)this.studio.group.visible=false
  if(this.savedFar){c.far=this.savedFar;this.savedFar=0}
  c.clearViewOffset()
 }
 pitShot(g:Game){
  this.garage(g,0,true)
  const src=this.city.display.canvas,b=document.createElement('canvas')
  const ui=this.panels,model=cars[ui.car],f=decodeFinish(ui.finish)
  const h=b.height=src.height,w=b.width=src.width,d=b.getContext('2d')!,k=min(w/9,h/6)
  d.drawImage(src,0,0)
  const fade=d.createLinearGradient(0,h,0,0)
  fade.addColorStop(0,'#030e19f5');fade.addColorStop(min(.44,1.87*k/h),'#09162600')
  fade.addColorStop(1-min(.42,1.86*k/h),'#09162600');fade.addColorStop(1,'#061420d4')
  d.fillStyle=fade;d.fillRect(0,0,w,h);d.fillStyle='#fff3db'
  d.font='italic 800 '+k*.423+'px Drive, sans-serif'
  d.fillText('EQUATOR RUN',.44*k,.681*k)
  d.textAlign='right';d.font='600 '+k*.179+'px Space, sans-serif'
  d.fillText('HARBOUR   /   MOTORS      +65',w-.419*k,.634*k)
  d.fillText(locations[ui.location].name+'   ·   '+clock(locations[ui.location].hour),w-.419*k,.921*k)
  d.textAlign='left';d.font='italic 800 '+k*.673+'px Drive, sans-serif'
  d.fillText(model.name.toUpperCase(),.401*k,h-.704*k)
  d.font='bold '+k*.171+'px Space, sans-serif'
  d.fillText([model.cn,'Lv.'+(1+ui.tune),...(ui.car===9?['900R']:[finishes[f.coat],liveries[f.decal],alloys[f.rim]])].join('   /   '),.435*k,h-.348*k,w-k*2.32)
  for(let i=0;i<3;i++){
   d.fillStyle=i===2||ui.car===9?paint[ui.paint]:i===1?pinstripe[f.accent]:'#fff3db'
   const x=w-(1.361-i*.316)*k,y=h-k*.368
   d.beginPath();d.moveTo(x,y);d.lineTo(x+.224*k,y);d.lineTo(x+.503*k,y-.847*k);d.lineTo(x+.279*k,y-.847*k);d.fill()
  }
  const a=document.createElement('a')
  a.download='Equator-Run-'+model.name.replaceAll(' ','-')+'-'+ui.paint+'-'+ui.finish+'.png'
  a.href=b.toDataURL('image/png');a.click()
  this.garage(g,0)
  el('garage').animate([{opacity:.22},{opacity:1}],{duration:310})
 }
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
