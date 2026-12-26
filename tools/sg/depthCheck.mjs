import {inspection} from './inspect.mjs'
import assert from 'node:assert/strict'

await inspection(process.argv[2]||'street-depth',async(p,shot,url)=>{
 await p.goto(url)
 await p.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await p.evaluate(()=>er.ready))
 await p.evaluate(()=>{
  er.g.level=0;er.g.resolution=1
  er.g.clock='hold';er.g.hour=13.35;er.g.weather='clear';er.r.apply(true,true)
 })
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>er.playing||er.crashed)
 const test=()=>p.evaluate(()=>{
  const d=er.r.d,r=d.r,t=d.colour,gl=r.getContext()
  let road=0
  const direct=r.renderBufferDirect
  r.renderBufferDirect=function(cam,scene,g,mat,o){
   if(cam===d.camera&&o.material===er.r.v.asphalt&&mat===d.coverage)road++
   return direct.apply(this,arguments)
  }
  const draw=flag=>{
   d.prepass=flag
   d.render(er.r.v.cameraPoint,er.i.sky,er.point.y)
   const rgb=new Uint8Array(t.width*t.height*4)
   gl.readPixels(0,0,t.width,t.height,gl.RGBA,gl.UNSIGNED_BYTE,rgb)
   return {rgb,count:d.stats.tris}
  }
  const a=draw(false),b=draw(true),c=draw(false)
  d.prepass=true;r.renderBufferDirect=direct
  let diff=0,base=0,max=0,n=0
  for(let j=0;j<a.rgb.length;j+=4){
   let delta=0,raw=0
   for(let t=0;t<3;t++){
    delta=Math.max(delta,Math.abs(a.rgb[j+t]-b.rgb[j+t]))
    raw=Math.max(raw,Math.abs(a.rgb[j+t]-c.rgb[j+t]))
   }
   if(raw>5)base++
   if(delta>5)diff++
   max=Math.max(max,delta)
   n++
  }
  return {base,diff,max,n,normal:a.count,prepass:b.count,road,wet:er.i.sky.wet}
 })
 const frames=async()=>p.evaluate(()=>new Promise(resolve=>{
  let i=18
  const next=()=>--i>0?requestAnimationFrame(next):resolve()
  requestAnimationFrame(next)
 }))
 for(const mode of ['car','foot','wet']){
  if(mode==='wet')await p.evaluate(()=>{er.g.weather='rain';er.g.hour=21;er.r.apply(true,true)})
  if(mode==='foot'){await p.keyboard.press('f');await p.mouse.move(550,300);await p.mouse.move(733,317,{steps:4})}
  await frames()
  const result=await test()
  console.log('Depth match',mode,result)
  await shot('depth-'+mode)
  if(mode==='wet')assert.ok(result.wet>.15,'wet-road case must include surface water')
  assert.ok(result.road>0,'the road must contribute to early depth')
  assert.ok(result.prepass>result.normal+10000,'pass must actually run')
  assert.ok(result.diff<=result.base+.00018*result.n,'new visible holes or depth changes')
 }
},{w:1100,h:620})
