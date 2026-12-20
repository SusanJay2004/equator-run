import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Exercise the production artifact. No simulation hooks or save state injections.
// Choose the wedding trip because its direct route follows one straight street.
const dir='output/cab/'
await mkdir(dir,{recursive:true})
const base=pathToFileURL(process.argv[2]||'index.html').href
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
const errors=[]
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,240))})
 const wait=t=>page.waitForTimeout(t),key=k=>page.keyboard.press(k)
 const shot=n=>page.screenshot({path:dir+n+'.png'})
 try{
  await page.goto(base+'#cab=2',{waitUntil:'domcontentloaded',timeout:95000})
  const btn=a=>page.locator('[data-action="'+a+'"]:visible').first().click({timeout:15000})
  const see=selector=>page.waitForSelector(selector,{timeout:95000})
  const approach=async (name,wanted)=>{
   const log=()=>page.evaluate(()=>['speed','target','interact','objective','timer'].map(k=>document.getElementById(k).textContent.trim()))
   await page.keyboard.down('w')
   await page.waitForFunction(()=>{
    const km=Number(document.getElementById('speed').textContent),gap=document.getElementById('target').textContent
    return gap&&!gap.includes('km')&&parseFloat(gap.replace(/[^0-9.]/g,''))<=9.6+Math.pow(km/3.6,2)/36
   },null,{timeout:89000,polling:'raf'})
   await page.keyboard.up('w')
   await page.keyboard.down('Space')
   const initial=await log()
   await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)<=16,null,{timeout:6200})
   await page.keyboard.up('Space')
   let end=await log()
   if(!end[2].includes(wanted)){
    if(parseInt(end[1])>32||end[2].includes('调整'))throw new Error(JSON.stringify({initial,end}))
    await page.keyboard.down('w')
    await page.waitForFunction(()=>parseInt(document.getElementById('target').textContent)<=9,null,{timeout:3700})
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await page.waitForFunction(text=>document.getElementById('interact').textContent.includes(text),wanted,{timeout:3500})
    await page.keyboard.up('Space')
    end=await log()
   }
   await key('e')
   if(!end[2].includes(wanted))throw new Error('Missed stop '+name+' '+JSON.stringify({initial,end}))
   return {initial,end}
  }
  await see('[data-action=nightcab]')
  await key('Enter')
  await see('#hud')
  await wait(630)
  await shot('rank')
  const first=await approach('pick','靠边接客')
  await see('#cabTalk.choose')
  await wait(266);await shot('choice')
  await key('1');await see('#cabTalk.journey')
  await key('v');await key('v');await key('v')
  await wait(1552);await shot('window')
  const end=await approach('drop','靠边送客')
  await see('.cabReceipt')
  await wait(380);await shot('pay')
  const receipt=await page.locator('.cabReceipt').innerText()
  const ticket=page.waitForEvent('download',{timeout:10000})
  await btn('ticket')
  const png=await ticket
  if(!/03\.png$/.test(png.suggestedFilename()))throw Error('Wrong receipt')
  await png.saveAs(dir+'ticket.png')
  await btn('fare-2')
  await page.waitForFunction(()=>document.getElementById('objective').textContent.includes('依曼'))
  await key('Escape')
  const stats={first,end,receipt}
  const image=await readFile(dir+'ticket.png')
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1080,1512])
  assert.match(receipt,/手腕上的花/)
  assert.deepEqual(errors,[])
  console.log(stats)
 }catch(e){
  await shot('error')
  console.error((await page.locator('body').innerText()).slice(-420),errors)
  throw e
 }
}finally{await browser.close()}
