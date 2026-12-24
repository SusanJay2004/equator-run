import {dist,fmtTime,heading,meters,smooth,wrap} from '../../math'
import type {Motor,Input} from '../../motion'
import type {Wings} from '../../glide'
import {freefall,waterFlights} from '../skyGlide'
import {el,fill,ink,visible} from '../client/dom'
import {entry,slim} from '../client/ui'
import type {Session} from '../client/main'
import {Programme} from './program'
import {Stage} from './stage'
import {DropCamera} from './dropCamera'
import {lobbyStops,infinity} from '../skyPath'
const uid='wing-ui',data='wg-'
const cmd=(code:string,key:string,title:string)=>'<button data-cmd="drop-'+code+'">'+(key?'<kbd>'+key+'</kbd>':'')+title+'</button>'
const press=(key:string,title:string)=>'<button data-hold="'+key+'">'+title+'</button>'
export class DropVisit extends Programme{
 private pilot!:Motor
 private f!:Wings
 private cam!:DropCamera
 private ready=0
 private last=''
 private hidden=false
 private snap=false
 private release=false
 private end=0
 private over=false
 private manual=false
 constructor(a:Session,id:string){
  super(a,id)
  const n=Number(id.split('=')[1])-1
  this.setup(waterFlights.map((g,j)=>({
   name:g.name,sign:'wing',tag:a.db.glides[j]?a.db.glides[j]+' 分':g.need+' 环',
   detail:g.title+' · 通过 '+g.need+' / 7 环并降落在浮台。'+['微风，适合初次试飞。','两次转弯，适时回正。','强侧风，注意落点。'][j]
  })),n)
 }
 protected actions(){
  if(this.lobby==='list')return entry('drop-bathe','waves','前往无边泳池','沿船身步行或在水里看日落。')+
   entry('drop-exit','walk','乘电梯下楼','返回酒店三号塔')
  return this.lobby==='result'&&this.f.win?entry('drop-walk','walk','留在海湾','回到鱼尾狮公园，继续步行。'):''
 }
 command(id:string,e?:Event){
  if(id==='drop-bathe'){void this.a.go(infinity);return}
  if(id==='drop-exit'){void this.a.go(lobbyStops[0]);return}
  if(id==='drop-walk'){void this.a.go({x:235,z:48,yaw:Math.PI/2,mode:'foot',group:'海湾',id:'sands',title:'鱼尾狮公园',en:'Merlion Park'});return}
  super.command(id,e)
 }
 protected begin(i:number){
  const {a}=this,{p,f}=freefall(i)
  this.f=f;this.pilot=p
  this.cam=new DropCamera(new Stage(a,0,0,0),f,p,i)
  this.last='';this.ready=3;this.over=this.hidden=this.snap=this.manual=false;this.release=true;this.end=0
  fill(uid,'<header><div class="wing-no">0'+(i+1)+'</div><div><small>'+f.plan.title+'</small><b>'+f.plan.name+
   '</b></div><div class="wing-score"><small id="wg-time"></small><b id="wg-count"></b></div><div id="wg-rings"></div></header>'+
   '<nav>'+slim('drop-pause','暂停','pause')+slim('drop-photo','拍照','camera')+'</nav>'+
   '<div class="sail-tape"><div><small>高度</small><b id="wg-alt"></b></div><div><small>航速</small><b id="wg-speed"></b></div>'+
   '<div><small>侧风</small><b id="wg-wind"></b></div></div>'+
   '<div class="flight-mark"><i id="wg-needle">▲</i><b id="wg-aim"></b></div>'+
   '<div id="wg-note"></div><div class="wing-start" id="wg-ready">'+cmd('go','W','<span id="wg-lift"></span>')+
   '<small>轻点左右转向，跟随准星穿环。过第七环后开伞，高度 3 米时拉平。</small></div>'+
   '<i id="wg-lock" hidden></i><footer>'+cmd('view','V','<span id="wg-view"></span>')+cmd('space','空格','<span id="wg-action"></span>')+cmd('again','R','重飞')+'</footer>'+
   (a.touch?'<div class="wing-hold"><div>'+press('KeyA','向左')+press('KeyD','向右')+'</div><div>'+press('KeyS','抬头')+
    press('KeyW','俯冲')+press('ShiftLeft','加速')+cmd('space','','<span id="wg-button"></span>')+'</div></div>':''))
  el(uid).classList.toggle('by-touch',a.touch)
 }
 private landed(){
  const f=this.f,db=this.a.db
  const record=f.score>db.glides[this.selection]
  if(f.win){
   db.money+=f.payout
   if(record)db.glides[this.selection]=f.score
  }
  const detail=f.hits+' / 7 环 · '+f.bulls+' 个靶心 · 偏离落点 '+meters(f.distance)+' · '+fmtTime(f.time)
  this.finish({title:f.message,score:f.win?f.score+' 分'+(record?' · 新纪录':''):undefined,detail,reward:f.payout})
 }
 protected advance(k:Input,dt:number){
  if(this.over){
   this.end+=dt
   if(this.end>1.461)this.landed()
   return
  }
  if(this.ready>0){
   this.ready=Math.max(0,this.ready-dt)
   if(k.gas>.32)this.ready=0
   return
  }
  const jump=k.jump&&!this.release||this.manual
  this.manual=false;this.release=k.jump
  const f=this.f,p=this.pilot
  const v=f.update(p,{...k,jump},dt)
  if(v==='out'||v==='landed'){
   p.y=Math.max(p.y,f.plan.target.y)
   this.over=true
   if(v==='out')this.end=1.38
  }
 }
 private displayGuide(){
  const f=this.f,p=this.pilot,g=this.cam
  ink(data+'time',fmtTime(f.time))
  ink(data+'count',f.hits+' / '+f.plan.gates.length+' 环')
  const marks=f.marks.join('')+'.'+f.index
  if(marks!==this.last){
   this.last=marks
   fill('wg-rings',f.plan.gates.map((_,j)=>'<i class="'+(j<f.index?f.marks[j]===2?'gold':f.marks[j]?'pass':'miss':j===f.index?'now':'')+'"></i>').join(''))
  }
  ink('wg-alt',Math.max(0,p.y-f.plan.target.y).toFixed(1)+' m')
  ink('wg-speed',Math.round(p.speed*3.6)+' km/h')
  ink('wg-wind',(f.wind>0?'← ':'→ ')+Math.abs(f.wind).toFixed(1)+' m/s')
  ink('wg-view',f.firstPerson?'头盔':'追随')
  const action=f.used?'已拉平':f.opened?'拉平':'开伞'
  ink('wg-action',action)
  if(this.a.touch)ink('wg-button',action)
  const q=f.current
  el('wg-needle').style.transform='rotate('+wrap(heading(p,q)-p.yaw)+'rad)'
  ink('wg-aim',(f.final?'浮台':'第 '+(f.index+1)+' 环')+'　'+meters(dist(p,q)))
  visible('wg-ready',this.ready>0)
  if(this.ready>0)ink('wg-lift','出发　'+Math.ceil(this.ready))
  const info=f.instruction(p)
  const hint=this.a.touch?info.replace('按空格　·　拉平','点「拉平」').replace('按空格拉平','点「拉平」').replace('按空格开伞','点「开伞」').replace('W 向前','俯冲向前').replace('S 减速','抬头减速'):f.final?info:info+'　·　W 俯冲　S 抬头'
  ink('wg-note',this.ready>0?'':this.over?f.message:hint)
  const r=g.needle
  const show=g.next&&Math.abs(r.x)<=1&&Math.abs(r.y)<=1
  visible('wg-lock',!!show)
  if(show){
   const mark=el('wg-lock')
   mark.style.left=(r.x+1)*50+'%';mark.style.top=(1-r.y)*50+'%'
   mark.style.color=g.error<=.379?'#ffbe48':g.error<=1?'#74ffce':'#ff542d'
  }
 }
 protected paint(dt:number){
  const play=this.lobby==='play'&&!this.snap&&!this.hidden
  this.cam.draw(dt,this.ready>0,smooth(0,1.24,this.end),!play)
  visible(uid,play)
  if(play)this.displayGuide()
  this.snap=false
 }
 protected press(k:string){
  if(k==='KeyV')this.f.firstPerson=!this.f.firstPerson
  if(k==='KeyH')this.hidden=!this.hidden
  if(k==='Space')this.manual=true
  if(k==='KeyP')this.snap=true
  this.shortcuts(k)
 }
 protected action(op:string){
  if(op==='drop-go')this.ready=0
  if(op==='drop-view')this.press('KeyV')
  if(op==='drop-pause')this.press('Escape')
  if(op==='drop-photo')this.press('KeyP')
  if(op==='drop-again')this.press('KeyR')
  if(op==='drop-space')this.press('Space')
 }
 protected teardown(){
  this.cam.dispose()
  visible(uid,false)
  fill(uid,'')
 }
}
