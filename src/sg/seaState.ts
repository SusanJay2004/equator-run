import * as T from 'three'
import {swellVertex,type Swell} from '../swell'
import {L,type Uniforms,value} from './optics'
import {seaSurface} from './coastline'

const vertex=swellVertex+`
varying vec3 wp,ns,crest;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 ns=vec3(0.,1.,0.);
 crest=vec3(0.);
 if(uSwell.w>.0){
  float r=max(abs(position.x),abs(position.z));
  float edge=1.-smoothstep(156.,213.,r);
  float gain=.417+.583*smoothstep(3117.,3636.,w.z);
  seaState(w.xz,vec2(gain*edge,0.),w.y,ns,crest);
 }
 wp=w.xyz;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(w.xyz-cameraPosition),1.);
}`

// Keep the inner samples in fixed 0.4 m cells with progressively larger
// quads towards the horizon. The distant part remains a single plane.
function patch(low:boolean){
 const steps=low?88:119,snap=low?.65:.398
 const axis:number[]=[]
 for(let j=-steps;j<=steps;j++){
  const i=Math.abs(j)
  const t=Math.max(0,(i/steps-.47)/.53)
  axis.push(j*snap+Math.sign(j)*(229-snap*steps)*t*t*t)
 }
 axis.unshift(-9420);axis.push(9420)
 const n=axis.length,v=new Float32Array(n*n*3),triangles=new Uint16Array((n-1)**2*6)
 for(let i=0,k=0;i<n;i++)for(let j=0;j<n;j++){
  const a=i*n+j
  v[a*3]=axis[j];v[a*3+2]=axis[i]
  if(!i||!j)continue
  triangles[k++]=a-n-1;triangles[k++]=a-1;triangles[k++]=a-n
  triangles[k++]=a;triangles[k++]=a-n;triangles[k++]=a-1
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(v,3))
 g.setIndex(new T.BufferAttribute(triangles,1))
 return {g,snap:snap*4}
}
export class SeaState{
 private plane=new T.PlaneGeometry(18240,18240).rotateX(-Math.PI/2)
 private high?:ReturnType<typeof patch>
 // THREE.Vector4() defaults to a homogeneous point (w = 1), which
 // would enable the wave pass and suppress the very first tile move.
 private strength=new T.Vector4(0,0,0,0)
 private power=new T.Vector4(0,0,0,0)
 private wakes=Array.from({length:4},()=>new T.Vector4())
 readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 constructor(scene:T.Scene,shared:Uniforms,fragment:string,private reduced:boolean){
  const uniforms={...shared,uSwell:value(this.strength),uWake:value(this.wakes),uWakePower:value(this.power)}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  this.mesh=new T.Mesh<T.BufferGeometry,T.ShaderMaterial>(this.plane,mat)
  this.mesh.frustumCulled=false;this.mesh.layers.set(L.sea);this.mesh.renderOrder=54
  this.mesh.position.y=seaSurface
  scene.add(this.mesh)
 }
 move(x:number,z:number){
  if(this.strength.w<=0)this.mesh.position.set(x,seaSurface,z)
 }
 sea(s?:Swell,x=0,z=0){
  if(!s){
   this.mesh.geometry=this.plane
   this.strength.w=0
   return
  }
  const {g,snap:r}=this.high??=patch(this.reduced)
  const cx=Math.round(x/r)*r,cz=Math.round(z/r)*r
  this.mesh.geometry=g
  this.mesh.position.set(cx,seaSurface,cz)
  this.strength.set(cx,cz,s.t,s.strength)
  s.washes.forEach((w,i)=>{
   this.wakes[i].set(w.x,w.z,w.u,w.v)
   this.power.setComponent(i,w.power)
  })
 }
 dispose(){
  this.mesh.removeFromParent();this.mesh.material.dispose()
  this.plane.dispose();this.high?.g.dispose()
 }
}
