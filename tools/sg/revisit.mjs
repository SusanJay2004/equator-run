// Repeat real input on the self-contained client. Inspect retained JS and
// WebGL objects between laps, away from timings. No engine debugging hooks.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {samples} from './doorSamples.mjs'

const label=process.argv[2]||'revisit'
assert.match(label,/^[a-zA-Z0-9_-]+$/)
const laps=Number(process.argv[3]||4)
assert.ok(Number.isInteger(laps)&&laps>=1)
const dest=resolve('output/sg2070',label)
await mkdir(dest,{recursive:true})
const client=resolve(process.env.ER_GAME_DIR||'dist','index.html')
const {version}=JSON.parse(await readFile('package.json','utf8'))
const channel=process.env.ER_BROWSER||'chrome'
const browser=await chromium.launch({channel,headless:true,args:['--enable-gpu','--ignore-gpu-blocklist',
 ...(process.env.ER_HIGH_GPU==='1'?['--force-high-performance-gpu']:[])]})
const errors=[],runs=[]
const tab=await browser.newPage({viewport:{width:1366,height:768},offline:true})
tab.setDefaultTimeout(45000)
tab.on('pageerror',error=>errors.push(error.message))
tab.on('crash',()=>errors.push('Renderer crashed'))
tab.on('console',m=>{
 if(/CONTEXT_LOST|GL_INVALID|shader error/i.test(m.text()))errors.push(m.text().slice(0,190))
})
const title=tab.locator('#street-room .suite-address b')
const frames=n=>tab.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},n)
const good=async()=>{
 assert.deepEqual(errors,[])
 assert.ok(await tab.locator('#fault').isHidden())
 assert.equal(await tab.evaluate(()=>typeof window.er),'undefined')
}
const visit=async(name,id,step)=>{
 await title.waitFor({state:'visible'})
 await frames(12)
 const got=(await title.innerText()).replace(/\s+/g,' ').trim()
 assert.equal(got,name,id+' '+step+': '+got)
 if(step==='return'){
  const view=tab.locator('#street-room [data-cmd="view"]')
  const before=await view.innerText()
  await tab.keyboard.press('v')
  await tab.waitForFunction(text=>document.querySelector('#street-room [data-cmd="view"]')?.innerText!==text,before)
  await frames(5)
  await tab.keyboard.press('v')
  await tab.waitForFunction(text=>document.querySelector('#street-room [data-cmd="view"]')?.innerText===text,before)
 }
 await good()
 await tab.keyboard.press('Escape')
 await title.waitFor({state:'detached'})
 await frames(14)
 assert.ok(await tab.locator('#hud-car').isHidden())
}
let count=0
try{
 // Track creations and explicit deletes. Weak registration distinguishes
 // collected objects from live handles without retaining any GL resources.
 await tab.addInitScript(()=>{
  const rows={}
  const gc=new FinalizationRegistry(k=>rows[k].collected++)
  const proto=WebGL2RenderingContext.prototype
  for(const k of ['Buffer','VertexArray','Texture','Framebuffer','Renderbuffer','Program']){
   const row=rows[k]={created:0,deleted:0,collected:0}
   const make=proto['create'+k],remove=proto['delete'+k]
   proto['create'+k]=function(...args){
    const value=make.apply(this,args)
    if(value){row.created++;gc.register(value,k,value)}
    return value
   }
   proto['delete'+k]=function(obj){
    if(obj&&gc.unregister(obj))row.deleted++
    return remove.call(this,obj)
   }
  }
  window.doorAudit=rows
 })
 const session=await tab.context().newCDPSession(tab)
 for(let lap=1;lap<=laps;lap++){
  for(const [i,[id,name]] of samples.entries()){
   const hash='#inside-'+id
   console.log('Lap',lap,id)
   if(!count){
    await tab.goto(pathToFileURL(client).href+'?look=street'+hash,{waitUntil:'domcontentloaded',timeout:200000})
    await tab.waitForSelector('#street-room .suite-address b',{timeout:200000})
    assert.equal(await tab.locator('.legal span').textContent(),'v'+version)
   }else await tab.evaluate(h=>{location.hash=h},hash)
   await visit(name,id,'link');count++
   await tab.keyboard.press('Digit'+(1+i%4))
   await frames(10)
   assert.equal(await tab.evaluate(()=>JSON.parse(localStorage.getItem('equator.run.sg.4'))?.actor),i%4,'character selection')
   await tab.keyboard.press('e')
   await visit(name,id,'return');count++
  }
  await frames(45)
  await session.send('HeapProfiler.collectGarbage')
  await frames(14)
  const usage=await session.send('Runtime.getHeapUsage')
  const dom=await session.send('Memory.getDOMCounters')
  const bytes=Object.fromEntries(['usedSize','backingStorageSize'].map(k=>[k,usage[k]]))
  const gl=await tab.evaluate(()=>window.doorAudit)
  const live=Object.fromEntries(Object.entries(gl).map(([k,v])=>[k,v.created-v.deleted-v.collected]))
  assert.ok(live.Buffer>0&&live.Texture>0&&live.Program>0)
  await good()
  const row={lap,visits:count,bytes,dom,live,gl}
  runs.push(row)
  console.log('End lap',JSON.stringify({...row,gl:undefined}))
  await tab.screenshot({path:join(dest,'lap-'+lap+'.png')})
  await writeFile(join(dest,'result.json'),JSON.stringify({version,channel,runs},null,2)+'\n')
 }
 assert.equal(count,laps*samples.length*2)
 console.log('OK',count,'visits,',count/2,'view round trips')
}catch(error){
 await tab.screenshot({path:join(dest,'error.png'),timeout:9000}).catch(()=>{})
 console.error('Completed visits',count,errors)
 throw error
}finally{
 await browser.close()
}
