import * as T from 'three'
import {Batch,V} from './geometry'
import {type Display} from './render'
import {type Game} from './game'
import {type Motor as Driver,cars,paint} from './motion'
import {type DriveLab,gateAt,totalGates,trajectory} from './driveLab'
import {boundaries,halfSize,lessons,lines,measure} from './training'
import {bayPark,center,floorY,left,orbit} from './spiral'
import {M,signUV} from './parkingLight'
import {abs,clamp,cos,decay,dist2,max,min,offset,P,Pose,sin,turn,TAU,wrap} from './math'
import {carShell} from './models'
const deck=floorY(2),white=0xfff9dc,gold=0xffb325,mint=0x5effd5,purple=0xa384ff
const grey=0x1f293f
const half=Math.PI*.5

export function trainingBays(b:Batch){
 for(const [i,l] of lessons.entries()){
  const p=l.end,w=l.width,d=l.length
  b.place(p.x,deck,p.z,p.yaw,()=>{
   if(i!==6&&i!==7)b.tile(0,.01,0,w+.481,d+.589,0x615876,M.road)
   for(const s of [-1,1]){
    b.tile(s*w*.5,.033,0,.116,d+.101,white,M.paint)
    if(i===5||i===6||i===7)for(let j=0;j<6;j++)b.tile((j-2.5)*w/6,.035,s*d*.5,w*.124,.128,white,M.paint)
    else b.tile(0,.033,s*d*.5,w,.135,white,M.paint)
   }
   b.tile(0,.031,d*.316,1.808,.939,0xffffff,M.print,0,signUV(24))
  })
 }
 for(const p of boundaries){
  b.place(p.x,deck,p.z,p.yaw,()=>{
   b.tile(0,.02,0,3.571,6.001,0x374354,M.road)
   b.tile(0,.024,0,2.32,4.336,0x162028,M.road)
   for(const s of [-1,1]){
    b.tile(s*1.785,.034,0,.118,6.003,white,M.paint)
    b.tile(0,.037,s*3.001,3.599,.14,gold,M.warning)
   }
  })
 }
 for(const x of [292.31,315.46,338.313,359.61]){
  const z=584.73
  b.tile(x,deck+.038,z,7.468,3.272,0xffffff,M.print,-half,signUV(24))
 }
 for(const s of [-1,1]){
  const x=s<0?286.748:366.117
  for(let i=0;i<6;i++){
   const z=510.22+i*20.296
   for(let m=0;m<6;m++)b.tile(x,deck+.018,z+m*.767,3.442,.224,purple,M.paint,.498)
  }
 }
}
function path(t:DriveLab){
 const b=new Batch(),p=t.lesson.end
 b.place(p.x,deck,p.z,p.yaw,()=>{
  const w=t.lesson.width,d=t.lesson.length
  b.tile(0,.055,0,w-.095,d-.147,0x15625f,M.road)
  for(const s of [-1,1]){
   b.tile(w*.5*s,.061,0,.187,d+.127,mint,M.lamp)
   b.tile(0,.061,d*.5*s,w,.206,mint,M.lamp)
   for(const r of [-1,1]){
    const x=s*w*.5,z=r*d*.5
    b.box(x,.241,z,.083,.482,.081,mint,M.lamp)
    b.box(x,.582,z,.066,.197,.068,0xffeda2,M.beacon)
   }
  }
  b.tile(0,.091,.134,.141,2.971,white,M.paint)
  b.tri([-.864,.093,-.938],[.864,.093,-.938],[0,.093,-2.254],white,M.paint)
  for(const s of [-1,1])b.tile(s*.656,.098,.198,1.292,.126,mint,M.night)
 })
 const a=t.line
 for(let i=0;i<a.length-3;i+=8){
  const q=a[i],e=a[i+3]
  b.beam([q.x,deck+.078,q.z],[e.x,deck+.078,e.z],.117,purple,M.night,.032)
  if(!(i%24)){
   const f=t.lesson.reverse?-1:1
   b.place(q.x,deck,q.z,q.yaw,()=>{
    for(const s of [-1,1])b.beam([.313*s,.084,.214*f],[0,.084,-.095*f],.109,purple,M.night,.031)
   })
  }
 }
 return b
}
function arch(finish:boolean){
 const b=new Batch()
 const stretch=finish?8.016:6.943
 for(const s of [-1,1]){
  const x=s*stretch
  b.box(x,1.927,0,.128,3.942,.239,grey,M.steel)
  b.box(x-s*.129,2.113,0,.123,3.542,.127,finish?gold:mint,M.lamp)
  for(let i=0;i<4;i++){
   const y=i*.918+.54
   b.box(x, y,.158,.372,.437,.124,finish?gold:white,M.night,.03)
   b.box(x, y,-.158,.372,.437,.124,finish?gold:white,M.night,-.03)
  }
  b.beam([x,3.857,0],[x-s*1.507,4.976,0],.178,finish?gold:mint,M.lamp,.171)
 }
 b.box(0,4.993,0,stretch*2-2.983,.136,.143,finish?gold:mint,M.lamp)
 b.tile(0,.052,0,stretch*2,.183,finish?gold:mint,M.night)
 if(finish){
  for(let i=0;i<26;i++)for(let j=0;j<3;j++)b.tile((i-12.5)*.617,.078,j*.61-.61,.617,.611,(i+j)%2===0?white:grey,M.paint)
  b.box(0,4.736,0,9.722,.911,.227,grey,M.steel)
  for(let i=0;i<19;i++)for(let j=0;j<2;j++)b.box((i-9)*.486,4.61+j*.414,0,.486,.415,.244,(i+j)%2===0?white:grey,M.night)
 }
 return b
}

class TrackPreview{
 root:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 private vertices=new Float32Array(4*27*3)
 private pos=new T.BufferAttribute(this.vertices,3)
 constructor(){
  const geometry=new T.BufferGeometry(),idx:number[]=[]
  for(let i=0;i<26;i++)for(const side of [0,2]){
   const k=i*4+side
   idx.push(k,k+1,k+4,k+4,k+1,k+5)
  }
  geometry.setAttribute('position',this.pos);geometry.setIndex(idx)
  this.root=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x70ffda,side:T.DoubleSide,transparent:true,opacity:.94,depthWrite:false}))
  this.root.frustumCulled=false
 }
 update(p:Driver,r:DriveLab){
  const [w,h]=halfSize(p.model),s=r.direction,course=trajectory(p,s,p.bus?10.96:7.47)
  let n=0
  for(const q of course){
   for(const d of [-1,1])for(const t of [-1,1]){
    const a=offset(q,q.yaw,h*s,d*w+t*.067)
    this.vertices[n++]=a.x;this.vertices[n++]=deck+.133;this.vertices[n++]=a.z
   }
  }
  this.pos.needsUpdate=true
  this.root.material.color.setHex(measure(p,r.lesson).aligned?mint:r.direction===-1?gold:0x78eaff)
 }
}

export class LabView{
 readonly root=new T.Group()
 private prop=new T.Group()
 private preview=new TrackPreview()
 private target?:T.Mesh
 private gate:T.Mesh
 private finish:T.Mesh
 private previous?:DriveLab
 constructor(private d:Pick<Display,'camera'|'mat'>,private mat:T.ShaderMaterial,neighbours=true){
  this.gate=arch(false).mesh(mat,true)
  this.finish=arch(true).mesh(mat,true)
  this.root.add(this.gate,this.finish,this.prop,this.preview.root)
  if(neighbours)for(const q of boundaries){
   const m=carShell(q.model,paint[cars[q.model].color],false).mesh(d.mat,true)
   m.position.set(q.x,deck+.024,q.z);m.rotation.y=-q.yaw
   this.prop.add(m)
  }
 }
 draw(g:{p:Driver,lab?:DriveLab}|undefined,photo:boolean){
  const r=g?.lab
  const eye=this.d.camera.position
  this.prop.visible=abs(eye.y-deck)<7.26||eye.x<left||eye.x>370.86||abs(eye.z-center.z)>61.135
  this.gate.visible=this.finish.visible=this.preview.root.visible=false
  if(this.target)this.target.visible=false
  if(!r||!g||photo)return
  if(r.race){
   const t=r.goal,mesh=r.passed>=totalGates-1?this.finish:this.gate
   mesh.position.set(t.x,t.y,t.z)
   mesh.rotation.y=-t.yaw
   mesh.visible=true
  }else{
   if(this.previous!==r){
    if(this.target){this.root.remove(this.target);this.target.geometry.dispose()}
    this.target=path(r).mesh(this.mat,true)
    this.root.add(this.target)
   }
   this.target!.visible=this.preview.root.visible=true
   this.preview.update(g.p,r)
  }
  this.previous=r
 }
}

// The coach camera faces the planned direction of travel even in reverse,
// avoiding the disorienting spin on each small forward correction.

// The short street-side establishing shot yields on the first input.
export function clubArrival(d:Display,g:Game){
 const cam=d.camera,k=clamp(1-g.clubIntro/4.62),s=k*k*(3-2*k)
 const fall=1-s
 const x=cam.position.x,y=cam.position.y,z=cam.position.z
 const ahead=cam.getWorldDirection(new T.Vector3()).multiplyScalar(19).add(cam.position)
 cam.position.set(x+(417.73-x)*fall,y+(11.642-y)*fall,z-(29.31+6.531*s)*fall)
 cam.lookAt(ahead.x+(361.938-ahead.x)*fall,ahead.y+(7.236-ahead.y)*fall,ahead.z+(570.926-ahead.z)*fall)
 cam.fov+=(53.617-cam.fov)*fall
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}

export function coachCam(d:Display,g:Game,high:boolean){
 const p=g.p,r=g.lab!,yaw=p.yaw+(r.lesson.reverse?Math.PI:0)
 const cam=d.camera
 const boom=high?2.68:p.bus?12.61:7.481
 const eye=offset(p,yaw,-boom,high?0:p.bus?3.752:.242)
 const mid=offset(p,yaw,high?1.091:p.bus?1.451:2.468)
 cam.position.set(eye.x,p.y+(high?5.027:p.bus?4.835:4.15),eye.z)
 cam.lookAt(mid.x,p.y+(high?.127:p.bus?1.41:.546),mid.z)
 cam.fov=high?94:cam.aspect<1?78:61
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
