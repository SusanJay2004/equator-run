import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Network} from '../src/sg/network'
import {Roadbed} from '../src/sg/roadbed'
import {Signals,aspect} from '../src/sg/traffic'
import {approaches,plateAt} from '../src/sg/junctions'
import {onLane,axisSignal} from '../src/sg/avenues'
import {mappedPlates} from '../src/sg/wordmarks'
import {crossNow} from '../src/sg/pedestrians'
import {cellSide as side} from '../src/sg/atlas'

const a=loadCity(),r=new Roadbed(a),plates=new Set(mappedPlates(a))
const lights=new Signals(new Network(r))
function nearby(x:number,z:number){
 const left=Math.floor(x/side)*side,top=Math.floor(z/side)*side
 const result:ReturnType<typeof approaches>=[]
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
  result.push(...approaches(r,{x:left+u*side,z:top+v*side,side}))
 }
 return result.filter(j=>Math.hypot(x-j.x,z-j.z)<15&&j.rank)
}
test('2070 / crossing rows cannot delete the transverse mast or the actual street name',()=>{
 assert.ok(plates.size>1400)
 for(const [x,z,other] of [[-355,794.4,'McCallum Street'],[-244.8,617.5,'Boon Tat Street']] as const){
  const near=nearby(x,z)
  for(const name of ['Robinson Road',other]){
   const row=near.find(j=>j.road.name===name)
   assert.ok(row,name)
   assert.equal(plateAt(r,row,plates),name===other?'Robinson Road':other)
   assert.ok(row.poles.length>0)
   if(name!==other)assert.ok(row.poles.some(p=>p.long))
   for(const p of row.poles){
    assert.ok(Math.cos(p.yaw-row.yaw)>.999)
    assert.ok(!onLane(r,p.x,p.z,.31,row.road))
    assert.equal(axisSignal(p.yaw),name!==other)
   }
   const s=r.section(row.road,row.x,row.z)
   assert.ok(lights.get(row.road).some(f=>Math.abs(f.chain-s.s)<.02&&f.phase===(name===other?23:0)))
  }
 }
})
test('2070 / the crossing directions share a protected phase including clearance',()=>{
 for(let j=0;j<4600;j++){
  const t=j/100
  assert.ok(aspect(t,0)===2||aspect(t,23)===2)
  for(const offset of [0,23]){
   if(crossNow(t,offset,16,1.56)){
    assert.equal(aspect(t,offset),2)
    assert.equal(aspect(t+16/1.56,offset),2)
   }
  }
 }
})
test('2070 / masts constructed by adjacent sectors stay off carriageways',()=>{
 const masts:{x:number;z:number}[]=[]
 for(let u=-3;u<2;u++)for(let v=0;v<6;v++){
  const sites=approaches(r,{x:u*side,z:v*side,side})
  for(const j of sites)for(const p of j.poles){
   const transverse=Math.abs((p.x-j.x)*Math.cos(j.yaw)+(p.z-j.z)*Math.sin(j.yaw))
   assert.ok(transverse>j.road.width*.5+.62&&!onLane(r,p.x,p.z,.31,j.road))
   assert.ok(!masts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.38),j.road.name)
   masts.push(p)
  }
 }
 assert.ok(masts.length>160)
})
