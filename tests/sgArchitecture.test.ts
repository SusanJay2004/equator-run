import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {houseKind} from '../src/sg/district'
import {scheme} from '../src/sg/spires'
import {isExchange} from '../src/sg/robinsonPlan'
import {massingStyle,streetWall,roofLine,cladding,styles} from '../src/sg/architecture'
import {addresses} from '../src/sg/doorways'
import {thresholds} from '../src/sg/portico'
import type {Lettering} from '../src/sg/wordmarks'
import {type Tower} from '../src/sg/atlas'

const a=loadCity()
test('street elevations stay deterministic and keep landmarks, party walls and surveyed arcades',()=>{
 const counts=new Map<string,number>()
 const perForm=new Map<number,Set<string>>()
 let mapped=0
 for(const t of a.towers){
  const style=massingStyle(t)
  if(houseKind(t)||t.arcade===1||scheme(t)||isExchange(t.id)||t.h-t.base<5.45)assert.equal(style,'plain',String(t.id))
  if(style==='plain')continue
  assert.equal(style,massingStyle({...t}))
  let groups=perForm.get(t.form)
  if(!groups)perForm.set(t.form,groups=new Set())
  groups.add(style)
  counts.set(style,(counts.get(style)||0)+1)
  mapped++
 }
 console.log('eligible building shells',mapped,Object.fromEntries(counts))
 assert.ok(mapped>66000)
 for(const [kind,min] of [[1,3],[2,4],[3,4],[4,2],[5,2],[6,2]])assert.ok(perForm.get(kind)!.size>=min,'family '+kind)
 for(const s of styles)if(s!=='plain')assert.ok((counts.get(s)||0)>12,s)
})
test('elevations have bounded geometry and clear the vehicle and door zones',()=>{
 const checked=new Set<string>()
 let highest=0,total=0
 for(const t of a.towers){
  const style=massingStyle(t)
  if(style==='plain'||checked.has(style)||t.h-t.base<(t.form===1?6:14))continue
  const b=new Batch(),leaves=new Batch(),v=t.h-t.base
  streetWall(b,leaves,t,style,25,v)
  if(!b.count)continue
  checked.add(style);total+=b.count+leaves.count
  highest=Math.max(highest,b.count+leaves.count)
  for(const part of [b,leaves]){
   if(!part.count)continue
   const p=part.pack(true)
   assert.ok(p.coords.every(Number.isFinite))
   assert.ok(p.indices.every(i=>i*5<p.coords.length))
   assert.ok(t.base+p.bounds![0][1]>=2.68,style+' below lintel '+[t.id,t.base,p.bounds![0][1]])
   assert.ok(p.bounds![1][1]<v+4.21,style+' above parapet')
   assert.ok(Math.max(-p.bounds![0][0],p.bounds![1][0])<13.85,style+' outside its bay')
   assert.ok(p.bounds![0][2]>-4.5,style+' overhang')
  }
 }
 assert.ok(checked.size>=styles.length-2,'distinct wall profiles '+[...checked])
 console.log('street wall triangles',total,highest)
 assert.ok(total/checked.size<1200)
})
test('house numbers read from left to right when standing in the street',()=>{
 const styles=new Set<string>()
 for(const t of a.towers){
  if(t.form>2||t.part||t.base||t.arcade||t.h<6.24)continue
  const style=massingStyle(t)
  if(style==='plain'||styles.has(style))continue
  const d=addresses(a,t).find(d=>d.kind==='residence'&&d.title.at(-1)!==d.title.at(-2))
  if(!d)continue
  const labels:{letter:string;x:number}[]=[]
  const w={name(b:Batch,letter:string,x:number){labels.push({letter,x})}} as unknown as Lettering
  const b=new Batch()
  thresholds(b,new Batch(),w,d)
  const number=labels.filter(q=>/^\d$/.test(q.letter)).sort((a,b)=>b.x-a.x).map(q=>q.letter).join('')
  assert.equal(number,d.title.slice(-2),d.title)
  assert.equal(d.style,style)
  assert.ok(b.count>50&&b.count<1600)
  styles.add(style)
 }
 assert.ok(styles.size>=9)
})
test('small houses have domestic cladding and hipped roofs, not retail display glass',()=>{
 const t=a.towers.find(q=>q.id===451913159) as Tower
 assert.ok(t)
 const style=massingStyle(t)
 assert.notEqual(style,'plain')
 const surface=cladding(t,style,0xdab2b2)
 assert.ok(surface.kind!==121)
 const found=new Set<string>()
 for(const q of a.towers){
  if(q.form!==1||q.part||q.base||q.h<6)continue
  const name=massingStyle(q)
  if(name==='plain'||found.has(name))continue
  const b=new Batch()
  if(!roofLine(b,q,name,15,9))continue
  assert.ok(b.count>5&&b.count<240)
  assert.ok(b.pack(true).bounds![1][1]<5.4)
  found.add(name)
 }
 assert.ok(found.size>=3)
})
