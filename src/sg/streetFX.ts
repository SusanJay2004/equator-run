import * as T from 'three'
import {clamp,cos,sin,smooth,TAU} from '../math'
import {unitHash} from './atlas'
import {L,Optics} from './optics'
import type {Island} from './island'
import type {TraceMark} from './encounter'

// A single transient buffer for the whole street. Quads are either
// oriented along the paving or perpendicular to the camera.
const capacity=640
const vertex=`
attribute vec4 event;
varying vec4 signal;
varying vec2 shape;
void main(){
 signal=event;
 shape=uv;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position-cameraPosition),1.);
}
`
const fragment=`
varying vec4 signal;
varying vec2 shape;
uniform vec4 weather;
#define day weather.x
float spin(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1011,.0331,.0532));
 v+=dot(v,v.yxz+31.416);return fract((v.x+v.y)*v.z);
}
void main(){
 float mode=signal.x;
 vec2 p=shape;
 float d=length(p);
 float fade=signal.y;
 vec3 ink=vec3(.144,.004,.007)*(.419+day*.756);
 if(mode<.5){
  float a=atan(p.y,p.x);
  vec2 q=vec2(cos(a),sin(a));
  float edge=.512+.042*sin(a*8.+signal.z)+.05*sin(a*13.+signal.z*.53)+.03*sin(a*31.);
  float blob=1.-smoothstep(edge-.033,edge+.019,d);
  vec2 uv=p*6.563+signal.z;
  vec2 cell=floor(uv);
  float droplet=1.-smoothstep(.024,.092+.182*spin(cell+97.),length(fract(uv)-.5));
  blob=max(blob,droplet*step(.717,spin(cell))*(1.-smoothstep(.699,.97,d)));
  fade*=blob;
  ink*=.791+.212*spin(floor(p*71.))+.218*smoothstep(.38,.57,d);
 }else if(mode<1.5){
  fade*=1.-smoothstep(.47,.924,d);
  ink=vec3(.428,.011,.026)*(.67+.546*day);
 }else if(mode<2.5){
  float angle=atan(p.y,p.x)+signal.z;
  float flare=d/(.316+.618*pow(abs(sin(3.*angle)),11.));
  fade*=max(1.-smoothstep(.14,.699,d),.536*(1.-smoothstep(.24,1.,flare)));
  ink=mix(vec3(5.9,6.3,6.7),vec3(.042,1.73,3.14),smoothstep(.05,.51,d));
 }else{
  fade*=(1.-smoothstep(.14,.926,abs(p.x)))*smoothstep(-1.,.4,p.y);
  ink=vec3(.517,1.976,2.267);
 }
 if(fade<.029)discard;
 gl_FragColor=vec4(ink,fade);
}
`
type Normal={x:number;z:number;y:number}
export class StreetFX{
 blood=true
 reduced=false
 private pos=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
 private data=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage)
 private geo=new T.BufferGeometry()
 readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private n=0
 private c={x:0,z:0,y:0}
 private right=new T.Vector3()
 private up=new T.Vector3()
 private beam=new T.Vector3()
 private eye=new T.Vector3()
 private across=new T.Vector3()
 private mid=new T.Vector3()
 private stamp=new WeakMap<TraceMark,Normal>()
 constructor(private d:Optics){
  const g=this.geo,uv=new T.BufferAttribute(new Float32Array(capacity*8),2)
  g.setAttribute('position',this.pos);g.setAttribute('uv',uv);g.setAttribute('event',this.data)
  const indices:number[]=[]
  for(let i=0;i<capacity;i++){
   const o=4*i
   uv.setXY(o,-1,-1);uv.setXY(o+1,1,-1);uv.setXY(o+2,1,1);uv.setXY(o+3,-1,1)
   indices.push(o,o+1,o+2,o,o+2,o+3)
  }
  g.setIndex(indices)
  const m=this.mesh=new T.Mesh(g,new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:d.u,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }))
  d.scene.add(m)
  m.layers.set(L.ui)
  m.frustumCulled=false;m.visible=false;m.renderOrder=6
 }
 private quad(p:Normal,a:Normal,b:Normal,w:number,h:number,mode:number,alpha:number,seed:number){
  if(this.n>=capacity||alpha<=.01)return
  for(let i=0;i<4;i++){
   const u=i===1||i===2?w:-w,v=i<2?-h:h,j=this.n*4+i
   this.pos.setXYZ(j,p.x+u*a.x+v*b.x,p.y+u*a.y+v*b.y,p.z+u*a.z+v*b.z)
   this.data.setXYZW(j,mode,alpha,seed,0)
  }
  this.n++
 }
 private stain(i:Island,p:TraceMark){
  if(p.age<.616)return
  const scale=p.size*(.327+1.229*smooth(.611,2.36,p.age))
  let tilt=this.stamp.get(p)
  if(!tilt){
   const x=p.x,z=p.z,y=p.y
   const at=(a:number,b:number)=>i.pavement.at(a,b,y,.207,.4)
   tilt={x:clamp((at(x+.237,z)-at(x-.237,z))/.474,-.172,.172),
    z:clamp((at(x,z+.237)-at(x,z-.237))/.474,-.172,.172),y}
   this.stamp.set(p,tilt)
  }
  const c=cos(p.yaw),s=sin(p.yaw),q=this.c
  q.x=p.x+.122*c;q.y=p.y+.012+.122*(c*tilt.x+s*tilt.z);q.z=p.z+.122*s
  this.quad(q,{x:c,z:s,y:c*tilt.x+s*tilt.z},{x:-s,z:c,y:c*tilt.z-s*tilt.x},
   scale,scale*1.21,0,.947*(1-smooth(14,23,p.age)),p.seed%499)
 }
 update(i:Island){
  this.n=0
  const elements=this.d.camera.matrixWorld
  this.right.setFromMatrixColumn(elements,0);this.up.setFromMatrixColumn(elements,1)
  if(this.blood)for(const mark of i.street.marks){
   this.stain(i,mark)
   if(this.reduced||mark.age>.424)continue
   const p=this.c,age=mark.age,m=mark.origin
   for(let j=0;j<13;j++){
    const key=mark.seed+j*633,speed=.76+2.4*unitHash(key+44),dir=m.yaw+TAU*(unitHash(key)*.476-.238)
    p.x=m.x+sin(dir)*speed*age;p.z=m.z-cos(dir)*speed*age
    p.y=m.y+1.25+age*(-1.9+4.129*unitHash(key+7)-7.15*age)
    const size=.008+.026*unitHash(key+2)
    if(p.y>m.y+.014)this.quad(p,this.right,this.up,size,size*(.864+age*2.71),1,1-smooth(.142,.424,age),key%59)
   }
  }
  for(const shot of i.street.hands.flashes){
   const {age,start,end,solid,seed}=shot
   if(age<.091&&!this.reduced){
    this.quad(start,this.right,this.up,.148,.148,2,.83*(1-smooth(.029,.091,age)),seed)
    // A brief pulse travels through world space and terminates on the
    // occluder. Short bursts stay visible under a slow first frame.
    const d=this.beam.set(end.x-start.x,end.y-start.y,end.z-start.z)
    const l=d.length()
    if(l>.13){
     d.normalize()
     const e=this.eye.set(start.x,start.y,start.z).sub(this.d.camera.position).normalize()
     const across=this.across.crossVectors(d,e).normalize()
     const h=Math.min(l,.66+age*342),b=Math.max(0,h-3.821)
     this.mid.set(start.x,start.y,start.z).addScaledVector(d,(h+b)*.5)
     this.quad(this.mid,across,d,.011,(h-b)*.5,3,.843*(1-smooth(.025,.091,age)),seed)
    }
   }
   if(!solid||age>.302)continue
   const v=this.reduced?.04:.112
   this.quad(end,this.right,this.up,v,v,2,.696*(1-smooth(0,.146,age)),seed)
   if(this.reduced)continue
   for(let j=0;j<8;j++){
    const a=seed*5747+j*13,r=unitHash(a+217)*TAU
    const p=this.c
    p.x=end.x+sin(r)*age*1.44
    p.z=end.z+cos(r)*age*1.44
    p.y=end.y+age*(.471+unitHash(a)*2.12-age*8.34)
    this.quad(p,this.right,this.up,.006,.011,2,1-smooth(.069,.304,age),a)
   }
  }
  this.mesh.visible=this.n>0
  if(!this.n)return
  this.geo.setDrawRange(0,this.n*6)
  for(const a of [this.data,this.pos]){
   a.clearUpdateRanges();a.addUpdateRange(0,this.n*4*a.itemSize)
   a.needsUpdate=true
  }
 }
 dispose(){
  this.mesh.removeFromParent()
  this.mesh.material.dispose()
  this.geo.dispose()
 }
}
