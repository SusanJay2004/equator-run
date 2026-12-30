import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../Forge/paper'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {poolTiles,liquid,windowPane,printTag} from '../Sim/finishes'
import {lip} from '../../src/sg/skyPath'
import {waterLine} from '../../src/sg/venues/basin'
import {skyPool} from '../../src/sg/highTide'

test('every pool has a distinct transparent surface and an open tiled lining at the measured level',()=>{
 const h=new Harbour(loadCity())
 const layers:{y:number;kind:number;mat:number}[]=[]
 const seen=new Set<number>(),cargo=new Set<number>(),quays=new Set<number>()
 h.city.acts.forEach((v,j)=>{
  const packet=h.draw({group:'site',key:'site_'+j,x:v.x,z:v.z,side:v.r,weight:1})
  for(const {batch,material,layer} of packet.surfaces){
   const t=batch.tags[3]
   // A surface code is scoped to its layer. City 198 is apron concrete,
   // while a layer 9 pane must always retain its transparent material.
   if(layer===9&&t===windowPane)assert.equal(material,4)
   if(t===242){
    assert.equal(layer,0)
    assert.equal(material,0)
    assert.ok(v.x< -23700&&v.z>3500&&v.z<5500)
    quays.add(j)
   }
   if(t===240||t===241){
    assert.equal(material,0);assert.equal(layer,0)
    cargo.add(t)
    for(let n=3;n<batch.tags.length;n+=4){
     const code=batch.tags[n]
     if(code!==240&&code!==241)throw Error('mixed cargo finish '+code)
    }
   }
   if(material===6){
    assert.ok(t>=printTag&&t<printTag+10)
    for(let i=3;i<batch.coords.length;i+=5)for(let k=0;k<2;k++){
     const x=batch.coords[i+k]
     assert.ok(x>=0&&x<=1,JSON.stringify({t,x,j}))
    }
   }
   if(material===6||layer===9&&t===windowPane)seen.add(t)
   if(layer!==11||t!==poolTiles&&t!==liquid)continue
   const b=batch.coords,idx=batch.indices
   for(let k=0;k<idx.length;k+=3){
    const a=b[5*idx[k]+1],e=b[5*idx[k+1]+1],d=b[5*idx[k+2]+1]
    if(t===liquid)assert.ok(Math.abs(a-e)+Math.abs(d-e)<.0001)
    if(t===poolTiles)assert.ok(![lip,waterLine,skyPool.y].some(level=>[a,e,d].every(n=>Math.abs(n-level)<.0003)),'no opaque lid')
   }
   layers.push({mat:material,kind:t,y:Math.max(...Array.from(b).filter((_,i)=>i%5===1))})
  }
 })
 assert.deepEqual([...cargo].sort(),[240,241])
 assert.equal(quays.size,16,'all eight yards and all eight berths share their own concrete finish')
 assert.equal(layers.length,10)
 for(const [kind,mat] of [[liquid,4],[poolTiles,0]]){
  const faces=layers.filter(q=>q.kind===kind)
  assert.equal(faces.length,5)
  for(const a of [waterLine,lip,skyPool.y])assert.equal(faces.filter(q=>q.mat===mat&&Math.abs(q.y-a)<.0002).length,a===waterLine?3:1)
 }
 for(const t of [windowPane,...Array.from({length:10},(_,i)=>printTag+i)])assert.ok(seen.has(t),'surface tag '+t)
})
