import test from 'node:test'
import assert from 'node:assert/strict'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {inShape} from '../../src/sg/atlas'
import {flightLines} from '../Forge/flightLines'
import {RailArchive} from '../Forge/railCurve'

test('the 17 air taxis and 13 service craft follow closed lanes clear of the skyline',()=>{
 const a=loadCity(),h=new Harbour(a),rail=new RailArchive()
 flightLines(rail,h)
 let taxis=0,drones=0,minAltitude=Infinity,highest=0,intersections=0,sharp=0,where=''
 for(const g of rail.groups){
  if(g.label==='AirLink')taxis+=g.streams.length
  else if(g.label==='Courier')drones+=g.streams.length
  assert.ok(g.frames>=600&&g.frames<8192)
  assert.ok(g.bytes.length>26000)
  for(const row of g.streams){
   for(let i=0;i<row.length;i+=10){
    const next=(i+10)%row.length
    const dist=Math.hypot(...[0,1,2].map(j=>row[i+j]-row[next+j]))
    assert.ok(dist<434,g.label+' '+(dist/100).toFixed(2)+'m')
    const q=Math.abs([3,4,5,6].reduce((t,j)=>t+row[i+j]*row[next+j],0))
    const angle=Math.acos(Math.min(q,1))*360/Math.PI
    if(angle>sharp){
     sharp=angle
     where=g.label+' '+[0,1,2].map(k=>Math.round(row[i+k]/100)).join(' ')
    }
    if(i%60)continue
    const x=row[i+1]/100,y=row[i+2]/100,z=-row[i]/100
    minAltitude=Math.min(minAltitude,y-a.height.y(x,z));highest=Math.max(highest,y)
    const span=g.label==='Courier'?1.2:5.6
    for(const [m,n] of [[0,0],[span,0],[-span,0],[0,span],[0,-span]]){
     const u=x+m,v=z+n
     if(a.cell(u,v).towers.some(q=>a.height.y(u,v)+q.h+1.56>y&&inShape(u,v,q)))intersections++
    }
   }
  }
 }
 assert.equal(taxis,17)
 assert.equal(drones,13)
 assert.equal(intersections,0)
 assert.ok(sharp<17.77,where+' yaw '+sharp.toFixed(2))
 assert.ok(minAltitude>11)
 assert.ok(highest>203)
})
