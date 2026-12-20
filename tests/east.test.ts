import {test} from 'node:test'
import assert from 'node:assert/strict'
import {height,roadPose,water,World} from '../src/world'
import {abs,dist,dist2,polyLength} from '../src/math'
import {Traffic} from '../src/traffic'
import {coachModel} from '../src/line'
import {bikeModel,Driver,neutral} from '../src/vehicles'
import {avenues,crossings,eastPier,eastRoads,eastSpan,eastStreet,eastX,highFeet,inEast,koonZ,lowFeet,precincts} from '../src/katong'
import {Game} from '../src/game'
import {marketRows,tablePlaces,fairPeople} from '../src/nightOut'
import {pasar,peony,rivoli,town,extent,partyFront,postPitch,lineAt} from '../src/townPlan'
import {eastLife} from '../src/eastLife'
import {overnight,eastShelter,gate,houseAt,koonLane,point,terraceAt,terraces,threshold} from '../src/eastLots'

const w=new World()
const bridges=w.road.edges.filter(e=>e.kind===6||e.kind===7)
test('All 30 eastern road nodes have a named connection and a continuous mainland route',()=>{
 assert.equal(precincts.length,20)
 assert.equal(bridges.length,2)
 const set=w.road.nodes.filter(n=>n.x>=eastX)
 assert.equal(set.length,avenues.length*crossings.length)
 for(const n of set){
  assert.ok(inEast(n.x,n.z))
  assert.ok(!water(n.x,n.z)&&!w.inside(n,8.24))
  assert.ok(n.links.every(e=>eastStreet(e)?.[0]))
  const id=n.z<78?0:1
  const p={x:908,z:id===0?-110:275}
  const result=w.road.route(p,n)
  assert.ok(result.length>2)
  assert.ok(dist(result.at(-1)!,n)<1.1)
  assert.ok(result.some(q=>q.x===1554&&(-110===q.z||q.z===275)))
  assert.ok(polyLength(result)<2820)
 }
 assert.ok(bridges.every(e=>eastStreet(e)===eastRoads[e.kind===6?10:11]))
})
test('Both bridges carry cars, bikes and the long wheelbase bus in both directions without hitting the sea',()=>{
 for(const e of bridges){
  const peak=e.kind===6?14.72:8.15
  assert.ok(abs(height(e,.5)-peak)<.001)
  for(let i=0;i<101;i++){
   const t=i/100,q=roadPose(e,t)
   assert.ok(abs(height(e,t)-eastSpan(t,e.kind===6))<1e-6)
   assert.ok(abs(q.y-w.ground(q))<.005)
  }
  for(const f of [false,true])for(const model of [0,bikeModel,coachModel]){
   const p=new Driver(roadPose(e,.012,f,model===coachModel?6.35:2.48))
   p.model=model
   let high=0,step=0
   for(;step<60*58&&p.odometer<e.length+6;step++){
    p.update(w,{...neutral(),gas:1},.75,1/60)
    assert.ok(!p.drowned)
    assert.ok(!p.air&&p.impact<.001)
    high=Math.max(p.y,high)
   }
   assert.ok(abs(high-peak)<.01)
   assert.ok(abs(p.y)<.076)
   assert.ok(dist(p,f?e.b:e.a)<21)
  }
 }
})
test('The strait admits a boat under both decks and stops it at each row of piers',()=>{
 for(const [list,z] of [[highFeet,-110],[lowFeet,275]] as const){
  for(const x of list){
   assert.ok(eastPier({x,z}))
   const p=new Driver({x,z:z-53,y:-1.69,yaw:Math.PI});p.mode='boat'
   for(let i=0;i<9*60;i++)p.update(w,{...neutral(),gas:1},0,1/60)
   assert.ok(p.z>z-25&&p.z<z-12)
  }
 }
 const p=new Driver({x:1327,z:-215,y:-1.69,yaw:Math.PI})
 p.mode='boat'
 for(let i=0;i<60*22;i++){
  p.update(w,{...neutral(),gas:1},0,1/60)
  assert.ok(!p.drowned)
 }
 assert.ok(p.z>400)
})
test('All forty numbered gardens have a continuous walking line and the six open rooms have a physical back counter',()=>{
 let open=0
 for(const a of terraces){
  const from=point(a,0,gate-a.face-1.11),yaw=a.yaw+Math.PI
  assert.equal(houseAt(a.n),a)
  assert.equal(terraceAt(a),a)
  assert.ok(!eastShelter(from))
  assert.ok(eastShelter(point(a,0,-1.39)))
  assert.ok(!eastShelter(a,5.13))
  const p=new Driver({...from,yaw,y:w.ground(from)})
  p.mode='foot'
  let last=p.y
  for(let i=0;i<60*3.9;i++){
   p.update(w,{...neutral(),gas:1,view:yaw},0,1/60)
   assert.ok(!p.drowned&&abs(p.y-last)<.169)
   last=p.y
  }
  assert.ok(abs(p.y-threshold)<.01)
  if(a.open){
   open++
   assert.ok(dist2(p,point(a,0,5.131))<.04,'counter '+a.n)
  }else assert.ok(dist2(p,point(a,0,-.516))<.04,'door '+a.n)
  for(let i=0;i<60*4.2;i++)p.update(w,{...neutral(),gas:1,view:a.yaw},0,1/60)
  assert.ok((p.z-koonZ)*a.s<gate-.42&&p.y<=.14)
 }
 assert.equal(terraces.length,40)
 assert.equal(open,6)
})
test('The map leads visitors in from all four roads via the front gate, also when exiting',()=>{
 const front=point(houseAt(13),0,2.62)
 for(const n of [{x:1740,z:121},{x:1837,z:275},{x:1934,z:185},{x:1837,z:78}]){
  for(const path of [w.road.route(n,front),w.road.route(front,n)]){
   assert.ok(path.some(p=>p.x===front.x&&p.z===koonZ))
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    assert.ok(a.x===b.x||a.z===b.z)
    const steps=Math.ceil(dist(a,b)/.25)
    for(let j=0;j<=steps;j++){
     const q={x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps}
     assert.ok(w.canStand(q,.39))
    }
   }
  }
 }
})

test('The promenade, courtyard customers and shopkeepers stay clear of trunks, party walls, counter tops and raised curbs',()=>{
 let outdoors=0,doors=0,indoors=0,bags=0
 for(let i=0;i<1200;i++){
  const t=i*.33
  const eye={x:1837,z:koonZ}
  eastLife(eye,130,t,i%2===0?9.4:19.75,i%5===0?.8:.09,p=>{
   assert.ok(!w.inside(p,.335,p.y),'shopper '+p.seed+' at '+t)
   assert.ok(abs(p.y-w.ground(p))<.029)
   if(p.bag)bags++
   if(p.cover){
    assert.ok(eastShelter(p,p.y))
    if(abs(p.z-koonZ)>13.14)indoors++
    else doors++
   }else outdoors++
  })
 }
 assert.ok(outdoors>40000&&indoors>7000&&doors>1500&&bags>5000)
})
test('The player can enter, move and exit every motorbike and car parked on Koon Seng Road',()=>{
 const g=new Game(w),p=g.p
 for(const q of overnight){
  const count=g.parked.length
  p.move({...q,z:koonZ,y:.023});p.mode='foot'
  g.toggleVehicle()
  assert.equal(p.mode,'car')
  assert.equal(p.model,q.model)
  assert.equal(g.parked.length,count-1)
  for(let i=0;i<80;i++)p.update(w,{...neutral(),gas:i<49?.84:0,brake:i>=49},0,1/60)
  assert.ok(dist(p,q)>1&&!p.drowned&&p.durability===100)
  g.toggleVehicle()
  assert.equal(p.mode,'foot')
  assert.ok(w.canStand(p,.38))
  assert.equal(g.parked.length,count)
 }
})

test('People can approach every lobby poster and the craft table on foot from the pavement',()=>{
 for(const c of [peony,rivoli]){
  const xs=c===rivoli?[-6.727,0,6.727]:[0]
  for(const x of xs){
   const from=lineAt(c,x,-29.804),yaw=c.yaw+Math.PI
   const p=new Driver({...from,yaw,y:w.ground(from)});p.mode='foot'
   const stop=c===rivoli?lineAt(c,x,-9.009):lineAt(c,x,-.602)
   let drops=0
   for(let k=0;k<60*7.4;k++){
    p.update(w,{...neutral(),gas:1,view:yaw},.94,1/60)
    if(eastShelter(p,p.y))drops++
    assert.ok(!p.drowned)
   }
   assert.ok(drops>155)
   assert.ok(dist(p,stop)<.12)
   for(let k=0;k<60*7.42;k++)p.update(w,{...neutral(),gas:1,view:c.yaw},.92,1/60)
   assert.ok(!eastShelter(p,p.y))
   assert.ok(!p.drowned)
  }
 }
})

test('Continuous five-foot ways give every shop an accessible, dry frontage and a clear route to the kerb',()=>{
 const blocks:{x:number;z:number;w:number;d:number}[]=[]
 let shops=0,lanes=0,distance=0
 for(const {p,flats,strips,centres} of town){
  const volumes=[...flats,...centres,...strips.map(s=>({...s,...partyFront(s)}))]
  for(const v of volumes){
   const b=extent(v)
   const l=b.x-b.w*.5,t=b.z-b.d*.5
   assert.ok(l>p.l+4.999&&l+b.w<p.r-4.999&&t>p.t+4.999&&t+b.d<p.b-4.999)
   for(const a of blocks){
    assert.ok(abs(a.x-b.x)>(a.w+b.w)*.5+2.4||abs(a.z-b.z)>(a.d+b.d)*.5+2.4)
   }
   blocks.push(b)
  }
  for(const row of strips){
   for(const y of [1.381,2.123,2.763])for(let x=-row.w*.5+.31;x<row.w*.5-.31;x+=.18){
    const q=lineAt(row,x,y)
    assert.ok(eastShelter(q))
    assert.ok(w.canStand(q,.433))
    assert.ok(abs(w.ground(q)-.14)<.01)
   }
   for(let i=0;i<row.count;i++){
    const centre=postPitch(row)*(i+.5-row.count/2)
    const door=lineAt(row,centre,3.179)
    assert.ok(eastShelter(door))
    assert.ok(!eastShelter(lineAt(row,centre,-2)))
    for(let z=3.212;z> -4.433;z-=.119)assert.ok(w.canStand(lineAt(row,centre,z),.397))
    shops++
   }
   distance+=row.w;lanes++
  }
 }
 assert.equal(lanes,32);assert.equal(shops,315)
 assert.ok(distance>2700)
})

test('At dinner the moving queue stays clear of stalls, the cook has elbow room and all sixteen pickup positions are reachable',()=>{
 let total=0,sat=0
 for(let i=0;i<343;i++){
  fairPeople(pasar,104,i*.576,20,p=>{
   assert.ok(eastShelter(p,p.y))
   if(p.sit){
    assert.ok(tablePlaces.some(a=>dist2(p,a)<1.204**2))
    sat++
   }else assert.ok(!w.inside(p,.369,.14))
   total++
  })
 }
 assert.ok(total>4e4&&sat>13e3)
 const menu=new Set()
 for(const q of marketRows){
  menu.add(q.dish)
  assert.ok(w.canStand(q.receipt,.55))
  assert.ok(w.canStand(q.chef,.382))
  const at=lineAt(pasar,q.s*7.045,q.z)
  for(let i=0;i<20;i++)assert.ok(w.canStand({x:at.x+(q.receipt.x-at.x)*i/20,z:at.z+(q.receipt.z-at.z)*i/20},.42))
 }
 for(let i=-43;i<43;i+=.25)assert.ok(w.canStand(lineAt(pasar,0,i),1.479))
 assert.equal(marketRows.length,16)
 assert.equal(menu.size,6)
})

test('Both carriageways on Koon Seng Road are smooth and a police dispatch can reach the district',()=>{
 for(const s of [1,-1])for(let x=1750;x<1924;x+=.416){
  const q={x,z:koonZ+2.32*s}
  assert.ok(koonLane(q))
  assert.ok(w.canStand(q,1.68))
  assert.ok(abs(w.ground(q)-.023)<.001)
 }
 const p=new Driver({x:1740,y:0,z:koonZ,yaw:0}),t=new Traffic(w)
 t.update(.033,24,p,0,()=>{})
 t.update(.033,24.033,p,4,()=>{})
 assert.ok(t.police.some(c=>c.x>eastX&&dist2(c,p)<272**2))
})
