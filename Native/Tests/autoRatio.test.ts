import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Settings} from '../Sim/settings'

test('automatic rendering is round-trippable and the adjacent detent is native 100%',()=>{
 const dir=mkdtempSync(join(tmpdir(),'eq-resolution-'))
 try{
  let s=new Settings(dir,false)
  assert.equal(s.v.resolution,0)
  const ratio=()=>s.rows().find(row=>row.id==='resolution')!
  assert.match(ratio().tag!,/自动/)
  assert.equal(ratio().bar,undefined)
  s.adjust('resolution',1)
  assert.equal(ratio().tag,'100%')
  assert.equal(new Settings(dir,false).v.resolution,1)
  s.adjust('resolution',-1)
  s=new Settings(dir,false)
  assert.equal(s.v.resolution,0)
  for(let j=0;j<12;j++)s.adjust('resolution',-1)
  assert.equal(s.v.resolution,.5)
  const values=new Set()
  for(let j=0;j<19;j++){
   values.add(s.v.resolution)
   s.adjust('resolution',1)
  }
  assert.equal(values.size,17)
  assert.equal(s.v.resolution,1.25)
  for(let j=0;j<22;j++)s.adjust('resolution',-1)
  assert.equal(s.v.resolution,.5)
  for(const v of [.71,.763,1,1.25]){
   writeFileSync(s.file,JSON.stringify({resolution:v}))
   assert.equal(new Settings(dir,false).v.resolution,v)
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
})
