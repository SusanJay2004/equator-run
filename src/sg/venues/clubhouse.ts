import type {Session} from '../client/main'
import {el,fill,ink,visible,toast} from '../client/dom'
import {entry,primary,slim,choice,sub} from '../client/ui'
import {DriveLab,trialName,courseStart} from '../../driveLab'
import {Input,cars,modelsForSale} from '../../motion'
import {abs,clamp,dist,fmtTime,heading,offset,Pose} from '../../math'
import {entrance,floorNames,levelOf,liftDoor,market,showroom,localPose} from '../../spiral'
import {atQuay,parkedView} from '../baySpace'
import {eventsNear,visitFloor,eats,showcaseSpot,ClubPage,dancingHere} from '../../club'
import {lessons,measure} from '../../training'
import {Programme} from './program'
import {deckRadar} from './deckRadar'
import type {Exposure} from '../follow'

const two=(id:number)=>String(id+1).padStart(2,'0')
const headings:Record<ClubPage,string>={welcome:'南湾环楼',times:'环道计时',lab:'泊车学校',lift:'升降机',food:'南岸食阁',party:'天台车聚',show:'私人车展'}
const key=(k:string,body:string,c='')=>'<button data-key="'+k+'" class="'+c+'">'+body+'</button>'
const money=(n:number)=>'S$ '+n.toLocaleString('en-SG')
export class SouthVisit extends Programme{
 private page:ClubPage
 private pick=0
 private assist=true
 private view=0
 private restore?:()=>void
 private model:number
 private lastHUD=''
 private lastMap=0
 private practice!:DriveLab
 constructor(a:Session,private here:boolean){
  super(a,'spiral')
  const p=a.i.p
  this.model=p.model
  const near=eventsNear(parkedView(p))
  this.page=here?near.page:'welcome';this.pick=near.n
  this.setup(Array.from({length:10},(_,j)=>({name:trialName(j)})),this.page==='lab'?2:0)
 }
 override draw(dt:number){
  if(this.lobby==='list'&&!this.here){
   const v=this.a.r
   const portrait=innerWidth<innerHeight
   const eye=atQuay({x:402.53,y:2.56,z:575.46,yaw:-1.57})
   const target=atQuay({x:368.46,y:5.763,z:567.56,yaw:0})
   const bias=portrait?0:Math.min(.422,304/innerWidth)
   v.reflow()
   v.render(dt,{steady:true,pose:{...eye,yaw:heading(eye,target)-bias,pitch:portrait?.121:.102,fov:portrait?72:58,roll:0}})
   return
  }
  super.draw(dt)
 }
 private board(){
  const a=this.a,bank=a.db,g=bank.spiral
  const deck=(j:number)=>entry('bay-go|'+j,['star','car','target','camera'][j],floorNames[j],
   ['老港沙爹、冰咖啡仔、鱼丸粿条、甘蔗青柠','八台展车 · 走近看改装与试色','含倒车、斜位和双层巴士','面朝南海 · 夜场灯光与三套舞步'][j],'P'+(j+1))
  switch(this.page){
   case 'welcome':return sub('MARINA COASTAL DRIVE','4 层')+
    entry('bay-drive','car','从大道驶入','按住 W 沿主通道上行，转向或制动可接管。','↵')+
    entry('bay-page|times','target','环道计时','24 道光门 · 上行 / 下行','01')+
    entry('bay-page|lab','target','泊车学校','辅助与独立驾驶分开记录',g.marks.filter((v,i)=>v||g.solo[i]).length+' / 8')+
    sub('场地指南')+floorNames.map((_,j)=>deck(j)).join('')
   case 'lift':return sub('升降机','汽车留在原层')+floorNames.map((n,j)=>entry('bay-lift|'+j,'next',n,'P'+(j+1),j===this.pick?'当前':'',j===this.pick)).join('')
   case 'times':case 'lab':{
    const race=this.page==='times',idx=race?0:2,n=race?2:8
    return choice('bay-coach',[[1,'辅助转向'],[0,'独立驾驶']],+this.assist,'seg')+
     sub(race?'24 道门 / 3 圈':'P3 · 保持 0.83 秒',race?'最快纪录':'最佳成绩')+
     Array.from({length:n},(_,j)=>{
      const id=j+idx,t=g.time[id+(this.assist?0:2)]
      const score=(this.assist?g.marks:g.solo)[j],l=lessons[j]
      return entry('desk-go|'+id,'car',two(j)+'　'+trialName(id),race?(j?'天台 → 食阁':'食阁 → 天台')+'　·　'+(this.assist?'27.80':'29.90')+' s 金牌':l.task+'　·　'+l.par+' s',
       race?t?fmtTime(t*.001):'—':score?score+' 分':'—',id===this.selection)
     }).join('')+
     (race?'':entry('bay-go|2','walk','走到练习场','在 P3 下车查看'))
   }
   case 'food':return sub('南岸食阁',money(bank.money))+market.map((s,j)=>entry('bay-eat|'+j,'star',s.name+' · '+eats[j].dish,eats[j].desc,(g.snacks&(1<<j)?'✓　':'')+money(eats[j].price),j===this.pick)).join('')
   case 'show':return sub('车展','P2')+entry('bay-shop|'+this.pick,'car','进入车行 · '+cars[showroom[this.pick].model].name,'查看车型、试色与改装 · 本层交车')+
     showroom.map((s,j)=>entry('bay-watch|'+j,'camera',two(j)+'　'+cars[s.model].name,'走近展台',bank.unlocked.includes(s.model)?'已拥有':money(cars[s.model].cost),j===this.pick)).join('')
   case 'party':return sub('南岸天台','P4')+entry('bay-dance|0','camera','站到舞台边','天台合影 · 跟随当前天气与时间')+
    ['踏步','侧摆','举手'].map((s,j)=>entry('bay-dance|'+(j+1),'star',s,'随灯带起舞 · 移动停止',two(j))).join('')+
    entry('bay-after','camera','天台夜场','将漫游时间切到 20:30 · 从天空面板可恢复实况')
  }
 }
 private direct(){
  switch(this.page){
   case 'welcome':return 'bay-drive'
   case 'lift':return 'bay-lift|'+this.pick
   case 'times':case 'lab':return 'desk-go|'+this.selection
   case 'food':return 'bay-eat|'+this.pick
   case 'show':return 'bay-shop|'+this.pick
   case 'party':return 'bay-dance|1'
  }
 }
 protected override display(){
  const list=this.lobby==='list'
  visible('bay-dash',this.lobby==='play')
  if(!list){super.display();return}
  const start=this.page==='welcome'
  const verb={welcome:'驶入',lift:'出梯',food:'点单',show:'进入车行',party:'起舞',lab:'练习',times:'发车'}[this.page]
  fill('lobby','<article class="drawer" id="bay-drawer"><header class="opposite"><div><small class="overline">SOUTH   /   MOTOR CLUB</small><h2>'+headings[this.page]+'</h2></div>'+
   (start?'':slim('bay-page|welcome','全部楼层','back'))+'</header><div class="sheet" data-wheel>'+this.board()+'</div>'+
   '<footer class="opposite">'+slim('desk-leave',start?'返回漫游':'留在这里','back')+primary(this.direct(),verb,'play')+'</footer></article>')
  visible('lobby',true)
 }
 protected override actions(){
  const j=this.selection
  return this.lobby==='result'&&j>=2&&j<9?entry('desk-go|'+(j+1),'next','下一课',trialName(j+1)):''
 }
 private goto(dest:Pose,car=false){
  const a=this.a,i=a.i,p=i.p
  a.rooms.exit()
  if(car){i.applyCar();i.parked.length=0}
  else if(p.mode==='car'&&p.kmh<35)i.toggle()
  p.mode=car?'car':'foot'
  p.place(atQuay(dest));p.durability=100
  i.sync();i.follow.set(p.yaw,0)
  a.r.d.invalidate();a.save();a.refresh()
  a.hud.note(car?p.name:'P'+(levelOf(p.y)+1)+'　'+floorNames[levelOf(p.y)])
 }
 override command(cmd:string,e?:Event){
  if(this.lobby!=='list'){super.command(cmd,e);return}
  const [op,arg]=cmd.split('|'),j=Number(arg),a=this.a
  if(op==='bay-page'){
   this.page=arg as ClubPage
   this.selection=arg==='lab'?2:0
   this.display();return
  }
  if(op==='bay-coach'){this.assist=!!j;this.display();return}
  if(op==='bay-drive'){this.goto(entrance,true);return}
  if(op==='bay-lift'){this.goto(liftDoor(j));return}
  if(op==='bay-go'){this.goto(visitFloor(j));return}
  if(op==='bay-eat'){
   const dish=eats[j],g=a.db.spiral
   if(a.db.money<dish.price){toast('余额不足');return}
   a.db.money-=dish.price
   const full=g.snacks!==15&&(g.snacks|(1<<j))===15
   g.snacks|=1<<j
   if(full)a.db.money+=410
   a.rooms.nourished=195
   a.rooms.exit()
   toast(dish.dish+'　·　氮气回充加快 195 秒'+(full?'　+ S$ 410':''));return
  }
  if(op==='bay-watch'){this.goto(showcaseSpot(j));return}
  if(op==='bay-shop'){
   a.rooms.exit();a.show('garage')
   a.gallery.displayModel(showroom[j].model)
   return
  }
  if(op==='bay-dance'||op==='bay-after'){
   const where=parkedView(a.point)
   const pose=dancingHere(where)&&op==='bay-dance'?where.pose():localPose(327.337,530.737,-.09,3)
   this.goto(pose)
   if(op==='bay-after'){
    a.g.clock='hold';a.g.hour=20.5
    a.r.apply(false,true);a.book.config()
   }
   a.r.v.landmarks.routine=op==='bay-after'?2:j
   return
  }
  super.command(cmd,e)
 }
 override key(k:string,e?:KeyboardEvent){
  if(this.lobby==='list'){
   if(k==='Escape'||k==='Backspace'){
    if(this.page==='welcome')this.a.rooms.exit()
    else this.command('bay-page|welcome')
    return
   }
   if(k==='Space'||k==='Enter'||k==='KeyE'){
    const b=document.activeElement
    if(b instanceof HTMLButtonElement&&el('lobby').contains(b))b.click()
    else this.command(this.direct())
    return
   }
   if(/^Digit[1-9]$/.test(k)){
    const j=Number(k.slice(-1))-1,p=this.page
    if(p==='welcome'&&j<2)this.command('bay-page|'+['times','lab'][j])
    else if(p==='times'&&j<2||p==='lab'&&j<8)this.command('desk-go|'+(j+(p==='lab'?2:0)))
    else if(p==='food'&&j<4)this.command('bay-eat|'+j)
    else if(p==='lift'&&j<4)this.command('bay-lift|'+j)
    else if(p==='party'&&j<3)this.command('bay-dance|'+(j+1))
    else if(p==='show'&&j<8)this.command('bay-watch|'+j)
    return
   }
  }
  super.key(k,e)
 }

 protected begin(j:number){
  const a=this.a,i=a.i,p=i.p,v=a.r.v
  const work=this.practice=new DriveLab(j,a.db.spiral,this.assist)
  const id=work.race?modelsForSale.includes(this.model)?this.model:a.db.model:work.lesson.car
  this.restore=i.borrow()
  i.applyCar(id);i.parked.length=0;p.mode='car'
  p.place(atQuay(courseStart(j)))
  i.sync();i.follow.set(p.yaw,0)
  this.view=0;this.lastHUD='';this.lastMap=0
  v.landmarks.practice=work
  if(document.pointerLockElement)document.exitPointerLock()
  this.instruments()
 }
 private instruments(){
  const r=this.practice,touch=this.a.touch
  const signature=r.id+'-'+touch
  if(signature===this.lastHUD)return
  this.lastHUD=signature
  const n=el('bay-dash')
  n.className=(r.race?'up':'lab')+(touch?' hand':'')
  const taps=touch?'<div class="move" data-hold="move"><i></i></div>'+
   '<div class="keys">'+key('KeyR','重来')+key('KeyS','倒车')+key('Space','制动')+key('KeyW','前进','gas')+'</div>':
    '<footer>'+(r.race?'W 前进　 A / D 接管':'W 前进　 S 倒车　 空格制动')+'　 E 切辅助　 V 机位　 R 重来　 F 离开</footer>'
  fill('bay-dash','<header><strong id="bay-num">'+two(r.race?r.id:r.id-2)+'</strong>'+
   '<div><small>'+r.title+'　 /　'+(r.assisted?'辅助':'独立')+'</small><b id="bay-task"></b><i><s id="bay-progress"></s></i></div></header>'+
   '<nav>'+(touch?key('KeyE','切辅助'):'')+key('KeyV','机位')+key('KeyP','拍照')+key('Escape','暂停')+'</nav>'+
   '<time id="bay-time"></time><div id="bay-call"></div><canvas id="bay-chart" width="336" height="336"></canvas>'+
   '<div class="reading"><b id="bay-speed"></b><small id="bay-drive"></small></div><div id="bay-telemetry"></div>'+taps)
 }
 protected advance(k:Input,dt:number){
  const a=this.a,r=this.practice,i=a.i,p=i.p
  if(!r.enabled)return
  const input=r.controls(parkedView(p),k)
  const before=p.odometer
  if(r.time>=0)p.travel(input,i.sky.wet,dt,i.trafficNow)
  const report=r.tick(parkedView(p),dt)
  a.db.distance+=Math.max(0,p.odometer-before)
  if(report==='finish'){
   a.db.money+=r.pay
   this.finish({title:r.title,score:r.race?r.grade+'牌  /  '+fmtTime(r.time):r.score+' 分',detail:r.stamp,reward:r.pay})
  }else if(report==='timeout'||report==='off'){
   this.finish({title:r.title,score:report==='off'?'已驶离场地':'超时',detail:'R 重来　·　选择辅助模式可沿引导线行驶。'})
  }
 }
 protected action(_o:string){}
 protected press(code:string){
  if(code==='KeyV'){
   this.view=(this.view+1)%3
   this.a.i.follow.set(this.a.point.yaw,this.view)
   this.a.r.d.invalidate()
  }else if(code==='KeyE'){
   this.assist=!this.assist
   this.start(this.selection)
  }else this.shortcuts(code)
 }
 drag(x:number,y:number){
  if(this.practice&&(this.practice.race||this.view===2)&&this.lobby==='play')this.a.i.follow.look(x,y,false)
 }
 private coach():Exposure|undefined{
  const p=this.a.point,r=this.practice
  if(r.race||this.view===2)return
  const yaw=p.yaw+(r.lesson.reverse?Math.PI:0)
  const b=p.bus,aspect=this.a.r.d.camera.aspect
  if(this.view===1){
   const h=b?22.47:13.29
   const centre=offset(p,yaw,b?1.139:.87)
   return {...centre,y:p.y+h,pitch:-Math.PI/2,yaw,roll:0,fov:aspect<.74?72:59}
  }
  const eye=offset(p,yaw,b?-12.61:-7.481,b?3.752:.242)
  const mid=offset(p,yaw,b?1.451:2.468)
  const height=b?4.917:4.146,h=b?1.41:.546
  return {...eye,y:p.y+height,pitch:Math.atan2(h-height,dist(eye,mid)),yaw:heading(eye,mid),roll:0,fov:aspect<1?78:b?68:61}
 }
 protected paint(dt:number){
  const a=this.a,r=this.practice,p=a.point
  a.r.reflow()
  a.r.render(dt,{steady:true,pose:this.coach(),freeze:!dt,sectionY:!r.race&&this.view===1?p.y+5.071:undefined})
  if(this.lobby!=='play')return
  this.instruments()
  const q=parkedView(p),d=r.race?undefined:measure(q,r.lesson)
  ink('bay-task',r.task)
  ink('bay-speed',String(p.kmh))
  ink('bay-drive',(p.speed<-.07?'R':'D')+'    /    KM/H')
  ink('bay-time',fmtTime(Math.max(0,r.time)))
  el('bay-dash').classList.toggle('plan',!r.race&&this.view===1)
  const t=r.time<0?String(Math.ceil(-r.time)):r.time<.618?'走！':r.hold>.04?'停稳':''
  ink('bay-call',t)
  visible('bay-call',!!t)
  el('bay-progress').style.transform='scaleX('+clamp(r.race?r.passed/24:r.hold)+')'
  ink('bay-telemetry',d?'横向 '+abs(d.dx).toFixed(2)+' m　纵向 '+abs(d.dz).toFixed(2)+' m　角差 '+(abs(d.angle)*180/Math.PI).toFixed(1)+'°':
   'P'+(levelOf(p.y)+1)+'   ·   '+(r.up?'上行':'下行')+'   ·   '+(r.bestMS?'最佳  '+fmtTime(r.bestMS/1000):'碰撞  '+r.bumped))
  if(a.i.clock>=this.lastMap){deckRadar(el('bay-chart'),q,r);this.lastMap=a.i.clock+.042}
 }
 protected teardown(){
  this.a.r.v.landmarks.practice=undefined
  this.restore?.();this.restore=undefined
  visible('bay-dash',false);fill('bay-dash','')
 }
}
