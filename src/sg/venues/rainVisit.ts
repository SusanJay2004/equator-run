import {Concert,concertGoal,inputLane,laneColors,laneKeys,leadIn,showLength} from '../../concert'
import {clamp,lerp,smooth} from '../../math'
import type {Input} from '../../motion'
import type {Session} from '../client/main'
import {el,ink,fill,visible} from '../client/dom'
import {Programme} from './program'
import {Stage} from './stage'

const percent=(n:number)=>(n/100).toFixed(2)+'%'
const roll=1.86
export class RainVisit extends Programme{
 game!:Concert
 private s!:Stage
 private markers:HTMLElement[]=[]
 private tracks:HTMLElement[]=[]
 private next=''
 constructor(a:Session){
  super(a,'concert')
  this.setup([{name:'光落成雨',tag:'四轨',sign:'waves',detail:'光点落到白线时按 D F J K 或点按光轨。可用方向键、数字 1–4，两点齐落就同时按。达到 '+concertGoal+'% 过关。个人最佳 '+percent(a.db.concertBest)+'。'}])
 }
 protected begin(){
  this.s=new Stage(this.a,15326,.189,-8196)
  const c=this.game=new Concert()
  this.a.r.v.landmarks.concert=c
  this.next=''
  fill('rv-ui','<header><small>JEWEL　 /　雨幕合奏</small><strong id="rv-precision"></strong><span id="rv-stat"></span></header>'+
   '<button data-cmd="rain-pause" aria-label="暂停">Ⅱ</button><div class="rv-pill"><i id="rv-seek"></i></div>'+
   '<footer><div class="rv-rails">'+laneKeys.map((k,i)=>'<button aria-label="光轨 '+k+'" data-key="Key'+k+'" style="--light:'+laneColors[i]+'"><i></i><b>'+k+'</b></button>').join('')+
   '</div><div id="rv-ruling"></div></footer>')
  this.tracks=Array.from(el('rv-ui').querySelectorAll<HTMLButtonElement>('[data-key]'))
  this.markers=c.notes.map((n,i)=>{
   const item=document.createElement('em')
   item.className=n.time===c.notes[i-1]?.time||n.time===c.notes[i+1]?.time?'pair':''
   item.hidden=true
   this.tracks[n.lane].append(item)
   return item
  })
 }
 protected press(code:string){
  const lane=inputLane(code)
  if(lane>=0)this.game.tap(lane)
  else this.shortcuts(code)
 }
 protected action(id:string){if(id==='rain-pause')this.pause()}
 protected advance(_:Input,dt:number){
  const c=this.game
  c.update(dt)
  if(!c.done)return
  const db=this.a.db,first=c.pass&&!db.encores,record=c.score>db.concertBest
  db.concertBest=Math.max(db.concertBest,c.score)
  if(c.pass)db.encores++
  const reward=Math.round(c.score*.089)+(c.pass?720:0)+(first?860:0)
  db.money+=reward
  this.finish({title:c.pass?'雨过天青':'谢幕',score:c.grade+'　'+percent(c.score)+(record?'　个人最佳':''),
   detail:'精准 '+c.perfect+'　·　命中 '+c.good+'　·　错过 '+c.misses+'　·　空拍 '+c.stray+'　·　最长连击 '+c.best+(first?'　·　首演加奖 S$ 860':''),reward})
 }
 private info(c:Concert){
  const t=c.elapsed,lead=t<leadIn,count=Math.ceil(leadIn-t)
  const key=[count,c.combo,c.score,c.last,c.misses].join('/')
  if(this.next!==key){
   this.next=key
   ink('rv-precision',percent(c.score))
   ink('rv-stat',c.combo+' 连击　·　'+c.hits+' / '+c.notes.length)
   ink('rv-ruling',lead?'0'+count:c.verdict)
   el('rv-ruling').style.color=lead?'#fff':c.verdict==='MISS'||c.verdict==='空拍'?'#ff9490':laneColors[c.lastLane]
  }
  el('rv-ruling').style.opacity=String(lead?1:1-smooth(.137,.514,t-c.last))
  el('rv-seek').style.transform='scaleX('+clamp(t/showLength)+')'
  this.tracks.forEach((b,i)=>{
   b.classList.toggle('hit',t-c.lights[i]<.151)
   b.classList.toggle('fail',c.pulses[i]>c.lights[i]&&t-c.pulses[i]<.128)
  })
  for(let j=0;j<c.notes.length;j++){
   const n=c.notes[j],v=this.markers[j],u=(n.time-t)/roll
   const on=!n.judgement&&u<1.023
   if(v.hidden===on)v.hidden=!on
   if(on)v.style.bottom=(17+83*u).toFixed(3)+'%'
  }
 }
 private camera(c:Concert){
  const cam=this.s.camera,t=c.elapsed
  const landscape=smooth(.719,1.32,cam.aspect)
  const r=21.57+Math.sin(t*.329)*1.46
  const phase=-.065+.347*Math.sin(t*.122-1.92)
  const rise=4.32+2.53*Math.cos(t*.29+.281)+smooth(21,33.21,t)*6.24
  cam.position.set(-Math.sin(phase)*r,rise,Math.cos(phase)*r)
  const top=Math.atan2(40-rise,r-8.46),edge=Math.atan2(1-rise,r-7.315)
  const pitch=lerp(.121-.011*(rise-4),(top+edge)*.5,landscape)
  cam.lookAt(0,rise+r*Math.tan(pitch),0)
  cam.fov=lerp(103,Math.min(95,Math.max(84,(top-edge)*180/Math.PI+5.7)),landscape)
  cam.updateProjectionMatrix()
  // Shift the image plane instead of yawing into the edge of the water.
  cam.projectionMatrix.elements[8]=.327*landscape
  cam.updateMatrixWorld()
 }
 protected paint(dt:number){
  const c=this.game
  this.s.reflow()
  this.camera(c)
  this.s.draw(dt)
  visible('rv-ui',this.lobby==='play')
  if(this.lobby==='play')this.info(c)
 }
 protected teardown(){
  this.a.r.v.landmarks.concert=undefined
  this.s.dispose()
  this.markers.length=this.tracks.length=0
  visible('rv-ui',false);fill('rv-ui','')
 }
}
