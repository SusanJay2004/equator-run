import type * as T from 'three'
import type {BatchData} from '../../src/geometry'
export const poolTiles=196,liquid=197,windowPane=198,printTag=200
export const shops=['tideline.webp','sg/taste.webp','pasarmalam.webp','pearl-tide.webp','rivoli.webp']
export const source=(m:T.Material)=>{
 const u=(m as T.ShaderMaterial).uniforms
 const t:T.Texture|undefined=u?.plate?.value??u?.picture?.value??u?.paper?.value??u?.food?.value
 if(t?.isTexture){
  const file=t.userData.art?.replace(/^assets\//,'')
  if(file)return {slot:shops.indexOf(file)+1,t,file}
  if(u?.paper)return {slot:6,t}
  if(m.userData.court)return {slot:7+['shuttle','delta','marine'].indexOf(m.userData.court),t}
  if(u?.plate)return {slot:0,t}
 }
}
export function region(slot:number){
 if(slot>=7)return {x:6144,y:2048+(slot-7)*512,w:1536,h:512}
 return {x:(slot%4)*2048,y:Math.floor(slot/4)*2048,w:2048,h:2048}
}
export function customFinish(batch:BatchData,mat:T.Material,shape:string,layer:number){
 const {coords,tags,indices}=batch
 const u=(mat as T.ShaderMaterial).uniforms
 function set(id:number){for(let i=3;i<tags.length;i+=4)tags[i]=id}
 // The source shipping material uses its finish byte as a paint seed.
 // Keep the seed out of the City shader's material IDs. Preserve the
 // distinction between the two alignments of a port and a ship stack.
 if(u?.loads?.value?.isTexture){
  for(let i=3;i<tags.length;i+=4){
   const seed=tags[i]
   tags[i-3]=seed
   tags[i]=seed>128?241:240
  }
  return 0
 }
 if(mat.userData.freightApron){set(242);return 0}
 const defs=(mat as T.ShaderMaterial).defines
 if(defs?.SOUTH_COAST){
  const tag=[7,7,7,3,7,137,71,14,13,9,9,236,9,234,237,71,132,9,23,69,13,33,235,13,60,29,14,235,237]
  for(let i=3;i<tags.length;i+=4)tags[i]=tag[tags[i]]??7
  return 0
 }
 if(defs?.AMBER_MILE){
  const tag:Record<number,number>={1:7,2:7,20:231,30:232,40:233,65:67,101:238,114:239,116:7,117:7}
  for(let i=3;i<tags.length;i+=4)tags[i]=tag[tags[i]]??tags[i]
  return 0
 }
 if(u?.basinSize&&u?.basinY){
  if(mat.transparent){
   set(liquid)
   for(let i=0;i<batch.dirs.length;i+=3)batch.dirs[i+1]=127
   return 4
  }
  set(poolTiles)
  if(shape==='BoxGeometry'){
   // The two-sided lining must be an open tank. Strip its cap after
   // the world transform so the test also works for rotated hotel pools.
   const level=u.basinY.value
   let dst=0
   for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2]
    if(Math.abs(coords[a*5+1]-level)+Math.abs(coords[b*5+1]-level)+Math.abs(coords[c*5+1]-level)<.001)continue
    indices[dst++]=b;indices[dst++]=a;indices[dst++]=c
   }
   batch.indices=indices.slice(0,dst)
   for(let i=0;i<batch.dirs.length;i++)batch.dirs[i]*=-1
  }
  return 0
 }
 const print=source(mat)
 if(print){
  const {slot,file}=print
  if(file&&slot<=0)throw Error('unmapped art '+file)
  set(printTag+slot)
  const t=region(slot)
  for(let i=3;i<coords.length;i+=5){
   const u=coords[i],v=slot===5?1+coords[i+1]/.75:coords[i+1]
   coords[i]=(t.x+3+Math.max(0,Math.min(1,u))*(t.w-6))/8192
   coords[i+1]=1-(t.y+3+(1-Math.max(0,Math.min(1,v)))*(t.h-6))/4096
  }
  return 6
 }
 if(mat.userData.ship||mat.transparent&&layer===9&&!u?.displayAt){
  set(windowPane);return 4
 }
 return 0
}
