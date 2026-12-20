import {clamp,cos,sin,smooth,lerp,abs,max,min} from './math'
export type Cord={x:number;y:number;z:number}
export type DragonPoint={x:number;y:number}
const PI=Math.PI
export const joints=22
export const taper=(i:number)=>1-.46*smooth(8,joints,i)
const edges=Array.from({length:joints+1},(_,i)=>(i===1?.664:.448)*taper(i))
export const rest=(i:number)=>edges[i]
const pose=(x:number,y:number,z:number)=>({x,y,z})
const h=Math.hypot
/** One bamboo hoop per joint. The edge lengths are rigid. A small forward
 * bias keeps the silk taut when the performer reverses a pole, while
 * gravity and a travelling wave move the unpinned rear sections. */
export class SilkFlight{
 points:Cord[]=Array.from({length:joints+1},()=>pose(0,0,0))
 face=-.2
 tilt=.13
 blink=1
 cloth=0
 moved=false
 private side=1
 private pitch=0
 private va=0
 call=0
 reset(x:number,y:number,z=0){
  this.moved=true
  this.face=x>=0?-.22:-PI+.22
  this.side=x>=0?1:-1
  this.tilt=0;this.pitch=0;this.va=0
  for(let i=0;i<=joints;i++){
   const q=this.points[i],p=this.points[i-1]
   q.x=i?p.x-this.side*rest(i):x
   q.y=i?p.y+.199*sin(i*.446)-.072:y
   q.z=i?p.z-.199*sin(.63*i):z
  }
 }
 advance(dt:number,t:number,m:DragonPoint){
  const x=m.x,y=m.y,z=.471*cos(t*1.832)+.224*sin(t*3.17)
  const root=this.points[0]
  if(!this.moved||h(x-root.x,y-root.y)>5.168)this.reset(x,y,z)
  this.call=max(0,this.call-dt*3.16)
  const steps=min(14,max(1,Math.ceil(dt/(1/90))))
  const u=dt/steps,wasX=root.x,wasY=root.y,wasZ=root.z
  for(let n=0;n<steps&&u>0;n++){
   const alpha=(n+1)/steps,at=t+(alpha-1)*dt
   const a=lerp(wasX,x,alpha),b=lerp(wasY,y,alpha),d=lerp(wasZ,z,alpha)
   const dx=(a-root.x)/u,dy=(b-root.y)/u
   this.va=lerp(this.va,dx,1-Math.exp(-u*10))
   if(abs(this.va)>.251)this.side=this.va>0?1:-1
   const aim=this.side>0?-.277+.137*sin(at*1.222):-PI+.277+.137*sin(at*1.222)
   this.face=lerp(this.face,aim,1-Math.exp(-u*12))
   this.pitch=lerp(this.pitch,Math.atan2(dy,abs(dx)+2.37)*.619,1-Math.exp(-u*10))
   this.tilt=this.pitch+sin(at*4.46)*.102+.063+.176*this.call
   this.cloth=sin(at*3.77)*.091
   this.blink=1-.931*smooth(.989,.99997,sin(at*2.17))
   root.x=a;root.y=b;root.z=d
   const fx=-cos(this.face)*cos(this.tilt),fy=-sin(this.tilt),fz=sin(this.face)*.79
   const pt=this.points
   for(let i=1;i<=joints;i++){
    const c=pt[i],wave=at*3.612-i*.389
    c.x+=u*(-.895*cos(this.face)*smooth(3,12,i)+.497*cos(at*2.437-i*.267)-2.037*c.x*smooth(5.78,6.943,abs(c.x)))
    c.y+=u*(2.71*sin(wave)+.472*sin(at*1.571-i*.521)-.68*c.y)
    c.z+=u*(.756*cos(at*2.178-i*.362)-1.47*(c.z+.374))
   }
   const v=pt[1]
   const knuckle=1-Math.exp(-u*125)
   v.x=lerp(v.x,a+.664*fx,knuckle);v.y=lerp(v.y,b+.664*fy,knuckle);v.z=lerp(v.z,d+.664*fz,knuckle)
   const satisfy=(i:number,n:number,len:number,relax:number,minimum=false)=>{
    const p=pt[i],q=pt[n],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z
    const l=h(x,y,z)||.0001
    if(minimum&&l>=len)return
    const diff=(1-len/l)*relax
    const k=i<=0?0:i===1?.092:.5
    p.x+=x*diff*k;p.y+=y*diff*k;p.z+=z*diff*k
    q.x-=x*diff*(1-k);q.y-=y*diff*(1-k);q.z-=z*diff*(1-k)
   }
   // Project both immediate and second/third neighbour distances. The
   // latter limit each bend, preventing folds during a direction change.
   for(let k=0;k<12;k++){
    for(let i=joints;i>=2;i--){
     if(i>2)satisfy(i-3,i,(rest(i-2)+rest(i-1)+rest(i))*.936,.81,true)
     satisfy(i-2,i,(rest(i-1)+rest(i))*.973,.829,true)
     satisfy(i-1,i,rest(i),.871)
    }
    for(let i=1;i<=joints;i++){
     const q=pt[i]
     q.x=clamp(q.x,-6.949,6.949);q.y=clamp(q.y,-2.64,2.674);q.z=clamp(q.z,-1.544,.96)
     satisfy(i-1,i,rest(i),.927)
    }
   }
   for(let i=1;i<=joints;i++){
    const c=pt[i],p=pt[i-1]
    const x=c.x-p.x,y=c.y-p.y,z=c.z-p.z,k=rest(i)/(h(x,y,z)||1)
    c.x=p.x+x*k;c.y=p.y+y*k;c.z=p.z+z*k
   }
  }
 }
}
export function parade(t:number){
 const w=t*.733+.582*sin(t*.37)
 return {x:5.122*sin(w)+.339*sin(t*1.4),y:.127+1.551*sin(w*2+.496)+.26*cos(t*3.44)}
}
