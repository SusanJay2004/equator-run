import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Visitor controls only. Read the public shutter meter, exposure numbers and
// buttons rather than stopping or accelerating the simulation.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'quay-ferry')+'/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage({offline:!remote,viewport:touch?{width:915,height:412}:{width:1440,height:810},hasTouch:touch})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,356))})
 const shot=name=>p.screenshot({path:dir+name+'.png'})
 const action=a=>p.locator('[data-action="'+a+'"]:visible').first()
 const tap=async id=>touch?action(id).tap():action(id).click()
 const timeout=125000
 const key=k=>p.keyboard.press(k)
 const until=(where,msg,time=35000)=>p.locator(where+':visible').filter({hasText:msg}).first().waitFor({timeout:time})


 const wait=ms=>p.waitForTimeout(ms)
 const see=async(sel,time=timeout)=>p.locator(sel+':visible').first().waitFor({timeout:time})
 const qq=id=>id==='back'?key('Escape'):tap('qq-'+id)
 const rr=async (code,k)=>touch?p.locator('#rrBoard [data-key="'+code+'"]:visible').tap():key(k)
 const enter=async(hash='#boat')=>{
  const t=Date.now()
  await p.goto(url+hash,{timeout})
  await action('quay').waitFor({timeout})
  const start=Date.now()
  if(!remote)assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
  if(touch)await tap('quay')
  else await key('Enter')
  await see('.qDialog')
  console.log({touch,titleMs:start-t,toBoatMs:Date.now()-start,hash:hash.slice(0,10)})
 }
 const sizes=async(sel,list)=>{
  const last=p.viewportSize()
  for(const [width,height] of list){
   await p.setViewportSize({width,height});await wait(188)
   const bad=await p.evaluate(sel=>{
    const root=document.querySelector(sel)
    const bad=[]
    if(root.scrollWidth>root.clientWidth+1)bad.push('overflow '+root.scrollWidth+'/'+root.clientWidth)
    for(const e of root.querySelectorAll('button:not(:disabled),#rrName,#rrWhen,#rrLine,#rrMemo,.rrTitle,.rrStrip')){
     const r=e.getBoundingClientRect()
     if(r.height<1)continue
     if(e.tagName==='BUTTON'&&sel==='#rrBoard'&&!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('blocked '+e.textContent)
     if(r.left<0||r.right>innerWidth+1||e.scrollWidth>r.width+1||sel==='#rrBoard'&&(r.top<0||r.bottom>innerHeight+1))bad.push(e.id+' '+e.textContent.trim())
    }
    return bad
   },sel)
   assert.deepEqual(bad,[],JSON.stringify({width,height,bad}))
  }
  await p.setViewportSize(last)
 }
 const set=[[1440,810],[1100,620],[915,412],[736,360],[390,844],[350,568],[667,375],[320,480],[768,1024]]

 const publicPhoto=async (name,task,w,h)=>{
  const [download]=await Promise.all([p.waitForEvent('download',{timeout:17000}),task()])
  assert.ok(download.suggestedFilename().endsWith('.png'))
  const path=dir+name+'.png'
  await download.saveAs(path)
  const bytes=await readFile(path)
  assert.equal(bytes.toString('ascii',1,4),'PNG')
  assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h)
  assert.ok(bytes.length>w*h*.126,'picture lacks detail')
  console.log(name,bytes.length,w,h)
 }
 const morning=process.argv[5]==='day'||touch&&process.argv[5]!=='night'
 await enter()
 await sizes('.qDialog',set)
 if(morning)await qq('roll0')
 await shot('ticket')
 await qq('board')
 await see('#rrSnap')
 const exposure=async i=>{
  const b=await p.locator('#rrSnap').boundingBox()
  const t=Date.now()
  await p.waitForFunction(i=>{
   const m=document.getElementById('rrSnap')
   return m?.dataset.frame===String(i)&&Number(m.dataset.points)===100
  },i,{timeout:37000,polling:'raf'})
  if(touch)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  else await key('Space')
  await see('#rrFilm'+i+'.done',3200)
  const total=(await p.locator('#rrMemo').innerText())
  console.log('frame',i+1,total,Date.now()-t+' ms')
  assert.ok(total.includes((i+1)*100+' 分'),total)
 }
 for(let i=0;i<6;i++){
  await exposure(i)
  if(i===2||i===5){
   // A PNG readback on a busy GPU can cost more than the whole perfect
   // window. The photo input must never wait on a screenshot.
   await wait(546)
   await shot('frame'+i)
  }
  if(!i){
   await rr('Escape','Escape');await until('.qDialog','航程暂停')
   await shot('pause')
   await qq('back');await rr('KeyR','r')
   await exposure(0)
  }
 }
 await until('.qDialog','星海照相')
 await until('.qLab','600 / 600')
 await until('.qLab','940')
 await qq('cover5')
 assert.equal(await p.locator('.qPhotos img').count(),6)
 await publicPhoto('photo',()=>qq('original'),1440,960)
 await qq('grade3')
 await publicPhoto('silver',()=>qq('original'),1440,960)
 await qq('grade1')
 await publicPhoto('card',()=>qq('card'),2460,2076)
 await shot('proofs')
 await qq('archive');await until('.qLab','历史精选')
 await qq('archive')
 await qq('hang')
 await until('#qLabStatus','照片已挂')
 await sizes('.qDialog',set)
 await qq('gate5');await see('#hud')
 await wait(1499);await shot('window')
 if(!touch){
  await key('e');await until('.qDialog','星海照相')
 }else{
  await p.goto('about:blank')
  await enter('#prints')
  await until('.qLab',morning?'MORNING TIDE':'AFTERGLOW')
 }
 await qq('boat');await qq('free')
 await see('#rrSnap')
 await sizes('#rrBoard',set)
 await shot('free')
 await rr('KeyC','c')
 await see('#rrSlow.selected')
 await rr('KeyC','c')
 for(const angle of ['船头','船尾','空中','舱内']){
  await rr('KeyV','v');await until('#rrView',angle)
  await wait(301)
 }
 await shot('cabin')
 await rr('Equal','=')
 await rr('KeyH','h')
 await see('#rrBoard.rrClean')
 if(!touch)await publicPhoto('view',()=>key('Space'),1440,960)
 await rr('KeyH','h')
 await rr('Escape','Escape')
 await qq('ashore');await qq('board')
 await rr('KeyU','u')
 await see('#rrMode.selected')
 await sizes('#rrBoard',set)
 await rr('KeyR','r')
 await until('#rrHint','回到本段')
 await rr('Escape','Escape');await qq('ashore')
 await p.goto('about:blank')
 await enter('#prints')
 if(morning)await until('.qLab','MORNING TIDE')
 await until('.qLab','历史精选')
 assert.equal(await p.locator('.qPhotos img').count(),6)
 await until('.qDialog','更新橱窗')
 await shot('restore')
 assert.deepEqual(errors,[])
 console.log('River cruise',morning?'morning':'night','full marks, retry, prints, travel card, shop, camera controls, save & load, and',set.length,'viewport sizes.')
}finally{await browser.close()}
