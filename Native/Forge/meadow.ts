import {readSync,readFileSync,openSync,closeSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {loadCity} from '../../tools/sg/read'
import {Archive,readIndices,encodeParcel,decodeTally,type Sapling} from './parcel'
import {decodeTrees} from '../Sim/decode'
import {entropy} from '../../src/sg/atlas'
import {planningGrid,plot,basin} from './sward'
import type {V} from '../../src/geometry'

const work=process.env.EQUATOR_WORK!
const input=join(process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content'),'IsleData','Regions')
const dir=join(process.env.EQUATOR_MEADOW||join(work,'Meadow'),'IsleData','Regions')
mkdirSync(dir,{recursive:true})
const layer=new Archive(dir,'turf')
const mask=planningGrid()
const map=loadCity(false,false)
for(const t of map.towers)if(t.base<1.7)
 mask.exclude(t.left-.987,t.top-.987,t.right+.987,t.bottom+.987)
for(const s of map.streets){
 if(s.flags&32)continue
 const p=s.points
 for(let j=2;j<p.length;j+=2)mask.line(p[j-2],p[j-1],p[j],p[j+1],s.width*.5+(s.kind<=4?2.56:.81))
}
// Clear the athletics courts, platforms and the apron of the rotating
// globe where the source parks raster predates the landmark solids.
for(const bounds of [[-3472,3197,-3385,3292],[-2780,-16490,-2400,-16367],[-2912,72,-2835,163],
 [6250,-1906,6343,-1797],[3757,-1783,3886,-1690],[9402,-2489,9541,-2379],
 [-18822,-6325,-18755,-6262],[-18735,-6993,-18635,-6927],[-8844,-2148,-8730,-2030],
 [15007,-8529,15655,-7861]] as [number,number,number,number][])mask.exclude(...bounds)
console.log('Exclusion map',map.towers.length,'buildings',map.streets.length,'ways')

function regions(name:string,read:(raw:Buffer,x:number,z:number)=>void){
 const rows=readIndices(readFileSync(join(input,name+'.eix'))),fd=openSync(join(input,name+'.edb'),'r')
 try{
  for(const r of rows){
   const src=Buffer.allocUnsafe(r.length)
   if(readSync(fd,src,0,src.length,r.start)!==r.length)throw Error('Short read')
   read(inflateSync(src,{maxOutputLength:r.bytes}),r.x,r.z)
  }
 }finally{closeSync(fd)}
}
const empty={key:'turf',surfaces:[],bulbs:[],walls:[]}
const profile=readFileSync(join(work,'parks.raw'))
const shade=(x:number,z:number)=>{
 const i=Math.floor(x/512),k=Math.floor(z/512)
 const fx=Math.round((x-i*512)*.25),fz=Math.round((z-k*512)*.25)
 if(i< -55||i>55||k< -41||k>24)return 0
 return profile[(((i+55)*66+k+41)*129+fz)*129+fx]
}
let hard=0,soft=0
regions('forest',(raw,x,z)=>{
 const roots:Sapling[]=[]
 for(const tree of decodeTrees(raw)){
  const g=shade(tree.x,tree.z)
  const soil=g>66||g<16
  if(soil)soft++;else hard++
  roots.push({...tree,height:basin(tree.kind,tree.height,soil),kind:soil?9:8,yaw:tree.yaw||0})
 }
 layer.add(encodeParcel(empty,roots),x,z,[183,196,211,215],0,layer.count)
})
console.log('Pits',hard,'mulch',soft)
const limits=[0,0,0,0]
let reject=0
regions('ground',(raw,x,z)=>{
 const {vertices,indices}=decodeTally(raw)
 const v=new Float32Array(raw.buffer,raw.byteOffset+20,vertices*7)
 const f=new Uint32Array(raw.buffer,raw.byteOffset+20+28*vertices,indices)
 const bins:Sapling[][]=Array.from({length:16},()=>[])
 const xyz=(p:number):V=>[v[p*7],v[p*7+1],v[p*7+2]]
 for(let j=0;j<indices;j+=3){
  const a=f[j],b=f[j+1],c=f[j+2]
  if(raw[a*28+43]!==0||raw[a*28+47]!==5)continue
  const l=raw[a*28+45],m=raw[b*28+45],n=raw[c*28+45]
  if(Math.min(l,m,n)<96||Math.max(l,m,n)>207)continue
  const ax=v[a*7],az=v[a*7+2]
  const px=Math.floor((ax+v[b*7]+v[c*7])/24)*8+4
  const pz=Math.floor((az+v[b*7+2]+v[c*7+2])/24)*8+4
  if(mask.blocked(px,pz)){reject++;continue}
  const salt=entropy((px<<14)^(pz+4096)^((a+93)*73871))
  const kind=(salt&1)+(l+m+n>=528?2:0)
  const seed=plot(xyz(a),xyz(b),xyz(c),kind)
  if(!seed)continue
  const col=Math.floor((px-x+256)/128),row=Math.floor((pz-z+256)/128)
  if(col<0||col>3||row<0||row>3)throw Error('Terrain cell beyond nominal coverage')
  bins[row*4+col].push(seed)
  limits[kind]++
 }
 for(let i=0;i<16;i++){
  if(!bins[i].length)continue
  const u=x-192+(i%4)*128,v=z-192+(i>>2)*128
  layer.add(encodeParcel(empty,bins[i]),u,v,[161,178,199,215],0,layer.count)
 }
})
layer.close()
console.log('Turf',limits,'m²',32*limits.reduce((a,b)=>a+b,0),'excluded',reject,'sectors',layer.count,'bytes',layer.total)
