import './paper'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {loadCity} from '../../tools/sg/read'
import {cellCentre,cellSide} from '../../src/sg/atlas'
import {trees} from '../../src/sg/trees'
import {Harbour} from '../Sim/harbour'
import {Archive,encodeParcel,type Sapling} from './parcel'
import {flightLines} from './flightLines'
import {DeckIndex} from './decks'
import {DancingWater} from './dancingWater'
import type {TilePacket} from '../../src/sg/tilePackets'

const work=process.env.EQUATOR_WORK!
const base=process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content')
const dir=join(base,'IsleData','Regions')
mkdirSync(dir,{recursive:true})
const map=loadCity(),h=new Harbour(map)
const groups=process.argv.slice(2)
const only=process.env.EQUATOR_REBUILD!=='1'
const near=Number(process.env.EQUATOR_RADIUS||0)
const cells=Array.from(map.cells.keys(),cellCentre)
const decide=(name:string)=> (!groups.length||groups.includes(name))&&(!only||!existsSync(join(dir,name+'.eix')))
function build(group:string,fn:(a:Archive,collision:DeckIndex)=>void){
 const now=performance.now()
 const a=new Archive(dir,group)
 console.log('Begin',group)
 const collision=new DeckIndex()
 fn(a,collision)
 a.close()
 if(group!=='forest'&&group!=='distant')collision.save(join(dir,group+'.epx'),a.count)
 console.log(group,a.count,(a.raw/1e6).toFixed(2),'MB ->',(a.total/1e6).toFixed(2),'MB',((performance.now()-now)/1000).toFixed(2),'seconds')
}
for(const group of ['site','distant']){
 if(!decide(group))continue
 build(group,(a,collision)=>{
  const hosts=[] as any[]
  const movement=new DancingWater()
  const far=group==='distant'
  h.city.acts.forEach((item,i)=>{
   if(far&&!item.alternative)return
   const {x,z,r,alternative:alt}=item
   const key=group+'_'+i,packet=h.draw({x,z,key,side:r,group,weight:1},far?undefined:movement)
   const range=[.69,.88,1,1.19].map(k=>r*k)
   if(!far&&alt)range.fill(alt.swapAt)
   const min=far?alt!.swapAt:0
   const b=encodeParcel(packet)
   if(!far&&b.length>20)collision.append(packet,a.count)
   a.add(b,x,z,range,min,i)
   if(!far&&packet.guests?.length)hosts.push({i,x,z,r,people:packet.guests})
  })
  if(!far){
   writeFileSync(join(base,'IsleData','Hosts.json'),JSON.stringify(hosts))
   flightLines(movement.rail,h)
   const tracks=movement.rail.encode()
   writeFileSync(join(base,'IsleData','Transit.ert'),tracks)
   console.log('moving fleets',movement.rail.groups.length,'groups',movement.rail.groups.reduce((n,g)=>n+g.streams.length,0),'individual paths',tracks.length)
   const file=movement.encode()
   writeFileSync(join(base,'IsleData','Promenade.eam'),file)
   console.log('moving quays',movement.rigs.size,movement.springs.length,'emitters',movement.springs.reduce((n,t)=>n+t.count,0),'drops',file.length)
  }
 })
}

const grove={group:'forest',side:cellSide,range:[246,342,524,741]}
const layers=[...h.layers,grove]
const half=cellSide/2
for(const {side,group,range} of layers){
 if(!decide(group))continue
 build(group,(a,collision)=>{
  const memo=new Map<number,number[]>()
  for(const c of cells){
   const l=Math.floor((c.x-half)/side),t=Math.floor((c.z-half)/side)
   for(let x=l;x*side<c.x+half;x++)for(let z=t;z*side<c.z+half;z++){
    const dist=Math.hypot((x+.5)*side+412,(z+.5)*side-887)
    if(near&&dist>near+side)continue
    memo.set(z*10000+x,[x*side,z*side,dist])
   }
  }
  const order=Array.from(memo.values()).sort((u,v)=>u[2]-v[2])
  const reach=range.map(r=>r+side*.67)
  let progress=performance.now()
  for(let id=0;id<order.length;id++){
   const [x,z]=order[id]
   const key=group+'_'+x+'_'+z,job={group,x,z,key,side,weight:1}
   let packet:TilePacket
   const plants:Sapling[]=[]
   if(group==='forest'){
    trees(h.r,job,plants)
    packet={surfaces:[],bulbs:[],walls:[],key}
   }else packet=h.draw(job)
   if(packet.fixtures?.length){
    if(group!=='street')throw Error('Unexpected street instances: '+group)
    plants.push(...packet.fixtures)
   }
   if(!plants.length&&!packet.bulbs.length&&!packet.surfaces.length)continue
   const bytes=encodeParcel(packet,plants)
   if(group!=='forest'&&bytes.length>20)collision.append(packet,a.count)
   a.add(bytes,x+side/2,z+side/2,reach,0,id)
   if(performance.now()-progress>30000){
    progress=performance.now();console.log('...',group,id,order.length,Math.round(a.total/1e6),'MB')
   }
  }
 })
}
