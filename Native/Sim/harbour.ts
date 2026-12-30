import * as T from 'three'
import {customFinish} from './finishes'
import {capture,collect} from './capture'
import type {BatchData,UV} from '../../src/geometry'
import type {P} from '../../src/math'
import {Atlas} from '../../src/sg/atlas'
import {Roadbed} from '../../src/sg/roadbed'
import {Streams,Chunk,type TileJob} from '../../src/sg/stream'
import {Lettering,signText,mappedPlates} from '../../src/sg/wordmarks'
import {roadLabel} from '../../src/sg/mapInk'
import {Fabric} from '../../src/sg/fabric'
import {Monuments} from '../../src/sg/atelier'
import {airBase} from '../../src/sg/airBase'
import {southern,southWalks} from '../../src/sg/southern'
import {signatureSites} from '../../src/sg/landmarks'
import {veranda} from '../Forge/veranda'
import {buildings,reliefModel} from '../../src/sg/buildings'
import {avenues} from '../../src/sg/avenues'
import {jetties} from '../../src/sg/docks'
import {fixtures} from '../../src/sg/fixtures'
import {shopping} from '../../src/sg/promenade'
import {skywalks} from '../../src/sg/walkways'
import {L,type Optics} from '../../src/sg/optics'
import type {StreetLights} from '../../src/sg/lights'
import type {TilePacket} from '../../src/sg/tilePackets'
import type {Shell} from '../../src/sg/sight'

/** Layout is fixed by the street database, not by OS font metrics. The
 * offline typesetter uses the same cells as the running geometry service. */
export function signage(a:Atlas){
 const map=new Map<string,UV>(),streets=new Map<string,UV>()
 const slots:{name:string,key:string,road:boolean,x:number,y:number,w:number,h:number}[]=[]
 const side=8192
 let row=0
 for(const road of [false,true]){
  const names=road?mappedPlates(a):signText
  const cols=road?25:13,cell=Math.floor(side/cols)
  const rows=Math.ceil(names.length/cols)
  const h=road?Math.min(59,Math.floor((side-row)/rows)):88
  if(h<24||row+h*rows>side)throw Error('Plate capacity '+names.length+' '+h+' '+row)
  names.forEach((key,i)=>{
   const x=i%cols*cell+4,y=row+Math.floor(i/cols)*h+4,w=cell-8,dy=h-8
   const uv:UV=[x/side,1-(y+dy)/side,(x+w)/side,1-y/side]
   ;(road?streets:map).set(key,uv)
   slots.push({name:road?roadLabel(key):key,key,road,x,y,w,h:dy})
  })
  row+=rows*h
 }
 const words=Object.assign(Object.create(Lettering.prototype),{map,streets}) as Lettering
 return {words,slots,side}
}

export type Clockwork={
 rail?:import('../Forge/railCurve').RailArchive
 rotate(name:string,matrix:T.Matrix4,part:TilePacket['surfaces'][number]):void
 spring(x:number,z:number,geometry:T.BufferGeometry):void
}
export type Inspection=(mat:T.Material,key:string,layer:number,size:number,shape:string)=>void
class ParcelMesh extends Chunk{
 inspect?:Inspection
 readonly packet:TilePacket
 readonly transforms=new Map<T.Mesh,BatchData>()
 isSite=false
 constructor(d:Optics,private palette:T.Material[],key:string){
  super(d);this.isSite=/^(?:site|distant)_/.test(key);this.packet={key,bulbs:[],surfaces:[],walls:[]}
 }
 override blockers(b:Shell[]){this.packet.walls.push(...b)}
 protected override packed(batch:BatchData,m:T.Material,layer:number,order:number,custom:boolean,range:number){
  const ix=this.palette.indexOf(m)
  if(ix<0)this.inspect?.(m,this.packet.key,layer,batch.indices.length,'static')
  this.packet.surfaces.push({batch,material:ix<0?customFinish(batch,m,'static',layer):ix,layer,order,custom,range})
  if(this.isSite){
   const o=super.packed(batch,m,layer,order,custom,range)!
   this.transforms.set(o,batch)
   return o
  }
  return undefined
 }
 settle(scene:T.Scene,moves?:Clockwork,x=0,z=0){
  if(moves)scene.traverse(o=>{
   const g=(o as T.Points).geometry
   if((o as T.Points).isPoints&&g?.getAttribute('impulse')&&g.getAttribute('seed'))moves.spring(x,z,g)
  })
  const cabinet=scene.getObjectByName('ArcadeMachine')
  if(cabinet)cabinet.visible=false
  const id=new T.Matrix4()
  collect(scene,(o,g,m,mat)=>{
   const b=this.transforms.get(o)
   if(b){
    if(o.name==='Roof105'){
     this.packet.surfaces=this.packet.surfaces.filter(t=>t.batch!==b)
     return
    }
    if(!id.equals(m)){
     g.applyMatrix4(m);b.bounds=undefined
    }
    if(moves&&o.name.startsWith('Pier.')){
     const ix=this.packet.surfaces.findIndex(a=>a.batch===b)
     if(ix<0)throw Error('Missing live model: '+o.name)
     moves.rotate(o.name,m,this.packet.surfaces.splice(ix,1)[0])
    }
    return
   }
   const layer=Math.max(0,31-Math.clz32(o.layers.mask&-o.layers.mask))
   if(!this.palette.includes(mat))this.inspect?.(mat,this.packet.key,layer,g.index?.count??g.getAttribute('position').count,g.type)
   const batch=capture(g,m,mat),ix=this.palette.indexOf(mat)
   const surface={batch,layer,material:ix<0?customFinish(batch,mat,g.type,layer):ix,order:o.renderOrder,custom:true,range:Infinity}
   if(moves&&o.name.startsWith('Pier.'))moves.rotate(o.name,m,surface)
   else this.packet.surfaces.push(surface)
  })
 }
}

/** A CPU-only builder. No renderer, web views, GPU contexts or network.
 * Share the exact surveyed corners, lane grades and composite facades. */
export class Harbour{
 inspect?:Inspection
 readonly signs:ReturnType<typeof signage>
 readonly city:Monuments
 readonly r:Roadbed
 readonly mats:T.Material[]
 readonly f:Fabric
 readonly layers:Streams['list']
 readonly d={u:{},scene:new T.Scene(),quality:3,maps:{},covers:new Set(),camera:new T.PerspectiveCamera(),time:0,invalidate(){}} as unknown as Optics
 get words(){return this.signs.words}
 constructor(readonly atlas:Atlas){
  const d=this.d,stream=new Streams(d),f=this.f=new Fabric(d)
  const r=this.r=new Roadbed(atlas),green=f.greens
  const {words}=this.signs=signage(atlas)
  const lights={put(chunk:ParcelMesh,x:number,y:number,z:number,r:number,c:number,power=1){
   chunk.packet.bulbs.push({x,y,z,r,c,power})
  }} as unknown as StreetLights
  reliefModel.clear()
  buildings(stream,f,atlas,words,green)
  const asphalt=avenues(stream,f,r)
  jetties(stream,f,atlas)
  fixtures(stream,r,f,words,lights,green,(chunk,p)=>{
   const {packet}=chunk as ParcelMesh
   ;(packet.fixtures??=[]).push(p)
  })
  shopping(stream,atlas,f,words,lights,green)
  skywalks(stream,atlas,r,f,words,green)
  this.city=new Monuments(r,f,words,lights,green)
  signatureSites(this.city,()=>{}) // Live water jets are owned by the renderer.
  veranda(this.city)
  airBase(this.city)
  southern(this.city)
  southWalks(this.city)
  this.layers=stream.list
  this.mats=[f.standard,f.walls,green,asphalt,f.laminate]
 }
 plan(p:P,level:number){
  const tasks:TileJob[]=[]
  for(const layer of this.layers){
   const g=layer.group,w=layer.side,r=layer.range[level]+w*.67
   for(let x=Math.floor((p.x-r)/w)*w;x<=p.x+r;x+=w){
    for(let z=Math.floor((p.z-r)/w)*w;z<=p.z+r;z+=w){
     const dist=Math.hypot(x+w*.5-p.x,z+w*.5-p.z)
     if(dist<=r)tasks.push({x,z,side:w,group:g,key:g+'_'+x+'_'+z,weight:dist})
    }
   }
  }
  this.city.acts.forEach((v,k)=>{
   const dist=Math.hypot(v.x-p.x,v.z-p.z)
   if(dist<=v.r*([.69,.88,1,1.19][level]??1)){
    const lod=v.alternative&&dist>v.alternative.swapAt
    const group=lod?'distant':'site'
    tasks.push({key:group+'_'+k,group,x:v.x,z:v.z,side:v.r,weight:dist})
   }
  })
  return tasks.sort((a,b)=>a.weight-b.weight)
 }
 draw(j:TileJob,moves?:Clockwork){
  const chunk=new ParcelMesh(this.d,this.mats,j.key)
  chunk.inspect=this.inspect
  try{
   if(j.group==='site'||j.group==='distant'){
    const idx=Number(j.key.split('_')[1]),a=this.city.acts[idx]
    const painter=j.group==='site'?a:a.alternative!.design
    const studio=this.city.stage(chunk)
    painter.draw(studio)
    studio.finish()
    for(const tick of studio.tick)tick(0,j)
    if(studio.people.length)chunk.packet.guests=studio.people
    if(moves?.rail && studio.tick.length){
     const current=this.city.hour
     const tick=(t:number,hour:number)=>{
      this.city.hour=hour
      for(const animate of studio.tick)animate(t,j)
     }
     const tagged=moves.rail.capture(this.d.scene,tick,mat=>Math.max(0,this.mats.indexOf(mat)))
     if(tagged.length){
      tick(0,current)
      for(const node of tagged){
       node.visible=false
       const b=chunk.transforms.get(node)
       if(b)chunk.packet.surfaces=chunk.packet.surfaces.filter(t=>t.batch!==b)
      }
     }
    }
   }else{
    const layer=this.layers.find(v=>v.group===j.group)
    if(!layer)throw Error(j.key)
    layer.build(chunk,j)
   }
   if(this.d.scene.children.length)chunk.settle(this.d.scene,moves,j.x,j.z)
   return chunk.packet
  }finally{chunk.dispose()}
 }
}
