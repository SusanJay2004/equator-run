import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World,water} from '../src/world'
import {observe,period,sites,wildID,offLimits,localSpot} from '../src/habitats'
import {counts,Fieldwork,filmAspect,gate,nextSite,rating,readJournal} from '../src/fieldwork'
import {Flock} from '../src/flock'
import {cleanProfile,readProfile} from '../src/save'
import {neutral,Driver} from '../src/vehicles'
import {dist,offset} from '../src/math'
import {bird} from '../src/birds'
import {mammal} from '../src/mammals'
import {monitor} from '../src/lizard'
import {maxJoints,PosePalette} from '../src/animalRig'
import {habitatMesh} from '../src/wildbank'
import {stalls} from '../src/food'

const world=new World()
const dt=1/90
const photo='data:image/webp;base64,UklGRmY='

test('The six birdwatching pins are walkable. Fieldwork preserves street interaction and leaves the car seat available',()=>{
 const g=new Game(world)
 assert.equal(g.poi.filter(x=>x.kind==='wild').length,6)
 for(const s of sites){
  assert.ok(world.canStand(s.visitor))
  assert.ok(!water(s.visitor.x,s.visitor.z))
  g.p.move(s.visitor);g.p.mode='foot'
  assert.ok(g.interact.includes(s.name))
  g.use();assert.equal(g.wild?.site,s)
  assert.ok(!g.current)
  g.toggleVehicle();assert.equal(g.p.mode,'foot')
  for(let i=0;i<120;i++)g.update({...neutral(),gas:.319,steer:.143,strafe:.441},dt)
  assert.ok(g.wild!.zoom>1)
  assert.ok(dist(g.p,s.visitor)<.001)
  assert.ok(g.wild!.panX>0&&g.wild!.panY>0)
  g.stopJob();assert.equal(g.wild,undefined)
  assert.equal(g.inRun,false)
 }
 for(const s of stalls){
  g.p.move({...s,y:.223,yaw:0})
  assert.ok(g.interact.includes(s.dish))
 }
 g.online=true
 g.startJob('wild',3);assert.equal(g.wild,undefined)
 g.online=false
 g.startJob('wild',6);assert.equal(g.wild,undefined)
 g.startJob('wild',0,true);assert.equal(g.wild,undefined)
 g.startJob('wild',0);g.fieldSite(4,1)
 assert.equal(g.wild?.site.id,4)
 assert.equal(dist(g.p,sites[4].visitor),0)
})
test('Every behaviour has a reachable three-star window on both camera rigs, with useful shutter tolerance',()=>{
 for(const view of [0,1])for(const s of sites){
  const w=new Fieldwork(s.id,readJournal())
  w.view=view
  const frames=[0,0],best=[0,0]
  for(let i=0;i<90*period;i++){
   const lens=w.lens(),pos=w.framing(lens)
   assert.ok(lens.angle>0&&lens.angle<1.43&&lens.focal>.44)
   assert.ok(Math.abs(pos.x)+Math.abs(pos.y)<1e-7)
   const e=w.evaluate()
   if(e.index>=0){
    assert.equal(e.index>>1,s.id)
    frames[e.index%2]++
    best[e.index%2]=Math.max(e.score,best[e.index%2])
   }
   w.update(dt)
  }
  assert.ok(frames.every(n=>n>=80),s.name+' '+frames)
  assert.ok(best.every(n=>rating(n)===3),s.name+' '+best)
 }
})
test('All commissions and the publication bonus can be earned exactly once, including partial star upgrades',()=>{
 const g=new Game(world)
 const initial=g.profile.money
 g.startJob('wild')
 for(let i=0;i<12;i++){
  g.fieldSite(i>>1,i%2)
  const w=g.wild!
  for(let j=0;j<317&&w.evaluate().score<93;j++)w.update(dt)
  w.frozen=true
  const first=g.photograph(photo)
  assert.ok(first?.verdict.first)
  assert.equal(first.index,i)
  assert.equal(first.verdict.stars,3)
  assert.equal(first.verdict.published,i===11)
  assert.equal(g.photograph(photo),undefined)
  w.update(.219)
  const repeat=g.photograph('data:image/jpeg;base64,QkE=')
  assert.equal(repeat?.verdict.pay,0)
  assert.equal(repeat?.verdict.improved,false)
  assert.equal(w.book[i]?.photo,photo)
  assert.equal(counts(g.profile.fieldbook),i+1)
 }
 const balance=initial+12*(175+3*54)+1250
 assert.equal(g.profile.money,balance)
 g.stopJob();g.startJob('wild',4)
 assert.equal(g.profile.money,balance)
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).fieldbook,g.profile.fieldbook)
 const w=new Fieldwork(0,readJournal())
 w.update(2.34);w.zoom=.678;w.panX=.24;w.panY=-.17
 const low=w.expose(photo)!
 assert.ok(low.score<90&&low.score>0)
 w.update(1.071);w.reframe()
 const high=w.expose(photo)!
 assert.equal(low.verdict.pay+high.verdict.pay,337)
 assert.ok(high.score>low.score)
 assert.equal(nextSite(w.book),0)
 assert.equal(nextSite(g.profile.fieldbook,5),0)
})
test('Only what fits on the negative counts. Focus, breath, pause, wait and viewfinder crop affect the image',()=>{
 const w=new Fieldwork(0,readJournal())
 assert.equal(w.evaluate().score,0)
 w.update(3.42);assert.ok(w.evaluate().score>90)
 w.toggleLock()
 w.move(1,1)
 assert.equal(w.evaluate().score,0)
 w.reframe()
 w.zoomBy(3);assert.equal(w.evaluate().score,0)
 w.zoomBy(-6);assert.equal(w.evaluate().score,0)
 w.reframe();w.expose(photo);w.skip()
 assert.equal(w.beat.toFixed(3),'9.083')
 w.update(2)
 assert.equal(w.action,1)
 w.frozen=true;const saved=w.beat;w.update(11)
 assert.equal(w.beat,saved)
 w.frozen=false;w.logbook=true;w.update(1)
 assert.equal(w.expose(photo),undefined)
 w.logbook=false;w.slow=true
 w.update(1);assert.ok(Math.abs(w.beat-saved-.211)<1e-7)
 for(const aspect of [.419,.65,.75,1,1.34,1.777,2.93]){
  const {height,width}=gate(aspect)
  assert.ok(height<=1&&width<=1&&Math.abs(width*aspect/height-filmAspect)<1e-8)
 }
})
test('Old or malformed albums and scene fragments never inject markup or allocate unbounded images',()=>{
 const p=cleanProfile()
 const safe={score:93,f:0,time:0,lens:72,view:1,photo}
 const v=readProfile(JSON.stringify({...p,fieldbook:[safe,{...safe,photo:photo+'"'},{...safe,score:101},{...safe,photo:'data:image/svg+xml;base64,QUJD'},{...safe,photo:photo.slice(0,-1)+'B'.repeat(60000)},...Array(30).fill(safe)]}))
 assert.equal(v.fieldbook.length,12)
 assert.deepEqual(v.fieldbook[0],safe)
 assert.deepEqual(v.fieldbook.slice(1,5),[null,null,null,null])
 assert.equal(counts(readProfile(JSON.stringify({...p,fieldbook:undefined})).fieldbook),0)
 assert.equal(wildID('#wild'),0);assert.equal(wildID('#wild=6'),5)
 for(const key of ['#wild=0','#wild=7','#wild=01','#wild=-1','#wild=2x','#wild=2?x=y',''])assert.equal(wildID(key),-1)
})
test('Skeletal bind indices, blended joints, custom static habitat meshes and animation palettes remain finite',()=>{
 const poses=new PosePalette(),out=new Float32Array(maxJoints*12)
 const seen=new Set<string>()
 for(const s of sites){
  const g=habitatMesh(s).geometry()
  assert.ok(g.attributes.position.count>180)
  g.dispose()
  for(let i=0;i<68;i++)for(const q of observe(s,i*.25).creatures){
   if(seen.has(q.kind))continue
   seen.add(q.kind)
   const {plan,animate}=q.kind==='cat'||q.kind==='otter'?mammal(q.kind==='cat'):q.kind==='monitor'?monitor():bird(q.kind)
   const mesh=plan.geometry(),a=mesh.attributes.jointPair
   assert.ok(a.count>1100&&a.count===mesh.attributes.position.count)
   for(let u=0;u<a.count;u++){
    assert.ok(plan.limbs[a.getX(u)]&&plan.limbs[a.getY(u)])
    assert.ok(a.getZ(u)>=0&&a.getZ(u)<=1)
   }
   for(let j=0;j<68;j++)for(const sample of observe(s,j*.25,j%3===0?1:0).creatures){
    if(sample.kind!==q.kind)continue
    poses.begin(plan,sample);animate(poses,sample);poses.write(plan,out,0)
    assert.ok(out.every(Number.isFinite))
   }
   mesh.dispose()
  }
 }
 assert.equal(seen.size,7)
})
test('Mynas respond to distance, vehicle speed and horns. After the pass the flock settles again',()=>{
 const run=(mode:'car'|'foot',speed:number,horn:boolean,approach=11)=>{
  const a=new Flock(world)
  const q=a.roosts[0].home
  const passer={...q,...offset(q,q.yaw,approach),mode,speed}
  let y=0
  const sample=(time:number)=>{
   y=0
   return a.visit(q,time,passer,horn,(bird)=>{if(bird.variant===0)y=Math.max(y,bird.y-q.y)})
  }
  const hear=sample(0)
  sample(2.25)
  const top=y
  passer.x+=128;sample(3.73);sample(9.33)
  assert.ok(y<.12)
  return {hear,top}
 }
 assert.ok(run('foot',0,false).top<.12)
 assert.ok(run('foot',2,false,3.25).top>1.3)
 assert.ok(run('car',0,false).top<.12)
 assert.ok(run('car',31,false).top>1.3)
 assert.ok(run('car',0,true).top>1.3)
 assert.ok(run('car',0,true).hear)
 const f=new Flock(world)
 assert.ok(f.roosts.length>100)
 for(const q of f.roosts)assert.ok(world.canStand(q.home))
})
test('Wooden crates, tree trunk, sunning log, sandstone and mooring posts have physical boundaries',()=>{
 assert.ok(world.inside(localSpot(sites[1],0,0,.3),.27))
 assert.ok(world.inside(localSpot(sites[2],-2.46,0,.691),.31))
 assert.ok(world.inside(localSpot(sites[5],.44,0,.264),.27))
 assert.ok(offLimits(sites[0].at)&&offLimits(sites[4].at))
 assert.ok(!offLimits({x:0,z:0}))
 for(const id of [0,4]){
  const q=sites[id].at
  const p=new Driver({...q,x:q.x+(id===0?3.808:1.926),yaw:-Math.PI*.5})
  p.mode='boat';p.speed=16;p.vx=-16
  p.update(world,neutral(),0,.057)
  assert.ok(!offLimits(p))
  assert.ok(p.speed<0)
 }
})
