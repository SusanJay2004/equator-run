import * as T from 'three'
import {Batch,between,tone,S,V} from './geometry'
import {abs,clamp,cos,decay,dist,heading,lerp,max,min,offset,sin,smooth,TAU,turn,wrap} from './math'
import {Display,FX,PLAYER,SMALL} from './render'
import type {Game} from './game'
import type {ChaseCam} from './actors'
import type {Soaring} from './soaring'
import {hotSpots,runways,wingColors} from './wingRoutes'
import {starLand} from './star'
import {Slipstream} from './aerial'

const PI=Math.PI,ink=0x101d36,reef=0x01395c,melon=0xff4017,mango=0xffb51f,white=0xfff6d8,ice=0x36ffdd
import {cloth,beacon,column,bullseye,runway,vane} from './wingCloth'
function suit(){
 const b=new Batch(),teal=0x06767c
 b.oval(0,.916,.043,.264,.223,.242,ink,S.cloth,14,8)
 b.oval(0,1.21,.019,.242,.371,.184,0xf04d12,S.cloth,16,10)
 b.box(0,1.206,.179,.442,.547,.283,0x223754,S.cloth)
 b.oval(0,.85,.148,.269,.252,.238,reef,S.cloth,14,8)
 b.box(0,1.201,.324,.381,.487,.091,teal,S.cloth)
 b.box(0,1.393,.375,.381,.056,.017,white,S.cloth)
 for(const s of [-1,1]){
  b.beam([.144*s,1.524,.041],[.181*s,.987,-.163],.059,ink,S.rubber)
  b.beam([.144*s,1.524,.041],[.179*s,1.437,.331],.053,ink,S.cloth)
  b.beam([.239*s,1.39,.279],[.241*s,.821,.147],.051,ink,S.rubber)
  b.beam([.224*s,.953,-.084],[.246*s,.875,-.269],.071,mango,S.cloth)
  b.beam([.186*s,1.169,.373],[0,1.012,.379],.049,mango,S.strip)
 }
 b.box(0,1.067,-.144,.428,.089,.069,ink,S.rubber)
 b.box(0,1.067,-.182,.09,.065,.031,white,S.chrome)
 b.cyl(0,1.489,.021,.126,.244,ink,S.cloth)
 b.oval(0,1.658,.009,.167,.187,.182,melon,S.cloth,22,12)
 b.oval(0,1.676,.011,.169,.091,.186,mango,S.cloth,18,10)
 b.oval(0,1.641,-.071,.154,.128,.155,ink,S.rubber,16,9)
 b.oval(0,1.666,-.133,.14,.077,.114,0x155875,S.window,18,9)
 b.oval(0,1.678,-.229,.062,.009,.019,0xe2fcfd,S.chrome,10,5)
 for(const s of [-1,1]){
  b.oval(.159*s,1.642,.01,.031,.079,.068,reef,S.rubber,10,7)
  b.oval(.182*s,1.645,.01,.02,.033,.033,white,S.chrome,10,5)
 }
 return b
}
function legs(s:number){
 const b=new Batch()
 b.tube([0,0,0],[s*.038,-.466,-.072],.131,reef,S.cloth,12,.108)
 b.tube([s*.038,-.466,-.072],[s*.038,-.865,.011],.099,ink,S.cloth,10,.069)
 b.oval(.039*s,-.458,-.087,.112,.121,.118,reef,S.cloth,12,7)
 b.oval(s*.04,-.855,-.054,.091,.091,.181,white,S.rubber,14,8)
 b.box(.039*s,-.907,-.045,.172,.061,.301,ink,S.rubber)
 b.tube([s*.04,-.763,-.008],[s*.04,-.713,-.011],.084,mango,S.cloth,10,.087)
 return b
}
function arm(s:number){
 const b=new Batch(),a:V=[0,0,0],q:V=[.236*s,-.14,-.056],j:V=[.249*s,.175,-.31]
 b.oval(0,0,0,.122,.122,.121,melon,S.cloth,12,8)
 b.tube(a,q,.116,melon,S.cloth,12,.084)
 b.tube(q,j,.089,0x016c78,S.cloth,12,.058)
 b.oval(...q,.088,.089,.088,0x016c78,S.cloth)
 b.tube(between(q,j,.56),between(q,j,.679),.078,white,S.cloth,12,.077)
 b.oval(...j,.075,.096,.072,ink,S.rubber,12,8)
 b.beam([s*.157,.187,-.324],[s*.327,.187,-.324],.036,mango,S.strip)
 b.beam([s*.317,.187,-.324],[s*.118,.397,-.057],.016,white)
 return b
}
class Takeoff{
 sock:T.Mesh
 constructor(d:Display,id:number){
  const q=runways[id],b=runway(wingColors[id],id),r=id===2?2.155:2.732
  b.cyl(r,1.524,0,.036,3.223,white,S.chrome,10)
  b.cyl(r,.189,0,.161,.483,ink,S.rubber,14)
  b.cyl(r,3.115,0,.062,.279,melon,S.strip)
  const pad=b.mesh(d.mat)
  pad.position.set(q.x,q.y,q.z)
  pad.rotation.y=-q.yaw
  pad.layers.set(SMALL)
  this.sock=vane().mesh(d.mat);this.sock.position.set(r,3.12,0);this.sock.layers.set(SMALL)
  pad.add(this.sock);d.scene.add(pad)
 }
}

export class Canopy{
 private run:Takeoff[]
 private root=new T.Group()
 private body=new T.Group()
 private pilot=new T.Group()
 private ribbons=new T.Group()
 private field=new T.Group()
 private legs:T.Mesh[]=[]
 private arms:T.Mesh[]=[]
 private sails:T.Mesh[]=[]
 private rings:T.Mesh[]=[]
 private winds:T.Mesh[]=[]
 private bands:Slipstream[]=[]
 private active:T.BufferGeometry[]=[]
 private later:T.BufferGeometry[]=[]
 private pad?:T.Mesh
 private last?:Soaring
 private swing=0
 private yaw=0
 private tilt=0
 private view=0
 private eye=new T.Vector3()
 constructor(private d:Display){
  this.run=runways.map((_,i)=>new Takeoff(d,i))
  this.root.visible=false
  this.root.add(this.body,this.ribbons,this.field)
  this.body.add(this.pilot);d.scene.add(this.root)
 }
 private make(b:Batch,parent:T.Group,layer=PLAYER){
  const m=b.mesh(this.d.mat)
  m.layers.set(layer);parent.add(m);return m
 }
 private rig(a:Soaring){
  if(!this.legs.length){
   this.make(suit(),this.pilot)
   for(const s of [-1,1]){
    const armMesh=this.make(arm(s),this.pilot),shoe=this.make(legs(s),this.pilot)
    armMesh.position.set(.19*s,1.392,.021);shoe.position.set(.112*s,.958,.011)
    this.arms.push(armMesh);this.legs.push(shoe)
    this.bands.push(new Slipstream(this.ribbons,s,[5.728,4.588,1.913],2.07))
   }
   this.active=[beacon(false,true).geometry(),beacon(true,true).geometry()]
   this.later=[beacon(false,false).geometry(),beacon(true,false).geometry()]
   const spin=column().geometry()
   for(let i=0;i<20;i++){
    const m=new T.Mesh(spin,this.d.mat)
    m.layers.set(FX);this.field.add(m);this.winds.push(m)
    if(i<5){
     const q=new T.Mesh(this.active[0],this.d.mat)
     q.layers.set(FX);this.field.add(q);this.rings.push(q)
    }
   }
  }
  this.sails[a.id]??=this.make(cloth(a.id),this.body)
  this.sails.forEach((s,i)=>s.visible=i===a.id)
  if(!this.pad)this.pad=this.make(bullseye(a,starLand),this.field,FX)
  else {this.pad.geometry.dispose();this.pad.geometry=bullseye(a,starLand).geometry()}
  this.pad.visible=!a.free
  this.swing=0
 }
 private path(a:Soaring,p:Game['p'],t:number){
  this.rings.forEach((m,j)=>{
   const q=a.gates[a.index+j]
   m.visible=!!q&&!a.free
   if(!m.visible)return
   m.geometry=(j===0?this.active:this.later)[Number(!!q.up)]
   m.position.set(q.x,q.y,q.z)
   m.scale.setScalar(q.r)
   m.rotation.set(0,-q.yaw,q.up?0:t*.237,'YXZ')
  })
  this.winds.forEach((m,i)=>{
   const q=a.thermal[i]
   const xy=hotSpots[i-a.thermal.length]
   if(!q&&(!a.free||!xy)){m.visible=false;return}
   const c=q?offset(q,q.yaw,10):{x:xy[0],z:xy[1]}
   m.visible=dist(c,p)<(a.free?455:266)
   if(!m.visible)return
   const size=q?q.r:18
   const y=q?q.y:63
   m.position.set(c.x,y+(q?14:46),c.z)
   m.scale.set(size*.774,q?41:103,size*.774)
   m.rotation.y=-t*.689+i*.31
   m.position.y+=2.41*sin(t*1.28+i*.45)
  })
 }
 update(g:Game|undefined,t:number,dt:number,chase:ChaseCam,photo:boolean){
  this.run.forEach((l,i)=>{
   l.sock.rotation.y=-.53+.154*sin(t*1.652+i)+.07*sin(t*4.713+i*2)
   l.sock.rotation.z=.13+.106*sin(t*2.739+i)+.086*sin(t*5.19+i*2)
  })
  const a=g?.soar
  if(!g||!a){this.root.visible=false;this.last=undefined;return}
  const p=g.p,first=this.last!==a,helmet=a.view===1&&!photo
  if(first)this.rig(a)
  this.last=a;this.root.visible=true
  const sail=this.sails[a.id],calm=a.finished?smooth(1.37,.08,a.grace):1
  const air=smooth(0,1.193,a.time)*smooth(.01,2.932,a.height)*calm
  this.body.visible=!helmet
  const shift=.092+.035*sin(t*1.2)+.021*sin(t*3.97)
  this.body.position.set(p.x,p.y+shift,p.z)
  this.body.rotation.y=-p.yaw
  this.swing=decay(this.swing,a.roll*.911,3.69,dt)
  this.pilot.rotation.set(-.151*air-.069*p.pitch,0,-.716*this.swing*air,'YXZ')
  sail.rotation.set(-.11*p.pitch-.075*a.flare+.016*sin(t*2.84)+1.19*(1-calm),0,-a.roll*.772*air+.021*sin(t*.926),'ZXY')
  sail.scale.set(.93+.07*calm+.005*cos(2.29*t),(.982+.019*sin(t*1.29))*(.551+.449*calm),.955+.045*cos(t*2.51))
  sail.position.set(-a.roll*air*.344,0,(1-calm)*.691)
  for(let i=0;i<2;i++){
   const s=i?1:-1
   this.legs[i].rotation.x=(.819+.152*s+sin(a.time*2.417+s)*.088)*air
   this.legs[i].rotation.z=s*(.032+.069*air)
   this.arms[i].rotation.x=clamp(a.bank*s*.692+a.flare*.906,0,1)*-.93+.029*sin(t*5+s)
  }
  this.ribbons.visible=a.go&&!helmet&&!a.finished
  if(this.ribbons.visible)for(const b of this.bands)b.update(sail,photo?0:dt,a.time<.177||first,a.time)
  this.field.visible=!photo&&!a.finished
  if(this.field.visible)this.path(a,p,a.time)
  if(photo)return
  const side=a.view===2,orbit=a.orbit>0,reset=first||this.view!==a.view
  const speed=clamp((a.speed-12)/18)
  const course=a.free||!a.go||a.finished?p.yaw:p.yaw+clamp(wrap(heading(p,a.target)-p.yaw),-.41,.41)*.34
  const yaw=orbit?a.angle:side?p.yaw+1.216+.443*sin(.31*a.time):helmet?p.yaw:course
  const pitch=orbit?a.tilt:side?.076+.193*sin(a.time*.274+.77):helmet?.064-p.pitch*.776:
   a.go?.203-clamp(p.pitch,-.491,.284)*.548:.095
  this.view=a.view
  this.yaw=reset?yaw:turn(this.yaw,yaw,orbit?19:helmet?19:side?3.7:8.1,dt)
  this.tilt=reset?pitch:decay(this.tilt,pitch,orbit?17:5.34,dt)
  if(!orbit){a.angle=this.yaw;a.tilt=this.tilt}
  const cam=this.d.camera,ratio=cam.aspect,slim=clamp((1.26-ratio)*1.34)
  // Centre the suspension lines. A portrait screen needs extra
  // distance for the full span, independent of the selected quality.
  const arm=helmet?0:(side?16.97:11.643)+slim*5+speed*1.198
  const focus=helmet?1.713:3.889
  let eye=offset(p,this.yaw,-arm*cos(this.tilt))
  let h=p.y+focus+arm*sin(this.tilt)
  if(!helmet){
   h=max(h,g.w.ground(eye)+1.89)
   if(a.id===2&&a.time<1.58&&!orbit&&!side){
    const spread=smooth(.19,1.58,a.time)
    eye=offset(p,this.yaw-1.539*(1-spread),-arm*cos(this.tilt))
    h+=1.86*(1-spread)
   }
  }
  const look=offset(p,this.yaw,helmet?12:0)
  this.eye.set(look.x,p.y+focus-(helmet?12*Math.tan(this.tilt):.327),look.z)
  cam.position.set(eye.x,h,eye.z)
  cam.lookAt(this.eye)
  if(g.prefs.shake)cam.rotateZ(-this.swing*(helmet?.561:side?.077:.107))
  cam.fov=(side?48:helmet?84:59)+speed*6.53+slim*14
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  chase.yaw=heading(eye,look)
 }
}
