import {dist,fmtTime,meters,clamp} from '../../math'
import {type Motor,type Input} from '../../motion'
import {grade,type WingFlight} from '../../aerodynamics'
import {levelAt} from '../highTide'
import {byId} from '../places'
import {terraces,airDistance,beaches,burns,liftOff,monsoon} from '../airspace'
import type {Footing} from '../footing'
import type {Session} from '../client/main'
import {el,ink,visible,fill,toast} from '../client/dom'
import {entry,slim} from '../client/ui'
import {Stage} from './stage'
import {Programme} from './program'
import {SailShot} from './sailShot'

const modes=['领航','自主','自由']
const shots=['追随','风镜','侧拍']
export class MonsoonVisit extends Programme{
 private n:number
 private stage!:Stage
 private shot!:SailShot
 private flight!:WingFlight<Footing>
 private p!:Motor
 private clean=false
 private snap=false
 private hidden=false
 private last=''
 constructor(a:Session,id:string){
  super(a,id)
  const n=this.n=monsoon.findIndex(v=>v.id===id)
  const r=a.db.skies[n],place=monsoon[n],stop=beaches[n],rings=[8,10,14][n]
  this.setup([
   {name:'教练领航',detail:place.tip+'  '+rings+' 环 · '+meters(airDistance[n]),sign:'wing',tag:r.score?r.score+' 分':'起飞'},
   {name:'自主穿环',detail:'金环有上升气流。看侧风调整航向，在'+stop+'的彩色圆靶上着陆。',sign:'compass',tag:r.solo?r.solo+' 分':'手动'},
   {name:'自由飞行',detail:'不计时。借金色气流绕岛航拍，在陆地平稳着陆后继续步行。',sign:'camera',tag:'无计时'}
  ],a.g.screen.assist?0:1)
 }
 private outlook?:SailShot
 private angle=0
 private dropView(){
  this.outlook?.s.dispose()
  this.outlook=undefined
 }
 draw(dt:number){
  if(this.built||this.lobby!=='list'||innerWidth<730){
   this.dropView()
   super.draw(dt)
   return
  }
  if(!this.outlook){
   const {game,body}=liftOff(this.a.i.pavement,this.n)
   game.view=2
   this.outlook=new SailShot(new Stage(this.a,0,0,0),game,body)
   this.angle=0
  }
  const v=this.outlook,g=v.a,c=v.s.camera
  if(!this.a.g.reduced)this.angle+=dt*.213
  g.orbit=1
  g.angle=v.p.yaw+.715+Math.sin(this.angle)*.48
  g.tilt=.154+.066*Math.cos(this.angle)
  c.setViewOffset(innerWidth,innerHeight,-Math.min(231,innerWidth*.229),0,innerWidth,innerHeight)
  v.draw(dt,true)
 }
 close(){
  this.dropView()
  super.close()
 }
 protected begin(j:number){
  this.dropView()
  const n=this.n
  this.clean=this.snap=this.hidden=false;this.last=''
  const {game:g,body:p}=liftOff(this.a.i.pavement,n,j!==0,j===2)
  this.flight=g;this.p=p
  this.stage=new Stage(this.a,0,0,0)
  this.shot=new SailShot(this.stage,g,p)
  const cmd=(code:string,key:string,title:string)=>'<button data-cmd="soar-'+code+'">'+(key?'<kbd>'+key+'</kbd>':'')+title+'</button>'
  const press=(key:string,title:string)=>'<button data-hold="'+key+'">'+title+'</button>'
  fill('wing-ui','<header><div class="wing-no">0'+(n+1)+'</div><div><small>'+monsoon[n].en.toUpperCase()+'</small><b>'+monsoon[n].name+
   '</b></div><div class="wing-score"><small id="wg-time"></small><b id="wg-count"></b></div><div id="wg-rings"></div></header>'+
   '<nav>'+slim('soar-pause','暂停','pause')+slim('soar-photo','拍照','camera')+'</nav>'+
   '<div class="sail-tape"><div><small>高度</small><b id="wg-alt"></b></div><div><small>航速</small><b id="wg-speed"></b></div>'+
   '<div><small>侧风</small><b id="wg-wind"></b></div><div class="wing-energy"><i id="wg-power"></i></div></div>'+
   '<div class="flight-mark"><i id="wg-needle">▲</i><b id="wg-aim"></b></div>'+
   '<div id="wg-note"></div><div class="wing-start" id="wg-ready">'+cmd('go','W','迎风起飞')+
   '<small>'+(this.a.touch?'转向键控制方向，拖动画面环视。':'A / D 转向　W 俯冲　S 抬翼　Shift 加速　空格刹翼')+'</small></div>'+
   '<footer>'+cmd('view','V','<span id="wg-view"></span>')+
   (g.free?'':cmd('guide','E','<span id="wg-mode"></span>'))+cmd('again','R','重飞')+'</footer>'+
   (this.a.touch?'<div class="wing-hold"><div>'+press('KeyA','左转')+press('KeyD','右转')+'</div><div>'+press('KeyS','抬翼')+
    press('KeyW','俯冲')+press('ShiftLeft','加速')+press('Space','刹翼')+'</div></div>':''))
  el('wing-ui').classList.toggle('by-touch',this.a.touch)
 }
 private stopHere(){
  const {p,a}=this
  if(!this.flight.win)return
  const done=a.i.visit({point:p,y:p.y,yaw:p.yaw,mode:'foot'})
  if(!done){toast('这里没有合适的步道。');return}
  a.rooms.exit(true)
  a.i.populate()
  a.r.d.invalidate();a.nav.set()
  a.hud.welcome(performance.now())
  a.save();a.refresh()
 }
 private shuttle(){
  const n=this.n
  if(levelAt(this.a.point)!==n){void this.a.go(terraces[n]);return}
  // The ground entrance itself opens the glide menu for a direct link.
  const door=byId(monsoon[n].id)!
  void this.a.go({...door,group:'海岛'})
 }
 protected actions(){
  if(this.lobby==='list')return levelAt(this.a.point)===this.n?
   entry('lift-hop','walk','乘电梯下楼','回到入口，继续步行。'):entry('lift-hop','walk','乘电梯 · '+terraces[this.n].title,
    ['看雨铃，远眺海峡。','穿过树影，去露天泳池游一圈。','在海峡和滨海湾之间，找一处全景机位。'][this.n])
  return this.lobby==='result'&&this.flight.win?entry('wing-stay','walk','留在落点','收起伞翼，沿着海岸散步。'):''
 }
 command(cmd:string,e?:Event){
  if(this.lobby==='list'&&cmd==='lift-hop'){this.shuttle();return}
  if(this.lobby==='result'&&cmd==='wing-stay'){this.stopHere();return}
  super.command(cmd,e)
 }
 protected advance(k:Input,dt:number){
  const f=this.flight
  const prev=f.travel
  const v=f.update(this.a.i.pavement,this.p,k,dt)
  this.a.db.distance+=f.travel-prev
  if(v==='land'){
   const cash=f.settle(this.a.db.skies[this.n])
   this.a.db.money+=cash
   this.a.save()
  }
  if(f.finished&&f.grace>=1.459){
   if(f.win){
    const free='沿岸飞行 '+meters(f.travel)+'，用时 '+fmtTime(f.time)+'。'
    const score=(f.assisted?'教练领航':'自主穿环')+' · 命中 '+f.all+' / '+f.gates.length+' · 连续 '+f.longest+' 环 · 距靶心 '+f.distance.toFixed(1)+' m · '+fmtTime(f.time)
    this.finish({title:f.free?'平稳着陆':grade(f.score)+(f.record?' · 新纪录':''),
     detail:f.free?free:score,score:f.free?undefined:f.score+' 分',reward:f.pay})
   }else this.finish({title:f.error,detail:'已飞行 '+meters(f.travel)+'。'+(f.free?'请在岛上开阔处着陆。':'在最后一个环前对准落点，到沙滩上空按住刹翼。')})
  }
 }
 private nearest(){
  const f=this.flight,p=this.p
  const all=[...burns.map(([x,z])=>({x,z})),...f.thermal]
  return all.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b)
 }
 private panel(){
  const a=this.flight,p=this.p
  ink('wg-time',a.free?'自由飞行':fmtTime(a.time))
  ink('wg-count',a.free?meters(a.travel):a.all+' / '+a.gates.length)
  const key=a.marks.join('')+a.index
  if(!a.free&&key!==this.last){
   this.last=key
   fill('wg-rings',a.gates.map((v,j)=>'<i class="'+(j<a.index?(a.marks[j]?'pass':'miss'):j===a.index?'now':v.up?'gold':'')+'"></i>').join(''))
  }
  ink('wg-alt',Math.round(a.height)+' m')
  ink('wg-speed',Math.round(p.speed*3.6)+' km/h')
  ink('wg-wind',(a.slip<0?'← ':'→ ')+Math.abs(a.slip).toFixed(1)+' m/s')
  el('wg-power').style.width=clamp(a.energy/100)*100+'%'
  ink('wg-view',shots[a.view])
  if(!a.free)ink('wg-mode',modes[Number(!a.pilot)])
  const q=a.free?this.nearest():a.target
  const angle=a.free?Math.atan2(q.x-p.x,p.z-q.z)-p.yaw:a.aim
  el('wg-needle').style.transform='rotate('+angle+'rad)'
  ink('wg-aim',(a.free?'热气流':a.final?'着陆':a.gates[a.index].up?'上升气流':'第 '+(a.index+1)+' 环')+'　'+meters(dist(p,q)))
  const notice=a.combo||(a.final&&!a.free&&dist(q,p)<48?'拉平伞翼':a.heat>.49?'上升　+'+a.heat.toFixed(1)+' m/s':'')
  ink('wg-note',notice)
  visible('wg-ready',!a.go)
 }
 protected paint(dt:number){
  const show=this.lobby==='play'&&!this.hidden&&!this.snap
  visible('wing-ui',show)
  this.shot.draw(dt,this.clean||this.snap)
  if(show)this.panel()
  this.snap=false
 }
 protected press(k:string){
  const f=this.flight
  if(k==='KeyV'){f.view=(f.view+1)%3;f.orbit=0;return}
  if(k==='KeyE'){f.switchMode();return}
  if(k==='KeyH'){this.clean=this.hidden=!this.hidden;return}
  if(k==='KeyP')this.snap=true
  this.shortcuts(k)
 }
 protected action(op:string){
  if(op==='soar-go')this.flight.takeoff(this.p)
  if(op==='soar-view')this.press('KeyV')
  if(op==='soar-guide')this.press('KeyE')
  if(op==='soar-pause')this.press('Escape')
  if(op==='soar-photo')this.press('KeyP')
  if(op==='soar-again')this.press('KeyR')
 }
 drag(x:number,y:number){if(this.lobby==='play')this.shot.drag(x,y)}
 protected teardown(){
  this.stage.dispose()
  visible('wing-ui',false);fill('wing-ui','')
 }
}
