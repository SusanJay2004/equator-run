// A real E-key entrance takes priority over pedestrians. Arrival shortcuts
// exercise the same streamed pavement and leave the street simulation alive.
import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
const touch=process.argv.includes('--touch')
await inspection(process.argv[2]||'streetside',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await page.evaluate(()=>er.ready))
 await page.evaluate(touch=>{
  er.g.level=touch?0:2;er.g.clock='hold';er.g.hour=13.2;er.g.weather='after'
  er.g.screen.touch=touch;er.g.resolution=1;er.r.apply(true,true)
 },touch)
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing||er.crashed)
 const start=await page.evaluate(()=>{
  window.shop=()=>er.rooms.active
  window.scene=async (steps=6)=>{
   for(let i=0;i<steps;i++)await new Promise(ok=>requestAnimationFrame(ok))
   const r=er.r.d.r
   if(er.crashed||r.getContext().isContextLost()||!document.getElementById('fault').hidden)throw Error('Room render failure')
   return {...r.info.memory}
  }
  er.command('rooms')
  const list=Array.from(document.querySelectorAll('.street-picks .entry'),b=>[b.dataset.cmd,b.querySelector('b').textContent,b.querySelector('small').textContent.split(' ')[0]])
  return list
 })
 console.log('Destinations',start)
 assert.equal(new Set(start.map(row=>row[2])).size,10)
 await shot('addresses')
 const open=async type=>{
  const cmd=start.find(row=>row[2]===type)[0]
  await page.locator('[data-cmd="'+cmd+'"]').click()
  await page.waitForFunction(()=>!er.busy&&er.playing||er.crashed)
  assert.equal(await page.evaluate(()=>shop()?.id),'street')
  const data=await page.evaluate(async()=>{
   const r=shop()
   const ready=await r.view.surface.done
   const memory=await scene()
   return {ready,visible:r.view.outdoors,memory,room:r.plan.place,title:r.door.title,id:r.door.id,
    patrons:r.view.patrons.map(({seat,body,item})=>({job:seat.job,id:body.id,
     live:body.group.parent===r.view.scene&&body.group.visible&&!!body.body.geometry.index&&body.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),
     held:item?.parent===body.group})),at:er.point.pose(),active:er.freeLook,hands:er.streetInput}
  })
  assert.ok(data.ready&&data.active&&!data.hands&&!data.visible)
  assert.equal(data.title,start.find(row=>row[2]===type)[1])
  const jobs={restaurant:['conversation','drink','reader'],cafe:['conversation','drink','reader'],hotel:['reader','reader'],lobby:['reader']}
  assert.deepEqual(data.patrons.map(x=>x.job),jobs[data.room]||[])
  assert.equal(new Set(data.patrons.map(q=>q.id)).size,data.patrons.length)
  assert.ok(data.patrons.every(q=>q.live&&q.held===(q.job!=='conversation')))
  return data
 }
 const exit=async door=>{
  if(touch)await page.locator('#street-room [data-cmd=exit]').tap()
  else await page.keyboard.press('Backspace')
  const street=await page.evaluate(async()=>{
   const memory=await scene()
   return {x:er.point.x,z:er.point.z,door:er.rooms.doors.current?.id,
    active:!!shop(),owned:!!er.r.d.interior,alive:!!document.querySelector('#street-room'),memory}
  })
  assert.ok(!street.active&&!street.owned&&!street.alive)
  assert.equal(street.door,door.id)
  assert.ok(Math.hypot(door.at.x-street.x,door.at.z-street.z)<.213)
  return street.memory
 }
 const step=async code=>{
  await page.keyboard.press(code)
  await page.evaluate(()=>scene(3))
 }
 const entrance=await open('咖啡店')
 await shot('coffee')
 const base=await exit(entrance)
 await shot('threshold')
 if(touch){
  await page.locator('#touch [data-cmd=use]').tap()
  await page.waitForFunction(()=>!!shop())
  const rect=await page.locator('#street-room .move').boundingBox()
  assert.ok(rect&&rect.x>0&&rect.x+rect.width<page.viewportSize().width)
  await page.locator('#street-room [data-cmd=view]').tap()
  assert.equal(await page.evaluate(()=>shop().first),true)
  await page.evaluate(()=>scene())
  await shot('phone')
  await exit(entrance)
  return
 }
 await step('e')
 assert.equal(await page.evaluate(()=>shop().door.id),entrance.id)
 const advance=await page.evaluate(async()=>{
  const room=shop(),p=room.position
  const start={...p},prev=er.i.clock
  for(let j=0;j<22;j++)room.tick({gas:1,steer:0},1/60)
  const elapsed=await scene(7)
  return {distance:start.z-p.z,clock:er.i.clock-prev,elapsed}
 })
 assert.ok(advance.distance>.764&&advance.clock>0)
 await page.mouse.move(462,348)
 const yaw=await page.evaluate(()=>shop().yaw)
 await page.mouse.move(559,348,{steps:4})
 assert.ok(Math.abs(await page.evaluate(()=>shop().yaw)-yaw)>.18)
 await step('v')
 assert.equal(await page.evaluate(()=>shop().first),true)
 const seen=await page.evaluate(async()=>{
  const room=shop()
  room.yaw=Math.PI;room.pitch=-.068
  await scene()
  return room.view.outdoors
 })
 assert.ok(seen)
 await shot('window')
 await page.evaluate(async()=>{
  const room=shop(),h=room.plan.host
  room.yaw=0;room.position.x=h.x;room.position.z=h.z+2.254
  await scene()
 })
 await step('e')
 assert.ok((await page.locator('#suite-voice').innerText()).length>4)
 await shot('hello')
 const after=await exit(entrance)
 // The live storefront can be installed asynchronously after 135 ms.
 // Count at the HUD removal microtask before another outdoor render, and
 // also keep our old six-frame sample, including the preview state.
 const resources=[],outdoors=[]
 for(let k=0;k<6;k++){
  await step('e')
  assert.equal(await page.evaluate(()=>shop()?.id),'street')
  await page.evaluate(()=>{
   const node=document.getElementById('street-room'),v=shop().view,d=er.r.d
   const objects=[v.body.geometry,v.body.material,v.pane.geometry,v.pane.material,
    v.shadow,v.mirror,v.shadows.map,v.sunlight.map,v.prints,v.contact]
   const freed=new Set()
   objects.forEach((o,id)=>o.addEventListener('dispose',()=>freed.add(id)))
   window.roomClosed=null
   const observer=new MutationObserver(()=>{
    if(node.isConnected)return
    observer.disconnect()
    window.roomClosed={...d.r.info.memory,released:freed.size,total:objects.length,preview:!!d.storefront}
   })
   observer.observe(node.parentNode,{childList:true})
  })
  const later=await exit(entrance)
  const row=await page.evaluate(()=>({cleared:window.roomClosed,window:er.r.d.storefront?.room.plan.door.id||''}))
  assert.ok(row.cleared&&!row.cleared.preview,'sample before outdoor preview')
  assert.equal(row.cleared.released,row.cleared.total,'release each room-owned resource')
  resources.push(row.cleared)
  outdoors.push({...later,window:row.window})
 }
 console.log('Exit memory',base,after,resources)
 console.log('Outdoor render with previews',outdoors)
 assert.ok(resources.at(-1).textures<=resources[1].textures+3)
 assert.ok(resources.at(-1).geometries<=resources[1].geometries+58)
 await step('e')
 await page.evaluate(async()=>{
  const room=shop()
  room.yaw=Math.PI
  for(let j=0;j<77&&shop();j++)room.tick({gas:1,steer:0},1/60)
  await scene()
 })
 assert.equal(await page.evaluate(()=>!!shop()),false)
 // Walk in through a local door, then take the same elevator both ways.
 const menu=()=>page.evaluate(()=>{
  er.command('rooms')
  return Array.from(document.querySelectorAll('.street-picks .entry'),b=>[b.dataset.cmd,b.querySelector('b').textContent,b.querySelector('small').textContent.split(' ')[0]])
 })
 for(const type of ['服饰店','电子商店','香氛店','生活选物店','书店','餐厅','大堂','酒店','公寓']){
  const choices=await menu()
  start.splice(0,start.length,...choices)
  assert.ok(start.some(o=>o[2]===type),type+' missing')
  const item=await open(type)
  console.log('Enter',item.room,item.title,item.memory)
  await shot(item.room)
  if(item.room==='lobby'||item.room==='hotel'){
   await page.evaluate(()=>Object.assign(shop().position,shop().plan.lift))
   await step('e')
   const upstairs=await page.evaluate(async()=>{
    const r=shop()
    r.first=true;r.yaw=Math.PI;r.pitch=-.214
    await scene()
    return {upper:r.plan.upper,room:r.plan.place,view:r.view.outdoors}
   })
   console.log('Elevator',upstairs)
   assert.ok(upstairs.view&&upstairs.upper>2.6)
   assert.equal(upstairs.room,'apartment')
   await shot(item.room+'-up')
   await page.evaluate(()=>Object.assign(shop().position,{x:0,z:-1}))
   await step('e')
   assert.equal(await page.evaluate(()=>shop().plan.place),item.room)
  }
  if(item.room==='apartment'){
   await page.evaluate(async()=>{
    const r=shop()
    r.first=true;r.yaw=0
    Object.assign(r.position,r.plan.vistas[3])
    r.pitch=-.131
    await scene()
   })
   await shot('bedroom')
   const mirror=await page.evaluate(async()=>{
    const r=shop(),point=r.plan.parts.find(q=>q.id==='vanity')
    Object.assign(r.position,{x:point.x-Math.sin(point.yaw)*1.38,z:point.z+Math.cos(point.yaw)*1.38})
    r.yaw=point.yaw;r.pitch=.078
    await scene(10)
    return r.view.u.vanity?.value
   })
   await shot('mirror')
   assert.equal(mirror,1)
   // The room has an independent camera, even while the renderer is also
   // drawing a rainy street outside its windows. A wet outdoor lens must
   // never superimpose raindrops on the kitchen or a bathroom mirror.
   const weather=await page.evaluate(async()=>{
    const r=shop(),d=er.r.d,sky=er.i.sky
    er.g.weather='storm';sky.weather='storm'
    sky.step(er.i.p,1/60,Date.UTC(2026,11,24,13),true)
    const sample=async()=>{
     d.glassWet=.61
     await scene(4)
     return {window:r.view.outdoors,rain:d.u.weather.value.w,lens:d.tone.uniforms.downpour.value}
    }
    const mirror=await sample()
    Object.assign(r.position,{x:0,z:-3.5})
    r.yaw=Math.PI;r.pitch=-.055
    return [mirror,await sample()]
   })
   console.log('Apartment in rain',weather)
   assert.ok(weather[1].window)
   assert.ok(weather.every(frame=>frame.rain>.45&&frame.lens===0))
   await shot('rain-window')
  }
  await exit(item)
 }
 // Someone walking past the glass may now be at the original position.
 // Validate the actual exit synchronously, before an ordinary walk tick
 // could conceal an overlapping spawn by pushing the player elsewhere.
 await step('e')
 const crowded=await page.evaluate(()=>{
  const i=er.i,s=i.street,from=i.p.pose(),visit=shop()
  if(visit?.id!=='street')throw Error('Failed to re-enter the last door')
  const hosts=s.hosts
  const visitor={...from,seed:12201,phase:0,speed:0,look:0}
  s.hosts=new Set([...(hosts||[]),[visitor]])
  try{
   er.rooms.exit()
   return {gap:Math.hypot(i.p.x-from.x,i.p.z-from.z),door:visit.door.id,
    near:er.rooms.doors.current?.id,grounded:i.access.stand(i.p,i.p.y,.246,i.trafficNow)!=null}
  }finally{s.hosts=hosts}
 })
 console.log('Occupied pavement',crowded)
 assert.ok(crowded.gap>.54&&crowded.gap<3.74&&crowded.grounded)
 assert.equal(crowded.near,crowded.door)
},{w:touch?844:1366,h:touch?390:768,touch})
