import {Matrix3} from 'three'
import {clamp,lerp,smooth} from '../math'
import type {Atmosphere} from './climate'

const n=96,scale=.000057
// Match the texture's half-voxel offset, trilinear filtering and wrap
// mode in WebGL. This is shared by three rows of ground irradiance probes.
export function volume(data:Uint8Array,x:number,y:number,z:number){
 const u=x*n-.5,v=y*n-.5,w=z*n-.5
 const a=Math.floor(u),b=Math.floor(v),c=Math.floor(w)
 const i=a-n*Math.floor(a/n),j=b-n*Math.floor(b/n),k=c-n*Math.floor(c/n)
 const jj=j===n-1?0:(j+1)*n,kk=k===n-1?0:(k+1)*n*n
 const x1=i===n-1?0:i+1
 const f=u-a,g=v-b,h=w-c
 const p=j*n+k*n*n,q=jj+k*n*n,r=j*n+kk,s=jj+kk
 return lerp(lerp(lerp(data[p+i],data[p+x1],f),lerp(data[q+i],data[q+x1],f),g),
   lerp(lerp(data[r+i],data[r+x1],f),lerp(data[s+i],data[s+x1],f),g),h)/255
}
const ratio=Math.pow(36,1/23)
export class Sunbreaks{
 rows=new Matrix3()
 constructor(private data:Uint8Array){}
 private ray(x:number,z:number,s:Atmosphere,time:number,cover:number,day:number){
  const sun=s.sun
  const base=536+132*day-117*s.rain,thick=1281+918*day+954*cover
  const wind=time*(1+1.167*s.rain)
  const edge=.811-.384*cover
  let light=1
  let depth=622
  for(let i=0;i<23;i++){
   const t=depth
   depth*=ratio
   const u=t*sun.y
   if(u<base)continue
   const h=(u-base)/thick
   if(h>1)break
   const a=(x+t*sun.x-wind*4.015)*scale,b=u*scale*1.077,c=(z+t*sun.z+wind*1.439)*scale
   const billow=volume(this.data,a*3.739+.271-.00083*time,b*3.739+.123+.000096*time,c*3.739-.538+.00039*time)
   const f=volume(this.data,a,b,c)*.767+billow*.233
   const border=.025*smooth(.22,.65,h)+.249*smooth(.389,1,h)+.217*(1-smooth(-.016,.118,h))
   const window=smooth(.002,.166,h)*(1-smooth(.671,1,h))
   const fog=clamp((f-edge-border)*5.36)*window
   light*=Math.exp(-Math.max(0,fog-.001)*(depth-t)*(.00287+.00154*s.rain))
   if(light<.005)break
  }
  return light
 }
 update(s:Atmosphere,x:number,z:number,day:number,t:number,quality:number){
  const a=this.rows.elements
  const cover=clamp((.095+s.cloud*.874)*(.58+.42*day)+s.rain*.267)
  const strength=(.189+.809*smooth(.148,.521,cover))*smooth(.06,.192,s.sun.y)*(.526-.254*s.rain)
  if(quality<1||strength<.001){a.fill(1);return}
  if(quality===1){a.fill(1-strength*(1-this.ray(x,z,s,t,cover,day)));return}
  for(let i=0;i<9;i++){
   const u=x+(i%3-1)*428,v=z+(Math.floor(i/3)-1)*428
   a[i]=1-strength*(1-this.ray(u,v,s,t,cover,day))
  }
 }
}
// Matrix columns hold x samples for three z rows. No additional texture
// units or per-pixel cloud marches are needed for the streets.
export const solarFilter=`
uniform vec4 cloudEye;
uniform mat3 insolation;
float sunbreak(vec3 w){
 vec2 offset=w.xz-cloudEye.xz-keyDir.xz*max(.0,w.y)/max(.1,keyDir.y);
 vec2 b=clamp(offset/428.,-1.,1.);
 vec3 w0=vec3(max(.0,-b.x),1.-abs(b.x),max(.0,b.x));
 vec3 w1=vec3(max(.0,-b.y),1.-abs(b.y),max(.0,b.y));
 return dot(w0,insolation*w1);
}
`
