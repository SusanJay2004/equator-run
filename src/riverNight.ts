import * as T from 'three'
import {Sparks} from './lightletters'
import {riverSalute} from './riverFilm'
import {illuminate} from './pyro'
import {PhotoWindow} from './photoWindow'
import type {RiverFilm,Album} from './riverFilm'
import {MovingHeads} from './clubRig'
import {launchHull} from './riverBoat'
import {ferries} from './boatPath'
import {Batch,S} from './geometry'
import {TAU,dist2,type P} from './math'
import {quayClock} from './riverHall'
import {atHouse,reed} from './riverPlan'
import {audible,energy,houseStep,stepSec,bpm,type NightSet} from './nightSet'

// A slow dolly for each angle. Speeds are expressed in beats to keep the
// projected club and the camera in sync at lower rendering resolutions.
export const angles=['导播','肩后','舞池','唱盘','正面','舞台','俯拍']
const edit=[0,1,2,3,4,1,5,0,2,1,3,0,4,1,5,3]
export function boothLens(c:T.PerspectiveCamera,m:NightSet,motion:boolean){
 const beat=m.beat,shot=m.camera>0?m.camera-1:motion?edit[Math.floor(beat/8)%edit.length]:0
 const x=motion?Math.sin(beat*Math.PI/16):0,y=motion?Math.cos(beat*Math.PI/16):0
 const shake=motion?(1-beat%1)**4:0
 const lens=(u:number,h:number,d:number,a:number,b:number,e:number,fov:number)=>{
  const p=atHouse(u,d),q=atHouse(a,e)
  c.position.set(p.x,h+shake*.009,p.z)
  c.fov=fov+(c.aspect<1.15?9:0)+shake*.242
  c.lookAt(q.x,b,q.z)
  if(!m.clean&&m.mode!=='replay')c.rotateX(-(c.aspect<1.06?.061:shot===0?.144:shot===2?.123:shot===3?.063:.093))
  c.updateProjectionMatrix()
 }
 if(shot===0)lens(-.93+1.587*x,3.146+.27*y,11.543+.31*y,0,1.683,4.1,72)
 if(shot===1)lens(.219+2.047*x,2.44+.443*y,-9.558+.72*y,.19,1.17,5.821,70)
 if(shot===2)lens(1.36+.22*x,2.872+.182*y,9.472+.217*y,0,2.094,8.011,62.15)
 if(shot===3)lens(-.312+.832*x,2.284+.126*y,5.623+.331*y,.036,2.041,8.32,56.64)
 if(shot===4)lens(-4.806+.39*x,2.502+.3*y,-6.491+.27*y,.363,2.211,6.7,71.4)
 if(shot===5)lens(1.921*x,4.588+.082*y,-4.813+1.032*y,.074,1.126,5.743,80.5)
}
import type {Display} from './render'

export {boatLens} from './riverFilm'
export function dialAngles(hour:number){
 return [-hour*TAU/12,-hour*TAU,-hour*60*TAU]
}
export class RiverNight{
 root=new T.Group()
 hands:T.Mesh[]=[]
 boats:T.Group[]=[]
 rig?:MovingHeads
 private bursts=new T.Group()
 private sparks?:Sparks
 private print?:PhotoWindow
 constructor(public d:Display){
  d.scene.add(this.root)
  for(let i=0;i<2;i++){
   const b=new Batch(),f=new Batch(),group=new T.Group()
   launchHull(b,f,i)
   group.add(d.model(b,true),d.model(f,true))
   this.root.add(group);this.boats.push(group)
  }
  for(const [length,width,z,ink] of [[.772,.119,-.056,0x152735],[1.066,.073,-.032,0x102332],[1.166,.028,.007,0xcb382b]]){
   const b=new Batch()
   b.box(0,length*.351,0,width,length*1.297,.023,ink,S.enamel)
   if(length<1.1)b.box(0,length*.521,.017,width*.222,length*.674,.018,0xeaae48,S.gilt)
   else b.tube([0,-.272,-.015],[0,-.272,.019],.071,ink,S.enamel,10)
   const mesh=d.model(b,true)
   mesh.position.set(quayClock.x,quayClock.y,quayClock.z+z)
   this.root.add(mesh);this.hands.push(mesh)
  }
 }
 update(eye:P,time:number,hour:number,mix?:NightSet,film?:RiverFilm,album?:Album){
  this.root.visible=dist2(eye,reed)<456*456
  if(!this.root.visible)return
  if(!this.print&&album?.photos[album.pick]){
   this.print=new PhotoWindow(this.d);this.root.add(this.print.group)
  }
  this.print?.update(eye,album)
  const beat=mix?.beat??time*bpm/60
  const ctrl=mix?.onAir??houseStep(Math.floor(time/stepSec))
  const track=audible(ctrl)
  const impulse=(ctrl.stems&1?.97:.34)*(1-beat%1)**4+Number(!!ctrl.fill)*.46
  this.d.uniforms.uClub.value.set(beat,track,energy(ctrl),impulse)
  if(Math.abs(eye.x+134.6)<69&&Math.abs(eye.z+184.14)<69&&!this.rig){
   this.rig=new MovingHeads(this.d);this.root.add(this.rig.group)
  }
  this.rig?.update(eye,beat,hour,track,!!mix)
  const angles=dialAngles(hour)
  const active=dist2(eye,reed)<274**2
  this.bursts.visible=!!film&&film.reel===1&&film.clock>68&&film.clock<78
  if(this.bursts.visible&&film){
   if(!this.sparks){this.sparks=new Sparks(this.bursts);this.root.add(this.bursts)}
   illuminate(film.clock,riverSalute,this.sparks.emit,this.d.quality>0)
   this.sparks.commit(this.d.height*.239/Math.tan(this.d.camera.fov*TAU/720))
  }
  const poses=film?.launches??(active?ferries(time):[])
  const lights=this.d.uniforms.uLaunch.value as T.Vector4[]
  for(const [i,p] of poses.entries())lights[i].set(p.x,p.z,p.yaw,p.pace)
  for(const [i,group] of this.boats.entries()){
   const p=poses[i]
   group.visible=!!p
   if(!p)continue
   group.position.set(p.x,p.y,p.z)
   group.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ')
   group.children[1].visible=dist2(eye,p)<82**2
  }
  for(const [i,k] of this.hands.entries())k.rotation.z=angles[i]
 }
}
