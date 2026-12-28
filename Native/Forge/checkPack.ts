import {closeSync,openSync,readFileSync,readSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {decodeTally,readIndices} from './parcel'
import {strict as assert} from 'node:assert'
const work=process.env.EQUATOR_WORK!
const base=process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content')
const dir=join(base,'IsleData','Regions')
const input=process.argv.slice(2)
const groups=input.length?input:readdirSync(dir).filter(f=>f.endsWith('.eix')).map(n=>n.slice(0,-4))
const report:any[]=[]
const stats={groups:0,tiles:0,tris:0,trees:0,fittings:0,grass:0,roots:0,bulbs:0,packed:0,bytes:0}
for(const name of groups){
 const rows=readIndices(readFileSync(join(dir,name+'.eix')))
 const file=join(dir,name+'.edb')
 const fd=openSync(file,'r')
 const group={name,count:rows.length,raw:0,packed:0,tris:0,lights:0,plants:0,fittings:0,grass:0,roots:0,largest:0,furthest:0,uvMax:0,offsets:0}
 const blocks=new Set<number>()
 try{
 for(const r of rows){
  assert.ok(!blocks.has(r.id),'duplicate '+name+' '+r.id)
  blocks.add(r.id)
  assert.ok(r.minimum>=0&&r.range[0]>0&&r.range.every(Number.isFinite))
  assert.equal(group.packed,r.start)
  const buffer=Buffer.allocUnsafe(r.length)
  assert.equal(readSync(fd,buffer,0,r.length,r.start),r.length)
  const data=inflateSync(buffer)
  assert.equal(data.length,r.bytes)
  const {vertices,indices,lights,trees}=decodeTally(data)
  const first=20+28*vertices
  const u=new Uint32Array(data.buffer,data.byteOffset+first,indices)
  for(let k=0;k<indices;k++)if(u[k]>=vertices)throw Error('Index '+r.id+' '+k)
  const v=new Float32Array(data.buffer,data.byteOffset+20,7*vertices)
  let large=0
  for(let k=0;k<vertices*7;k+=7){
   if(!Number.isFinite(v[k]+v[k+1]+v[k+2]+v[k+3]+v[k+4]))throw Error('nonfinite '+name+' '+r.id)
   large=Math.max(large,Math.abs(v[k]-r.x),Math.abs(v[k+2]-r.z))
   group.uvMax=Math.max(group.uvMax,Math.abs(v[k+3]),Math.abs(v[k+4]))
  }
  if(large>r.range[3]*1.42)group.offsets++
  group.furthest=Math.max(group.furthest,large)
  group.packed+=r.length;group.raw+=r.bytes;group.tris+=indices/3
  if(trees){
   assert.ok(name==='street'||name==='forest'||name==='turf','unexpected instance layer '+name)
   for(let p=data.length-trees*24;p<data.length;p+=24){
    for(let j=0;j<5;j++)assert.ok(Number.isFinite(data.readFloatLE(p+4*j)))
    const scale=data.readFloatLE(p+12)
    const kind=data.readUInt32LE(p+20)
    if(name==='street')assert.ok(scale>=.5&&scale<=1.6&&kind<12)
    else if(name==='turf'){
     if(kind===8||kind===9){assert.ok(scale>.1&&scale<4);group.roots++}
     else {assert.ok(Math.abs(scale)<.321&&Math.abs(data.readFloatLE(p+16))<.321&&kind<8);group.grass++}
    }else assert.ok(scale>0&&kind<4)
   }
  }
  group.lights+=lights
  if(name==='street')group.fittings+=trees
  else if(name==='forest')group.plants+=trees
  group.largest=Math.max(group.largest,r.bytes)
 }
 assert.equal(group.packed,statSync(file).size)
 }finally{closeSync(fd)}
 console.log(name,rows.length,'tiles',group.tris,'tri',group.plants,'trees',group.fittings,'fittings',group.lights,'lights','offsets',group.offsets)
 stats.grass+=group.grass;stats.roots+=group.roots
 stats.groups++;stats.tiles+=rows.length;stats.tris+=group.tris;stats.trees+=group.plants;stats.fittings+=group.fittings;stats.bulbs+=group.lights;stats.packed+=group.packed;stats.bytes+=group.raw
 report.push(group)
}
if(!input.length)assert.equal(stats.roots,stats.trees,'tree base parity')
console.log(stats)
writeFileSync(join(work,'audit-'+(input[0]||'isle')+'.json'),JSON.stringify({stats,report},null,2))
