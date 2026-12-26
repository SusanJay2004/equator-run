// Exercise exactly what a new player receives. No dev hooks, seeded
// storage, patched game time or in-page engine control are used here.
import {chromium} from 'playwright-core'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {serve} from '../build.mjs'
import {version} from './pack.mjs'

const args=process.argv.slice(2)
const live=args.includes('--live'),local=args.includes('--offline'),folder=args.includes('--folder')
const label=args.find(a=>!a.startsWith('--'))||'production'
assert.match(label,/^[a-z0-9_-]+$/i)
const dir=resolve('output/sg2070',label)
await mkdir(dir,{recursive:true})
const site='https://susanjay2004.github.io/equator-run/'
const archive=process.env.ER_GAME_DIR||'dist'
const flags=['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']
const deadline=Number(process.env.ER_SLOWDOWN||1)
const modes=live?['live']:folder?['folder']:local?['offline']:args.includes('--web')?['web']:['web','offline']
const timer=Date.now(),elapsed=()=>Math.round((Date.now()-timer)/100)/10
const log=(...m)=>console.log(elapsed(),...m)
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const results={}
async function frameSummary(page,buf){
 // Test the centre of the actual composed frame, away from the HUD.
 return page.evaluate(async data=>{
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}))
  const c=document.createElement('canvas')
  c.width=96;c.height=54
  const g=c.getContext('2d')
  g.drawImage(image,image.width*.175,image.height*.15,image.width*.65,image.height*.57,0,0,96,54)
  const pixels=g.getImageData(0,0,96,54).data
  let n=0,t=0,v=0,clipped=0
  const bins=new Set()
  for(let i=0;i<pixels.length;i+=4){
   const l=(pixels[i]+2*pixels[i+1]+pixels[i+2])*.25
   n++;t+=l;v+=l*l
   if(l<2||l>253)clipped++
   bins.add((pixels[i]>>3)*1024+(pixels[i+1]>>3)*32+(pixels[i+2]>>3))
  }
  const out=[image.width,image.height,Math.round(t/n),Math.round(Math.sqrt(Math.max(0,v/n-(t/n)**2))),bins.size,Math.round(100*clipped/n)]
  image.close()
  return out
 },buf.toString('base64'))
}
// A second, storage-isolated player starts directly from a public link.
// Use tap targets and the portrait shutter, then turn the screen and visit
// the campus. This still emulates touch on desktop Chrome.
async function phoneVisit(browser,base,mode){
 const context=await browser.newContext({acceptDownloads:true,hasTouch:true,isMobile:true,deviceScaleFactor:1.5,viewport:{width:390,height:844}})
 const page=await context.newPage()
 page.setDefaultTimeout(54000*deadline)
 page.setDefaultNavigationTimeout(190000*deadline)
 const errors=[],frames={}
 page.on('pageerror',e=>errors.push(e.message))
 page.on('crash',()=>errors.push('Touch renderer stopped'))
 const button=name=>page.locator('[data-cmd="'+name+'"]:visible').first()
 const shot=async name=>{
  await page.evaluate(async()=>{for(let j=0;j<13;j++)await new Promise(requestAnimationFrame)})
  assert.ok(await page.locator('#fault').isHidden())
  assert.deepEqual(errors,[])
  const bytes=await page.screenshot({path:join(dir,mode+'-phone-'+name+'.png'),scale:'css'})
  const stats=await frameSummary(page,bytes)
  assert.ok(stats[3]>3&&stats[4]>32&&stats[5]<86)
  frames[name]=stats
 }
 const city=async()=>{
  await page.waitForFunction(()=>!document.getElementById('fault').hidden||
   (document.body.dataset.stage==='city'&&document.getElementById('panel').hidden&&document.getElementById('loading').hidden&&!document.getElementById('touch').hidden),null,{timeout:210000*deadline})
  assert.ok(await page.locator('#fault').isHidden())
 }
 try{
  await page.goto(base+'?release='+version+'&look=street#street',{waitUntil:'domcontentloaded'})
  await city()
  assert.equal(await page.evaluate(()=>typeof window.er),'undefined')
  assert.equal(await page.locator('#clock').innerText(),'14:17')
  await shot('street')
  await button('camera').tap()
  await button('lens|tab|2').tap()
  await button('lens|size|5').tap()
  await button('lens|print|1').tap()
  const crop=await page.locator('#photo-crop').boundingBox()
  assert.ok(Math.abs(crop.width/crop.height-9/16)<.002)
  const options=await page.locator('#photo-tools').evaluate(n=>[n.scrollWidth,n.clientWidth])
  assert.ok(options[0]-options[1]<2,'Photo controls overflow '+options)
  await shot('format')
  const [file]=await Promise.all([page.waitForEvent('download',{timeout:135000*deadline}),button('lens|save').tap()])
  const path=join(dir,mode+'-phone-print.png')
  await file.saveAs(path)
  const portrait=await frameSummary(page,await readFile(path))
  assert.deepEqual(portrait.slice(0,2),[1152,2048])
  assert.ok(portrait[3]>5&&portrait[4]>96)
  await page.locator('#loading').waitFor({state:'hidden'})
  await button('close').tap()
  await city()
  await page.setViewportSize({width:844,height:390})
  await shot('turn')
  await button('map').tap()
  await page.locator('#mx-search').fill('新加坡国立大学')
  await page.locator('.mx-row b').filter({hasText:'新加坡国立大学'}).first().tap()
  await page.locator('#mx-editor.picked').waitFor()
  await shot('map')
  await button('geo|start').tap()
  await city()
  await shot('nus')
  assert.ok(await page.locator('#hud-car').isHidden())
  assert.ok(await page.evaluate(()=>!document.querySelector('#view').getContext('webgl2').isContextLost()))
  assert.deepEqual(errors,[])
  log(mode,'TOUCH OK',Object.keys(frames),portrait.slice(0,2))
  return {frames,portrait}
 }catch(e){
  await page.screenshot({path:join(dir,mode+'-phone-issue.png'),timeout:20000}).catch(()=>{})
  throw e
 }finally{await context.close()}
}
async function play(mode){
 const file=mode==='folder'||mode==='offline'
 const server=mode==='web'?serve(0,true):undefined
 const result=results[mode]={frames:{},download:[],weather:[],requests:[]}
 const errors=[],observed=new Set()
 let browser,p
 try{
  if(server&&!server.listening)await once(server,'listening')
  const base=mode==='live'?site:file?pathToFileURL(resolve(mode==='folder'?'.':archive,'index.html')).href:'http://127.0.0.1:'+server.address().port+'/'
  log(mode,'launching')
  browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:flags})
  const ctx=await browser.newContext({acceptDownloads:true,offline:file,viewport:{width:1366,height:768},timezoneId:'America/Los_Angeles'})
  p=await ctx.newPage()
  p.setDefaultTimeout(75000*deadline)
  p.setDefaultNavigationTimeout(220000*deadline)
  const station=url=>url.startsWith('https://api-open.data.gov.sg/')
  p.on('pageerror',e=>errors.push('Uncaught '+String(e).slice(0,220)))
  p.on('crash',()=>errors.push('Renderer stopped'))
  p.on('console',m=>{
   const s=m.text()
   if(m.type()!=='error'&&!/GL_INVALID|shader error|CONTEXT_LOST/i.test(s))return
   if(station(m.location().url)||/data\.gov\.sg/.test(s))return
   if(file&&/ERR_INTERNET_DISCONNECTED/.test(s)&&!m.location().url)return
   errors.push(s.slice(0,320))
  })
  p.on('requestfailed',r=>{
   if(station(r.url()))result.weather.push(r.failure()?.errorText)
   else if(!r.url().startsWith('blob:'))errors.push('Network '+r.url().slice(0,155))
  })
  p.on('response',r=>{
   const url=new URL(r.url())
   if(station(url.href)){result.weather.push([url.pathname.split('/').at(-1),r.status()]);return}
   if(!['http:','https:'].includes(url.protocol))return
   if(r.status()>=400)errors.push('HTTP '+r.status()+' '+url.pathname)
   if(url.pathname.includes('/assets/'))observed.add(url.pathname.split('/assets/').at(-1))
  })
  const key=s=>p.keyboard.press(s)
  const cmd=s=>p.locator('[data-cmd="'+s+'"]:visible').first().click()
  const frames=n=>p.evaluate(async n=>{for(let j=0;j<n;j++)await new Promise(requestAnimationFrame)},n)
  const clean=async()=>{
   const fault=p.locator('#fault')
   if(await fault.isVisible())throw Error((await fault.innerText()).slice(0,320))
   assert.deepEqual(errors,[],'Runtime error '+errors.join(' / '))
  }
  const shot=async(tag,n=12)=>{
   await frames(n)
   await clean()
   const b=await p.screenshot({path:join(dir,mode+'-'+tag+'.png'),timeout:60000*deadline})
   if(args.includes('--stills'))await p.screenshot({path:join(dir,mode+'-'+tag+'.jpg'),type:'jpeg',quality:94,timeout:60000*deadline})
   const metric=await frameSummary(p,b)
   assert.ok(metric[2]>3&&metric[3]>3&&metric[4]>32&&metric[5]<86,tag+' empty or clipped '+metric.join(','))
   result.frames[tag]=metric
   log(mode,tag,metric.join('/'))
   return hash(b)
  }
  const panel=kind=>p.locator('#panel.'+kind).waitFor({state:'visible'})
  const city=async()=>{
   await p.waitForFunction(()=>!document.querySelector('#fault').hidden||
    (document.body.dataset.stage==='city'&&!document.querySelector('#play').hidden&&document.querySelector('#loading').hidden&&document.querySelector('#panel').hidden),null,{timeout:210000*deadline})
   await clean()
   await frames(8)
  }
  const text=s=>p.locator(s).textContent()
  const clock=async()=>{
   const [tz,t,sg]=await p.evaluate(()=>[document.querySelector('#tz').textContent,document.querySelector('#clock').textContent,
    new Date(Date.now()+8*3600000).toISOString().slice(11,16)])
   assert.equal(tz,'SGT')
   const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5))
   const error=Math.abs(minutes(t)-minutes(sg))
   assert.ok(error<=1||error===1439,'Wrong Singapore time '+t+' vs '+sg)
   log(mode,'Singapore time',t,'reference',sg)
  }
  const photograph=async vertical=>{
   const name=vertical?'vertical':'photo'
   await key('p');await panel('camera')
   if(!vertical)await key('t')
   await frames(14)
   await cmd('lens|tab|2')
   await cmd('lens|size|'+(vertical?5:1))
   await cmd('lens|print|'+(mode==='web'?2:1))
   const crop=await p.locator('#photo-crop').boundingBox()
   assert.ok(Math.abs(crop.width/crop.height-(vertical?9/16:16/9))<.002,'Wrong viewfinder aspect')
   if(vertical)await shot('vertical-frame')
   if(mode==='web'&&args.includes('--stills')){
    await key('h');await frames(10)
    assert.ok(await p.locator('#panel.camera.clear').count())
    await p.screenshot({path:join(dir,'preview-'+name+'.png'),clip:crop})
    await key('h')
   }
   const [download]=await Promise.all([p.waitForEvent('download',{timeout:140000*deadline}),key('Enter')])
   assert.match(download.suggestedFilename(),/^SG2070-.*\.png$/)
   const filename=join(dir,mode+'-'+name+'.png')
   await download.saveAs(filename)
   const png=await readFile(filename)
   const out=await frameSummary(p,png)
   result[vertical?'portrait':'download']=out
   log(mode,name,out)
   const expected=mode==='web'?[3840,2160]:[2048,1152]
   assert.deepEqual(out.slice(0,2),vertical?expected.reverse():expected)
   assert.ok(out[3]>5&&out[4]>96)
   await p.locator('#loading').waitFor({state:'hidden'})
   await key('p');await city()
   assert.deepEqual(await p.evaluate(()=>[document.querySelector('#view').clientWidth,document.querySelector('#view').clientHeight]),[1366,768])
  }
  const url=base+(file?'?':'?release='+version+'&')+'look=street#street'
  const response=await p.goto(url,{waitUntil:'domcontentloaded'})
  if(!file)assert.equal(response.status(),200)
  // A file checkout first loads the root launcher, which navigates to
  // the prebuilt distribution. Wait for the destination DOM before
  // reading its fault panel. Never inspect a half-parsed replacement.
  if(mode==='folder')await p.waitForURL(u=>u.protocol==='file:'&&u.pathname.endsWith('/dist/index.html'),{waitUntil:'domcontentloaded',timeout:195000*deadline})
  await p.locator('#fault').waitFor({state:'attached'})
  await city()
  assert.equal(await text('#intro .legal span'),'v'+version)
  assert.match(await p.title(),/EQUATOR RUN/)
  assert.equal(await p.evaluate(()=>typeof window.er),'undefined')
  assert.equal(await text('#tz'),'定时')
  assert.equal(await text('#clock'),'14:17')
  assert.ok(await p.locator('#hud-car').isHidden())
  if(mode==='folder')assert.ok(new URL(p.url()).pathname.endsWith('/dist/index.html'))
  if(!file){
   assert.ok(!new URL(p.url()).searchParams.has('look'))
   assert.equal(new URL(p.url()).hash,'')
   for(const key of ['singapore.sgmap','relief.sgh','passages.sgp','vegetation.sgv','grades.sgg','sg/stratus.sgc','sg/portraits.mesh'])assert.ok(observed.has(key),'Missing web asset '+key)
  }else assert.equal(observed.size,0)
  assert.equal(await p.evaluate(()=>document.querySelector('#view').getContext('webgl2').isContextLost()),false)
  result.ready=elapsed()
  await shot('street',28)
  if(mode!=='folder')await photograph(true)
  await key('t');await panel('sky')
  assert.ok(await p.locator('[data-staged-light]').isVisible())
  await cmd('sync');await cmd('close');await city()
  await clock()
  await p.waitForFunction(()=>/雨量站|分区预报|离线模拟/.test(document.querySelector('#data-source')?.textContent),null,{timeout:27000*deadline})
  result.source=await text('#data-source')
  log(mode,'weather source',result.source,result.weather)
  if(file)assert.equal(result.source,'离线模拟')
  if(mode!=='folder'){
   await key('t');await panel('sky')
   await cmd('day|set');await cmd('wx|after');await cmd('close');await city()
   await shot('dusk')
   await key('c');await panel('actor')
   assert.equal(await p.locator('.cast-item').count(),4)
   for(let i=1;i<=4;i++){
    await key(String(i))
    await p.locator('[data-cmd="shop|actor|'+(i-1)+'"].marked').waitFor()
    if(i===2)await shot('actor')
    if(i===4){await key('Space');await shot('portrait',22);await key('Space')}
   }
   await key('Enter');await city()
   await key('g');await panel('garage')
   const n=await p.locator('.choice-car').count()
   assert.ok(n>=14)
   for(let i=0;i<n;i++){
    await cmd('shop|car|'+i)
    await p.locator('[data-cmd="shop|car|'+i+'"].marked').waitFor()
    await frames(3)
    if(i===1||i===2)await shot('vehicle-'+i)
   }
   await cmd('shop|car|0');await cmd('shop|tab|1');await cmd('shop|color|4');await cmd('shop|coat|2')
   await cmd('shop|tab|2');await cmd('shop|decal|6');await cmd('shop|accent|2')
   await shot('paint')
   await cmd('shop|accept');await city()
   await p.locator('#hud-car').waitFor({state:'visible'})
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>Number(document.querySelector('#km')?.textContent)>4,null,{timeout:23000*deadline})}finally{await p.keyboard.up('w')}
   await shot('road')
   await key('v');await key('v');await shot('cockpit')
   await key('m');await panel('map')
   const search=async(input,expected)=>{
    await p.locator('#mx-search').fill(input)
    await p.locator('.mx-row b').filter({hasText:expected}).first().click()
    await p.locator('#mx-editor.picked').waitFor()
   }
   await search('南洋理工大学','南洋理工大学')
   assert.match(await text('#mx-editor'),/南洋理工大学/)
   await shot('map')
   await cmd('geo|route');await city()
   await p.locator('#nav').waitFor({state:'visible'})
   assert.match(await text('#to'),/^[12]\d([.]\d+)? km$/)
   await key('m');await panel('map')
   await search('鱼尾狮公园','鱼尾狮公园')
   await cmd('geo|start');await city()
   await key('t');await panel('sky')
   await cmd('day|day');await cmd('wx|clear');await cmd('close');await city()
   await shot('merlion',30)
   await photograph(false)
   await key('t');await panel('sky')
   await cmd('sync');await cmd('close');await city()
   await clock()
   const stored=await p.evaluate(()=>{
    const db=JSON.parse(localStorage.getItem('equator.run.sg.4'))
    const g=JSON.parse(localStorage.getItem('equator.run.sg.4.visuals'))
    return [db.format,db.actor,db.last?.mode,g.clock,g.weather]
   })
   assert.deepEqual(stored,['SG-4',3,'foot','sg','live'])
   if(mode==='web'||mode==='live'){
    await p.goto(base,{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>document.querySelector('#status.ready')||!document.querySelector('#fault').hidden,null,{timeout:230000*deadline})
    await clean()
    assert.equal(await text('#intro .legal span'),'v'+version)
    await shot('title',20)
    await key('Enter');await city();await clock()
    await shot('resumed')
    assert.ok(await p.locator('#hud-car').isHidden())
   }
  }
  // Follow a shared address and use only the shipped controls and HUD.
  // The file build retains the fragment, while HTTP removes it on arrival.
  await p.evaluate(()=>{location.hash='inside-kopi'})
  const door=p.locator('#street-room')
  const shopName=door.locator('.suite-address b')
  const enterCafe=async()=>{
   await shopName.waitFor({state:'visible'})
   assert.equal((await shopName.textContent()).trim(),'KOPI LAB')
   await frames(12)
  }
  const exitCafe=async()=>{
   await key('Escape')
   await door.waitFor({state:'detached'})
   await city()
  }
  await enterCafe()
  await shot('cafe')
  await exitCafe()
  await key('e');await enterCafe();await exitCafe()
  await key('b')
  await p.waitForFunction(()=>!document.querySelector('#hud-car').hidden&&document.querySelector('#model').textContent==='Kite 900R')
  await shot('motorbike')
  await p.mouse.move(515,354)
  await key('f')
  await p.locator('#hud-car').waitFor({state:'hidden'})
  await p.waitForTimeout(380)
  const before=await text('#bearing')
  assert.ok(before)
  await p.mouse.move(893,354,{steps:9})
  await p.waitForFunction(b=>document.querySelector('#bearing').textContent!==b,before,{timeout:7200*deadline})
  await shot('look')
  const after=await text('#bearing')
  assert.notEqual(before,after)
  await key('q')
  const sight=p.locator('#reticle i').first()
  await sight.waitFor({state:'visible'})
  await p.mouse.down({button:'right'})
  try{
   await p.locator('#reticle.tight i').first().waitFor({state:'visible'})
   await shot('shoulder')
  }finally{await p.mouse.up({button:'right'})}
  await key('q')
  await sight.waitFor({state:'hidden'})
  assert.ok(!await p.evaluate(()=>window.er))
  result.street={cafe:'KOPI LAB',reentered:true,bike:'Kite 900R',bearing:[before,after],aim:true,holstered:true}
  log(mode,'Street controls',result.street)
  result.requests=Array.from(observed).sort()
  await clean()
  if(mode==='web'||mode==='live'){
   await ctx.close()
   result.touch=await phoneVisit(browser,base,mode)
  }
  log(mode,'OK',result.requests.length,'assets on web',result.weather)
 }catch(e){
  if(p&&!p.isClosed()){
   await p.screenshot({path:join(dir,mode+'-error.png'),timeout:20000}).catch(()=>{})
   console.error('Last screen',await p.evaluate(()=>[document.body.dataset.stage,document.querySelector('#panel')?.className,document.querySelector('#fault')?.innerText,document.querySelector('#phase')?.textContent]).catch(()=>'-'))
  }
  console.error(errors.slice(0,6))
  throw e
 }finally{
  await browser?.close()
  server?.close()
  await writeFile(join(dir,'report.json'),JSON.stringify(results,null,1))
 }
}
for(const mode of modes)await play(mode)
log('RELEASE OK',version,modes.join(' + '))
