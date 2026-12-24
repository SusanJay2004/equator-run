import type {Game} from './game'
import {scoreString,pinGoal} from './pins'

const tap=(key:string,cap:string,legend:string,cls='')=>
 '<button class="'+cls+'" data-action="pin-'+key+'"><span>'+cap+'</span><kbd>'+legend+'</kbd></button>'
const hold=(key:string,cap:string,legend:string,cls:string)=>
 '<button class="'+cls+'" data-key="'+key+'"><span>'+cap+'</span><kbd>'+legend+'</kbd></button>'

const html='<section class="piScore">'+
  '<small>AMBER MILE　 /　 03</small><h1>一角钟摆</h1>'+
  '<div class="piDigits">0</div><div class="piBest"></div>'+
  '<div class="piBalls"></div><div class="piCoil"><i></i></div><p class="piPlay"></p></section>'+
 '<section class="piHelp"><nav>'+tap('KeyV','视角','V')+tap('Escape','暂停','Esc')+'</nav>'+
 '<div class="piHint"><small>JACKPOT</small><div class="piLamps"><b>A</b><b>B</b><b>C</b></div><div class="piTargets"><i></i><i></i><i></i><i></i></div>'+
 '<p class="piTask"></p><strong class="piTimer"></strong></div></section>'+
 '<div class="piLeft">'+hold('KeyA','左挡板','A','piBat')+'</div>'+
 '<div class="piRight">'+hold('Space','蓄力发射','空格','piDraw')+hold('KeyX','晃台','X','piNudge')+hold('KeyD','右挡板','D','piBat')+'</div>'+
 '<section class="piStop"><article><small>AMBER MILE　 /　 PINBALL</small><h2></h2><b></b><p></p><nav>'+
 tap('Escape','继续','Esc','piResume')+tap('KeyR','再玩一局','R','piReplay')+tap('KeyF','回街机厅','F','piLeave')+'</nav></article></section>'

export class PinHUD{
 root=document.createElement('div')
 constructor(){
  const c=this.root
  c.hidden=true;c.id='pinBoard';c.innerHTML=html
  document.body.append(c)
 }
 private at=(s:string)=>this.root.querySelector<HTMLElement>('.pi'+s)!
 private label=(s:string,t:string)=>{
  const e=this.at(s)
  if(e.textContent!==t)e.textContent=t
 }
 hide(){this.root.hidden=true}
 show(g:Pick<Game,'pins'|'profile'|'paidAtPins'>){
  const a=g.pins!,b=g.profile.pins
  const r=this.root
  r.hidden=false
  const stopped=a.pause||a.over
  if(r.dataset.phase!==a.phase)r.dataset.phase=a.phase
  this.at('Stop').hidden=!stopped
  this.label('Digits',scoreString(a.score))
  this.label('Best','最高 '+scoreString(b.best)+'　目标 '+scoreString(pinGoal))
  this.label('Balls','第 '+a.ball+' / 3 球　 ×'+a.level+(a.focus>0?'　精准 ×2':''))
  this.at('Coil i').style.transform='scaleX('+a.coil+')'
  this.label('Play',a.labelTime>0?a.message:a.ready?'按住蓄力，松开发射':a.warning>1.54?'再晃就要锁台了':a.save>0?'开球保护　'+a.save.toFixed(1)+' 秒':a.coil<.58?'挡板回充中':'等球落下，再拨挡板')
  for(const [s,mask] of [['Lamps',a.lights],['Targets',a.targets]] as const){
   const lamps=this.at(s).children
   for(let i=0;i<lamps.length;i++)lamps[i].classList.toggle('lit',!!(mask>>i&1))
  }
  this.label('Task',a.tilt?'晃台过度，挡板锁定':a.lock?'钟门已开！打进金环':a.orbs.length>1?'金阶多球　×'+a.orbs.length:'点亮三盏钟灯或四块铜片，再打进金环。')
  const timer=a.tilt||a.lock||a.multiball
  this.label('Timer',timer>0?timer.toFixed(1)+' s':a.jackpots?'金环　×'+a.jackpots:'')
  this.at('Draw').hidden=!a.ready
  this.at('Nudge').hidden=a.ready
  this.at('Draw').style.setProperty('--pull',Math.round(a.charge*100)+'%')
  this.label('Draw span',a.charged?Math.round(a.charge*100)+'%　松开':'蓄力发射')
  if(stopped){
   this.at('Resume').hidden=a.over;this.at('Replay').hidden=!a.over
   this.label('Stop h2',a.over?(a.score>=pinGoal?'金阶高手':'三球终场'):'暂停')
   this.label('Stop b',scoreString(a.score)+' 分'+(a.over?'　 + S$ '+scoreString(g.paidAtPins):''))
   this.label('Stop p',a.over?'精准击回 '+a.perfect+' 次，金阶多球 '+a.jackpots+' 次。最高连击 '+a.bestCombo+'。':
    '按住发射键蓄力，松开出球。用左右挡板击回弹珠，单侧精准击回可短时翻倍。点亮 ABC 或集齐四块铜片后，18 秒内打进金环开启多球。过度晃台会锁住挡板。')
  }
 }
}
