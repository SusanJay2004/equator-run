import * as T from 'three'
import {FX,type Display} from './render'
import type {Driver} from './vehicles'
import {dist2,heading,max,offset} from './math'
import {eastSurface} from './katong'
import {Tracks,onEastBeach,type Mark} from './tracks'
import {sandElevation} from './littoral'

const cap=968
const ink=`
varying vec2 v;
varying vec4 stain;
uniform float day;
void main(){
 float age=stain.y;
 if(age>=1.||age<0.)discard;
 float alpha=stain.z*(1.-smoothstep(.36,1.,age));
 vec2 p=v*2.-1.;float side=stain.x;
 float noise=fract(sin(dot(floor(p*43.),vec2(41.366,17.991)))*555.34);
 if(side>2.5){
  float r=length(p)+.028*sin(14.*p.x+age*5.)*cos(21.*p.y)+.042*sin(8.*p.x-5.*p.y+age);
  float line=abs(r-.078-.771*age);
  float ring=1.-smoothstep(.001,.051+age*.029,line);
  float ripple=1.-smoothstep(.004,.034,abs(line-.124));
  alpha*=smoothstep(.0,.127,age)*(1.-smoothstep(.39,1.,age));
  alpha*=ring*.392+ripple*.118+noise*.451*(1.-smoothstep(.17,.651,r+age*.836));
  gl_FragColor=vec4(vec3(.747,.996,.971)*(.51+.463*day),alpha);
  return;
 }
 float shadow,rim;
 if(side>1.5){
  float x=abs(p.x),band=abs(fract((p.y+x*.48)*1.5)-.5);
  float tread=smoothstep(.039,.144,band)*(1.-.691*(1.-smoothstep(.024,.085,abs(x-.29))));
  shadow=(.263+.519*tread)*(1.-smoothstep(.69,.85,x));
  rim=1.-smoothstep(.011,.097,abs(x-.84));
 }else{
  vec2 q=p;q.x*=sign(side);
  float toe=length((q-vec2(-.021,.394))/vec2(.728,.494));
  float heel=length((q-vec2(.044,-.543))/vec2(.567,.339));
  float arch=length((q-vec2(.295,-.099))/vec2(.317,.543));
  float d=min(min(toe,heel),arch);
  float stepLine=abs(fract(q.y*5.1+.469*q.x)-.5);
  shadow=(1.-smoothstep(.823,1.,d))*(.534+.327*smoothstep(.034,.156,stepLine));
  rim=1.-smoothstep(.026,.182,abs(d-1.02));
 }
 vec3 dye=mix(vec3(.141,.067,.027),vec3(1.,.943,.731),clamp(rim*1.41,0.,1.));
 alpha*=max(rim*.309,shadow)*(.479+.222*noise);
 gl_FragColor=vec4(dye*(.315+day*.668),alpha);
}
`
const trace=`
varying vec2 v;
varying vec4 stain;
attribute vec4 data;
uniform float time;
void main(){
 v=uv;
 stain=vec4(data.x,(time-data.y)*data.z,data.w,0.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export class Imprints{
 trail=new Tracks()
 private mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private pos=new T.BufferAttribute(new Float32Array(cap*12),3).setUsage(T.DynamicDrawUsage)
 private meta=new T.BufferAttribute(new Float32Array(cap*16),4).setUsage(T.DynamicDrawUsage)
 private index=0
 private count=0
 private expire=0
 private clock=0
 private dirty=false
 constructor(public d:Display){
  const g=new T.BufferGeometry(),idx:number[]=[],uv:number[]=[]
  for(let i=0;i<cap;i++){
   const j=i*4
   uv.push(0,0,1,0,0,1,1,1)
   idx.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  g.setIndex(idx);g.setAttribute('position',this.pos);g.setAttribute('data',this.meta)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:trace,fragmentShader:ink,
   uniforms:{time:{value:0},day:d.uniforms.uDay},polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  mat.forceSinglePass=true
  const m=this.mesh=new T.Mesh(g,mat)
  m.visible=false;m.frustumCulled=false;m.renderOrder=5;m.layers.set(FX)
  d.scene.add(m)
 }
 private add=(m:Mark)=>{
  const i=this.index*4,yaw=heading(m.a,m.b)
  if(dist2(m.a,m.b)<.0001)return
  this.index=(this.index+1)%cap;this.dirty=true
  this.count=max(this.count,this.index||cap);this.expire=max(this.expire,m.t+m.life)
  for(let k=0;k<4;k++){
   const p=offset(k<2?m.a:m.b,yaw,0,k%2?m.span*.5:-m.span*.5)
   const y=m.kind===3?m.y:(onEastBeach(p)?eastSurface(p):sandElevation(p.x,p.z))+.015
   this.pos.setXYZ(i+k,p.x,y,p.z)
   this.meta.setXYZW(i+k,m.kind,m.t,1/m.life,m.alpha)
  }
 }
 clear(){
  this.trail.reset();this.count=this.index=this.expire=0;this.mesh.visible=false
 }
 update(p:Driver,time:number,move:boolean){
  if(time<this.clock)this.clear()
  this.clock=time
  if(move)this.trail.advance(p,time,this.add)
  this.mesh.visible=this.count>0&&time<this.expire&&(p.z>1481||onEastBeach(p)||p.deck==='roof')
  if(!this.mesh.visible)return
  this.mesh.material.uniforms.time.value=time
  if(this.dirty){
   this.pos.needsUpdate=this.meta.needsUpdate=true
   this.mesh.geometry.setDrawRange(0,this.count*6)
   this.dirty=false
  }
 }
}
