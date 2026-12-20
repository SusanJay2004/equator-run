import {chromium} from 'playwright-core'
import {mkdir,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// A clean profile has no picture-car loan. Shoot all 53 cues, then reload
// to check the prizes persist while the transient recordings disappear.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'katong')+'/'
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
 const until=(where,msg,time=35000)=>p.locator(where+':visible').filter({hasText:msg}).first().waitFor({timeout:time})

 const controls=(id,root='controls')=>p.locator('#'+root+' [data-key="'+id+'"]:visible').first()
 const press=(id,root)=>touch?controls(id,root).tap():key(id)
 const movie=id=>press(id,'filmBoard')
 const ee=cmd=>tap('ee-'+cmd)
 const start=async(hash,reload=false)=>{
  const t0=Date.now()
  if(reload)await p.reload({timeout})
  else await p.goto(url+'#'+hash,{timeout})
  await action('katong').waitFor({timeout})
  const title=Date.now()
  if(!remote)assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
  if(touch)await tap('katong')
  else await key('Enter')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await p.locator('#hud:visible').waitFor({timeout})
  console.log('Launch',{reload,titleMs:title-t0,enterToStreetMs:Date.now()-title})
  await p.waitForTimeout(391)
 }
 const cd=touch?await p.context().newCDPSession(p):undefined
 const hold=async(k,board,also)=>{
  if(!touch){
   await p.keyboard.down(k);if(also)await p.keyboard.down(also)
   return async()=>{await p.keyboard.up(k);if(also)await p.keyboard.up(also)}
  }
  const touchPoints=[]
  for(const id of also?[k,also]:[k]){
   const b=await controls(id,board).boundingBox()
   assert.ok(b)
   touchPoints.push({x:b.x+b.width*.5,y:b.y+b.height*.5,id:touchPoints.length})
  }
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
  return ()=>cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 const titles=['翡翠潮','红线','夜兰']
 const shoot=async id=>{
  if(touch)await ee('film'+id)
  else await key('Digit'+(id+1))
  await until('#rvFilm',titles[id],8000)
  await shot('roll-'+id);await movie('Space')
  const total=[14,15,24][id]
  for(let index=0;index<total;index++){
   const counter='镜头 '+String(index).padStart(2,'0')+' / '+total
   await p.waitForFunction(text=>document.getElementById('rvNumbers')?.textContent===text,counter,{timeout:11600})
   const b=await p.locator('#rvTarget').boundingBox()
   assert.ok(b)
   await (touch?p.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.5):p.mouse.click(b.x+b.width*.5,b.y+b.height*.5))
   const long=(await p.locator('#rvHold').innerText()).includes('按住')
   await p.waitForFunction(()=>document.querySelector('#filmBoard.rvAligned.rvStart')!==null,null,{timeout:11200})
   if(long){
    const release=await hold('Space','filmBoard')
    await p.waitForTimeout(1153);await release()
   }else{
    await p.waitForTimeout(id===2?183:265)
    if(touch){
     const mark=await controls('Space','filmBoard').boundingBox()
     assert.ok(mark)
     await p.touchscreen.tap(mark.x+mark.width*.5,mark.y+mark.height*.5)
    }else await movie('Space')
   }
   if(index===0||index===6||index===9){
    if(index!==6)await movie('KeyV')
    await shot('take-'+id+'-'+index)
   }
  }
  await until('.rvFinal',titles[id],17000)
  const line=await p.locator('.rvScore strong').innerText()
  const grade=parseInt(line)
  assert.ok(grade>=80,JSON.stringify({id,grade,line}))
  console.log('Finished '+titles[id],line.trim())
  await shot('premiere-'+id)
  if(id===0&&process.argv.includes('record')){
   const [download]=await Promise.all([p.waitForEvent('download',{timeout}),ee('record3')])
   const name=download.suggestedFilename()
   assert.match(name,/^Rivoli-JADE-TIDE-short\.(mp4|webm)$/)
   await download.saveAs(dir+name)
   assert.equal(await download.failure(),null)
   const bytes=(await stat(dir+name)).size
   assert.ok(bytes>1000000)
   const player=await browser.newPage({offline:true})
   try{
    await player.goto(pathToFileURL(dir+name).href)
    const meta=await player.evaluate(async()=>{
     const v=document.querySelector('video')
     if(!v)return
     v.pause()
     if(v.readyState<2)await new Promise((resolve,reject)=>{
      v.onloadeddata=resolve;v.onerror=reject;setTimeout(()=>reject(Error('No video frame')),9000)
     })
     return {width:v.videoWidth,height:v.videoHeight,duration:v.duration}
    })
    assert.ok(meta&&meta.width>=320&&meta.height>=240)
    if(Number.isFinite(meta.duration))assert.ok(meta.duration>17&&meta.duration<30)
    console.log('Saved and decoded',name,bytes,meta)
   }finally{await player.close();await p.bringToFront()}
   await until('.rvFinal',titles[id])
  }
  return grade
 }

 const filmDoor=async()=>{
  await until('#interact','丽华戏院')
  await press('KeyE');await until('.rvStudio','星辰 68')
 }
 const runStudio=async()=>{
  await start('rivoli');await shot('lobby')
  await filmDoor()
  assert.ok(await action('ee-hire68').isDisabled())
  await shot('program')
  const grade=[]
  for(let id=0;id<3;id++)grade.push(await shoot(id))
  await ee('film5')
  await until('#rvMeta','短片')
  await p.waitForTimeout(1850)
  await movie('Space')
  await until('#rvStars','已暂停')
  await movie('ArrowRight');await movie('KeyV');await movie('KeyH')
  await p.locator('#filmBoard.rvClean').waitFor({timeout:3400})
  await shot('view')
  await movie('KeyH');await movie('KeyF')
  await until('.rvFinal','夜兰')
  await ee('film')
  assert.equal(await p.locator('.rvStudio aside button').count(),3)
  await ee('hire68')
  await until('#rideName',/BINTANG|星辰/i)
  await shot('roadster')
  await press('KeyF')
  await until('#interact','驾驶车辆')
  await press('KeyF')
  await until('#rideName',/BINTANG|星辰/i)
  await start('rivoli',true)
  await filmDoor()
  assert.equal(await p.locator('.rvStudio aside button').count(),0)
  assert.ok(await action('ee-hire68').isEnabled())
  const marks=await p.locator('.rvStudio aside').allTextContents()
  assert.deepEqual(marks.map(s=>Number(s.match(/最高 (\d+) 分/)?.[1])),grade)
  await shot('reloaded')
  console.log('Restored three scores, car loan and empty screening room',marks)
 }

 const tour=async()=>{
  const guide=async()=>{
   if(await p.locator('.eeGuide:visible').count())return
   if(!await action('ee-guide').count()){
    if(touch)await tap('jobs');else await key('Tab')
    await p.locator('.eeAd button').first().waitFor()
   }
   await ee('guide')
   await until('.eeGuide','加东慢游')
  }
  const doorway=async(id,sign)=>{
   await guide()
   assert.equal(await p.locator('.eeLocations>div').count(),10)
   await ee('to'+id)
   await until('#interact',sign,9500)
   await p.waitForTimeout(281)
   await shot('street-'+id)
   await press('KeyE')
   await p.locator('.eeDialog:visible').waitFor({timeout:5600})
   await shot('ticket-'+id)
  }
  await doorway(0,'东岸手册')
  await doorway(1,'夜市')
  await ee('find2')
  await until('#objective','青柠甘蔗汁')
  const walk=await hold('KeyW','controls','KeyA')
  try{await until('#interact',/点单|帮厨/,12000)}finally{await walk()}
  await press('KeyE')
  await ee('eat');await until('.eeDialog','已点餐')
  await ee('begin')
  await p.waitForTimeout(1207)
  await ee('pause');await until('.eePause','暂时歇火')
  await shot('hawker')
  await ee('leave')
  await p.locator('#hud:visible').waitFor()
  await doorway(3,'花砖')
  await ee('art0');await ee('pos4');await ee('pos8');await ee('help')
  await shot('inlay');await ee('browse')
  await doorway(4,'边车')
  await ee('dye1');await ee('roll0')
  await until('#rideName',/PANDAN|边车/i)
  await p.waitForTimeout(2862);await press('KeyV');await shot('sidecar')
  await press('KeyF')
  await p.waitForTimeout(277)
  await doorway(5,'珍珠')
  await ee('puppet0')
  await p.locator('#pearlBoard:visible').waitFor()
  await press('KeyV','pearlBoard');await press('Space','pearlBoard')
  await p.waitForTimeout(3182)
  await shot('pearl')
  await press('KeyF','pearlBoard')
  await until('#interact','珍珠')
  await doorway(6,'车社');await ee('kit1');await ee('bike0')
  await until('#rideName','RPM')
  const release=await hold('KeyW')
  await p.waitForTimeout(6547)
  await release()
  await shot('pack');await press('KeyF')
  await p.waitForTimeout(277)
  await doorway(7,'羽毛球')
  await ee('serve0');await p.locator('#rallyBoard:visible').waitFor()
  await press('KeyV','rallyBoard');await press('KeyJ','rallyBoard')
  await p.waitForTimeout(730);await shot('rally')
  await press('KeyF','rallyBoard')
  await until('#interact','羽毛球')
  await doorway(8,'播棋')
  await ee('seeds0');await tap('ck-hint')
  await shot('congkak')
  await tap('ck-leave');await until('#interact','播棋')
  await doorway(9,'泳会')
  await ee('splash0')
  await p.locator('#poolBoard:visible').waitFor()
  await press('KeyV','poolBoard');await press('Space','poolBoard')
  await p.waitForTimeout(3764);await shot('swim')
  await press('KeyF','poolBoard')
  await until('#interact','泳会')
  await guide()
  await ee('to2');await filmDoor()
  console.log('Visited all ten stops. Food, tiles, rides, cinema and sports OK.')
 }

 try{
  if(process.argv[5]==='walk'){await start('rivoli');await filmDoor()}
  else await runStudio()
  await tour()
  assert.deepEqual(errors,[])
  console.log({touch,remote,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#filmBoard').innerText(),await p.locator('#hud').innerText(),await p.locator('#modal').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
