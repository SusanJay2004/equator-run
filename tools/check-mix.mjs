import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Visitor controls only. Read the public beat lamps, track labels and
// buttons rather than stopping or accelerating the simulation.
const file=process.argv[2]||'index.html',remote=/^https?:/.test(file)
const url=(remote?file:pathToFileURL(file).href).split('#')[0]
const touch=process.argv[4]==='touch',dir='output/'+(process.argv[3]||'booth')+'/'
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


 const wait=ms=>p.waitForTimeout(ms)
 const see=async(sel,time=timeout)=>p.locator(sel+':visible').first().waitFor({timeout:time})
 const qq=id=>tap('qq-'+id)
 const mx=(a,k)=>touch?tap('mx-'+a):key(k)
 const enter=async(hash='#mix')=>{
  const t=Date.now()
  await p.goto(url+hash,{timeout})
  await action('quay').waitFor({timeout})
  const start=Date.now()
  if(!remote)assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
  if(touch)await tap('quay')
  else await key('Enter')
  await see('.qDialog')
  console.log({touch,titleMs:start-t,toDeskMs:Date.now()-start,hash:hash.slice(0,10)})
 }
 const sizes=async(sel,list)=>{
  const last=p.viewportSize()
  for(const [width,height] of list){
   await p.setViewportSize({width,height});await wait(188)
   const bad=await p.evaluate(sel=>{
    const root=document.querySelector(sel)
    const bad=[]
    if(root.scrollWidth>root.clientWidth+1)bad.push('overflow '+root.scrollWidth+'/'+root.clientWidth)
    for(const e of root.querySelectorAll('button:not(:disabled),#mxAsk,.mxPlatter b')){
     const r=e.getBoundingClientRect()
     if(r.height<1)continue
     if(r.left<0||r.right>innerWidth+1||e.scrollWidth>r.width+1||sel==='#mxBoard'&&(r.top<0||r.bottom>innerHeight+1))bad.push(e.id+' '+e.textContent.trim())
    }
    return bad
   },sel)
   assert.deepEqual(bad,[],JSON.stringify({width,height,bad}))
  }
  await p.setViewportSize(last)
 }
 const set=[[1440,810],[1100,620],[915,412],[736,360],[390,844],[350,568],[667,375]]
 const handle=async(i)=>{
  await until('#mxRound','点唱 '+(i+1)+' / 8',i===0?timeout:12400)
  const index=await p.locator('button.mxCover.ask').getAttribute('data-action')
  const n=Number(index.at(-1))
  assert.ok(n>=0&&n<=8,index)
  await mx('cue'+n,'Digit'+(n+1))
  await until('#mxAsk','推到',2200)
  const left=(await p.locator('#mxAsk').innerText()).includes('推到 A')
  await mx(left?'left':'right',left?'a':'d')
  if(i===0||i===2)await mx('cam','v')
  if(i===3||i===6)await shot('cue'+i)
  const id=1+i%3
  const rect=await action('mx-pad'+id).boundingBox()
  for(const beat of [9,11,13]){
   await p.waitForFunction(i=>document.getElementById('mxBeat'+i)?.classList.contains('now'),beat,{polling:'raf',timeout:6900})
   if(touch)await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
   else await key(['','Space','x','c'][id])
   await wait(133)
   if((await p.locator('#mxAsk').innerText()).includes('命中'))break
  }
  const feedback=await p.locator('#mxAsk').innerText()
  if(i===0||i===1)await shot('set'+i)
  console.log('Request',i+1,n+1,left?'A':'B',feedback)
 }
 // Intercept only the test page's write, never read or replace a user's clipboard.
 await p.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(s){window.sentTake=s;return Promise.resolve()}}})
 })
 await enter()
 await sizes('.qDialog',set)
 await shot('booth')
 await qq('requests')
 const go=Date.now()
 for(let i=0;i<8;i++)await handle(i)
 await until('.qDialog','全场安可')
 const lines=await p.locator('.qStats b').allTextContents()
 console.log('Score',lines,'duration',Date.now()-go)
 assert.equal(lines[1],'8 / 8')
 assert.ok(Number(lines[0])>=8950,JSON.stringify(lines))
 await shot('encore')
 await qq('share')
 const sent=await p.evaluate(()=>window.sentTake)
 assert.match(sent,/^https:\/\/susanjay2004\.github\.io\/equator-run\/#mix=Q1[\w-]+$/)
 const [file]=await Promise.all([p.waitForEvent('download',{timeout}),qq('wav')])
 assert.equal(file.suggestedFilename(),'Equator-Run-QUAY-64s.wav')
 const path=dir+file.suggestedFilename()
 await file.saveAs(path)
 assert.equal(await file.failure(),null)
 const buf=await readFile(path)
 assert.equal(buf.readUInt16LE(22),2)
 assert.equal(buf.readUInt32LE(24),44100)
 assert.equal(buf.length,44100*4*64+44)
 let peak=0,sq=0,diff=0
 for(let i=44;i<buf.length;i+=4){
  const l=buf.readInt16LE(i),r=buf.readInt16LE(i+2)
  peak=Math.max(peak,Math.abs(l),Math.abs(r))
  sq+=l*l+r*r;diff+=Math.abs(r-l)
 }
 assert.ok(peak>17000&&peak<32767&&diff>buf.length*13)
 console.log('WAV',buf.length,peak,Math.sqrt(sq/(buf.length-44)*2)/32768,'url size',sent.length)
 await qq('radio')
 await until('#radio','96.2')
 await wait(754)
 await shot('radio')
 await p.goto('about:blank')
 await enter(new URL(sent).hash)
 await until('.qDialog','朋友的混音')
 await qq('listen')
 await see('#mxBoard.mxListen')
 await wait(749)
 await mx('cam','v')
 await mx('clean','h')
 await wait(457);await shot('replay')
 await mx('clean','h')
 await mx('pause','Escape')
 await until('.qDialog','演出暂停')
 await qq('quit')
 await qq('studio')
 await see('#mxFader')
 for(const [i,k] of ['q','w','e','r'].entries()){
  await mx('stem'+i,k)
  await p.waitForFunction(()=>document.querySelectorAll('.mxStems .active').length===3,null,{timeout:2100})
  await mx('stem'+i,k)
  await p.waitForFunction(()=>document.querySelectorAll('.mxStems .active').length===4,null,{timeout:2100})
 }
 await mx('cue3','4')
 const control=await p.locator('#mxFader').boundingBox()
 const cx=control.x+control.width*.68,cy=control.y+control.height*.5
 if(touch)await p.touchscreen.tap(cx,cy)
 else await p.mouse.click(cx,cy)
 assert.ok(Number(await p.locator('#mxFader').inputValue())>=9)
 await sizes('#mxBoard',set)
 await p.locator('#mxEnd:enabled').waitFor({timeout:6200})
 await shot('studio')
 await mx('end','f')
 await until('.qDialog','我的现场',6620)
 await until('#cutHint','换带')
 await qq('retain')
 await until('#cutHint','已收进')
 await qq('walk');await qq('gate3')
 await see('#hud')
 await wait(1317);await shot('street')
 if(!touch){
  await key('e');await see('.qDialog')
  await qq('back');await key('m')
  await tap('filter-quay')
  await until('.pinCard','克拉码头')
  await shot('map')
  await qq('gate0');await see('#hud')
 }
 await p.goto('about:blank');await enter('#quay')
 await qq('take')
 await until('#cutHint','已收进')
 assert.ok(!(await p.locator('.qHeading small').innerText()).includes('01:04'))
 await shot('restored')
 assert.deepEqual(errors,[])
 console.log('Checked public controls, stereo file, friend playback, studio save, refresh, street access and layouts')
}finally{await browser.close()}
