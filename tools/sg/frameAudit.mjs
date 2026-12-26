// Read our own non-interlaced, 8-bit Chrome screenshots. No image editor,
// GPU or third-party codec required. This checks visible content, not art
// direction. Keep dim and low-contrast results for manual inspection too.
import {readFile,writeFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {captureFolder,fixedCaptures} from './capturePlan.mjs'

const base='output/sg2070/'
function pixels(file){
 assert.equal(file.toString('hex',0,8),'89504e470d0a1a0a')
 assert.equal(file.toString('ascii',12,16),'IHDR')
 const width=file.readUInt32BE(16),height=file.readUInt32BE(20)
 const channels=file[25]===2?3:file[25]===6?4:0
 assert.ok(channels&&file[24]===8&&file[28]===0)
 assert.ok(width>=280&&height>=240&&width*height<=4096*2400)
 const data=[]
 for(let k=8;k<file.length;){
  const len=file.readUInt32BE(k)
  assert.ok(k+len+12<=file.length)
  if(file.toString('ascii',k+4,k+8)==='IDAT')data.push(file.subarray(k+8,k+8+len))
  k+=len+12
 }
 const stride=width*channels+1
 const buf=inflateSync(Buffer.concat(data),{maxOutputLength:stride*height})
 assert.equal(buf.length,stride*height)
 // Reverse the PNG scanline filters in place.
 for(let y=0;y<height;y++){
  const pos=y*stride,method=buf[pos]
  if(!method)continue
  const end=pos+stride
  if(method===1){
   for(let i=pos+1+channels;i<end;i++)buf[i]+=buf[i-channels]
  }else if(method===2){
   if(y)for(let i=pos+1;i<end;i++)buf[i]+=buf[i-stride]
  }else{
   assert.ok(method===3||method===4)
   for(let i=pos+1;i<end;i++){
    const a=i>pos+channels?buf[i-channels]:0
    const b=y?buf[i-stride]:0
    if(method===3)buf[i]+=(a+b)>>1
    else{
     const c=y&&i>pos+channels?buf[i-stride-channels]:0
     const left=Math.abs(b-c),up=Math.abs(a-c),corner=Math.abs(a+b-2*c)
     buf[i]+=left<=up&&left<=corner?a:up<=corner?b:c
    }
   }
  }
 }
 const sample=(edge)=>{
  const colors=new Set()
  let n=0,m=0,m2=0,clip=0
  for(let y=0;y<54;y++)for(let x=0;x<96;x++){
   const row=Math.floor(height*(edge+(1-2*edge)*(y+.5)/54))
   const col=Math.floor(width*(edge+(1-2*edge)*(x+.5)/96))
   const i=row*stride+1+col*channels
   const r=buf[i],g=buf[i+1],b=buf[i+2],l=(r+g+g+b)/4
   n++;m+=l;m2+=l*l
   if(l<2||l>253)clip++
   colors.add((r>>3)*1024+(g>>3)*32+(b>>3))
  }
  const avg=m/n
  return {mean:+avg.toFixed(2),contrast:+Math.sqrt(Math.max(0,m2/n-avg*avg)).toFixed(2),
   colors:colors.size,clipped:+(clip*100/n).toFixed(2)}
 }
 return {width,height,full:sample(0),focus:sample(.18)}
}
export async function auditFrames(sources,{partial=false}={}){
 const frames=[],resolutions={},counts={}
 const cacheFile=base+'frame-samples-v1.json'
 let cache={}
 try{cache=JSON.parse(await readFile(cacheFile,'utf8'))}catch{}
 let fresh=0
 for(const [key,label] of Object.entries(sources)){
  for(const s of [key,label])assert.match(s,/^[\w-]+$/)
  const file=base+label+'/'+key+'.log'
  const log=await readFile(file,'utf8')
  const shots=new Set([...log.matchAll(/^Shot ([\w=.-]+) [\d.]+\s*$/gm)].map(row=>row[1]))
  if(Object.hasOwn(fixedCaptures,key))for(const id of fixedCaptures[key])shots.add(id)
  const sub=Object.hasOwn(captureFolder,key)?captureFolder[key]:key
  if(!shots.size){
   if(partial)continue
   throw Error('No screenshots for '+key)
  }
  counts[key]=shots.size
  for(const id of shots){
   const png=await readFile(base+label+'-'+sub+'/'+id+'.png')
   const hash=createHash('sha256').update(png).digest('hex')
   if(!cache[hash]){cache[hash]=pixels(png);fresh++}
   const row={key,id,...cache[hash]}
   const size=row.width+'x'+row.height
   resolutions[size]=(resolutions[size]||0)+1
   frames.push(row)
  }
  if(frames.length%70<shots.size)console.log(frames.length,'captures processed, through',key)
 }
 await writeFile(cacheFile,JSON.stringify(cache))
 const bottom=(part,metric,n=6)=>[...frames].sort((a,b)=>a[part][metric]-b[part][metric]).slice(0,n)
 // A visible HUD can hide a camera embedded in solid geometry.
 const blank=frames.filter(t=>t.full.colors<4||t.full.contrast<1||t.full.clipped>99.5||
  (t.focus.colors<10&&t.focus.contrast<1.5))
 const review=frames.filter(t=>t.focus.colors<40||t.focus.contrast<4||t.focus.clipped>80)
 const summary={files:frames.length,groups:Object.keys(counts).length,resolutions,counts,blank:blank.length,
  centresForReview:review.length}
 await writeFile(base+'capture-survey.json',JSON.stringify({summary,review,blank,frames},null,1))
 console.log('Screen survey',frames.length,'files,',fresh,'new,',blank.length,'blank,',review.length,'check centre')
 console.log('Lowest centre contrast',bottom('focus','contrast').map(t=>t.key+'/'+t.id+' '+t.focus.contrast).join(', '))
 assert.ok(frames.length)
 assert.deepEqual(blank,[],'Blank captures, see capture-survey.json')
 return summary
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const sources={}
 for(const label of process.argv.slice(2)){
  assert.match(label,/^[\w-]+$/)
  const run=JSON.parse(await readFile(base+label+'/checks.json','utf8'))
  for(const {key,code} of run.rows)if(!code)sources[key]=label
 }
 await auditFrames(sources,{partial:true})
}
