import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sapling} from '../Forge/nursery'
import {prop} from '../Forge/prop'
import {mainStem,treeSeed} from '../../src/sg/stems'

test('four tropical crowns retain their trunk pivots at every distance',()=>{
 for(let kind=0;kind<4;kind++){
  const cuts=sapling(kind)
  assert.equal(cuts.length,4)
  let last=Infinity
  for(const lod of cuts){
   const a=lod.parts[0].mesh,b=lod.parts[1].mesh
   assert.ok(a.coords.length&&b.coords.length)
   for(const c of [a,b]){
    assert.ok(c.coords.every(Number.isFinite))
    assert.ok(c.indices.every(i=>i*5<c.coords.length))
   }
   assert.ok(b.tags.every((tag,i)=>i%4!==3||tag===0||tag===1||tag===2&&kind===3&&lod.screen===1||tag===3&&kind!==3&&lod.screen>=.346||tag===4&&kind===0&&lod.screen===1))
   const tris=(a.indices.length+b.indices.length)/3
   assert.ok(tris<last,`${kind} LOD ${lod.screen} ${tris} vs ${last}`)
   last=tris
  }
  const stem=mainStem(kind,treeSeed(kind))
  const trunk=cuts[0].parts[0].mesh.coords
  for(const [start,end,r0,r1] of stem){
   for(const [p,r] of [[start,r0],[end,r1]] as const){
    let found=0
    for(let i=0;i<trunk.length;i+=5){
     const d=Math.hypot(trunk[i]-p[0],trunk[i+1]-p[1],trunk[i+2]-p[2])
     if(Math.abs(d-r)<.016)found++
    }
    assert.ok(found>=5,`trunk alignment ${kind} @ ${p} r=${r}`)
   }
  }
  const {raw,faces}=prop('Tree'+kind,cuts)
  assert.equal(raw.toString('ascii',0,4),'EAS6')
  assert.ok(faces[0]>1500)
  assert.ok(faces[3]<125)
 }
})


test('near trunks carry a continuous wrap, fronds and different silhouettes without moving the collision spine',()=>{
 for(let kind=0;kind<3;kind++){
  const keys=new Set<string>()
  for(let variant=0;variant<3;variant++){
   const cuts=sapling(kind,variant)
   const wood=cuts[0].parts[0].mesh,buds=cuts[0].parts[1].mesh
   const wrap:number[]=[],fronds:number[]=[],bloom:number[]=[]
   for(let i=3;i<wood.tags.length;i+=4)if(wood.tags[i]===234)wrap.push((i-3)/4)
   for(let i=3;i<buds.tags.length;i+=4){
    if(buds.tags[i]===3)fronds.push((i-3)/4)
    if(buds.tags[i]===4)bloom.push((i-3)/4)
   }
   assert.ok(wrap.length>=720,'smooth scanned bark')
   assert.ok(fronds.length>52,'epiphyte fronds')
   if(kind===0)assert.ok(bloom.length>21,'pigeon orchids')
   for(const i of wrap){
    const p=wood.coords.subarray(i*5,i*5+5)
    assert.ok(p[3]>=0 && p[3]<=2 && p[4]>-.4 && p[4]<5)
   }
   assert.ok(Math.max(...wrap.map(j=>wood.coords[j*5+4]))>2.5,'UVs run along the trunk')
   const c=cuts[1].parts[1].mesh.coords
   keys.add(Array.from(c.slice(0,31)).map(x=>x.toFixed(3)).join('/'))
   assert.ok(cuts[3].parts.every(p=>p.mesh.indices.length/3<140))
  }
  assert.equal(keys.size,3)
 }
})

test('crown boughs use longitudinal grain and fern roots contract into the trunk',()=>{
 for(const k of [0,1,2]){
  for(let i=0;i<3;i++){
   const mesh=sapling(k,i)[0].parts[0].mesh
   let arteries=0,roots=0,low=9,high=-9
   for(let j=0;j<mesh.tags.length/4;j++){
    const code=mesh.tags[4*j+3]
    if(code===235)roots++
    if(code===236){
     arteries++
     low=Math.min(low,mesh.coords[j*5+4])
     high=Math.max(high,mesh.coords[j*5+4])
     const n=Math.hypot(...mesh.dirs.slice(j*3,j*3+3))/127
     assert.ok(n>.98&&n<1.02)
    }
   }
   assert.ok(arteries>2800&&high-low>1.68,'bark wrap on scaffold')
   assert.ok(roots>320,'fibrous root mantle')
  }
 }
})

import {crownRadius,crownTop} from '../Forge/crownRoom'
test('buttresses grow out of the bole and all close and far crowns fit the audited road envelopes',()=>{
 for(let k=0;k<4;k++)for(let v=0;v<(k===3?1:3);v++){
  for(const lod of sapling(k,v)){
   let flare=0
   for(const part of lod.parts){
    const {coords:c,tags:t}=part.mesh
    for(let i=0;i<c.length/5;i++){
     const y=c[5*i+1],d=Math.hypot(c[5*i],c[5*i+2])
     assert.ok(d<crownRadius[k]+.0001&&y<crownTop[k]+.0001,'clearance '+[k,v,lod.screen,d,y])
     if(t[4*i+3]===234&&y>=-.14&&y<.19)flare=Math.max(d,flare)
    }
   }
   if(k<3&&lod.screen>=.346)assert.ok(flare>(k===0?.59:.412),'root fluting '+[k,v,lod.screen,flare])
  }
 }
})
