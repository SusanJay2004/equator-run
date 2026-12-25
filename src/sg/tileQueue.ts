import type * as T from 'three'
import {unpack} from '../geometry'
import type {StreetLights} from './lights'
import type {Chunk,Preparation,TileJob} from './stream'
import type {Delivery,DistrictSetup,TilePacket} from './tilePackets'

declare const __SG_TILE_WORKER__:string
const cost=(p:TilePacket)=>p.surfaces.reduce((n,s)=>n+s.batch.coords.byteLength+s.batch.dirs.byteLength+s.batch.tags.byteLength+s.batch.indices.byteLength,0)
const budget=72*1024*1024

/** One producer, one bounded look-ahead, no backlog across island jumps.
 * The main thread owns the current itinerary. At most four old jobs can
 * still be in flight when the driver takes a different exit. */
export class TileQueue implements Preparation{
 private ready=false
 private closed=false
 private pending=false
 private jobs:TileJob[]=[]
 private wants=new Set<string>()
 private packets=new Map<string,TilePacket>()
 private alarm=0
 bytes=0
 delivered=0
 served=0
 constructor(private worker:Worker,private palette:T.Material[],private lights:StreetLights,config:DistrictSetup){
  worker.onmessage=(e:MessageEvent<Delivery|{error:string}>)=>{
   if(this.closed)return
   const v=e.data
   if(v==='ready')this.ready=true
   else if(!Array.isArray(v)){this.fail(v.error);return}
   else{
    this.pending=false
    for(const t of v){
     if(!this.wants.has(t.key)||this.packets.has(t.key))continue
     this.packets.set(t.key,t);this.bytes+=cost(t);this.delivered++
    }
   }
   clearTimeout(this.alarm)
   this.pump()
  }
  worker.onmessageerror=()=>this.fail('Invalid district packet')
  worker.onerror=e=>{e.preventDefault();this.fail(e.message)}
  this.alarm=window.setTimeout(()=>this.fail('Worker startup timed out'),35000)
  worker.postMessage(config)
 }
 private pump(){
  if(this.closed||this.pending||!this.ready)return
  const tasks:TileJob[]=[]
  while(this.jobs.length&&tasks.length<4){
   const job=this.jobs[this.jobs.length-1]
   if(!this.wants.has(job.key)||this.packets.has(job.key)){this.jobs.pop();continue}
   if((job.weight<0||job.weight>2)&&this.bytes>=budget)break
   tasks.push(this.jobs.pop()!)
  }
  if(tasks.length){
   this.pending=true
   this.alarm=window.setTimeout(()=>this.fail('Worker response timed out'),12000)
   this.worker.postMessage(tasks)
  }
 }
 private remove(k:string){
  this.wants.delete(k)
  const p=this.packets.get(k)
  if(p){this.packets.delete(k);this.bytes-=cost(p)}
 }
 plan(jobs:TileJob[]){
  if(this.closed)return
  this.wants=new Set(jobs.map(j=>j.key))
  for(const key of this.packets.keys())if(!this.wants.has(key))this.remove(key)
  this.jobs=jobs.sort((a,b)=>b.weight-a.weight)
  this.pump()
 }
 take(job:TileJob,c:Chunk,force:boolean){
  const p=this.packets.get(job.key)
  if(!p&&!force&&!this.closed&&this.ready&&this.wants.has(job.key))return 'later' as const
  this.remove(job.key)
  if(!p)return 'local' as const
  c.guests=p.guests
  c.blockers(p.walls)
  for(const s of p.surfaces){
   c.attach(unpack(s.batch),this.palette[s.material],s.layer,s.order,s.custom,s.range,s.counts)
  }
  for(const b of p.bulbs)this.lights.put(c,b.x,b.y,b.z,b.r,b.c,b.power)
  this.served++
  if(this.jobs.length)this.pump()
  return 'ready' as const
 }
 private fail(why:string){
  if(this.closed)return
  console.warn('Building districts on the main thread.',why)
  this.close()
 }
 close(){
  this.closed=true
  clearTimeout(this.alarm)
  this.worker.terminate()
  this.jobs.length=0;this.wants.clear();this.packets.clear()
  this.bytes=0
 }
}

export function background(config:DistrictSetup,palette:T.Material[],lights:StreetLights){
 if(typeof __SG_TILE_WORKER__==='undefined'||typeof Worker==='undefined')return
 const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory
 if((memory||8)<=4||(navigator.hardwareConcurrency||8)<=4||matchMedia('(pointer:coarse)').matches)return
 const link=URL.createObjectURL(new Blob([__SG_TILE_WORKER__],{type:'text/javascript'}))
 try{
  return new TileQueue(new Worker(link,{name:'equator-streets'}),palette,lights,config)
 }catch{
  return undefined
 }finally{URL.revokeObjectURL(link)}
}
