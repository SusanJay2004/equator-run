// Merge explicitly named QA reports. A partial rerun can supersede a
// failed stage, but no stage may be dropped, failed or left incomplete.
// Publish counts and timings only. Logs, local paths and invites stay local.
import {readFile,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {auditFrames} from './frameAudit.mjs'
import {captureKeys} from './capturePlan.mjs'
const read=file=>readFile(file,'utf8')
const version=JSON.parse(await read('package.json')).version
// Optionally include a full run from the same release line when checking a
// patch. Keep each stage's exact source version in the published record.
const args=process.argv.slice(2)
const previous=args.find(s=>s.startsWith('--baseline='))?.slice(11)
if(previous){
 assert.match(previous,/^\d+\.\d+\.\d+$/)
 const [a,b,c]=previous.split('.')
 const [x,y,z]=version.split('.')
 assert.ok(a===x&&b===y&&+c<+z,'Expected an earlier patch from the same release line')
}
const names=args.filter(s=>!s.startsWith('--baseline='))
assert.ok(names.length,'Supply the original QA label and any rerun labels in order')
const plan=JSON.parse(execFileSync(process.execPath,['tools/sg/qa.mjs','--plan'],{encoding:'utf8',windowsHide:true}))
const base='output/sg2070/'
const data={},attempts={}
for(const label of names){
 assert.match(label,/^[a-zA-Z0-9_-]+$/)
 const f=JSON.parse(await read(base+label+'/checks.json'))
 assert.ok(f.version===version||previous&&f.version===previous,'Unexpected version '+f.version)
 assert.equal(f.rows.length,f.total,'Unfinished QA run '+label)
 const observations=new Set()
 const dualSky=f.rows.filter(r=>r.key==='sky').length===2
 for(const r of f.rows){
  // Prior to the split, sky-volume and sky were both called sky.
  // The volume checker always ran first, in the core phase.
  const key=r.key==='sky'&&dualSky&&!observations.has('sky-volume')?'sky-volume':r.key
  assert.ok(!observations.has(key),'Duplicate stage '+key)
  observations.add(key)
  attempts[key]=(attempts[key]||0)+1
  data[key]={...r,key,label,version:f.version}
 }
}
const log=key=>read(base+data[key].label+'/'+key+'.log')
const get=async(key,prefix)=>{
 const row=(await log(key)).trim().split('\n').filter(s=>s.startsWith(prefix)).at(-1)
 assert.ok(row,key+' missing '+prefix)
 return row.slice(prefix.length)
}
const outcomes={}
for(const [name,list] of Object.entries(plan)){
 const rows=outcomes[name]={}
 for(const key of list){
  assert.ok(data[key],'No results for '+key)
  assert.equal(data[key].code,0,'Stage failed '+key)
  rows[key]={pass:true,version:data[key].version,seconds:data[key].seconds,attempts:attempts[key]}
 }
}
const stages=Object.values(plan).flat()
const fresh=stages.filter(k=>data[k].version===version)
if(previous)for(const key of ['types','unit','build','standalone','photo',...plan.ship]){
 assert.ok(fresh.includes(key),'Must rerun '+key+' on '+version)
}
const testSummary=await log('unit')
const unitTests=Object.fromEntries([...testSummary.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/gm)].map(v=>[v[1],+v[2]]))
assert.ok(unitTests.pass>0&&unitTests.tests===unitTests.pass)
for(const k of ['fail','cancelled','skipped','todo'])assert.equal(unitTests[k],0)
const archive='Equator-Run-v'+version+'.zip'
const artifacts={}
for(const file of ['index.html','dist/index.html','room.cjs',archive]){
 const bytes=await readFile(file)
 artifacts[file]={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
assert.ok((await log('checksum')).includes(artifacts[archive].sha256))
const survey=async key=>{
 const rows=JSON.parse(await read(base+data[key].label+'-'+key+'/report.json'))
 assert.equal(new Set(rows.map(t=>t.link)).size,rows.length,'Duplicate visit')
 assert.ok(rows.every(t=>t.screen.every(n=>n>0)&&t.arrival.every(Number.isFinite)))
 assert.ok(rows.every(t=>t.success&&!t.crash))
 const e=rows.map(t=>t.error).filter(t=>t!=null)
 return {destinations:rows.length,qualities:[...new Set(rows.map(t=>t.quality))].sort(),weather:[...new Set(rows.map(t=>t.weather))],
  measured:e.length,maxOffsetMetres:+Math.max(...e).toFixed(4),peakReportedJsHeapMiB:Math.max(...rows.map(v=>v.mem))}
}
const overview=async key=>{
 const row=JSON.parse(await read(base+data[key].label+'-'+key+'/report.json'))[key]
 assert.ok(row.street?.reentered&&row.street.aim&&row.street.holstered&&row.street.bike==='Kite 900R')
 assert.notEqual(row.street.bearing[0],row.street.bearing[1])
 return {frameChecks:Object.keys(row.frames).length,street:row.street,requests:row.requests.length,timeSource:'System clock converted to UTC+8',weatherSource:row.source,photo:row.download.slice(0,2),portrait:row.portrait.slice(0,2),touch:row.touch&&{scenes:Object.keys(row.touch.frames),photo:row.touch.portrait.slice(0,2)}}
}
const tiles=JSON.parse(await get('tiles','Foreground and worker '))
const roadSigns=JSON.parse(await get('midnight','atlas occupancy '))
const phoneSigns=JSON.parse(await get('midnight-hand','atlas occupancy '))
for(const signs of [roadSigns,phoneSigns]){
 assert.ok(signs.residential>0&&signs.major>0&&signs.packed===signs.major+signs.residential)
 assert.ok(signs.slot.length===2&&signs.slot.every(n=>n>0))
}
assert.equal(roadSigns.packed,phoneSigns.packed)
// The same physical features should fit on the landing view of both
// phones and desktops. Get the actual viewport size from the captured PNG.
const margins=async key=>{
 const out={}
 for(const name of ['merlion','sands','uss']){
  const samples=JSON.parse(await get(key,'Landmark frame '+name+' '))
  const png=await readFile(base+data[key].label+'-'+key+'/'+name+'.png')
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
  assert.equal(samples.length,2)
  assert.ok(samples.every(([x,y,z])=>Math.abs(x)<.94&&Math.abs(y)<.94&&Math.abs(z)<1))
  const side=width*.5*(1-Math.max(...samples.map(p=>Math.abs(p[0]))))
  out[name]={width,height,nearestSidePx:+side.toFixed(2),ndc:samples.map(p=>p.map(n=>+n.toFixed(6)))}
 }
 return out
}
const framing={wide:await margins('framing'),portrait:await margins('framing-hand')}
const captured=captureKeys(plan.desktop,plan.mobile)
const screenSurvey=await auditFrames(Object.fromEntries(captured.map(key=>[key,data[key].label])))
const mapEntries=JSON.parse(await log('door-count'))
const surveyEntrances=JSON.parse(await get('street-doors','Survey '))
const curbStats=/^Curb crossings (\d+) in (\d+) districts\s*$/m.exec(await log('kerb'))
assert.ok(curbStats)
const fleetAtBoot=JSON.parse(await get('preflight','Traffic buffers at boot '))
if(!fleetAtBoot.limited)assert.equal(fleetAtBoot.pending,0)
const visits=JSON.parse(await read(base+data.revisit.label+'-revisit/result.json'))
assert.equal(visits.version,version)
assert.equal(visits.runs.length,7)
const revisit=visits.runs.map(({lap,visits,bytes,dom,live},i)=>{
 assert.equal(lap,i+1)
 assert.equal(visits,lap*20)
 assert.ok(live.Buffer>0&&live.Texture>0&&live.Program>0)
 return {lap,visits,bytes,dom,live}
})
const pools=JSON.parse(await get('preflight','Pool surfaces ready at boot '))
const bayDisplay=JSON.parse(await get('preflight','Bay display at boot and after streaming '))
assert.equal(bayDisplay.length,3)
for(const view of bayDisplay)assert.deepEqual(view,[['sparks',true],['spray',true]])
const movement=JSON.parse(await get('motion','Moving edge mean absolute error '))
const passing=JSON.parse(await get('passing','Passing traffic '))
assert.deepEqual(passing.map(p=>[p.weather,p.cameraSpeed]),[['clear',0],['rain',0],['clear',6],['rain',6]])
for(const row of passing){
 assert.equal(row.frames,42)
 for(const key of ['body','window']){
  const q=row.metrics[key]
  assert.ok(q.pixels>1000&&q.current<q.camera)
 }
}
const edgeCoverage=JSON.parse(await get('motion','Line coverage RMS '))
const streets={
 revisit,catalogue:mapEntries,proximitySurvey:surveyEntrances,
 curbCrossings:{passed:+curbStats[1],districts:+curbStats[2]},
 difficultFronts:+await get('street-sills','Sills '),
 directLinks:{
  keyboard:parseInt(await get('street-links','Address book '),10),
  touch:parseInt(await get('street-mobile-links','Address book '),10)
 },
 ambientLoops:+await get('street-audio','Ambient loops ')
}
assert.equal(mapEntries.doors,Object.values(mapEntries.rooms).reduce((a,b)=>a+b,0))
assert.equal(surveyEntrances.roundTrips.length,streets.curbCrossings.districts)
assert.ok(streets.difficultFronts>=7&&streets.ambientLoops>=14)
assert.ok(streets.directLinks.touch===10&&streets.directLinks.keyboard===10)
assert.ok(movement.trail<movement.ghost&&movement.rigid<movement.camera)
assert.ok(pools.length===2&&pools.every(v=>v.found.length>=2&&v.found.every(([,ready])=>ready)))
const warmedPoolSurfaces=Object.fromEntries(pools.map(v=>[v.id,v.found.length]))
const party=JSON.parse(await get('room-capacity','PARTY '))
assert.equal(party.peers,8)
assert.equal(party.poses,480)
assert.equal(party.snapshots.length,8)
assert.ok(party.snapshots.every(n=>n>0))
assert.equal(party.successor,1)
assert.equal(party.phase,'live')
const report={
 version,checkedUTC:new Date().toISOString(),runtime:{node:process.version,platform:process.platform,arch:process.arch,browser:'Chrome / Playwright / WebGL 2',mobile:'Desktop touch emulation',multiplayer:'Two browser contexts and a separate eight-client WebSocket run on loopback',party},
 artifacts,unitTests,streets,stages:stages.length,stagesByVersion:{[version]:fresh.length,...(previous?{[previous]:stages.length-fresh.length}:{})},
 graphics:{movement,passing,edgeCoverage,fleetAtBoot,warmedPoolSurfaces,bayDisplay,roadSigns,phoneSigns,framing,worker:{jobs:tiles.jobs,draws:tiles.draws,triangles:tiles.triangles,bytes:tiles.bytes},
  shaders:await get('shaders','GLSL '),fixtures:await get('signals','PASS '),reflections:JSON.parse(await get('reflection','DISTORTION ')),occlusion:JSON.parse(await get('occlusion','AUDIT '))},
 island:await survey('atlas'),touch:await survey('mobile-atlas'),web:await overview('web'),offline:await overview('offline'),
 screenSurvey,results:outcomes}
assert.ok(report.island.maxOffsetMetres<5&&report.touch.maxOffsetMetres<5)
assert.equal(report.island.destinations,195)
assert.equal(report.island.measured,150)
assert.equal(report.island.weather.length,6)
assert.deepEqual(report.island.qualities,[0,1,2,3])
assert.equal(report.graphics.occlusion.pixels,0)
assert.ok(report.graphics.reflections.after<report.graphics.reflections.before)
assert.equal(report.graphics.worker.jobs,116)
assert.equal(report.touch.destinations,23)
assert.equal(report.offline.requests,0)
assert.ok(report.web.requests>30)
assert.deepEqual(report.web.portrait,[2160,3840])
assert.deepEqual(report.web.touch.photo,[1152,2048])
assert.deepEqual(report.offline.portrait,[1152,2048])
await writeFile('docs/checks.json',JSON.stringify(report,null,1)+'\n')
console.log(report.version,report.stages,'stages',report.unitTests.pass,'tests',artifacts[archive].sha256)
