import * as T from 'three'
import {Batch,V,color} from '../geometry'
import {P,Pose,cos,sin} from '../math'
import {Optics,L} from './optics'
import {timeUniforms} from './helios'
import {ThroughRoads} from './through'
import {Network} from './network'

const distant=timeUniforms+`
attribute float surface;
attribute vec3 tint;
varying vec3 paint;
void main(){
 vec3 p=position,n=mat3(instanceMatrix)*normal;
 vec3 w=(instanceMatrix*vec4(p,1.)).xyz;
 vec3 ray=w-cameraPosition;
 float distance=length(ray);
 vec3 dye=surface<.5?instanceColor:surface<1.5?vec3(.268,.336,.389):tint;
 vec3 sky=ambient*(.557+.41*max(.0,n.y))+sunlight*(.162+.284*sat(dot(n,keyDir)));
 vec3 lit=dye*dye*(sky+vec3(.054));
 if(surface>1.5){
  float lamp=1.-day*.966;
  lit+=dye*dye*lamp*(surface>2.5?4.1:8.21);
 }
 paint=fog(lit,ray/distance,distance,w.y);
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
}`
const frag=`
varying vec3 paint;
void main(){gl_FragColor=vec4(paint,1.);}`
function vehicle(){
 const b=new Batch()
 const base=0xe7e6e1
 b.box(0,.603,0,1.893,.907,4.526,base,0,0,false)
 const corners=(h:number,w:number,l:number,r:number):V[]=>[[-w,h,l],[w,h,l],[w,h,r],[-w,h,r]]
 const lower=corners(.97,.87,-1.67,1.748),upper=corners(1.587,.748,-.738,1.061)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  b.quad(lower[i],upper[i],upper[j],lower[j],base,1)
 }
 b.tile(0,1.589,.161,1.504,1.804,base,0)
 for(const sign of [-1,1]){
  b.panel(sign*.538,.767,-2.292,.773,.482,0,0xc7e8ff,2)
  b.panel(sign*.539,.828,2.281,.723,.417,Math.PI,0xe52c18,3)
  b.tile(sign*.527,1.073,-2.017,.749,.447,0xb9dbff,2)
  b.tile(sign*.511,1.077,2.04,.768,.379,0xf72b24,3)
 }
 return b.geometry(true)
}
const shades=[0x981527,0xf59a16,0xc1ddde,0xe5e0d6,0xfcfcf9,0xd0c9c3,0x208989,0x162436,0x48567e,0x1c5ca2,0xe2eae5,0x717773,0x333837,0xefe7db].map(c=>color(c))
export class Motorways{
 readonly fleet:T.InstancedMesh<T.BufferGeometry,T.ShaderMaterial>
 private grid:ThroughRoads
 private m=new T.Matrix4()
 private color=new T.Color()
 private add=(p:Pose,size:number,code:number)=>{
  const mesh=this.fleet,i=mesh.count
  if(i>=mesh.instanceMatrix.count||!this.d.visibility.seen(p.x,p.y+1,p.z,3.59,false))return
  const sx=(.91+(code%11)*.018)*size,sz=(.872+(code%19)*.021)*size
  const sy=(.866+(code%7)*.068)*size,c=cos(p.yaw),s=sin(p.yaw)
  this.m.set(c*sx,0,-s*sz,p.x,0,sy,0,p.y,s*sx,0,c*sz,p.z,0,0,0,1)
  mesh.setMatrixAt(i,this.m)
  const a=shades[code%shades.length]
  mesh.setColorAt(i,this.color.setRGB(...a))
  mesh.count++
 }
 constructor(readonly d:Optics,n:Network){
  this.grid=new ThroughRoads(n)
  const shade=new T.ShaderMaterial({vertexShader:distant,fragmentShader:frag,uniforms:d.u,side:T.DoubleSide})
  const batch=this.fleet=new T.InstancedMesh(vehicle(),shade,4172)
  batch.count=0
  batch.setColorAt(0,this.color)
  batch.frustumCulled=false
  batch.layers.set(L.ghost)
  batch.visible=false
  batch.instanceColor!.setUsage(T.DynamicDrawUsage)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  d.scene.add(batch)
 }
 update(p:P,t:number,scale=1){
  const batch=this.fleet
  batch.count=0
  if(scale>.02)this.grid.emit(p,t,this.d.quality,this.add,this.d.visibility.corridor,scale)
  batch.visible=batch.count>0
  if(!batch.visible)return
  for(const a of [batch.instanceMatrix,batch.instanceColor!]){
   a.clearUpdateRanges();a.addUpdateRange(0,batch.count*a.itemSize);a.needsUpdate=true
  }
 }
 dispose(){
  this.fleet.removeFromParent()
  this.fleet.geometry.dispose()
  this.fleet.material.dispose()
  this.fleet.dispose()
 }
}
