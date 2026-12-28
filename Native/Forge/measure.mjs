// Read the real binary stream over OS pipes. This does not open a port or
// touch the user's game profile. It also exercises orderly process shutdown.
import {spawn} from 'node:child_process'
import {join} from 'node:path'
import {once} from 'node:events'
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {workspace} from './compile.mjs'
const content=process.env.EQUATOR_CONTENT||join(workspace,'..','Equator','Content')
const folder=join(content,'Runtime')
const size=Number(process.argv[2])||900
const step=Number(process.argv[3])||60
const profile=process.argv.includes('--profile')
const options=profile?['--cpu-prof','--cpu-prof-dir='+workspace,'--cpu-prof-name=motion.cpuprofile']:[]
const proc=spawn(join(folder,'node.exe'),[...options,join(folder,'equator.cjs'),join(workspace,'demo-save'),'--studio'],
 {cwd:folder,windowsHide:true,stdio:['pipe','pipe','inherit']})
const finished=once(proc,'exit')
let n=0,buf=Buffer.alloc(0),stamp=0
const track=[]
function give(){
 const mode=Math.floor(3*n/size)
 const keys=n===Math.floor(size/3)?['F']:n===Math.floor(size*2/3)?['B']:[]
 const held=mode===0?0:n%300<122?1:32
 const data={id:n+1,held,keys,dt:1/step,quality:2,dx:.002,dy:0,aspect:16/9}
 stamp=performance.now()
 proc.stdin.write(JSON.stringify(data)+'\n')
}
function finish(){
 proc.stdin.end('{"op":"stop"}\n')
}
give()
try{
 for await(const chunk of proc.stdout){
  buf=buf.length?Buffer.concat([buf,chunk]):chunk
  if(buf.length<12)continue
  assert.equal(buf.readUInt32LE(0),0x36525145)
  const end=12+buf.readUInt32LE(4)
  if(buf.length<end)continue
  assert.equal(buf.length,end)
  const head=JSON.parse(buf.toString('utf8',12,12+buf.readUInt32LE(8)))
  if(head.error)throw Error(head.error)
  assert.equal(head.id,++n)
  assert.equal(head.metrics[2],0)
  const rtt=performance.now()-stamp
  const data={n,mode:head.mode,id:head.model,calc:head.metrics[4],rtt,live:head.metrics[0],
    cars:head.cars,bytes:end,ms:head.elapsed,speed:head.hud.speed,people:head.people??0}
  if(n===1)console.log('Boot',JSON.stringify(data))
  track.push(data)
  buf=Buffer.alloc(0)
  if(n<size)give()
  else finish()
 }
 const [exit]=await finished
 assert.equal(exit,0)
 assert.equal(n,size)
 for(const mode of ['foot','car','bike','all']){
  const a=track.slice(40).filter(t=>mode==='all'||(t.mode==='foot'?'foot':t.id===9?'bike':'car')===mode)
  if(!a.length)continue
  const pct=(key)=>[.5,.95,.99].map(p=>+a.map(t=>t[key]).sort((x,y)=>x-y)[Math.floor(a.length*p)].toFixed(2))
  console.log(mode,a.length,'P50 / P95 / P99',JSON.stringify({calc:pct('calc'),rtt:pct('rtt'),bytes:pct('bytes'),cars:pct('cars'),people:pct('people')}))
 }
 writeFileSync(join(workspace,'timings.json'),JSON.stringify(track))
}finally{if(proc.exitCode==null)proc.kill()}
