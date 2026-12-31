import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rmSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {request} from '../Sim/wire'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {Desk} from '../Sim/desk'
import {JOINTS} from '../Sim/actor'
import {Settings} from '../Sim/settings'

test('menus cannot move, strike, warp or spend unconfirmed money; search receives characters instead of hotkeys',t=>{
 const work=process.env.EQUATOR_WORK!
 const dir=join(work,'..','Equator','Content','IsleData')
 const root=mkdtempSync(join(work,'desk-test-'))
 t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:2}))
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  const {i}=g
  i.sky.weather='after'
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  assert.ok(i.toggle().effect)
  const a=new Desk(g,false,root)
  // Simulate opening the viewfinder half-way through a blink.
  const blink=JOINTS*7
  let wink=false
  const tick=(keys:string[],held=0)=>{
   const c=request(JSON.stringify({keys,dt:.08,held,dx:.024}))
   const f=a.input(c)
   const r=g.step(f)
   if(wink)r.rig[blink]=.75
   a.style(r)
   return a.panel()?.key
  }
  const before=i.clock
  assert.equal(tick([],2049),'title')
  assert.equal(tick(['Down']),'title')
  assert.equal(i.clock,before)
  assert.equal(tick(['Row0']),undefined)
  assert.equal(tick(['Tab']),'pause')
  assert.equal(tick(['M']),'map')
  tick(['F','Text,n','Text,u','Text,s'])
  assert.equal(a.map?.dest?.id,'nus')
  tick(['Paste,train=9'])
  assert.equal(a.map?.dest?.id,'train=9')
  tick(['Paste,drink=4'])
  assert.equal(a.map?.dest?.id,'drink=4')
  tick(['Paste,nus'])
  assert.equal(a.map?.dest?.id,'nus')
  assert.equal(tick(['Enter']),'map')
  assert.equal(tick(['E']),undefined)
  assert.equal(g.nav.goal?.id,'nus')
  assert.equal(tick(['T']),'weather')
  tick(['Row2'])
  assert.equal(i.sky.mode,'hold')
  assert.ok(i.sky.hour>6&&i.sky.hour<8)
  tick(['Escape'])
  assert.equal(tick(['Escape']),'pause')
  assert.equal(tick(['Escape']),undefined)
  tick(['C'])
  tick(['Down'])
  assert.equal(i.active,0)
  assert.equal(tick(['Escape']),undefined)
  assert.equal(i.active,0)
  tick(['C','Down','Enter'])
  assert.equal(i.active,1)
  tick([])
  const base=Array.from(g.lens)
  assert.equal(tick(['P']),'photo')
  const origin=Array.from(g.lens)
  for(let j=0;j<123;j++)tick([],17)
  assert.ok(Math.hypot(g.lens[0]-origin[0],g.lens[1]-origin[1])>42)
  tick(['R'])
  assert.ok(Math.hypot(g.lens[0]-origin[0],g.lens[1]-origin[1])<1,'reset must return to the position at entry')
  assert.ok(base.every(Number.isFinite))
  const exposed=()=>a.photoOptions()
  assert.equal(exposed(),undefined)
  const roll=i.clock
  wink=true
  tick([])
  assert.equal(g.rig[blink],.75,'free camera preserves the paused expression')
  for(const preset of ['1','2','3']){
   tick([preset])
   assert.equal(g.rig[blink],0,'a deliberate portrait must not freeze on closed eyelids')
   tick([])
   assert.equal(g.rig[blink],0,'keep eyes open in subsequent portrait frames')
   const focused=exposed()
   assert.ok(focused&&focused.focusM>.4&&focused.focusM<5)
   assert.ok(focused.fStop>=1.4&&focused.fStop<=8)
   assert.equal(i.active,1)
   assert.ok(g.lens.every(Number.isFinite))
  }
  assert.equal(i.clock,roll)
  const beforeFocus=exposed()?.fStop
  tick(['F'])
  assert.notEqual(exposed()?.fStop,beforeFocus)
  const n=a.prefs.shot
  tick(['Space'])
  assert.equal(a.prefs.shot,n+1)
  tick(['R'])
  assert.equal(g.rig[blink],.75,'restore the candid pose')
  wink=false
  tick(['Escape'])
  assert.equal(exposed(),undefined)
  tick(['F3'])
  assert.equal(new Settings(root,false).v.counter,true)
  assert.equal(tick(['Tab','story']),'story')
  assert.equal(tick(['Enter']),undefined)
  assert.ok(g.career.playing)
  assert.ok(g.nav.goal)
  const after=g.i.clock
  tick(['Tab'])
  tick([],2049)
  assert.equal(i.clock,after)
  assert.equal(tick(['Escape']),undefined)
  tick([],1)
  assert.ok(i.clock>after)
 }finally{g.dispose()}
})

test('door sequence is pausable but a menu cannot replace its driver, car or landing',async t=>{
 const {takeoverCue}=await import('../Sim/takeoverCue')
 const work=process.env.EQUATOR_WORK!,dir=join(work,'..','Equator','Content','IsleData')
 const root=mkdtempSync(join(work,'paused-door-'))
 t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:2}))
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  const a=new Desk(g,false,root)
  const tick=(keys:string[],id:number)=>{
   const c=request(JSON.stringify({keys,id,argument:1172,dt:1/60,held:0}))
   const f=a.input(c)
   a.style(g.step(f))
   return a.panel()?.key
  }
  a.key('Row0')
  for(let id=1;id<=162;id++){
   const c={id,keys:[] as string[],argument:1172,held:0}
   takeoverCue(g,c)
   tick(c.keys,id)
  }
  const take=g.i.takeover
  assert.ok(take)
  const before=take.elapsed
  assert.equal(tick(['G','M','L','Y','C','E','F','B','R'],163),undefined)
  assert.equal(tick(['Tab'],164),'pause')
  assert.equal(tick(['G','M','L','C'],165),'pause')
  assert.equal(tick(['Escape'],166),undefined)
  assert.ok(take.elapsed-before<=.04)
  assert.equal(g.i.takeover,take)
  for(let j=167;j<=348&&g.i.takeover;j++)tick([],j)
  assert.equal(g.i.p.mode,'car')
  assert.equal(g.career.patrol.heat,1)
 }finally{g.dispose()}
})
