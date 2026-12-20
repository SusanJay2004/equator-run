import * as T from 'three'
import {bakeBlock,BlockData} from './blockData'
import {lanes,sceneryCount} from './cityPlan'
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
 private active=new Set<()=>void>()
 private url=''
 private background:Promise<void>
 private awake?:()=>void
 // Give the browser a chance to fetch and start the worker before WebGL
 // takes the main thread. Never wait for all workers or for the first mesh.
 async started(){
  if(this.active.size)await new Promise<void>(done=>{
   const t=setTimeout(done,180)
   this.awake=()=>{clearTimeout(t);done();this.awake=undefined}
  })
 }
 workers=0
 completedInWorkers=0
 constructor(private world:World,private progress:Progress){
  this.packets=new Array(sceneryCount(world))
  this.background=this.run()
 }
 private async run(){
  if(typeof Worker==='undefined'||typeof __STREET_WORKER__==='undefined')return
  const cores=navigator.hardwareConcurrency||2
  const ram=(navigator as Navigator & {deviceMemory?:number}).deviceMemory||4
  this.workers=Math.min(ram<=2?1:ram<=4?2:ram<8?4:7,Math.max(1,Math.floor(cores/2)))
  const groups=lanes(this.packets.length,this.workers)
  try{
   this.url=URL.createObjectURL(new Blob(['self.postMessage(null);',__STREET_WORKER__],{type:'text/javascript'}))
   await Promise.all(groups.map(ids=>this.lane(ids)))
  }catch{
   // Blob workers can be unavailable on restricted or local browsers.
   // Retain successful packets. The main thread fills only missing streets.
  }finally{this.close()}
 }
 private lane(ids:number[]){
  return new Promise<void>((done,fail)=>{
   const worker=new Worker(this.url)
   let index=0
   const idle=()=>setTimeout(()=>fail(Error('Street worker timed out')),30000)
   let watchdog=idle()
   const close=()=>{
    clearTimeout(watchdog)
    worker.onmessage=worker.onmessageerror=worker.onerror=null
    worker.terminate()
    this.active.delete(close)
    done()
   }
   this.active.add(close)
   worker.onerror=e=>{e.preventDefault();fail(e)}
   worker.onmessageerror=()=>fail(Error('Street data unavailable'))
   worker.onmessage=(e:MessageEvent<BlockData|null>)=>{
    if(e.data===null){this.awake?.();return}
    clearTimeout(watchdog)
    if(e.data.id!==ids[index++]){fail(Error('Unexpected street index'));return}
    this.packets[e.data.id]=e.data
    this.completedInWorkers++
    this.progress(++this.count,this.packets.length)
    if(index===ids.length)close()
    else watchdog=idle()
   }
   worker.postMessage(ids)
  })
 }
 close(){
  this.awake?.()
  for(const end of this.active)end()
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
    const mesh=sc.addGeometry(unpack(m.data),m.layer,m.range,m.x,m.z,m.role==='leaf'||m.role==='skyGlass',m.cut)
    if(m.role==='leaf')mesh.material=green.material
    else if(m.role==='awning')sc.awnings.push({x:m.x,z:m.z,mesh})
    else if(m.role==='trunk'||m.role==='shadow')mesh.layers.enable(SHADE)
    else if(m.role==='sea')mesh.renderOrder=9
    else if(m.role==='skyGlass')mesh.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0x7ee2ef,opacity:.128})
   }
   for(const a of block.lights)sc.glow(...a)
   sc.benches.push(...block.benches)
   for(const a of block.shades)sc.shade(...a)
   this.packets[id]=undefined
   if(performance.now()-last>53){await breathe();last=performance.now()}
  }
 }
}
