import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {inShape,type Tower} from '../src/sg/atlas'
import {edges} from '../src/sg/buildings'
import {arcadePlan,duplicatePodium,retailSite,signSpace,trade,type Front} from '../src/sg/shopPlan'
import {merchandise} from '../src/sg/merchandise'
import {linkSources,side,sources,StreetLights} from '../src/sg/lights'

const a=loadCity()
const rows:{t:Tower;p:Front}[]=[]
for(const t of a.towers)if(retailSite(t)){
 edges(t,(x,z,c,s,w,i,k)=>{
  const p=arcadePlan(a,t,x,z,c,s,w,i,k)
  if(p)rows.push({t,p})
 })
}

test('Five lanes, a traversable sidewalk and one podium per tower on Robinson Road',()=>{
 const r=a.distanceToStreet(-412.46,887.10)
 assert.equal(r.road?.name,'Robinson Road')
 assert.equal((r.road!.flags&15),13)
 assert.equal(r.road!.width,16)
 const frontage=(id:number,lo:number)=>rows.find(({t,p})=>t.id===id&&p.span>lo&&Math.abs(p.yaw+1.018)<.024)
 const lobby=frontage(47345028,44)!.p
 assert.equal(lobby.units.length,5)
 assert.equal(lobby.units[2].title,'ROBINSON 77')
 assert.ok(lobby.clearance>1.88)
 const next=frontage(47345029,68)!.p
 assert.equal(next.units[3].title,'71 ROBINSON')
 assert.ok(next.clearance>1.26)
 const lower=a.towers.find(t=>t.id===325793733&&t.arcade===1)!
 assert.ok(duplicatePodium(a,lower))
 assert.ok(!rows.some(({t})=>t===lower))
})
test('Mitres, window returns and merchandise stay inside real parcel boundaries',()=>{
 assert.ok(rows.length>9700)
 assert.ok(rows.filter(({t})=>t.arcade).length>2050)
 let units=0
 const broken=new Set<number>()
 const categories=new Set<number>()
 for(const {t,p} of rows){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  const inside=(x:number,z:number)=>inShape(p.x+x*c-z*s,p.z+x*s+z*c,t)
  assert.ok(p.height>2.71&&p.soffit>=p.height+.8)
  assert.ok(p.depth>=.827)
  let prev=-1
  for(const unit of p.units){
   const {x,width:w,left:l,right:r,interior:k,clearance}=unit
   units++
   assert.equal(k,trade(unit.brand))
   assert.notEqual(k,prev)
   prev=k
   assert.ok(w-l-r>=2.441)
   if(clearance>.42)assert.ok(signSpace(clearance)+.092<clearance)
   for(const f of [.28,.5,.82,1]){
    const x0=x-w*.5+f*l+.022,x1=x+w*.5-f*r-.022
    if(!inside(x0,p.depth*f)||!inside(x1,p.depth*f)||!inside((x0+x1)*.5,p.depth*f))broken.add(t.id)
   }
   if(categories.has(k))continue
   categories.add(k)
   const b=new Batch(),leaves=new Batch()
   merchandise(b,leaves,p,unit)
   const pack=b.pack(true)
   assert.ok(pack.coords.length>100&&pack.coords.every(Number.isFinite))
   assert.ok(pack.indices.every(i=>i*5<pack.coords.length))
  }
 }
 assert.equal(broken.size,0,Array.from(broken).slice(0,10).join('/'))
 assert.ok(units>19800)
 assert.ok(categories.size>=19)
 assert.ok(!categories.has(8)&&!categories.has(9))
})

test('Emitter masks find the same lamp in a different slot, handle corner loss and never wrap',()=>{
 const ids=new Uint32Array(side*side*sources)
 const f=new Float32Array(ids.length*8)
 const at=(x:number,z:number,p=0)=>(z*side+x)*sources+p
 const mask=(x:number,z:number,p=0)=>f[at(x,z,p)*8+7]
 ids[at(1,1)]=81
 ids[at(2,1)]=38
 ids[at(2,1,1)]=81
 ids[at(1,2)]=81
 ids[at(side-1,0)]=63
 ids[at(0,1)]=63
 linkSources(ids,f)
 assert.equal(mask(1,1),2|8)
 assert.equal(mask(2,1,1),1|64)
 assert.equal(mask(1,2),4|32)
 assert.equal(mask(2,1),0)
 assert.equal(mask(side-1,0),0)
 assert.equal(mask(0,1),0)
 ids[at(2,2)]=81
 linkSources(ids,f)
 assert.equal(mask(1,1),2|8|128)
 assert.equal(mask(2,2),1|4|16)
})

test('Rooftop lighting is culled on the ground and restored when the camera ascends',()=>{
 const d={camera:{position:{y:2}},u:{lightTiles:{value:null},lightOrigin:{value:{set(){}}}},time:1}
 const lights=new StreetLights(d as never)
 const closer:(()=>void)[]=[]
 const tile={cleanup:(fn:()=>void)=>closer.push(fn)}
 lights.put(tile as never,4,3,4,9,0xffdbb9,.73)
 for(let i=0;i<8;i++)lights.put(tile as never,5,86+i,5,17,0x4fc2df,3.74)
 const data=(d.u.lightTiles.value! as {image:{data:Float32Array}}).image.data
 const offset=(14*side+14)*sources*8
 lights.update({x:0,z:0})
 assert.equal(data[offset+1],3)
 assert.equal(data[offset+11],0)
 d.camera.position.y=89
 lights.update({x:0,z:0})
 assert.ok(data[offset+1]>=86&&data[offset+1+8*(sources-1)]>=86)
 closer.forEach(remove=>remove())
 lights.update({x:0,z:0})
 assert.ok(data.every(n=>n===0))
 lights.dispose()
})

test('Incremental light clusters equal a complete sort during traffic, camera travel and streaming',()=>{
 const make=()=>{
  const d={camera:{position:{y:2}},u:{lightTiles:{value:null},lightOrigin:{value:{set(){}}}},time:1}
  const lights=new StreetLights(d as never)
  const data=(d.u.lightTiles.value! as {image:{data:Float32Array}}).image.data
  const hooks:(()=>void)[]=[]
  return {d,lights,data,hooks}
 }
 const a=make(),b=make()
 for(let t=0;t<63;t++){
  for(const {d,lights,hooks} of [a,b]){
   d.time+=.052
   d.camera.position.y=t>=52?33:3.13
   const put=(start:number,end:number)=>{
    const tile={cleanup:(fn:()=>void)=>hooks.push(fn)}
    for(let i=start;i<end;i++)lights.put(tile as never,
     (i*73.361)%223-103,i%17,(i*41.53)%84-33,6+i%21,0xf2dfb8-i*11,.63+(i%27)*.037)
   }
   if(!t)put(0,743)
   if(t===9)put(743,944)
   if(t===43)hooks[0]()
   lights.moving.length=0
   if(t%11!==0)for(let j=0;j<47;j++)lights.moving.push({
    x:(j*29.3+t*1.83)%301-141,y:j%3,z:j*4.13%68-24,r:6+j%4,c:0xc2ed10,power:1+j%27*.367
   })
   lights.update({x:t*.717,z:4.125-t*.368},lights===b.lights)
  }
  assert.ok(a.data.every((n,i)=>n===b.data[i]),'cluster mismatch at frame '+t)
 }
 a.lights.dispose();b.lights.dispose()
})
