import {activeTrains,platformHeight,trackHeight,type Train} from '../../src/rail'
import {dist2,sin,cos,offset,mod} from '../../src/math'
import {alignments,stops,serviceList} from '../../src/sg/expressLine'
import {axleFrame} from '../../src/sg/trainFrame'
import type {Driver} from './driver'
import type {SceneProps} from './sceneProps'
import {section,barrier} from './passengerKit'

export const platform=platformHeight-trackHeight
const gaps=new Float32Array(stops.length*2)
export function trainSet(s:SceneProps,q:Train,distance:number,base:number){
 const line=q.service.line
 const near=distance<165**2,inside=distance<83**2
 for(let j=-1;j<=1;j++){
  const p=axleFrame(q,j),yaw=p.yaw-Math.PI*.5
  const id=section(line,j),key=base+(j+1)*8
  if(!near){s.put(key,id+6,p,p.y,yaw,0,-p.pitch);continue}
  s.put(key,id,p,p.y,yaw,0,-p.pitch)
  if(inside){
   s.put(key+1,id+1,p,p.y,yaw,0,-p.pitch)
   for(let k=0;k<3;k++){
    const sign=k%2?-1:1,x=[-3.38,j===-1?1.9:2.37,3.87][k]
    const chair=offset(p,p.yaw,x*cos(p.pitch),sign*1.184)
    const agent=s.actor(2377+base*4+(j+1)*4+k,chair,p.y+platform+sin(p.pitch)*x,p.yaw-sign*Math.PI*.5,.484,.04)
    agent.phone=k===1
   }
  }
  if(j!==0)s.put(key+4,id+4+Number(q.service.dir<0),p,p.y,yaw,0,-p.pitch)
  for(let k=0;k<2;k++){
   const along=(k?1:-1)*.786*q.door
   const door=offset(p,p.yaw,along*cos(p.pitch),-.112*q.door)
   s.put(key+2+k,id+2+k,door,p.y+along*sin(p.pitch),yaw,0,-p.pitch)
  }
 }
}
// Use one timetable for exterior shots, nearby platforms and the boarding
// camera. A 1024-slot ring remains unique for every simultaneous service.
export function renderExpress(s:SceneProps,g:Driver){
 const now=g.tour?.railClock??g.i.clock+g.remainder
 const p=g.i.p
 gaps.fill(0)
 activeTrains(now,q=>{
  if(q.service.line===1&&g.tour?.nightExpress!==undefined)return
  if(q.stop!==-1)gaps[q.stop*2+Number(q.service.dir<0)]=q.door
  const centre=alignments[q.service.line].at(q.x,q.z)
  const d=dist2(centre,p)
  if(d<(g.i.quality?957:568)**2)trainSet(s,q,d,20000+q.service.id*32768+mod(q.run,1024)*32)
 },serviceList)
 for(const stop of stops){
  if(dist2(p,stop)>226**2)continue
  for(let k=0;k<2;k++){
   const u=gaps[2*stop.id+k]
   for(const sign of [-1,1]){
    const door=offset(stop,stop.angle+Math.PI/2,sign*.808*u,(k?1:-1)*(4.229+.179*u))
    s.put(530+stop.id*4+k*2+Number(sign>0),barrier(sign),door,stop.y+platform,stop.angle)
   }
  }
 }
}
