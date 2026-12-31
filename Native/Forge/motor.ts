import './paper'
import {compact} from './grade'
import {riders} from './riders'
import * as T from 'three'
import {join} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {signage} from '../Sim/harbour'
import {collect,capture} from '../Sim/capture'
import {loadCity} from '../../tools/sg/read'
import {Batch} from '../../src/geometry'
import {vehicleRig} from '../../src/sg/cast'
import {forging} from '../../src/sg/rims'
import {modelsForSale,bikeModel,motorSlot,streetModels} from '../../src/motion'
import {detailTable} from '../../src/sg/screenDetail'
import {unpackFaces} from '../../src/sg/facialMesh'
import {kiteHelmet} from '../../src/sg/kiteHelmet'
import {composite,dimensions} from '../../src/sg/bodies'
import {saveCoach,type Hardpoint,type Piece} from './coachbuild'
import {saveProp} from './prop'
import {accessPanels} from './accessPanels'
import {trafficShell} from './glazing'
import type {Optics} from '../../src/sg/optics'

const data=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
const {words}=signage(loadCity())
const paintFeed={u:{weather:{value:new T.Vector4()}},maps:{},time:0} as unknown as Optics
const rigs:ReturnType<typeof make>[]=[]
const vec=(o:T.Vector3)=>o?.toArray()

function make(id:number){
 const car:any=vehicleRig(paintFeed,words,id,0x738385,0,faces)
 car.pose({speed:0,steering:0,wheel:0})
 if(id===5){car.doorsOpen(.005);car.doorsOpen(0)}
 const items=new Map<T.Object3D,number>()
 const nodes:any[]=[]
 const joints:Hardpoint[]=[]
 const pieces:Piece[]=[]
 const dir=new T.Vector3(),q=new T.Quaternion()
 car.group.updateMatrixWorld(true)
 function add(o?:T.Object3D,label='pin'):number|undefined{
  if(!o)return
  if(items.has(o))return items.get(o)!
  const parent=o.parent?add(o.parent)!:-1
  const n=items.size
  items.set(o,n)
  o.getWorldPosition(dir)
  o.getWorldQuaternion(q)
  const {x,y,z}=dir
  const name=label+'_'+n
  joints.push({name,parent,pos:[-100*z,100*x,100*y]})
  nodes.push({name,parent,at:vec(o.position),xyz:o.rotation.toArray(),basis:q.toArray(),scale:vec(o.scale)})
  return n
 }
 add(car.group,'root')
 const shape=add(car.shape||car.chassis||car.body,'shell')
 const control=add(car.control||car.helm,'control')
 const parts:Record<string,number|undefined>={}
 for(const part of ['fin','steer','front','back','side','cranks','main','torque','engines','aileronL','aileronR','tailplane','rudder','gearL','gearR','gearN']){
  if(car[part] instanceof T.Object3D)parts[part]=add(car[part],part)
 }
 const wheels=(car.wheels??[]).map((w:any)=>({
   pin:add(w.pivot||w.axis,'axle'),spool:add(w.hub||w.rolling,'hub'),i:w.i,side:w.side,front:w.front,z:w.z
 }))
 const doors=car.doors?.map((o:any)=>({middle:o.middle,dz:o.dz,panel:add(o.panel,'panel')}))??[]
 const blades=car.blades?.map((o:T.Mesh)=>add(o,'wiper'))??[]
 const l=car.ladder
 const ladder=l&&{
  deck:add(l.deck,'deck'),tilt:add(l.tilt,'tilt'),platform:add(l.platform,'platform'),sleeve:add(l.sleeve,'sleeve'),
  piston:add(l.piston,'piston'),nozzle:add(l.nozzle,'nozzle'),rungs:l.rungs.map((o:T.Mesh)=>add(o,'rung')),
  rails:l.rails.map((o:T.Mesh)=>add(o,'rail')),jacks:l.jacks.map((a:any)=>({t:a.t,z:a.z,jack:add(a.jack,'jack'),foot:add(a.foot,'foot')}))
 }
 if(id===5)parts.pivotDoor=add(car.shell.children.find((n:T.Object3D)=>n instanceof T.Group),'door')
 // Arch, disc, caliper and rubber remain in the main mesh. Only the
 // casting itself changes; all four alternative layers use the same pivots.
 const swap=modelsForSale.includes(id)&&id!==bikeModel
 const layerNames=['Spiral','Bronze','Rally','Twin']
 const spools=new Map<T.Mesh,number>()
 if(swap){
  if(wheels.length!==4)throw Error('Missing axle pair '+id)
  for(const [i,assembly] of car.wheels.entries())spools.set(assembly.hub,i)
 }
 collect(car.group,(o,g,m,mat)=>{
  let target:T.Object3D|null=o
  while(target&&!items.has(target))target=target.parent
  if(!target)throw Error('Unbound vehicle')
  const index=spools.get(o)
  if(index!==undefined){
   const part=car.wheels[index],c=car.template,bone=items.get(o)!
   const r=car.m?.r,track=car.m?.track
   const axle=c?.axles[part.i]??{r,z:part.front?car.m.front:car.m.back,track,width:car.pilot?.219:.212,arch:r+.07}
   for(const [type,section] of layerNames.entries()){
    const face=new Batch()
    const rolling=forging(axle,part.side,type,!!c?.fast,c?.hero??true,face)
    if(type===0)pieces.push({section:'Bodywork',bone,mesh:capture(rolling.rim,m,mat),group:motorSlot(id)})
    const spokes=face.geometry(true)
    pieces.push({section,bone,mesh:capture(spokes,m,mat),group:motorSlot(id)})
    spokes.dispose();rolling.rim.dispose();rolling.caliper.dispose()
   }
   return
  }
  const section=mat.transparent?'Windscreen':'Bodywork'
  const raw=capture(g,m,mat)
  // The glass and shell use separate index lists over a shared array.
  // Strip unused vertices, including the faces behind the driver's window.
  const mesh=id===8?compact(raw,Uint32Array.from(raw.indices)).mesh:raw
  pieces.push({section,bone:items.get(target)!,mesh,group:motorSlot(id)})
 })
 pieces.sort((a,b)=>a.section.localeCompare(b.section))
 const key='Ride'+motorSlot(id)
 saveCoach(key,joints,pieces)
 const template=car.template?{fast:car.template.fast,axles:car.template.axles.map((a:any)=>({r:a.r,track:a.track})),spec:{tail:car.template.spec.tail}}:undefined
 const view={template,pilot:car.pilot,seatPose:vec(car.seatPose),seatScale:car.seatScale,bars:typeof car.bars==='number'?car.bars:undefined,resting:car.resting,gloveAngle:car.gloveAngle,eye:vec(car.eye),m:car.m}
 return {id,key,nodes,shape,control,parts,wheels,doors,blades,ladder,view}
}
async function fleetBake(){
 await riders()
 const onlyBus=process.argv.includes('doubledecker')
// Seats are visible through tinted glass. Preserve the UVs and use the
// precomputed passenger reduction to leave the detail budget for the hero.
detailTable(new Uint8Array(readFileSync('assets/sg/distance.mesh')))
const doors=process.argv.includes('doors')
if(doors){
 // Only the right-hand-drive street shells have front latch hardware.
 // Keep the other rigs, including aircraft and the taxi boarding axis.
 const fleet=join(data,'Fleet.json')
 const keep=JSON.parse(readFileSync(fleet,'utf8'))
 for(const id of [1,2,4,5,6,7,...streetModels])keep[motorSlot(id)]=make(id)
 if(keep.length!==21||keep.some((r:{id:number},j:number)=>motorSlot(r.id)!==j))throw Error('Incomplete vehicle library')
 writeFileSync(fleet,JSON.stringify(keep))
}
if(process.argv.includes('street')){
 const fleet=join(data,'Fleet.json')
 const keep=JSON.parse(readFileSync(fleet,'utf8')).slice(0,17)
 if(keep.length!==17||keep.some((r:{id:number},j:number)=>motorSlot(r.id)!==j))throw Error('Incomplete vehicle library')
 writeFileSync(fleet,JSON.stringify([...keep,...streetModels.map(id=>make(id))]))
 return
}
if(process.argv.includes('plane')){
 // Append a slot without renumbering a saved vehicle or changing an old rig.
 const fleet=join(data,'Fleet.json')
 const saved=JSON.parse(readFileSync(fleet,'utf8'))
 const existing=saved.slice(0,16)
 if(existing.length!==16||existing.some((r:{id:number},j:number)=>r.id!==j-2))throw Error('Incomplete vehicle library')
 writeFileSync(fleet,JSON.stringify([...existing,make(-3),...saved.slice(17)]))
 return
}
if(onlyBus)make(8)
const onlyWheels=process.argv.includes('wheels')
if(onlyWheels)for(const id of modelsForSale)if(id!==bikeModel)make(id)
if(!doors&&!onlyBus&&!onlyWheels&&!process.argv.includes('traffic')){
 for(let id=-2;id<=13;id++)rigs.push(make(id))
 rigs.push(make(-3),...streetModels.map(id=>make(id)))
 writeFileSync(join(data,'Fleet.json'),JSON.stringify(rigs))
 const hat=new Batch()
 kiteHelmet(hat)
 saveProp('KiteHelmet',[{screen:1,parts:[{name:'Shell',mesh:hat.pack(),group:11}]}])
}
if(!onlyWheels&&!process.argv.includes('player')){
 for(const id of [14,8,2,5,1,4,15,16,17,7,6,0,3]){
  if(onlyBus&&id!==8)continue
  const d=dimensions(id)
  saveProp('Cab'+id,[1,id===8?.38:.167,id===8?.133:.056].map((screen,lod)=>{
   const mesh=composite(d,words,lod,false,faces).pack()
   const {coords,tags}=mesh
   for(let j=0;j<tags.length/4;j++){
    const k=tags[j*4+3],a=j*5
    if(k===18||k===17||k===24){
     coords[a+3]=(coords[a+1]-d.radius)/d.radius
     coords[a+4]=(coords[a+2]-(coords[a+2]<0?d.front:d.back))/d.radius
    }else if(k===8)coords[a+3]=coords[a]
   }
   const parts=trafficShell(id,accessPanels(mesh,d))
   if(!lod&&!parts[1].mesh.indices.length)throw Error('Missing window of '+id)
   return {screen,parts}
  }))
 }
}
}
fleetBake().catch(e=>{console.error(e);process.exitCode=1})
