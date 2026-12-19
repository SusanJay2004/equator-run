import {test} from 'node:test'
import assert from 'node:assert/strict'
import {booths,boothNear,kiosks,quayCrowd,quayEdge,servicePoint,showSpot,stamps,sentinel} from '../src/quay'
import {Game} from '../src/game'
import {water,World} from '../src/world'
import {neutral,Driver} from '../src/vehicles'
import {readProfile} from '../src/save'
const w=new World()

test('A five-minute promenade. Every guest stays on the quay and clear of counters, trees and the sculpture',()=>{
 let count=0
 for(let i=0;i<=1200;i++)quayCrowd(showSpot,512,i/4,p=>{
  if(p.seed>=10711+104*17&&p.seed<=10711+108*17)return // the five staff positions are behind their counters
  assert.ok(w.canStand(p,.206),JSON.stringify({i,p}))
  count++
 })
 assert.ok(count>100000)
 assert.ok(!w.canStand(sentinel))
 for(let i=0;i<kiosks.length;i++){
  assert.ok(w.canStand(servicePoint(i)))
  assert.ok(!w.canStand(kiosks[i]))
  assert.equal(boothNear(servicePoint(i)),i)
 }
})
test('The scalloped railing stops runners and keeps the motorboat in the bay',()=>{
 const p=new Driver({...showSpot,yaw:Math.PI/2})
 p.mode='foot'
 const k={...neutral(),gas:1,boost:true,view:Math.PI/2}
 for(let i=0;i<240;i++){
  p.update(w,k,.41,1/90)
  assert.ok(!p.drowned&&!water(p.x,p.z))
 }
 assert.ok(Math.abs(quayEdge(p.z)-p.x-.565)<.01,JSON.stringify(p.pose()))
 p.mode='boat'
 p.move({x:-94,z:47,y:.14,yaw:-Math.PI/2})
 for(let i=0;i<630;i++){
  p.update(w,k,.41,1/90)
  assert.ok(water(p.x,p.z))
 }
 assert.ok(p.x< -120)
})
test('Five drink stamps across a save and reload. Only distinct purchases pay the completion bonus',()=>{
 let g=new Game(w)
 g.setStory(false)
 function buy(i:number){
  g.p.mode='foot';g.p.move({...showSpot,...servicePoint(i)})
  assert.ok(g.interact.includes(booths[i].item))
  g.use()
 }
 g.profile.money=1;buy(0);assert.equal(g.profile.money,1);assert.equal(g.profile.quay,0)
 g.profile.money=100
 for(const i of [4,2,4,0])buy(i)
 assert.equal(g.profile.money,83)
 assert.equal(stamps(g.profile.quay),3)
 assert.equal(g.nourished,180)
 g=new Game(w,readProfile(JSON.stringify(g.profile)))
 buy(1);buy(3)
 assert.equal(g.profile.money,678)
 assert.equal(g.profile.quay,31)
 buy(3)
 assert.equal(g.profile.money,675)
})
