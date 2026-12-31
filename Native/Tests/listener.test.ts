import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {newRun} from '../../src/sg/book'
import {clips} from '../../src/sg/soundCues'
import {goldenShoe} from '../../src/sg/island'
import {Driver,Keys} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {nearby,walkIn} from '../Sim/itinerary'
import {type MixCue} from '../Sim/listener'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
test('stereo effects bank is complete, reachable by name and safe for looping',()=>{
 const bank=readFileSync(join(dir,'Foley.eqs')),expected=new Set([...Object.keys(clips),'alarm','rotor',...['m','f'].flatMap(sex=>Array.from({length:8},(_,j)=>'owner'+sex+j))])
 assert.equal(bank.toString('ascii',0,4),'EQS6')
 assert.equal(bank.readUInt32LE(4),48000)
 assert.equal(bank.readUInt32LE(8),expected.size)
 let n=12
 while(n<bank.length){
  const size=bank.readUInt32LE(n+16),loop=bank.readUInt32LE(n+20)
  const name=bank.toString('ascii',n,n+16).replace(/\0.*/,'')
  assert.match(name,/^[a-z0-9]{1,15}$/,'native cue identifiers')
  assert.ok(expected.delete(name),name)
  n+=24
  assert.ok(size>5000&&size<1e6&&n+size*4<=bank.length)
  if(loop)for(const ear of [0,2]){
   const first=bank.readInt16LE(n+ear),last=bank.readInt16LE(n+ear+size*4-4)
   assert.ok(Math.abs(first-last)/32768<.085,name+' seam')
  }
  n+=size*4
 }
 assert.equal(n,bank.length)
 assert.equal(expected.size,0)
})

test('substeps preserve one-shots, cabin filtering, quiet menus and indoor footsteps',()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),{i}=g
 const tick=(held=0,menu='',dt=1/40)=>{
  g.lock=!!menu
  g.step({dt,held,dx:0,dy:0,aspect:16/9})
  const out=g.sound.frame(menu)
  assert.ok(out.length<=32)
  for(const [name,id,gain,speed,pan,cutoff,delay] of out){
   assert.ok(name in clips||name==='alarm'||name==='rotor')
   assert.ok(id>=0&&gain>=0&&speed>0&&Math.abs(pan)<=1&&delay>=0&&cutoff>0)
  }
  return out
 }
 try{
  assert.ok(g.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
  i.sky.weather='rain'
  const steps:MixCue[]=[]
  for(let j=0;j<24;j++)steps.push(...tick(Keys.Forward|Keys.Run,'',.125))
  const foot=steps.filter(s=>s[0].startsWith('boot'))
  assert.ok(foot.length>=10&&foot.length<17)
  assert.ok(foot.some(s=>s[4]>0)&&foot.some(s=>s[4]<0))
  assert.ok(steps.some(s=>s[0]==='monsoon'&&s[1]>0))
  g.key('Q')
  assert.equal(tick().filter(s=>s[0]==='latch1').length,1)
  assert.ok(!tick().some(s=>s[0]==='latch1'))
  assert.ok(!tick(0,'pause').some(s=>s[1]===0))
  g.lock=false
  i.sky.weather='cloud'
  assert.ok(g.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))
  const outside=tick().find(s=>s[0]==='sport')
  assert.ok(outside)
  i.follow.set(i.p.yaw,2)
  const inside=tick().find(s=>s[1]===outside[1])
  assert.ok(inside&&inside[5]<outside[5])
  const cafe=nearby(g).find(s=>s.kind==='cafe')!
  assert.equal(walkIn(g,cafe),'')
  const seats=tick()
  assert.ok(seats.some(s=>s[0]==='ceramic'))
  assert.ok(!seats.some(s=>s[0]==='sport'))
  const boots=Array.from({length:34},()=>tick(Keys.Forward)).flat()
  assert.ok(boots.some(s=>s[0].startsWith('floor')))
 }finally{g.dispose()}
})
