import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {parseIsland,type Atlas} from './atlas'
import type {DistrictFiles} from './tilePackets'
export const districtFiles=new WeakMap<Atlas,DistrictFiles>()
declare global{
 interface Window{SGMedia?:Record<string,string>}
}
declare const __SG_BYTES__:Readonly<Record<string,number>>
let loaded:((key:string,retry?:number)=>void)|undefined
export function report(fn?:typeof loaded){loaded=fn}
export function resource(key:string){
 return window.SGMedia?.[key]||'assets/'+key
}
// Only recover the failed resource. Don't request the other 30 files again
// or accidentally send an embedded data URL over the network.
async function readAsset<U>(key:string,value:string,read:(url:string)=>Promise<U>){
 if(value.startsWith('data:'))return read(value)
 for(let attempt=0;;attempt++){
  try{return await read(attempt?value+'?retry='+attempt:value)}
  catch(cause){
   if(attempt>=2)throw new Error('连续三次无法载入 '+key+'。请检查网络后重新载入，或下载离线包。',{cause})
   loaded?.(key,attempt+1)
   await new Promise(resolve=>setTimeout(resolve,attempt?1500:450))
  }
 }
}
export async function binary(key:string){
 const data=await bytes(key)
 loaded?.(key)
 return data
}
async function bytes(key:string){
 const value=resource(key)
 if(value.startsWith('data:')){
  const enc=value.slice(value.indexOf(',')+1)
  const fast=(Uint8Array as any).fromBase64
  if(fast)return (Uint8Array as any).fromBase64(enc) as Uint8Array<ArrayBuffer>
  const b=atob(enc),a=new Uint8Array(b.length)
  for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i)
  return a
 }
 return readAsset(key,value,async url=>{
  const r=await fetch(url)
  if(!r.ok)throw Error('HTTP '+r.status+' for '+key)
  const data=new Uint8Array(await r.arrayBuffer())
  const length=typeof __SG_BYTES__!=='undefined'?__SG_BYTES__[key]:0
  if(length&&data.byteLength!==length)throw Error('Incomplete transfer of '+key)
  return data
 })
}
export async function islandData(){
 const [v,e,c,veg,profiles]=await Promise.all([binary('singapore.sgmap'),binary('relief.sgh'),binary('passages.sgp'),binary('vegetation.sgv'),binary('grades.sgg')])
 const a=await parseIsland(v,e,c,veg,profiles)
 districtFiles.set(a,[v,e,c,veg,profiles])
 return a
}
async function panorama(key:string){
 const buf=(await binary('sg/'+key+'_puresky_2k.hdr')).buffer
 const h=new HDRLoader().parse(buf)
 const t=new T.DataTexture(h.data,h.width,h.height,T.RGBAFormat,T.HalfFloatType)
 t.flipY=true;t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export function detailTexture<U extends T.Texture>(t:U,repeat=true,aniso=8){
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=T.LinearMipmapLinearFilter
 t.magFilter=T.LinearFilter;t.anisotropy=aniso;t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export async function imageAsset(key:string,repeat=true,aniso=8){
 const img=await readAsset(key,resource(key),url=>new T.TextureLoader().loadAsync(url))
 loaded?.(key)
 return detailTexture(img,repeat,aniso)
}
async function vapour(){
 const raw=await binary('sg/stratus.sgc')
 const n=96
 if(raw.length!==n**3)throw Error('Cloud field is incomplete')
 const volume=new T.Data3DTexture(raw,n,n,n)
 volume.format=T.RedFormat;volume.type=T.UnsignedByteType
 volume.magFilter=volume.minFilter=T.LinearFilter
 volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping
 volume.unpackAlignment=1;volume.needsUpdate=true
 return volume
}
export async function paintSet(){
 const tex=(n:string,m:string)=>imageAsset('sg/'+n+'_'+m+'_1k.jpg')
 const tar=(m:string)=>tex('asphalt_02',m),block=(m:string)=>tex('concrete_pavement',m)
 const [dawn,sky,road,grain,rough,pave,pits,pigment,concrete,rock,grass,turf,sand,shore,rooms,retail,passage,ads,skylineRooms,branches,canopies,billboards,murals,moon,volume,complexions]=await Promise.all([
  panorama('kloppenheim_06'),panorama('kloppenheim_03'),tar('diff'),tar('nor_gl'),tar('arm'),block('diff'),block('nor_gl'),block('arm'),
  tex('concrete_wall_007','diff'),tex('concrete_wall_007','nor_gl'),
  tex('leafy_grass','diff'),tex('leafy_grass','nor_gl'),tex('coast_sand_04','diff'),tex('coast_sand_04','nor_gl'),
  imageAsset('interiors.webp',false),imageAsset('galleria.webp',false),imageAsset('arcades.webp',false),
  imageAsset('posters.webp',false),imageAsset('sg/skyrooms.webp',false),imageAsset('sg/botanic.webp',false,4),imageAsset('plants.webp',false,4),imageAsset('sg/billboards.webp',false,8),imageAsset('sg/murals.webp',false,8),imageAsset('sg/lroc_color_poles_1k.jpg',false,2),vapour(),imageAsset('sg/complexions.webp',false,4)
 ])
 return {dawn,sky,road,grain,rough,pave,pits,pigment,concrete,rock,grass,turf,sand,shore,rooms,retail,passage,ads,skylineRooms,branches,canopies,billboards,murals,moon,volume,complexions}
}
export type Materials=Awaited<ReturnType<typeof paintSet>>
