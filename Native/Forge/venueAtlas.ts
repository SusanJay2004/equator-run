import './paper'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {source,region} from '../Sim/finishes'
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'

async function prints(){
 const {createCanvas,loadImage}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas')
 const atlas=createCanvas(8192,4096),pen=atlas.getContext('2d')
 pen.fillStyle='#11202e'
 pen.fillRect(0,0,8192,4096)
 const h=new Harbour(loadCity())
 const sources=new Map<number,{file?:string;page?:unknown}>()
 h.inspect=mat=>{
  const asset=source(mat)
  if(!asset||sources.has(asset.slot))return
  const {slot,t,file}=asset
  if(!file&&!(t.image?.width>0&&t.image?.height>0))throw Error('Missing art '+slot)
  sources.set(slot,{file,page:file?undefined:t.image})
 }
 for(const [j,v] of h.city.acts.entries())h.draw({group:'site',key:'site_'+j,x:v.x,z:v.z,side:v.r,weight:1})
 for(let slot=0;slot<10;slot++){
  const src=sources.get(slot)
  if(!src)throw Error('Missing source '+slot)
  const image=src.file?await loadImage(resolve('assets',src.file)):src.page
  const {x,y,w,h}=region(slot)
  pen.drawImage(image,x,y,w,h)
  console.log(slot,src.file??'printed',image.width,image.height)
 }
 const dir=resolve(process.env.EQUATOR_WORK!,'Art')
 mkdirSync(dir,{recursive:true})
 const path=join(dir,'T_VenueArt.png')
 writeFileSync(path,await atlas.encode('png'))
 writeFileSync(join(dir,'venues.json'),JSON.stringify({VenueArt:{path,mode:'venue',w:atlas.width,h:atlas.height}}))
}
prints().catch(e=>{console.error(e);process.exitCode=1})
