import * as T from 'three'
import {cuts} from '../wardrobe'
import {streetFunctions} from './helios'
import {L,Optics,value} from './optics'
import {Parade,room,stride,Walker,wardrobe} from './parade'
import {phoneMesh,residentFace,parasol,streetDress} from './resident'
import type {GroundContacts} from './contacts'
import type {Faces} from './facialMesh'

const extra=`
varying vec3 origin;
varying vec4 details;
varying float curtain;
`
const vertex=extra+`
attribute float joint,row,surface;
attribute vec3 tint;
uniform sampler2D rig;
uniform vec4 focusAt;
uniform float clockTime;
varying vec3 worldPoint,worldNormal,pigment;
varying vec2 coord;
varying float finishCode;
vec4 pose(int col){return texelFetch(rig,ivec2(col,int(row)),0);}
void main(){
 int j=int(joint),idx=j*3,k=int(surface+.5);
 vec4 x=pose(idx),y=pose(idx+1),z=pose(idx+2);
 vec4 motion=pose(49);
 vec4 shape=pose(50);
 vec3 p=position;
 origin=p;
 curtain=1.;
 if(focusAt.w>0.){
  vec3 axis=focusAt.xyz-cameraPosition;
  vec3 center=vec3(pose(0).w,pose(1).w+.171,pose(2).w)-cameraPosition;
  float along=dot(center,axis)/max(.011,dot(axis,axis));
  if(along>-.161&&along<.96){
   vec3 side=center-along*axis;
   side.y*=.32;
   float gap=length(side);
   float edge=.38+.122*clamp(along,0.,1.);
   curtain=smoothstep(edge,edge+.232,gap);
  }
 }
 if(j==1){
  if(k==21||k==22||k==11||k==5||k==13){
   vec2 center=vec2(abs(p.x)-.031,p.y-.113);
   float amount=(.167+.833*motion.z)*(1.-smoothstep(.0068,.0148,abs(center.y)))*(1.-smoothstep(.015,.020,abs(center.x)))*(1.-smoothstep(-.073,-.058,p.z));
   if(k==22)amount=.167+.833*motion.z;
   p.y=mix(p.y,.112+center.x*(center.x*5.+.062),amount);
   p.z-=amount*.001;
  }else if(k==2){
   float tip=smoothstep(.105,.169,p.z)+.46*(1.-smoothstep(.012,.116,p.y));
   p.x+=tip*(.006+.009*motion.w)*sin(7.*clockTime+motion.y+13.*p.y);
   p.z+=.023*motion.w*tip;
  }
 }else if(j==0){
  if(p.y<.105&&k!=1&&k!=3){
   float hem=1.-smoothstep(-.052,.065,p.y);
   p.x*=1.+hem*.091;
   p.z*=1.+hem*(.129+.163*motion.w);
   if(p.z<0.)p.z-=hem*.021*motion.w;
  }
  p.x*=shape.x;
  p.z*=mix(1.,shape.x,.84);
 }else if(j==2||j==3||j==6||j==7)p.x*=mix(1.,shape.x,.49);
 vec4 q=vec4(p,1.);
 worldPoint=vec3(dot(x,q),dot(y,q),dot(z,q));
 worldNormal=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
 pigment=tint;
 if(tint.r==0.&&abs(tint.g-.003921569)<.0001&&tint.b<.038)pigment=pose(39+int(tint.b*255.+.5)).rgb;
 finishCode=surface;
 coord=uv;
 details=vec4(worldPoint.y-motion.x,motion.z,shape.z,shape.w);
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(worldPoint-cameraPosition),1.);
}`
const fragment=extra+streetFunctions+`
void main(){
 clipMirror();
 if(curtain<1.&&curtain<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 vec3 p=worldPoint,v=cameraPosition-p;
 float h=max(.0001,length(v));v/=h;
 vec3 n=normalize(worldNormal);
 vec3 c=linearInk(pigment),glow=vec3(.0);
 float nv=sat(dot(n,v));
 float rough=.63,s=.018,ao=.604+.396*smoothstep(.015,.353,details.x);
 int k=int(finishCode+.5);
 float trans=0.;
 if(k==1||k==21||k==10){
  rough=.46;s=.028;trans=1.;
  if(k==21){
   vec3 q=origin*1000.;
   float a=abs(q.x),man=details.w;
   float mask=1.-smoothstep(-75.,-48.,q.z);
   float lip=details.z+.002*sqr(a);
   float u=(q.y-lip)/(q.y<lip?9.2:5.6);
   float pink=(1.-smoothstep(.6,1.19,sqr(a/(22.6+man))+u*u))*mask;
   c=mix(c,c*mix(vec3(.988,.258,.357),vec3(.83,.49,.485),man),pink);
   ao*=1.-.912*exp(-sqr((q.y-lip)*.622))*pink;
   float socket=exp(-sqr((a-31.)*.057)-sqr((q.y-113.)*.089))*mask;
   ao*=1.-.382*socket;
   c.gb*=1.-.201*socket;
   c*=.949+.11*hash21(floor(q.xy*3.+q.z))*(1.-smoothstep(.277,3.7,length(fwidth(q))));
   ao*=1.-.47*exp(-sqr((a-7.)*.25)-sqr((q.y-72.)*.34))*mask;
   c.gb*=1.-.193*exp(-sqr((a-44.)*.046)-sqr((q.y-84.)*.063))*mask;
   c*=1.-.26*mask*man*(1.-pink)*(1.-smoothstep(18.,56.,q.y));
   ao*=1.-.24*smoothstep(53.,79.,a)*smoothstep(105.,167.,q.y);
  }
  glow+=c*vec3(.108,.061,.05);
 }else if(k==22){
  if(details.y>.956)discard;
  vec2 xy=(origin.xy*1000.-vec2((30.85+.79*details.w)*sign(origin.x),113.))/6.38;
  float r=length(xy);
  c*=.124+.968*smoothstep(.31,.62,r);
  c=mix(c,vec3(.445,.418,.36),smoothstep(.85,1.,r));
  glow+=vec3(1.,.87,.73)*.817*exp(-sqr(length(xy-vec2(.273,.396))*5.43));
  s=.053;rough=.19;
  ao*=.662-.271*xy.y;
 }else if(k==2||k==11||k==12){
  c*=.614+.711*fb(vec2(coord.x*21.3+coord.y*1.8,coord.y*4.1));
  rough=.433;s=.023;
  if(k==12)c*=1.29;
  glow+=vec3(.017,.025,.032)*smoothstep(.5,.97,n.y);
 }else if(k==4||k==9){
  rough=.243;s=.135;
  glow+=skyApprox(reflect(-v,n))*(.057+.632*power5(1.-nv));
 }else if(k==6)glow+=c*(1.172+1.04*(1.-day));
 else if(k==7)ao*=.36;
 else if(k==0){
  float t=1.-smoothstep(.0028,.0091,length(fwidth(origin)));
  c*=1.+.041*t*sin((origin.y+.63*origin.x)*1101.);
  rough=.62-wet*.129;
 }
 float shade=shadeAt(p,n);
 vec3 soft=mix(sunDiffuse(n,shade),sunlight*shade*sat((dot(n,keyDir)+.47)*.681),trans*.49);
 vec3 lit=c*(hemi(n)+soft+headlights(p,n)+lamp(p,n,v,rough,1.));
 lit+=sunlight*shade*spec(n,v,rough,vec3(s));
 lit=lit*ao+glow+vec3(.024,.034,.051)*pow(1.-nv,3.);
 gl_FragColor=vec4(fog(lit,-v,h,p.y),1.);
}`

type Group={mesh:T.Mesh<T.InstancedBufferGeometry>,row:T.InstancedBufferAttribute}
type Model={dist:number,p:Walker}
export class Crowd{
 private groups=new Map<number,Group>()
 private animation=new Parade()
 private texture:T.DataTexture
 private ink:T.ShaderMaterial
 private direction=new T.Vector3()
 private buffer:Model[]=[]
 private sorted:Model[]=[]
 count=0
 constructor(private d:Optics,private faces:Faces){
  const atlas=this.texture=new T.DataTexture(this.animation.data,stride,room,T.RGBAFormat,T.FloatType)
  atlas.needsUpdate=true
  const uniforms={...d.u,rig:value(atlas)}
  this.ink=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  d.crowdDepth=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:T.DoubleSide})
 }
 private load(key:number){
  const g=key===52?parasol():key===53?phoneMesh():key>=48?residentFace(key-48,this.faces):streetDress(key%16,Math.floor(key/16))
  g.instanceCount=0
  const row=new T.InstancedBufferAttribute(new Float32Array(room),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('row',row)
  const mesh=new T.Mesh(g,this.ink)
  mesh.frustumCulled=false;mesh.layers.set(L.crowd);mesh.visible=false
  this.d.scene.add(mesh)
  const group={mesh,row}
  this.groups.set(key,group)
  return group
 }
 async prime(){
  // Prepare the near outfits while the driver shaders link. Changing
  // detail at a crossing should only move an index to a different row.
  const light=(navigator as Navigator&{deviceMemory?:number}).deviceMemory
  const max=(light||8)<=4?32:54
  for(let k=0;k<max;k++){
   if(this.groups.has(k))continue
   this.load(k)
   await new Promise<void>(resolve=>setTimeout(resolve,0))
  }
 }
 private mark(key:number,i:number){
  const {mesh,row}=this.groups.get(key)??this.load(key)
  row.setX(mesh.geometry.instanceCount++,i)
 }
 // Each person contributes one row of transforms. Body, face, carried
 // object, reflection and shadow sample exactly the same pose.
 show(list:readonly Walker[],spots:GroundContacts,t:number){
  const camera=this.d.camera,pos=camera.position,q=this.d.quality
  const eye=camera.getWorldDirection(this.direction)
  const sorted=this.sorted
  sorted.length=0
  const reach=[67,98,145,190][q]
  for(const p of list){
   const x=p.x-pos.x,z=p.z-pos.z,y=p.y+.94-pos.y
   const dist=Math.sqrt(x*x+y*y+z*z)
   if(dist>reach||dist>27&&x*eye.x+y*eye.y+z*eye.z<-.028*dist)continue
   if(dist>18&&!this.d.rearView&&!this.d.visibility.seen(p.x,p.y+1,p.z,1.97))continue
   let m=this.buffer[sorted.length]
   if(!m)this.buffer.push(m={p,dist})
   m.p=p;m.dist=dist
   sorted.push(m)
  }
  sorted.sort((a,b)=>a.dist-b.dist)
  for(const {mesh} of this.groups.values())mesh.geometry.instanceCount=0
  const count=this.count=Math.min(sorted.length,[43,81,167,room][q])
  const sharp=[3.8,7.2,14.7,19.81][q],medium=[16,26,42,58][q]
  for(let i=0;i<count;i++){
   const {dist,p}=sorted[i],model=wardrobe(p)
   const face=(cuts[model][2]?0:1)+(p.seed%5>=3?2:0)
   const lod=dist<sharp&&i<[2,5,14,26][q]?2:dist<medium&&i<[7,18,45,72][q]?1:0
   this.animation.pose(p,i,model,lod,t,spots,face)
   this.mark(lod*16+model,i)
   if(lod===2)this.mark(48+face,i)
   if(p.umbrella)this.mark(52,i)
   else if(p.phone&&lod!==0)this.mark(53,i)
  }
  for(const {mesh,row} of this.groups.values()){
   mesh.visible=mesh.geometry.instanceCount>0
   if(mesh.visible)row.needsUpdate=true
  }
  if(count>0)this.texture.needsUpdate=true
 }
 dispose(){
  for(const {mesh} of this.groups.values()){
   mesh.removeFromParent();mesh.geometry.dispose()
  }
  this.groups.clear()
  this.texture.dispose();this.ink.dispose();this.d.crowdDepth?.dispose()
  this.d.crowdDepth=undefined
 }
}
