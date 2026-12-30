// Generate the two visual distance bands from the finished road and
// forest survey. The downloadable production kit carries their outputs.
import './paper'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {join} from 'node:path'
import {loadCity} from '../../tools/sg/read'
import type {Tower} from '../../src/sg/atlas'
import {duplicatePodium} from '../../src/sg/shopPlan'
import {reliefModel} from '../../src/sg/perimeter'
import {Archive,decodeTally,encodeParcel,readIndices} from './parcel'
import {FieldMask,projectTile,planeSize} from './districtPlan'
import {windField} from './windField'
import {TownMesh,airBlock,addRelief,groupTrees,groveKey,type TreeTop} from './townMesh'

const work=process.env.EQUATOR_WORK!
const base=process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content')
const dir=join(base,'IsleData','Regions')
const art=join(work,'Art')
const plate=new FieldMask()
const now=performance.now()
const map=loadCity()
const height=(x:number,z:number)=>map.height.y(x,z)
const rows=readIndices(readFileSync(join(dir,'forest.eix')))
const data=readFileSync(join(dir,'forest.edb'))
type Tile={x:number,z:number,towers:Tower[],wood:typeof rows}
const tiles=new Map<number,Tile>()
function tile(x:number,z:number){
 const [u,v]=projectTile(x,z)
 const key=(u+v*128)/planeSize
 let q=tiles.get(key)
 if(!q){q={x:u,z:v,towers:[],wood:[]};tiles.set(key,q)}
 return q
}
for(const kind of [0,5,6,7,8,9,10,3,2,4,1]){
 for(const area of map.areas)if(area.kind===kind)plate.area(area)
}
plate.districts()
let total=0,clusters=0,blocks=0,triangles=0
for(const t of map.towers){
 if(duplicatePodium(map,t))continue
 plate.roof(t)
 if(reliefModel.has(t.id)||t.h-t.base<2||t.h<7&&(t.right-t.left)*(t.bottom-t.top)<217)continue
 tile(t.x,t.z).towers.push(t)
 blocks++
}
for(const r of rows)tile(r.x,r.z).wood.push(r)
const urban=new Archive(dir,'horizon')
for(const {x,z,towers,wood} of tiles.values()){
 const b=new TownMesh()
 const stands=new Map<number,TreeTop[]>()
 for(const row of wood){
  const buf=inflateSync(data.subarray(row.start,row.start+row.length))
  const {trees}=decodeTally(buf)
  total+=trees
  for(let k=buf.length-24*trees;k<buf.length;k+=24){
   const a=buf.readFloatLE(k),y=buf.readFloatLE(k+4),c=buf.readFloatLE(k+8)
   const r=buf.readFloatLE(k+12),kind=buf.readUInt32LE(k+20)
   const h=r*(kind===3?11.8:kind===0?10.68:8.7)
   plate.tree(a,c,h)
   const id=groveKey(a,c)
   let g=stands.get(id)
   if(!g)stands.set(id,g=[])
   g.push({x:a,y,z:c,h})
  }
 }
 for(const g of stands.values())if(g.length>=3){groupTrees(b,g);clusters++}
 for(const t of towers)airBlock(b,t,height)
 if(!b.triangles)continue
 triangles+=b.triangles
 const bytes=encodeParcel(b.packet('horizon'))
 urban.add(bytes,x+planeSize/2,z+planeSize/2,[3670,4950,6130,7410],0,urban.count)
}
urban.close()
console.log('trees',total,'stands',clusters,'buildings',blocks,'triangles',triangles)
for(const s of map.streets){
 if(s.kind>8||s.flags&32)continue
 const p=s.points
 for(let i=2;i<p.length;i+=2)plate.road(p[i-2],p[i-1],p[i],p[i+1],s.width,s.kind)
}
plate.understorey()
const ground=new Archive(dir,'seaboard')
const width=planeSize*2
for(let z=Math.floor(plate.north/width)*width;z<plate.north+plate.height*plate.metres;z+=width){
 for(let x=Math.floor(plate.west/width)*width;x<plate.west+plate.width*plate.metres;x+=width){
  const b=new TownMesh()
  addRelief(b,plate,height,x,z,width,48)
  if(!b.triangles)continue
  ground.add(encodeParcel(b.packet('seaboard')),x+width/2,z+width/2,[7850,11720,16650,20710],0,ground.count)
 }
}
ground.close()
for(const [name,a] of [['horizon',urban],['seaboard',ground]] as const){
 console.log(name,a.count,(a.raw/1e6).toFixed(2),'MB ->',(a.total/1e6).toFixed(2),'MB')
}
const plan=plate.png()
mkdirSync(art,{recursive:true})
writeFileSync(join(art,'T_DistrictPlan.png'),plan)
writeFileSync(join(art,'T_SeaBand.png'),windField().png())
console.log('DistrictPlan',plan.length,'bytes',((performance.now()-now)/1000).toFixed(2),'s')
