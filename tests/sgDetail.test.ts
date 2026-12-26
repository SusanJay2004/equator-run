import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trafficDetail} from '../src/sg/fleet'
import {RigidHistory} from '../src/sg/rigidHistory'
import {Matrix4} from 'three'

test('cars on a parallel lane stay in one detail band at each boundary',()=>{
 for(let q=0;q<4;q++){
  const close=[12,19,33,48][q],far=[38,61,108,155][q]
  for(const [limit,near,away] of [[close,0,1],[far,1,2]]){
   for(const last of [away,near]){
    let level=last
    for(let k=0;k<150;k++){
     level=trafficDetail(limit*(1+.059*Math.sin(k*.42)),q,level)
     assert.equal(level,last)
    }
   }
   assert.equal(trafficDetail(limit*.81,q,away),near)
   assert.equal(trafficDetail(limit*1.23,q,near),away)
  }
  assert.equal(trafficDetail(3,q,2),0)
  assert.equal(trafficDetail(300,q,0),2)
 }
})
test('vehicle reprojection never mixes an old topology into a different mesh',()=>{
 const history=new RigidHistory()
 const key={},pose=new Matrix4()
 for(const [detail,expected] of [[1,2],[1,1],[0,2],[0,1],[2,2],[2,1]]){
  history.begin()
  assert.equal(history.mark(key,pose,detail),expected)
 }
 history.begin()
 assert.ok(history.mark(key,pose.makeTranslation(1,0,0),2)>2)
 history.dispose()
})
