import {abs,clamp,cos,max,min,Pose,sin} from '../math'
import type {Point} from './pavement'

// A vertical prism with the plan of a rounded rectangle. Each segment of
// a height-clipped triangle is tested in car space. Circle chains lose
// as much as a wheel's width at the corners of a long, flat bumper.
export class Bumper{
 private cx=0;private cz=0
 private c=1;private s=0
 private w=0;private h=0;private r=0
 private slopeX=0;private slopeZ=0
 spread=0;reachX=0;reachZ=0
 private depth=0;private nx=0;private nz=0
 push=0;x=0;z=0;axle=0
 set(p:Pose,half:number,width:number,grade=0,bank=0){
  this.cx=p.x;this.cz=p.z
  const c=this.c=cos(p.yaw),s=this.s=sin(p.yaw)
  const r=this.r=width<.55?width*.86:min(.287,width*.28)
  const w=this.w=width-r,h=this.h=half-r
  this.reachX=w*abs(c)+h*abs(s)+r
  this.reachZ=w*abs(s)+h*abs(c)+r
  this.slopeX=grade*s+bank*c
  this.slopeZ=-grade*c+bank*s
  this.spread=abs(grade)*half+abs(bank)*width
  this.push=this.axle=this.x=this.z=0
  return this
 }
 offset(x:number,z:number){
  return (x-this.cx)*this.slopeX+(z-this.cz)*this.slopeZ
 }
 tree(x:number,z:number,radius:number){
  const x0=x-this.cx,z0=z-this.cz
  const u=x0*this.c+z0*this.s,v=x0*this.s-z0*this.c
  this.contact(u,v,u,v,this.r+radius)
 }
 edge(a:Point,b:Point,t=0,k=1){
  const ax=a.x-this.cx,az=a.z-this.cz,dx=b.x-a.x,dz=b.z-a.z
  const u=ax*this.c+az*this.s,v=ax*this.s-az*this.c
  const du=dx*this.c+dz*this.s,dv=dx*this.s-dz*this.c
  this.contact(u+t*du,v+t*dv,u+k*du,v+k*dv,this.r)
 }
 // Separating axes of the segment and the box, then the corner-to-end
 // axes of their circular dilation. Keep the deepest of all faces.
 private axis(x:number,z:number,a:number,b:number,reach:number){
  const neg=a+b>=0
  const depth=neg?reach-min(a,b):reach+max(a,b)
  if(depth<=this.push)return false
  if(depth<this.depth){
   this.depth=depth;this.nx=neg?-x:x;this.nz=neg?-z:z
  }
  return true
 }
 private corner(x:number,z:number,bx:number,bz:number,r:number){
  if(abs(x)<=this.w||abs(z)<=this.h)return true
  let dx=x-clamp(x,-this.w,this.w),dz=z-clamp(z,-this.h,this.h)
  const d=Math.sqrt(dx*dx+dz*dz)
  if(d<1e-8)return true
  dx/=d;dz/=d
  return this.axis(dx,dz,x*dx+z*dz,bx*dx+bz*dz,abs(dx)*this.w+abs(dz)*this.h+r)
 }
 private contact(ax:number,az:number,bx:number,bz:number,r:number){
  this.depth=Infinity
  if(!this.axis(1,0,ax,bx,this.w+r)||!this.axis(0,1,az,bz,this.h+r))return
  const dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
  if(len2>1e-10){
   const len=Math.sqrt(len2),x=-dz/len,z=dx/len
   const d=x*ax+z*az
   if(!this.axis(x,z,d,d,abs(x)*this.w+abs(z)*this.h+r))return
  }
  if(!this.corner(ax,az,bx,bz,r)||!this.corner(bx,bz,ax,az,r))return
  this.push=this.depth
  this.x=this.nx*this.c+this.nz*this.s
  this.z=this.nx*this.s-this.nz*this.c
  this.axle=clamp(az-dz*clamp((ax*dx+az*dz)/max(1e-12,len2)),-this.h,this.h)
 }
}
