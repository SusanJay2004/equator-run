// These long walls used to have a single datum. At the uphill end a
// canopy could intersect the body, even if there was room for the camera.
import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
const locations=[["walkin-190945068-79005.-161577",790,-1616],
 ["walkin-439272275-42184.-278757",422,-2788],
 ["walkin-4548826--815828.-47042",-8158,-470],
 ["walkin-21118071--678766.-1780731",-6788,-17807],
 ["walkin-599416637--1227883.-773914",-12279,-7739],
 ["walkin-715350847--723615.-51225",-7236,-512],
 ["walkin-715350847--719158.-51918",-7192,-519]]
await inspection(process.argv[2]||'thresholds',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 await page.evaluate(()=>{
  er.g.level=2;er.g.clock='hold';er.g.hour=16;er.g.weather='clear';er.g.resolution=1;er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 const low=[]
 for(const [id,x,z] of locations){
  const entry=await page.evaluate(async([id,x,z])=>{
   const {i}=er,s=survey
   const goal=s.doorsAround(i.atlas,{x,z},3).find(d=>d.id===id)
   if(!goal)return
   await er.go({...s.doorApproach(goal,2.21),id:'grade',mode:'foot',title:goal.title,en:'SINGAPORE',group:'街区'})
   const q=s.clearLanding(i,goal)
   if(!q)return
   i.p.place(q);i.sync();er.r.d.invalidate();i.populate();er.refresh()
   for(let k=0;k<9;k++)await new Promise(r=>requestAnimationFrame(r))
   const gaps=[]
   for(const along of [-.32,.0,.32])for(const d of [.53,.83,1.06,1.29]){
    const p=s.doorApproach(goal,d,along)
    const start={...p,y:goal.y+.481}
    const gap=i.mesh.trace(start,{...p,y:goal.y+3.07},.01)+.481
    gaps.push(+gap.toFixed(3))
   }
   const cam=er.r.d.camera,at=cam.position.clone().set(goal.x,goal.y+1.67,goal.z)
   const dx=cam.position.x-goal.x,dz=cam.position.z-goal.z
   const front=(dx*Math.sin(goal.yaw)-dz*Math.cos(goal.yaw))/Math.max(.001,Math.hypot(dx,dz))
   const space=cam.position.distanceTo(at)-i.mesh.trace(cam.position,at,.037)
   const center=at.project(cam)
   return {active:er.rooms.doors.current?.id,name:goal.title,available:Math.min(...gaps),
    occluded:+space.toFixed(3),face:+front.toFixed(3),screen:[center.x,center.y].map(f=>+f.toFixed(3)),
    height:+(q.y-goal.y).toFixed(3),hidden:i.follow.hide}
  },[id,x,z])
  console.log(id,JSON.stringify(entry))
  assert.equal(entry?.active,id)
  await shot('sill'+locations.findIndex(r=>r[0]===id))
  if(entry.available<2.129||entry.occluded>.45||entry.face<.59||entry.screen.some(f=>Math.abs(f)>.71)||entry.hidden)low.push(entry.name)
  await page.keyboard.press('e')
  assert.equal(await page.evaluate(()=>er.rooms.active?.door?.id),id)
  await page.keyboard.press('Backspace')
 }
 assert.deepEqual(low,[],'entrance must be clear and visible above the shoulder')
 console.log('Sills',locations.length)
},{w:1240,h:697})
