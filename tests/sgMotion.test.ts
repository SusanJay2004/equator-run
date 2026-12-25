import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {ThroughRoads} from '../src/sg/through'
import {terraces} from '../src/sg/rack'
import {inShape} from '../src/sg/atlas'
import {byId,entryFrame} from '../src/sg/places'
import {graduation,riady,photoBoard} from '../src/sg/townPlan'
import {Footing,inside,invalidSpot} from '../src/sg/footing'
import {AccessPoint,boundsOf} from '../src/sg/access'
import {Network} from '../src/sg/network'
import {Traveller,separation} from '../src/sg/traveller'
import {Roadbed,readBridge} from '../src/sg/roadbed'
import {landings} from '../src/sg/riverbank'
import {Pavement} from '../src/sg/pavement'
import {neutral} from '../src/motion'
import {dist,offset} from '../src/math'
import {Follow} from '../src/sg/follow'
import {PerspectiveCamera} from 'three'
const a=loadCity(),r=new Roadbed(a),n=new Network(r),mesh=new Pavement()
const f=new Footing(r,mesh),access=new AccessPoint(n,f)
const sites=[[-411,888],[278.6,-86.6],[911,369],[-3427,3246],[-18844,-6328],[-8782,-2091],[15323,-8207],[-3294,4186],[1336,435],[-1625,-1382],[-2770,-1890]]
const start=access.lane({x:-411,z:888})!
test('2070 / accessible parking and a pedestrian exit around each of the 11 major locations',()=>{
 for(const [x,z] of sites){
  const site={x,z},s=access.lane(site)
  assert.ok(s)
  assert.ok(dist(s,site)<320)
  const p=new Traveller(access,s)
  p.place(s)
  assert.ok(!p.offroad&&p.lane)
  const body=p.body(),release=access.exit(body)
  assert.ok(release)
  assert.ok(!separation(boundsOf(release,0,'foot'),body))
  assert.ok(!f.wet(release.x,release.z,release.y))
  const q=access.lane(site,{traffic:[body]})
  assert.ok(q)
  assert.ok(!separation(body,boundsOf(q,0)))
 }
})
test('2070 / movement stays stable at an oblique approach, a stationary barrier and a 30 Hz tick',()=>{
 const p=new Traveller(access,start)
 const s=offset(start,start.yaw,2.78)
 const wall=new Batch()
 wall.box(s.x,start.y+1.4,s.z,15,3.8,.064,0xffffff,42,start.yaw)
 const g=wall.geometry(true),release=mesh.register(g)
 mesh.update(start)
 for(const model of [0,1,2,3,9,11]){
  p.model=model;p.place(start);p.invuln=0;p.durability=100
  p.speed=82;p.vx=82*Math.sin(p.yaw);p.vz=-82*Math.cos(p.yaw)
  const b=p.body()
  for(let frame=0;frame<4&&p.durability===100;frame++){
   p.travel(neutral(),.34,1/30)
   const forward=(p.x-start.x)*Math.sin(start.yaw)-(p.z-start.z)*Math.cos(start.yaw)
   assert.ok(forward+b.half<2.76,'crossed barrier: '+model+' '+forward+' '+b.half)
  }
  assert.ok(p.speed<.35,'speed '+p.speed+' model '+model)
  assert.ok(p.durability<100,'no damage to '+model)
 }
 p.mode='foot';p.place(start)
 const look=new Follow()
 look.set(start.yaw+Math.PI)
 const cam=new PerspectiveCamera()
 cam.aspect=1.6
 look.frame(cam,p,.03)
 assert.ok(dist(cam.position,start)<2.681)
 const move={...neutral(),view:p.yaw,gas:1,boost:true}
 for(let i=0;i<132;i++)p.travel(move,.33,1/60)
 assert.ok(dist(start,p)<2.54)
 release();g.dispose()
 p.place(start)
 p.travel({...move,jump:true},0,1/60)
 assert.ok(p.air&&p.vy>6.4)
 for(let i=0;i<134;i++)p.travel(move,.33,1/60)
 assert.ok(dist(start,p)>12&&dist(start,p)<14)
 assert.ok(!p.air&&p.grounded)
})
test('2070 / perpendicular traffic collision and door exit are independent of frame rate',()=>{
 for(const fps of [30,60,90]){
  const p=new Traveller(access,start)
  p.place(start)
  const cross=boundsOf({...start,...offset(start,start.yaw,6.2),yaw:start.yaw+Math.PI*.5},8)
  for(let i=0;i<fps*2;i++){
   p.travel({...neutral(),gas:1},0,1/fps,[cross])
   assert.ok(!separation(p.body(),cross))
  }
  assert.ok(dist(start,p)<2.78)
  const q=access.exit(p.body(),[cross])
  assert.ok(q)
  assert.ok(!separation(boundsOf(q,0,'foot'),cross))
 }
})
test('2070 / every elevated and underground motor way longer than 15m has continuous wheel support',()=>{
 let sampled=0,over=0,under=0,high=0
 for(const s of a.streets)if(s.kind<6&&s.flags&48&&r.length(s)>15){
  let prev=r.at(s,0).y
  for(let d=0;d<r.length(s);d+=.644){
   const q=r.at(s,d)
   const h=f.wheel(q.x,q.z,prev)
   sampled++
   if(s.flags&32)under++;else over++
   high=Math.max(high,Math.abs(h-q.y))
   assert.ok(Math.abs(h-q.y)<=.42,'wrong deck at '+s.index+' '+d)
   assert.ok(!f.wet(q.x,q.z,prev),'water on deck at '+s.index+' '+d)
   prev=h
  }
 }
 assert.ok(over>320000&&under>74000)
 console.log({sampled,over,under,high})
})

test('2070 / Shoppes promenade reaches Rain Oculus and respects its steel rim',()=>{
 const mall=a.towers.find(b=>b.id===2298319)!
 assert.ok(mall)
 for(let x=723;x<=733.5;x+=.1){
  assert.ok(!inShape(x,229.488,mall)&&!invalidSpot(a,x,0,229.488))
 }
 for(let j=0;j<16;j++){
  const t=j*Math.PI/8
  assert.ok(invalidSpot(a,745.501+11.516*Math.cos(t),0,229.488+11.516*Math.sin(t)))
 }
 assert.ok(inShape(768,229.488,mall))
})
test('2070 / rooftop placements avoid courtyards, including concave tower parts',()=>{
 let count=0
 for(let j=0;j<a.towers.length;j+=37){
  const t=a.towers[j]
  if(t.arcade===1)continue
  const fitted=terraces(t)
  assert.equal(terraces(t),fitted)
  for(const {x,z,angle,w,d} of fitted){
   count++
   const c=Math.cos(angle),s=Math.sin(angle)
   for(const u of [-.5,-.25,0,.25,.5])for(const v of [-.5,-.25,0,.25,.5]){
    assert.equal(inShape(x+w*u*c-d*v*s,z+w*u*s+d*v*c,t),true,String(t.id))
   }
  }
 }
 assert.ok(count>4000)
})
test('2070 / distant vehicle stream is stable across view-sector rebuilds',()=>{
 const grid=new ThroughRoads(n)
 const shot=(x:number,z:number,time:number)=>{
  const poses:number[][]=[]
  grid.emit({x,z},time,2,(p,scale,code)=>{
   const r=Math.hypot(p.x-x,p.z-z)
   assert.ok(r>289&&r<986&&p.y>-1&&p.y<210&&Number.isFinite(p.yaw))
   poses.push([p.x,p.y,p.z,p.yaw,scale,code])
  })
  return poses
 }
 const first=shot(-500,500,777)
 assert.ok(first.length>=800)
 assert.ok(shot(-8910,-1969,100).length>=300)
 assert.deepEqual(first,shot(-500,500,777))
 const later=shot(-500,500,777.05)
 const table=new Map(first.map(p=>[p[5],p]))
 let matched=0
 for(const b of later){
  const a=table.get(b[5])
  if(a&&Math.hypot(a[0]-b[0],a[2]-b[2])<1.75)matched++
 }
 assert.ok(matched>later.length*.96)
})

test('2070 / Read Bridge supports an unqualified spawn on deck while preserving the channel below it',()=>{
 const s=a.streets.find(readBridge)
 assert.ok(s)
 const len=r.length(s)
 const prev={y:0}
 for(let d=.5;d<len;d+=.78){
  const q=r.at(s,d)
  const stand=access.stand(q)
  assert.ok(stand)
  assert.ok(!f.wet(q.x,q.z,q.y))
  assert.ok(Math.abs(stand.y-q.y)<.19, 'bridge elevation at '+d)
  assert.ok(Math.abs(prev.y-q.y)<.22)
  prev.y=q.y
 }
 const top=r.at(s,len*.5)
 assert.ok(top.y>3&&top.y<4&&f.wet(top.x,top.z,-1.37,true))
 for(let x=-791;x< -744;x+=.52)assert.ok(f.wet(x,-352,-1.37,true))
 for(const [x,z] of landings)assert.equal(f.wet(x,z,.185),false)
})

test('UTown / the photo mark faces the new campus entrance, with no wall in the sightline',()=>{
 const p=byId('nus')!
 const dx=graduation.x-p.x,dz=graduation.z-p.z
 const vertical=entryFrame(p,9/19.5)
 const az=Math.atan2(dx,-dz)
 assert.ok(Math.abs(az-vertical.yaw!)<.04)
 assert.ok(p.yaw!-az>.346&&p.yaw!-az<.527)
 assert.ok(vertical.tilt!<0&&p.tilt!>0)
 assert.equal(entryFrame(p,16/9),p)
 assert.ok(Math.abs(Math.PI+graduation.yaw-p.yaw!)<.1)
 assert.ok(Math.hypot(dx,dz)>12&&Math.hypot(dx,dz)<15)
 for(let j=-25;j<=87;j++){
  const x=p.x+dx*j*.01,z=p.z+dz*j*.01
  assert.equal(invalidSpot(a,x,a.height.y(x,z),z),false,'view obstructed at '+j)
 }
 const {x,z}=graduation
 assert.ok(invalidSpot(a,x,a.height.y(x,z),z))
 assert.ok(!invalidSpot(a,x,a.height.y(x,z)+4,z))
 for(const s of [-1,1]){
  assert.ok(photoBoard(x+3.84*s*Math.cos(graduation.yaw),z+3.84*s*Math.sin(graduation.yaw)))
  assert.ok(!photoBoard(x+2*s*Math.sin(graduation.yaw),z-2*s*Math.cos(graduation.yaw)))
 }
})
test('UTown / mapped colonnade is open at grade and solid at the upper storeys, except for the light well',()=>{
 const flat=a.height.y(riady.x,riady.z)
 const t=a.towers.filter(t=>t.id===riady.id)
 assert.equal(t.length,1)
 let seen=0,well=0
 for(let x=-8931;x<-8759;x+=3.037)for(let z=-2142;z< -1975;z+=2.179){
  if(!inShape(x,z,riady)){
   if(inShape(x,z,{...riady,holes:null})){
    assert.equal(inside(a,x,flat+10,z),false)
    well++
   }
   continue
  }
  seen++
  const ground=a.height.y(x,z)
  assert.ok(flat+riady.base-ground>3.42)
  assert.ok(!inside(a,x,ground,z))
  assert.ok(inside(a,x,flat+riady.base+1,z))
  assert.ok(!inside(a,x,flat+riady.h+.12,z))
 }
 assert.ok(seen>1200&&well>76)
})

test('On foot the camera can tilt through the canopy without passing through the paving',()=>{
 const p=new Traveller(access,start)
 p.mode='foot';p.place(start)
 mesh.update(p)
 for(const aspect of [16/9,9/19.5])for(const mode of [0,1,3]){
  const cam=new PerspectiveCamera(56,aspect)
  const follow=new Follow()
  follow.set(start.yaw,mode)
  let last=-2
  for(let j=0;j<=90;j++){
   follow.tilt=.0125*j
   follow.frame(cam,p,1/60,false,undefined,0)
   assert.ok(cam.rotation.x>=last-.001)
   assert.ok(cam.position.y>=p.terrain.at(cam.position.x,cam.position.z,cam.position.y,.083,3.516)+.149)
   assert.ok(cam.fov<79)
   last=cam.rotation.x
  }
  assert.ok(last>.86,'upward look at '+aspect+' mode '+mode+': '+last)
 }
})
