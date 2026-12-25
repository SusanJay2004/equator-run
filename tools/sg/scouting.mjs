import {run} from './harness.mjs'
import {createInterface} from 'node:readline'
import {build} from 'esbuild'
import {mkdir} from 'node:fs/promises'

const patch=`
 import {mcCallum} from './src/sg/canopy'
 import {university,nanyang} from './src/sg/campus'
 import {merlion} from './src/sg/merlion'
 import {siloso} from './src/sg/siloso'
 import {palawan} from './src/sg/palawan'
 import {sentosa} from './src/sg/sentosa'
 import {changi} from './src/sg/changi'
 import {gardens} from './src/sg/gardens'
 import {marinaShow,arena} from './src/sg/marinaShow'
 import {skyResort} from './src/sg/sands'
 import {tropical} from './src/sg/tropical'
 import {collyer} from './src/sg/collyer'
 import {buildings,reliefModel} from './src/sg/buildings'
 import {Fabric} from './src/sg/fabric'
 import {Performer} from './src/sg/performer'
 import {SuperSport} from './src/sg/superSport'
 import {Portrait} from './src/sg/portrait'
 import {Streams} from './src/sg/stream'
 import {shopping} from './src/sg/promenade'
 import {skywalks} from './src/sg/walkways'
 import {LinkTraffic} from './src/sg/linkTraffic'
 import {fixtures} from './src/sg/fixtures'
 import {avenues} from './src/sg/avenues'
 import {wallProgram} from './src/sg/facade'
 import {finalGrade} from './src/sg/film'
 import {atmosphere} from './src/sg/helios'
 const {a,d,f,stream,roadbed,greens,words,lighting}=window.lab
 for(const id of window.lab.reliefModel)reliefModel.add(id)
 const passes=new Streams(d)
 buildings(passes,f,a,words)
 const asphalt=avenues(passes,f,roadbed)
 shopping(passes,a,f,words,lighting,greens)
 fixtures(passes,roadbed,f,words,lighting,greens)
 const rebind=new Set(window.lab.reload)
 if(rebind.has('cast'))window.lab.recast(Performer,SuperSport,Portrait)
 for(const [group,fn] of [['canopy',mcCallum],['campus',university],['campus',nanyang],['park',merlion],['beach',siloso],['beach',palawan],['sentosa',sentosa],['jewel',changi],['gardens',gardens]]){
  if(!rebind.has(group))continue
  const city=window.lab.landmarks
  const at=city.acts.length
  fn(city)
  const added=city.acts.splice(at)
  for(const entry of added){
   const i=city.acts.findIndex(t=>t.x===entry.x&&t.z===entry.z&&t.r===entry.r)
   if(i<0)city.acts.push(entry)
   else{
    city.acts[i].chunk?.dispose()
    city.acts[i]=entry
   }
  }
 }
 if(rebind.has('show')){
  const city=window.lab.landmarks
  const j=city.acts.findIndex(entry=>entry.x===arena.x&&entry.z===arena.z&&entry.r===1375)
  if(j<0)throw Error('Marina show is not registered')
  city.acts[j].chunk?.dispose()
  city.acts.splice(j,1)
  marinaShow(city)
 }
 if(rebind.has('waterline')){
  const city=window.lab.landmarks
  const seen=new Set()
  for(let i=city.acts.length-1;i>=0;i--){
   const t=city.acts[i]
   if(!t.job?.key.startsWith('site/quay-'))continue
   if(seen.has(t.job.key))throw Error('Duplicate site '+t.job.key)
   seen.add(t.job.key)
   t.chunk?.dispose()
   city.acts.splice(i,1)
  }
  collyer(city)
 }
 if(rebind.has('mall')){
  const city=window.lab.landmarks
  for(let j=city.acts.length-1;j>=0;j--){
   const entry=city.acts[j]
   if(!entry.job?.key.startsWith("site/sands-"))continue
   entry.chunk?.dispose()
   city.acts.splice(j,1)
  }
  skyResort(city)
  for(const id of window.lab.reliefModel)reliefModel.add(id)
 }
 if(rebind.has('flora')){
  const city=window.lab.landmarks
  for(let j=city.acts.length-1;j>=0;j--){
   const entry=city.acts[j]
   if(!entry.job?.key.startsWith("site/flora-"))continue
   entry.chunk?.dispose()
   city.acts.splice(j,1)
  }
  tropical(city)
  for(const id of window.lab.reliefModel)reliefModel.add(id)
 }
 const code=(mat,fragment)=>{
  if(mat.fragmentShader===fragment)return
  mat.fragmentShader=fragment
  mat.needsUpdate=true
 }
 const dummy=new Fabric({u:{}})
 code(f.laminate,dummy.laminate.fragmentShader)
 code(f.walls,wallProgram)
 code(f.standard,dummy.standard.fragmentShader)
 code(f.greens,dummy.greens.fragmentShader)
 code(d.sky.material,atmosphere)
 code(d.tone,finalGrade)
 dummy.dispose()
 if(rebind.has('bridge')){
  const links=skywalks(passes,a,roadbed,f,words,greens)
  if(window.lab.houses)Object.assign(window.lab.houses,new LinkTraffic(links))
 }
 for(const layer of passes.list){
  if(!layer.group||!rebind.has('*')&&!rebind.has(layer.group))continue
  const i=stream.list.findIndex(s=>s.group===layer.group)
  if(i<0)throw Error('No original layer for '+layer.group)
  stream.list[i].dispose()
  stream.list[i]=layer
 }
 if(!Array.from(rebind).some(v=>v==='*'||v.startsWith('road')))asphalt.dispose()
 d.invalidate()
`
async function reload(p,groups){
 const r=await build({stdin:{contents:patch,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,minify:false,
  format:'iife',target:'es2022',loader:{'.webp':'empty'},
  plugins:[{name:'reuse-engine',setup(build){
   build.onResolve({filter:/^three$/},()=>({namespace:'bench',path:'three'}))
   build.onLoad({filter:/.*/,namespace:'bench'},()=>({contents:'module.exports=window.lab.T'}))
  }}]})
 await p.evaluate(g=>window.lab.reload=g,groups)
 await p.addScriptTag({content:r.outputFiles[0].text})
}

// Interactive art inspection, separate from the shipped page. Enter one
// line per pass: folder [layers separated by +, or -] name,x,z,... [shots]
// Type quit to close Chromium and the local-only server.
const w=Number(process.argv[2])||1360
await run('tools/sg/clapper.ts',async p=>{
 await p.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:120000})
 const lines=createInterface({input:process.stdin,terminal:false})
 console.log('Studio ready')
 for await(const s of lines){
  if(s.trim()==='quit'){lines.close();process.stdin.pause();return}
  try{
   const [dir,mode,...shots]=s.trim().split(/\s+/)
   if(!/^[a-zA-Z0-9_-]+$/.test(dir)||!mode)throw Error('Folder or operation missing')
   const path='output/sg2070/'+dir+'/'
   await mkdir(path,{recursive:true})
   if(mode!=='-')await reload(p,mode.split('+'))
   for(const work of shots){
    const [name,...config]=work.split(',')
    if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Invalid shot')
    const opts=config.map(s=>Number.isNaN(+s)?s:+s)
    const stamp=await p.evaluate(async q=>{
     window.lab.d.time=q[15]??116
     return window.view(...q)
    },opts)
    await p.screenshot({path:path+name+'.png',timeout:45000})
    console.log(name,stamp)
   }
  }catch(e){console.error(e.message)}
  console.log('Studio ready')
 }
},w,Math.round(w*9/16),'live')
