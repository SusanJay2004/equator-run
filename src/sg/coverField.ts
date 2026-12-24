// Lightweight, explicitly georeferenced secondary data. It influences
// shading and density only. Water, solids and lane geometry use the vector atlas.
export const coverWidth=4096,coverHeight=2560,coverStep=14,westEdge=-28672,northEdge=-22272
export class CoverField{
 readonly cells:Uint8Array
 constructor(buffer:ArrayBuffer){
  this.cells=new Uint8Array(buffer)
  if(this.cells.length!==coverWidth*coverHeight)throw Error('Invalid WorldCover sample grid')
 }
 sample(x:number,z:number){
  const i=Math.floor((x-westEdge)/coverStep),j=Math.floor((z-northEdge)/coverStep)
  return i>=0&&j>=0&&i<coverWidth&&j<coverHeight?this.cells[j*coverWidth+i]:0
 }
 vegetation(x:number,z:number){return this.sample(x,z)>>>5}
 // Add tonal variation and vegetation in the far texture. Preserve
 // mapped water, main road and shoreline classes. No extra texture unit.
 apply(mask:Uint8Array){
  const n=this.cells.length
  if(mask.length!==4*n)throw Error('Geographic cover and terrain resolution differ')
  for(let j=0,k=0;j<n;j++,k+=4){
   const b=this.cells[j],v=b>>>5
   mask[k+3]=b?8*(b&31)+4:115
   if(!b||mask[k]<128||mask[k+2]>79||mask[k+1]>=219)continue
   const grass=v===7?205:v===6?172:v===5?148:v===4?129:v===3?102:v===2?69:30
   mask[k+1]=Math.max(mask[k+1],grass)
  }
 }
}
