// Run from the source root with node --import tsx tools/sg/contactSweep.ts.
// The Windows driver normally advances at 60 Hz. Other rates here stress the
// contact sweep in isolation. Neither rendering nor player saves are involved.
import assert from 'node:assert/strict'
import {dist,offset,type Pose} from '../../src/math'
import {neutral} from '../../src/motion'
import {boundsOf} from '../../src/sg/access'
import {kg,separation} from '../../src/sg/impulse'
import {Island,goldenShoe,type Parked} from '../../src/sg/island'
import {type Walker} from '../../src/sg/parade'
import {Commuter,type Body} from '../../src/sg/traffic'
import {loadCity} from './read'

const coast=neutral()
const modes=[true,false] // free play and the restricted street controls used on shift
const rates=[30,60,120]
const radians=(degrees:number)=>Math.PI*degrees/180
const models=[1,2,4,5,6,7,8,14,15,16,17]
const parkedModels=Array.from({length:18},(_,index)=>index)

function reset(i:Island,model=5,start:typeof goldenShoe&{y?:number}=goldenShoe){
 assert(i.visit({point:start,yaw:start.yaw,mode:'car',model,y:start.y}))
 i.others.length=i.parked.length=0
 i.street.clear();i.crowd.clear();i.traffic.clear()
 i.street.hosts=new Set()
 i.p.invuln=0
}

function launch(i:Island,speed:number){
 const p=i.p
 p.speed=speed
 p.vx=speed*Math.sin(p.yaw);p.vz=-speed*Math.cos(p.yaw)
}

function gap(a:Body,b:Body,angle:number){
 return a.half+Math.abs(Math.cos(angle))*b.half+Math.abs(Math.sin(angle))*b.width
}

function road(i:Island,p:Pose,reach:number,side:number){
 const at=offset(p,p.yaw,reach,side)
 return {...at,y:i.pavement.at(at.x,at.z,p.y,.53),yaw:p.yaw}
}

function observe(i:Island,target:Pose,model:number,hz:number,seconds:number,free:boolean,traffic?:Commuter){
 const from={x:target.x,z:target.z},steps=Math.round(hz*seconds),p=i.p
 let depth=0,move=0,contact:number|undefined
 assert(!separation(p.body(),boundsOf(target,model)))
 for(let j=0;j<steps;j++){
  const before=traffic?.speed
  i.advance(coast,1/hz,true,free)
  if(traffic?.slide&&contact===undefined)contact=before
  const overlap=separation(p.body(),traffic??boundsOf(target,model))
  depth=Math.max(depth,overlap?.push??0)
  move=Math.max(move,dist(from,target))
  assert(Number.isFinite(p.x+p.y+p.z+p.yaw+target.x+target.y+target.z+target.yaw+depth))
 }
 return {depth,move,contact,steps}
}

function stationary(){
 const i=new Island(loadCity()),p=i.p
 i.population=i.trafficScale=0
 let pairs=0,frames=0,maxDepth=0,maxModeDelta=0
 const data=[]
 for(const model of parkedModels)for(const speed of [7,16,28])for(const hz of rates)
 for(const angle of [0,15,45,90])for(const side of [-.63,0,.63]){
  const moves=modes.map(free=>{
   reset(i)
   const from=p.pose(),turn=radians(angle)
   const reach=gap(p.body(),boundsOf(from,model),turn)+1.18
   const v:Parked={...road(i,from,reach,side),yaw:from.yaw+turn,mode:'car',
    model,durability:100,color:0,power:0,id:120,boost:100}
   i.parked.push(v);i.sync(false);i.follow.set(p.yaw,0)
   launch(i,speed)
   const run=observe(i,v,model,hz,1.4,free)
   frames+=run.steps
   maxDepth=Math.max(maxDepth,run.depth)
   assert(run.move>.005&&run.depth<.071,JSON.stringify({model,speed,hz,angle,side,free,run}))
   return run.move
  })
  pairs++
  maxModeDelta=Math.max(maxModeDelta,Math.abs(moves[0]-moves[1]))
  if(hz===60&&angle===0&&side===0)data.push({model,kg:kg(model),kmh:+(speed*3.6).toFixed(1),metres:+moves[1].toFixed(3)})
 }
 assert(maxModeDelta<.05,'Compare free and restricted contacts')
 console.table(data)
 console.log('Stationary',{pairs,runs:pairs*2,frames,maxDepth,maxModeDelta})
}

// Replay on the same routes without advancing a later case's route cursor,
// stop list or branch generator when the preceding one runs out of road.
function copy<T extends object>(v:T):T{return Object.assign(Object.create(Object.getPrototypeOf(v)),v)}
function onCourse(t:Commuter){
 const r=copy(t.route)
 r.points=t.route.points.map(x=>({...x}))
 r.stops=t.route.stops.map(s=>({...s}))
 Object.assign(r,{rng:copy(t.route.rng)})
 const c=new Commuter(t.id,r,t.model,t.color)
 c.speed=5;c.lifetime=1.5
 return c
}

function inTraffic(){
 const i=new Island(loadCity()),p=i.p
 i.population=0;i.trafficScale=1.66
 const samples=new Map<number,Commuter[]>()
 for(let pass=0;pass<72;pass++){
  reset(i);i.populate()
  for(const c of i.traffic.cars){
   if(!models.includes(c.model)||c.route.done||c.route.limit-c.route.progress<16||!i.access.clear(c,c.model))continue
   const list=samples.get(c.model)??[]
   if(list.length===4||list.some(t=>dist(t,c)<21))continue
   list.push(c);samples.set(c.model,list)
  }
  if(models.every(k=>samples.get(k)?.length===4))break
 }
 assert(models.every(k=>samples.get(k)?.length===4),'Expected four distinct sites for each traffic model')
 i.trafficScale=0
 let runs=0,frames=0,rejected=0,rolling=0,maxDepth=0
 for(const list of samples.values())for(const t of list)for(const speed of [11,21,29])for(const hz of [30,60])
 for(const angle of [0,30,90,180])for(const side of [0,.54])for(const free of modes){
  const c=onCourse(t),turn=radians(angle),yaw=c.yaw+turn
  const reach=gap(boundsOf(c,5),c,turn)+.85
  const spot=road(i,{x:c.x,y:c.y,z:c.z,yaw},-reach,side)
  if(!i.access.clear(spot,5)||Math.abs(spot.y-c.y)>.71){rejected++;continue}
  reset(i,5,spot)
  if(dist(p,spot)>.01){rejected++;continue}
  p.place(spot);i.sync(false);i.populate()
  i.traffic.cars.splice(0,i.traffic.cars.length,c)
  launch(i,speed)
  const run=observe(i,c,c.model,hz,1.25,free,c)
  assert(run.contact!==undefined&&run.depth<.071&&i.traffic.cars.includes(c),
   JSON.stringify({model:c.model,id:c.id,speed,hz,angle,side,free,run}))
  if(run.contact>.5)rolling++
  maxDepth=Math.max(maxDepth,run.depth)
  frames+=run.steps;runs++
 }
 assert(runs>0&&rolling>0&&rejected<runs/10)
 console.log('Traffic',{models:samples.size,runs,rejected,rolling,frames,maxDepth})
}

function people(){
 const i=new Island(loadCity()),p=i.p
 i.population=i.trafficScale=0
 let runs=0,frames=0,light=0,frontal=0,taxi=0
 for(const model of [9,5])for(const hz of rates)for(const speed of [4.2,6.27,8.3,13,19.6,29.1])
 for(const ahead of [.48,1.41,2.26,3.12]){
  const lanes=model===9?[.08,.27,.31,.43,.5,.566,.6,.71]:[.08,.52,.94]
  for(const side of [0,...lanes.flatMap(x=>[x,-x])]){
   const pair=modes.map(free=>{
    reset(i,model)
    const w:Walker={...road(i,p,p.body().half+ahead,side),yaw:p.yaw+Math.PI,seed:814,phase:0,speed:0,look:0}
    i.street.hosts=new Set([[w]])
    i.sync(false);i.follow.set(p.yaw,0)
    let fell=false,reports=0,remarks=0
    i.street.report=()=>{reports++}
    i.street.remark=()=>{remarks++}
    launch(i,speed)
    for(let j=0;j<Math.ceil(1.26*hz);j++){
     i.advance(coast,1/hz,true,free)
     if(w.response?.kind==='fall')fell=true
     assert(Number.isFinite(w.x+w.y+w.z+p.x+p.y+p.z))
     frames++
    }
    const label=JSON.stringify({model,hz,speed,ahead,side,free,fell,reports,remarks})
    if(Math.abs(side)<=.08){assert(fell,label);frontal++}
    if(model===5){assert(fell,label);taxi++}
    if(model===9&&speed<9&&Math.abs(side)>=.5&&Math.abs(side)<=.6){
     assert(!fell&&remarks===1&&reports===0,label);light++
    }
    assert(remarks<=1&&(!free?reports===0:!fell||reports>0),label)
    runs++
    return fell
   })
   assert.equal(pair[0],pair[1],'Free play and restricted input should agree on the impact')
  }
 }
 console.log('Pedestrians',{runs,frames,light,frontal,taxi})
}

stationary()
inTraffic()
people()
