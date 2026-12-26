import * as T from 'three'
import {V,Batch,add,scale,unit,sub} from '../geometry'
import {TAU,cos,sin,RNG} from '../math'
import {Studio} from './atelier'
import {pipe} from './loft'
import {F} from './fabric'
import {L,type Optics} from './optics'
import {timeUniforms} from './helios'

// One vertex per droplet. Position is the source, impulse is the end-to-end
// vector, and the arc follows constant vertical acceleration over travel time.
// No camera-facing photograph, CPU particle recycling or per-frame uploads.
const sprayShader=timeUniforms+`
attribute vec3 impulse;
attribute vec4 seed;
varying float opacity;
uniform float pixelRatio;
void main(){
 float t=fract(seed.x+clockTime/seed.y);
 vec3 p=position+impulse*t;
 p.y+=seed.z*t*(1.-t);
 if(seed.w<.0){
  float draft=clockTime*.838+position.x*.172;
  p.xz+=t*t*vec2(.67+.634*sin(draft),.351*sin(1.437*draft)-.414);
 }
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(pixelRatio*abs(seed.w)*projectionMatrix[1][1]/max(.1,-eye.z),.75,71.);
 opacity=smoothstep(.0,.061,t)*(1.-smoothstep(.78,1.,t))*(1.-smoothstep(61.,191.,-eye.z));
 if(seed.w<.0){
  opacity*=.134*(1.-smoothstep(.079,.749,rain));
  gl_PointSize*=1.+2.16*t;
 }
}
`
const liquid=timeUniforms+`
varying float opacity;
void main(){
 float d=length(gl_PointCoord-.5);
 float t=smoothstep(.0,.5,.5-d);
 gl_FragColor=vec4(vec3(.72,.95,1.12)*(.719+.675*day),opacity*t*.617);
}
`
// A new set of jets can enter the view from any district. The vertex
// attributes contain all nozzle variation, so the program and uniforms can
// stay alive between sites instead of waiting for a new link on arrival.
const sprays=new WeakMap<Optics,T.ShaderMaterial>()
export function waterDrops(d:Optics){
 let mat=sprays.get(d)
 if(!mat){
  mat=new T.ShaderMaterial({vertexShader:sprayShader,fragmentShader:liquid,uniforms:d.u,transparent:true,depthWrite:false})
  sprays.set(d,mat)
 }
 return mat
}
export class Fountains{
 private position:number[]=[]
 private vector:number[]=[]
 private seed:number[]=[]
 rng=new RNG(31817)
 add(a:V,b:V,bow:number,seconds:number,size:number){
  this.position.push(...a);this.vector.push(...sub(b,a));this.seed.push(this.rng.next(),seconds,bow,size)
 }
 jet(b:Batch,start:V,end:V,r:number,bow:number,count:number,solid=true){
  const rng=this.rng
  const secs=Math.sqrt(2*bow/9.81)
  const path=(t:number):V=>[start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t+bow*t*(1-t),start[2]+(end[2]-start[2])*t]
  const at=(u:V)=>b.pos(u)
  if(solid)pipe(b,path,count>300?29:9,t=>r*(1.0-.453*t+.068*sin(t*18.)),0xd1eff1,F.jet,count>300?9:5)
  for(let j=0;j<count;j++){
   const a=rng.next()*TAU,size=rng.range(5.1,47.92),spread=rng.range(.58,1.623)*r
   if(j%4===0){
    const p=add(end,scale([cos(a),0,sin(a)],spread*rng.range(0.1,2.16)))
    const h=rng.range(.25,.81)*r**.35
    this.add(at(p),at(add(end,scale([cos(a),0,sin(a)],spread*9.353))),h*6,Math.sqrt(h)*1.06,rng.range(22,116))
   }else{
    const source=add(start,[spread*cos(a)*.72,spread*sin(a)*.77,0])
    const target=add(end,[spread*cos(a)*3.1,spread*sin(a)*1.6,rng.range(-.2,.26)*bow*.531])
    this.add(at(source),at(target),bow+rng.range(-.39,.41)*r*9.28,secs*rng.range(.948,1.06),size)
   }
  }
 }
 finish(q:Studio,scalable=false,mist=false){
  if(!this.seed.length)return
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
  shape.setAttribute('impulse',new T.Float32BufferAttribute(this.vector,3))
  // Keep a single shader program for fountains and the mist walk, even
  // when entering the bay on the fastest car. Size magnitude is in pixels.
  const seed=new T.Float32BufferAttribute(this.seed,4)
  if(mist)for(let j=0;j<seed.count;j++)seed.setW(j,-seed.getW(j))
  shape.setAttribute('seed',seed)
  // A particle's stored position is its nozzle, not its upper bound.
  // Include every possible parabolic flight in the culling volume.
  const box=new T.Box3(),p=new T.Vector3()
  const count=this.seed.length/4
  for(let i=0;i<count;i++){
   p.fromArray(this.position,i*3)
   box.expandByPoint(p)
   const h=this.seed[4*i+2]*.25
   p.y+=h
   box.expandByPoint(p)
   p.x+=this.vector[i*3];p.z+=this.vector[i*3+2];p.y+=this.vector[i*3+1]
   box.expandByPoint(p)
   p.y-=h
   box.expandByPoint(p)
  }
  shape.boundingSphere=box.expandByScalar(mist?3.1:1.5).getBoundingSphere(new T.Sphere())
  if(scalable){
   // Spread the first quarter over all jets, including impact spray.
   const order:number[]=[]
   for(let j=0;j<4;j++)for(let i=0;i<count;i++)if(((i+Math.floor(i/4))&3)===j)order.push(i)
   shape.setIndex(order)
   q.tick.push(()=>shape.setDrawRange(0,q.d.quality===0?Math.floor(count*.25):count))
  }
  const mat=waterDrops(q.d)
  const drops=q.chunk.add(new T.Points(shape,mat),L.halo,()=>shape.dispose())
  drops.renderOrder=43
 }
}
