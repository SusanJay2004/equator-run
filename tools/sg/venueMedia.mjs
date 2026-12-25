// Confirm when the four large venue prints actually appear in the shipped
// browser client. Then repeat from a file URL with the network switched off.
import {chromium} from 'playwright-core'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {prints} from '../../server/offline.mjs'
import {serve} from '../build.mjs'

const label=process.argv[2]||'venue-media'
assert.match(label,/^[a-z0-9_-]+$/i)
const dir=resolve('output/sg2070',label)
await mkdir(dir,{recursive:true})
const order=['tideline.webp','tilemasters.webp','club-sleeves.webp','wildfolio.webp']
assert.deepEqual(new Set(prints),new Set(order))
const server=serve(0,true)
let browser
try{
 if(!server.listening)await once(server,'listening')
 browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 for(const offline of [false,true]){
  const mode=offline?'offline':'web'
  const start=offline?pathToFileURL(resolve(process.env.ER_GAME_DIR||'dist','index.html')).href:'http://127.0.0.1:'+server.address().port+'/'
  const p=await browser.newPage({viewport:{width:1280,height:720},offline})
  p.setDefaultTimeout(130000)
  const seen=new Set(),failures=[]
  p.on('pageerror',e=>failures.push(e.message))
  p.on('crash',()=>failures.push('page crashed'))
  p.on('response',r=>{
   if(!r.url().startsWith(start+'assets/'))return
   const key=new URL(r.url()).pathname.split('/').at(-1)
   if(!r.ok())failures.push('HTTP '+r.status()+' for '+key)
   if(prints.includes(key))seen.add(key)
  })
  await p.goto(start+'?look=street#street',{waitUntil:'domcontentloaded'})
  async function frame(n){
   await p.evaluate(async n=>{for(let j=0;j<n;j++)await new Promise(requestAnimationFrame)},n)
   assert.ok(await p.locator('#fault').isHidden())
   assert.deepEqual(failures,[])
  }
  const city=async()=>p.waitForFunction(()=>document.body.dataset.stage==='city'&&
   document.querySelector('#loading').hidden&&document.querySelector('#panel').hidden)
  await city();await frame(18)
  assert.equal(await p.evaluate(()=>typeof window.er),'undefined')
  assert.equal(seen.size,0,'No venue sheet needed at the intersection')
  for(const [i,id] of ['tide','peony','mix','wild=1'].entries()){
   await p.evaluate(id=>{location.hash=id},id)
   await frame(3)
   await city()
   if(id==='peony'){
    // A fresh studio has no completed mosaics. Only the workshop
    // displays the full set, even with an empty save.
    await p.locator('#counter .inLobby').waitFor({state:'visible'})
    await p.locator('#counter [data-action="ee-art0"]:visible').last().click()
    await p.locator('#counter .inCanvas').waitFor({state:'visible'})
   }
   if(id==='mix'){
    await p.locator('[data-cmd="desk-go|0"]:visible').first().click()
   }
   if(id==='wild=1'){
    await p.locator('#wild').waitFor({state:'visible'})
    await frame(10)
    await p.keyboard.press('j')
    await p.locator('.wildMast').waitFor({state:'visible'})
   }
   const sheet=order[i]
   console.log(mode,'waiting for',id,sheet,[...seen])
   if(!offline)await p.waitForFunction(key=>performance.getEntriesByType('resource').some(t=>t.name.endsWith('assets/'+key)),sheet,{timeout:36000})
   await frame(24)
   if(!offline)assert.deepEqual(seen,new Set(order.slice(0,i+1)),id+' unexpected requests')
   else assert.equal(seen.size,0)
   const [w,h]=await p.evaluate(async({key,offline})=>{
    const url=offline?window.SGMedia[key]:'assets/'+key
    if(offline&&!url.startsWith('data:image/webp;base64,'))throw Error(key+' not embedded')
    const img=new Image()
    img.src=url
    await img.decode()
    return [img.naturalWidth,img.naturalHeight]
   },{key:sheet,offline})
   assert.ok(w>=400&&h>=320,id+' image dimensions')
   console.log(mode,id,sheet,w,h)
   await p.screenshot({path:resolve(dir,mode+'-'+id+'.png')})
   if(i===0){
    await p.evaluate(()=>{location.hash='home'})
    await p.locator('#home').waitFor({state:'visible'})
    await city();await frame(24)
    assert.ok(!seen.has('tilemasters.webp'),'An empty studio should not request unearned mosaics')
    console.log(mode,'no completed mosaics at home')
   }
  }
  await frame(2)
  await p.close()
 }
 console.log('VENUE PRINTS OK')
}finally{await browser?.close();server.close()}
