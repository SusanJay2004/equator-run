import {abs,clamp,max,min,round} from './math'
import {laneColors,mine,ShortCourse,swimTime} from './shortCourse'
export function swimKey(a:ShortCourse,k:string){
 if(k==='KeyV')a.camera=(a.camera+1)%4
 else if(k==='KeyJ'||k==='KeyA'||k==='ArrowLeft')a.hit('left')
 else if(k==='KeyK'||k==='KeyD'||k==='ArrowRight')a.hit('right')
 else if(k==='Space'||k==='Enter'||k==='KeyE')a.hit('push')
 else if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyL'||k==='KeyW'||k==='ArrowUp')a.boost()
 else return false
 return true
}

const part=(s:string)=>document.getElementById('aq'+s)!
function write(id:string,s:string){
 const el=part(id)
 if(el.textContent!==s)el.textContent=s
}
function button(k:string,key:string,s:string,id=''){
 return '<button type="button" data-key="'+k+'"'+(id?' id="aq'+id+'"':'')+'><kbd>'+key+'</kbd><span>'+s+'</span></button>'
}
const path=laneColors.map((n,i)=>'<div style="--cap:#'+n.toString(16).padStart(6,'0')+'" class="'+(i===mine?'aqMine':'')+'"><i id="aqLane'+i+'"></i></div>').join('')
const aim=(id:string,key:string,s:string)=>'<button id="aq'+id+'" type="button" data-key="Key'+key+'"><kbd>'+key+'</kbd>'+s+'</button>'

export class PoolHUD{
 root=document.getElementById('poolBoard')!
 constructor(){
  this.root.innerHTML='<header><strong id="aqPlace">3</strong><section><small id="aqName"></small><div class="aqPath">'+path+'</div></section>'+
   '<aside><b id="aqTime"></b><small id="aqMeters"></small></aside></header>'+
   '<nav class="aqNav">'+button('KeyF','F','离场')+button('KeyV','V','视角')+button('KeyR','R','重开')+button('Escape','Esc','暂停')+'</nav>'+
   '<div class="aqPower"><aside><small id="aqSpeed"></small><strong id="aqEnergy"></strong></aside><div><b id="aqTank"></b></div>'+
    button('KeyL','L','开启冲刺','Effort')+'</div>'+
   '<div id="aqBill"><strong id="aqSignal"></strong><small id="aqInfo"></small></div>'+
   '<footer>'+aim('Left','J','左划')+'<section id="aqTrack"><small id="aqLast"></small><div class="aqStrip"><i></i><b id="aqBeat"></b></div>'+
    '<strong id="aqTell"></strong></section>'+aim('Right','K','右划')+'</footer>'+
   '<section id="aqLaunch">'+button('Space','空格','就位','Push')+'</section>'
 }
 active(on:boolean){this.root.hidden=!on}
 show(a:ShortCourse,touch:boolean){
  this.active(true)
  const m=a.me,stand=a.mode==='stand',count=a.mode==='count',fin=!!m.finish,go=!m.ready&&!stand&&!count
  this.root.classList.toggle('aqTouch',touch)
  const waiting=a.waiting,mark=a.atWall,wall=mark||m.turn>0
  const distance=a.distance
  write('Name',a.event.label+'　'+(m.lap+1)+' / '+a.event.lengths+' 趟')
  write('Place',waiting?'03':String(a.place))
  part('Place').dataset.desc=waiting?'泳道':'名次'
  write('Meters',m.path.toFixed(1)+' m')
  write('Time',swimTime(m.finish||a.time).replace('—','00.00'))
  for(const q of a.field)part('Lane'+q.id).style.transform='scaleX('+clamp(q.path/distance,.006,1).toFixed(4)+')'
  write('Speed',m.velocity.toFixed(1)+' m/s')
  write('Energy',round(m.energy*100)+'%')
  part('Tank').style.background=m.spent||m.energy<.21?'#ff8264':m.gas?'#ffcf4d':''
  part('Tank').style.transform='scaleX('+m.energy.toFixed(4)+')'
  part('Effort').toggleAttribute('disabled',m.spent||fin)
  part('Effort').classList.toggle('aqOn',m.gas)
  const label=m.spent?'恢复中':m.gas?'切回巡航':'开启冲刺'
  const opt=part('Effort').lastElementChild!
  if(opt.textContent!==label)opt.textContent=label
  const ready=go&&!a.falseStart
  part('Bill').hidden=!waiting&&!fin
  if(waiting||fin){
   write('Signal',fin?'第 '+a.place+' 名':stand?a.event.name:a.falseStart?'抢跳':count?String(a.count):'起跳！')
   write('Info',fin?swimTime(m.finish)+' 秒':stand?'你在第 3 道，黄色泳帽':a.falseStart?'延迟出发':count?'等发令声再起跳':touch?'点下方起跳':'快按空格')
   part('Bill').dataset.mood=ready?'go':a.falseStart?'bad':''
  }
  const launch=waiting||wall
  this.root.classList.toggle('aqStart',launch)
  this.root.classList.toggle('aqDone',fin)
  part('Launch').hidden=!launch||fin
  const push=part('Push'),p=push.lastElementChild!
  const word=stand?'就位':count||go?'起跳':m.turn>0?'转身':m.push?'准备蹬壁':mark?'蹬壁':''
  if(p.textContent!==word)p.textContent=word
  push.classList.toggle('aqHot',ready||mark&&!m.push&&a.wallIn<=.406)
  push.classList.toggle('aqNext',stand||mark&&!m.push)
  const next=a.next
  const catchNow=m.catching&&m.dive>=.941
  const on=m.gap<.286||wall
  const heat=catchNow&&abs(next)<=.127&&!on
  const pulling=!launch&&!fin&&m.ready&&m.dive>=.54&&!on
  const early=pulling&&(!catchNow||next>.127)
  const left=a.side==='left'
  for(const id of ['Left','Right']){
   const here=pulling&&(left===(id==='Left'))
   part(id).classList.toggle('aqNext',here)
   part(id).classList.toggle('aqHot',here&&!early)
  }
  const message=a.flash>0?a.last:stand?'J 左划　K 右划　L 冲刺':fin?'触壁':count?'预备':m.spent?'先缓一缓':m.gas?'冲刺中':'巡航中'
  write('Last',stand&&touch?'左右交替　看准绿灯':message)
  part('Last').dataset.mood=!stand&&a.flash&&a.pin>0?'go':!stand&&a.flash&&a.pin<0?'bad':''
  const phrase=left?'左划':'右划'
  write('Tell',stand?'见绿灯再按':count?'暂时别按':go?'出发':fin?'完成比赛':m.turn>0?'翻身中':mark?
   m.push?'已准备':a.wallIn<=.406?'现在蹬壁':'准备蹬壁':on?'冲线':!catchNow?'滑行 · 准备'+phrase:(early?'准备':heat?'现在':'快')+phrase)
  const t=waiting?count?(a.time+3.33)/3.33:go?1:0:wall?m.turn>0?1:clamp(1-a.wallIn*.761):clamp(1-next/max(.495,m.period))
  part('Beat').style.left=(min(1,t)*100).toFixed(1)+'%'
  part('Track').classList.toggle('aqFlag',heat||mark&&a.wallIn<=.406||ready)
 }
}
