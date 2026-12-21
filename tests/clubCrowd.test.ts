import {test} from 'node:test'
import assert from 'node:assert/strict'
import {abs,RNG} from '../src/math'
import {World} from '../src/world'
import {Sight} from '../src/sight'
import {atHouse,clubDeck,clubCorner,clubDance,clubBar,deckHost,tavern} from '../src/riverPlan'
import {stepInside} from '../src/clubCrowd'

const w=new World()
test('Club entrance, seating approaches, record store, service counter and stage are reachable',()=>{
 for(const q of [clubDeck,clubCorner,clubDance,clubBar,atHouse(-9.31,-8.89)])assert.ok(w.canStand(q,.385),JSON.stringify(q))
 for(let d=-17;d<6.42;d+=.046)for(const u of [-1.636,0,1.636]){
  assert.ok(w.canStand(atHouse(u,d),.4))
 }
 assert.ok(w.canStand(atHouse(-6.86,-8.747),.4))
 assert.equal(w.inside(deckHost,.249,deckHost.y),false)
 assert.ok(w.inside(atHouse(-9.313,-10.702),.314))
 assert.ok(w.inside(atHouse(.03,8.01),.38))
})
test('DJ, door staff and audience fit between the speakers, shelves, bar and furniture across 640 beats',()=>{
 let dancers=0,staff=0
 for(let i=0;i<2560;i++){
  stepInside(tavern,i*.25,22.5,q=>{
   if(q.sit)return
   if(q.dance===4)staff++
   if(q.dance)dancers++
   assert.ok(!w.inside(q,.19,q.y),'crowd: '+JSON.stringify(q))
  })
 }
 assert.equal(staff,2560)
 assert.ok(dancers>100000)
})
test('From indoors the door stays transparent to rays within its aperture, either side of the cached view',()=>{
 const sight=new Sight(w),rand=new RNG(810736)
 const edge=tavern.x+tavern.w*.5
 let probes=0
 for(let i=0;i<160;i++){
  const p={...atHouse(rand.range(-9.59,9.59),rand.range(-10.275,9.546)),y:1.663}
  sight.update(p)
  for(let j=0;j<104;j++){
   const eye={x:p.x+rand.range(-.119,.119),z:p.z+rand.range(-.119,.119),y:p.y}
   sight.update(eye)
   const mid=tavern.z+rand.range(-2.643,2.643)
   const slope=(mid-eye.z)/(edge-eye.x)
   if(abs(mid-slope*.704-tavern.z)>2.647)continue
   const x=edge+rand.range(.321,11.634),z=mid+(x-edge)*slope
   if(abs(z-tavern.z)>12.57)continue
   assert.ok(!sight.object(x,z,3.728,.634),'door clipped '+JSON.stringify({p,eye,x,z}))
   probes++
  }
 }
 assert.ok(probes>10900)
 sight.update({...clubDance,y:1.683})
 assert.ok(sight.object(-164,-184,112,.617))
 assert.ok(sight.object(-132,-151,120,.53))
})
