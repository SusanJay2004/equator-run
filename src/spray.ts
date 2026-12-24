import * as T from 'three'
import {abs,clamp,cos,dist2,lerp,max,min,RNG,sin,smooth} from './math'
import {FX} from './layers'
import type {WakeRace} from './wakeline'
import type {Waterbike} from './waterbike'
import type {Swell} from './swell'

const spritzVertex=`
attribute vec4 spray;
uniform float viewHeight;
varying vec4 drop;
void main(){
 vec4 eye=modelViewMatrix*vec4(position,1.);
 float radius=clamp(spray.x*viewHeight*.78/max(.4,-eye.z),1.12,81.);
 gl_PointSize=radius;
 gl_Position=projectionMatrix*eye;
 drop=vec4(spray.y*smoothstep(.91,4.25,-eye.z),spray.zw,max(2.,radius));
}`
const spritzFragment=`
varying vec4 drop;
uniform float uDay,uRain,uDusk;
uniform sampler2D uNoise;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float m=dot(p,p);
 if(m>1.)discard;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float mist=(1.-smoothstep(.0,.96,m))*(1.32-m);
 float fleck=pow(max(0.,1.-m),.51);
 float shine=1.-smoothstep(4.,22.,drop.w);
 float a=drop.x*mix(mist,fleck,shine);
 vec2 spot=gl_PointCoord+(drop.z*17.376)*vec2(.172,.091);
 float veil=texture2D(uNoise,spot*.552).r;
 float clumps=texture2D(uNoise,spot*.125).g;
 float gaps=smoothstep(.34,.629,veil*.582+clumps*.418);
 a*=mix(.074+.674*gaps,.727,shine)*(.38+grain*.95);
 vec3 tint=mix(vec3(.099,.374,.52),vec3(.857,.981,.994),uDay);
 tint*=1.+.16*drop.z+.255*shine;
 tint+=vec3(.396,.141,.079)*uDusk;
 tint+=vec3(.0,.62,.893)*drop.y*(1.-uDay*.286);
 gl_FragColor=vec4(tint*(1.-uRain*.196),a);
}`
type Parcel={x:number;y:number;z:number;vx:number;vy:number;vz:number;
 age:number;life:number;w:number;opacity:number;light:number;kind:number;glint:number}
function waterDrop():Parcel{
 return {x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:0,w:0,opacity:0,light:0,kind:0,glint:0}
}
// Jets atomise into droplets. At the surface they decelerate into a
// drifting froth whose height is sampled on the same moving waves.
export class Spray{
 private points:T.Points
 private source?:WakeRace
 private drops:Parcel[]
 private rng=new RNG(18374)
 private pos:T.BufferAttribute
 private data:T.BufferAttribute
 private cursor=0
 private last=-1
 private carry=[0,0,0,0]
 private splash=[0,0,0,0]
 private tick=0
 constructor(private d:{height:number;uniforms:Record<string,T.IUniform>},parent:T.Group){
  const cap=5248
  const g=new T.BufferGeometry()
  this.pos=new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
  this.data=new T.BufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage)
  this.drops=Array.from({length:cap},waterDrop)
  g.setAttribute('position',this.pos);g.setAttribute('spray',this.data)
  const u=d.uniforms
  const mat=new T.ShaderMaterial({uniforms:{viewHeight:{value:d.height},uDay:u.uDay,uRain:u.uRain,uDusk:u.uDusk,uNoise:u.uNoise},
   vertexShader:spritzVertex,fragmentShader:spritzFragment,transparent:true,depthWrite:false})
  this.points=new T.Points(g,mat)
  this.points.layers.set(FX);this.points.frustumCulled=false;this.points.renderOrder=5
  parent.add(this.points)
 }
 private emit(b:Waterbike,dt:number,dist:number){
  const speed=max(0,b.speed),id=b.rider,pressure=clamp(speed/33)
  if(dist>183**2||b.airborne||b.ramp||speed<1.641)return
  const r=this.rng
  const spray=b.landing>.63&&this.splash[id]<=0
  this.splash[id]=spray?.42:max(0,this.splash[id]-dt)
  const power=lerp(.25,1,pressure)
  this.carry[id]+=(id===0?1:dist<45**2?.633:.228)*(
   (spray?223:0)+dt*(power*(id===0?1279:883)+764*b.landing+159*abs(b.turn)))
  const n=Math.floor(this.carry[id])
  this.carry[id]-=n
  const sy=sin(b.yaw),cy=cos(b.yaw)
  for(let i=0;i<n;i++){
   const q=this.drops[this.cursor++%this.drops.length],s=r.next()<.5?-1:1
   const mist=r.next(),k=mist<.218?0:mist<.774?1:2
   const tail=k===0,plume=k===2
   const f=tail?0:(.49+.16*r.next())*s
   const along=tail?-1.429:spray?r.range(-1.37,.93):r.range(-.956,.189)
   const t=dt*r.next()
   q.x=b.x+sy*along+cy*f-t*b.vx
   q.y=b.y+(spray?.136:tail?.041:.093)+r.next()*.122
   q.z=b.z-cy*along+sy*f-t*b.vz
   const outside=max(.16,1-s*b.turn*.339)
   const sprayY=(plume?.813:.617)*outside+1.217*b.landing+.293*b.wash
   const width=(tail?r.range(-.73,.73):s*r.range(1.921,6.71))*power*outside
   const rear=(tail?r.range(7,18.2):r.range(-2.6,7.4))*power
   q.vx=cy*width-sy*rear+b.vx*(spray?.233:.137)
   q.vz=sy*width+cy*rear+b.vz*(spray?.233:.137)
   q.vy=(tail?r.range(.421,2.588):r.range(.817,5.173)*sprayY)*power
   q.age=0;q.life=r.range(.348,1.366)
   q.w=tail?r.range(.089,.263):plume?r.range(.011,.084):r.range(.091,.193)
   q.opacity=tail?.474:plume?.718:.419
   q.light=tail&&b.jet?r.range(.39,1.343):r.range(0,.153)
   q.kind=k;q.glint=r.next()
  }
 }
 private advance(q:Parcel,sea:Swell,dt:number,i:number){
  q.age+=dt
  q.x+=dt*q.vx;q.z+=dt*q.vz
  if(q.kind===3){
   if((i+this.tick)%3===0)q.y=sea.level(q.x,q.z)+.082
   q.w=min(1.18,q.w+dt*.331)
   return
  }
  q.y+=dt*q.vy
  q.vy-=dt*13.92
  q.w+=dt*(q.kind===2?.039:.647)
  if(q.vy<0&&q.age>.23){
   const level=sea.level(q.x,q.z)
   if(q.y<level+.038){
    if(q.kind===2){q.life=0;return}
    q.y=level+.059;q.vx*=.123;q.vz*=.123
    q.life+=.667;q.kind=3;q.w+=.149;q.opacity*=.362
   }
  }
 }
 update(a:WakeRace){
  if(a!==this.source||a.age<this.last){
   for(const q of this.drops)q.life=0
   this.last=a.age;this.source=a;this.splash.fill(0)
  }
  const dt=clamp(a.age-this.last,0,.099)
  this.last=a.age
  const m=this.points.material as T.ShaderMaterial
  m.uniforms.viewHeight.value=this.d.height
  if(dt)this.tick++
  if(dt)for(const r of a.racers)this.emit(r.bike,dt,dist2(r.bike,a.bike))
  let i=0
  for(const q of this.drops){
   if(q.age>=q.life)continue
   if(dt)this.advance(q,a.sea,dt,i)
   if(q.life<=q.age)continue
   const alpha=q.opacity*(1-smooth(.173,1,q.age/q.life))
   this.pos.setXYZ(i,q.x,q.y,q.z)
   this.data.setXYZW(i,q.w,alpha,q.light,q.glint)
   i++
  }
  this.pos.needsUpdate=this.data.needsUpdate=true
  this.points.geometry.setDrawRange(0,i)
 }
}
