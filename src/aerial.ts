import * as T from 'three'
import {Batch,Ink,S,V,between} from './geometry'
import {abs,clamp,cos,decay,dist,heading,hypot,lerp,max,min,offset,sin,smooth,TAU,wrap} from './math'
import {Display,FX,PLAYER} from './render'
import type {Wings} from './glide'
import type {Driver} from './vehicles'
import type {Game} from './game'
import type {ChaseCam} from './actors'

const pi=Math.PI,orange=0xff6524,cream=0xfff0d6,ink=0x111924,strap=0x253039,sea=0x21e3d8,teal=0x006a79,gold=0xffbd34
function pilot(){
 const b=new Batch()
 b.oval(0,0,-.257,.237,.145,.414,0xe24f17,S.cloth,16,12)
 b.oval(0,-.008,.039,.207,.142,.218,ink,S.cloth,16,9)
 b.oval(0,.03,-.625,.111,.087,.112,ink,S.cloth,12,7)
 b.oval(0,.11,-.791,.159,.159,.175,orange,S.cloth,16,12)
 b.oval(0,.139,-.782,.145,.134,.163,cream,S.cloth,16,10)
 b.oval(0,.084,-.887,.148,.117,.107,ink,S.window,18,12)
 b.oval(0,.014,-.85,.134,.078,.121,teal,S.cloth,16,10)
 for(const s of [-1,1]){
  b.oval(.148*s,.105,-.804,.029,.063,.061,ink,S.rubber,9,6)
  b.oval(.161*s,.115,-.802,.022,.039,.044,sea,S.strip,9,5)
  b.beam([.158*s,.112,-.576],[.138*s,.138,.063],.048,ink,S.cloth,.039)
  b.beam([.158*s,.114,-.526],[.153*s,-.079,-.569],.048,ink,S.cloth,.048)
  b.tube([s*.123,0,.062],[s*.167,-.018,.441],.123,teal,S.cloth,10,.102)
  b.tube([s*.167,-.018,.441],[s*.235,.018,.893],.104,teal,S.cloth,10,.068)
  b.tube([s*.201,.004,.765],[s*.229,.004,.837],.093,orange,S.cloth,10,.087)
  b.tube([s*.163,.101,.062],[s*.233,.109,.714],.017,cream,S.cloth,7,.011)
  b.oval(.239*s,.018,.937,.066,.086,.133,ink,S.rubber,10,6)
  b.oval(.249*s,.032,1.022,.063,.087,.065,cream,S.rubber,10,6)
  b.beam([s*.044,.129,-.377],[s*.18,.119,-.314],.027,cream,S.cloth)
 }
 b.box(0,.13,-.194,.31,.177,.493,ink,S.cloth)
 b.box(0,.217,-.194,.304,.054,.473,0x145768,S.cloth)
 b.oval(0,.247,-.259,.098,.019,.098,cream,S.cloth,13,5)
 b.oval(0,.264,-.259,.091,.011,.09,orange,S.cloth,14,5)
 for(let i=0;i<3;i++)b.box(0,.278,-.224+i*.023,.179-.03*i,.011,.013,teal,S.cloth)
 for(const s of [-1,1])b.box(.137*s,.247,-.194,.028,.026,.423,ink)
 b.box(0,.241,.047,.279,.026,.031,sea,S.strip)
 return b
}
function arms(s:number){
 const b=new Batch(),a:V=[.189*s,0,-.498],c:V=[.546*s,.039,-.421],q:V=[.817*s,.077,-.316]
 b.tube(a,c,.114,orange,S.cloth,13,.094)
 b.tube(c,q,.095,teal,S.cloth,12,.069)
 b.tube(between(a,c,.443),between(a,c,.597),.114,cream,S.cloth,12,.111)
 b.tube(between(c,q,.684),between(c,q,.823),.085,sea,S.strip,8,.084)
 b.oval(.886*s,.082,-.288,.118,.068,.092,ink,S.cloth,9,6)
 for(let j=0;j<4;j++)b.oval(.944*s,.084,-.35+j*.035,.071,.021,.017,ink,S.cloth,7,4)
 b.oval(s*.16,.011,-.424,.131,.139,.148,orange,S.cloth,9,6)
 const v=(u:number,t:number):V=>{
  const edge:V=[s*(.819-.593*u),.043-.056*u+.028*sin(u*pi),-.278+u*.995]
  const spine:V=[s*(.122+u*.076),.017,u*.914-.391]
  const a=between(spine,edge,t)
  a[1]+=.084*sin(t*pi)*(1-u)
  return a
 }
 for(let i=0;i<10;i++)for(let j=0;j<6;j++){
  const l=i/10,h=(i+1)/10,y=j/6,z=(j+1)/6
  b.quad(v(l,y),v(l,z),v(h,z),v(h,y),j===5?orange:i===2||i===4?cream:i<4?teal:ink,S.cloth)
 }
 for(let i=0;i<5;i++)b.beam(v(i/5,1),v((i+1)/5,1),.023,orange,S.strip)
 return b
}
function raised(){
 const b=new Batch()
 for(const s of [-1,1]){
  const a:V=[s*.167,0,-.467],q:V=[s*.346,-.092,-.604],j:V=[s*.368,-.238,-.931]
  b.tube(a,q,.109,orange,S.cloth,10,.097)
  b.tube(q,j,.099,teal,S.cloth,10,.071)
  b.oval(j[0],j[1],j[2],.082,.092,.079,ink,S.cloth,9,6)
  b.box(j[0],j[1],j[2]-.031,.239,.028,.041,gold)
 }
 return b
}
function airfoil(){
 const b=new Batch(),count=17
 const skin=(x:number,t:number,top=true):V=>{
  const span=4.48*x
  const y=6.84-1.638*abs(x)**2.38+.24*sin(t*pi)
  const cell=.104*abs(sin((x+1)*pi*count/2))
  return [span,y+(top?.163+cell:-.156-cell),-.914+(t-.5)*(2.421-.416*x*x)+.421*x*x]
 }
 for(let i=0;i<count;i++){
  const u=2*i/count-1,v=2*(i+1)/count-1
  const color=abs(i-8)<2?orange:i===4||i===12?cream:i===3||i===13?sea:i<2||i>14?orange:teal
  for(let j=0;j<5;j++){
   const t=j/5,t1=(j+1)/5
   for(const top of [false,true]){
    for(let k=0;k<3;k++){
     const x0=lerp(u,v,k/3),x1=lerp(u,v,(k+1)/3)
     b.quad(skin(x0,t,top),skin(x0,t1,top),skin(x1,t1,top),skin(x1,t,top),j===4?ink:color,S.cloth)
    }
   }
   for(const x of [u,v]){
    if(x!==u&&i!==count-1)continue
    b.quad(skin(x,t),skin(x,t1),skin(x,t1,false),skin(x,t,false),orange,S.cloth)
   }
  }
  for(const t of [0,1]){
   b.quad(skin(u,t),skin(v,t),skin(v,t,false),skin(u,t,false),t?ink:0x213946)
   b.beam(skin(u,t),skin(v,t),.068,t?orange:cream,t?S.strip:S.cloth)
  }
  if(i%2===0){
   for(const side of [-1,1]){
    const a=skin((u+v)*.5,side===1?.813:.147,false)
    const low:V=[Math.sign(a[0])*.21,.5,side*.085]
    const split:V=[a[0]*.29,2.317,.18*side-.14]
    b.beam(a,split,.011,cream)
    b.beam(split,low,.018,0xbbc1ba)
   }
  }
 }
 return b
}
function hoop(active:boolean){
 const b=new Batch(),c=active?0xffb635:0x5cb9c3
 b.ring([0,0,0],1,active?.041:.021,c,active?S.lamp:S.strip,64,true)
 if(active){
  for(let j=0;j<12;j++){
   b.ring([0,0,0],1.067,.029,j%3===0?cream:orange,S.strip,3,true,j*TAU/12+.036,(j+1)*TAU/12-.07)
   b.ring([0,0,0],.379,.009,0x8af6ca,S.guide,3,true,j*TAU/12+.136,(j+1)*TAU/12-.119)
  }
  for(let i=0;i<4;i++){
   const a=i*TAU/4
   b.tri([cos(a-.055)*.962,sin(a-.055)*.962,0],[cos(a+.055)*.962,sin(a+.055)*.962,0],[cos(a)*.836,sin(a)*.836,0],cream,S.guide)
  }
 }
 return b
}
export function platform(){
 const b=new Batch()
 b.cyl(0,-1.379,0,1.025,2.734,0x255060,S.rubber,48,1.011)
 b.cyl(0,.004,0,1,.022,0xff902b,S.strip,52)
 b.cyl(0,.018,0,.81,.023,0x123749,0,52)
 b.cyl(0,.043,0,.56,.038,0xf0dbc4,S.strip,48)
 b.cyl(0,.077,0,.36,.029,0xfd541d,S.strip,40)
 b.cyl(0,.096,0,.173,.022,0x40ecbb,S.lamp,36)
 for(let i=0;i<16;i++){
  const q=TAU*i/16
  b.box(.891*cos(q),.054,.891*sin(q),.113,.063,.044,cream,S.lamp,q)
  if(i%2===1){
   b.cyl(1.064*cos(q),-.882,1.064*sin(q),.07,2.31,0x294955,S.rubber,10)
   b.cyl(1.064*cos(q),.352,1.064*sin(q),.066,.271,orange,S.strip,10)
   b.cyl(1.064*cos(q),.621,1.064*sin(q),.036,.245,cream,S.lamp,10)
  }
 }
 return b
}

const samples=25
export class Slipstream{
 private trail=new T.BufferGeometry()
 private mesh:T.Mesh
 private points:T.Vector3[]=[]
 private positions=new Float32Array(samples*6)
 private timer=0
 private temp=new T.Vector3()
 constructor(private parent:T.Group,private side:number,private tip:V=[.893,.057,-.318],private size=1){
  const idx=[],colors=[]
  for(let i=0;i<samples;i++){
   this.points.push(new T.Vector3())
   for(let j=0;j<2;j++)colors.push(.71,.96,1,.79*(1-i/samples)**2)
   if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1)}
  }
  this.trail.setAttribute('position',new T.BufferAttribute(this.positions,3))
  this.trail.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  this.trail.setIndex(idx)
  const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending})
  this.mesh=new T.Mesh(this.trail,m)
  this.mesh.layers.set(FX);this.mesh.frustumCulled=false;parent.add(this.mesh)
 }
 update(body:T.Object3D,dt:number,reset:boolean,time:number){
  const tip=body.localToWorld(this.temp.set(this.side*this.tip[0],this.tip[1],this.tip[2]))
  this.timer+=dt
  if(reset)for(const a of this.points)a.copy(tip)
  if(this.timer>1/54){
   for(let i=samples-1;i>0;i--)this.points[i].copy(this.points[i-1])
   this.timer=0
  }
  this.points[0].copy(tip)
  for(let i=0;i<samples;i++){
   const q=this.points[i],s=i*6
   const radius=(.021+i*.00139)*this.size
   const flutter=i*.00293*sin(i*.823+time*11)
   this.positions[s]=q.x-radius;this.positions[s+1]=q.y+flutter;this.positions[s+2]=q.z
   this.positions[s+3]=q.x+radius;this.positions[s+4]=q.y+flutter+radius;this.positions[s+5]=q.z
  }
  this.trail.attributes.position.needsUpdate=true
 }
}
export class Aerial{
 private root=new T.Group()
 private body=new T.Group()
 private vest:T.Mesh
 private gloves:T.Mesh
 private arms:T.Mesh[]
 private sail:T.Mesh
 private next:T.Mesh
 private pips:T.Mesh[]
 private gates:T.Mesh[]=[]
 private pad:T.Mesh
 private streaks:Slipstream[]
 private lines=new T.Group()
 private eye=new T.Vector3()
 private last?:Wings
 private rotation=0
 constructor(private d:Display){
  const put=(b:Batch,parent:T.Group,layer=PLAYER)=>{
   const m=b.mesh(d.mat)
   m.layers.set(layer);parent.add(m);return m
  }
  this.root.add(this.body,this.lines);d.scene.add(this.root)
  this.vest=put(pilot(),this.body)
  this.arms=[-1,1].map(s=>put(arms(s),this.body))
  const b=new Batch()
  b.quad([-.071,.025,.164],[-.18,.038,.862],[.18,.038,.862],[.071,.025,.164],orange,S.cloth)
  b.beam([-.182,.052,.837],[.182,.052,.837],.028,sea,S.strip)
  this.arms.push(put(b,this.body))
  this.gloves=put(raised(),this.body)
  this.sail=put(airfoil(),this.root)
  this.next=put(hoop(true),this.root,FX)
  this.pips=[0x74ffcf,0xffe4b3,0xf74e33].map(c=>{
   const b=new Batch()
   b.ring([0,0,0],.72,.216,0x122633,S.rubber,18,true)
   b.ring([0,0,-.089],.722,.121,c,S.guide,18,true)
   b.oval(0,0,0,.243,.243,.243,c,S.guide,8,4)
   for(const s of [-1,1])b.box(1.133*s,0,0,.56,.111,.106,c,S.neon)
   return put(b,this.root,FX)
  })
  const ghost=put(hoop(false),this.root,FX)
  this.gates.push(ghost)
  for(let k=1;k<7;k++){const m=ghost.clone();this.root.add(m);this.gates.push(m)}
  this.pad=put(platform(),this.root,FX)
  this.streaks=[-1,1].map(s=>new Slipstream(this.lines,s))
  this.root.visible=false
 }
 update(g:Game|undefined,chase:ChaseCam,dt:number,photo:boolean){
  const f=g?.flight
  if(!f||!g){
   this.root.visible=false;this.last=undefined;return
  }
  const p=g.p,active=f.time>0,helmet=f.firstPerson&&!photo
  const first=this.last!==f
  this.last=f;this.root.visible=true
  const canopy=smooth(.06,.95,f.inflate),air=smooth(0,.441,f.time)
  this.body.visible=active&&!helmet
  this.body.position.set(p.x,p.y+lerp(.82,.533,air),p.z)
  this.body.rotation.set(lerp(pi/2,f.pitch,air*(1-canopy)), -p.yaw,p.roll,'YZX')
  this.body.rotation.x+=f.flap*.156
  for(const a of this.arms)a.visible=canopy<.52
  this.gloves.visible=canopy>=.52
  this.sail.visible=f.inflate>.01&&!helmet
  if(this.sail.visible){
   this.sail.position.copy(this.body.position)
   this.sail.rotation.set(-.031*cos(f.time*2.6)-.067*f.flap,-p.yaw,p.roll*.873,'YZX')
   this.sail.scale.set(.04+canopy*.96,.071+.929*smooth(0,.574,f.inflate),.084+canopy*.916)
  }
  this.lines.visible=active&&!helmet&&!f.opened
  if(this.lines.visible)for(const line of this.streaks)line.update(this.body,photo?0:dt,first||f.time<.141,f.time)
  this.next.visible=!photo&&!f.final
  this.pips.forEach(m=>m.visible=false)
  if(active&&!photo&&g.prefs.assist&&f.time>.62){
   const aim=f.predict(p)
   if(aim&&dist(p,aim)>6.5){
    const q=this.pips[aim.error>f.current.r?2:aim.error>f.current.r*.379?1:0]
    q.visible=true
    q.position.set(aim.x,aim.y+(f.final?.346:0),aim.z-.032)
    q.scale.setScalar(clamp(dist(aim,p)/65,.684,f.final?2.84:1.645))
    q.rotation.x=f.final?pi/2:0
   }
  }
  const target=f.plan.target
  this.pad.position.set(target.x,target.y,target.z);this.pad.scale.set(target.r,1,target.r)
  if(this.next.visible){
   const q=f.current
   this.next.position.set(q.x,q.y,q.z);this.next.scale.setScalar(q.r);this.next.rotation.z=f.time*.547
  }
  for(let i=0;i<7;i++){
   const q=f.plan.gates[i],m=this.gates[i]
   m.visible=!photo&&i>f.index&&i<f.index+4
   m.position.set(q.x,q.y,q.z);m.scale.setScalar(q.r)
  }
  if(photo)return
  const cam=this.d.camera,far=chase.view===1
  const d=dist(p,f.current),angle=heading(p,f.current)
  const yaw=p.yaw+clamp(wrap(angle-p.yaw),-.471,.471)*(.236+canopy*.314)
  const tilt=clamp(Math.atan2(p.y-f.current.y,max(12,d)),.106,.664)
  const pitch=active?lerp(-f.pitch,.437,canopy)*.64+tilt*.36:.322
  const length=lerp(5.124,lerp(far?9.835:4.984,13.14,canopy),air)
  const camera=offset(p,yaw,helmet?.895:-length)
  const rise=.983*air*(1-canopy)
  const eyeY=p.y+(helmet?lerp(.583,1.21,canopy):rise+lerp(3.451,.97+length*Math.tan(pitch)+canopy*2.68,air))
  const lead=helmet?17:12
  const q=offset(p,yaw,lead)
  cam.position.set(camera.x,eyeY,camera.z)
  const desired=helmet?eyeY-(lead-.895)*Math.tan(pitch):p.y+rise+2.491-lead*Math.tan(pitch)-canopy*1.926
  this.eye.set(q.x,desired,q.z)
  cam.lookAt(this.eye)
  this.rotation=first?0:decay(this.rotation,-p.roll*(helmet?.476:.149),6.9,dt)
  cam.rotateZ(this.rotation)
  const zoom=(helmet?77:62)+8*air-canopy*6+(cam.aspect<1?14:0)
  cam.fov=zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  chase.yaw=yaw
 }
}
