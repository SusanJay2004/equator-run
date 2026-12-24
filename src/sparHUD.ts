import type {Sparring} from './spar'
import {clamp} from './math'

const el=(s:string)=>document.getElementById(s)!
const label=(id:string,v:string)=>{const e=el(id);if(e.textContent!==v)e.textContent=v}
function tile(k:string,title:string,code:string,extra=''){
 return '<button type="button" class="martialKey '+extra+'" data-spar="'+k+'"><kbd>'+code+'</kbd>'+title+'</button>'
}
export class SparHUD{
 private root=el('sparBoard')
 constructor(){
  const vs=(side:string)=>
   '<div class="martialName" id="sparName'+side+'"></div><div class="martialHealth"><b id="sparHP'+side+'"></b></div><div class="martialStamina"><b id="sparBody'+side+'"></b></div><span class="sparSub" id="sparSub'+side+'"></span>'
  this.root.innerHTML='<header><section>'+vs('A')+'</section><aside><small id="sparRound"></small><b id="sparTimer"></b></aside><section>'+vs('B')+'</section></header>'+
   '<div id="sparCall"><small></small><b></b></div><div id="sparCue"><strong id="attackLabel"></strong><i><b id="attackMeter"></b></i></div>'+
   '<div id="sparFlash"></div><div id="sparLesson"></div>'+
   '<button class="sparPause" data-action="jobs" aria-label="暂停切磋">Ⅱ</button>'+
   '<footer><section class="martialWalk">'+tile('KeyA','绕左','A')+tile('KeyS','后撤','S')+tile('KeyW','前进','W')+tile('KeyD','绕右','D')+'</section>'+
   '<section id="sparEnergy"><span id="sparPoints"></span><div><b id="sparCharge"></b></div><small id="sparQi"></small></section>'+
   '<section class="martialAct">'+tile('ShiftLeft','闪身','Shift')+tile('Space','格挡','空格','parry')+tile('KeyJ','冲拳','J')+tile('KeyK','侧踢','K')+tile('KeyE','推掌','E','palm')+'</section></footer>'
 }
 active(on:boolean){this.root.hidden=!on}
 update(s:Sparring,player='林 岚'){
  this.active(true)
  const bar=(id:string,f:number)=>{el(id).style.transform='scaleX('+clamp(f)+')'}
  label('sparNameA',player);label('sparNameB',s.opponent.name)
  bar('sparHPA',s.me.hp/100);bar('sparHPB',s.foe.hp/s.foe.capacity)
  bar('sparBodyA',s.me.stamina*.01);bar('sparBodyB',s.foe.stamina*.01)
  bar('sparCharge',s.me.charge*.01)
  label('sparSubA','精准格挡 '+s.parries+'　·　闪身 '+s.evades)
  label('sparSubB',s.learned?'已识破'+s.learned+'　换招！':s.opponent.style)
  label('sparTimer',String(Math.ceil(s.time)).padStart(2,'0'))
  label('sparRound','回合　'+(1+s.level)+' / 3')
  label('sparPoints',s.score.toLocaleString('en-US')+' 分')
  const charged=s.me.charge===100
  this.root.classList.toggle('charged',charged)
  label('sparQi',charged?'气已满　·　双推掌':'气　'+s.me.charge+' / 100')
  const call=el('sparCall')
  call.hidden=s.active||s.done
  if(!call.hidden){
   const win=s.passed>s.level
   const sub=s.intro>0?'瑞声会馆　/　南拳擂台':s.summary
   const head=s.intro>0?(s.intro<.55?'起势':s.opponent.name+'　·　'+s.opponent.style):win?(s.level===2?'三战全胜':'胜出'):'再接再厉'
   if(call.children[0].textContent!==sub)call.children[0].textContent=sub
   if(call.children[1].textContent!==head)call.children[1].textContent=head
  }
  const incoming=s.telegraph
  el('sparCue').hidden=!incoming
  if(incoming){
   label('attackLabel',incoming.left<=.193?'格挡！':'对方 · '+incoming.text)
   el('sparCue').classList.toggle('now',incoming.left<=.193)
   bar('attackMeter',1-incoming.left/incoming.total)
  }
  const flash=el('sparFlash')
  flash.hidden=s.noticeTime<=0||!s.active
  if(!flash.hidden){
   label('sparFlash',s.flash)
   flash.dataset.mode=s.noticeKind
   flash.style.opacity=String(clamp(s.noticeTime*7.2))
   flash.style.transform='translate(-50%,'+(-.46+clamp(s.noticeTime)*1.42)+'em)'
  }
  label('sparLesson',s.learned?'对手已经识破'+s.learned+'，换一种招式':s.me.counter>0?'对手露出破绽 · 立即反击':s.me.stamina<12?'后撤片刻，恢复体力':s.level===0?'金色提示亮起时格挡，可打断对手':s.level===1?'别重复同一招 · 闪身后接侧踢':'格挡会消耗体力 · 气满时推掌破防')
 }
}
