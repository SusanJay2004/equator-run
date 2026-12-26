import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
const stops=[
 ['robinson',-409,887],['chinatown',-818,503],['gelam',863,-1706],['haji',740,-1696],
 ['india',-115,-2129],['katong',5381,-2591],['quay',-448,-138],
 ['hdb',-330,-6007],['orchard',-2217,-2092],['campus',-7301,-1194],
 ['west',-12998,-5054],['east',10401,-5211]
]
await inspection(process.argv[2]||'thresholds',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 await page.evaluate(()=>{
  er.g.level=2;er.g.clock='hold';er.g.hour=16;er.g.weather='clear';er.g.resolution=1;er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 const counts={total:0,walkable:0,named:0},exercises=new Set()
 const completed=[]
 for(const [id,x,z] of stops){
  const row=await page.evaluate(async([id,x,z])=>{
   const {i}=er,s=survey
   const list=s.doorsAround(i.atlas,{x,z},183)
   const goal=list[0]
   if(!goal)return {total:0}
   await er.go({...s.doorApproach(goal,2.14),id:'local',mode:'foot',title:id,en:id,group:'街区'})
   const near=s.doorsAround(i.atlas,i.p,43)
   const found=[],kinds={}
   let named=0,room=0
   for(const d of near){
    const kind=kinds[d.kind]??=[0,0]
    kind[0]++
    const q=s.clearLanding(i,d)
    if(!q)continue
    kind[1]++
    if(s.doorAt(q,near,i.mesh)?.id===d.id){
     named++
     if(i.follow.shoulder(i.p,q,q.yaw)>1.573)room++
     const score=(id==='haji'&&d.id==='walkin-190945523-70444.-170761'?-8:
      id==='quay'&&d.id.startsWith('walkin-172779689-')&&d.title==='SOLA'?-8:
      id==='orchard'&&d.kind==='arcade'?-4:d.kind==='terrace'||d.kind==='residence'?0:2)+Math.abs(1.8-Math.hypot(d.x-q.x,d.z-q.z))
     found.push({d,q,score})
    }
   }
   const methods=found.sort((a,b)=>a.score-b.score)
   let selected
   for(const {d,q} of methods){
    i.p.place(q);i.sync()
    if(!er.rooms.near&&er.rooms.doors.current?.id===d.id){selected=d;break}
   }
   er.r.d.invalidate();er.i.populate();er.refresh()
   return {total:near.length,room,walkable:Object.values(kinds).reduce((x,k)=>x+k[1],0),named,
    kind:selected?.kind,types:kinds,chosen:selected?.id,title:selected?.title}
  },[id,x,z])
  console.log(id,JSON.stringify(row))
  if(!row.total)continue
  if(id==='haji')assert.equal(row.chosen,'walkin-190945523-70444.-170761')
  assert.ok(row.room>=row.named-.5-Math.ceil(row.named*.073),id+' blocked third-person cameras')
  for(const k of Object.keys(counts))counts[k]+=row[k]
  if(!row.chosen)continue
  exercises.add(row.kind)
  await page.evaluate(async()=>{for(let j=0;j<7;j++)await new Promise(ok=>requestAnimationFrame(ok))})
  const outside=await page.evaluate(()=>{
   const {i}=er,p=i.p,c=er.r.d.camera.position,d=er.rooms.doors.current
   return {hidden:i.follow.hide,arm:+Math.hypot(c.x-p.x,c.z-p.z).toFixed(2),
    title:d?.title,slot:d?.opening?.cell,near:d&&+Math.hypot(d.x-p.x,d.z-p.z).toFixed(3)}
  })
  console.log('Front',id,JSON.stringify(outside))
  assert.equal(outside.title,row.title)
  assert.ok(!outside.hidden&&outside.arm>1.53,id+' has no clear third-person view of the door')
  await shot(id)
  if(id==='quay'){
   assert.match(row.chosen,/^walkin-172779689-/)
   const space=await page.evaluate(()=>{
    const {i}=er,p=i.p,eye=er.r.d.camera.position
    return !i.follow.hide&&Math.hypot(eye.x-p.x,eye.z-p.z)
   })
   assert.ok(space>2.4,'a rail column or shelter blocked the riverside storefront')
  }
  await page.keyboard.press('e')
  const entry=await page.evaluate(async()=>{
   const r=er.rooms.active
   if(!r)return
   const id=r.door?.id
   if(id){
    r.yaw=Math.PI;r.first=true
    for(let j=0;j<7;j++)await new Promise(ok=>requestAnimationFrame(ok))
   }
   return id
  })
  assert.equal(entry,row.chosen)
  await shot(id+'-window')
  await page.keyboard.press('Backspace')
  assert.ok(await page.evaluate(()=>!er.crashed&&!er.rooms.active&&!er.r.d.r.getContext().isContextLost()))
  completed.push(id)
 }
 console.log('Survey',JSON.stringify({...counts,roundTrips:completed,entered:[...exercises]}))
 assert.equal(completed.length,stops.length,'Every district needs a tested round trip')
 assert.ok(counts.total>=300&&counts.named/counts.total>.975)
 assert.ok(exercises.has('arcade')&&exercises.has('retail')&&exercises.has('residence')&&exercises.has('terrace'))
},{w:1240,h:697})
