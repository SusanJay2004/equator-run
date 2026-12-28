import {openSync,closeSync,readSync,readFileSync,readdirSync,read,statSync} from 'node:fs'
import {join} from 'node:path'
import {inflate,inflateSync} from 'node:zlib'
import type {P} from '../../src/math'
import type {Island} from '../../src/sg/island'
import type {Walker} from '../../src/sg/parade'
import {decodeSolid,decodeTrees} from './decode'
import {arrangeTables} from './conversation'

const size=128
const cell=(x:number,z:number)=>x+z*8192
type Tile={
 fd:number,from:number,count:number,bytes:number,
 meta?:Buffer,x0:number,z0:number,x1:number,z1:number
}
type Occupant={x:number,z:number,r:number,people:Walker[]}
const edge=(t:Tile,p:P)=>Math.max(t.x0-p.x,p.x-t.x1,t.z0-p.z,p.z-t.z1)
type Cleanup=()=>void
type Waiting={tile:Tile,gap:number}
/** Native simulation's view of the render archive. Precise solids enter
 * the collision system before the player reaches the streamed street.
 * A teleport must wait for the landing strip; ordinary motion prefetches
 * the next several seconds of travel through asynchronous reads. */
export class Residence{
 private index=new Map<number,Tile[]>()
 private files:number[]=[]
 private population:Occupant[]
 private hosts=new Set<Walker[]>()
 private focus:P={x:Infinity,z:Infinity}
 private stopped=false
 private inflight=new Set<Tile>()
 private pending:Waiting[]=[]
 private ready:{tile:Tile,raw:Buffer}[]=[]
 private origin:P=this.focus
 readonly live=new Map<Tile,Cleanup>()
 vegetation=0
 loads=0
 misses=0
 errors=0
 maxLoad=0
 constructor(readonly i:Island,dir:string,readonly report:(message:string)=>void=console.error){
  const base=join(dir,'Regions')
  this.population=JSON.parse(readFileSync(join(dir,'Hosts.json'),'utf8'))
  for(const group of this.population)arrangeTables(group.people)
  const tables=readdirSync(base).filter(k=>k.endsWith('.epx')).map(k=>k.slice(0,-4))
  if(!tables.length)throw Error('No map collision tables')
  for(const name of [...tables,'forest'])this.scan(join(base,name),name==='forest')
  i.street.hosts=this.hosts
  i.stage=p=>this.arrive(p)
 }
 private scan(path:string,forest:boolean){
  const rows=readFileSync(path+'.eix')
  const nr=rows.readUInt32LE(4)
  if(rows.readUInt32LE(0)!==0x36584745||nr*48+8!==rows.length)throw Error('Damaged index '+path)
  const mask=forest?undefined:readFileSync(path+'.epx')
  if(mask&&(mask.readUInt32LE(0)!==0x36505845||mask.readUInt32LE(4)!==nr||mask.length!==16+mask.readUInt32LE(8)*40))throw Error('Damaged deck '+path)
  const fd=openSync(path+'.edb','r'),total=statSync(path+'.edb').size
  this.files.push(fd)
  let cur=16
  for(let k=0;k<nr;k++){
   const off=8+k*48,x=rows.readFloatLE(off),z=rows.readFloatLE(off+4)
   let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
   const first=cur
   if(mask){
    while(cur<mask.length&&mask.readUInt32LE(cur)===k){
     minX=Math.min(minX,mask.readFloatLE(cur+24))
     minZ=Math.min(minZ,mask.readFloatLE(cur+28))
     maxX=Math.max(maxX,mask.readFloatLE(cur+32))
     maxZ=Math.max(maxZ,mask.readFloatLE(cur+36))
     cur+=40
    }
    if(cur===first)continue
   }else{
    minX=x-132;maxX=x+132;minZ=z-132;maxZ=z+132
   }
   const tile:Tile={x0:minX,x1:maxX,z0:minZ,z1:maxZ,meta:mask?.subarray(first,cur),fd,
    from:Number(rows.readBigUInt64LE(off+32)),count:rows.readUInt32LE(off+40),bytes:rows.readUInt32LE(off+44)}
   if(!Number.isFinite(minX+minZ+maxX+maxZ)||Math.max(Math.abs(minX),Math.abs(maxX),Math.abs(minZ),Math.abs(maxZ))>130000||
     minX>maxX||minZ>maxZ||Math.max(maxX-minX,maxZ-minZ)>8300||tile.bytes>134217728||tile.count<1||
     tile.count>tile.bytes+65536||tile.from+tile.count>total)throw Error('Bad map sector '+path+' '+k)
   for(let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++)for(let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++){
    const id=cell(x,z)
    let list=this.index.get(id)
    if(!list)this.index.set(id,list=[])
    list.push(tile)
   }
  }
  if(mask&&cur!==mask.length)throw Error('Out of order '+path)
 }
 private publish(tile:Tile,raw:Buffer){
  if(this.stopped||this.live.has(tile)||edge(tile,this.origin)>214)return
  const mark=performance.now()
  if(raw.length!==tile.bytes)throw Error('Damaged map chunk')
  const mesh=this.i.mesh
  if(tile.meta){
   const records=decodeSolid(raw,tile.meta)
   const forget=records.map(g=>mesh.packed(g))
   this.live.set(tile,()=>{for(const f of forget)f()})
  }else{
   const trees=decodeTrees(raw)
   const count=trees.length
   this.vegetation+=count
   const remove=mesh.vegetation(trees)
   this.live.set(tile,()=>{this.vegetation-=count;remove()})
  }
  this.maxLoad=Math.max(this.maxLoad,performance.now()-mark)
  this.loads++
 }
 private now(tile:Tile){
  const src=Buffer.allocUnsafe(tile.count)
  if(readSync(tile.fd,src,0,tile.count,tile.from)!==tile.count)throw Error('Short region read')
  this.publish(tile,inflateSync(src,{maxOutputLength:tile.bytes}))
 }
 private scanAhead(p:P,stop:boolean){
  this.focus={x:p.x,z:p.z}
  this.hosts.clear()
  for(const v of this.population)if(Math.hypot(p.x-v.x,p.z-v.z)<v.r+75)this.hosts.add(v.people)
  for(const [tile,remove] of this.live)if(edge(tile,p)>221){
   remove()
   this.live.delete(tile)
  }
  this.pending.length=0
  const seen=new Set<Tile>()
  const ahead=stop?100:168
  for(let z=Math.floor((p.z-ahead)/size);z<=Math.floor((p.z+ahead)/size);z++){
   for(let x=Math.floor((p.x-ahead)/size);x<=Math.floor((p.x+ahead)/size);x++){
    const tiles=this.index.get(cell(x,z))
    if(!tiles)continue
    for(const tile of tiles){
     if(seen.has(tile)||this.live.has(tile))continue
     seen.add(tile)
     const gap=edge(tile,p)
     if(gap>ahead)continue
     if(stop||gap<49){
      this.now(tile)
      if(!stop)this.misses++
     }else if(!this.inflight.has(tile))this.pending.push({tile,gap})
    }
   }
  }
  this.pending.sort((a,b)=>b.gap-a.gap)
 }
 private prefetch(){
  while(!this.stopped&&this.inflight.size<5&&this.pending.length){
   const {tile}=this.pending.pop()!
   if(this.live.has(tile)||this.inflight.has(tile)||edge(tile,this.origin)>204)continue
   this.inflight.add(tile)
   const b=Buffer.allocUnsafe(tile.count)
   const failed=(err:unknown)=>{
    this.inflight.delete(tile)
    this.errors++
    this.report('collision prefetch '+String(err))
   }
   read(tile.fd,b,0,tile.count,tile.from,(err,n)=>{
    if(this.stopped)return
    if(err||n!==b.length){failed(err||'truncated');return}
    inflate(b,{maxOutputLength:tile.bytes},(err,raw)=>{
     if(this.stopped)return
     if(err){failed(err);return}
     this.ready.push({tile,raw})
    })
   })
  }
 }
 arrive(p:P){
  if(!Number.isFinite(p.x+p.z))throw Error('Invalid visit')
  this.origin=p
  this.scanAhead(p,true)
  this.i.mesh.update(p)
  this.focus={x:Infinity,z:Infinity}
 }
 tick(p:P){
  this.origin=p
  const start=performance.now()
  while(this.ready.length){
   const {tile,raw}=this.ready.shift()!
   this.inflight.delete(tile)
   this.publish(tile,raw)
   if(performance.now()-start>1.52)break
  }
  if((p.x-this.focus.x)**2+(p.z-this.focus.z)**2>8**2)this.scanAhead(p,false)
  this.prefetch()
  this.i.mesh.update(p)
 }
 close(){
  this.stopped=true
  this.i.street.hosts=undefined;this.i.stage=undefined
  this.ready.length=0;this.pending.length=0
  for(const remove of this.live.values())remove()
  this.live.clear()
  this.hosts.clear()
  this.index.clear()
  for(const fd of this.files)closeSync(fd)
  this.files.length=0
 }
}
