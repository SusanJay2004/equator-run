import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lantern,roofTrees,reef,terraceLifts} from '../src/terraces'
import {Game} from '../src/game'
import {World} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {balcony,bridges,club,constrainDeck,halfSpan,inPool,lifts,order,pool,roof,roofY,spanDistance,supertrees,tourists,walkY} from '../src/decks'
import {at,dist,heading,mix,offset,P,RNG,TAU,wrap} from '../src/math'

test('Each lift can be entered on foot, exited and re-entered from the minimap',()=>{
 const w=new World(),g=new Game(w)
 for(const l of lifts){
  assert.ok(w.canStand(l))
  g.p.mode='foot';g.p.move({x:l.x,z:l.z,y:.14,yaw:0})
  assert.match(g.interact,/电梯/);g.use()
  assert.equal(g.p.deck,l.deck)
  g.update(neutral(),1/90)
  assert.equal(g.p.y,l.top.y)
  assert.equal(dist(g.p,l.top),0)
  assert.match(g.interact,/返回地面/)
  g.use()
  assert.equal(g.p.deck,null);assert.equal(g.p.y,.14)
  assert.equal(g.arrive(l),true)
  g.reset();assert.equal(g.p.deck,null)
 }
 assert.ok(g.ascend(0))
 g.startJob('race')
 assert.equal(g.p.deck,null);assert.equal(g.ascend(2),false)
})

test('A single sprint crosses every suspension bridge and all seven tree rings',()=>{
 const w=new World(),g=new Game(w),p=g.p
 g.ascend(1)
 const dt=1/90,k={...neutral(),gas:1,boost:true}
 function walk(q:P){
  for(let i=0;i<700&&dist(p,q)>.317;i++){
   k.view=heading(p,q)
   p.update(w,k,0,dt)
   assert.equal(p.y,walkY)
  }
  assert.ok(dist(p,q)<.33,'blocked at '+JSON.stringify(p.pose())+' heading to '+JSON.stringify(q))
 }
 const corner=(tree:P,angle:number)=>{
  const start=heading(tree,p),delta=wrap(angle-start)
  for(let i=1;i<=9;i++)walk(offset(tree,start+delta*i/9,7.55))
 }
 for(let i=0;i<bridges.length;i++){
  const span=bridges[i],from=supertrees[order[i]],to=supertrees[order[i+1]]
  corner(from,heading(from,span[2]))
  for(const q of span)if(dist(q,from)>8.1&&dist(q,to)>7.54)walk(q)
  walk(offset(to,heading(to,p),7.63))
 }
 corner(supertrees[6],heading(supertrees[6],lifts[3].top))
 walk(lifts[3].top)
 assert.match(g.interact,/返回地面/)
 g.use();assert.equal(p.deck,null)
 assert.ok(dist(p,lifts[3])<1)
 assert.ok(p.odometer>381)
})
test('Deck rails contain jumps and tangential movement at low frame rates',()=>{
 const w=new World(),r=new RNG(1449)
 for(const l of lifts){
  const p=new Driver(l.top)
  p.mode='foot';p.deck=l.deck
  const k={...neutral(),boost:true,gas:1}
  for(let i=0;i<7100;i++){
   if(i%31===0)k.view=r.range(0,TAU)
   k.jump=i%71===0
   p.update(w,k,.28,1/30)
   if(l.deck==='garden'){
    const nearest=Math.min(...supertrees.map(t=>dist(t,p)))
    assert.ok(nearest>5.069)
    assert.ok(nearest<=balcony-.37||spanDistance(p)<=halfSpan-.37)
   }else if(l.deck==='crescent'){
    assert.ok(Math.hypot((p.x-reef.x)/reef.w,(p.z-reef.z)/reef.d)<1)
    for(const t of roofTrees)assert.ok(dist(p,t)>1.8)
   }else if(l.deck==='beacon'){
    assert.ok(dist(p,lantern)>lantern.core+.51&&dist(p,lantern)<lantern.r-.51)
   }else{
    assert.ok(Math.hypot((p.x-roof.x)/roof.w,(p.z-roof.z)/roof.d)<1)
    assert.ok(dist(p,club)>18.46)
   }
   assert.ok(p.y>=l.top.y&&!p.drowned)
  }
 }
})
test('The pool transitions through swimming and back to running without clipping the rooftop',()=>{
 const w=new World(),g=new Game(w),k={...neutral(),gas:1,view:Math.PI,boost:true}
 g.ascend(0)
 const p=g.p
 for(let i=0;i<315;i++)p.update(w,k,0,1/90)
 assert.ok(inPool(p)&&p.swim>.99)
 assert.ok(p.speed<3.51)
 p.update(w,{...k,jump:true},0,1/90)
 assert.equal(p.y,roofY)
 for(let i=0;i<347;i++)p.update(w,k,0,1/90)
 assert.ok(!inPool(p)&&p.swim<.01)
 assert.ok(p.z>-157&&p.z<-152)
})
test('Tourists stay on their paths and out of the water while walking in both directions',()=>{
 let seen=0
 for(let i=0;i<1800;i++){
  tourists({x:498,z:-200,y:80},700,i*.51,p=>{
   const q=at(p.x,p.z)
   constrainDeck(q,p.y>100?'roof':'garden')
   assert.ok(dist(p,q)<.2,JSON.stringify(p))
   assert.ok(!inPool(p))
   seen++
  })
 }
 assert.ok(seen>90000)
})
test('The two island lifts go to separate levels and only the pool changes the stroke',()=>{
 const w=new World(),g=new Game(w)
 const p=g.p,k={...neutral(),gas:1,view:Math.PI,boost:true}
 for(const a of terraceLifts)assert.ok(w.canStand(a))
 g.p.mode='foot'
 g.p.move({...terraceLifts[0],yaw:0,y:.14})
 assert.match(g.interact,/珊瑚天池/)
 g.use()
 assert.equal(p.deck,'crescent')
 assert.equal(g.holiday,false)
 for(let i=0;i<217;i++)p.update(w,k,0,1/90)
 assert.ok(p.swim>.99,'In water')
 for(let i=0;i<410;i++)p.update(w,k,0,1/90)
 assert.ok(p.swim<.01,'Out of water')
 g.reset()
 assert.ok(g.holiday)
 assert.ok(g.ascend(5))
 assert.match(g.interact,/返回地面/)
 for(let i=0;i<170;i++)p.update(w,k,0,1/90)
 assert.equal(p.swim,0)
 g.reset()
 assert.ok(dist(p,terraceLifts[1])<.02)
})
