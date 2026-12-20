import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,type BufferGeometry} from 'three'
import {coachwork} from '../src/coachwork'
import {separate} from '../src/separate'
import {CabTrip} from '../src/cab'
import {World} from '../src/world'

function area(g:BufferGeometry,inside=false){
 const a=new Vector3(),b=new Vector3(),c=new Vector3()
 const p=g.attributes.position,index=g.index!.array
 let sum=0
 for(let i=0;i<index.length;i+=3){
  a.fromBufferAttribute(p,index[i])
  b.fromBufferAttribute(p,index[i+1])
  c.fromBufferAttribute(p,index[i+2])
  if(inside)for(const v of [a,b,c]){
   assert.ok(v.x<=-.67599&&v.z>=-.84701&&v.z<=.09101&&v.y>=.29399&&v.y<=1.39501)
  }
  sum+=b.sub(a).cross(c.sub(a)).length()*.5
 }
 return sum
}

const taxi=coachwork(5)
for(const kind of ['shell','glass'] as const)test('The left front door conserves the '+kind+' surface through the cut',t=>{
 const src=taxi[kind].geometry(true),{fixed,moving}=separate(src)
 const total=area(src),paint=area(fixed),panel=area(moving,true)
 assert.ok(panel>.10&&panel<total*.45)
 assert.ok(Math.abs(paint+panel-total)<total*1e-6)
 for(const name of Object.keys(src.attributes)){
  const attr=fixed.getAttribute(name)
  assert.equal(attr,moving.getAttribute(name))
  assert.equal(attr.count,fixed.attributes.position.count)
  assert.ok(attr.array.every(Number.isFinite))
 }
 t.diagnostic(kind+' · '+total.toFixed(3)+' m² including '+panel.toFixed(3)+' m² on the hinge')
})

test('Both sequences close the door before the meter runs',()=>{
 const c=new CabTrip(0,new World())
 for(let i=0;i<=387;i++){
  c.phase='board'
  c.t=i/100
  const amount=c.door
  if(i<142||i>=376)assert.equal(amount,0)
  if(i>=193&&i<=321)assert.equal(amount,1)
  c.phase='leave'
  c.t=3.87-c.t
  assert.ok(Math.abs(amount-c.door)<1e-12)
  c.phase='ride'
  assert.equal(c.door,0)
 }
})
