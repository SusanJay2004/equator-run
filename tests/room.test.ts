import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Room} from '../server/room'
import {tracks} from '../server/tracks'
import {blend,validState,packet} from '../src/link'

test('The title screen can remain in the lobby without rendering a car at the first junction',()=>{
 const room=new Room(),id=room.enter()
 const m=room.tick(0).states[0]
 assert.equal(m.lobby,true)
 room.message(id,{type:'pose',state:packet(m)},110)
 assert.ok(!room.tick(111).states[0].lobby)
 room.message(id,{type:'idle'},220)
 assert.equal(room.tick(221).states[0].lobby,true)
})
test('Rooms hold 8 drivers and clean up leavers',()=>{
 const room=new Room()
 for(let i=0;i<8;i++)assert.equal(room.enter(),i)
 assert.equal(room.enter(),-1)
 room.message(0,{type:'host',track:0},100);room.message(1,{type:'join'},120)
 room.disconnect(0,200);assert.equal(room.race?.owner,1);assert.equal(room.enter(),0)
 room.tick(76000);assert.equal(room.race,null)
})
test('The host starts a shared clock, the server validates ordered gates and ranks finishers',()=>{
 const r=new Room(),a=r.enter(),b=r.enter()
 r.message(a,{type:'host',track:0},0);r.message(a,{type:'start'},2)
 assert.equal(r.race?.phase,'forming')
 r.message(b,{type:'join'},8);r.message(b,{type:'start'},11)
 assert.equal(r.race?.phase,'forming')
 r.message(a,{type:'start'},12);assert.equal(r.race?.phase,'countdown')
 r.tick(5600);assert.equal(r.race?.phase,'live')
 const c=tracks[0]
 let time=5600
 const move=(id:number,i:number)=>{const p=c.points[i];r.message(id,{type:'pose',state:{...p,yaw:0,speed:10,mode:'car',model:0,color:0}},time+=800)}
 move(a,2)
 assert.equal(r.race?.players[0].gate,0)
 for(let i=0;i<c.points.length;i++){move(b,i);move(a,i)}
 const rank=r.tick(time).race!
 assert.equal(rank.phase,'ended');assert.ok(rank.players[0].time>rank.players[1].time&&rank.players[1].time>0)
 r.tick(time+46000);assert.equal(r.race,null)
})
test('Packets with non-numeric positions and impossible modes are ignored',()=>{
 const r=new Room();r.enter()
 const m=r.tick(1).states[0]
 assert.equal(validState({...m,x:Infinity}),false)
 assert.equal(validState({...m,mode:'submarine'}),false)
 assert.equal(validState({...m,mode:'plane',speed:135.6}),true)
 assert.equal(validState({...m,mode:'plane',speed:150}),false)
 assert.equal(validState({...m,model:21}),false)
 r.message(0,{type:'pose',state:{...m,x:100000}},5)
 assert.equal(r.tick(6).states[0].x,m.x)
 assert.ok(Math.abs(blend({...m,yaw:3.13},{...m,yaw:-3.13},.5).yaw)>3)
})
test('Custom paint, driver outfit and four dents survive a validated room round trip',()=>{
 const r=new Room(),id=r.enter()
 const p=r.tick(0).states[0]
 const state=packet({...p,model:4,finish:2047,dents:[.22,0,1,.597]},6)
 assert.ok(validState(state))
 r.message(id,{type:'pose',state},1)
 const q=r.tick(6).states[0]
 assert.equal(q.model,4);assert.equal(q.finish,2047);assert.equal(q.kit,6)
 assert.ok(Math.abs(q.dents![3]-.597)<.01)
 for(const bad of [{finish:2048},{finish:-2},{finish:1.6},{dents:[0,0,0]},{dents:[1,1,1,2]},{dents:[NaN,1,0,0]}]){
  assert.ok(!validState({...state,...bad}))
 }
 r.message(id,{type:'pose',state:p},78)
 const cleared=r.tick(79).states[0]
 assert.equal(cleared.finish,undefined);assert.equal(cleared.dents,undefined)
})
test('Foot traffic carries only equipped clothing, bounded limb motion and a time-limited greeting',()=>{
 const r=new Room(),id=r.enter()
 const p=r.tick(0).states[0]
 const state=packet({...p,mode:'foot',duck:.37,swim:.2,step:753.98,air:true},6)
 assert.ok(validState(state))
 assert.ok(Math.abs(state.step!)<Math.PI)
 r.message(id,{type:'pose',state},1)
 r.message(id,{type:'wave'},2)
 const q=r.tick(6).states[0]
 assert.equal(q.kit,6);assert.equal(q.duck,.37);assert.equal(q.air,true)
 assert.ok(q.emote>2)
 assert.ok(!('money' in q)&&!('closet' in q))
 for(const extra of [{kit:-1},{kit:8},{kit:.5},{step:400},{step:NaN},{air:10},{duck:1.3},{swim:'1'}]){
  assert.equal(validState({...q,...extra}),false)
 }
 const a={...q,step:3.12},b={...q,step:-3.12}
 assert.ok(Math.abs(blend(a,b,.5).step!)>3)
 r.message(id,{type:'pose',state:p},8)
 assert.equal(r.tick(9).states[0].kit,undefined)
 for(let i=1;i<45;i++)r.tick(10+i*66)
 assert.equal(r.tick(3010).states[0].emote,0)
})
test('Ballroom steps are forwarded for avatars, validated and dropped on leaving the floor',()=>{
 const r=new Room(),id=r.enter(),p=r.tick(0).states[0]
 for(const dance of [3,1,2,0]){
  const state=packet({...p,mode:'foot'},4,dance)
  assert.ok(validState(state))
  r.message(id,{type:'pose',state},10)
  assert.equal(r.tick(15).states[0].dance,dance||undefined)
 }
 for(const dance of [-1,4,'3',1.3,NaN,{},null])assert.equal(validState({...p,dance}),false)
 assert.ok(!('dance' in packet({...p,mode:'boat'},2,2)))
})
