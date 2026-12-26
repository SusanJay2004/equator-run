import {RNG,TAU,cos,sin} from '../math'
import type {V} from '../geometry'
import {entropy} from './atlas'
import type {Bumper} from './bumper'
import type {Point} from './pavement'

type Segment=[V,V,number,number]
export const treeSeed=(kind:number)=>new RNG(entropy(kind*773+523))

// Use one branch origin and one taper for both the bark and its collider.
// This consumes precisely the random draws before the crown is generated.
export function mainStem(kind:number,r:RNG,level=0){
 const parts:Segment[]=[]
 if(kind===3){
  const lean=r.range(-.684,1.133),n=level===0?8:3
  let a:V=[0,0,0]
  for(let i=0;i<n;i++){
   const b:V=[lean*((i+1)/n)**2,(i+1)/n*8.363,0]
   parts.push([a,b,.189-.07*(i/n),.177-.07*(i/n)])
   a=b
  }
 }else{
  const old=kind===0,t=r.range(0,TAU),u=r.range(0,TAU)
  const a:V=[0,-.36,0],b:V=[.107*cos(t),1.5,.107*sin(t)]
  const c:V=[b[0]+.206*cos(u),old?4.27:3.53,b[2]+.206*sin(u)]
  parts.push([a,b,old?.443:.327,.265],[b,c,.279,.222])
 }
 return parts
}

const shapes=Array.from({length:4},(_,kind)=>mainStem(kind,treeSeed(kind)))
export type Plant=Point&{yaw?:number;kind:number;height:number}

// Centre and radius are linear functions of height within each section.
// Index each section in all cells touched by either end, including a trunk
// just beyond a neighbouring cell boundary.
export class Stem{
 private x:number
 private y:number
 private z:number
 private radius:number
 private dx:number
 private dz:number
 private dr:number
 private height:number
 x0:number;x1:number;z0:number;z1:number
 stamp=0
 constructor(q:Plant,[a,b,ra,rb]:Segment,s:number,c:number){
  const h=q.height
  const x=this.x=q.x+a[0]*c-a[2]*s
  const z=this.z=q.z+a[0]*s+a[2]*c
  this.y=q.y-.04+a[1]*h
  const topX=q.x+b[0]*c-b[2]*s,topZ=q.z+b[0]*s+b[2]*c
  const height=this.height=(b[1]-a[1])*h
  this.dx=(topX-x)/height;this.dz=(topZ-z)/height
  this.radius=ra*h;this.dr=(rb-ra)*h/height
  this.x0=Math.min(x-ra*h,topX-rb*h);this.x1=Math.max(x+ra*h,topX+rb*h)
  this.z0=Math.min(z-ra*h,topZ-rb*h);this.z1=Math.max(z+ra*h,topZ+rb*h)
 }
 static add(q:Plant,install:(segment:Stem)=>void){
  const a=q.yaw??0,c=cos(a)*q.height,s=sin(a)*q.height
  for(const part of shapes[q.kind]??shapes[1])install(new Stem(q,part,s,c))
 }
 contact(bottom:number,top:number,body:Bumper|undefined,width:number,test:(x:number,z:number,r:number)=>void){
  const lift=body?body.offset(this.x,this.z):0
  const slope=body?1+lift-body.offset(this.x+this.dx,this.z+this.dz):1
  const low=Math.max(0,(bottom-this.y+lift)/slope)
  const high=Math.min(this.height,(top-this.y+lift)/slope)
  if(high<low)return
  // Bound horizontal sampling by the taper itself. The error of the
  // circular cover stays below 2 mm at this spacing on a thin palm.
  const n=Math.max(1,Math.ceil((high-low)*Math.hypot(this.dx,this.dz)/.033))
  for(let i=0;i<=n;i++){
   const h=low+(high-low)*i/n
   const x=this.x+this.dx*h,z=this.z+this.dz*h,r=this.radius+this.dr*h
   if(body)body.tree(x,z,r)
   else test(x,z,width+r)
  }
 }
 trace(origin:Point,d:Point,margin:number,best:number){
  const h=origin.y-this.y
  let lo=margin,hi=best
  if(Math.abs(d.y)<1e-9){
   if(h<0||h>this.height)return best
  }else{
   const a=-h/d.y,b=(this.height-h)/d.y
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
   if(hi<lo)return best
  }
  // Subtract the moving centre of the cone from the sight line. Solve
  // |P+tD|²=(r+t dr)² on the interval bracketed by the two caps.
  const u=d.x-this.dx*d.y,v=d.z-this.dz*d.y,w=this.dr*d.y
  const x=origin.x-this.x-h*this.dx+lo*u,z=origin.z-this.z-h*this.dz+lo*v
  const r=this.radius+h*this.dr+lo*w
  const a=u*u+v*v-w*w,b=x*u+z*v-r*w,c=x*x+z*z-r*r
  if(c<=0)return lo
  const k=b*b-a*c
  if(k<0)return best
  const root=Math.sqrt(k)-b
  if(root<=0)return best
  const t=lo+c/root
  return t<=hi?t:best
 }
}
