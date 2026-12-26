import * as T from 'three'
import {binary,detailTexture} from '../media'
import type {Optics} from '../optics'

// Keep layer IDs in the same order as tools/sg/roomMaterials.mjs.
// The intermediate Batch format reserves 1–4 for outdoor walls.
export const F={
 plain:0,floor:10,oak:11,terrazzo:12,stone:13,plaster:14,linen:15,library:16,cane:17,
 bronze:20,lacquer:21,bulb:22,led:23,paper:24,print:25,screen:26,leaf:27,tile:28,mirror:29,carpet:30,
 chrome:31,ceramic:32,frost:33,canvas:34,glow:35,vanity:36
}

function array(data:Uint8Array<ArrayBuffer>,n:number,aniso=4){
 const tex=new T.DataArrayTexture(data,n,n,8)
 tex.flipY=false
 tex.name='Street interiors'
 return detailTexture(tex,true,aniso)
}
const pauseFrame=()=>new Promise<void>(resume=>requestAnimationFrame(()=>resume()))
async function readSheets(id:string,n:number){
 const buffer=await binary('sg/house-'+id+'.webp')
 const raw=new Blob([buffer.buffer],{type:'image/webp'})
 const bitmap=await createImageBitmap(raw)
 if(bitmap.width!==6144||bitmap.height!==3072){bitmap.close();throw Error('Surface atlas: '+id)}
 const pixels=new Uint8Array(8*n*n*4)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!
 ctx.imageSmoothingQuality='high'
 ctx.setTransform(1,0,0,-1,0,n)
 try{
  for(let k=0;k<8;k++){
   await pauseFrame()
   ctx.drawImage(bitmap,1536*(k%4),1536*(k>>2),1536,1536,0,0,n,n)
   pixels.set(ctx.getImageData(0,0,n,n).data,4*k*n*n)
  }
 }finally{bitmap.close();canvas.width=canvas.height=1}
 return array(pixels,n,n>=1024?8:4)
}
class Library{
 readonly pigment={value:array(new Uint8Array(32).fill(134),1)}
 readonly relief={value:array(new Uint8Array(32).fill(128),1)}
 readonly ready={value:0}
 done=Promise.resolve(false)
 private busy=false
 private retry=0
 private size=0
 // Do not discard a working colour map if the second transfer fails.
 // The material keeps pointing at the same two uniform objects.
 request(n:number,immediate=false){
  if(this.busy||this.size===n&&!this.retry||!immediate&&this.retry>performance.now())return
  this.size=n
  this.busy=true
  this.retry=0
  this.done=this.load(n).catch(()=>{
   this.retry=performance.now()+30000
   return false
  }).finally(()=>{this.busy=false})
 }
 resume(){
  if(this.retry&&performance.now()>=this.retry)this.request(this.size)
 }
 private async load(n:number){
  if(this.pigment.value.image.width!==n){
   const tex=await readSheets('colour',n)
   const old=this.pigment.value
   this.pigment.value=tex
   this.ready.value=Math.max(this.ready.value,1)
   old.dispose()
   await pauseFrame()
  }
  if(this.relief.value.image.width!==n){
   const detail=await readSheets('grain',n)
   const old=this.relief.value
   this.relief.value=detail
   this.ready.value=2
   old.dispose()
  }
  return true
 }
}
const libraries=new WeakMap<Optics,Library>()
export function houseSurfaces(d:Optics,touch:boolean,entering=false){
 let lib=libraries.get(d)
 if(!lib){lib=new Library();libraries.set(d,lib)}
 const n=touch?512:[512,768,1024,1536][d.quality]
 lib.request(n,entering)
 return lib
}
