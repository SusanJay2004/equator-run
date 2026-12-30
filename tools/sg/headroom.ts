import {containsXY,type Street} from '../../src/sg/atlas'
import {type Roadbed} from '../../src/sg/roadbed'
export type Crossing={upper:Street,lower:Street,i:number,j:number,t:number,u:number,x:number,z:number,sine:number}
export function* crossings(r:Roadbed,stacked=false):Generator<Crossing>{
 const a=r.a
 for(const s of a.streets){
  if(s.kind>=9||(s.flags&48)!==16||stacked&&s.kind<6)continue
  const p=s.points
  for(let i=0;i+2<p.length;i+=2){
   const x=p[i],z=p[i+1],dx=p[i+2]-x,dz=p[i+3]-z,len=Math.hypot(dx,dz)
   // Sample bounds in the existing grid, then intersect the actual centre lines.
   const count=Math.ceil(len/5)
   for(let part=0;part<count;part++){
    const v=(part+.5)/count,mx=x+dx*v,mz=z+dz*v
    for(const b of a.cell(mx,mz).streets){
     if(b===s||b.kind>5||b.flags&32||!containsXY(b,mx,mz,4))continue
     // Resolve unlabelled pedestrian links crossing a raised carriageway
     // *after* grading the motor network. A lower walkway may be intentional.
     const ambiguous=!!(b.flags&16&&(!(s.flags&128)||b.flags&128))
     if(ambiguous!==stacked)continue
     const q=b.points
     for(let j=0;j+2<q.length;j+=2){
      const xx=q[j],zz=q[j+1],cx=q[j+2]-xx,cz=q[j+3]-zz
      const den=dx*cz-dz*cx
      if(Math.abs(den)<.002)continue
      const t=((xx-x)*cz-(zz-z)*cx)/den,u=((xx-x)*dz-(zz-z)*dx)/den
      if(t<-.0001||t>1.0001||u<-.0001||u>1.0001)continue
      if(Math.min(Math.abs(u),Math.abs(1-u))<.00001&&Math.min(Math.abs(t),Math.abs(1-t))<.00001)continue
      if(part!==Math.min(count-1,Math.floor(Math.max(0,t)*count)))continue
      yield {upper:s,lower:b,i,j,t,u,x:x+dx*t,z:z+dz*t,sine:Math.abs(den)/len/Math.hypot(cx,cz)}
     }
    }
   }
  }
 }
}
