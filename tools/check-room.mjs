import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

// Two fully independent browsers in a loopback-only room. Never print invitations.
const base='output/duo/'
await mkdir(base,{recursive:true})
const server=spawn(process.execPath,[process.argv[2]||'room.cjs'],{
 env:{...process.env,EQUATOR_PORT:process.env.EQUATOR_PORT||'43719'},windowsHide:true,stdio:['ignore','pipe','inherit']
})
let chrome
try{
 const url=await new Promise((yes,no)=>{
  const timer=setTimeout(()=>no(Error('Room startup timed out')),16000)
  server.once('exit',()=>{clearTimeout(timer);no(Error('Room exited'))})
  server.stdout.on('data',chunk=>{
   const found=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+\/room\/[a-f0-9]{24}/)
   if(found){clearTimeout(timer);yes(found[0])}
  })
 })
 chrome=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
 const errors=[],ids=[],states=[]
 const players=await Promise.all([0,1].map(async i=>{
  const p=await chrome.newPage({viewport:{width:1120,height:700}})
  p.on('websocket',ws=>ws.on('framereceived',f=>{
   const m=JSON.parse(String(f.payload))
   if(m.type==='welcome')ids[i]=m.id
   if(m.type==='world')states[i]=m.states
  }))
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,200))})
  return p
 }))
 const both=async fn=>Promise.all(players.map(fn)),start=Date.now()
 const shots=name=>both((p,i)=>p.screenshot({path:base+name+i+'.png'}))
 const act=async(p,a)=>p.locator('[data-action="'+a+'"]:visible').first().click({timeout:15000})
 const [a,b]=players
 try{
  await both(async(p,i)=>{
   await p.goto(url+'#liner',{timeout:120000,waitUntil:'domcontentloaded'})
   await p.waitForSelector('[data-action=liner].selected')
   await p.keyboard.press('Enter')
   await p.waitForSelector('#roomTag:not([hidden])',{timeout:110000})
   await p.waitForSelector('#deckCompass')
   await p.keyboard.press('t');await p.waitForSelector('#deckAtlas');await p.keyboard.press('7')
   await p.keyboard.down('Shift');await p.keyboard.press('u')
   await p.waitForSelector('#deckPilot.following',{timeout:12000})
   await p.waitForSelector('#deckPilot:not(.following)',{timeout:120000})
   await p.keyboard.up('Shift')
   assert.match(await p.innerText('#interact'),/加入舞池/)
   for(let n=0;n<=i;n++){await p.keyboard.press('e');await p.waitForTimeout(412)}
  })
  await a.waitForTimeout(1208)
  assert.equal(new Set(ids).size,2)
  for(const [i,p] of players.entries()){
   const remote=states[i].find(q=>q.id===ids[1-i])
   assert.equal(remote.dance,2-i)
   assert.equal(remote.mode,'foot')
   assert.match(await p.innerText('#friendNames'),/m|米/)
  }
  await shots('dance')
  await b.keyboard.down('s');await b.waitForTimeout(420);await b.keyboard.up('s');await b.waitForTimeout(520)
  assert.equal(states[0].find(q=>q.id===ids[1]).dance,undefined)
  await both(p=>p.keyboard.press('l'))
  await act(a,'net-host-0');await act(b,'net-join')
  await a.waitForSelector('[data-action=net-start]:enabled')
  await act(a,'net-start')
  await both(p=>p.waitForSelector('#countdown:not([hidden])',{timeout:12000}))
  await shots('grid')
  await a.waitForTimeout(4338)
  await b.keyboard.down('w');await b.waitForTimeout(2560);await b.keyboard.up('w');await b.waitForTimeout(500)
  const mate=states[0].find(q=>q.id===ids[1])
  assert.equal(mate.mode,'car');assert.ok(mate.speed>1)
  assert.ok(states[0].every(q=>q.dance===undefined))
  await shots('race')
  assert.deepEqual(errors,[])
  console.log({players:ids.length,steps:[1,2],exitDance:true,race:true,speed:mate.speed,seconds:(Date.now()-start)/1000,errors})
 }catch(e){
  await shots('failure')
  console.error('Client states',await both(p=>p.locator('body').innerText().then(s=>s.slice(0,267).replace(/\/room\/[a-f0-9]{24}/g,'/room/…'))))
  throw e
 }
}finally{
 server.kill()
 await chrome?.close()
}
