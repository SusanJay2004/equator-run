/** IK uses the original metre space. Only local poses cross this
 * boundary. Rendering, material state and skinning belong to UE. */
import * as T from 'three'
import {type Barrier,shorten,recoil} from './clearance'
import {Cut} from '../../src/sg/cut'
import {castStyles} from '../../src/sg/costume'
import {Performer,type Action} from '../../src/sg/performer'
import {Portrait} from '../../src/sg/portrait'

export const JOINTS=27
export const FLOATS=JOINTS*7+6
// The basis from right-handed SG to left-handed Unreal is a reflection.
// Quaternion xyz is an axial vector. Its sign picks up det(basis).
export const converted=(q:T.Quaternion):[number,number,number,number]=>[q.z,-q.x,-q.y,q.w]

export class Motion{
 readonly actor:Performer
 readonly expr=new T.Vector4()
 readonly gesture=new T.Vector4()
 readonly rest:T.Vector3[]=[]
 readonly data=new Float32Array(FLOATS)
 constructor(readonly id:number){
  const cut=new Cut(id),flex:T.Bone[]=[],group=new T.Group()
  const scale=castStyles[id].height
  group.scale.setScalar(scale)
  for(const {parent,point} of cut.rig){
   const bone=new T.Bone()
   bone.position.set(...point)
   if(parent>=0){
    bone.position.sub(new T.Vector3(...cut.rig[parent].point))
    flex[parent].add(bone)
   }else group.add(bone)
   this.rest.push(bone.position.clone())
   flex.push(bone)
  }
  if(flex.length!==JOINTS)throw Error('cast joint count')
  // The pose solver touches only joints and two expression vectors.
  // Avoid constructing any WebGL textures, canvas or graphics objects.
  const face={id,group:new T.Group(),glance:Portrait.prototype.glance,skin:{expression:this.expr,gesture:this.gesture}}
  this.actor={id,group,flex,scale,cut,face,pose:Performer.prototype.pose} as unknown as Performer
 }
 stand(){
  const {group,scale}=this.actor
  group.removeFromParent()
  group.scale.setScalar(scale)
  this.actor.face.group.visible=true
 }
 reset(){
  const {flex}=this.actor
  for(let i=0;i<flex.length;i++){
   flex[i].position.copy(this.rest[i])
   flex[i].rotation.set(0,0,0,'XYZ')
  }
 }
 sample(action:Action,wall?:Barrier){
  this.reset()
  this.actor.pose(wall?shorten(action,wall,this.id):action)
  if(wall)recoil(this.actor,wall,action.speed)
  return this.pack()
 }
 pack(){
  const frame=this.data
  for(let i=0,j=0;i<JOINTS;i++){
   const b=this.actor.flex[i],p=b.position,q=b.quaternion
   frame[j++]=-p.z*100;frame[j++]=p.x*100;frame[j++]=p.y*100
   frame[j++]=q.z;frame[j++]=-q.x;frame[j++]=-q.y;frame[j++]=q.w
  }
  const k=JOINTS*7
  frame[k]=this.expr.x
  frame[k+1]=this.expr.w
  frame[k+2]=this.gesture.x
  frame[k+3]=this.gesture.z*.27
  frame[k+4]=this.expr.y
  frame[k+5]=this.expr.z
  return frame
 }
}
