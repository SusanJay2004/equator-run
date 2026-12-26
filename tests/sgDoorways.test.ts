import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {dist,offset,wrap} from '../src/math'
import {addresses,doorsAround,doorAt,doorApproach,placeOf} from '../src/sg/doorways'
import * as lots from '../src/sg/atlas'
import * as avenue from '../src/sg/avenues'
import {houseKind} from '../src/sg/district'

const a=loadCity(),island=new Island(a)
const start=island.p.pose()
test('the starting street has named ground-floor doors with matching interiors',()=>{
 const doors=doorsAround(a,start,92)
 const names=doors.map(d=>d.title)
 console.log('within 92 m',names.length,names.slice(0,12))
 const office=doors.find(d=>d.title==='ROBINSON 77')!
 assert.ok(office.floor>1&&office.height>=20,'the elevator must use the tower above the arcade')
 assert.ok(names.includes('SOLSTICE')&&names.includes('HALO'))
 assert.ok(doors.some(d=>placeOf(d)==='restaurant'||placeOf(d)==='cafe'))
 assert.ok(doors.some(d=>placeOf(d)==='lobby'))
 assert.ok(doors.some(d=>d.kind==='retail'&&d.span>6))
 for(const door of doors){
  assert.ok(Number.isFinite(door.x+door.y+door.z+door.yaw+door.seed))
  assert.ok(door.title.trim().length)
  assert.ok(dist(start,door)<=92)
  const q=doorApproach(door,1.157)
  assert.equal(doorAt(q,[door]),door)
  assert.ok(Math.abs(wrap(q.yaw-door.yaw))>3.13)
  assert.equal(doorAt({...q,y:q.y+3.029},[door]),undefined)
  assert.equal(doorAt({...q,...offset(door,door.yaw,-.831)},[door]),undefined)
 }
 assert.equal(new Set(doors.map(d=>d.id)).size,doors.length)
})
test('traditional terraces, HDB blocks and small residential streets have their own thresholds',()=>{
 const districts=new Map<number,number>()
 let housing=0,total=0
 for(const t of a.towers){
  const ward=houseKind(t)
  if(ward?(districts.get(ward)||0)>72:!(t.form===2&&housing<181))continue
  const group=addresses(a,t)
  if(!group.length)continue
  total+=group.length
  assert.equal(addresses(a,t),group,'geometry and doorway registry share the cached survey')
  if(ward){
   assert.ok(group.every(d=>d.kind==='terrace'))
   districts.set(ward,(districts.get(ward)||0)+group.length)
  }else{
   assert.ok(group.every(d=>d.kind==='residence'&&placeOf(d)==='apartment'))
   housing+=group.length
  }
 }
 console.log('sampled doors',total,housing,Object.fromEntries(districts))
 assert.equal(districts.size,5)
 assert.ok(housing>=180)
})
test('a rear service gap is not a shop and a recessed row stays outside the solid base',()=>{
 const list=doorsAround(a,{x:740,z:-1696},55)
 assert.ok(list.length>32)
 assert.ok(!list.some(d=>d.id.startsWith('walkin-190945695-')&&Math.hypot(d.x-750.78,d.z+1703.25)<.6))
 const fitted=list.find(d=>d.id.startsWith('walkin-190945532-')&&d.yaw<0)
 assert.ok(fitted)
 const p=doorApproach(fitted,.447)
 assert.ok(island.access.stand(p,p.y,.18),'the arcade window must not be behind a solid wall')
})
test('the last door of a return arcade clears the other shop window',()=>{
 const doors=doorsAround(a,{x:-834,z:482},9)
 const door=doors.find(d=>d.title==='永安堂'&&d.id.startsWith('walkin-172769494-'))
 assert.ok(door)
 const corner={x:-833.8,z:485}
 const along=Math.abs((corner.x-door.x)*Math.cos(door.yaw)+(corner.z-door.z)*Math.sin(door.yaw))
 assert.ok(along>2.69,'leave the 2.13m return facade and half a metre for the door')
})
test('the body of a railway pier needs more clearance than its centre',()=>{
 const x=-421.441,z=-118.004
 assert.ok(!a.cell(x,z).towers.some(t=>lots.inShape(x,z,t)))
 assert.ok(lots.nearBuilding(a,x,z,3.18),'a pillar would touch the SOLA shop')
 const p=new Float32Array([190,0,194,0,194,4,190,4])
 const h=new Float32Array([191,1,193,1,193,3,191,3])
 const plot={...lots.bounds(p),points:p,holes:[h]}
 assert.ok(lots.touchesShape(189.6,-.3,.52,plot))
 assert.ok(!lots.touchesShape(189.6,-.3,.49,plot))
 assert.ok(lots.touchesShape(192,2,1.1,plot))
 assert.ok(!lots.touchesShape(192,2,.9,plot))
})
test('quayside bus stop keeps the storefront walkable',()=>{
 const stops=[]
 for(const cell of a.cells.values())for(const p of cell.furniture){
  if(p.kind!==2||dist(p,{x:-420.17,z:-117.77})>16)continue
  const j=avenue.postStreet(island.r,p.x,p.z,p.kind)
  if(!j)continue
  stops.push(avenue.stopPlan(island.r,p,j))
 }
 assert.ok(stops.some(q=>q?.compact),'on a narrow pavement only the boarding pole should stay at the kerb')
})
test('the pavement index can see the centre of a door, but cannot enter it from the back',()=>{
 const group=doorsAround(a,start,35)
 const usable=group.filter(door=>{
  const q=doorApproach(door,1.72),p=island.access.stand(q,q.y,.264)
  if(!p)return false
  const at={...q,...p,yaw:q.yaw}
  return doorAt(at,group,island.mesh)?.id===door.id
 })
 console.log('doors with a clear straight approach',usable.length,'of',group.length)
 assert.ok(usable.length>=6)
})
test('one tenant supplies the entrance, display, products and furnished room',()=>{
 const groups=new Set<string>()
 const cells:Record<string,number[]>={
  cafe:[0,6,20,21,23],restaurant:[0,6,7,16,19],bookshop:[22],gallery:[3,4,17,18],
  fashion:[2,14,15,17],apothecary:[3,10],tech:[5,13,18],lobby:[12],hotel:[12]
 }
 const names=new Map<string,string>()
 const sites=[start,{x:-818,z:503},{x:740,z:-1696},{x:5381,z:-2591},{x:-448,z:-138},{x:-2217,z:-2092}]
 for(const p of sites)for(const door of doorsAround(a,p,162)){
  if(door.kind==='residence')continue
  const room=placeOf(door),glass=door.opening
  groups.add(door.kind+'/'+room)
  if(names.has(door.title))assert.equal(names.get(door.title),room,door.title)
  names.set(door.title,room)
  assert.ok(glass,'missing window for '+door.title)
  assert.ok(cells[room].includes(glass.cell),door.title+' '+room+' '+glass.cell)
  assert.ok(Math.abs(glass.x)+.42<glass.width*.5&&glass.width<door.span,door.id)
  assert.ok(glass.bottom>=0&&glass.bottom<.93&&glass.top>2.33&&glass.inset>0)
 }
 assert.ok(groups.size>18)
 assert.equal(names.get('KOPI LAB'),'cafe')
 assert.equal(names.get('远洋书局'),'bookshop')
 assert.equal(names.get('THE ORCHID'),'hotel')
})

test('facing the opposite shop changes the prompt in a three-metre lane',()=>{
 const list=doorsAround(a,{x:790,z:-1616},10)
 const suri=list.find(d=>d.id==='walkin-190945068-79005.-161577')!
 const pose=doorApproach(suri,1.913)
 assert.equal(doorAt(pose,list)?.title,'SURI')
 assert.equal(doorAt({...pose,yaw:wrap(pose.yaw+Math.PI)},list)?.title,'NAMI')
})
test('a heritage shophouse keeps one painted sign and one tenant on its podium',()=>{
 const list=doorsAround(a,{x:421.63,z:-2787.7},1)
 assert.deepEqual(list.map(d=>d.title),['ROTI PRATA'])
})

test('short building parts inherit the longer shopping front beneath them',()=>{
 const doors=doorsAround(a,{x:-229.68,z:-490.53},1)
 assert.deepEqual(doors.map(d=>d.id),['walkin-46594826--22968.-49053'])
})

test('residential entries avoid active shop bays and tapering mall fronts',()=>{
 for(const [x,z] of [[12524.16,-6773.87],[2351.54,-5666.57],[2340.72,-5568.52],[-93.31,-2110.33]]){
  const d=doorsAround(a,{x,z},1.55)
  assert.equal(d.length,1,d.map(r=>r.id).join(' and '))
  assert.ok(d[0].kind==='retail'||d[0].kind==='arcade')
 }
})

test('each public shop shortcut names one existing street door and one distinct interior',async()=>{
 const {readAddress,locateAddress}=await import('../src/sg/street/address')
 const fixtures=['kopi','noir','south-pier','solstice','bookshop','relay','studio','botanic-63','robinson-77','edge-hotel']
 const seen=new Set<string>()
 for(const k of fixtures){
  const waypoint=readAddress('inside-'+k)!
  assert.equal(waypoint.group,'街边')
  assert.equal(waypoint.mode,'foot')
  const door=locateAddress(a,waypoint)!
  assert.equal(door.title,waypoint.title)
  assert.ok(dist(door,waypoint)<.021)
  assert.equal(locateAddress(a,{...waypoint,x:waypoint.x+16}),undefined)
  assert.equal(locateAddress(a,{...waypoint,title:'wrong name'}),undefined)
  seen.add(placeOf(door))
 }
 assert.equal(seen.size,fixtures.length)
 for(const id of ['inside-','street','botanic','inside-constructor','inside-__proto__','inside-kopi?x=1','inside-0.0','inside-%2F']){
  assert.equal(readAddress(id),undefined)
 }
})
