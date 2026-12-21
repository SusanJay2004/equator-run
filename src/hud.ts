import * as T from 'three'
import {abs,clamp,clock,cos,decay,dist,floor,fmtTime,heading,lerp,max,meters,min,mod,pad,round,sin,TAU,wrap} from './math'
import {buildingZone} from './amberVisit'
import {attempts} from './hoops'
import {copyTime} from './harbor'
import {wakeCue,wakeGoal,wakeHint,wakeTelemetry} from './wakeHUD'
import {telematics} from './clubUI'
import {label as parkLabel,bySpiral} from './club'
import {watchStatus} from './watchHud'
import {Game,Event} from './game'
import {Navigator} from './map'
import {icon,key,Icon} from './icons'
import {inHouse} from './riverPlan'
import {crate,houseStep,audible,stepSec} from './nightSet'
import {stationsFM} from './audio'
import {districtNames,water} from './world'
import {lanePoint} from './eastLots'
import {eastRoads} from './katong'
import {streetOf} from './streets'
import {laneTitle,onBlock} from './gelam'
import {aboard,roomName} from './liner'
import {stops} from './line'
import {railNames,stations as metroStations} from './rail'
import {doorSeconds} from './bus'
import {cast,chapters,Line} from './content'
import {City} from './scene'
import {views,viewNear} from './postcards'
export const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as E
export const html=(id:string,text:string)=>{const e=el(id);if(e.dataset.value!==text){e.innerHTML=text;e.dataset.value=text}}
export const show=(id:string,on:boolean)=>{const e=el(id);if(e.hidden===on)e.hidden=!on}
export const cash=(n:number)=>'S$ '+Math.floor(n).toLocaleString('en-US')
export function portrait(n:number){return ['0% 0%','100% 0%','0% 100%','100% 100%'][n]||'0 0'}
export class HUD{
 private prevZone=''
 private lineUntil=0;private newsUntil=0;private titleUntil=0;private radioUntil=0;private saveUntil=0;private mapAt=0;private hintUntil=18
 private currentHint=''
 private talkText=''
 private widget=''
 private target=new T.Vector3()
 private voices:Line[]=[]
 private radio=0
 private lastMode=''
 private bannerTime=0
 private introStart=0
 constructor(public map:Navigator){}
 reset(g:Game){
  this.lineUntil=this.newsUntil=this.titleUntil=this.radioUntil=this.saveUntil=this.mapAt=0
  this.voices=[];this.prevZone=this.lastMode='';this.hintUntil=g.t+21;this.introStart=g.t
  this.map.refresh(g)
 }
 event(g:Game,e:Event){
  if(e.line){
   if(e.banner)this.voices=[]
   this.voices.push(e.line)
   if(this.voices.length>2)this.voices.shift()
   if(this.lineUntil>g.t+2.15)this.lineUntil=g.t+2.15
  }
  if(e.notice){
   html('notice','<strong>'+e.notice+'</strong>'+(e.detail?'<small>'+e.detail+'</small>':'')+(e.amount?'<b>＋ '+cash(e.amount)+'</b>':''))
   this.newsUntil=g.t+3.3;this.pop('notice')
  }
  if(e.banner){
   const label=g.stage?'CHAPTER '+pad(g.storyIndex):'SINGAPORE'
   html('banner','<small>'+label+'　/　'+e.detail+'</small><strong>'+e.banner+'</strong>')
   this.titleUntil=g.t+3.65;this.bannerTime=g.t;this.pop('banner')
  }
 }
 private pop(id:string){
  show(id,true)
  el(id).animate([{opacity:0,translate:'0px 9px'},{opacity:1,translate:'0px 0px'}],{duration:250,easing:'ease-out'})
 }
 radioChange(g:Game){this.radioUntil=g.t+3.2}
 saved(g:Game){this.saveUntil=g.t+1.5;html('saved',icon('check',14)+' 进度已保存')}
 clearDialogue(){this.voices=[];this.newsUntil=this.lineUntil=this.titleUntil=0}
 update(g:Game,c:City,touch:boolean){
  const p=g.p,j=g.job,o=g.current,s=g.stage,t=g.t
  const loc=buildingZone(p)??(bySpiral(p)?[parkLabel(p),'SOUTH SPIRAL']:g.touring||aboard(p)?['潮汐号 · '+(p.z<884?'南岸码头':roomName(p)),'TIDELINE  /  SOUTH PIER']:districtNames[g.location])
  if(t>=this.mapAt||!this.prevZone){
   const a=g.w.road.nearest(p,true),st=p.y<4&&lanePoint(p)?eastRoads[12]:onBlock(p)?['Kampong Gelam',laneTitle(p)]:a.d<18&&p.y<4?streetOf(a.e):null
   const zone=p.deck==='crescent'?'星潮酒店 · 珊瑚天池':p.deck==='beacon'?'东岬灯塔 · 观海环廊':p.deck==='roof'?'云舟 · '+(p.swim>.5?'天际泳池':'空中花园'):p.deck?'滨海花园 · 树冠步道':st&&st[1]!==loc[0]?loc[0]+'  ·  '+st[1]:loc[0]
   if(this.prevZone!==zone){
    this.prevZone=zone;html('zone','<b>'+zone+'</b><small>'+(st?.[0].toUpperCase()||loc[1])+'</small>')
   }
  }
  if(t>=this.mapAt){
   this.map.draw(g,false,c.cam.yaw+(c.cam.reverse?Math.PI:0));this.mapAt=t+.051
  }
  const mission=g.holiday&&!g.waypoint?'星沙岛 · 南方来信':g.atClub&&!g.waypoint?'南湾环楼':g.waypoint?'自定导航':j?j.title+(j.lap?.target?'　对 '+j.lap.target.name+'　'+g.position+'/2':j.rivals.length||j.sea?'　排名 '+g.position+' / 3':''):s?'第 '+pad(g.storyIndex)+' 章　'+g.chapter.name:'自由漫游'
  const h=g.basketball
  const desc=g.holiday&&!g.waypoint?(g.box?'红邮筒 · 按 E 互动':g.cableStop>=0?'车站 · 按 E 选方向':p.swim>.13?'浮标以内游泳 · 沿岸边上岸':g.snack?'E 点餐 · 八味全齐得 S$ 760':'E 旅行手册 · 找红邮筒盖章'):g.lab?g.lab.task:g.atClub?(p.mode==='car'?(g.prefs.assist?'直行进环道 · 方向键接管':'青色上楼 · 黄色下楼'):'逛一逛，按 E 查看活动'):h?'第 '+(h.turns+1)+' / '+attempts+' 球　·　'+h.spot.points+' 分球':o?o.text:j?.chase?.cue?j.chase.cue:j?.kind==='heat'?(g.patrol.air?.lock?'甩开搜索灯，绕到建筑后方':g.sight>0?'拉开距离，躲开巡逻队':'保持隐蔽，等待搜索结束'):j?.kind==='drift'?round(j.score)+' / 1,500 分':s?.trigger==='escape'?s.text:'打开地图，选择目的地'
  const badge:Icon=g.waypoint?'pin':j?'flag':s?'wave':'compass'
  const ski=g.wake
  if(ski){
   const r=wakeGoal(ski,touch)
   html('objectiveBadge','<b style="color:#7effe8">'+r.code+'</b>')
   html('chapter',r.title);html('objective',r.desc)
   const progress=round(ski.meter*100)
   html('missionline','<i style="background:linear-gradient(90deg,#73ffe4 '+progress+'%,#ffffff42 '+progress+'%)"></i>')
   show('missionline',!ski.free);show('mission',true)
  }else if(g.soar){
   const a=g.soar,delta=a.target.y-p.y
   const code=a.free?'自由':a.pilot?'领航':'手动'
   const objective=!a.go?(a.free?'沿金色气流绕岛，随处降落':a.pilot?(touch?'自动跟线 · 点手动接管':'自动跟线 · E 切换全手动'):'对准环心 · 金色环上升补能'):
    a.finished?(a.win?'轻盈落地':a.error):a.free?meters(a.travel)+'　·　'+fmtTime(a.time):
    a.final?'落入圆心　·　低空刹翼':'第 '+(a.index+1)+' / '+a.gates.length+' 环　·　'+(abs(delta)<1.5?'平飞':(delta>0?'升高 ':'下降 ')+round(abs(delta))+' m')
   html('objectiveBadge','<b style="color:#ffe191">'+code+'</b>')
   html('chapter',(touch||innerWidth<1000||innerHeight<600?code:'季风')+'　/　'+a.name)
   html('objective',objective)
   html('missionline',a.gates.map((q,i)=>'<i style="background:'+(a.marks[i]===2?'#ffdf77':a.marks[i]===1?'#52ffe0':a.marks[i]===0?'#ff6b4e':i===a.index?'white':'#ffffff30')+'"></i>').join(''))
   show('missionline',!a.free);show('mission',true)
  }else if(g.cable){
   const a=g.cable
   html('objectiveBadge','<b style="font-size:1.24em;color:#ffd67b">'+pad(a.id+1)+'</b>')
   html('chapter','云带缆车　·　往 '+a.target.name)
   html('objective',a.seated?a.phase+'　·　高度 '+round(p.y+1.73)+' m　·　'+Math.ceil(a.remaining)+'s':a.phase+'　·　约 '+Math.ceil(a.wait-a.elapsed)+'s 后登车')
   html('missionline',Array.from({length:16},(_,i)=>'<i class="'+(i/16<a.progress?'lit':'')+'"></i>').join(''))
   show('missionline',true);show('mission',true)
  }else if(g.rail){
   const a=g.rail,q=a.train,s=metroStations[!a.aboard?a.id:q.stop>=0?q.stop:q.next]||a.station
   const line=a.service.line
   html('objectiveBadge','<b style="font-size:1.04em;color:'+(line?'#ff9a61':'#52ddad')+'">'+s.code+'</b>')
   html('chapter',railNames[line]+'　·　'+a.label)
   const text=!a.aboard?s.name+'　·　'+a.waitingTime:q.stop>=0?s.name+'　·　'+(q.door>.6?'车门开启':'停靠中'):'下一站 '+s.name+'　·　'+Math.ceil(q.eta)+'s　'+round(q.speed*3.6)+' km/h'
   html('objective',text)
   html('missionline',a.service.order.map(id=>'<i class="'+(id===s.id?'lit':'')+'"></i>').join(''))
   show('missionline',true);show('mission',true)
  }else if(g.ride){
   const ride=g.ride,bus=ride.bus,i=bus.station>=0?bus.station:bus.next
   html('objectiveBadge','<b style="font-size:1.3em;color:#d3f658">36</b>')
   html('chapter',ride.label)
   html('objective',(ride.requested?'🔔 已按铃　':'')+stops[i].label+'　·　'+(bus.station>=0?'停靠中':meters(bus.remaining)))
   html('missionline',stops.map((_,n)=>'<i class="'+(i===n?'lit':'')+'"></i>').join(''))
   show('missionline',true);show('mission',true)
  }else{
   html('objectiveBadge',icon(badge,22))
   html('chapter',mission)
   html('objective',touch&&g.holiday?desc.replace('按 E','点互动').replace('互动 互动','互动').replace('E ','点互动 · '):g.cab?g.cab.instruction:j?.bike&&touch?desc.replace('油门 + X 抬轮','油门 + 抬轮').replace('空中按住 X','空中按住抬轮'):touch&&g.flight?desc.replace('按 W 向前滑翔','点前进 · 向前滑翔').replace('按 S 减速','点减速').replace('按空格开伞','点开伞').replace('按空格拉平','点拉平').replace('按空格　·　拉平','点拉平'):desc)
   const total=h?attempts:j?.chase?.track===3?18:j?j.points.length:s?g.chapter.stages.length:0
   const index=h?h.turns+1:j?.chase?.track===3?floor(j.chase.engaged):j?j.index+1:s?g.profile.stage+1:0
   html('missionline',Array.from({length:total},(_,i)=>'<i class="'+(i<index?'lit':'')+'"></i>').join(''))
   if(j?.flight)html('missionline',Array.from({length:7},(_,i)=>'<i style="background:'+(['#ed6d57','#ffca57','#3de6c6'][j.flight!.marks[i]]||(i===j.index?'#f5f0dc':'#ffffff33'))+'"></i>').join(''))
   show('missionline',total>0&&!g.waypoint);show('mission',!!o||!!s||!!j||g.holiday||t<this.hintUntil)
  }
  const club=inHouse(p)&&p.y<6
  const station=club?{name:'QUAY',freq:'LIVE',track:crate[audible(houseStep(Math.floor(t/stepSec)))].name}:bySpiral(p)&&p.y>19.81&&p.z<557.586&&!g.inRun?{name:'NIGHT SHIFT',freq:'103.6',track:'Last Ramp'}:stationsFM[g.prefs.radio]
  html('worldInfo',icon(g.rain>.2?'rain':'sun',15)+g.weather+'<i></i>'+clock(g.hour))
  html('wallet',cash(g.profile.money))
  html('radio',(g.prefs.radio||club||station.freq==='103.6'?icon('wave',16)+' '+station.name+' '+station.freq:icon('mute',15)+' OFF')+(club||t<this.radioUntil?'<small>'+station.track+'</small>':''))
  if(t>=this.lineUntil&&this.voices.length){
   const [who,words]=this.voices.shift()!,box=el('talk')
   box.querySelector<HTMLElement>('.portrait')!.style.backgroundPosition=portrait(who)
   box.querySelector('b')!.textContent=cast[who]
   box.querySelector('span')!.textContent=words
   this.lineUntil=t+clamp(words.length*.143+1.42,3.81,8.6);this.pop('talk')
  }
  show('talk',t<this.lineUntil&&!g.cab)
  show('notice',t<this.newsUntil);show('banner',t<this.titleUntil&&!j);show('saved',t<this.saveUntil)
  const foot=p.mode==='foot',car=p.mode==='car',air=p.mode==='heli'
  if(this.lastMode!==p.mode){this.lastMode=p.mode;this.hintUntil=max(t+12,this.hintUntil)}
  el('hud').classList.toggle('inCar',c.display.inCar)
  show('dashboard',!foot&&!c.display.inCar)
  if(!foot){
   html('rideName',p.bicycle?round(p.legs.power)+' W　/　'+round(p.legs.cadence)+' RPM':(g.nourished>0&&car&&!j?'回充 ×2　'+Math.ceil(g.nourished)+'s　':air?round(p.y)+' m　/　':'')+p.name.toUpperCase())
   const v=String(p.kmh).padStart(3,'0')
   html('speed','<i>'+v.slice(0,p.kmh>99?0:p.kmh>9?1:2)+'</i>'+String(p.kmh))
   html('gear',car?(p.gear===-1?'R':p.kmh<2?'N':String(p.gear)):air?'H':p.speed<0?'R':'D')
   el('rpm').style.transform='scaleX('+clamp(p.rpm)+')'
   if(ski||p.bicycle)html('meters','<span class="meter">'+icon('bolt',14)+'<i><u style="width:'+round(p.boost)+'%;background:'+(p.boost>18?'#46ffe0':'#ff8d5c')+'"></u></i></span>')
   else html('meters','<span class="meter">'+icon('tune',14)+'<i><u style="width:'+round(p.durability)+'%;background:'+(p.durability>30?'var(--paper)':'#ff675b')+'"></u></i></span>'+(car?'<span class="meter">'+icon('bolt',14)+'<i><u style="width:'+round(p.boost)+'%"></u></i></span>':''))
  }
  const dir=abs(g.turn)>2.3?'↶':g.turnDistance>0&&g.turnDistance<132?g.turn>0?'↱':'↰':'↑'
  const howFar=g.turnDistance>0&&g.turnDistance<132?g.turnDistance:g.remaining
  show('direction',!!o&&!ski&&!g.soar&&!g.flight)
  if(o)html('direction','<b>'+dir+'</b><span>'+meters(howFar)+'</span>')
  show('target',!!o)
  if(o){
   const d=dist(o,p)
   const y=o.alt|| (p.mode==='boat'?-1.6:g.w.ground(o))
   const pos=this.target.set(o.x,y+(g.soar?g.soar.final?1.17:o.radius+2.62:g.flight?g.flight.final?6:o.radius+2.7:j?.rescue?5:air?28:10+min(17,d*.048)),o.z).project(c.display.camera)
   const behind=pos.z>1
   let x=pos.x*50+50,py=50-pos.y*50
   if(behind){x=wrap(heading(p,o)-c.cam.yaw)>0?91:9;py=46}
   const side=x>89?' ›':x<11?'‹ ':''
   el('target').style.left=clamp(x,10,90)+'%';el('target').style.top=clamp(py,18,62)+'%'
   html('target',(side==='‹ '?side:'')+(g.soar?g.soar.final?'落点　':'':g.flight?g.flight.final?'落点　':(g.flight.index+1)+' / 7　':o.alt&&p.y<o.alt?'↑ '+o.alt+' m　':'')+meters(d)+(side===' ›'?side:''))
   show('target',!g.cycle&&d>(o.radius+3)&&t>this.bannerTime+1.3&&(!ski||!!side||behind)&&(!g.soar||g.soar.go&&(!!side||behind||abs(g.soar.aim)>.599||g.soar.final))&&(!g.flight||!g.jobWaiting))
  }
  const yard=g.stealth,r=j?.rescue
  show('pursuit',!!g.cycle||!!ski||!!g.soar||!!g.lab||g.heat>0||!!j?.bike||!!yard||!!r||!!j?.bus||!!g.flight)
  if(g.cycle){
   const a=g.cycle,bar=round(p.boost)
   const alert=p.legs.fatigue,ink=alert?'#ff8367':bar<23?'#ffd16f':'#bafa68'
   const line=alert?'松开冲刺 · 恢复中':a.danger?'变线超车':a.draft>.13?'跟车 '+round(100*a.draft)+'%　'+a.tucked.toFixed(1)+' s':a.wind<0?'顺风 '+abs(a.wind).toFixed(1)+' m/s':'逆风 '+a.wind.toFixed(1)+' m/s'
   const rank=a.id===0?'目标 68 s':a.standing+' / '+a.group.length+(a.id===2?'　'+a.self.points+' 分':'')
   html('pursuit','<strong style="color:'+ink+'">'+rank+'　·　'+bar+'%</strong><small>'+line+'</small><em><i style="background:'+ink+';width:'+bar+'%"></i></em>')
  }else if(ski)html('pursuit',wakeTelemetry(ski))
  else if(g.soar){
   const a=g.soar,v=abs(p.vy),color=a.heat>.3?'#ffcc61':a.energy<14?'#ff9177':'#81f9e1'
   const wind=abs(a.slip)
   html('pursuit','<strong style="color:'+color+'">'+round(max(0,a.height))+' m　·　'+round(a.speed*3.6)+' km/h</strong>'+
    '<small>'+(p.vy>=0?'↑':'↓')+' '+v.toFixed(1)+' m/s　'+(a.heat>.3?'上升气流':'侧风 '+(a.slip>0?'→':'←')+' '+wind.toFixed(1))+'</small>'+
    '<em><i style="background:'+color+';width:'+a.energy+'%"></i></em>')
  }else if(g.lab){html('pursuit',telematics(g,touch))}
  else if(g.flight){
   const f=g.flight,low=f.opened&&p.y<4.37&&!f.used
   const color=low?'#ffb45d':f.ready?'#fbde71':'#58eed8'
   html('pursuit','<strong style="color:'+color+'">'+p.y.toFixed(p.y<10?1:0)+' m　·　'+p.kmh+' km/h</strong>'+
    '<small>↓ '+(-p.vy).toFixed(1)+' m/s　·　风 '+(f.wind>0?'←':'→')+' '+abs(f.wind).toFixed(1)+'</small>'+
    '<em><i style="background:'+color+';width:'+clamp(p.y/181)*100+'%"></i></em>')
  }else if(j?.bike){
   const b=j.bike,meter=clamp(b.score/2650)
   const word=b.effect>0?b.note+(b.bonus?' +'+b.bonus:''):p.air?(p.trick>.61?'飞燕展翅':touch?'按住抬轮':'空中按住 X'):p.wheelie>.2?'抬轮 '+round(p.wheelie*57.3)+'°':'侧倾 '+round(abs(p.roll)*57.3)+'°'
   html('pursuit','<strong style="color:#cefb68">'+b.score+' / 2650</strong><small>'+word+'　·　连中 '+b.chain+'</small>'+
    '<em><i style="background:#c5ed5e;width:'+meter*100+'%"></i></em>')
  }else if(j?.bus){
   const b=j.bus,lamp=b.lamp(p,g.t),ready=b.ready(p)
   const lit=lamp?.light==='红灯'?'#ff8369':lamp?.light==='黄灯'?'#ffcd62':'#bffa73'
   const info=lamp?'<span style="color:'+lit+'">'+lamp.light+'　'+lamp.distance+' m</span>':p.kmh>65?'<span style="color:#ff8861">超速</span>':'限速 65'
   html('pursuit','<strong style="color:#d1fa7c">★ '+b.rating.toFixed(1)+'　·　'+b.passengers+' 人在车上</strong><small>'+
    (b.open?'车门开启　·　请稍候':ready?'停靠就绪　·　按 E 开门':info+'　·　精准 ×'+b.perfect)+'</small>'+
    '<em><i style="background:#c5ed5e;width:'+round(b.open?100*b.dwell/doorSeconds:b.quality)+'%"></i></em>')
  }else if(r){
   const ready=r.canLock(p),ok=(v:boolean)=>v?'var(--sea)':'#ffb559',range=dist(p,r.target)
   html('pursuit','<strong style="color:'+ok(ready||r.active)+'">'+(r.active?r.instruction(p)+'　'+round(r.progress*100)+'%':ready?'F　锁定悬停':r.home?'准备交接':'进近条件')+'</strong>'+
    '<small style="letter-spacing:0"><span style="color:'+ok(range<=25)+'">≤ 25 m</span>　<span style="color:'+ok((r.home||p.y>=9)&&p.y<=38)+'">'+(r.home?'≤ 38':'9–38')+' m 高</span>　<span style="color:'+ok(p.kmh<=70)+'">≤ 70 km/h</span></small>'+
    '<em><i style="width:'+round(100*(r.active?r.progress:clamp(1-range/300)))+'%;background:'+ok(ready||r.active)+'"></i></em>')
  }else if(yard){
   const color=yard.spotted?'#ff785e':'var(--sea)'
   html('pursuit','<strong style="color:'+color+'">'+(yard.spotted?'被发现中':p.crouch?'潜行中':'警戒区')+'　'+(yard.silent?'零警报':'警报 ×'+yard.alarms)+'</strong>'+
    '<small>暴露 '+round(yard.exposure*100)+'%　·　脉冲 '+(yard.cooldown?Math.ceil(yard.cooldown)+' s':'就绪')+'</small><em><i style="width:'+round(yard.exposure*100)+'%"></i></em>')
  }else if(g.heat){
   html('pursuit',watchStatus(g,touch))
  }
  show('combo',!!g.soar?.combo||g.driftTime>0&&g.drift>10||p.air&&car)
  if(g.soar?.combo)html('combo',g.soar.combo)
  else if(p.air)html('combo',round(p.jumpDistance)+' m　腾空')
  else if(g.driftTime>0)html('combo','漂移　'+round(g.drift)+'　×'+g.chain.toFixed(1))
  const prompt=g.interact
  if(g.touring&&!g.current&&!g.stage)show('mission',false)
  const viewpoint=g.inRun?-1:viewNear(p)
  const tip=yard?.copying?'取证中 · '+Math.floor(yard.copy/copyTime*100)+'%':prompt?(touch?'':key('E'))+prompt:foot&&(!yard||j?.index===3)&&g.parked.some(a=>dist(a,p)<6)?(touch?'':key('F'))+'驾驶车辆':viewpoint>=0&&!g.profile.pictures[viewpoint]?key('P')+'取景 · '+views[viewpoint].name:!g.inRun&&g.nearbyTape?'♫　附近有隐藏磁带':''
  const wing=g.soar
  const call=ski?wakeCue(ski,touch):wing?(wing.finished?tip:!wing.go?touch?'点击起飞':key('W')+' 迎风起飞':wing.final&&wing.height<6&&wing.flare<.1?(touch?'按住刹翼':key('空格')+' 刹翼'):''):g.flight?(g.flight.ready?(touch?'点开伞':key('空格')+' 开伞'):g.flight.opened&&p.y<4.37&&!g.flight.used?(touch?'点拉平':key('空格')+' 拉平'):''):r?.canLock(p)?(touch?'点悬停':key('F'))+(r.home?'降落交接':'放下吊篮'):air&&prompt?key('F')+prompt:j?.sea?'':tip
  html('interact',call);show('interact',!!call)
  el('hud').classList.toggle('railCab',!!g.rail?.aboard&&g.rail.view===0)
  const timedRace=j?.kind==='race'||!!j?.sea||!!g.lab
  const count=(timedRace||!!j?.cycle||!!j?.flight||!!j?.bike)&&!!j&&j.elapsed<.88
  const launch=ski&&!ski.ready&&ski.time<.827&&!ski.free
  show('countdown',!!count||!!launch)
  if(launch)html('countdown',ski.countdown>0?String(Math.ceil(ski.countdown)):'GO!')
  if(count&&j)html('countdown',j.elapsed<0?String(Math.ceil(-j.elapsed)):'GO!')
  show('timer',!!j&&!j.flight||g.stageTimer>0||!!ski&&!ski.free)
  if(ski)html('timer',icon('clock',18)+' '+fmtTime(ski.stunt?ski.left:ski.now)+(ski.stunt?'<small>目标 11,200</small>':''))
  show('shotMeter',!!h)
  if(h){
   html('timer',icon('trophy',19)+h.score+' / '+h.court.goal+' 分')
   const offset=50+h.aim*50,center=h.sweet*100,range=h.tolerance*100
   html('shotMeter','<b>'+(h.fly?(h.hint||'出手！'):touch?'左右调准　·　按住投篮后松开':'A / D 调准　·　按住空格蓄力，松开投篮')+'</b>'+
    '<div><small>方向</small><span><i style="left:'+(50-h.aimBand*50)+'%;width:'+h.aimBand*100+'%"></i><em style="left:'+offset+'%"></em></span></div>'+
    '<div><small>力量</small><span><i style="left:'+(center-range)+'%;width:'+2*range+'%;background:var(--gold)"></i><em style="left:'+h.power*100+'%"></em></span></div>')
  }else if(j?.cycle){
   const a=j.cycle
   html('timer',icon('clock',18)+' '+fmtTime(max(0,a.time))+'<small>'+(a.index===a.lines.length-1?'终点':'抢分 '+(a.index+1))+'　'+round(a.delta)+' m</small>')
  }else if(j?.trip){
   html('timer',icon('camera',18)+' '+j.trip.index+' / 4<small>'+j.score+' 分</small>')
  }else if(j?.cab){
   const a=j.cab
   show('timer',!a.locked)
   html('timer',a.picking?'TAXI<small>减速 · 按 E</small>':'★ '+(a.rating/10).toFixed(1)+'<small>'+fmtTime(a.seconds)+'</small>')
  }else if(j||g.stageTimer>0){
   const value=j?j.limit&&!timedRace?max(0,j.limit-max(0,j.elapsed)):max(0,j.elapsed):g.stageTimer
   html('timer',icon('clock',18)+' '+fmtTime(value)+(timedRace&&j&&!g.lab?'<small>目标 '+fmtTime(j.limit)+'</small>':''))
  }
  const hint=ski?wakeHint(ski):wing?key('A D')+' 转向　'+key('W S')+' 俯冲 / 抬翼　'+key('Shift')+' 加速　'+key('空格')+' 刹翼　'+
   (wing.free?'':key('E')+(wing.pilot?' 手动　':' 领航　'))+key('V')+' 视角　'+key('R')+' 重飞　'+key('F')+' 离开':g.cable?key('V')+' 换视角　'+key('W')+' 按住快放　'+key('E')+' 直达下一站　'+key('R')+' 返回上车站':g.lab?key('E')+' 辅助切换重开　'+(g.lab.race?key('W')+' 加速　'+key('A D')+' 接管　'+key('V')+' 切换视角　'+key('R')+' 重赛':key('W S')+' 前进 / 倒车　'+key('空格')+' 刹停　'+key('V')+' 视角　'+key('R')+' 重练'):
   g.flight?key('A D')+' 转弯　'+key('W S')+(g.flight.opened?' 前进 / 刹车　':' 俯冲 / 抬头　')+key('空格')+(g.flight.opened?' 拉平　':' 开伞　')+key('V')+' 视角　'+key('R')+' 重来':
   g.rail?(g.rail.aboard?key('V')+' 换座　'+key('E')+' 下车　':key('X')+' 快进上车　'+key('F')+' 换方向　')+key('R')+' 出站':
   g.ride?key('V')+' 换座　'+key('E')+' 按铃 / 下车　'+key('R')+' 返回上一站':
   p.deck?key('W A S D')+(p.swim>.4?' 游泳':' 移动')+'　'+key('Shift')+' 加速　'+key('P')+' 拍照　'+key('R')+' 下楼':
   j?.cycle?key('W')+' 踩踏　'+key('A D')+' 变线　'+key('Shift')+' 冲刺　'+key('V')+' 视角　'+key('R')+' 重赛　'+key('F')+' 退赛':
   j?.trip?key('E')+(j.trip.auto?' 手动接管　':' 领航　')+key('V')+' 视角　'+key('R')+' 回正　'+key('F')+' 结束行程':
   j?.cab?key('W S')+' 油门 / 刹车　'+key('E')+' 靠边停车　'+key('V')+' 视角　'+key('R')+' 回正':
   j?.bus?key('W S')+' 油门 / 刹车　'+key('E')+' 开门　'+key('V')+' 视角　'+key('R')+' 重置':
   j?.sea?key('Shift')+' 加速　'+key('空格')+' 急减速　'+key('A D')+' 转向':
   air?key('空格')+' 上升　'+key('X')+' 降低　'+key('Q E')+' 横移　'+key('F')+(r?' 悬停救援':' 降落'):
   yard?key('X')+' 潜行　'+key('J')+' 脉冲　'+key('E')+' 取证　'+key('F')+' 上车':
   g.chase?.onFoot?key('W A S D')+' 移动　'+key('Shift')+' 奔跑　'+key('E')+(g.chase.collected?' 换路线　':' 取钥匙　')+key('F')+' 上车　'+key('J')+' 残影':
   g.chase?.track&&!g.chase.away?key('W S')+' 油门 / 刹车　'+key('A D')+' 转向　'+(g.chase.track===3?key('E')+' 广播　':'')+key('J')+' 残影　'+key('R')+' 重开':
   g.heat&&(foot||car)?(foot?key('Shift')+' 奔跑　'+key('X')+' 潜行　'+key('F')+' 上车':key('Shift')+' 氮气　'+key('空格')+' 手刹　'+key('F')+' 下车')+'　'+key('J')+' 放出残影　'+key('M')+' 地图':
   foot?key('W A S D')+' 移动　'+key('Shift')+' 奔跑　'+key('空格')+' 跳跃　'+key('F')+' 上车　'+key('V')+' 视角':
   p.mode==='boat'?key('W S')+' 油门　'+key('A D')+' 转向　'+key('E')+' 靠岸':
   j?.bike?key('W X')+' 抬前轮　'+key('X')+' 空中特技　'+key('空格')+' 后刹　'+key('R')+' 回正':
   p.bicycle?key('W')+' 踩踏　'+key('S')+' 刹车　'+key('Shift')+' 冲刺　'+key('H')+' 响铃　'+key('V')+' 视角':
   p.bike?key('W X')+' 抬前轮　'+key('空格')+' 后刹　'+key('Shift')+' 氮气　'+key('V')+' 视角':
   (t-this.introStart<11?key('W S')+' 油门 / 刹车　'+key('A D')+' 转向　'+key('Shift')+' 氮气　'+key('空格')+' 手刹':key('F')+' 下车　'+key('V')+' 视角　'+key('N')+' 电台　'+key('M')+' 地图　'+key('Esc')+' 暂停')
  html('hint',hint);show('hint',!touch&&!h&&(!!ski||!!wing||!!g.cable||!!g.lab||!!g.rail||!!g.flight||!!g.ride||!!g.cycle||!!g.trip||!!p.deck||!!yard||!!j?.bike||!!g.heat||t<this.hintUntil))
 }
}
