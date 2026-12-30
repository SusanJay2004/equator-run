import {gzipSync,gunzipSync} from 'node:zlib'
import {writeFileSync,readFileSync} from 'node:fs'
import {loadCity} from '../sg/read'
import {crossings,type Crossing} from '../sg/headroom'
import {Roadbed,positionKey} from '../../src/sg/roadbed'
import {type Street,containsXY} from '../../src/sg/atlas'
import {readProfiles} from '../../src/sg/profiles'
import {lerp} from '../../src/math'

// A positive OSM layer identifies the structure, not its abutment height.
// Solve minimum heights on the shared network, allowing approach ramps to
// run beyond the end of a short mapped bridge. Do not connect two decks
// merely because their plan projections intersect.
// Passage masks are a downstream product of these grades. Reading an
// earlier generation here would make a fresh extraction depend on itself.
const city=loadCity(false,false),r=new Roadbed(city)
const spans=[...crossings(r)]
type Node={s:number,h:number,i:number}
const table=new Map<Street,Node[]>(),dirty=new Set<Street>()
function sample(s:Street){
 const list=table.get(s)
 if(list)return list
 const a:Node[]=[],p=r.grade(s).path
 a.push({s:0,h:0,i:0})
 for(let j=1;j<p.length;j++){
  const n=Math.max(1,Math.ceil((p[j]-p[j-1])/(s.kind>=6?1.7:3.36)))
  for(let k=1;k<=n;k++)a.push({s:lerp(p[j-1],p[j],k/n),h:0,i:k===n?2*j:-1})
 }
 table.set(s,a)
 return a
}
function mark(s:Street,k:Node,h:number){
 if(h<=k.h+.0002)return
 k.h=h
 dirty.add(s)
}
function seed(c:Crossing){
 const {upper:s,i,t,sine,lower:b,j,u}=c
 const p=r.grade(s).path,k=i>>1,at=lerp(p[k],p[k+1],t)
 const span=(b.width*.5+Math.sqrt(Math.max(0,1-sine*sine))*s.width*.5)/Math.max(.27,sine)+1.93
 const h=(s.kind<6?6.44:5.81)+Math.max(0,r.value(b,j,u))
 if(h-r.value(s,i,t)<-Math.min(3.78,.09*span))return
 const list=sample(s)
 for(const v of list){
  const d=Math.max(0,Math.abs(v.s-at)-span)
  mark(s,v,h-slope(s)*d)
 }
}
const slope=(s:Street)=>s.kind>=6?.376:s.kind<2?.073:.087
const shared=new Map<number,[Street,Node][]>()
function adjacent(s:Street,i:number){
 const p=s.points,x=p[i],z=p[i+1],key=positionKey(p,i),foot=s.kind>=6
 const id=key*2+(+foot)
 let group=shared.get(id)
 if(group)return group
 shared.set(id,group=[])
 for(const b of city.cell(x,z).streets){
  if(b.kind>=9||b.flags&32||foot!==(b.kind>=6)||!containsXY(b,x,z,.21))continue
  for(let j=0;j<b.points.length;j+=2){
   if(positionKey(b.points,j)!==key)continue
   const v=sample(b).find(v=>v.i===j)
   if(v)group.push([b,v])
  }
 }
 return group
}
function propagate(){
 while(dirty.size){
  const s=dirty.values().next().value!
  dirty.delete(s)
  const nodes=sample(s),m=slope(s)
  for(let pass=0;pass<2;pass++){
   for(let i=pass?nodes.length-2:1;i>=0&&i<nodes.length;i+=pass?-1:1){
    const a=nodes[i],b=nodes[i+(pass?1:-1)]
    a.h=Math.max(a.h,b.h-m*Math.abs(a.s-b.s))
   }
  }
  for(const a of nodes)if(a.i>=0&&a.h>0){
   for(const [way,b] of adjacent(s,a.i))mark(way,b,a.h)
  }
 }
}
function simplify(a:Node[],lo:number,hi:number,out:Node[]){
 const l=a[lo],h=a[hi]
 let best=.011,mid=-1
 for(let i=lo+1;i<hi;i++){
  const d=Math.abs(a[i].h-lerp(l.h,h.h,(a[i].s-l.s)/(h.s-l.s||1)))
  if(d>best){mid=i;best=d}
 }
 if(mid<0)return
 simplify(a,lo,mid,out);out.push(a[mid]);simplify(a,mid,hi,out)
}
function encode(){
 const start=Buffer.alloc(8),chunks=[start]
 start.writeUInt32LE(0x31504753);start.writeUInt32LE(city.streets.length,4)
 for(const [s,nodes] of [...table].sort((a,b)=>a[0].index-b[0].index)){
  if(!nodes.some(a=>a.h>.002))continue
  const keys=[nodes[0]]
  simplify(nodes,0,nodes.length-1,keys)
  keys.push(nodes.at(-1)!)
  const line=Buffer.alloc(keys.length*6+6)
  line.writeUInt32LE(s.index);line.writeUInt16LE(keys.length,4)
  keys.forEach((a,j)=>{
   line.writeUInt32LE(Math.round(a.s*100),6+j*6)
   line.writeUInt16LE(Math.round(a.h*1000),10+j*6)
  })
  chunks.push(line)
 }
 return Buffer.concat(chunks)
}
let bytes:Buffer=Buffer.alloc(0)
// Occasionally a ramp travels over another raised approach. Repeat after
// propagating the first tier so even these stacked crossings get clearance.
for(let tier=0;tier<4;tier++){
 for(const c of spans){
  if(!tier||r.value(c.upper,c.i,c.t)-r.value(c.lower,c.j,c.u)<(c.upper.kind<6?6.04:5.39))seed(c)
 }
 if(!dirty.size)break
 propagate()
 bytes=encode()
 city.profiles=readProfiles(Uint8Array.from(bytes).buffer,city.streets.length)
}
// A footbridge and a raised road can carry the same mapped layer. Inspect
// the actual vertical gap after the carriageways have their final grades.
// Keep real underpasses below the road deck, which is 1.18 m thick.
const walks=[...crossings(r,true)]
for(let pass=0;pass<8;pass++){
 for(const c of walks){
  const difference=r.value(c.upper,c.i,c.t)-r.value(c.lower,c.j,c.u)
  if(difference< -3.55||difference>=5.49)continue
  seed(c)
 }
 // Lifting a shared approach can also consume space at the next crossing.
 if(!dirty.size)break
 propagate()
 bytes=encode()
 city.profiles=readProfiles(Uint8Array.from(bytes).buffer,city.streets.length)
}
const baked=new Roadbed(city)
for(const c of walks){
 const diff=baked.value(c.upper,c.i,c.t)-baked.value(c.lower,c.j,c.u)
 if(diff> -3.55&&diff<5.08)throw Error('Insufficient room at walk '+c.upper.index+' over '+c.lower.index+' gap '+diff)
}
const all=spans.map(c=>({c,gap:baked.value(c.upper,c.i,c.t)-baked.value(c.lower,c.j,c.u)})).sort((a,b)=>a.gap-b.gap)
const low=all.filter(x=>x.gap<(x.c.upper.kind<6?5.18:4.6))
const out=gzipSync(bytes,{level:9})
console.log(spans.length,'crossings,',low.length,'short,',city.profiles.size,'profiles,',out.length,'bytes')
for(const {c,gap} of low.slice(0,17))console.log(gap.toFixed(2),c.upper.index,c.upper.name,c.lower.index,c.lower.name,c.x.toFixed(),c.z.toFixed(),c.upper.kind,c.lower.kind)
const file='assets/grades.sgg'
if(process.argv.includes('--check')){
 if(!gunzipSync(readFileSync(file)).equals(gunzipSync(out)))throw Error('Bridge profiles disagree with atlas')
 console.log('Grade data verified')
}else writeFileSync(file,out)
