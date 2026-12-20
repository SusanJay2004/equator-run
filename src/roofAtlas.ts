import {at,cos,dist2,P,sin,TAU} from './math'
import {lots,lotBounds,masjid} from './gelam'
import {boards,cables,fixtures,roofCards,stairs} from './roofs'
import type {Rooftops} from './rooftopRun'
type Ctx=CanvasRenderingContext2D
const teal='#6afddd',ink='#071826',gold='#ffcc69',ivory='#fff4d9'
const x0=619.5,z0=-453,s=4
const point=(ctx:Ctx,q:P,r:number,color:string)=>{
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x,q.z,r,0,TAU);ctx.fill()
}
function line(ctx:Ctx,p:P,q:P,c:string,w:number){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(p.x,p.z);ctx.lineTo(q.x,q.z);ctx.stroke()
}
function text(ctx:Ctx,q:P,txt:string,size:number,c:string){
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=c
 ctx.font='bold '+size+'px Space, "Microsoft YaHei", sans-serif';ctx.fillText(txt,q.x,q.z+.081)
}
function background(ctx:Ctx){
 ctx.fillStyle='#071e30';ctx.fillRect(x0,z0,196,158)
 for(let i=0;i<14;i++){
  const c='#b2dfdf13',x=620+i*16,z=-448+16*i
  line(ctx,at(x,z0),at(x,-295),c,.24);line(ctx,at(x0,z),at(x0+196,z),c,.24)
 }
 for(const q of lots){
  const b=lotBounds(q)
  ctx.fillStyle=q.row<2?'#436071':'#344e62'
  ctx.fillRect(b.x-b.w/2+.14,b.z-b.d/2+.19,b.w-.28,b.d-.38)
  ctx.fillStyle='#537689';ctx.fillRect(b.x-.372,b.z-b.d/2,.744,b.d)
 }
 ctx.fillStyle='#403f44'
 ctx.fillRect(masjid.x-27,masjid.z-22,54,44)
 point(ctx,masjid,14,'#605242')
 text(ctx,masjid,'金顶',4.59,'#ddc493')
 text(ctx,at(717.5,-383.77),'布索拉广场',4.36,'#96afbc')
 text(ctx,at(717.5,-345),'布索拉街',3.42,'#bddce7')
 text(ctx,at(718.1,-301.25),'南　入口',3.28,'#bddce7')
 text(ctx,at(802,-448.44),'▲ N',3.566,ivory)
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
const canvas=()=>{const c=document.createElement('canvas');c.width=196*s;c.height=158*s;return c}
export class RoofAtlas{
 private city=canvas()
 private display=canvas()
 private board=document.createElement('section')
 private memo=-1
 private run?:Rooftops
 large=false
 constructor(parent:HTMLElement){
  const ctx=this.city.getContext('2d')!
  ctx.setTransform(s,0,0,s,-x0*s,-z0*s)
  background(ctx)
  this.board.id='roofMap'
  this.board.innerHTML='<button type="button" id="roofMapKey" aria-label="展开屋顶路线图"><span></span></button><div id="cardGuide"><b>● 滑索　▰ 跳板　⇩ 梯子</b><span>点数字锁定录音，重按取消</span></div>'
  this.board.firstElementChild!.prepend(this.display)
  parent.append(this.board)
  this.board.firstElementChild!.addEventListener('click',e=>{
   const r=this.run
   if(r&&this.large&&e.target===this.display&&e instanceof MouseEvent){
    const b=this.display.getBoundingClientRect()
    const spot=at(x0+(e.clientX-b.left)/b.width*196,z0+(e.clientY-b.top)/b.height*158)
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
 update(r:Rooftops,p:P,yaw:number,touch:boolean){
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
