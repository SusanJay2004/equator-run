import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Complete a race and open its invitation after a cold reload.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'wake')+'/'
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


 const board=msg=>until('.ssBook',msg)
 const pad=k=>p.locator('#controls [data-key="'+k+'"]:visible')
 const press=k=>touch?pad(k).tap():key(k)
 const start=async(hash)=>{
  await p.goto(url+'#'+hash,{timeout})
  await action('island').waitFor({timeout})
  if(touch)await tap('island')
  else await key('Enter')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await p.locator('#hud:visible').waitFor({timeout})
  await p.waitForTimeout(421)
 }
 const touchInput=touch?await p.context().newCDPSession(p):undefined
 const hold=async(...keys)=>{
  if(!touch){
   for(const k of keys)await p.keyboard.down(k)
   return async()=>{for(const k of keys)await p.keyboard.up(k)}
  }
  const touchPoints=[]
  for(const k of keys){
   const b=await pad(k).boundingBox()
   assert.ok(b,'Missing control '+k)
   touchPoints.push({x:b.x+b.width*.5,y:b.y+b.height*.5,id:touchPoints.length+1})
   await touchInput.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
  }
  return ()=>touchInput.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 const jobs=async()=>{
  if(touch)await tap('jobs');else await key('Tab')
  await action('waterclub').first().waitFor({timeout:7000})
  await tap('waterclub')
  await board('海峡巡回杯')
 }
 const sleep=ms=>p.waitForTimeout(ms)
 try{
  const tag=touch?'wake=1':'wake',title=touch?'帆影追逐':'月贝冲浪杯'
  await start(tag)
  await until('#chapter',title)
  await until('#interact','出发')
  await shot('start')
  await press('KeyE')
  await until('#chapter','手动')
  await shot('manual')
  await press('KeyE')
  await until('#chapter','领航')
  await press('KeyR')
  await until('#interact','出发')
  if(touch)for(const k of ['KeyJ','KeyX','ShiftLeft'])await pad(k).waitFor({timeout:8100})
  const gas=await hold('KeyW','ShiftLeft')
  await until('#countdown',/1|2|3|GO/)
  await until('#chapter','第 ')
  await sleep(1697)
  await shot('cut')
  await until('#objective',/2 \/ (26|38) 门/,63000)
  if(!touch){
   await press('KeyV');await sleep(832);await shot('visor')
   await press('KeyV');await sleep(621);await shot('follow')
   await press('KeyV')
  }
  await until('#objective','2 / 2 圈',166000)
  await shot('lap')
  console.log('Final lap',touch,title,await p.locator('#objective').textContent())
  await until('.waveScore','最佳单圈',201000)
  await gas()
  await shot('finish')
  const place=await p.locator('.waveRank span').first().textContent()
  const time=await p.locator('.waveRank .mySki small').innerText()
  assert.match(place,/林岚/)
  assert.match(time,/^[12]:[0-5][0-9]\.[0-9]{2}$/)
  await board('新纪录')
  const link=await p.locator('#waveURL').inputValue({timeout:5400})
  assert.match(link,/^https:\/\/susanjay2004\.github\.io\/equator-run\/#ride=[\w-]+$/)
  assert.ok(link.length<1990)
  await tap('sendtrace')
  await board(/已复制|已选中/)
  await tap('wakemore')
  await board('领航　'+time)
  await shot('board')
  await tap('helm-2')
  await until('#chapter','环岛长航')
  await until('#chapter','手动')
  await press('KeyF');await until('#interact','破浪俱乐部')
  await sleep(500);await shot('club')
  await press('KeyE');await board('海峡巡回杯')
  await tap('wake-3')
  await until('#chapter','空中花式')
  await press('KeyV');await sleep(583);await shot('helmet')
  await press('KeyV')
  const power=await hold('KeyW')
  await until('#pursuit','腾空中',44000)
  await power()
  await shot('stunt')
  await until('#objective',/1 连/,15600)
  await press('KeyF');await until('#interact','破浪俱乐部')
  await jobs()
  await tap('wake-4')
  await until('#chapter','自由玩水')
  const throttle=await hold('KeyW')
  await until('#speed',/[456789]\d/,27500)
  await throttle()
  const jump=await hold('KeyJ')
  await until('#pursuit','腾空中',8200)
  await jump()
  await shot('hop')
  await press('KeyR')
  await sleep(375);await shot('reset')
  await press('KeyF')
  await until('#interact','破浪俱乐部')
  console.log('Completed all modes, rank',place)
  await p.reload({timeout})
  await start('wake=2')
  await until('#chapter','环岛长航')
  await press('KeyF')
  await until('#interact','破浪俱乐部')
  await press('KeyE')
  await board('领航　'+time)
  await shot('restored')
  await tap('personal-'+(touch?1:0))
  await until('#chapter',title)
  await until('#objective',time)
  await press('KeyR')
  await until('#objective','对手')
  await p.goto('about:blank')
  await start(new URL(link).hash.slice(1))
  await until('#objective',time)
  await until('#chapter',title)
  await shot('accept')
  const solo=await hold('KeyW')
  await until('#pursuit',/领先|落后|齐平/,63000)
  await sleep(600);await shot('shadow')
  await solo()
  console.log('Following shared line',link.length,'chars,',await p.locator('#pursuit').innerText())
  assert.deepEqual(errors,[])
  console.log({touch,remote,restored:true,time,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#hud').innerText(),await p.locator('#modal').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
