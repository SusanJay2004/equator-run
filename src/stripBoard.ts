import {el,show,html} from './hud'
import {icon,key} from './icons'
import {button,Panels,roundBtn} from './panels'
import {abs,clamp,round,min,max} from './math'
import {Quarter,RunEvent,StripTape,strips,line,rpmLow,rpmHigh} from './quarter'
import {Game} from './game'
import {cars} from './vehicles'
import type {City} from './scene'
import type {Soundscape} from './audio'
import {StripView} from './stripView'
import {cleanProfile} from './save'

const seconds=(n:number)=>(n||0).toFixed(3)
const stat=(name:string,n:string)=>'<span><small>'+name+'</small><b>'+n+'</b></span>'
const signed=(n:number)=>(n>0?'+':n<0?'−':'')+abs(n).toFixed(1)
const titles=['追车','车头','驾驶席']
const eventSound={tree:'click',red:'alert',go:'gate',launch:'jump',fault:'fail',gear:'enter',perfect:'grab',limit:'land',line:'stamp',stop:'pass',done:'win'} as const
export class StripBoard{
 sim:Game
 race!:Quarter
 private view:StripView
 private track=0
 private built=false
 private wired=false
 private letter?:StripTape
 private get leaveText(){return this.letter?'回首页':'回车行'}
 constructor(private city:City,private audio:Soundscape,private persist:()=>void){
  const p=cleanProfile();p.story=false
  this.sim=new Game(city.world,p);this.sim.online=true
  this.sim.parked.length=this.sim.traffic.vehicles.length=this.sim.traffic.people.length=0
  this.sim.traffic.police.length=0
  this.view=new StripView(city.display)
 }
 start(ui:Panels,letter?:StripTape){
  this.letter=letter
  this.open(ui,letter?.track??this.track)
 }
 private open(ui:Panels,id=this.track){
  const g=this.sim
  this.track=id;this.built=false
  g.profile.kit=ui.g.profile.kit
  g.prefs=ui.g.prefs
  this.city.cam.reverse=false
  const on=(e:RunEvent)=>{
   const q=this.race
   if(e==='done'&&q.settle(ui.g.profile))this.persist()
   this.audio.cue(e==='done'&&!q.win?'bell':eventSound[e])
  }
  const letter=this.letter,other=letter?.track===id?letter:undefined
  const order=letter?{...letter.order,color:letter.order.color===3?4:3}:{model:ui.car,color:ui.paint,power:ui.tune,finish:ui.finish}
  this.race=new Quarter(order,id,on,other)
  g.quarter=this.race
  const q=this.race,a=ui.g.profile
  q.best=a.stripTimes[q.key]
  el('strip').innerHTML='<div id="stripHead"><b>402<span>M</span></b><div><small>'+strips[id].nameEn+'　/　'+strips[id].name+'</small><strong>'+cars[order.model].name+'　Lv.'+(order.power+1)+'</strong></div></div>'+
   '<div id="stripTools">'+button('strip-angle','镜头 '+key('V'),'camera','workButton')+button('strip-retry','重来 '+key('R'),'next','workButton')+roundBtn('strip-exit','close',this.leaveText)+'</div>'+
   '<div id="stripTimes"></div><div id="stripTree"></div><div id="stripNote"></div>'+
   '<div id="stripBottom"><div id="stripInfo"></div><div id="stripFoot">'+
   '<div id="stripDial"><div id="stripBar"><i id="stripTarget"></i><i id="stripNeedle"></i></div><div id="stripLabels"></div></div>'+
   '<button type="button" id="stripTap" aria-label="直线赛操作"><b>准备发车</b>'+key('空格')+'</button></div></div>'+
   '<section id="stripScore" hidden></section><div id="stripHalt" hidden>'+button('strip-halt','继续试驾','next','primary')+'</div>'
  if(!this.wired){
   // Act on pointer down so a short green window survives touch latency.
   el('strip').addEventListener('pointerdown',e=>{
    if((e.target as HTMLElement).closest('#stripTap')){
     e.preventDefault();this.race.click()
    }
   })
   this.wired=true
  }
  this.update()
 }
 leave(){this.view.hide()}
 key(k:string,ui:Panels){
  if(k==='KeyG'||k==='Escape')return true
  if(k==='Tab'){this.race.paused=!this.race.paused;return}
  if(this.race.paused){
   if(k==='Space'||k==='Enter')this.race.paused=false
   return
  }
  if(k==='KeyR')this.open(ui)
  if(k==='KeyV')this.race.view=(this.race.view+1)%3
  if(k==='KeyP')this.capture()
  if(k==='KeyC'&&this.race.invite)this.share()
  if(/^Digit[123]$/.test(k))this.open(ui,Number(k.slice(-1))-1)
  if(k==='Enter'||k==='KeyE'||k==='Space'){
   if(this.race.completed)this.open(ui)
   else this.race.click()
  }
  return false
 }
 private tabs(){
  return '<div class="stripTabs">'+strips.map((s,i)=>button('strip-'+i,'<small>0'+(i+1)+'</small> '+(this.letter?.track===i?'★ ':'')+s.name,undefined,'model'+(this.track===i?' on':''))).join('')+'</div>'
 }
 private async share(){
  const field=el<HTMLInputElement>('dashURL')
  field.value='https://susanjay2004.github.io/equator-run/'+this.race.invite
  field.hidden=false
  try{
   await navigator.clipboard.writeText(field.value)
   html('dashHint','已复制链接，发给同学并排跑一场')
  }catch{
   field.focus();field.select();html('dashHint','长按或按 Ctrl + C 复制下方链接')
  }
 }
 private result(){
  this.built=true
  const q=this.race,a=q.a,b=q.b
  show('stripScore',true)
  html('stripScore','<small>PHOTO FINISH　/　'+strips[this.track].name+'</small><h2>'+(q.gold?'金牌试驾':a.red?'抢跑罚时':q.win?'率先冲线':'再战一场')+'</h2>'+
   '<strong>'+seconds(a.score)+' <i>s</i></strong>'+
   '<p>'+(a.red?'抢跑加时 0.680 秒':q.win?'领先 ':'落后 ')+(a.red?'':seconds(abs(a.score-b.score))+' 秒')+
   (q.prize?'　·　奖励 S$ '+q.prize:'')+(q.record?'　·　个人最佳':'')+'</p>'+
   '<div class="stripGrid">'+stat('绿灯反应',a.red?'抢跑':seconds(a.reaction)+' s')+stat('破百',a.hundred.toFixed(2)+' s')+
   stat('冲线速度',round(a.trap)+' km/h')+stat('完美换挡',a.perfect+' / '+(a.perfect+a.early+a.late))+
   stat(q.opponent,seconds(b.time)+' s')+stat(q.inBox?'停入框内':'停车偏差',signed(a.error)+' m')+'</div>'+
   '<small>'+(q.gold?'同车胜出 · 定点刹停':a.red?'亮绿灯后再起步。':!q.win?'转速指针进入金色区时按空格升挡。':'冲线后等指针进入绿色区，再按空格刹车。')+'</small>'+
   this.tabs()+'<div class="stripLinks">'+button('strip-retry','再战',undefined,'primary')+
   button('strip-poster','海报',undefined,'secondary')+(q.invite?button('strip-share','发战书',undefined,'secondary'):'')+button('strip-exit',this.leaveText,undefined,'secondary')+'</div>'+
   '<small id="dashHint"></small><input readonly aria-label="直线赛战书" id="dashURL" hidden>')
 }
 private update(){
  const q=this.race,a=q.a,b=q.b,s=q.phase,grid=s==='stage',before=s==='tree'||s==='launch',after=s==='brake'||s==='stop'
  const root=el('strip')
  root.dataset.phase=s;root.dataset.cue=q.cue
  show('stripHalt',q.paused)
  show('stripBottom',!q.completed);show('stripTree',before)
  show('stripNote',!q.completed&&!grid)
  show('stripTimes',!grid&&!q.completed)
  if(q.completed){if(!this.built)this.result();return}
  const pos=q.t<=0?0:clamp(a.distance/line)
  const timing='<div><b>你</b><span><i style="width:'+pos*100+'%"></i></span>'+seconds(a.score||max(0,q.t))+' s</div>'+
   '<div><b>'+q.opponent+'</b><span><i style="width:'+clamp(b.distance/line)*100+'%"></i></span>'+seconds(b.time||max(q.t,0))+' s</div>'
  if(!grid)html('stripTimes',timing)
  if(before)html('stripTree','<div>'+[1,2,3].map(n=>'<i class="'+(q.tree===4?'live':n<=q.tree?'on':'')+'"></i>').join('')+'</div>')
  const note=q.until>q.clock?q.note:!before&&(a.time?seconds(a.time)+' s　·　'+round(a.trap)+' km/h':a.perfect?'完美换挡　× '+a.perfect:'')
  html('stripNote',String(note||''))
  if(grid){
   if(!el('strip').querySelector('.stripTabs')){
    html('stripInfo',this.tabs()+'<div class="stripBrief"><b>'+(q.tape?'同学战书　·　'+seconds(q.tape.time)+' s':'免费试驾　·　同车对决')+'</b>'+
    '<span>按空格或点按钮。绿灯发车，金区升挡，冲线后绿区刹车。</span><small>'+
    (q.best?'最佳 '+seconds(q.best/1000)+' s':'首枚车型金牌奖励 S$ 280')+'</small></div>')
   }
  }else html('stripInfo','')
  show('stripDial',!grid)
  const button=el('stripTap')
  button.classList.toggle('tapNow',q.phase==='launch'||q.a.optimum&&q.phase==='pull'||q.phase==='stop'&&abs(a.error)<10)
  button.classList.toggle('watch',before&&q.phase!=='launch'||q.phase==='brake'||a.maxGear&&q.phase==='pull')
  const verb=grid?'开始试驾':q.cue
  const head=button.querySelector('b')!
  if(head.textContent!==verb)head.textContent=verb
  if(grid)return
  const labels=before?'<b>'+titles[q.view]+'</b>　'+(a.red?'抢跑将加时':q.phase==='launch'?'立即发车':'等三盏灯变绿后，按一次发车'):
   after?'<b>'+round(a.speed*3.6)+' <small>km/h</small></b><span>'+(a.braking?'预计偏差 ':'进入绿区刹车　')+signed(a.error)+' m</span>':
   '<b>'+a.gear+' <small>挡</small>　'+round(a.speed*3.6)+' <small>km/h</small></b><span>'+(a.maxGear?'保持全速':'指针入金区升挡')+'</span><small>'+round(line-a.distance)+' m</small>'
  html('stripLabels',labels)
  const needle=el('stripNeedle'),zone=el('stripTarget')
  const value=after?clamp(.7+a.error*.009):before?.06+.181*abs(Math.sin(q.clock*3)):clamp(a.ratio)
  needle.style.left=value*100+'%'
  zone.style.left=(after?61:rpmLow*100)+'%';zone.style.width=(after?18:(rpmHigh-rpmLow)*100)+'%'
  zone.style.background=after?'var(--sea)':'var(--gold)'
  zone.hidden=before||a.maxGear&&!after
 }
 draw(dt:number,freeze=false){
  const q=this.race,g=this.sim
  q.update(dt)
  this.view.update(g,q,q.paused?0:dt,freeze)
  this.city.draw(g.p,g.traffic,[],g.state,q.paused?0:dt,false,true,g)
  this.update()
 }
 private capture(){
  this.draw(0,true)
  const src=this.city.display.canvas,target=document.createElement('canvas'),q=this.race
  const w=target.width=src.width,h=target.height=src.height,d=target.getContext('2d')!,k=min(w/9,h/6)
  d.drawImage(src,0,0)
  const fade=d.createLinearGradient(0,h,0,h-k*2.062)
  fade.addColorStop(0,'#051524fa');fade.addColorStop(1,'#0d192600');d.fillStyle=fade;d.fillRect(0,0,w,h)
  d.fillStyle='#fff4da';d.font='italic 800 '+k*.59+'px Drive'
  d.fillText(cars[q.order.model].name.toUpperCase(),k*.35,h-k*.69,w*.5)
  d.fillStyle='#80ffdf';d.font='600 '+k*.164+'px Space'
  d.fillText('EQUATOR RUN    /    '+strips[q.track].nameEn+'    /    402 M',k*.389,h-k*.352,w*.51)
  d.textAlign='right';d.fillStyle='#ffcb73';d.font='italic 800 '+k*.564+'px Drive'
  d.fillText(q.completed?seconds(q.a.score)+' s':round(q.a.speed*3.6)+' KM/H',w-k*.367,h-k*.69)
  d.fillStyle='#fff3dd';d.font='600 '+k*.164+'px Space'
  d.fillText(q.completed?round(q.a.trap)+' KM/H   •   '+q.a.perfect+' PERFECT':'HARBOUR MOTORS',w-k*.36,h-k*.35)
  const save=document.createElement('a');save.download='Equator-Run-402m-'+q.order.model+'-'+Math.round(q.a.score*1000)+'.png'
  save.href=target.toDataURL('image/png');save.click();this.audio.cue('snap')
 }
}
