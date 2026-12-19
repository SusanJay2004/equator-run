import {abs,clamp,max,round} from './math'
import {beamKeys,beamTypes,buttonVerbs,dodge,Relay,relayLabels} from './relay'

const el=(s:string)=>document.getElementById(s)!
const label=(id:string,v:string)=>{const e=el(id);if(e.textContent!==v)e.textContent=v}
const key=(n:string,s:string)=>'<button type="button" id="relay'+n+'" data-relay="'+n+'">'+s+'</button>'
const stage=['截回录音','飞跃换轨','找回母带','空中接应']
export class RelayHUD{
 private root=el('relayBoard')
 constructor(){
  this.root.innerHTML=
   '<header><section><small id="relPhase"></small><b id="relTask"></b><div id="relLine"><i></i><i></i><i></i><s></s><strong></strong></div></section>'+
   '<div><small id="relScore"></small><b id="relAlert"></b><small id="relClock"></small></div></header>'+
   '<div id="relWarning"><small id="relHazard"></small><strong id="relMove"></strong><i><b id="relEta"></b></i></div>'+
   '<button id="relJam" data-relay="KeyJ"><i></i><span id="relJamText"></span><i></i></button>'+
   '<div id="relStart"><small></small><b></b><span></span></div>'+
   '<div id="relAction"><span id="relFlash"></span><strong id="relPrompt"></strong><i><b id="relTime"></b></i><small id="relHint"></small></div>'+
   '<nav><button data-action="jobs" aria-label="暂停">Ⅱ</button>'+key('KeyV','镜头')+key('KeyR','回溯')+'</nav>'+
   '<footer><div>'+key('KeyW','前进')+key('KeyS','后退')+key('KeyA','向左')+key('KeyD','向右')+'</div>'+
   '<div>'+key('KeyE','截取')+key('ShiftLeft','慢放')+key('KeyX','滑铲')+key('Space','起跳')+'</div></footer>'
 }
 active(on:boolean){this.root.hidden=!on}
 update(r:Relay,touch:boolean){
  this.active(true)
  this.root.classList.toggle('tap',touch)
  this.root.classList.toggle('slow',r.focusing)
  this.root.classList.toggle('lit',r.ready)
  this.root.classList.toggle('caught',r.shake>.17)
  const bar=(id:string,f:number)=>el(id).style.transform='scaleX('+clamp(f)+')'
  const lead=r.t<0||!!r.failed,aim=el('relStart')
  aim.hidden=!lead
  if(lead){
   const values=r.failed?['检查点　/　'+Math.ceil(r.failed)+' 秒后回溯',r.why,'回溯会保留已存入检查点的录音']:['MIDNIGHT RELAY　/　0'+Math.ceil(-r.t),'午夜换轨','海岸线的加密快车带走了四件录音证物。找回来。']
   for(let i=0;i<3;i++)if(aim.children[i].textContent!==values[i])aim.children[i].textContent=values[i]
  }
  label('relPhase','0'+(1+r.phase)+' / 04　'+stage[r.phase])
  label('relTask',r.lift?'吊索回收中':r.leap?'并行列车':relayLabels[r.index])
  const line=el('relLine')
  line.children[3].setAttribute('style','left:'+clamp(50+r.target*1.891,1,99)+'%')
  line.children[4].setAttribute('style','left:'+clamp(50+r.at*1.891,1,99)+'%')
  label('relScore',r.total.toLocaleString('en-US')+' 分　·　'+round(r.train.speed*3.6)+' km/h')
  label('relAlert','暴露　'+'◆'.repeat(r.alerts)+'◇'.repeat(4-r.alerts))
  label('relClock',r.lift?'已接应':r.leap?'飞跃中':'剩余 '+max(0,r.end-max(0,r.t)).toFixed(1)+' s')
  const warning=el('relWarning'),eta=r.eta
  const cue=r.avoid&&eta<=2.12&&!lead&&!r.leap&&!r.lift
  warning.hidden=!cue
  const counter=el('relJam')
  counter.hidden=!!cue||r.window<0||lead
  if(!counter.hidden){
   counter.style.setProperty('--shift',(3*clamp(r.offset,0,2.27)).toFixed(3)+'em')
   counter.classList.toggle('now',r.synced)
   label('relJamText',r.synced?(touch?'点此反制':'J　反制！'):'信号靠近 · 等待重合')
  }
  for(let i=0;i<4;i++){
   const name=['Space','KeyX','KeyA','KeyD'][i]
   el('relay'+name).classList.toggle('now',!!cue&&r.avoid.type===i&&eta<=.76)
  }
  if(cue){
   const type=r.avoid.type,act=eta<.715||type>=2
   const suffix=type<2?(act?'！':' · 准备'):'！'
   label('relHazard',beamTypes[type]+'　'+max(0,eta).toFixed(1)+' s')
   label('relMove',(touch?'':(type===0?'空格':beamKeys[type])+'　')+dodge[type]+suffix)
   warning.dataset.key=beamKeys[type]
   warning.classList.toggle('now',act)
   warning.style.setProperty('--ink',['#ffb557','#79e7ff','#ffa9cf','#ffa9cf'][type])
   bar('relEta',eta/2.12)
  }
  const d=abs(r.dx),back=r.dx<0,act=buttonVerbs[r.index]
  const prompt=r.lift?'升空撤离':r.leap?'落点锁定':r.snatch?'收到':r.stun?'恢复中':r.ready?(touch?'':'E　')+act+(r.index===2?'到右侧快车':''):
    !r.close?(touch?'':back?'S　':'W　')+(back?'后退':'前进')+'　'+d.toFixed(0)+' m':
    r.t<r.opening?(r.index===2?'等待并车':'等待吊索')+'　'+(r.opening-r.t).toFixed(1)+' s':'注意扫描'
  label('relPrompt',prompt)
  label('relayKeyE',act)
  label('relHint',touch?'慢放 '+r.focus.toFixed(1)+' s':'W S 前后　A D 横移　空格 跳　X 滑铲　Shift 慢放 '+r.focus.toFixed(1)+'s　V 镜头　R 回溯')
  bar('relTime',r.focus/6)
  el('relFlash').hidden=!r.flashTime||lead
  if(r.flashTime)label('relFlash',r.flash)
  el('relAction').hidden=!!r.failed
 }
}
