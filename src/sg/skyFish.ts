// The ambient fleet follows two Asian arowanas. Model points are in
// metres before the show's stage scale, with X along the spine. Each
// fish owns its own samples so it can bend without stretching its mate.
import {LED,fleetSize} from '../constellations'
import {TAU,cos,sin,clamp,smooth} from '../math'

const gold=[0xffb845,0xffdd86,0xff9951,0xff6736,0xff463c,0xfff2cd]
const river=[0x38eaff,0xa1fff1,0x50adeb,0x5372ff,0x6c6bff,0xe0fffc]
const count=fleetSize/2

/** Distribute points by circumference instead of piling them at the
 * blunt snout or tail. The two staggered scale rows taper with the body. */
function fish(palette:number[]){
 const leds:LED[]=[]
 const dot=(x:number,y:number,z:number,hue:number,w=1)=>leds.push([x,y,z,palette[hue],w])
 const shape=(s:number)=>Math.pow(Math.max(0,sin(Math.PI*s)),.571)*(1.31-.666*s)
 const section=(s:number,a:number,d=1)=>{
  const r=shape(s)
  return [25-s*44,8.566*cos(a)*r*d,4.176*sin(a)*r*d] as const
 }
 for(let k=0;k<31;k++){
  const s=(k+.6)/31.367,n=Math.max(6,Math.round(26*shape(s)))
  for(let j=0;j<n;j++){
   const a=TAU/n*(j+.47*(k%2))
   const [x,y,z]=section(s,a)
   const stripe=sin(19*s-a*2)
   const edge=Math.abs(z)<1.18
   const color=y< -3?1:s>.63?3:s<.21?0:stripe>0?2:0
   if(s<.16&&y>0&&y<4&&Math.abs(x-20)<2.36)continue
   dot(x,y,z,edge?5:color,edge?1:.654+.18*stripe)
  }
 }
 // Eyes, barbels and gill plates.
 for(const dir of [-1,1]){
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   dot(20.854+.987*cos(a),1.47+.936*sin(a),dir*3.426,5,1.31)
   dot(23.69+j*.535,-.87+.079*j+.014*j*j,dir*(1.341+.164*j),1,.896)
  }
  for(let i=0;i<16;i++){
   const f=i/15
   dot(15.84+1.42*sin(f*4.61),-5.866+f*11.716,dir*(3.541+1.28*sin(f*Math.PI)),5,.831)
  }
  // Pectoral fins extend forward and down during the turning stroke.
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){
   const v=.148+.852*i/11
   dot(12.317-12.227*v,-1.318-(2.9+j*2.15)*v,dir*(3.61+6.829*v),j%3===0?1:2,.944)
  }
  // Narrow, trailing dorsal and anal fins.
  for(let j=1;j<=3;j++)for(let i=0;i<23;i++){
   const f=.112+.888*i/22,u=.489+.473*f
   const [x]=section(u,0)
   dot(x-j*1.7*f,dir*(shape(u)*8.4+j*1.616*sin(f*2.59)),0,j===3?1:3,.957)
  }
 }
 // Fan tail. Curved strands move by increasing amounts along their length.
 for(let j=0;j<=12;j++)for(let i=0;i<16;i++){
  const v=(i+1)/16,s=(j-6)/6
  dot(-17.371-(11.72+2.71*s*s)*v,(.918+10.22*v)*s,.684*cos(s*2.9),v>.84?1:j%3?3:4,.961)
 }
 if(leds.length>count)return Array.from({length:count},(_,i)=>leds[Math.floor(i*leds.length/count)])
 // Bright bands reaching under the flanks fill any remaining positions.
 const rest=count-leds.length
 for(let i=0;i<rest;i++){
  const t=i/rest
  const [x,y,z]=section(.193+.537*t,i%2?1.964:-1.964,1.128)
  dot(x,y,z,1,.839)
 }
 return leds
}
const models=[fish(gold),fish(river)]
export function school(t:number,i:number,out:LED){
 const k=i>=count?1:0
 const [a,b,c,h,p]=models[k][i-k*count]
 const side=k?-1:1
 const s=t-48
 const phase=s*1.546+k*3.69
 const drift=.338*s+.685
 const u=clamp((26-a)/56)
 const turn=sin(drift*1.516)*.634
 const bank=side*(.081+.332*cos(drift+.73))
 const z=c+.169*b*sin(phase-.058*a)+(1.114+9.635*u*u)*sin(phase+5.478*u)
 const x=a+smooth(.6,1,u)*2.72*cos(phase+4.9)
 const yawX=x*cos(turn)+z*sin(turn)
 const y=b+.893*cos(phase+.196*a)
 const center=side*(-32*cos(drift))
 out[0]=center+side*(yawX*cos(bank)-y*sin(bank))
 out[1]=side*(12.976+4.311*sin(drift))+yawX*sin(bank)+y*cos(bank)
 out[2]=side*(-x*sin(turn)+z*cos(turn)+9.54*sin(drift))
 out[3]=h
 out[4]=p*(.886+.214*cos(.273*x+t*1.353))
}
