import * as T from 'three'
import {Batch,S,V,Ink} from './geometry'
import {Block} from './world'
import {CourtSession,courtY,courts,hoopLevel,hoopOffset,radius,rim} from './hoops'
import {markUV} from './marks'
import {Display,PLAYER,FX} from './render'
import {LightingMap} from './roads'
import {TAU,at,clamp,cos,dist2,offset,sin,min,max} from './math'

const steel=0x748d98,orange=0xff4115,cream=0xfff1cf,light=0xffdfab,dark=0x202f34,net=0xf1eee3
function circle(b:Batch,x:number,z:number,r:number,start=0,end=TAU){
 const pt=(angle:number,d:number):V=>[x+d*cos(angle),.213,z+d*sin(angle)]
 const step=(end-start)/40
 for(let i=0;i<40;i++){
  const t=start+step*i
  b.quad(pt(t,r),pt(t+step,r),pt(t+step,r+.061),pt(t,r+.061),cream,S.strip)
 }
}
function stand(m:Batch,s:number){
 m.cyl(0,1.899,-14.84,.104,3.422,steel,0,9)
 m.box(0,.94,-14.86,.48,1.42,.484,dark)
 m.beam([0,2.69,-14.84],[0,3.57,-12.963],.165,steel)
 m.beam([0,3.52,-14.84],[0,3.57,-12.963],.139,steel)
 const y=hoopLevel+.445
 m.box(0,y,-12.86,1.876,1.203,.091,0xc7dad9)
 m.box(0,y-.443,-12.723,.151,.104,.24,orange)
 for(const side of [-1,1]){
  m.box(side*.913,y,-12.796,.051,1.178,.049,dark)
  m.box(0,y+side*.571,-12.795,1.88,.055,.044,dark)
  m.box(side*.301,y-.193,-12.8,.044,.443,.051,0xdb3633)
  m.box(0,y-.193+side*.206,-12.8,.622,.036,.051,0xdb3633)
 }
 m.ring([0,hoopLevel,-hoopOffset],rim,.026,orange,S.strip,34)
 for(let i=0;i<12;i++){
  const t=TAU*i/12
  const p:V=[cos(t)*rim,hoopLevel-.014,-hoopOffset+sin(t)*rim]
  for(const k of [-1,1]){
   const q:V=[.14*cos(t+k*.883),hoopLevel-.384,-hoopOffset+.14*sin(t+k*.883)]
   m.beam(p,q,.009,net,S.cloth)
  }
 }
}
const colorSets=[[0x146760,0x337e73,0xe3774e],[0x233954,0x396a8b,0xe49945],[0x2b4861,0x266583,0xe16e53]]
export function communityCourt(b:Batch,m:Batch,sc:LightingMap,block:Block){
 const index=courts.findIndex(c=>dist2(c,block)<1)
 if(index<0)return false
 const {x,z}=block
 const [edge,color,key]=colorSets[index]
 b.tile(x,courtY,z,21.3,34.62,edge)
 b.tile(x,.189,z,15,28,color)
 for(const k of [-1,1]){
  b.tile(x+k*7.5,.208,z,.076,28.1,cream,S.strip)
  b.tile(x,.208,z+k*14,15,.072,cream,S.strip)
  b.tile(x,.193,z+k*11.09,4.89,5.8,key)
  b.tile(x,.205,z+k*8.2,4.89,.066,cream,S.strip)
  for(const i of [-1,1]){
   b.tile(x+i*2.445,.204,z+k*11.1,.063,5.81,cream,S.strip)
   b.tile(x+i*6.59,.204,z+k*12.49,.061,2.96,cream,S.strip)
   for(let j=0;j<4;j++)b.tile(x+i*2.53,.211,z+k*(9+j*.991),.199,.079,cream)
   b.box(x+i*9.585,3.733,z+k*11.62,.163,7.123,.191,steel)
   b.box(x+i*9.4,7.228,z+k*11.62,.59,.44,1.43,dark)
   b.box(x+i*9.187,7.081,z+k*11.62,.45,.194,1.374,light,S.lamp)
   sc.glow(at(x+i*5,z+k*9),17,0xffe5ad,.99)
  }
  circle(b,x,z+k*8.17,1.79)
  circle(b,x,z+k*hoopOffset,1.29,k===1?Math.PI:0,k===1?TAU:Math.PI)
  circle(b,x,z+k*hoopOffset,6.74,(k===1?Math.PI:0)+.201,(k===1?TAU:Math.PI)-.201)
  m.place(x,0,z,k===1?Math.PI:0,()=>stand(m,k))
  for(let i=-3;i<=3;i++){
   const bx=x+9.899*k,bz=z+i*2.36
   m.box(bx,.711,bz,.714,.214,2.117,cream)
   m.box(bx+.363*k,1.013,bz,.097,.542,2.119,key)
   for(const j of [-1,1])m.box(bx,.413,bz+j*.864,.58,.617,.194,steel)
  }
  for(const i of [-1,1]){
   for(let j=0;j<5;j++){
    const z0=z+16.48*k
    m.box(x+i*j*2.2,2.043,z0,.084,3.88,.095,steel)
   }
   for(const y of [1.317,3.954])m.box(x+4.4*i,y,z+16.48*k,8.78,.085,.085,steel)
   for(let j=-14;j<=14;j++){
    const x0=x+j*.3
    m.box(x0+4.4*i,2.016,z+16.48*k,.011,3.78,.017,steel)
   }
  }
  m.box(x-5.347,3.537,z+k*16.49,5.542,1.241,.182,dark)
  for(const j of [-1,1])m.panel(x-5.347,3.539,z+k*16.49+j*.097,5.37,1.145,j===1?Math.PI:0,cream,S.print,markUV(54))
 }
 circle(b,x,z,1.79);b.tile(x,.209,z,15,.065,cream,S.strip)
 sc.glow(block,15,0xb2ecff,.54)
 return true
}

function makeBall(){
 const b=new Batch()
 b.oval(0,0,0,radius,radius,radius,0xff7229,S.cloth,19,13)
 const point=(angle:number,i:number):V=>{
  const a=angle,r=radius+.00132
  const t=i===0?0:i===1?Math.PI/2:(i===2?1:-1)*(.81+.43*cos(2*a))
  return [Math.cos(a)*r,Math.sin(t)*Math.sin(a)*r,Math.cos(t)*Math.sin(a)*r]
 }
 for(let i=0;i<4;i++)for(let j=0;j<32;j++)b.tube(point(TAU*j/32,i),point(TAU*(j+1)/32,i),.0049,dark,0,4,.0049,false)
 return b
}
export class CourtFX{
 private ball:T.Mesh
 private shadow:T.Mesh
 private score:T.Mesh
 private canvas=document.createElement('canvas')
 private last=''
 constructor(public d:Display){
  this.canvas.width=768;this.canvas.height=224
  const map=new T.CanvasTexture(this.canvas)
  map.anisotropy=4
  this.score=new T.Mesh(new T.PlaneGeometry(5.686,1.658),new T.MeshBasicMaterial({map}))
  this.score.layers.set(PLAYER);d.scene.add(this.score)
  this.score.visible=false
  this.ball=makeBall().mesh(d.mat)
  this.shadow=new T.Mesh(new T.CircleGeometry(1,17),new T.MeshBasicMaterial({color:0x09111b,opacity:.46,transparent:true,depthWrite:false}))
  this.shadow.rotation.x=-Math.PI*.5
  this.ball.layers.set(PLAYER);this.shadow.layers.set(FX)
  d.scene.add(this.ball,this.shadow)
  this.ball.visible=this.shadow.visible=false
 }
 update(h?:CourtSession){
  this.ball.visible=this.shadow.visible=this.score.visible=!!h
  if(!h)return
  this.score.position.set(h.court.x+5.489,3.324,h.court.z-16.348)
  const key=[h.index,h.score,h.turns,h.streak,h.hit].join('.')
  if(this.last!==key){
   this.last=key
   const c=this.canvas.getContext('2d')!
   c.fillStyle='#0a171e';c.fillRect(0,0,768,224)
   c.strokeStyle=h.hit?'#55e7cb':'#737970';c.lineWidth=7;c.strokeRect(4,4,760,216)
   const cells=[['SCORE',h.score],['SHOTS',10-h.turns-Number(h.fly&&h.hit)],['STREAK',h.streak]]
   c.textAlign='center';c.textBaseline='middle'
   cells.forEach(([label,v],i)=>{
    c.fillStyle='#d4dcd9';c.font='700 35px Space, Arial';c.fillText(String(label),128+256*i,47)
    c.font='900 134px "Barlow Condensed",Consolas'
    c.fillStyle=i===0?'#ff8e4a':i===1?'#fff3b8':'#5ff3df'
    c.fillText(String(v).padStart(2,'0'),128+256*i,137)
   })
   ;(this.score.material as T.MeshBasicMaterial).map!.needsUpdate=true
  }
  const b=h.ball
  this.ball.position.set(b.x,b.y,b.z)
  this.ball.rotation.set(h.fly?-h.age*9.4:h.dribble*2,-h.pose.yaw,.173,'YXZ')
  this.shadow.position.set(b.x,.239,b.z)
  this.shadow.scale.setScalar(.125+min(3,b.y)*.029)
  ;(this.shadow.material as T.MeshBasicMaterial).opacity=.53-.071*min(6,b.y)
 }
 camera(h:CourtSession){
  const a=h.pose,cam=this.d.camera
  const q=offset(a,a.yaw,-4.492,.848)
  const v=offset(a,a.yaw,3.51,.163)
  const rise=h.fly?clamp((h.ball.y-3)*.29):0
  cam.position.set(q.x,2.114+rise*.139,q.z)
  cam.lookAt(v.x,2.391+rise*.896,v.z)
  cam.fov=(cam.aspect<1?72:59)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
