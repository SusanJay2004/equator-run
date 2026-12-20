import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Drive the apartment with a new profile, then restore it on a new page.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]+'#home'
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'home')+'/'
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

 const go=id=>tap('house-'+id)
 const waitFor=(text)=>until('#home',text)
 const walk=async(i,label)=>{
  if(touch)await go('map')
  else await key('KeyF')
  await p.locator('.hmFloor nav').waitFor()
  const b=p.locator('.hmFloor nav button').nth(i)
  if(touch)await b.tap()
  else await b.click()
  await waitFor(label)
 }
 const begin=async()=>{
  await p.goto(url,{timeout})
  await action('studio').waitFor({timeout})
  if(touch)await tap('studio')
  else await key('Enter')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await p.locator('#home:visible').waitFor({timeout})
  if(await action('house-skip').count()){
   if(touch)await go('skip')
   else await key('Enter')
  }
  await waitFor('平面图')
 }
 try{
  await begin()
  await shot('landing')
  if(!touch){
   await key('KeyF')
   await until('.hmFloor','平面图')
   await key('ArrowDown');await shot('map')
   await key('Enter')
   await waitFor('给家换装')
   await action('house-see1').waitFor({timeout:18000})
  }else await walk(1,'海峡绿')
  await go('see1')
  await go('design')
  await waitFor('确认购买')
  await go('back')
  await waitFor('1,600')
  await go('design')
  await waitFor('确认购买')
  await go('design')
  await waitFor('980')
  await shot('furnished')
  await walk(5,'衣柜')
  await go('kit1')
  await go('wear')
  await until('[data-action="house-kit1"]','穿着中')
  await shot('clothes')
  await walk(6,'夜晚')
  await go('hour3')
  await until('.hmSheet','21∶')
  await p.waitForTimeout(1127)
  await shot('evening')
  await walk(11,'香兰')
  await go('seed0')
  await waitFor('播种')
  await go('seed1');await go('seed2')
  await shot('farm')
  await walk(9,'摸摸头')
  await p.waitForTimeout(624)
  await go('stroke')
  await waitFor('1 / 99')
  await p.waitForTimeout(2844)
  await shot('pet')
  const exportPNG=p.waitForEvent('download',{timeout:9500})
  if(touch)await go('snap')
  else await key('KeyP')
  const image=await exportPNG
  await image.saveAs(dir+'postcard.png')
  const bytes=await readFile(dir+'postcard.png')
  assert.ok(bytes.length>88000)
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
  await go('toy')
  await waitFor('首次全收集')
  await shot('play')
  if(touch)await go('play')
  else await key('Space')
  await p.locator('#hmLure:visible').waitFor()
  const w=p.viewportSize().width,h=p.viewportSize().height
  const f=h/(2*Math.tan(52.27*Math.PI/360)),d=Math.max(6.659,12.738/(2*Math.tan(.456)*w/h))
  const norm=Math.hypot(.892,.452)
  // Project the ten fixed painted marks onto the screen. All motion,
  // rewards and the final count are observed through the visible UI.
  const marks=[[-2.834,.81],[3.22,-.973],[5.183,1.017],[-.487,-1.381],
   [-4.943,1.326],[1.347,1.253],[4.732,-.917],[-5.222,-1.127],[-.213,.761],[4.27,1.184]]
  for(const [index,[x,z]]of marks.entries()){
   const factor=f/(norm*d-z*.452/norm),px=w/2+x*factor,py=h/2+z*factor*.892/norm
   if(touch)await p.touchscreen.tap(px,py)
   else{
    await p.mouse.move(px,py,{steps:5})
    await p.mouse.down()
    await p.mouse.up()
   }
   if(index===3)await shot('lure')
   if(index<9)await p.waitForFunction(i=>document.querySelector('.hmTimer')?.textContent.includes('·　'+(i+1)+' / 10'),index,{timeout:5800})
  }
  await waitFor('满载而归')
  await waitFor('+S$ 480')
  await shot('won')
  await walk(11,'浇水')
  await go('seed0')
  await waitFor('已经浇水')
  await walk(10,'×')
  await go('plus');await shot('scope')
  if(touch)await go('back')
  else await key('Escape')
  await waitFor('平面图')
  if(touch)await go('leave')
  else await key('KeyR')
  await until('#interact','搭电梯')
  await shot('lobby')
  if(touch)await p.locator('#controls [data-key="KeyE"]').tap()
  else await key('KeyE')
  await until('#home','平面图')
  await walk(3,'纪念柜')
  await until('.hmEarned','金色爪印')
  await shot('trophy')
  await p.reload({timeout})
  await begin()
  await walk(1,'加东珊瑚')
  await until('[data-action="house-see1"]','使用中')
  await waitFor('1,460')
  await walk(5,'衣柜')
  await until('[data-action="house-kit1"]','穿着中')
  await walk(9,'摸摸头')
  await waitFor('4 / 99')
  await shot('restored')
  assert.deepEqual(errors,[])
  console.log({touch,remote,cash:1460,friendship:4,highScore:true,image:bytes.length,restored:true,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#home').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
