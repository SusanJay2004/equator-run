import * as T from 'three'
import {L,Optics} from './optics'
import {clamp} from '../math'

// Sparse, soft, local occlusion at ground contact. This is independent
// of the sun cascade, so the shoes and tyres also touch at night.
const vertex=`
varying vec2 coord;
varying vec3 state;
void main(){
 coord=uv*2.-1.;
 state=instanceColor;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((instanceMatrix*vec4(position,1.)).xyz-cameraPosition),1.);
}
`
const fragment=`
varying vec2 coord;
varying vec3 state;
void main(){
 vec2 u=abs(coord);
 float k=state.y>.5?max(u.x,u.y)*.67+length(u)*.33:length(u);
 float s=(1.-smoothstep(state.z,1.,k))*state.x;
 gl_FragColor=vec4(.001,.0018,.003,s);
}
`
export class GroundContacts{
 geo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
 material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1,side:T.DoubleSide})
 mesh:T.InstancedMesh
 private temporary=new T.Object3D()
 private tint=new T.Color()
 constructor(public d:Optics,public count=196){
  const a=this.mesh=new T.InstancedMesh(this.geo,this.material,count)
  a.setColorAt(0,this.tint)
  a.instanceMatrix.setUsage(T.DynamicDrawUsage)
  a.instanceColor!.setUsage(T.DynamicDrawUsage)
  a.frustumCulled=false;a.count=0;a.layers.set(L.halo);a.renderOrder=-11
  d.scene.add(a)
 }
 reset(){this.mesh.count=0}
 put(x:number,y:number,z:number,angle:number,w:number,h:number,strength:number,solid=0,rect=false,pitch=0,roll=0){
  const m=this.mesh,k=m.count
  if(k>=this.count||strength<.001)return
  const a=this.temporary
  a.position.set(x,y+.008,z)
  a.rotation.set(pitch,-angle,roll,'YXZ')
  a.scale.set(w,1,h)
  a.updateMatrix()
  m.setMatrixAt(k,a.matrix)
  m.setColorAt(k,this.tint.setRGB(clamp(strength),+rect,solid))
  m.count++
 }
 finish(){
  const a=this.mesh
  a.visible=a.count>0
  if(!a.visible)return
  a.instanceMatrix.needsUpdate=true
  a.instanceColor!.needsUpdate=true
 }
 dispose(){this.mesh.removeFromParent();this.mesh.dispose();this.geo.dispose();this.material.dispose()}
}
