import {openSync,readFileSync,readSync,closeSync,mkdirSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import {Archive,readIndices,decodeTally} from './parcel'
import {BoleIndex} from './clearance'

// Offline clearance pass on the actual packed, transformed surfaces,
// including overhead promenades and built-in transit shelters.
// The revised forest volume is read by both FCanopy and Residence.
const work=process.env.EQUATOR_WORK!
const dir=join(process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content'),'IsleData','Regions')
const dest=join(process.env.EQUATOR_PRUNING||join(work,'CleanGrove'),'IsleData','Regions')
if(resolve(dir)===resolve(dest))throw Error('Use a separate staging folder for clearance')
mkdirSync(dest,{recursive:true})
const groups=['bridge','site','street','lobby','display','plaza','shop','tower1','road0','road1','road2','pier','roofs']
type Roof=ReturnType<typeof readIndices>[number]
const forest=readIndices(readFileSync(join(dir,'forest.eix')))
const n=forest.reduce((sum,t)=>sum+(t.bytes-20)/24,0)
if(n<1||!Number.isInteger(n))throw Error('Forest must be an instance volume')
const grove=new BoleIndex(n)
function each(name:string,fn:(packet:Buffer,row:Roof)=>void){
 const rows=readIndices(readFileSync(join(dir,name+'.eix')))
 const id=openSync(join(dir,name+'.edb'),'r')
 try{
  for(const r of rows){
   const buf=Buffer.allocUnsafe(r.length)
   if(readSync(id,buf,0,r.length,r.start)!==r.length)throw Error('Damaged sector '+r.id)
   const packet=inflateSync(buf,{maxOutputLength:r.bytes})
   if(packet.length!==r.bytes)throw Error('Damaged record '+r.id)
   fn(packet,r)
  }
 }finally{closeSync(id)}
}
each('forest',data=>{
 if(decodeTally(data).vertices)throw Error('Unexpected tree mesh')
 for(let p=20;p<data.length;p+=24)
  grove.add(data.readFloatLE(p),data.readFloatLE(p+4),data.readFloatLE(p+8),data.readFloatLE(p+12),data.readUInt32LE(p+20))
})
if(grove.planted!==n)throw Error('Forest size')
console.log('Standing trees',grove.planted)
const causes:Record<string,number>={}
for(let i=0;i<groups.length;i++){
 const stamp=performance.now(),from=grove.removed
 let count=0
 each(groups[i],data=>{
  const {vertices,indices}=decodeTally(data)
  const v=new Float32Array(data.buffer,data.byteOffset+20,vertices*7)
  const f=new Uint32Array(data.buffer,data.byteOffset+20+vertices*28,indices)
  for(let j=0;j<indices;j+=3){
   const a=f[j]*7,b=f[j+1]*7,c=f[j+2]*7
   const mat=data[a*4+47],style=data[a*4+43]
   if(mat===2||mat===5||mat===6||mat===0&&(style===23||style===39||style===133))continue
   // Buildings may exceed 200 m. Street crowns in this bake cannot.
   if(v[a+1]>198&&v[b+1]>198&&v[c+1]>198)continue
   grove.test(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],v[c],v[c+1],v[c+2],i+1)
   count++
  }
 })
 causes[groups[i]]=grove.removed-from
 console.log(groups[i],count,'faces',causes[groups[i]],'contacts',Math.round((performance.now()-stamp)*.001),'s')
}
if(grove.removed>n*.2)throw Error('Unexpected number of planted stems in built volumes')
const updated=new Archive(dest,'forest')
const cases=[[ -18747,-6402],[-1243,1175],[-418.5,877],[-8750,-2062]]
const checked:any[]=[]
let index=0,accepted=0
each('forest',(data,t)=>{
 let cursor=20
 for(let p=20;p<data.length;p+=24,index++){
  const x=data.readFloatLE(p),z=data.readFloatLE(p+8)
  for(const [a,b] of cases)if(Math.abs(x-a)<1.35&&Math.abs(z-b)<1.35)checked.push({x,z,reason:groups[grove.cause[index+1]-1]||'clear'})
  if(grove.hidden(index))continue
  if(cursor!==p)data.copy(data,cursor,p,p+24)
  cursor+=24
  accepted++
 }
 if(cursor===20)return
 data.writeUInt32LE((cursor-20)/24,16)
 updated.add(data.subarray(0,cursor),t.x,t.z,t.range,t.minimum,t.id)
})
if(accepted+grove.removed!==n)throw Error('Position count')
updated.close()
const report={n,accepted,removed:grove.removed,causes,checked}
writeFileSync(join(dest,'..','..','clearance.json'),JSON.stringify(report,null,2))
console.log(report)
