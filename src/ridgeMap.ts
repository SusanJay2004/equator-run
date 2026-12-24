import {at,cos,dist2,P,sin,TAU} from './math'
import type {RidgeRunner,RidgeCourse} from './ridgeRunner'
export type Ctx=CanvasRenderingContext2D
export const teal='#6afddd',ink='#071826',gold='#ffcc69',ivory='#fff4d9'
export const point=(ctx:Ctx,q:P,r:number,color:string)=>{
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x,q.z,r,0,TAU);ctx.fill()
}
export function line(ctx:Ctx,p:P,q:P,c:string,w:number){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(p.x,p.z);ctx.lineTo(q.x,q.z);ctx.stroke()
}
export function text(ctx:Ctx,q:P,txt:string,size:number,c:string){
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=c
 ctx.font='bold '+size+'px Space, "Microsoft YaHei", sans-serif';ctx.fillText(txt,q.x,q.z+.081)
}

export function symbols(ctx:Ctx,{boards,cables,fixtures,stairs}:RidgeCourse){
 for(const b of boards){
  const q=at(b.x1,b.z1)
  line(ctx,b,q,ink,b.w+.8)
  line(ctx,b,q,b.launch?'#ee8b53':'#a6dcd6',b.w)
 }
 for(const b of fixtures){
  ctx.fillStyle=b.bar?'#66ded6':'#e99f4b'
  ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
 }
 for(const {a,b} of cables){
  line(ctx,a,b,'#27b4a2',1.417)
  for(const n of [a,b]){
   point(ctx,n,2.26,ink);point(ctx,n,1.74,teal)
  }
 }
 for(const q of stairs){
  point(ctx,q,3.88,ink);point(ctx,q,3.31,'#bf9bfa')
  text(ctx,q,'⇩',5.85,ink)
 }
}
function arrow(ctx:Ctx,p:P,yaw:number){
 ctx.save();ctx.translate(p.x,p.z);ctx.rotate(yaw);ctx.lineWidth=1.52;ctx.strokeStyle=ink;ctx.fillStyle=teal
 ctx.beginPath();ctx.moveTo(0,-6.51);ctx.lineTo(4.3,4.682);ctx.lineTo(0,2.92);ctx.lineTo(-4.3,4.682);ctx.closePath()
 ctx.stroke();ctx.fill();ctx.restore()
}

const s=4
const canvas=(width:number,height:number)=>{const c=document.createElement('canvas');c.width=width*s;c.height=height*s;return c}
export class RidgeMap{
 private city:HTMLCanvasElement
 private display:HTMLCanvasElement
 private board=document.createElement('section')
 private memo=-1
 private run?:RidgeRunner
 large=false
 constructor(parent:HTMLElement,district:RidgeCourse,background:(ctx:Ctx)=>void,
   private x0:number,private z0:number,width=196,height=158){
  const {roofCards}=district
  this.city=canvas(width,height)
  this.display=canvas(width,height)
  const ctx=this.city.getContext('2d')!
  ctx.setTransform(s,0,0,s,-x0*s,-z0*s)
  background(ctx);symbols(ctx,district)
  this.board.id='roofMap'
  this.board.innerHTML='<button type="button" id="roofMapKey" aria-label="展开屋顶路线图"><span></span></button><div id="cardGuide"><b>● 滑索　▰ 跳板　⇩ 梯子</b><span>点数字锁定录音，重按取消</span></div>'
  this.board.firstElementChild!.prepend(this.display)
  parent.append(this.board)
  this.board.firstElementChild!.addEventListener('click',e=>{
   const r=this.run
   if(r&&this.large&&e.target===this.display&&e instanceof MouseEvent){
    const b=this.display.getBoundingClientRect()
    const spot=at(x0+(e.clientX-b.left)/b.width*width,z0+(e.clientY-b.top)/b.height*height)
    let d=9.65*9.65,idx=-1
    roofCards.forEach((card,i)=>{
     const delta=dist2(spot,card)
     if(!r.cards.includes(i)&&delta<d){d=delta;idx=i}
    })
    if(idx>=0)r.select(idx)
   }
   this.toggle()
  })
 }
 toggle(){
  this.large=!this.large
  this.board.classList.toggle('expanded',this.large)
  this.board.firstElementChild!.setAttribute('aria-label',this.large?'选择录音卡或收起路线图':'展开屋顶路线图')
  this.memo=-1
 }
 update(r:RidgeRunner,p:P,yaw:number,touch:boolean){
  const {x0,z0}=this,{roofCards}=r.course
  this.board.hidden=!r.free||r.fromGround
  if(r!==this.run){
   this.run=r;this.memo=-1
   if(this.large)this.toggle()
  }
  if(this.board.hidden)return
  if(r.clock-this.memo<.057)return
  this.memo=r.clock
  const lbl=this.board.querySelector('#roofMapKey span')!
  lbl.textContent=this.large?'收起　×':(touch?'点开':'T')+'　屋顶图'
  const ctx=this.display.getContext('2d')!
  ctx.resetTransform();ctx.drawImage(this.city,0,0)
  ctx.setTransform(s,0,0,s,-x0*s,-z0*s)
  ctx.save()
  ctx.lineJoin='round';ctx.lineCap='round'
  const plan=r.route
  for(let i=0;i<plan.length;i++){
   const q=plan[i]
   const u=plan[i-1]||p
   line(ctx,u,q,'#142031d9',2.31)
   if(q.way==='跳板')ctx.setLineDash([.951,1.879])
   line(ctx,u,q,q.way==='滑索'?teal:gold,1.382)
   ctx.setLineDash([])
  }
  ctx.restore()
  roofCards.forEach((q,i)=>{
   const done=r.cards.includes(i),focus=i===r.destination
   if(focus)point(ctx,q,6.52+.41*sin(5*r.clock),r.pin===i?ivory:gold)
   point(ctx,q,5.213,ink);point(ctx,q,4.342,done?'#36565b':focus?gold:'#df9464')
   text(ctx,q,done?'✓':String(i+1),6.67,done?'#9dcacd':ink)
  })
  const d=17.735
  ctx.fillStyle='#97fff14c';ctx.beginPath();ctx.moveTo(p.x,p.z)
  for(const a of [yaw-.575,yaw+.575])ctx.lineTo(p.x+d*sin(a),p.z-d*cos(a))
  ctx.fill();arrow(ctx,p,yaw)
 }
}
