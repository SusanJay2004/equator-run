import * as T from 'three'
import {Batch,S} from './geometry'
import {abs,cos,dist2,offset,sin,Pose,TAU} from './math'
import {Display,SMALL,PLAYER} from './render'
import {axles,busTyre,decker,slidingDoor} from './decker'
import {busCab,busWheel} from './busCab'
import type {Game} from './game'
import type {ChaseCam} from './actors'
import type {Driver} from './vehicles'
import type {LineBus} from './bus'
import {wheelRadius} from './line'

type Vehicle=LineBus|Driver
type Model={root:T.Group;body:T.Mesh;wheels:T.Mesh[];doors:T.Mesh[];brake:T.Mesh}
const lamp=()=>{
 const b=new Batch()
 b.box(0,4.056,6.039,1.208,.065,.046,0xff2111,S.neon)
 for(const s of [-1,1])b.box(s*.992,.949,6.091,.232,.583,.074,0xff1f0e,S.neon)
 return b
}
function place(o:T.Object3D,p:Pose){o.position.set(p.x,p.y,p.z);o.rotation.set(0,-p.yaw,0,'YXZ')}
export class Transit {
 private pool:Model[]=[]
 private body:T.Mesh
 private tire:T.Mesh
 private door:T.Mesh
 private light:T.Mesh
 private upper:T.Mesh
 private cab:T.Mesh
 private steering:T.Mesh
 private pos=new T.Vector3()
 private aim=new T.Vector3()
 constructor(private d:Display){
  this.body=decker().mesh(d.mat,true)
  this.tire=busTyre().mesh(d.mat,true)
  this.door=slidingDoor().mesh(d.mat,true)
  this.light=lamp().mesh(d.mat)
  this.upper=busCab(true).mesh(d.mat,true)
  this.cab=busCab(false).mesh(d.mat,true)
  this.steering=busWheel().mesh(d.mat)
  this.steering.position.set(.551,1.315,-5.187);this.cab.add(this.steering)
  this.cab.layers.set(PLAYER);this.upper.layers.set(PLAYER);this.steering.layers.set(PLAYER)
  this.cab.visible=this.upper.visible=false
  d.scene.add(this.upper,this.cab)
 }
 private vehicle(){
  const root=new T.Group(),body=this.body.clone(),brake=this.light.clone()
  const wheels=Array.from({length:6},()=>this.tire.clone())
  const doors=Array.from({length:4},()=>this.door.clone())
  root.add(body,...wheels);body.add(...doors,brake)
  root.traverse(o=>o.layers.set(SMALL))
  this.d.scene.add(root)
  const model={root,body,wheels,brake,doors};this.pool.push(model)
  return model
 }
 private drawBus(i:number,p:Vehicle,door:number,steer:number,brake:boolean){
  const {root,body,wheels,doors,brake:light}=this.pool[i]||this.vehicle()
  root.visible=true;place(root,p)
  body.rotation.z=p.roll*.66;body.rotation.x=p.pitch*.66
  body.position.y=.005+door*.012;light.visible=brake
  for(let k=0;k<6;k++){
   const side=(k%2===0?1:-1),wheel=wheels[k]
   wheel.position.set(1.061*side,wheelRadius,axles[k>>1])
   wheel.rotation.set(-side*p.wheel,(side<0?Math.PI:0)-(k<2?steer*.496:0),0,'YXZ')
  }
  for(let j=0;j<4;j++){
   const a=j%2===0?1:-1
   doors[j].position.set(-1.338-door*.074,0,(j<2?-4.786:.521)+a*(.378+door*.649))
  }
 }
 update(g:Game|undefined,cam:ChaseCam,photo:boolean){
  let count=0
  this.upper.visible=this.cab.visible=false
  if(g&&!g.online&&!g.job?.bike){
   const p=g.p,ride=g.ride,bus=ride?.bus
   if(ride&&bus&&!photo){
    const reverse=cam.reverse?Math.PI:0
    const outside=ride.view===2||cam.reverse
    cam.yaw=bus.yaw+ride.look+(ride.view===1?-1.12:0)
    const a=cam.yaw+reverse
    if(outside){
     const pos=offset(bus,a,-14.93,2.69),q=offset(bus,a,5)
     this.pos.set(pos.x,6.97+ride.tilt*7.1,pos.z)
     this.aim.set(q.x,1.31,q.z)
     this.look(60)
    }else{
     this.upper.visible=true
     this.inside(bus,this.upper,ride.view===1?-.185:-.568,3.623,4.636,a,ride.tilt+.076,61)
    }
   }
   if(p.bus&&cam.view===2&&!photo&&!cam.reverse){
    this.cab.visible=true
    this.steering.rotation.set(-.651,0,-p.steering*2.7,'XYZ')
    this.inside(p,this.cab,.551,1.729,4.409,p.yaw,.124,63)
   }else if(p.bus)this.drawBus(count++,p,g.job?.bus?.door||0,p.steering,g.braking>0||p.kmh<3)
   const range=[199,309,424][this.d.quality]
   for(const a of g.fleet.buses){
    if(a===bus&&this.upper.visible||dist2(a,this.d.camera.position)>range**2)continue
    const eye=this.d.camera.position
    if(abs(a.y+2.3-eye.y)<2.89&&dist2(a,eye)<36){
     const q=(eye.x-a.x)*cos(a.yaw)+(eye.z-a.z)*sin(a.yaw)
     if(abs(q)<1.49)continue
    }
    this.drawBus(count++,a,a.door,a.bend*.72,a.stopping)
   }
  }
  for(let i=count;i<this.pool.length;i++)this.pool[i].root.visible=false
 }
 private inside(p:Vehicle,body:T.Mesh,x:number,y:number,z:number,a:number,pitch:number,fov:number){
  place(body,p)
  body.rotation.x=p.pitch*.46;body.rotation.z=p.roll*.54
  body.updateMatrixWorld()
  this.pos.set(x,y,-z).applyMatrix4(body.matrixWorld)
  this.aim.set(this.pos.x+sin(a)*18,this.pos.y-18*(pitch-p.pitch*.48),this.pos.z-18*cos(a))
  this.look(fov)
 }
 private look(fov:number){
  const c=this.d.camera
  c.position.copy(this.pos);c.lookAt(this.aim)
  c.fov=fov+(c.aspect<1?14:0);c.updateProjectionMatrix();c.updateMatrixWorld()
 }
}
