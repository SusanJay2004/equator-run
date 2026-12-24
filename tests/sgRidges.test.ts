import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Cut,B} from '../src/sg/cut'
import {castStyles} from '../src/sg/costume'
import {grasp} from '../src/sg/grasp'
import type {Performer} from '../src/sg/performer'
import {district as d,Gelam,roofZone} from '../src/sg/gelamCourse'
import {slopes,fromLane,alongLane,tiles} from '../src/sg/gelamTiles'
import {Motor,neutral} from '../src/motion'
import {actionRange} from '../src/ridgeRunner'
import {dist,lerp,heading} from '../src/math'

test('The 12 ridgelines follow Kampong Gelam. Back passages and streets stay open below',t=>{
 const {surface,stairs,cables,roofPath,roofCards}=d
 assert.equal(slopes.length,12)
 for(const q of d.rooftopRoutes.flatMap(q=>[q.from,...q.gates])){
  assert.ok(q.y>8.9)
  assert.equal(q.y,surface(q.x,q.z))
  const {x,z}=fromLane(q.x,q.z)
  assert.ok(dist(q,alongLane(x,z))<1e-8)
 }
 for(const {a,b} of cables)for(let j=0;j<=20;j++){
  const p=d.wire(a,b,j/20)
  assert.ok(p.y-surface(p.x,p.z)>2.533)
 }
 assert.ok(tiles(87.2,-24)<0&&tiles(55,3)<0&&tiles(0,-45)<0&&tiles(36.75,-66)<0)
 const ends=[...stairs.map(q=>q.landing),...roofCards]
 const starts=[...ends,...cables.flatMap(q=>[q.a,q.b]),...slopes.map(r=>({x:r.x,z:(r.walls[0][0]+r.walls.at(-1)![0])/2}))]
 let count=0
 for(const start of starts)for(const target of ends){
  let p=start
  for(const q of roofPath(start,target)){
   if(q.way==='屋脊'||q.way==='栈桥'){
    const n=Math.max(2,Math.round(dist(q,p)*15))
    let y=surface(p.x,p.z)
    for(let j=1;j<=n;j++){
     const x=lerp(p.x,q.x,j/n),z=lerp(p.z,q.z,j/n),height=surface(x,z)
     if(height<0||height-y>.785)assert.fail(JSON.stringify({start,target,area:roofZone(p),p,q,x,z,height,y}))
     y=height
    }
   }
   p=q;count++
  }
  assert.ok(dist(p,target)<.03)
 }
 t.diagnostic(count+' legs')
})

test('Three rooftop routes with delayed reactions and independent simulation and input rates',()=>{
 for(const track of [1,2,3]){
 for(const hz of [60,90,120])for(const boost of [true,false])for(const hz2 of [20,30,60,120])for(const lag of [.065,.155,.233]){
  const p=new Motor(d.roofSpawn(track)),r=new Gelam(track,[]),k=neutral()
  p.mode='foot';k.gas=1;k.boost=boost
  let due=-1,key='',prior={x:0,z:0}
  for(let i=0;i<hz*46&&!r.done;i++){
   k.view=r.facing(p)
   if(i%Math.max(1,Math.round(hz/hz2))===0&&!r.line&&!r.mantle&&!p.air&&!r.slide&&due<0){
    const h=r.alert(p,k.view)
    if(h&&actionRange[h.kind]&&h.d<=actionRange[h.kind]&&dist(prior,h.at)>1){
     key=h.kind;prior=h.at;due=i+Math.round(lag*hz)
    }
   }
   if(i===due){
    if(key==='wire')r.request()
    else if(key==='bar')r.crouch()
    else k.jump=true
    due=-1
   }
   const event=r.update(p,k,1/hz,true)
   k.jump=false

   assert.ok(event!=='fall'&&event!=='bump')
  }
  assert.equal(r.gate,r.path.gates.length)
  assert.ok(r.done&&r.rolled&&r.jumped&&r.grabbed)
  assert.equal(r.award,boost?'金':'银')
 }
 }
})

function testRig(id:number){
 const cut=new Cut(id),scale=castStyles[id].height,group=new T.Group(),flex:T.Bone[]=[]
 group.scale.setScalar(scale)
 for(const {parent,point} of cut.rig){
  const b=new T.Bone()
  b.position.set(...point)
  if(parent>=0)b.position.sub(new T.Vector3(...cut.rig[parent].point))
  ;(flex[parent]||group).add(b)
  flex.push(b)
 }
 return {group,flex,cut,scale} as Performer
}
test('Both hands reach the trolley on four different skeletons throughout the swing',()=>{
for(let id=0;id<4;id++){
 const a=testRig(id),p=a.flex[0]
 a.group.position.set(866,12.54,-1776)
 let error=0
 for(let j=0;j<192;j++)for(const s of [-1,1]){
  p.position.set(0,a.cut.pelvis-.068,.023)
  p.rotation.set(.216,0,.068*Math.sin(j*.411))
  a.group.rotation.y=j*.677
  grasp(a,s,s*.177,1.802,-.134,1,s*.66,-.15,-.997)
  const hand=a.flex[s>0?B.fingerR:B.fingerL].getWorldPosition(new T.Vector3())
  a.group.worldToLocal(hand).multiplyScalar(a.scale)
  error=Math.max(error,hand.distanceTo(new T.Vector3(s*.177,1.802,-.134)))
 }
 assert.ok(error<1e-5)
}
})

test('Use physical inputs from each street, collect all eight along the marked route and descend again',()=>{
for(const j of [0,1,2]){
 const r=new Gelam(0,[],j,true),p=new Motor(d.stairs[j]),k=neutral()
 let event
 for(let i=0;i<19840&&!r.done;i++){
  const q=r.route[0],v=r.route[1],s=q&&dist(p,q)
  k.gas=0;k.boost=true;k.jump=false;k.lift=0
  if(q&&!r.fromGround&&!r.line){
   k.gas=Math.min(1,s/1.867)
   k.view=heading(p,q)
   if(s<1.85&&(v?.way==='滑索'||r.cards.length===8&&r.nearLadder(p)>=0))r.request()
   const h=r.alert(p,k.view)
   if(h&&!p.air&&r.clock-r.jumpTime>.684){
    if(h.kind==='bar'&&h.d<2.914)k.lift=-1
    if(h.kind==='fan'&&h.d<3.113||h.kind==='gap'&&h.d<2.649)k.jump=true
   }
  }
  event=r.update(p,k,1/60)
  assert.ok(event!=='fall'&&event!=='bump')
 }
 assert.ok(r.done&&event==='street'&&r.cards.length===8&&new Set(r.cards).size===8)
}
})
