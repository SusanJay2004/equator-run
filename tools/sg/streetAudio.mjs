import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspection} from './inspect.mjs'

const name=process.argv[2]||'sound'
await inspection(name,async(page,shot,url)=>{
 let downloads=0
 page.on('request',r=>{if(r.url().endsWith('/sg/foley.mp3'))downloads++})
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await page.evaluate(()=>er.ready&&!er.sound.desk))
 assert.equal(downloads,0)
 await page.evaluate(()=>{
  er.g.level=1;er.g.resolution=.9;er.g.clock='hold';er.g.hour=15.3;er.g.weather='clear'
  er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing&&er.sound.active||er.crashed||er.sound.failed)
 const stats=await page.evaluate(record=>{
  const d=er.sound.desk
  if(!d)return {}
  const ctx=d.ctx,a=ctx.createAnalyser(),f=new Float32Array(4096)
  a.fftSize=f.length
  d.limiter.connect(a)
  window.meter=()=>{
   a.getFloatTimeDomainData(f)
   return Math.sqrt(f.reduce((sum,n)=>sum+n*n,0)/f.length)
  }
  const list=window.used=[]
  const fire=d.shot.bind(d)
  d.shot=(...v)=>{list.push(v[0]);fire(...v)}
  window.bed=k=>d.sources.get(k)?.name
  if(record){
   const media=ctx.createMediaStreamDestination()
   d.limiter.connect(media)
   const rec=new MediaRecorder(media.stream),parts=[]
   rec.ondataavailable=e=>parts.push(e.data)
   window.end=()=>new Promise(ok=>{
    rec.onstop=()=>{
     const r=new FileReader()
     r.onload=()=>ok(r.result.split(',')[1])
     r.readAsDataURL(new Blob(parts))
    }
    rec.stop()
   })
   rec.start()
  }
  const joins=[...d.loops].map(([id,b])=>{
   let jump=0,energy=0
   for(let k=0;k<b.numberOfChannels;k++){
    const y=b.getChannelData(k)
    jump=Math.max(jump,Math.abs(y[0]-y[y.length-1]))
    energy+=y.reduce((s,n)=>s+n*n,0)/y.length
   }
   return [id,jump,Math.sqrt(energy/b.numberOfChannels)]
  })
  return {hz:ctx.sampleRate,state:ctx.state,joins}
 },!!process.env.ER_RECORD)
 console.log('Loops: name, seam, rms',stats)
 assert.equal(stats.state,'running')
 assert.equal(stats.joins.length,14)
 for(const [id,edge,rms] of stats.joins)assert.ok(edge<.392&&rms>.05&&rms<.214,id)
 await page.waitForFunction(()=>meter()>.005&&bed('avenue')&&bed('motor'))
 const sample=async seconds=>{
  const t=await page.evaluate(()=>er.sound.desk.ctx.currentTime)
  await page.waitForFunction(t=>er.sound.desk.ctx.currentTime>=t,t+seconds)
 }
 const slow=await page.evaluate(()=>er.sound.desk.sources.get('motor').node.playbackRate.value)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>er.point.speed>10)
 await sample(1.2)
 const fast=await page.evaluate(()=>({pitch:er.sound.desk.sources.get('motor').node.playbackRate.value,rms:meter(),roll:bed('tyres')}))
 console.log('Moving',slow,fast)
 assert.ok(fast.pitch>slow+.16&&fast.rms>.005)
 assert.equal(fast.roll,'road')
 await page.keyboard.up('w')
 await page.evaluate(()=>er.i.follow.mode=2)
 await page.waitForFunction(()=>er.sound.desk.sources.get('motor').filter.frequency.value<4600)
 await sample(.6)
 await page.keyboard.press('b')
 await page.waitForFunction(()=>bed('motor')==='kite')
 await page.keyboard.down('w')
 await sample(1.61)
 await page.keyboard.up('w')
 await page.evaluate(()=>{const p=er.point;p.place(p.pose());er.i.traffic.clear()})
 await page.keyboard.press('f')
 await page.waitForFunction(()=>!bed('motor')&&er.point.mode==='foot')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>used.some(v=>v.startsWith('boot')))
 await sample(1.67)
 await page.keyboard.up('w')
 await page.keyboard.press('q')
 await page.waitForFunction(()=>used.includes('latch1'))
 await page.mouse.click(469,254)
 await page.waitForFunction(()=>used.some(v=>v.startsWith('pulse')))
 await sample(1)
 await page.evaluate(()=>{
  const i=er.i
  er.career.patrol.clear()
  er.sound.gaspAfter=-1
  const count=used.length
  for(let j=0;j<8;j++)i.street.startled({...i.p.pose(),speed:0,seed:j*17+6},.13)
  if(used.slice(count).filter(x=>x.startsWith('gasp')).length!==1)throw Error('Witness chorus')
  window.testDoor=(x,z,title)=>{
   const door=survey.doorsAround(i.atlas,{x,z},1).find(d=>d.title===title)
   if(!door)throw Error(title)
   er.rooms.enter(door)
  }
  testDoor(-447.51,859.67,'KOPI LAB')
 })
 await page.waitForFunction(()=>er.rooms.active?.id==='street'&&used.includes('unlock')&&bed('guests')==='ceramic')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>used.some(v=>v.startsWith('floor')))
 await sample(1.08)
 await page.keyboard.up('w')
 await page.evaluate(()=>{er.rooms.exit();testDoor(-481.39,846.51,'EDGE HOTEL')})
 await page.waitForFunction(()=>bed('guests')==='foyer')
 await sample(.58)
 await page.evaluate(()=>er.rooms.active.switchFloor(true))
 await page.waitForFunction(()=>er.rooms.active.plan.place==='apartment'&&!bed('guests'))
 await page.evaluate(()=>{er.rooms.exit();er.command('settings')})
 await page.locator('[data-cmd="prefs|1"]').click()
 await page.waitForFunction(()=>meter()<.0002)
 await shot('sliders')
 await page.locator('#set-volume').press('Home')
 await page.evaluate(()=>er.close(true))
 await sample(.52)
 const quiet=await page.evaluate(()=>[meter(),er.g.screen.volume,JSON.parse(localStorage.getItem('equator.run.sg.4.visuals')).screen.volume])
 assert.deepEqual(quiet,[0,0,0])
 await page.evaluate(()=>{er.command('settings');er.command('prefs|1')})
 await page.locator('#set-volume').press('End')
 await page.evaluate(()=>er.close(true))
 await page.waitForFunction(()=>meter()>.0001)
 if(process.env.ER_RECORD)await writeFile('output/sg2070/'+name+'/field.webm',Buffer.from(await page.evaluate(()=>window.end()),'base64'))
 const played=await page.evaluate(()=>used)
 console.log('In game',played)
 assert.equal(downloads,1)
 assert.ok(played.filter(v=>v.startsWith('boot')).length>=2)
 assert.ok(!await page.evaluate(()=>er.crashed))
 console.log('Ambient loops',stats.joins.length)
 console.log('Sound OK')
},{w:1024,h:640})
