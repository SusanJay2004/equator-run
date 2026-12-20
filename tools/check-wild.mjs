import {chromium} from 'playwright-core'
import {mkdir,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Drive the standard title, shutter, viewfinder and album. No access to the
// state of the running simulation, injected saves or overridden clocks.
const file=process.argv[2]||'index.html'
const remote=/^https?:/.test(file),base=remote?file:pathToFileURL(file).href
const name=process.argv[3]||'wild'
const touch=process.argv[4]==='touch'
const dir='output/'+name+'/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage({offline:!remote,viewport:touch?{width:390,height:844}:{width:1440,height:810},hasTouch:touch})
 const errors=[],results=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,357))})
 const page=s=>p.screenshot({path:dir+s+'.png'})
 const tap=async s=>{const b=p.locator('[data-action="'+s+'"]');if(touch)await b.tap();else await b.click()}
 const key=(k,a)=>touch?tap('lens-'+a):p.keyboard.press(k)
 const wait=ms=>p.waitForTimeout(ms)
 const ready=async()=>{
  await p.locator('#wild:not([hidden]) .finder').waitFor({timeout:110000})
  assert.ok(await p.locator('#loading').isHidden(),'Input unavailable beneath a live-looking viewfinder')
 }
 const save=async(k,a,s,x,y)=>{
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:24000}),key(k,a)])
  await d.saveAs(dir+s+'.png')
  const b=await readFile(dir+s+'.png')
  assert.ok(b.length>47600&&b.readUInt32BE(16)===x&&b.readUInt32BE(20)===y,s+' has the wrong dimensions or is empty')
 }
 await p.goto(base.split('#')[0]+'#wild',{timeout:135000})
 await tap('wild')
 await ready()
 let filled=0
 const delays=[[720,1110],[820,373],[970,13],[1180,742],[813,821],[132,1246]]
 for(let i=0;i<6;i++){
  await key(String(i+1),'site'+i)
  await p.locator('#wild[data-site-id="'+i+'"]').waitFor()
  for(let step=0;step<2;step++){
   if(step)await key('c','skip')
   const mark=p.locator('#wild.ready[data-action-id="'+step+'"]')
   await mark.waitFor({timeout:67000})
   await wait(delays[i][step])
   // The hornbill folds its wings between beats. Wait for the next opening
   // if the focus indicator changed during a slow frame.
   await mark.waitFor()
   await key('Enter','pause')
   if(!await mark.count()){
    await key('Enter','pause')
    await mark.waitFor()
    await key('Enter','pause')
   }
   assert.ok(await mark.count(),'Missed a behaviour at '+i+' / '+step)
   if(i===0&&step===0)await page('viewfinder')
   await key('Space','click')
   await p.locator('#wild[data-count="'+(++filled)+'"]').waitFor({timeout:19000})
   const text=await p.locator('#contact').innerText()
   const score=Number(text.match(/(\d+) 分/)?.[1])
   results.push(score)
   assert.ok(score>=50&&score<=100,text)
   if(!i&&!step){
    await page('exposure')
    await wait(370);await key('Space','click')
    await p.waitForFunction(()=>document.querySelector('#contact')?.innerText.includes('高分底片'))
   }
   await save('p','save','frame-'+filled,1800,1200)
   if(filled===12)assert.match(text,/十二张齐了/)
  }
  console.log('Finished',i+1,'of 6',results.slice(-2))
 }
 await key('j','book')
 await page('album')
 const count=()=>p.locator('.frameItem img').count()
 assert.equal(await count(),12)
 await save('l','sheet','album-print',1980,2880)
 await tap('lens-slot11')
 await page('plate')
 await save('p','page','plate-print',1980,1880)
 await key('Escape','back')
 await key('Escape','back')
 if(touch)for(const [width,height] of [[320,568],[360,640],[412,915],[768,1024],[568,320],[844,390],[1024,768]]){
  await p.setViewportSize({width,height});await wait(378)
  const bad=await p.evaluate(()=>[...document.querySelectorAll('#wild button')].filter(b=>{
   const r=b.getBoundingClientRect()
   return r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b
  }).map(b=>b.dataset.action))
  assert.deepEqual(bad,[],width+'x'+height)
  await page(width+'-'+height)
 }
 await key('Escape','back')
 await p.locator('#hud:not([hidden])').waitFor()
 await page('walk')
 if(!touch){
  await p.keyboard.press('e')
  await ready()
  assert.equal(await p.locator('#wild').getAttribute('data-site-id'),'5')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await p.keyboard.press('3')
  await tap('fieldbook')
  await p.locator('#wild.reviewing .frameItem img').last().waitFor()
  await tap('lens-slot2')
  assert.match(await p.locator('.plateText').innerText(),/伸个懒腰/)
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  await p.locator('#menu:not([hidden]) button[data-action=fieldbook]').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('#hud:not([hidden])').waitFor()
  await page('returned')
  await p.keyboard.press('Tab')
  await tap('dispatch-10')
  await page('jobs')
  await tap('watch-1')
  await ready()
  await key('x','lock');await key('n','film');await key('g','grid');await key('f','iris');await key('v','view')
  await page('alternate')
 }
 await p.reload({timeout:135000})
 await tap('wild')
 await ready()
 await key('j','book')
 await p.locator('.frameItem img').last().waitFor()
 assert.equal(await count(),12)
 assert.equal(await p.locator('#fault').innerText(),'')
 assert.deepEqual(errors,[])
 console.log({touch,filled,results,persistence:true,errors})
}finally{await browser.close()}
