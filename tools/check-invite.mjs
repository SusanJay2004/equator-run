import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

// Two separate storage partitions, no network access. The robot sends only
// driver inputs, while every physics tick, gate and reward uses the real game.
await mkdir('output',{recursive:true})
process.argv.push('--test')
await import('./build.mjs')
const base=pathToFileURL('output/test.html').href
const pilot=await build({entryPoints:['src/pilot.ts'],bundle:true,format:'iife',globalName:'Pilot',write:false})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
const errors=[]
async function open(url){
 const ctx=await browser.newContext({offline:true,viewport:{width:1344,height:756}})
 const page=await ctx.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120))})
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,240))})
 await page.goto(url)
 return page
}
async function click(p,id){
 const start=Date.now()
 await p.locator('[data-action="'+id+'"]:visible').first().click({timeout:15000})
 if(Date.now()-start>2000)console.warn('Slow action',id,Date.now()-start,'ms')
}
const choose=async(p,name)=>{
 await click(p,'reel-last')
 await p.waitForFunction(()=>lab.app.state==='cinema')
 await click(p,'film-share')
 await p.fill('#filmName',name)
 const href=await p.inputValue('#filmLink')
 await click(p,'film-copy')
 await p.waitForFunction(()=>document.getElementById('filmNote').textContent.includes('复制'))
 assert.ok(href.startsWith('https://susanjay2004.github.io/equator-run/#run='))
 assert.ok(href.length<2000)
 return href
}
async function drive(page,cruise){
 await page.addScriptTag({content:pilot.outputFiles[0].text})
 const result=await page.evaluate(speed=>{
  const {app,g}=lab,j=g.job
  let k
  for(let n=0;g.job&&n<150*90;n++){
   if(n%4===0)k=Pilot.pilotControls(g.p,Pilot.racePath(g.w,g.p,j.points,j.index),speed,-4.95)
   g.update(k,1/90)
  }
  app.process()
  return {title:g.result.name,model:g.p.model,garage:g.profile.model,loan:j.lap.model,paid:g.result.pay,
   win:g.result.win,seconds:g.lastRun?.seconds,gates:j.index,all:j.points.length,delta:j.lap.delta,
   target:g.rematch?.name,state:app.state,profile:g.profile.callsign}
 },cruise)
 assert.equal(result.state,'modal')
 assert.ok(result.seconds>45)
 assert.equal(result.gates,result.all)
 assert.equal(result.garage,result.model)
 assert.ok(result.paid>0)
 return result
}
try{
 const first=await open(base)
 await click(first,'free')
 await first.waitForFunction(()=>lab.frames()>3,null,{timeout:60000})
 await first.keyboard.press('Tab')
 await click(first,'race-0')
 const sent=await drive(first,30)
 assert.ok(sent.win)
 await first.screenshot({path:'output/invite-first.png'})
 const url=await choose(first,'南岸 09 < >')
 await first.context().close()
 const second=await open(base+new URL(url).hash)
 assert.equal(await second.evaluate(()=>localStorage.getItem('equator.run.1')),null)
 await second.keyboard.press('Enter')
 await second.waitForFunction(()=>lab.app.state==='cinema'&&lab.app.theatre.time>.35,null,{timeout:60000})
 assert.equal(await second.evaluate(()=>localStorage.getItem('equator.run.1')),null)
 assert.equal(await second.evaluate(()=>lab.app.theatre.lap.seconds),sent.seconds)
 await second.keyboard.press('Space')
 await second.keyboard.press('ArrowRight')
 await second.keyboard.press('v')
 await second.screenshot({path:'output/invite-second.png'})
 await second.keyboard.press('Enter')
 await second.waitForFunction(()=>lab.g.job?.lap?.target)
 const race=await drive(second,39)
 assert.equal(race.target,'南岸 09')
 assert.equal(race.loan,sent.model)
 assert.ok(Math.abs(race.seconds-sent.seconds-race.delta)<.001)
 await second.screenshot({path:'output/invite-reply.png'})
 const back=await choose(second,'West 73')
 assert.notEqual(url,back)
 await second.keyboard.press('Escape')
 await second.keyboard.press('Escape')
 await click(second,'again')
 await second.waitForFunction(()=>lab.g.job?.lap?.target?.name==='南岸 09')
 await second.keyboard.press('Tab')
 await click(second,'stopJob')
 assert.deepEqual(errors,[])
 console.log('PASS · two independent offline players, complete races, round-trip share, retry',sent,race,url.length,back.length)
}finally{await browser.close()}
