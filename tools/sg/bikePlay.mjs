import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
await inspection(process.argv[2]||'bike-check',async(p,shot,url)=>{
 await p.goto(url)
 await p.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await p.evaluate(()=>er.ready))
 await p.evaluate(()=>{
  er.g.level=2;er.g.resolution=1
  er.g.clock='hold';er.g.hour=15.3;er.g.weather='after'
  er.r.apply(true,true)
 })
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>er.playing||er.crashed)
 const frames=async(n=12)=>p.evaluate(n=>new Promise(ok=>{
  const next=()=>--n>0?requestAnimationFrame(next):ok()
  requestAnimationFrame(next)
 }),n)
 const state=()=>p.evaluate(()=>({
  mode:er.point.mode,bike:er.point.bike,id:er.point.model,default:er.db.model,owned:er.db.unlocked.includes(9),
  money:er.db.money,view:er.i.follow.mode,x:er.point.x,z:er.point.z
 }))
 const hit=async k=>{await p.keyboard.press(k);await frames();return state()}
 const start=await state()
 console.log('Start',start)
 const bike=await hit('b')
 assert.ok(bike.bike&&bike.owned,'a new player can ride immediately')
 assert.equal(bike.money,start.money)
 assert.equal(bike.default,start.default)
 assert.ok(Math.hypot(start.x-bike.x,start.z-bike.z)<30)
 await shot('ride')
 const person=await hit('f')
 assert.equal(person.mode,'foot')
 await shot('park')
 assert.ok((await hit('f')).bike)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>er.point.speed>11)
 await shot('speed')
 await p.keyboard.up('w')
 for(let j=0;j<3;j++){
  await hit('v');await shot('camera'+j)
 }
 assert.ok(!(await hit('r')).bike)
 await p.setViewportSize({width:393,height:852})
 await p.evaluate(()=>{er.g.screen.touch=true;er.visibility()})
 await frames()
 const tap=async key=>{
  const e=p.locator('#touch [data-cmd="'+key+'"]')
  await e.click({timeout:4500})
  await frames(15)
  return state()
 }
 assert.ok((await tap('bike')).bike)
 await shot('phone')
 assert.equal((await tap('toggle')).mode,'foot')
 await p.setViewportSize({width:778,height:362})
 await frames()
 assert.ok((await tap('bike')).bike)
 await shot('landscape')
 assert.equal((await tap('toggle')).mode,'foot')
 assert.ok(!await p.evaluate(()=>er.crashed))
},{w:1380,h:792})
