// Damage local HTTP responses to the published client. Do not touch files
// on disk, change engine state, or redirect the player to another server.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {serve} from '../build.mjs'

const server=serve(0,true)
let browser
try{
 if(!server.listening)await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port+'/'
 browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 for(const permanent of [false,true]){
  const p=await browser.newPage({viewport:{width:960,height:540}})
  const attempts=new Map(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('crash',()=>errors.push('Renderer crashed'))
  p.setDefaultTimeout(185000)
  await p.route(base+'assets/**',async route=>{
   const url=new URL(route.request().url())
   const asset=url.pathname.slice('/assets/'.length)
   const n=Number(url.searchParams.get('retry')||0)
   if(!attempts.has(asset))attempts.set(asset,new Set())
   attempts.get(asset).add(n)
   if(asset==='grades.sgg'&&(permanent||n<2))return route.fulfill({status:503,body:''})
   if(!permanent&&!n){
    if(asset==='sg/portraits.mesh')return route.fulfill({status:200,body:'short response'})
    if(asset==='sg/asphalt_02_diff_1k.jpg')return route.abort('connectionreset')
   }
   return route.continue()
  })
  await p.goto(base,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#fault:not([hidden]),#status.ready',{state:'attached'})
  const problem=await p.locator('#fault').isVisible()
  assert.equal(problem,permanent,problem?await p.locator('#fault').innerText():'Missing persistent error')
  for(const [key,count] of [['grades.sgg',2],['sg/portraits.mesh',permanent?0:1],['sg/asphalt_02_diff_1k.jpg',permanent?0:1],['singapore.sgmap',0]]){
   assert.deepEqual([...(attempts.get(key)||[])],[0,1,2].slice(0,count+1),'Attempts for '+key)
  }
  if(permanent){
   assert.match(await p.locator('#fault p').innerText(),/连续三次.*grades\.sgg.*离线包/)
   assert.ok(await p.locator('#fault button').isVisible())
  }else{
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>document.body.dataset.stage==='city'&&!document.querySelector('#play').hidden)
   assert.ok(await p.evaluate(()=>!document.querySelector('#view').getContext('webgl2').isContextLost()))
   assert.ok(await p.locator('#fault').isHidden())
  }
  assert.deepEqual(errors,[])
  console.log(permanent?'Persistent failure: bounded retries, filename, recovery prompt':'Entered city: recovered from HTTP 503, truncated binary and reset texture transfer')
  await p.close()
 }
}finally{await browser?.close();server.close()}
