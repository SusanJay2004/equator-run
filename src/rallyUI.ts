import {clamp,round} from './math'
import type {Rally} from './rally'
import {shotName} from './shuttle'

const el=(n:string)=>document.getElementById('rb'+n)!
const write=(n:string,t:string)=>{if(el(n).textContent!==t)el(n).textContent=t}
const key=(k:string,code:string,t:string)=>'<button type="button" data-key="'+k+'"><kbd>'+code+'</kbd>'+t+'</button>'
const stroke=(i:string,k:string,t:string)=>'<button id="rb'+i+'" type="button" data-key="'+k+'"><kbd>'+t+'</kbd>'+shotName[i as keyof typeof shotName]+'</button>'
function side(i:number){
 return '<section><div><small id="rbWho'+i+'"></small><i><b id="rbBar'+i+'"></b></i></div><strong id="rbScore'+i+'"></strong></section>'
}
export class RallyHUD{
 root=document.getElementById('rallyBoard')!
 constructor(){
  this.root.innerHTML='<header>'+side(0)+'<aside><small id="rbPlace"></small><b id="rbRun"></b></aside>'+side(1)+'</header>'+
   '<nav class="rbOpt">'+key('KeyF','F','离场')+key('KeyV','V','镜头')+key('KeyQ','Q','跑位')+key('Escape','Esc','暂停')+'</nav>'+
   '<aside class="rbStats"><b id="rbSpeed"></b><small id="rbWind"></small></aside>'+
   '<aside class="rbCouch" id="rbCouch"><b>玩家二</b><span>方向键瞄准</span><span>1 高远　2 吊球　3 扣杀</span></aside>'+
   '<section id="rbPoint"><small id="rbCause"></small><b id="rbResult"></b></section>'+
   '<footer><nav class="rbAim">'+key('KeyA','A','左')+key('KeyW','W','深')+key('KeyS','S','短')+key('KeyD','D','右')+'</nav>'+
   '<section class="rbTiming"><small id="rbCue"></small><strong id="rbAction"></strong><div id="rbBar"><i></i><b></b></div></section>'+
   '<nav class="rbAct">'+stroke('clear','KeyJ','J')+stroke('drop','KeyK','K')+stroke('smash','KeyL','L')+'</nav>'+
   '<nav id="rbFilm">'+key('KeyT','T','回放')+key('Enter','↵','继续')+'</nav></footer>'
 }
 active(on:boolean){this.root.hidden=!on}
 show(a:Rally,touch:boolean){
  this.active(true)
  const serving=a.phase==='serve',score=a.phase==='point',inPlay=a.phase==='play'
  const local=a.receiver===0||a.pair
  const o=a.orders[a.receiver],second=a.receiver===1&&a.pair
  const actor=second?'玩家二':a.pair?'玩家一':'你'
  this.root.classList.toggle('rbPair',a.pair)
  this.root.classList.toggle('rbPause',score)
  this.root.classList.toggle('rbTouch',touch)
  const name=[a.pair?'玩家一':a.user,a.opponent]
  for(const j of [0,1]){
   write('Who'+j,(a.server===j?'●　':'')+name[j])
   write('Score'+j,String(a.score[j]))
   el('Bar'+j).style.width=round(a.players[j].energy*100)+'%'
  }
  write('Place',a.skill.court)
  write('Run',a.review>=0?'慢动作':a.count?a.count+' 拍':a.target+' 分制')
  write('Wind',(a.wind<0?'← ':'→ ')+Math.abs(a.wind).toFixed(1)+' m/s　'+(a.manual?'手动跑位':'自动跑位'))
  write('Speed',a.velocity?(a.lastPerfect?'好球　':'')+shotName[a.stroke]+'　'+a.velocity+' km/h':'发球方 ●')
  el('Point').hidden=!score||a.replay
  el('Film').hidden=!score
  if(score){
   write('Cause',a.cause+'　 /　 '+a.count+' 拍')
   write('Result',a.banner)
  }
  const f=a.plan
  const out=f?.judge(a.hitter)==='out'
  let tip='',action='',amount=0
  if(a.replay){
   tip='慢动作回放';action=touch?'点回放返回':'按 T 返回';amount=a.share
  }else if(score){
   tip=a.finishing?'比赛结束':a.score[0]>=a.target-1&&a.score[0]===a.score[1]?'平分 · 领先两分或先到 '+(a.target+2)+' 分':'下一球'
   action=a.finishing?'查看赛果':a.banner.replace('得分','发球')
  }else if(serving){
   tip=second?'1 高远 / 2 短发　·　发对角线':local?(touch?'选高远或吊球':'J 高远 / K 短发　·　发对角线'):a.opponent+'发球'
   action=local?actor+'发球':'准备接发球'
  }else if(!local){
   tip=a.lastPerfect?'击球精准':a.manual?'移动回中场':'自动回位'
   action='对手接球'
  }else{
   const left=a.due
   amount=clamp(1-left/(f?.meet||1))
   tip=out?'预计出界 · 可让球':a.power>1.881?'高球 · 可以扣杀':'低球 · 推荐高远或吊球'
   if(second)tip='1 高远　2 吊球　3 扣杀'
   const chosen=o?(o.x>.25?'右':o.x<-.25?'左':'中')+(o.z>.38?'深':o.z<-.38?'短':'')+' · '+shotName[o.kind]:'选一拍'
   action=(a.pair?actor+'　':left<.22&&left>-.043?'现在　':'')+chosen
  }
  write('Cue',tip);write('Action',action)
  el('Bar').style.setProperty('--until',100*amount+'%')
  el('Bar').classList.toggle('rbGold',inPlay&&local&&a.due<.214&&a.due>-.038)
  for(const k of ['clear','drop','smash']){
   el(k).classList.toggle('picked',a.receiver===0&&o?.kind===k)
  }
 }
}
