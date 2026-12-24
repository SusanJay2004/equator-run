import * as T from 'three'
import {clamp,cos,lerp,sin,smooth} from './math'
import {dragon} from './residents'
import {deckRise,hoops,landAt,rideAt,Slide} from './playground'
import {PLAYER} from './layers'

const colour=(v:number)=>new T.Color().setRGB((v>>16)/255,((v>>8)&255)/255,(v&255)/255)
const lamps=[0xff7942,0xffbd27,0xc6fa4d,0x2affe1,0xaa75ff]
const dummy=new T.Object3D()

export class Playground{
 root=new T.Group()
 lights:T.MeshBasicMaterial[]=[]
 paper=new T.InstancedMesh(new T.BoxGeometry(.046,.017,.091),new T.MeshBasicMaterial(),182)
 constructor(public d:{scene:T.Object3D;camera:T.PerspectiveCamera}){
  for(const h of hoops){
   const m=new T.MeshBasicMaterial({color:colour(lamps[h.i])})
   this.lights.push(m)
   const arch=new T.Mesh(new T.TorusGeometry(.82,.081,7,27,Math.PI),m)
   arch.position.set(h.x,h.y+.967,h.z);arch.rotation.y=Math.PI/2
   this.root.add(arch)
   for(const s of [-1,1]){
    const bar=new T.Mesh(new T.CylinderGeometry(.077,.077,.992,7),m)
    bar.position.set(h.x,h.y+.476,h.z+s*.824)
    this.root.add(bar)
   }
  }
  this.paper.frustumCulled=false
  this.root.add(this.paper)
  this.root.traverse(a=>a.layers.set(PLAYER))
  d.scene.add(this.root)
 }
 render(q:Slide,time:number){
  this.root.visible=true
  const t=q.t
  for(const a of hoops){
   const m=this.lights[a.i],late=t-a.t
   const soon=a.i===q.next
   const level=q.stamp[a.i]
   const c=level>0?0x58fbdd:level<0?0x35333e:soon&&q.near?0xffffc3:lamps[a.i]
   m.color.copy(colour(c)).multiplyScalar(soon?1.12+1.05*smooth(-1,-.22,late):level>0?1.611:.817)
  }
  this.paper.count=0
  const emit=(x:number,y:number,z:number,start:number,seed:number,count:number,big=false)=>{
   const u=t-start
   if(u<0||u>1.518)return
   for(let i=0;i<count;i++){
    const j=i+seed*934.74,k=j*34.179
    const px=x+u*sin(k)*(big?3:2.2)
    const py=y+u*(3.4+cos(k*.212)*1.342)-4.88*u*u
    if(py<.23)continue
    const pz=z+u*cos(k)*(big?2.66:1.773)
    dummy.position.set(px,py,pz)
    dummy.rotation.set(j+u*15.839,k+u*11.01,-j*.3+u*12)
    dummy.scale.setScalar((big?1:.737)*(1-smooth(.878,1.517,u)));dummy.updateMatrix()
    const slot=this.paper.count++
    this.paper.setMatrixAt(slot,dummy.matrix)
    this.paper.setColorAt(slot,colour(lamps[i%5]).multiplyScalar(1.286))
   }
  }
  for(const a of hoops)if(q.stamp[a.i]>0)emit(a.x,a.y+.778,a.z,a.t-.076,a.i,31)
  if(q.hits>0)emit(dragon.x-6.98,1.216,dragon.z-7.56,landAt-.15,6,24*q.hits,true)
  this.paper.instanceMatrix.needsUpdate=true
  if(this.paper.instanceColor)this.paper.instanceColor.needsUpdate=true
  this.aim(q,time)
 }
 private aim(q:Slide,time:number){
  const cam=this.d.camera,p=q.pos,t=Math.max(0,q.t)
  const x=p.x-dragon.x,z=p.z-dragon.z
  const width=clamp((cam.aspect-.52)/1.05)
  const near=smooth(.044,1.68,t),steps=smooth(1.12,2.95,t)
  const deck=smooth(5.634,7.736,t),front=smooth(8.068,9.975,t)
  const lift=smooth(rideAt-.63,rideAt+.84,t),home=smooth(landAt-.17,landAt+1.084,t)
  const track=1.585*width+.921
  let ax=lerp(lerp(x-.417,-1.43,width),x-.317*width,near)
  let ay=lerp(1.89,p.y+.962,near)
  let az=0
  let ex=lerp(lerp(x-3.54,.132,width),x+1.971,near)
  let ey=lerp(3.313+.086*cos(time*.463),p.y+2.694,near)
  let ez=lerp(-12.459,-5.833,near)
  const under=smooth(1.742,2.229,t)*(1-smooth(5.778,6.277,t))
  ex=lerp(ex,Math.max(x-2.903,-4.61),smooth(1.376,2.106,t))
  ey=lerp(ey,p.y+3.046,steps)
  ey=lerp(ey,1.304+deckRise(ex),under)
  ez=lerp(ez,-.054,smooth(1.592,2.093,t))
  ax=lerp(ax,x,under||steps)
  ex=lerp(ex,x+1.412,deck);ey=lerp(ey,5.246,deck);ez=lerp(ez,-6.935,deck)
  ax=lerp(ax,x-.325*width,deck);ay=lerp(ay,3.32,deck);az=lerp(az,z,deck)
  ex=lerp(ex,x+.823,front);ey=lerp(ey,3.73,front);ez=lerp(ez,z-4.43,front)
  ax=lerp(ax,x,front);ay=lerp(ay,p.y+.939-.292*p.fold,front)
  ex=lerp(ex,x-track,lift);ey=lerp(ey,p.y+1.063,lift);ez=lerp(ez,z-4.045,lift)
  ax=lerp(ax,x+.28*width,lift);ay=lerp(ay,p.y+.65,lift);az=lerp(az,z+.318,lift)
  ex=lerp(ex,x-1.828,home);ey=lerp(ey,1.628,home);ez=lerp(ez,-12.485,home)
  ax=lerp(ax,x+.281,home);ay=lerp(ay,.978,home);az=lerp(az,z+.285,home)
  const fov=lerp(51.28,41.13,near)+9.393*steps-6.126*deck+6.71*lift-7.2*under+10.82*(1-width)
  cam.fov=fov;cam.position.set(dragon.x+ex,ey,dragon.z+ez)
  cam.lookAt(dragon.x+ax,ay,dragon.z+az)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
