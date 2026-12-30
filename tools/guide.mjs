// Offline regression checks for the download page. Route only the static
// release assets into a temporary context. Do not touch a player's clipboard.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {chromium} from 'playwright-core'
const root=resolve('.'),frames=process.env.EQUATOR_PREVIEWS
const home='https://guide.invalid/equator-run/'
const json=JSON.parse(readFileSync('docs/places.geojson','utf8'))
const media='docs/native/'
const pageCode=readFileSync('index.html','utf8')
const browserPath=process.env.CHROME_PATH||[
 'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
 '/usr/bin/chromium','/usr/bin/google-chrome',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(existsSync)
const shots=pageCode.match(/href="https:\/\/github.com\/SusanJay2004\/equator-run\/releases\/download\/v7\.0\.0\/EquatorRun-7\.0\.0-Setup\.exe"/g)||[]
assert.equal(shots.length,2)
if(frames)mkdirSync(frames,{recursive:true})
const b=await chromium.launch({executablePath:browserPath,headless:true})
try{
 for(const [width,height] of [[1536,864],[1280,720],[880,670],[393,852],[320,635],[915,412],[812,375],[667,375],[568,320]]){
  const page=await b.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(7500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,'clipboard',{get:()=>({writeText:async v=>{window.copied=v}})})
  })
  await page.route('**/*',async r=>{
   const u=r.request().url()
   const k=u.startsWith(home)?u.slice(home.length).split('?')[0]||'index.html':''
   if(k!=='index.html'&&!(k.startsWith('docs/native/')&&/^[.a-z0-9/\-A-Z]+$/.test(k)&&!k.includes('..'))){
    if(!u.endsWith('/favicon.ico'))errors.push(u)
    return r.abort()
   }
   const path=resolve(root,k)
   if(!existsSync(path)){errors.push(k);return r.abort()}
   return r.fulfill({path})
  })
  await page.goto(home)
  const entry=page.locator('#entries button'),m=page.locator('.marks .active')
  assert.deepEqual(errors,[])
  await page.evaluate(()=>document.fonts.ready)
  const screen=async (id,sel)=>{
   if(!frames)return
   const path=join(frames,'preview-'+width+'-'+id+'.png')
   if(sel)await page.locator(sel).screenshot({path,timeout:30000})
   else await page.screenshot({path,timeout:30000})
  }
  const layout=await page.evaluate(()=>({
   overflow:document.documentElement.scrollWidth-innerWidth,
   missing:[...document.images].filter(n=>n.loading!=='lazy'&&!n.naturalWidth).map(n=>n.src),
   info:[...document.querySelectorAll('h1,.hero .cta,header,.hero .watch,.hero .version,.hero .reel')].map(n=>[n.tagName,n.getBoundingClientRect().right,n.getBoundingClientRect().bottom])
  }))
  assert.equal(layout.overflow,0,JSON.stringify(layout))
  assert.deepEqual(layout.missing,[])
  assert.ok(layout.info.every(v=>v[1]<=width+1))
  if(height<=620 && height<width){
   assert.ok(layout.info.every(v=>v[2]<=height+1),JSON.stringify(layout))
   assert.ok(await page.evaluate(()=>{const box=k=>document.querySelector(k).getBoundingClientRect()
    const r=box('.reel'),v=box('.version'),w=box('.hero .watch')
    return [v,w].every(b=>b.bottom<=r.top || b.right<=r.left || b.top>=r.bottom)
   }))
  }
  await screen('hero')
  for(let i=0;i<4;i++){
   await page.locator('.reel .next').click()
   await page.locator('.scene').evaluate(s=>s.decode())
  }
  assert.equal(await page.locator('.frame-code').textContent(),'01 / 04')
  await page.locator('.watch').click()
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  const video=await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration])
  assert.deepEqual(video,[1280,720,80])
  await page.keyboard.press('Escape')
  await page.locator('video').waitFor({state:'detached'})
  assert.equal(await page.locator('video').count(),0)
  const album=page.locator('.gallery button')
  await album.first().scrollIntoViewIfNeeded()
  await page.locator('.gallery button img').evaluateAll(list=>Promise.all(list.map(img=>{img.loading='eager';return img.decode()})))
  assert.equal(await album.count(),16)
  await screen('gallery','#frames')
  await page.locator('.strip .next').click()
  await page.waitForFunction(()=>document.querySelector('.gallery').scrollLeft>1)
  await page.locator('.strip .back').click()
  await page.waitForFunction(()=>document.querySelector('.gallery').scrollLeft<1)
  await album.nth(3).click()
  assert.match(await page.locator('#caption').innerText(),/沈渡/)
  await page.keyboard.press('ArrowRight')
  assert.match(await page.locator('#caption').innerText(),/驾驶席/)
  await page.locator('.close').click()
  await page.locator('#map').scrollIntoViewIfNeeded()
  await page.locator('.chart img').evaluate(s=>s.decode())
  assert.equal(await entry.count(),json.features.length)
  await screen('guide','#map')
  const field=page.locator('#search')
  if(width===1536){
   for(const {id,properties:p} of json.features){
    await field.fill(id.toUpperCase())
    assert.equal(await page.locator('#copy').textContent(),id)
    assert.equal(await m.getAttribute('aria-label'),p.name)
    await page.locator('#copy').click()
    assert.equal(await page.evaluate(()=>window.copied),id)
   }
  }
  await field.fill('NTU')
  assert.equal(await m.getAttribute('aria-label'),'南洋理工大学')
  await field.fill('~~')
  assert.ok(await page.locator('#copy').isDisabled())
  await field.fill('鱼尾狮')
  assert.equal(await page.locator('#copy').innerText(),'merlion')
  await page.locator('#bay').click()
  assert.equal(await page.locator('#bay').getAttribute('aria-pressed'),'true')
  await field.fill('train=9')
  assert.equal(await page.locator('#copy').textContent(),'train=9')
  await field.fill('')
  await page.locator('#isle').click()
  await entry.first().focus();await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('#copy').textContent(),'merlion')
  const verify=page.locator('details').filter({has:page.locator('code.checksum')})
  await verify.locator('summary').click()
  assert.match(await verify.locator('code').innerText(),/^[a-f0-9]{64}$/)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  await verify.locator('summary').click()
  await page.locator('summary').last().click()
  assert.equal(await page.locator('details[open]').count(),1)
  await screen('install','#install')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  assert.deepEqual(errors,[])
  console.log(width,height,'passed',json.features.length,'places,',await album.count(),'images, film',video)
  if(width===393){
   await page.goto(home+'?place=train%3D9#map')
   await page.waitForFunction(()=>document.querySelector('#copy')?.textContent==='train=9')
   for(const id of ['hill-police','keppel-walk','brani-court','tekong','tekong-base','petrel','petrel-bay']){
    await page.goto(home+'?place='+id+'#map')
    assert.equal(await page.locator('#copy').textContent(),id)
    assert.equal(await m.getAttribute('aria-label'),json.features.find(p=>p.id===id).properties.name)
   }
   for(const frame of ['takeoff','swell','keppel','taxi']){
    await page.goto(home+'?frame='+frame+'#frames')
    await page.locator('#viewer[open]').waitFor()
    const src=await page.locator('.screen img').evaluate(async el=>{await el.decode();return el.getAttribute('src')})
    assert.equal(src,'docs/native/'+frame+'.webp')
    await page.keyboard.press('Escape')
   }
   await page.goto(home+'?frame=lan#frames')
   await page.locator('#viewer[open]').waitFor()
   assert.match(await page.locator('#caption').innerText(),/林岚/)
   await page.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await b.close()}
