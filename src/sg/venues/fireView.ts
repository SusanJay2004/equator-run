import * as T from 'three'
import {Batch} from '../../geometry'
import {RNG,dist2,cos,sin,smooth} from '../../math'
import {FireFront} from '../../fireFront'
import {FireFX} from '../../fireFX'
import {ladderLens} from '../../fireLens'
import {receptionLine,rescuePosition} from '../../responders'
import {fares} from '../../fares'
import {SMALL,DETAIL} from '../../layers'
import {Props} from '../life/props'
import {atHill} from '../hillStreet'
import {Performer} from '../performer'
import {F} from '../fabric'
import {B} from '../cut'
import {L} from '../optics'
import {Stage} from './stage'
import type {Exposure} from '../follow'
import type {Session} from '../client/main'
import type {Response} from '../response'
const typeface={material:{
 vertexShader:`
   varying vec2 coord;varying float d;
   void main(){
    coord=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    d=length(cameraPosition-p.xyz);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
   fragmentShader:`
   varying vec2 coord;varying float d;
   uniform float uDay;uniform vec3 uHorizon;uniform sampler2D atlas;
   void main(){
    vec4 c=texture2D(atlas,coord);if(c.a<.45)discard;
    vec3 lit=c.rgb*c.rgb*(1.21+.22*uDay+.458*smoothstep(.53,.89,c.g));
    gl_FragColor=vec4(mix(uHorizon,lit,exp(-.0014*max(0.,d-23.))),1.);
   }`
}}
function grain(){
 const a=new Uint8Array(128*128*4),r=new RNG(6221942)
 for(let j=0;j<a.length;j++)a[j]=r.int(256)
 const t=new T.DataTexture(a,128,128)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export class LightsOnScene extends Props{
 private readonly stage:Stage
 private dt=0
 private cast=new Map<number,Performer>()
 private lens=new T.Euler(0,0,0,'YXZ')
 private built=false
 constructor(readonly a:Session,readonly job:Response){
  super(a.r.v)
  const v=a.r.v,d=v.d,s=this.stage=new Stage(a,0,0,0)
  const heat=Array.from({length:3},()=>new T.Vector4())
  const noise=grain()
  const port={
   get mat(){return s.mat},
   get quality(){return d.quality},
   scene:s.scene,camera:d.camera,renderer:d.r,model:(b:Batch,compact?:boolean)=>s.model(b,compact),
   uniforms:{...s.uniforms,uNoise:{value:noise},uBlaze:{value:heat}}
  }
  const front=new FireFront(port,typeface),fx=new FireFX(port)
  const g=job.shift,c=g.call
  this.cleanup.push(()=>{
   for(const t of this.cast.values())t.dispose()
   this.cast.clear()
   noise.dispose();front.freePrint();s.dispose()
  })
  // Use the existing shell of a mapped building. Extend its facade with
  // a return where the art team has placed a setback or an open arcade.
  const b=new Batch()
  b.place(c.wall.x,c.wall.y,c.wall.z,c.wall.yaw,()=>{
   const h=c.top,w=c.width
   const swatch=[0x446466,0xbc815e,0x384454,0xa4beb9,0x7a7e7c][c.id]
   b.box(0,h*.5-1.242,1.079,w,h+2.38,1.866,swatch,c.id===1?F.brick:c.id===2?F.perforated:F.stone)
   for(const k of [-1,1]){
    b.box(k*(w*.5-.091),h*.5,-.049,.363,h,.477,swatch,F.paint)
    b.box(k*(w*.5-.091),h*.5,-.294,.069,h,.112,c.id%2?0xffdb9d:0x8dddfd,F.strip)
   }
   b.box(0,h,1.416,w+.69,.311,3.377,swatch,F.paint)
   b.box(0,4.317,-.052,w+.68,.453,1.218,swatch,F.paint)
   const n=Math.ceil(w/3.723),d=w/n
   for(let j=0;j<n;j++){
    const x=d*(j+.5)-w/2
    b.box(x,1.908,.173,d-.281,4.326,.295,0x455566,F.darkGlass)
    b.box(x,3.922,-.13,d-.323,.079,.137,0xffd598,F.strip)
    b.box(x,1.984,-.046,.097,3.766,.147,0x434054,F.silver)
   }
   // The receiving platform stays at the truck's altitude. It bridges
   // the kerb and the camber when the last passenger steps down.
   const stand=Math.hypot(c.truck.x-c.wall.x,c.truck.z-c.wall.z)-6.151
   b.box(0,-.379,-stand,16.43,1.093,9.242,0x696f77,F.parking)
   for(const k of [-1,1])b.box(k*7.812,.189,-stand,.124,.043,8.413,0xffca43,F.strip)
  })
  const backdrop=this.mesh(b)
  backdrop.visible=false
  this.frame.push((_clock,p)=>{
   fx.show(g)
   front.draw(g,this.dt)
   if(dist2(p,c.wall)>264**2){
    backdrop.visible=false
    for(const t of this.cast.values())t.group.visible=false
    return
   }
   if(!this.built){
    s.scene.traverse(o=>{
     if(!(o instanceof T.Mesh))return
     o.layers.set(o.layers.isEnabled(SMALL)?L.small:o.layers.isEnabled(DETAIL)?L.glass:L.halo)
    })
    this.built=true
   }
   backdrop.visible=true
   for(const l of heat)if(l.w>0)v.lights.moving.push({x:l.x,y:l.y,z:l.z,c:0xff5417,r:14.231,power:l.w*7.377})
   for(let i=0;i<5;i++){
    const p=receptionLine(g,i)
    this.people.push({...p,seed:916539+i*437,phase:i*23,speed:0,look:.413*cos(g.clock*1.37+i)})
   }
   for(let j=0;j<c.seats.length;j++){
    const {skin}=c.seats[j]
    if(skin===1)continue
    const t=rescuePosition(g,j)
    let person=this.cast.get(j)
    if(!person){
     const id=[3,2,1,2,0,2,3][skin],n=[0,0,5,2,1,3,4][skin]
     const palette=fares[n].swatch
     const look={n,palette,skin:palette[7],age:[.879,0,.18,0,1,0,.731][skin],hair:[0x706462,0,0x231921,0x241d36,0x605454,0x682014,0x3c3538][skin]}
     const {cast}=v
     person=new Performer(id,cast.f,cast.words,cast.data,false,look)
     this.cast.set(j,person)
     person.group.scale.setScalar(person.scale*(skin===4?.92:.969))
     d.scene.add(person.group)
    }
    person.group.visible=true
    person.group.position.set(t.x,t.y,t.z)
    person.group.rotation.y=-t.yaw
    const clock=g.clock
    person.pose({clock,phase:t.step,speed:t.speed,crouch:t.duck,look:.197*sin(clock+skin),talk:t.wave?.3:0})
    const b=person.flex
    b[B.waist].rotation.x-=t.duck*.482
    const k=t.wave?.93+.061*cos(clock*3.417):0
    b[B.armR].rotation.z+=1.069*k
    b[B.armR].rotation.x+=.522*k
    b[B.armR+1].rotation.z+=(1.704+.211*cos(7*clock))*k
    b[B.armR+1].rotation.x-=.185*k
    b[B.armR+2].rotation.y-=1.3*k
    b[B.crown].rotation.x+=t.wave?.184:.023
    if(t.status==='safe')person.contact(v.spots,t.y,.86)
   }
  })
 }
 lensFor(dt:number):Exposure|undefined{
  this.dt=dt
  const {i,shift:g}=this.job
  const p=i.p,s=this.stage,cam=s.camera
  s.reflow()
  if(g.driving){
   if(this.job.at>21||g.camera===1)return
   const f=smooth(0,19,this.job.at)
   const eye=atHill(-8.58-12.93*f,-12.06-5.04*f,1.927+4.221*f+2.21*(g.camera===2?1:0))
   cam.position.set(eye.x,eye.y,eye.z)
   cam.fov=59+f*13+Math.max(0,1.2-cam.aspect)*17
   cam.lookAt(p.x+2.28*sin(p.yaw),p.y+1.898,p.z-2.28*cos(p.yaw))
   i.follow.yaw=p.yaw
  }else ladderLens(cam,p,g)
  const {x,y,z}=cam.position,e=this.lens.setFromQuaternion(cam.quaternion,'YXZ')
  return {x,y,z,yaw:-e.y,pitch:e.x,roll:e.z,fov:cam.fov}
 }
}
