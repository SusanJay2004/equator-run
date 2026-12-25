// Explicitly started by the host. No third-party connection or automatic discovery.
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {join} from 'node:path'
import {WebSocket,WebSocketServer} from 'ws'
import {version} from '../src/link'
import {Room} from './room'
import {offline,stage} from './offline.mjs'

const lan=process.argv.includes('--lan')
const port=Number(process.env.EQUATOR_PORT||4175)
const roomPath='/room/'+randomBytes(12).toString('hex')
const page=readFileSync(join(__dirname,'index.html'),'utf8')
if(process.argv.includes('--prepare')){
 console.log('赤道 2070 · 离线入口',stage(page,__dirname))
 process.exit(0)
}
const game=Buffer.from(offline(page,__dirname))
const room=new Room()
const hosts=lan?Object.values(networkInterfaces()).flatMap(a=>a||[]).filter(a=>!a.internal&&a.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)).map(a=>a.address):[]
const urls=[...hosts,'127.0.0.1'].map(ip=>'http://'+ip+':'+port)
const server=createServer((req,res)=>{
 const name=(req.url||'').split('?')[0]
 if(req.method!=='GET'||name!==roomPath){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':game.length,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
 res.end(game)
})
const hub=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 if(req.url!==roomPath+'/live'||room.size>=8||!req.headers.origin||req.headers.origin!=='http://'+req.headers.host){
  socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return
 }
 hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws,req))
})
hub.on('connection',ws=>{
 const id=room.enter()
 if(id<0){ws.close(1013);return}
 let start=Date.now(),last=start,n=0
 ws.send(JSON.stringify({type:'welcome',version,id,invite:urls[0]+roomPath}))
 ws.on('message',data=>{
  const now=Date.now()
  if(now-start>1000){start=now;n=0}
  if(++n>70){ws.close(1008);return}
  last=now
  try{room.message(id,JSON.parse(data.toString()),now)}catch{ws.close(1007)}
 })
 const check=setInterval(()=>{if(Date.now()-last>45000)ws.terminate()},12000)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{clearInterval(check);room.disconnect(id,Date.now());console.log('房间人数　'+room.size+' / 8')})
 console.log('房间人数　'+room.size+' / 8')
})
const tick=setInterval(()=>{
 if(!room.size)return
 const data=JSON.stringify(room.tick(Date.now()))
 for(const client of hub.clients)if(client.readyState===WebSocket.OPEN&&client.bufferedAmount<60000)client.send(data)
},1000/15)
server.on('error',e=>{console.error('无法启动房间。请确认端口 '+port+' 可用。',e.message);clearInterval(tick);process.exitCode=1})
server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
 console.log('\n  赤道 2070 / EQUATOR RUN   ·   '+(lan?'同一局域网':'本机试玩')+'   ·   2–8 人\n')
 console.log('  本机入口　'+urls.at(-1)+roomPath)
 for(const url of urls.slice(0,-1))console.log('  好友入口　'+url+roomPath)
 if(lan&&!hosts.length)console.log('  没有检测到私有 IPv4 地址。请确认已接入受信任的局域网。')
 console.log('\n  进入游戏后按 L，发起或加入比赛。\n  仅将好友入口分享给同一可信网络中要邀请的同学。\n  关闭此窗口或按 Ctrl+C 即可关闭房间。\n')
})
