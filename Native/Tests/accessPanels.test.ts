import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../../src/sg/facialMesh'
import {dimensions,composite} from '../../src/sg/bodies'
import {detailTable} from '../../src/sg/screenDetail'
import type {Lettering} from '../../src/sg/wordmarks'
import type {BatchData} from '../../src/geometry'
import {riders} from '../Forge/riders'
import {trafficShell} from '../Forge/glazing'
import {accessPanels} from '../Forge/accessPanels'

function area(b:BatchData){
 let sum=0
 const {coords:p,indices:t}=b
 for(let i=0;i<t.length;i+=3){
  const a=t[i]*5,j=t[i+1]*5,k=t[i+2]*5
  const x=p[j]-p[a],y=p[j+1]-p[a+1],z=p[j+2]-p[a+2]
  const u=p[k]-p[a],v=p[k+1]-p[a+1],w=p[k+2]-p[a+2]
  sum+=.5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)
 }
 return sum
}
test('hinges split only the panel itself and move its window without taking seats or tyres with it',async()=>{
 await riders()
 detailTable(new Uint8Array(readFileSync('assets/sg/distance.mesh')))
 const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
 const words={map:new Map()} as Lettering
 for(const id of [2,5,1,4,15,16,17,7,6,14,0,3,8])for(let lod=0;lod<=2;lod++){
  const d=dimensions(id),src=composite(d,words,lod,false,faces).pack()
  const mesh=accessPanels(src,d),key=id+' @ '+lod
  if(!lod&&id!==8){
   const {tags,coords}=src
   for(let j=0;j<tags.length/4;j++){
    if(tags[j*4+3]!==24)continue
    const z=coords[j*5+2]
    assert.ok(Math.min(Math.abs(z-d.front),Math.abs(z-d.back))<d.radius+.027,
     key+' rolling tyre material on a fixed panel at '+z)
   }
  }
  assert.ok(Math.abs(area(mesh)-area(src))<.001,key+' changed body area')
  const parts=trafficShell(id,mesh)
  const saved=new Set<number>()
  for(const part of parts){
   const {indices:t,seats:s,tags}=part.mesh
   const moving=new Set<number>()
   for(let j=0;j<t.length;j+=3){
    const m=s![t[j]]
    if(s![t[j+1]]!==m||s![t[j+2]]!==m)assert.fail(key+' straddles hinge')
    if(m>32){
     moving.add(m)
     if([17,18,24].includes(tags[t[j]*4+3]))assert.fail(key+' pulls tyre along')
    }else if(m)saved.add(m)
   }
   if(lod===0)assert.deepEqual([...moving].sort(),id===8?[35,36]:[33,34],key+' '+part.name)
  }
  assert.deepEqual(saved,new Set(src.seats?.filter(v=>!!v)),key+' seats')
 }
})
