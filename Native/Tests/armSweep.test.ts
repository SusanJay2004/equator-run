import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {B} from '../../src/sg/cut'
import {Motion} from '../Sim/actor'
import {stepMetres} from '../../src/sg/stride'

// Test joint paths in unscaled metre space. For the sliding sleeve we use
// a tapered capsule on the trouser seam and one through the jacket.
function gap(p:Vector3,a:Vector3,b:Vector3,r0:number,r1=r0){
 const u=b.clone().sub(a),v=p.clone().sub(a)
 const t=Math.max(0,Math.min(1,v.dot(u)/u.lengthSq()))
 return v.addScaledVector(u,-t).length()-r0-(r1-r0)*t
}

const samples=[
 ['idle',0,0],['stroll',1.52,0],['walk',3.09,0],['jog',4.46,0],
 ['run',6.22,0],['sprint',9.59,0],['return',3.8,Math.PI],
 ['side',4.6,-Math.PI/2],['cut',5.2,Math.PI/4],['pivot',3.9,Math.PI*.75],
 ['corner',8.1,0,.41],['launch',3.0,0,0,.9],['stop',2.67,0,0,-.83]
] as const

test('the free hand clears the jacket, hip and knee across four complete rigs',()=>{
 const errors:string[]=[]
 for(const [name,speed,angle,crossLean,driveLean] of samples){
  let leg=1,ribs=1,peak=0,low=9,reach=0,opposition=0,totalLeg=0,totalArm=0,description=''
  for(let id=0;id<4;id++){
   const m=new Motion(id),b=m.actor.flex
   const joint=(i:number)=>new Vector3().setFromMatrixPosition(b[i].matrixWorld).divideScalar(m.actor.scale)
   const axisX=Math.sin(angle),axisF=Math.cos(angle)
   for(let frame=0;frame<192;frame++){
    const phase=frame*Math.PI/96,clock=frame/192*(speed?2*stepMetres(speed)/speed:10)
    m.sample({phase,speed,clock,street:true,axisX,axisF,crossLean,driveLean})
    m.actor.group.updateMatrixWorld(true)
    // Subtract the left side before correlating. Both knees and both
    // palms can be ahead of the hips during part of a run.
    const swing=joint(B.fingerR).z-joint(B.fingerL).z
    const step=joint(B.kneeR).z-joint(B.kneeL).z
    totalArm+=swing*swing;totalLeg+=step*step;opposition-=swing*step
    for(let side=0;side<2;side++){
     const palm=joint(B.fingerL+side*4),wrist=joint(B.wristL+side*4),tip=joint(B.dipL+side*3)
     const elbow=joint(B.elbowL+side*4),mid=elbow.clone().lerp(wrist,.55)
     const thigh=joint(B.thighL+side*3),knee=joint(B.kneeL+side*3)
     const base=joint(B.pelvis),chest=joint(B.chest)
     const waist=joint(B.waist),broad=(id%2)*.009
     for(const [label,p,r] of [['knuckles',palm,.035],['wrist',wrist,.037],['tip',tip,.022],['cuff',mid,.048]] as const){
      const edge=gap(p,thigh,knee,.087+broad,.058)-r
      if(edge<leg){leg=edge;description=[id,frame,side,label].join('/')}
      ribs=Math.min(ribs,gap(p,base,waist,.144+broad,.122+broad)-r,gap(p,waist,chest,.122+broad,.153+broad)-r)
     }
     peak=Math.max(peak,palm.y);low=Math.min(low,palm.y)
     reach=Math.max(reach,base.z-palm.z)
    }
   }
  }
  opposition/=Math.sqrt(totalArm*totalLeg)
  const row=name+' leg '+leg.toFixed(3)+' ('+description+') ribs '+ribs.toFixed(3)+' wrist '+low.toFixed(2)+'…'+peak.toFixed(2)+' reach '+reach.toFixed(2)+' opposition '+opposition.toFixed(3)
  if(process.env.EQUATOR_GAIT)console.log(row)
  if(leg<-.012||ribs<-.012||['stroll','walk','jog','run','sprint'].includes(name)&&opposition<.78||name==='sprint'&&peak<1.38)errors.push(row)
 }
 assert.deepEqual(errors,[])
})
