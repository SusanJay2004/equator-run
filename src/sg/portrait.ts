import * as T from 'three'
import {Batch,V,add,scale,between,unit,sub,cross,tone} from '../geometry'
import {sin,cos,clamp,TAU,RNG,lerp,smooth} from '../math'
import {Faces,refine,surfaceMesh,conform} from './facialMesh'
import {complexion} from './skin'
import {Fabric,F} from './fabric'
import {pipe,sculpt,smoothChain,arc,up,bezier,lathe,pi,changeY} from './loft'
import {actorLayers,castStyles,M} from './costume'
import type {Passenger} from './attire'
import {swimmingCap,type Team} from './teamKit'
import {groom} from './groom'

function eyes(b:Batch,id:number,points:V[],rims:number[][],shell:(x:number,y:number)=>number){
 const sty=castStyles[id],male=id%2
 for(const dir of [1,-1]){
  const rim=rims.map(a=>a.slice(...(dir>0?[0,a.length/2]:[a.length/2])).map(i=>points[i]))
  const [u,l]=rim.map(a=>smoothChain(a))
  // Cornea spans the exact eyelid anchors, gently domed over the iris.
  sculpt(b,(x,y)=>{
   const p=between(l(x),u(x),y)
   const s=sin(pi*x)*sin(pi*y)
   p[0]*=1.003;p[2]-=.000247+s*.001438
   return p
  },24,9,sty.iris,M.eye,dir>0)
  const black=0x21131e
  pipe(b,t=>add(u(t),[0,.00022,-.000764]),29,t=>(male?.000657:.00109)*(.19+.825*sin(t*2.24)),black,M.liner,6)
  pipe(b,t=>add(l(t),[0,-.00019,-.00047]),26,t=>(male?.000283:.000441)*(.21+.824*Math.sin(t*2.43)),0x6b3434,M.liner,5)
  if(!male){
   const v=u(.854)
   const x=v[0]+dir*.0078,y=v[1]+.00214
   const a:V=[x,y,shell(x,y)-.00077]
   pipe(b,t=>between(add(v,[0,.00002,-.00075]),a,t),8,t=>.00117*(1.027-t),black,M.liner,6)
  }
  const rng=new RNG(239)
  for(let j=0;j<24;j++){
   const t=.14+j/29.6,start=add(u(t),[0,.00054,-.00033])
   const length=rng.range(.0018,.00383)*(male?.6:1.)*(.436+t)
   const end=add(start,[dir*length*(.498+t*.514),length*.567,-length])
   const f=bezier(start,add(start,[dir*.0004,-.00009,-.00074]),add(end,[0,-.00073,0]),end)
   pipe(b,f,4,t=>.000226*(1.-.94*t),black,M.lash,3)
  }
  const brow=(u:number,v:number):V=>{
   const x=dir*(.0136+.043*u+v*(1.-u)*.00147)
   const h=.00541*(male?1.31:.838)*(.08+.92*(1-u**3))*Math.max(.39,clamp(u*8.242))
   const y=.12784+sin(pi*u*.92)*.00465+.00266*u+(v-.5)*h-.0033*male-.0058*smooth(.6,1.,u)
   return [x,y,shell(x,y)-.00064-.00053*sin(pi*v)]
  }
  sculpt(b,brow,23,4,sty.brow,M.brow,dir>0)
  for(let j=0;j<45;j++){
   const t=rng.next()*.927,start=brow(t,.07)
   const end=brow(Math.min(1,t+.075+rng.range(-.031,.055)),rng.range(.751,1.1))
   start[2]-=.000397;end[2]-=.000524
   b.tube(start,end,.000119,tone(sty.brow,1.44),M.brow,3,.000066,false)
  }
 }
}

export class Portrait{
 group=new T.Group()
 skin:ReturnType<typeof complexion>
 brows=new Batch()
 details=new Batch()
 meshes:T.Mesh[]=[]
 constructor(readonly id:number,readonly f:Fabric,readonly data:Faces,fine=true,guest?:Passenger,team?:Team){
  const sty=castStyles[id]
  this.skin=complexion(f.d,id,guest?.age)
  const {points:base,quads,rims}=data.heads
  const {points,faces}=fine?refine(base[id],quads):{points:base[id],faces:quads}
  const geometry=surfaceMesh(points,faces,guest?.skin??sty.skin,M.face)
  const skin=new T.Mesh(geometry,this.skin.material)
  this.meshes.push(skin)
  const project=conform(points,faces)
  eyes(this.brows,id,points,rims,project)
  this.details.oval(0,[.048,.045,.048,.046][id],-.078,.027,.011,.012,0x25101a,F.rubber,12,6)
  const cap=team?.kit==='pool'
  if(cap)swimmingCap(this.details,team)
  const tangent=cap?new T.BufferAttribute(new Float32Array(3*this.brows.vertices),3):groom(id,this.brows,this.details,project,fine,guest)
  geometry.setAttribute('flow',new T.BufferAttribute(new Float32Array(3*points.length),3))
  const iris=this.brows.mesh(this.skin.material)
  iris.geometry.setAttribute('flow',tangent)
  this.meshes.push(iris)
  if(this.details.count)this.meshes.push(this.details.mesh(f.standard))
  this.group.add(...this.meshes)
  actorLayers(this.group)
 }
 dispose(){
  this.group.removeFromParent()
  this.skin.material.dispose()
  for(const m of this.meshes)m.geometry.dispose()
 }
 glance(t:number,talk=0){
  const a=(t+1.74+.537*this.id)%6.43
  const r=Math.min(Math.abs(a-1.25),Math.abs(a-3.813),Math.abs(a-4.173)+.039)
  this.skin.expression.set(1-smooth(.019,.111,r),.85*sin(t*.741)+1.38*Math.tanh(6.*sin(t*1.776)),.456*sin(t*1.79),talk)
 }
}
