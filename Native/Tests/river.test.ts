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
import {request} from '../Sim/wire'
import {neutral} from '../../src/motion'
const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const depot=()=>new Driver(cityMap(join(dir,'Survey')),dir,newRun())
function select(g:Driver,id:string,n=0){
 const v=station(id)!
 assert.ok(v&&visit(g,v),id)
 assert.equal(stationAt(g)?.id,id)
 const t=tickets(g,v).rows[n].go()
 if(!('start' in t))throw Error('No game at '+id)
 assert.ok(g.board(t))
 return t
}
function sample(g:Driver){
 const f=g.step(request(JSON.stringify({dt:0}))),s=new SceneProps()
 g.tour!.compose(f,fixed);s.frame(g)
 assert.ok([...f.lens,...f.rig,...s.pieces,...s.lamps].every(Number.isFinite))
 assert.ok(f.lens[6]>10&&f.lens[6]<120)
 assert.ok(g.tour!.status().label)
 const keys=s.pieces.filter((_,i)=>i%12===0)
 assert.equal(new Set(keys).size,keys.length)
 return s.pieces.filter((_,i)=>i%12===1)
}

import {Cruise,Prints,Marina} from '../Sim/river'
import {readAlbum} from '../../src/riverFilm'
import {tripPlan} from '../../src/sg/venues/waterway'
import {invite} from '../../src/bay'
import {pattern} from '../Sim/luminary'
test('Singapore River | all twelve exposures, unique safe local names, fees, reloading, wall frame',()=>{
 const g=depot(),p=g.save.profile,original=g.i.sky.weather
 for(let j=0;j<2;j++){
  const t=select(g,'boat',j)
  assert.ok(t instanceof Cruise)
  const v=t.f,base=p.money
  let count=0
  for(let i=0;i<60*88&&!v.over;i++){
   if(Math.abs(v.eta)<.00834&&!v.frames[v.shot]){
    const id=v.sceneIndex
    assert.equal(id,6*j+count++)
    assert.equal(tripPlan[id].name,v.scene.name)
    t.key('E');sample(g)
    assert.ok(v.frames[v.shot]!.points>=99)
   }
   t.step(neutral(),fixed)
  }
  assert.equal(count,6)
  assert.equal(p.river.sheets[j],600)
  assert.equal(p.money,base+940)
  t.step(neutral(),fixed)
  assert.equal(p.money,base+940)
  g.key('Escape');assert.equal(g.i.sky.weather,original)
 }
 const album=readAlbum(p.river)
 assert.equal(new Set(album.photos).size,12)
 assert.ok(album.photos.every(v=>/^EQR_[0-9]{13}\.png$/.test(v)))
 const t=select(g,'prints',0)
 assert.ok(t instanceof Prints)
 assert.ok(sample(g).includes(437))
 t.key('Right');t.key('V');t.key('E')
 assert.equal(p.river.window,p.river.photos[1])
 assert.equal(p.river.tint,1)
 assert.equal(t.paper,Number(p.river.window.slice(4,-4)))
 assert.equal(readAlbum({photos:['../EQR_1234567891234.png'],window:'C:/Temp/any.png'}).window,'')
})
test('Merlion | 2400 light formations, native text and fireworks playback, bounded draw data',()=>{
 const g=depot(),t=select(g,'letters')
 assert.ok(t instanceof Marina)
 for(const v of ['赤道 2070','滨海湾欢迎你','CITY','NUS ♥ NTU']){
  const dots=pattern(dir,v)
  assert.ok(dots.length>227&&dots.length<=2400)
 }
 t.key('K');assert.ok(t.showCard()?.paste)
 t.receive('海上见');assert.equal(t.show.message,'海上见')
 t.key('3')
 const code=invite(t.show).split('#')[1]
 t.key('C');assert.equal(t.showCard()?.copy,'#'+code)
 t.key('K');t.receive('#'+code);assert.equal(t.show.cues.length,1)
 const s=new SceneProps()
 for(let j=0;j<80;j+=.79){
  t.show.seek(j);t.props(s)
  const a=s.lights.points
  assert.ok(a.length<=16384*6&&a.every(Number.isFinite))
  if(j>4&&j<75)assert.ok(a.length>9000)
  s.lights.clear()
 }
 sample(g)
})
