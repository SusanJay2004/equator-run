import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {newsprint,tearPage} from '../src/paperDrop'
import {scoreBeat,scoreStep,noteHz} from '../src/reelScore'
import {cueSheet,moonBar,moonTime} from '../src/marquee'
import {studioTrack,roofPoint,inPictureLane} from '../src/studioRoad'
import {likeness} from '../src/featureCast'
import {carShell} from '../src/models'

test('Paper fragments keep their exact registered image and unwind to the same cut',()=>{
 for(let i=0;i<3;i++){
  const b=newsprint(i),o=new T.Mesh(b.geometry())
  const p=o.geometry.attributes.position
  assert.equal(p.count,4*13*19)
  const uv=o.geometry.attributes.uv
  const take=()=>Array.from({length:p.count},(_,j)=>[p.getX(j),p.getY(j),p.getZ(j),uv.getX(j),uv.getY(j)])
  const original=take()
  for(const k of [-1,0,1]){
   tearPage(o,.574,k,true,1.211)
   const q=take()
   assert.ok(q.some(v=>v[2]<-6))
   assert.ok(q.every(v=>v.every(Number.isFinite)))
   assert.deepEqual(q.map(v=>v.slice(3)),original.map(v=>v.slice(3)))
   tearPage(o,2.223,k,true)
   tearPage(o,.574,k,true,1.211)
   assert.deepEqual(take(),q)
   tearPage(o,0,k,true)
   assert.deepEqual(take(),original)
  }
 }
})
test('Soundtrack timing follows each rooftop solo, with a playable instrument on every cue',()=>{
 const lead=['brass','voice','keys']
 for(const q of cueSheet(2)){
  const n=Math.round(q.t/scoreStep(2))
  assert.ok(Math.abs(q.t-n*scoreStep(2))<1e-9)
  assert.ok(scoreBeat(2,n).some(a=>a.part===lead[q.slot]))
 }
 assert.equal(moonTime,27*moonBar)
 for(let id=0;id<3;id++){
  const duration=id===2?moonTime:studioTrack(id).duration
  let voices=0
  for(let i=0;i<duration/scoreStep(id);i++){
   for(const tone of scoreBeat(id,i)){
    voices++
    assert.ok(Number.isFinite(noteHz(tone.note)))
    assert.ok(tone.level>0&&tone.level<.351&&tone.late>=0&&tone.span>0)
   }
  }
  assert.ok(voices>430)
 }
})
test('Closed street marks, high roof and car silhouettes stay aligned with the set',()=>{
 assert.ok(roofPoint.y>18.7335)
 for(const p of studioTrack(1).points)assert.ok(inPictureLane(p),'Outside closed set '+JSON.stringify(p))
 for(const person of ['fei','adi','lan','trumpet','piano','director'] as const){
  const head=likeness(person)
  assert.ok(head.boundingSphere&&head.boundingSphere.radius<.4&&head.boundingSphere.radius>.17,person+' head')
 }
 for(const hi of [false,true]){
  const b=carShell(12,0xef461c,hi).geometry()
  b.computeBoundingBox()
  assert.ok(b.boundingBox!.max.y>1.325&&b.boundingBox!.max.y<1.44)
 }
})
