import assert from 'node:assert/strict'
import {test} from 'node:test'
import {loadCity} from '../tools/sg/read'
import {cleanProfile} from '../src/save'
import {Island} from '../src/sg/island'
import {Guidance} from '../src/sg/guidance'
import {landing} from '../src/sg/places'
import {NightCab,fareSites} from '../src/sg/life/nightCab'
import {awards} from '../src/sg/life/driveLog'
import {dist} from '../src/math'

const db=cleanProfile(),i=new Island(loadCity(),db),nav=new Guidance(i),p=i.p
const h={db,i,nav,note:()=>{}}

for(const [id,site] of fareSites.entries()){
 test('2070 / '+site.title+' · both destinations, side door and accurate receipt',()=>{
  for(const branch of [0,1] as const){
   const r=new NightCab(h,{kind:'cab',id})
   assert.ok(i.visit(landing(r.start)))
   r.begin()
   const a=r.trip
   assert.ok(dist(p,a.target)<26,'pickup '+site.title)
   const cash=db.money
   let travel=0
   for(let j=0;j<=branch+1;j++){
    const q=a.target
    assert.equal(nav.goal,r.goal)
    const plan=nav.route
    assert.ok(plan,'missing destination '+q.name)
    if(j){
     assert.ok(plan.walkOut<17,'last approach '+q.name+' '+plan.walkOut)
     travel+=plan.length
    }
    assert.ok(i.access.clear(q,5),'blocked bay '+q.name)
    assert.ok(Math.abs(i.pavement.wheel(q.x,q.z,q.y)-q.y)<.38,'height '+q.name)
    p.place(q)
    p.vx=11
    assert.match(a.stop(p),/21 km/)
    p.vx=0
    assert.ok(r.act('use'))
    assert.ok(r.freeze,'cannot board at '+q.name)
    let door=0,entry=0
    for(let z=0;z<401&&r.freeze&&!a.choosing&&!r.report;z++){
     r.step(1/30,i.input)
     const d=a.passenger(p)
     door=Math.max(door,i.door)
     if(d.duck>.1&&d.duck<.98)entry++
    }
    if(j===0){
     assert.ok(a.choosing)
     assert.equal(door,1)
     assert.ok(entry>6)
     assert.ok(r.choose(branch))
     assert.ok(!r.choose(branch))
    }
    if(j===branch+1){
     assert.equal(door,1)
     assert.ok(entry>6)
    }
   }
   assert.ok(r.receipt)
   const f=r.receipt
   assert.equal(f.rating,50)
   assert.equal(f.aligned,2+branch)
   assert.ok(f.first)
   assert.equal(f.base,Math.round(180+travel*.34+branch*160))
   assert.equal(db.money,cash+f.tip+f.base+280)
   assert.ok(r.report?.win)
   r.step(5,i.input)
   assert.equal(db.taxi,id*2+branch+1)
   assert.equal(a.receipt(db.cabs).first,false)
   r.release()
   assert.equal(i.door,0)
   assert.ok(!i.follow.kerb)
  }
 })
}
test('2070 / earn both collections from twelve separate tickets',()=>{
 assert.deepEqual(awards(db).slice(26,28),[true,true])
})
