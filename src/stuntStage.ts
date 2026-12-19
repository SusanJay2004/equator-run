import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,dist2,lerp,max,min,mod,offset,Pose,RNG,sin,TAU} from './math'
import {Display,FX,REFLECT} from './render'
import {markUV} from './marks'
import type {StuntRun,Arch} from './stunt'

const ink=0x121d29,tire=0x242b36,steel=0x56616e,orange=0xff610a,sea=0x20e4d2,lime=0xcffa31,cream=0xeaeeda
const id={lift:104,rush:105,lean:106,apex:107,launch:108,soar:109,finish:110}
function place(m:T.Object3D,p:Pose){m.position.set(p.x,p.y,p.z);m.rotation.y=-p.yaw}
function frame(g:Arch){
 const b=new Batch(),lift=g.type==='soar'
 const r=g.r,h=lift?15.94:g.type==='finish'?7.93:5.9,tint=lift||g.type==='launch'?orange:g.type==='apex'||g.type==='lean'?sea:lime
 const y=lift?2.4:.063
 for(const s of [-1,1]){
  const pt=(q:number,a:number,z=0):V=>[q*s,a,z]
  const x=r+.14
  b.box(s*x,h*.5,0,.245,h,.197,ink,S.paint)
  b.box(s*x,h*.5,.114,.176,h,.088,tint,S.neon)
  b.box(s*x,.46,0,.397,.912,.47,ink,S.rubber)
  b.box(s*x,.634,.24,.335,.41,.071,tint,S.strip)
  b.beam(pt(x,h),pt(x-.719,h+.736),.207,tint,S.strip)
  b.beam(pt(x-.677,h+.701),pt(.72,h+.701),.173,ink,S.paint)
  b.beam(pt(x-.677,h+.701,.096),pt(.72,h+.701,.096),.083,tint,S.neon)
  for(let i=0;i<3;i++){
   const a=y+1.72+i*.622
   b.beam(pt(x-.057,a,.1),pt(x-.599,a-.25,.1),.135,tint,S.neon)
   b.beam(pt(x-.599,a-.25,.1),pt(x-.057,a-.526,.1),.135,tint,S.neon)
  }
  if(!lift)for(let i=0;i<5;i++)b.tile(s*x,.055,2.3+i*2.954,.164,1.41,tint,S.strip)
  if(lift){
   b.beam(pt(0,4.68),pt(1.12,5.624),.201,cream,S.strip)
   b.beam(pt(x,5.677),pt(2.37,5.677),.101,orange,S.strip)
  }
 }
 const w=g.type==='finish'?8.64:g.type==='launch'?3.765:5.63
 b.box(0,h+.72,0,w+.166,w*.252+.155,.281,steel,S.paint)
 b.panel(0,h+.72,.151,w,w*.25,Math.PI,cream,S.signLight,markUV(id[g.type]))
 b.tile(0,.072,0,2*r,.169,tint,S.guide)
 if(!lift)for(const s of [-1,1])b.tile(s*2.116,.071,3.58,.11,7.3,tint,S.guide)
 return b
}
function ramp(){
 const b=new Batch()
 b.quad([-3,0,7],[3,0,7],[3,2.94,-7],[-3,2.94,-7],0xff9a22,S.chevron,[0,0,6,14])
 b.box(0,1.425,-6.901,6,2.85,.2,tire)
 for(const s of [-1,1]){
  b.tri([s*3,0,7],[s*3,0,-7],[s*3,2.94,-7],ink,S.paint)
  b.beam([3*s,0,7],[3*s,2.94,-7],.173,lime,S.neon)
  b.panel(s*3.01,1.093,-3.63,5.4,1.35,s*Math.PI/2,cream,S.signLight,markUV(111))
  for(let i=0;i<6;i++)b.tile(3.02*s,.093,8+i*2.8,.138,1.965,lime,S.guide)
 }
 return b
}
function pitwall(r:RNG){
 const b=new Batch()
 for(let j=0;j<5;j++){
  const z=4.6*(j-2)
  b.box(0,.625,z,.53,1.25,4.492,tire,S.paint)
  b.panel(.27,.66,z,4.365,1.067,Math.PI/2,cream,S.signLight,markUV([111,112,113,114,112][j]))
  b.box(.26,1.245,z,.09,.076,4.49,j%2?orange:lime,S.strip)
  for(let i=0;i<6;i++){
   const d=z-1.735+.693*i
   const coat=r.pick([tire,orange,0x3daee5,lime,cream,0xff244c,0x0f5046])
   const skin=r.pick([0xfbb88e,0xd99059,0x7f4734,0xeb9c66])
   const x=r.range(-1.17,-.49),h=r.range(1.49,1.76)
   b.cyl(x,h-.219,d,.154,.473,coat,S.cloth,7,.234)
   b.oval(x,h+.159,d,.132,.163,.143,skin,S.skin,8,5)
   b.oval(x-.031,h+.232,d,.129,.129,.154,tire,S.rubber,8,5)
   if(r.chance(.291))b.cyl(x+.056,h+.287,d,.19,.063,coat,S.cloth,10)
   for(const k of [-1,1]){
    const arm=r.range(.1,.51)
    b.beam([x,h-.056,d+.19*k],[x+arm,h+.06,d+.26*k],.12,coat,S.cloth)
    const end:V=[x+arm+.089,h+r.range(.237,.714),d+r.range(.035,.32)*k]
    b.beam([x+arm,h+.06,d+.26*k],end,.097,skin,S.skin)
    if(r.chance(.34))b.box(...end,.106,.19,.096,cream,S.strip)
    b.beam([x,h-.42,d+.089*k],[x,.14,d+.16*k],.139,ink,S.cloth)
   }
  }
 }
 b.cyl(-1.9,3,-6,.12,6,steel,S.chrome,8)
 b.box(-1.9,5.84,-6,.42,.992,3,ink,S.paint)
 for(const i of [-1,0,1])b.oval(-1.66,5.84,-6+i*.89,.17,.396,.396,cream,S.front,10)
 return b
}
export class StuntStage{
 private gate:T.Mesh[]=[]
 private course=new T.Group()
 private details:T.Mesh[]=[]
 private streak:T.InstancedMesh
 private ping:T.Mesh
 private mat=new T.Matrix4()
 constructor(private d:Display,run:StuntRun){
  d.scene.add(this.course)
  const add=(m:T.Mesh,p:Pose)=>{
   place(m,p);m.layers.set(FX);this.course.add(m)
  }
  const templates=new Map<string,T.Mesh>()
  for(const a of run.gates){
   if(!templates.has(a.type))templates.set(a.type,frame(a).mesh(d.mat))
   const m=templates.get(a.type)!.clone()
   add(m,a);this.gate.push(m)
  }
  const pad=ramp().mesh(d.mat)
  for(const a of run.launch){
   const m=pad.clone()
   add(m,a)
   const f=run.pose((a.x>0?1905:3405)+7),b=run.pose((a.x>0?1905:3405)-7)
   m.rotation.order='YXZ';m.rotation.x=Math.atan((f.y-b.y)/14)
   this.details.push(m)
  }
  const wall=pitwall(new RNG(8236)).mesh(d.mat,true)
  for(const dist of [23,47,245,269,293,373,397,436,461,557,713,3389,3436,3462,3491,3642,3667,3692]){
   const a=run.pose(dist)
   for(const s of [-1,1]){
    const m=wall.clone()
    if(dist>200&&dist<650&&s>0&&dist!==373)continue
    const q={...a,...offset(a,a.yaw,0,s*9.32-(dist<707?4.61:0)),yaw:a.yaw+(s>0?Math.PI:0)}
    add(m,q);m.layers.enable(REFLECT);this.details.push(m)
   }
  }
  const b=new Batch()
  for(const s of [-1,1])b.beam([s*1.077,0,.442],[0,0,-.416],.232,lime,S.guide,.037)
  this.streak=new T.InstancedMesh(b.geometry(),d.mat,32)
  this.streak.layers.set(FX);this.streak.frustumCulled=false;this.course.add(this.streak)
  for(const s of [-1,1]){
   b.beam([s*1.34,.742,0],[0,-.028,0],.241,lime,S.neon)
   b.beam([s*.99,1.09,0],[0,.553,0],.146,cream,S.guide)
  }
  this.ping=b.mesh(d.mat);this.ping.layers.set(FX);this.course.add(this.ping)
 }
 show(b:StuntRun|undefined,photo:boolean,assist:boolean){
  this.course.visible=!!b
  if(!b)return
  const eye=this.d.camera.position
  for(const q of this.details)q.visible=dist2(eye,q.position)<267**2
  this.gate.forEach((q,i)=>q.visible=i>=b.index-1&&i<b.index+5&&dist2(eye,q.position)<455**2)
  const a=b.target
  this.ping.visible=!photo&&!!a
  if(a){
   place(this.ping,a)
   this.ping.position.y+=(a.type==='soar'?12.3:3.86)+sin(b.clock*3.97)*.35
  }
  const m=this.streak
  m.count=0
  if(assist&&!photo&&a)for(let i=0;i<32;i++){
   const s=b.distance+6.6+mod(b.clock*7,8.7)+i*8.7
   if(s>b.length)break
   const q=b.guide(s)
   if(b.launchPads.some(k=>dist2(q,k)<8**2))continue
   const ahead=b.guide(s+1.5)
   const x=Math.atan2(ahead.y-q.y,1.5)
   this.mat.makeRotationFromEuler(new T.Euler(x,-q.yaw,0,'YXZ')).setPosition(q.x,q.y+.124,q.z)
   m.setMatrixAt(m.count++,this.mat)
  }
  m.instanceMatrix.needsUpdate=true
 }
}
