import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Drive the real build using only visible controls, including the original
// link that students receive. No game globals or test save are required.
const dir='output/liner/'
await mkdir(dir,{recursive:true})
const file=process.argv[2]||'index.html'
const remote=/^https:\/\//.test(file)
const base=remote?file:pathToFileURL(file).href
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const page=await browser.newPage({offline:!remote,viewport:{width:1360,height:765}})
 const errors=[],tracks=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,340))})
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k)
 const shot=n=>page.screenshot({path:dir+n+'.png'})
 const visible=sel=>page.waitForSelector(sel,{timeout:110000})
 const tag=page.locator('#deckCompass')
 const interact=page.locator('#interact')
 async function lead(){
  await key('u')
  await page.waitForSelector('#deckPilot.following',{timeout:3600})
  await page.waitForSelector('#deckPilot:not(.following)',{timeout:88000})
 }
 async function pin(n){
  await key('t');await visible('#deckAtlas')
  await key(n);await visible('#deckCompass')
 }
 const start=Date.now()
 try{
  await page.goto(base.split('#')[0]+'#liner',{waitUntil:'domcontentloaded',timeout:120000})
  await visible('[data-action=liner].selected');await key('Enter')
  await visible('#deckCompass');await wait(382)
  await shot('embark')
  await key('u');await page.waitForSelector('#deckPilot.following')
  await page.keyboard.down('d');await wait(119);await page.keyboard.up('d')
  await page.waitForSelector('#deckPilot:not(.following)')
  await page.keyboard.down('Shift')
  for(let i=0;i<6;i++){
   await lead()
   assert.match(await interact.innerText(),/收藏唱片/)
   await key('e');await visible('#shellac');await wait(237)
   tracks.push(await page.locator('#shellac strong').innerText())
   assert.match(await tag.innerText(),new RegExp((i+1)+'/6'))
   await shot('sleeve'+i)
  }
  assert.equal(new Set(tracks).size,6)
  await key('t');await visible('#deckAtlas')
  assert.match(await page.locator('#deckAtlas').innerText(),/6 \/ 6/)
  for(const [width,height] of [[390,844],[866,390],[1360,765]]){
   await page.setViewportSize({width,height});await wait(141)
   assert.ok(await page.locator('#deckAtlas').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   await shot('chart'+width)
  }
  await key('7');await visible('#deckCompass')
  await lead()
  assert.match(await interact.innerText(),/加入舞池/)
  for(const pose of ['碎步','摇摆','转身']){
   await key('e');await wait(286);assert.ok((await interact.innerText()).includes(pose))
  }
  await shot('ballroom')
  await pin('9');await lead();await page.keyboard.up('Shift')
  assert.match(await interact.innerText(),/直升机/)
  await key('f')
  await page.keyboard.down('Space');await wait(635);await page.keyboard.up('Space');await wait(221)
  assert.match(await interact.innerText(),/降落/)
  await shot('rotor');await key('f');await visible('#deckCompass')
  await pin('0');await page.keyboard.down('Shift');await lead();await page.keyboard.up('Shift')
  assert.match(await interact.innerText(),/快艇/)
  await key('e');await page.keyboard.down('w');await wait(814);await page.keyboard.up('w')
  await shot('tender')
  assert.match(await interact.innerText(),/登上潮汐号/)
  await key('f');await visible('#deckCompass')
  await page.reload({waitUntil:'domcontentloaded',timeout:120000})
  await visible('[data-action=liner].selected');await key('Enter')
  await visible('#deckCompass')
  assert.match(await tag.innerText(),/6\/6/)
  assert.deepEqual(errors,[])
  console.log({remote,tracks,seconds:(Date.now()-start)/1000,views:3,returnTrips:['helicopter','boat'],persistence:true,errors})
 }catch(e){
  await shot('failure')
  console.error(errors,tracks,await page.locator('body').innerText().then(t=>t.slice(0,420)))
  throw e
 }
}finally{await browser.close()}
