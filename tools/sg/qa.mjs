// Run actual Node tests, compile shaders on a WebGL2 context, visit each
// destination, and finally exercise the bytes we give players. Serial
// execution avoids several competing instances of the island atlas.
import {spawn} from 'node:child_process'
import {readdir,mkdir,writeFile,readFile} from 'node:fs/promises'
import {captureFolder,captureKeys} from './capturePlan.mjs'
import {createWriteStream} from 'node:fs'
import {resolve} from 'node:path'
import {finished} from 'node:stream/promises'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const opt=k=>args.find(t=>t.startsWith('--'+k+'='))?.split('=')[1]
const section=opt('section')||'all'
const id=opt('label')||'qa'
assert.match(id,/^[a-z0-9_-]+$/i)
const base=resolve('output','sg2070',id)
const {version}=JSON.parse(await readFile('package.json','utf8'))
const release=resolve('output','sg2070','Equator-Run-v'+version)
const tests=(await readdir('tests')).filter(p=>p.endsWith('.test.ts')).sort().map(p=>'tests/'+p)
assert.ok(tests.length>0)
const shot=k=>id+'-'+(captureFolder[k]||k)
const visit=(name,width=1366)=>[name,'tools/sg/journey.mjs',shot(name),name,String(width)]
const workers=opt('workers')||'1'
assert.match(workers,/^[1-9]\d*$/,'Invalid test worker count')
const core=[
 ['types','node_modules/typescript/bin/tsc','--noEmit'],
 ['unit','--import','tsx','--test','--test-reporter=tap','--test-concurrency='+workers,...tests],
 ['grades','--import','tsx','tools/geography/viaducts.ts','--check'],
 ['links','--import','tsx','tools/sg/locations.ts','--check','--stats'],
 ['build','tools/build.mjs'],
 ['standalone','room.cjs','--prepare'],
 ['sky-volume','tools/sg/vapour.mjs','--check'],
 ['shaders','tools/sg/shaders.mjs'],
 ['motion','tools/sg/checkMotion.mjs'],
 ['passing','tools/sg/passing.mjs',shot('passing')],
 ['preflight','tools/sg/preflight.mjs',shot('preflight')],
 ['street-play','tools/sg/streetPlay.mjs',shot('street-play')],
 ['street-audio','tools/sg/streetAudio.mjs',shot('street-audio')],
 ['depth','tools/sg/depthCheck.mjs',shot('depth')],
 ['kerb','tools/sg/curbCheck.mjs',shot('kerb')],
 ['bike-play','tools/sg/bikePlay.mjs',shot('bike-play')],
 ['cabins','tools/sg/cabins.mjs',shot('cabins')],
 ['street-life','tools/sg/streetLife.mjs',shot('street-life')],
 ['street-hands','tools/sg/streetHands.mjs',shot('street-hands')],
 ['street-resume','tools/sg/streetRecovery.mjs',shot('street-resume')],
 ['street-homes','tools/sg/streetHomes.mjs',shot('street-homes')],
 ['elevations','--import','tsx','tools/sg/checkElevations.ts'],
 ['door-count','--import','tsx','tools/sg/doorCount.ts'],
 ['street-doors','tools/sg/streetDoors.mjs',shot('street-doors')],
 ['shop-glass','tools/sg/shopGlass.mjs',shot('shop-glass')],
 ['street-sills','tools/sg/gradeFront.mjs',shot('street-sills')],
 ['cast-switch','tools/sg/handovers.mjs',shot('handovers')],
 ['street-portraits','tools/sg/portray.mjs',shot('street-portraits')],
 ['street-touch','tools/sg/streetHomes.mjs',shot('street-touch'),'--touch'],
 ['street-links','tools/sg/addressBook.mjs',shot('street-links')],
 ['street-mobile-links','tools/sg/addressBook.mjs',shot('street-mobile-links'),'--touch'],
 ['tiles','tools/sg/compareTiles.mjs',shot('tiles')],
 ['signals','tools/sg/signalSight.mjs',shot('signals')],
 ['reflection','tools/sg/mirrorSight.mjs',shot('reflection')],
 ['occlusion','tools/sg/arcadeSight.mjs',shot('occlusion')],
 ['atlas','--import','tsx','tools/sg/atlasTour.mjs',shot('atlas')],
 ['mobile-atlas','--import','tsx','tools/sg/atlasTour.mjs',shot('mobile-atlas'),'--touch'],
 visit('framing',1366),visit('framing-hand',390),visit('story',1312)
]
const ship=[
 ['archive','tools/sg/distribute.mjs'],
 ['checksum','tools/sg/distribute.mjs','--verify'],
 ['folder','tools/sg/releaseCheck.mjs',shot('folder'),'--folder'],
 ['web','tools/sg/releaseCheck.mjs',shot('web'),'--web','--stills'],
 ['offline','tools/sg/releaseCheck.mjs',shot('offline'),'--offline'],
 ['revisit','tools/sg/revisit.mjs',shot('revisit'),'7'],
 ['recovery','tools/sg/recover.mjs'],
 ['prints','tools/sg/venueMedia.mjs',shot('prints')],
 ['preview','tools/sg/lightGallery.mjs',shot('preview')],
 ['film','tools/sg/filmCheck.mjs'],
 ['room-dev','tools/sg/checkRoom.mjs',shot('room-dev')],
 ['room','tools/sg/checkRoom.mjs',shot('room'),'--ship'],
 ['room-capacity','tools/sg/roomCapacity.mjs']
]
// Playthroughs use the instrumented client, including accelerated clocks
// and chapter fixtures. The release checks above have no in-game hooks.
const desktop=[
 'intro','sky','gallery','collector','photo','read','roof','sweep','helix','jobs','bus','log','pits',
 'ocean','winch','ramp','fares','curbs','passengers','boarding','home','flat','looks','neighbours','dragon',
 'shells','pearl','pool','bath','court','movie','printing','meal','tile','hall','katong','mall','mile',
 'flippers','bridge','cruise','sunset','wild','aerial','fly-line','soaring','breeze','beaches','passport',
 'balconies','telescope','wave','boardwalk','resort','lift','ember','embers','ember-storm','spiral',
 'club','motor','dash','liner','liner-boats','tide','letters','drinks','walk-park','ridges','metro',
 'metro-door','midnight','deck','deck-door','weather','smith','hoops','gardens','drop','lotus','jewel',
 'quay-show','west-port'
].map(k=>visit(k,1280))
const mobile=['mobile','fs-mobile','spiral-hand','dash-hand','liner-hand','tide-hand','ridges-hand','metro-hand',
 'midnight-hand','deck-hand','smith-hand','hoops-hand','drop-hand','lotus-hand','jewel-hand','quay-hand','yard-hand'].map(k=>visit(k,390))
const groups={core,ship,desktop,mobile,all:[...core,...ship,...desktop,...mobile]}
assert.equal(new Set(groups.all.map(([key])=>key)).size,groups.all.length,'Each stage needs its own log and report key')
assert.ok(Object.hasOwn(groups,section),'Unknown QA section '+section)
if(args.includes('--plan')){
 console.log(JSON.stringify(Object.fromEntries(Object.entries({core,ship,desktop,mobile}).map(([k,v])=>[k,v.map(([key])=>key)]))))
 process.exit(0)
}
const only=opt('only')?.split(',')
const start=opt('from')
const group=groups[section]
if(start)assert.ok(group.some(([k])=>k===start),'Unknown stage '+start)
const selected=group.slice(start?group.findIndex(([k])=>k===start):0).filter(([k])=>!only||only.includes(k))
if(only)assert.equal(selected.length,only.length,'Some selected stages were unavailable')
assert.ok(selected.length)
await mkdir(base,{recursive:true})
const begun=Date.now(),rows=[]
const print=(...a)=>console.log(Math.round((Date.now()-begun)/100)/10,...a)
const report=async()=>{
 const status=rows.length===selected.length&&rows.every(a=>a.code===0)?'pass':rows.some(a=>a.code!==0)?'failed':'incomplete'
 const summary={status,version,section,total:selected.length,tests:tests.length,elapsed:(Date.now()-begun)/1000,rows}
 await writeFile(resolve(base,'checks.json'),JSON.stringify(summary,null,2)+'\n')
}
print('QA',version,section,tests.length,'test files,',selected.length,'stages')
await report()
for(const [key,...argv] of selected){
 const t0=Date.now()
 print('START',1+rows.length,'/',selected.length,key)
 const output=createWriteStream(resolve(base,key+'.log'))
 const env={...process.env,SG_DENSE:'1',ER_GAME_DIR:release,ER_SLOWDOWN:process.env.ER_SLOWDOWN||'1.5'}
 if(key==='atlas')env.ER_STILLS='1'
 const child=spawn(process.execPath,argv,{windowsHide:true,env,stdio:['ignore','pipe','pipe']})
 let tail=''
 const pipe=b=>{output.write(b);tail=(tail+String(b)).slice(-2300)}
 child.stdout.on('data',pipe)
 child.stderr.on('data',pipe)
 const code=await new Promise((result,fail)=>{
  child.once('error',fail)
  child.once('close',code=>result(code??1))
 })
 output.end()
 await finished(output)
 const seconds=Math.round((Date.now()-t0)/100)/10
 rows.push({key,code,seconds})
 print(code?'FAILED':'OK',key,seconds,'seconds',tail.trimEnd().split('\n').at(-1)?.slice(0,172))
 await report()
 if(code)console.error(tail)
 if(code&&(key==='build'||key==='archive'||args.includes('--bail')))break
}
const failures=rows.filter(s=>s.code!==0).map(s=>s.key)
print('TOTAL',rows.length-failures.length,'passed',failures.length,'failed',selected.length-rows.length,'unrun',failures.join(','))
if(failures.length||rows.length!==selected.length)process.exitCode=1
else if(selected.length===groups.all.length){
 const {auditFrames}=await import('./frameAudit.mjs')
 const screenshots=captureKeys(desktop.map(r=>r[0]),mobile.map(r=>r[0]))
 await auditFrames(Object.fromEntries(screenshots.map(key=>[key,id])))
}
