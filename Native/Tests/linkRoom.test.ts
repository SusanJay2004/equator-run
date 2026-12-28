import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {NetworkRoom,decodeInvite,networkAddresses,readWorld} from '../Sim/linkRoom'
import {packet,type Member} from '../../src/link'
import {tracks} from '../../server/tracks'

const lead:Member={...tracks[0].start,mode:'car',id:0,emote:0,model:9,color:4,actor:3,kit:7,speed:33}
const secret='a1'.repeat(32)
const good='EQ6-192.168.1.7-49717-'+secret

test('a local invitation names one private IPv4 endpoint, never a URL, file, public host or arbitrary command',()=>{
 assert.deepEqual(decodeInvite(' '+good+'\r\n'),{address:'192.168.1.7',port:49717,secret})
 for(const code of ['EQ5','http://','',good+' trailing',good.replace('49717','9'),good.replace('49717','66000'),good.replace(secret,'abc'),
   ...['127.0.0.1','0.0.0.0','::1','localhost','10.1.4.999','169.254.1.1','172.32.0.9','192.168.1.6:81','198.51.100.8'].map(ip=>good.replace('192.168.1.7',ip))])
  assert.equal(decodeInvite(code),null)
 const net=(key:string,family='IPv4',internal=false)=>({family,address:key,internal})
 assert.deepEqual(networkAddresses({
  dev:[net('169.254.0.12'),net('10.1.2.8'),net('0.0.0.0'),net('10.1.2.8')],
  'Wi-Fi':[net('192.168.1.6'),net('::1','IPv6',true)],'virtual':[net('172.22.3.4')]
 }),['192.168.1.6','10.1.2.8','172.22.3.4'])
})

test('only checked poses and finite known race records reach the renderer',()=>{
 const m={type:'world',states:[lead],race:null}
 assert.ok(readWorld(m))
 assert.equal(readWorld({...m,states:[{...lead,y:5000}]}),null)
 assert.equal(readWorld({...m,states:[{...lead,emote:Infinity}]}),null)
 assert.equal(readWorld({...m,states:[lead,lead]}),null)
 const r={id:2,phase:'live',track:0,remaining:-6,owner:0,players:[{id:0,out:false,time:0,gate:3}]}
 assert.ok(readWorld({...m,race:r}))
 for(const bad of [{remaining:NaN},{phase:'idle'},{track:-1},{players:[...r.players,...r.players]},{players:[{id:0,out:false,time:0,gate:23}]}])
  assert.equal(readWorld({...m,race:{...r,...bad}}),null)
})
async function until(pred:()=>boolean,what:string,timeout=4300){
 const start=performance.now()
 while(!pred()){
  if(performance.now()-start>timeout)throw Error(what)
  await sleep(20)
 }
}
test('loopback uses the production transport and all eight independent players can see a wave and complete the same timed event',async()=>{
 const rooms=Array.from({length:10},()=>new NetworkRoom(true))
 const [home,buddy]=rooms
 try{
  home.open('127.0.0.1')
  await until(()=>home.connected,'create')
  const code=home.invite
  assert.ok(code)
  rooms[9].join(code.slice(0,-1)+(code.endsWith('f')?'e':'f'))
  await until(()=>!rooms[9].pending,'wrong invitation')
  assert.equal(rooms[9].connected,false)
  const active=rooms.slice(0,8)
  for(const s of active.slice(1))s.join(code)
  await until(()=>active.every(q=>q.participants.length===8),'roster '+home.status)
  assert.equal(new Set(active.map(q=>q.id)).size,8)
  rooms[8].join(code)
  await until(()=>!rooms[8].pending,'full')
  assert.equal(rooms[8].connected,false)
  for(const s of active)s.send({type:'pose',state:packet({...lead,actor:s.id%4,kit:s.id})})
  buddy.send({type:'wave'})
  await until(()=>active.every(s=>s.participants.some(q=>q.id===buddy.id&&q.emote>0)),'emote')
  assert.ok(home.participants.every(s=>s.actor===s.id%4||s.id%4===0&&!s.actor))
  home.send({type:'host',track:0})
  await until(()=>active.every(s=>s.race?.phase==='forming'),'registration')
  for(const s of active.slice(1))s.send({type:'join'})
  await until(()=>home.race?.players.length===8,'join')
  home.send({type:'start'})
  await until(()=>active.every(s=>s.race?.phase==='countdown'),'countdown')
  assert.ok(Math.abs(home.deadline-buddy.deadline)<220)
  await until(()=>active.every(s=>s.race?.phase==='live'),'green',7100)
  for(const q of tracks[0].points)for(const s of active)s.send({type:'pose',state:packet({...lead,...q})})
  await until(()=>active.every(s=>s.race?.phase==='ended'),'finish')
  assert.ok(buddy.race!.players.every(q=>q.time>0))
  home.dispose()
  await until(()=>active.every(q=>!q.connected&&!q.invite&&!q.participants.length&&!q.race),'disband')
 }finally{for(const s of rooms)s.dispose()}
})
