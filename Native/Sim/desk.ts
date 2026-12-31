import {clamp,mod,offset} from '../../src/math'
import {story,finales} from '../../src/sg/life/story'
import {Excursion,stationAt,station,type Ticket} from './excursion'
import {movieReel} from './cinema'
import {stageReel} from './performance'
import {riverReel} from './river'
import {clubReel} from './club'
import {emberReel} from './ember'
import {teaReel} from './tea'
import {studioReel} from './studio'
import {Ceramics,Kitchen,Receipt} from './craft'
import {WildLens} from './wildLens'
import {custodyShot} from './booking'
import {nightReel} from './midnight'
import {rooftopReel} from './rooftop'
import {Surf} from './surf'
import {SwimMeet,Rackets,Hoops,Spar} from './sports'
import {shipReel} from './shipReel'
import {Monsoon,BayFall} from './air'
import {highStops,infinity,wingsuit,roofPose} from '../../src/sg/skyPath'
import {monsoon} from '../../src/sg/airspace'
import {skyPool} from '../../src/sg/highTide'
import {basins,waterLine} from '../../src/sg/venues/basin'
import {byId} from '../../src/sg/places'
import {tickets,Express,SkyCar,Coach} from './passenger'
import {Crew} from './crew'
import {Salon,fleet} from './salon'
import {PhotoCamera} from './photoCamera'
import {hhmm,skies,type WeatherKind} from '../../src/sg/climate'
import {metres} from '../../src/sg/places'
import {Settings,type Line} from './settings'
import {JourneyMap,nearby,walkIn,visit,type Store} from './itinerary'
import type {Command} from './wire'
import {Keys,type Driver} from './driver'

export type Frame=ReturnType<Driver['step']>
type Page='station'|'crew'|'jobs'|'title'|'pause'|'map'|'settings'|'weather'|'cast'|'garage'|'story'|'choice'|'end'|'retry'|'shops'|'help'|'quit'|'photo'|'credits'
type Tab={title:string;latin:string;rows:Line[];detail?:string;action?:string;tip?:string}
const pages:Record<string,Page>={L:'crew',Y:'jobs',T:'weather',C:'cast',G:'garage',M:'map',P:'photo','/':'help'}
export const raw=(id:string,head:string,tag?:string,note?:string):Line=>({id,head,tag,note})
const slips=[
 ['步行与驾驶','移动',[
  ['WASD','前进、倒车和转向'],['鼠标','直接环视，步行、驾驶和瞄准可分别调速'],['滚轮','调整镜头远近'],['F','上下车，抢走有人驾驶的车会加一星'],['B','摆脱通缉后可叫摩托'],['R','无通缉时叫车，任务中可重试'],['Shift','奔跑或氮气加速'],['空格','跳跃或手刹'],['K','慢走'],['V  /  Z','切换视角或按住回头看']]],
 ['街边与室内','互动',[
  ['E','进店、打招呼、搭乘电梯'],['Esc','出门或下楼'],['X','下蹲或站起'],['Q','拔枪或收枪'],['5  /  6','AK-47  /  加特林'],['左键  /  U','出拳或射击'],['右键  /  I','举枪瞄准'],['1 - 4','切换角色'],['M  /  C  /  G','地图、人物和车库'],['T  /  P','天气和摄影']]],
 ['地图与镜头','导航',[
  ['E','设置或取消导航'],['Enter','快速前往选定地点'],['F','查找地标、英文路名和坐标'],['空格  /  R','全岛视野或当前位置'],['鼠标','拖动平移，滚轮缩放'],['左右方向键','切换分组'],['H','显示或隐藏界面'],['F3  /  F9','帧率或全屏'],['O','释放或锁定鼠标'],['Tab','暂停并打开菜单']]],
 ['飞行与手柄','控制',[
  ['空格  /  X','升高或下降'],['W  /  S','固定翼加减速，A / D 倾斜转弯'],['J  /  L','直升机平移，固定翼辅助转向'],['B','直升机悬停，固定翼减速'],['左摇杆','移动或转向'],['右摇杆','环视，按下切换视角'],['B  /  X','上下车或互动'],['Y','拔枪或收枪，方向键下换枪'],['RT  /  LT','加速和倒车，徒步时攻击和瞄准'],['A','手刹或跳跃，菜单中确认，B 返回']]]
] as const
const weather=Object.keys(skies) as WeatherKind[]
const grades=['实况','固定','加速']
const clocks=['sg','hold','cycle'] as const
const day=[['日出',7],['午后',14.5],['落日',18.87],['蓝调时刻',19.347],['午夜',.2]] as const
const weekday=(h:number)=>hhmm(h)
const lab=(value:number)=>'S$ '+value.toLocaleString('en-US')
const tip='上下选择     左右调整'
const control=(x:string)=>x==='Enter'||x==='Accept'||x==='PadA'
const back=(x:string)=>x==='Back'||x==='Escape'||x==='Backspace'
const tab=(g:Driver):Line[]=>[
 raw('play','继续游戏','Esc'),
 raw('map','全岛地图','M'),
 raw('jobs',g.shifts.run?.name||'城市活动','Y'),
 raw('story',g.career.playing?'当前章节':'赤道电台','剧情'),
 raw('shops','城市生活','店铺'),
 raw('cast','角色与穿搭','C'),
 raw('garage','车库','G'),
 raw('weather','时间与天气','T'),
 raw('photo','摄影','P'),
 raw('crew','局域网车队','L'),
 raw('settings','设置'),
 raw('help','操作说明','/'),
 raw('title','回到主菜单')
]
export class Desk{
 readonly settings:Settings
 readonly crew:Crew
 private history:{page:Page,index:number}[]=[]
 page?:Page
 private ticket?:Ticket
 private dt=0
 map?:JourneyMap
 stores:Store[]=[]
 private help=0
 private index=0
 private elapsed=0
 private loaded=false
 private error=''
 private act=0
 salon?:Salon
 private viewfinder=new PhotoCamera()
 photoOptions(){return this.page==='photo'?this.viewfinder.optics:undefined}
 private shutter=0
 private hidden=false
 private showing=false
 exit=false
 private study=0
 constructor(readonly g:Driver,readonly demo:boolean,dir:string){
  this.crew=new Crew(g)
  this.settings=new Settings(dir,demo)
  if(!demo){
   const {sky}=g.i,v=this.settings.v
   sky.weather=v.weather;sky.setTime(v.clock,v.hour)
   sky.step(g.i.p,0,Date.now(),true)
   this.open('title')
  }
 }
 get prefs(){return {...this.settings.v,rev:this.settings.revision,shot:this.shutter,film:this.g.film,exit:this.exit}}
 private message(s:string){this.error=s}
 private write(){if(!this.settings.write())this.message('设置保存失败，请检查存档目录权限')}
 private open(page:Page,push=true){
  const {g}=this
  const {i}=g
  if(page===this.page)return
  if(page==='crew')this.crew.refresh()
  if(page==='title'){i.cancelTakeover();this.history.length=0}
  else if(push&&this.page)this.history.push({page:this.page,index:this.index})
  this.error=''
  this.page=page
  this.index=0
  this.map=page==='map'?new JourneyMap(g,this.crew.pins):undefined
  if(page==='shops')this.stores=nearby(g)
  if(this.salon)g.room?.restore()
  this.salon=page==='garage'||page==='cast'?new Salon(g,page==='garage'):undefined
  if(page==='photo'){
   this.viewfinder.enter(g.lens)
   this.hidden=false
  }
  this.elapsed=0
  if(page==='story'&&!g.career.playing)this.index=0
  this.showing=page==='title'||this.history.some(t=>t.page==='title')
  g.attack=false;g.warp++
 }
 private previous(){
  if(this.page==='title'){this.open('quit');return}
  if(this.page==='choice'||this.page==='retry')return
  if(this.page==='jobs'&&this.g.shifts.interrupt){
   if(this.g.shifts.result){this.g.shifts.leave();this.resume()}
   return
  }
  if(this.page==='end'){this.g.career.page='';this.resume();return}
  const q=this.history.pop()
  if(q){this.open(q.page,false);this.index=q.index}
  else this.resume()
 }
 private resume(){
  this.history.length=0
  if(this.salon)this.g.room?.restore()
  this.salon=undefined
  this.page=undefined;this.map=undefined
  this.error='';this.showing=false
  this.g.attack=false;this.g.warp++
 }
 private climate(k:number,shift:number){
  const {sky,p}=this.g.i,v=this.settings.v
  if(k===0)sky.setTime(clocks[mod(clocks.indexOf(sky.mode)+shift,3)])
  if(k===1)sky.setTime('hold',Math.round(sky.hour*12+shift)/12)
  if(k>=2&&k<2+day.length){
   const t=k===2?sky.sun.sunrise: k===4?sky.sun.sunset-.3:k===5?sky.sun.sunset+.19:day[k-2][1]
   sky.setTime('hold',t)
  }
  if(k===2+day.length)sky.weather=weather[mod(weather.indexOf(sky.weather)+shift,weather.length)]
  if(k===3+day.length){sky.weather='live';sky.setTime('sg')}
  sky.step(p,0,Date.now(),true)
  v.weather=sky.weather;v.clock=sky.mode;v.hour=sky.hour
  this.g.warp++
  this.write()
 }
 private action(id:string,dir:number){
  const {g}=this
  const {i,career}=g
  const error=(s:string)=>s?this.message(s):this.resume()
  if(id==='Back')return this.previous()
  if(this.page==='station'&&this.ticket){
   const row=this.ticket.rows[this.index]
   if(!row)return
   const dest=row.go()
   if(dest instanceof Excursion?g.board(dest):visit(g,dest,g.camera.aspect)){
    this.resume();g.notify('');const before=i.sky.mode+'-'+i.sky.hour
    row.after?.()
    if(row.after&&before!==i.sky.mode+'-'+i.sky.hour){
     this.settings.v.clock=i.sky.mode;this.settings.v.hour=i.sky.hour;this.write()
    }
    if(row.model!==undefined){this.open('garage');this.salon?.select(Math.max(0,fleet.indexOf(row.model)))}
    if(row.photo){g.step({dt:0,held:0,dx:0,dy:0,aspect:g.camera.aspect});this.open('photo')}
   }
   else this.message('当前无法前往')
   return
  }
  if(this.page==='crew'){
   const q=this.crew.action(id)
   if(q.reset)this.index=0
   if(q.error)this.message(q.error)
   if(q.back)this.resume()
   return
  }
  if(this.page==='jobs'){
   if(id==='receipt'){this.message('票根已保存');return}
   const msg=g.shifts.choose(id,this.index)
   if(msg)this.message(msg)
   else if(id==='list')this.index=0
   else this.resume()
   return
  }
  if(this.page==='settings'){
   if(!this.settings.adjust(id,dir))this.message('设置没有保存')
   return
  }
  if(this.page==='weather'){this.climate(this.index,dir);return}
  if(this.page==='shops'&&this.stores[this.index])return error(walkIn(g,this.stores[this.index]))

  if(this.page==='help'){this.help=mod(this.help+dir,slips.length);this.index=0;return}
  if(this.page==='choice'){
   career.choose(this.index)
   if(career.page==='choice')career.page=''
   this.resume()
   return
  }
  switch(id){
   case 'play':this.resume();return
   case 'continue':this.resume();return
   case 'start':{
    if(g.shifts.run){this.message('当前活动仍在进行，按 Y 进入活动页');return}
    if(career.patrol.heat&&!career.playing){this.message('先摆脱追踪再接听电台');return}
    const {at}=career.prepare()
    if(!visit(g,at,g.camera.aspect)){this.message('当前起点被占用');return}
    career.begin();this.resume();return
   }
   case 'stop':career.stop();g.changes++;this.resume();return
   case 'done':career.page='';this.resume();return
   case 'exit':this.exit=true;return
   case 'photo':if(this.showing)return;this.open('photo');return
   case 'crew':case 'jobs':case 'pause':case 'story':case 'shops':case 'cast':case 'garage':
   case 'weather':case 'settings':case 'help':case 'map':case 'title':
   case 'credits':case 'quit':this.open(id);return
  }
 }

 private rows():Tab{
  const {g,page}=this
  const {i,career}=g,db=career.db,c=career.chapter||story[0]
  const mission=career.playing
  switch(page){
   case 'title':return {title:'赤道',latin:'EQUATOR RUN',
    rows:[
     raw('play',g.save.last?'继续旅程':'自由探索','ENTER'),
     raw('story','赤道电台',db.chapter<story.length?'第 '+(db.chapter+1)+' 章':'已完成'),
     raw('map','选择出发点','M'),raw('settings','设置'),raw('help','操作说明','/'),
     raw('credits','制作与来源'),raw('quit','退出游戏')]}
   case 'station':{
    const {title,latin,detail,rows}=this.ticket!
    return {title,latin,detail,rows:rows.map((r,k)=>raw('fare'+k,r.head,r.tag,r.note)),action:'出发'}
   }
   case 'pause':return {title:'暂停',latin:'PAUSE',rows:g.tour||g.i.takeover?tab(g).filter(q=>
     ['play','weather','photo','help','settings'].includes(q.id||'')||!!g.i.takeover&&q.id==='title'):tab(g)}

   case 'settings':{
    const rows=this.settings.rows()
    const note=rows[this.index]?.note
    return {title:'设置',latin:'OPTIONS',rows,tip:note?'←  →   '+note:tip,action:'调整'}
   }
   case 'weather':{
    const s=i.sky
    const time=[s.sun.sunrise,14.5,s.sun.sunset-.3,s.sun.sunset+.19,.2]
    return {title:'时间与天气',latin:'SINGAPORE   /   UTC +8',
     rows:[raw('mode','时间模式',grades[clocks.indexOf(s.mode)]),raw('time','本地时刻',weekday(s.hour)),
      ...day.map(([v],j)=>raw('set',v,weekday(time[j]))),
      raw('climate','天气',skies[s.weather]),raw('live','同步新加坡','实况')],
     tip:'左右切换     手动调节每次 5 分钟',action:'调整'}
   }
   case 'crew':return this.crew.panel()
   case 'jobs':return g.shifts.panel()
   case 'shops':return {title:'城市生活',latin:'OPEN DOORS',rows:this.stores.map(a=>raw('enter',a.title,metres(a.d),a.note)),action:'进门'}
   case 'help':{
    const [title,,items]=slips[this.help]
    return {title,latin:'CONTROLS      0'+(this.help+1)+' / 04',rows:items.map(([key,name])=>raw('turn',name,key)),
     action:this.help===slips.length-1?'回到首页':'下一页',tip:'左右翻页     '+slips.map(q=>q[1]).join('   /   ')}
   }
   case 'story':return {title:c.name,latin:c.title.toUpperCase(),detail:c.summary,rows:[
    raw(mission?'play':'start',mission?'继续章节':!career.chapter?'重新开始故事':db.stage?'从检查点继续':'开始章节',
     '第 '+(career.chapter?db.chapter+1:1)+' 章',mission?career.stage?.title:'报酬    '+lab(c.pay)),
    mission?raw('stop','退出章节','保留进度'):raw('Back','返回')]}
   case 'retry':return {title:'重新出发',latin:'RETRY',detail:career.reason,rows:[raw('start','重试这一段'),raw('stop','返回自由探索')]}
   case 'choice':return {title:'最后一卷录音',latin:'ON THE AIR',detail:'快天亮了，母带给谁？',
    rows:finales.map((f,j)=>raw('choose',f.name,lab(f.reward),j?'把母带交给沈渡':'让全岛听见原声'))}
   case 'end':{
    const f=finales[db.ending]||finales[0]
    return {title:f.name,latin:'THE END',detail:f.detail,rows:[raw('done','回到街头')]}
   }
   case 'quit':return {title:'退出游戏？',latin:'SIGN OFF',rows:[raw('Back','返回'),raw('exit','保存并退出')]}
   case 'credits':return {title:'制作与来源',latin:'EQUATOR RUN   /   8.0.0',
    rows:[raw('Back','新加坡 · 2070','SUSAN JAY'),raw('Back','渲染','Unreal Engine 5'),
     raw('Back','数据','OpenStreetMap'),raw('Back','天气','data.gov.sg'),
     raw('Back','字形','Noto Sans CJK   /   Barlow'),raw('Back','部分材质','Poly Haven'),
     raw('Back','返回')],detail:'这座虚构的城市以新加坡为原型，道路和位置参考公开地理数据，建筑细节、未来设施与室内陈设均为艺术创作'}
   default:return {title:'赤道',latin:'EQUATOR RUN',rows:[]}
  }
 }
 private atlas(k:string){
  const a=this.map!
  if(a.focus){
   if(k==='Escape'||k==='Back'){a.focus=false;return}
   if(k==='Backspace'){a.filter(a.query.slice(0,-1));return}
   if(k==='Clear'){a.filter('');return}
   if(k.startsWith('Paste,')){a.filter(k.slice(6));return}
   if(k.startsWith('Text,')){a.filter(a.query+k.slice(5));return}
   if(k==='Enter'){a.focus=false;if(a.dest)a.center(a.dest);return}
   if(!k.startsWith('Row')&&k!=='Down'&&k!=='Up'&&!k.startsWith('Pin,'))return
  }
  if(back(k)||k==='M')return this.previous()
  if(k==='F'){a.focus=true;return}
  if(k==='Clear'){a.filter('');a.focus=true;return}
  if(k==='Right'||k==='D')a.next(1)
  if(k==='Left'||k==='A')a.next(-1)
  if(k==='Up'||k==='W')a.highlight(a.pick-1)
  if(k==='Down'||k==='S')a.highlight(a.pick+1)
  if(k==='PageUp')a.highlight(a.pick-8)
  if(k==='PageDown')a.highlight(a.pick+8)
  if(/^Row\d+$/.test(k))a.highlight(Number(k.slice(3)))
  if(k==='Space'||k==='Home')a.home()
  if(k==='R')a.center()
  if(k==='V'&&a.dest)a.center(a.dest,68)
  const [,x,z,factor]=k.split(',').map(Number)
  if(k==='Plus')a.zoom(1.68)
  if(k==='Minus')a.zoom(1/1.68)
  if(k.startsWith('Zoom,')&&[x,z,factor].every(Number.isFinite))a.zoom(factor>0?1.32:1/1.32,x,z)
  if(k.startsWith('Pan,')&&[x,z].every(Number.isFinite))a.move(a.x+x,a.z+z)
  if(k.startsWith('Pin,'))this.message(a.pin(x,z))
  if(k==='Stop'){
   if(this.g.career.playing)this.message('当前路线由章节目标决定')
   else this.g.nav.set()
  }
  if(k==='E'||control(k)){
   const stop=k!=='E'&&a.dest?station(a.dest.id):undefined
   const msg=k==='E'?a.route():a.travel(this.g.camera.aspect)
   if(msg)this.message(msg)
   else{
    this.resume()
    if(stop){this.ticket=tickets(this.g,stop);this.open('station')}
   }
  }
 }
 key(k:string){
  const {g}=this
  this.error=''
  if(g.career.custody&&!this.page)return
  if(this.map){this.atlas(k);return}
  if(k==='F3'||k==='H'&&this.page!=='photo'||k==='F9'){
   this.settings.adjust(k==='F3'?'counter':k==='F9'?'fullscreen':'hud',1)
   return
  }
  if(!this.page){
   // Keep pause and camera controls available while the driver's door
   // is moving. A garage, activity or map would change the reserved spot.
   if(g.i.takeover&&!['Tab','Escape','P','T','/'].includes(k))return
   if(g.tour&&!['T','P','/','Tab'].includes(k)){
    g.key(k)
    return
   }
   if(k==='E'){
    const stop=stationAt(g)
    if(stop){this.ticket=tickets(g,stop);this.open('station');return}
   }
   if(g.shifts.run&&['E','R','F','J','X','G'].includes(k)){
    if(!g.shifts.key(k)&&['E','R','F','G'].includes(k))this.open('jobs')
    return
   }
   if(k==='L'&&g.i.p.flying)return
   if(k==='Tab'||k==='Escape'&&!g.room)this.open('pause')
   else if(Object.hasOwn(pages,k))this.open(pages[k])
   else g.key(k)
   return
  }
  if(this.page==='photo'){
   if(back(k)||k==='P')this.previous()
   else if(k==='H')this.hidden=!this.hidden
   else if(control(k)||k==='Space'||k==='Shoot')this.shutter++
   else if(this.viewfinder.key(k,!g.tour)){this.hidden=false;g.warp++}
   return
  }
  if(this.salon){
   if(back(k)||pages[k]===this.page){this.previous();return}
   if(control(k)){
    const msg=this.salon.apply()
    if(msg)this.message(msg)
    else this.resume()
   }else this.salon.key(k)
   return
  }
  if(back(k)||k==='Tab'||pages[k]===this.page){this.previous();return}
  if(this.page==='pause'||this.page==='title'){
   const e=this.rows().rows.find(r=>r.id===k||r.id===pages[k])
   if(e?.id){this.action(e.id,1);return}
  }

  const {rows}=this.rows()
  const n=rows.length
  if(!n)return
  let go=control(k)||k==='E'&&this.page==='station',dir=1
  if(k==='Up'||k==='W')this.index=mod(this.index-1,n)
  if(k==='Down'||k==='S')this.index=mod(this.index+1,n)
  if(k==='Home')this.index=0
  if(k==='End')this.index=n-1
  if(/^(Inc|Dec)\d+$/.test(k)&&['weather','settings'].includes(this.page)){
   this.index=clamp(Number(k.slice(3)),0,n-1)
   dir=k.startsWith('Dec')?-1:1
   go=true
  }
  if(/^Row\d+$/.test(k)){
   const j=Number(k.slice(3))
   if(j>=n)return
   this.index=j
   go=true
  }
  if(k==='Left'||k==='A'||k==='D'||k==='Right'){
   dir=k==='Left'||k==='A'?-1:1
   go=['settings','weather','help'].includes(this.page)
  }

  if(go)this.action(rows[this.index]?.id||'',dir)
 }

 input(c:Command){
  const {g,settings}=this,v=settings.v
  if(!this.loaded){
   this.loaded=true
   if(this.demo){
    v.level=c.quality
    if((c.argument>=260&&c.argument<300)||(c.argument>=310&&c.argument<330))this.study=c.argument
    if(c.argument>=665&&c.argument<683)movieReel(g,c.argument-665)
    if(c.argument>=649&&c.argument<665)stageReel(g,c.argument-649)
    if(c.argument===648){
     g.save.profile.river.window='EQR_1000000000001.png';g.save.profile.flat.frame=-1
     const d=station('home')!;visit(g,d);studioReel(g,d,24)
    }
    if(c.argument>=616&&c.argument<648)riverReel(g,c.argument-616)
    if(c.argument>=592&&c.argument<616)clubReel(g,station('spiral')!,c.argument-592)
    if(c.argument>=568&&c.argument<592)emberReel(g,c.argument-568)
    if(c.argument>=544&&c.argument<568){
     const j=c.argument-544,d=station(j<8?'chess':j<11?'jade':j<14?'tides':'dragon')!
     visit(g,d);teaReel(g,d,j)
    }
    if(c.argument>=520&&c.argument<544){
     const d=station('home')!;visit(g,d);studioReel(g,d,c.argument-520)
    }
    if(c.argument>=504&&c.argument<520){
     const j=c.argument-504,d=station(j<6?'peony':j===13?'taste=6':j===14?'post=1':j===15?'island':'hawker')!
     visit(g,d)
     if(j===15){this.ticket=tickets(g,d);this.open('station')}
     else{
      const m=j<6?new Ceramics(g,d,j%3):j<10?new Kitchen(g,d,j-6):new Receipt(g,d,j===14?'post':j===13?'beach':'hall',[0,2,5,5,0][j-10])
      g.board(m)
      if(m instanceof Ceramics)m.key(j<3?'J':'V')
      if(m instanceof Kitchen&&j>6){
       m.key('Space')
       for(let k=0;k<[0,582,1157,2214][j-6];k++){
        m.service.stations.forEach((b,index)=>{if(b.center)m.key(String(index+1))})
        m.step(g.input(0),1/60)
       }
      }
      if(j===1||j===12||j===8){g.i.sky.weather='rain';g.i.sky.setTime('hold',20.411);g.i.sky.step(g.i.p,0,Date.now(),true)}
     }
    }
    if(c.argument>=480&&c.argument<504){
     const j=c.argument-480,k=j%12
     const t=new WildLens(g,Math.floor(k/2),k%2)
     g.board(t)
     const w=t.work
     const moment=[3.43,11.141,3.26,9.39,3.316,9.519,3.171,12.01,4.361,9.36,3.13,11.457][k]
     w.view=Math.floor(j/12)
     w.update(moment-w.time)
     if(j>=12){w.aperture=3;w.zoomBy(-.264)}
     w.frozen=true
    }
    if(c.argument>=465&&c.argument<480)nightReel(g,c.argument-465)
    if(c.argument>=450&&c.argument<465)rooftopReel(g,c.argument-450)
    if(c.argument>=435&&c.argument<450||c.argument>=950&&c.argument<956){
     const j=c.argument>=950?[1,2,3,8,10,12][c.argument-950]:c.argument-435
     const m=new Surf(g,[0,0,0,0,0,1,1,2,2,2,3,3,3,4,4][j])
     visit(g,m.door)
     g.board(m)
     m.race.view=[0,0,1,2,0,2,0,1,0,2,0,1,2,0,2][j]
     for(let h=0;h<[0,354,452,603,2660,421,2120,650,1860,14776,885,547,1821,0,710][j];h++){
      m.buttons=h>260?17:1
      if(j>=10&&j<=12&&m.race.bike.clearance>1)m.buttons|=128
      m.step(g.input(m.buttons),1/60)
      if((j===4||j===10||j===11||j===12)&&m.race.bike.clearance>2.046)break
     }
     if(j===9||j===12||j===14){g.i.sky.weather='clear';g.i.sky.setTime('hold',j===9?20.22:18.817);g.i.sky.step(g.i.p,0,Date.now(),true)}
    }
    if(c.argument>=410&&c.argument<435){
     const j=c.argument-410
     const m=j<8?new SwimMeet(g,j%3):j<14?new Hoops(g,(j-8)%3):j<20?new Rackets(g,(j-14)%3,j>=17):new Spar(g)
     visit(g,m.door)
     g.board(m)
     const k=g.input(0)
     if(m instanceof SwimMeet){
      if(j>0)m.key('Space')
      m.game.camera=j===4?2:j===1||j===3||j===6?1:j===7?3:0
      for(let h=0;h<[0,215,246,486,522,288,890,417][j];h++){
       const v=m.game
       if(v.mode==='race'){
        if(!v.me.ready||v.atWall&&!v.me.push&&v.wallIn<.22)m.key('Space')
        else if(v.next<.026)m.key(v.side==='left'?'J':'K')
       }
       m.step(k,1/60)
      }
     }else if(m instanceof Hoops){
      for(let h=0;h<[0,38,65,56,7,22][j-8];h++){
       k.brake=h<44
       k.steer=Math.abs(m.game.aim)>.01?-Math.sign(m.game.aim):0
       m.step(k,1/60)
      }
     }else if(m instanceof Rackets){
      m.game.camera=(j-14)%3
      if(j!==14)m.key('J')
      for(let h=0;h<[0,30,57,121,63,176][j-14];h++)m.step(k,1/60)
     }else if(j>20){
      for(let h=0;h<[0,216,309,489,659][j-20];h++){
       k.gas=1
       if(h%26===0)m.key(h%52?'J':'K')
       m.step(k,1/60)
      }
     }
     if(j===6||j===11||j===24){g.i.sky.weather='clear';g.i.sky.setTime('hold',20.22);g.i.sky.step(g.i.p,0,Date.now(),true)}
    }
    if(c.argument>=390&&c.argument<410)shipReel(g,c.argument-390)
    if(c.argument>=370&&c.argument<390){
     const j=c.argument-370
     const {i}=g
     if(j<11){
      const a=j<=3?roofPose(.41+(j%2)*.156,-9.81,j===2?0:-1.24):
       j<6?{...skyPool,yaw:-.835}:{...basins[(j-6)%3],x:basins[(j-6)%3].x+((j-6)%3===0?1.25:0),z:basins[(j-6)%3].z+((j-6)%3===2?1.28:0),y:waterLine,yaw:j===6?0:-1.531}
      visit(g,j<4?infinity:byId(j<6?'oria':'pool')!)
      i.p.mode='foot'
      i.p.place(a);i.sync();i.populate()
      i.follow.set(a.yaw,0);i.follow.tilt=j===2?-.39:-.124
      if(j===1||j===5||j===9){i.sky.weather='clear';i.sky.setTime('hold',21.87)}
      if(j===3){i.sky.weather='rain';i.sky.setTime('hold',18.406)}
      i.sky.step(i.p,0,Date.now(),true)
     }else visit(g,byId(['hawker','pearl','rivoli','shuttle','marine','liner','spiral','lotus','jade'][j-11])!)
    }
    if(c.argument>=350&&c.argument<370){
     const n=c.argument-350
     if(n<5){
      const at=n<3?highStops[n]:n===3?infinity:{...infinity,...roofPose(.535,-11.,-1.6)}
      visit(g,at)
     }else if(n<12){
      visit(g,wingsuit)
      const f=new BayFall(g,n===8?2:0)
      g.board(f)
      const steps=[0,128,336,421,792,956,635][n-5]
      for(let j=0;j<steps;j++)f.step(g.input(j===0?1:0),1/60)
      if(n===11)f.key('V')
     }else{
      const id=(n-12)%3
      visit(g,station(monsoon[id].id)!)
      const f=new Monsoon(g,id,0)
      g.board(f)
      for(let j=0;j<(n<15?0:n<18?438:n===18?1267:705);j++)f.step(g.input(j===0?1:0),1/60)
      if(n>=15&&n<19){f.key('V');f.key('V')}
      if(n===19)f.key('V')
     }
    }
    if(c.argument>=330&&c.argument<=349){
     const n=c.argument-330
     const q=station(n<8?'train=3':n<15?'cable':'bus36=1')!
     visit(g,q)
     if(n===0){this.ticket=tickets(g,q);this.open('station')}
     else if(n<8){
      const t=new Express(g,1,1)
      g.board(t)
      if(n===1){
       if(t.ride.aboard)t.key('E')
       t.ride.waiting=false;t.key('X')
      }else{
       if(!t.ride.aboard)t.key('X')
       t.ride.view=(n-2)%4
       t.time+=n>=6?41.2:10.7
      }
     }else if(n<15){
      const t=new SkyCar(g,n>=12?3:1,n>=12?4:0)
      g.board(t)
      t.trip.view=(n>=12?n-12:n-8)%3
      if(n!==11)t.trip.step(.456*t.trip.duration)
     }else{
      const t=new Coach(g,n===19?4:0)
      g.board(t)
      t.view=(n-15)%3
      if(n>=18)t.key('X')
     }
    }
    if(c.argument===115)this.open('crew')
    const preset:Page[]=['title','pause','map','settings','weather','cast','garage','shops','help','story','photo','credits']
    if(c.argument>=100&&preset[c.argument-100])this.open(preset[c.argument-100])
    if(c.argument>=800&&c.argument<814){
     this.open('garage')
     this.salon!.select(c.argument-800)
    }
    if(c.argument>=120&&c.argument<134){
     this.open('garage')
     this.salon!.select(c.argument-120)
    }
    if(c.argument>=210&&c.argument<226){
     const id=c.argument-210
     this.open('garage')
     const s=this.salon!
     s.select(id<4?0:id<8?1:id<12?3:5)
     for(let j=0;j<id%4;j++)s.change('rim',1)
     s.spin=1.334
     s.pitch=.043
     s.option=6
     if(id>=8){s.change('neon',1);s.change('decal',1)}
    }
    if(c.argument>=920&&c.argument<924){
     this.open('cast')
     const s=this.salon!
     s.select(c.argument%4)
     s.closer=true
     s.kit=[5,2,0,4][c.argument%4]
    }
    if(c.argument>=700&&c.argument<704||c.argument>=720&&c.argument<752){
     this.open('cast')
     const s=this.salon!
     s.select(c.argument%4)
     s.closer=c.argument<704
     s.kit=c.argument<704?0:Math.floor((c.argument-720)/4)
    }
    if(c.argument>=140&&c.argument<180){
     const key=c.argument-140
     this.open('cast')
     const s=this.salon!
     s.select(key%4)
     s.kit=Math.floor(key/4)%8
     s.closer=key>=32
    }
    if(c.argument>=180&&c.argument<210){
     const step=c.argument%10
     const h=[6.78,7.229,9.53,13.09,17.769,18.873,19.23,21.88,16.03,22.15][step]
     const presets:WeatherKind[]=['mist','after','cloud','clear','cloud','after','after','after','storm','rain']
     const {i}=g
     i.sky.weather=presets[step]
     i.sky.setTime('hold',h)
     i.sky.step(i.p,0,Date.now(),true)
     if(c.argument>=190&&c.argument<200)this.open('title')
    }
    if(c.argument>=230&&c.argument<260){
     this.open('jobs')
     if(c.argument>230){this.index=c.argument-231;this.action('take',1)}
    }
    if(c.argument>=112&&c.argument<=114){
     this.open('map')
     if(c.argument===112)this.map!.filter('nus')
     if(c.argument===113){this.map!.filter('robinson');this.map!.center();this.map!.focus=true}
     if(c.argument===114){this.map!.filter('ntu');this.map!.route();this.resume()}
    }
   }
  }
  if(c.subject&&this.page==='crew')this.crew.receive(c.subject)
  else if(c.subject&&!this.page)g.tour?.receive(c.subject)
  if(this.crew.frame(performance.now(),this.showing))this.resume()
  const wasOpen=!!this.page
  this.elapsed+=c.dt
  if(this.page&&this.page!=='photo'&&!this.map&&this.page!=='cast'&&this.page!=='garage'&&c.scroll)this.key(c.scroll>0?'Down':'Up')
  if(g.tour)g.tour.buttons=this.page?0:c.held
  for(const k of c.keys)this.key(k)
  g.motion=v.reduced?.06:1
  g.i.quality=v.level
  g.lock=!!this.page||this.demo&&(c.argument>=410&&c.argument<520||c.argument>=568&&c.argument<608||c.argument>=616&&c.argument<683)
  this.dt=g.lock?0:c.dt
  g.i.follow.recenter=v.recenter
  const sensitivity=this.page||g.tour||g.room?v.look:g.i.p.mode!=='foot'?v.rideLook:
   g.i.street.hands.drawn&&(c.held&Keys.Aim)?v.aimLook:v.look
  const dx=c.dx*sensitivity,dy=c.dy*sensitivity*(v.mirrorY?-1:1)
  if(!this.page&&!wasOpen)return {...c,dx,dy}
  this.salon?.look({...c,dx,dy})
  if(this.page==='photo')this.viewfinder.move(c.held,dx,dy,c.dt,c.scroll||0,!!g.room)
  return {...c,dt:0,dx:0,dy:0,held:0,axisX:0,axisY:0,scroll:0}
 }
 get actor(){return this.salon&&!this.salon.motor?this.salon.index:this.g.i.active}
 get kit(){return this.salon&&!this.salon.motor?this.salon.kit:this.g.tour?.outfit??this.g.save.profile.kit}
 get posing(){return this.showing||!!this.salon}
 style(a:Frame){
  const {g}=this,{i,career}=g
  g.tour?.compose(a,this.dt)
  if(g.tour?.studio&&i.sky.mode==='hold'){
   const v=this.settings.v
   if(v.clock!=='hold'||Math.abs(v.hour-i.sky.hour)>.001){v.clock='hold';v.hour=i.sky.hour;if(!this.demo)this.write()}
  }
  if(g.shifts.interrupt&&this.page!=='jobs'){this.history=[];this.open('jobs',false)}
  if(career.page&&career.page!==this.page)this.open(career.page,false)
  if(career.custody&&!this.page){
   custodyShot(g,a)
   return
  }
  if(this.page==='photo'){this.viewfinder.apply(g,a);return}
  if(this.salon){this.salon.compose(a);return}
  if(this.study){
   // Development replay only. The input, IK and final UE pose are unchanged.
   if(this.study>=310){
    const p=a.view,s=g.resolve().actor.scale
    const yaw=p.yaw+([1.56,2.68,-.64,1.383][this.study%10]??.51)
    const pos=offset(p,yaw,1.27)
    a.lens.set([-pos.z*100,pos.x*100,(p.y+1.577*s)*100,yaw+Math.PI,-.031,0,29])
    a.hide=false;a.cockpit=false;return
   }
   const preset=Math.floor((this.study-260)/10),p=a.view
   const theta=p.yaw+[1.495,2.519,.533,-1.01][preset],scale=g.resolve().actor.scale
   const distance=preset===3?3.5:4.11
   const pos=offset(p,theta,distance),h=scale*(preset===3?.474:.879)
   const lift=preset===3?-.205:preset===1?.255:.036
   a.lens.set([-pos.z*100,pos.x*100,(p.y+h+lift)*100,theta+Math.PI,-Math.atan(lift/distance),0,preset===3?39:51])
   a.hide=false;a.cockpit=false
   return
  }
  if(!this.posing)return
  const p=i.p,clock=this.elapsed
  const onFoot=p.mode==='foot'
  const motion=vibration(clock,g.motion)
  const pose=g.resolve(this.actor)
  const base=p.yaw+.311+motion*.66
  const fov=onFoot?32:38
  const scale=pose.actor.scale
  const height=onFoot?scale*1.399:p.flying?2.32:.832
  const radius=onFoot?(1.765+motion):p.mode==='car'?5.35:11.17
  const {x,y,z}=p
  const pos=offset({x,z},base,radius)
  const aim=base+Math.PI-Math.atan(.378*Math.tan(fov*Math.PI/360)*g.camera.aspect)
  const lift=onFoot?.081:.43
  a.lens.set([-pos.z*100,pos.x*100,(y+height+lift)*100,aim,-Math.atan(lift/radius),0,fov])
  if(!onFoot){a.hide=false;a.cockpit=false;return}
  pose.stand()
  a.place.set([-z*100,x*100,y*100,0,0,Math.sin(.5*p.yaw),Math.cos(.5*p.yaw),scale])
  a.rig.set(pose.sample({street:true,clock:clock+3.11,phase:0,speed:0,portrait:.0,
   look:motion+.068,pitch:-.024,rest:.03}))
  a.hide=false;a.cockpit=false;a.helmet=false
 }
 panel(){
  if(!this.page)return
  if(this.salon)return {key:this.page,error:this.error,...this.salon.panel()}
  if(this.page==='map')return {key:this.page,error:this.error,...this.map!.panel()}
  if(this.page==='photo')return {key:this.page,hidden:this.hidden,shot:this.shutter,fov:this.viewfinder.lens[6],roll:this.viewfinder.lens[5],compose:!this.g.tour,...this.photoOptions()}
  const t=this.rows()
  this.index=clamp(this.index,0,Math.max(0,t.rows.length-1))
  return {key:this.page,age:this.elapsed,pick:this.index,error:this.error,...t}
 }
}
function vibration(t:number,gain:number){return gain*(.099*Math.sin(.24*t)+.011*Math.sin(t*.353))}
