import {PerspectiveCamera,Vector3} from 'three'
import {clamp,max,min,round,hypot,abs,cos,sin} from './math'
import {dockPoint,closePivot} from './alarms'
import {windowGap,type FireShift} from './fireShift'
import {offWall,acrossWall,onWall,type Aim,type XYZ} from './swiftRig'

const pin=(a:FireShift,q:Aim)=>onWall(a.call.wall,q,a.stage==='wash'?windowGap:closePivot)
function project(cam:PerspectiveCamera,q:XYZ,w:number,h:number){
 const v=new Vector3(q.x,q.y,q.z).project(cam)
 return {x:(1+v.x)*w*.5,y:(1-v.y)*h*.5,z:v.z}
}
function radius(w:number,h:number){
 return clamp(min(.031*h,.0265*w),11,29)
}

// Intersect the real camera ray with the active facade. A press inside
// a ring selects its centre. Outside the rings the nozzle is continuous.
export function aimAt(cam:PerspectiveCamera,a:FireShift,w:number,h:number,x:number,y:number,touch=false){
 if(!a.working||!w||!h)return
 const r=radius(w,h),wash=a.stage==='wash',wall=a.call.wall
 let closest=r*(touch?1.67:1.12),q:Aim|undefined
 for(const s of wash?a.spots.filter(t=>t.heat>0):[dockPoint(a.focus)]){
  const p=project(cam,pin(a,s),w,h),d=hypot(p.x-x,p.y-y)
  if(abs(p.z)<=1&&d<closest){q=s;closest=d}
 }
 if(q)return {u:q.u,y:q.y}
 const eye=cam.position
 const ray=new Vector3(x*2/w-1,1-y*2/h,.5).unproject(cam).sub(eye)
 const dz=ray.x*sin(wall.yaw)-ray.z*cos(wall.yaw)
 if(abs(dz)<1e-7)return
 const distance=((wash?windowGap:closePivot)-offWall(wall,eye))/dz
 if(distance<=0)return
 const spot=ray.multiplyScalar(distance).add(eye)
 return {u:acrossWall(wall,spot),y:spot.y-wall.y}
}

const ring=(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,amount=1,width=2)=>{
 ctx.beginPath();ctx.arc(x,y,r,-Math.PI*.5,Math.PI*(amount*2-.5))
 ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
}
const glass='#04161fcc',ice='#81fdff',amber='#ffd575',white='#ffffff',mint='#8affb6'
export function overlay(canvas:HTMLCanvasElement,a:FireShift,cam:PerspectiveCamera){
 const c=canvas.getContext('2d')!
 const w=canvas.clientWidth,h=canvas.clientHeight,scale=min(2,window.devicePixelRatio||1)
 if(w<1||h<1)return
 if(canvas.width!==round(w*scale)||canvas.height!==round(h*scale)){
  canvas.width=round(w*scale);canvas.height=round(h*scale)
 }
 c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);c.lineCap='round'
 const r=radius(w,h),wash=a.stage==='wash'
 const at=(q:XYZ)=>project(cam,q,w,h)
 const screen=(p:Aim)=>at(pin(a,p))
 const hi=a.highlight
 if(wash){
  for(let i=0;i<a.spots.length;i++){
   const s=a.spots[i],{x,y,z}=screen(s)
   if(abs(z)>1)continue
   if(s.heat>0){
    const rr=hi===i?r*1.095:r*.78
    ring(c,x,y,rr,glass,1,r*.26)
    ring(c,x,y,rr,s.wet>0?ice:hi===i?white:amber,s.heat,r*.138)
    if(hi!==i){
     c.fillStyle=glass;c.beginPath();c.arc(x,y,r*.378,0,Math.PI*2);c.fill()
     c.fillStyle=amber;c.beginPath();c.arc(x,y,.136*r,0,Math.PI*2);c.fill()
    }
   }else if(a.clock-s.out<.742){
    const k=clamp((a.clock-s.out)/.79)
    c.globalAlpha=1-k;ring(c,x,y,r*(.76+k*.9),mint,1,.155*r)
    c.beginPath();c.moveTo(x-r*.29,y);c.lineTo(x-r*.063,y+r*.186);c.lineTo(x+r*.341,y-r*.298)
    c.stroke();c.globalAlpha=1
   }
  }
 }else{
  const {x,y}=screen(dockPoint(a.focus)),v=at(a.floor)
  const tint=a.aligned?mint:amber
  c.beginPath();c.setLineDash([4,5]);c.lineWidth=1.61;c.strokeStyle='#ebfdf7bb'
  c.moveTo(x,y);c.lineTo(v.x,v.y);c.stroke();c.setLineDash([])
  ring(c,v.x,v.y,r*.295,glass,1,4);ring(c,v.x,v.y,r*.291,ice)
  ring(c,x,y,r*1.221,glass,1,6);ring(c,x,y,r*1.221,tint,1,1.68)
  if(a.approach>0)ring(c,x,y,r*1.227,white,min(a.approach,1),4.43)
  const pad=r*1.28,dy=r*1.35
  c.beginPath();c.moveTo(x-pad,y+dy);c.lineTo(x-pad*.61,y+dy);c.lineTo(x-pad*.61,y+dy*1.35)
  c.moveTo(x+pad,y+dy);c.lineTo(x+pad*.61,y+dy);c.lineTo(x+pad*.61,y+dy*1.35)
  c.strokeStyle=tint;c.lineWidth=2;c.stroke()
 }
 const {x,y}=at(a.mark)
 const tint=wash?(hi<0?white:ice):a.aligned?mint:white
 const size=r*(a.primed?.93:1.083)
 c.save();c.translate(x,y)
 c.beginPath()
 for(let i=0;i<4;i++){
  c.moveTo(size*.34,0);c.lineTo(size*.748,0);c.rotate(Math.PI*.5)
 }
 c.strokeStyle=glass;c.lineWidth=r*.24;c.stroke()
 c.strokeStyle=tint;c.lineWidth=r*.112;c.stroke()
 ring(c,0,0,size*.182,glass,1,r*.227);ring(c,0,0,size*.182,tint,1,r*.111)
 c.restore()
}
