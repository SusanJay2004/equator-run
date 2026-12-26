// The same links are used by the README and the chapters in the film.
// Stay on public DOM and keyboard actions so this also checks the hosted build.
import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
const live=process.argv.includes('--live')
import {samples} from './doorSamples.mjs'
const route=samples.slice()
const touch=process.argv.includes('--touch')
if(touch)route.reverse()
await inspection(process.argv[2]||'inside',async(page,shot,url)=>{
 page.setDefaultTimeout(185000)
 const room=page.locator('#street-room')
 const settle=async()=>{
  await page.waitForFunction(()=>!document.querySelector('#fault').hidden||
    !!document.querySelector('.suite-address b')&&!location.hash)
  assert.ok(await page.locator('#fault').isHidden(),await page.locator('#fault').textContent())
  await room.waitFor({state:'visible'})
  await page.evaluate(async()=>{
   await document.fonts.ready
   for(let k=0;k<16;k++)await new Promise(done=>requestAnimationFrame(done))
  })
 }
 for(const [index,[id,title,category]] of route.entries()){
  const hash='#inside-'+id
  if(!index)await page.goto(url+'?look='+(touch?'midnight':'street')+hash)
  else await page.evaluate(h=>{location.hash=h},hash)
  await settle()
  const name=await room.locator('.suite-address b').textContent()
  const type=await room.locator('.suite-address small').textContent()
  console.log('Door',hash,name,type)
  assert.equal(name.replace(/\s+/g,' '),title)
  assert.ok(type.startsWith(category))
  assert.equal(new URL(page.url()).searchParams.has('look'),false)
  await shot(id)
  const leave=async()=>{
   if(touch)await room.locator('[data-cmd="exit"]').tap()
   else await page.keyboard.press('Escape')
   await room.waitFor({state:'detached'})
  }
  await leave()
  if(!touch&&(id==='kopi'||id==='botanic-63')){
   await page.keyboard.press('e')
   await settle()
   assert.equal(await room.locator('.suite-address b').textContent(),name)
   await leave()
  }
 }
 console.log('Address book',route.length,touch?'touch':'keyboard',live?'live':'local')
},{w:touch?844:1366,h:touch?390:768,touch,skip:live,url:live?'https://susanjay2004.github.io/equator-run/':undefined})
