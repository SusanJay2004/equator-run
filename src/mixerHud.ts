import covers from '../assets/club-sleeves.webp'
import {crate,audible,voices,type NightSet} from './nightSet'
import {icon} from './sg/client/icons'
import {pad} from './math'
const angles=['导播','肩后','舞池','双盘','正面','舞台','俯拍']
const sleeve=(id:number)=>'<i class="qSleeve" style="--record:'+crate[id].color+';background-position:'+id%3*50+'% '+Math.floor(id/3)*50+'%"></i>'
const layers=['光晕','螺旋','星环','光栅']
const copy=(s:string)=>voices.reduce((a,v,i)=>a.replace(v,layers[i]),s)
 .replace('声部','图层').replace('静音','隐藏').replace('接歌','切换')
 .replace('军鼓','流光').replace('反卷','反转').replace('铜锣','光爆').replace('收音','结束')
const button=(a:string,label:string,cl='',id='')=>'<button type="button" data-action="mx-'+a+'" class="'+cl+'"'+
 (a.startsWith('pad')?' data-key="'+['','Space','KeyX','KeyC'][Number(a.at(-1))]+'"':'')+(id?' id="'+id+'"':'')+'>'+label+'</button>'
const get=(id:string)=>document.getElementById('mx'+id)!
const label=(id:string,s:string)=>{
 const el=get(id)
 if(el&&el.textContent!==s)el.textContent=s
}
const plate=(side:string)=>'<div class="mxPlatter '+side+'" id="mxPlate'+side+'"><i id="mxArt'+side+'"></i>'+
 '<div><small id="mxTop'+side+'"></small><b id="mxTitle'+side+'"></b></div></div>'
const accentKeys=['Q','W','E','R']
const surface=(m:NightSet)=>{
 const replay=m.mode==='replay'
 const top='<header><div class="mxBug"><b>QUAY</b><small>96.2　/　'+(replay?'PLAY':m.mode==='requests'?'LIVE':'REC')+'</small></div>'+
  '<div class="mxPrompt" id="mxPrompt"><div id="mxTarget"></div><div class="mxLead"><small id="mxRound"></small>'+
  '<b id="mxAsk"></b><div class="mxRoundLine" id="mxLine"></div></div><span id="mxPoints"></span></div>'+
  '<div class="mxKeys">'+button('cam',icon('camera')+'<span id="mxAngle"></span>','mxSoft')+button('clean','<span>H</span>'+'取景','mxSoft','mxClean')+
  button('pause','Ⅱ','mxSoft','mxPause')+'</div></header>'
 const footer='<div class="mxUnit">'+
  '<div class="mxInstruments"><div class="mxStems">'+layers.map((v,i)=>button('stem'+i,'<kbd>'+accentKeys[i]+'</kbd>'+v,'','mxStem'+i)).join('')+'</div>'+
  '<div class="mxCross">'+plate('A')+'<div class="mxSlider">'+button('left','A','mxCrossKey','mxLeft')+
   '<input type="range" min="0" max="16" step="1" id="mxFader" aria-label="左右灯片混合比例" data-setting="cross" '+(replay?'disabled':'')+'>'+
  button('right','D','mxCrossKey','mxRight')+'</div>'+plate('B')+'</div>'+
  '<div class="mxPads">'+button('pad2','<kbd>X</kbd>反转','','mxFX2')+button('pad1','<kbd>空格</kbd>加花','','mxFX1')+button('pad3','<kbd>C</kbd>光爆','','mxFX3')+'</div></div>'+
  '<div class="mxCrate">'+crate.map((q,i)=>button('cue'+i,sleeve(i)+'<span>'+(i+1)+'</span><small>'+q.name+'</small>','mxCover','mxRec'+i)).join('')+'</div></div>'
 const rail='<div class="mxMeter"><small id="mxClock"></small><div id="mxPulse">'+Array.from({length:16},(_,i)=>'<i id="mxBeat'+i+'"></i>').join('')+
  '</div><small>120 BPM</small></div>'
 const tips='<div class="mxEvent"><div id="mxBanner"></div></div>'
 const finish=m.mode==='studio'?button('end','F　完成本节','mxEnd','mxEnd'):''
 return top+tips+'<footer>'+finish+rail+footer+'</footer><i class="mxTotal" id="mxTotal"></i>'
}
export function mixKey(m:NightSet,k:string){
 if(k==='Escape'||k==='Tab')return 'pause'
 if(k==='KeyV')return 'cam'
 if(k==='KeyH')return 'clean'
 if(k==='KeyF')return m.mode==='studio'?'end':'pause'
 if(/^(Digit|Numpad)[1-9]$/.test(k))return 'cue'+(Number(k.at(-1))-1)
 const stem=accentKeys.findIndex(v=>'Key'+v===k)
 if(stem>=0)return 'stem'+stem
 if(k==='KeyA')return 'left'
 if(k==='KeyD')return 'right'
 if(k==='Space'||k==='KeyZ')return 'pad1'
 if(k==='KeyX')return 'pad2'
 if(k==='KeyC')return 'pad3'
 if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown'){
  const n=k==='ArrowUp'?-3:k==='ArrowDown'?3:k==='ArrowLeft'?-1:1
  return 'cue'+(m.selected+n+9)%9
 }
}
export function mixAction(m:NightSet,id:string){
 const n=Number(id.at(-1))
 if(id.startsWith('cue'))m.cue(n)
 if(id.startsWith('stem'))m.toggle(n)
 if(id.startsWith('pad'))m.accent(n)
 if(id==='cam')m.camera=(m.camera+1)%angles.length
 if(id==='clean')m.clean=!m.clean
 if(id==='left'||id==='right')m.fade(id==='right')
 if(id==='end')m.endBar()
}
function recordArt(id:string,track:number){
 const el=get(id)
 if(el.dataset.cover!==String(track)){el.dataset.cover=String(track);el.innerHTML=sleeve(track)}
}
const time=(v:number)=>pad(v/60)+':'+pad(v%60)
export class MixerHUD{
 private m?:NightSet
 hide(){
  const e=get('Board')
  if(!e.hidden){e.hidden=true;e.replaceChildren();this.m=undefined}
 }
 show(m:NightSet,silent:boolean){
  const el=get('Board'),v=m.control,requests=m.mode==='requests',track=audible(m.onAir)
  if(this.m!==m||el.hidden){
   el.style.setProperty('--sleeves','url("'+covers+'")')
   el.innerHTML=surface(m);el.hidden=false;this.m=m
   el.classList.toggle('mxListen',m.mode==='replay')
   const fader=get('Fader') as HTMLInputElement
   fader.addEventListener('input',()=>m.move(+fader.value))
   fader.addEventListener('change',()=>fader.blur())
   if(m.mode==='replay')for(const btn of el.querySelectorAll<HTMLButtonElement>('.mxUnit button'))btn.disabled=true
  }
  el.classList.toggle('mxClean',m.clean)
  const target=m.quiet?'B':'A',later=m.beat%16>=7.72
  label('Angle',angles[m.camera]+' · V')
  label('Clock',time(m.seconds)+' / '+time(m.end))
  label('Round',requests?'接力 '+(m.round+1)+' / 8　 ·　'+crate[m.requested].name:m.mode==='replay'?'现场回放　/　QUAY 96.2':'自由调光　/　双台')
  const ask=!m.loaded?'选 '+(m.requested+1)+'　放入 '+target:!m.cross?'按 '+(m.quiet?'D':'A')+'　推到 '+target:m.synched?'加花命中　保持到换片':later?'踩拍按空格　加花':'接好　再等 '+Math.ceil(8-m.beat%16)+' 拍加花'
  label('Ask',requests?ask:crate[track].name+'　'+crate[track].genre)
  label('Points',requests?String(m.score):pad(Math.floor(m.step/16)+1))
  recordArt('Target',requests?m.requested:track)
  for(const side of ['A','B']){
   const right=side==='B',i=right?v.b:v.a
   recordArt('Art'+side,i)
   label('Title'+side,crate[i].name)
   label('Top'+side,side+' · '+((right?v.slider>8:v.slider<=8)?'LIVE':'CUE'))
   get('Plate'+side).classList.toggle('mxOn',right?v.slider>8:v.slider<=8)
   get(right?'Right':'Left').classList.toggle('aim',requests&&side===target&&m.loaded&&!m.cross)
  }
  for(let i=0;i<16;i++){
   const p=get('Beat'+i)
   p.classList.toggle('now',i===Math.floor(m.beat)%16)
   p.classList.toggle('played',i<Math.floor(m.beat)%16)
  }
  const strength=(1-m.beat%1)**3
  get('Pulse').style.setProperty('--tick',String(strength))
  get('Prompt').classList.toggle('ok',m.synched||m.loaded&&m.cross)
  get('Line').style.transform='scaleX('+(1-m.beat%16/16)+')'
  get('Total').style.transform='scaleX('+m.seconds/m.end+')'
  for(let i=0;i<4;i++)get('Stem'+i).classList.toggle('active',!!(v.stems&1<<i))
  for(let i=0;i<9;i++){
   const btn=get('Rec'+i)
   btn.classList.toggle('ask',i===m.requested)
   btn.classList.toggle('air',i===track)
   btn.classList.toggle('cued',i===m.selected)
  }
  for(let i=1;i<=3;i++)get('FX'+i).classList.toggle('strike',m.onAir.fill===i)
  get('FX1').classList.toggle('aim',requests&&later&&m.cross&&m.loaded&&!m.synched)
  const fader=get('Fader') as HTMLInputElement
  if(fader.value!==String(v.slider))fader.value=String(v.slider)
  label('Banner',silent?'无声灯光演出':m.until>m.seconds?copy(m.message):'')
  if(m.mode==='studio'){
   const b=get('End') as HTMLButtonElement
   b.disabled=!m.canEnd
   label('End',m.canEnd||m.seconds<2?'F　完成本节':'正在收尾')
  }
 }
}
