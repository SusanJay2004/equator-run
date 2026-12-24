import {abs,clamp,heading,lerp,dist2,max,P} from './math'
export type Board=P&{x1:number,z1:number,y:number,y1:number,w:number,yaw:number,length:number,launch:boolean}
export type Obstacle=P&{y:number,w:number,d:number,h:number,bar:boolean}
export function overBox(p:Obstacle,x:number,z:number,r=.204){
 return abs(p.x-x)<p.w*.5+r&&abs(p.z-z)<p.d*.5+r
}

export type CableEnd=P&{y:number}
export const cableY=4.519
export function wire(a:CableEnd,b:CableEnd,t:number){
 return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)+cableY-4*t*(1-t)*1.489,z:lerp(a.z,b.z,t)}
}

export function boardProgress(b:Board,x:number,z:number){
 const dx=x-b.x,dz=z-b.z
 if(abs(dx)>b.length+b.w||abs(dz)>b.length+b.w)return -1
 const u=(b.x1-b.x)/b.length,v=(b.z1-b.z)/b.length
 if(abs(dx*v-dz*u)>b.w/2)return -1
 const f=(dx*u+dz*v)/b.length
 return f>=-.00001&&f<=1.00001?clamp(f):-1
}

export function makeBoardPhysics(tiles:(x:number,z:number)=>number){
 const boards:Board[]=[]
 const deck=(a:P,b:P,y:number,y1:number,w:number,launch=false)=>{
  boards.push({...a,x1:b.x,z1:b.z,w,y,y1,yaw:heading(a,b),length:Math.sqrt(dist2(a,b)),launch})
 }

 function surface(x:number,z:number){
  let y=tiles(x,z)
  for(const b of boards){
   const k=boardProgress(b,x,z)
   if(k>=0)y=max(y,lerp(b.y,b.y1,k))
  }
  return y
 }
 function kicker(x:number,z:number,dx:number,dz:number){
  return boards.find(b=>b.launch?(b.x1-b.x)*dx+(b.z1-b.z)*dz>0&&boardProgress(b,x,z)>=0:
   b.y===b.y1&&abs(dz)>abs(dx)&&boardProgress(b,x,z)>=0)
 }
 return {surface,kicker,boards,deck}
}
