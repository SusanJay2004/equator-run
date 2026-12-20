import * as T from 'three'
import {Batch,S,V} from './geometry'
import {boat,speedboatPilot} from './models'
import {abs,at,clamp,cos,dist,dist2,heading,lerp,max,min,offset,Pose,sin,smooth,TAU} from './math'
import {rafts,seaGates,seaSweet,seaWidth} from './strait'
import {Display,FX} from './render'
import {Wake} from './wake'
import type {Game} from './game'

const brass=0xffac28,gold=0xffd568,red=0xff3f18,orange=0xff6915,teal=0x44fede,white=0xfff7e9
const dark=0x132532,iron=0x65828d,skin=0xd99468,hair=0x261d22
function buoyPair(active:boolean){
 const b=new Batch(),c=active?brass:teal
 for(const s of [-1,1]){
  const x=seaWidth*s
  b.cyl(x,.17,0,1.12,.68,dark,S.rubber,16,.98)
  b.cyl(x,.61,0,.98,.56,orange,S.paint,16,.715)
  b.cyl(x,.98,0,.72,.27,white,S.paint,16,.47)
  b.cyl(x,1.22,0,.415,.32,iron,S.chrome)
  b.cyl(x,3.65,0,.103,4.85,iron,S.chrome)
  for(let i=0;i<3;i++){
   b.cyl(x,1.54+i*.61,0,.185,.358,c,S.neon)
   b.beam([x-s*.24,3.56+i*.68,0],[x-s*1.31,3.17+i*.68,0],.19,c,S.neon)
   b.beam([x-s*.24,2.78+i*.68,0],[x-s*1.31,3.17+i*.68,0],.19,c,S.neon)
  }
  b.cyl(x,5.83,0,.308,.49,c,S.neon)
  b.quad([x,5.62,0],[x+s*2.38,5.42,.18],[x+s*2.56,4.33,.3],[x,4.19,0],c,S.strip)
  b.quad([x,5.48,.01],[x+s*2.39,5.28,.19],[x+s*2.42,5.05,.21],[x,5.17,.01],dark)
  if(active){
   for(let i=0;i<4;i++)b.box(s*(seaSweet+2+i*3.97),.194,0,2.96,.089,.294,c,S.neon)
   b.box(0,.19,0,seaSweet*2,.086,.361,teal,S.guide)
   b.cyl(seaSweet*s,.27,0,.264,.456,teal,S.neon)
  }
 }
 return b
}
function raft(){
 const b=new Batch()
 b.cyl(0,.182,0,2.063,.316,dark,S.rubber,12)
 b.cyl(0,.35,0,1.97,.055,0x76391b,S.rubber,12)
 for(let i=0;i<12;i++){
  const point=(a:number,y:number,r=2):V=>[r*cos(a),y,r*sin(a)]
  const a=i*TAU/12,z=a+TAU/12
  for(let j=0;j<2;j++){
   const y=.235+.397*j
   b.tube(point(a,y),point(z,y),.264,j?orange:red,S.rubber,10)
   b.oval(...point(a,y),.258,.262,.258,j?orange:red,S.rubber,8,5)
   if(!(i%2))b.tube(point(a+.224,y,1.94),point(a+.33,y,1.94),.27,white,S.strip,10)
  }
  b.tube(point(a,.611,2.28),point(a+.262,.44,2.189),.036,dark)
  b.tube(point(z,.611,2.28),point(a+.262,.44,2.189),.036,dark)
 }
 b.cyl(-1.61,1.232,0,.044,1.83,iron,S.chrome)
 b.cyl(-1.61,2.099,0,.124,.36,red,S.neon)
 b.box(.88,.53,.926,.79,.318,.44,white)
 b.box(.88,.69,.926,.79,.08,.44,brass)
 for(const x of [.65,1.11])b.box(x,.563,.926,.073,.357,.508,dark)
 return b
}
function survivor(id:number){
 const b=new Batch(),coat=id?0x1878ae:0x089f96,c=id?0x99563e:skin
 b.oval(0,.225,0,.217,.174,.211,dark,S.cloth)
 b.cyl(0,.512,0,.185,.547,coat,S.cloth,10,.241)
 b.cyl(0,.517,0,.218,.402,orange,S.cloth,10,.262)
 b.cyl(0,.474,0,.245,.042,dark,S.cloth,10)
 b.cyl(0,.65,0,.259,.055,white,S.strip,10)
 b.cyl(0,.794,0,.094,.184,c,S.skin)
 b.oval(0,.991,0,.149,.179,.146,c,S.skin)
 b.oval(0,1.074,.027,.164,.14,.155,hair,S.cloth)
 b.oval(0,1.126,.025,.176,.086,.168,brass,S.paint)
 for(const s of [-1,1]){
  b.oval(s*.065,.988,-.135,.016,.016,.011,dark)
  b.tube([s*.126,.2,0],[s*.176,.348,-.397],.111,dark,S.cloth)
  b.tube([s*.176,.348,-.397],[s*.192,.115,-.75],.094,dark,S.cloth)
  b.oval(s*.192,.124,-.822,.107,.127,.155,hair,S.rubber)
  const elbow:V=[s*.358,.521,-.174]
  b.tube([s*.193,.696,0],elbow,.089,coat,S.cloth)
  b.tube(elbow,[s*.252,.551,-.383],.065,c,S.skin)
  b.oval(s*.252,.558,-.381,.067,.085,.071,c,S.skin)
 }
 return b
}
function sling(){
 const b=new Batch()
 b.box(0,0,-.268,.957,.11,1.393,brass,S.paint)
 for(let i=0;i<7;i++)b.box(0,.062,-.813+i*.183,.92,.01,.084,dark)
 for(const k of [-1,1])for(const s of [-1,1]){
  const z=-.268+k*.648,x=.45*s
  b.tube([x,0,z],[x,.441,z],.036,white,S.chrome,8)
  b.tube([x,.44,z],[0,1.78,0],.029,brass,S.strip,6)
  b.tube([x,.441,z],[-x,.441,z],.037,white,S.chrome)
  b.tube([x,.441,z],[x,.441,-.268-k*.648],.037,brass,S.strip)
 }
 b.cyl(0,1.79,0,.113,.219,orange,S.paint)
 return b
}
const up=new T.Vector3(0,1,0)
const from=new T.Vector3(),to=new T.Vector3(),dir=new T.Vector3()
export class Maritime{
 private wakes:Wake[]
 private sea=new T.Group()
 private air=new T.Group()
 private opponents:T.Mesh[]=[]
 private gates:T.Mesh[]=[]
 private boats:T.Mesh[]=[]
 private people:T.Mesh[]=[]
 private basket:T.Mesh
 private line:T.Mesh
 private pool:T.Mesh
 private cone:T.Mesh
 constructor(private d:Display){
  this.wakes=[new Wake(d),new Wake(d),new Wake(d)]
  d.scene.add(this.sea,this.air)
  const lines=[buoyPair(true).geometry(),buoyPair(false).geometry()]
  for(let i=0;i<4;i++){
   const obj=new T.Mesh(lines[i?1:0],d.mat)
   this.sea.add(obj);this.gates.push(obj)
  }
  for(let i=0;i<2;i++){
   const obj=boat(i?0x57e6ff:0xff4829,i?0x1e67cd:0xbb1342).mesh(d.mat)
   obj.add(speedboatPilot(i?0x1f6af2:0xfe2648).mesh(d.mat))
   this.sea.add(obj);this.opponents.push(obj)
  }
  const inflatable=raft().mesh(d.mat)
  for(const [i,a] of rafts.entries()){
   const ship=inflatable.clone(),person=survivor(i).mesh(d.mat)
   ship.position.set(a.x,-1.69,a.z)
   person.rotation.y=1.873
   this.air.add(ship,person);this.boats.push(ship);this.people.push(person)
  }
  this.line=new T.Mesh(new T.CylinderGeometry(.034,.032,1,7),new T.MeshBasicMaterial({color:0xf7d990}))
  this.basket=sling().mesh(d.mat)
  const pool=new Batch()
  for(let s=0;s<4;s++)pool.ring([0,0,0],8.34,.185,teal,S.neon,16,false,s*TAU/4,s*TAU/4+1.061)
  this.pool=pool.mesh(d.mat);this.pool.layers.set(FX)
  const mat=new T.ShaderMaterial({
   side:T.DoubleSide,forceSinglePass:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 t;void main(){gl_FragColor=vec4(.79,.94,1.,.124*(.35+.65*t.y));}'
  })
  this.cone=new T.Mesh(new T.CylinderGeometry(.35,4.25,1,24,1,true),mat);this.cone.layers.set(FX)
  this.air.add(this.line,this.basket,this.pool,this.cone)
 }
 update(g?:Game,photo=false){
  const trial=g?.job?.sea,r=g?.job?.rescue
  if(g?.matinee?.id===0)this.wakes[0].film(g.matinee)
  else this.wakes[0].update(g?.p.mode==='boat'&&!g.p.ski?g.p:undefined,g?.t||0)
  for(let i=0;i<2;i++){
   const v=trial?.rivals[i]
   this.wakes[i+1].update(g&&v&&!v.finish&&dist2(g.p,v.p)<288**2?v.p:undefined,g?.t||0)
  }
  this.sea.visible=!!trial;this.air.visible=!!r
  if(!g||!g.job)return
  const p=g.p,t=g.t
  if(trial){
   this.opponents.forEach((m,i)=>{
    const v=trial.rivals[i],a=v.p
    m.visible=!v.finish&&dist2(p,a)<450**2
    m.position.set(a.x,a.y,a.z);m.rotation.set(a.pitch,-a.yaw,a.roll,'YXZ')
   })
   this.gates.forEach((m,i)=>{
    const q=seaGates[g.job!.index+i]
    m.visible=!!q&&dist2(p,q)<418**2
    if(m.visible){
     m.position.set(q.x,-1.632+.052*sin(t*3.01+i),q.z)
     m.rotation.set(.016*sin(t*1.52),-q.yaw,0,'YXZ')
    }
   })
  }
  if(!r)return
  const q=r.target,range=dist(p,q)
  this.pool.visible=!photo&&!r.active
  this.pool.position.set(q.x,r.home?.62:-1.352,q.z)
  this.pool.rotation.y=t*.91
  this.boats.forEach((m,i)=>{
   const a=rafts[i],person=this.people[i]
   m.visible=dist2(a,p)<520**2
   m.position.y=-1.652+.086*sin(t*2.8+i)
   m.rotation.set(.051*cos(t*1.53+i),.31*sin(t*.45),.047*sin(t*1.24))
   person.visible=m.visible&&i>=r.saved
   person.position.set(a.x,m.position.y+.406,a.z)
   if(r.attached&&i===r.saved){
    person.position.copy(r.hook);person.position.y+=.064
    person.rotation.y=-p.yaw
   }else person.rotation.y=-heading(a,p)
  })
  this.cone.visible=!r.home&&range<70&&p.y<62
  if(this.cone.visible){
   this.cone.scale.y=p.y+1.3
   this.cone.position.set(p.x,(p.y-1.47)*.5,p.z)
  }
  this.basket.visible=this.line.visible=r.fraction>.064
  if(!this.line.visible)return
  this.basket.position.copy(r.hook);this.basket.rotation.y=-p.yaw
  from.set(p.x,p.y+.48,p.z);to.copy(r.hook);to.y+=1.81
  dir.subVectors(from,to)
  this.line.position.lerpVectors(from,to,.5);this.line.scale.y=dir.length()
  this.line.quaternion.setFromUnitVectors(up,dir.normalize())
 }
 camera(g:Game){
  const r=g.job?.rescue
  if(!r)return
  const cam=this.d.camera,p=g.p,q=r.target,t=r.lockTime
  if(!r.active){
   const d=dist(p,q)
   if(d>88)return
   // Pitch the radar approach view toward the raft, leaving room to see drift.
   const k=(1-smooth(8,88,d))*.8
   const a=offset(p,p.yaw,-min(24,14+p.y*.34),6)
   cam.position.lerp(from.set(a.x,p.y+14,a.z),k)
   const cursor=to.set(0,0,-1).applyQuaternion(cam.quaternion).multiplyScalar(20).add(cam.position)
   cam.lookAt(cursor.lerp(from.set(q.x,max(-1.2,p.y*.27),q.z),k))
  }else{
   // Continuous 3D dolly from an aircraft profile to the lifting basket.
   const open=smooth(0,1.98,t),end=r.phase==='lift'?smooth(1.28,2.84,r.elapsed):0
   const zoom=r.fraction*(1-end),a=offset(q,p.yaw+1.52+t*.168,-(25-17*zoom),0)
   cam.position.lerp(from.set(a.x,max(2.36,lerp(p.y+2,4,zoom)),a.z),open)
   const cursor=to.set(0,0,-1).applyQuaternion(cam.quaternion).multiplyScalar(22).add(cam.position)
   cam.lookAt(cursor.lerp(from.set(q.x,lerp(p.y*.64+1.1,r.hook.y+.48,zoom),q.z),open))
  }
  cam.updateMatrixWorld()
 }
}
