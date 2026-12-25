import type {Session} from './main'
import {el,escape,ink,toast,visible} from './dom'
import {drawer,link,entry,primary,slim,sub,button} from './ui'
import {badges,label,packet,version,validState,type Member,type ClientMessage,type GroupRace,type Snapshot,type Welcome} from '../../link'
import {clamp,dist} from '../../math'
import {Convoy} from '../convoy'
import {displayTime} from '../life/career'
import {calendar} from '../life/courses'
import {LanRun} from '../life/lanRun'
import {metres,modeLabel,type Waypoint} from '../places'
import type {Moment} from './hud'
import type {Marker} from '../guidance'

const download='https://github.com/SusanJay2004/equator-run/releases/latest'
const site=/^\/room\/[a-f0-9]{24}$/
const possible=site.test(location.pathname)&&location.protocol==='http:'
const safe=(v:number)=>clamp(v,-1,1)
export class Team{
 readonly available=possible
 private channel?:WebSocket
 private sent=0
 private waiting=0
 private seen=-1
 private active=-1
 private menu=''
 private status='正在接入房间'
 private disabled=false
 private invite=''
 private markers:Marker[]=[]
 participants:Member[]=[]
 race:GroupRace|null=null
 id=-1
 deadline=0
 constructor(private a:Session){}
 get connected(){return this.id>=0}
 get mine(){return this.race?.players.find(p=>p.id===this.id)}
 get listed(){const p=this.mine;return !!p&&!p.out&&!p.time&&this.race?.phase!=='ended'}
 install(){
  if(!this.available)return
  el('play').insertAdjacentHTML('afterbegin','<div id="friends"></div><button id="team-chip" class="wing-link" data-cmd="online" hidden></button>')
  this.a.r.v.convoy=new Convoy(this.a.r.v,el('friends'))
  addEventListener('pagehide',()=>{
   this.disabled=true
   this.channel?.close()
  })
  addEventListener('pageshow',e=>{if(e.persisted){this.disabled=false;this.waiting=0}})
  this.connect()
 }
 private connect(){
  if(!this.available||this.disabled||this.channel)return
  const socket=this.channel=new WebSocket('ws://'+location.host+location.pathname+'/live')
  socket.onmessage=e=>{
   if(socket!==this.channel||typeof e.data!=='string'||e.data.length>54000)return
   let msg:Snapshot|Welcome
   try{msg=JSON.parse(e.data)}catch{return}
   if(msg.type==='welcome'){
    if(msg.version!==version||!Number.isInteger(msg.id)||!badges[msg.id]){
     this.status='房间版本不匹配，请重新打开房主发出的地址。'
     this.disabled=true;socket.close();return
    }
    this.id=msg.id;this.invite=msg.invite;this.seen=this.active=-1
    return
   }
   if(!this.connected||msg.type!=='world'||!Array.isArray(msg.states))return
   this.participants=msg.states.filter(m=>Number.isInteger(m.id)&&!!badges[m.id]&&validState(m))
   this.race=msg.race&&calendar[msg.race.track]?msg.race:null
   if(this.race)this.deadline=performance.now()+this.race.remaining*1000
   const live=this.participants.filter(m=>!m.lobby)
   this.a.r.v.convoy?.set(live,this.id)
   this.markers=live.filter(m=>m.id!==this.id).map(m=>({x:m.x,z:m.z,id:'lan-'+m.id,title:label(m.id),color:badges[m.id]}))
  }
  socket.onclose=()=>{
   if(this.channel!==socket)return
   this.channel=undefined;this.id=-1;this.participants=[];this.race=null;this.markers=[];this.invite=''
   this.a.r.v.convoy?.dispose()
   if(!this.disabled){
    this.status='房间已满或离线，正在尝试重连'
    this.waiting=performance.now()+4120
   }
  }
  socket.onerror=()=>{}
 }
 private send(message:ClientMessage){
  const ws=this.channel
  if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<26000)ws.send(JSON.stringify(message))
 }
 withdraw(){if(this.connected)this.send({type:'leave'})}
 private publish(){
  const a=this.a,p=a.point
  const state=packet(p,a.db.kit,a.r.v.landmarks.routine)
  state.actor=a.i.active
  if(p.mode!=='foot'){
   state.tone=a.r.v.cast.dispatch?.tint??a.i.paintCode
   state.steer=safe(p.steering);state.stop=clamp(p.stopping)
   state.grade=safe(p.grade);state.bank=safe(p.bank)
   state.roll=safe(p.roll);state.pitch=safe(p.pitch)
  }
  if(validState(state))this.send({type:'pose',state})
 }
 private start(r:GroupRace){
  const a=this.a
  this.active=r.id
  try{
   const run=new LanRun({i:a.i,db:a.db,nav:a.nav,note:(s,t)=>a.hud.note(s,t)},this,r)
   visible('dialog',false)
   void a.go(run.start,false,undefined,run).then(()=>{
    if(a.agenda.run!==run){this.withdraw();return}
    this.publish()
   })
  }catch{
   this.withdraw();toast('路线暂时无法接通')
  }
 }
 frame(now:number,dt:number){
  if(!this.available)return
  const a=this.a,v=a.r.v,r=this.race
  if(!this.connected&&now>=this.waiting)this.connect()
  if(this.connected&&now-this.sent>(a.playing?57:764)){
   if(a.title)this.send({type:'idle'})
   else this.publish()
   this.sent=now
  }
  const show=!a.title&&!a.rooms.active&&!a.gallery.showing
  v.convoy?.step(dt,show)
  visible('team-chip',this.connected)
  if(this.connected){
   if(r&&r.phase==='forming'&&this.seen!==r.id&&!this.listed){
    this.seen=r.id
    if(a.panel!=='online')toast(calendar[r.track].name+(a.touch?' 邀你参赛　·　点右上方邀约':' 邀你参赛　·　按 L 查看'),3700)
   }
   if(r&&(r.phase==='countdown'||r.phase==='live')&&this.active!==r.id&&this.listed){
    this.start(r);return
   }
   const forming=r?.phase==='forming'
   el('team-chip').classList.toggle('ready',forming)
   ink('team-chip',forming?(this.listed?'等待发车':'收到邀约'):'联机  '+this.participants.length+' / 8')
  }
  if(a.panel==='online'){
   const key=[this.id,this.status,r?.id,r?.phase,r?.owner,...this.participants.map(p=>p.id+'-'+p.mode),...(r?.players??[]).map(p=>[p.id,p.out,p.time].join('/'))].join(',')
   if(key!==this.menu){this.menu=key;this.paint(true)}
   if(r&&el('team-clock'))ink('team-clock',displayTime(Math.abs(now-this.deadline)*.001))
   if(r)for(const player of r.players){
    const node=el('team-stage-'+player.id)
    if(node&&!player.time&&!player.out)node.textContent=player.gate+' 门'
   }
  }
 }
 labels(){
  if(this.available)this.a.r.v.convoy?.names(this.a.playing&&!this.a.rooms.active&&this.a.g.screen.hud)
 }
 amend(m:Moment):Moment{
  if(!this.markers.length)return m
  return {...m,markers:m.markers?[...m.markers,...this.markers]:this.markers}
 }
 pins():Waypoint[]{
  return this.participants.filter(t=>t.id!==this.id&&!t.lobby).map(p=>({
   id:'lan-'+p.id,group:'车队',title:label(p.id),en:modeLabel[p.mode]+' · 打开地图时的位置',
   x:p.x,z:p.z,y:p.y,yaw:p.yaw,mode:p.mode
  }))
 }
 private async copy(){
  try{
   await navigator.clipboard.writeText(this.invite)
   toast('已复制房间地址')
  }catch{
   const f=el<HTMLInputElement>('lan-code')
   if(!f)return
   f.focus();f.select()
   toast(document.execCommand('copy')?'已复制房间地址':'请复制选中的地址')
  }
 }
 action(what:string,arg:string){
  if(!this.connected)return
  const a=this.a
  if(what==='share'){void this.copy();return}
  if(what==='wave'){
   this.send({type:'wave'})
   if(a.panel)a.close(true)
   a.hud.note(a.point.mode==='foot'?'向车队挥手':'向车队打招呼',1.4)
   return
  }
  if(what==='host'&&calendar[+arg])this.send({type:'host',track:+arg})
  if(what==='cancel'||what==='join'||what==='start')this.send({type:what})
  if(what==='leave'){
   if(a.agenda.run instanceof LanRun){a.agenda.release(true);a.save()}
   else this.withdraw()
  }
 }
 private linkBar(){
  return sub('邀请同一局域网的同学')+
   '<div class="row link-bar"><input id="lan-code" class="link-field" readonly value="'+escape(this.invite)+'" aria-label="房间地址">'+button('lan|share','复制','copy')+'</div>'+
   '<p class="status-copy">每次开房地址会变。只分享给可信的同学。位置、外观与动作会同步，各自保留个人存档。</p>'
 }
 paint(refresh=false){
  const back=slim('close','返回'),a=this.a,r=this.race
  if(!refresh&&this.available)visible('pop',false)
  if(!this.available){
   drawer('局域网房间','CONVOY   /   2–8 人',
    '<p class="lan-message">邀请同一 Wi-Fi 下的同学开车、看海，或从罗敏申路一起发车。</p>'+
    sub('房主')+'<p>下载并解压'+link(download,'完整离线包')+'，使用装有 Node.js 22 或更高版本的电脑。Windows 双击「联机开房.cmd」，macOS 或 Linux 运行 <code>node room.cjs --lan</code>。</p>'+
    sub('同学')+'<p>在浏览器打开房主提供的「好友入口」，按 L 查看车队。不需要安装程序。</p>'+
    '<p class="status-copy">本页为单人模式。联机只向你打开的房间发送位置、动作与外观。仅在受信任的局域网内分享地址。</p>',back+primary('close','知道了','check'))
   return
  }
  if(!this.connected){
   drawer('局域网房间','CONVOY   /   2–8 人','<p>'+this.status+'</p>',back);return
  }
  const old=refresh?el('sheet')?.scrollTop??0:0
  const h=this.id,mine=this.mine
  const owner=r?.owner===h
  const name=(id:number,info:string,text:string)=>'<div class="row squad"><i style="--ally:'+badges[id]+'"></i>'+
   '<b class="'+(id===h?'me':'')+'">'+label(id)+'</b><span class="kind">'+info+'</span>'+text+'</div>'
  const place=this.participants.map(t=>name(t.id,t.id===h?'自己':t.lobby?'主菜单':modeLabel[t.mode],'<span>'+ (t.id===h||t.lobby?'':metres(dist(a.point,t)))+'</span>')).join('')
  let body='',foot=back
  if(r){
   const status={forming:'报名中',countdown:'即将发车',live:'进行中',ended:'已结束'}[r.phase]
   const track=calendar[r.track]
   const list=[...r.players].sort((p,q)=>Number(p.out)-Number(q.out)||(p.time||Infinity)-(q.time||Infinity)||q.gate-p.gate)
   body=sub(track.name,status)+'<div class="opposite"><span>'+escape(track.route)+'</span><b id="team-clock"></b></div>'+
    list.map((p,j)=>name(p.id,p.id===r.owner?'发起人':p.id===h?'自己':'',p.time?
     '<b class="medal">#'+(j+1)+'　'+displayTime(p.time)+'</b>':p.out?'<span>退出</span>':r.phase==='forming'?'<strong>已报名</strong>':
      '<span id="team-stage-'+p.id+'">'+p.gate+' 门</span>')).join('')
   if(r.phase==='forming'){
    if(owner){
     foot=slim('lan|cancel','取消比赛')+primary('lan|start','全员发车','race',list.length<2)
     if(list.length<2)body+='<p>还需要至少一位队友。</p>'
    }else if(mine)foot=slim('lan|leave','取消报名')+primary('close','等待发车')
    else foot+=primary('lan|join','加入比赛','race')
   }else if(r.phase!=='ended'&&mine&&!mine.time&&!mine.out)foot=slim('lan|leave','退出比赛')+primary('resume','继续驾驶','play')
   body+='<p class="status-copy">发车时自动前往起点，结束当前单人活动。打开菜单期间联机计时继续。</p>'
  }
  if(!r||r.phase==='ended'){
   body+=sub('发起计时赛')+calendar.map((c,j)=>entry('lan|host|'+j,'race',c.name,c.route,c.km.toFixed(1)+' km')).join('')
   if(!a.title)foot+=primary('lan|wave','向车队问好','avatar')
  }
  body+=sub('房间成员',this.participants.length+' / 8')+place+this.linkBar()
  drawer(label(h),'车队   /   SINGAPORE 2070',body,foot)
  el('sheet').scrollTop=old
 }
}
