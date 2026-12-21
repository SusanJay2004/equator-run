import {abs,clamp,max} from './math'
import {Input,neutral} from './vehicles'
import {Game} from './game'
import {City} from './scene'
import type {Phase} from './undertow'

// Xbox order. Never let the shield button fall through to global mute.
export function tideButton(phase:Phase,i:number){
 const map:Record<number,string>={0:'Space',1:'KeyF',2:'KeyE',4:'KeyV',5:'KeyU',8:'KeyT',9:'Escape',11:'KeyX',12:'KeyQ',13:'KeyR'}
 if(phase==='invite'||phase==='choice')Object.assign(map,{0:'Enter',14:'ArrowLeft',15:'ArrowRight'})
 if(phase==='groove')Object.assign(map,{12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'})
 if(phase==='chase'||phase==='fight')map[5]='KeyK'
 if(phase==='chase')map[12]='KeyU'
 if(phase==='fight')map[7]='KeyJ'
 return map[i]
}
export class Controls{
 keys=new Set<string>()
 touch=new Map<number,string>()
 private gamepadButtons:boolean[]=[]
 private mode='';private pressJump=false
 // E doubles as camera-right in free walking. Latch the use of an
 // interactive object until keyup even if that object vanishes on use.
 usingObject=false
 private pad?:Gamepad
 private steering=0
 private prevMouse?:{id:number;x:number;y:number}
 constructor(public hotkey:(key:string)=>void,public drag:(dx:number,dy:number)=>void,public zoom:(d:number)=>void){
  window.addEventListener('keydown',e=>{
   if(e.ctrlKey&&e.code!=='ControlLeft'&&e.code!=='ControlRight'||e.metaKey||e.altKey)return
   if(['SELECT','INPUT','TEXTAREA'].includes((e.target as HTMLElement).tagName)&&e.code!=='Escape')return
   if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','F2'].includes(e.code))e.preventDefault()
   if(!e.repeat)this.down(e.code)
  })
  window.addEventListener('keyup',e=>{this.keys.delete(e.code);if(e.code==='KeyE')this.usingObject=false})
  const surface=document.getElementById('city')!
  surface.addEventListener('pointerdown',e=>{
   this.prevMouse={x:e.clientX,y:e.clientY,id:e.pointerId}
   surface.setPointerCapture(e.pointerId)
  })
  surface.addEventListener('pointermove',e=>{
   if(document.pointerLockElement===surface)return
   const m=this.prevMouse
   if(m&&m.id===e.pointerId){this.drag(e.clientX-m.x,e.clientY-m.y);m.x=e.clientX;m.y=e.clientY}
  })
  document.addEventListener('mousemove',e=>{
   if(document.pointerLockElement===surface)this.drag(e.movementX*.65,e.movementY*.65)
  })
  document.addEventListener('pointerlockchange',()=>this.prevMouse=undefined)
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(evt,()=>this.prevMouse=undefined)
  surface.addEventListener('contextmenu',e=>e.preventDefault())
  surface.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY)},{passive:false})
  // A HUD press can replace the element under a finger before the browser
  // sends its compatibility click. Keep the pointer identity across clear()
  // and consume only the click belonging to that press.
  const handled=new Set<number>()
  window.addEventListener('pointerdown',e=>handled.delete(e.pointerId),true)
  window.addEventListener('pointercancel',e=>handled.delete(e.pointerId),true)
  window.addEventListener('pointerup',e=>{
   if(handled.has(e.pointerId))setTimeout(()=>handled.delete(e.pointerId),850)
  },true)
  window.addEventListener('click',e=>{
   if(e.detail>0&&handled.delete((e as PointerEvent).pointerId)){
    e.preventDefault();e.stopImmediatePropagation()
   }
  },true)
  for(const container of ['controls','pinBoard','rrBoard','mxBoard','fireBoard','filmBoard','pearlBoard','poolBoard','rallyBoard','sparBoard','relayBoard','roofBoard','raid','home'])document.getElementById(container)!.addEventListener('pointerdown',e=>{
   const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-key],[data-spar],[data-relay]')
   if(!b||b.disabled)return
   e.preventDefault()
   b.setPointerCapture(e.pointerId)
   b.classList.add('held')
   const key=b.dataset.key||b.dataset.relay||b.dataset.spar!
   handled.add(e.pointerId)
   this.touch.set(e.pointerId,key)
   this.down(key)
  })
  const release=(e:PointerEvent)=>{
   const k=this.touch.get(e.pointerId)
   if(!k)return
   this.touch.delete(e.pointerId)
   if(![...this.touch.values()].includes(k)){
    this.keys.delete(k)
    if(k==='KeyE')this.usingObject=false
   }
   ;(e.target as HTMLElement).closest('button')?.classList.remove('held')
  }
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
  window.addEventListener('blur',()=>this.clear())
 }
 down(k:string){
  this.keys.add(k)
  if(k==='Space')this.pressJump=true
  this.hotkey(k)
 }
 clear(){
  this.keys.clear();this.touch.clear();this.pressJump=this.usingObject=false;this.prevMouse=undefined;this.steering=0
  document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
 }
 pollPad(playing:boolean,concert=false,duel=false,tide?:Phase,wild=false,chess=false,rally=false,pool=false,pearl=false,film=false,dispatch=false,mix=false,cruise=false,pins=false){
  try{this.pad=Array.from(navigator.getGamepads?.()||[]).find((g):g is Gamepad=>!!g)}catch{return}
  const pad=this.pad
  if(!pad)return
  pad.buttons.forEach((button,i)=>{
   if(!this.gamepadButtons[i]&&button.pressed){
    if(!playing){
     const k:Record<number,string>={0:'Enter',1:'Escape',9:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
     if(k[i])this.hotkey(k[i])
    }else if(pins){
     const k:Record<number,string>={0:'Space',1:'KeyF',2:'KeyX',3:'KeyV',4:'KeyA',5:'KeyD',6:'KeyA',7:'KeyD',8:'KeyR',9:'Escape',14:'KeyA',15:'KeyD'}
     if(k[i])this.hotkey(k[i])
    }else if(cruise){
     const k:Record<number,string>={0:'Space',1:'Escape',2:'KeyR',3:'KeyV',4:'KeyU',5:'KeyC',6:'Minus',7:'Equal',8:'KeyH',9:'Escape',10:'KeyX',11:'Space'}
     if(k[i])this.hotkey(k[i])
    }else if(mix){
     const k:Record<number,string>={0:'Space',1:'Escape',2:'KeyX',3:'KeyC',4:'KeyA',5:'KeyD',6:'KeyQ',7:'KeyW',8:'KeyH',9:'Escape',10:'KeyE',11:'KeyV',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
     if(k[i])this.hotkey(k[i])
    }else if(dispatch){
     const key:Record<number,string>={1:'KeyF',2:'KeyE',4:'KeyV',5:'KeyU',8:'KeyM',9:'Escape',10:'KeyP',11:'KeyJ',12:'KeyQ',13:'KeyR'}
     if(key[i])this.hotkey(key[i])
    }else if(film){
     const key:Record<number,string>={0:'Space',1:'KeyF',2:'KeyP',3:'KeyV',4:'ArrowLeft',5:'ArrowRight',8:'KeyH',9:'Escape',11:'KeyR'}
     if(key[i])this.hotkey(key[i])
    }else if(pearl){
     const key:Record<number,string>={0:'Space',1:'KeyK',2:'KeyJ',3:'KeyV',4:'KeyJ',5:'KeyK',8:'KeyF',9:'Escape',10:'KeyQ',11:'KeyR'}
     if(key[i])this.hotkey(key[i])
    }else if(pool){
     const key:Record<number,string>={0:'Space',1:'KeyL',2:'KeyJ',3:'KeyK',4:'KeyJ',5:'KeyK',8:'KeyF',9:'Escape',12:'KeyV',13:'KeyR',14:'KeyJ',15:'KeyK'}
     if(key[i])this.hotkey(key[i])
    }else if(rally){
     const key:Record<number,string>={0:'KeyJ',1:'KeyL',2:'KeyK',3:'KeyT',4:'KeyV',5:'KeyQ',8:'KeyF',9:'Escape',13:'KeyR'}
     if(key[i])this.hotkey(key[i])
    }else if(chess){
     const key:Record<number,string>={0:'Enter',1:'Escape',2:'KeyZ',3:'KeyH',4:'KeyV',5:'KeyL',8:'KeyT',9:'Tab',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
     if(key[i])this.hotkey(key[i])
    }else if(wild){
     const key:Record<number,string>={0:'Space',1:'Escape',2:'KeyJ',4:'KeyV',5:'KeyR',8:'KeyF',9:'Tab',10:'KeyT',11:'KeyX',12:'KeyC',13:'KeyP',14:'ArrowLeft',15:'ArrowRight'}
     if(key[i])this.hotkey(key[i])
    }else if(tide){
     const key=tideButton(tide,i)
     if(key==='Space'&&tide!=='fight'&&tide!=='chase')this.pressJump=true
     if(key)this.hotkey(key)
    }else if(duel){
     const key:Record<number,string>={0:'Space',1:'KeyK',2:'KeyJ',3:'KeyE',4:'ShiftLeft',5:'ShiftRight',9:'Escape',13:'KeyR'}
     if(key[i])this.hotkey(key[i])
    }else if(concert){
     const key:Record<number,string>={0:'KeyF',1:'KeyK',2:'KeyD',3:'KeyJ',4:'KeyD',5:'KeyK',9:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
     if(key[i])this.hotkey(key[i])
    }else{
     if(i===0)this.pressJump=true
     const k:Record<number,string>={1:'KeyF',2:'KeyE',4:'KeyV',5:'KeyN',8:'KeyM',9:'Escape',10:'KeyH',11:'KeyX',12:'KeyJ',13:'KeyR'}
     if(k[i])this.hotkey(k[i])
    }
   }
   this.gamepadButtons[i]=button.pressed
  })
 }
 pinInput(g:Game){
  const pad=(i:number)=>!!this.pad?.buttons[i]?.pressed
  const k=g.pinKeys
  k.left||=!!(this.get('KeyA')||this.get('ArrowLeft')||pad(4)||pad(6)||pad(14))
  k.right||=!!(this.get('KeyD')||this.get('ArrowRight')||pad(5)||pad(7)||pad(15))
  k.pull||=!!(this.get('Space')||pad(0))
  k.bump||=!!(this.get('KeyX')||pad(2))
 }
 get(k:string){return this.keys.has(k)?1:0}
 aimCruise(g:Game,dt:number){
  const axis=(i:number)=>{const a=this.pad?.axes[i]||0;return Math.sign(a)*clamp((abs(a)-.16)/.84)}
  const right=max(this.get('KeyD'),this.get('ArrowRight'))-max(this.get('KeyA'),this.get('ArrowLeft'))+axis(0)+axis(2)
  const up=max(this.get('KeyW'),this.get('ArrowUp'))-max(this.get('KeyS'),this.get('ArrowDown'))-axis(1)-axis(3)
  if(right||up)g.cruise?.drag(right*dt*.84,up*dt*.73)
 }
 input(g:Game,city:City,dt:number):Input{
  const pad=this.pad,button=(i:number)=>pad?.buttons[i]?.value||0
  const axis=(i:number)=>{const a=pad?.axes[i]||0;return Math.sign(a)*clamp((abs(a)-.16)/.84)}
  const gas=clamp(max(this.get('KeyW'),this.get('ArrowUp'),g.tide?.phase==='fight'?0:button(7))-max(this.get('KeyS'),this.get('ArrowDown'),button(6)),-1,1)
  const steer=clamp(max(this.get('KeyD'),this.get('ArrowRight'))-max(this.get('KeyA'),this.get('ArrowLeft'))+axis(0),-1,1)
  const space=max(this.get('Space'),button(0)),shift=!!(this.get('ShiftLeft')||this.get('ShiftRight')||button(3))
  const ctrl=max(this.get('ControlLeft'),this.get('ControlRight'),this.get('KeyX'),button(11))
  const touchE=Array.from(this.touch.values()).includes('KeyE')
  const lift=space-max(ctrl,touchE&&g.p.mode==='heli'?1:0)
  const strafe=(touchE||g.stealth?.copying||this.usingObject?0:this.get('KeyE'))-this.get('KeyQ')
  if(g.wake){
   if(abs(axis(2))>.05||abs(axis(3))>.05)this.drag(axis(2)*521*dt,axis(3)*416*dt)
   g.wake.reverse=this.keys.has('KeyC')
   return {...neutral(),gas:clamp(gas-axis(1),-1,1),steer,boost:shift,brake:!!space,
    lift:max(this.get('KeyJ'),button(2)),fire:!!ctrl}
  }
  if(g.dispatch){
   const drive=g.dispatch.driving
   if(drive&&(abs(axis(2))>.05||abs(axis(3))>.05))city.cam.orbit(axis(2)*680*dt,axis(3)*470*dt)
   city.cam.reverse=drive&&!!this.get('KeyC')
   return {...neutral(),steer,gas:clamp((drive?gas:this.get('KeyW')+this.get('ArrowUp')-this.get('KeyS')-this.get('ArrowDown'))-axis(1),-1,1),
    brake:!!space,boost:shift,fire:!drive&&button(7)>.25}
  }
  if(g.matinee)return {...neutral(),gas:clamp(gas-axis(1),-1,1),steer:clamp(steer+button(15)-button(14),-1,1),brake:!!space}
  if(g.pearl)return {...neutral(),
   steer:clamp(steer+axis(0)+button(15)-button(14),-1,1),
   gas:clamp(gas-axis(1)+button(12)-button(13),-1,1)}
  if(g.swimRace)return neutral()
  if(g.rally){
   const pair=g.rally.pair
   return {...neutral(),
    steer:clamp((pair?this.get('KeyD')-this.get('KeyA'):steer-axis(0))+axis(0),-1,1),
    gas:clamp((pair?this.get('KeyW')-this.get('KeyS'):gas)-axis(1),-1,1),
    strafe:this.get('ArrowRight')-this.get('ArrowLeft'),lift:this.get('ArrowUp')-this.get('ArrowDown')}
  }
  if(g.soar){
   if(abs(axis(2))>.05||abs(axis(3))>.05)this.drag(axis(2)*521*dt,axis(3)*416*dt)
   return {...neutral(),gas:clamp(gas-axis(1),-1,1),steer,boost:shift,brake:!!space,jump:this.pressJump}
  }
  if(g.home){
   if(g.home.walking||g.home.seated){
    const yaw=(this.get('KeyT')-this.get('KeyQ'))*dt*2.36
    g.home.roomYaw+=yaw
    if(abs(axis(2))>.05||abs(axis(3))>.05)this.drag(axis(2)*596*dt,axis(3)*470*dt)
   }
   return {...neutral(),steer,gas:clamp(gas-axis(1),-1,1),boost:!!(this.get('ShiftLeft')||this.get('ShiftRight')||button(3)),view:g.home.roomYaw}
  }
  if(g.wild)return {...neutral(),steer,gas:clamp(this.get('KeyW')-this.get('KeyS')-axis(1),-1,1),strafe:clamp(strafe+button(7)-button(6),-1,1),boost:shift}
  if(g.p.mode==='foot'&&(g.tide?!g.tide.locksCamera&&g.tide.phase!=='fight'&&strafe<0:!g.roofs||strafe<0))city.cam.yaw+=strafe*dt*2.52
  if(abs(axis(2))>.05||abs(axis(3))>.05)city.cam.orbit(axis(2)*680*dt,axis(3)*470*dt)
  city.cam.reverse=this.keys.has('KeyC')
  const jump=this.pressJump
  return {fire:!!(this.get('KeyJ')||g.tide?.phase==='fight'&&button(7)),gas:g.duel||g.relay||g.roofs||g.tide?clamp(gas-axis(1),-1,1):gas,steer,lift,strafe,brake:!!space&&g.p.mode!=='heli',boost:shift,jump,view:city.cam.yaw}
 }
 // A render frame can be shorter than a simulation step on a high-refresh
 // monitor. Keep the edge until physics has actually read it.
 consume(){this.pressJump=false}
}
