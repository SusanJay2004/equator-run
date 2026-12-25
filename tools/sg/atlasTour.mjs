// Visit every canonical destination in a real renderer. Retain one page
// per device profile to exercise cache eviction, worker handoffs, reused
// controls, loading overlays and stream disposal over the whole island.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspection} from './inspect.mjs'
import {alignments,nightCentre} from '../../src/sg/expressLine.ts'
import {offset} from '../../src/math.ts'
import {trackHeight} from '../../src/rail.ts'
import {places,gelamSites} from '../../src/sg/places.ts'
const hand=process.argv.includes('--touch')
const label=process.argv[2]||(hand?'island-mobile':'island')
const subset=process.argv.find(p=>p.startsWith('--only='))?.slice(7).split(',')
const requested=new Set(subset)
const alias=['bus36','mrt','train','court','hoops','glide','wild','flight=1','flight=2','flight=3']
const extras=[...gelamSites.map(t=>t.id),...alias,...['gallery','scope','ember'].flatMap((id,index)=>Array.from({length:[16,5,10][index]},(_,i)=>id+'='+(i+1)))]
const points=new Map(places.map(t=>[t.id,t]))
const all=[...new Set([...points.keys(),...extras])]
const catalog=hand&&!subset?['robinson','street','sands','jewel','gateway','uss','sentosa','beach','palawan','nus','ntu','gaia','adm','merlion','flight','train','bus36','tide','amber','bay','roofs','court=1','central-fire']:all
const samples=new Set(['ntu','nus','merlion','sands','uss','sentosa','beach','gateway','jewel','concert','bay','robinson','street','flight','gaia','adm','chinatown','orchard','skypark','infinity','gardens','esplanade','forest','tuas','botanic','clarke','sultan','woodlands','kallang','market','liner','flyer','palawan','strait','quayside','wild=1','weave','oceanarium','siloso','blue','haji','gelam','pagoda','jade','amber','prints','spar','pool'])
const keep=process.argv.includes('--all-shots')
const first=process.argv.find(p=>p.startsWith('--from='))?.slice(7)
if(first)assert.ok(catalog.includes(first))
const list=subset?all.filter(k=>requested.has(k)):catalog.slice(first?catalog.indexOf(first):0)
assert.ok(list.length&&(!subset||requested.size===list.length),'invalid island subset')
const px=hand?{w:852,h:393,touch:true}:{w:1248,h:702}
const report=[]
const day=[
 [13.42,'clear'],[17.43,'after'],[19.39,'after'],[20.65,'rain'],[7.21,'mist'],[9.33,'cloud'],[16.33,'storm'],[18.91,'clear']
]
const daylight={robinson:[16.4,'after'],merlion:[10.2,'clear'],ntu:[17.21,'after'],nus:[11.8,'clear'],uss:[16.53,'after'],sands:[19.5,'after'],jewel:[15.92,'clear'],gaia:[18.14,'after'],adm:[14.93,'clear'],sentosa:[12.64,'clear']}
const start=Date.now()
const dur=()=>+((Date.now()-start)/1000).toFixed(1)
const slow=Number(process.env.ER_SLOWDOWN??1)
await inspection(label,async(p,snap,url)=>{
 p.setDefaultTimeout(138000*slow)
 await p.goto(url,{timeout:155000*slow})
 await p.waitForFunction(()=>window.er?.ready||window.er?.crashed||!document.getElementById('fault').hidden,null,{timeout:210000*slow})
 await p.evaluate(hand=>{
  if(!er.ready)throw Error('Failed to start rendering')
  er.g.clock='hold';er.g.hour=16.1;er.g.weather='after'
  er.g.level=hand?0:2
  er.changed(false,true)
  window.crossings=[]
  const visit=er.r.visit
  er.r.visit=function(to){
   const success=visit.call(this,to)
   const {x,y,z}=this.i.p
   window.crossings.push({success,id:to?.point.id,arrival:[x,y,z]})
   return success
  }
 },hand)
 const settle=n=>p.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},n)
 const quality=new Set(),wx=new Set()
 for(const [ix,id] of list.entries()){
  const [h,w]=daylight[id]??day[ix%day.length]
  const level=hand?Math.floor(ix/7)%2:([2,3,1,0,2,1][Math.floor(ix*6/list.length)])
  const shot=keep||samples.has(id)
  const name=id.replaceAll('=','-')
  console.log('Visiting',ix+1,'/',list.length,id,dur())
  try{
   const before=await p.evaluate(({id,h,w,level})=>{
    if(er.g.level!==level||er.r.d.quality!==level){er.g.level=level;er.changed(false,true)}
    er.g.hour=h;er.g.weather=w
    const count=window.crossings.length
    location.hash='#'+id
    return count
   },{id,h,w,level})
   await p.waitForFunction(before=>er.crashed||!document.getElementById('fault').hidden||
    (!er.busy&&!location.hash&&window.crossings.length===before+1),before)
   await settle(shot?8:3)
   const q=await p.evaluate(()=>{
    const s=er.point,d=er.r.d
    const y=window.crossings.at(-1)
    const fault=document.getElementById('fault')
    return {...y,crash:er.crashed||!fault.hidden?fault.innerText||'runtime fault':'',
     x:s?.x,y:s?.y,z:s?.z,mode:s?.mode,active:!!er.playing,panel:er.panel||er.rooms?.active?.constructor?.name||'',
     screen:[d.canvas.width,d.canvas.height],
     relay:er.rooms.active?.id==='relay'&&er.r.v.express.night===er.rooms.active.r?
      [er.rooms.active.p.x,er.rooms.active.p.y,er.rooms.active.p.z]:null,
     quality:d.quality,mem:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)}
   })
   assert.ok(q.success&&!q.crash,JSON.stringify(q))
   assert.ok([q.x,q.y,q.z].every(Number.isFinite),JSON.stringify(q))
   const t=points.get(id)
   assert.ok(q.arrival.every(Number.isFinite)&&q.screen.every(n=>n>0))
   const error=t?Math.hypot(q.arrival[0]-t.x,q.arrival[2]-t.z):null
   if(t){
    assert.equal(q.id,t.id)
    assert.ok(error<85,id+' unexpected arrival distance '+error+' from '+JSON.stringify(t))
   }
   if(id==='relay'){
    // Arrival is on the platform. From the next frame the rider is
    // placed on a moving train, relative to its local deck coordinates.
    assert.ok(q.relay)
    const span=alignments[1].at(nightCentre)
    const coach=offset(span,span.angle+Math.PI/2,q.relay[0],q.relay[2]-670)
    const gap=Math.hypot(q.x-coach.x,q.z-coach.z,q.y-(q.relay[1]+span.y-trackHeight))
    assert.ok(gap<.025,'Rider detached from express by '+gap+' m')
    console.log('Relay platform and train verified',error,'m to platform pin,',gap,'m from expected deck pose')
   }
   assert.equal(q.quality,level,'Renderer ignored quality '+level+' at '+id)
   quality.add(q.quality);wx.add(w)
   report.push({...q,link:id,hour:h,weather:w,t:dur(),error})
   if(shot)await snap(name)
  }catch(e){
   await snap('error-'+name).catch(()=>{})
   console.error('Fault at',id,await p.evaluate(()=>({last:window.crossings.at(-1),hash:location.hash,active:er.rooms.active?.constructor.name,screen:er.panel,busy:er.busy,playing:er.playing,fault:document.querySelector('#fault')?.innerText.slice(0,420)})).catch(()=>'-'))
   await writeFile('output/sg2070/'+label+'/report.json',JSON.stringify(report))
   throw e
  }
 }
 await writeFile('output/sg2070/'+label+'/report.json',JSON.stringify(report,null,1))
 if(!first&&!subset)assert.deepEqual([...quality].sort(),hand?[0,1]:[0,1,2,3])
 console.log('ISLAND OK',report.length,'destinations',dur(),'seconds',Math.max(...report.map(x=>x.mem)),'peak MiB',Array.from(quality),Array.from(wx))
},px)
