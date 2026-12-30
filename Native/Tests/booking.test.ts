import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {Vector3} from 'three'
import {newRun} from '../../src/sg/book'
import {B} from '../../src/sg/cut'
import {holdingRoom} from '../../src/sg/life/career'
import {byId,landing} from '../../src/sg/places'
import {dist} from '../../src/math'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {Desk} from '../Sim/desk'
import {SceneProps} from '../Sim/sceneProps'
import {firstResponse} from '../Sim/firstResponse'

test('Hill Street doors are shut during detention and clear of the player before release',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  const db=g.save.profile
  db.money=1518;db.proceeds=118
  g.career.detain(1)
  const scene=new SceneProps()
  const draw=()=>{
   scene.pieces.length=scene.lamps.length=scene.occupants.length=0
   firstResponse(scene,g)
   return Array.from({length:scene.pieces.length/12},(_,j)=>scene.pieces.slice(j*12,(j+1)*12))
    .filter(row=>row[1]===906).map(row=>row[3]*.01-holdingRoom.x).sort((a,b)=>a-b)
  }
  const doors=draw()
  assert.equal(doors.length,2)
  assert.ok(Math.abs(doors[1]-doors[0]-1.19)<.025,'gap between leaves')
  const cell=g.career.custody!
  const desk:Desk=Object.assign(Object.create(Desk.prototype),{g,dt:1/60})
  const control={dt:0,dx:0,dy:0,held:0,aspect:16/9}
  for(let id=0;id<4;id++){
   g.i.active=id
   let last:Vector3|undefined,crossed=false
   for(let j=0;j<258;j++){
    cell.left=4.3-j/60
    const frame=g.step(control)
    desk.style(frame)
    const m=g.resolve().actor
    m.group.updateMatrixWorld(true)
    const local=(bone:number,x=0,y=0,z=0)=>{
     const v=new Vector3(x,y,z).applyMatrix4(m.flex[bone].matrixWorld)
     return v.sub(new Vector3(holdingRoom.x,holdingRoom.y,holdingRoom.z))
    }
    const hip=local(B.pelvis),head=local(B.crown)
    if(!j)assert.ok(hip.x< -1.42&&hip.x> -1.872&&Math.abs(hip.y-.61)<.034,'rest on bench '+hip.toArray())
    if(!j)for(const side of [0,1]){
     const lap=local(B.thighL+side*3).lerp(local(B.kneeL+side*3),.71)
     const palm=local(B.fingerL+side*4)
     const elbow=local(B.elbowL+side*4),shoulder=local(B.armL+side*4)
     assert.ok(Math.abs(elbow.z-hip.z)<.341&&shoulder.y-elbow.y>.197,'relaxed upper arm '+[id,side,elbow.z-hip.z])
     const top=palm.y-lap.y
     assert.ok(top>.077&&top<.147,'palms must rest on thighs '+[id,side,top])
     assert.ok(Math.abs(palm.x-lap.x)<.062&&Math.abs(palm.z-lap.z)<.057,'reach across lap')
    }
    if(last)assert.ok(last.distanceTo(head)<.085,'head discontinuity '+[id,j,last.distanceTo(head)])
    last=head
    const soles=[B.ankleL,B.ankleR].map(n=>Math.min(local(n,0,-.107,-.156).y,local(n,0,-.108,.074).y))
    assert.ok(Math.min(...soles)>-.009&&Math.min(...soles)<.04,'ground support '+[j,...soles])
    if(hip.z>1.04){
     const [l,r]=draw()
     assert.ok(l+.61<hip.x-.43&&r-.61>hip.x+.43,'door not clear')
     assert.ok(Math.abs(hip.x+.29)<.56)
    }
    if(hip.z>2.24)crossed=true
   }
   assert.ok(crossed)
  }
  g.career.update(.1)
  assert.equal(g.career.custody,undefined)
  assert.equal(db.money,1400)
  assert.equal(db.proceeds,0)
  assert.equal(draw().length,0)
  const {i}=g
  const station=byId('hill-police')!
  for(let n=0;n<2;n++){
   const road=i.atlas.streets[180508],s=i.r.section(road,i.p.x,i.p.z)
   assert.ok(dist(station,i.p)<.05,'the chase camera moved the destination')
   assert.ok(i.p.y>s.height+.074&&s.dist>road.width/2+.361,'released in a live lane')
   assert.ok(g.enter(landing(station)))
  }
 }finally{g.dispose()}
})
