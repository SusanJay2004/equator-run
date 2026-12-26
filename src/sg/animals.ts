import * as T from 'three'
import {maxJoints,PosePalette,type AnimalRig} from '../animalRig'
import type {Beast,Species} from '../habitats'
import {mammal} from '../mammals'
import {monitor} from '../lizard'
import {bird} from '../birds'
import {animalVS,animalFS} from '../wildShader'
import {sunlightFunctions} from './helios'
import {Optics,L,value,vec} from './optics'

const columns=maxJoints*3+2
type Rig={shade:T.Mesh;pose:AnimalRig;mesh:T.Mesh<T.InstancedBufferGeometry>;row:T.InstancedBufferAttribute}

export class Wildlife{
 private rigs=new Map<Species,Rig>()
 private depth:T.ShaderMaterial
 private material:T.ShaderMaterial
 private joints:T.DataTexture
 private data:Float32Array
 private pose=new PosePalette()
 constructor(private d:Optics,private count=36){
  const rows=this.data=new Float32Array(count*4*columns)
  this.joints=new T.DataTexture(rows,columns,count,T.RGBAFormat,T.FloatType)
  const u=d.u,part=(b:T.IUniform,k:string)=>({get value(){return b.value[k]}})
  this.material=new T.ShaderMaterial({
   defines:{HABITAT_LIT:1},vertexShader:animalVS,fragmentShader:sunlightFunctions+animalFS,side:T.DoubleSide,
   uniforms:{...u,skinning:value(this.joints),uNoise:u.concrete,uLight:u.sunlight,uSun:u.keyDir,
    uHorizon:u.aerial,uDay:part(u.weather,'x'),uDusk:part(u.weather,'y'),uFlash:part(u.conditions,'z'),
    uRain:part(u.weather,'w'),uTime:u.clockTime,uStreet:value(null),uCar:u.headPos,uHeading:value(vec())}
  })
  this.depth=new T.ShaderMaterial({vertexShader:animalVS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
   uniforms:{skinning:value(this.joints)},side:T.DoubleSide,colorWrite:false})
  this.depth.allowOverride=false
 }
 get shaders(){return [this.material,this.depth]}
 private family(s:Species):Rig{
  let rig=this.rigs.get(s)
  if(rig)return rig
  const pose=s==='otter'||s==='cat'?mammal(s==='cat'):s==='monitor'?monitor():bird(s)
  const row=new T.InstancedBufferAttribute(new Float32Array(this.count),1).setUsage(T.DynamicDrawUsage)
  const mesh=new T.Mesh(pose.plan.geometry(),this.material)
  mesh.geometry.setAttribute('row',row)
  const shade=new T.Mesh(mesh.geometry,this.depth)
  mesh.frustumCulled=shade.frustumCulled=false
  mesh.layers.set(L.glass)
  shade.layers.set(L.onlyShadow)
  this.d.scene.add(mesh,shade)
  this.rigs.set(s,rig={pose,mesh,row,shade})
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
  for(const {mesh,row,shade} of this.rigs.values()){
   mesh.visible=shade.visible=mesh.geometry.instanceCount>0
   if(mesh.visible)row.needsUpdate=true
  }
 }
 dispose(){
  for(const {mesh,shade} of this.rigs.values()){shade.removeFromParent();mesh.removeFromParent();mesh.geometry.dispose()}
  this.depth.dispose()
  this.rigs.clear();this.joints.dispose();this.material.dispose()
 }
}
