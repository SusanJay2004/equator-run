import * as T from 'three'
import {Batch,V,add,scale,between,unit,sub,cross,tone} from '../geometry'
import {sin,cos,clamp,TAU,RNG,lerp,smooth} from '../math'
import {Faces,refine,surfaceMesh,conform} from './facialMesh'
import {shareSeams} from './shareSeams'
import {complexion} from './skin'
import {Fabric,F} from './fabric'
import {pipe,sculpt,smoothChain,arc,up,bezier,lathe,pi,changeY} from './loft'
import {actorLayers,castStyles,M} from './costume'
import type {Passenger} from './attire'
import {swimmingCap,type Team} from './teamKit'
import {groom} from './groom'
import {scalp} from './scalp'
import {incisors,jawWeights} from './jaw'

function lidThrough(anchors:V[]){
 const path=smoothChain(anchors)
 // The corner vertices are tightly spaced. Arc length keeps the outer
 // lashes and the scleral gradient out of the tear duct on both sides.
 const end=anchors.length-1
 const lengths=[0]
 for(let i=1;i<=end;i++)lengths.push(lengths[i-1]+Math.hypot(...sub(anchors[i],anchors[i-1])))
 return (t:number)=>{
  let j=1
  const h=clamp(t)*lengths[end]
  while(j<end&&lengths[j]<h)j++
  const q=(h-lengths[j-1])/Math.max(1e-8,lengths[j]-lengths[j-1])
  return path((j-1+q)/end)
 }
}

export function eyes(b:Batch,id:number,points:V[],rims:number[][],shell:(x:number,y:number)=>number,fine:boolean){
 const sty=castStyles[id],male=id%2
 // The unused texture pair on each lash records its pivot in mm.
 // The signed depth distinguishes upper and lower fibres at the corners.
 const hinges:{from:number;to:number;upper:boolean;root:V|((t:number)=>V)}[]=[]
 for(const dir of [1,-1]){
  const [u,l]=rims.map(a=>lidThrough(a.slice(...(dir>0?[0,a.length/2]:[a.length/2])).map(i=>points[i])))
  const black=0x21131e
  sculpt(b,(x,y)=>{
   const p=between(l(x),u(x),y)
   const dome=sin(pi*x)*sin(pi*y)
   p[2]-=.00019+dome*.00176
   return p
  },fine?34:22,fine?13:8,sty.iris,M.eye,dir>0)
  let from=b.vertices
  const anchor=(root:V|((t:number)=>V),upper=true)=>{
   hinges.push({from,to:b.vertices,root,upper})
   from=b.vertices
  }
  // Sculpt the wet inner edge of the lower lid. The lashes start
  // behind this roll of tissue, never in the white of the eye.
  pipe(b,t=>add(l(t),[0,.000043,-.000323]),33,t=>(male?.000332:.000374)*(.3+.69*sin(t*3.132)),sty.skin,M.waterline,6)
  anchor(l,false)
  pipe(b,t=>add(u(t),[0,.000294,-.000534]),35,t=>(male?.000418:.000837)*(.158+.867*sin(t*2.371)),black,M.liner,6)
  anchor(u)
  if(!male){
   const v=u(.866)
   const x=v[0]+dir*.0087,y=v[1]+.00218
   const a:V=[x,y,shell(x,y)-.000723]
   pipe(b,t=>between(add(v,[0,.00014,-.000831]),a,t),8,t=>.00105*(1.017-t),black,M.liner,6)
   anchor(t=>between(v,u(1),t))
  }
  const rng=new RNG(239+id*17)
  const lashes=fine?46:21
  for(let j=0;j<lashes;j++){
   const t=.109+(j+rng.range(-.4,.2))*.888/lashes
   const start=add(u(t),[0,.000368,-.00054])
   const length=rng.range(.00264,.00518)*(male?.682:1.)*(.498+.631*t)
   const end=add(start,[dir*length*(t-.381)*1.37,length*(.576+.22*sin(t*3.)), -length])
   const f=bezier(start,add(start,[dir*.0002,-.00046,-.00083]),add(end,[0,-.00165,0]),end)
   pipe(b,f,4,t=>(male?.000147:.000181)*(1.-.941*t),black,M.lash,3)
   anchor(u(t))
   if(fine&&j%2===0&&t>.32){
    const low=add(l(t),[0,-.00047,-.00042])
    b.tube(low,add(low,[dir*(t-.28)*.00136,-.00191*t,-.00092]),.000094,0x633f39,M.lash,3,.000019,false)
    anchor(l(t),false)
   }
  }
  // Feathered brow hairs rise from the medial edge then turn with the
  // ridge. Each strand is fitted independently to the underlying mesh.
  const brow=(a:number,v:number):V=>{
   const x=dir*(.0128+.0416*a)
   const h=(male?.00695:.00497)*(.065+.935*(1.-a**3))*clamp(.614+a*3.1)
   const base=[.1267,.1255,.1263,.1259][id]
   const lift=[.00499,.00321,.00588,.00386][id]
   const y=base+smooth(.066,.708,a)*lift-.00539*smooth(.645,1.064,a)+h*(v-.5)+.00047*dir
   return [x,y,shell(x,y)-.000498]
  }
  const hairs=fine?(male?218:172):89
  for(let j=0;j<hairs;j++){
   const a=Math.pow(rng.next(),1.04)*.963,v=rng.range(-.069,.807)
   const to=clamp(a+rng.range(.039,.157)*(.74+.4*smooth(0,.5,a)))
   const tip=clamp(v+lerp(.518,-.144,smooth(.034,.814,a))+rng.range(-.178,.196))
   const start=brow(a,v),end=brow(to,tip)
   const middle=brow((a+to)*.5,(v+tip)*.5+.1)
   middle[2]-=.000144
   const dye=tone(sty.brow,rng.range(.922,1.714))
   const r=rng.range(.000077,.000177)*(male?.978:.871)*(fine?1:1.238)
   b.tube(start,middle,r*.524,dye,M.brow,3,r,false)
   b.tube(middle,end,r,dye,M.brow,3,.000021,false)
  }
 }
 return (g:T.BufferGeometry)=>{
  const uv=g.getAttribute('uv')
  for(const {from,to,root,upper} of hinges)for(let i=from;i<to;i++){
   const at=typeof root==='function'?root(uv.getY(i)):root
   uv.setXY(i,at[1]*1000,(upper?1:-1)*at[2]*1000)
  }
 }
}

const coordinates=new WeakMap<Faces,Map<number,V[]>>()
export function faceCoordinates(data:Faces,id:number,fine:boolean){
 let atlas=coordinates.get(data)
 if(!atlas)coordinates.set(data,atlas=new Map())
 const key=id*2+Number(fine)
 let coords=atlas.get(key)
 if(!coords){
  const numeric=data.uv.map(([s,t],j):V=>[s,t,data.occlusion[id][j]])
  coords=fine?refine(numeric,data.heads.quads).points:numeric
  atlas.set(key,coords)
 }
 return coords
}

export function headForm(id:number,data:Faces,fine=true,guest?:Passenger,team?:Team){
 const sty=castStyles[id],brows=new Batch(),details=new Batch()
 const {points:base,quads,rims}=data.heads
 const {points,faces}=fine?refine(base[id],quads):{points:base[id],faces:quads}
 const coords=faceCoordinates(data,id,fine)
 const geometry=surfaceMesh(points,faces,guest?.skin??sty.skin,M.face,coords)
 const project=conform(points,faces)
 const attach=eyes(brows,id,points,rims,project,fine)
 incisors(brows,base[id])
 details.oval(0,[.048,.045,.048,.046][id],-.078,.027,.011,.012,0x25101a,F.rubber,12,6)
 const cap=team?.kit==='pool'
 if(cap)swimmingCap(details,team)
 const tangent=cap?new T.BufferAttribute(new Float32Array(3*brows.vertices),3):groom(id,brows,details,project,fine,id%2||guest?.n===0||guest?.n===4?scalp(points,faces):undefined,guest)
 const form=new Float32Array(3*points.length)
 const mouth=jawWeights(data,id,fine)
 for(let i=0;i<coords.length;i++){
  form[i*3]=coords[i][2]
  form[i*3+1]=mouth[i][1]
  form[i*3+2]=mouth[i][2]
 }
 geometry.setAttribute('flow',new T.BufferAttribute(form,3))
 const iris=brows.geometry()
 attach(iris)
 iris.setAttribute('flow',tangent)
 shareSeams(iris)
 return details.count?[geometry,iris,details.geometry()]:[geometry,iris]
}

export class Portrait{
 group=new T.Group()
 skin:ReturnType<typeof complexion>
 meshes:T.Mesh[]=[]
 constructor(readonly id:number,readonly f:Fabric,readonly data:Faces,fine=true,guest?:Passenger,team?:Team,form?:T.BufferGeometry[]){
  this.skin=complexion(f.d,id,guest?.age,guest?.hair??[0x191828,0x25181a,0x38101c,0x534849][id])
  const geometry=form??headForm(id,data,fine,guest,team)
  for(const [i,g] of geometry.entries())this.meshes.push(new T.Mesh(g,i<2?this.skin.material:f.standard))
  this.group.add(...this.meshes)
  actorLayers(this.group)
 }
 dispose(){
  this.group.removeFromParent()
  this.skin.material.dispose()
  for(const m of this.meshes)m.geometry.dispose()
 }
 glance(t:number,talk=0,smile=0,run=0,phase=0){
  const a=(t+1.74+.537*this.id)%6.43
  const r=Math.min(Math.abs(a-1.25),Math.abs(a-3.813),Math.abs(a-4.173)+.039)
  // Fixate on one point, make a short saccade, then settle. Time-based
  // interpolation also works when the dressing room freezes or seeks.
  const focus=1.-.612*smile-.268*run
  const time=t+this.id*1.037+.082*sin(t*2.439)
  const i=Math.floor(time),u=smooth(.017,.117,time-i)
  const x=(i:number)=>1.12*sin(i*2.72)+.329*sin(i*1.75)
  const y=(i:number)=>.456*sin(i*3.57)+.114*cos(i*2.79)
  const gazeX=lerp(x(i-1),x(i),u)+.017*sin(t*7.77)
  const gazeY=lerp(y(i-1),y(i),u)+.009*cos(t*11.36)
  this.skin.expression.set(1-smooth(.019,.111,r),focus*gazeX,focus*gazeY,clamp(talk))
  const joy=clamp(.084+.071*sin(.72*t+this.id)+.781*smile+.151*talk)
  this.skin.gesture.set(joy,.186*sin(t*.98)+.71*smile+.522*talk,clamp(run),phase)
 }
}
