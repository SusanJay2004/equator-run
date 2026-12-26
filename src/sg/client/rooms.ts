import {StreetVisit} from '../street/visit'
import {StreetDoors} from '../street/guide'
import {roomLabel,placeOf,type Entrance} from '../doorways'
import {DropVisit} from '../venues/dropVisit'
import {photoNumber,collection,galleryDoor} from '../lotusPlan'
import {skyCall,highStops,lobbyStops,downTo,wingsuit,infinity} from '../skyPath'
import {nearestBay} from '../busLine'
import {BusVisit} from '../venues/coachVisit'
import {Midnight} from '../venues/midnight'
import {MetroVisit} from '../venues/metro'
import {Ridges} from '../venues/ridges'
import {ladderAt} from '../gelamCourse'
import {stamps} from '../../quay'
import {refreshment,lime} from '../refreshments'
import {BayVisit} from '../venues/bayVisit'
import {Sailing} from '../venues/sailing'
import {dockEntry} from '../port'
import {DashVisit} from '../venues/dash'
import type {VehicleOrder} from '../../quarter'
import {EmberVisit} from '../venues/ember'
import {emberLink,watch} from '../hillStreet'
import {SurfVisit} from '../venues/surf'
import {pontoon,surfDesk,surfLink} from '../sportsWater'
import {Cruise} from '../venues/cruise'
import type {RiverFilm} from '../../riverFilm'
import {aliases,liftSide} from '../../amberVisit'
import {PinHUD} from '../../pinHud'
import {MileVisit} from '../venues/mile'
import {mileAt,mileGate,mileLink,toMile} from '../goldenMile'
import {atSight,bell,chime,views} from '../outlook'
import {dist2,heading} from '../../math'
import {MarketVisit,PeonyVisit} from '../venues/counter'
import {atCounter} from '../venues/stalls'
import {FilmHUD} from '../../filmHUD'
import type {Print} from '../../matinee'
import {CinemaVisit} from '../venues/cinema'
import {hoopDoors,hoopAt} from '../venues/grounds'
import {QuayVisit} from '../venues/quayVisit'
import {RainVisit} from '../venues/rainVisit'
import {BasketVisit} from '../venues/basketVisit'
import {SparVisit} from '../venues/ringside'
import {ShuttleVisit} from '../venues/shuttle'
import {PoolVisit} from '../venues/pool'
import {TheatreVisit} from '../venues/pearl'
import {ShellVisit} from '../venues/shells'
import {TeaVisit,SlideVisit} from '../venues/courtyard'
import {TeaUI} from '../../teaUI'
import {HomeUI} from '../../homeUI'
import {StudioVisit} from '../venues/studio'
import type {Interior} from '../venues/stage'
import {byId,places,type Waypoint} from '../places'
import {drawer,entry,fold,primary,sub} from './ui'
import {MonsoonVisit} from '../venues/monsoonVisit'
import {Booklet} from '../venues/booklet'
import {nearMarket,mailStop} from '../islandGuide'
import {levelAt} from '../highTide'
import {monsoon} from '../airspace'
import {CableVisit} from '../venues/cableVisit'
import {liftDoors} from '../lineRide'
import {NatureVisit} from '../venues/nature'
import {refuges} from '../refuges'
import type {Moment} from './hud'
import type {Session} from './main'
import {SouthVisit} from '../venues/clubhouse'
import {deckVisit,parkedView} from '../baySpace'
import {eventsNear,label} from '../../club'
const sites=places.filter(p=>p.id==='island'||p.group==='生活'||p.group==='动物'||p.group==='缆车'||p.group==='高架'||p.group==='巴士')
export class Rooms{
 private rolls=new Map<number,RiverFilm>()
 readonly reels=new Map<number,Print>()
 private pins?:PinHUD
 private film?:FilmHUD
 private studio?:HomeUI
 private tea?:TeaUI
 active?:Interior
 readonly prefs={radio:0}
 nourished=0
 readonly doors:StreetDoors
 constructor(private a:Session){this.doors=new StreetDoors(a)}
 private enter(door:Entrance){
  if(this.active||!this.enabled)return
  const a=this.a
  a.controls.clear(true);a.i.street.hands.clear()
  a.r.v.guests.length=a.i.others.length=0
  a.nav.set()
  this.doors.hide()
  this.active=new StreetVisit(a,door)
  a.r.v.landmarks.interior='street'
  a.refresh()
 }
 sound(_name:string){}
 get enabled(){
  const a=this.a
  return !a.career.live&&!a.agenda.active&&a.i.p.mode==='foot'
 }
 get near(){
  const p=this.a.point
  if(!this.a.career.live&&!this.a.agenda.active&&dockEntry(p))return byId('liner')
  if(!this.a.career.live&&!this.a.agenda.active&&!p.air&&(p.mode==='car'||p.mode==='foot')&&deckVisit(p))return byId('spiral')
  if(this.enabled&&!p.air){
   if(p.y<2&&ladderAt(p)>=0)return byId('roofs')
   if(p.x>15304&&Math.abs(p.y-.189)<.9&&(p.x-15326)**2+(p.z+8196)**2<20.5**2)return byId('concert')
   const card=photoNumber(p)
   if(card>=0)return collection[card].spot
   const lift=skyCall(p)
   if(lift)return lift
   const court=hoopAt(p)
   if(court)return court
   const bus=nearestBay(p)
   if(bus)return bus
   const cart=refreshment(p)
   if(cart)return cart.spot
   const level=levelAt(p)
   if(level>=0)return atSight(p)??byId(monsoon[level].id)
   if(pontoon(p.x,p.z,.36)&&Math.abs(p.y)<.841)return surfDesk
   const market=nearMarket(p)?.spot
   if(market)return market
   const box=mailStop(p,(x,z)=>this.a.i.atlas.height.y(x,z))
   if(box)return box.spot
   const ix=mileAt(p)
   if(ix>=0)return mileLink(aliases[ix])
  }
  if(this.enabled&&p.y<2&&p.y> -1&&Math.abs(p.x-3758)<72&&atCounter(p))return byId('hawker')
  if(this.enabled)return sites.find(t=>!['dash','tide','liner','roofs','relay','wing'].includes(t.id)&&dist2(t,p)<4.83**2&&Math.abs(this.a.i.r.floor(t.x,t.z)-p.y)<2.19)
 }
 hint(m:Moment){
  const v=this.near
  const door=this.enabled&&!v?this.doors.current:undefined
  this.doors.badge(this.enabled&&!v&&!door&&!m.prompt)
  if(door&&!m.prompt){
   const label=roomLabel[placeOf(door)]
   const behind=Math.cos(heading(this.a.point,door)-this.a.i.follow.yaw)<-.216
   m.prompt=(behind?'进入身后的':'进入')+label+'   ·   '+door.title
   m.action='进门'
   this.doors.warm()
  }
  if(this.enabled){
   const life=this.a.i.street
   if(life.reply&&!m.body)m.body='路人   '+life.reply
   if(!v&&!m.prompt&&!life.reply){
    const neighbour=life.neighbour()
    if(neighbour){
     m.prompt=neighbour.role==='security'?'向巡逻员问好':'打招呼'
     m.action='问好'
    }
   }
  }
  if(v&&!m.prompt){
   m.prompt=v.group==='动物'?'观察'+v.title:'进入'+v.title
   if(v.id.startsWith('gallery=')){
    const i=photoNumber(this.a.point)
    m.prompt=v.title+'　·　'+(this.a.db.pictures[i]?'查看照片':'查看取景地')
    if(this.a.touch)m.action='查看'
    return m
   }
   if(highStops.includes(v)||lobbyStops.includes(v)){
    const exit=highStops.includes(v)
    m.prompt=exit?'乘电梯 · 返回地面':'搭乘电梯 · '+v.title
    if(this.a.touch)m.action=exit?'下楼':'上楼'
    return m
   }
   if(v===wingsuit){
    m.prompt='翼装滑翔 · 选择航线'
    if(this.a.touch)m.action='滑翔'
    return m
   }
   if(v.group==='巴士'){
    m.prompt='36 路　·　'+(v.id==='bus36=8'?'终点站 · 选择出发站':v.title+' 上车')
    if(this.a.touch)m.action='乘车'
    return m
   }
   if(v.id==='roofs'){
    m.prompt='屋脊电台　·　沿梯上楼'
    if(this.a.touch)m.action='上楼'
    return m
   }
   if(v.id.startsWith('drink=')){
    const c=refreshment(this.a.point)!
    m.prompt=c.item+'　S$ '+c.price+'　·　集章 '+stamps(this.a.db.quay)+' / 5'
    if(this.a.touch)m.action='购买'
    return m
   }
   if(v.id==='letters'){
    m.prompt='滨海来信　·　无人机灯光秀'
    if(this.a.touch)m.action='观赏'
    return m
   }
   if(v.id==='liner'){
    m.prompt='潮汐号　·　登船'
    if(this.a.touch)m.action='登船'
    return m
   }
   if(v.id==='spiral'){
    const b=parkedView(this.a.point)
    const where=eventsNear(b)
    m.prompt=where.page==='welcome'?label(b)+'　·　楼层指南':where.msg
    if(this.a.touch)m.action='环楼'
    return m
   }
   if(levelAt(this.a.point)>=0){
    const scope=v.id.startsWith('scope=')
    m.prompt=v===bell?'敲响雨铃':scope?v.title+' · 环视与变焦':'滑翔起点 · 乘电梯下楼'
    if(this.a.touch)m.action=v===bell?'敲钟':scope?'观景':'楼层'
    return m
   }
   if(v.group==='海岛'){
    const q=nearMarket(this.a.point),j=Number(v.id.slice(5))-1
    m.prompt=v.id==='island'?'翻开圣淘沙旅行手册':q?'点一份'+q.dish+'　S$ '+q.price:
     (this.a.db.passport&(1<<j)?'已盖章 · 打开手册':'盖邮戳 · '+v.title.split(' ·')[0])
    if(this.a.touch)m.action=q?'点餐':v.id==='island'?'翻开':'邮戳'
    return m
   }
   if(aliases.includes(v.id)){
    const p=this.a.point
    if(liftSide(toMile(p.x,p.z,p.y)))m.prompt='升降机 · 选择楼层'
    else if(['amber','atrium','skygarden','twinclocks'].includes(v.id))m.prompt='金阶里 · 楼层指南'
   }
   if(this.a.touch)m.action='进入'
  }
  return m
 }
 use(){
  const near=this.near
  if(!near){
   const door=this.enabled?this.doors.current:undefined
   if(door){this.enter(door);return true}
   return this.enabled&&this.a.i.street.greet()
  }
  this.a.nav.set()
  if(near.id.startsWith('drink=')){
   const a=this.a,c=refreshment(a.point)!
   const sale=lime(a.db,c)
   if(!sale){a.hud.note('余额不足　·　S$ '+c.price,2.5);return true}
   this.nourished=180
   a.hud.note(sale.pay?'集齐滨海饮品章　+S$ 600':c.item+'　'+sale.items+' / 5　·　氮气回复加快 3 分钟',3.14)
   a.save()
   return true
  }
  if(near.id.startsWith('gallery=')){
   const n=photoNumber(this.a.point)
   this.a.show('album')
   this.a.album.show(n)
   return true
  }
  const lift=lobbyStops.indexOf(near)
  if(lift>=0){void this.a.go(highStops[lift]);return true}
  if(highStops.includes(near))return this.descend()
  if(near===bell){
   const a=this.a,t=a.r.d.time,v=a.r.v.landmarks
   if(t-v.bellAt>1.72||v.bellAt>t){
    v.bellAt=t
    a.i.follow.set(heading(a.point,chime)+.236)
    a.i.follow.look(0,-.157,true)
    a.r.v.habitats.chime()
    a.hud.note('英比奥 · 雨铃山',2.3)
   }
   return true
  }
  const view=views.find(t=>t.spot===near)
  if(view){this.a.photo.telescope(view);return true}
  this.open(near,true)
  return true
 }
 descend(){
  if(!this.enabled)return false
  const t=downTo(this.a.point)
  if(!t)return false
  void this.a.go(t)
  return true
 }
 openDash(order?:VehicleOrder){
  const a=this.a
  if(this.active||a.agenda.active||a.career.live)return
  a.controls.clear()
  a.r.v.guests.length=a.i.others.length=0
  this.active=new DashVisit(a,order)
  a.refresh()
 }
 open(t:Waypoint,here=false){
  if(t.group==='街边'){
   const door=this.doors.arrival(t.id)
   if(door)this.enter(door)
   return
  }
  if(t.id==='dash')return this.openDash()
  const island=(here||t.id==='island')&&t.group==='海岛'
  const south=t.id==='spiral'&&!this.a.career.live&&!this.a.agenda.active
  const ship=t.id==='liner'&&here&&!this.a.career.live&&!this.a.agenda.active&&dockEntry(this.a.point)
  if(!this.enabled&&!south&&!ship||!island&&t.group!=='生活'&&t.group!=='动物'&&t.group!=='缆车'&&t.group!=='高架'&&t.group!=='巴士')return
  const a=this.a
  a.controls.clear()
  a.r.v.guests.length=a.i.others.length=0
  if(t.id==='liner'||t.id==='tide')this.active=new Sailing(a,t.id,here?dockEntry(a.point):'walk')
  else if(t.id==='wing'||t.id.startsWith('flight='))this.active=new DropVisit(a,t.id)
  else if(t.id==='concert')this.active=new RainVisit(a)
  else if(t.id.startsWith('court='))this.active=new BasketVisit(a,t.id)
  else if(t.id.startsWith('roofs'))this.active=new Ridges(a,t.id,here)
  else if(south)this.active=new SouthVisit(a,here)
  else if(t===watch||emberLink(t.id))this.active=new EmberVisit(a,t.id)
  else if(surfLink(t.id))this.active=new SurfVisit(a,t.id)
  else if(island)this.active=new Booklet(a,t)
  else if(monsoon.some(v=>v.id===t.id))this.active=new MonsoonVisit(a,t.id)
  else if(t.group==='巴士')this.active=new BusVisit(a,t.id)
  else if(t.group==='高架')this.active=new MetroVisit(a,t.id,here)
  else if(t.group==='缆车')this.active=new CableVisit(a,t.id)
  else if(t.group==='动物')this.active=new NatureVisit(a,Number(t.id.slice(-1))-1)
  else if(aliases.includes(t.id))this.active=new MileVisit(a,this.pins??=new PinHUD())
  else switch(t.id){
   case 'relay':this.active=new Midnight(a);break
   case 'mix':this.active=new QuayVisit(a);break
   case 'letters':this.active=new BayVisit(a);break
   case 'boat':case 'prints':this.active=new Cruise(a,t.id,this.rolls);break
   case 'peony':this.active=new PeonyVisit(a);break
   case 'hawker':this.active=new MarketVisit(a);break
   case 'rivoli':this.active=new CinemaVisit(a,this.film??=new FilmHUD(),this.reels);break
   case 'spar':this.active=new SparVisit(a);break
   case 'shuttle':case 'delta':case 'marine':this.active=new ShuttleVisit(a,t.id);break
   case 'pool':this.active=new PoolVisit(a);break
   case 'pearl':this.active=new TheatreVisit(a);break
   case 'jade':case 'tides':this.active=new ShellVisit(a,t.id);break
   case 'chess':this.active=new TeaVisit(a,this.tea??=new TeaUI());break
   case 'dragon':this.active=new SlideVisit(a);break
   case 'home':this.active=new StudioVisit(a,this.studio??=new HomeUI());break
  }
  a.r.v.landmarks.interior=this.active?.id||''
  a.refresh()
 }
 exit(quiet=false){
  const r=this.active
  if(!r)return
  this.active=undefined
  const a=this.a
  a.r.v.landmarks.interior=''
  r.close()
  a.controls.clear(r.id==='street'&&!quiet)
  a.r.restartRate()
  a.r.d.invalidate()
  if(!quiet){
   a.hud.welcome(performance.now())
   a.hud.note((r.id==='bus36'?this.near:byId(r.id))?.en||'返回街面',1.63)
   a.save()
   a.refresh()
  }
 }
 handle(op:string,id:string,e?:Event,cmd=op){
  const a=this.a
  if(this.active){this.active.command(cmd,e);return true}
  if(op==='rooms'){a.show('rooms');return true}
  if(op==='walkin'){
   if(a.career.live||a.agenda.active){fold('结束当前活动？','将保留已完成的进度。','前往','leave-for|'+id);return true}
   this.doors.route(id);return true
  }
  if(op==='leave-for'&&id.startsWith('walkin-')){this.doors.route(id);return true}
  if(op==='door'){
   if(a.career.live||a.agenda.active){fold('结束当前活动？','将保留已完成的进度。','前往','leave-for|'+id);return true}
  }else if(op!=='leave-for')return false
  const t=id==='train'?byId(id):sites.find(p=>p.id===id)??[...highStops,infinity,galleryDoor].find(p=>p.id===id)
  if(t)void a.go(t)
  return true
 }
 paint(){
  drawer('城市生活','AROUND SINGAPORE',
   this.doors.menu()+
   sub('大巴窑  /  TOA PAYOH')+
   entry('door|home','home','南窗工作室','回家看猫、打理花园、冲一杯南洋咖啡。')+
   entry('door|chess','gamepad','楼下见','象棋 · 三位街坊、同屏双人和棋局推演')+
   entry('door|dragon','camera','龙形滑梯','大巴窑 6 巷 · 彩虹拱与三连拍')+
   entry('locate|home','map','在地图上查看','105 Lorong 1 · 大巴窑 1 巷')+
   sub('公共交通  /  TRANSIT')+
   entry('door|bus36=1','bus','双层巴士','36 路上层前排 · 乌节路至新达城')+
   entry('door|train','train','高架列车','赤道线、海岸线 · 十站、四种车窗视角')+
   entry('door|relay','train','午夜换轨','夜间特快 · 在东海岸上空截回录音')+
   sub('樟宜  /  CHANGI')+
   entry('door|concert','waves','雨幕合奏','星耀樟宜 · 四轨水幕光影秀')+
   sub('滨海湾  /  MARINA BAY')+
   entry('door|gallery','camera','莲花影廊','艺术科学博物馆 · 展出自己的 16 张明信片')+
   entry('door|skypark','walk','金沙 · 空中花园','三号塔 · 船首观景平台')+
   entry('door|infinity','waves','金沙 · 无边泳池','面向市中心 · 150 米露天泳池')+
   entry('door|wing','wing','翼装滑翔','从空中花园飞越滨海湾 · 三条路线')+
   entry('door|canopy','walk','超级树 · 空中步道','滨海湾花园 · 南北平台之间 128 米')+
   entry('door|letters','star','滨海来信','鱼尾狮公园 · 2,400 架无人机、烟火和水幕')+
   sub('滨海南  /  MARINA SOUTH')+
   entry('door|liner','waves','潮汐号','滨海湾邮轮中心 · 三层甲板与六张黑胶')+
   entry('door|tide','star','潮汐行动','午夜登船 · 两条潜入路线与四种结局')+
   entry('door|dash','car','402 米试驾','滨海林荫道、余东旋街、东海岸公园大道')+
   entry('door|spiral','car','南湾环楼','三圈螺旋坡道、展车、泊车学校与天台车聚')+
   sub('禧街  /  HILL STREET')+
   entry('door|ember','car','火线来电','中央消防局 · 雨燕 42 · 5 处警情与季风班')+
   sub('空中缆车  /  SKY NETWORK')+
   liftDoors.map((v,i)=>entry('door|'+v.id,'cable',v.title,(i<3?'花柏山线':'圣淘沙线')+' · '+v.en)).join('')+
   sub('圣淘沙  /  MONSOON')+
   entry('door|island','book','圣淘沙旅行手册','九枚邮戳 · 海星街市 · 空中观景')+
   entry('door|wake','waves','破浪俱乐部','西乐索海滩 · 水上摩托和艇影竞速')+
   monsoon.map(v=>entry('door|'+v.id,'wing',v.name,v.en+' · 领航 / 自主 / 自由飞行')).join('')+
   sub('动物手记  /  WILD AT 1° N')+
   refuges.map(h=>entry('door|wild='+(h.id+1),'camera',h.name,h.place+' · '+h.call.join(' / '))).join('')+
   sub('社区运动  /  SPORTS')+
   hoopDoors.map(v=>entry('door|'+v.id,'gamepad',v.title,'篮球十投 · '+v.en)).join('')+
   entry('door|spar','gamepad','瑞声会馆','史密斯街 · 南拳擂台')+
   entry('door|shuttle','gamepad','义顺环路','羽毛球 · 阿华 / 同屏双人')+
   entry('door|delta','gamepad','立达路下段','羽毛球 · 心瑜 / 同屏双人')+
   entry('door|marine','gamepad','马林通道','羽毛球 · 贾米尔 / 同屏双人')+
   sub('克拉码头  /  CLARKE QUAY')+
   entry('door|mix','tape','不眠仓库','QUAY 96.2 · 双台灯光接力、自由调光、演出回放')+
   entry('door|boat','waves','南风号','沿河醒来 / 桥上有星 · 六张照片')+
   entry('door|prints','camera','星海照相','冲印底片、制作明信片')+
   sub('甘榜格南  /  KAMPONG GELAM')+
   entry('door|roofs','star','屋脊电台','三条接力路线 · 八张录音卡')+
   sub('美芝路  /  BEACH ROAD')+
   entry('door|amber','book',mileGate.title,'800 Beach Road · 美食、钟表和街机厅')+
   sub('东部  /  EAST')+
   entry('door|jade','gamepad','翡翠亭','如切民众俱乐部 · 传统播棋')+
   entry('door|tides','gamepad','潮汐亭','芽笼士乃 · 传统播棋')+
   entry('door|pool','waves','珊瑚短池','加东游泳中心 · 六道自由泳')+
   entry('door|peony','star','南屏花砖工坊','坤成路 · 三幅瓷画')+
   entry('door|hawker','star','狮城夜市','旧机场路 51 号 · 食单和帮厨')+
   entry('door|rivoli','camera','丽华戏院','加东 · 翡翠潮 / 红线 / 夜兰')+
   entry('door|pearl','star','珍珠戏台','东海岸公园 · 操龙逐珠'),
   primary('close','返回'))
 }
}
