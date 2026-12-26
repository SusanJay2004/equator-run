// Stop at an actual shop in a loaded district. The worker's scene must
// be the one adopted on E, not a second set of geometries built on click.
import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
const samples=[
 ['kopi',-411,883,'KOPI LAB'],['library',-415,895,'远洋书局'],
 ['table',-417,873,'NOIR'],['gelam',740,-1696,'ARCHIPEL'],
 ['cloth',-448,-138,'SOLA'],['avenue',-2217,-2092,'KINETIC']
]
await inspection(process.argv[2]||'window-shopping',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 await page.evaluate(()=>{
  er.g.level=2;er.g.clock='hold';er.g.hour=16;er.g.weather='clear';er.g.resolution=1;er.r.apply(true,true)
  window.paint=async(n=8)=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))}
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 const touched=new Set()
 for(const [id,x,z,title] of samples){
  const start=await page.evaluate(async([id,x,z,title])=>{
   const {i}=er,s=survey
   const nearby=s.doorsAround(i.atlas,{x,z},228).filter(d=>d.title===title)
   const goal=id==='gelam'?nearby.find(d=>d.id==='walkin-190945523-70444.-170761'):
    id==='cloth'?nearby.find(d=>d.id.startsWith('walkin-172779689-')):
    id==='avenue'?nearby.find(d=>d.kind==='arcade'):nearby[0]
   if(!goal)return null
   await er.go({...s.doorApproach(goal,2.014),id:'local',mode:'foot',title:id,en:id,group:'街区'})
   const p=s.clearLanding(i,goal)
   if(!p)return null
   i.p.place(p);i.sync();er.r.d.invalidate();i.populate();er.refresh()
   window.targetDoor=goal;window.viewAt=performance.now()
   return {id:goal.id,kind:goal.kind}
  },[id,x,z,title])
  assert.ok(start,id+' missing')
  touched.add(start.kind)
  await page.waitForFunction(()=>{
   const m=er.r.d.storefront,w=er.rooms.doors.showcase
   return er.crashed||w.failed||(m?.room.plan.door.id===targetDoor.id&&m.mesh.visible&&m.mesh.material.uniforms.opacity.value>.49)
  },undefined,{timeout:30000}).catch(async err=>{
   console.log('Stalled',await page.evaluate(()=>{
    const m=er.r.d.storefront,w=er.rooms.doors.showcase
    return [w.target?.id,w.busy?.door.id,w.ready?.plan.door.id,m?.room.plan.door.id,m?.mesh.visible,m?.room.surface.ready.value,m?.mesh.material.uniforms.opacity.value,er.i.p.mode]
   }))
   throw err
  })
  const timing=await page.evaluate(async()=>{
   const w=er.rooms.doors.showcase,d=er.r.d
   if(w.failed||er.crashed||!d.storefront)throw Error('Window worker failed')
   const m=d.storefront
   window.testRoom=m.room
   const wait=performance.now()-viewAt
   await paint(21)
   const event=er.rooms.enter.bind(er.rooms)
   er.rooms.enter=(door)=>{
    er.rooms.enter=event
    const start=performance.now()
    event(door)
    window.delay=performance.now()-start
   }
   return {wait:+wait.toFixed(2),exposure:+m.mesh.material.uniforms.opacity.value.toFixed(2),
    size:[m.map.width,m.map.height],tris:m.room.body.geometry.index.count/3}
  })
  await shot(id)
  await page.keyboard.press('e')
  const inside=await page.evaluate(async()=>{
   const room=er.rooms.active
   if(!room)return {}
   await paint(8)
   const check={title:room.door.title,cost:+delay.toFixed(2),reused:testRoom===room.view,freed:!er.r.d.storefront}
   window.testRoom=null
   return check
  })
  console.log('Display',id,start.kind,JSON.stringify({...timing,...inside}))
  assert.equal(inside.title,title);assert.ok(inside.reused&&inside.freed)
  await shot(id+'-in')
  await page.keyboard.press('Backspace')
  await page.evaluate(()=>paint(3))
 }
 assert.equal(touched.size,3)
},{w:1366,h:768})
