import assert from 'node:assert/strict'
import {test} from 'node:test'
import {wrap,dist} from '../src/math'
import {modelsForSale} from '../src/motion'
import {line,box,Quarter,readDash} from '../src/quarter'
import {invalidSpot} from '../src/sg/footing'
import {Roadbed} from '../src/sg/roadbed'
import {Speedway,quarters} from '../src/sg/speedway'
import {loadCity} from '../tools/sg/read'

const a=loadCity(),r=new Roadbed(a)
for(let track=0;track<quarters.length;track++){
 const h=new Speedway(r,track)
 test(h.spec.en+' / both lanes clear at one metre intervals from pre-stage to overrun',()=>{
  assert.ok(h.pitch+1.25<h.spec.width-.32)
  for(let i=-21;i<=box+57;i++){
   const at=h.sample(i),last=h.sample(i-1)
   assert.ok(dist(at,last)<=1.001&&dist(at,last)>.992)
   assert.ok(Math.abs(at.y-last.y)<.031)
   assert.ok(Math.abs(wrap(h.sample(i+6).yaw-h.sample(i-6).yaw))<.062)
   assert.equal(h.blocks(at.x,at.y+5,at.z,1),false)
   for(const s of [-1,1])for(const m of [-1,0,1]){
    const p=h.sample(i,s*h.pitch+m*1.021)
    assert.equal(invalidSpot(a,p.x,p.y,p.z),false)
    const {d,road}=a.distanceToStreet(p.x,p.z,14,b=>b.name===h.spec.en)
    assert.ok(road&&d<=.5*road.width)
    assert.ok(h.blocks(p.x,p.y,p.z,0))
   }
  }
 })
 test(h.spec.en+' / 8 models × 4 tunes, invitations and photo-finish correspond to the same measured line',()=>{
  for(const model of modelsForSale)for(let power=0;power<4;power++){
   const q=new Quarter({model,power,finish:0,color:2},track)
   q.click(.395)
   for(let t=0;t<2500&&!q.completed;t++){
    q.update(1/47)
    if(q.phase==='launch'&&q.t>=.14||q.phase==='pull'&&q.a.optimum&&q.a.ratio>.879||q.phase==='stop'&&q.a.error>-1)q.click()
   }
   assert.ok(q.gold)
   const frame=q.replay(true)!
   assert.ok(dist(h.sample(frame.a,-h.pitch),h.sample(line,-h.pitch))<.023)
   assert.equal(readDash(q.invite)?.time,q.a.time)
  }
 })
}
