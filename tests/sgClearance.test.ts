import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Batch} from '../src/geometry'
import {coachwork} from '../src/coachwork'
import {SuperSport} from '../src/sg/superSport'
import {Coach} from '../src/sg/coach'
import {shell} from '../src/sg/hull'
import {ends} from '../src/sg/fairing'
import {composite,dimensions,tyres,G,streetShell} from '../src/sg/bodies'
import {envelope} from '../src/sg/access'
import {Commuter,footprint,type Course} from '../src/sg/traffic'
import type {Lettering} from '../src/sg/wordmarks'
import {wrap} from '../src/math'

const words={map:{get:()=>[.1,.2,.6,.9]}} as unknown as Lettering
const fleet=[1,2,4,5,6,7,8,14,15,16,17]

function extents(b:Batch){
 const {coords}=b.pack()
 let half=0,width=0,base=0,height=0
 for(let j=0;j<coords.length;j+=5){
  const y=coords[j+1]
  half=Math.max(half,Math.abs(coords[j+2]))
  // Exclude wing mirrors and use the side panels below the beltline.
  if(y<.75)width=Math.max(width,Math.abs(coords[j]))
  base=Math.min(base,y)
  height=Math.max(height,y)
 }
 return {half,width,base,height}
}
function check(id:number,b:Batch,[h,w,t]:number[]){
 const {half,width,base,height}=extents(b)
 assert.ok(Math.abs(half-h)<.037,'bumper '+[id,h,half])
 assert.ok(Math.abs(width-w)<.031,'beam '+[id,w,width])
 if(t!==undefined)assert.ok(height<=t+.012,'roof '+[id,height,t])
 assert.ok(base>=-.001,'wheel well below asphalt '+[id,base])
}
test('the player car collision envelope reaches the rendered bumpers and quarter panels',()=>{
 for(const id of [0,1,2,3,4,5,6,7,12]){
  if(id===0||id===3){
   const c=new Coach(id,words)
   shell(c);ends(c)
   check(id,c.b,envelope(id))
  }else if(id===12)check(id,coachwork(id,new Batch()).shell,envelope(id))
  else check(id,streetShell(dimensions(id),words).b,envelope(id))
 }
})
test('traffic dimensions enclose front and rear lights, with clearance for mirrors',()=>{
 for(const id of fleet)check(id,composite(dimensions(id),words,0),footprint(id))
})
test('both driven axles track the distance even when the rims have different radii',()=>{
 for(const model of [0,3]){
  const car=new SuperSport({u:{}} as any,words,model,0xff3300)
  try{
   for(const travel of [.175,7.18,-17.85]){
    car.pose({wheel:travel/.35,steering:0,speed:travel})
    for(const {hub,i} of car.wheels){
     const rolling=-hub.rotation.x*car.template.axles[i].r
     assert.ok(Math.abs(rolling-travel)<.0001,'mismatch '+[model,i,rolling,travel])
    }
   }
  }finally{car.dispose()}
 }
})

test('hub, outer rim and tread share a steering axis and the same radius at every level',()=>{
 for(const model of fleet){
  const d=dimensions(model)
  let last:number|undefined
  for(let lod=0;lod<3;lod++){
   const b=new Batch()
   tyres(b,d,lod)
   const {coords,tags,indices}=b.pack()
   const materials=new Set<number>()
   let tread=0,face=0,rim=0
   for(let j=0;j<tags.length;j+=4){
    const tag=tags[j+3],i=j/4*5
    materials.add(tag)
    const y=coords[i+1]-d.radius,z=coords[i+2]
    const radius=Math.hypot(y,z-(z<0?d.front:d.back))
    if(tag===G.rolling)tread=Math.max(tread,radius)
    if(tag===G.disk)face=Math.max(face,radius)
    if(tag===G.spoke)rim=Math.max(rim,radius)
   }
   assert.ok([G.disk,G.spoke,G.rolling].every(k=>materials.has(k))&&materials.size===3,'rotating surfaces '+[model,lod])
   assert.ok(Math.abs(tread-d.radius)<.00001)
   assert.ok(face>d.radius*.449&&rim>=face&&rim<d.radius*.855)
   if(last!==undefined)assert.ok(Math.abs(face-last)<.0001,'no diameter jump across levels')
   last=face
   assert.ok(indices.length/3<[3200,1140,510][lod],'wheel budget '+[lod,indices.length/3])
  }
 }
})

test('the road contact patch remains still at rolling speed on every tyre size',()=>{
 for(const id of fleet){
  const r={n:{r:{floor:()=>0}},progress:0,sample(d:number,p:{z:number}){p.z=-d},advance(d:number){this.progress+=d}}
  const car=new Commuter(13,r as unknown as Course,id,0x8020ff)
  const R=dimensions(id).radius
  car.speed=car.desired=16;car.room=100
  for(let j=0;j<60;j++){
   const before=car.wheel,a=car.z
   car.propose(1/60);car.commit(1/60)
   assert.ok(Math.abs(a-car.z-wrap(car.wheel-before)*R)<.00001,'slip '+id)
   const p=car.samplePose(.61)
   assert.ok(Math.abs(a-p.z-wrap(p.wheel-before)*R)<.00001,'sub-frame slip '+id)
  }
 }
})
