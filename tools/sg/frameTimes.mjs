// Optional timing run in a fresh local browser. It doesn't change the game,
// the user's save, or the published verification score. Times here measure
// the browser's animation callbacks, not monitor scanout or input latency.
import {inspection} from './inspect.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

const label=process.argv[2]||'frames'
assert.match(label,/^[a-zA-Z0-9_-]+$/)
const get=(key,fallback)=>process.argv.slice(3).find(q=>q.startsWith('--'+key+'='))?.slice(key.length+3)??fallback
const route=get('route','keys'),quality=Number(get('quality','4')),seconds=Number(get('seconds',route==='lane'?'40':'8'))
const width=Number(get('width','1920')),height=Number(get('height','1080'))
const hour=Number(get('hour','17')),weather=get('weather','clear')
assert.ok(hour>=0&&hour<24&&['clear','after','rain'].includes(weather),'invalid time or weather')
assert.ok(['keys','bike','lane'].includes(route),'route must be keys, bike or lane')
assert.ok(Number.isInteger(quality)&&quality>=0&&quality<=4)
assert.ok(seconds>=2&&seconds<=300)
for(const n of [width,height])assert.ok(Number.isInteger(n)&&n>=320&&n<=4096)

await inspection(label,async (page,shot,url)=>{
 page.setDefaultTimeout(170000+seconds*1000)
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden)
 assert.ok(await page.evaluate(()=>er.ready),'startup')
 await page.evaluate(({quality,hour,weather})=>{
  Object.assign(er.g,{level:quality,resolution:1,clock:'hold',hour,weather,taa:true})
  er.r.apply(true,true)
 },{quality,hour,weather})
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing||er.crashed)
 if(route==='bike'){
  await page.keyboard.press('b')
  await page.waitForFunction(()=>er.point.bike||er.crashed)
 }
 const init=await page.evaluate(async route=>{
  const {i,r}=er,{p,n,traffic}=i
  if(er.crashed||p.mode!=='car'||!!p.bike!==(route==='bike'))throw Error('Unknown driving state')
  if(route==='lane'){
   // Control only the test vehicle's trajectory on the loaded street
   // graph. This gives the renderer a repeatable moving camera with
   // regular traffic. It intentionally bypasses contact and steering.
   const {e,chain}=n.near(p,{heading:p.yaw})[0]
   const start=Math.abs(chain-n.start[e])
   const lane=[0,1,2].map(l=>{
    const a=n.position(e,start,l)
    return {l,d:Math.hypot(a.x-p.x,a.z-p.z)}
   }).sort((a,b)=>a.d-b.d)[0].l
   const c=traffic.cars[0].route
   const line=new c.constructor(n,c.lights,new c.rng.constructor(871),e,lane)
   line.possible(start)
   const a={},b={}
   p.travel=(k,wet,dt)=>{
    if(!k.gas)return
    p.speed=Math.min(24.15,p.speed+dt*10)
    const ds=p.speed*dt
    line.advance(ds)
    line.sample(line.progress-2,a)
    line.sample(line.progress+3,b)
    line.sample(line.progress,p)
    p.yaw=Math.atan2(b.x-a.x,a.z-b.z)
    p.vx=Math.sin(p.yaw)*p.speed;p.vz=-Math.cos(p.yaw)*p.speed
    p.wheel+=ds/.35;p.odometer+=ds
    p.lane=n.street(line.point.e);p.grade=Math.atan2(b.y-a.y,5)
   }
  }
  const gl=r.d.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  return {gpu,model:p.model,x:p.x,z:p.z,odometer:p.odometer,trafficScale:i.trafficScale}
 },route)
 console.log('Start',JSON.stringify(init))
 await page.waitForTimeout(1450)
 await shot('start')
 await page.evaluate(async()=>{
  for(let i=0;i<21;i++)await new Promise(next=>requestAnimationFrame(next))
 })
 await page.keyboard.down('w')
 const sample=await page.evaluate(async seconds=>{
  const {r,i}=er,{p}=i,{d}=r
  const frame=()=>new Promise(next=>requestAnimationFrame(next))
  const gl=d.r.getContext(),query=gl.getProgramInfoLog
  let shaderQueries=0
  gl.getProgramInfoLog=function(...args){shaderQueries++;return query.apply(this,args)}
  const begin=await frame(),rows=[]
  let prev=begin,peak=0
  do{
   const now=await frame()
   if(er.crashed||!er.playing||p!==i.p)throw Error('Driving interrupted')
   peak=Math.max(peak,Math.abs(p.speed))
   rows.push([+(now-prev).toFixed(3),d.quality,d.stats.width,d.stats.height,
    d.stats.tris,d.stats.calls,i.traffic.cars.length,d.rigid?.count||0,
    +p.speed.toFixed(2),+p.x.toFixed(2),+p.z.toFixed(2)])
   prev=now
  }while(prev-begin<seconds*1000)
  gl.getProgramInfoLog=query
  return {rows,elapsed:prev-begin,peak,road:p.lane?.name,odometer:p.odometer,
   lost:gl.isContextLost(),crashed:er.crashed,shaderQueries}
 },seconds)
 await page.keyboard.up('w')
 await shot('end')
 const {rows,elapsed,peak,road,odometer}=sample
 assert.ok(!sample.lost&&!sample.crashed&&peak>4&&rows.length>15)
 const dt=rows.map(r=>r[0]).sort((a,b)=>a-b)
 const count=dt.length
 const q=(p)=>dt[Math.ceil(count*p)-1]
 const resolutions={}
 for(const [,q,w,h] of rows){
  const key=w+'x'+h+' @ '+q
  resolutions[key]=(resolutions[key]||0)+1
 }
 const result={route,quality,hour,weather,viewport:[width,height],...init,frames:count,
  seconds:+(elapsed/1000).toFixed(3),fps:+(1000*count/elapsed).toFixed(2),
  ms:{p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)},over50:dt.filter(t=>t>50.01).length,
  over100:dt.filter(t=>t>100.01).length,resolutions,road,shaderQueries:sample.shaderQueries,
  metres:+(odometer-init.odometer).toFixed(2),maxKmh:+(peak*3.6).toFixed(1)}
 console.log('TIMING',JSON.stringify(result))
 const fields=['ms','quality','width','height','triangles','calls','cars','motionSlots','speed','x','z']
 await writeFile('output/sg2070/'+label+'/timings.json',JSON.stringify({result,fields,rows}))
},{w:width,h:height})
