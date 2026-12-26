import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
await inspection(process.argv[2]||'handovers',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 await page.evaluate(()=>{
  er.g.level=2;er.g.clock='hold';er.g.hour=17;er.g.weather='clear';er.g.resolution=1;er.r.apply(true,true)
  window.paint=async n=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))}
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 console.log('Startup',await page.evaluate(async()=>{
  await paint(94)
  const {cast}=er.r.v
  window.build=[]
  const old=cast.actor.bind(cast)
  cast.actor=(id=er.i.active)=>{
   const fresh=!cast.actors.has(id)
   const t=performance.now(),c=old(id)
   if(fresh)window.build.push([id,+(performance.now()-t).toFixed(1),c.body.geometry.index.count/3])
   return c
  }
  return JSON.stringify([er.r.start,er.i.p.mode,[...cast.actors.keys()]])
 }))
 for(const n of [3,1,0,2,3,2,1,0]){
  await page.keyboard.press('Digit'+(n+1))
  const current=await page.evaluate(async()=>{
   await paint(5)
   if(er.crashed)throw Error('lost renderer')
   return er.i.active
  })
  assert.equal(current,n)
 }
 const lab=await page.evaluate(async()=>{
  const {cast}=er.r.v
  const t=performance.now(),other=new cast.constructor(cast.sim,cast.d,cast.f,cast.words,cast.data)
  const m=other.actor(2),elapsed=performance.now()-t
  m.pose({clock:1,phase:.21,speed:1,talk:.7})
  const guestBody=cast.actor(2)
  const separate=m!==guestBody&&m.skeleton!==guestBody.skeleton&&m.face.skin.material!==guestBody.face.skin.material
  other.dispose()
  await paint(5)
  return {build,remote:+elapsed.toFixed(2),separate,heap:Math.round(performance.memory.usedJSHeapSize/1048576)}
 })
 console.log('Cast',JSON.stringify(lab))
 assert.ok(lab.separate)
 assert.ok(lab.build.every(([id,ms])=>ms<120)&&lab.remote<120,'first character switch still constructing a full mesh on the frame thread')
},{w:1280,h:720})
