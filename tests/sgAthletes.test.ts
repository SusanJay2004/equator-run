import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {kickPose} from '../src/sg/venues/kickPose'
import {Athlete} from '../src/sg/venues/athlete'
import {Fighter} from '../src/spar'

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
