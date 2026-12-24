import * as T from 'three'
import {Batch} from '../../geometry'
import {RNG,TAU,offset,cos,sin} from '../../math'
import {boatLens,type RiverFilm} from '../../riverFilm'
import {launchHull} from '../../riverBoat'
import {seaLevel} from '../ground'
import {Wake} from '../wake'
import {Wildlife} from '../animals'
import {angler} from './waterway'
import {Stage} from './stage'
import type {Walker} from '../parade'
import type {Session} from '../client/main'
import {L,value} from '../optics'

// Each spark is a short time sample. Project real trajectories so their
// parallax and the mirrored bursts remain locked to the bay skyline.
function salute(s:Stage){
 const r=new RNG(6551),p:number[]=[],v:number[]=[],ink:number[]=[],life:number[]=[]
 const gold=[0xffd07a,0xfbb665,0xfff2c6]
 for(let j=0;j<16;j++){
  const x=818+r.next()*167,y=137+r.next()*122,z=2+r.next()*312
  const t=68.411+j*.349,k=r.range(19,50),col=r.pick([0xff5666,0x47dafa,0xff779b,0x66ffe7,...gold])
  for(let i=0;i<164;i++){
   const a=TAU*r.next(),l=r.range(-1,1),h=k*r.range(.76,1),w=h*Math.sqrt(1-l*l)
   const c=new T.Color(i%6?col:r.pick(gold)),end=r.range(1.16,2.51)
   for(let n=0;n<7;n++){
    p.push(x,y,z);v.push(cos(a)*w,l*h,sin(a)*w)
    ink.push(c.r,c.g,c.b);life.push(t,end,n)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,a] of Object.entries({position:p,spark:v,color:ink,life}))g.setAttribute(key,new T.Float32BufferAttribute(a,3))
 const tick=value(0)
 const m=new T.ShaderMaterial({uniforms:{tick,dots:s.a.r.d.u.pixelRatio},vertexColors:true,
 vertexShader:`
 attribute vec3 spark,life;
 uniform float tick,dots;
 varying vec3 dye;
 void main(){
  float age=tick-life.x-.027*life.z;
  float q=max(.0,age),a=(1.-exp(-q*.74))/.74;
  vec3 p=position+spark*a;
  p.y-=q*q*5.9;
  float f=(1.-smoothstep(.21,life.y,q))*exp(-.48*life.z);
  dye=(color+.068)*f*(4.6+1.155*sin(191.*spark.y+q*14.));
  vec4 pc=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*pc;
  gl_PointSize=dots*min(7.,(.7+f)*1208./max(18.,-pc.z));
  if(age<0.||f<.012)gl_Position=vec4(8.,8.,8.,1.);
 }`,fragmentShader:`
 varying vec3 dye;
 void main(){
  float r=dot(gl_PointCoord-.5,gl_PointCoord-.5);
  gl_FragColor=vec4(dye,1.-smoothstep(.0,.248,r));
 }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const o=new T.Points(g,m)
 o.layers.set(L.glass);o.frustumCulled=false
 s.scene.add(o)
 return (t:number)=>{o.visible=t>=68.35;tick.value=t}
}

// The old launch used a separate 36-row sign atlas. Use the new street
// typeface instead of drawing a white label behind the live lettering.
class Hull extends Batch{override label(){}}
export class RiverView{
 readonly stage:Stage
 private hulls:T.Group[]=[]
 private wildlife:Wildlife
 private wakes:Wake[]=[]
 private passengers:Walker[]=[]
 private sparks?:ReturnType<typeof salute>
 private previous=-2
 constructor(readonly a:Session,readonly f:RiverFilm){
  const s=this.stage=new Stage(a,0,0,0)
  this.wildlife=new Wildlife(a.r.d,4)
  if(f.reel===1)this.sparks=salute(s)
  a.r.v.landmarks.hosts.add(this.passengers)
  for(let k=0;k<2;k++){
   const group=new T.Group(),b=new Hull(),trim=new Hull(),words=new Batch(),sign=a.r.v.landmarks.w
   launchHull(b,trim,k)
   for(const t of [-1,1]){
    sign.name(words,'南  风  号',0,2.614,t===1?4.51:-4.204,2.683,.333,t===1?Math.PI:0,0xffdfa0)
    sign.name(words,'SOUTH WIND',t*1.894,2.5,.163,2.51,.254,t*Math.PI*.5,0xfff7dc)
    trim.box(t*1.865,2.745,.089,.041,.03,7.838,k?0xffb335:0x6eefff,13)
   }
   sign.name(words,'SOUTH WIND',0,.927,6.231,2.146,.364,Math.PI,0xffcc8e)
   group.add(s.model(b,true),s.model(trim,true),s.model(words,true))
   s.scene.add(group)
   this.hulls.push(group)
   this.wakes.push(new Wake(a.r.d))
  }
 }
 private place(){
  const {f,stage:s,passengers}=this
  if(!f.free){
   const a=this.a.i.sky
   a.setTime('hold',f.hour)
   a.weather=f.reel?'after':'clear'
   a.step(f.boat,0)
  }
  s.focus.set(f.boat.x,f.boat.y,f.boat.z)
  boatLens(s.camera,f)
  s.moving={yaw:f.lens.yaw,mirror:seaLevel}
  passengers.length=0
  const restart=f.clock<this.previous||f.clock-this.previous>.286
  for(let j=0;j<2;j++){
   const b=f.launches[j],group=this.hulls[j],speed=b.pace*1.58
   group.position.set(b.x,b.y,b.z)
   group.rotation.set(b.pitch,-b.yaw,b.roll,'YXZ')
   group.updateMatrix()
   this.wakes[j].step({...b,mode:'boat',speed,vx:sin(b.yaw)*speed,vz:-cos(b.yaw)*speed},f.clock,restart)
   for(let i=0;i<8;i++){
    if(j===0&&(i>4||i===0&&f.key==='cabin'))continue
    const h=2.59-1.39*(i>>1),u=i%2?-.938:1.084
    const p=offset(b,b.yaw,h,u)
    passengers.push({...p,y:b.y+1.006+b.pitch*h+b.roll*u,yaw:b.yaw+.181*(i%3-1),seed:3891+i*73+j*57,seat:.485,speed:0,phase:i,look:0})
   }
  }
  this.wildlife.show(!f.reel&&f.clock>22&&f.clock<34?[0,1,2].map(i=>angler(f.clock,i)):[])
  this.sparks?.(f.clock)
  this.previous=f.clock
 }
 draw(dt:number,print=false){
  if(print)this.stage.camera.aspect=1.5
  else this.stage.reflow()
  this.place()
  this.stage.draw(dt)
 }
 dispose(){
  if(!this.f.free)this.a.r.apply(false,true)
  this.a.r.v.landmarks.hosts.delete(this.passengers)
  this.wildlife.dispose()
  for(const w of this.wakes)w.dispose()
  this.stage.dispose()
 }
}
