import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'

// Deliberately cut the network for one of the two interior atlases. Keep
// the real loader, bitmap decoder, clock, render targets and E-key controls.
await inspection(process.argv[2]||'room-retry',async(page,shot,url)=>{
 await page.addInitScript(()=>{
  const read=window.fetch.bind(window)
  window.requests={colour:0,grain:0,online:false}
  window.fetch=(input,options)=>{
   const key=String(input?.url||input).match(/house-(colour|grain)\.webp/)?.[1]
   if(key){
    requests[key]++
    if(key==='grain'&&!requests.online)return Promise.reject(new TypeError('Offline'))
   }
   return read(input,options)
  }
 })
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready,undefined,{timeout:135000})
 await page.evaluate(()=>{
  er.g.level=1;er.g.clock='hold';er.g.hour=15;er.g.weather='clear'
  er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 await page.evaluate(()=>{
  const {i}=er
  for(const d of survey.doorsAround(i.atlas,i.p,54)){
   const q=survey.clearLanding(i,d)
   if(!q)continue
   i.p.mode='foot';i.p.place(q);i.sync()
   if(!er.rooms.near&&er.rooms.doors.current?.id===d.id){
    er.r.d.invalidate();er.refresh()
    return
   }
  }
  throw Error('No available threshold')
 })
 await page.waitForFunction(()=>requests.grain===3)
 await page.evaluate(async()=>{for(let j=0;j<18;j++)await new Promise(ok=>requestAnimationFrame(ok))})
 const failed=await page.evaluate(()=>requests)
 console.log('While disconnected',failed)
 assert.deepEqual(failed,{colour:1,grain:3,online:false},'standing still must not restart a failed transfer')
 const enter=async()=>{
  await page.keyboard.press('e')
  return page.evaluate(async()=>{
   const room=er.rooms.active,lib=room.view.surface
   await lib.done
   for(let j=0;j<5;j++)await new Promise(ok=>requestAnimationFrame(ok))
   return {stage:lib.ready.value,id:room.door.id,crashed:!!er.crashed||er.r.d.r.getContext().isContextLost(),counts:requests}
  })
 }
 const fallback=await enter()
 console.log('Partial texture set',fallback)
 assert.equal(fallback.stage,1)
 assert.equal(fallback.counts.colour,1)
 assert.equal(fallback.crashed,false)
 await shot('fallback')
 await page.keyboard.press('Backspace')
 await page.waitForFunction(()=>!er.rooms.active)
 await page.evaluate(()=>requests.online=true)
 const recovered=await enter()
 console.log('Restored',recovered)
 assert.equal(recovered.id,fallback.id)
 assert.equal(recovered.crashed,false)
 assert.equal(recovered.stage,2)
 assert.equal(recovered.counts.colour,1)
 await shot('restored')
},{w:1240,h:698})
