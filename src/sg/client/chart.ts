import {clamp,dist2,P} from '../../math'
import {mallInk} from '../../amberVisit'
import {amber,deckOf,inAmber} from '../../amberPlan'
import {golden,nearMile,toMile} from '../goldenMile'
import {deckVisit} from '../baySpace'
import {levelPlan} from '../venues/deckRadar'
import {Atlas,Bounds} from '../atlas'
import {canvas,drawChart,mapBox} from '../mapInk'
import type {Guidance,Marker} from '../guidance'
import type {Island} from '../island'
import type {Route} from '../network'

type Brush=CanvasRenderingContext2D
export const signal='#e4ff48'
export const cyan='#62faff'
export function chevron(c:Brush,x:number,y:number,yaw:number,w=10,col=signal){
 c.save();c.translate(x,y);c.rotate(yaw)
 c.beginPath();c.moveTo(0,-1.4*w);c.lineTo(w*.94,w);c.lineTo(0,w*.59);c.lineTo(-.94*w,w);c.closePath()
 c.lineJoin='round';c.lineWidth=w*.48;c.strokeStyle='#081526';c.stroke()
 c.fillStyle=col;c.fill();c.restore()
}
export function marker(c:Brush,x:number,y:number,col:string,r=5,hot=false){
 c.fillStyle=col
 if(hot){
  c.save();c.globalAlpha=.23;c.beginPath();c.arc(x,y,2.09*r,0,Math.PI*2);c.fill();c.restore()
 }
 c.beginPath();c.arc(x,y,r,0,Math.PI*2)
 c.strokeStyle='#091828';c.lineWidth=r*.77;c.stroke();c.fill()
 if(hot){
  c.fillStyle='#061524';c.beginPath();c.arc(x,y,.51*r,0,Math.PI*2);c.fill()
 }
}
export function trail(c:Brush,p:P,goal:P&Pick<Marker,'walk'>,route:Route|undefined,scale:number,index=0,snap?:P){
 const line=(width:number,color:string,pattern:number[]=[])=>{
  c.setLineDash(pattern.map(a=>a/scale));c.lineWidth=width/scale;c.strokeStyle=color;c.stroke()
 }
 c.save();c.beginPath();c.moveTo(p.x,p.z)
 const sketch=goal.walk?.()
 if(sketch){
  for(const q of sketch)c.lineTo(q.x,q.z)
  c.lineCap=c.lineJoin='round';line(5.4,'#07162c');line(2.85,signal)
  c.restore();return
 }
 if(route){
  c.lineTo((snap??route.start).x,(snap??route.start).z)
  for(let j=index+1;j<route.path.length;j++){
   const q=route.path[j];c.lineTo(q.x,q.z)
  }
  c.lineCap=c.lineJoin='round';line(7,'#07162c');line(4,signal)
  c.beginPath();c.moveTo(route.end.x,route.end.z)
 }
 c.lineTo(goal.x,goal.z);line(4,'#071424',[3,4]);line(2.3,cyan,[3,4])
 c.restore()
}
export class RoadCache{
 ctx=canvas(1,1)
 box?:Bounds
 private ratio=1
 private metric=0
 constructor(readonly a:Atlas){}
 get near(){return this.metric}
 render(x:number,z:number,width:number,height:number,scale:number,names=false,pixel=1){
  const c=this.ctx
  const w=c.canvas.width=Math.ceil(width*pixel),h=c.canvas.height=Math.ceil(height*pixel)
  this.metric=scale
  this.ratio=pixel
  this.box=mapBox(x,z,w/(scale*pixel),h/(scale*pixel))
  drawChart(c,this.a,this.box,{names,grid:names})
 }
 paint(c:Brush){
  const b=this.box
  if(!b)return
  c.save()
  c.translate(b.left,b.top)
  const s=1/(this.metric*this.ratio)
  c.scale(s,s)
  c.drawImage(this.ctx.canvas,0,0);c.restore()
 }
}
export class Radar{
 private back:RoadCache
 private level=0
 private last=0
 private scale=.5
 constructor(private i:Island,private n:Guidance){
  this.back=new RoadCache(i.atlas)
 }
 draw(canvas:HTMLCanvasElement,extras:Marker[],now:number){
  if(now-this.last<41)return
  this.last=now
  const i=this.i,f=i.follow,p=i.p,n=this.n,b=this.back,up=p.mode==='heli'
  const w=canvas.width,h=canvas.height,x=p.x,z=p.z
  const c=canvas.getContext('2d')!
  const mall=p.mode==='foot'&&nearMile(x,z)&&inAmber(toMile(x,z),1.5)
  const level=mall?4:p.mode==='foot'?1:up||p.mode==='boat'?3:2
  const club=level<3&&deckVisit(p)
  const base=club?p.mode==='car'?1.812:2.862:level===4?4.5:level===1?1.57:level===2?.8:.42
  const s=base/(1+(up?clamp((p.y-13)/190)*.65:clamp((p.kmh-41)/176)*.481))
  const yaw=f.yaw+(p.mode==='foot'?0:f.pan)
  if(this.level!==level||!b.box)this.scale=s
  this.level=level
  const scale=this.scale+=(s-this.scale)*.065
  const r=Math.hypot(w*.5,h*.579)/scale
  if(!b.box||x-r<b.box.left||x+r>b.box.right||z-r<b.box.top||z+r>b.box.bottom||Math.abs(1-b.near/scale)>.37){
   const len=Math.ceil(Math.hypot(w,h)*1.69)
   b.render(x,z,len,len,scale)
  }
  const dx=w*.5,dy=h*.577
  c.save()
  c.translate(dx,dy);c.rotate(-yaw)
  c.scale(scale,scale);c.translate(-x,-z)
  c.fillStyle='#102638';c.fillRect(x-r,z-r,2*r,2*r)
  b.paint(c)
  if(club)levelPlan(c,p,yaw,scale)
  if(mall){
   c.save()
   c.translate(golden.x,golden.z);c.rotate(golden.angle)
   c.scale(golden.scale,golden.scale);c.translate(-amber.x,-amber.z)
   mallInk(c,deckOf(p.y/golden.height),false)
   c.restore()
  }
  for(const pin of extras){
   if(!pin.fan||dist2(pin,p)>(r+35)**2)continue
   const [first,...rays]=pin.fan()
   c.beginPath();c.moveTo(first.x,first.z)
   for(const q of rays)c.lineTo(q.x,q.z)
   c.closePath();c.fillStyle='rgba(255,71,43,.43)';c.fill()
   c.lineWidth=1.68/scale;c.strokeStyle='#ff9974';c.stroke()
  }
  if(n.goal)trail(c,p,n.goal,n.final?undefined:n.route,scale*.598,n.index,n.snap)
  c.restore()
  const u=Math.cos(yaw),v=Math.sin(yaw)
  const pin=(q:P,color:string,rad:number,hot=false)=>{
   const px=scale*(q.x-x),pz=scale*(q.z-z)
   const a=u*px+v*pz,e=-v*px+u*pz
   const fit=Math.max(1,Math.hypot(a/(w*.46),(e+h*.077)/(h*.45)))
   if(!hot&&fit>1)return
   marker(c,dx+a/fit,dy+e/fit,color,rad,hot)
  }
  for(const m of extras)if(dist2(m,p)<r*r)pin(m,m.color||cyan,7)
  if(n.goal)pin(n.goal,signal,10,true)
  chevron(c,dx,dy,p.yaw-yaw,15,'#fff')
  c.textAlign='center';c.fillStyle='#f3faff';c.lineWidth=6
  c.font='bold 21px Arial';c.lineJoin='round';c.strokeStyle='#061020'
  const north=Math.hypot(v/(w*.431),u/(h*.393))
  const nx=w*.5-v/north,ny=h*.5-u/north+7
  c.strokeText('N',nx,ny);c.fillText('N',nx,ny)
 }
}
