import {test} from 'node:test'
import assert from 'node:assert/strict'
import {abs,dist,offset} from '../src/math'
import {water,World} from '../src/world'
import {reed,basin,bridges,bridgeY,pierZ,pierHalf,riverLevel} from '../src/riverPlan'
import {voyageLength,voyageDuration,boatPose,boatAt,cruiseSpeed,ferries} from '../src/boatPath'
import {riversideLife} from '../src/riverLife'

test('Both river launches fit under the bridges at maximum roll, pitch and freeboard',()=>{
 let passed=0
 for(const passing of [false,true]){
  let nearest=10,arch=10,dock=10
  for(let s=0;s<voyageLength;s+=.067){
   const p=boatPose(s,s*.38,2.75,passing)
   for(const side of [-1,1]){
    for(const [z,w] of [[6.734,.26],[5.78,1.269],[4.89,1.67],[3.81,2.16],[2.213,2.192],[0,1.93],[-2.18,2.196],[-4.28,2.046],[-5.82,1.52],[-6.231,1.358]]){
     const q=offset(p,p.yaw,z,w*side)
     nearest=Math.min(nearest,basin.east-q.x,q.x-basin.west,q.z-basin.north,basin.south-q.z)
     if(abs(q.z-pierZ)<pierHalf+.074)dock=Math.min(dock,q.x+102.315)
     if(passing&&q.x< -88&&abs(q.z-pierZ)<6.751)assert.ok(q.x+99.625-2.196>1.3)
    }
   }
   for(const side of [-1,0,1])for(let z=-4.43;z<4.24;z+=.22){
    const q=offset(p,p.yaw,z,1.864*side)
    for(const [i,b] of bridges.entries())if(abs(q.z-b.z)<=b.wide+.332){
     const high=riverLevel+.096+3.041-.147*abs(side)+.032+abs(z)*.015
     arch=Math.min(arch,bridgeY(i,q.x)-.601-high);passed++
    }
   }
  }
  assert.ok(nearest>2.69,'side walls '+nearest)
  assert.ok(arch>.098,'minimum headroom '+arch)
  assert.ok(dock>.171,'landing side '+dock)
 }
 assert.ok(passed>60000)
})
test('Distance integration accelerates, cruises, decelerates and meets the landing without a discontinuity',()=>{
 const start=boatAt(0,0),end=boatAt(voyageDuration,0)
 assert.equal(start.pace,0);assert.equal(end.pace,0)
 assert.ok(dist(start,end)<.00001)
 assert.ok(dist(start,ferries(0)[0])<.00001)
 let prev=start
 for(let t=1/90;t<voyageDuration;t+=1/90){
  const p=boatAt(t,t)
  assert.ok(p.pace>0&&p.pace<=cruiseSpeed)
  assert.ok(dist(prev,p)<=cruiseSpeed/90+.00002)
  assert.ok(Math.cos(p.yaw-prev.yaw)>.998)
  prev=p
 }
})
test('Quay diners, bridge crowds and commuters stay outside walls and water at all hours',()=>{
 const w=new World()
 let samples=0,riders=0
 for(const hour of [2.97,10.4,21.2])for(let t=0;t<130;t+=.45)riversideLife(reed,177,t,hour,.5*(hour<11?1:0),p=>{
  const h=w.ground(p)
  if(p.y< -0.66&&p.sit){riders++;return}
  if(p.sit)return
  assert.ok(abs(h-p.y)<.028,'feet above ground '+JSON.stringify(p))
  assert.ok(!water(p.x,p.z))
  assert.ok(!w.inside(p,.199,p.y),'walker in fixture '+JSON.stringify(p))
  samples++
 })
 assert.ok(samples>100000&&riders>1500)
})
