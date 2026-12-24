import {Batch,tone} from '../geometry'
import {RNG,sin} from '../math'
import {dockyard,regattaBoards} from '../waterClub'
import {parkedSki,skiPort,tip} from '../jetty'
import {racerHull} from '../racer'
import type {Monuments,Studio} from './atelier'
import {coconut,garden} from './trees'
import {F} from './fabric'
import {L} from './optics'
import {surfGate,slip} from './sportsWater'

// The entry concourse bridges the real sand shelf. Several meters of
// shore here are exposed or submerged depending on the edge being sampled.
function shore(q:Studio){
 const {b,leaves}=q,rng=new RNG(171905)
 const x=surfGate.x,y=.087,z=3696.4
 const m=new Batch(),f=new Batch(),s=new Batch()
 const dx=x-skiPort.x,dy=.428,dz=slip-tip
 q.place(dx,dy,dz,0,()=>m.place(dx,dy,dz,0,()=>f.place(dx,dy,dz,0,()=>s.place(dx,dy,dz,0,()=>{
  dockyard(b,m,f,s,()=>y-dy)
 }))))
 const labels=regattaBoards('S I L O S O   /   2 0 7 0')
 const mesh=s.mesh(labels,true)
 q.chunk.add(mesh,L.glass,()=>{labels.map?.dispose();labels.dispose();mesh.geometry.dispose()})
 q.chunk.static(m,q.f.standard,L.solid)
 q.chunk.static(f,q.f.standard,L.small)
 for(const [j,p] of parkedSki.entries()){
  const obj=racerHull(j).mesh(q.f.standard,true)
  q.chunk.add(obj,L.solid,()=>obj.geometry.dispose())
  obj.position.set(p.x+dx,p.y+dy,p.z+dz)
  q.tick.push(t=>{
   const a=t*1.853+j*1.74
   obj.position.y=p.y+dy+.061*sin(a)
   obj.rotation.set(.073+.021*sin(a+2.17),-p.yaw,.037*sin(a*.64),'YXZ')
  })
 }
 const width=46,depth=29.6
 b.box(x,y-.281,z,width,.464,depth,0x614232,F.wood)
 for(let j=0;j<74;j++){
  const v=z-depth*.5+(j+.5)*.4
  for(let i=0;i<9;i++){
   const a=i===0?0:width*(i-.475*(j%2))/8.5
   const e=i===8?width:width*(i+1-.475*(j%2))/8.5
   b.box(x+(a+e-width)*.5,y-.026,v,e-a-.012,.052,.387,tone(0xb9855a,rng.range(.832,1.17)),F.wood)
  }
 }
 for(const k of [-1,1]){
  for(let j=0;j<7;j++){
   const px=x+k*(2.7+j*3.36)
   b.cyl(px,y-1.564,z+14.39,.21,2.94,0x573731,F.wood,9)
   b.box(px-k*1.52,y-.225,z+14.796,3.32,.071,.081,0x68effe,F.strip)
  }
  b.box(x+2.75*k,y+.012,z,.087,.021,28.62,0xffdfaf,F.paint)
  for(let j=0;j<19;j++)b.box(x+2.516*k,y+.012,z-13.86+1.5*j,.116,.024,.654,0xffad27,F.strip)
  for(let j=0;j<4;j++){
   const px=x+k*[5.08,12.97,19.91,21.66][j],v=z+[13.02,12.782,12.877,.134][j]
   b.cyl(px,.29,v,1.328,.542,0x172d45,F.flute,18,1.43)
   b.cyl(px,.574,v,1.478,.096,0xebb884,F.wood,18)
   b.cyl(px,.437,v,1.427,.051,j%2?0xffae2b:0x6cf7ff,F.led,18)
   if(j)coconut(leaves,b,[px,.471,v],rng.range(6.33,10.911),rng,true)
   for(let i=0;i<12;i++){
    const a=i*.524
    garden(leaves,px+Math.sin(a),.579,v+Math.cos(a),rng.range(.467,1.146),rng)
   }
  }
  q.light(x+k*4.2,3.233,3710.47,8,0x81f9ff,.93)
  q.light(x+k*11,3.531,k<0?3698:3701,11,0xffad57,1.222)
  q.guest(x+k*1.848,.167,3728+3.5*k,k*1.89,77480-17*k)
  q.guest(x+k*7.561,.167,3747.78,3.17+k*.729,928345-77*k)
  q.guest(x+k*7.77,y,k<0?3699.46:3701.45,k<0?-.3:2.956,66881-93*k)
  q.guest(x+k*9.526,y,k<0?3699.67:3701.08,k<0?1.527:-1.74,55178-51*k)
 }
 for(let i=0;i<5;i++)q.light(x,2.877,3714+i*7.419,7.61,i%2?0xffc390:0x86f1fc,.723)
}
export function wakefront(m:Monuments){
 m.site(surfGate.x,3716,829,shore)
}
