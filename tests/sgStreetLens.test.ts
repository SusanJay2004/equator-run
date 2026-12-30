import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {loadCity} from '../tools/sg/read'
import {offset,TAU} from '../src/math'
import {Roadbed} from '../src/sg/roadbed'
import {Network} from '../src/sg/network'
import {Footing} from '../src/sg/footing'
import {Pavement} from '../src/sg/pavement'
import {AccessPoint,boundsOf} from '../src/sg/access'
import {Traveller} from '../src/sg/traveller'
import {Follow} from '../src/sg/follow'
import {traceCabin} from '../src/sg/streetHands'

const road=new Roadbed(loadCity()),doors=new AccessPoint(new Network(road),new Footing(road,new Pavement()))
const start=doors.lane({x:-411,z:888})!
const dt=1/60
for(const mode of ['foot','car'] as const)test(mode+' / orbit clears passing decks, roofs and corners without snapping',()=>{
 const person=new Traveller(doors,start)
 person.mode=mode;person.model=5;person.place(start)
 const walk=mode==='foot'
 const eye=new Vector3(start.x,start.y+(walk?1.36:1.1),start.z)
 const cam=new PerspectiveCamera(56,16/9)
 for(const model of [8,5,7,1,13,6])for(const grade of [0,-.052,.069]){
  const follow=new Follow()
  follow.set(start.yaw);follow.recenter=false
  const lane=offset(start,start.yaw,walk?-3.47:-6.308,0)
  const b=boundsOf({...lane,y:start.y,yaw:start.yaw+Math.PI/2},model)
  b.pitch=grade;b.roll=-grade*.4
  const old=new Vector3()
  for(let n=0;n<600;n++){
   if(n)follow.look(TAU/600,0,walk)
   follow.frame(cam,person,dt,false,undefined,0,[b])
   const d=cam.position.clone().sub(eye),range=d.length()
   const contact=traceCabin(eye,d.normalize(),b,range,false)?.solid??Infinity
   const label=mode+' / model '+model+' / '+grade+' @ '+n
   assert.ok(contact>range-.005,label+' in the cabin')
   assert.ok(!follow.hide,label+' lost the player')
   if(n)assert.ok(old.distanceTo(cam.position)<(walk?.202:.398),label+' jumped '+old.distanceTo(cam.position))
   old.copy(cam.position)
  }
 }
})
test('orbit / a taxi one deck higher or lower does not pull the lens in',()=>{
 const p=new Traveller(doors,start)
 p.mode='foot';p.place(start)
 const look=new Follow(),cam=new PerspectiveCamera(56,16/9)
 look.set(start.yaw)
 look.frame(cam,p,dt,false,undefined,0,[])
 const at=cam.position.clone()
 for(const rise of [-5.4,5.4]){
  const b=boundsOf({...offset(start,start.yaw,-3.3,0),yaw:start.yaw,y:start.y+rise},5)
  look.frame(cam,p,dt,false,undefined,0,[b])
  assert.ok(at.distanceTo(cam.position)<.001)
 }
})
