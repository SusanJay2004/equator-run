// node tools/sg/roomCapacity.mjs
// Set ER_GAME_DIR to run against an unpacked release.
// Run the actual distribution on loopback. Never persist its one-use invite.
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import WebSocket from 'ws'
const game=process.env.ER_GAME_DIR||'.'
const proc=spawn(process.execPath,[resolve(game,'room.cjs')],{
 env:{...process.env,EQUATOR_PORT:process.env.EQUATOR_PORT||'44547'},windowsHide:true,stdio:['ignore','pipe','inherit']
})
let incoming='',invite='',crash=false
const sockets=[],clients=[],errors=[]
const samples=60
proc.stdout.on('data',chunk=>{
 incoming=(incoming+chunk).slice(-2048)
 invite||=incoming.match(/http:\/\/127\.0\.0\.1:\d+\/room\/[a-f0-9]{24}/)?.[0]
})
proc.once('exit',()=>{crash=true})
async function until(test,detail) {
 const start=Date.now()
 while(!test()){
  if(Date.now()-start>15000)throw Error('Timeout: '+detail)
  if(crash)throw Error('Host quit')
  if(errors.length)throw errors[0]
  await delay(18)
 }
}
async function connect(id) {
 const socket=new WebSocket(invite.replace(/^http/,'ws')+'/live',{origin:new URL(invite).origin})
 sockets.push(socket)
 const peer={world:null,frames:0,welcome:null,send:(type,data={})=>socket.send(JSON.stringify({type,...data})),socket}
 clients[id]=peer
 socket.on('error',e=>errors.push(e))
 socket.on('message',s=>{
  const msg=JSON.parse(s.toString())
  if(msg.type==='welcome')peer.welcome=msg
  if(msg.type==='world'){peer.world=msg;peer.frames++}
 })
 await until(()=>peer.welcome,'welcome '+id)
 assert.equal(peer.welcome.id,id);assert.ok(peer.welcome.invite===invite)
}
const all=(test,name)=>until(()=>clients.every(c=>c.world&&test(c.world)),name)
const pose=(i,frame)=>{
 const mode=i<4?'car':'foot'
 const state={mode,model:i<4?9:0,x:770+i*4,z:36+frame*.18,y:1.25,yaw:.23,speed:i<4?20:4,color:i,actor:i%4}
 if(mode==='car')Object.assign(state,{bank:-.16,roll:.49,steer:.35,wheelie:.14,pitch:.11})
 else Object.assign(state,{step:.4,kit:i%3,air:false,duck:.34})
 clients[i].send('pose',{state})
}
try{
 await until(()=>invite,'host')
 for(let i=0;i<8;i++)await connect(i)
 await all(w=>w.states.length===8&&w.states.every(x=>x.lobby),'full lobby')
 const start=Date.now()
 for(let t=0;t<samples;t++){
  for(let i=0;i<8;i++)pose(i,t)
  await delay(45)
 }
 clients[7].send('wave')
 await all(w=>w.states.every(s=>s.z===36+(samples-1)*.18)&&w.states.find(s=>s.id===7).emote>0,'synchronized motion')
 for(const c of clients){
  assert.equal(c.world.states.length,8)
  for(const s of c.world.states){
   assert.equal(s.actor||0,s.id%4)
   assert.equal(s.x,770+s.id*4)
   if(s.id<4){assert.equal(s.model,9);assert.equal(s.bank,-.16);assert.equal(s.pitch,.11);assert.equal(s.roll,.49);assert.equal(s.wheelie,.14);assert.equal(s.steer,.35)}
   else{assert.equal(s.step,.4);assert.equal(s.duck,.34);assert.equal(s.kit,s.id%3)}
  }
 }
 const snapshots=clients.map(c=>c.frames)
 console.log('full party',clients.length,'players,',samples*clients.length,'poses, frames/client',snapshots.join(','),Date.now()-start,'ms')
 clients[0].send('host',{track:0})
 await all(w=>w.race?.owner===0,'host formed')
 for(let i=1;i<8;i++){
  clients[i].send('join')
  await all(w=>w.race.players.length===i+1,'member '+i)
 }
 clients[0].socket.close()
 await until(()=>clients.slice(1).every(c=>c.world.race?.owner===1&&c.world.race.players.length===7&&c.world.states.length===7),'next owner')
 await connect(0)
 await all(w=>w.states.length===8&&w.states.find(s=>s.id===0)?.lobby,'reopened slot')
 pose(0,samples-1);clients[0].send('join')
 await all(w=>w.race.players.length===8&&w.race.owner===1&&!w.states.find(s=>s.id===0)?.lobby,'new member')
 clients[1].send('start')
 for(const phase of ['countdown','live']){
  await all(w=>w.race.phase===phase&&w.race.owner===1&&w.race.players.length===8,phase)
  console.log('after handoff',phase,'frames/client',clients.map(c=>c.frames).join(','))
 }
 assert.deepEqual(errors,[])
 console.log('PARTY '+JSON.stringify({peers:clients.length,poses:samples*clients.length,snapshots,successor:clients[1].world.race.owner,phase:clients[1].world.race.phase}))
 console.log('PASS 8 peers on loopback, bikes, walkers, wave, host exit, slot reuse, race start')
}finally{
 for(const s of sockets)s.terminate()
 proc.kill()
}
