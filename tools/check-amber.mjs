import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Navigate through the player UI. No simulation hooks or save edits.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'amber')+'/'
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

 const wait=ms=>p.waitForTimeout(ms)
 const see=async(sel,time=timeout)=>p.locator(sel+':visible').first().waitFor({timeout:time})
 const pin=async k=>{
  if(!touch)return key(k)
  // The cabinet pause button stays behind the dialog. Target its foreground control.
  if(k==='Escape'&&await p.locator('.piResume').isVisible())return p.locator('.piResume').tap()
  return tap('pin-'+k)
 }
 const am=(n,k)=>touch||!k?tap('am-'+n):key(k)
 const enter=async(hash)=>{
  const start=Date.now()
  await p.goto(url+'#'+hash,{timeout})
  await action('amber').waitFor({timeout})
  const title=Date.now()
  if(!remote)assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
  if(touch)await tap('amber')
  else await key('Enter')
  await see(hash==='flipper'?'#pinBoard':'#hud')
  console.log({hash,touch,titleMs:title-start,enterMs:Date.now()-title})
  await wait(519)
 }
 const dims=[[1440,810],[1100,620],[915,412],[736,360],[390,844],[350,568],[667,375]]
 const layout=async sel=>{
  const original=p.viewportSize()
  for(const [width,height] of dims){
   await p.setViewportSize({width,height});await wait(210)
   const wrong=await p.evaluate(sel=>{
    const root=document.querySelector(sel)
    const bad=[]
    if(root.scrollWidth>root.clientWidth+1)bad.push('overflow '+root.scrollWidth+'/'+root.clientWidth)
    for(const e of root.querySelectorAll('button:not(:disabled)')){
     const r=e.getBoundingClientRect()
     if(r.height<1)continue
     if(r.left<0||r.right>innerWidth+1||e.scrollWidth>r.width+1||sel==='#pinBoard'&&(r.top<0||r.bottom>innerHeight+1))bad.push(e.id+' '+e.textContent.trim())
    }
    return bad
   },sel)
   if(wrong.length)await shot('bad-'+width)
   assert.deepEqual(wrong,[],JSON.stringify({width,height,wrong}))
   if(width===390||width===736)await shot('view'+sel.slice(1)+width)
  }
  await p.setViewportSize(original);await wait(310)
 }
 const play=()=>see('#hud')
 const guide=async()=>{
   await press('KeyE');await see('.amList')
 }
 const shop=async label=>{
   await press('KeyE');await until('.amHead strong',label)
 }
 const leaveShop=async()=>{
  await am('guide','KeyM');await see('.amList')
 }
 const go=async i=>{
  await am('go'+i,'Digit'+(i+1)%10)
  await play();await wait(438)
 }
 await enter('amber')
 await shot('entrance')
 await guide()
 await layout('.amDialog')
 await shot('directory')
 await go(1);await shot('atrium');await guide()
 await go(2);await shop('青柠船面')
 await shot('food');await am('order','Enter')
 await play()
 await shop('青柠船面');await until('.amShop','1,594')
 await leaveShop();await go(4);await shop('分秒钟表')
 await am('sunset','Enter');await play()
 await shop('分秒钟表');await until('.amNow',/18:5/)
 await leaveShop();await go(8);await shot('bridge')
 await guide();await go(6);await shot('garden')
 await guide();await go(7);await shot('coach')
 await shop('长途车站');await leaveShop()
 await go(5);await shot('arcade')
 await shop('电幻游艺');await shot('shop')
 await am('game','Enter')
 await see('#pinBoard');await until('#pinBoard','蓄力发射')
 assert.equal(await p.locator('#hud:visible,#controls:visible').count(),0)
 await layout('#pinBoard');await shot('ready')
 await pin('KeyV');await wait(335);await shot('angled')
 await pin('KeyV')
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

 const pad=(k)=>press(k,'pinBoard')
 const startPull=await hold('Space','pinBoard')
 await until('.piDraw span','松开',6500)
 await wait(270);await shot('pull');await startPull()
 await see('.piNudge')
 await wait(323)
 await pad('KeyA');await pad('KeyD')
 const up=await hold('KeyA','pinBoard','KeyD')
 await wait(132);await shot('flippers');await up()
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await until('.piStop h2','暂停',7500);await shot('blur')
 const score=()=>p.locator('.piDigits').innerText()
 const frozen=await score()
 await wait(545);assert.equal(await score(),frozen)
 await pin('Escape')
 await p.locator('.piStop').waitFor({state:'hidden'})
 await pin('Escape');await see('.piResume');await pin('Escape')
 // Let the balls fall naturally, including one possible protected retry on each.
 let launches=1
 const stop='.piStop:not([hidden])'
 for(;launches<=6;launches++){
  await p.waitForFunction(()=>['.piDraw','.piReplay'].some(s=>document.querySelector(s)?.offsetWidth),null,{timeout:154000})
  if(await p.locator('.piReplay').isVisible())break
  console.log('Launch',launches+1,await p.locator('.piBalls').innerText(),await score())
  await pad('Space')
  await p.locator('.piDraw').waitFor({state:'hidden',timeout:6300})
 }
 await see(stop,5500)
 const result=await p.locator('.piStop').innerText()
 const best=await score()
 console.log({result,launches,best})
 assert.ok(result.includes('S$')&&parseInt(best)>0&&launches>=3&&launches<=6)
 await shot('payout')
 await pin('KeyR');await see('.piDraw')
 assert.equal(await score(),'0')
 await pin('Escape');await see('.piStop');await pin('KeyF');await play()
 await shop('电幻游艺');await until('.amBuy span',best)
 await shot('return')
 await p.goto('about:blank')
 await enter('flipper')
 await until('.piBest',best)
 await shot('persist')
 await pin('Escape');await see('.piStop');await pin('KeyF')
 await play();await shop('电幻游艺');await until('.amBuy span',best)
 await shot('after')
 assert.deepEqual(errors,[])
 console.log({touch,remote,errors,ok:true})
 await p.goto('about:blank')
}finally{await browser.close()}
