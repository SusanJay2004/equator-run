import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Studio,type Monuments} from '../../src/sg/atelier'
import {foodRow,courtYard} from '../../src/sg/southern'
import {quayCounters} from '../../src/sg/quayCounters'
import {quaySites} from '../../src/sg/southernPlan'
import {F} from '../../src/sg/fabric'

test('every quay menu has a cook, a solid galley and space to serve without a shop window',()=>{
 const model={r:{},l:{put(){}},w:{name(){}}} as unknown as Monuments
 let total=0
 for(const p of quaySites.filter(p=>p.use==='canopy')){
  const q=new Studio(model,{} as Studio['chunk'])
  foodRow(q,p)
  const cooks=q.people.filter(w=>w.role==='clerk')
  assert.equal(cooks.length,quayCounters.filter(c=>c.site===p.index).length)
  assert.equal(q.g.vertices,0,'boutique wall behind the cook')
  const g=q.b.geometry(),v=g.getAttribute('position'),m=g.getAttribute('surface')
  for(const cook of cooks){
   let hood=0
   for(let k=0;k<v.count;k++){
    const x=v.getX(k)-cook.x,y=v.getY(k),z=v.getZ(k)-cook.z
    if(Math.abs(z)>1.8||Math.abs(x)>1.91)continue
    if(y>2.17&&y<3.27&&m.getX(k)===F.silver)hood++
    if(y>.09&&y<1.978)assert.ok(Math.abs(x)>.414||Math.abs(z)>.332,'fitting intersects attendant')
   }
   assert.ok(hood>6,'missing hood '+p.index)
  }
  total+=cooks.length
  g.dispose()
 }
 assert.equal(total,quayCounters.length)
})

test('pendant lighting reaches diners and the worktop after dusk',()=>{
 const lamps:{x:number;y:number;z:number;r:number;power:number}[]=[]
 const model={r:{},l:{put(_:unknown,x:number,y:number,z:number,r:number,_color:number,power:number){
  lamps.push({x,y,z,r,power})
 }},w:{name(){}}} as unknown as Monuments
 for(const p of quaySites.filter(p=>p.use==='canopy')){
  const q=new Studio(model,{} as Studio['chunk'])
  lamps.length=0
  foodRow(q,p)
  for(const m of quayCounters.filter(l=>l.site===p.index)){
   const lit=(x:number,z:number,y:number)=>lamps.some(l=>l.power>0&&
    Math.hypot(x-l.x,z-l.z,y-l.y)<l.r*.72)
   assert.ok(lit(m.x,m.z-m.side*4.08,1.06),'unlit counter '+m.spot.id)
   for(const s of [-1,1])assert.ok(lit(m.x+s*2.422,m.side*4.862,.77),'unlit table '+m.spot.id)
  }
 }
})

test('players on a break use the long benches and keep the full court clear',()=>{
 const model={r:{},l:{put(){}},w:{name(){}}} as unknown as Monuments
 const guests=new Set<number>()
 for(const p of quaySites.filter(p=>p.use==='court')){
  const q=new Studio(model,{} as Studio['chunk'])
  courtYard(q,p,false)
  assert.ok(q.people.length>=2,'empty court '+p.index)
  for(const visitor of q.people){
   assert.ok(!guests.has(visitor.seed))
   guests.add(visitor.seed)
   assert.ok(visitor.seat&&Math.abs(visitor.seat-.493)<.013)
   assert.ok(Math.abs(visitor.z)>9.65&&Math.cos(visitor.yaw)*Math.sign(visitor.z)>.881)
   assert.ok(q.people.every(w=>w===visitor||Math.hypot(w.x-visitor.x,w.z-visitor.z)>1.067))
  }
 }
})

test('the projected court light is inside a physical fitting, including the covered courts',()=>{
 let count=0
 for(const p of quaySites.filter(p=>p.use==='court')){
  const emitters:number[][]=[]
  const model={r:{},l:{put(_:unknown,x:number,y:number,z:number,r:number){
   if(r>=12.1)emitters.push([x,y,z])
  }},w:{name(){}}} as unknown as Monuments
  const q=new Studio(model,{} as Studio['chunk'])
  courtYard(q,p,false)
  const mesh=q.b.geometry(),v=mesh.getAttribute('position'),m=mesh.getAttribute('surface')
  for(const [x,y,z] of emitters){
   let dx=0,dy=0,dz=0
   for(let j=0;j<v.count;j++)if(m.getX(j)===F.strip){
    const a=v.getX(j)-x,b=v.getY(j)-y,c=v.getZ(j)-z
    if(Math.abs(a)>2.46||Math.abs(b)>.152||Math.abs(c)>.305)continue
    dx|=a>0?1:2;dy|=b>0?1:2;dz|=c>0?1:2
   }
   assert.ok(dx===3&&dy===3&&dz===3,'lamp outside fitting '+[p.index,x,y,z])
   count++
  }
  mesh.dispose()
 }
 assert.equal(count,40)
})
