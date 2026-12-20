import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive from the public interface, without reading engine state or save data.
// Simulated multi-touch uses the same pointerdown paths as a real thumb.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]+'#chase=1'
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'chase')+'/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage({offline:!remote,viewport:touch?{width:915,height:412}:{width:1440,height:810},hasTouch:touch})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,356))})
 const shot=name=>p.screenshot({path:dir+name+'.png'})
 const cd=touch?await p.context().newCDPSession(p):null
 const action=a=>p.locator('[data-action="'+a+'"]:visible')
 const tap=async id=>touch?action(id).tap():action(id).click()
 const timeout=125000
 const hold=async(...keys)=>{
  if(!touch){for(const key of keys)await p.keyboard.down(key);return}
  const touchPoints=[]
  for(const [i,key] of keys.entries()){
   const b=await p.locator('#controls [data-key="'+key+'"]').boundingBox()
   assert.ok(b,'Touch control '+key+' is not rendered')
   touchPoints.push({x:b.x+b.width/2,y:b.y+b.height/2,id:i+1})
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
  }
 }
 const up=async(...keys)=>{
  if(!touch){for(const key of keys)await p.keyboard.up(key);return}
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 const press=async key=>{await hold(key);await up(key)}
 const label=(s,text,ms=timeout)=>p.locator(s).filter({hasText:text}).waitFor({timeout:ms})
 const hud=async()=>console.log(await p.locator('#hud').innerText())
 await p.goto(url,{timeout})
 await tap('chase')
 await label('#chapter','一串备用钥匙')
 await p.locator('#loading').waitFor({state:'hidden',timeout})
 await shot('start')
 async function runTo(text){
  await hold('ShiftLeft','KeyW')
  try{await label('#interact',text,90000)}
  finally{await up('KeyW','ShiftLeft')}
 }
 try{
  await runTo('拿备用钥匙')
  await shot('take')
  await press('KeyE');await label('#objective','兰影跑车',7000)
  await press('KeyE');await label('#objective','纸鸢摩托',7000)
  await shot('bike')
  await press('KeyE');await label('#objective','兰影跑车',7000)
  await runTo('驾驶兰影跑车')
  await shot('drive')
  await press('KeyF');await label('#rideName','ORCHID',12000)
  await hold('KeyW','ShiftLeft')
  try{
   const panel=p.locator('#modal:not([hidden])')
   const until=Date.now()+121000
   while(!await panel.count()&&Date.now()<until){
    // Let the player escape the current line of sight using the decoy.
    const [speed,message]=await p.evaluate(()=>['speed','pursuit'].map(id=>document.getElementById(id).innerText))
    if(Number(speed)>35&&/残影 (J|可用)/.test(message)&&/地面目击|空中锁定/.test(message)){
     if(touch){await up();await press('KeyJ');await hold('KeyW','ShiftLeft')}
     else await press('KeyJ')
    }
    await p.waitForTimeout(180)
   }
   await panel.waitFor({timeout:4000})
  }
  finally{await up('KeyW','ShiftLeft')}
  await shot('escape')
  const text=await p.locator('#modal').innerText()
  console.log('Go',text)
  assert.match(text,/跑车撤离/)
  await tap('pursue-2')
  await label('#chapter','雨带西移')
  await press('KeyJ')
  await label('#pursuit','生效',7000)
  await shot('rain')
  if(touch)await tap('jobs');else await p.keyboard.press('Tab')
  await tap('dispatch-11')
  await shot('board')
  await tap('pursue-3')
  await label('#chapter','替身计划')
  await hold('KeyW')
  try{await label('#pursuit','引开追兵',12000)}
  finally{await up('KeyW')}
  await shot('protect')
  await press('KeyR')
  await label('#objective','0.0 / 18',7400)
  await p.locator('#modal:not([hidden])').waitFor({timeout:54000})
  assert.match(await p.locator('#modal').innerText(),/被巡逻队截停/)
  await shot('caught')
  await tap('again')
  await label('#chapter','替身计划')
  await shot('retry')
  if(touch)await tap('jobs');else await p.keyboard.press('Tab')
  await tap('stopJob')
  await p.locator('#pursuit').waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  console.log({touch,remote,errors})
 }catch(e){
  await shot('fault')
  await hud()
  console.log(await p.locator('#modal').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
