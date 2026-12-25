// Test the lightweight static preview both off disk and from Pages.
// Also provide an opt-in, browser-rendered small thumbnail for each pin.
import {chromium} from 'playwright-core'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const root=pathToFileURL(resolve('gallery','index.html')).href
const live=process.argv.includes('--live')
const target=live?'https://susanjay2004.github.io/equator-run/gallery/':root
const label=process.argv[2]||'preview'
assert.match(label,/^[a-z0-9_-]+$/i)
const directory='output/sg2070/'+label
await mkdir(directory,{recursive:true})
const data=JSON.parse((await readFile('gallery/scenes.js','utf8')).split('const scenes=')[1])
const places=JSON.parse(await readFile('docs/places.geojson','utf8'))
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 if(process.argv.includes('--thumbs')){
  const p=await browser.newPage({viewport:{width:300,height:168}})
  const session=await p.context().newCDPSession(p)
  for(const s of data){
   const frame=s.shots[['market','gardens','sentosa','jewel'].includes(s.id)?1:0]
   const img=new URL('views/'+s.id+'-'+frame.light+'.webp',root).href
   await p.goto(img)
   await p.evaluate(async()=>{
    const photo=document.images[0]
    await photo.decode()
    photo.style.cssText='margin:0;width:100%;height:100%;object-fit:cover;display:block'
    document.body.style.margin='0'
   })
   const {data:tile}=await session.send('Page.captureScreenshot',{format:'webp',quality:84,fromSurface:true})
   const bytes=Buffer.from(tile,'base64')
   assert.ok(bytes.length>1600)
   await writeFile(directory+'/'+s.id+'.webp',bytes)
  }
  await p.close()
  console.log('Generated',data.length,'thumbnails in',directory)
 }else{
  const p=await browser.newPage({hasTouch:true})
  const problems=[]
  p.on('pageerror',e=>problems.push(e.message))
  p.on('requestfailed',r=>problems.push(r.url()))
  p.on('response',r=>{if(r.status()>=400)problems.push(r.url())})
  p.setDefaultTimeout(live?120000:20000)
  const shot=async key=>p.screenshot({path:directory+'/'+key+'.png',fullPage:true})
  const wait=async (id,x=61)=>{
   await p.waitForFunction(([key,pos])=>{
    const imgs=Array.from(document.querySelectorAll('#plates img'))
    return imgs.length===2&&imgs.every(i=>i.naturalWidth>=1600&&i.src.includes('/'+key+'-'))&&
     document.getElementById('progress').hidden&&document.getElementById('split').value===String(pos)
   },[id,x])
  }
  const action=async(s,q)=>{
   const value=await p.locator('#play').getAttribute('href')
   assert.equal(value,(live?'../':'../index.html')+'?look='+s.shots[q].light+'#'+s.id)
  }
  await p.setViewportSize({width:1440,height:900})
  await p.goto(target)
  await wait('street');await shot('desktop')
  const rail=p.locator('#rail button')
  assert.equal(await rail.count(),data.length)
  const split=p.locator('#split')
  await split.press('End');await action(data[0],0)
  assert.equal(await split.inputValue(),'100')
  await split.press('Home');await action(data[0],1)
  assert.equal(await split.inputValue(),'0')
  const rect=await split.boundingBox()
  await p.mouse.move(rect.x+67,rect.y+rect.height*.6)
  await p.mouse.down();await p.mouse.move(rect.x+rect.width*.36,rect.y+rect.height*.56,{steps:9});await p.mouse.up()
  assert.ok(Math.abs(+await split.inputValue()-36)<=1)
  for(const [i,s] of data.entries()){
   const t=places.features.find(t=>t.id===s.id)
   assert.deepEqual(s.gps,t.geometry.coordinates)
   await rail.nth(i).click()
   await wait(s.id)
   assert.equal(await rail.nth(i).getAttribute('aria-current'),'true')
   assert.equal(await p.locator('#title').innerText(),s.title)
   await p.locator('#b').click();await action(s,1)
   await p.locator('#a').click();await action(s,0)
   assert.equal(await split.inputValue(),'100')
   await p.locator('#a').click()
   assert.equal(await split.inputValue(),'61')
  }
  await p.locator('#next').click();await wait('street')
  await p.locator('#prev').click();await wait('jewel')
  const enterWide=async()=>{
   await p.locator('#wide').click()
   await p.waitForFunction(()=>document.fullscreenElement||document.querySelector('#compare.expanded'))
   await p.locator('#view-switch').waitFor({state:'visible'})
  }
  const exitWide=async()=>{
   await p.locator('#wide').click()
   await p.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('#compare.expanded'))
   await p.locator('#view-switch').waitFor({state:'hidden'})
  }
  const aperture=async name=>{
   const rect=await split.boundingBox(),area=await p.locator('#compare').boundingBox()
   const epsilon=1.5
   assert.ok(rect.width>=280&&rect.height>150,JSON.stringify(rect))
   assert.ok(Math.abs(rect.width-rect.height*16/9)<epsilon,'Aspect ratio in '+name+' '+JSON.stringify(rect))
   const detail=await p.locator('#detail').isVisible()
   assert.equal(detail,area.width*13<=area.height*10&&area.height>=510)
   assert.ok(Math.abs(rect.x*2+rect.width-area.width)<epsilon&&(detail||Math.abs(rect.y*2+rect.height-area.height)<epsilon),'Letterbox alignment in '+name+' '+JSON.stringify([rect,area]))
   if(detail){
    const lens=p.locator('#loupe')
    await p.waitForFunction(()=>document.querySelector('#loupe').style.getPropertyValue('--offset'))
    const lensRect=await lens.boundingBox()
    const box=()=>p.locator('#crop').boundingBox()
    const initial=await box()
    assert.ok(lensRect.height>100&&lensRect.y>rect.y+rect.height,'Portrait detail area')
    assert.ok(initial.width<=rect.width/2.48&&initial.width>=rect.width/4)
    const mx=lensRect.x+lensRect.width*.5,my=lensRect.y+lensRect.height*.5
    await p.mouse.move(mx,my)
    await p.mouse.down()
    await p.mouse.move(mx-lensRect.width*.35,my-lensRect.height*.2,{steps:7})
    await p.mouse.up()
    const moved=await box()
    assert.ok(moved.x>initial.x+25&&moved.y>initial.y)
    await lens.press('ArrowLeft')
    assert.ok((await box()).x<moved.x)
    await p.locator('#recenter').tap()
    assert.ok(Math.abs((await box()).x-initial.x)<1)
    if(name==='fallback'){
     const c=await p.context().newCDPSession(p)
     const point=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
     await point('touchStart',mx,my)
     await point('touchMove',mx+53,my+24)
     await point('touchMove',mx+105,my+51)
     await point('touchEnd')
     assert.ok((await box()).x<initial.x-20)
     await c.detach()
     await lens.press('Home')
     assert.ok(Math.abs((await box()).x-initial.x)<1)
    }
   }
   for(const amount of [.025,.96,.25]){
    await p.mouse.click(rect.x+rect.width*amount,rect.y+rect.height*.41)
    const target=+await split.inputValue()/100
    assert.ok(Math.abs(target-amount)<.015)
    const grip=await p.locator('#bar b').boundingBox()
    assert.ok(grip.x>=rect.x-1&&grip.x+grip.width<=rect.x+rect.width+1)
    if(amount===.25)assert.ok(Math.abs(grip.x+grip.width/2-rect.x-target*rect.width)<1.2)
   }
   console.log('Fullscreen geometry',name,Math.round(rect.width),Math.round(rect.height))
   await p.screenshot({path:directory+'/wide-'+name+'.png'})
  }
  await enterWide()
  await p.locator('#next-view').tap()
  await wait('street')
  await p.locator('#prev-view').tap()
  await wait('jewel')
  await p.keyboard.press('ArrowRight')
  await wait('street')
  assert.equal(await p.locator('#view-name').textContent(),data[0].title)
  await aperture('monitor')
  await exitWide()
  for(const [w,h,id] of [[412,850,'street'],[1920,740,'robinson'],[390,844,'merlion'],[320,568,'nus'],[844,390,'skypark']]){
   await p.setViewportSize({width:w,height:h})
   await p.goto(target+'#'+id+'/61')
   await wait(id)
   await enterWide()
   await aperture(id)
   await exitWide()
  }
  if(!live){
   // Fallback on a touch screen without the Fullscreen API.
   await p.setViewportSize({width:360,height:760})
   await p.goto(target+'#ntu')
   await wait('ntu')
   await p.evaluate(()=>{document.getElementById('compare').requestFullscreen=undefined})
   await enterWide()
   assert.ok(await p.locator('#compare.expanded').count())
   await aperture('fallback')
   await p.keyboard.press('Escape')
   await p.locator('#view-switch').waitFor({state:'hidden'})
   assert.ok(await p.evaluate(()=>!document.querySelector('nav').inert))
  }
  for(const [w,h,id] of [[1366,768,'merlion'],[390,844,'sentosa'],[320,568,'nus'],[844,390,'gardens'],[412,850,'street']]){
   await p.setViewportSize({width:w,height:h})
   await p.goto(target+'#'+id+'/41')
   await wait(id,41)
   await p.waitForTimeout(240)
   const size=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.body.scrollHeight,innerHeight])
   console.log(id,size.join('/'))
   assert.equal(size[0],size[1])
   assert.ok(await p.evaluate(()=>document.querySelector('.home').offsetHeight<50&&document.querySelector('.series h1').offsetHeight<27))
   await shot(id+'-'+w)
  }
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#rail img')).every(i=>i.naturalWidth>0))
  const r=await split.boundingBox()
  if(!live){
   const c=await p.context().newCDPSession(p)
   const touch=(type,x)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(r.x+x*r.width),y:Math.round(r.y+r.height*.5)}]})
   await touch('touchStart',.41);await touch('touchMove',.61);await touch('touchMove',.76);await touch('touchEnd',.76)
   assert.ok(Math.abs(+await split.inputValue()-76)<2,'Touch drag, got '+await split.inputValue())
   await c.detach()
  }
  await p.locator('#b').tap()
  assert.equal(await split.inputValue(),'0')
  await p.locator('#a').tap()
  assert.equal(await split.inputValue(),'100')
  assert.deepEqual(problems,[])
  console.log('GALLERY OK',data.length,'pairs,',data.length*2,'game links, full screen, mouse, keys and share locations')
 }
}finally{await browser.close()}
