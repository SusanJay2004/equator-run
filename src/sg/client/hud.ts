import {clamp,dist2,wrap} from '../../math'
import {buildingZone} from '../../amberVisit'
import {nearMile,toMile} from '../goldenMile'
import {cars} from '../../motion'
import {hhmm} from '../climate'
import {currentStreet} from '../access'
import {label} from '../../club'
import {deckVisit,parkedView} from '../baySpace'
import {roadLabel} from '../mapInk'
import {compass,modeLabel,metres,places} from '../places'
import {castStyles} from '../costume'
import {Guidance,Marker,bearing} from '../guidance'
import {Runtime} from './runtime'
import {el,fill,visible,ink,escape} from './dom'
import {icon} from './icons'
import {Radar} from './chart'

const tap=(key:string,title:string,svg:string,shortcut='')=>'<button aria-label="'+title+'" data-cmd="'+key+'" title="'+title+(shortcut?' · '+shortcut:'')+'">'+icon(svg)+'</button>'
export type Moment={award?:string;prompt?:string;action?:string;label?:string;detail?:string;header?:string;body?:string;meter?:number;markers?:Marker[];heat?:number}
export function kind(r:Runtime){
 const i=r.i,p=i.p
 return p.mode==='foot'?castStyles[i.active].name:p.mode==='car'?cars[p.model].cn:modeLabel[p.mode]
}
export const feedTexts={gauge:'雨量站',forecast:'分区预报',local:'自定天气',offline:'离线模拟'}
export class HUD{
 private radar:Radar
 private place=0
 private metric=0
 private refresh=0
 private ticks=0
 private mode=''
 private lastLabel=''
 private hintAt=-4e3
 private until=0
 private haveTip=''
 private skyIcon=''
 private notice=''
 private speech=''
 constructor(private r:Runtime,private n:Guidance){
  this.radar=new Radar(r.i,n)
  fill('play','<div class="skyline row"><button data-cmd="sky" class="timed" aria-label="时间与天气"><span id="weather-icon"></span><strong id="clock"></strong><small id="tz"></small>'+
   '<em id="weather"></em></button><span id="data-source"></span></div>'+
   '<div class="wheel-menu row">'+tap('map','全岛地图','map','M')+tap('camera','拍照','camera','P')+tap('more','菜单','tab','Tab')+'</div>'+
   '<div id="brief" hidden><small id="brief-title"></small><b id="brief-label"></b><span id="brief-text"></span><div id="brief-track"><i></i></div></div>'+
   '<div id="reticle" aria-hidden="true" hidden><i></i><i></i><i></i><i></i></div><div id="wanted" hidden></div><b id="prize" role="status" hidden></b><div id="transmission"></div>'+
   '<div id="radar"><button data-cmd="map" aria-label="打开地图"><span class="dial"><canvas width="368" height="308" id="plot"></canvas></span>'+
   '<span class="street"><em id="bearing"></em><b id="road"></b></span></button><button class="survey" data-cmd="credits">© OpenStreetMap contributors</button></div>'+
   '<button class="nav-mini" id="nav" hidden data-cmd="map"><i id="cue"></i><span><b id="remaining"></b><small id="destination"></small></span></button>'+
   '<button data-cmd="map" id="way" hidden><span id="way-marker">'+icon('spot')+'</span><strong id="to"></strong></button>'+
   '<div id="hud-car"><button data-cmd="garage" title="车库 · G"><div class="velocity">'+
   '<span id="gear"></span><span class="speed"><span id="zero"></span><strong id="km"></strong></span><small>KM/H</small></div>'+
   '<div class="tach"><i></i></div><div class="speed-info"><span id="model"></span><span id="condition"></span><span class="energy"><i></i></span></div></button></div>'+
   '<div id="shortcut"></div><button data-cmd="use" id="talk" hidden></button><div id="counters" hidden></div>')
 }
 welcome(now:number){
  this.hintAt=now;this.place=this.metric=this.refresh=this.ticks=0
  this.mode=''
 }
 note(label:string,sec=3){
  this.notice=label
  this.until=performance.now()+sec*1000
 }
 private area(){
  const {i}=this.r,p=i.p
  if((p.mode==='foot'||p.mode==='car')&&deckVisit(p)){ink('road',label(parkedView(p)));return}
  if(p.mode==='foot'&&nearMile(p.x,p.z)){
   const area=buildingZone(toMile(p.x,p.z,p.y))
   if(area){ink('road',area[0]);return}
  }
  let road=p.mode==='car'||p.mode==='foot'?currentStreet(i.r,p).road?.name:undefined
  if(!road&&p.mode!=='boat'){
   const found=i.atlas.distanceToStreet(p.x,p.z,p.mode==='heli'?164:32,s=>s.kind<5&&!(s.flags&32)&&!!s.name)
   road=found.road?.name
  }
  const near=places.reduce((a,b)=>dist2(p,a)<dist2(p,b)?a:b)
  const close=dist2(p,near)<(p.mode==='foot'?94:197)**2
  if(!road&&p.x< -24018&&p.x> -26018&&p.z>=4150&&p.z<4600)road='Tuas Port'
  if(!road&&close)road=near.title
  if(p.mode==='foot'&&close&&dist2(p,near)<20**2&&near.mode==='foot')road=near.title
  ink('road',road?roadLabel(road):p.mode==='boat'?'新加坡水域':i.sky.snap.area||'SINGAPORE')
 }
 private sky(){
  const {i:{sky:s}}=this.r
  const {snap:t}=s
  const symbol=t.rain>.1?'rain':s.sun.alt< -5?'moon':'sun'
  if(symbol!==this.skyIcon){this.skyIcon=symbol;fill('weather-icon',icon(symbol))}
  ink('clock',hhmm(s.hour))
  ink('tz',s.mode==='sg'?'SGT':s.mode==='cycle'?'变速':'定时')
  ink('weather',t.label)
  ink('data-source',s.weather==='live'?t.source==='offline'&&s.feed.fetching?'正在同步':feedTexts[t.source]:'')
  const compassRose=this.r.i.follow
  ink('bearing',compass(compassRose.yaw+(this.r.i.p.mode==='foot'?0:compassRose.pan)))
 }
 private guide(){
  const n=this.n,d=n.goal,p=n.i.p
  visible('nav',!!d);visible('way',!!d&&dist2(p,d)>=49)
  if(!d)return
  const mag=Math.sqrt(dist2(p,d)),f=n.i.follow
  const off=wrap(bearing(p,d)-f.yaw-(p.mode==='foot'?0:f.pan))
  const at=el('way')
  at.style.setProperty('left',(50+clamp(off/.865,-1,1)*32)+'%')
  at.classList.toggle('behind',Math.abs(off)>1.37)
  ink('to',mag<7?'已抵达':metres(mag))
  const cue=n.next&&!n.final
  const angle=n.turn
  ink('cue',cue?(Math.abs(angle)>2.415?'↶':angle>0?'↱':'↰'):n.foot?'⇢':'↑')
  ink('remaining',mag<7?'抵达':(cue?metres(n.cue)+(angle>0?' 右转':' 左转'):n.foot?'步行 '+metres(n.left):metres(n.left)))
  ink('destination',cue?roadLabel(n.next)+' · '+metres(n.left):d.title)
 }
 private display(now:number,m:Moment,touch:boolean){
  const {r:{i:{p,active},book,metrics}}=this
  const mode=p.mode,car=mode==='car',ship=mode==='boat',air=mode==='heli'
  const manifest=mode+p.model+active
  if(manifest!==this.mode){
   this.mode=manifest
   visible('hud-car',mode!=='foot')
   ink('model',car?cars[p.model].name:ship?'MAKO':'FALCON')
   this.place=0
  }
  if(mode!=='foot'){
   const v=String(p.kmh)
   ink('zero','0'.repeat(Math.max(0,3-v.length)))
   ink('km',v)
   ink('gear',air?'H':ship?'S':p.gear<0?'R':p.gear.toString())
   const elc=el('hud-car')
   elc.classList.toggle('boosting',p.boosting)
   elc.classList.toggle('damaged',p.durability<40)
   elc.style.setProperty('--boost',clamp(p.boost/100)+'')
   elc.style.setProperty('--rpm',clamp(air?p.kmh/225:ship?p.kmh/140:p.rpm)+'')
   ink('condition',air?Math.round(p.y)+' m':p.durability<99?Math.ceil(p.durability)+'%':'')
  }
  const prompt=m.prompt
  if(touch){
   const interact=document.querySelector<HTMLElement>('#touch [data-cmd="use"]')
   const caption=m.action||'互动'
   if(interact&&interact.textContent!==caption)interact.textContent=caption
  }
  const show=!!prompt&&!touch
  if(show&&prompt!==this.lastLabel){this.lastLabel=prompt;fill('talk','<kbd>E</kbd>'+escape(prompt))}
  visible('talk',show)
  visible('brief',!!m.label)
  if(m.label){
   ink('brief-title',m.header||'')
   ink('brief-label',m.label)
   ink('brief-text',m.detail||'')
   visible('brief-track',m.meter!==undefined)
   if(m.meter!==undefined)el('brief-track').style.setProperty('--done',String(clamp(m.meter)))
  }
  const speech=m.body||''
  const division=speech.indexOf('   ')
  if(speech!==this.speech){
   this.speech=speech
   fill('transmission',division>0?'<b>'+escape(speech.slice(0,division))+'</b>'+escape(speech.slice(division+3)):escape(speech))
  }
  visible('prize',!!m.award)
  if(m.award)ink('prize',m.award)
  visible('wanted',!!m.heat)
  if(m.heat){
   const level=Math.floor(m.heat)
   ink('wanted','★'.repeat(level)+'☆'.repeat(5-level))
   const title='通缉等级 '+level+' / 5'
   if(el('wanted').getAttribute('aria-label')!==title)el('wanted').setAttribute('aria-label',title)
  }
  visible('counters',book.visual.counter)
  if(book.visual.counter)ink('counters',metrics)
  let tip=''
  if(now<this.until&&(!touch||innerHeight>516))tip='<b>'+escape(this.notice)+'</b>'
  else if(now-this.hintAt<12100&&!show&&!m.label&&!touch&&!this.n.goal){
   const move=mode==='foot'?'移动':air?'飞行':ship?'航行':'驾驶'
   tip='<span><kbd>WASD</kbd>'+move+'</span>'+
    (mode==='foot'?'<span><kbd>R</kbd>叫车</span>':car?'<span><kbd>F</kbd>下车</span>':air?'<span><kbd>空格 / X</kbd>升降</span>':'')+
    ((mode==='foot'||car)&&!p.bike?'<span><kbd>B</kbd>摩托</span>':'')+
    (mode==='foot'?'<span><kbd>Q</kbd>装备</span>':'')+
    '<span><kbd>V</kbd>视角</span><span><kbd>M</kbd>地图</span><span><kbd>Tab</kbd>菜单</span>'
  }
  if(tip!==this.haveTip){this.haveTip=tip;fill('shortcut',tip)}
 }
 update(now:number,frame:number,touch:boolean,msg:Moment={}){
  const h=this.r.i.street.hands
  visible('reticle',h.drawn||h.hit>0)
  if(h.drawn||h.hit){
   const cross=el('reticle')
   cross.classList.toggle('hit',h.hit>0)
   cross.classList.toggle('tight',h.aiming)
   cross.classList.toggle('fired',h.recoil>.25)
  }
  if(now>=this.ticks){this.n.update(this.ticks?Math.max(0,(now+145-this.ticks)*.001):frame);this.ticks=now+145}
  if(now>=this.metric){this.metric=now+41;this.display(now,msg,touch);this.guide()}
  if(now>=this.refresh){this.refresh=now+251;this.sky()}
  if(now>=this.place){this.place=now+426;this.area()}
  if(!touch||innerWidth>612)this.radar.draw(el<HTMLCanvasElement>('plot'),msg.markers||[],now)
 }
}
