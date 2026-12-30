import type {BatchData} from '../../src/geometry'
import type {Part} from './prop'

/** Strip the actual glass from the shell, retaining the independent UVs
 * of the driver, gauges and door glass. Far LODs have opaque substitutes
 * and therefore intentionally leave their second slot empty. */
export function trafficShell(group:number,body:BatchData):Part[]{
 const slices=[[],[]] as number[][]
 const {indices,coords,tags,dirs}=body
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  const isWindow=tags[4*a+3]===21
  if((tags[4*b+3]===21)!==isWindow||(tags[4*c+3]===21)!==isWindow)
   throw Error('glass boundary inside triangle: '+group)
  slices[+isWindow].push(a,b,c)
 }
 return slices.map((ids,j)=>{
  const which=new Map<number,number>(),remap=new Uint32Array(ids.length)
  for(let i=0;i<ids.length;i++){
   const old=ids[i],n=which.get(old)??which.size
   which.set(old,n);remap[i]=n
  }
  const size=which.size
  const mesh:BatchData={coords:new Float32Array(size*5),dirs:new Int8Array(size*3),tags:new Uint8Array(size*4),indices:remap}
  if(body.seats)mesh.seats=new Uint8Array(size)
  for(const [old,k] of which){
   if(mesh.seats)mesh.seats[k]=body.seats![old]
   for(let t=0;t<5;t++)mesh.coords[k*5+t]=coords[old*5+t]
   for(let t=0;t<3;t++)mesh.dirs[k*3+t]=dirs[old*3+t]
   for(let t=0;t<4;t++)mesh.tags[k*4+t]=tags[old*4+t]
  }
  return {name:j?'Windscreen':'Bodywork',mesh,group}
 })
}
