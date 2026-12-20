import * as T from 'three'
import {Batch,S} from './geometry'
import {clamp,sin} from './math'
import {Display,SMALL,FX} from './render'
import type {TrafficCar} from './traffic'
import type {CarPose} from './vehicles'
import {tyre,wheelSpecs} from './models'

// Moving light pools are drawn in batches, with the headlamps and stops
// sharing one projector per vehicle. No per-vehicle shadow maps.
const vertexShader=`
varying vec2 coord;
varying vec3 data;
void main(){
 coord=uv;
 data=instanceColor;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float uDay,uWet;
varying vec2 coord;
varying vec3 data;
void main(){
 vec2 q=(coord-.5)*vec2(10.,22.)+vec2(0.,5.8);
 float x=abs(q.x);
 vec2 s=vec2(x/1.76,q.y/3.42);
 float shadow=.726*(1.-smoothstep(.14,1.,dot(s*s,abs(s))));
 float side=abs(x-.84);
 float w=clamp((q.y-1.)*.236,.43,4.2);
 float beam=(1.-smoothstep(.06,.94,side/w))*smoothstep(1.8,3.9,q.y)*(1.-smoothstep(2.,16.8,q.y));
 float tail=1.-smoothstep(.07,1.53,distance(vec2(side*.95,q.y+2.4),vec2(.0)));
 float light=data.r*(.036+.235*(1.-uDay)+.08*uWet);
 float back=light*(.585+1.55*data.g);
 float bias=tail*back+beam*light;
 vec3 col=vec3(.005,.012,.022)*shadow+vec3(.775,.941,1.)*beam*light+vec3(1.,.078,.025)*tail*back;
 float a=(bias+shadow)*data.b;
 if(a<.005)discard;
 gl_FragColor=vec4(col/max(.001,shadow+bias),min(a,.92));
}`
const capacity=64
export class TrafficDetail {
 wheels:T.InstancedMesh
 indicators:T.InstancedMesh
 brakes:T.InstancedMesh
 lights:T.InstancedMesh
 private kit:T.InstancedMesh[]
 private m=new T.Matrix4()
 private a=new T.Matrix4()
 private col=new T.Color()
 private wh=new T.Matrix4()
 private steering=new T.Matrix4()
 private v=new T.Vector3()
 constructor(public d:Display){
  const create=(geometry:T.BufferGeometry,capacity:number,mat=d.mat,layer=SMALL)=>{
   const m=mat===d.mat?d.copies(geometry,capacity):new T.InstancedMesh(geometry,mat,capacity)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
   m.count=0;m.layers.set(layer);d.scene.add(m)
   return m
  }
  this.wheels=create(tyre(0,1).geometry(true),capacity*4)
  const blink=new Batch()
  blink.box(0,0,0,.218,.073,.074,0xff8f07,S.neon)
  this.indicators=create(blink.geometry(),capacity*2)
  const stop=new Batch()
  for(const s of [-1,1]){
   stop.box(s*.605,0,0,.594,.081,.032,0xff2212,S.neon)
   stop.box(s*.622,-.088,0,.513,.049,.027,0xff1806,S.neon)
  }
  this.brakes=create(stop.geometry(),capacity)
  const plane=new T.PlaneGeometry(10,22)
  plane.rotateX(-Math.PI/2);plane.translate(0,.071,-5.8)
  const shade=new T.ShaderMaterial({uniforms:d.uniforms,vertexShader,fragmentShader,
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-2})
  this.lights=create(plane,capacity,shade,FX)
  this.lights.setColorAt(0,new T.Color(1,0,1))
  this.kit=[this.wheels,this.indicators,this.brakes,this.lights]
 }
 reset(){for(const m of this.kit)m.count=0}
 add(a:CarPose,t:number,distance:number,slope:number,moving:boolean){
  const q=this.d.quality
  const range=[48,80,115][q]
  if(distance>range||this.lights.count>=capacity)return false
  const v=a as Partial<TrafficCar>
  const brake=!!v.braking||v.speed!==undefined&&v.speed<.23
  const fade=clamp((range-distance)/19)
  const {r,track,spacing}=wheelSpecs(a.model)
  const tall=a.model===1||a.model===7
  const length=tall?2.54:a.model===2?1.99:2.306
  const belt=a.model===3?.839:a.model===7?1.29:a.model===1?1.16:a.model===2?.99:.956
  const y=belt+length*.036-.127
  const m=this.m.makeRotationY(-a.yaw)
  if(slope)m.multiply(this.a.makeRotationX(slope))
  m.setPosition(a.x,a.y,a.z)
  const local=(x:number,y:number,z:number)=>this.a.copy(m).setPosition(this.v.set(x,y,z).applyMatrix4(m))
  this.lights.setColorAt(this.lights.count,this.col.setRGB(moving?1:0,brake?1:0,fade))
  this.lights.setMatrixAt(this.lights.count++,m)
  if(brake&&a.model!==4)this.brakes.setMatrixAt(this.brakes.count++,local(0,y,length+.087))
  if(v.indicator&&sin(t*8.514+(v.id||0)*.61)>-.012){
   const x=v.indicator*.811
   this.indicators.setMatrixAt(this.indicators.count++,local(x,y-.098,length+.098))
   this.indicators.setMatrixAt(this.indicators.count++,local(x,tall?(a.model===7?.793:.71):.591,-length-.081))
  }
  if(distance>[21,34,57][q])return false
  const angle=v.wheel??(v.speed||0)*t/r
  for(const side of [-1,1])for(const j of [-1,1]){
   const z=spacing*j
   const spin=this.wh.makeRotationX(-angle*side)
   const front=j<0?.265*(v.bend??0):0
   const matrix=local(side*track,r,z)
   matrix.multiply(this.steering.makeRotationY((side<0?Math.PI:0)-front)).multiply(spin)
   const size=r/.369
   matrix.scale(this.v.set(1,size,size))
   this.wheels.setMatrixAt(this.wheels.count++,matrix)
  }
  return true
 }
 commit(){
  for(const m of this.kit){
   m.visible=!!m.count
   if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
 }
}
