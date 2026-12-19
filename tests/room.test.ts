import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Room} from '../server/room'
import {courses} from '../src/content'
import {World} from '../src/world'
import {blend,validState,packet} from '../src/link'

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
 const c=courses(r.w)[0]
 let time=5600
 const move=(id:number,i:number)=>{const p=c.points[i];r.message(id,{type:'pose',state:{...p,y:r.w.ground(p),yaw:0,speed:10,mode:'car',model:0,color:0}},time+=800)}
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
 assert.equal(validState({...m,mode:'plane'}),false)
 assert.equal(validState({...m,model:21}),false)
 r.message(0,{type:'pose',state:{...m,x:100000}},5)
 assert.equal(r.tick(6).states[0].x,m.x)
 assert.ok(Math.abs(blend({...m,yaw:3.13},{...m,yaw:-3.13},.5).yaw)>3)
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
