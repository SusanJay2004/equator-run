import type {Game} from './game'
import {abs,clamp,cos,dist,floor,max,min,offset,P,sin,TAU} from './math'
import {apron,bayPark,center,fittings,floorY,inner,lane,left,levelOf,lift,market,north,orbit,outer,right,showroom,south,stage} from './spiral'
import {lines,halfSize,lessons,measure} from './training'
import {trajectory} from './driveLab'
const tint=['#ffb778','#5ceccf','#c7acff','#ff7595']
type Pen=CanvasRenderingContext2D
export function garageRadar(g:Game,c:Pen,w:number,h:number,yaw:number){
 const p=g.p,r=g.lab,n=levelOf(p.y),park=r&&!r.race,near=park?dist(p,r.goal):Infinity
 const a=park?p.yaw+(r.lesson.reverse?Math.PI:0):yaw
 const R=park?max(p.bus?13.762:8.113,min(33,near*1.245)):r?47.715:p.mode==='foot'?32.432:69.771
 const k=w/(R*2)
 const box=(x:number,z:number,w:number,d:number,yaw:number,color:string,outline=false)=>{
  c.save();c.translate(x,z);c.rotate(yaw)
  c.fillStyle=color;c.fillRect(-w/2,-d/2,w,d)
  if(outline){c.lineWidth=1.342/k;c.strokeStyle='#73ffcf';c.strokeRect(-w/2,-d/2,w,d)}
  c.restore()
 }
 const dot=(q:P,r:number,color:string)=>{
  c.beginPath();c.arc(q.x,q.z,r,0,TAU);c.fillStyle=color;c.fill()
 }
 const text=(q:P,s:string,col:string)=>{
  c.save();c.translate(q.x,q.z);c.rotate(a);c.scale(1/k,1/k)
  c.font='bold '+Math.round(w*.074)+'px Arial';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,0,0);c.restore()
 }
 const line=(a:P[],color:string,b=2,dash=0)=>{
  c.strokeStyle=color;c.lineWidth=b/k;c.setLineDash(dash?[dash/k]:[]);c.beginPath()
  for(const p of a)c.lineTo(p.x,p.z)
  c.stroke();c.setLineDash([])
 }
 c.save()
 c.fillStyle='#061926';c.fillRect(0,0,w,h)
 c.translate(w/2,h/2);c.rotate(-a);c.scale(k,k);c.translate(-p.x,-p.z)
 const road='#254253',side='#58768d'
 dot(center,outer+.74,side);dot(center,outer,road)
 box((left+right)/2,bayPark.z,right-left,south-north,0,road)
 dot(center,inner+.476,side);dot(center,inner,'#0b2534')
 for(const q of fittings){
  if(q.y>floorY(n)+2.73||q.y+q.h<floorY(n)-.04)continue
  box(q.x,q.z,q.w,q.d,0,q.kind==='rail'?'#b5cad7':q.kind==='column'?'#ffd778':q.kind==='block'?'#7b90a0':side)
 }
 if(r?.race){
  line(Array.from({length:69},(_,i)=>lane(i*TAU/68)),tint[n],2.1,4.71)
  if(r.ghost&&abs(r.ghost.y-p.y)<5.54)dot(r.ghost,3.78/k,'#85d8ff')
  dot(r.goal,5.38/k,'#5bffe0')
  text(r.goal,'•','#08212b')
 }else if(park){
  const t=r.lesson,m=measure(p,t),q=t.end
  line(r.line,'#cfbbff',1.5,4.314)
  box(q.x,q.z,t.width,t.length,q.yaw,m.aligned?'#239374':'#154e4c',true)
  const loc=offset(q,q.yaw,t.length*.311)
  c.save();c.translate(loc.x,loc.z);c.rotate(q.yaw);c.scale(1/k,1/k)
  c.fillStyle='#98ffdc';c.beginPath();c.moveTo(0,-5);c.lineTo(4,4);c.lineTo(-4,4);c.closePath();c.fill();c.restore()
  const course=trajectory(p,r.direction,p.bus?12:8),[u,v]=halfSize(p.model)
  for(const s of [-1,1]){
   line(course.map(b=>offset(b,b.yaw,v*r.direction,u*s)),r.direction===1?'#74ecff':'#ffb977',1.192,2.67)
  }
 }else{
  text(lift,'⇅','#fde2ad')
  if(!n)for(const q of market)dot(q,2.61/k,tint[n])
  if(n===1)for(let i=0;i<showroom.length;i++)text(showroom[i],String(i+1),tint[n])
  if(n===3)text(stage,'♫',tint[n])
  if(n===2)for(let i=0;i<lessons.length;i++)text(lessons[i].end,String(i+1),tint[n])
  text(center,'P'+(n+1),tint[n])
  line([lane(.24,orbit-3),lane(.53,orbit-3),lane(.63,orbit-5)],'#69eddb',2)
  line([lane(-.24,orbit+3),lane(-.53,orbit+3),lane(-.63,orbit+5)],'#ffbd60',2)
 }
 if(park){
  const [u,v]=halfSize(p.model)
  box(p.x,p.z,u*2,v*2,p.yaw,'#f6efda')
  const nose=offset(p,p.yaw,v*.517)
  box(nose.x,nose.z,u*1.731,.337*v,p.yaw,'#235473')
 }else{
  c.save();c.translate(p.x,p.z);c.rotate(p.yaw);c.scale(1/k,1/k)
  c.beginPath();c.moveTo(0,-9);c.lineTo(6,6);c.lineTo(0,4);c.lineTo(-6,6);c.closePath()
  c.fillStyle='#fff8e3';c.strokeStyle='#092333';c.lineWidth=2.15;c.stroke();c.fill();c.restore()
 }
 c.restore()
}
