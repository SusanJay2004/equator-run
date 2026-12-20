import * as T from 'three'
import {decker} from './decker'
import {coachModel} from './line'
import {Game} from './game'
import {badges,blend,ClientMessage,GroupRace,label,Member,packet,Snapshot,version,Welcome} from './link'
import {balance,streetBike} from './motorcycle'
import {remoteChair} from './outingCrew'
import {RoadRider} from './roadRider'
import {cycleModel,bikeModel,sidecarModel} from './vehicles'
import {abs,clamp,dist,fmtTime,max,meters,min,offset,Pose,round,sin} from './math'
import {el,html,show} from './hud'
import {button} from './panels'
import {icon} from './icons'
import {Display,FX} from './render'
import {boat,carShell,helicopter,rotor} from './models'
import {paint} from './vehicles'
import {place} from './actors'
import {OtherCar} from './otherCar'

export class Multiplayer{
 readonly available=/^\/room\/[a-f0-9]{24}$/.test(location.pathname)&&location.protocol==='http:'
 id=-1;invite='';race:GroupRace|null=null
 participants:Member[]=[]
 walkers:Member[]=[]
 connected=false;connectedOnce=false;started=0
 private ws?:WebSocket
 private sent=0;private backoff=0
 private notified=-1;private finished=-1;private failed=false;private prevPacket=0
 private notice='';private noticeUntil=0
 private others=new Map<number,Member>()
 private meshes=new Map<number,T.Mesh>()
 private pedalling=new Map<number,RoadRider>()
 private detailed=new Map<number,OtherCar>()
 private geometry=new Map<string,T.BufferGeometry>()
 private reconnectAt=0
 private deadline=0
 private tryReturn=false
 private names:HTMLElement[]=[]
 private labelPos=new T.Vector3()
 constructor(){
  for(let i=0;i<8;i++){
   const name=document.createElement('div');name.className='friendName';name.hidden=true;name.style.setProperty('--friend',badges[i])
   el('friendNames').append(name);this.names.push(name)
  }
 }
 connect(){
  if(!this.available||this.ws&&this.ws.readyState<=1)return
  const socket=this.ws=new WebSocket('ws://'+location.host+location.pathname+'/live')
  socket.onmessage=e=>{
   const msg=JSON.parse(e.data) as Snapshot|Welcome
   if(msg.type==='welcome'){
    if(msg.version!==version){socket.close();return}
    this.id=msg.id;this.invite=msg.invite;this.failed=false;this.connected=this.connectedOnce=true
   }else{
    this.participants=msg.states;this.race=msg.race;this.prevPacket=performance.now()
    if(this.race)this.deadline=this.prevPacket+this.race.remaining*1000
    for(const q of msg.states)if(q.id!==this.id&&!this.others.has(q.id))this.others.set(q.id,q)
    for(const id of this.others.keys())if(!msg.states.some(p=>p.id===id))this.others.delete(id)
   }
  }
  socket.onclose=()=>{
   this.connected=false;this.participants=[];this.race=null;this.failed=true
   this.others.clear();this.reconnectAt=performance.now()+4000
  }
  socket.onerror=()=>{}
 }
 send(message:ClientMessage){
  if(this.ws&&this.ws.readyState===1&&this.ws.bufferedAmount<20000)this.ws.send(JSON.stringify(message))
 }
 get waiting(){return this.race?.phase==='forming'}
 get racing(){return this.started!==0}
 get listed(){return !!this.race?.players.find(a=>a.id===this.id&&!a.out&&!a.time)}
 close(){if(this.racing||this.listed)this.send({type:'leave'});this.started=0;this.ws?.close()}
 wave(){if(this.connected)this.send({type:'wave'})}
 action(a:string){
  if(a.startsWith('host-'))this.send({type:'host',track:Number(a.split('-')[1])})
  else if(a==='join'||a==='leave'||a==='start'||a==='cancel')this.send({type:a})
  else if(a==='share'&&this.invite){
   const field=el<HTMLInputElement>('invite')
   field.focus();field.select()
   const copied=document.execCommand('copy')
   this.notice=copied?'已复制房间地址':'地址已选中，按 Ctrl+C 复制';this.noticeUntil=performance.now()+2500
  }
 }
 update(g:Game,now:number,playing:boolean,showRace:()=>void){
  g.guestId=this.connected?this.id:-1
  if(!this.available)return
  if(!this.connected){
   if(now>this.reconnectAt)this.connect()
   show('roomTag',false)
   if(this.racing){g.online=false;this.started=0;g.notice('房间已断开','可继续本地计时赛')}
   return
  }
  if(now-this.sent>(playing||this.racing?58:780)){
   this.sent=now;this.send({type:'pose',state:packet(g.p,g.profile.kit,g.dance)})
  }
  const race=this.race
  this.points=race?g.courses[race.track].points:[]
  if(race?.phase==='forming'&&this.notified!==race.id&&!this.listed){
   this.notified=race.id
   g.notice(g.courses[race.track].name+' · 联机邀约','按 L 查看，报名后等待发车');g.sound('gate')
  }
  if(race&&(race.phase==='countdown'||race.phase==='live')&&this.listed&&this.started!==race.id&&this.finished!==race.id){
   this.started=race.id
   g.startJob('race',race.track,true);g.online=true
   const idx=race.players.findIndex(a=>a.id===this.id),q=offset(g.p,g.p.yaw,-Math.floor(idx/2)*5.4,(idx%2)*7.8)
   if(g.w.canStand(q,1)){g.p.x=q.x;g.p.z=q.z;g.p.y=g.w.ground(q)}
   g.job!.elapsed=(now-this.deadline)/1000
   showRace()
  }
  if(this.racing&&g.job?.kind==='race'){
   if(!race||race.phase==='ended'){
    this.started=0;g.online=false;g.stopJob();g.notice('房间比赛已结束','按 L 查看成绩')
   }else if(race.id===this.started){
    if(race.phase==='countdown')g.job.elapsed=min(-.012,(now-this.deadline)/1000)
    else g.job.elapsed=max(.001,(now-this.deadline)/1000)
   }
  }else if(this.racing){
   if(g.pausedFor==='result'){this.send({type:'pose',state:packet(g.p,g.profile.kit,g.dance)})}
   else this.send({type:'leave'})
   this.finished=this.started;this.started=0;g.online=false
  }
  const rank=race?this.sorted():[]
  const me=rank.findIndex(q=>q.id===this.id)
  const stats=this.racing?'　·　'+(me+1)+' / '+rank.length:this.waiting?'　·　比赛报名中':''
  html('roomTag','<i></i>联机 '+this.participants.length+'/8'+stats+'　L')
  show('roomTag',true)
 }
 private sorted(){
  return (this.race?.players.slice()||[]).sort((a,b)=>Number(a.out)-Number(b.out)||Number(!!b.time)-Number(!!a.time)||(a.time&&b.time?a.time-b.time:b.gate-a.gate)||this.distanceToGate(a.id,a.gate)-this.distanceToGate(b.id,b.gate))
 }
 private points:{x:number,z:number}[]=[]
 private distanceToGate(id:number,gate:number){
  const p=this.participants.find(q=>q.id===id),q=this.points[gate]
  return p&&q?dist(p,q):0
 }
 draw(d:Display,dt:number,showNames=true){
  this.walkers.length=0
  for(const m of this.meshes.values())m.visible=false
  for(const car of this.detailed.values())car.root.visible=false
  for(const rider of this.pedalling.values())rider.root.visible=false
  for(const e of this.names)e.hidden=true
  if(!this.connected)return
  const eye=d.camera.position
  for(const q of this.participants){
   if(q.id===this.id)continue
   const m=blend(this.others.get(q.id)||q,q,1-Math.exp(-dt*17))
   this.others.set(q.id,m)
   const distToCamera=dist(m,eye)
   if(distToCamera>530||distToCamera<(m.mode==='foot'?.76:2)&&abs(m.y-eye.y)<3)continue
   if(m.mode==='foot')this.walkers.push(m)
   else if(m.mode==='car'&&m.model===cycleModel){
    let cyclist=this.pedalling.get(q.id)
    if(!cyclist){cyclist=new RoadRider(d.mat);this.pedalling.set(q.id,cyclist);d.scene.add(cyclist.root)}
    cyclist.client(m,q.id,dt)
   }
   else if(m.mode==='car'&&(m.model<8||m.model===12)&&distToCamera<49){
    let car=this.detailed.get(q.id)
    if(!car){car=new OtherCar(d);this.detailed.set(q.id,car)}
    car.show(m,dt)
   }
   else{
    let obj=this.meshes.get(q.id)
    const key=m.mode+' '+m.model+' '+m.color
    let geometry=this.geometry.get(key)
    if(!geometry){
     const b=m.mode==='car'?m.model===coachModel?decker(true):m.model===sidecarModel?remoteChair(m.color):m.model===bikeModel?streetBike(paint[m.color],true):carShell(m.model,paint[m.color],false):
      m.mode==='boat'?boat():helicopter()
     geometry=b.geometry();this.geometry.set(key,geometry)
    }
    if(!obj){
     obj=new T.Mesh(geometry,d.mat);obj.layers.set(0);d.scene.add(obj);this.meshes.set(q.id,obj)
     const blade=rotor().mesh(d.mat);blade.position.set(0,3.39,.03);obj.add(blade)
    }
    obj.geometry=geometry;place(obj,m);obj.visible=true
    if(m.mode==='car'&&m.model===bikeModel)balance(obj,m.roll||0,m.pitch||0,m.wheelie||0)
    obj.children[0].visible=m.mode==='heli';obj.children[0].rotation.y+=dt*35
   }
   this.labelPos.set(m.x,m.y+(m.mode==='heli'?5:m.mode==='foot'?2.11:3),m.z).project(d.camera)
   if(!showNames||this.labelPos.z>1||abs(this.labelPos.x)>.92||abs(this.labelPos.y)>.85)continue
   const e=this.names[q.id]
   e.hidden=false;e.style.left=(50+this.labelPos.x*50)+'%';e.style.top=(50-this.labelPos.y*50)+'%'
   e.textContent=(m.emote>0?'嗨！　':'')+label(q.id)+' · '+meters(distToCamera)
  }
 }
 hide(){
  this.walkers.length=0;for(const o of this.meshes.values())o.visible=false
  for(const car of this.detailed.values())car.root.visible=false
  for(const rider of this.pedalling.values())rider.root.visible=false
 }
 get remote(){return this.participants.filter(p=>p.id!==this.id)}
 panel(g:Game){
  const race=this.race,offline=!this.available||!this.connected
  const title='<header class="sectionTitle"><h2>同行车队</h2><small>LOCAL MULTIPLAYER　/　2 – 8</small></header>'
  const instructions='<article class="netCard"><h3>在同一局域网一起驾驶</h3><p>只有房主需要 Node.js 22 或更新版本。房主在已解压的目录里双击「联机开房.cmd」，或运行 <code>node room.cjs --lan</code>。</p><p>房主打开终端中的本机入口。同学在同一可信网络，用浏览器打开好友入口。进入游戏后按 L 集结，按 H 鸣笛打招呼。</p><p>仅与要邀请的人分享临时地址。关闭房间窗口即停止联机。单人游戏可随时直接打开 index.html。</p></article>'
  if(offline)return '<div class="netPage">'+title+(this.available?'<p>正在连接房间。如果房间已满或主机关闭，仍可单人驾驶。</p>':'')+instructions+'</div>'
  const who='<div class="crewList">'+this.participants.map(p=>'<div><b style="color:'+badges[p.id]+'">'+label(p.id)+(p.id===this.id?' · 我':'')+'</b><span>'+round(Math.abs(p.speed)*3.6)+' km/h</span></div>').join('')+'</div>'
  const board=race?'<div class="crewList">'+this.sorted().map((a,i)=>'<div><b style="color:'+badges[a.id]+'">'+(i+1)+'　'+label(a.id)+'</b><span>'+(a.time?fmtTime(a.time):a.out?'已退出':race.phase==='forming'?'准备就绪':'检查点 '+a.gate+' / '+g.courses[race.track].points.length)+'</span></div>').join('')+'</div>':''
  const invite='<div class="netPage">'+title+'<div class="netColumns"><article class="netCard"><h3>房间成员　'+this.participants.length+' / 8</h3><p>按 H 向附近的同学打招呼。地图上的彩色箭头代表其他玩家。</p>'+who+
  '<div class="hgroup"><input readonly id="invite" aria-label="房间地址" value="'+this.invite.replace(/[^a-z0-9.:/_-]/gi,'')+'">'+button('net-share','复制邀请','next','compact secondary')+'</div><small>'+(performance.now()<this.noticeUntil?this.notice:'只分享给同一可信局域网的同学。')+'</small></article>'
  const options='<h3>发起一场比赛</h3><p>其他玩家按 L 报名。至少两位车手到齐后，由发起人发车。比赛会暂停当前故事或挑战，车辆之间互不碰撞。</p>'+g.courses.map((a,i)=>button('net-host-'+i,a.name,'flag','secondary')).join('')
  let racePanel=options
  if(race){
   racePanel='<h3>'+g.courses[race.track].name+'</h3><p>'+({forming:'等待报名　'+Math.ceil(race.remaining)+' s',countdown:'准备发车',live:'比赛进行中',ended:'本场结束'}[race.phase])+'</p>'+board
   if(race.phase==='forming'){
    if(race.owner===this.id)racePanel+=button('net-start','全员发车','play','primary',race.players.length<2)+button('net-cancel','取消集结','close')
    else racePanel+=this.listed?button('net-leave','取消报名','close'):button('net-join','报名参赛','flag','primary')
   }else if(race.phase==='ended')racePanel+=options
   else if(this.listed)racePanel+=button('resume','回到比赛','play','primary')+button('net-leave','退赛','close','secondary')
  }
  return invite+'<article class="netCard">'+racePanel+'</article></div></div>'
 }
}
