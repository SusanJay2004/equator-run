import test from 'node:test'
import assert from 'node:assert/strict'
import {stageCall,mark} from '../Sim/screentest'
import {request} from '../Sim/wire'

test('reel can only send normal play controls on its own frame range',()=>{
 for(const arg of [-1,0,314,770,879,900,919,944,1619]){
  const c=request(JSON.stringify({id:2,arg,held:512,keys:['A']}))
  stageCall(c)
  assert.equal(c.held,512);assert.deepEqual(c.keys,['A'])
 }
 for(let arg=920;arg<940;arg++){
  const taps:string[]=[]
  for(let id=1;id<=440;id++){
   const c=request(JSON.stringify({id,arg}))
   stageCall(c)
   taps.push(...c.keys)
   assert.ok([0,1,17,49].includes(c.held))
  }
  const actor=String(1+arg%4)
  const keys=arg<924?[]:arg<932?[actor]:[actor,arg<936?'F':'B',...((arg%4===2)?['V','V']:[])]
  assert.deepEqual(taps,keys)
 }
})

test('slow arcs on the cinema rail advance smoothly and settle between keyframes',()=>{
 for(let i=920;i<=939;i++){
  let prev=mark(i,0)
  assert.deepEqual(mark(i,69),prev)
  for(let j=1;j<=512;j++){
   const m=mark(i,j)
   assert.equal(m.length,4)
   assert.ok(m.every(Number.isFinite))
   assert.ok(m[1]>.45&&m[1]<12&&m[3]>18&&m[3]<65)
   assert.ok(Math.abs(prev[0]-m[0])<.017 && Math.abs(prev[1]-m[1])<.031)
   if(j>387)assert.deepEqual(m,prev)
   prev=m
  }
 }
})
