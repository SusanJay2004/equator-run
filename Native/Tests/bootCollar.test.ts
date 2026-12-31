import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Cut,B,C} from '../../src/sg/cut'
import {footwear} from '../../src/sg/trousers'
import {smooth} from '../../src/math'

test('boot collar turns with the calf while a deep pull leaves the sole on the road',()=>{
 for(const id of [0,1,2,3]){
  const suit=new Cut(id)
  for(const side of [-1,1])footwear(suit,side)
  const g=suit.bind(),p=g.getAttribute('position'),code=g.getAttribute('surface')
  const j=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight')
  let rim=0,fixed=0,max=0
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k),z=p.getZ(k),foot=x>0?B.ankleR:B.ankleL
   assert.equal(j.getX(k),foot)
   assert.ok(Math.abs(w.getX(k)+w.getY(k)-1)<1e-6)
   if(code.getX(k)===C.sole||y<.055||z<-.148){
    assert.equal(w.getX(k),1)
    fixed++
   }
   if(y>.159&&z>-.061){
    // Separation at the same point on the trouser in a 70 degree bend.
    const tibia=j.getY(k)===foot-1?w.getY(k):0
    const d=2*Math.sin(35*Math.PI/180)*Math.hypot(y-suit.ankle,z-.006)
    max=Math.max(max,Math.abs(tibia-smooth(.063,.196,y))*d)
    rim++
   }
  }
  g.dispose()
  assert.ok(rim>200&&fixed>200)
  assert.ok(max<.003,'boot to calf drift in metres '+max+' for '+id)
 }
})
