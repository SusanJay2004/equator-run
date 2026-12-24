import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BayShow,invite,decodeBay} from '../src/bay'
import {dist,offset} from '../src/math'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {byId,landing} from '../src/sg/places'
import {coolers,counterHit,lime,refreshment} from '../src/sg/refreshments'
import {arena,apron,showTime} from '../src/sg/marinaShow'
import {seaLevel} from '../src/sg/ground'
import {invalidSpot} from '../src/sg/footing'
import {cleanProfile,readProfile} from '../src/save'
import {fleetSize} from '../src/constellations'
import {Vector3,PerspectiveCamera} from 'three'
import {applyFrame} from '../src/sg/follow'

const sim=new Island(loadCity()),f=sim.pavement
test('2070 / every counter on Fullerton Promenade is dry and reachable and the 5th stamp pays only once',()=>{
 let b=cleanProfile()
 const balance=b.money
 assert.equal(lime({money:1,quay:0},coolers[0]),undefined)
 for(const c of coolers){
  const mark=c.spot
  assert.ok(!f.wet(c.x,c.z,0))
  assert.ok(counterHit(c.x,.12,c.z))
  assert.ok(!invalidSpot(f.r.a,mark.x,.11,mark.z))
  assert.ok(sim.visit(landing(mark)))
  assert.equal(refreshment(sim.p),c)
  const order=lime(b,c)
  assert.equal(order?.items,c.j+1)
  assert.equal(order?.pay,c.j===4?600:0)
  b=readProfile(JSON.stringify(b))
 }
 assert.equal(b.quay,31)
 assert.equal(b.money,balance+583)
 assert.equal(lime(b,coolers[4])?.pay,0)
 assert.equal(b.money,balance+578)
})
test('2070 / water jets span the reservoir off the Merlion, without spraying the promenade',()=>{
 assert.ok(sim.visit(landing(byId('letters')!)))
 assert.ok(dist(sim.p,apron)<1)
 assert.equal(fleetSize,2400)
 for(let j=-26;j<=26;j++)for(const l of [0,1]){
  const p=offset(arena,arena.yaw,(1-l*15+9*(1-(j/26)**2))*.77*arena.span+7*arena.span,j*2.09*.77*arena.span)
  assert.ok(f.wet(p.x,p.z,seaLevel,true),JSON.stringify(p))
 }
})
test('2070 / the luminous letters remain in view during both lateral pans, even on narrow phones',()=>{
 const b=new BayShow({message:'你好 新加坡',cues:[{tick:1127,kind:2}]})
 assert.deepEqual(decodeBay(invite(b).slice(invite(b).indexOf('#'))),{message:b.message,cues:b.cues})
 for(const aspect of [390/844,1,1440/900,21/9]){
  const c=new PerspectiveCamera(60,aspect,.1,5000)
  for(const view of [0,1,2]){
   b.view=view
   for(let j=0;j<56;j++){
    b.seek(50+j/4)
    const frame=showTime(b,aspect)
    applyFrame(c,frame)
    c.updateMatrixWorld()
    assert.ok(frame.y>.6)
    for(const h of [54,89])for(const edge of [-59,59]){
     const p=offset(arena,arena.yaw,62*arena.span,edge*arena.span)
     const v=new Vector3(p.x,h*arena.span+arena.y,p.z).project(c)
     assert.ok(Math.abs(v.y)<.98&&Math.abs(v.x)<1&&v.z>0&&v.z<1,JSON.stringify({aspect,view,v}))
    }
   }
  }
 }
})
