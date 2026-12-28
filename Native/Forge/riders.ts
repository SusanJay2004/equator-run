import './paper'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {MeshoptSimplifier as reduce} from 'meshoptimizer'
import {Batch,type BatchData,type SurfacePoint,type V,color} from '../../src/geometry'
import {palette} from '../../src/wardrobe'
import {material as M} from '../../src/seams'
import {npcLook} from '../../src/silhouette'
import {G} from '../../src/sg/bodies'
import {dressTraffic} from '../../src/sg/driverHead'
import {streetHair} from '../../src/sg/streetHair'
import {cameo} from './cameo'
import {compact} from './grade'

// An occupant needs no per-character proxy, tick, texture set or extra
// material slot. The scene compiler seats a static variant of the actual
// pedestrian inside the vehicle's body mesh, before LODs are generated.
const looks=[2,13,4,7,3,12,0,1,14,9,11,6,15,10,8,5]
export const seatId=(id:number,passenger:boolean)=>looks[((id*7+(passenger?5:0))%16+16)%16]
const skin:number[][]=JSON.parse(readFileSync(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData','Pigments.json'),'utf8'))
const swatch=looks.map((_,i)=>{
 const c=palette((i+1)*89,(i*5+9)%12).slice()
 const rgb=skin[i].map(f=>Math.round(255*(f*.915)**(1/2.2)))
 c[7]=rgb[0]*65536+rgb[1]*256+rgb[2]
 if([2,4,9,14].includes(i))c[6]=i===14?0x807976:i===4?0x514c50:0x363034
 return c
})
const style=(id:number,passenger:boolean)=>{
 const i=seatId(id,passenger),c=swatch[i]
 return {form:i,hair:c[6],skin:c[7]}
}
type Entry={mesh:BatchData,points:SurfacePoint[]}
function portrait(mesh:BatchData,i:number,skinPiece:boolean):Entry{
 const {coords:c,dirs:d,tags:t}=mesh
 const points:SurfacePoint[]=[]
 const sw=swatch[i]
 for(let v=0;v<c.length/5;v++){
  const n:V=[d[v*3]/127,d[v*3+1]/127,d[v*3+2]/127]
  const p:V=[c[v*5],c[v*5+1],c[v*5+2]]
  const src=t[v*4]*65536+t[v*4+1]*256+t[v*4+2]
  const ink=color(!skinPiece&&src>=256&&src<=265?sw[src-256]:src)
  if(skinPiece)t[v*4+3]=140+i
  else{
   const m=t[v*4+3]
   t[v*4+3]=m===M.hair?G.groom:m===M.metal?G.pins:m===M.glass?G.lens:
     m===M.face?G.grip:m===M.glow?G.interior:G.shirt
  }
  points.push({p,n,c:ink,u:c[v*5+3],v:c[v*5+4]})
 }
 return {mesh,points}
}
const loaded=new Map<number,Entry[][]>()
function actor(i:number){
 const prev=loaded.get(i)
 if(prev)return prev
 const b=new Batch()
 streetHair(b,npcLook(i,2))
 const base=b.pack(),{coords,dirs,tags,indices}=base
 const attr=new Float32Array(coords.length/5*4)
 for(let v=0;v<attr.length/4;v++){
  attr[4*v+3]=tags[4*v+3]
  for(let u=0;u<3;u++)attr[v*4+u]=dirs[v*3+u]/127
 }
 const head=cameo(i)
 const levels=[0,1].map(lite=>{
  const limit=lite?1320:3500
  const [result]=reduce.simplifyWithAttributes(Uint32Array.from(indices),coords,5,
   attr,4,[.0026,.0026,.0026,.0086],null,Math.min(indices.length,limit*3),lite?.042:.023,
   ['Prune','Permissive','RegularizeLight','ErrorAbsolute'])
  const {mesh}=compact(base,result)
  for(let j=0;j<mesh.indices.length;j+=3){
   // A new triangle produced on a seam must have a single material.
   const a=mesh.indices[j],b=mesh.indices[j+1],c=mesh.indices[j+2]
   if(mesh.tags[a*4+3]!==mesh.tags[b*4+3]||mesh.tags[a*4+3]!==mesh.tags[c*4+3])
    throw Error('passenger accessory crossed seam '+i)
  }
  return [portrait(head[lite].parts[0].mesh,i,true),portrait(mesh,i,false)]
 })
 loaded.set(i,levels)
 return levels
}

function draw(b:Batch,id:number,lite:boolean){
 const i=seatId(id,lite)
 const entries=actor(i)[+lite]
 for(const {points,mesh:{indices,tags}} of entries)
  for(let j=0;j<indices.length;j+=3){
   const a=indices[j]
   b.patch(points[a],points[indices[j+1]],points[indices[j+2]],tags[a*4+3])
  }
 const tone=swatch[i][7]
 // Blend the bottom of the portrait into the lower tunic.
 b.cyl(0,-.069,.013,i%2?.038:.042,.077,tone,G.grip,14,.034)
}
export async function riders(){
 await reduce.ready
 dressTraffic({style,draw})
}
