import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Actual taps and drags, plus keyboard-only navigation and a PNG download.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]+'#chess'
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'chess')+'/'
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
 const enter=async path=>{
  await p.goto(path,{timeout})
  await action('chess').waitFor({timeout})
  await tap('chess')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await p.locator('#tea:visible').waitFor({timeout})
 }
 const go=id=>tap('tea-'+id)
 const ready=async()=>{
  await p.locator('#tea.teaMode-play #teaInput[aria-busy="false"]:visible').waitFor({timeout:16000})
 }
 // Pick intersections using the physical pitch of the overhead board.
 const point=i=>{
  const {width,height}=p.viewportSize()
  const fit=width/height<=1.25?Math.max(1.154,.805*height/width):Math.max(1,1.333*height/width)
  const unit=.0875*height/(1.148*fit)
  return [width/2+(i%9-4)*unit,height/2+(Math.floor(i/9)-4.5)*unit]
 }
 const move=async(i,j)=>{
  const from=point(i),to=point(j)
  if(touch){
   await p.touchscreen.tap(...from)
   await p.touchscreen.tap(...to)
  }else{
   await p.mouse.move(...from);await p.mouse.down()
   await p.mouse.move(...to,{steps:6});await p.mouse.up()
  }
 }
 try{
  await enter(url)
  await until('.teaPaper','楼下见');await shot('club')
  await go('help');await until('.teaPaper','红方先走')
  await go('back');await go('puzzles');await shot('ten')
  await go('join5');await ready();await go('view')
  await p.waitForTimeout(1460)
  if(touch){
   await move(43,7)
  }else{
   await key('KeyH')
   await until('.teaAlert','车二进四')
   await shot('hint')
   for(let n=0;n<4;n++)await key('ArrowUp')
   await key('Enter')
  }
  await until('.teaFinish','解局成功')
  await until('.teaFinish','120')
  await shot('solved')
  await key('KeyT')
  await until('.teaPaper',touch?'★':'✓')
  await go('tables');await go('join4');await ready()
  await go('view');await p.waitForTimeout(1390)
  await move(64,67);await until('.teaTurn','黑方走')
  await ready();await move(7,24);await until('.teaTurn','红方走')
  await ready()
  await shot('two');await go('reset');await until('.teaPaper','重新摆棋')
  await go('back');await go('log');await until('.teaReview','2 / 2')
  await go('prev');await until('.teaReview','1 / 2')
  await shot('review')
  const png=p.waitForEvent('download',{timeout:14000})
  await go('print')
  const picture=await png
  assert.equal(picture.suggestedFilename(),'Equator-Run-Board-4-1.png')
  await picture.saveAs(dir+'score.png')
  const bytes=await readFile(dir+'score.png')
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
  assert.equal(bytes.readUInt32BE(16),1560)
  assert.equal(bytes.readUInt32BE(20),2140)
  assert.ok(bytes.length>140000)
  await go('branch');await until('.teaStation','推演')
  await go('tables');await go('join4');await until('.teaAlert','2 手')
  await ready()
  await go('undo');await until('.teaTurn','黑方走')
  await go('view');await p.waitForTimeout(760);await go('view')
  await p.waitForTimeout(825);await shot('street')
  await go('view');await go('exit')
  await until('#interact','阿荣')
  await shot('walk')
  if(touch)await p.locator('#controls [data-key="KeyE"]').tap()
  else await key('KeyE')
  await ready();await go('hint')
  await until('.teaAlert','提示')
  await shot('worker')
  await go('tables');await until('.teaPaper','双人续局')
  await go('exit')
  const score=url.split('#')[0]+'#xq=1102.4hv1sy68y0324ww0i6'
  await p.goto('about:blank')
  await enter(score)
  await until('.teaReview','2 / 6')
  await go('auto');await until('.teaReview','6 / 6')
  await shot('shared')
  await go('branch');await ready()
  await go('tables');await until('.teaPaper','双人续局')
  await go('join4');await until('.teaTurn','黑方走')
  await ready()
  await go('exit')
  assert.deepEqual(errors,[])
  console.log({touch,remote,problem:1,duet:'resume as black',worker:true,review:'2 to 6',image:bytes.length,errors})
 }catch(e){
  await shot('fault')
  console.log((await p.locator('#tea').innerText()).slice(-450),errors)
  throw e
 }
}finally{await browser.close()}
