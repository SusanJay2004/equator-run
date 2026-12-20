import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist,mix} from '../src/math'
import {position,berth,landing,walkFloor,flights} from '../src/liner'
import {sleeveNear,destinations,sleeves} from '../src/vinyl'
import {DeckRoute,Step,routeLength} from '../src/deckRoute'
import {cleanProfile,readProfile} from '../src/save'
import {Game} from '../src/game'
import {World} from '../src/world'
import {neutral} from '../src/vehicles'
import {Driver} from '../src/vehicles'
import {Purser} from '../src/purser'

function validate(nodes:Step[]){
 assert.ok(nodes.length>1)
 let h=nodes[0].y
 for(let i=1;i<nodes.length;i++){
  const p=nodes[i-1],q=nodes[i],n=Math.ceil(dist(p,q)*3.21)
  for(let j=1;j<=n;j++){
   const a=mix(p,q,j/n)
   if(a.z<882.1)continue
   const y=walkFloor({...a,y:h},a.x,a.z,.389)
   assert.ok(Math.abs(h-y)<.227,'blocked course at '+[a.x-berth.x,a.z-berth.z,h,y])
   h=y
  }
 }
 assert.ok(Math.abs(h-nodes.at(-1)!.y)<.1)
}
test('Deck chart yields continuous routes between all stations, in both directions',()=>{
 const chart=new DeckRoute(),stations=[...destinations.map(d=>d.p),position(-32,0,2),position(49,.317,1),position(31.951,-4.97),position(-17.92,-14,1)]
 for(const q of stations)for(const p of stations){
  if(p===q)continue
  const path=chart.route(p,q)
  validate(path)
  assert.ok(routeLength(path)>=dist(p,q)-.004)
 }
})
test('Rerouting from a mid-flight landing always exits by one end of the stair',()=>{
 const chart=new DeckRoute()
 for(const p of [landing,position(53.831,0,2)]){
  for(const s of flights)for(const a of [.164,.51,.847]){
   const q=position(s.sign*(s.from+(s.to-s.from)*a),s.z,s.level)
   q.y+=a*6
   validate(chart.route(q,p))
  }
 }
})
test('Six physical sleeves are collectible from their frames only once each and survive a save round trip',()=>{
 const g=new Game(new World(),cleanProfile())
 g.arrive(landing)
 const start=g.profile.money
 for(const v of sleeves){
  g.p.move({...v.p,x:v.loc.x-Math.sign(v.a)*.318})
  assert.equal(sleeveNear(g.p),-1)
  g.p.move(v.p)
  g.update(neutral(),1/90)
  assert.equal(sleeveNear(g.p),v.id)
  g.deckSelect(v.id)
  assert.equal(g.deckPin,v.id)
  g.use()
  assert.equal(g.sleeve,v.id)
  assert.equal(g.deckPin,-1)
  const cash=g.profile.money
  g.use()
  assert.equal(g.profile.money,cash)
 }
 assert.equal(g.profile.money-start,1680)
 const fresh=JSON.parse(JSON.stringify(g.profile))
 assert.deepEqual(readProfile(JSON.stringify(fresh)).sleeves,[0,1,2,3,4,5])
 fresh.sleeves=[1,1,-1,6,true,8,3]
 assert.deepEqual(readProfile(JSON.stringify(fresh)).sleeves,[1,3])
 delete fresh.sleeves
 assert.deepEqual(readProfile(JSON.stringify(fresh)).sleeves,[])
})
test('Walk all 182 ordered pairs of deck destinations using ordinary steering, including every landing',()=>{
 const pilot=new Purser(),w=new World(),p=new Driver(landing)
 p.mode='foot'
 for(const [j,b] of destinations.entries())for(const [i,a] of destinations.entries()){
  if(i===j)continue
  p.move(a.p)
  assert.equal(pilot.toggle(p,j,[]),j)
  const k={...neutral(),boost:!!((i+j)%2)}
  let arrived=false
  for(let n=0;n<8100;n++){
   const next=pilot.input(p,k,1/90)
   if(typeof next==='string'){arrived=next==='arrived';break}
   p.update(w,next,.31,1/90)
   assert.ok(!p.drowned)
  }
  assert.ok(arrived&&dist(p,b.p)<.26,a.name+' → '+b.name)
  if(b.slot>=0)assert.equal(sleeveNear(p),b.slot)
  pilot.cancel()
 }
})
test('The purser takes the first missing sleeve and instantly yields to manual movement',()=>{
 const g=new Game(new World());g.arrive(landing)
 g.profile.sleeves=[0,1,2,4]
 g.lead()
 assert.equal(g.deckPin,3)
 g.update(neutral(),1/90)
 assert.ok(g.guide?.active)
 g.update({...neutral(),steer:-1},1/90)
 assert.ok(!g.guide!.active)
 assert.equal(g.deckPin,3)
})
test('A full LAN room arrives in eight separate spots facing the centre of the dance floor',()=>{
 const g=new Game(new World()),spots:{x:number;z:number}[]=[],c=destinations[6].p
 for(let id=0;id<8;id++){
  g.arrive(landing);g.guestId=id;g.deckSelect(6);g.lead()
  for(let i=0;i<6000&&g.guide?.active;i++)g.update({...neutral(),boost:true},1/90)
  const p=g.p
  assert.ok(g.canDance&&g.deckPin===-1&&!g.guide?.active)
  assert.ok((c.x-p.x)*Math.sin(p.yaw)-(c.z-p.z)*Math.cos(p.yaw)>dist(p,c)*.999)
  for(const q of spots)assert.ok(dist(p,q)>.78)
  spots.push({x:p.x,z:p.z})
  g.use();assert.equal(g.dance,1)
 }
})
