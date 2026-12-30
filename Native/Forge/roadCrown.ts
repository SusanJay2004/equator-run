import {openSync,readFileSync,readSync,closeSync,mkdirSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import {Archive,readIndices,decodeTally} from './parcel'
import {fieldReserve} from '../../src/sg/cape'
import {CrownIndex} from './crownRoom'
import {basin} from './sward'

// Run after verandah and meadow. Read the actual baked road volumes so
// mitered corners, custom grade profiles, footbridges and rail all count.
// A separate destination allows a second pass before replacing either pair.
const work=process.env.EQUATOR_WORK!
const dir=join(process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content'),'IsleData','Regions')
const root=process.env.EQUATOR_CROWNS||join(work,'RoadCanopy')
const dest=join(root,'IsleData','Regions')
if(resolve(dest)===resolve(dir))throw Error('Use a separate canopy verification folder')
mkdirSync(dest,{recursive:true})
const verify=process.argv.includes('verify'),dry=process.argv.includes('survey')
const from=(name:string)=>verify&&['forest','turf'].includes(name)?dest:dir
type Row=ReturnType<typeof readIndices>[number]
const rows=(name:string)=>readIndices(readFileSync(join(from(name),name+'.eix')))
function read(name:string,fn:(data:Buffer,t:Row,index:number)=>void){
 const id=openSync(join(from(name),name+'.edb'),'r')
 try{
  let index=0
  for(const t of rows(name)){
   const raw=Buffer.allocUnsafe(t.length)
   if(readSync(id,raw,0,t.length,t.start)!==t.length)throw Error('Tile '+name+' '+t.id)
   const data=inflateSync(raw,{maxOutputLength:t.bytes})
   if(data.length!==t.bytes)throw Error('Bad record '+name)
   fn(data,t,index++)
  }
 }finally{closeSync(id)}
}
const tiles=rows('forest')
const trees=tiles.reduce((n,t)=>n+(t.bytes-20)/24,0)
if(!Number.isInteger(trees)||trees<1)throw Error('Missing forest')
const grove=new CrownIndex(trees)
let runway=0
const species=new Uint8Array(trees)
read('forest',data=>{
 if(decodeTally(data).vertices)throw Error('Forest contains surfaces')
 for(let j=20;j<data.length;j+=24){
  const k=data.readUInt32LE(j+20)
  species[grove.planted]=k
  const x=data.readFloatLE(j),z=data.readFloatLE(j+8)
  grove.plant(x,data.readFloatLE(j+4),z,k,data.readFloatLE(j+12))
  if(fieldReserve(x,z)){grove.clear(grove.planted-1);runway++}
 }
})
if(grove.planted!==trees)throw Error('Forest count')
console.log('Surveying',trees,'planted trees in',tiles.length,'tiles')
let faces=0
// All elevated road types, including raised sections without an explicit
// bridge flag, are routed to road0 by avenues.ts. Other bands hold markings,
// surface roads and underground passages. Bridge is the skywalk layer.
for(const name of ['road0','bridge']){
 read(name,data=>{
  const {vertices,indices}=decodeTally(data)
  const v=new Float32Array(data.buffer,data.byteOffset+20,vertices*7)
  const f=new Uint32Array(data.buffer,data.byteOffset+20+vertices*28,indices)
  for(let j=0;j<indices;j+=3){
   const a=f[j]*7,b=f[j+1]*7,c=f[j+2]*7
   const mat=data[a*4+47],k=data[a*4+43],ny=data.readInt8(a*4+41)
   let thick=.48
   if(name==='road0'){
    if(mat===3){
     if(data[a*4+45]&32)continue
     if(k===12)thick=1.8
     else if(k<6||k===11)thick=1.18
    }else continue
   }else if(mat!==0||Math.abs(ny)<67||![7,10,42,71,132].includes(k))continue
   grove.slab(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],v[c],v[c+1],v[c+2],thick)
   faces++
  }
 })
 console.log(name,faces,'deck faces cumulative')
}
const output=!verify&&!dry
const forest=output?new Archive(dest,'forest'):undefined
let compacted=0,omitted=0,cursor=0,airport=0,roots=0,kept=0
const examples:{x:number,y:number,z:number,before:number,after:number,kind:number}[]=[]
read('forest',(data,t)=>{
 let next=20
 for(let j=20;j<data.length;j+=24,cursor++){
  const scale=data.readFloatLE(j+12),after=grove.size(cursor)
  if(scale!==after){
   const x=data.readFloatLE(j),y=data.readFloatLE(j+4),z=data.readFloatLE(j+8)
   if(Math.hypot(x-15326,z+8177)<1200){
    airport++
    if(examples.length<64)examples.push({x,y,z,before:scale,after,kind:species[cursor]})
   }
   if(!after){omitted++;continue}
   data.writeFloatLE(after,j+12);compacted++
  }
  if(j!==next)data.copy(data,next,j,j+24)
  next+=24;kept++
 }
 data.writeUInt32LE((next-20)/24,16)
 if(next>20)forest?.add(data.subarray(0,next),t.x,t.z,t.range,t.minimum,t.id)
})
forest?.close()
const turf=output?new Archive(dest,'turf'):undefined
cursor=0
read('turf',(data,t,index)=>{
 let next=20
 if(index<tiles.length){
  const row=tiles[index]
  if(row.x!==t.x||row.z!==t.z||row.bytes!==data.length)throw Error('Tree root order mismatch '+index)
  for(let j=20;j<data.length;j+=24,cursor++){
   const scale=grove.size(cursor),kind=data.readUInt32LE(j+20)
   if(kind!==8&&kind!==9)throw Error('Invalid root kind')
   if(!scale)continue
   const r=basin(species[cursor],scale,kind===9)
   if(verify&&Math.abs(data.readFloatLE(j+12)-r)>.0002)throw Error('Stale tree basin '+cursor)
   data.writeFloatLE(r,j+12)
   if(j!==next)data.copy(data,next,j,j+24)
   next+=24;roots++
  }
  data.writeUInt32LE((next-20)/24,16)
 }else next=data.length
 if(next>20)turf?.add(data.subarray(0,next),t.x,t.z,t.range,t.minimum,t.id)
})
turf?.close()
const report={trees,faces,compacted,omitted,kept,airport,roots,runway}
console.log(JSON.stringify(report))
writeFileSync(join(root,verify?'verification.json':dry?'survey.json':'clearance.json'),JSON.stringify({...report,examples},null,2))
if(roots!==kept||kept+omitted!==trees||cursor!==trees||omitted>trees*.08||verify&&(omitted||compacted))throw Error('Clearance validation failed')
