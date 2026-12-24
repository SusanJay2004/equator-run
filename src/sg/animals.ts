import * as T from 'three'
import {maxJoints,PosePalette,type AnimalRig} from '../animalRig'
import type {Beast,Species} from '../habitats'
import {mammal} from '../mammals'
import {monitor} from '../lizard'
import {bird} from '../birds'
import {animalVS,animalFS} from '../wildShader'
import {Optics,L,value,vec} from './optics'

const columns=maxJoints*3+2
type Rig={pose:AnimalRig;mesh:T.Mesh<T.InstancedBufferGeometry>;row:T.InstancedBufferAttribute}

export class Wildlife{
 private rigs=new Map<Species,Rig>()
 private material:T.ShaderMaterial
 private joints:T.DataTexture
 private data:Float32Array
 private pose=new PosePalette()
 constructor(private d:Optics,private count=36){
  const rows=this.data=new Float32Array(count*4*columns)
  this.joints=new T.DataTexture(rows,columns,count,T.RGBAFormat,T.FloatType)
  const u=d.u,part=(b:T.IUniform,k:string)=>({get value(){return b.value[k]}})
  this.material=new T.ShaderMaterial({
   vertexShader:animalVS,fragmentShader:animalFS,side:T.DoubleSide,
   uniforms:{skinning:value(this.joints),uNoise:u.concrete,uLight:u.sunlight,uSun:u.keyDir,
    uHorizon:u.aerial,uDay:part(u.weather,'x'),uDusk:part(u.weather,'y'),uFlash:part(u.conditions,'z'),
    uRain:part(u.weather,'w'),uTime:u.clockTime,uStreet:value(null),uCar:u.headPos,uHeading:value(vec())}
  })
  this.material.allowOverride=false
 }
 private family(s:Species):Rig{
  let rig=this.rigs.get(s)
  if(rig)return rig
  const pose=s==='otter'||s==='cat'?mammal(s==='cat'):s==='monitor'?monitor():bird(s)
  const row=new T.InstancedBufferAttribute(new Float32Array(this.count),1).setUsage(T.DynamicDrawUsage)
  const mesh=new T.Mesh(pose.plan.geometry(),this.material)
  mesh.geometry.setAttribute('row',row)
  mesh.frustumCulled=false;mesh.layers.set(L.crowd)
  this.d.scene.add(mesh)
  this.rigs.set(s,rig={pose,mesh,row})
  return rig
 }
 show(beasts:readonly Beast[]){
  for(const {mesh} of this.rigs.values())mesh.geometry.instanceCount=0
  let n=0
  for(const q of beasts){
   if(n>=this.count)break
   const {mesh,pose:{plan,animate},row}=this.family(q.kind)
   const at=n*columns*4,last=at+maxJoints*12,a=this.data
   this.pose.begin(plan,q);animate(this.pose,q)
   this.pose.write(plan,a,at)
   a[last]=q.y;a[last+1]=q.size;a[last+2]=[1,.872,1.108,.979][q.variant%4]
   a[last+4]=+q.fish;a[last+5]=+q.fruit
   row.setX(mesh.geometry.instanceCount++,n++)
  }
  if(n)this.joints.needsUpdate=true
  for(const {mesh,row} of this.rigs.values()){
   mesh.visible=mesh.geometry.instanceCount>0
   if(mesh.visible)row.needsUpdate=true
  }
 }
 dispose(){
  for(const {mesh} of this.rigs.values()){mesh.removeFromParent();mesh.geometry.dispose()}
  this.rigs.clear();this.joints.dispose();this.material.dispose()
 }
}
