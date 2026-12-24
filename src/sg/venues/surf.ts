import {clamp,dist,heading,meters,wrap} from '../../math'
import type {Input} from '../../motion'
import type {WakeRace} from '../../wakeline'
import {drawChart,canvas,mapBox} from '../mapInk'
import {echoBase,followLine,type WakeLine} from '../../raceTrace'
import {WakeShot} from '../../wakeShot'
import {PLAYER} from '../../layers'
import {allFloats,launch,readRide,raceTitles,seaTracks,surfDoors} from '../sportsWater'
import {seaSurface} from '../coastline'
import {L} from '../optics'
import {displayTime} from '../life/career'
import type {Session} from '../client/main'
import {el,escape,fill,ink,visible,toast} from '../client/dom'
import {entry,sub,slim} from '../client/ui'
import {Stage} from './stage'
import {Programme} from './program'

const tags=['西乐索外湾','巴拉湾海道','圣淘沙环线','西岸跳台','海峡']
const modes=['跟拍','头盔','侧面']
const showTime=(v:number)=>v?displayTime(v):'—'
const gap=(n:number)=>(n<0?'−':'+')+Math.abs(n).toFixed(2)+' s'
const button=(v:string,h:string,t:string)=>'<button data-cmd="surf-'+v+'"><kbd>'+h+'</kbd>'+t+'</button>'
const hold=(k:string,t:string)=>'<button data-hold="'+k+'">'+t+'</button>'
function history(a:WakeRace){
 if(!a.chase)return ''
 const splits=a.marks.map((v,j)=>v-a.chase!.splits[j])
 const scale=Math.max(1,...splits.map(t=>Math.abs(t)))
 const bars=splits.map((t,j)=>'<i title="'+(j+1)+' / '+gap(t)+'" class="'+(t<0?'fast':'slow')+'" style="height:'+
  (2+47*Math.abs(t)/scale).toFixed(3)+'%"></i>').join('')
 return sub('与 '+a.chase.name+' 的分段比较',gap(a.difference||0))+'<div class="wake-splits">'+bars+'</div>'
}
export class SurfVisit extends Programme{
 private stage!:Stage
 private view!:WakeShot
 private race!:WakeRace
 private invite?:WakeLine
 private manual=false
 private hidden=false
 private snap=false
 private tap=false
 private best:WakeLine[]=[]
 private graph?:CanvasRenderingContext2D
 private before=0
 constructor(a:Session,door:string){
  super(a,'wake')
  const records=a.db.wakes
  if(location.hash.startsWith('#ride=')){
   this.invite=readRide(location.hash.slice(6))
   if(!this.invite)toast('艇影与当前赛道不匹配，请检查版本和链接。',4500)
  }
  this.manual=this.invite?.manual??!a.g.screen.assist
  for(const t of records)for(const str of [t.trace,t.manualTrace]){
   if(!str)continue
   const line=readRide(str)
   if(line)this.best.push(line)
  }
  const j=this.invite?.track??Math.max(0,surfDoors.findIndex(t=>t.id===door))
  this.setup(raceTitles.map((name,i)=>{
   const t=seaTracks[i],r=records[i]
   const rival=this.invite?.track===i?this.invite:undefined
   return {name,detail:rival?'挑战 '+rival.name+' · '+showTime(rival.seconds)+' · '+(rival.manual?'手动':'领航'):
    t?meters(t.total)+' · '+t.def.count*t.def.laps+' 门 · '+t.def.hint:i===3?'90 秒 · 飞鱼、桶滚、后空翻。连续落水可叠加分数。':'从西乐索栈桥离岸，沿海自由驾驶，练习压水起跳。',
    sign:i>2?'waves':'timer',tag:t?showTime(r.time):i===3?r.score+' 分':'自由'}
  }),j)
 }
 private bestRows(){
  return this.best.map((t,j)=>
   '<div class="surf-best">'+entry('surf-in|'+j,'rewind',raceTitles[t.track],(t.manual?'手动':'领航')+'  /  '+showTime(t.seconds))+
   slim('surf-copy|'+j,'复制','copy')+'</div>').join('')
 }
 protected actions(){
  if(this.lobby==='list')return entry('surf-config','compass','操舵方式','发车前按 E 可再次切换。',this.manual?'自主':'领航')+
   sub('竞速个人最佳','领航   /   自主')+seaTracks.map((v,j)=>{
    const r=this.a.db.wakes[j]
    return '<div class="surf-best">'+entry('desk-go|'+j,'waves',tags[j],showTime(r.time)+'  /  '+showTime(r.solo),r.wins+' 胜')+'</div>'
   }).join('')+(this.best.length?sub('我的艇影','点选挑战')+this.bestRows():'')+
   '<p class="fine">战书链接包含昵称、赛道、分段用时和艇影轨迹。个人最佳分开记录领航与自主操舵。</p>'
  if(this.lobby==='result'){
   const a=this.race
   return history(a)+(a.reel?entry('surf-copy','copy','复制本场战书','把昵称、分段用时与艇影分享给朋友。'):'')
  }
  return ''
 }
 private async copy(text:string){
  if(!text)return
  const link=echoBase+text
  try{await navigator.clipboard.writeText(link);toast('已复制艇影链接。');return}catch{}
  if(!el('lobby').hidden){
   el('surf-link')?.remove()
   const q=document.createElement('input')
   q.id='surf-link';q.value=link;q.readOnly=true;q.setAttribute('aria-label','艇影链接')
   el('lobby').querySelector('.sheet')?.prepend(q)
   q.select();q.focus()
   toast('请复制选中的完整战书链接。')
  }
 }
 command(s:string,e?:Event){
  const [key,arg]=s.split('|')
  if(key==='surf-copy'&&this.lobby!=='play'){void this.copy(arg===undefined?this.race.reel:this.best[+arg]?.code);return}
  if(this.lobby==='list'){
   if(key==='surf-config'){this.manual=!this.manual;this.display();return}
   if(key==='surf-in'){
    const t=this.best[+arg]
    this.invite=t;this.manual=t.manual;this.start(t.track)
    return
   }
  }
  super.command(s,e)
 }
 protected begin(j:number){
  const stage=this.stage=new Stage(this.a,0,0,0),d=this.a.r.d
  const v=this.view=new WakeShot({
   scene:stage.scene,camera:stage.camera,mat:stage.mat,
   get height(){return d.stats.height},
   uniforms:{...stage.uniforms,uNoise:d.u.tileNormal}
  },allFloats)
  v.root.traverse(o=>o.layers.set(o.layers.isEnabled(PLAYER)?L.people:L.ghost))
  const g=this.race=launch(this.a.i.pavement,j,this.manual,this.invite)
  this.hidden=this.snap=this.tap=false
  this.before=0
  const entry=g.chase?'对阵 '+escape(g.chase.name)+'　'+showTime(g.chase.seconds):g.free?'自由玩水':g.stunt?'90 秒　金标 11,200 分':g.total+' 门　'+meters(g.c!.total)
  fill('water-ui','<header><span>0'+(j+1)+'</span><div><small>SILOSO　/　'+tags[j]+'</small><b>'+g.name+'</b></div>'+
   '<div class="surf-time"><small id="surf-rank"></small><b id="surf-time"></b></div><i id="surf-strip"></i></header>'+
   '<nav>'+slim('surf-pause','暂停','pause')+slim('surf-photo','拍照','camera')+'</nav>'+
   '<div id="surf-helm"><canvas id="surf-map"></canvas><div><b id="surf-km"></b><small> KM/H</small><i><em id="surf-boost"></em></i></div></div>'+
   '<div id="surf-info"><span id="surf-split"></span><b id="surf-notice"></b><span id="surf-trick"></span></div>'+
   '<div id="surf-count"></div><div id="surf-next"><i id="surf-needle">▲</i><b id="surf-range"></b></div>'+
   '<div id="surf-ready"><small>'+entry+'</small>'+button('start','W','出发')+
   '<p>'+(this.a.touch?'按住油门前进，跳台起飞后按花式。':'按住 W 加速　A / D 转向　空格压弯　Shift 喷射　J 压水跳')+'</p><p>'+
   (this.a.touch?'搭配方向键翻转，落水前松开。':'空中 X 飞鱼　X + A / D 桶滚　X + S 后空翻')+'</p></div>'+
   '<footer>'+button('cam','V','<span id="surf-cam"></span>')+(g.free?'':button('assist','E','<span id="surf-auto"></span>'))+
   button('reset','R','归位')+button('exit','F','上岸')+'</footer>'+
   (this.a.touch?'<div class="surf-hold"><div>'+hold('KeyA','左转')+hold('KeyD','右转')+hold('KeyS','倒车')+hold('Space','压弯')+'</div><div>'+
    hold('KeyJ','起跳')+hold('KeyX','花式')+hold('ShiftLeft','喷射')+hold('KeyW','油门')+'</div></div>':''))
  el('water-ui').classList.toggle('by-touch',this.a.touch)
  this.graph=el<HTMLCanvasElement>('surf-map').getContext('2d')!
  this.graph.canvas.height=this.graph.canvas.width=308
 }
 private map?:ReturnType<typeof canvas>
 private x=0
 private z=0
 private course(){
  const c=this.graph!,g=this.race,p=g.bike
  const span=g.stunt?681:g.id===2?1224:937,w=308/span
  if(!this.map||Math.abs(p.x-this.x)>span*.373||Math.abs(p.z-this.z)>span*.373){
   this.x=p.x;this.z=p.z
   this.map??=canvas(616,616)
   drawChart(this.map,this.a.i.atlas,mapBox(this.x,this.z,span*2,span*2))
  }
  c.resetTransform()
  c.drawImage(this.map.canvas,154+(p.x-this.x)*w,154+(p.z-this.z)*w,308,308,0,0,308,308)
  const point=(t:{x:number;z:number})=>[154+(t.x-p.x)*w,154+(t.z-p.z)*w] as const
  const dot=(x:number,z:number,r:number,color:string)=>{
   c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill()
  }
  if(g.c){
   c.lineCap='round';c.lineJoin='round'
   c.beginPath()
   for(const t of [g.c.line[0],...g.c.line.filter((_,j)=>j%9===0)])c.lineTo(...point(t))
   c.closePath()
   c.strokeStyle='#05111b';c.lineWidth=9;c.stroke()
   c.strokeStyle='#7defff';c.lineWidth=4;c.stroke()
   for(const t of g.c.gates)dot(...point(t),4,'#efefe3')
  }
  for(const t of g.jumps)dot(...point(t),5,'#fb9b64')
  if(g.gate)dot(...point(g.gate),8,'#ffe280')
  for(const q of g.racers.slice(1))dot(...point(q.bike),6,'#fa7a4d')
  if(g.chase&&g.now<g.chase.seconds)dot(...point(followLine(g.chase,g.now)),6,'#e35fff')
  c.save()
  c.translate(154,154);c.rotate(p.yaw)
  c.strokeStyle='#123343';c.lineWidth=4;c.fillStyle='white'
  c.beginPath();c.moveTo(0,-16);c.lineTo(11,11);c.lineTo(0,6);c.lineTo(-11,11);c.closePath()
  c.stroke();c.fill()
  c.restore()
 }
 private hud(){
  const g=this.race,b=g.bike,r=g.rider,stunt=g.stunt
  if(g.age>=this.before){this.course();this.before=g.age+.067}
  ink('surf-rank',g.c?'第 '+g.rank+' 位　/　'+g.lap+' 圈':stunt?g.score+' 分':'自由玩水')
  ink('surf-time',displayTime(stunt?g.left:g.now))
  el('surf-strip').style.width=g.meter*100+'%'
  ink('surf-km',String(Math.round(Math.abs(b.speed)*3.6)))
  el('surf-boost').style.width=b.energy+'%'
  ink('surf-cam',modes[g.view])
  if(!g.free)ink('surf-auto',g.manual?'自主':'领航')
  const t=g.gate||g.nextJump
  visible('surf-next',!!t&&g.go&&!g.finished)
  if(t){
   el('surf-needle').style.transform='rotate('+wrap(heading(b,t)-b.yaw)+'rad)'
   ink('surf-range',(g.c?(r.gate+1)+' / '+g.total:'跳台')+'　'+meters(dist(b,t)))
  }
  const notice=g.resuming?'航向偏离　按 R 归位　+2.5 s':g.noteTime>0?g.note:''
  ink('surf-notice',notice);visible('surf-notice',!!notice&&g.go)
  const split=g.difference
  ink('surf-split',split!=null?'艇影  '+gap(split):g.chase?'追影  '+g.chase.name:'')
  visible('surf-split',!!g.chase&&g.go)
  el('surf-split').classList.toggle('ahead',split!==undefined&&split<=0)
  const feat=b.airborne?(b.trick||'腾空')+'  /  '+b.clearance.toFixed(1)+' m':g.timer>0?'连续 '+g.combo+'　+'+g.timer.toFixed(1)+' s':b.ramp?'即将起跳':''
  ink('surf-trick',feat);visible('surf-trick',!!feat)
  visible('surf-ready',g.ready)
  visible('surf-count',!g.ready&&(!g.go||g.time<.667))
  ink('surf-count',g.go?'GO':String(Math.ceil(g.countdown)))
 }
 protected advance(input:Input,dt:number){
  const g=this.race,k=this.a.controls,b=g.bike
  const x=b.x,z=b.z
  const j=k.has('KeyJ')||k.button(5)>.52
  const fire=k.has('KeyX')||input.fire||k.button(3)>.52
  const gas=this.tap?1:input.gas
  if(input.gas<-.03||input.brake)this.tap=false
  g.reverse=!!k.has('KeyC')
  g.update({...input,gas,lift:j?1:0,fire:!!fire},dt,this.a.i.sky.rain)
  this.a.db.distance+=Math.hypot(x-b.x,z-b.z)<4?Math.hypot(x-b.x,z-b.z):0
  if(g.finished&&g.grace>1.386){
   const v=this.a.db
   const record=v.wakes[g.id]
   const pay=g.settle(record,v.callsign)
   if(g.id<4)this.options[g.id].tag=g.c?showTime(record.time):record.score+' 分'
   v.money+=pay
   if(g.reel){
    const newLine=readRide(g.reel)
    if(newLine&&g.record){
     this.best=this.best.filter(q=>q.track!==g.id||q.manual!==newLine.manual)
     this.best.push(newLine)
    }
   }
   const race=g.c?displayTime(g.now)+' · '+(g.assisted?'领航':'自主')+' · '+g.rider.gate+' 门 · 归位 '+g.rider.recovered+' 次':
    '腾空 '+g.hang.toFixed(1)+' 秒 · 最远 '+g.far.toFixed(1)+' m · 连续 '+g.longest
   this.finish({title:g.medal+(g.record?' · 个人最佳':''),score:g.c?'第 '+g.rank+' 位':g.score+' 分',detail:race,reward:pay})
  }
 }
 protected paint(dt:number){
  const a=this.a,s=this.stage,g=this.race,b=g.bike,photo=this.hidden||this.snap
  const show=this.lobby==='play'&&!photo
  visible('water-ui',show)
  s.reflow()
  const yaw=this.view.update(g,dt,!a.g.reduced&&a.g.screen.shake,photo)
  a.r.v.terrain.ocean.sea(g.sea,b.x,b.z)
  s.focus.set(b.x,b.y,b.z)
  s.moving={yaw:yaw??b.yaw,mirror:seaSurface}
  s.draw(dt)
  if(show)this.hud()
  this.snap=false
 }
 protected press(k:string){
  const g=this.race
  if(k==='KeyR'){g.recover();return}
  if(k==='KeyE'){g.switchMode();return}
  if(k==='KeyV'){g.view=(g.view+1)%3;g.orbit=0;return}
  if(k==='KeyH'){this.hidden=!this.hidden;return}
  if(k==='KeyP')this.snap=true
  this.shortcuts(k)
 }
 protected action(op:string){
  if(op==='surf-start'){this.race.start();this.tap=true}
  if(op==='surf-pause')this.press('Escape')
  if(op==='surf-cam')this.press('KeyV')
  if(op==='surf-assist')this.press('KeyE')
  if(op==='surf-reset')this.press('KeyR')
  if(op==='surf-photo')this.press('KeyP')
  if(op==='surf-exit')this.press('KeyF')
 }
 drag(x:number,y:number){
  if(this.lobby!=='play')return
  const g=this.race
  g.angle=wrap(g.angle+x*.0049);g.tilt=clamp(g.tilt+y*.0042,-.318,1.126);g.orbit=2.577
 }
 zoom(delta:number){if(this.lobby==='play')this.race.zoom=clamp(this.race.zoom*Math.exp(.000946*delta),.627,2.35)}
 protected teardown(){
  this.a.r.v.terrain.ocean.sea()
  this.view.course.dispose();this.stage.dispose()
  visible('water-ui',false);fill('water-ui','')
  this.graph=undefined;this.map=undefined
 }
}
