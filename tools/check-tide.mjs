import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Operate a stock game through the same controls and indicators a student
// sees. No access to the simulation, no save data and no time manipulation.
const file=process.argv[2]||'index.html'
const remote=/^https?:/.test(file),base=remote?file:pathToFileURL(file).href
const routes=process.argv[3]?.split(',')||['11','22']
const name=process.argv[4]||'tide'
const touch=process.argv[5]==='touch'
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 for(const route of routes){
  assert.match(route,/^[12][12]$/)
  const dir='output/'+name+'/'+route+'/'
  await mkdir(dir,{recursive:true})
  const p=await browser.newPage({offline:!remote,viewport:{width:1360,height:765},hasTouch:touch})
  const errors=[],marks=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,230))})
  const session=touch?await p.context().newCDPSession(p):null
  const fingers=new Map()
  async function start(k){
   const code=k==='Shift'?'ShiftLeft':k==='1'||k==='2'?'Digit'+k:k==='f'?'KeyE':'Key'+k.toUpperCase()
   const point=await p.evaluate(code=>{
    const b=Array.from(document.querySelectorAll('#raid [data-key="'+code+'"]')).find(b=>b.offsetWidth)
    if(!b)return
    const r=b.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5
    if(!b.contains(document.elementFromPoint(x,y)))return
    return {x,y}
   },code)
   assert.ok(point,'Unable to reach '+code)
   fingers.set(k,point)
   await pushFingers()
  }
  async function pushFingers(){
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fingers.values()].map((a,i)=>({...a,id:i+3,radiusX:3,radiusY:3}))})
  }
  async function release(k){
   fingers.delete(k)
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   if(fingers.size)await pushFingers()
  }
  async function tap(k){
   if(k==='Enter'){await p.locator('[data-action=tide]').tap();return}
   if(k==='m'){await p.locator('#controls [data-action=atlas]').tap();return}
   if(k==='3'||k==='4'){await p.locator(k==='3'?'[data-action=tab-collection]':'[data-action=tab-options]').tap();return}
   await start(k);await wait(27);await release(k)
  }
  const key=k=>touch?tap(k):p.keyboard.press(k),hold=k=>touch?start(k):p.keyboard.down(k),up=k=>touch?release(k):p.keyboard.up(k)
  const wait=ms=>p.waitForTimeout(ms),shot=s=>p.screenshot({path:dir+s+'.png'})
  const visible=(s,t=30000)=>p.waitForSelector(s,{timeout:t})
  const now=Date.now()
  async function phase(f,timeout=30000){
   await visible('#raid.'+f,timeout)
   const t=Number(((Date.now()-now)/1000).toFixed(2))
   marks.push([f,t]);console.log(route,f,t)
  }
  async function lead(){
   await hold('Shift');await wait(613)
   if(!await p.locator('#rPilot.going').count()&&!await p.locator('#rAction').isVisible())await key('u')
   await visible('#rAction:not([hidden])',75000)
   await up('Shift');await wait(484)
  }
  async function protect(mode,until,deadline){
   const start=Date.now()
   let shields=0,first=true
   while(Date.now()-start<deadline){
    const next=await p.evaluate(()=>{
     const q=document.querySelector('#raid')
     return {phase:q.dataset.phase,warning:q.querySelector('#rWarning.fire:not([hidden])')?.innerText,text:q.querySelector('#rObjective')?.innerText||''}
    })
    if(next.phase===until)break
    assert.equal(next.phase,mode)
     if(next.warning){await key('k');shields++;await wait(157)}
    if(first&&(mode==='fight'?next.text.includes('6 / 9'):shields>1)){await shot(mode+'-late');first=false}
    await wait(52)
   }
   console.log(mode,'shields',shields)
   await phase(until,9500)
  }
  try{
   await p.goto(base.split('#')[0]+'#tide',{waitUntil:'domcontentloaded',timeout:110000})
   await visible('[data-action=tide].selected',43000)
   await key('Enter');await phase('prologue',100000)
   if(touch)await visible('#raid.withTouch')
   await wait(770);await shot('intro')
   await key('e');await phase('invite')
   for(const [width,height] of [[390,844],...touch?[]:[[853,393]],touch?[844,390]:[1360,765]]){
    await p.setViewportSize({width,height});await wait(232)
    assert.ok(await p.locator('.rOptions').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1))
    await shot('invite'+width)
   }
   await key(route[0]);await phase(route[0]==='1'?'floor':'service')
   await key('t');await visible('#rDeckMap');await shot('chart');await key('t')
   await lead();await shot('arrival');await key('e')
   if(route[0]==='1'){
    await phase('groove')
    await wait(952);await shot('groove')
    for(let i=0;i<12;i++){
     await p.waitForFunction(i=>{
      const n=document.getElementById('cue'+i),l=document.querySelector('#rTrack')
      if(!l||!n)return true
      if(n.classList.contains('miss'))return true
      return n.classList.contains('next')&&l.classList.contains('hit')
     },i,{timeout:4700})
     const cue=await p.locator('#cue'+i+' small').textContent()
     await key(cue.toLowerCase())
    }
    await wait(101)
    const pass=await p.locator('#rCount').innerText()
    console.log(pass);assert.match(pass,/回声已激活/)
    await shot('success')
   }else{
    await phase('wire')
    await key('x');await wait(418)
    assert.match(await p.innerText('#rDetails'),/已蹲下/)
    await hold('w');await visible('#rAction:not([hidden])',7100);await up('w')
    await key('e');await phase('tune');await wait(334);await shot('tuner')
    for(let i=0;i<3;i++){
     await p.waitForFunction(()=>document.querySelector('#rLock.hot'),null,{polling:'raf',timeout:15000})
     await key('e');await wait(263)
     assert.equal(await p.locator('#rDots i.lit').count(),i+1)
    }
   }
   await phase('array',10000)
   await lead();await shot('antenna')
   await key('e');await phase('fight')
   await hold('j');await wait(1446);await shot('fight')
   await protect('fight','bridge',71000);await up('j')
   await lead();await shot('console')
   await key('e');await phase('needle')
   await wait(1186);await shot('record');await key('e')
   await phase('choice');await shot('escape')
   await key(route[1]);await phase('exit');await lead()
   await shot('getaway')
   await key('f');await phase('chase')
   await key('u');await hold('w');await hold('Shift')
   await wait(2380);await shot('chase')
   await protect('chase','finale',101000);await up('w');await up('Shift')
   await wait(1486);await shot('last');await key('e')
   await visible('#modal:not([hidden]) .tideReceipt',13000)
   await shot('result')
   const summary=await p.innerText('#modal')
   console.log({route,summary,seconds:(Date.now()-now)/1000,remote,errors})
   assert.match(summary,/首次完成/)
   assert.match(summary,/复位 0 次/)
   assert.match(summary,/反弹 [1-9]/)
   assert.match(summary,/拦截 [1-9]/)
   assert.match(summary,/金牌/)
   if(route[0]==='2')assert.match(summary,/未触发警报/)
   assert.match(summary,/正在播放/)
   const waitDownload=p.waitForEvent('download',{timeout:50000})
   await p.locator('#modal [data-action=saveMaster]')[touch?'tap':'click']()
   const wav=await waitDownload
   assert.equal(wav.suggestedFilename(),'Equator-Run-00-01.wav')
   await wav.saveAs(dir+'record.wav')
   const song=await readFile(dir+'record.wav')
   assert.equal(song.toString('ascii',0,4),'RIFF')
   assert.equal(song.readUint32LE(24),44100)
   assert.equal(song.readUint16LE(22),2)
   assert.equal(song.length,17640044)
   assert.equal(song.readUInt32LE(song.length-4),0)
   assert.ok(song.subarray(255891,255991).some(n=>n>20))
   await p.locator('#modal [data-action=tuneIn]')[touch?'tap':'click']()
   await p.waitForFunction(()=>document.querySelector('#radio').textContent.includes('TIDE 100.1'))
   console.log('WAV and TIDE 100.1',song.length)
   await p.reload({waitUntil:'domcontentloaded',timeout:95000})
   await visible('[data-action=tide].selected',40000)
   await p.locator('[data-action=free]')[touch?'tap':'click']()
   await visible('#hud:not([hidden])',90000)
   await p.waitForFunction(()=>document.querySelector('#radio').textContent.includes('TIDE 100.1'))
   await key('m');await visible('[data-action=tab-collection]')
   await key('3');await visible('.masterPlate [data-action=saveMaster]')
   await shot('album')
   await key('4')
   assert.equal(await p.locator('select[data-setting=radio]').inputValue(),'4')
   console.log('Reload verified',route,errors)
   assert.deepEqual(errors,[])
  }catch(e){
   await shot('failure')
   console.error(errors,marks,await p.locator('body').innerText().then(t=>t.slice(0,372)))
   throw e
  }finally{await p.close()}
 }
}finally{await browser.close()}
