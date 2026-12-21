import {clock,pad,clamp} from './math'
import {halfWindow,photoBounds,shutters,viewNames,type RiverFilm} from './riverFilm'

const get=(n:string)=>document.getElementById('rr'+n)!
function label(n:string,v:string){
 const el=get(n)
 if(el&&el.textContent!==v)el.textContent=v
}
const btn=(code:string,name:string,key='',id='')=>'<button type="button" data-key="'+code+'"'+(id?' id="rr'+id+'"':'')+'><b>'+name+'</b>'+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
function surface(a:RiverFilm){
 return '<div class="rrGuide" id="rrGate"><i></i><i></i><i></i><i></i><em></em><span id="rrTarget"></span></div>'+
 '<header><div class="rrTitle"><small>'+a.plan.en+'  /  <span id="rrClock"></span></small><strong>南风号　'+a.plan.name+'</strong></div>'+
 '<div class="rrStrip">'+shutters.map(j=>'<i id="rrFilm'+j+'">'+pad(j+1)+'</i>').join('')+'</div>'+
 '<div class="rrButtons">'+btn('KeyH','净屏','H','Clean')+btn('Escape','暂停','Esc')+'</div></header>'+
 '<aside>'+btn('KeyV','机位','V','View')+btn('KeyU','手动','U','Mode')+btn('KeyC','慢放','C','Slow')+btn('KeyR','重拍','R','Again')+'</aside>'+
 '<section class="rrRight"><div class="rrZoom">'+btn('Equal','＋')+'<span id="rrZoom"></span>'+btn('Minus','−')+'</div>'+
 '<button data-key="Space" id="rrSnap" type="button" aria-label="拍摄"><span id="rrValue"></span></button><small>快门<kbd>　空格</kbd></small></section>'+
 '<footer><div><small id="rrSub"></small><strong id="rrName"></strong><p id="rrLine"></p></div>'+
 '<div class="rrMeter"><strong id="rrWhen"></strong><div><i id="rrPin"></i></div><small id="rrMemo"></small></div></footer>'+
 '<div class="rrMessage" id="rrHint"></div><div id="rrFlash"></div>'
}
export class RiverHUD{
 private film?:RiverFilm
 private size=''
 hide(){
  const el=get('Board')
  if(!el.hidden){el.hidden=true;el.replaceChildren();this.film=undefined}
 }
 show(a:RiverFilm,touch:boolean){
  const el=get('Board')
  if(a!==this.film||el.hidden){
   el.innerHTML=surface(a);this.film=a;this.size='';el.hidden=false
  }
  const size=innerWidth+':'+innerHeight
  if(size!==this.size){
   this.size=size
   const rect=photoBounds(innerWidth,innerHeight)
   Object.assign(get('Gate').style,{top:rect.y+'px',left:rect.x+'px',width:rect.w+'px',height:rect.h+'px'})
  }
  el.classList.toggle('rrTouch',touch)
  el.classList.toggle('rrClean',a.clean)
  get('Flash').style.opacity=String(clamp((a.flash-.16)*2.5))
  if(a.clean)return
  const f=a.scene,e=a.eta,points=a.estimate,raw=a.free||!!a.view,ready=a.ready&&points>0
  const left=pad(a.left/60)+':'+pad(a.left%60)
  el.classList.toggle('rrFree',raw)
  el.classList.toggle('rrReady',ready||raw)
  el.classList.toggle('rrPerfect',!raw&&points===100)
  get('Snap').dataset.points=String(points)
  get('Snap').dataset.frame=String(a.shot)
  label('Value',raw?'PNG':ready?String(points):'')
  label('Clock',clock(a.hour)+'　·　'+left)
  label('Zoom',Math.round(a.lens.angle)+'°')
  get('View').firstChild!.textContent=viewNames[a.view]
  get('Mode').firstChild!.textContent=a.view||a.free?'归位':a.manual?'手动':'自动'
  get('Mode').classList.toggle('selected',!raw&&a.manual)
  get('Slow').classList.toggle('selected',a.slow)
  get('Slow').firstChild!.textContent=a.slow?'0.29×':'慢放'
  label('Sub',raw?'FREE CAMERA　/　3:2':pad(a.shot+1)+' / 06　　'+f.title)
  label('Name',raw?viewNames[a.view]+' · 自由拍摄':f.name)
  label('Line',raw?(a.free?'拖动取景，随时按快门下载照片。':'按 U 回到导览，继续本次任务。'):f.line)
  label('When',raw?left:e< -halfWindow?a.frames[a.shot]?'已拍到':'错过了':a.ready&&!ready?'对准目标':(e>=0?'−':'+')+Math.abs(e).toFixed(2)+'s')
  const score=a.count+' / 6　·　'+a.score+' 分'
  label('Memo',raw?'1440 × 960':'0 秒最佳　·　'+score)
  get('Pin').style.left=clamp(.5-e/(halfWindow*4.2))*100+'%'
  for(const j of shutters){
   const x=get('Film'+j)
   x.classList.toggle('done',!!a.frames[j])
   x.classList.toggle('now',j===a.shot)
  }
  const p=get('Target')
  p.hidden=raw||!a.manual||Math.abs(e)>3.7
  if(!p.hidden){
   const {u,v}=a.frameError
   p.style.left=clamp(.5+.5*u,.03,.97)*100+'%'
   p.style.top=clamp(.5+.5*v,.03,.97)*100+'%'
  }
  const msg=a.hint||(!raw&&a.ready&&!a.frames[a.shot]?(ready?touch?'按快门':'按空格拍摄':'移动镜头，圈住菱形标记'):'')
  get('Hint').hidden=!msg
  label('Hint',msg)
 }
}
