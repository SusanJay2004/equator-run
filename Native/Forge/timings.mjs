// Analyse real-time Development runs, taken before screenshot encoding.
// The median frame has its own FPS. Throughput is based on *all* frames.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const rounded=x=>Math.round(x*100)/100
function stats(values){
 const sorted=values.slice().sort((a,b)=>a-b)
 const at=q=>rounded(sorted[Math.max(0,Math.ceil(sorted.length*q)-1)])
 return {mean:rounded(values.reduce((a,x)=>a+x,0)/values.length),median:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
}
export function inspectTimes(path){
 const [header,...lines]=readFileSync(path,'utf8').trim().split(/\r?\n/)
 const keys=header.split(',')
 const a=lines.map((s,i)=>{
  const data=s.split(',').map(Number)
  assert.equal(data.length,keys.length)
  assert.ok(data.every(Number.isFinite))
  const row=Object.fromEntries(keys.map((key,j)=>[key,data[j]]))
  assert.equal(row.frame,i+1)
  assert.equal(row.errors,0)
  assert.ok(row.ms>0)
  return row
 })
 assert.ok(a.length>=90)
 const move=a.slice(1).map(({x,y,z},i)=>.01*Math.hypot(a[i].x-x,a[i].y-y,a[i].z-z))
 const rates=a.slice(1).map((r,i)=>move[i]*1000/r.ms)
 const sums=Object.fromEntries(['ms','gpu','actors','fleet','crowd','atlas','other','sim','rtt','actorsTotal','actorsNear','cars','queued','meshMB'].map(k=>[k,stats(a.map(v=>v[k]))]))
 const total=a.reduce((s,r)=>s+r.ms,0)
 const stalls=a.slice().sort((l,r)=>r.ms-l.ms).slice(0,5)
 const freezes=rates.filter((v,i)=>i>1&&v<.02&&rates[i-1]>1.5&&rates[i+1]>1.5)
 return {path,frames:a.length,seconds:rounded(total*.001),fps:rounded(1000*a.length/total),over33:a.filter(v=>v.ms>1000/30).length,over50:a.filter(v=>v.ms>50).length,over100:a.filter(v=>v.ms>100).length,
  distance:rounded(move.reduce((s,x)=>s+x,0)),speed:stats(rates),fills:a.at(-1).fills-a[0].fills,freezes:freezes.length,...sums,stalls}
}
if(typeof process!=='undefined'&&process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const file of process.argv.slice(2))console.log(JSON.stringify(inspectTimes(file)))
}
