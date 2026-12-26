// Compare the public, unauthenticated Pages responses to the exact client,
// material and gallery bytes on disk. A local-only mode audits the manifest
// and Markdown's internal links before committing. No developer server.
import {access,readFile,readdir} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
import {samples} from './doorSamples.mjs'
import {assets} from '../../server/offline.mjs'
const exe=promisify(execFile)
const project='https://susanjay2004.github.io/equator-run/'
const local=process.argv.includes('--local')
const curl=process.argv.includes('--via-curl')
const {version}=JSON.parse(await readFile('package.json','utf8'))
const manifest=['index.html',...assets.map(f=>'assets/'+f),'gallery/index.html','gallery/light.css','gallery/light.js','gallery/scenes.js']
const guides=['README.md','docs/places.md','docs/art-direction.md','docs/geography.md','docs/testing.md','THIRD_PARTY_NOTICES.md']
manifest.push(...guides,'docs/checks.json','docs/places.geojson',
 'film/index.html','film/screen.css','film/screen.js','film/island.mp4','film/poster.jpg','src/sg/client/brand.svg')
for(let n=1;n<=20;n++)manifest.push('film/frames/'+String(n).padStart(2,'0')+'.webp')
const photos=(await readdir('docs/screens')).filter(s=>/^[\w-]+\.jpg$/.test(s))
assert.ok(photos.includes('cover.jpg')&&photos.includes('street.jpg'))
manifest.push(...photos.map(t=>'docs/screens/'+t))
const places=JSON.parse(await readFile('docs/places.geojson','utf8'))
const points=new Set([...places.features.map(p=>p.id),...samples.map(([id])=>'inside-'+id)])
const shots=JSON.parse((await readFile('gallery/scenes.js','utf8')).split('const scenes=')[1])
for(const {id,gps,shots:views} of shots){
 const pin=places.features.find(v=>v.id===id)
 assert.deepEqual(gps,pin.geometry.coordinates)
 assert.equal(views.length,2)
 manifest.push('gallery/views/'+id+'.webp',...views.map(v=>'gallery/views/'+id+'-'+v.light+'.webp'))
}
assert.equal(new Set(manifest).size,manifest.length)
const files=await Promise.all(manifest.map(async name=>{
 const bytes=await readFile(name)
 assert.ok(bytes.length>256,'Empty '+name)
 return {name,bytes}
}))
const total=files.reduce((n,f)=>n+f.bytes.length,0)
assert.ok(files[0].bytes.toString('utf8').includes('v'+version+'</span>'))
let links=0
for(const f of guides){
 const md=await readFile(f,'utf8')
 for(const [,url] of md.matchAll(/\]\(([^\s)]+)\)/g)){
  if(url.startsWith('#'))continue
  if(url.startsWith('https://')){
   if(url.startsWith(project)&&new URL(url).pathname==='/equator-run/'&&url.includes('#')){
    const id=new URL(url).hash.slice(1)
    assert.ok(points.has(id),f+' bad destination '+id)
    links++
   }
   continue
  }
  if(/^[a-zA-Z]+:/.test(url))continue
  await access(resolve(dirname(f),decodeURIComponent(url.split('#')[0])))
  links++
 }
}
console.log(version,manifest.length,'files,',total,'local bytes,',links,'internal links checked')
if(!local){
 const request=async (url,size)=>{
  if(curl){
   const cmd=process.platform==='win32'?'curl.exe':'curl'
   return (await exe(cmd,['--max-time','145','--silent','--show-error','--fail','--compressed',url],{maxBuffer:size+1048576,encoding:'buffer',windowsHide:true})).stdout
  }
  const response=await fetch(url,{signal:AbortSignal.timeout(145000),credentials:'omit'})
  if(response.status!==200)throw Error('HTTP '+response.status)
  return Buffer.from(await response.arrayBuffer())
 }
 let next=0,complete=0
 const bad=[]
 async function worker(){
  while(next<files.length){
   const {name,bytes}=files[next++]
   const url=project+name.replace(/index\.html$/,'')
   let error
   for(let i=0;i<3;i++){
    try{
     const remote=await request(url,bytes.length)
     if(!remote.equals(bytes))throw Error('expected '+bytes.length+' bytes, received '+remote.length+' bytes, different content')
     error=undefined
     break
    }catch(e){
     error=e.message.slice(0,149)
     if(i<2)await new Promise(resolve=>setTimeout(resolve,1000*(i+1)))
    }
   }
   if(error){bad.push(name);console.error(name,error)}
   else if(++complete%10===0||name.endsWith('index.html'))console.log(complete,'verified, including',name)
  }
 }
 await Promise.all([worker(),worker(),worker()])
 assert.deepEqual(bad,[])
 assert.equal(complete,files.length)
 console.log('PAGES OK',complete,'files,',total,'bytes')
}
