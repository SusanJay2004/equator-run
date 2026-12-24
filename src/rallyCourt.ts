import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,dist2,hypot,lerp,max,min,P,sin,smooth,TAU} from './math'
import type {RoomDisplay as Display} from './sg/venues/build'
import type {Rally,RallyPlayer,RallyView} from './rally'
import {courtFloor,other,post,Side,sign,tape} from './shuttle'
import {courtShift,courtsEast} from './townPlan'
import {courtPose} from './rallyPose'
import type {Cast} from './cast'
import type {Driver} from './vehicles'
import type {StreetProps} from './gestures'

const frameYellow=0xeafb54,mint=0x48ffc6,carbon=0x132433,white=0xffffff
const up=new T.Vector3(0,1,0),vector=new T.Vector3()
function racquet(tint:number){
 const b=new Batch()
 b.cyl(0,.183,0,.006,.429,carbon,S.chrome)
 b.cyl(0,.016,0,.017,.163,carbon,S.rubber,9,.014)
 b.cyl(0,.084,0,.018,.043,tint,S.paint,9,.009)
 b.cyl(0,-.068,0,.018,.02,tint,S.paint)
 for(let i=0;i<6;i++)b.cyl(0,-.051+i*.021,0,.0173,.003,0x617066,S.rubber)
 const y=.507
 for(let i=0;i<32;i++){
  const p=(k:number):V=>[.111*sin(k*TAU/32),y+.153*cos(k*TAU/32),0]
  b.beam(p(i),p(i+1),.014,i%16<3||i%16>12?carbon:tint,S.paint)
 }
 for(let i=-7;i<=7;i++){
  const x=.0136*i,h=.153*Math.sqrt(1-(x/.111)**2)
  b.beam([x,y-h,0],[x,y+h,0],.0019,white)
 }
 for(let i=-9;i<=9;i++){
  const v=.0147*i,w=.111*Math.sqrt(1-(v/.153)**2)
  b.beam([-w,y+v,0],[w,y+v,0],.002,i===0?tint:white)
 }
 return b
}
function shuttle(){
 const b=new Batch()
 b.oval(0,.008,0,.018,.019,.018,0xfff2ca,S.neon,9,5)
 b.cyl(0,-.003,0,.018,.014,0xd54624,S.paint)
 for(let i=0;i<12;i++){
  const q=(k:number,r:number,y:number):V=>[r*cos(k*TAU/12),y,r*sin(k*TAU/12)]
  b.beam(q(i,.011,0),q(i,.037,-.079),.0021,0xffdd95,S.matte)
  b.quad(q(i-.41,.038,-.081),q(i+.54,.038,-.081),q(i+.62,.028,-.041),q(i-.19,.022,-.043),white,S.neon)
 }
 b.cyl(0,-.04,0,.026,.006,frameYellow,S.neon)
 return b
}
function stamp(w:number,r:number,c:number,opacity:number){
 const a=new T.Mesh(new T.RingGeometry(w,r,32),new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}))
 a.rotation.x=-Math.PI*.5
 return a
}
function casual(t:number,j:number):RallyView{
 const dt=1.216+j*.072,turn=Math.floor(t/dt),u=t/dt-turn
 const side=(turn%2) as Side
 const spot=(n:number)=>({x:1.595*sin(n*1.056+3.51*j),z:(n%2?-1:1)*(3.564+cos(n*1.985+j)),y:1.585+.456*cos(n*3.13+j)})
 const a=spot(turn),d=spot(turn+1),f=1-(1-u)**1.667
 const ball={x:lerp(a.x,d.x,f),z:lerp(a.z,d.z,f),y:lerp(a.y,d.y,u)+7.372*u*(1-u)}
 const pair=([0,1] as const).map((s):RallyPlayer=>{
  const old=s===side?turn:turn-1
  const from=spot(old),to=spot(old+2)
  const h=s===side?u:u+1,step=smooth(.253,1.753,h)
  const change=clamp((h-.253)/1.5),v=4*change*(1-change)/dt
  return {x:lerp(from.x,to.x,step)-.305*sign(s),z:lerp(from.z,to.z,step)+.337*sign(s),step:t*2.324,
   side:s,vx:(to.x-from.x)*v,vz:(to.z-from.z)*v,age:h*dt,energy:.8,stroke:'clear',contact:from,stretch:.49,lean:sign(s)*.315,winner:false}
 })
 return {ball,spin:t*23,hitter:side,pair,last:'clear',fast:60,prepare:{side:other(side),target:d,eta:(1-u)*dt}}
}
class CourtGear{
 bats:T.Mesh[]
 root=new T.Group()
 bird:T.Mesh
 private shadow=stamp(.001,.136,0x071523,.381)
 private last=new T.Vector3()
 constructor(d:Display){
  this.bird=shuttle().mesh(d.mat,true)
  this.bats=[racquet(mint).mesh(d.mat,true),racquet(0xff7131).mesh(d.mat,true)]
  this.root.add(...this.bats,this.shadow,this.bird)
  d.scene.add(this.root)
 }
 draw(actors:Cast,props:StreetProps,base:P,frame:RallyView,t:number,person:number,live:boolean,id:number){
  this.root.visible=true
  for(const p of frame.pair){
   const x=base.x+p.x,z=base.z+p.z
   const look=p.side===1?person:id
   actors.badminton(look,courtFloor,hypot(p.vx,p.vz),live)
   courtPose(actors,this.bats[p.side],p,frame,x,z,t,[1.024,1.062,1.03,1.083][look])
   props.shadow(x,courtFloor+.008,z)
  }
  this.fly(base,frame.ball,frame.spin,live)
 }
 fly(base:P,ball:RallyView['ball'],spin:number,live:boolean){
  const x=base.x+ball.x,z=base.z+ball.z
  const b=this.bird
  b.position.set(x,courtFloor+ball.y,z)
  vector.subVectors(b.position,this.last)
  if(vector.lengthSq()>1e-8){
   b.quaternion.setFromUnitVectors(up,vector.normalize())
   b.rotateY(spin)
  }
  this.last.copy(b.position)
  b.scale.setScalar(live?1.47:1.14)
  this.shadow.position.set(x,courtFloor+.012,z)
  this.shadow.scale.setScalar(1.156+.182*ball.y)
  this.shadow.material.opacity=.649-.096*ball.y
 }
}
// Mip-filter the fine mesh independently of the solid top tape. At a
// distant camera the textile becomes a faint veil instead of a Moiré band.
function fabric(){
 const edge=32,pixels=new Uint8Array(edge*edge*4)
 for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
  const i=(y*edge+x)*4
  pixels[i]=5;pixels[i+1]=14;pixels[i+2]=16
  pixels[i+3]=x<4||y<4?243:0
 }
 const grid=new T.DataTexture(pixels,edge,edge)
 grid.magFilter=T.LinearFilter;grid.minFilter=T.LinearMipmapLinearFilter
 grid.wrapS=grid.wrapT=T.RepeatWrapping
 grid.generateMipmaps=grid.needsUpdate=true
 const mat=new T.MeshBasicMaterial({map:grid,transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 return mat
}
class CourtNets{
 root=new T.Group()
 private data=new T.PlaneGeometry(post*2,.679,40,6)
 private shaking=false
 constructor(d:Display,single=false){
  const mat=fabric()
  for(const j of single?[0]:[-1,1,0]){
   const g=j===0?this.data:this.data.clone()
   const uv=g.attributes.uv,p=g.attributes.position
   for(let i=0;i<p.count;i++){
    uv.setXY(i,uv.getX(i)*153,uv.getY(i)*17)
    p.setY(i,p.getY(i)+courtFloor+tape(p.getX(i))-.405)
   }
   const sheet=new T.Mesh(g,mat);sheet.position.x=j*courtShift
   this.root.add(sheet)
  }
  d.scene.add(this.root)
 }
 show(base:P,a?:Rally){
  this.root.visible=true;this.root.position.set(base.x,0,base.z)
  const r=a?.phase==='point'&&a.cause==='下网'&&!a.replay&&a.age<.675?a:undefined
  if(!r&&!this.shaking)return
  const p=this.data.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),height=p.getY(i)
   let z=0
   if(r){
    const t=r.age-.046*hypot(r.ball.x-x,r.ball.y-height)
    const w=clamp((post-abs(x))*1.88)*clamp((tape(x)+courtFloor-height)*2.26)
    if(t>0)z=-sign(r.hitter)*.223*sin(t*40.57)*Math.exp(-8.79*t)*w
   }
   p.setZ(i,z)
  }
  p.needsUpdate=true;this.shaking=!!r
 }
}
export class RacketHall{
 private nets?:CourtNets
 private sets:CourtGear[]=[]
 private target=stamp(.269,.32,mint,.86)
 private marker=stamp(.007,.273,mint,.183)
 private disc=stamp(.459,.504,0xffdb73,.83)
 private hit=stamp(.788,1,frameYellow,.91)
 private rim=stamp(.093,.133,0x052834,.843)
 private edge=stamp(.133,.149,0xfffdc4,.927)
 private glow:T.Mesh
 private trail:T.Mesh[]=[]
 private old?:Rally
 private left=0
 constructor(private d:Display){
  d.scene.add(this.target,this.marker,this.disc,this.hit,this.rim,this.edge)
  this.glow=new T.Mesh(new T.SphereGeometry(.087,12,6),new T.MeshBasicMaterial({color:frameYellow,transparent:true,opacity:.523,depthWrite:false}))
  d.scene.add(this.glow)
  for(let i=0;i<17;i++){
   const m=new T.Mesh(new T.SphereGeometry(.045,7,5),new T.MeshBasicMaterial({transparent:true,color:0xffe382,opacity:.73-i*.041,depthWrite:false}))
   d.scene.add(m);this.trail.push(m)
  }
 }
 camera(a:Rally,shake:boolean,o:P=courtsEast[a.id]){
  const cam=this.d.camera,view=a.picture(),ball=view.ball
  const close=cam.aspect<1
  const top=close?1.131:1
  const wobble=shake?a.fx*.162*sin(65*a.time):0
  let x=0,y=7.8,z=15.57,tx=0,ty=1.471,tz=1.514,fov=44
  if(a.replay){
   const d=a.share
   x=9.568+1.153*d;y=3.616+1.738*d;z=6.24-10.27*d
   tx=ball.x*.61;ty=lerp(1.24,ball.y,.534);tz=ball.z*.667
   fov=close?58:39
  }else if(a.camera===1){
   x=view.pair[0].x*.672;y=4.023+ball.y*.128;z=12.85
   tx=ball.x*.28;ty=1.361;tz=1.137
   fov=52.4
  }else if(a.camera===2){
   x=0;y=16.961;z=6.132;tz=1.058;ty=.375;fov=55
  }
  cam.position.set(o.x+x*top,(y+wobble)*top,o.z+z*top)
  cam.lookAt(o.x+tx,ty,o.z+tz)
  cam.fov=fov+clamp(1.19-cam.aspect,0,.94)*(a.camera===2?13:close?46:26)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private landing(a:Rally,q:P,v:RallyView){
  const f=a.plan,disc=this.disc
  const focus=a.ready&&!a.replay
  const incoming=a.receiver,h=v.pair[incoming]
  disc.visible=focus
  disc.position.set(q.x+h.x,courtFloor+.012,q.z+h.z)
  disc.material.color.setHex(incoming?0xff8363:mint)
  this.target.visible=this.marker.visible=focus&&!!f
  if(f&&focus){
   const good=f.judge(a.hitter)==='in'
   const scale=.677+.373*clamp((f.duration-a.age)*1.475)
   for(const mark of [this.target,this.marker]){
    mark.position.set(q.x+f.end.x,courtFloor+.014,q.z+f.end.z)
    mark.material.color.setHex(!good?0xff5d59:frameYellow)
    mark.scale.setScalar(scale)
   }
  }
  const here=this.glow.position
  here.set(q.x+v.ball.x,courtFloor+v.ball.y,q.z+v.ball.z)
  this.glow.visible=true
  const range=here.distanceTo(this.d.camera.position)
  const u=a.replay?.768:max(1,range*.073)
  this.glow.scale.setScalar(u)
  for(const ring of [this.rim,this.edge]){
   ring.visible=!a.replay
   ring.scale.setScalar(u);ring.position.copy(here)
   ring.quaternion.copy(this.d.camera.quaternion)
  }
  if(!a.replay&&a.fx>.016){
   this.hit.visible=true
   this.hit.position.copy(here)
   const k=(a.stroke==='smash'?.254:.173)-a.fx
   this.hit.scale.setScalar(.056+max(0,k)*1.552)
   this.hit.material.opacity=min(.746,a.fx*3.16)
   this.hit.quaternion.copy(this.d.camera.quaternion)
  }
  const use=a.phase==='play'||a.replay
  if(this.old!==a||!use||!a.replay&&a.age<.02){this.left=0;this.old=a}
  if(use){
   for(let k=this.trail.length-1;k>=0;k--){
    const b=this.trail[k]
    b.visible=k<this.left
    b.position.copy(k?this.trail[k-1].position:here)
    b.scale.setScalar((1-k/18)*(v.last==='smash'?1.222:.811))
    ;(b.material as T.MeshBasicMaterial).color.setHex(v.last==='smash'?0xff6837:v.last==='clear'?frameYellow:mint)
   }
   this.left++
  }
 }
 match(a:Rally,swing:(p:RallyPlayer,v:RallyView,bat:T.Mesh)=>void){
  const base={x:0,z:0},frame=a.picture()
  const g=this.sets[0]??=new CourtGear(this.d)
  for(const m of this.trail)m.visible=false
  this.hit.visible=false
  const nets=this.nets??=new CourtNets(this.d,true)
  nets.show(base,a)
  for(const p of frame.pair)swing(p,frame,g.bats[p.side])
  g.fly(base,frame.ball,frame.spin,true)
  this.landing(a,base,frame)
 }
 dispose(){
  const mat=(this.nets?.root.children[0] as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined)?.material
  mat?.map?.dispose()
 }
 paint(actors:Cast,props:StreetProps,p:Driver,a:Rally|undefined,t:number,hour:number){
  for(const g of this.sets)g.root.visible=false
  for(const m of this.trail)m.visible=false
  this.target.visible=this.marker.visible=this.disc.visible=this.hit.visible=this.glow.visible=this.rim.visible=this.edge.visible=false
  const eye=this.d.camera.position
  if(this.nets)this.nets.root.visible=false
  const near=courtsEast.find(v=>a?courtsEast[a.id]===v:dist2(v,eye)<79**2)
  if(near)(this.nets??=new CourtNets(this.d)).show(near,a)
  if(!near||!a&&(hour<6.127||hour>22.732))return
  let k=0
  for(const [id,venue] of courtsEast.entries()){
   const active=a?.id===id
   if(!active&&dist2(venue,eye)>79**2)continue
   for(const j of [0,-1,1]){
    const q={x:venue.x+j*courtShift,z:venue.z}
    const live=active&&j===0
    if(!live&&(dist2(q,eye)>63**2||abs(q.x-p.x)<3.15&&abs(q.z-p.z)<7.443))continue
    const view=live?a.picture():casual(t+761+j*37,1+j)
    const set=this.sets[k]??=new CourtGear(this.d)
    const clock=live?view.spin/31.317:t
    set.draw(actors,props,q,view,clock,live?id+1:j<0?3:2,live,live?0:1)
    if(live)this.landing(a,q,view)
    k++
   }
  }
 }
}
