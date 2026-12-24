import {abs,clamp,cos,max,min,P,sin,smooth} from './math'
import {first,last,north,south} from './star'

export const tideLine=-1.73
// Each swell has a wave vector (m⁻¹), phase velocity and amplitude.
// The renderer takes its coefficients from this table too.
export const swells=[
 [.1573,.2481,1.695,.346],
 [-.2149,.0987,1.519,.211],
 [.5184,.2771,2.396,.107],
 [.293,-.9441,3.117,.061],
 [-1.384,.481,3.79,.023]
] as const
export const surfPower=(rain:number)=>.927+.726*clamp(rain)
export const coastGain=(x:number,z:number)=>smooth(887,951,z)*smooth(8,89,max(north(x)-z,z-south(x),first-x,x-last))
export type Wash={x:number;z:number;u:number;v:number;power:number}
export const emptyWash=():Wash=>({x:0,z:0,u:0,v:-1,power:0})
export function setWash(q:Wash,source:P,yaw:number,speed:number,wet=true){
 q.x=source.x;q.z=source.z;q.u=sin(yaw);q.v=-cos(yaw)
 q.power=wet?smooth(5.3,24.3,speed):0
 return q
}
// The outer ridge broadens as it trails the stern. Its trough is offset
// inwards to give a rider crossing two diverging wakes two distinct hits.
export function ridge(x:number,z:number,b:Wash){
 if(!b.power)return 0
 const dx=x-b.x,dz=z-b.z
 const aft=-dx*b.u-dz*b.v
 if(aft<=1.12||aft>=69)return 0
 const r=(abs(dx*b.v-dz*b.u)-.622-.279*aft)/(.831+.022*aft)
 if(abs(r) >4.5)return 0
 const envelope=b.power*smooth(1.12,7.3,aft)*smooth(69,13.4,aft)
 return envelope*(.762/(1+r*r*1.194)-.32/(1+(r+1.566)**2*1.21))
}

export type WaveSample={y:number;dx:number;dz:number;velocity:number;foam:number}
export const waveProbe=():WaveSample=>({y:tideLine,dx:0,dz:0,velocity:0,foam:0})
export class Swell {
 constructor(readonly levelY=tideLine,readonly gain=coastGain){}
 t=0
 strength=1
 washes=Array.from({length:4},emptyWash)
 advance(t:number,rain:number){
  this.t=t;this.strength=surfPower(rain)
 }
 wash(x:number,z:number){
  let v=0
  for(const w of this.washes)v+=ridge(x,z,w)
  return min(1.217,v)
 }
 // Short steering lookahead and scenery use the cheaper height only.
 level(x:number,z:number){
  const gain=this.gain(x,z)
  if(gain===0)return this.levelY
  let h=0
  for(const k of swells)h+=sin(x*k[0]+z*k[1]-this.t*k[2])*k[3]
  return this.levelY+gain*(h*this.strength+this.wash(x,z))
 }
 sample(x:number,z:number,out:WaveSample){
  const gain=this.gain(x,z)
  let h=0,dx=0,dz=0,t=0
  for(const k of swells){
   const phase=x*k[0]+z*k[1]-this.t*k[2],amp=k[3]*this.strength
   const q=amp*cos(phase)
   h+=sin(phase)*amp;dx+=k[0]*q;dz+=k[1]*q;t-=k[2]*q
  }
  let wash=0
  for(const w of this.washes){
   const u=ridge(x,z,w)
   if(!u)continue
   wash+=u
   dx+=(ridge(x+.27,z,w)-ridge(x-.27,z,w))/.54
   dz+=(ridge(x,z+.27,w)-ridge(x,z-.27,w))/.54
  }
  out.y=this.levelY+gain*(h+min(1.217,wash))
  out.dx=clamp(dx*gain,-1,1);out.dz=clamp(dz*gain,-1,1)
  out.velocity=t*gain;out.foam=clamp(wash*gain,0,1.217)
  return out
 }
}

export const swellRange=214
// A moving concentric mesh only tessellates the waves near the rider.
// Heights fade to the static plane over the last 45 metres.
export const swellVertex=`
uniform vec4 uSwell;
uniform vec4 uWake[4];
uniform vec4 uWakePower;
float skiRidge(vec2 p,vec4 wake,float power){
 vec2 d=p-wake.xy;
 float aft=-dot(d,wake.zw);
 if(power<=.0||aft<=1.12||aft>=69.)return 0.;
 float r=(abs(d.x*wake.w-d.y*wake.z)-.622-.279*aft)/(.831+.022*aft);
 if(abs(r)>4.5)return 0.;
 float envelope=power*smoothstep(1.12,7.3,aft)*(1.-smoothstep(13.4,69.,aft));
 float rr=r+1.566;
 return envelope*(.762/(1.+r*r*1.194)-.32/(1.+rr*rr*1.21));
}
vec3 swellsAt(vec2 p,float power,vec4 k){
 float phase=dot(p,k.xy)-uSwell.z*k.z;
 return vec3(sin(phase),k.xy*cos(phase))*k.w*power;
}
void seaState(vec2 p,vec2 coord,inout float h,inout vec3 n,inout vec3 data){
 float w=uSwell.w;
 vec3 wave=${swells.map(k=>'swellsAt(p,w,vec4('+k.join(',')+'))').join('+')};
 float foam=0.;
 vec2 derivative=vec2(0.);
 for(int i=0;i<4;i++){
  vec4 b=uWake[i];
  float k=uWakePower[i];
  float v=skiRidge(p,b,k);
  if(abs(v)<.0001)continue;
  foam+=v;
  vec2 dx=vec2(.27,0.),dz=dx.yx;
  derivative+=vec2(skiRidge(p+dx,b,k)-skiRidge(p-dx,b,k),skiRidge(p+dz,b,k)-skiRidge(p-dz,b,k))/.54;
 }
 float gain=coord.x;
 h+=gain*(wave.x+min(1.217,foam));
 vec2 slope=(wave.yz+derivative)*gain;
 n=normalize(vec3(-slope.x,1.,-slope.y));
 data=vec3(gain*max(0.,foam),max(.0,wave.x)*gain,length(slope));
}
`
