import {Batch,Ink,UV,V,add,between,cross,scale,sub,unit} from '../geometry'
import {TAU,clamp,cos,lerp,sin} from '../math'
import {K} from './lacquer'

export const graphite=0x171b22,slate=0x333d48,silver=0xb5c2cc,titanium=0x737980,dark=0x0b0e16
export const copper=0xe38533,brass=0xe4b060,light=0xcbf6ff,teal=0x10dce6,paint=0xeef1fa
export const sides=[-1,1] as const
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const signed=(x:number,p:number)=>Math.sign(x)*Math.pow(Math.abs(x),p)

type Patch=(u:number,v:number)=>V
/** Smooth normals across each rolled panel. Sharp seams are separate patches.
 * Reverse both winding and the normals at mirrored fairings. */
export function skin(b:Batch,nu:number,nv:number,fn:Patch,c:Ink,k:number,flip=false){
 const width=nu+1,p:V[]=[],m:V[]=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(fn(i/nu,j/nv))
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const o=j*width+i
  const u=sub(p[o+(i===nu?0:1)],p[o-(i?1:0)])
  const v=sub(p[o+(j===nv?0:width)],p[o-(j?width:0)])
  const n=flip?cross(v,u):cross(u,v)
  m.push(dot(n,n)>1e-23?unit(n):[0,1,0])
 }
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
  const a=j*width+i,h=a+width
  const uv:UV=[i/nu,j/nv,(i+1)/nu,(j+1)/nv]
  if(flip)b.quad(p[a+1],p[a],p[h],p[h+1],c,k,[uv[2],uv[1],uv[0],uv[3]],[m[a+1],m[a],m[h],m[h+1]])
  else b.quad(p[a],p[a+1],p[h+1],p[h],c,k,uv,[m[a],m[a+1],m[h+1],m[h]])
 }
}
function sample(rows:number[][],t:number,k:number){
 const a=clamp(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(a)),u=a-i
 const l=rows[Math.max(0,i-1)][k],m=rows[i][k],n=rows[i+1][k],h=rows[Math.min(rows.length-1,i+2)][k]
 const d=m-n
 return m+.5*u*(n-l+u*(2*l-5*m+4*n-h+u*(3*d+h-l)))
}
export function curve(pts:V[],t:number):V{return [sample(pts,t,0),sample(pts,t,1),sample(pts,t,2)]}

// Superelliptic cross sections indexed by longitudinal station. Width,
// upper and lower radii can differ at the same station.
type Station=[z:number,y:number,half:number,up:number,down:number]
export function loft(b:Batch,rows:Station[],c:Ink,k:number,exp=.77,n=28,steps=3){
 skin(b,n,steps*(rows.length-1),(u,v)=>{
  const a=u*TAU,s=sin(a)
  return [Math.max(.0006,sample(rows,v,2))*signed(cos(a),exp),
   sample(rows,v,1)+Math.max(.0006,sample(rows,v,s>0?3:4))*signed(s,exp),
   sample(rows,v,0)]
 },c,k)
}
export function tube(b:Batch,pts:V[],radius:number,c:Ink,k:number,count=5,n=8){
 const total=(pts.length-1)*count
 const rings:V[][]=[]
 let e:V=[0,1,0]
 for(let j=0;j<=total;j++){
  const t=j/total,mid=curve(pts,t)
  const normal=unit(sub(curve(pts,t+.002),curve(pts,t-.002)))
  if(Math.abs(dot(normal,e))>.99)e=[0,0,1]
  const x=unit(cross(normal,e)),y=unit(cross(x,normal))
  e=y
  rings.push([mid,x,y])
 }
 skin(b,n,total,(u,v)=>{
  const [p,x,y]=rings[Math.round(v*total)]
  return add(p,add(scale(x,radius*cos(u*TAU)),scale(y,-radius*sin(u*TAU))))
 },c,k)
}
export function outline(b:Batch,pts:V[],c:Ink,k:number,r=.002){
 tube(b,pts,r,c,k,3,6)
}
export function station(b:Batch,p:V,q:V,r:number,c:Ink,k=K.alloy,n=18){
 b.tube(p,q,r,c,k,n)
}
/** A chamfered panel, with a distinct polished perimeter and shaded back. */
export function blade(b:Batch,path:V[],delta:V,c:Ink,k:number,edge=K.carbon,width=.052){
 const center=scale(path.reduce((p,q)=>add(p,q)),1/path.length),l=path.length
 const up=unit(delta)
 const shape=(i:number)=>path[(i+l)%l]
 const inward=dot(cross(sub(shape(1),shape(0)),sub(center,shape(0))),up)<0
 for(let i=0;i<l;i++){
  const a=shape(inward?-i:i),d=shape(inward?-i-1:i+1)
  const x=between(a,center,width),y=between(d,center,width)
  const j=add(a,scale(delta,-.28)),h=add(d,scale(delta,-.28))
  const m=sub(a,delta),n=sub(d,delta)
  b.tri(x,y,center,c,k)
  b.quad(y,x,j,h,c,k)
  b.quad(h,j,m,n,graphite,edge)
  b.tri(n,m,sub(center,delta),graphite,K.liner)
 }
}
// Strip following a flare cut into the outer skin of a tank or wing.
export function stripe(b:Batch,top:V[],base:V[],c:Ink,k:number,flip=false,n=22,raise:V=[0,0,0]){
 skin(b,n,4,(u,v)=>add(between(curve(top,u),curve(base,u),v),scale(raise,Math.sin(v*Math.PI))),c,k,flip)
}
