import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver,fixed} from '../Sim/driver'
import {SceneProps} from '../Sim/sceneProps'
import {station,stationAt} from '../Sim/excursion'
import {visit} from '../Sim/itinerary'
import {tickets} from '../Sim/passenger'
import {Ceramics,Kitchen,Receipt} from '../Sim/craft'
import {request} from '../Sim/wire'
import {postcards,bazaarMenus} from '../../src/sg/islandGuide'
import {plates} from '../../src/nightMenu'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function sample(g:Driver){
 const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
 g.tour!.compose(f,1/60);s.frame(g)
 assert.ok([...f.lens,...s.pieces,...s.lamps].every(Number.isFinite))
 assert.ok(g.tour!.status().label)
 return s
}
test('Sentosa guide. Nine stamp sites and eight market dishes pay the completion bonuses once',()=>{
 const g=depot(),db=g.save.profile,start=db.money
 try{
  const all=[...postcards,...bazaarMenus]
  for(const {spot} of all){
   assert.ok(visit(g,spot),spot.title)
   assert.equal(stationAt(g)?.id,spot.id)
   const t=tickets(g,station(spot.id)!).rows[0].go()
   assert.ok(t instanceof Receipt)
   assert.ok(g.board(t));sample(g)
   g.key('E')
  }
  assert.equal(db.money,start+8*90+1280+760-bazaarMenus.reduce((s,t)=>s+t.price,0))
  assert.equal(db.flavors,255);assert.equal(db.passport,511)
  assert.ok(g.nourished>200)
  const before=db.money
  const t=tickets(g,postcards[0].spot).rows[0].go()
  assert.ok(t instanceof Receipt)
  g.board(t);g.key('E')
  assert.equal(db.money,before)
 }finally{g.dispose()}
})
test('Koon Seng Road. Three mosaics are solved solely with select, move and rotate. Undo, preview and hints preserve the pieces',()=>{
 const g=depot(),db=g.save.profile,start=db.money
 try{
  const door=station('peony')!
  assert.ok(visit(g,door))
  for(let j=0;j<3;j++){
   const t=tickets(g,door).rows[j].go()
   assert.ok(t instanceof Ceramics)
   assert.ok(g.board(t))
   const a=t.art
   g.key('V');assert.ok(a.peek)
   g.key('V');g.key('J')
   assert.ok(a.suggested)
   assert.ok(sample(g).pieces.length>12*a.cells.length)
   const origin=a.cells.slice()
   g.key('E');g.key('Right');g.key('E')
   g.key('X');if(j===0)g.key('X')
   assert.deepEqual(a.cells,origin)
   for(let i=0;i<150&&!a.done;i++){
    g.key('J')
    if(a.mate===a.hint)g.key('Q')
    else{
     const n=a.m.n,target=a.mate
     g.key('E')
     for(let k=0;k<n&&a.cursor%n!==target%n;k++)g.key('Right')
     for(let k=0;k<n&&a.cursor!==target;k++)g.key('Down')
     assert.equal(a.cursor,target);g.key('E')
    }
   }
   assert.ok(a.done)
   assert.equal(a.q.solved,1);g.key('E')
   assert.ok(!g.tour)
  }
  assert.equal(db.money,start+380+680+1080)
 }finally{g.dispose()}
})
test('Old Airport Road. Six dishes, three burners and no double payment at end of kitchen service',()=>{
 const g=depot(),db=g.save.profile,start=db.money
 try{
  const door=station('hawker')!
  assert.ok(visit(g,door))
  for(let i=0;i<6;i++){
   const t=tickets(g,door).rows[i].go()
   assert.ok(t instanceof Receipt)
   assert.ok(g.board(t));sample(g);g.key('E')
  }
  assert.equal(db.money,start+860-plates.reduce((sum,t)=>sum+t[2],0))
  assert.equal(db.night.tastes,63)
  for(let i=0;i<6;i++){
   const t=tickets(g,door).rows[6+i].go()
   assert.ok(t instanceof Kitchen)
   assert.ok(g.board(t));g.key('Space')
   const before=db.money,s=t.service
   for(let j=0;j<3000&&!t.finished;j++){
    s.stations.forEach((q,n)=>{if(q.center)g.key(String(1+n))})
    t.step(g.input(0),fixed)
    if(j%717===0)sample(g)
   }
   assert.ok(t.finished&&s.paid&&s.served>=14)
   assert.equal(db.night.best[i],s.score)
   assert.equal(db.money,before+s.pay)
   assert.equal(s.settle(db.night),0)
   g.key('E')
  }
 }finally{g.dispose()}
})

import {quayCounters} from '../../src/sg/quayCounters'
test('a meal on the waterfront has a clear approach and never advances the island passport',()=>{
 const g=depot(),db=g.save.profile
 try{
  db.money=970
  const ids=new Set<string>()
  for(const {spot,dish} of quayCounters){
   assert.ok(visit(g,spot),spot.id)
   assert.equal(stationAt(g)?.id,spot.id)
   const p=g.i.p
   assert.ok(Math.hypot(p.x-spot.x,p.z-spot.z)<1.69)
   assert.ok(g.i.mesh.bump(p.x,p.y,p.z,.284,.176,1.596,false).push<.09)
   const door=station(spot.id)!
   assert.equal(door.id,spot.id)
   const before=db.money
   const part=tickets(g,door).rows[0].go()
   assert.ok(part instanceof Receipt)
   assert.ok(g.board(part));sample(g)
   assert.equal(db.money,before-dish.price)
   assert.equal(db.flavors,0)
   assert.equal(db.night.tastes,0)
   g.key('E')
   assert.equal(stationAt(g)?.id,spot.id)
   ids.add(spot.id)
  }
  assert.equal(ids.size,quayCounters.length)
  assert.ok(ids.size>24)
  db.money=0
  const part=tickets(g,stationAt(g)!).rows[0].go()
  assert.ok(part instanceof Receipt)
  assert.ok(g.board(part));sample(g)
  assert.equal(db.money,0)
  assert.match(part.status().body??'',/余额/)
 }finally{g.index.close()}
})

test('both shoulder distances keep the lens outside the tiled kiosk and the two front uprights',()=>{
 const g=depot(),{follow,p}=g.i
 try{
  const failures:string[]=[]
  for(const {spot,width} of quayCounters){
   assert.ok(visit(g,spot),spot.id)
   assert.ok(typeof spot.yaw==='number'&&Number.isFinite(spot.yaw),spot.id+' needs a counter facing')
   const s=Math.sin(spot.yaw),c=Math.cos(spot.yaw)
   let clear=0
   for(const mode of [0,1])for(let k=0;k<72;k++){
    follow.set(spot.yaw+Math.PI*k/36,mode)
    follow.frame(g.camera,p,1/60)
    const eye=g.camera.position,dx=eye.x-spot.x,dz=eye.z-spot.z
    const x=Math.abs(dx*c+dz*s),z=dx*s-dz*c-5.968
    // The front face of each upright projects beyond the tiled return.
    const post=Math.abs(x-width*.5+.133)<.178&&Math.abs(z+4.607)<.2
    const wall=Math.abs(x-width*.5+.079)<.113&&z> -4.534&&z<2.487
    const rear=x<width*.5&&z> -2.01&&z<2.6
    if(eye.y<3.9&&(post||wall||rear)){
     if(failures.length<5)failures.push([spot.id,mode,k,x,z,eye.y].join(' '))
    }
    if(Math.hypot(dx,dz)>3)clear++
   }
   assert.ok(clear>42,spot.id+' orbit collapsed')
  }
  assert.deepEqual(failures,[])
 }finally{g.index.close()}
})
