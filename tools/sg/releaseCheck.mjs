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
  const url=base+(file?'?':'?release='+version+'&')+'look=street#street'
  const response=await p.goto(url,{waitUntil:'domcontentloaded'})
  if(!file)assert.equal(response.status(),200)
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
   await key('p');await panel('camera')
   await key('t');await frames(14)
   await cmd('lens|tab|2')
   await cmd('lens|size|1')
   await cmd('lens|print|'+(mode==='web'?2:1))
   const [download]=await Promise.all([p.waitForEvent('download',{timeout:140000*deadline}),key('Enter')])
   assert.match(download.suggestedFilename(),/^SG2070-.*\.png$/)
   const filename=join(dir,mode+'-photo.png')
   await download.saveAs(filename)
   const png=await readFile(filename)
   const out=await frameSummary(p,png)
   result.download=out
   log(mode,'photo',out)
   assert.deepEqual(out.slice(0,2),mode==='web'?[3840,2160]:[2048,1152])
   assert.ok(out[3]>5&&out[4]>96)
   await p.locator('#loading').waitFor({state:'hidden'})
   await key('p');await city()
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
  result.requests=Array.from(observed).sort()
  await clean()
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
