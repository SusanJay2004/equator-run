import * as T from 'three'
import {P} from '../math'
import {color} from '../geometry'
import {Chunk} from './stream'
import type {Optics} from './optics'

export type Emitter={x:number,y:number,z:number,r:number,c:number,power:number}
// A short-range tail light must not evict a street lamp in the next
// tile. Losing even one corner bit can switch off the lamp on a face.
// Keep the five fixed sources, then pack moving lights into the spare
// slots. A cell with no passing traffic still exits after its first gap.
export const fixedSources=5,sources=fixedSources+3,side=28
const stride=sources*8
// Each slot includes the eight bits of its neighbourhood in the spare
// colour channel. A fragment evaluates each emitter once. Where a light
// drops out of an adjacent cluster its influence tapers to zero, and at
// a shared corner the weight is agreed upon by all four clusters.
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
 vec2 which=uv*28.;
 ivec2 k=ivec2(floor(which))*ivec2(${2*sources},1);
 vec2 st=fract(which)-.5;
 vec2 blend=smoothstep(vec2(.186),vec2(.5),abs(st));
 int x=st.x<.0?0:1,y=st.y<.0?0:1;
 vec3 L=vec3(.0);
 for(int i=0;i<${sources};i++){
  vec4 loc=texelFetch(lightTiles,k+ivec2(i*2,0),0);
  if(loc.w<=.01)break;
  vec3 q=loc.xyz-w;
  float d=length(q);
  if(d>=loc.w)continue;
  vec4 c=texelFetch(lightTiles,k+ivec2(i*2+1,0),0);
  int sides=int(c.a+.5);
  float faceX=float((sides>>x)&1),faceY=float((sides>>(2+y))&1);
  float corner=float((sides>>(4+x+y*2))&1)*faceX*faceY;
  float mask=mix(mix(1.,faceX,blend.x),mix(faceY,corner,blend.x),blend.y);
  q/=max(.001,d);
  float nl=sat(dot(n,q));
  float u=1.-smoothstep(.13,1.,d/loc.w);
  float falloff=mask*u/(1.+.021*d*d);
  vec3 h=normalize(q+V);
  float gloss=pow(sat(dot(n,h)),mix(144.,6.,rough));
  L+=c.rgb*(nl+.164+gloss*mix(3.72,.04,rough))*falloff;
 }
 return L*min(1.,strength)*(1.-smoothstep(.36,.5,lim))*gain;
}
`
// Neighbour bits 0..3 are west/east/north/south. Bits 4..7 are the
// corresponding diagonals, beginning in the north-west.
const offsets=[-1,1,-side,side,-side-1,-side+1,side-1,side+1]
export function linkSources(ids:Uint32Array,data:Float32Array,active?:Uint8Array,alreadyLinked=0){
 for(let cell=0;cell<side*side;cell++){
  if(active&&!active[cell])continue
  const end=(cell+1)*sources,x=cell%side
  for(let j=cell*sources;j<end&&ids[j];j++){
   const id=ids[j]
   if(id<=alreadyLinked)continue
   let bits=0
   for(let n=0;n<8;n++){
    if(x===0&&(n===0||n===4||n===6)||x===side-1&&(n===1||n===5||n===7))continue
    const row=cell+offsets[n]
    if(row<0||row>=side*side)continue
    for(let k=row*sources,limit=k+sources;k<limit&&ids[k];k++){
     if(ids[k]===id){bits|=1<<n;break}
    }
   }
   data[j*8+7]=bits
  }
 }
}
export class StreetLights{
 private texture:T.DataTexture
 private data=new Float32Array(side*side*stride)
 private priority=new Float32Array(side*side*sources)
 private ids=new Uint32Array(side*side*sources)
 private level=0
 // Ordinary traffic alters a few clusters per frame. Keep the sorted
 // stationary emitters and their adjacency masks for this camera tile.
 private stillData=new Float32Array(this.data.length)
 private stillPriority=new Float32Array(this.priority.length)
 private stillIds=new Uint32Array(this.ids.length)
 private affected=new Uint8Array(side*side)
 private stationary=0
 private emit=new Set<Emitter[]>()
 private order=new WeakMap<Chunk,Emitter[]>()
 private enabled=false
 private left=-999999
 private top=-999999
 private size=-1
 private dirty=true
 moving:Emitter[]=[]
 constructor(public d:Optics){
  const t=this.texture=new T.DataTexture(this.data,side*sources*2,side,T.RGBAFormat,T.FloatType)
  t.needsUpdate=true
  d.u.lightTiles.value=t

 }
 put(chunk:Chunk,x:number,y:number,z:number,r:number,c:number,power=1){
  let list=this.order.get(chunk)
  if(!list){
   list=[]
   chunk.cleanup(()=>{
    this.emit.delete(list!)
    if(!this.dirty&&list!.some(p=>this.visible(p)))this.dirty=true
   })
   this.order.set(chunk,list)
   this.emit.add(list)
  }
  const p={x,y,z,r,c,power}
  list.push(p)
  if(!this.dirty&&this.visible(p))this.dirty=true
 }
 private visible(l:Emitter){
  return Math.abs(l.x-this.left-112)<=112+l.r&&Math.abs(l.z-this.top-112)<=112+l.r&&Math.abs(l.y-this.level)<=l.r+12
 }
 private insert(l:Emitter,id:number,mobile=false){
  const x=l.x-this.left,z=l.z-this.top,r=l.r
  if(x< -r||z< -r||x>224+r||z>224+r)return
  const ax=Math.max(0,Math.floor((x-r)*.125)),az=Math.max(0,Math.floor((z-r)*.125))
  const ex=Math.min(27,Math.floor((x+r)*.125)),ez=Math.min(27,Math.floor((z+r)*.125))
  // Tall rooftop uplighters never steal a ground-level slot. The vertical
  // allowance keeps both upper and lower levels lit on a gentle slope.
  const dy=Math.max(0,Math.abs(l.y-this.level)-7)
  if(dy>r+5)return
  const c=color(l.c),dst=this.data,scores=this.priority
  for(let j=az;j<=ez;j++)for(let i=ax;i<=ex;i++){
   const u=i*8+4-x,v=j*8+4-z,dist=u*u+v*v
   const d2=dist+dy*dy
   if(d2>(r+5.654)**2)continue
   const a=l.power/(1+.039*d2)
   const cell=(side*j+i)*sources,end=cell+(mobile?sources:fixedSources)
   let h=cell
   if(mobile)while(h<end&&this.ids[h]&&this.ids[h]<=this.stationary)h++
   while(h<end&&a<=scores[h])h++
   if(h===end)continue
   if(mobile)this.affected[j*side+i]=1
   if(h<end-1){
    for(let k=end-1;k>h;k--){scores[k]=scores[k-1];this.ids[k]=this.ids[k-1]}
    dst.copyWithin((h+1)*8,h*8,(end-1)*8)
   }
   this.ids[h]=id
   scores[h]=a
   const k=h*8
   dst[k]=l.x;dst[k+1]=l.y;dst[k+2]=l.z;dst[k+3]=l.r
   dst[k+4]=c[0]*l.power;dst[k+5]=c[1]*l.power;dst[k+6]=c[2]*l.power
  }
 }
 private lastUpdate=-1
 update(p:P,force=false){
  const x=Math.floor(p.x*.125)*8-112,z=Math.floor(p.z*.125)*8-112
  const y=this.d.camera?.position.y??0
  if(Math.abs(y-this.level)>7){this.level=Math.round(y/8)*8;this.dirty=true}
  const changing=this.moving.length||this.size
  if(!force&&!this.dirty&&x===this.left&&z===this.top&&(!changing||this.d.time-this.lastUpdate<.032))return
  const rebuild=force||this.dirty||x!==this.left||z!==this.top
  this.lastUpdate=this.d.time;this.left=x;this.top=z;this.dirty=false
  this.d.u.lightOrigin.value.set(x,z)
  if(rebuild){
   this.data.fill(0);this.priority.fill(0);this.ids.fill(0)
   let id=0
   for(const list of this.emit)for(const l of list)if(this.visible(l))this.insert(l,++id)
   this.stationary=id
   linkSources(this.ids,this.data)
   this.stillData.set(this.data);this.stillPriority.set(this.priority);this.stillIds.set(this.ids)
  }else{
   this.data.set(this.stillData);this.priority.set(this.stillPriority);this.ids.set(this.stillIds)
  }
  if(this.moving.length){
   this.affected.fill(0)
   let id=this.stationary
   for(const l of this.moving)this.insert(l,++id,true)
   linkSources(this.ids,this.data,this.affected,this.stationary)
  }
  this.size=this.moving.length;this.texture.needsUpdate=true
 }
 dispose(){this.texture.dispose();this.emit.clear()}
}
