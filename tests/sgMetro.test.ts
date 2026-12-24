import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist,dist2,offset,wrap} from '../src/math'
import {arrival,coachDoor,coachGap,halfGauge,headway,incoming,RailTrip,trainAt} from '../src/rail'
import {alignments,pierClear,stops,serviceList,trainDoors,nightCentre} from '../src/sg/expressLine'
import {axleFrame,cabinLens} from '../src/sg/expressFleet'
import {loadCity} from '../tools/sg/read'
import {inShape} from '../src/sg/atlas'

test('A continuous guideway on the Singapore atlas. Buildings, grades and the level separation at crossings',()=>{
 const a=loadCity()
 const slices=new Map<number,ReturnType<typeof alignments[0]['at']>[]>()
 let nearest=Infinity,crossings=0
 for(const [j,path] of alignments.entries()){
  assert.ok(path.length>(j?15000:22000))
  let prev=path.at(0)
  for(let d=1;d<path.length;d++){
   const p=path.at(d)
   assert.ok(Math.abs(dist(prev,p)-1)<.001)
   assert.ok(Math.abs(prev.y-p.y)<.05)
   assert.ok(Math.abs(wrap(p.angle-prev.angle))<.016)
   prev=p
   const tile=Math.floor(p.x/24)+65536*Math.floor(p.z/24)
   if(!j){
    if(!slices.has(tile))slices.set(tile,[])
    slices.get(tile)!.push(p)
   }else for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++)for(const c of slices.get(tile+65536*m+n)||[]){
    if(dist2(c,p)<10**2){
     nearest=Math.min(nearest,Math.abs(c.y-p.y))
     crossings++
    }
   }
   const station=path.stops.some(s=>Math.abs(s-d)<38)
   const radius=station?12:6
   for(let k=-radius;k<=radius;k++){
    const {x,y,z}=path.at(d,k)
    if(y-a.height.y(x,z)<14)assert.fail('terrain '+j+' '+d)
    for(const b of a.cell(x,z).towers){
     if(b.arcade===1||b.h+a.height.y(b.x,b.z)<y-4)continue
     if(inShape(x,z,b))assert.fail('tower '+b.id+' on alignment '+j+' at '+d+', '+k)
    }
   }
  }
 }
 assert.ok(crossings>0&&nearest>9)
 assert.ok(!pierClear(alignments[1],{x:4440,y:51,z:-1037}))
 for(let d=0;d<alignments[0].length;d+=13){
  const p=alignments[0].at(d,5.7)
  assert.ok(!pierClear(alignments[1],{...p,y:p.y+17}))
  assert.ok(pierClear(alignments[1],{...p,y:p.y-17}))
 }
 for(const [i,p] of trainDoors.entries()){
  assert.ok(!a.water(p.foot.x,p.foot.z))
  assert.ok(dist(p.spot,stops[i])<55)
  const road=a.distanceToStreet(p.foot.x,p.foot.z)
  if(road.road)assert.ok(road.d>road.road.width*.5+2.1)
 }
})

test('All nine doorways match station gates. Opposing trains use opposite rails. Four views stay finite',()=>{
 for(const route of serviceList)for(const id of route.order){
  const s=stops[id],leg=route.order.indexOf(id)
  const time=arrival(route,1,id)+1.23
  const q=trainAt(route,1,time)
  assert.equal(q.stop,id);assert.ok(coachDoor(q,id))
  assert.equal(q.speed,0);assert.equal(q.x,s.s)
  assert.equal(q.z,-route.dir*halfGauge)
  assert.equal(q.next,route.order[leg+1]??-1)
  for(const unit of [-1,0,1]){
   const f=axleFrame(q,unit)
   const ideal=offset(s,s.angle+Math.PI/2,unit*route.dir*coachGap,q.z)
   assert.ok(dist(f,ideal)<.004,'doors '+s.name+' '+dist(f,ideal))
   assert.equal(f.y,s.y)
   assert.ok(Math.abs(f.pitch)<1e-6)
  }
  const r=new RailTrip(id,route.dir,time,serviceList)
  r.waiting=true
  assert.equal(r.update(time),'board')
  for(r.view=0;r.view<4;r.view++)for(const aspect of [.5,1.79]){
   const f=cabinLens(r,time,aspect)
   assert.ok(Object.values(f).every(Number.isFinite))
   assert.ok(dist(f,s)<54)
  }
  if(q.next>=0){
   r.request=true
   const follows=arrival(route,1,q.next)+1.118
   assert.equal(r.update(follows),leg===route.order.length-2?'terminal':'alight')
   const exit=r.alight(follows)
   assert.equal(exit.id,q.next)
   assert.equal(exit.planned,serviceList)
   assert.ok(!exit.aboard)
   assert.ok(exit.service.order.indexOf(exit.id)<route.order.length-1)
  }
 }
})

test('Half-second service survey plus every approach, opening and closing threshold',()=>{
 for(const service of serviceList){
  let p=trainAt(service,0,service.phase)
  for(let t=.5;t<service.end;t+=.5){
   const q=trainAt(service,0,t+service.phase)
   const ahead=trainAt(service,-1,t+service.phase)
   assert.ok((q.x-p.x)*service.dir>=-1e-7)
   if(ahead.elapsed<service.end)assert.ok((ahead.x-q.x)*service.dir>130)
   assert.ok(Math.abs(q.speed-p.speed)<=1.106)
   if(q.door>0)assert.equal(q.speed,0)
   const front=axleFrame(q,1),middle=axleFrame(q,0)
   assert.ok(Math.abs(wrap(front.yaw-middle.yaw))<.26)
   const pitch=Math.abs(front.pitch)
   assert.ok(pitch<.052)
   p=q
  }
  for(const id of service.order.slice(0,-1)){
   for(let ms=-20;ms<=38;ms++){
    const t=arrival(service,42,id)+.25*ms
    const {train,wait,run}=incoming(service,id,t)
    const q=new RailTrip(id,service.dir,t,serviceList)
    assert.ok(wait<headway)
    assert.equal(train.run,run)
    q.waiting=true
    assert.equal(q.update(t+wait+.001),'board')
    assert.equal(q.train.stop,id)
    assert.equal(q.run,run)
   }
  }
 }
})

test('Special service has a long, level coastal straight for two parallel trains',()=>{
 const path=alignments[1],p=path.at(nightCentre)
 for(let s=-1178;s<=817;s+=1.5){
  const q=path.at(nightCentre+s)
  assert.equal(q.y,p.y)
  assert.ok(dist(offset(p,p.angle+Math.PI/2,s),q)<.001)
 }
})
