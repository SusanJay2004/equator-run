import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {kickPose} from '../src/sg/venues/kickPose'
import {Athlete} from '../src/sg/venues/athlete'
import {Fighter} from '../src/spar'
import {bindNet,basketNet} from '../src/sg/venues/parkCourt'
import {shotPose} from '../src/sg/venues/shotPose'
import {CourtSession,radius} from '../src/hoops'
import {neutral} from '../src/motion'

const w={map:new Map()} as any,mat={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const v=new T.Vector3(),tip=new T.Vector3()
test('Smith Street. Four rigs at twelve headings. Stance foot follows the mat through each kick and dodge',()=>{
 const p=new Fighter()
 let total=0,high=0,floor=0,worst=0,front=0,back=0,desc=''
 for(let id=0;id<4;id++){
  const b=new Performer(id,mat,w,data,true,undefined,{kit:'boxing',stripe:0xff9738})
  const actor=new Athlete(b)
  for(let k=0;k<12;k++){
   p.yaw=k*Math.PI/6
   for(const side of [-1,1])for(let i=0;i<37;i++){
    const kind=i<26?'kick':'jab'
    const u=Math.min(i/25,1)
    p.strike={kind,age:i<26?u*.704:(i-26)*.0298,impact:i<26?.337:.142,end:i<26?.705:.31,side,angle:p.yaw,used:false}
    p.dodge=i===25?.169:0
    p.slip=side
    kickPose(actor,p,k+u,0)
    b.group.updateMatrixWorld(true)
    const anchor=b.flex[15+(side<0?3:0)]
    v.set(0,-.113,0).applyMatrix4(anchor.matrixWorld)
    total++
    if(Math.abs(v.y-p.y)>floor){
     floor=Math.abs(v.y-p.y)
     desc=[id,k,i,side,p.y,v.y].join(' ')
    }
    tip.set(0,-.113,0).applyMatrix4(b.flex[15+(side>0?3:0)].matrixWorld)
    high=Math.max(high,tip.y-p.y)
    for(let j=0;j<2;j++){
     const wrist=b.flex[7+4*j]
     v.setFromMatrixPosition(wrist.matrixWorld)
     tip.set(0,-.286,0).applyMatrix4(actor.samples[j?9:5])
     worst=Math.max(worst,v.distanceTo(tip))
     if(kind==='jab'&&p.form.extend>.93&&side===(j?1:-1)){
      v.set(0,-.137,0).applyMatrix4(wrist.matrixWorld)
      const f=(v.x-p.x)*Math.sin(p.yaw)-(v.z-p.z)*Math.cos(p.yaw)
      front=Math.max(front,f)
      back=Math.max(back,1-f)
     }
    }
   }
  }
  b.dispose()
 }
 assert.ok(floor<.004,desc)
 assert.equal(total,3552)
 assert.ok(high>.94&&worst<.002)
 assert.ok(front>.8&&back<.34)
})

test('Basketball. Handoff and release at both baseline corners, across all four character heights',()=>{
 const p=new T.Vector3(),center=new T.Vector3()
 let worst=0,lowest=1,total=0,desc=''
 for(let id=0;id<4;id++){
  const b=new Performer(id,mat,w,data,true,undefined,{kit:'court',stripe:0x85fbfe})
  for(let i=0;i<3;i++){
   const g=new CourtSession(i)
   const k=neutral()
   for(let n=0;n<4200&&!g.done;n++){
    k.steer=Math.abs(g.aim)>.012?-Math.sign(g.aim):0
    k.brake=!g.fly&&!k.steer&&g.power<g.sweet-.006
    g.update(k,1/60,()=>{})
    if(g.fly||!g.charge||g.animation<1||n%5)continue
    shotPose(b,g,n/60)
    b.group.updateMatrixWorld()
    center.set(g.ball.x,g.ball.y,g.ball.z)
    for(const j of [8,12]){
     p.setFromMatrixPosition(b.flex[j].matrixWorld)
     const error=Math.abs(p.distanceTo(center)-radius)
     if(error>worst){worst=error;desc=[id,i,g.turns,j,g.animation].join(' ')}
     total++
    }
   }
   assert.equal(g.turns,10)
   lowest=Math.min(lowest,g.score/27)
  }
  b.dispose()
 }
 assert.ok(total>1000)
 assert.ok(worst<.011,desc)
 assert.equal(lowest,1)
})
test('Net knots stay attached to the rim and settle back exactly after the ball passes',()=>{
 for(const compact of [true,false]){
  const geo=basketNet().geometry(compact),p=geo.getAttribute('position'),wave=bindNet(geo)
  const start=p.array.slice()
  let peak=0
  for(let i=0;i<=60;i++){
   wave(i/60)
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    assert.ok(Math.abs(x)<.34&&Math.abs(z)<.34&&y>-.65&&y<.02)
    if(y>=-.033)assert.ok(Math.abs(Math.hypot(x,z)-.228)<.025)
    peak=Math.max(peak,-y)
   }
  }
  assert.ok(peak>.56)
  wave(1.5)
  assert.deepEqual(p.array,start)
  geo.dispose()
 }
})
