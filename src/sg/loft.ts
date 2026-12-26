import {V,Batch,UV,add,sub,unit,scale,cross,between} from '../geometry'
import {lerp,TAU,cos,sin,clamp} from '../math'
export const pi=Math.PI
export const up:V=[0,1,0],east:V=[1,0,0],north:V=[0,0,-1]
export const xyz=(x=0,y=0,z=0):V=>[x,y,z]
export const changeY=(p:V,d:number):V=>[p[0],p[1]+d,p[2]]
export const dot=(v:V,w:V)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2]
export const plus=(o:V,a:V,k:number):V=>[o[0]+a[0]*k,o[1]+a[1]*k,o[2]+a[2]*k]
export const len=(a:V)=>Math.sqrt(dot(a,a))
export function lathe(b:Batch,base:V,profile:number[][],n:number,c:number,f=0,start=0,end=TAU,ratio=1){
 for(let j=0;j<profile.length-1;j++){
  const [y,r,h,mat]=profile[j],[z,s]=profile[j+1]
  const k=y>z?-1:1
  const point=(a:number,v:number,u:number):V=>add(base,[u*cos(a),v,ratio*u*sin(a)])
  const norm=(a:number):V=>unit([cos(a)*Math.abs(z-y),(r-s)*k,sin(a)*Math.abs(z-y)/ratio])
  for(let i=0;i<n;i++){
   const p=lerp(start,end,i/n),q=lerp(start,end,(i+1)/n)
   const u=norm(p),v=norm(q)
   b.quad(point(p,y,r),point(q,y,r),point(q,z,s),point(p,z,s),h??c,mat??f,[r*p,y,r*q,z],[u,v,v,u])
  }
 }
}
export type Path=(t:number)=>V
export function pipe(b:Batch,path:Path,steps:number,radius:number|((t:number)=>number),c:number,m=0,sides=6,cap=false){
 const ring=(j:number,prev?:V)=>{
  const t=j/steps,q=path(t),r=typeof radius==='function'?radius(t):radius
  const heading=unit(sub(path(Math.min(1,t+.00071)),path(Math.max(0,t-.00071))))
  const normal=prev||unit(cross(heading,Math.abs(heading[1])>.93?east:up))
  const v=unit(cross(heading,normal)),u=unit(cross(v,heading))
  const points:V[]=[],ns:V[]=[]
  for(let i=0;i<sides;i++){
   const ang=TAU*i/sides
   const n=add(scale(u,cos(ang)),scale(v,sin(ang)))
   points.push(plus(q,n,r));ns.push(n)
  }
  return {u,q,r,heading,points,ns}
 }
 let a=ring(0)
 for(let i=1;i<=steps;i++){
  const d=ring(i,a.u)
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides
   b.quad(a.points[j],a.points[k],d.points[k],d.points[j],c,m,[j/sides,(i-1)/steps,(j+1)/sides,i/steps],[a.ns[j],a.ns[k],d.ns[k],d.ns[j]])
   if(cap&&i===1)b.tri(a.q,a.points[k],a.points[j],c,m,scale(a.heading,-1))
   if(cap&&i===steps)b.tri(d.q,d.points[j],d.points[k],c,m,d.heading)
  }
  a=d
 }
}
export function smoothChain(points:V[]):Path{
 return t=>{
  const a=clamp(t)*(points.length-1)
  const i=Math.min(points.length-2,Math.floor(a)),u=a-i,w=u*u,h=w*u
  const f=points[Math.max(0,i-1)],p=points[i],q=points[i+1],r=points[Math.min(points.length-1,i+2)]
  const k=(n:number)=>(p[n]*2+(q[n]-f[n])*u+(f[n]*2-5*p[n]+4*q[n]-r[n])*w+(3*p[n]-f[n]-3*q[n]+r[n])*h)*.5
  return [k(0),k(1),k(2)]
 }
}
export function stroke(b:Batch,points:V[],radius:number,c:number,s=0,n=6,steps=points.length*3){
 pipe(b,smoothChain(points),steps,radius,c,s,n,true)
}
// A wheel well ends on a chord above the road. A full cylinder pokes
// through the tarmac and flickers in the reflection on ramps.
export function archLiner(b:Batch,x:number,u:number,y:number,z:number,r:number,c:number,k:number,n:number){
 const v=Math.acos(Math.max(-1,Math.min(1,(.112-y)/r)))
 const N=Math.ceil(v*n/pi)
 const point=(a:number,i:number):V=>{
  const t=v*(i*2/N-1)
  return [a,y+r*cos(t),z+r*sin(t)]
 }
 const base=(a:number):V=>[a,.112,z]
 for(let i=0;i<N;i++){
  const p=point(x,i),q=point(x,i+1),s=point(u,i),t=point(u,i+1)
  b.quad(p,q,t,s,c,k)
  b.tri(base(u),s,t,c,k)
  b.tri(base(x),q,p,c,k)
 }
 b.quad(point(x,N),point(x,0),point(u,0),point(u,N),c,k)
}
export function arc(center:V,r:number,angle:number,d=r):V{
 return [center[0]+r*cos(angle),center[1],center[2]+d*sin(angle)]
}
export function bezier(a:V,b:V,c:V,d:V):Path{
 return t=>{
  const x=(i:number)=>a[i]*(1-t)**3+3*b[i]*t*(1-t)**2+3*c[i]*t*t*(1-t)+d[i]*t*t*t
  return [x(0),x(1),x(2)]
 }
}
export function sculpt(b:Batch,point:(u:number,v:number)=>V,xSteps:number,ySteps:number,c:number|((u:number,v:number)=>number),material:number,rev=false,uv:UV=[0,0,1,1]){
 const tap=(u:number,v:number)=>{
  const d=.0003
  const a=sub(point(Math.min(1,u+d),v),point(Math.max(0,u-d),v))
  const f=sub(point(u,Math.min(1,v+d)),point(u,Math.max(0,v-d)))
  return unit(rev?cross(f,a):cross(a,f))
 }
 const rows:{pos:V[],ns:V[]}[]=[]
 for(let j=0;j<=ySteps;j++){
  const pos:V[]=[],ns:V[]=[]
  for(let i=0;i<=xSteps;i++){
   const u=i/xSteps,v=j/ySteps
   pos.push(point(u,v))
   ns.push(tap(clamp(u,.0006,.9994),clamp(v,.0006,.9994)))
  }
  rows.push({pos,ns})
 }
 for(let j=0;j<ySteps;j++)for(let i=0;i<xSteps;i++){
  const a=rows[j],d=rows[j+1]
  const u=lerp(uv[0],uv[2],i/xSteps),v=lerp(uv[1],uv[3],j/ySteps)
  const h=lerp(uv[0],uv[2],(i+1)/xSteps),k=lerp(uv[1],uv[3],(j+1)/ySteps)
  const colour=typeof c==='number'?c:c((i+.5)/xSteps,(j+.5)/ySteps)
  b.quad(a.pos[i],a.pos[i+1],d.pos[i+1],d.pos[i],colour,material,[u,v,h,k],[a.ns[i],a.ns[i+1],d.ns[i+1],d.ns[i]])
 }
}
