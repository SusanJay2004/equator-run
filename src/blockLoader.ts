import {bakeBlock,BlockData} from './blockData'
import {packetCount} from './katong'
import {unpack} from './geometry'
import type {Greenery} from './greenery'
import type {Scenery} from './roads'
import {SHADE} from './render'
import type {World} from './world'
import type {Cast} from './cast'

declare const __STREET_WORKER__:string
type Progress=(done:number,total:number)=>void
const breathe=()=>new Promise<void>(ok=>setTimeout(ok,0))

// Results are installed in block order for deterministic geometry, shadows,
// light accumulation and draw order, regardless of which CPU finished first.
export class BlockLoader{
 private packets:(BlockData|undefined)[]
 private count=0
 private active:Worker[]=[]
 private url=''
 private background:Promise<void>
 workers=0
 completedInWorkers=0
 constructor(private world:World,private progress:Progress){
  this.packets=new Array(packetCount(world))
  this.background=this.run()
 }
 private async run(){
  if(typeof Worker==='undefined'||typeof __STREET_WORKER__==='undefined')return
  const cores=navigator.hardwareConcurrency||2
  const ram=(navigator as Navigator & {deviceMemory?:number}).deviceMemory||4
  this.workers=Math.min(ram<=2?1:ram<=4?2:4,Math.max(1,Math.floor(cores/2)))
  const groups:number[][]=Array.from({length:this.workers},()=>[])
  for(let i=0;i<this.packets.length;i++)groups[i%this.workers].push(i)
  try{
   this.url=URL.createObjectURL(new Blob([__STREET_WORKER__],{type:'text/javascript'}))
   await Promise.all(groups.map(ids=>this.lane(ids)))
  }catch{
   // Blob workers can be unavailable on restricted or local browsers.
   // Retain successful packets. The main thread fills only missing streets.
  }finally{this.close()}
 }
 private lane(ids:number[]){
  return new Promise<void>((done,fail)=>{
   const worker=new Worker(this.url)
   this.active.push(worker)
   let index=0
   const idle=()=>setTimeout(()=>fail(Error('Street worker timed out')),12000)
   let watchdog=idle()
   worker.onerror=e=>{e.preventDefault();clearTimeout(watchdog);fail(e)}
   worker.onmessageerror=()=>{clearTimeout(watchdog);fail(Error('Street data unavailable'))}
   worker.onmessage=(e:MessageEvent<BlockData>)=>{
    clearTimeout(watchdog)
    if(e.data.id!==ids[index++]){fail(Error('Unexpected street index'));return}
    this.packets[e.data.id]=e.data
    this.completedInWorkers++
    this.progress(++this.count,this.packets.length)
    if(index===ids.length){worker.terminate();done()}
    else watchdog=idle()
   }
   worker.postMessage(ids)
  })
 }
 close(){
  for(const w of this.active)w.terminate()
  this.active.length=0
  if(this.url)URL.revokeObjectURL(this.url)
  this.url=''
 }
 async install(sc:Scenery,green:Greenery,cast:Cast){
  await this.background
  let last=performance.now()
  for(let id=0;id<this.packets.length;id++){
   const block=this.packets[id]||bakeBlock(this.world,id)
   if(block.costume)cast.packets.set(...block.costume)
   if(!this.packets[id])this.progress(++this.count,this.packets.length)
   for(const m of block.meshes){
    const mesh=sc.addGeometry(unpack(m.data),m.layer,m.range,m.x,m.z,m.role==='leaf')
    if(m.role==='leaf')mesh.material=green.material
    else if(m.role==='awning')sc.awnings.push({x:m.x,z:m.z,mesh})
    else if(m.role==='trunk')mesh.layers.enable(SHADE)
   }
   for(const a of block.lights)sc.glow(...a)
   sc.benches.push(...block.benches)
   for(const a of block.shades)sc.shade(...a)
   this.packets[id]=undefined
   if(performance.now()-last>53){await breathe();last=performance.now()}
  }
 }
}
