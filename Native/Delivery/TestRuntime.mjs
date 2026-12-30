// Test the actual installed package: no Dev camera, source imports, persistent
// player data or internet connection. All communication uses the UE pipe format.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {join,resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const game=process.argv[2]
if(!game)throw Error('TestRuntime.mjs <directory containing Equator.exe> [--all|--routes] [--laps=1..32]')
const laps=Number((process.argv.slice(3).find(x=>x.startsWith('--laps='))||'--laps=1').slice(7))
if(!Number.isInteger(laps)||laps<1||laps>32)throw Error('Expected --laps=1..32')
const routes=process.argv.includes('--routes')
const all=routes||process.argv.includes('--all')
const trips=JSON.parse(readFileSync(new URL('../../docs/places.geojson',import.meta.url))).features
const work=mkdtempSync(join(process.env.EQUATOR_WORK||tmpdir(),'equator-qa-'))
const content=join(resolve(game),'Equator','Content','Runtime')
writeFileSync(join(work,'Display.json'),JSON.stringify({clock:'hold',hour:17.35,weather:'after'}))
let frames=0,maxBody=0,maxStreet=0,maxCars=0,maxCrowd=0,high=0
async function session(check){
 const child=spawn(join(content,'node.exe'),['--max-old-space-size=1872',join(content,'equator.cjs'),work],{cwd:content,windowsHide:true,stdio:['pipe','pipe','pipe']})
 const closed=once(child,'close')
 const errors=[]
 child.stderr.setEncoding('utf8')
 child.stderr.on('data',x=>errors.push(x))
 const stream=child.stdout[Symbol.asyncIterator]()
 let pending=Buffer.alloc(0)
 const fill=async n=>{
  while(pending.length<n){
   const q=await stream.next()
   if(q.done)throw Error('Early exit. '+errors.join(''))
   pending=pending.length?Buffer.concat([pending,q.value]):q.value
  }
 }
 let id=0,aspect=16/9
 async function send(keys=[],extra={}){
  const timeout=setTimeout(()=>child.kill(),45000)
  try{
   aspect=extra.aspect||aspect
   child.stdin.write(JSON.stringify({id:++id,dt:1/60,keys,quality:2,aspect,...extra})+'\n')
   await fill(12)
   assert.equal(pending.readUInt32LE(),0x36525145)
   const n=pending.readUInt32LE(4),head=pending.readUInt32LE(8)
   assert.ok(head>1&&head<=n&&n<=33554432&&n%4===0)
   await fill(n+12)
   const frame=JSON.parse(pending.toString('utf8',12,12+head))
   if(frame.error)throw Error(frame.error)
   assert.equal(frame.id,id)
   assert.equal(frame.metrics[2],0,'collision decode failure')
   for(const values of [frame.lens,frame.sky,frame.place,frame.gun,frame.metrics])assert.ok(values.every(Number.isFinite))
   const begin=12+((head+3)&~3)
   for(let p=begin;p<begin+195*4;p+=4)assert.ok(Number.isFinite(pending.readFloatLE(p)))
   frame.blink=pending.readFloatLE(begin+27*7*4)
   pending=pending.subarray(12+n)
   frames++
   maxBody=Math.max(maxBody,n);maxStreet=Math.max(maxStreet,frame.metrics[0])
   maxCars=Math.max(maxCars,frame.cars);maxCrowd=Math.max(maxCrowd,frame.people)
   return frame
  }finally{clearTimeout(timeout)}
 }
 try{
  const title=await send()
  assert.equal(title.screen.key,'title')
  const initial=await send(['Enter'])
  assert.equal(initial.screen,undefined)
  await check(send,initial)
  child.stdin.end('{"op":"stop"}\n')
  const [code]=await closed
  assert.equal(code,0,errors.join(''))
  assert.ok(!errors.some(t=>/failure|failed|exception|stopped|uncaught/i.test(t)),errors.join(''))
 }finally{
  if(child.exitCode===null){child.kill();await closed.catch(()=>{})}
 }
}
const log=(f,...rest)=>console.log(f,...rest)
async function tour(send,initial){
 assert.equal(initial.foot,true)
 for(const [key,rotary] of [['5',false],['6',true],['5',false]]){
  const pick=await send([key])
  assert.equal(pick.hud.armed,true,'draw '+key)
  assert.equal(pick.hud.rotary,rotary,'selected weapon '+key)
  assert.equal(pick.rotary,rotary,'weapon sent to renderer '+key)
 }
 assert.equal((await send(['Q'])).hud.armed,false,'holster')
 const f0=await send([],{dx:.31})
 assert.ok(Math.abs(f0.lens[3]-initial.lens[3])>.015,'mouse must rotate the walking view')
 const start=f0.hud
 let foot=f0
 for(let j=0;j<35;j++)foot=await send([],{held:17})
 assert.ok(Math.hypot(foot.hud.x-start.x,foot.hud.z-start.z)>1.45,'sprint')
 for(let j=0;j<21;j++)await send()
 for(const k of [2,3,4,1]){
  const f=await send([String(k)])
  assert.equal(f.actor,k-1)
  const shot=await send(['P'])
  assert.equal(shot.screen.key,'photo')
  for(const preset of ['1','2','3']){
   const composed=await send([preset])
   assert.equal(composed.actor,k-1)
   assert.equal(composed.blink,0)
   assert.ok(composed.focusM>.3&&composed.focusM<5)
   assert.ok(composed.fStop>=1.4)
  }
  const restore=await send(['R'])
  assert.deepEqual(restore.lens,shot.lens)
  await send(['Escape'])
 }
 const wheels=await send(['B'])
 assert.equal(wheels.model,9)
 assert.equal(wheels.helmet,true)
 for(let i=0;i<50;i++)await send([],{held:1})
 const m=await send()
 const travel=Math.hypot(m.hud.x-wheels.hud.x,m.hud.z-wheels.hud.z)
 assert.ok(travel>1)
 log('Initial walk, sprint, four portraits, motorbike travel',travel.toFixed(1))
 const gates=new Set(['robinson','sands','merlion','ntu','nus','uss','sentosa','train=9','post=2','chinatown','flight','jewel','street',
  'hill-police','tekong','tekong-base','petrel','petrel-bay','keppel-walk','brani-court'])
 let tested=0,tickets=0,rides=0
 for(const q of trips){
  if(!all&&!gates.has(q.id))continue
  const r=await send(['M'],{aspect:[1.33,16/9,21/9,32/9][tested%4]})
  assert.equal(r.screen?.key,'map',q.id+' '+r.hud.hint)
  assert.equal((await send(['F'])).screen.focus,true)
  const found=await send(['Paste,'+q.id])
  assert.equal(found.screen.query,q.id)
  assert.equal(found.screen.dest?.title,q.properties.name)
  assert.equal((await send(['Enter'])).screen.focus,false)
  const at=await send(['Enter'])
  if(at.screen?.key==='station'){
   tickets++
   await send(['Escape'])
  }else assert.equal(at.screen,undefined,q.id+' '+at.screen?.error)
  const end=await send()
  const [x,z]=q.geometry.coordinates
  const distance=Math.hypot(end.hud.x-(x-103.852)*111292,end.hud.z-(1.286-z)*110575)
  assert.ok(distance<6,q.id+' displaced by '+distance)
  high=Math.max(high,distance)
  if(['hill-police','tekong-base','keppel-walk','brani-court'].includes(q.id)){
   assert.equal(end.mode,'foot',q.id)
   assert.equal(end.swimmer,0,q.id+' dry arrival')
   assert.ok(!end.wake,q.id+' feet on the ground')
  }
  if(q.id==='tekong'){
   assert.equal(end.mode,'car','road arrival on Tekong')
   assert.ok(!end.wake&&end.hud.height>0,'road above sea level')
  }
  if(q.id==='flight')assert.equal(end.mode,'heli')
  if(q.id==='petrel'||q.id==='petrel-bay'){
   assert.equal(end.mode,'plane',q.id)
   assert.equal(end.hud.vehicle,'PETREL P-48')
   assert.equal(end.hud.gear,'P')
   if(q.id==='petrel')assert.equal(end.hud.speed,0,'parked on runway')
   else assert.ok(end.hud.speed>380&&end.hud.speed<390,'in-flight entry')
  }
  if(q.id==='robinson'){
   assert.equal(end.mode,'car')
   let side
   for(let j=0;j<9;j++)side=await send([],{held:0,dx:.048})
   const delta=side.lens[3]-end.lens[3]
   assert.ok(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))>.14,'free mouse orbit in car')
  }
  tested++
  if(routes&&at.screen?.key==='station'){
   const n=at.screen.rows.length
   assert.ok(n>0)
   for(let option=0;option<n;option++){
    const label=q.id+' '+(option+1)+' '+at.screen.rows[option].head
    // Always use a fresh map search. Tour exits can drop a passenger
    // in another neighbourhood, on a roof, on foot or back at the station.
    const menu=await send(['M','F','Paste,'+q.id,'Enter','Enter'])
    assert.equal(menu.screen?.key,'station',label+' reopen')
    const trip=await send(['Row'+option])
    assert.notEqual(trip.screen?.key,'station',label+' '+trip.screen?.error)
    let f=trip
    for(let k=0;k<8;k++)f=await send([],{dt:1/30,dx:.01,dy:-.002})
    if(f.venue && !f.screen)f=await send(['V'])
    for(let k=0;k<3 && (f.venue||f.screen||f.room);k++)f=await send(['Escape'])
    assert.ok(!f.screen&&!f.venue&&!f.room,label+' exit')
    rides++
   }
   log(q.id,n,rides)
  }
 }
 log('Map',tested,'trips,',tickets,'ticket desks, max offset',high.toFixed(2))
 await send(['Tab'])
 let shops=await send(['shops'])
 assert.equal(shops.screen?.key,'shops')
 const types=shops.screen.rows.map(a=>a.head)
 assert.equal(new Set(types).size,10)
 const visited=new Set()
 for(let j=0;j<types.length;j++){
  if(j){await send(['Tab']);shops=await send(['shops'])}
  const i=shops.screen.rows.findIndex(x=>x.head===types[j])
  assert.ok(i>=0,types[j])
  const entry=await send(['Row'+i])
  assert.ok(entry.room,'could not enter '+shops.screen.rows[i].head+' '+entry.hud.hint)
  const inside=await send()
  assert.ok(inside.room)
  visited.add(inside.room.kind)
  assert.equal(inside.room.label,types[j])
  const out=await send(['Escape'])
  assert.equal(out.room,undefined)
  assert.ok(out.foot)
 }
 assert.equal(visited.size,types.length)
 log('On foot inside and outside',Array.from(visited))
 if(routes)log('Started and exited',rides,'ticket choices')
 const last=await send(['3'])
 assert.equal(last.actor,2)
 return last
}
try{
 let save
 await session(async(send,initial)=>{
  for(let lap=0;lap<laps;lap++){
   if(lap)initial=await send(['M','F','Paste,street','Enter','Enter'])
   assert.equal(initial.screen,undefined,'free street start')
   save=await tour(send,initial)
   if(laps>1)log('Lap',lap+1,'/',laps,'complete at frame',frames)
  }
 })
 await session(async(send,resumed)=>{
  assert.equal(resumed.actor,2)
  assert.ok(Math.hypot(save.hud.x-resumed.hud.x,save.hud.z-resumed.hud.z)<8)
  await send(['Tab']);const story=await send(['story'])
  assert.equal(story.screen?.key,'story')
  const chapter=await send(['Enter'])
  assert.ok(chapter.hud.nav)
  log('Save reopened. Chapter destination',chapter.hud.nav.title)
 })
 log({frames,maxBody,maxStreet,maxCars,maxCrowd})
}finally{
 rmSync(work,{recursive:true,force:true,maxRetries:2})
}
