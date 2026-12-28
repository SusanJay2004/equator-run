import assert from 'node:assert/strict'
import {loadCity} from './read'
import {Island} from '../../src/sg/island'
import {clearLanding} from '../../src/sg/street/landing'
import {addresses,placeOf,roomLabel,type Entrance} from '../../src/sg/doorways'

// Full-terrain check without graphics: every registered address must have a
// dry landing and win over nearby handles. Streaming collision is checked separately
// with street furniture and mission props in the running client.
const a=loadCity(),buildings=new Set<number>(),ids=new Set<string>()
const kinds:Record<string,number>={},rooms:Record<string,number>={}
const handles=new Set<string>()
const near=new Map<number,Entrance[]>(),overlaps:string[]=[]
const key=(x:number,z:number)=>x*100000+z
const island=new Island(a)
const blocked:string[]=[]
let duplicates=0,shared=0
for(const t of a.towers){
 for(const d of addresses(a,t)){
  if(ids.has(d.id)){duplicates++;continue}
  assert.ok(d.title.trim()&&Number.isFinite(d.x+d.y+d.z+d.yaw+d.span+d.floor))
  const position=[d.x,d.z,d.y,Math.sin(d.yaw),Math.cos(d.yaw)].map(p=>Math.round(p*100)).join('/')
  if(handles.has(position))shared++
  handles.add(position)
  // Centimetre-perfect duplicates are not the only hazard. Survey
  // tolerances can put two signs within one standard double door.
  const u=Math.floor(d.x/7),v=Math.floor(d.z/7)
  for(let x=u-1;x<=u+1;x++)for(let z=v-1;z<=v+1;z++){
   for(const p of near.get(key(x,z))??[]){
    if(Math.abs(p.y-d.y)>1.115||(d.x-p.x)**2+(d.z-p.z)**2>2.39)continue
    if(Math.cos(p.yaw-d.yaw)>.83)overlaps.push(d.id+' / '+p.id)
   }
  }
  const at=key(u,v)
  if(!near.has(at))near.set(at,[])
  near.get(at)!.push(d)
  if(!clearLanding(island,d))blocked.push(d.id)
  ids.add(d.id)
  buildings.add(t.id)
  const place=placeOf(d)
  kinds[d.kind]=(kinds[d.kind]??0)+1
  rooms[place]=(rooms[place]??0)+1
 }
}
console.log(JSON.stringify({buildings:buildings.size,doors:ids.size,duplicates,shared,overlaps:overlaps.length,blocked:blocked.length,kinds,rooms}))
assert.deepEqual(Object.keys(rooms).sort(),Object.keys(roomLabel).sort())
assert.equal(Object.keys(kinds).length,4)
assert.equal(duplicates,0)
assert.equal(overlaps.length,0,JSON.stringify(overlaps.slice(0,5)))
assert.equal(blocked.length,0,JSON.stringify(blocked.slice(0,5)))
assert.equal(shared,0,'two buildings offer an entrance on the same handle')
