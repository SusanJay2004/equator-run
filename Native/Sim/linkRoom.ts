import {networkInterfaces} from 'node:os'
import {isIPv4,type Socket} from 'node:net'
import {randomBytes} from 'node:crypto'
import {connect,createServer,type Server,type TLSSocket} from 'node:tls'
import {Room} from '../../server/room'
import {tracks} from '../../server/tracks'
import {calls,validState,packet,version,type ClientMessage,type GroupRace,type Member,type Snapshot} from '../../src/link'

// One host in a trusted private network. No discovery packets, forwarding,
// account names or disk state. The invitation is a short-lived room secret.
function privateAddress(ip:string,local=false){
 if(!isIPv4(ip))return false
 const [a,b]=ip.split('.').map(Number)
 return a===10||a===172&&b>=16&&b<=31||a===192&&b===168||local&&ip==='127.0.0.1'
}
type Connections=Record<string,{address:string;family:string;internal:boolean}[]|undefined>
export function networkAddresses(all:Connections=networkInterfaces()){
 const items:{ip:string;score:number}[]=[]
 for(const [name,connections] of Object.entries(all)){
  const score=/wlan|wi-?fi|无线/i.test(name)?0:/virtual|vpn|wsl|vmware|hyper-v|vethernet|docker/i.test(name)?2:1
  for(const c of connections??[]){
   if(c.family==='IPv4'&&!c.internal&&privateAddress(c.address))items.push({ip:c.address,score})
  }
 }
 return Array.from(new Set(items.sort((a,b)=>a.score-b.score).map(c=>c.ip)))
}
export function decodeInvite(code:string,local=false){
 if(typeof code!=='string'||code.length>144)return null
 const m=/^EQ6-([0-9.]{7,15})-(\d{5})-([a-f0-9]{64})$/.exec(code.trim())
 if(!m||!privateAddress(m[1],local)||Number(m[2])<16384||Number(m[2])>65535)return null
 return {address:m[1],port:Number(m[2]),secret:m[3]}
}
const index=(n:number,max=calls.length)=>Number.isSafeInteger(n)&&n>=0&&n<max
const order=(n:number,max:number)=>Number.isFinite(n)&&n>=0&&n<=max
function distinct(arr:any[]){
 return Array.isArray(arr)&&arr.length<=calls.length&&new Set(arr.map(m=>m?.id)).size===arr.length&&arr.every(m=>m&&index(m.id))
}
export function readWorld(raw:any):Snapshot|null{
 if(!raw||raw.type!=='world'||!distinct(raw.states))return null
 const states:Member[]=[]
 for(const m of raw.states){
  if(!order(m.emote,3)||m.lobby!==undefined&&typeof m.lobby!=='boolean'||!validState(m))return null
  const {id,emote,lobby}=m as Member
  states.push({...packet(m),id,emote,lobby})
 }
 const q=raw.race
 if(q===null)return {type:'world',states,race:null}
 if(!q||!index(q.id,Number.MAX_SAFE_INTEGER)||!index(q.track,tracks.length)||!index(q.owner)||
    !['forming','countdown','live','ended'].includes(q.phase)||!Number.isFinite(q.remaining)||q.remaining>76||
    q.remaining< -3600||!distinct(q.players)||!q.players.length)return null
 const players=[]
 for(const m of q.players){
  if(!index(m.gate,1+tracks[q.track].points.length)||!order(m.time,3600)||typeof m.out!=='boolean')return null
  players.push({id:m.id,gate:m.gate,time:m.time,out:m.out})
 }
 return {type:'world',states,race:{id:q.id,track:q.track,owner:q.owner,remaining:q.remaining,phase:q.phase,players}}
}
function feed(socket:TLSSocket,limit:number,receive:(body:any)=>void){
 socket.setTimeout(14000,()=>socket.destroy())
 socket.setNoDelay(true)
 let carry='',stamp=performance.now(),count=0
 socket.setEncoding('utf8')
 socket.on('data',(block:string)=>{
  carry+=block
  for(;;){
   const j=carry.indexOf('\n')
   if(j<0){if(carry.length>limit)socket.destroy();break}
   const now=performance.now()
   if(now-stamp>1000){count=0;stamp=now}
   if(j>limit||++count>90)return socket.destroy()
   try{receive(JSON.parse(carry.slice(0,j)))}catch{return socket.destroy()}
   carry=carry.slice(j+1)
   if(socket.destroyed)return
  }
 })
}
const protocol='equator-v6.'+version
const tls={minVersion:'TLSv1.3',maxVersion:'TLSv1.3'} as const
function push(socket:TLSSocket,line:string){
 if(socket.destroyed||!socket.writable)return
 if(socket.writableLength>128*1024){socket.destroy();return}
 socket.write(line+'\n')
}
export class NetworkRoom{
 private server?:Server
 private guests=new Map<number,TLSSocket>()
 private sockets=new Set<Socket>()
 private room?:Room
 private channel?:TLSSocket
 private timer?:ReturnType<typeof setInterval>
 private timeout?:ReturnType<typeof setTimeout>
 status=''
 invite=''
 participants:Member[]=[]
 id=-1
 deadline=0
 sampleTime=0
 race:GroupRace|null=null
 constructor(private testLocal=false){}
 get connected(){return this.id>=0}
 get pending(){return !this.connected&&!!(this.server||this.channel)}
 get hosting(){return !!this.server&&this.connected}
 get mine(){return this.race?.players.find(p=>p.id===this.id)}
 get listed(){const q=this.mine;return !!q&&!q.time&&!q.out&&this.race?.phase!=='ended'}
 dispose(reason=''){
  clearInterval(this.timer)
  clearTimeout(this.timeout)
  const server=this.server
  this.server=undefined
  server?.close()
  for(const s of this.sockets)s.destroy()
  this.sockets.clear()
  this.guests.clear()
  this.room=undefined
  const channel=this.channel
  this.channel=undefined
  channel?.destroy()
  this.id=-1
  this.race=null
  this.participants=[]
  this.invite=''
  this.deadline=0
  this.status=reason
 }
 private update(m:Snapshot){
  this.sampleTime=performance.now()
  this.participants=m.states
  this.race=m.race
  this.deadline=m.race?performance.now()+m.race.remaining*1000:0
 }
 send(msg:ClientMessage){
  if(!this.connected)return
  if(this.room)this.room.message(this.id,msg,performance.now())
  else if(this.channel)push(this.channel,JSON.stringify(msg))
 }
 withdraw(){this.send({type:'leave'})}
 open(address:string){
  if(this.server||this.channel)return
  if(!privateAddress(address,this.testLocal)||!this.testLocal&&!networkAddresses().includes(address)){
   this.status='未找到这张网卡，请检查 Wi-Fi'
   return
  }
  const psk=randomBytes(32)
  const room=this.room=new Room()
  this.status='正在创建房间'
  const server=this.server=createServer({...tls,handshakeTimeout:4800,
   pskCallback:(_socket,name)=>name===protocol?psk:null
  },s=>{
   s.on('error',()=>s.destroy())
   if(this.server!==server||!s.remoteAddress||!privateAddress(s.remoteAddress,this.testLocal)||!s.isSessionReused()){
    s.destroy()
    return
   }
   const id=room.enter()
   if(id<0){s.end('{"type":"full"}\n');return}
   this.guests.set(id,s)
   push(s,JSON.stringify({type:'welcome',id,version}))
   feed(s,1600,m=>{
    if(this.server===server&&this.guests.get(id)===s)room.message(id,m,performance.now())
   })
   s.on('close',()=>{
    if(this.guests.get(id)!==s)return
    this.guests.delete(id)
    room.disconnect(id,performance.now())
   })
  })
  server.maxConnections=16
  server.on('connection',s=>{
   this.sockets.add(s)
   s.on('close',()=>this.sockets.delete(s))
   if(!s.remoteAddress||!privateAddress(s.remoteAddress,this.testLocal))s.destroy()
  })
  server.on('error',()=>{if(this.server===server)this.dispose('开房失败，请检查网卡和专用网络权限')})
  server.listen({host:address,port:0,exclusive:true},()=>{
   if(this.server!==server){server.close();return}
   const here=server.address()
   if(!here||typeof here==='string'||here.port<16384){this.dispose('无法分配房间端口，请重试');return}
   this.id=room.enter()
   this.invite='EQ6-'+address+'-'+here.port+'-'+psk.toString('hex')
   this.status='房间已开放'
   const tick=()=>{
    if(this.server!==server)return
    const snap=room.tick(performance.now())
    this.update(snap)
    if(!this.guests.size)return
    const line=JSON.stringify(snap)
    for(const socket of this.guests.values())push(socket,line)
   }
   tick()
   this.timer=setInterval(tick,1000/15)
  })
 }

 join(raw:string){
  if(this.server||this.channel)return
  const code=decodeInvite(raw,this.testLocal)
  if(!code){this.status='未找到有效邀请码，请复制房主分享的整段内容';return}
  const psk=Buffer.from(code.secret,'hex')
  this.status='正在加入房间'
  const s=this.channel=connect({...tls,host:code.address,port:code.port,
   pskCallback:()=>({psk,identity:protocol}),
   checkServerIdentity:()=>undefined
  },()=>{
   if(this.channel!==s||!s.isSessionReused()){s.destroy();return}
   feed(s,32000,msg=>{
    if(s!==this.channel)return
    if(!this.connected){
     if(msg?.type==='full'){this.dispose('房间已满，最多八人');return}
     if(msg?.type!=='welcome'||msg.version!==version||!index(msg.id)){
      this.dispose('无法加入，请确认双方使用相同版本')
      return
     }
     this.id=msg.id
     this.invite=raw.trim()
     this.status='已加入房间'
     clearTimeout(this.timeout)
     return
    }
    const snap=readWorld(msg)
    if(!snap||!snap.states.some(q=>q.id===this.id)){this.dispose('联机数据异常，已离开房间');return}
    this.update(snap)
   })
  })
  this.timeout=setTimeout(()=>{if(this.channel===s)this.dispose('连接超时，请检查同一专用网络和房主防火墙')},6700)
  s.on('error',()=>s.destroy())
  s.on('close',()=>{
   if(this.channel===s)this.dispose(this.connected?'与房主的连接已断开':'连接失败，请核对邀请码和网络')
  })
 }
}
