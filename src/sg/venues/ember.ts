import type {Session} from '../client/main'
import type {Input} from '../../motion'
import {clamp,dist,heading,wrap,meters,fmtTime} from '../../math'
import {calls,rankFor} from '../../alarms'
import {badges,liveries,requireStars} from '../../fireShift'
import {aimAt,overlay} from '../../nozzle'
import {landing} from '../places'
import {watch} from '../hillStreet'
import {Response} from '../response'
import {LightsOnScene} from './fireView'
import {canvas,drawChart,mapBox} from '../mapInk'
import {el,ink,fill,visible,toast} from '../client/dom'
import {choice,entry,primary,slim,sub} from '../client/ui'
import {Programme} from './program'

const route=['哥烈码头','克罗士街','珊顿道','大巴窑 5 巷','樟宜北弯']
const weather=['傍晚','日间','夜间','日出','日落']
const stages={drive:'前往现场',park:'车辆就位',set:'展开云梯',wash:'控制火势',lift:'吊篮接应',board:'登篮',down:'下降',street:'交接',fold:'收起云梯',done:'完成救援'}
const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(Math.max(0,3-n))
const clock=(t:number)=>fmtTime(t).slice(0,-3)
const key=(code:string,label:string,cls='')=>'<button data-key="'+code+'" class="'+cls+'">'+label+'</button>'
export class EmberVisit extends Programme{
 private work!:Response
 private film!:LightsOnScene
 private template=0
 private finger=-1
 private chart?:ReturnType<typeof canvas>
 private mx=0
 private mz=0
 private refresh=0
 private wide=false
 private next=''
 private mode=0
 private rev=0
 private cover=false
 constructor(a:Session,id:string){
  super(a,'ember')
  const n=id==='ember'?-1:Number(id.slice(6))-1
  this.mode=a.i.follow.mode
  this.template=n>=5?1:0
  this.setup(Array.from({length:10},(_,j)=>({name:calls[j%5].title,detail:calls[j%5].reply})),Math.max(0,n),n>=0)
 }
 private timeOfDay(){
  const {i}=this.a,job=this.work.shift,sky=i.sky,h=job.call.time[0]
  const kind=job.storm?'storm':(['after','cloud','after','mist','rain'] as const)[job.call.id]
  if(sky.mode==='hold'&&sky.hour===h&&sky.weather===kind)return
  sky.setTime('hold',h);sky.weather=kind
  sky.step(i.p,0,Date.now(),true)
 }
 protected override display(){
  const m=this.lobby
  const ui=el('ember-ui')
  ui.classList.toggle('sleep',m!=='play')
  if(m!=='list'){super.display();return}
  const db=this.a.db.dispatch,n=badges(db)
  const content=calls.map((c,j)=>{
   const i=j+this.template*5,score=db.scores[i]
   const status=(this.template?'暴雨':weather[j])+'  /  '+c.district+' · '+c.building
   return entry('desk-go|'+i,'map','0'+(j+1)+'   '+c.title,status,score?stars(rankFor(score))+' '+score:'NEW',this.selection===i)
  }).join('')
  fill('lobby','<article class="drawer"><header class="opposite"><div><small class="overline">62 HILL STREET    /    SWIFT 42</small><h2>火线来电</h2></div>'+
   '<b>'+n+' ★</b></header><div class="sheet" data-wheel>'+
   choice('ember-sky',[[0,'日常出勤'],[1,'季风暴雨']],this.template,'seg')+
   sub('调度记录','日常和暴雨分别计分')+content+
   sub('车漆','已获 '+n+' 星')+choice('ember-coat',liveries.map((t,j)=>[j,t+(n<requireStars[j]?' · '+requireStars[j]+'★':'')]),db.paint)+
   '<p class="ember-headnote">使用故事时段和天气，归队后恢复漫游设置。警情、店铺和人物均为虚构。</p></div>'+
   '<footer class="opposite">'+slim('desk-leave','返回禧街','back')+primary('desk-go|'+this.selection,'出勤','play')+'</footer></article>')
  visible('lobby',true)
 }
 override command(s:string,e?:Event){
  const [op,v]=s.split('|')
  if(this.lobby==='list'){
   const book=this.a.db.dispatch
   if(op==='ember-sky'){
    this.template=+v?1:0
    this.selection=this.selection%5+this.template*5
    this.display();return
   }
   if(op==='ember-coat'){
    const k=+v
    if(badges(book)>=requireStars[k]){book.paint=k;this.a.save();this.display()}
    else toast('累计 '+requireStars[k]+' 星解锁'+liveries[k])
    return
   }
  }
  super.command(s,e)
 }
 override key(k:string,e?:KeyboardEvent){
  if(this.lobby==='list'){
   if(k==='ArrowRight'||k==='ArrowLeft'){this.command('ember-sky|'+(1-this.template));return}
   if(/^Digit[1-5]$/.test(k)){this.start(5*this.template+Number(k[5])-1);return}
   if(k.startsWith('Digit'))return
  }
  super.key(k,e)
 }
 protected begin(id:number){
  const a=this.a,v=a.r.v,w=this.work=new Response(a.i,id,a.db.dispatch.paint)
  this.timeOfDay()
  w.begin()
  this.film=new LightsOnScene(a,w)
  v.props=this.film;v.cast.dispatch=w
  this.chart=undefined;this.refresh=0;this.next='';this.rev=-1
  this.wide=this.cover=false
  if(document.pointerLockElement)document.exitPointerLock()
  fill('ember-ui','<canvas id="ember-aim" data-drag="monitor" hidden></canvas>'+
   '<header><strong>42</strong><div><small id="ember-stage"></small><b id="ember-title"></b></div><time id="ember-time"></time><span><i id="ember-strip"></i></span></header>'+
   '<nav>'+key('KeyV','机位')+key('KeyP','拍照')+key('Escape','暂停')+'</nav>'+
   '<div id="ember-nav"><canvas id="ember-chart" width="342" height="342" data-cmd="ember-map"></canvas><div><b id="ember-turn"></b><small id="ember-road"></small></div></div>'+
   '<div id="ember-meter"><strong id="ember-value"></strong><span id="ember-unit"></span></div>'+
   '<div id="ember-water"><em id="ember-flow"></em><i><b id="ember-pressure"></b></i></div>'+
   '<div id="ember-brief"></div><footer id="ember-keys"></footer>')
  const c=el<HTMLCanvasElement>('ember-aim')
  const aim=(e:PointerEvent)=>{
   const b=c.getBoundingClientRect(),g=w.shift
   const q=aimAt(a.r.d.camera,g,b.width,b.height,e.clientX-b.x,e.clientY-b.y,e.pointerType!=='mouse')
   if(q)g.point(q.u,q.y)
  }
  c.onpointerdown=e=>{
   if(this.lobby!=='play'||this.finger>=0||!w.shift.working)return
   e.preventDefault();this.finger=e.pointerId;c.setPointerCapture(e.pointerId)
   aim(e)
  }
  c.onpointermove=e=>{if(e.pointerId===this.finger)aim(e)}
  c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId===this.finger)this.finger=-1}
  visible('ember-ui',true)
 }
 protected advance(k:Input,dt:number){
  const w=this.work,g=w.shift,p=w.i.p,prior=p.odometer
  const held=this.finger>=0&&g.working
  w.tick({...k,fire:held,jump:false},dt)
  this.a.db.distance+=Math.max(0,p.odometer-prior)
  if(!g.working)this.finger=-1
  if(g.ready){
   const r=g.result(this.a.db.dispatch)!
   this.a.db.money+=r.money
   this.finish({title:g.call.title+'　'+stars(r.stars),detail:g.call.reply+'\n'+clock(g.elapsed)+'   ·   接应 '+r.success+' 位   ·   碰撞 '+r.bumps+' 次   ·   复位 '+r.resets+' 次',score:r.score+' 分'+(r.newBest?'  /  新纪录':''),reward:r.money})
  }
 }
 protected press(k:string){
  const w=this.work,g=w.shift,p=w.i.p
  if(k==='KeyE'||k==='Enter')g.use(p)
  else if(k==='KeyQ')g.seek()
  else if(k==='KeyJ')g.toggleSiren(p)
  else if(k==='KeyU')g.togglePilot(p)
  else if(k==='KeyV')g.changeView()
  else if(k==='KeyM'&&g.driving){this.wide=!this.wide;this.chart=undefined;this.refresh=0}
  else if(k==='KeyH')this.cover=!this.cover
  else if(k==='KeyR')w.reset()
  else{
   if(k==='Escape'||k==='Tab'){this.a.controls.clear();this.finger=-1}
   this.shortcuts(k)
  }
 }
 protected action(s:string){if(s==='ember-map')this.press('KeyM')}
 drag(x:number,y:number){
  if(this.lobby==='play'&&this.work.shift.driving)this.a.i.follow.look(x,y,false)
 }
 zoom(d:number){if(this.lobby==='play'&&this.work.shift.driving)this.a.i.follow.scroll(d)}
 private route(){
  const {i,line,at,shift}=this.work,p=i.p,c=el<HTMLCanvasElement>('ember-chart').getContext('2d')!
  const span=this.wide?1096:417,w=342/span,half=171
  if(!this.chart||Math.abs(p.x-this.mx)>.399*span||Math.abs(p.z-this.mz)>.399*span){
   this.mx=p.x;this.mz=p.z
   this.chart??=canvas(684,684)
   drawChart(this.chart,i.atlas,mapBox(this.mx,this.mz,span*2,span*2))
  }
  c.resetTransform()
  c.drawImage(this.chart.canvas,half+(p.x-this.mx)*w,half+(p.z-this.mz)*w,342,342,0,0,342,342)
  c.save();c.translate(half,half)
  c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  const j=line.index(at)
  for(let k=j;k<line.points.length&&k<j+span*.67;k++){
   const pt=line.points[k]
   c.lineTo((pt.x-p.x)*w,(pt.z-p.z)*w)
  }
  c.strokeStyle='#13202c';c.lineWidth=13;c.stroke()
  c.strokeStyle='#65f8ed';c.lineWidth=6;c.stroke()
  const t=shift.call.truck
  c.fillStyle='#ffc66b';c.beginPath();c.arc((t.x-p.x)*w,(t.z-p.z)*w,12,0,Math.PI*2);c.fill()
  c.rotate(p.yaw)
  c.strokeStyle='#122f42';c.lineWidth=5;c.fillStyle='#ffffff'
  c.beginPath();c.moveTo(0,-21);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath()
  c.stroke();c.fill();c.restore()
  let ahead=0,turn=0
  for(let d=22;d<246&&d<this.work.distance;d+=6){
   const q=line.sample(at+d)
   const yaw=wrap(q.yaw-p.yaw)
   if(Math.abs(yaw)>.58){ahead=d;turn=yaw;break}
  }
  const out=shift.guide.crossTrack>11
  if(out)turn=wrap(heading(p,line.sample(at+9))-p.yaw)
  const label=out?dist(p,line.sample(at+9)):ahead||this.work.distance
  ink('ember-turn',(label<9?'◎ ':Math.abs(turn)>2.8?'↶ ':turn<-.41?'↰ ':turn>.41?'↱ ':'↑ ')+meters(label))
  ink('ember-road',out?'返回引导线':route[shift.call.id]+(innerHeight<525&&!this.wide?'':' · '+meters(this.work.distance)))
 }
 private panel(){
  const w=this.work,g=w.shift,p=w.i.p,db=g.guide
  const t=this.a.touch,drive=g.driving,working=g.working,start=drive&&!db.moving
  const park=db.ready(p),wash=g.stage==='wash',op=el('ember-ui')
  op.classList.toggle('by-touch',t)
  op.classList.toggle('scope',this.wide&&drive)
  op.classList.toggle('covered',this.cover)
  visible('ember-aim',working)
  visible('ember-nav',drive);visible('ember-meter',drive)
  visible('ember-water',working)
  ink('ember-stage',(g.storm?'季风':'日常')+'    /    '+g.call.title)
  ink('ember-title',drive?g.call.building:stages[g.stage]+' · '+(wash?(g.cooled+' / '+g.spots.length):g.saved+' / '+g.call.seats.length))
  ink('ember-time',clock(g.elapsed))
  if(working){
   const y=wash?g.rig.pressure:g.approach
   ink('ember-flow',wash?g.rig.overload?'回压中':'泵压  '+Math.round(y*100)+'%':'吊篮 · '+g.focus.name+'   '+g.seatGap.toFixed(1)+' m')
   el('ember-pressure').style.transform='scaleX('+clamp(y)+')'
   overlay(el('ember-aim'),g,this.a.r.d.camera)
  }
  const progress=drive?.42*w.at/w.line.length:.42+.58*g.steps/(g.spots.length+g.call.seats.length)
  el('ember-strip').style.transform='scaleX('+progress+')'
  if(drive){
   ink('ember-value',String(p.kmh))
   ink('ember-unit',(db.assisted?'领航':'手动')+' · KM/H')
   if(g.clock>=this.refresh){
    this.route();this.refresh=g.clock+.088
   }
  }
  const title=drive?(start?g.call.message:park?(t?'就位后展开云梯':'减速到位 · E 展开云梯'):db.crossTrack>10?(t?'已偏离路线 · 点复位':'已偏离路线 · R 复位'):
   (db.siren?'警笛开':'警笛关')+'　'+(db.assisted?'领航中 · 转向接管':'自主驾驶')+'　'+meters(w.distance)):
   g.working?(wash?g.rig.overload?'压力恢复中':'对准火点，按住喷水':(g.aligned?'已锁定':'对准阳台圆环')+' · 接应'+g.focus.name):
    g.stage==='board'?g.focus.name+' 登篮':stages[g.stage]
  ink('ember-brief',title)
  const hint=drive?(t?
   '<div class="move" data-hold="move"><i></i></div>'+key('KeyR','复位')+key('KeyJ','警笛')+key('KeyU','领航')+
   key('Space','刹车')+(park||start?key('KeyE',park?'就位':'出发','hot'):key('ShiftLeft','加速','hot')):
   start?'E 出发　 WASD 操控　 V 机位　 C 回望　 U 领航　 F 归队':'WASD 驾驶　 空格 刹车　 U 领航　 R 复位　 J 警笛　 M 地图　 F 归队'):
   working?(t?key('KeyQ','下一个')+key('Space',wash?'喷水':'接应')+key('KeyE',g.aimHold?'松开':'保持','hot'):
   '按住目标　 Q 跳转　 WASD 瞄准　 空格 操作　 E '+(g.aimHold?'松开':'保持')+'　 V 机位　 F 归队'):''
  if(this.next!==hint){
   this.next=hint
   fill('ember-keys',hint)
   visible('ember-keys',!!hint)
  }
 }
 protected paint(dt:number){
  const w=this.work,a=this.a,g=w.shift,i=w.i
  a.r.reflow()
  this.timeOfDay()
  const mode=[0,2,1][g.camera]
  if(this.rev!==mode||!g.driving&&i.follow.inside){
   this.rev=mode
   i.follow.set(i.p.yaw,g.driving?mode:0)
  }
  const rear=g.driving&&!!a.controls.has('KeyC')
  const pose=this.film.lensFor(dt)
  a.r.render(dt,{pose:rear?undefined:pose,rear,steady:!g.driving||g.guide.s<30,freeze:!dt})
  if(this.lobby==='play')this.panel()
 }
 protected teardown(){
  const v=this.a.r.v,i=this.a.i
  this.finger=-1
  v.cast.dispatch=undefined
  this.film.dispose();v.props=undefined
  this.work.end()
  this.a.r.apply(false,true)
  i.visit(landing(watch))
  i.follow.set(i.p.yaw,this.mode)
  visible('ember-ui',false);fill('ember-ui','')
  el('ember-ui').className=''
 }
}
