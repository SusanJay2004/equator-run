import * as T from 'three'
import {Atlas} from './atlas'
import {coast,Coastline,shoreId,seaSurface,strandSpan} from './coastline'
import {sunlightFunctions} from './helios'
import {Optics,L,value} from './optics'
import {lerp} from '../math'
const wallVertex=`
 attribute vec4 ledge;
 varying vec3 q;
 varying vec4 info;
 void main(){
  q=position;
  info=ledge;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position-cameraPosition),1.);
 }`
const wallFragment=sunlightFunctions+`
 varying vec3 q;
 varying vec4 info;
 uniform sampler2D sand,bank;
 void main(){
  vec3 v=cameraPosition-q;
  float d=length(v);v/=d;
  float sandMix=info.z;
  vec2 w=normalize(info.xy+.0001);
  vec2 m=vec2(info.w,q.y);
  float stripe=sin(q.y*2.8+.001*q.x+fb(q.xz*.093));
  vec3 n=normalize(vec3(w.x,.031+sandMix*2.735,w.y));
  vec3 block=texture2D(bank,m*vec2(.17,.31)).rgb*vec3(.81,.836,.87);
  float l=fb(q.xz*.073);
  float wetline=smoothstep(.48,1.385,-q.y+(.093+rain*.12)*stripe+.062*fb(m*9.));
  float wash=.55+.45*sin(clockTime*2.05+info.w*.07+2.94*fb(q.xz*.507));
  vec2 uv=q.xz*.204+vec2(.056,-.021)*l;
  vec3 coral=mix(texture2D(sand,uv).rgb,vec3(.921,.81,.644),.227)*vec3(1.316,1.331,1.231);
  vec3 albedo=mix(block,coral,sandMix);
  albedo*=mix(1.,.749-.09*(1.-sandMix),wetline);
  vec3 light=hemi(n)+max(.0,dot(n,keyDir))*sunlight*shadeAt(q,n);
  vec3 lit=albedo*albedo*(.61+.11*l)*(light+lamp(q,n,v,.48,.81)+headlights(q,n));
  lit=mix(lit,reflectSky(reflect(-v,n),.29),(.051+.193*power5(1.-abs(dot(n,v))))*wetline);
  float wave=smoothstep(.865,1.,wetline+.23*wash*wash);
  float froth=smoothstep(.44,.78,fb(uv*16.+clockTime*.231)+.17*fb(q.xz*24.));
  lit+=vec3(.484,.601,.649)*(.127+day*.847)*sandMix*wave*froth;
  gl_FragColor=vec4(fog(lit,-v,d,q.y),1.);
 }`
export class Banks{
 private readonly c:Coastline
 private active=new Map<number,T.Mesh>()
 private readonly mat:T.ShaderMaterial
 constructor(readonly d:Optics,readonly a:Atlas){
  this.c=coast(a)
  this.mat=new T.ShaderMaterial({uniforms:{...d.u,sand:value(d.maps.sand),bank:value(d.maps.concrete)},side:T.DoubleSide,vertexShader:wallVertex,fragmentShader:wallFragment})
 }
 private make(x:number,z:number,id:number){
  const edges=this.c.tile(x,z)
  if(!edges)return
  const positions:number[]=[],norms:number[]=[],index:number[]=[]
  for(const {a,b} of edges){
   const len=Math.hypot(a.x-b.x,a.z-b.z)
   const steps=1+Math.floor(len/(a.sand||b.sand?4.82:17))
   for(let k=0;k<=steps;k++){
    const t=k/steps
    const px=lerp(a.x,b.x,t),pz=lerp(a.z,b.z,t),u=lerp(a.u,b.u,t),v=lerp(a.v,b.v,t),s=lerp(a.sand,b.sand,t)
    const i=positions.length/3
    const y=this.a.height.y(px,pz)+.018
    const span=.062+strandSpan*s
    const point=(gap:number,height:number)=>{
     positions.push(px+u*gap,height,pz+v*gap)
     norms.push(u,v,s,t*len)
    }
    point(-.252,y-.268)
    point(0,y)
    point(span,seaSurface-.027)
    point(span*1.057,Math.min(seaSurface-3,y-3.25))
    if(k)for(let j=i;j<i+3;j++)index.push(j-4,j,j+1,j-4,j+1,j-3)
   }
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('ledge',new T.Float32BufferAttribute(norms,4))
  g.computeBoundingSphere()
  const m=new T.Mesh(g,this.mat)
  m.renderOrder=45;m.layers.set(L.ground);m.matrixAutoUpdate=false
  this.d.scene.add(m)
  this.active.set(id,m)
 }
 update(x:number,z:number){
  const keep=new Set<number>()
  const radius=[2,3,4,5][this.d.quality]||4
  for(let t=z-radius;t<=z+radius;t++)for(let s=x-radius;s<=x+radius;s++){
   const id=shoreId(s,t)
   keep.add(id)
   if(!this.active.has(id))this.make(s,t,id)
  }
  for(const [id,m] of this.active)if(!keep.has(id)){
   this.active.delete(id);m.removeFromParent();m.geometry.dispose()
  }
 }
 dispose(){
  for(const m of this.active.values()){m.removeFromParent();m.geometry.dispose()}
  this.active.clear();this.mat.dispose()
 }
}
