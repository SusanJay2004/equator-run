import * as T from 'three'
import {boardW,boardH,drop,lid,pitch,tableY,tabletop} from './chessArt'
import {file,row,fromSquare,toSquare,General,Match} from './xiangqi'
import {TableGame,tableSites} from './teaHouse'
import {clamp,lerp,max,min,sin,smooth} from './math'
import {PLAYER} from './layers'
import type {World} from './world'

const local=(sq:number,y=.03)=>new T.Vector3((file(sq)-4)*pitch,y,(row(sq)-4.5)*pitch)
const colour=(c:number)=>new T.Color().setRGB((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
const solid=(c:number)=>new T.MeshBasicMaterial({color:colour(c)})
const paint=(tex:T.Texture)=>new T.MeshBasicMaterial({map:tex})
const top=(a:T.Mesh)=>{a.rotation.x=-Math.PI*.5;return a}
const side=new T.LatheGeometry([[.031,.001],[.036,.002],[.038,.005],[.038,.018],[.036,.023],[.034,.025]]
 .map(([x,y])=>new T.Vector2(x,y)),48)
const rgb:number[]=[]
for(let j=0;j<side.getAttribute('position').count;j++){
 const pt=side.getAttribute('position')
 const h=pt.getY(j),f=.608-.32*(pt.getZ(j)+pt.getX(j))/.061
 const edge=h>.019?.903:h<.004?.367:.677
 const v=edge*f+.286
 const c=colour(h>.017?0xffddab:h<.006?0x77421d:0xc98947)
 rgb.push(c.r*v,c.g*v,c.b*v)
}
side.setAttribute('color',new T.Float32BufferAttribute(rgb,3))

class Counter{
 obj=new T.Group()
 head:T.Mesh<T.CircleGeometry,T.MeshBasicMaterial>
 shade:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
 constructor(owner:T.Object3D,sideMat:T.MeshBasicMaterial,dark:T.MeshBasicMaterial,disc:T.Material){
  const wall=new T.Mesh(side,sideMat)
  this.head=new T.Mesh(new T.CircleGeometry(.0342,48),disc as T.MeshBasicMaterial)
  top(this.head);this.head.position.y=.025
  this.obj.add(wall,this.head)
  this.shade=new T.Mesh(new T.PlaneGeometry(.125,.125),dark)
  top(this.shade)
  owner.add(this.shade,this.obj)
 }
 place(x:number,z:number,rise:number,scale:number,p:T.MeshBasicMaterial){
  this.obj.visible=this.shade.visible=true
  this.head.material=p
  this.obj.position.set(x,rise+.0002,z)
  this.obj.rotation.z=-rise*1.376
  this.obj.scale.setScalar(scale)
  this.shade.position.set(x+.004+rise*.087,.00062,z+.006+rise*.142)
  this.shade.scale.setScalar((1+rise*1.53)*scale)
 }
}
type Disk=T.Mesh<T.RingGeometry,T.MeshBasicMaterial>
const pointer=new T.Vector3()
export class TeaView{
 root=new T.Group()
 private tops=new Map<number,T.MeshBasicMaterial>()
 private rings:Disk[]=[]
 private counters:Counter[]=[]
 private used=0
 private accents=0
 private pointer=new T.Raycaster()
 private cloth=new T.Plane(new T.Vector3(0,1,0),-tableY-.012)
 private surfaces:T.MeshBasicMaterial[]=[]
 private previous?:TableGame
 private previousEpoch=-1
 private target=new T.Vector3()
 private start=new T.Vector3()
 private sight=new T.Vector3()
 constructor(public d:{camera:T.PerspectiveCamera;scene:T.Object3D;canvas:HTMLCanvasElement},public w?:World,private centre?:{x:number;y:number;z:number;yaw:number}){
  const b=this.root
  const base=new T.Mesh(new T.BoxGeometry(boardW+.001,.037,boardH+.001),solid(0x7e3b19))
  base.position.y=-.019
  const inset=new T.Mesh(new T.BoxGeometry(boardW+.002,.003,boardH+.002),solid(0xf5bc6b))
  inset.position.y=-.012
  const mat=paint(tabletop())
  this.surfaces.push(mat)
  const play=top(new T.Mesh(new T.PlaneGeometry(boardW,boardH),mat))
  b.add(base,inset,play)
  const wall=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const shadow=new T.MeshBasicMaterial({map:drop(),transparent:true,opacity:.74,depthWrite:false})
  for(const s of [1,-1])for(let n=1;n<=7;n++){
   const a=paint(lid(s*n));this.tops.set(s*n,a);this.surfaces.push(a)
  }
  for(let i=0;i<32;i++)this.counters.push(new Counter(b,wall,shadow,mat))
  for(let i=0;i<42;i++){
   const ring=new T.Mesh(new T.RingGeometry(.686,1,40),solid(0x33ffaf))
   top(ring);b.add(ring);this.rings.push(ring)
  }
  b.traverse(o=>o.layers.set(PLAYER))
  b.visible=false;d.scene.add(b)
 }
 cleanup(){
  for(const a of this.surfaces)a.map?.dispose()
  const drops=new Set<T.Texture>()
  this.root.traverse(m=>{if(m instanceof T.Mesh&&m.material.map&&!this.surfaces.includes(m.material))drops.add(m.material.map)})
  for(const drop of drops)drop.dispose()
 }
 hide(){this.root.visible=false;this.previous=undefined}
 hit(x:number,y:number){
  if(!this.root.visible)return -1
  const r=this.d.canvas.getBoundingClientRect()
  this.pointer.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),this.d.camera)
  if(!this.pointer.ray.intersectPlane(this.cloth,pointer))return -1
  this.root.worldToLocal(pointer)
  const i=Math.round(pointer.x/pitch+4),j=Math.round(pointer.z/pitch+4.5)
  return i<0||i>8||j<0||j>9?-1:j*9+i
 }
 private mark(square:number,color:number,r=.0394,lift=0){
  if(square<0||this.accents>=this.rings.length)return
  const a=this.rings[this.accents++]
  a.visible=true;a.position.copy(local(square,.00151+.00011*this.accents+lift))
  a.scale.setScalar(r);a.material.color.copy(colour(color))
 }
 private piece(p:number,v:T.Vector3,k=1){
  if(this.used>=32||!p||k<.01)return
  this.counters[this.used++].place(v.x,v.z,v.y,k,this.tops.get(p)!)
 }
 private drawPosition(q:TableGame,g:Match,t:number){
  const anim=q.motion>0&&g===q.match&&!!g.last
  this.used=this.accents=0
  const a=g.last?fromSquare(g.last.id):-1,b=g.last?toSquare(g.last.id):-1
  const f=anim?1-q.motion/q.length:1
  const actual=q.panel==='play'&&!q.confirm
  const open=actual&&!q.over
  const selected=open?q.selected:-1
  for(let i=0;i<90;i++){
   const man=g.b[i]
   if(!man)continue
   if(anim&&i===b)continue
   const rise=i===selected?.034+.005*sin(t*4.165):0
   this.piece(man,local(i,rise))
  }
  if(anim){
   const v=local(a,0).lerp(local(b,0),smooth(.015,.911,f))
   const h=sin(Math.PI*f)
   v.y=.077*h
   this.piece(g.b[b],v)
   if(g.last.take){
    const k=smooth(.473,.831,f),p=local(b,k*.053)
    p.x+=k*.067;this.piece(g.last.take,p,1-k)
   }
  }
  if(!anim){
   this.mark(a,0x2a837c,.0179)
   this.mark(b,0x009893,.0436)
  }
  if(selected>=0){
   this.mark(selected,0x00ffce,.0462)
   for(const m of q.choice){
    const target=toSquare(m)
    this.mark(target,g.b[target]?0xff3f2c:0x008274,g.b[target]?.0452:.0216)
   }
  }
  if(open&&q.hint>=0){
   this.mark(fromSquare(q.hint),0x99ffdf,.0466)
   this.mark(toSquare(q.hint),0x9dffcd,.0456)
  }
  if(open&&q.turn){
   if(q.showCursor)this.mark(q.cursor,0xfff09a,.0475)
   else if(q.hover>=0&&q.hover!==selected)this.mark(q.hover,0xfff9ce,.0421)
  }
  if(g.check&&!anim)this.mark(g.b.indexOf(g.side*General),0xff3843,.044+sin(t*7.34)*.002)
  for(let i=this.used;i<this.counters.length;i++)this.counters[i].obj.visible=this.counters[i].shade.visible=false
  for(let i=this.accents;i<this.rings.length;i++)this.rings[i].visible=false
 }
 draw(q:TableGame,time:number,dt:number,night:number){
  const cam=this.d.camera,a=this.root
  const entry=q!==this.previous||q.epoch!==this.previousEpoch
  this.previous=q;this.previousEpoch=q.epoch
  const table=this.centre??tableSites(this.w!)[q.place]
  a.visible=true
  const yTop=tableY+(this.centre?.y??0)
  this.cloth.constant=-yTop-.012
  a.position.set(table.x,yTop,table.z);a.rotation.y=-table.yaw;a.updateMatrixWorld()
  const tinted=night*.094
  for(const m of this.surfaces)m.color.setRGB(.981-tinted*.47,.974-tinted,.977-tinted*.87)
  this.drawPosition(q,q.shown,time)
  const presentation=q.panel==='tables'||q.panel==='puzzles'
  const intro=1-smooth(.04,.856,q.intro)
  const panorama=q.view===2&&q.panel==='play'&&!q.confirm
  const stacked=cam.aspect<=1.25
  const flat=q.view===1
  // Reserve margins relative to the narrowest dimension. Both camera and
  // picking use the rendered three-dimensional table, including the tilt.
  const radius=1.657,theta=flat?.001:stacked?.162:.336
  const fit=stacked?max(q.panel==='replay'?1.206:1.154,.805/cam.aspect):max(1,1.333/cam.aspect)
  const fov=2*Math.atan(.574/radius*fit)*180/Math.PI
  const angle=presentation?.927:panorama?1.343:lerp(theta,1.255,intro)
  const side=presentation?.9:panorama?1.899:intro*.369
  const targetY=presentation?.317:panorama?.116:intro*.17
  const x=side,z=presentation?1.147:panorama?.335:Math.sin(angle)*radius
  const y=presentation?.658:panorama?.612:Math.cos(angle)*radius
  const p=a.localToWorld(new T.Vector3(x,y,z))
  const aim=a.localToWorld(this.target.set(0,targetY,presentation?-.327:0))
  const speed=entry?1:1-Math.exp(-dt*12.8)
  this.sight.lerp(aim,speed);this.start.lerp(p,speed)
  cam.position.copy(this.start);cam.lookAt(this.sight)
  cam.fov=lerp(cam.fov,presentation?48:panorama?44:lerp(fov,45,intro),speed)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
