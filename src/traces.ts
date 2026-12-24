import * as T from 'three'
import {Batch,S,V} from './geometry'
import {FX,SMALL} from './layers'
interface TraceSupport{
 mat:T.Material
 scene:T.Scene
 copies(g:T.BufferGeometry,n:number):T.InstancedMesh
}
import {type AnimalGroup,type Beast,type Habitat,shore} from './habitats'
import {cos,mod,sin,TAU} from './math'

const vertex=`
attribute vec4 trace;
attribute float baseZ;
attribute vec4 pattern;
varying vec2 field;
varying vec2 signal;
void main(){
 vec2 q=position.xy*trace.zw;
 vec2 axis=pattern.xy;
 vec2 rotated=vec2(q.x*axis.x-q.y*axis.y,q.x*axis.y+q.y*axis.x);
 field=position.xy*2.;
 signal=pattern.zw;
 gl_Position=projectionMatrix*viewMatrix*vec4(trace.x+rotated.x,position.z+trace.y,baseZ+rotated.y,1.);
}
`
const fragment=`
varying vec2 field;
varying vec2 signal;
void main(){
 float d=dot(field,field);
 if(d>=1.)discard;
 if(signal.y<0.){
  float soft=(1.-d)*(1.-d);
  gl_FragColor=vec4(.017,.026,.037,soft*signal.x);
 }else{
  float drift=signal.y;
  vec2 k=field;
  float l=length(k)+.016*sin(k.x*27.+drift*6.)*cos(k.y*24.-drift*4.);
  float ring=.5+.5*sin(44.*l-drift*7.4);
  float foam=smoothstep(.749,.989,ring);
  float light=(.225+.75*foam)*smoothstep(0.,.27,l)*(1.-smoothstep(.638,1.,l));
  gl_FragColor=vec4(.71,.955,1.,light*signal.x);
 }
}`
const maxMarks=128
function flutter(){
 const b=new Batch(),black=0x1e1429
 b.oval(0,0,0,.004,.004,.028,black,S.paint,9,5)
 b.tube([0,.002,-.021],[.006,.01,-.036],.0011,0x0e1125,S.matte,4)
 const top:V=[.056,0,-.041],base:V=[.006,0,-.011]
 b.tri([0,0,-.02],top,[.047,0,.016],black)
 b.tri([.047,0,.016],top,[.071,0,-.023],black)
 b.tri([0,0,-.02],[.047,0,.016],[0,0,.014],black)
 b.tri([.006,0,0],[.047,0,.011],[.041,0,.038],black)
 b.tri([.006,0,0],[.041,0,.038],[.01,0,.029],black)
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   const q:V=[.044+.014*cos(-1.21+j*.53),s*.0013,-.016+.017*sin(-1.21+j*.53)]
   const a:V=[.043+.014*cos(-.761+j*.53),s*.0013,-.016+.017*sin(-.761+j*.53)]
   b.tri([base[0],s*.0013,base[2]+.004*j],q,a,0xff8916,S.lamp)
   b.oval(q[0]+.008,0,q[2],.0028,.0018,.0031,0xffefcb,S.lamp,7,3)
  }
  b.tri([.011,.0018*s,.01],[.04,.0018*s,.014],[.034,.0018*s,.03],0xe4730c,S.lamp)
 }
 return b
}
export class TraceLayer{
 private stamps=new T.InstancedBufferAttribute(new Float32Array(maxMarks*4),4)
 private flags=new T.InstancedBufferAttribute(new Float32Array(maxMarks*4),4)
 private baseZ=new T.InstancedBufferAttribute(new Float32Array(maxMarks),1)
 private marks:T.Mesh<T.InstancedBufferGeometry>
 private butterfly?:T.Group
 private drops?:T.InstancedMesh
 private tr=new T.Object3D()
 private count=0
 constructor(private display:TraceSupport,private sea=shore,private fx=FX,private small=SMALL){
  const plane=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
  g.setAttribute('position',plane.attributes.position);g.setIndex(plane.index)
  g.setAttribute('trace',this.stamps);g.setAttribute('pattern',this.flags);g.setAttribute('baseZ',this.baseZ)
  const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,side:T.DoubleSide,depthWrite:false})
  mat.forceSinglePass=true
  this.marks=new T.Mesh(g,mat)
  this.marks.frustumCulled=false;this.marks.layers.set(this.fx);this.marks.visible=false
  display.scene.add(this.marks)
 }
 start(){
  this.count=0
  if(this.butterfly)this.butterfly.visible=false
  if(this.drops)this.drops.visible=false
 }
 mark(x:number,y:number,z:number,yaw:number,w:number,l:number,opacity:number,water=-1){
  if(this.count===maxMarks)return
  this.stamps.setXYZW(this.count,x,y,w,l)
  this.flags.setXYZW(this.count,cos(yaw),sin(yaw),opacity,water)
  this.baseZ.setX(this.count++,z)
 }
 finish(){
  this.marks.visible=!!this.count
  if(!this.count)return
  this.marks.geometry.instanceCount=this.count
  this.baseZ.needsUpdate=this.stamps.needsUpdate=this.flags.needsUpdate=true
 }
 imprint(q:Beast,ground:number,shape=1){
  const scale=q.size*shape
  this.mark(q.x,ground+.005,q.z,q.yaw,.471*scale,1.026*scale,.64)
 }
 activity(h:Habitat,a:AnimalGroup){
  const t=a.beat,shore=this.sea
  for(const [i,v] of a.creatures.entries()){
   if(h.id===0){
    if(v.swim>.21&&v.y>shore-.389)this.mark(v.x,shore+.012,v.z,v.yaw,1.237,2.104,.57,t)
    else if(v.swim<.1)this.imprint(v,h.at.y)
   }else if(h.id===1)this.imprint(v,h.at.y+(i?0:.355),.811)
   else if(h.id===3)this.imprint(v,h.at.y,i?.34:.74)
   else if(h.id===5)this.imprint(v,h.at.y+.226*v.rear,1.44)
  }
  if(a.splash>.002){
   if(!this.drops){
    const b=new Batch()
    b.oval(0,0,0,.013,.026,.013,0xbceef9,S.porcelain,6,3)
    const m=this.drops=this.display.copies(b.geometry(),48)
    m.layers.set(this.fx);m.frustumCulled=false;this.display.scene.add(m)
   }
   const v=a.creatures[0],q=this.tr,m=this.drops
   m.visible=true
   for(let i=0;i<48;i++){
    const u=mod(t*(1.71+.71*sin(i*4.771))+.347*i,1),d=.054+u*(.464+.194*sin(i*8.3)),s=TAU*i*.618
    q.scale.setScalar(a.splash*(1-.7*u)*(.822+.33*sin(i)))
    q.position.set(v.x+d*cos(s),shore+u*(1-u)*(.709+.49*cos(i*.94))*a.splash,v.z+d*sin(s))
    q.rotation.set(.95*(2*u-1),s,0)
    q.updateMatrix();m.setMatrixAt(i,q.matrix)
   }
   m.instanceMatrix.needsUpdate=true
   this.mark(v.x,shore+.018,v.z,0,2,2,.92*a.splash,t)
  }
  const p=a.insect
  if(p){
   if(!this.butterfly){
    const g=this.butterfly=new T.Group(),wing=flutter().mesh(this.display.mat)
    wing.layers.set(this.small)
    const other=wing.clone();other.scale.x=-1
    g.add(wing,other);this.display.scene.add(g)
   }
   const g=this.butterfly
   g.visible=true;g.position.set(p.x,p.y,p.z);g.scale.setScalar(1.283)
   g.rotation.set(.345*sin(5*t),3*t,.157)
   g.children[0].rotation.z=.581+.972*a.wingBeat
   g.children[1].rotation.z=-g.children[0].rotation.z
  }
 }
 dispose(){
  this.marks.removeFromParent()
  this.marks.geometry.dispose()
  if(this.marks.material instanceof T.Material)this.marks.material.dispose()
  this.drops?.removeFromParent()
  this.drops?.geometry.dispose()
  this.drops?.dispose()
  this.butterfly?.removeFromParent()
  const wing=this.butterfly?.children[0]
  if(wing instanceof T.Mesh)wing.geometry.dispose()
 }
}
