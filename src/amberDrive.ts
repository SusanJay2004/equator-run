import * as T from 'three'
import {Batch,S} from './geometry'
import {amber,tread,belts,beltWidth,conveyor,landing,stairY,laneU,ends} from './amberPlan'
import {P,dist2,mod,TAU,cos} from './math'
import type {Display} from './render'

export const length=landing*2
export const stepCount=Math.ceil(length/tread),pitch=length/stepCount
// Mechanical speed is defined in the horizontal plane, as for glide() and
// the passenger paths. The comb plate eats newel overlap at both ends.
export const treadZ=(t:number,j:number,dir:number)=>mod(j*pitch+dir*t*conveyor,length)-landing
export const clockAngle=(hour:number,hand:number)=>TAU*mod(hour*[1/12,1,60][hand],1)
export class AmberDrive {
 readonly group=new T.Group()
 readonly flight:T.InstancedMesh
 private hands:T.InstancedMesh[]=[]
 private weights:T.InstancedMesh
 private m=new T.Matrix4()
 constructor(d:{scene:T.Object3D,copies:Display['copies']}){
  const b=new Batch(),w=beltWidth-.245
  b.box(0,-.128,0,w,.256,pitch-.005,0x555859,S.railSteel)
  b.box(0,-.009,.007,w-.031,.029,pitch-.048,0x2e3134,S.enamel)
  for(const side of ends){
   b.box(0,.004,side*(pitch*.5-.017),w-.041,.013,.029,0xf6bc32,S.strip)
   b.box(side*(w*.5-.039),.009,0,.054,.014,pitch-.067,0xe7aa26,S.strip)
  }
  const instance=(src:Batch,n:number)=>{
   const mesh=d.copies(src.geometry(true),n)
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   this.group.add(mesh)
   return mesh
  }
  this.flight=instance(b,stepCount*belts.length*2)
  for(let j=0;j<3;j++){
   const hand=new Batch(),leg=[1.589,2.327,2.665][j],w=[.21,.119,.042][j]
   const c=j===2?0xe4361d:0x34211c
   hand.box(0,(leg-.477)*.5,0,w,leg+.477,.033,c,S.enamel)
   if(j<2)hand.box(0,leg*.244,0,w*.279,leg*.921,.045,0xe5a143,S.railSteel)
   hand.tube([0,0,-.043],[0,0,.043],.189-.039*j,c,S.enamel,14)
   if(j===2)hand.tube([0,-.572,-.018],[0,-.572,.018],.136,c,S.enamel,14)
   this.hands.push(instance(hand,4))
  }
  const weight=new Batch()
  weight.box(0,-2.244,0,.123,4.901,.096,0xa57329,S.railSteel)
  weight.tube([0,-4.713,-.226],[0,-4.713,.226],.948,0xe8a745,S.railSteel,36)
  weight.tube([0,-4.713,-.235],[0,-4.713,.235],.803,0xffb951,S.strip,36)
  weight.tube([0,-4.713,-.257],[0,-4.713,.257],.737,0x86412a,S.railSteel,36)
  weight.tube([0,-4.713,-.265],[0,-4.713,.265],.548,0xf6b758,S.railSteel,36)
  this.weights=instance(weight,2)
  this.group.position.set(amber.x,0,amber.z)
  d.scene.add(this.group)
 }
 update(eye:P,t:number,hour:number){
  this.group.visible=dist2(eye,amber)<149**2
  if(!this.group.visible)return
  const {flight,hands,weights,m}=this
  let n=0
  for(const b of belts)for(const up of [true,false]){
   const direction=b.dz*(up?1:-1),u=laneU(b,up)
   for(let j=0;j<stepCount;j++){
    const v=treadZ(t,j,direction)
    flight.setMatrixAt(n++,m.makeTranslation(u,stairY(b,v)+.012,v))
   }
  }
  flight.instanceMatrix.needsUpdate=true
  for(let j=0;j<3;j++){
   let k=0
   const angle=clockAngle(hour,j)
   for(const u of [-11.51,11.51])for(const s of ends){
    hands[j].setMatrixAt(k++,m.makeRotationZ(-s*angle).setPosition(u,11.336,(.441+j*.07)*s))
   }
   hands[j].instanceMatrix.needsUpdate=true
  }
  for(let j=0;j<2;j++){
   // Small-angle pendulum, opposite phase, common suspension.
   const a=ends[j]*.322*cos(t*Math.sqrt(9.81/4.713))
   weights.setMatrixAt(j,m.makeRotationZ(a).setPosition(11.51*ends[j],8.171,0))
  }
  weights.instanceMatrix.needsUpdate=true
 }
}
