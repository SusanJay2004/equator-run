import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

await mkdir('output',{recursive:true})
process.argv.push('--test')
await import('./build.mjs')
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const context=await browser.newContext({viewport:{width:1280,height:720},offline:true})
 const page=await context.newPage()
 const errors=[],network=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{
  if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text())){
   if(errors.length<8)errors.push(m.text().slice(0,220))
  }
 })
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 const button=name=>page.locator('[data-action="'+name+'"]:visible').first().click({timeout:6000})
 const key=name=>page.keyboard.press(name)
 const shot=name=>page.screenshot({path:'output/check-'+name+'.png'})
 await page.goto(pathToFileURL('output/test.html').href)
 await button('free')
 await page.waitForFunction(()=>window.lab?.frames()>4,null,{timeout:70000})
 await key('Tab');await button('job-bay')
 await page.waitForFunction(()=>window.lab.g.bay?.playing)
 await key('t');await page.fill('#bayMessage','今晚滨海湾见');await key('Enter')
 await page.waitForFunction(()=>window.lab.g.bay.t>51)
 await key('Digit3');await page.waitForFunction(()=>window.lab.g.bay.cues.length===1)
 await key('Enter')
 assert.equal(await page.evaluate(()=>lab.g.bay.message),'今晚滨海湾见')
 await shot('bay')
 // Force both target reallocation and several draws with the shadow map
 // inactive before the sun comes out. Check each GPU pass, including clears.
 const exercise=async()=>{
  const {app,c,g}=window.lab
  app.state='capture'
  const d=c.display,r=d.renderer,gl=r.getContext(),set=r.setRenderTarget.bind(r)
  const faults=[]
  let passes=0
  r.setRenderTarget=(rt,...args)=>{
   set(rt,...args)
   const status=gl.checkFramebufferStatus(gl.FRAMEBUFFER)
   if(status!==gl.FRAMEBUFFER_COMPLETE)faults.push([passes,status,rt?.width,rt?.height])
   passes++
  }
  const draw=hour=>c.draw(g.p,g.traffic,g.parked,{...g.state,hour},.016,true,false,g)
  try{
   for(const [quality,scale,adaptive] of [[2,1],[1,.76,true],[0,.71,true],[2,.92,true],[1,.76],[0,.71],[2,.92],[1,1],[2,1]]){
    d.resize(quality,scale,undefined,!!adaptive)
    draw(21.33);draw(21.33);draw(12);draw(18.5)
    if(adaptive){
     if(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null)faults.push('A framebuffer remained bound')
     const pixels=new Uint8Array(64*64*4)
     gl.readPixels(Math.floor(gl.drawingBufferWidth*.5)-32,Math.floor(gl.drawingBufferHeight*.5)-32,64,64,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     if(new Set(pixels).size<9)faults.push('The scaled frame is blank')
    }
   }
  }finally{r.setRenderTarget=set}
  return {passes,faults,gl:gl.getError()}
 }
 let checks=0
 for(const [width,height] of [[1280,720],[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  const result=await page.evaluate(exercise)
  assert.deepEqual(result.faults,[])
  assert.equal(result.gl,0)
  assert.ok(result.passes>50)
  checks+=result.passes
 }
 await page.evaluate(()=>{lab.app.state='play';lab.app.snap=true})
 await key('Escape');await page.waitForFunction(()=>!lab.g.bay&&lab.g.p.mode==='foot')
 await page.setViewportSize({width:1280,height:720})
 await key('i');await page.waitForFunction(()=>lab.app.state==='outfit')
 const wallet=await page.evaluate(()=>lab.g.profile.money)
 await key('3');await key('Space');await key('v')
 await page.waitForFunction(()=>lab.g.fitting.pose===1&&lab.g.fitting.kit===2)
 assert.equal(await page.evaluate(()=>lab.g.profile.money),wallet)
 await key('Enter');await key('Enter')
 assert.equal(await page.evaluate(()=>lab.g.profile.money),wallet-460)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('equator.run.1')).kit),2)
 await shot('outfit')
 const poster=page.waitForEvent('download')
 await key('p')
 const file=await poster
 assert.match(file.suggestedFilename(),/^SELA-03-.*\.png$/)
 await file.saveAs('output/check-look.png')
 await key('Escape');await page.waitForFunction(()=>!lab.g.fitting&&lab.g.p.mode==='foot')
 await key('r');await page.waitForFunction(()=>lab.g.p.mode==='car')
 const originalCar=await page.evaluate(()=>[lab.g.profile.money,lab.g.p.model])
 await key('g');await button('model-3');await button('bayTab-1')
 for(const id of ['paint-10','coat-2','decal-3','accent-1','rim-3','neon'])await button(id)
 await page.waitForFunction(()=>lab.app.ui.finish===1838)
 await shot('shop')
 await key('v')
 const vehicleCard=page.waitForEvent('download')
 await key('p')
 const print=await vehicleCard
 assert.match(print.suggestedFilename(),/^Equator-Run-Orchid-V12-10-1838\.png$/)
 await print.saveAs('output/check-vehicle.png')
 await key('j');await page.waitForFunction(()=>lab.app.state==='strip')
 await button('strip-1');await key('v');await key('v')
 await page.waitForFunction(()=>lab.c.display.inCar)
 await key('Tab');await page.waitForFunction(()=>lab.app.strip.race.paused)
 await shot('strip-cab')
 await key('Tab');await key('v')
 const phase=p=>page.waitForFunction(phase=>document.querySelector('#strip').dataset.phase===phase,p,{timeout:22000})
 await key('Space');await phase('launch');await key('Space')
 const inputs=await page.evaluate(async()=>{
  const seen=new Set(),s=document.querySelector('#strip')
  const end=performance.now()+32000
  while(performance.now()<end&&s.dataset.phase!=='result'){
   const label=s.dataset.cue
   if(['升挡','升挡！','制动'].includes(label)){
    const id=label==='制动'?'brake':document.querySelector('#stripLabels b').innerText.split(' ')[0]
    if(!seen.has(id)){
     seen.add(id)
     document.querySelector('#stripTap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))
    }
   }
   await new Promise(requestAnimationFrame)
  }
  return seen.size
 })
 assert.ok(inputs>=4)
 await phase('result');await shot('strip')
 const photoFinish=page.waitForEvent('download')
 await button('strip-poster')
 await (await photoFinish).saveAs('output/check-finish.png')
 await button('strip-share')
 const dash=await page.inputValue('#dashURL')
 assert.match(dash,/#dash=1\.[\da-z.]+$/)
 assert.equal(await page.evaluate(()=>lab.g.p.model),originalCar[1])
 assert.ok((await page.evaluate(()=>lab.g.profile.money))>=originalCar[0])
 await key('Escape');await button('bayTab-0');await button('model-0');await key('t')
 for(const id of ['paint-4','coat-2','decal-3','accent-1','rim-3','neon'])await button(id)
 await button('buy')
 await page.waitForFunction(()=>lab.p.finish===1838&&lab.app.state==='play')
 await key('f');await page.waitForFunction(()=>lab.c.display.parkedDriver?.finish===1838)
 await key('f');await page.waitForFunction(()=>lab.p.mode==='car'&&lab.p.finish===1838)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('equator.run.1')).finishes[0]),1838)
 await shot('paint')
 const extra=await page.evaluate(exercise)
 assert.equal(extra.gl,0);assert.deepEqual(extra.faults,[])
 checks+=extra.passes
 await page.evaluate(()=>{lab.app.state='play';lab.app.snap=true})
 await key('v');await key('v')
 await page.waitForFunction(()=>lab.c.display.inCar)
 await shot('driver')
 await key('Tab');await button('platform-0')
 await page.waitForFunction(()=>lab.g.rail?.id===0)
 await key('x');await page.waitForFunction(()=>lab.g.rail?.aboard)
 await key('v');await key('v')
 await page.waitForFunction(()=>lab.g.rail?.view===2)
 await shot('rail')
 await key('r');await page.waitForFunction(()=>!lab.g.rail&&lab.p.mode==='foot')
 await key('Tab');await button('job-relay')
 await page.waitForFunction(()=>lab.g.relay&&document.querySelector('#relPrompt').innerText.includes('前进'))
 await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('#relPrompt').innerText.includes('截取'),null,{timeout:27000})
 await page.keyboard.up('w');await key('e')
 await page.waitForFunction(()=>lab.g.relay.index===1)
 await shot('relay')
 await key('r')
 await page.waitForFunction(()=>lab.g.relay.index===0&&lab.g.relay.retries===1)
 await key('Escape')
 await button('stopJob')
 await key('Tab')
 const car=await page.evaluate(()=>lab.g.profile.model)
 const original=await page.evaluate(()=>JSON.stringify(lab.g.profile))
 await button('reel-0')
 await page.waitForFunction(()=>lab.app.state==='cinema'&&lab.app.theatre.time>.3)
 await key('Space');await key('ArrowRight');await key('v')
 assert.ok(await page.evaluate(()=>lab.app.theatre.paused&&lab.app.theatre.time>10))
 await key('c')
 const code=await page.inputValue('#filmLink')
 assert.match(code,/#run=[\w-]{24,1856}$/)
 await key('Escape');await key('t')
 await page.fill('#filmImport','invalid')
 await button('film-load')
 assert.match(await page.innerText('#filmNote'),/无效/)
 await page.fill('#filmImport','studio2')
 await button('film-load')
 await page.waitForFunction(()=>lab.app.theatre.lap.track===2)
 await shot('replay')
 assert.equal(await page.evaluate(()=>JSON.stringify(lab.g.profile)),original)
 await button('film-keep')
 await button('film-race')
 await page.waitForFunction(()=>lab.g.job?.lap?.target?.track===2&&lab.g.p.model===3)
 await key('r')
 await page.waitForFunction(()=>lab.g.job?.elapsed>1.8&&!!lab.g.ghost)
 assert.equal(await page.evaluate(()=>lab.g.ghostModel),3)
 await key('Tab');await button('stopJob')
 assert.deepEqual(await page.evaluate(()=>[lab.g.p.model,lab.g.profile.inbox.length]),[car,1])
 await key('Escape')
 assert.equal(await page.locator('#fault').isVisible(),false)
 assert.deepEqual(network,[])
 assert.deepEqual(errors,[])
 console.log('PASS · offline game, dedication, on foot, wardrobe, posters, workshop, drag strip, parked trim, cockpit, elevated train, night express, replays, challenge links, loan cars · '+checks+' framebuffer checks · no network or rendering errors')
}finally{await browser.close()}
