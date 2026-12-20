import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,liftCenter} from '../src/world'
import {neutral} from '../src/vehicles'
import {Game} from '../src/game'
import {at,dist} from '../src/math'
import {readProfile} from '../src/save'
import {fixtures,building105,local,high,fromLobby,fromRoof,clear,nearby,room,places,Interaction,pathTo,encounter,block105} from '../src/apartment'
import {restoreHome,furnishings,plantings,readyIn,trophies,growing} from '../src/address'
import {Kitten,chaseDots} from '../src/kitten'
const w=new World()
test('A cat called outside the marked cushion area can be petted on arrival and once per cooldown',()=>{
 const {g,q,a}=setup()
 const point=at(8,7)
 g.p.move({...fromRoof,x:building105.x+point.x,z:building105.z+point.z})
 q.act('call')
 for(let k=0;k<2400&&q.cat.walking;k++)q.tick(neutral(),1/90)
 assert.equal(q.closest?.id,'cat')
 q.use()
 assert.equal(q.page,'cat')
 q.act('stroke');q.act('stroke');assert.equal(a.pet,1)
 g.profile.time+=48.1
 q.act('stroke');assert.equal(a.pet,2)
})
test('All four interiors, harvest stages and achievement models emit finite, indexed geometry',async()=>{
 const {Batch}=await import('../src/geometry')
 const {rooms,collection}=await import('../src/homeRooms')
 const {rooftop,grow}=await import('../src/homeRoof')
 const check=(b:InstanceType<typeof Batch>)=>{
  const data=b.pack(),n=data.coords.length/5
  assert.ok(n>30&&data.coords.every(Number.isFinite))
  assert.equal(data.tags.length,n*4)
  assert.ok(data.indices.every(i=>i<n))
 }
 for(const f of furnishings){
  const b=new Batch()
  rooms(b,f)
  check(b)
 }
 const b=new Batch();rooftop(b);check(b)
 for(const i of [0,1,2])for(const stage of [.2,.6,1]){
  const c=new Batch();grow(c,i,stage);check(c)
 }
 const p=new Game(w).profile
 p.ending=1;p.slide.perfect=true;p.tideBest[0]=1;p.flat.toyBest=1183;p.chaseBest[0]=5;p.roofBest[0]=3;p.chess.wins[1]=1
 p.flat.garden.forEach(q=>q.count++)
 p.pictures.fill('photo')
 assert.ok(trophies(p).every(q=>q.earned))
 const c=new Batch();collection(c,p);check(c)
})
function setup(){
 const g=new Game(w)
 g.startJob('home')
 const q=g.home!
 q.skip()
 const go=(id:Interaction)=>{
  const i=places.indexOf(room(id))
  q.plan();q.act('go'+i)
  for(let k=0;k<16*90&&q.steering;k++){
   q.tick(neutral(),1/90)
   assert.ok(clear(q.area))
  }
  assert.ok(dist(q.area,places[i])<.0001)
  assert.equal(q.page,id==='lift'?'walk':id)
 }
 return {q,g,go,a:g.profile.flat}
}
test('Block 105 connects the public lift, tall shell, roof, city map and world collisions',()=>{
 const b=w.buildings.find(b=>b.style==='hdb'&&b.unit===block105)!
 assert.ok(dist(b,building105)<1e-6&&Math.abs(b.w-building105.w)<1e-6)
 assert.ok(Math.abs(liftCenter(b).x-fromLobby.x)<1e-7)
 assert.ok(!w.inside(fromLobby,.38,.18))
 assert.ok(w.inside(b,.38,high+3))
 assert.ok(!w.inside(b,.38,high+5))
 const g=new Game(w),pin=g.poi.find(q=>q.kind==='home')!
 assert.ok(g.arrive(pin))
 assert.ok(g.atLift)
 assert.match(g.interact,/电梯/)
 g.use()
 assert.ok(g.home)
 assert.equal(g.home.home.visits,1)
 assert.ok(dist(g.p,fromRoof)<.01&&g.p.y===high)
 for(let i=0;i<245;i++)g.update(neutral(),1/90)
 assert.ok(g.home.intro<=0&&g.home.closest===room('lift'))
 g.use();assert.equal(g.job,null)
 assert.ok(g.atLift&&dist(g.p,fromLobby)<.02)
 g.use();g.setStory(false);assert.ok(g.atLift)
 g.online=true;g.startJob('home')
 assert.equal(g.job,null);assert.ok(!g.atLift)
})
test('Every single room has a physically walkable route to every other room',()=>{
 assert.ok(clear(local(fromRoof)))
 for(const a of places)for(const b of places){
  assert.equal(nearby(a)?.id,a.id)
  const route=pathTo(a,b)
  assert.ok(route.length>0,a.id+' / '+b.id)
  let origin={x:a.x,z:a.z}
  for(const v of route){
   assert.ok(clear(v))
   assert.equal(encounter(origin,v),1)
   origin=v
  }
  assert.ok(dist(origin,b)<1e-6)
 }
 assert.ok(!clear(fixtures.find(q=>q.tag==='bed')!))
 assert.deepEqual(pathTo(room('desk'),at(500,500)),[])
})
test('Walk assist ends automatically. Manual steering takes over at any point without walking through furniture or railings',()=>{
 const {q,g,go}=setup()
 for(const p of places)go(p.id)
 q.act('back');q.guide(0)
 q.tick({...neutral(),gas:1,view:.5},1/90)
 assert.ok(!q.steering&&q.walking)
 for(let i=0;i<400;i++){
  g.update({...neutral(),gas:1,view:Math.PI,boost:true},1/90)
  assert.ok(clear(q.area)&&g.p.y===high)
 }
 g.reset()
 assert.ok(dist(g.p,fromRoof)<.001)
 go('lift')
 g.use();assert.ok(!g.job)
})
test('Style and outfit previews can be cancelled. Purchases are confirmed, saved and charged exactly once',()=>{
 const {g,q,go,a}=setup()
 g.profile.money=800
 go('salon')
 q.act('see3');q.act('design')
 assert.equal(a.design,0);assert.equal(g.profile.money,800)
 q.act('see1');q.act('design')
 assert.ok(q.asked);q.act('back')
 assert.ok(!q.asked)
 q.act('back')
 assert.equal(q.design,0)
 go('salon');q.act('see1');q.act('design');q.act('design');q.act('design')
 assert.equal(g.profile.money,800-furnishings[1].cost);assert.deepEqual(a.keys,[0,1]);assert.equal(a.design,1)
 go('wardrobe')
 q.act('kit6');q.act('wear');assert.equal(g.profile.kit,0)
 q.act('kit1');assert.equal(q.displayKit,1);q.act('back');assert.equal(g.profile.kit,0)
 go('wardrobe');q.act('kit1');q.act('wear')
 go('kitchen');q.act('kopi');assert.equal(g.nourished,240)
 go('bed');q.act('hour3')
 go('vinyl');q.act('song3');assert.equal(g.sleeve,-1)
 g.profile.sleeves.push(3);q.act('song3');g.update(neutral(),1/90);assert.equal(g.sleeve,3)
 q.act('tune4');assert.notEqual(g.prefs.radio,4)
 q.act('tune3');assert.equal(g.sleeve,-1)
 const p=readProfile(JSON.stringify(g.profile))
 assert.equal(p.hour,21.564)
 assert.equal(p.kit,1)
 assert.deepEqual(p.flat,a)
})
test('Crops mature during street play, tolerate older saves and time changes, and cannot be sold twice',()=>{
 const {q,g,go,a}=setup(),money=g.profile.money
 go('garden')
 for(const i of [0,1,2]){q.act('seed'+i);q.act('seed'+i);assert.equal(a.garden[i].water,false)}
 g.profile.time+=10.1
 q.act('seed1');q.act('seed1')
 assert.ok(growing(a.garden[1],1,g.profile.time)>.36)
 q.act('back')
 g.stopJob()
 const data=readProfile(JSON.stringify(g.profile))
 const g2=new Game(w,data)
 g2.profile.time+=252
 g2.startJob('home')
 const f=g2.home!
 f.skip()
 g2.p.move({...fromRoof,x:building105.x+room('garden').x,z:building105.z+room('garden').z})
 g2.use()
 assert.equal(f.page,'garden')
 for(const i of [0,1,2]){
  const plant=f.home.garden[i]
  assert.equal(readyIn(plant,i,g2.profile.time),0)
  f.act('seed'+i)
  assert.equal(readyIn(plant,i,g2.profile.time),-1)
  f.act('seed'+i)
  assert.equal(plant.count,1)
 }
 assert.equal(g2.profile.money,money+plantings.reduce((a,q)=>a+q.pay,0))
 assert.ok(trophies(g2.profile)[6].earned)
 assert.deepEqual(restoreHome({design:3,keys:[-1,99],garden:[{time:99999,water:true,count:-4}],attention:Infinity},3),restoreHome())
 const legacy=readProfile(JSON.stringify({...g.profile,flat:undefined}))
 assert.deepEqual(legacy.flat,restoreHome())
})
test('The ginger cat follows players through doors and stays inside the real roof',()=>{
 const cat=new Kitten()
 for(const goal of places){
  cat.call(goal,goal.yaw)
  for(let k=0;k<32*60&&cat.walking;k++){
   cat.walk(1/60,goal,goal.yaw,true)
   assert.ok(clear(cat,.168))
  }
  assert.ok(dist(cat,goal)<1.32,goal.id)
 }
 for(const p of chaseDots)assert.ok(clear(p,.168))
})
test('Cat game is beatable with the digital movement keys. A single finish pays out once, restarts pay less, and idle rounds time out',()=>{
 const {q,g,go,a}=setup(),money=g.profile.money
 go('toy')
 const play=(touch:boolean)=>{
  q.act('play')
  const r=q.toy!
  for(let k=0;k<3500&&!r.done;k++){
   const t=r.now,d=t.x-r.lure.x,h=t.z-r.lure.z
   if(touch)r.aim(t.x,t.z)
   q.tick({...neutral(),steer:Math.abs(d)>.048?Math.sign(d):0,gas:Math.abs(h)>.048?-Math.sign(h):0},1/90)
   assert.ok(clear(r.pet,.168))
  }
  assert.ok(r.done&&r.won&&r.score>1000)
  for(let k=0;k<30;k++)q.tick(neutral(),1/90)
 }
 play(false);assert.equal(g.profile.money,money+480)
 play(true);assert.equal(g.profile.money,money+570)
 q.act('play')
 for(let k=0;k<3300;k++)q.tick(neutral(),1/90)
 assert.equal(q.toy?.award,0)
 assert.equal(a.games,3)
 assert.equal(a.pet,6)
 assert.ok(trophies(g.profile)[7].earned)
})
