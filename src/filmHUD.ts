import {abs,clamp,pad,round} from './math'
import {call,slate} from './marquee'
import type {Matinee} from './matinee'

const stamp=(t:number)=>pad(t/60)+':'+pad(t%60)
const title=(s:string)=>document.getElementById('rv'+s)!
function put(k:string,t:string){const e=title(k);if(e.textContent!==t)e.textContent=t}
const key=(cmd:string,name:string,k:string,id='')=>'<button data-key="'+cmd+'" type="button"'+(id?' id="rv'+id+'"':'')+'><kbd>'+k+'</kbd><b>'+name+'</b></button>'
const views=[['追浪','水线','高位'],['追车','贴地','高位'],['导播','摇臂','全景']]
const replayLenses=[['自动剪辑','跟拍','侧拍','迎面','俯拍'],['自动剪辑','跟拍','侧拍','迎面','俯拍'],['自动剪辑','全景','摇臂','独奏者','主唱']]
const pct=(n:number)=>50+clamp(n,-1,1)*50+'%'
function fix(n:number){return Math.max(0,n).toFixed(1)}
export function filmKey(f:Matinee,k:string){
 if(f.recording)return
 if(k==='KeyV')f.view()
 else if(k==='Space'||k==='Enter'||k==='KeyE')f.tap()
 else if(f.replay){
  if(k==='ArrowLeft'||k==='KeyA')f.stepClip(-1)
  else if(k==='ArrowRight'||k==='KeyD')f.stepClip(1)
  else if(k==='KeyH')f.clean=!f.clean
 }else if(f.onStage&&['KeyJ','KeyK','KeyL'].includes(k))f.tap(['KeyJ','KeyK','KeyL'].indexOf(k))
}
export class FilmHUD{
 root=document.getElementById('filmBoard')!
 private track?:Matinee
 private handle=-1
 constructor(){
  this.root.innerHTML='<div class="rvLetter"></div><header><div><i></i><strong id="rvId"></strong><small id="rvMeta"></small></div>'+
  '<nav>'+key('KeyV','视角','V','View')+key('KeyP','拍照','P','Photo')+key('KeyR','重拍','R','Reset')+key('KeyH','隐藏','H','Clean')+key('KeyF','退出','F','Leave')+'</nav>'+
  '<div><strong id="rvStars"></strong><small id="rvNumbers"></small></div></header>'+
  '<div id="rvSplash"><small id="rvTag"></small><strong id="rvFilm"></strong><b id="rvHint"></b></div>'+
  '<div class="rvReport"><strong id="rvGrade"></strong><small id="rvCount"></small></div>'+
  '<footer><div class="rvSpeed">'+key('KeyS','减速','S')+key('KeyW','加速','W')+'</div>'+
  '<section><div class="rvBand"><b id="rvAction"></b><span id="rvHold"></span><small id="rvStep"></small></div>'+
  '<div id="rvStrip"><b id="rvLeft">A</b><b id="rvRight">D</b><section id="rvLane"><i id="rvTarget"></i><i id="rvNext"></i><i id="rvPin"></i></section></div>'+
  '<small id="rvHow"></small></section>'+key('Space','动作','空格','Key')+'</footer>'+
  '<div id="rvPlayback">'+key('ArrowLeft','向前','←','Back')+key('Space','暂停','空格','Pause')+key('ArrowRight','向后','→','NextBtn')+'</div>'+
  '<div id="rvStatus"></div>'+key('KeyH','显示','H','Reveal')+'<div id="rvTime"></div>'
  const strip=title('Strip')
  strip.addEventListener('pointerdown',e=>{
   e.preventDefault();this.handle=e.pointerId;strip.setPointerCapture(e.pointerId);this.seek(e.clientX)
  })
  strip.addEventListener('pointermove',e=>{if(e.pointerId===this.handle)this.seek(e.clientX)})
  for(const name of ['lostpointercapture','pointercancel','pointerup'])strip.addEventListener(name,()=>{this.handle=-1})
 }
 private seek(x:number){
  const a=this.track
  if(!a||a.replay)return
  const box=title('Lane').getBoundingClientRect()
  if(box.width>0)a.aim=clamp((x-box.left)/box.width*2-1,-1,1)
 }
 active(show:boolean){
  this.root.hidden=!show
  if(!show){this.track=undefined;this.handle=-1}
 }
 show(f:Matinee,touch:boolean){
  const change=f!==this.track
  if(change){
   this.track=f
   this.handle=-1
   this.root.style.setProperty('--ink',f.film.ink)
   put('Id',f.film.title)
   put('Tag',f.replay?(f.version==='trail'?'精彩剪辑':'全片回放')+'　·　私映厅':f.film.star+'　/　'+f.film.trip)
   put('Film',f.film.name)
   put('Stars','')
   put('Left',touch?'◂':'A');put('Right',touch?'▸':'D')
   title('Back').querySelector('b')!.textContent=f.version==='trail'?'前一镜':'退 4 秒'
   title('NextBtn').querySelector('b')!.textContent=f.version==='trail'?'后一镜':'进 4 秒'
  }
  const root=this.root
  root.hidden=false
  root.classList.toggle('isTouch',touch)
  root.classList.toggle('rvReplay',f.replay)
  root.classList.toggle('rvClean',f.clean)
  root.classList.toggle('rvWriting',f.recording)
  root.classList.toggle('rvRoof',f.onStage)
  root.classList.toggle('rvIntro',f.first)
  const view=f.replay?replayLenses[f.id][f.director]:views[f.id][f.camera]
  const text=title('View').querySelector('b')!
  if(text.textContent!==view)text.textContent=view
  const name=f.version==='live'?'拍摄':f.version==='trail'?'短片':'全片'
  put('Meta',name+'　'+stamp(f.elapsed)+' / '+stamp(f.limit))
  title('Time').style.width=f.progress*100+'%'
  if(f.first)put('Hint',f.replay?f.recording?'本机录制　·　F 取消':'空格暂停　·　V 切镜　·　H 隐藏':(touch?'拖动下方标尺，跟随提示做动作':f.film.tip)+'　'+Math.ceil(-f.clock))
  if(f.replay){
   put('Stars',f.paused?'已暂停':f.recording?'保存中':'放映中')
   put('Numbers',f.recording?'F 取消':view)
   const btn=title('Pause').querySelector('b')!,caption=f.paused?'继续':'暂停'
   if(btn.textContent!==caption)btn.textContent=caption
   put('Status',f.recording?'正在本机保存 '+round(f.progress*100)+' %　·　F 取消':'')
   return
  }
  const q=f.current,key=title('Key'),letter=key.querySelector('b')!
  const inLane=q&&abs(f.bias-q.lane)<f.margin
  const delta=q?q.t-f.clock-(q.hold||0):7
  const open=!!q&&delta<(q.hold?.17:f.window*.62)
  const next=f.script[f.cursor+1]
  const perfect=f.mood>=95,past=f.last,action=q&&call[q.cue]
  const late=!!q&&delta<0
  const wait=f.onStage?'切镜':q?.hold?'按住':'点按'
  const prompt=f.first?'开拍':q?open?wait:'准备':'收工'
  if(letter.textContent!==prompt)letter.textContent=prompt
  root.classList.toggle('rvAligned',!!inLane)
  root.classList.toggle('rvHit',!!inLane&&open)
  root.classList.toggle('rvStart',!!open)
  root.classList.toggle('rvFaded',!q)
  root.classList.toggle('rvMiss',f.mood===0)
  root.classList.toggle('rvShowGrade',f.since<.937&&!f.first)
  const lane=q?.lane??0,l=clamp(lane-f.margin,-1,1),r=clamp(lane+f.margin,-1,1)
  const target=title('Target')
  target.style.left=pct((l+r)*.5)
  target.style.width=(r-l)*50+'%'
  target.style.setProperty('--mark',100*(lane-l)/(r-l)+'%')
  title('Next').hidden=!next
  if(next)title('Next').style.left=pct(next.lane)
  title('Pin').style.left=pct(f.bias)
  root.style.setProperty('--fill',clamp(f.readyHold)*100+'%')
  root.style.setProperty('--arc',clamp(1-Math.max(0,delta)/1.827)*360+'deg')
  put('Grade',past?(f.mood?(perfect?'精彩  ':'完成  ')+f.mood:'错过了'):'')
  put('Count',past?call[past.cue]+'　·　'+(f.combo?'连中 × '+f.combo:'下一镜继续'):'')
  put('Stars',round(f.earned/f.script.length)+' 分')
  put('Numbers','镜头 '+pad(f.cursor)+' / '+f.script.length)
  const direction=!q||inLane?'':q.lane<f.bias?'← ':'→ '
  put('Action',action?direction+action:'拍摄完成')
  put('Hold',!q?'':(q.hold&&open?'按住别松':(q.hold?'按住':f.onStage?'切镜':'点按')+(touch?'':' 空格')))
  put('Step',!q?'冲印中':open?(q.hold||!late?'现在！':'快！'):fix(delta)+' 秒')
  const help=touch?'拖动标尺对准色块':'A / D 对准色块'
  put('How',!q?'回戏院看片':help+(f.onStage?'　·　'+slate[q.slot]+(touch?'':'  '+['J','K','L'][q.slot]+' 也可切镜'):f.first?'　·　W 加速　S 减速':'　·　'+round(f.rate*100)+'%'))
 }
}
