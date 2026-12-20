import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Drive the parking tower with a new profile, then restore it on a new page.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]+'#spiral'
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'spiral')+'/'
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


 const board=msg=>until('.spCard',msg)
 const pad=k=>p.locator('#controls [data-key="'+k+'"]:visible')
 const press=k=>touch?pad(k).tap():key(k)
 const start=async()=>{
  await p.goto(url,{timeout})
  await action('spiral').waitFor({timeout})
  if(touch)await tap('spiral')
  else await key('Enter')
  await p.locator('#loading').waitFor({state:'hidden',timeout})
  await p.locator('#hud:visible').waitFor({timeout})
  await until('#interact','环楼')
 }
 const touchInput=touch?await p.context().newCDPSession(p):undefined
 const hold=async k=>{
  if(!touch){
   await p.keyboard.down(k);return ()=>p.keyboard.up(k)
  }
  const b=await pad(k).boundingBox()
  assert.ok(b)
  const x=b.x+b.width/2,y=b.y+b.height/2
  await touchInput.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  return ()=>touchInput.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 try{
  await start()
  await shot('arrival')
  await press('KeyE');await board('楼层')
  await tap('club-lab');await board('双层收班');await shot('courses')
  await tap('club-assist');await board('独立驾驶')
  await tap('club-assist');await board('辅助转向')
  await tap('drive-2')
  await until('#objective','直行入库')
  const stop=await hold('KeyW')
  await until('#countdown','GO')
  await p.waitForTimeout(2160)
  await shot('practice')
  await p.waitForFunction(()=>document.querySelector('#pursuit strong')?.textContent.includes('刹停'),null,{timeout:21950})
  await stop()
  await board('晨班第一辆');await board('角差')
  await shot('parked')
  const result=await p.locator('.spCard p').innerText()
  console.log('First practice',result)
  await tap('club-welcome');await tap('club-times');await board('二十四道门')
  await tap('drive-0');await until('#objective','上行')
  const end=await hold('KeyW')
  await until('#countdown','GO')
  await until('#objective','6 / 24')
  await shot('bend')
  if(!touch){await press('KeyV');await press('KeyV')}
  await until('#objective','11 / 24')
  await shot(touch?'turn':'cockpit')
  if(!touch)await press('KeyV')
  await p.locator('.spCard').waitFor({timeout:71000})
  await end()
  await board('新纪录');await board('全程无碰撞');await shot('lap')
  const receipt=await p.locator('.spCard p').innerText(),record=receipt.match(/0:\d\d\.\d\d/)?.[0]
  assert.ok(record)
  console.log('Spiral',receipt)
  await tap('resume');await until('#zone','天台')
  await press('KeyE');await board('天台夜会')
  await tap('club-partytime');await until('#radio','NIGHT SHIFT')
  const cross=await hold('KeyW')
  await until('#interact','加入舞池')
  await cross();await p.waitForTimeout(263)
  await press('KeyE')
  await until('#interact','换舞步')
  await shot('dance')
  if(touch)await tap('jobs');else await key('Tab')
  await action('club-visit').first().waitFor()
  await shot('jobs')
  await tap('club-visit');await press('KeyE')
  await tap('club-show');await tap('showcar-1')
  await until('#interact','Kite')
  await press('KeyE');await board('纸鸢')
  await shot('bike')
  await tap('clubshop-9')
  await action('buy').waitFor({timeout:35000})
  await tap('buy');await until('#rideName','KITE')
  await until('#zone','私人车展')
  await shot('delivery')
  await press('KeyE');await tap('club-food');await tap('clubfood-2')
  await until('#interact','鱼丸');await press('KeyE')
  await board('粿条');await tap('clubmeal-2')
  await until('#notice','粿条')
  await shot('meal')
  await p.reload({timeout})
  await start()
  await press('KeyE');await tap('club-times')
  await board(record);await board('Kite')
  await shot('restored')
  await tap('drive-0')
  await until('#pursuit',record);await until('#countdown','GO')
  await p.waitForTimeout(1136);await shot('ghost')
  assert.deepEqual(errors,[])
  console.log({touch,remote,restored:true,record,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#hud').innerText(),await p.locator('#modal').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
