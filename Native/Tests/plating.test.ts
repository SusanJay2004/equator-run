import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {RNG} from '../../src/math'
import {showDish} from '../../src/counterFood'
import {stallDish} from '../../src/sg/bazaar'
import {bazaarMenus} from '../../src/sg/islandGuide'
import {plates} from '../../src/nightMenu'

function cook(i:number,hall=false,seed=4211){
 const b=new Batch(),r=new RNG(seed)
 if(hall)showDish(b,0,0,0,i,r)
 else stallDish(b,i,0,0,0,r)
 return b.pack()
}
test('Coconut rice and sliced chicken rice have their own plating and the hawker displays fit the counter',()=>{
 const signature=(i:number)=>Array.from(cook(i).tags.slice(0,512)).join(',')+'-'+cook(i).indices.length
 assert.notEqual(signature(3),signature(6))
 assert.equal(new Set(bazaarMenus.map((_,i)=>signature(i))).size,8)
})
test('dishes sit on the work top, do not hit adjacent servings and keep their own material cues',()=>{
 for(const hall of [false,true])for(let i=0;i<(hall?plates:bazaarMenus).length;i++){
  const label=hall?plates[i][0]:bazaarMenus[i].dish
  const {coords,tags,indices}=cook(i,hall)
  let floor=1,top=-1,width=0,depth=0
  const mats=new Set<number>(),colour=new Set<number>()
  for(let k=0;k<coords.length;k+=5){
   const j=k/5*4
   mats.add(tags[j+3])
   colour.add(tags[j]*65536+tags[j+1]*256+tags[j+2])
   width=Math.max(width,Math.abs(coords[k]))
   depth=Math.max(depth,Math.abs(coords[k+2]))
   floor=Math.min(floor,coords[k+1])
   top=Math.max(top,coords[k+1])
  }
  assert.ok(floor>=-.001&&floor<.003,label+' base '+floor)
  assert.ok(top>.05&&top<.335&&width<.246&&depth<.212,label+' extents '+[top,width,depth])
  assert.ok(mats.has(244)||mats.has(245)||mats.has(246),label+' has no food surface')
  assert.ok(colour.size>=6,label+' has too few ingredients')
  assert.ok(indices.length<=3*2800,label+' has '+indices.length/3+' triangles')
 }
})

test('sliced chicken and rice keep a rounded silhouette and varied pieces at the counter',()=>{
 const {coords:v,tags:t}=cook(3)
 const levels=new Set<number>(),greens=new Set<number>()
 for(let j=0;j<v.length/5;j++){
  const y=v[j*5+1],surface=t[4*j+3]
  if(surface===244&&y>.068)levels.add(Math.round(y*10000))
  if(surface===247&&Math.abs(y-.0245)<.0002)greens.add(Math.round(v[j*5]*100000))
 }
 assert.ok(greens.size>=15,'cucumber edge steps '+greens.size)
 assert.ok(levels.size>=17,'dome detail '+levels.size)
})
