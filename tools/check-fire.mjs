import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Exercise the same controls available to a visitor. For the free-aim
// pass locate the amber circles in the public 2D targeting display.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'swift')+'/'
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
 const shift=k=>press(k,'fireBoard')
 const fb=id=>tap('fb-'+id)
 const root=p.locator('#fireBoard:visible')
 const cd=touch?await p.context().newCDPSession(p):undefined
 const wait=ms=>p.waitForTimeout(ms)
 const see=async(sel,time=timeout)=>p.locator(sel+':visible').first().waitFor({timeout:time})
 const enter=async(reload=false)=>{
  const t=Date.now()
  if(reload)await p.reload({timeout})
  else await p.goto(url+'#ember',{timeout})
  await action('ember').waitFor({timeout})
  const tt=Date.now()
  if(!remote)assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
  if(touch)await tap('ember')
  else await key('Enter')
  await see('.frDialog');await wait(351)
  console.log({touch,reload,titleMs:tt-t,enterToStationMs:Date.now()-tt})
 }
 const pressAt=async(x,y)=>{
  if(touch){
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]})
   return ()=>cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await p.mouse.move(x,y);await p.mouse.down()
  return ()=>p.mouse.up()
 }
 const hold=async()=>{
  if(touch){
   const b=await controls('Space','fireBoard').boundingBox()
   assert.ok(b)
   return pressAt(b.x+b.width*.5,b.y+b.height*.5)
  }
  await p.keyboard.down('Space')
  return ()=>p.keyboard.up('Space')
 }
 const ring=()=>p.locator('#fsTarget').evaluate(canvas=>{
  const {width:w,height:h}=canvas
  const pix=canvas.getContext('2d').getImageData(0,0,w,h).data
  // Ignore the white crosshair and look for a fresh, unselected circle.
  let left=w,right=-1,top=h,bottom=-1
  const yellow=i=>pix[i]>214&&pix[i+1]>162&&pix[i+1]<241&&pix[i+2]<148&&pix[i+3]>101
  for(let i=0;i<pix.length;i+=4)if(yellow(i))right=Math.max(right,i/4%w)
  if(right<0)return null
  for(let x=right;x>=0;x--){
   let found=false
   for(let y=0;y<h;y++){
    if(!yellow((y*w+x)*4))continue
    left=Math.min(left,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    found=true
   }
   if(!found)break
  }
  return {x:(left+right+1)*canvas.clientWidth/w/2,y:(top+bottom+1)*canvas.clientHeight/h/2}
 })
 const deploy=async(i,storm=false)=>{
  if(touch){await fb(storm?'storm':'clear');await fb('call'+(i+(storm?5:0)));await fb('go')}
  else{await key(storm?'ArrowRight':'ArrowLeft');await key('Digit'+(i+1));await key('Enter')}
  await see('#fsRoll')
  assert.equal(await p.locator('#controls').isVisible(),false)
  assert.equal(await p.locator('#hud').isVisible(),false)
  await shot('station-'+i)
  await shift('KeyJ')
  assert.equal(await p.locator('#fsSiren').evaluate(s=>s.classList.contains('on')),false)
  await shift('KeyJ')
  if(touch)await p.locator('#fsRoll').tap()
  else await key('KeyE')
  await p.locator('#fsRoll').waitFor({state:'hidden',timeout:16000})
  await wait(2769)
  await shift('KeyV');await wait(616);await shot('cab-'+i)
  await shift('KeyV');await wait(2309);await shift('KeyV');await wait(1472)
  await shot('drive-'+i)
  await until('#fsMode','已扑灭',190000)
  await wait(222);await shot('smoke-'+i)
 }
 const finish=async(i,spots,targets)=>{
  // Click the actual circle first. Alternate between keyboard and pointer
  // steering to catch lost presses on an overlay or a phase transition.
  for(let n=0;n<spots;n++){
   let up
   if(n===0){
    const xy=await ring()
    assert.ok(xy,'No amber ring on '+i)
    up=await pressAt(xy.x,xy.y)
   }else{
    await shift('KeyQ');await wait(147)
    up=await hold()
   }
   try{
    if(n===0){await wait(613);await shot('nozzle-'+i)}
    await until('#fsMode',n===spots-1?'已接回':(n+1)+' / '+spots,19900)
   }finally{await up()}
   await wait(218)
  }
  for(let j=0;j<targets;j++){
   await until('#fsMode','已接回')
   // Keep a history of the visible stages before screenshots can take
   // longer than a short descent. Capturing the final report alone is not
   // enough: boarding must precede the descent and street handoff.
   await p.locator('#fsMode').evaluate(mode=>{
    const state={list:[],watch:undefined}
    window.fireStages=state
    const read=()=>{
     const value=mode.textContent
     if(mode.getClientRects().length&&value&&state.list.at(-1)?.value!==value)state.list.push({value,time:Math.round(performance.now())})
    }
    state.watch=new MutationObserver(read)
    state.watch.observe(mode,{subtree:true,characterData:true,childList:true})
    read()
   })
   let up
   if(!j){
    const xy=await ring()
    assert.ok(xy,'No platform ring on '+i)
    up=await pressAt(xy.x,xy.y)
   }else{await shift('KeyQ');up=await hold()}
   try{
    await until('#fsTask','接近',6000);await shot('align-'+i+'-'+j)
    await until('#fsMode','登篮',29000)
    await wait(294);await shot('rescue-'+i+'-'+j)
   }finally{await up()}
   await p.waitForFunction(()=>window.fireStages.list.some(s=>s.value.includes('下降')),null,{timeout:6300})
   await wait(154);await shot('lower-'+i+'-'+j)
   await p.waitForFunction(()=>window.fireStages.list.some(s=>s.value.includes('交接')),null,{timeout:19600})
   const stages=await p.evaluate(()=>{window.fireStages.watch.disconnect();return window.fireStages.list})
   console.log('Rescue stages',stages)
   assert.match(stages.map(s=>s.value).join(' / '),/登篮.*下降.*交接/)
  }
  await see('.fbReport',52900)
  const score=parseInt(await p.locator('.fbSuccess strong').innerText())
  const summary=await p.locator('.fbReport').innerText()
  await shot('score-'+i)
  console.log({i,score,summary})
  assert.ok(score>=74)
  assert.ok(summary.includes(targets+' / '+targets))
  return score
 }
 try{
  await enter()
  const desk=async()=>{
   const layout=await p.locator('.frDialog').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
   assert.ok(layout[0]<=1&&layout[1]<=4,'clipped desk '+layout)
  }
  await desk();await shot('dispatch')
  for(const [width,height] of [[640,360],[844,390],[390,844],[1280,720]]){
   await p.setViewportSize({width,height});await wait(214);await desk();await shot('board-'+width)
  }
  await p.setViewportSize(touch?{width:915,height:412}:{width:1440,height:810})
  await wait(390)
  await deploy(0)
  const one=await finish(0,3,1)
  await fb('next')
  assert.match(await p.locator('.fbRows .active').innerText(),/最后一笼/)
  await deploy(1,true)
  const two=await finish(1,5,1)
  const won=Math.floor(one>=93)+Math.floor(two>=93)+4
  if(won>=6){await fb('paint1');await see('.fbPaint [data-action=fb-paint1].on')}
  await fb('back')
  await until('#interact','消防')
  await wait(910);await shot('apron')
  await press('KeyE');await see('.frDialog')
  await fb('back')
  console.log('Station, drive, water, rescue, award and station interaction OK')
  await enter(true)
  await until('.fbTotal',won+' / 30',8500)
  if(won>=6)await see('.fbPaint [data-action=fb-paint1].on')
  await fb('go');await see('#fsRoll')
  await wait(874);await shot('reloaded')
  await shift('Escape')
  await see('[data-action="fb-desk"]')
  await tap('fb-desk');await fb('back')
  await see('#fsRoll')
  if(touch){await shift('Escape');await tap('stopJob')}
  else await key('KeyF')
  await until('#interact','消防')
  if(touch)await tap('atlas')
  else await key('KeyM')
  await tap('filter-ember')
  await until('#mapInfo','雨燕 42')
  await shot('map');await fb('station');await until('#interact','消防')
  assert.deepEqual(errors,[])
  console.log({touch,remote,won,errors})
 }catch(e){
  await shot('fault')
  console.log(await p.locator('#fireBoard').innerText(),await p.locator('#modal').innerText(),await p.locator('#fault').innerText(),errors)
  throw e
 }
}finally{await browser.close()}
