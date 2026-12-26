import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,readdirSync,rmdirSync,statSync,unlinkSync,utimesSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {stage} from '../server/offline.mjs'

const layout=readFileSync('src/sg/client/layout.html','utf8')
const build='1a2b3c4d5e6f7890abcdefff',previous='90123456789abcdef0123456'
const page=(stamp:string)=>'<meta name="equator-build" content="'+stamp+'"><script>window.SGMedia=Object.create(null)</script>'
function start(stamp:string|undefined){
 const launch=layout.slice(layout.indexOf("if(location.protocol==='file:'"),layout.indexOf('/*CLIENT*/'))+'}'
 let address='',fault=false,script='',help=false
 const location={protocol:'file:',search:'?look=midnight',hash:'#inside-kopi',replace(url:string){address=url}}
 const element=()=>({dataset:{},cloneNode:element})
 const panel={set hidden(x:boolean){fault=!x},querySelector:element,appendChild(){}}
 const document={body:{dataset:{stage:'title'}},createElement:element,querySelector:(s:string)=>s==='#fault'?panel:s==='#start'?{after:(node:unknown)=>{help=node===panel}}:{content:build},head:{
  appendChild(local:any){
   script=local.src
   if(stamp===undefined)return local.onerror()
   runInNewContext(stamp,{document:{currentScript:local},location})
   local.onload?.()
  }
 }}
 runInNewContext(launch,{document,location,window:{}})
 assert.equal(document.body.dataset.stage==='checkout',fault)
 assert.equal(help,fault)
 return {address,fault,script}
}
test('a fresh checkout or stale offline page offers setup instead of launching the previous game',()=>{
 assert.deepEqual(start(undefined),{address:'',fault:true,script:'dist/ready.js'})
 assert.deepEqual(start('document.currentScript.dataset.build="'+previous+'"'),{address:'',fault:true,script:'dist/ready.js'})
})
test('prepare refreshes the local build, retains deep links and leaves identical files alone',()=>{
 const folder=mkdtempSync(join(tmpdir(),'equator-v5-'))
 const dir=join(folder,'dist')
 try{
  const file=stage(page(previous),folder)
  const receipt=()=>readFileSync(join(dir,'ready.js'),'utf8')
  assert.equal(start(receipt()).fault,true)
  stage(page(build),folder)
  assert.equal(readFileSync(file,'utf8'),page(build))
  assert.deepEqual(start(receipt()),{address:'dist/index.html?look=midnight#inside-kopi',fault:false,script:'dist/ready.js'})
  utimesSync(file,1000000,1000000)
  const mtime=statSync(file).mtimeMs
  stage(page(build),folder)
  assert.equal(statSync(file).mtimeMs,mtime)
  writeFileSync(file,page(previous))
  stage(page(build),folder)
  assert.equal(readFileSync(file,'utf8'),page(build))
 }finally{
  for(const f of readdirSync(dir))unlinkSync(join(dir,f))
  rmdirSync(dir)
  rmdirSync(folder)
 }
})
