import * as T from 'three'
import {Batch,S} from './geometry'
import {dist2,heading,lerp,min,sin,TAU} from './math'
import type {RidgeRunner,RidgeCourse} from './ridgeRunner'
import type {Motor} from './motion'

type Display={camera:T.PerspectiveCamera,mat:T.Material,scene:T.Object3D,copies:(geo:T.BufferGeometry,count:number)=>T.InstancedMesh}
type Scenery={awnings:{mesh:{visible:boolean},x:number,z:number}[]}
const mint=0x44ffe2,amber=0xffb52d,ivory=0xfff1bc,carbon=0x141c24
function reel(d:Display){
 const b=new Batch()
 b.box(0,0,0,.639,.413,.102,carbon)
 b.box(0,.035,0,.576,.249,.123,amber,S.strip)
 b.box(0,-.15,0,.405,.068,.133,0x54616a)
 b.box(0,.031,0,.38,.084,.144,carbon)
 for(const s of [-1,1]){
  b.tube([s*.143,.031,-.079],[s*.143,.031,.079],.058,ivory,S.lamp,9)
  b.tube([s*.143,.031,-.086],[s*.143,.031,.086],.029,carbon,0,8)
 }
 b.ring([0,0,0],.534,.015,amber,S.guide,24,true,.27,TAU-.27)
 b.ring([0,0,0],.603,.014,ivory,S.strip,16,true,1.23,4.131)
 return b.mesh(d.mat)
}
function beacon(d:Display,finish=false){
 const b=new Batch(),hue=finish?amber:mint
 for(const s of [-1,1]){
  b.beam([s*1.424,-.521,0],[s*1.424,1.726,0],.044,hue,S.guide)
  for(let j=0;j<3;j++)b.box(s*1.424,1.798+j*.122,0,.065,.056,.063,ivory,S.strip)
  b.beam([s*1.427,1.72,0],[s*1.166,1.473,0],.045,hue,S.strip)
  b.beam([s*1.398,.074,0],[s*.85,.074,0],.068,hue,S.strip)
  b.beam([s*.117,1.947,0],[0,1.811,0],.049,hue,S.guide)
 }
 if(finish){
  for(let i=0;i<9;i++)for(let j=0;j<2;j++){
   b.box((i-4)*.312,2.633+j*.292,0,.312,.292,.025,(i+j)%2?carbon:ivory,S.strip)
  }
 }
 return b.mesh(d.mat)
}
export class RidgeMarkers{
 readonly group=new T.Group()
 private rings:T.Mesh[]
 private handle:T.Mesh
 private cards:T.Mesh[]
 private path:T.InstancedMesh
 private matrix=new T.Matrix4()
 private halo:T.Mesh
 constructor(private d:Display,district:RidgeCourse,layer:number){
  const {roofCards}=district
  this.rings=[beacon(d),beacon(d,true)]
  this.group.add(...this.rings)
  const b=new Batch()
  b.box(0,-.011,0,.237,.194,.296,carbon)
  for(const s of [-1,1]){
   b.box(s*.123,-.099,0,.039,.284,.275,amber,S.enamel)
   b.beam([s*.138,-.211,0],[s*.231,-.377,-.102],.049,carbon)
  }
  b.tube([-.278,-.364,-.134],[.278,-.364,-.134],.038,amber,S.chrome,8)
  this.handle=b.mesh(d.mat)
  const chip=reel(d)
  this.cards=roofCards.map(q=>{
   const o=chip.clone();o.position.set(q.x,q.y+.969,q.z);return o
  })
  const path=new Batch()
  for(const s of [-1,1])path.beam([s*.203,0,.115],[0,0,-.089],.048,mint,S.guide)
  this.path=d.copies(path.geometry(),24);this.path.frustumCulled=false
  this.halo=new T.Mesh(new T.CylinderGeometry(.844,.92,2.733,18,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.01,.89,.69,.23*pow(1.-v.y,2.));}'
  }))
  this.group.add(...this.cards,this.handle,this.path,this.halo)
  this.group.traverse(o=>o.layers.set(layer))
  d.scene.add(this.group)
 }
 update(run:RidgeRunner,p:Motor,sc:Scenery,photo:boolean,assist:boolean){
  const {roofCards,wire,surface}=run.course
  const eye=this.d.camera.position
  const dx=eye.x-p.x,dz=eye.z-p.z,range=dx*dx+dz*dz
  if(!photo&&range>1)for(const a of sc.awnings){
   if(!a.mesh.visible)continue
   const u=a.x-p.x,v=a.z-p.z
   const k=(u*dx+v*dz)/range
   if(k>-.083&&k<1.39&&(u-dx*k)**2+(v-dz*k)**2<2.54**2)a.mesh.visible=false
  }
  this.group.visible=true
  const t=run.clock
  for(let i=0;i<this.cards.length;i++){
   const card=this.cards[i],q=roofCards[i]
   card.visible=run.free&&!photo&&!run.cards.includes(i)&&dist2(p,q)<95**2
   if(!card.visible)continue
   card.position.y=q.y+1.019+.142*sin(2.8*t+i)
   card.rotation.set(.13,sin(.72*t+i)*.594-heading(q,eye),.21*sin(2.7*t))
  }
  const zip=run.line
  this.handle.visible=!!zip
  if(zip){
   const q=wire(zip.from,zip.to,run.timeOnLine)
   this.handle.position.set(q.x,q.y,q.z);this.handle.rotation.y=-heading(zip.from,zip.to)
  }
  for(const gate of this.rings)gate.visible=false
  this.halo.visible=this.path.visible=false
  if(!run.next&&!run.route[0]||zip||photo||run.fromGround)return
  const q=run.next||run.route[0],end=run.gate===run.path.gates.length-1,marker=this.rings[end?1:0]
  if(!run.free&&q.line===undefined&&dist2(q,p)>1.21){
   marker.visible=true
   marker.position.set(q.x,q.y+.112,q.z)
   marker.rotation.y=-heading(run.checkpoint,q)
  }
  this.halo.visible=!end&&dist2(q,p)>4&&(!run.free||run.route.length===1)
  this.halo.position.set(q.x,(run.free?surface(q.x,q.z):q.y)+1.231,q.z)
  if(!assist)return
  if(run.free&&run.route[0].way==='滑索')return
  const path=this.path,dist=Math.sqrt(dist2(p,q))
  const a=heading(p,q)
  const first=2.54+((t*1.614)%1.983)
  let n=0
  for(let u=first;u<min(36,dist-1.44)&&n<24;u+=1.983){
   const x=lerp(p.x,q.x,u/dist),z=lerp(p.z,q.z,u/dist),y=surface(x,z)
   if(y<2)continue
   this.matrix.makeRotationY(-a);this.matrix.setPosition(x,y+.201,z)
   path.setMatrixAt(n++,this.matrix)
  }
  path.count=n;path.visible=n>0;path.instanceMatrix.needsUpdate=true
 }
}
