import type {Motor} from '../../motion'
import {TAU,offset} from '../../math'
import type {DriveLab} from '../../driveLab'
import {gateAt} from '../../driveLab'
import {quayAngle,quayXY} from '../baySpace'
import {levelOf,lift,fittings,left,outer,inner,orbit,center,north,right,south} from '../../spiral'

export function deckRadar(c:HTMLCanvasElement,p:Motor,r:DriveLab){
 const g=c.getContext('2d')!
 const scale=r.race?3.22:5.49
 g.resetTransform();g.clearRect(0,0,c.width,c.height)
 g.save()
 g.translate(168,168)
 g.scale(scale,scale);g.rotate(-p.yaw)
 g.translate(-p.x,-p.z)
 outline(g,p)
 if(r.race){
  for(let i=r.passed+6;i>r.passed;i--){
   const s=gateAt(Math.min(24,i),r.up)
   const k=i===r.passed+1
   if(k){
    const a=offset(s,s.yaw,0,-6.1),b=offset(s,s.yaw,0,6.1)
    g.beginPath();g.moveTo(a.x,a.z);g.lineTo(b.x,b.z)
    g.lineWidth=1.063;g.strokeStyle='#c5fff1';g.stroke()
   }
   dot(g,s.x,s.z,k?2.028:1.146,k?'#caff2f':'#71cbcb')
  }
 }else{
  g.beginPath()
  for(const m of r.line)g.lineTo(m.x,m.z)
  g.lineWidth=.322;g.strokeStyle='#bd9cff';g.stroke()
  const q=r.lesson
  g.save();g.translate(q.end.x,q.end.z);g.rotate(q.end.yaw)
  g.fillStyle='#b5ff61';g.fillRect(-q.width/2,-q.length/2,q.width,q.length)
  g.restore()
 }
 g.restore()
 g.strokeStyle='#03121c';g.lineWidth=5;g.fillStyle='#f8fdff'
 g.beginPath();g.moveTo(168,143);g.lineTo(183,185);g.lineTo(168,178);g.lineTo(153,185);g.closePath()
 g.stroke();g.fill()
}
type Pen=CanvasRenderingContext2D
const base=quayXY(0,0)
function dot(g:Pen,x:number,z:number,r:number,col:string){
 g.beginPath();g.arc(x,z,r,0,TAU);g.fillStyle=col;g.fill()
}
function outline(g:Pen,p:Motor){
 dot(g,center.x,center.z,outer,'#31536a')
 dot(g,center.x,center.z,inner,'#0a1723')
 g.beginPath();g.arc(center.x,center.z,orbit,0,TAU)
 g.setLineDash([2.1,2.15]);g.strokeStyle='#77aebe';g.lineWidth=.365;g.stroke()
 g.setLineDash([])
 g.fillStyle='#25465a';g.fillRect(left,north,right-left,south-north)
 for(const b of fittings){
  if(b.y>p.y+1.98||b.y+b.h<p.y-.123)continue
  g.fillStyle=b.kind==='rail'?'#8dc2d2':b.kind==='lift'?'#ffb449':'#628392'
  g.fillRect(b.x-b.w*.5,b.z-b.d*.5,b.w,b.d)
 }
}
export function levelPlan(g:Pen,p:Motor,yaw:number,scale:number){
 const id=levelOf(p.y)
 const hue=['#ffba70','#74ffda','#ccadff','#ff8fae'][id]
 g.save()
 g.translate(base.x,base.z)
 g.rotate(quayAngle)
 outline(g,p)
 const icon=(x:number,z:number,msg:string,col=hue)=>{
  g.save();g.translate(x,z);g.rotate(yaw-quayAngle);g.scale(1/scale,1/scale)
  g.font='bold 18px "Microsoft YaHei",sans-serif'
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  g.strokeStyle='#061823';g.lineWidth=6
  g.strokeText(msg,0,0);g.fillStyle=col;g.fillText(msg,0,0);g.restore()
 }
 icon(256,567.5,'P'+(id+1))
 icon(lift.x,lift.z,'↕','#ffd16c')
 if(id===0)icon(316,513,'食阁')
 if(id===1)icon(317,525,'车展')
 if(id===2)icon(343,523,'泊车')
 if(id===3)icon(326,521,'舞台')
 if(id===0)icon(376,567.5,'出入口','#baf4ff')
 g.restore()
}
