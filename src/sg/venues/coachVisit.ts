import {clamp,cos,offset,sin,wrap} from '../../math'
import type {Input} from '../../motion'
import {orchardStops,stationIds,stationTitles} from '../busLine'
import {el,fill,ink,toast,visible} from '../client/dom'
import type {Session} from '../client/main'
import {entry,slim} from '../client/ui'
import type {Exposure} from '../follow'
import {landing,metres} from '../places'
import {UpperDeck} from '../upperDeck'
import {transitButton as key} from './metro'
import type {Interior} from './stage'

const angles=['上层前排','街边侧窗','车外跟拍']
const codes=['乌节','经禧','协和','多美歌','明古连','百胜','莱佛士','新达城']
export class BusVisit implements Interior{
 readonly id='bus36'
 ride?:UpperDeck
 private list=false
 private last=''
 private hidden=false
 private capture=false
 private look=0
 private tilt=0
 view=0
 get yaw(){return this.a.point.yaw+this.look}
 constructor(readonly a:Session,id:string){
  const k=orchardStops.findIndex(t=>t.id===id)
  if(k===7)this.choice()
  else this.start(Math.max(0,k))
 }
 private choice(){
  this.list=true
  const items=orchardStops.slice(0,-1).map((v,i)=>entry('bus-board|'+i,'bus',v.title,v.en)).join('')
  fill('lobby','<article class="drawer"><header><small class="overline">36　 /　 SUNTEC CITY</small><h2>新达城会展中心</h2></header>'+
   '<div class="sheet" data-wheel><p>本段终点。选一个出发站回看沿途街景。</p>'+items+'</div>'+
   '<footer>'+slim('bus-leave','返回街面','back')+'</footer></article>')
  visible('lobby',true)
 }
 private start(k:number){
  this.list=false
  visible('lobby',false)
  this.ride=new UpperDeck(this.a.i,k)
  this.a.r.d.invalidate()
  this.info()
 }
 private info(){
  const t=this.ride!,n=t.index,touch=this.a.touch
  const id=[n,t.standing,touch,this.view].join(':')
  if(id!==this.last){
   this.last=id
   el('mrt-ui').className='boarding upper'+(touch?' hand':'')
   const ruler=codes.map((q,j)=>'<i class="'+(j<n?'past':j===n?'now':'')+'"><b></b>'+q+'</i>').join('')
   fill('mrt-ui','<section><header><small>36　/　'+(t.standing?'到站':'下一站')+'　'+stationIds[n]+'</small><span id="mrt-speed"></span></header>'+
    '<strong>'+stationTitles[n]+'</strong><div id="mrt-rail">'+ruler+'</div><div id="mrt-next"></div></section>'+
    '<nav>'+key('P','拍照')+key('H','隐藏')+'</nav>'+
    '<footer>'+key('E','','mrt-action')+key('V',angles[this.view])+key('X','快进到站')+key('R','离开')+'</footer>')
  }
  visible('mrt-ui',!this.hidden)
  if(this.hidden)return
  ink('mrt-speed',t.standing?'OPEN':Math.round(t.speed*3.6)+' km/h')
  ink('mrt-action',t.standing?'下车':t.request?'取消预约':'预约下车')
  const status=t.complete?'终点站':t.standing?'上客中':t.red?'等候信号':t.delayed?'等候通行  ·  可快进':metres(t.goal-t.at)
  ink('mrt-next','开往新达城　·　'+status+(t.request?'　已预约':''))
 }
 private camera():Exposure{
  const p=this.a.point,portrait=this.a.r.d.camera.aspect<.93
  if(this.view===2){
   const yaw=p.yaw+Math.PI+.381+this.look
   const pitch=clamp(-.181-this.tilt,-.84,.048)
   const d=portrait?18.2:15.2
   return {...offset(p,yaw,-d*cos(pitch)),y:p.y+2.23-d*sin(pitch),yaw,pitch,roll:0,fov:portrait?62:50}
  }
  const side=this.view===1
  const roll=p.roll*.57,pitch=p.grade+p.pitch*.436
  const a=3.483,d=side?4.997:5.053,x=side?-.908:-.423
  const away=this.look-(side?1.302:0)
  const pos=offset(p,p.yaw,d-a*pitch,x-a*roll)
  return {...pos,y:p.y+p.heave+a+pitch*d+roll*x,yaw:p.yaw+away,pitch:pitch*cos(away)-.117-this.tilt,
   roll:roll*cos(away),fov:portrait?78:side?69:72}
 }
 tick(_k:Input,dt:number){
  if(this.ride?.step(dt))this.a.rooms.exit()
 }
 draw(dt:number){
  const r=this.a.r,t=this.ride
  if(!t){r.render(dt,{steady:true});return}
  r.render(dt,{steady:true,pose:this.camera(),act:()=>r.v.cast.driver?.inside(this.view!==2)})
  this.info()
  if(this.capture){
   this.capture=false
   const link=document.createElement('a')
   link.href=r.d.r.domElement.toDataURL('image/png')
   link.download='Equator-2070-Bus-36-'+Date.now()+'.png'
   link.click()
  }
 }
 drag(x:number,y:number){
  this.tilt=clamp(this.tilt+.003*y,-.731,.746)
  this.look=wrap(this.look+.0032*x)
 }
 command(op:string){
  if(op==='bus-leave'){this.a.rooms.exit();return}
  if(op.startsWith('bus-board|')&&this.list){
   const b=+op.split('|')[1]
   if(b>=0&&b<7)this.start(b)
   return
  }
  if(op.startsWith('mrt-control|'))this.key(op.split('|')[1])
 }
 key(k:string){
  if(k==='Escape'&&this.hidden){this.hidden=false;return}
  if(['Escape','Tab','KeyR'].includes(k)){this.a.rooms.exit();return}
  const t=this.ride
  if(!t){
   if(k==='Enter'||k==='Space'||k==='KeyE'){
    const b=document.activeElement
    if(b instanceof HTMLButtonElement&&el('lobby').contains(b))b.click()
    else this.start(0)
   }
   return
  }
  if(k==='KeyH')this.hidden=!this.hidden&&!this.a.touch
  if(k==='KeyV'){
   this.look=this.tilt=0;this.view=(this.view+1)%3
   this.a.r.d.invalidate()
  }
  if(k==='KeyP')this.capture=true
  if(k==='KeyX'){
   if(t.skip()){this.a.rooms.exit();return}
   this.a.r.d.invalidate()
   toast(stationTitles[t.index])
  }
  if(k==='KeyE'){
   if(t.standing){this.a.rooms.exit();return}
   t.request=!t.request
  }
  this.info()
 }
 close(){
  visible('mrt-ui',false);fill('mrt-ui','')
  visible('lobby',false);fill('lobby','')
  const t=this.ride
  if(!t)return
  const v=orchardStops[t.index-(t.standing?0:1)]
  t.leave()
  const {i,r}=this.a
  r.v.prepare(v)
  const bay=i.access.stand(v)
  const plaza=bay?{...bay,yaw:v.yaw}:i.access.plaza(v,v.yaw,undefined,2)
  if(plaza){
   i.p.mode='foot';i.p.place(plaza)
   i.crowd.clear();i.traffic.clear();i.sync()
  }else i.visit(landing(v))
 }
}
