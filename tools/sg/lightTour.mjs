// The two sides of each gallery shot use exactly the same in-game pin
// and lighting presets as the links in the public version.
import {inspection} from './inspect.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const name=process.argv[2]||'gallery'
assert.match(name,/^[a-z0-9_-]+$/i)
const directory='output/sg2070/'+name
const scenes=[
 ["street","罗敏申路","Robinson Road · McCallum Street","street","midnight"],
 ["robinson","罗敏申路 · 驾驶","Robinson Road · Drive","sunset","lightning"],
 ["market","老巴刹","Lau Pa Sat","street","blue"],
 ["merlion","鱼尾狮公园","Merlion Park","lagoon","blue"],
 ["sands","滨海湾金沙","Marina Bay Sands","sunset","blue"],
 ["skypark","空中花园","Sands SkyPark","lagoon","blue"],
 ["gardens","滨海湾花园","Gardens by the Bay","lagoon","blue"],
 ["haji","哈芝巷","Haji Lane","street","midnight"],
 ["nus","新加坡国立大学","NUS · University Town","lagoon","sunset"],
 ["ntu","南洋理工大学","NTU · The Hive","street","blue"],
 ["uss","环球影城广场","Universal Studios Singapore","lagoon","blue"],
 ["sentosa","西乐索海滩","Sentosa · Siloso Beach","lagoon","sunset"],
 ["jewel","星耀樟宜","Jewel Changi Airport","street","blue"]
]
const atlas=JSON.parse(await readFile('docs/places.geojson','utf8'))
const records=[]
await inspection(name,async(p,shot,base)=>{
 await p.addInitScript(()=>localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({level:3,resolution:1})))
 await p.goto(base)
 await p.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:165000})
 assert.ok(await p.evaluate(()=>er.ready))
 const session=await p.context().newCDPSession(p)
 for(const [id,title,en,...lights] of scenes){
  if(process.argv[3]&&!process.argv[3].split(',').includes(id))continue
  const gps=atlas.features.find(f=>f.id===id).geometry.coordinates
  const shots=[]
  for(const light of lights){
   const frame=await p.evaluate(async({id,light})=>{
    const ref=er.map.pins.find(t=>t.id===id)
    if(!ref||!er.book.stageLight(light))throw Error(id+' / '+light)
    er.g.screen.hud=false
    er.changed(true)
    await er.go(ref)
    for(let i=0;i<32;i++)await new Promise(requestAnimationFrame)
    if(!er.playing||er.crashed||!document.querySelector('#loading').hidden)throw Error('Scene failed '+id)
    return {light,hour:er.g.hour,weather:er.g.weather,x:er.point.x,z:er.point.z}
   },{id,light})
   const {data}=await session.send('Page.captureScreenshot',{format:'webp',quality:90,fromSurface:true})
   const bytes=Buffer.from(data,'base64')
   assert.ok(bytes.length>16000)
   const shotId=id+'-'+light
   await writeFile(directory+'/'+shotId+'.webp',bytes)
   await shot(shotId)
   if(shots.length)assert.ok(Math.hypot(frame.x-shots[0].x,frame.z-shots[0].z)<1)
   shots.push(frame)
   console.log(shotId,frame.hour,frame.weather,bytes.length)
  }
  records.push({id,title,en,gps,shots:shots.map(({light,hour,weather})=>({light,hour,weather}))})
 }
 await session.detach()
 await writeFile(directory+'/scenes.js','const scenes='+JSON.stringify(records,null,1)+'\n')
},{w:1728,h:972})
