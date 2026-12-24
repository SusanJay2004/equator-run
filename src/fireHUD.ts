import {PerspectiveCamera} from 'three'
import {fmtTime,clamp,max,min,pad,round,hypot,abs,cos,sin,meters,heading,wrap} from './math'
import {windowGap,type DispatchStage,type FireShift} from './fireShift'
import {offWall,acrossWall,onWall,type Aim,type XYZ} from './swiftRig'
import {icon} from './icons'
import type {Game} from './game'
import type {Navigator} from './map'
import {html,el,show} from './hud'

import {aimAt,overlay} from './nozzle'
export {aimAt,overlay}

const key=(k:string,text:string,cls='',id='',title='')=>'<button type="button" data-key="'+k+'" class="'+cls+'"'+
 (id?' id="'+id+'"':'')+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+text+'</button>'
const hot=(k:string)=>'<kbd>'+k+'</kbd>'
const dial=(id:string)=>'<div class="fsPanel"><b id="'+id+'"></b><div><i></i></div></div>'
const stages:Record<DispatchStage,string>={
 drive:'前往现场',park:'车辆就位',set:'展开云梯',wash:'控制火势',lift:'吊篮救援',board:'登篮',down:'下降',street:'交接',fold:'任务完成',done:'任务完成'
}
const contents=
 '<canvas id="fsTarget" hidden></canvas>'+
 '<div class="fsRadio"><strong>42</strong><div><small id="fsCall"></small><b id="fsName"></b></div><time id="fsClock"></time></div>'+
 '<div class="fsTools">'+key('KeyV',icon('camera',17)+'<i>V</i>','','','切换机位')+
 key('KeyP','拍照','fsMore','','拍照 P')+key('KeyJ',icon('wave',18)+'<i>J</i>','','fsSiren','警笛 J')+
 key('KeyM',icon('map',18)+'<i>M</i>','','fsAtlas','地图 M')+key('Escape',icon('pause',18),'','','暂停 Esc')+'</div>'+
 '<div class="fsGuidance"><div id="fsTurn"></div><span id="fsLeg"></span></div>'+
 '<div class="fsMini"><canvas id="fsMap"></canvas><b id="fsSpeed"></b></div>'+
 '<div class="fsAssistant"><div class="fsBrief"><small id="fsMode"></small><b id="fsTask"></b></div>'+
 '<div id="fsTip"></div></div>'+
 '<div class="fsKeys"><div id="fsKeys"></div><div class="fsControls">'+
 key('KeyU','辅助驾驶','','fsAuto')+key('KeyR','复位','','fsReset')+'</div></div>'+
 '<div class="fsGauges"><span id="fsGaugeTop"></span>'+dial('fsGauge')+'<small id="fsGaugeFoot"></small></div>'+
 '<div class="fsFoot"><button type="button" data-key="KeyA">◀</button>'+key('KeyD','▶')+'</div>'+
 '<div class="fsGas">'+key('KeyS','倒车')+key('Space','刹车')+key('KeyW','油门','fsBig')+'</div>'+
 '<div class="fsHand">'+key('KeyQ','锁定','','fsSeek')+key('KeyE','开关','','fsHold')+key('Space','按住喷水','fsBig','fsAction')+'</div>'+
 '<div class="fsStart">'+key('KeyE','出车 '+icon('next',16),'fsBig','fsRoll')+'</div>'
const toggle=(id:string,v:boolean)=>el(id).classList.toggle('on',v)
function navigation(g:Game,a:FireShift){
 const guide=a.guide,p=g.p
 let turn=g.turn,d=g.turnDistance
 if(guide.assisted||guide.crossTrack<10){
  const l=guide.line,s=guide.s
  const bend=l.slow.find(r=>r.end>s+2)
  if(bend){
   const [a,b]=[bend.start,bend.end]
   turn=wrap(heading(l.point(b),l.point(b+5))-heading(l.point(a-5),l.point(a)))
   d=max(0,a-s)
  }else turn=d=0
 }
 const total=guide.assisted?guide.remaining:g.remaining
 const glyph=guide.inZone(p)?'◎':abs(turn)>2.8?'↶':abs(turn)<.38?'↑':turn<0?'↰':'↱'
 html('fsTurn',glyph+' <b>'+meters(turn?d:total)+'</b>')
 html('fsLeg',a.call.building+'　'+meters(max(0,total)))
}
export class FireHUD{
 private root=el('fireBoard')
 private canvas:HTMLCanvasElement
 private radar:HTMLCanvasElement
 private cam?:PerspectiveCamera
 private shift?:FireShift
 private pointer=-1
 private shown=''
 private lastMap=-1
 private lastStage?:DispatchStage
 constructor(){
  this.root.innerHTML=contents
  const canvas=this.canvas=el<HTMLCanvasElement>('fsTarget')
  this.radar=el<HTMLCanvasElement>('fsMap')
  const aim=(e:PointerEvent)=>{
   const a=this.shift,cam=this.cam
   if(!a?.working||!cam)return
   const q=aimAt(cam,a,canvas.clientWidth,canvas.clientHeight,e.clientX,e.clientY,e.pointerType!=='mouse')
   if(!q)return
   a.point(q.u,q.y)
  }
  canvas.addEventListener('pointerdown',e=>{
   const a=this.shift
   if(this.pointer>=0||e.button!==0||!a?.working)return
   e.preventDefault();this.pointer=e.pointerId
   canvas.setPointerCapture(e.pointerId)
   aim(e);a.aimHold=true
  })
  canvas.addEventListener('pointermove',e=>{if(this.pointer===e.pointerId)aim(e)})
  const end=(e:PointerEvent)=>{if(this.pointer===e.pointerId)this.release()}
  canvas.addEventListener('pointerup',end)
  canvas.addEventListener('pointercancel',end)
  canvas.addEventListener('lostpointercapture',end)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
 }
 private release(){
  if(this.pointer===-1)return
  const id=this.pointer;this.pointer=-1
  if(this.shift)this.shift.aimHold=false
  if(this.canvas.hasPointerCapture(id))this.canvas.releasePointerCapture(id)
 }
 active(on:boolean){
  if(!on){
   this.release();this.cam=this.shift=undefined
   this.lastStage=undefined;this.lastMap=-1
  }
  if(this.root.hidden===on)this.root.hidden=!on
 }
 update(g:Game,cam:PerspectiveCamera,map:Navigator,touch:boolean){
  const a=g.dispatch!,guide=a.guide,p=g.p,c=a.call
  this.active(true)
  if(this.shift!==a||this.lastStage!==a.stage){
   this.release();this.shift=a;this.lastStage=a.stage;this.lastMap=-1
  }
  this.cam=cam
  const drive=a.driving,work=a.working,wash=a.stage==='wash',begin=drive&&!guide.moving,park=drive&&guide.ready(p)
  const visible=drive?' drive'+(begin?' begin':'')+(park?' park':''):work?' work'+(wash?' wash':' lift'):' cut'
  const cls=visible+(touch?' finger':'')+(a.rig.overload?' low':'')
  if(cls!==this.shown){this.root.className='frHud'+cls;this.shown=cls}
  show('fsTarget',work)
  html('fsCall',(a.storm?'风暴　':'')+c.district+'　 /　'+pad(c.id+1))
  html('fsName',c.title)
  html('fsClock',fmtTime(a.elapsed).slice(0,-3))
  el('fsClock').classList.toggle('late',a.elapsed>a.par)
  let mode=stages[a.stage],name='',hint='',keys=''
  if(drive){
   const auto=guide.assisted,out=guide.crossTrack>14
   mode=auto?'辅助驾驶':'手动驾驶'
   name=begin?'前往'+c.building:park?'停稳后展开云梯':guide.inZone(p)?'减速停靠':out?'偏离引导路线':c.building
   hint=begin&&auto?touch?'点出车，车辆会沿路线前进':hot('E')+' 出车，自动转向、停车':park?touch?'点就位':hot('E')+' 就位':
    guide.delayed||out?touch?'可用复位回到路线':hot('R')+' 复位至路线':
    auto?touch?'转向即可接管':hot('A / D')+' 接管方向　'+hot('空格')+' 刹车':touch?'可切回辅助驾驶':hot('WASD')+' 驾驶　'+hot('空格')+' 刹车'
   keys=hot('U')+' '+(auto?'手动':'辅助')+'　'+hot('R')+' 复位　'+hot('F')+' 归队'
   show('fsRoll',!begin||auto)
   html('fsRoll',begin?'出车 '+icon('next',15):'就位')
   html('fsAuto',auto?'转手动':'辅助驾驶')
   html('fsSpeed','<em>'+round(abs(p.kmh))+'</em> km/h')
   toggle('fsSiren',guide.siren)
   if(a.clock>=this.lastMap){
    map.draw(g,false,p.yaw,this.radar);navigation(g,a);this.lastMap=a.clock+.052
   }
  }else if(work){
   const rig=a.rig,ok=a.aligned,low=rig.overload
   const amount=wash?rig.pressure:a.approach
   mode=wash?'已扑灭　'+a.cooled+' / '+a.spots.length:'已接回　'+a.saved+' / '+c.seats.length
   name=wash?low?'水泵正在回压':'扑灭窗口的火':(ok?'接近':'对准')+' · '+a.focus.name
   hint=wash?low?'稍等，准备好再开阀':touch?'按住火圈喷水，可拖动转向':hot('Q')+' 选火点，按住 '+hot('空格')+' 或鼠标喷水':
    touch?'按住目标圈，或锁定后按住靠近':hot('Q')+' 锁定，按住 '+hot('空格')+' 或鼠标靠近'
   keys=hot('WASD')+' 瞄准　'+hot('E')+' '+(a.aimHold?'停止':'保持')+'　'+hot('F')+' 归队'
   html('fsSeek',wash?'下一个':'锁定')
   html('fsHold',a.aimHold?'松开':'保持')
   html('fsAction',wash?'喷水':'靠近')
   toggle('fsHold',a.aimHold);toggle('fsAction',a.primed)
   html('fsGaugeTop',wash?(a.breeze>0?'侧风 →':'← 侧风')+' '+abs(a.breeze).toFixed(1)+' m/s':'离平台 '+a.seatGap.toFixed(1)+' m')
   html('fsGauge',(wash?'水压　':'接合　')+round(amount*100)+'%')
   const bar=el('fsGauge').nextElementSibling!.firstElementChild as HTMLElement
   bar.style.transform='scaleX('+clamp(amount)+')'
   html('fsGaugeFoot',wash?'命中 '+round(a.telemetry*100)+'%':rig.length.toFixed(1)+' m　'+round(rig.pitch*180/Math.PI)+'°')
   overlay(this.canvas,a,cam)
  }else{
   name=a.stage==='park'?c.building:a.stage==='set'?a.rig.feet<1?'支腿落地':'架设水炮':
    a.stage==='board'?a.focus.name+' 已接应':a.stage==='down'?a.focus.name+' · '+a.floor.y.toFixed(1)+' m':a.stage==='street'?a.focus.name+' 已落地':'全员安全　'+a.saved+' / '+c.seats.length
  }
  html('fsMode',mode)
  html('fsTask',name);html('fsTip',hint);html('fsKeys',keys)
 }
}
