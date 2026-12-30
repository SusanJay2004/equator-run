import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {F} from '../../src/sg/fabric'
import {rampX,walkY} from '../../src/sg/gatewayRoute'

test('Sentosa gateway plants grow in recessed beds with a continuous non-emissive coping',()=>{
 const h=new Harbour(loadCity())
 const id=h.city.acts.findIndex(t=>t.x===-3175&&t.z===2799)
 assert.ok(id>=0)
 const t=h.city.acts[id]
 const g=h.draw({key:'site_'+id,x:t.x,z:t.z,side:t.r,weight:1,group:'site'})
 let count=0
 for(let j=0;j<14;j++)for(const side of [-1,1]){
  const z=3001+j*3.628,y=walkY(z),x=rampX(z)+side*8.866
  const led=new Set<number>(),lip=new Set<number>(),bed=new Set<number>()
  for(const a of g.surfaces){
   const {coords,tags}=a.batch
   for(let i=0,v=3;i<coords.length;i+=5,v+=4){
    if(Math.abs(coords[i+2]-z)>1.588||Math.abs(coords[i]-x)>1.588)continue
    const X=coords[i]-x,Y=coords[i+1]-y,Z=coords[i+2]-z,r=Math.hypot(X,Z)
    if(r>1.562||Y<.38||Y>.72)continue
    const k=Math.round(Math.atan2(X,Z)*100)
    if(r<1.4&&tags[v]===F.led)led.add(k)
    if(r>1.425&&tags[v]===F.stone&&Y>.57)lip.add(k)
    if(r>1.16&&r<1.385&&tags[v]===F.mulch&&Y>.473&&Y<.546)bed.add(k)
   }
  }
  assert.equal(led.size,0,'glowing face inside pot '+j)
  assert.ok(lip.size>=24&&bed.size>=24,'unsealed pot '+j+' '+side+': '+[lip.size,bed.size])
  count++
 }
 assert.equal(count,28)
})
