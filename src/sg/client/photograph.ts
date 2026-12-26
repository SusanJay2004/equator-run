import type {views} from '../outlook'
import {Vector3} from 'three'
import {clamp,cos,sin,wrap} from '../../math'
import {Exposure} from '../follow'
import {ClockMode,WeatherKind,hhmm,singapore,skies} from '../climate'
import {cardAt,inPicture,ViewCard} from '../cards'
import {coordinates} from '../places'
import {el,fill,ink,saveFile,toast,busy,painted,soon} from './dom'
import {icon} from './icons'
import {button,precise,segmented,choice,slide,slideAction,setFlag,sub} from './ui'
import type {Session} from './main'

const rad=Math.PI/180
const stocks=['原色','暖胶片','蓝调','黑白','霓虹']
const ratios=[0,16/9,2.39,1,.8,9/16]
const frames=['原幅','16:9','2.39:1','1:1','4:5','9:16']
const toPitch=(x:number,y:number,z:number)=>Math.atan2(y,Math.hypot(x,z))
const jpeg=(w:number,h:number,src:HTMLCanvasElement)=>{
 const c=document.createElement('canvas')
 const d=c.getContext('2d')!
 const height=Math.min(430,Math.round(h*480/w))
 c.height=height;c.width=Math.round(w*height/h)
 d.drawImage(src,0,0,c.width,c.height)
 let data=''
 for(const ratio of [.91,.79,.59,.42]){
  data=c.toDataURL('image/webp',ratio)
  if(data.length>160000)data=c.toDataURL('image/jpeg',ratio)
  if(data.length<=160000)return data
 }
 return ''
}

export class Photograph{
 private scope?:typeof views[number]
 private hide=false
 private clean=false
 private grid=false
 private tab=-1
 private orbit=true
 private frame=0
 private size=1
 private stock=0
 private iris=0
 private focus=4
 private light=1
 private roll=0
 private plate?:ViewCard
 private hour=0
 private hold=0
 private mode:ClockMode='sg'
 private kind:WeatherKind='live'
 private oldWet=0
 private target=new Vector3()
 private radius=4
 private pending=0
 private sync=0
 private snap=false
 private ready=false
 private aspect=0
 private camera!:Exposure
 private opening?:Exposure
 constructor(readonly a:Session){}
 get active(){return this.a.panel==='camera'}
 get shot(){return this.camera}
 telescope(s:typeof views[number]){this.scope=s;this.a.show('camera')}
 open(){
  const {r,i}=this.a,d=r.d,s=i.sky
  this.plate=this.scope?undefined:cardAt(i.p)
  this.hour=this.hold=s.hour;this.mode=s.mode;this.kind=s.weather
  this.oldWet=d.glassWet
  s.setTime('hold',s.hour)
  this.light=d.exposure
  this.stock=this.iris=this.roll=this.frame=0
  this.tab=-1;this.clean=this.grid=this.snap=false
  // Start an outdoor photo from the live optical axis. First-person
  // interiors and venue cameras still use their dedicated photo poses.
  const cam=d.camera,q=cam.rotation
  this.opening=!this.scope&&!this.a.rooms.active&&!this.a.title&&!i.follow.inside&&!i.follow.hide&&q.order==='YXZ'
   ?{x:cam.position.x,y:cam.position.y,z:cam.position.z,yaw:-q.y,pitch:q.x,roll:q.z,fov:cam.fov}:undefined
  this.reset();this.skin()
 }
 private anchor(){
  const p=this.a.point
  this.target.set(p.x,p.y+(p.mode==='foot'?1.067-.88*p.swim:p.mode==='heli'?1.81:p.mode==='boat'?1.38:p.bus||p.truck?1.83:p.bike?1.02:.914),p.z)
 }
 private reset(){
  const {r,i}=this.a,cam=r.d.camera,p=i.p
  this.anchor()
  if(this.scope){
   this.hide=true;this.orbit=false;this.focus=this.scope.distance
   this.camera={...this.scope.glass}
   r.d.invalidate();this.request()
   return
  }
  if(this.opening){
   const c=this.camera={...this.opening}
   this.roll=c.roll/rad
   // A chase camera looks a little above and to the side of the actor.
   // Orbit around the corresponding point on the sight line. Aiming at
   // the actor here would immediately undo a look up toward the towers.
   const range=this.radius=this.focus=Math.max(.45,Math.hypot(c.x-this.target.x,c.y-this.target.y,c.z-this.target.z))
   const flat=range*cos(c.pitch)
   this.target.set(c.x+sin(c.yaw)*flat,c.y+sin(c.pitch)*range,c.z-cos(c.yaw)*flat)
   this.hide=false;this.orbit=true
   this.request();r.d.invalidate()
   return
  }
  const far=p.mode==='heli'||p.large||p.mode==='boat'
  const eye=cam.position
  this.radius=eye.distanceTo(this.target)
  this.hide=false
  this.orbit=this.radius>2
  const yaw=i.follow.yaw+(p.mode==='foot'?0:i.follow.pan)
  const pitch=p.mode==='foot'?-.036:far?-.197:-.144
  if(!this.orbit){
   this.radius=p.mode==='foot'?3.3:far?18:7.2
   this.orbit=true
  }
  this.camera={x:eye.x,y:eye.y,z:eye.z,yaw,pitch,roll:0,fov:p.mode==='foot'?51:52}
  this.radius=clamp(this.radius,p.mode==='foot'?2.04:far?11:4.67,36)
  this.focus=this.radius
  this.stepAround()
  this.request()
  r.d.invalidate()
 }
 private stepAround(){
  const eye=this.camera,t=this.target,r=this.radius
  const d=r*cos(eye.pitch)
  eye.x=t.x-sin(eye.yaw)*d
  eye.z=t.z+cos(eye.yaw)*d
  eye.y=t.y-sin(eye.pitch)*r
 }
 private crop(){
  const shape=innerWidth/innerHeight,aspect=ratios[this.frame]||shape
  return {w:Math.min(1,aspect/shape),h:Math.min(1,shape/aspect),aspect}
 }
 private request(){this.pending=16}
 private mask(){
  this.aspect=innerWidth/innerHeight
  const {w,h}=this.crop(),frame=el('photo-crop')
  frame.style.width=100*w+'%';frame.style.height=100*h+'%'
  frame.classList.toggle('ruled',this.grid&&!this.clean)
 }
 private skin(){
  const a=this.a,n=el('panel')
  n.dataset.rotate='true'
  n.classList.toggle('clear',this.clean)
  const t=this.tab
  const tab=(label:string,sign:string,i:number)=>button('lens|tab|'+i,label,sign,t===i?'photo-tab on':'photo-tab')
  const footer='<div class="film-grip row">'+
   precise('lens|clean','隐藏界面 · H','expand')+tab('镜头','tune',0)+tab('光影','sun',1)+tab('画幅','camera',2)+
   '<button class="shutter" aria-label="拍摄并保存" title="拍摄并保存 · Enter" data-cmd="lens|save"><i></i></button></div>'
  const plate=this.plate
  let body=''
  if(t===0){
   body=(this.scope?sub('方位镜  /  '+this.scope.name):segmented('lens|angle',['环绕','自由镜头'],Number(!this.orbit)))+
    slide('fov','视场角',this.camera.fov,this.scope?3:16,this.scope?46:90,.5,this.camera.fov.toFixed(1)+'°')+
    slide('roll','水平旋转',this.roll,-29,29,.25,this.roll.toFixed(1)+'°')+
    slide('aperture','浅景深',this.iris*100,0,230,1,Math.round(this.iris*100)+'%')+
    '<div class="opposite"><b id="focusRead"></b>'+button('lens|depth','中央对焦','target')+'</div>'+
    (this.scope?'':setFlag('hide','隐藏主角与座驾',this.hide))
  }else if(t===1){
   body=slide('photo-time','时间',this.hour*60,0,1439,1,hhmm(this.hour))+
    slide('light','曝光',this.light*100,46,187,1,Math.round(this.light*100)+'%')+
    sub('天气')+choice('lens|sky',Object.entries(skies),a.i.sky.weather,'sky-grid')+
    sub('色彩')+segmented('lens|stock',stocks,this.stock)
  }else if(t===2){
   body=sub('画幅')+segmented('lens|size',frames,this.frame)+sub('输出')+segmented('lens|print',['屏幕','2K','4K'],this.size)+
    setFlag('grid','三分构图线',this.grid)+
    '<p class="fine">高分辨率会重新渲染多个采样帧。拍照结束后恢复实时画质。</p>'
  }
  const glass=this.scope?
   '<div class="rangefinder"><i></i><span></span></div><div class="scope-zoom row">'+precise('lens|out','缩小','minus')+precise('lens|in','放大','plus')+'</div>':''
  fill('panel','<div id="photo-crop"></div><div class="viewfinder">'+glass+
   '<div class="film-top row">'+precise('close','返回 · P','back')+'<span><b>EQUATOR &nbsp; / &nbsp; '+(this.scope?this.scope.name:plate?plate.name:'PHOTO')+'</b><small>'+coordinates(a.point)+'</small></span></div>'+
   '<div id="photo-tips">'+(plate?'<button data-cmd="lens|plate" id="card-focus">'+icon('target')+'<span id="album-label"></span></button>':'')+
   '<span class="camera-mode" id="glass-read"></span></div>'+
   '<div class="camera-options row">'+precise('lens|reset','还原镜头','rewind')+precise('lens|target','看向主体 · T','target')+'</div>'+
   '<div class="guide-photo">'+(this.scope?'拖动或 WASD 环视　滚轮变焦　T 归位　Enter 拍照':'拖动环视　滚轮变焦　WASD 移动　Q / E 升降　F 对焦　H 隐藏')+'</div>'+
   footer+(t!==-1?'<section id="photo-tools" class="sheet" data-wheel>'+body+'</section>':'')+'</div>'+
   (a.touch&&this.clean?precise('lens|clean','显示面板','restore','show-photo'):''))
  if(t===0){
   slideAction('fov',v=>{this.camera.fov=v;this.request();return v.toFixed(1)+'°'})
   slideAction('roll',v=>{this.roll=v;this.camera.roll=v*rad;this.request();return v.toFixed(1)+'°'})
   slideAction('aperture',v=>{this.iris=v/100;this.request();return Math.round(v)+'%'})
  }
  if(t===1){
   slideAction('light',v=>{this.light=v/100;this.request();return Math.round(v)+'%'})
   slideAction('photo-time',v=>{this.preview(v/60);return hhmm(this.hour)})
  }
  this.mask();this.info()
 }
 private preview(hour:number,kind=this.a.i.sky.weather){
  const a=this.a,s=a.i.sky
  this.hour=hour
  s.weather=kind;s.setTime('hold',hour)
  s.step(a.point,0,Date.now(),true)
  a.r.d.glassWet=s.rain*.515
  a.r.d.invalidate()
  this.request()
 }
 private info(){
  const t=this.plate,n=this.a.r.d,c=this.camera
  if(t){
   const crop=this.crop()
   this.ready=inPicture(n.camera,t,crop.w,crop.h)
   ink('album-label',this.ready?(this.a.db.pictures[t.index]?'重拍明信片':'收录明信片'):'对准 '+t.name)
   el('card-focus').classList.toggle('framed',this.ready)
  }
  const eq=Math.round(21.633/(Math.tan(c.fov*rad*.5)*Math.hypot(1,this.aspect)))
  const degrees=(Math.round(c.yaw/rad*10)/10%360+360)%360
  ink('glass-read',this.scope?'AZ '+degrees.toFixed(1).padStart(5,'0')+'°   /   EL '+(c.pitch/rad).toFixed(1)+'°   /   '+(.632/Math.tan(c.fov*rad*.5)).toFixed(1)+'×':(this.orbit?'环绕':'自由')+'   /   '+eq+' mm   /   '+stocks[this.stock])
  if(this.tab===0)ink('focusRead','焦点  '+(this.focus>1000?'∞':this.focus.toFixed(this.focus>31?0:1)+' m'))
 }
 private aim(landmark:boolean){
  if(this.scope){this.reset();this.roll=0;return}
  if(this.opening&&!(landmark&&this.plate))this.anchor()
  const t=landmark&&this.plate?this.plate:this.target,c=this.camera
  const dx=t.x-c.x,dy=t.y-c.y,dz=t.z-c.z
  const radius=Math.hypot(dx,dy,dz)
  if(radius<.02)return
  this.radius=radius
  c.yaw=Math.atan2(dx,-dz)
  c.pitch=toPitch(dx,dy,dz)
  this.orbit=t===this.target
  this.focus=radius
  this.request()
 }
 drag(x:number,y:number){
  const c=this.camera
  c.yaw=wrap(c.yaw+x*.00331*c.fov/52)
  c.pitch=clamp(c.pitch-y*.00319*c.fov/52,-1.53,1.51)
  this.request()
 }
 zoom(amount:number){
  this.camera.fov=clamp(this.camera.fov*Math.exp(amount*.00131),this.scope?3:16,this.scope?46:90)
  if(this.tab===0){
   el<HTMLInputElement>('set-fov').value=String(this.camera.fov)
   ink('value-fov',this.camera.fov.toFixed(1)+'°')
  }
  this.request()
 }
 key(code:string){
  if(code==='KeyP'||this.scope&&code==='KeyE'){this.a.close(true);return}
  if(code==='KeyH')this.command('clean')
  if(code==='KeyV')this.command('stock',String((this.stock+1)%stocks.length))
  if(code==='KeyF')this.command('depth')
  if(code==='KeyR')this.command('reset')
  if(code==='KeyT')this.command('target')
  if(code==='Enter'||code==='Space')this.command('save')
  if(code==='Tab')this.command('tab',String((this.tab+1)%3))
 }
 command(cmd:string,arg=''){
  const v=Number(arg)
  if(cmd==='in'||cmd==='out'){this.zoom(cmd==='in'?-247:247);return}
  if(cmd==='tab')this.tab=this.tab===v?-1:v
  if(cmd==='clean')this.clean=!this.clean
  if(cmd==='reset'){this.roll=0;this.iris=0;this.reset()}
  if(cmd==='plate'){
   if(!this.ready){this.aim(true);toast('目标已居中。按空格收录明信片。')}
   else{void this.capture();return}
  }
  if(cmd==='save'){void this.capture();return}
  if(cmd==='angle'){if(v)this.orbit=false;else this.aim(false)}
  if(cmd==='depth'){
   this.focus=this.a.r.d.readMetres()
   this.iris=this.iris||.654
   toast(this.focus>=1000?'焦点已锁定在远景':'对焦距离 '+this.focus.toFixed(2)+' m',1390)
  }
  if(cmd==='target')this.aim(!!this.plate)
  if(cmd==='sky')this.preview(this.hour,arg as WeatherKind)
  if(cmd==='hide')this.hide=!this.hide
  if(cmd==='size')this.frame=v
  if(cmd==='print')this.size=v
  if(cmd==='grid')this.grid=!this.grid
  if(cmd==='stock')this.stock=v
  this.skin();this.request()
 }
 private render(dt=0){
  const {r}=this.a,d=r.d
  d.focus.focal=this.focus;d.focus.aperture=this.iris;d.exposure=this.light;d.stock=this.stock
  r.v.render(dt,{pose:this.camera,freeze:true,hide:this.hide?'remove':false})
 }
 step(dt:number,now:number){
  const a=this.a,p=a.point
  if(this.snap)return
  if(this.aspect!==innerWidth/innerHeight){this.mask();this.request()}
  const k=a.controls
  const left=k.has('KeyD')+k.has('ArrowRight')-k.has('KeyA')-k.has('ArrowLeft')+k.stick.x+k.axis(0)
  const forward=k.has('KeyW')+k.has('ArrowUp')-k.has('KeyS')-k.has('ArrowDown')-k.stick.y-k.axis(1)
  const vertical=k.has('KeyE')-k.has('KeyQ')
  const rate=dt*(k.has('ShiftLeft')?31:k.has('ControlLeft')?1.21:5.668)
  const c=this.camera
  if(left||forward||vertical){
   this.request()
   if(this.scope){
    this.drag(left*dt*701,-forward*dt*591)
   }else if(this.orbit){
    c.yaw+=left*dt*1.96
    this.radius=clamp(this.radius-forward*rate,.45,97)
    this.target.y=clamp(this.target.y+vertical*rate*.52,p.y-.21,p.y+24)
   }else{
    const x=sin(c.yaw)*cos(c.pitch)*forward+cos(c.yaw)*left
    const z=-cos(c.yaw)*cos(c.pitch)*forward+sin(c.yaw)*left
    c.x+=x*rate;c.z+=z*rate;c.y+=rate*(vertical+forward*sin(c.pitch))
    const reach=Math.max(1,Math.hypot(c.x-p.x,c.z-p.z)/166)
    c.x=p.x+(c.x-p.x)/reach;c.z=p.z+(c.z-p.z)/reach
    c.y=clamp(c.y,p.y-87,p.y+187)
   }
  }
  if(this.orbit)this.stepAround()
  const ground=a.i.pavement.at(c.x,c.z,c.y,.186,2.51)
  const yMin=a.i.pavement.wet(c.x,c.z,c.y)?-1.26:ground+.115
  c.y=Math.max(c.y,yMin)
  if(this.pending||now-this.sync>220){
   a.r.reflow()
   this.render(dt)
   this.info()
   this.pending=Math.max(0,this.pending-1);this.sync=now
  }
 }
 private async capture(){
  const a=this.a,d=a.r.d
  if(this.snap)return
  this.snap=a.busy=true
  const q=this.crop(),old=d.quality,scale=d.scale,display=d.displayScale,temporal=d.temporal
  const base=q.aspect>=1?d.stats.width*q.w:d.stats.height*q.h
  const large=this.size===0?base:this.size===1?2048:3840
  const cap=8.36e6
  const width0=large*Math.min(1,q.aspect),height0=width0/q.aspect
  const limit=Math.min(1,Math.sqrt(cap/(width0*height0)))
  const w=Math.round(width0*limit),h=Math.round(height0*limit)
  const fullw=w/q.w,fullh=h/q.h
  const scene=a.r.v
  busy('正在冲印',w+' × '+h)
  await painted()
  let url=''
  try{
   const level=this.size?Math.max(2,old):old
   d.resize(level as 0|1|2|3,1,w,h,true);d.invalidate()
   d.camera.setViewOffset(fullw,fullh,(fullw-w)*.5,(fullh-h)*.5,w,h)
   if(this.size)d.temporal=true
   const frames=d.temporal&&level>1&&d.hdr?10:2
   for(let j=1;j<=frames;j++){
    if(j%3===0){ink('travel-phase',w+' × '+h+'  ·  '+j+' / '+frames);await soon()}
    this.render()
   }
   const c=d.canvas
   const card=this.plate
   if(card&&this.ready)url=jpeg(w,h,c)
   const blob=await new Promise<Blob|null>(resolve=>c.toBlob(resolve,'image/png'))
   if(!blob)throw Error('导出失败')
   if(card&&url){
    a.book.run.vintage=(a.book.run.vintage||0)&~(1<<card.index)
    a.db.pictures[card.index]=url
    a.book.write(a.i)
   }
   const time=singapore()
   saveFile(blob,'SG2070-'+(card&&url?card.place.id:'city')+'-'+time.date+'-'+hhmm(time.hour,true).replaceAll(':','')+'.png')
   toast((url?'明信片已收录 · ':'照片已导出 · ')+w+' × '+h,3500)
  }catch(e){
   toast('当前设备未能生成照片，请换用屏幕尺寸。',4600)
   console.warn(e)
  }finally{
   d.camera.clearViewOffset();d.temporal=temporal
   scene.resize(old,scale,display);d.invalidate()
   busy('');a.busy=this.snap=false
   this.request()
  }
 }
 close(){
  const a=this.a,d=a.r.d,s=a.i.sky
  d.stock=0;d.focus.aperture=0;d.focus.focal=0
  d.exposure=a.g.exposure
  d.glassWet=this.oldWet
  s.weather=this.kind;s.setTime(this.mode,this.hold)
  s.step(a.point,0,Date.now(),true)
  d.invalidate()
  this.scope=this.opening=undefined
  el('panel').classList.remove('clear')
 }
}
