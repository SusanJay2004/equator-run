import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Exercise the production artifact. No simulation hooks or save state injections.
// Only react to the same prompts a player sees on screen.
const dir='output/roofs/'
await mkdir(dir,{recursive:true})
const base=pathToFileURL(process.argv[2]||'index.html').href
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
const errors=[]
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,240))})
 const wait=t=>page.waitForTimeout(t),key=k=>page.keyboard.press(k)
 const shot=n=>page.screenshot({path:dir+n+'.png'})
 try{
  const stats=[],tracks=[1,2,3],delay=89
  const ready=async selector=>page.waitForSelector(selector,{timeout:115000})
  const btn=a=>page.locator('[data-action="'+a+'"]:visible').first().click({timeout:17000})
  await page.goto(base+'#roofs=1',{waitUntil:'domcontentloaded',timeout:114000})
  await ready('[data-action=rooftops].selected')
  await key('Enter');await ready('#roofBoard');await wait(520)
  await shot('open')
  const trial=async id=>{
   const action=[]
   await page.keyboard.down('w')
   const t=Date.now()

   while(Date.now()-t<94000){
    const handle=await page.waitForFunction(()=>{
     if(!document.getElementById('modal').hidden)return {key:'result'}
     const el=document.querySelector('#roofCue.now:not([hidden])')
     if(el&&['Space','KeyE','KeyX'].includes(el.dataset.command)){
      return {key:el.dataset.command}
     }
    },null,{polling:'raf',timeout:10900})
    const event=await handle.jsonValue();await handle.dispose()
    if(event.key==='result')break
    if(delay)await wait(delay)
    await key(({KeyE:'e',KeyX:'x',Space:'Space'})[event.key])
    action.push(event.key)
    await page.waitForFunction(key=>{
     const el=document.querySelector('#roofCue.now:not([hidden])')
     return !el||el.dataset.command!==key||!document.getElementById('modal').hidden
    },event.key,{timeout:2600,polling:'raf'})
   }
   await page.keyboard.up('w')
   await ready('#modal')
   const result=await page.locator('#modal').innerText()
   stats.push({id,seconds:(Date.now()-t)/1000,action,result})
   await shot('result'+id)
   assert.match(result,/牌/)
   assert.match(result,/复位 0 次/)
   assert.equal(action.length,[0,6,12,11][id])
   assert.ok(action.includes('KeyE')&&action.includes('KeyX')&&action.includes('Space'))
  }
  for(const id of tracks){
   if(id!==1){await btn('eaves-'+id);await ready('#roofBoard');await wait(394)}
   await trial(id)
  }
  await btn('eaves-0')
  await ready('#roofBoard')
  await wait(390)
  await page.keyboard.down('w')
  await wait(354)
  await page.keyboard.up('w')
  await page.keyboard.down('a')
  await page.waitForFunction(()=>document.getElementById('roofTitle').textContent.includes('1 / 8'),null,{timeout:7000})
  await page.keyboard.up('a')
  await shot('acquire')
  await key('Tab')
  await btn('listening')
  await ready('#mixPads')
  assert.equal(await page.locator('#mixPads button:enabled').count(),1)
  await btn('stem-0')
  await page.waitForSelector('[data-action=stem-0][aria-pressed=true]')
  await page.waitForFunction(()=>document.getElementById('mixTime').innerText.includes('2'),null,{timeout:24000})
  await page.setViewportSize({width:390,height:844})
  await shot('mix')
  const pending=page.waitForEvent('download',{timeout:10000})
  await btn('mixSave')
  const file=await pending
  assert.equal(file.suggestedFilename(),'Gelam-FM-1.wav')
  const wav=await readFile(await file.path())
  assert.equal(wav.toString('ascii',0,4),'RIFF')
  assert.equal(wav.length,1843244)
  await btn('mixStop')
  assert.equal(await page.locator('[data-action=mixSave]').isDisabled(),true)
  await key('Escape')
  await key('Tab')
  await btn('dispatch-8')
  await btn('stroll')
  await ready('#hud')
  await key('v');await key('v')
  await wait(391);await shot('street')
  await page.setViewportSize({width:1280,height:720})
  await key('y')
  await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:6000})
  await key('Tab')
  assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false)
  await key('Escape')
  await key('m')
  await btn('filter-roofs')
  await shot('map')
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({stats,bytes:wav.length,errors},null,2))
 }catch(error){
  await shot('failure')
  console.error(await page.locator('body').innerText().then(t=>t.slice(-980)),errors)
  throw error
 }
}finally{await browser.close()}
