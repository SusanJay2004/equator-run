// Export the actual draw buffers of the game without HUD or film titles.
// A proof is a fast framing pass. The final pass renders native 3840x2160 or its transpose.
import {readFile,writeFile,stat} from 'node:fs/promises'
import {stop} from 'esbuild'
import {cityPage} from '../pack.mjs'
import assert from 'node:assert/strict'
import {inspection} from '../inspect.mjs'

const label=process.argv[2]
assert.match(label,/^[a-z0-9_-]+$/i)
const dir='output/sg2070/'+label
const phone=process.argv.includes('--phone'),proof=process.argv.includes('--proof')
const whitelist=process.env.ER_FILM_SCENES?.trim()?process.env.ER_FILM_SCENES.split(',').map(Number):null
const [w,h]=phone?[9,16]:[16,9]
const scale=proof?69:240
const width=w*scale,height=h*scale
const html=await cityPage(true,false,'tools/sg/reel/entry.js')
await stop()
const elapsed=Date.now(),times=[]
const roll=phone?{
 1:[.38,{pan:1.8,tilt:8,fov:8}],2:[.42,{fov:-4}],3:[.27,{tilt:9}],4:[.53,{fov:12}],5:[.33,{fov:17,pan:-5}],6:[.59,{fov:-4}],
 8:[.38,{pan:7,fov:-3}],9:[.57,{tilt:5}],10:[.39,{sail:.44}],11:[.19,{sail:-.68}],12:[.73,{pan:-2}],13:[.25,{fov:-4}],14:[.63],
 15:[.52,{pan:4,tilt:5,fov:5}],16:[.47,{pan:7}],17:[.32,{fov:-4}],19:[.37],20:[.62,{fov:6,tilt:3}]
}:{
 1:[.41],2:[.51],3:[.68],4:[.71],5:[.66],6:[.38],7:[.57],8:[.38],
 9:[.74],10:[.47],11:[.56],12:[.44],13:[.28],14:[.64],15:[.65],16:[.48],
 17:[.48],18:[.47],19:[.51],20:[.62]
}
await inspection(label,async(page,shoot,base)=>{
 page.setDefaultTimeout(245000)
 await page.route(base,r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
 await page.goto(base)
 await page.waitForFunction(()=>window.er?.ready||!document.querySelector('#fault').hidden)
 const expected=Object.keys(roll).filter(k=>!whitelist||whitelist.includes(+k)).length
 assert.ok(expected&&(!whitelist||expected===whitelist.length),'No matching print in this orientation')
 const count=await page.evaluate(()=>{
  er.g.level=3;er.g.resolution=1;er.g.taa=true
  er.r.apply(true,false,true);er.busy=true
  return expedition.points.length
 })
 assert.equal(count,20)
 for(const [indexStr,[t,adjust]] of Object.entries(roll)){
  const index=+indexStr
  if(whitelist&&!whitelist.includes(index))continue
  const loc=await page.evaluate(n=>expedition.block(n-1),index)
  const name=String(index).padStart(2,'0')+'-'+loc.id+'.png'
  const [item,meta]=await Promise.all([
   page.waitForEvent('download'),
   page.evaluate(config=>expedition.printShot(config),{name,t,adjust,width,height})
  ])
  const path=dir+'/'+name
  await item.saveAs(path)
  await item.delete()
  if([2,6,13,17].includes(index)){
   assert.equal(loc.role,[2,6,13,17].indexOf(index))
   assert.ok(meta.eyelids<.02,'Portrait taken during a blink: '+name)
  }
  assert.equal((await stat(path)).size,meta.length)
  const file=await readFile(path)
  assert.equal(file.readUInt32BE(16),width)
  assert.equal(file.readUInt32BE(20),height)
  assert.ok(meta.length>width*height*.098)
  console.log(name,width,height,Math.round(meta.triangles/1000)+'k triangles',meta.length,Math.round((Date.now()-elapsed)*.001)+'s')
  times.push({name,t,loc,meta})
  await writeFile(dir+'/prints.json',JSON.stringify(times,null,1))
 }
 assert.equal(times.length,expected)
},{w:w*79,h:h*79,skip:true})
