// Launch the packaged simulation with a disposable save and synthetic weather.
// Record every attempted fetch without talking to any external server.
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

const client=process.argv[2]
if(!client)throw Error('TestClimate.mjs <directory containing Equator.exe>')
const folder=join(resolve(client),'Equator','Content','Runtime')
const scratch=mkdtempSync(join(process.env.EQUATOR_WORK||tmpdir(),'equator-meteo-'))
const observe=join(scratch,'observe.cjs')
const notes=join(scratch,'requests.txt')
const expected=['rainfall','two-hr-forecast'].map(feed=>'https://api-open.data.gov.sg/v2/real-time/api/'+feed)
try{
 writeFileSync(observe,[
  'const fs=require("node:fs"),path=require("node:path")',
  'globalThis.fetch=async url=>{',
  ' fs.appendFileSync(path.join(__dirname,"requests.txt"),String(url)+"\\n")',
  ' return {ok:false,status:503}',
  '}'
 ].join('\n'))
 for(const [weather,live] of [['after',false],['clear',false],['live',true],['mist',false]]){
  writeFileSync(join(scratch,'Display.json'),JSON.stringify({clock:'hold',hour:18.7,weather}))
  writeFileSync(notes,'')
  const request=JSON.stringify({id:1,dt:1/60,quality:2,aspect:16/9,keys:[]})
  const result=spawnSync(join(folder,'node.exe'),['--max-old-space-size=1872','--require',observe,join(folder,'equator.cjs'),scratch],{
   cwd:folder,windowsHide:true,timeout:50000,maxBuffer:40*1024**2,input:request+'\n{"op":"stop"}\n'
  })
  if(result.error)throw result.error
  assert.equal(result.status,0,String(result.stderr))
  assert.ok(result.stdout.length>12)
  const head=result.stdout.readUInt32LE(8)
  const frame=JSON.parse(result.stdout.toString('utf8',12,12+head))
  assert.equal(frame.screen.key,'title')
  const requests=readFileSync(notes,'utf8').split(/\r?\n/).filter(Boolean)
  assert.deepEqual(requests.sort(),live?expected:[],weather+' startup requests')
  console.log(weather,requests.length,'requests, failed fetch handled locally')
 }
}finally{
 rmSync(scratch,{force:true,recursive:true,maxRetries:2})
}
