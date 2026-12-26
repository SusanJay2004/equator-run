import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {cityPage} from './pack.mjs'
import {resolve} from 'node:path'

// Full offline HTML, two independent storage contexts. Bind only to
// loopback and do not print or save the one-off invite in the test log.
const root=resolve('output/sg2070',process.argv[2]||'lan')
const release=process.argv.includes('--ship')
await mkdir(root,{recursive:true})
if(!release){
 console.log('Packing LAN benchmark')
 const page=await cityPage(true,true)
 await writeFile(resolve(root,'index.html'),page)
 await build({entryPoints:['server/host.ts'],format:'cjs',platform:'node',target:'node22',bundle:true,outfile:resolve(root,'room.cjs')})
}
const host=release?resolve(process.env.ER_GAME_DIR||'.','room.cjs'):resolve(root,'room.cjs')
const service=spawn(process.execPath,[host],{env:{...process.env,EQUATOR_PORT:process.env.EQUATOR_PORT||'43719'},windowsHide:true,stdio:['ignore','pipe','inherit']})
let browser
const errors=[],clients=[],start=Date.now(),log=(...m)=>console.log(Math.round((Date.now()-start)/100)/10,...m)
let address=''
const cmd=(p,s)=>p.locator('[data-cmd="'+s+'"]:visible').first().click()
const snap=async(p,id)=>{
 const field=p.locator('#lan-code')
 await p.screenshot({path:resolve(root,id+'.png'),timeout:39000,mask:[field],maskColor:'#172539'})
 log('capture',id)
}
const message=(p,state)=>p.waitForFunction(state)
const pulse=(p,n=5)=>p.evaluate(n=>new Promise(r=>{const f=()=>--n<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)}),n)
try{
 address=await new Promise((yes,no)=>{
  const timer=setTimeout(()=>no(Error('No loopback server')),23000)
  service.on('exit',()=>{clearTimeout(timer);no(Error('Room exited'))})
  service.stdout.on('data',text=>{
   const match=String(text).match(/http:\/\/127\.0\.0\.1:\d+\/room\/[a-f0-9]{24}/)
   if(match){clearTimeout(timer);yes(match[0])}
  })
 })
 browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:['--enable-gpu',...(process.env.ER_HIGH_GPU==='1'?['--force-high-performance-gpu']:[]),'--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 for(let id=0;id<2;id++){
  const p=await browser.newPage({viewport:id?{width:850,height:436}:{width:1196,height:696},hasTouch:id===1})
  clients.push(p)
  await p.addInitScript(id=>localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({clock:'hold',weather:'after',hour:18.497,level:id?0:2,resolution:id?.818:1})),id)
  p.setDefaultTimeout(129000)
  p.setDefaultNavigationTimeout(127000)
  p.on('pageerror',e=>{errors.push(e.message);log('Error',e.message.slice(0,314))})
  p.on('console',m=>{
   if(m.type()==='error'||m.text().includes('GL_INVALID')){
    const err=m.text().replaceAll(address,'[local]').slice(0,476)
    log('Console',err);errors.push(err)
   }
  })
  await p.goto(address+'#tuas')
  await p.waitForFunction(()=>document.querySelector('#play')?.hidden===false||!document.querySelector('#fault')?.hidden)
  assert.ok(await p.locator('#fault').isHidden(),await p.locator('#fault').innerText())
  await p.locator('#team-chip').waitFor({state:'visible'})
  log('client',id,'entered port')
 }
 const [a,b]=clients
 await a.waitForFunction(()=>document.querySelector('#team-chip')?.textContent.includes('2 / 8'))
 if(!release){
  await b.evaluate(()=>{
   er.command('toggle')
   const p=er.point
   p.place({x:-25412.8,y:.059,z:4259.07,yaw:Math.PI})
   er.i.follow.set(p.yaw)
   er.i.active=3
  })
  await a.waitForFunction(()=>er.team.participants.some(v=>v.actor===3&&v.mode==='foot')&&er.r.v.convoy.count===1)
  await b.keyboard.press('y')
  await message(a,()=>er.team.participants.some(v=>v.emote>1))
  await snap(a,'signal')
  await b.evaluate(()=>er.point.place({x:-25412.35,y:.06,z:4250.27,yaw:Math.PI-.23}))
  await pulse(a,12)
  await b.keyboard.press('y')
  await pulse(a,14)
  await snap(a,'greeting')
  await snap(b,'visitor')
  await b.evaluate(()=>er.team.channel.close())
  await message(b,()=>!er.team.connected)
  await message(a,()=>er.team.participants.length===1&&er.r.v.convoy.count===0)
  await message(b,()=>er.team.connected&&er.team.participants.length===2)
  await message(a,()=>er.team.participants.some(v=>v.actor===3&&v.mode==='foot')&&er.r.v.convoy.count===1)
  await pulse(a)
  assert.ok(await a.evaluate(()=>!er.crashed))
  log('Walking guest reconnected after transport interruption')
  await b.evaluate(()=>{
   const p=er.point
   er.i.applyCar(3);p.mode='car';p.color=7;p.finish=507
   p.place({x:-25414.6,y:.063,z:4249.87,yaw:.7})
  })
  await message(a,()=>er.team.participants.some(v=>v.model===3&&v.color===7&&v.finish===507))
  await pulse(a,20)
  await snap(a,'custom')
 }
 await a.keyboard.press('l')
 await cmd(a,'lan|host|0')
 await b.locator('#team-chip.ready').waitFor({state:'visible'})
 await b.locator('#team-chip').tap()
 await snap(b,'invite')
 await cmd(b,'lan|join')
 await a.locator('[data-cmd="lan|start"]:enabled').waitFor()
 await snap(a,'both')
 await cmd(a,'lan|start')
 for(const p of clients)await p.waitForFunction(()=>document.querySelector('#brief-label')?.textContent.includes('检查点')||document.querySelector('#brief-label')?.textContent.includes('发车'))
 await snap(a,'grid')
 await a.waitForFunction(()=>document.querySelector('#brief-label')?.textContent.includes('检查点'))
 await pulse(b,6)
 await snap(b,'live')
 if(!release){
  const n=await a.evaluate(()=>er.agenda.run.stops.length)
  for(let j=0;j<n;j++){
   for(const p of clients){
    await p.evaluate(j=>{
     const r=er.agenda.run
     er.point.place(r.stops[j])
    },j)
    await p.waitForFunction(j=>er.team.mine.gate>j,j)
   }
  }
  await a.waitForFunction(()=>er.panel==='jobs'&&er.team.race?.phase==='ended'&&er.agenda.run.report)
  await snap(a,'finish')
  await cmd(a,'online')
  await snap(a,'standings')
  assert.ok(await a.evaluate(()=>er.team.race.players.every(p=>p.time>0)&&er.team.mine.time===er.team.race.players[0].time))
 }else{
  await a.keyboard.down('w')
  await pulse(a,50)
  await a.keyboard.up('w')
  await snap(a,'start')
 }
 await b.close()
 if(!release){
  await message(a,()=>er.team.participants.length===1&&er.r.v.convoy.count===0)
  assert.ok(await a.evaluate(()=>!er.crashed))
 }
 assert.deepEqual(errors,[])
 log('LAN OK',release?'production':'debug')
}catch(e){
 for(const [j,p] of clients.entries())if(!p.isClosed())await snap(p,'err'+j).catch(()=>{})
 console.error(String(e?.stack||e).replaceAll(/\/room\/[a-f0-9]{24}/g,'/room/[private]').slice(0,670))
 process.exitCode=1
}finally{
 await browser?.close()
 service.kill()
}
