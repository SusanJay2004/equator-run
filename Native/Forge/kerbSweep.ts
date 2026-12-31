// Exercise the real approach and exit planner in ordinary traffic. A blocked
// doorway is a valid result. Do not count a street with no cars as a success.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {dist} from '../../src/math'
import {newRun} from '../../src/sg/book'
import {places,landing} from '../../src/sg/places'
import {atMotor,sideOf,Takeover} from '../../src/sg/takeover'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'

const dir=join(process.env.EQUATOR_CONTENT||join(process.env.EQUATOR_WORK!,'..','Equator','Content'),'IsleData')
const game=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
const {i}=game,{p}=i
const stops=places.filter(point=>point.mode==='car'||point.mode==='foot')
const idle={gas:0,steer:0,view:0,lift:0,strafe:0,jump:false,brake:false,boost:false}
const models=new Set<number>(),tested=new Set<number>()
const side=()=>({standing:0,selected:0,planned:0,blocked:0})
const left=side(),right=side()
let cars=0,streets=0
try{
 i.quality=3
 i.sky.setTime('hold',15)
 for(const spot of stops){
  assert.ok(game.enter({...landing(spot),mode:'foot'}),'on foot at '+spot.id)
  const seen=new Set<number>()
  for(let tick=0;tick<=540;tick++){
   i.advance(idle,1/60,true,false)
   if(tick%90!==0)continue
   const base=p.pose()
   for(const c of i.traffic.cars){
    if(c.model===8||Math.abs(c.speed)>4.85||dist(c,p)>249||seen.has(c.id))continue
    seen.add(c.id)
    models.add(c.model)
    for(const sign of [1,-1]){
     const totals=sign>0?right:left
     const at=i.access.stand(atMotor(c,sign*(c.width+.604),.39),c.y,.269,i.trafficNow)
     if(!at)continue
     totals.standing++
     p.place({...at,yaw:c.yaw-sign*1.427})
     const {damage,speed,desired}=c,slide=c.slide&&{...c.slide}
     try{
      if(i.nearest()!==c)continue
      totals.selected++
      const action=Takeover.plan(i,c)
      const label=[spot.id,c.id,c.model,sign].join('/')
      if(action){
       assert.ok(c.held&&c.speed===0,label)
       assert.ok(sideOf(c,action.landing)>c.width,label)
       if(action.opposite)assert.ok(sideOf(c,action.opposite)<-c.width,label)
       for(const pos of [...action.path,action.landing]){
        assert.ok(Number.isFinite(pos.x+pos.y+pos.z),label)
       }
       action.release(i,false)
       tested.add(c.model)
       totals.planned++
      }else totals.blocked++
      assert.ok(!c.held&&c.damage===damage,label)
     }finally{
      c.speed=speed
      c.desired=desired
      if(c.slide&&slide)Object.assign(c.slide,slide)
      p.place(base)
     }
    }
   }
  }
  cars+=seen.size
  if(seen.size)streets++
  console.log(spot.id,seen.size)
 }
 for(const t of [right,left]){
  assert.equal(t.selected,t.planned+t.blocked)
  assert.ok(t.planned>0&&t.selected<=t.standing&&t.standing<=cars)
 }
 const sorted=(s:Set<number>)=>[...s].sort((a,b)=>a-b)
 console.log(JSON.stringify({map:stops.length,streets,cars,models:sorted(models),tested:sorted(tested),right,left}))
}finally{game.dispose()}
