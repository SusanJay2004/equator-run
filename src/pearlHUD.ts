import {Vector3,type PerspectiveCamera} from 'three'
import {abs,clamp,sin} from './math'
import {stageEast} from './townPlan'
import {orchestra} from './pearlPlan'
import {archField,PearlShow} from './pearlShow'

export function pearlKey(a:PearlShow,k:string){
 if(k==='KeyV')a.camera=(a.camera+1)%(a.free?3:2)
 else if(k==='KeyJ')a.hit('drum')
 else if(k==='KeyK')a.hit('metal')
 else if(k==='Space'||k==='Enter'||k==='KeyE')a.hit('any')
 else if(k==='KeyQ'&&a.free){a.guide=!a.guide;a.pointer=false}
 else return false
 return true
}
const piece=(s:string)=>document.getElementById('pt'+s)!
const write=(s:string,v:string)=>{const e=piece(s);if(e.textContent!==v)e.textContent=v}
const btn=(id:string,k:string,key:string,s:string)=>'<button type="button" id="pt'+id+'" data-key="'+k+'"><kbd>'+key+'</kbd><span>'+s+'</span></button>'
const vector=new Vector3()
const z=stageEast.z-orchestra.z
export class PearlHUD{
 root=document.getElementById('pearlBoard')!
 private showNow?:PearlShow
 private camera?:PerspectiveCamera
 private drag=-1
 constructor(){
  this.root.innerHTML='<div id="ptStage"></div><nav>'+btn('Exit','KeyF','F','离场')+btn('Lens','KeyV','V','视角')+btn('Retry','KeyR','R','重排')+btn('Menu','Escape','Esc','暂停')+'</nav>'+
   '<header><small id="ptName"></small><b id="ptScore"></b><div><i id="ptBar"></i></div></header>'+
   '<aside><b id="ptChain"></b><small id="ptBeat"></small><div>'+Array.from({length:4},(_,i)=>'<i id="ptTap'+i+'"></i>').join('')+'</div></aside>'+
   '<div class="ptPlay"><div id="ptPreview"></div><div id="ptNote"><i></i><b id="ptGlyph"></b></div><div id="ptAim"></div></div>'+
   '<section id="ptLaunch"><small id="ptSub"></small><strong id="ptSignal"></strong></section>'+
   '<footer><div id="ptAdvice"><strong id="ptTell"></strong><small id="ptHow"></small></div>'+
    '<div class="ptHits">'+btn('Auto','KeyQ','Q','巡演')+btn('Go','Space','空格','开场')+btn('Solo','Space','空格','击拍')+btn('Left','KeyJ','J','敲鼓')+btn('Right','KeyK','K','击钹')+'</div></footer>'
  const stage=piece('Stage')
  stage.addEventListener('pointerdown',e=>{
   if(!e.isPrimary&&this.drag>=0)return
   this.drag=e.pointerId;stage.setPointerCapture(e.pointerId)
   this.aimAt(e)
   if(this.showNow?.free&&e.pointerType==='mouse')this.showNow.hit(e.button===2?'metal':'drum')
  })
  stage.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'||e.pointerId===this.drag)this.aimAt(e)
  })
  stage.addEventListener('lostpointercapture',e=>{if(this.drag===e.pointerId)this.drag=-1})
  stage.addEventListener('contextmenu',e=>e.preventDefault())
 }
 private aimAt(e:PointerEvent){
  const a=this.showNow,c=this.camera
  if(!a||!c||this.root.hidden)return
  const b=this.root.getBoundingClientRect()
  vector.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height,.33)
  vector.unproject(c).sub(c.position).normalize()
  vector.multiplyScalar((z-c.position.z)/vector.z).add(c.position)
  a.gesture(vector.x-stageEast.x,vector.y-orchestra.y)
 }
 active(on:boolean){
  this.root.hidden=!on
  if(!on){this.showNow=undefined;this.drag=-1}
 }
 show(a:PearlShow,touch:boolean,cam:PerspectiveCamera){
  this.active(true);this.showNow=a;this.camera=cam
  const ready=a.mode==='ready',playing=a.mode==='live',count=playing&&a.intro
  const bow=a.mode==='bow'||a.mode==='done'
  const root=this.root
  root.classList.toggle('ptTouch',touch)
  root.classList.toggle('ptFree',a.free)
  write('Name',a.free?'自由排练':a.act.name+(a.duet?'　双人':''))
  write('Score',a.free?a.guide?'巡演中':'操偶中':a.points.toLocaleString('en-US')+' 分')
  piece('Bar').style.transform='scaleX('+clamp(a.clock/a.duration).toFixed(4)+')'
  write('Chain',a.free?'随心打拍':'连击　'+a.run)
  write('Beat',a.act.bpm+' BPM')
  for(let i=0;i<4;i++)piece('Tap'+i).classList.toggle('ptLit',(Math.floor(a.pulse)&3)===i&&playing)
  piece('Launch').hidden=!ready&&!count&&!bow
  if(ready||count||bow){
   write('Sub',ready?'珍珠戏台　/　东岸':bow?'演出结束':a.duet?'红鼓　青钹':'准备接珠')
   write('Signal',ready?a.free?'自由排练':a.act.name:bow?'谢幕':String(Math.ceil(-a.pulse)))
  }
  piece('Auto').hidden=!a.free||ready
  piece('Go').hidden=!ready
  piece('Solo').hidden=ready||!playing||a.duet||a.free
  for(const i of ['Left','Right'])piece(i).hidden=ready||!playing||!a.duet&&!a.free
  const q=a.pending,n=a.pearls[a.index+1]
  const zone=a.atTarget,metal=q?.voice==='metal'
  const early=q&&q.t-a.clock>a.window,beat=q&&!early&&!a.intro
  piece('Solo').classList.toggle('ptLit',!!beat&&zone)
  piece('Left').classList.toggle('ptLit',!!beat&&zone&&!metal||a.free&&a.clock-a.strike<.23&&a.voice==='drum')
  piece('Right').classList.toggle('ptLit',!!beat&&zone&&metal||a.free&&a.clock-a.strike<.23&&a.voice==='metal')
  const selectedCount=count&&a.clock<-.001&&a.pulse< -1.54
  const dot=piece('Note'),preview=piece('Preview')
  dot.hidden=preview.hidden=!playing||!q||selectedCount
  piece('Aim').hidden=!playing||a.guide||a.free&&!a.pointer||!!q&&zone
  const pix=innerHeight/(2*archField(cam.aspect,a.camera))
  const spot=(e:HTMLElement,u:number,v:number)=>{
   vector.set(stageEast.x+u,orchestra.y+v,z).project(cam)
   e.style.left=((.5+.5*vector.x)*100).toFixed(3)+'%'
   e.style.top=((.5-.5*vector.y)*100).toFixed(3)+'%'
  }
  if(!piece('Aim').hidden)spot(piece('Aim'),a.head.x,a.head.y)
  if(playing&&q&&!selectedCount){
   spot(dot,q.x,q.y)
   const size=clamp(pix*.773,28,61)
   const dt=q.t-a.clock
   const scale=1+clamp(dt/a.lead)*1.73
   dot.style.width=size.toFixed(2)+'px'
   dot.style.setProperty('--span',scale.toFixed(3))
   dot.classList.toggle('ptBlue',metal)
   dot.classList.toggle('ptLit',!!beat)
   dot.classList.toggle('ptOver',zone)
   write('Glyph',a.duet?metal?'K':'J':metal?'钹':'鼓')
   if(n&&abs(n.x-q.x)+abs(n.y-q.y)>.84){
    preview.hidden=false;spot(preview,n.x,n.y)
    preview.classList.toggle('ptBlue',n.voice==='metal')
   }else preview.hidden=true
  }
  const move=touch?'在幕布上拖动龙头':'移动鼠标或用方向键操龙'
  const tips=a.free?(touch?'敲击鼓钹，随时改变动作':'P 拍照　J 鼓　K 钹'):a.duet?'J 红鼓　K 青钹':'圆环合拢时击拍'
  const line=ready?move:a.free?a.guide?'自动巡演　随时接手':move:bow?'掌声响起':selectedCount?'把龙头移到珠子上':!q?'最后一拍':!zone?'追到明珠上':beat?a.duet?metal?'击钹':'敲鼓':'现在击拍':'等光圈收拢'
  write('Tell',a.flash>.144&&!selectedCount&&!ready?a.message:line)
  write('How',ready||a.free?tips:a.flash>.144?line:tips)
  piece('Tell').dataset.mood=a.flash>.144?String(a.mood):beat&&zone?'2':'0'
  piece('Tell').style.opacity=String(a.flash>.144?.95+.05*sin(a.poseTime*36):1)
 }
}
