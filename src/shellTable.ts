import * as T from 'three'
type RoomDisplay={scene:T.Object3D;camera:T.PerspectiveCamera;mat:T.Material;copies:(g:T.BufferGeometry,count:number)=>T.InstancedMesh}
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,dist2,lerp,max,sin,smooth,TAU} from './math'
import {columnOf,fullBoard,market,owner} from './congkak'
import {lodges} from './townPlan'
import type {ShellMatch} from './shellMatch'

const wood=0x8d4829,teak=0x9e5434,ink=0x472420,copper=0xd6924c,lime=0xffedaa
const jade=0x1b775d,clay=0xc54d35,pearl=0xf8e6c1
const surface=1.108,small=.097,spacing=.226,zPitch=.144,bank=.9221
export const shellCenters=Array.from({length:16},(_,i)=>
 ({x:market(i)?(i===7?-bank:bank):(columnOf(i)-3)*spacing,z:market(i)?0:zPitch*(owner(i)?-1:1)}))
const empty=fullBoard().pits

function well(b:Batch,i:number){
 const {x,z}=shellCenters[i],store=market(i),side=owner(i)
 const r=store?.124:small
 const rim=store?r+.011:r+.009
 const nx=store?.131:spacing/2,nz=store?2*zPitch:zPitch,h=surface
 const color=side?clay:jade
 const p=(a:number,d:number,y:number):V=>{
  const t=d*(store?1.639:1)
  return [x+d*cos(a),y,z+t*sin(a)]
 }
 const edge=(a:number):V=>{
  // Reproject a ring to the four edges of its rectangular stock.
  const c=cos(a),s=sin(a),k=1/max(abs(c),abs(s))
  return [x+c*nx*k,h,z+s*nz*k]
 }
 const steps=40
 const hollow=[
  [rim,h,side?0xab6034:0xb36535],[r+.005,h+.004,copper],[r,h+.004,store?color:lime],
  [r-.003,h-.004,ink],[r*.937,h-.034,store?color:teak],[r*.809,h-.066,wood],[r*.609,h-.079,0x663226],
  [r*.427,h-.087,ink],[.00001,h-.089,0x331e23]
 ]
 for(let j=0;j<steps;j++){
  const a=TAU*j/steps,t=TAU*(j+1)/steps
  b.quad(edge(a),p(a,rim,h),p(t,rim,h),edge(t),0xa25a35,S.teak,[0,0,.12,.03],[0,1,0])
  for(let k=0;k<hollow.length-1;k++){
   const [u,y]=hollow[k],[v,f,c]=hollow[k+1]
   b.quad(p(a,u,y),p(a,v,f),p(t,v,f),p(t,u,y),c,k===0?S.gilt:k<3?S.enamel:S.matte)
  }
 }
}
function iris(b:Batch,x:number,y:number,z:number,w:number,tint:number){
 for(let j=0;j<6;j++){
  const a=j*TAU/6,d=w*.673
  const q:V=[x,y,z],r:V=[x+cos(a)*w,y+.001,z+sin(a)*w]
  const arc=(f:number):V=>[x+cos(a+f)*d,y+.003,z+sin(a+f)*d]
  b.quad(q,arc(-.438),r,arc(.438),tint,S.enamel)
 }
 b.cyl(x,y+.004,z,w*.203,.009,pearl,S.stucco,8)
}
export function carve(){
 const b=new Batch()
 b.box(0,.999,0,2.051,.061,.571,ink,S.teak)
 b.box(0,1.017,0,2.112,.019,.606,copper,S.gilt)
 for(let i=0;i<16;i++)well(b,i)
 for(const dir of [-1,1]){
  const z=dir*.31
  b.box(0,1.053,z,2.109,.121,.045,dir===1?jade:clay,S.enamel)
  b.box(0,1.109,z,2.109,.029,.052,ink,S.teak)
  b.tile(0,1.124,z,2.11,.035,dir===1?jade:clay,S.enamel)
  b.box(0,1.084,dir*.332,2.102,.009,.008,copper,S.gilt)
  b.box(dir*1.058,1.063,0,.012,.096,.665,ink,S.teak)
  // Brass-bound canoe ends with a stylised carved wave on each side.
  const x=dir*.92
  for(const j of [-1,1]){
   const r=j*.261
   iris(b,x,1.112,r,.046,copper)
   b.tile(x+dir*.061,1.111,r,.031,.031,pearl,S.stucco,Math.PI*.25)
  }
  for(let j=-3;j<=3;j++){
   b.place(j*spacing,0,z,0,()=>{
    for(let k=-2;k<=2;k++)b.tile(k*.035,1.126,0,.016,.016,k?copper:lime,S.gilt,Math.PI*.25)
   })
  }
  for(let j=-3.5;j<4;j++){
   iris(b,j*spacing,1.109,dir*.242,.037,dir===1?0xffdf81:0xf6e0a7)
   b.tile(j*spacing,1.113,0,.039,.039,0xbe793b,S.gilt,Math.PI*.25)
  }
 }
 b.box(0,1.078,0,1.608,.069,.039,0x713721,S.teak)
 b.box(0,1.114,0,1.607,.006,.013,copper,S.gilt)
 for(let i=-3;i<=3;i++)iris(b,i*spacing,1.118,0,.032,i===0?clay:jade)
 return b
}
// A cowrie has a domed back and a tapered dark seam edged with small teeth.
export function cowrie(){
 const b=new Batch(),gold=0xe3a25d
 b.oval(0,0,0,.023,.014,.015,0xffedc5,S.stucco,10,7)
 b.oval(0,.0124,0,.018,.0025,.003,0x663526,S.matte,9,4)
 for(const i of [-1,1]){
  for(let j=-3;j<=3;j++){
   const h=.0136-.00042*abs(j)
   b.box(j*.0043,h,i*.00453,.0022,.0021,.0057,gold,S.enamel)
  }
 }
 b.oval(-.011,.005,-.006,.006,.0076,.006,0xfce2a5,S.enamel,6,4)
 return b
}
const probe=new T.Vector3(),obj=new T.Object3D()
function spot(i:number,k:number,v:T.Vector3){
 const store=market(i),q=shellCenters[i]
 const count=store?20:8,l=k%count,h=Math.floor(k/count)
 const theta=l*2.399963+h*1.491+i*5.238
 const r=(store?.098:.074)*Math.sqrt(l/count)
 const rise=(l/count)**1.96*(store?.037:.032)
 v.set(q.x+r*cos(theta),surface-.068+rise+h*(store?.019:.022),q.z+(store?1.713:1)*r*sin(theta))
 return v
}
const start=new T.Vector3(),finish=new T.Vector3()
export class ShellTable{
 root=new T.Group()
 frame:T.Mesh
 private pieces:T.InstancedMesh
 private count=0
 private id=-1
 private projected=new T.Vector3()
 constructor(private d:RoomDisplay){
  this.frame=carve().mesh(d.mat,true)
  this.pieces=d.copies(cowrie().geometry(true),98)
  this.pieces.frustumCulled=false
  this.root.add(this.frame,this.pieces);d.scene.add(this.root)
 }
 lens(a:ShellMatch){
  const cam=this.d.camera,q=lodges[a.venue]
  const distance=3.131,portrait=cam.aspect<.96
  const angle=portrait?.198:.319
  const width=max(portrait?1.133:1.328,cam.aspect*(portrait?1.096:.761))
  cam.position.set(q.x,surface+distance*cos(angle),q.z+distance*sin(angle))
  cam.lookAt(q.x,surface-.008,q.z)
  cam.fov=Math.atan(width/cam.aspect/distance)*360/Math.PI
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 project(i:number,labels=false){
  const q=shellCenters[i],r=this.root.position
  const z=labels&&!market(i)?.413*(q.z<0?-1:1):q.z
  const p=this.projected.set(q.x+r.x,surface,z+r.z).project(this.d.camera)
  return {x:50+p.x*50,y:50-p.y*50}
 }
 private scatter(v:T.Vector3,k:number,turn=0,scale=1){
  obj.position.copy(v)
  obj.rotation.set(.217*sin(k*7.948)+turn,2.39*k+turn,.165*cos(k*9.129)-.351*turn)
  obj.scale.setScalar(scale);obj.updateMatrix()
  this.pieces.setMatrixAt(this.count++,obj.matrix)
 }
 draw(a?:ShellMatch){
  const c=this.d.camera.position
  const id=a?a.venue:lodges.findIndex(q=>dist2(q,c)<36**2)
  this.root.visible=id>=0
  if(id<0){this.id=-1;return}
  if(!a&&this.id===id)return
  this.id=a?-1:id
  const q=lodges[id],table=a?.table||empty,s=a?.transfer
  this.root.position.set(q.x,0,q.z)
  this.count=0
  for(let i=0;i<16;i++){
   const n=table[i]-(s?.from===i?s.n:0)
   for(let j=0;j<n;j++)this.scatter(spot(i,j,probe),i*103+j)
  }
  if(s&&a){
   const palm=a.pos>=0?shellCenters[a.pos]:shellCenters[0]
   const v=smooth(.001,.964,a.factor)
   const dst=shellCenters[s.to]||palm
   const grab=(z:T.Vector3,k:number,x:number,y:number)=>z.set(x+.047*cos(2.401*k),surface+.18+.006*k,y+.043*sin(k*2.3997))
   const held=a.hand-(s.from===-1?s.n:0)
   for(let k=0;k<held;k++){
    const x=lerp(palm.x,dst.x,v),z=lerp(palm.z,dst.z,v)
    this.scatter(grab(probe,k,x,z),61+k,a.factor,.849)
   }
   for(let k=0;k<s.n;k++){
    const f=clamp(v*1.176-.174*k/s.n)
    if(s.from!==-1)spot(s.from,table[s.from]-s.n+k,start)
    else grab(start,k,palm.x,palm.z)
    if(s.to!==-1)spot(s.to,table[s.to]+k,finish)
    else grab(finish,k,palm.x,palm.z)
    probe.lerpVectors(start,finish,f)
    probe.y+=f*(1-f)*(s.kind==='seed'?.273:.551+k*.071)
    this.scatter(probe,k+23,f*TAU)
   }
  }
  this.pieces.count=this.count
  this.pieces.instanceMatrix.needsUpdate=true
 }
}
export const nearShellTable=(p:T.Vector3)=>lodges.some(q=>dist2(q,p)<37**2)
