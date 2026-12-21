import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {dist,offset,abs} from '../src/math'
import {coverKey,stripOf,negative} from '../src/filmLab'
import {boatLens} from '../src/riverFilm'
import {readProfile} from '../src/save'
import {RiverFilm,onRiver,readAlbum,photoRatio,photoBounds,frameScale,halfWindow,moments,littleFisherman} from '../src/riverFilm'
import {boatAt,voyageDuration} from '../src/boatPath'
import {bridges,riverLevel,ticketDesk} from '../src/riverPlan'

test('Launch separation is positive even with a conservative safety margin around each hull',()=>{
 let nearest=999,hull=999
 for(let t=0;t<=voyageDuration;t+=1/90){
  const [a,b]=onRiver(t,t+171)
  const d=dist(a,b)
  nearest=Math.min(nearest,d)
  if(d>22)continue
  // Cover both bows, transoms and gunwales with seven overlapping
  // circles with a radius of 2.5 m along the length of each boat.
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const p=offset(a,a.yaw,1.721*i),q=offset(b,b.yaw,1.721*j)
   hull=Math.min(hull,dist(p,q)-5)
  }
 }
 assert.ok(nearest>13.35,'centres '+nearest)
 assert.ok(hull>5.2,'hull clearance '+hull)
})
test('Guided and offset shots project to the same point on every display and the printed 3:2 negative',()=>{
 const sizes=[[360,800],[320,499],[667,375],[915,412],[1080,1080],[1024,768],[1280,720],[1920,1080],[3440,1440]]
 const camera=new T.PerspectiveCamera(),point=new T.Vector3()
 let views=0
 for(let k=0;k<12;k++){
  const film=new RiverFilm(Math.floor(k/6))
  const scene=moments[k]
  for(let n=-36;n<=36;n++){
   const t=scene.at+n*halfWindow/36
   film.moveTo(t,133+t)
   assert.equal(film.sceneIndex,k)
   const {eye}=film.lens
   assert.ok(film.framing<.00001)
   for(const b of bridges)assert.ok(abs(b.z-eye.z)>b.wide+.11||eye.y>10,scene.name)
   for(const sign of [0,1]){
    film.guide()
    if(sign)film.drag(.128,-.073)
    const lens=film.lens,focus=lens.target,err=film.frameError
    for(const [w,h] of sizes){
     camera.aspect=w/h
     boatLens(camera,film)
     point.set(focus.x,focus.y,focus.z).project(camera)
     const rect=photoBounds(w,h)
     assert.ok(rect.w<=w&&rect.h<=h&&abs(rect.w/rect.h-photoRatio)<1e-9)
     assert.ok(abs(point.x*w/rect.w-err.u)<1e-8)
     assert.ok(abs(point.y*h/rect.h+err.v)<1e-8)
     assert.ok(point.z<1&&point.z>0)
     assert.ok(Number.isFinite(frameScale(w/h)))
     views++
    }
   }
   film.guide()
  }
 }
 assert.equal(views,15768)
})
test('Perfect day and night trips, retaking the last shot, changing lenses and free sailing use the actual simulation',()=>{
 const g=new Game(new World())
 const tick=(dt:number)=>g.update(neutral(),dt)
 for(const reel of [0,1]){
  const before=g.profile.money
  assert.equal(g.boarding(reel),true)
  const a=g.cruise!
  assert.equal(g.inRun,true)
  assert.equal(g.perform('requests'),false)
  assert.equal(g.walkQuay(3),false)
  let j=0,previous=0
  while(g.cruise&&previous<90){
   previous+=1/60;tick(1/60)
   if(a.over)break
   const boat=boatAt(a.clock,g.t)
   assert.ok(dist(g.p,boat)<3.112)
   assert.ok(dist(g.p,a.passenger)<.0001)
   if(a.shot===j&&Math.abs(a.eta)<.009){
    assert.equal(a.estimate,100)
    const last=a.shot
    a.capture()
    assert.equal(a.pending?.points,100)
    a.pending=undefined
    if(last===5){
     a.reset()
     tick(.023)
     assert.equal(a.shot,last)
     assert.equal(a.estimate,0)
     tick(3.22)
     assert.ok(a.estimate>0&&a.estimate<100)
     a.capture()
     assert.equal(a.frames[last]?.points,100)
    }
    j++
   }
  }
  assert.equal(g.pausedFor,'quay');assert.equal(g.quayPage,'prints')
  assert.equal(g.riverRoll,a);assert.equal(g.inRun,false)
  assert.ok(dist(g.p,ticketDesk)<.01)
  assert.equal(a.count,6);assert.equal(a.score,600);assert.equal(g.profile.river.sheets[reel],600)
  assert.equal(g.profile.money,before+a.pay)
  g.pausedFor=null
 }
 const saved=readProfile(JSON.stringify(g.profile))
 assert.deepEqual(saved.river.sheets,[600,600])
 assert.equal(saved.river.voyages,2)
 assert.equal(g.boarding(2),false)
 assert.equal(g.boarding(1,true),true)
 const free=g.cruise!
 for(let i=0;i<5;i++){free.switchView();tick(1);free.capture();assert.equal(free.estimate,0)}
 tick(90);assert.ok(!g.cruise)
 assert.equal(g.profile.river.voyages,2)
})
test('Manual framing, slow motion, no prizes for a missed subject, and the catch window',()=>{
 const m=new RiverFilm(0)
 m.toggle()
 m.moveTo(m.scene.at,m.scene.at)
 assert.ok(m.manual)
 assert.ok(m.estimate<100)
 m.drag(1.25,0);m.capture();assert.equal(m.score,0)
 const a=m.clock
 m.slow=true;m.advance(1,3)
 assert.ok(abs(m.clock-a-.286)<1e-6)
 m.guide();m.capture()
 assert.equal(m.score,100)
 assert.ok(littleFisherman(27.571).fish)
 assert.ok(!littleFisherman(21).fish)
 for(let i=0;i<3;i++){
  const otter=littleFisherman(27.571,i)
  assert.ok(abs(otter.y-riverLevel)<.242)
 }
 assert.throws(()=>new RiverFilm(-2))
})
test('Camera to subject never crosses the passenger cabin or glowing sign during a scored exposure',()=>{
 const cabin=new T.Box3(new T.Vector3(-1.922,1.644,-4.281),new T.Vector3(1.922,3.176,4.597))
 const eye=new T.Vector3(),dir=new T.Vector3(),touch=new T.Vector3(),ray=new T.Ray()
 let rays=0
 for(const [k,scene] of moments.entries())for(let j=-96;j<=96;j++){
  if(!['bow','stern'].includes(scene.eye))continue
  const m=new RiverFilm(Math.floor(k/6))
  const t=scene.at+j*halfWindow/96
  m.moveTo(t,t+38)
  const {eye:a,target:q}=m.lens,p=m.boat
  const inverse=new T.Matrix4().makeRotationFromEuler(new T.Euler(p.pitch,-p.yaw,p.roll,'YXZ')).invert()
  eye.set(a.x-p.x,a.y-p.y,a.z-p.z).applyMatrix4(inverse)
  for(const width of [-.092,0,.092])for(const height of [-.077,0,.077]){
   dir.set(q.x-a.x,q.y-a.y,q.z-a.z)
   const size=dir.length()
   dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),width)
   dir.y+=height;dir.normalize().applyMatrix4(inverse)
   ray.set(eye,dir)
   const hit=ray.intersectBox(cabin,touch)
   assert.ok(!hit||eye.distanceTo(hit)>size,scene.name+' '+t.toFixed(4))
   rays++
  }
 }
 assert.equal(rays,9*193*9)
})

test('Imported photo albums reject external, active and oversized data',()=>{
 const r=readAlbum({pick:4,sheets:[601,-4],best:[100,999,.7],photos:['https://example.invalid/','data:image/svg+xml;base64,AA','blob:unknown','data:image/jpeg;base64,'+'A'.repeat(60000),'data:image/jpeg;base64,a\'"/>']})
 assert.equal(r.pick,-1)
 assert.deepEqual(r.sheets,[0,0])
 assert.ok(r.photos.every(q=>q===''));assert.equal(r.best.length,12)
 assert.deepEqual(r.best.slice(0,3),[100,0,0])
})

test('A weak repeat never overwrites an archive or a tinted print in the shop',()=>{
 const g=new Game(new World())
 const jpeg=(n:number)=>'data:image/jpeg;base64,'+'ABCD'.repeat(n)
 const book=g.profile.river
 book.pick=0;book.photos[0]=jpeg(1);book.best[0]=100
 book.photos[5]=jpeg(2);book.best[5]=89
 book.window=jpeg(3);book.tint=3
 assert.ok(g.boarding(0))
 const q=g.cruise!
 q.moveTo(moments[0].at+.85,12);q.capture()
 q.proofs[0]=jpeg(4);q.large[0]=jpeg(5);q.pending=undefined
 g.disembark(true)
 assert.equal(stripOf(g)[0].src,jpeg(4))
 assert.equal(stripOf(g,true)[0].src,jpeg(5))
 assert.equal(stripOf(g,true)[5].src,jpeg(2))
 assert.ok(stripOf(g)[0].score<100)
 assert.equal(coverKey(g),0)
 assert.equal(book.photos[0],jpeg(1));assert.equal(book.best[0],100)
 assert.equal(book.window,jpeg(3));assert.equal(book.tint,3)
 g.showArchive=true
 assert.equal(negative(g,0,true).src,jpeg(1))
 assert.equal(negative(g,0,true).score,100)
 g.galleryCover=1
 assert.equal(coverKey(g),0)
 g.galleryCover=5
 assert.equal(coverKey(g),5)
 const profile=readProfile(JSON.stringify(g.profile))
 assert.equal(profile.river.window,jpeg(3))
 assert.equal(profile.river.tint,3)
 const restored=new Game(g.w,profile)
 assert.equal(restored.filmReel,0)
 assert.equal(restored.grade,3)
 assert.equal(restored.walkQuay(5),true)
 assert.equal(restored.quayDoor,'prints')
 for(const bad of ['javascript:void(0)','data:image/jpeg;base64,a\"><img src=>',jpeg(15001)]){
  const stale=readAlbum({tint:5,window:bad})
  assert.equal(stale.tint,0);assert.equal(stale.window,'')
 }
})
test('An unfinished trip cannot pay, update personal bests or leak unpublished photos',()=>{
 const g=new Game(new World())
 const before=g.profile.money
 assert.ok(g.boarding(1))
 const a=g.cruise!
 a.moveTo(moments[6].at,0);a.capture()
 a.proofs[0]='data:image/jpeg;base64,QUJD'
 g.disembark()
 assert.equal(g.riverRoll,undefined)
 assert.equal(g.profile.money,before)
 assert.equal(g.profile.river.voyages,0)
 assert.ok(!g.profile.river.photos.some(Boolean))
 assert.equal(g.quayDoor,'boat')
})
