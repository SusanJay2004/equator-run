import {chromium} from 'playwright-core'
import {readFile,mkdir} from 'node:fs/promises'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'

// Deliberately hold two portions back. A fast LAN or a warm disk cache
// should never hide a regression in the streamed front cover.
const file=process.argv[2]||'index.html'
const dir='output/'+(process.argv[3]||'arrival')+'/'
await mkdir(dir,{recursive:true})
const page=await readFile(file)
const first=page.indexOf('<script data-part="2">')
const half=page.indexOf('<script data-part="20">')
const complete=page.indexOf('<canvas id="city"')
assert.ok(first>0&&first/page.length<.045)
assert.ok(half>first&&complete>half&&complete<page.length)
let response
const server=createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);res.end();return}
 response=res
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':page.length,'Cache-Control':'no-store'})
 res.write(page.subarray(0,first))
})
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
let browser
try{
 browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
 const p=await browser.newPage({viewport:{width:1440,height:810}})
 const shot=key=>p.screenshot({path:dir+key+'.png'})
 const faults=[]
 p.on('pageerror',e=>faults.push(e.message.slice(0,260)))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))faults.push(m.text().slice(0,210))})
 await p.goto('http://127.0.0.1:'+server.address().port+'/#boat',{waitUntil:'commit'})
 const mark=n=>p.locator('#parcelMark').filter({hasText:n+' /'}).waitFor({timeout:12000})
 await mark('01')
 await p.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0,null,{timeout:12000})
 await p.waitForTimeout(930)
 const firstPaint=await p.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0].startTime)
 await shot('first')
 const check=async()=>{
  const r=await p.locator('#parcel').boundingBox()
  assert.ok(r.width>30&&r.height>28&&r.x>=0&&r.y>=0&&r.x+r.width<=p.viewportSize().width&&r.y+r.height<=p.viewportSize().height)
  assert.equal(await p.locator('#modes button').count(),0)
  assert.equal(await p.evaluate(()=>document.readyState),'loading')
 }
 await check()
 response.write(page.subarray(first,half))
 await mark('19')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(430);await shot('half');await check()
 response.write(page.subarray(half,complete))
 await p.waitForFunction(()=>{
  const [a,b]=document.getElementById('parcelMark').textContent.split(' / ')
  return a===b
 })
 await p.setViewportSize({width:915,height:412})
 await p.waitForTimeout(402);await shot('media');await check()
 const loaded=await p.locator('#parcelMark').innerText()
 response.end(page.subarray(complete))
 await p.waitForLoadState('load',{timeout:75000})
 await p.locator('#modes [data-action="quay"]').waitFor({timeout:15000})
 assert.equal(await p.locator('#parcel').count(),0)
 await shot('title')
 console.log({firstPaint,firstBytes:first,totalBytes:page.length,loaded})
 const t=Date.now()
 await p.keyboard.press('Enter')
 await p.locator('#loading').waitFor({timeout:4000})
 await p.waitForTimeout(819)
 await shot('load')
 await p.locator('.qDialog').waitFor({timeout:99000})
 await shot('desk')
 console.log('Boarding',Date.now()-t,'ms')
 assert.deepEqual(faults,[])
 await p.goto('about:blank')
}finally{
 response?.end()
 await browser?.close()
 server.closeAllConnections();server.close()
}
