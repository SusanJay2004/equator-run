import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Check the rhythm lane, repeated runs and the printed three-photo strip.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]+'#dragon'
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'dragon')+'/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage({offline:!remote,viewport:touch?{width:915,height:412}:{width:1440,height:810},hasTouch:touch})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,356))})
 const shot=name=>p.screenshot({path:dir+name+'.png'})
 const action=a=>p.locator('[data-action="'+a+'"]:visible')
 const tap=async id=>touch?action(id).tap():action(id).click()
 const timeout=125000
 const key=k=>p.keyboard.press(k)
 const until=(where,msg)=>p.locator(where+':visible').filter({hasText:msg}).first().waitFor({timeout:35000})
 const go=id=>tap('park-'+id)
 try{
  await p.goto(url,{timeout})
  await action('dragon').waitFor({timeout})
  await tap('dragon')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await until('#dragon','海龙滑梯')
  await shot('steps')
  if(touch)await go('hit')
  else await key('Space')
  await p.locator('.parkStrip:visible').waitFor()
  const form=await action('park-hit').boundingBox()
  assert.ok(form)
  for(let i=0;i<5;i++){
   await p.waitForFunction(()=>{
    const bar=document.querySelector('.parkStrip.inTime')
    return bar&&parseFloat(bar.style.getPropertyValue('--beat'))>=46
   },null,{timeout:5500})
   if(touch)await p.touchscreen.tap(form.x+form.width/2,form.y+form.height/2)
   else await key(i%2?'KeyE':'Space')
   await p.waitForFunction(n=>document.querySelector('.parkScore strong')?.textContent.includes(n+' / 5'),i+1,{timeout:980})
  }
  await p.waitForTimeout(2904)
  await shot('balcony')
  await p.waitForTimeout(913);await shot('chute')
  await until('.parkStats','5 环')
  await until('#dragon','保存三连拍')
  assert.equal(await p.locator('.parkPhotos canvas').count(),3)
  const score=await p.locator('.parkStats').innerText()
  const best=Number.parseInt(score)
  assert.ok(best>=500&&best<=1500)
  await shot('done')
  const png=p.waitForEvent('download',{timeout:15000})
  if(touch)await go('save')
  else await key('KeyP')
  const download=await png
  await download.saveAs(dir+'photos.png')
  const bytes=await readFile(dir+'photos.png')
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
  assert.equal(bytes.readUInt32BE(16),2720)
  assert.equal(bytes.readUInt32BE(20),1320)
  assert.ok(bytes.length>145000)
  if(touch)await go('repeat')
  else await key('KeyR')
  await until('.parkStats','最佳')
  await until('.parkStats',best+' 分')
  await go('leave')
  await until('#interact','海龙')
  await shot('entrance')
  if(touch)await p.locator('#controls [data-key="KeyE"]').tap()
  else await key('KeyE')
  await until('#dragon','出发')
  await go('hit')
  await p.waitForTimeout(4030)
  await shot('tunnel')
  await until('.parkStats','0 环')
  await until('.parkStats','最佳 '+best)
  await go('leave')
  await p.locator('#dragon:visible').waitFor({state:'hidden'})
  await p.waitForTimeout(740)
  await shot('sand')
  assert.deepEqual(errors,[])
  console.log({touch,remote,best,image:bytes.length,retriedFromStreet:true,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#dragon').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
