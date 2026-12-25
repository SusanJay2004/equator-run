import { chromium } from 'playwright-core'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const live=process.argv.includes('--live')
const url=live?'https://susanjay2004.github.io/equator-run/film/':pathToFileURL(resolve('film/index.html')).href
const stops=JSON.parse((await readFile('gallery/scenes.js','utf8')).split('const scenes=')[1])
const dir='output/sg2070/cinema-'+(live?'live':'local')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=844})
  const issues=[]
  p.on('pageerror',err=>issues.push(String(err)))
  p.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url()])})
  p.setDefaultTimeout(100000)
  await p.goto(url,{waitUntil:'load'})
  await p.waitForFunction(()=>document.querySelectorAll('#list button').length===13)
  await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
  const bounds=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('video').clientWidth])
  assert.ok(bounds[0]<=width&&bounds[1]>=Math.min(300,width))
  await p.screenshot({path:dir+'/'+width+'-poster.png',fullPage:true})
  const chapters=p.locator('#list button')
  const act=async loc=>width<=844?loc.tap():loc.click()
  if(width===1440||width===390){
   await act(p.locator('#watch'))
   await p.waitForFunction(()=>document.querySelector('video').currentTime>.12)
   const media=await p.evaluate(()=>{const v=document.querySelector('video');v.pause();return [v.videoWidth,v.videoHeight,v.duration]})
   assert.deepEqual(media.slice(0,2),[1280,720])
   assert.ok(Math.abs(media[2]-820/24)<.005)
   const ids=[]
   for(const i of (width===1440?Array.from({length:13},(_,i)=>i):[2,5,9,11])){
    await act(chapters.nth(i))
    await p.waitForFunction(i=>{
     const v=document.querySelector('video')
     return !v.seeking&&v.readyState>=2&&!v.paused&&document.getElementById('list').children[i].getAttribute('aria-current')==='true'
    },i)
    const state=await p.evaluate(()=>{const v=document.querySelector('video');v.pause();return [v.currentTime,document.getElementById('visit').href,v.getBoundingClientRect().top]})
    const t=new URL(state[1]),id=t.hash.slice(1)
    const stop=stops.find(s=>s.id===id)
    assert.ok(stop&&stop.shots.some(a=>a.light===t.searchParams.get('look')))
    const frame=[0,78,126,176,231,291,374,432,486,551,609,660,725][i]
    assert.ok(state[0]>=frame/24-.02&&state[0]<frame/24+1.7)
    if(state[2]<-2)throw Error('Frame outside the viewport')
    ids.push(id)
    if(i===5)await p.screenshot({path:dir+'/'+width+'-street.png'})
   }
   console.log(width,'chapters',ids.join(','))
  }
  console.log(width,height,'ok')
  assert.deepEqual(issues,[])
  await p.close()
 }
 console.log('FILM PLAYER OK',live?'live':'local')
}finally{await browser.close()}
