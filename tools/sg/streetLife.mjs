import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'

await inspection(process.argv[2]||'life-check',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await page.evaluate(()=>er.ready))
 await page.evaluate(()=>{
  er.g.level=2;er.g.resolution=1
  er.g.clock='hold';er.g.hour=15.3;er.g.weather='after'
  er.g.blood=true;er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing||er.crashed)
 await page.evaluate(()=>{
  const {i}=er,p=i.p,step=er.play.bind(er)
  er.play=()=>{}
  const home=p.pose(),m=p.model
  window.still=(frames=0)=>{
   while(frames>0){
    const n=Math.min(6,frames)
    step(performance.now(),n/60);frames-=n
   }
   for(let j=0;j<4;j++)step(performance.now(),0)
  }
  const place=(d,x=0)=>({...home,x:home.x+d*Math.sin(home.yaw)+x*Math.cos(home.yaw),z:home.z-d*Math.cos(home.yaw)+x*Math.sin(home.yaw)})
  const list=[9,14,3,4].map((style,j)=>({speed:0,phase:0,seed:253+j*13,look:0,style,...place(4.36+j*.7,j===0?.56:j===1?-2.11:2.22+j*.6),yaw:home.yaw+Math.PI}))
  window.streetActors=list
  window.switchTo=(mode,front=0) => {
   p.mode=mode;p.model=m;p.place(place(front));i.sync();er.visibility();er.run=0
  }
  i.street.hosts.add(list)
  window.switchTo('foot',2.85)
  window.still(6)
 })
 assert.equal(await page.evaluate(()=>er.i.street.neighbour()===streetActors[0]),true)
 await page.keyboard.press('e')
 const talk=await page.evaluate(()=>{
  still(36)
  return {reply:er.i.street.reply,gesture:streetActors[0].response?.kind,wave:er.i.street.wave}
 })
 assert.ok(talk.reply&&talk.wave>0)
 assert.equal(talk.gesture,'hello')
 await shot('talk')
 const event=await page.evaluate(()=>{
  still(149)
  switchTo('car')
  const p=er.point
  p.vx=Math.sin(p.yaw)*13.6;p.vz=-Math.cos(p.yaw)*13.6;p.speed=13.6
  still(18)
  const s=er.i.street
  return {states:streetActors.map(w=>w.response?.kind),heat:er.career.patrol.heat,
   marks:s.marks.length,speed:p.speed,fx:er.r.v.fx.mesh.visible,
   wanted:document.querySelector('#wanted').innerText}
 })
 console.log('Impact',event)
 assert.ok(event.fx&&event.marks>0)
 assert.equal(event.states[0],'fall')
 assert.ok(event.states.includes('flee'))
 assert.ok(event.heat>=2&&event.wanted.includes('★★'))
 await shot('impact')
 const detail=await page.evaluate(()=>{
  er.point.vx=er.point.vz=er.point.speed=0
  still(87)
  const p=er.point,a=streetActors[0],dir=Math.atan2(a.x-p.x,p.z-a.z)
  er.i.follow.set(dir)
  still(1)
  return {count:er.r.v.fx.geo.drawRange.count,car:er.career.patrol.cars.length}
 })
 console.log('Recovery',detail)
 assert.ok(detail.count>0)
 await shot('response')
 assert.equal(await page.evaluate(()=>{
  er.g.blood=false;er.r.apply()
  still(2)
  return er.r.v.fx.mesh.visible
 }),false)
 const dispatch=await page.evaluate(()=>{
  er.g.blood=true;er.r.apply()
  const p=er.point
  p.mode='foot';p.place({...p.pose(),yaw:p.yaw-.348})
  er.i.follow.set(p.yaw);er.visibility()
  still(272)
  return {cars:er.career.patrol.cars.length,near:er.i.street.near.filter(w=>w.response?.kind==='chase').length,heat:er.career.patrol.heat}
 })
 console.log('Dispatch',dispatch)
 await shot('chase')
 assert.ok(dispatch.cars>0||dispatch.near>0)
 assert.ok(dispatch.heat>0)
 assert.ok(!await page.evaluate(()=>er.crashed))
},{w:1380,h:792})
