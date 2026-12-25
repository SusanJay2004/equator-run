import * as T from 'three'
import {P} from '../math'
import {color} from '../geometry'
import {Chunk} from './stream'
import type {Optics} from './optics'
export type Emitter={x:number,y:number,z:number,r:number,c:number,power:number}
export const lampLight=`
uniform highp sampler2D lightTiles;
uniform vec2 lightOrigin;
uniform float litRoom;
vec3 lamp(vec3 w,vec3 n,vec3 V,float rough,float gain){
 float strength=max(litRoom,1.-day*.949+rain*.23);
 if(planar>.5||strength<.031||gain<.005)return vec3(.0);
 vec2 uv=(w.xz-lightOrigin)/224.;
 float lim=max(abs(uv.x-.5),abs(uv.y-.5));
 if(lim>=.5)return vec3(.0);
 ivec2 k=ivec2(floor(uv*28.))*ivec2(6,1);
 vec3 L=vec3(.0);
 for(int i=0;i<3;i++){
  vec4 loc=texelFetch(lightTiles,k+ivec2(i*2,0),0);
  if(loc.w<=.01)break;
  vec3 q=loc.xyz-w;
  float d=length(q);
  if(d>=loc.w)continue;
  vec3 c=texelFetch(lightTiles,k+ivec2(i*2+1,0),0).rgb;
  q/=max(.001,d);
  float nl=sat(dot(n,q));
  float u=1.-smoothstep(.13,1.,d/loc.w);
  float falloff=u/(1.+.021*d*d);
  vec3 h=normalize(q+V);
  float gloss=pow(sat(dot(n,h)),mix(144.,6.,rough));
  L+=c*(nl+.164+gloss*mix(3.72,.04,rough))*falloff;
 }
 return L*min(1.,strength)*(1.-smoothstep(.36,.5,lim))*gain;
}
`
// Each eight-metre cell holds the three lights with the highest estimated
// irradiance. The fragment shader then evaluates the true angle, distance,
// surface gloss and specular response for that shortlist.
export class StreetLights{
 private texture:T.DataTexture
 private data=new Float32Array(28*28*24)
 private priority=new Float32Array(28*28*3)
 private emit=new Set<Emitter[]>()
 private order=new WeakMap<Chunk,Emitter[]>()
 private enabled=false
 private left=-999999
 private top=-999999
 private size=-1
 private dirty=false
 moving:Emitter[]=[]
 constructor(public d:Optics){
  const t=this.texture=new T.DataTexture(this.data,28*6,28,T.RGBAFormat,T.FloatType)
  t.needsUpdate=true
  d.u.lightTiles.value=t

 }
 put(chunk:Chunk,x:number,y:number,z:number,r:number,c:number,power=1){
  let list=this.order.get(chunk)
  if(!list){
   list=[]
   chunk.cleanup(()=>{this.emit.delete(list!);this.dirty=true})
   this.order.set(chunk,list)
   this.emit.add(list)
  }
  list.push({x,y,z,r,c,power})
  this.dirty=true
 }
 private insert(l:Emitter){
  const x=l.x-this.left,z=l.z-this.top,r=l.r
  if(x< -r||z< -r||x>224+r||z>224+r)return
  const ax=Math.max(0,Math.floor((x-r)*.125)),az=Math.max(0,Math.floor((z-r)*.125))
  const ex=Math.min(27,Math.floor((x+r)*.125)),ez=Math.min(27,Math.floor((z+r)*.125))
  const c=color(l.c),dst=this.data,scores=this.priority
  for(let j=az;j<=ez;j++)for(let i=ax;i<=ex;i++){
   const u=i*8+4-x,v=j*8+4-z,dist=u*u+v*v
   if(dist>(r+3.2)**2)continue
   const a=l.power/(1+.034*dist),cell=(28*j+i)*3
   let h=cell
   if(a<=scores[h]){h++;if(a<=scores[h])h++}
   if(scores[h]>=a)continue
   for(let k=cell+2;k>h;k--){
    scores[k]=scores[k-1]
    dst.copyWithin(k*8,k*8-8,k*8)
   }
   scores[h]=a
   const k=h*8
   dst[k]=l.x;dst[k+1]=l.y;dst[k+2]=l.z;dst[k+3]=l.r
   dst[k+4]=c[0]*l.power;dst[k+5]=c[1]*l.power;dst[k+6]=c[2]*l.power
  }
 }
 private lastUpdate=-1
 update(p:P,force=false){
  const x=Math.floor(p.x*.125)*8-112,z=Math.floor(p.z*.125)*8-112
  const changing=this.moving.length||this.size
  if(!force&&!this.dirty&&x===this.left&&z===this.top&&(!changing||this.d.time-this.lastUpdate<.032))return
  this.lastUpdate=this.d.time;this.left=x;this.top=z;this.dirty=false
  this.d.u.lightOrigin.value.set(x,z)
  this.data.fill(0);this.priority.fill(0)
  for(const list of this.emit)for(const l of list)this.insert(l)
  for(const l of this.moving)this.insert(l)
  this.size=this.moving.length;this.texture.needsUpdate=true
 }
 dispose(){this.texture.dispose();this.emit.clear()}
}
