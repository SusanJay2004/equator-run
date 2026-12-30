import {NetworkRoom,networkAddresses} from './linkRoom'
import {label,packet,validState,type Member,type GroupRace} from '../../src/link'
import {clamp,dist} from '../../src/math'
import {calendar} from '../../src/sg/life/courses'
import {LanRun} from '../../src/sg/life/lanRun'
import {displayTime} from '../../src/sg/life/career'
import {metres,modeLabel,type Waypoint} from '../../src/sg/places'
import type {Driver} from './driver'
import type {Line} from './settings'

const row=(id:string,head:string,tag='',note=''):Line=>({id,head,tag,note})
const safe=(n:number)=>clamp(n||0,-1,1)
const name=(q:Member):Waypoint=>({id:'lan-'+q.id,group:'车队',title:label(q.id),en:modeLabel[q.mode]+' · 打开地图时的位置',
 x:q.x,z:q.z,y:q.y,yaw:q.yaw,mode:q.mode})
export function publish(g:Driver){
 const {i}=g,p=i.p
 const state=packet(p,g.save.profile.kit)
 state.actor=i.active
 if(p.mode!=='foot'){
  state.tone=i.paintCode
  state.steer=safe(p.steering);state.stop=clamp(p.stopping)
  state.grade=safe(p.grade);state.bank=safe(p.bank)
  state.roll=safe(p.roll);state.pitch=safe(p.pitch)
 }
 return validState(state)?state:null
}

type Transfer={read:true}|{write:string}
export class Crew{
 private was=false
 private sent=0
 private seen=-1
 private active=-1
 private clip?:Transfer
 private addresses:string[]=[]
 private ask=false
 private leave=false
 private requested=false
 constructor(private g:Driver,readonly link=new NetworkRoom()){}
 refresh(){
  this.addresses=networkAddresses()
  this.ask=this.leave=this.requested=false
  if(!this.link.connected&&!this.link.pending)this.link.status=''
 }
 get blocked(){
  const g=this.g
  if(g.room)return '请先离开室内'
  if(g.career.live)return '请先结束当前章节或追捕'
  if(g.shifts.run)return '请先结束当前活动'
  return ''
 }
 get peers(){return this.link.participants.filter(m=>!m.lobby&&m.id!==this.link.id)}
 get pins(){return this.peers.map(name)}
 transfer(){const t=this.clip;this.clip=undefined;return t}
 receive(subject:string){
  if(!this.requested)return
  this.requested=false
  if(subject.startsWith('EQ6-'))this.link.join(subject)
  else this.link.status='未找到有效邀请码，请先复制房主发来的整段内容'
 }
 private begin(r:GroupRace){
  this.active=r.id
  const {link,g}=this
  if(this.blocked){link.withdraw();g.notify(this.blocked);return false}
  const msg=g.shifts.network(link,r)
  if(msg){link.withdraw();g.notify(msg);return false}
  this.sent=0
  return true
 }
 frame(now:number,title:boolean){
  const {link:n,g}=this
  g.crewWave=n.participants.find(p=>p.id===n.id)?.emote??0
  if(!n.connected){
   if(this.was&&n.status)g.notify(n.status,3)
   this.was=false;this.seen=this.active=-1
   return false
  }
  if(!this.was){g.notify('已加入车队   ·   '+label(n.id));this.sent=0;this.was=true}
  const r=n.race
  let started=false
  if(r&&r.phase==='forming'&&this.seen!==r.id&&!n.listed){
   this.seen=r.id
   g.notify(calendar[r.track].name+' 邀你参赛   ·   按 L 查看',4)
  }
  if(r&&(r.phase==='countdown'||r.phase==='live')&&this.active!==r.id&&n.listed)started=this.begin(r)
  const away=!started&&(title||!!g.room)
  if(now-this.sent>(away?650:55)||!this.sent){
   if(away)n.send({type:'idle'})
   else{
    const state=publish(g)
    if(state)n.send({type:'pose',state})
   }
   this.sent=now
  }
  return started
 }
 action(key:string):{back?:boolean;error?:string;reset?:boolean}{
  const {g,link:n}=this
  const [op,extra]=key.split('.')
  const id=Number(extra)
  const reset={reset:true}
  if(op==='close')return {back:true}
  if(op==='drop'){this.leave=true;return reset}
  if(op==='hold'){this.ask=this.leave=false;return reset}
  if(op==='end'){
   if(g.shifts.run instanceof LanRun)g.shifts.leave()
   n.dispose('已离开房间')
   this.refresh()
   return reset
  }
  if(!n.connected){
   if(op==='open'){this.ask=true;this.addresses=networkAddresses();return reset}
   if(op==='bind'&&this.addresses[id]){n.open(this.addresses[id]);this.ask=false}
   if(op==='paste'&&!n.pending){this.clip={read:true};this.requested=true}
   if(op==='stop'){n.dispose('连接已取消')}
   return reset
  }
  if(op==='copy'&&n.invite){
   this.clip={write:n.invite}
   return {error:'已复制邀请码，请只分享给同一局域网的朋友'}
  }
  if(op==='wave'){
   n.send({type:'wave'})
   g.notify(g.i.p.mode==='foot'?'向车队挥手':'向车队打招呼')
   return {back:true}
  }
  if(op==='host'||op==='join'){
   if(this.blocked)return {error:this.blocked}
   if(op==='host'&&calendar[id])n.send({type:'host',track:id})
   if(op==='join')n.send({type:'join'})
   return reset
  }
  if(op==='leave'){
   if(g.shifts.run instanceof LanRun)g.shifts.leave()
   else n.withdraw()
   return reset
  }
  if(op==='start'||op==='cancel'){n.send({type:op});return reset}
  if(op==='pin'){
   if(this.blocked)return {error:this.blocked}
   const m=this.peers.find(q=>q.id===id)
   if(!m)return {error:'队友暂时离线'}
   g.nav.set(name(m));g.notify('已标记 '+label(m.id)+' 当前的位置')
   return {back:true}
  }
  return {}
 }
 panel(){
  const {g,link:n}=this,r=n.race
  const rows:Line[]=[]
  let detail=n.status||'同一局域网最多八人，可以一起逛岛、跑比赛'
  let title='车队',tip='L  关掉面板    Enter  确认'
  if(!n.connected){
   if(n.pending){rows.push(row('stop','取消连接'))}
   else if(this.ask){
    title='选择网络'
    detail=this.addresses.length?'请选信任的专用网络，房主离开时房间会一并关闭':'没有可用的专用网络，请连上 Wi-Fi 或插好网线后重试'
    this.addresses.forEach((address,i)=>rows.push(row('bind.'+i,address,i?'开房':'推荐')))
    rows.push(row('hold','取消'))
   }else{
    rows.push(row('open','创建房间','房主','选择网卡后才会开放连接'),
     row('paste','从剪贴板加入','队员','先复制邀请码，按确认读取'),
     row('close','返回街头'))
   }
  }else if(this.leave){
   detail=n.hosting?'你是房主，离开会让所有队员断线':'离开房间也会退出这场比赛'
   rows.push(row('hold','留在车队'),row('end',n.hosting?'关闭房间':'确认离开'))
  }else{
   title='车队    '+n.participants.length+' / 8'
   tip='返回街头后按 M 查看队友位置'
   detail=label(n.id)+(n.hosting?'    房主':'    队员')+'    仅同步位置、动作与外观'
   rows.push(row('close','返回街头','L'),row('copy','复制邀请码','分享'),row('wave','向车队打招呼'))
   if(r){
    const phases={forming:'报名中',countdown:'即将发车',live:'比赛中',ended:'已结束'}
    detail=calendar[r.track].name+'   '+phases[r.phase]+'   '+displayTime(Math.abs(r.remaining))+'    '+r.players.length+' 人'
    if(r.phase==='forming'){
     if(!n.listed)rows.push(row('join','报名参赛'))
     if(r.owner===n.id&&r.players.length>=2)rows.push(row('start','全员发车'))
     if(r.owner===n.id)rows.push(row('cancel','取消比赛'))
    }
    if(n.listed)rows.push(row('leave',r.phase==='forming'?'退出报名':'退出比赛'))
   }
   if(!r||r.phase==='ended')calendar.forEach((q,i)=>rows.push(row('host.'+i,'邀请参赛   '+q.name,q.km.toFixed(2)+' km')))
   for(const m of n.participants){
    const self=m.id===n.id
    const racer=r?.players.find(p=>p.id===m.id)
    const record=racer?(racer.out?'已退出':racer.time?displayTime(racer.time):'第 '+racer.gate+' 门'):''
    rows.push(row(self||m.lobby?'self':'pin.'+m.id,label(m.id)+(self?'   ·   我':''),m.lobby?'休息中':modeLabel[m.mode],
     [record,self||m.lobby?'':metres(dist(g.i.p,m))+'   ·   标记位置'].filter(Boolean).join('    ')))
   }
   rows.push(row('drop',n.hosting?'关闭房间':'离开房间'))
  }
  return {title,latin:'SINGAPORE    /    CONVOY',rows,tip,detail}
 }
}
