import {tideButton,type Phase} from '../../undertow'
import {clamp} from '../../math'
import type {Mode,Input} from '../../motion'
import {el,visible,fill} from './dom'
import {icon} from './icons'

const padMap:Record<number,string>={0:'Space',1:'KeyF',2:'KeyE',11:'KeyV',8:'KeyM',9:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
interface Hand{x:number;y:number;key?:string;node:HTMLElement}
const edit=(e:Event)=>e.target instanceof Element&&!!e.target.closest('input,select,textarea,[contenteditable]')
const active=(e:Event)=>e.target instanceof Element&&!!e.target.closest('input,select,button,a,textarea,[contenteditable],[data-hold],[data-cmd],[data-drag]')
const commands=new Set(['Space','Backspace','Tab','Enter','Minus','Equal','Escape','PageUp','PageDown','BracketLeft','BracketRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','Slash','Backquote','Home','End','F2','F3','F9'])
export interface Handler{
 command:(button:string,e?:Event)=>void
 key:(code:string,e?:KeyboardEvent)=>void
 drag:(x:number,y:number,e?:PointerEvent)=>void
 zoom:(delta:number)=>void
 blur:()=>void
 readonly freeLook:boolean
 readonly streetInput?:boolean
 readonly armed?:boolean
}
export class Controls{
 keys=new Set<string>()
 atSea?:()=>Phase
 private touch=new Map<number,Hand>()
 private device?:Gamepad
 private last:boolean[]=[]
 stick={x:0,y:0}
 private stickID=-1
 private mode=''
 look=1
 inverted=false
 locked=false
 private auto=false
 private requested=false
 private suspended=false
 private attack=false
 private aim=false
 private buffer=false
 takeAttack(){this.buffer=false}
 lastDevice='keyboard'
 constructor(private h:Handler){
  addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey&&e.code!=='AltLeft'||e.ctrlKey&&e.code!=='ControlLeft'||edit(e)&&e.code!=='Escape')return
   if(e.code==='Enter'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
   if(!commands.has(e.code)&&!e.code.match(/^(Key|Digit|Arrow|Numpad)/))return
   e.preventDefault()
   this.lastDevice='keyboard'
   if(e.repeat)return
   if(e.code==='KeyU'&&h.streetInput)this.buffer=true
   this.keys.add(e.code);h.key(e.code,e)
   if(e.isTrusted&&/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)&&h.freeLook&&!this.suspended)void this.capture(true)
  })
  addEventListener('keyup',e=>this.keys.delete(e.code))
  document.addEventListener('click',e=>{
   const b=e.target instanceof Element?e.target.closest<HTMLElement>('[data-cmd],[data-action]'):null
   if(!b||b.matches(':disabled'))return
   if(b instanceof HTMLButtonElement)b.blur()
   h.command(b.dataset.cmd||b.dataset.action||'',e)
  })
  addEventListener('blur',()=>{this.clear();h.blur()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();h.blur()}})
  document.addEventListener('pointerlockchange',()=>{
   const was=this.locked
   this.requested=false
   this.locked=document.pointerLockElement===el('view')
   if(this.locked&&this.auto&&!h.freeLook)this.releaseAuto()
   if(was&&!this.locked){
    this.attack=this.aim=this.buffer=false
    // Escape in a browser can release pointer lock without a keydown.
    // Respect that release until a new click or the next play session.
    if(this.auto)this.suspended=true
    this.auto=false
   }
  })
  document.addEventListener('pointerlockerror',()=>{
   this.requested=false
   this.suspended=this.auto
   this.auto=false
  })
  // A second mouse button does not produce a second pointerdown.
  // Listen for both button transitions so aiming can be held through a tap.
  document.addEventListener('mousedown',e=>{
   if(!h.streetInput||active(e)||e.target instanceof Element&&
    e.target.closest('#dialog,#intro,#panel,.drawer,[data-wheel],[data-action]'))return
   if(e.button===0)this.buffer=this.attack=true
   if(e.button===2)this.aim=true
  })
  addEventListener('mouseup',e=>{
   if(e.button===0)this.attack=false
   if(e.button===2)this.aim=false
  })
  document.addEventListener('pointerdown',e=>{
   if(!(e.target instanceof HTMLElement||e.target instanceof SVGElement)||e.button>2)return
   const b=e.target.closest<HTMLElement>('[data-hold],[data-key]')
   if(!b&&(active(e)||e.target.closest('[data-action],#hmLure,#tea,#lobby,#ptStage,#rvStrip')))return
   if(!b&&e.target.closest('#panel:not([data-rotate]),[data-wheel],.drawer,#dialog,#intro,#loading'))return
   this.lastDevice=e.pointerType==='touch'?'touch':'pointer'
   const node=b||el('view')
   if(!b&&e.pointerType==='mouse'&&e.isTrusted&&h.freeLook){
    this.suspended=false
    void this.capture(true)
   }
   if(!this.locked)try{node.setPointerCapture(e.pointerId)}catch{}
   const p={x:e.clientX,y:e.clientY,key:b?.dataset.hold||b?.dataset.key,node}
   if(b){
    e.preventDefault()
    b.classList.add('press')
    if(p.key==='move'){
     const a=b.getBoundingClientRect()
     p.x=a.left+a.width*.5;p.y=a.top+a.height*.5
     this.stickID=e.pointerId
     this.analog(e.clientX-p.x,e.clientY-p.y,b)
    }else if(p.key){
     if(p.key==='KeyU'&&h.streetInput)this.buffer=true
     this.h.key(p.key)
    }
   }
   this.touch.set(e.pointerId,p)
  })
  const drop=(e:PointerEvent)=>{
   const p=this.touch.get(e.pointerId)
   this.touch.delete(e.pointerId)
   if(!p)return
   if(p.key)p.node.classList.remove('press')
   if(this.stickID===e.pointerId){this.stickID=-1;this.center()}
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   document.addEventListener(type,e=>drop(e as PointerEvent))
  }
  document.addEventListener('pointermove',e=>{
   const t=this.touch.get(e.pointerId)
   if(t?.key){
    if(e.pointerId===this.stickID)this.analog(e.clientX-t.x,e.clientY-t.y,t.node)
    return
   }
   // Relative movement works immediately over the street, including
   // browsers that block pointer lock. Never rotate under a menu or stick.
   const hover=!t&&e.pointerType==='mouse'&&h.freeLook&&!active(e)&&
    !(e.target instanceof Element&&e.target.closest('#dialog,#intro,#panel,.drawer,[data-wheel]'))
   if(this.locked||hover){
    const x=e.movementX||0,y=e.movementY||0
    if(x||y)h.drag(x*this.look,y*this.look*(this.inverted?-1:1),e)
    return
   }
   if(!t)return
   const x=e.clientX,y=e.clientY,dx=x-t.x,dy=y-t.y
   let pinch=false
   for(const [id,p] of this.touch){
    if(id===e.pointerId||p.key)continue
    h.zoom((Math.hypot(t.x-p.x,t.y-p.y)-Math.hypot(x-p.x,y-p.y))*4.9)
    pinch=true;break
   }
   t.x=x;t.y=y
   const rate=this.look*(e.pointerType==='mouse'?1:1.67)
   if(!pinch)h.drag(dx*rate,dy*rate*(this.inverted?-1:1),e)
  })
  document.addEventListener('wheel',e=>{
   if(active(e)||e.target instanceof Element&&e.target.closest('#panel:not([data-rotate]),#intro,#dialog,[data-wheel]'))return
   e.preventDefault()
   h.zoom(e.deltaY*(e.deltaMode===1?17:1))
  },{passive:false})
  el('view').addEventListener('contextmenu',e=>e.preventDefault())
 }
 private center(){
  this.stick.x=this.stick.y=0
  document.querySelectorAll<HTMLElement>('.move > i').forEach(marker=>marker.style.removeProperty('transform'))
 }
 private analog(dx:number,dy:number,node:HTMLElement){
  const rad=node.clientWidth*.359
  const scale=Math.max(rad,Math.hypot(dx,dy),1)
  this.stick.x=dx/scale;this.stick.y=dy/scale
  const marker=node.querySelector('i')
  if(marker)marker.style.transform='translate('+this.stick.x*rad+'px,'+this.stick.y*rad+'px)'
 }
 clear(keepPointer=false){
  this.keys.clear()
  this.attack=this.aim=this.buffer=false
  for(const [id,p] of this.touch){
   p.node.classList.remove('press')
   if(p.node.hasPointerCapture(id))p.node.releasePointerCapture(id)
  }
  this.touch.clear();this.center();this.stickID=-1
  if(keepPointer)return
  this.suspended=false
  this.auto=false
  if(this.locked||document.pointerLockElement===el('view'))document.exitPointerLock()
 }
 releaseAuto(){
  if(this.auto&&this.locked){
   this.auto=false
   document.exitPointerLock()
  }
 }
 private async capture(automatic:boolean){
  if(this.locked||this.requested||!el('view').requestPointerLock)return
  this.auto=automatic;this.requested=true
  try{await el('view').requestPointerLock()}
  catch{this.requested=false;this.auto=false;this.suspended=automatic}
 }
 async pointer(){
  this.suspended=this.locked
  if(this.locked)document.exitPointerLock()
  else await this.capture(false)
 }
 has(k:string){
  if(this.keys.has(k))return 1
  for(const h of this.touch.values())if(h.key===k)return 1
  return 0
 }
 axis(index:number){
  const x=this.device?.axes[index]||0
  return Math.sign(x)*clamp((Math.abs(x)-.155)/.842)
 }
 button(i:number){return this.device?.buttons[i]?.value||0}
 poll(dt:number,play:boolean){
  if(!navigator.getGamepads||document.hidden)return
  const a=Array.from(navigator.getGamepads()).find(p=>p&&p.connected)
  if(!a){this.device=undefined;this.last.length=0;return}
  this.device=a
  const phase=play&&this.atSea?.()
  for(let j=0;j<16;j++){
   const b=this.button(j)>.39
   if(b&&!this.last[j]){
    this.lastDevice='pad'
    const code=phase?tideButton(phase,j):j===3&&this.h.streetInput?'KeyQ':!play&&j===0?'Enter':!play&&j===1?'Escape':padMap[j]
    if(code)this.h.key(code)
   }
   this.last[j]=b
  }
  if(play&&(this.axis(2)||this.axis(3)))this.h.drag(this.axis(2)*dt*802*this.look,this.axis(3)*dt*576*this.look*(this.inverted?-1:1))
 }
 sample(mode:Mode,yaw:number):Input{
  const k=(s:string)=>this.has(s),ped=mode==='foot'
  const street=ped&&!!this.h.streetInput
  const phase=this.atSea?.(),pad=phase&&ped||street?0:this.button(7)-this.button(6)
  const dy=-this.stick.y+(ped||mode==='heli'?-this.axis(1):0)
  const stick=clamp(k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft')+this.stick.x+this.axis(0),-1,1)
  const act=k('Space')||this.button(0)>.46
  return {
   view:yaw,cameraFoot:ped&&this.h.freeLook,stroll:ped&&!!k('KeyK'),gas:clamp(k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+dy+pad,-1,1),
   steer:stick,strafe:clamp(k('KeyL')-k('KeyJ')+this.button(5)-this.button(4),-1,1),
   brake:mode==='heli'?!!k('KeyB'):!!act,
   lift:(act?1:0)-(k('KeyX')||this.button(3)>.51?1:0),
   boost:!!(k('ShiftLeft')||k('ShiftRight')||!phase&&this.button(4)>.49||this.button(10)),
   jump:!!act,fire:!!k('KeyQ'),
   attack:street&&(this.buffer||this.attack||!!k('KeyU')||this.button(7)>.39),
   aim:street&&!!this.h.armed&&(this.aim||!!k('KeyI')||this.button(6)>.39)
  }
 }
 show(mode:Mode,on:boolean,photo=false,bike=false,heat=false,yard=false){
  visible('touch',on)
  if(!on)return
  const active=mode==='foot'&&!photo&&this.h.streetInput
  const id=mode+(active?'walk':'')+(photo?'lens':'')+(bike?'bike':'')+(heat?'heat':'')+(yard?'yard':'')
  if(id===this.mode){
   if(active)this.equipment()
   return
  }
  this.mode=id
  const held=(key:string,body:string,c='')=>'<button class="'+c+'" data-hold="'+key+'">'+body+'</button>'
  const tap=(cmd:string,txt:string,c='')=>'<button data-cmd="'+cmd+'" class="'+c+'">'+txt+'</button>'
  const steer='<div class="move" data-hold="move"><i id="stick"></i></div>'
  if(photo){
   fill('touch',steer+'<div class="thumb action">'+held('KeyQ','下降')+held('KeyE','上升')+tap('capture',icon('camera'),'accent')+tap('close','返回')+'</div>');return
  }
  const up=mode==='heli',onFoot=mode==='foot'
  const ride=!yard&&!heat&&(onFoot||mode==='car')?(bike?held('KeyX','特技'):tap('bike','摩托')):''
  const action=active?'<div class="thumb hands">'+tap('equip','拔枪')+held('KeyI','瞄准')+held('KeyU','出拳','accent')+'</div>':''
  fill('touch',steer+action+'<div class="thumb side">'+tap('view',icon('camera'))+(yard?tap('recall','重试')+(onFoot?tap('crouch','蹲行'):tap('actor','角色')):(heat?tap('pulse','残影'):tap('recall','叫车'))+tap('actor','角色')+ride)+'</div><div class="thumb action">'+
   (up?held('KeyX','下降'):held('ShiftLeft',onFoot?'跑':'加速'))+held('Space',up?'上升':onFoot?'跳跃':'手刹')+
   (yard?tap('pulse',onFoot?'脉冲':'残影'):tap('toggle',onFoot?'上车':bike?'下车':'离开'))+tap('use','互动','accent')+'</div>')
  if(active)this.equipment()
 }
 private equipment(){
  const pad=document.querySelector<HTMLElement>('#touch .hands')
  if(!pad)return
  const armed=this.h.armed?'yes':'no'
  if(pad.dataset.armed===armed)return
  pad.dataset.armed=armed
  pad.firstElementChild!.textContent=this.h.armed?'收枪':'拔枪'
  pad.lastElementChild!.textContent=this.h.armed?'射击':'出拳'
 }
}
