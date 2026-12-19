import {abs,at,clamp,cos,dist2,heading,max,min,mod,offset,P,Pose,sin,smooth,TAU} from './math'
import type {Walker} from './promenade'

// A continuous west-bank quay with a scalloped outline. The two rounded
// platforms are shared by the paving, the railings and the shoreline physics.
export const sentinel:Pose={x:-143.67,z:4.71,y:.153,yaw:1.126}
export const nozzle={...offset(sentinel,sentinel.yaw,3.688),y:8.659}
export const westEnd=-72,eastEnd=73
export const showSpot:Pose={x:-131.56,y:.184,z:48.5,yaw:1.503}
export const anchor=at(-47,42)
export const sightline=heading(showSpot,anchor)
export const marquee=at(-159.73,51.4)
export const citrus=at(-151.62,-44.54)
export const tea=at(-151.62,-57.2)
export const kiosks=[citrus,tea,at(-153.52,132.51),at(-153.52,146.71),at(-153.52,160.91)]
export const booths=[
 {title:'青柑冰室',item:'金桔酸梅水',english:'LIME • PLUM',accent:0xd55721,price:3},
 {title:'南风茶记',item:'拉茶',english:'TEH TARIK',accent:0x804f3a,price:2},
 {title:'红帆糖水',item:'红豆冰',english:'ICE KACHANG',accent:0xb73146,price:4},
 {title:'绿叶果铺',item:'甘蔗汁',english:'SUGAR CANE',accent:0x437c28,price:3},
 {title:'椰林小站',item:'香椰冰沙',english:'COCONUT SHAKE',accent:0x097fa1,price:5}
]
export const servicePoint=(i:number)=>at(kiosks[i].x-3.35,kiosks[i].z)
export const boothNear=(p:P)=>kiosks.findIndex((q,i)=>p.x<q.x&&dist2(p,servicePoint(i))<4.17**2)
export const stamps=(mask:number)=>booths.filter((_,i)=>(mask>>i)&1).length
export const trees=[-68,-35,-19,3,25,40,64,114,140,168,188,207].map((z,i)=>at(i>6?-161.9:-161.69,z))
export const cafes=Array.from({length:6},(_,i)=>at(-151.83,177+i*6.35))
export const seats=[-60,-46,-31,-10,15,33,57,122,154,176,202].map(z=>at(-162.48,z))
export function quayEdge(z:number){
 if(z<=westEnd||z>=eastEnd)return -148
 const crest=(cz:number,w:number,size:number)=>w*Math.sqrt(max(0,1-((z-cz)/size)**2))
 const ledge=6.16*smooth(-72,-46,z)*(1-smooth(62,73,z))
 return -148+max(ledge,crest(5,19.61,25.31),crest(47,24.28,22.09))
}
export function atQuay(p:P){return p.x> -167&&p.x<=quayEdge(p.z)&&p.z> -74&&p.z<73}
export function shoreStop(p:P){
 if(p.z>westEnd-1&&p.z<eastEnd+1&&p.x< -112&&p.x> -147.7){
  p.x=min(p.x,quayEdge(p.z)-.565)
 }
}
export function quayVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 for(let i=-5;i<=5;i++){
  const x=i*1.105
  add(sentinel.x+x,sentinel.z,1.146,Math.sqrt(6.33**2-x*x)*2,i>=-3&&i<=4?11.904:2)
 }
 add(marquee.x,marquee.z,.98,3.65,3.119)
 for(const a of kiosks)add(a.x,a.z,3.2,6.98,3.763)
 for(const a of trees)add(a.x,a.z,1.33,1.33,8.3)
 for(const a of seats)add(a.x,a.z,.82,2.6,.877)
 for(const a of cafes)add(a.x,a.z,2.886,2.834,2.798)
}
export function quayCrowd(eye:P,range:number,t:number,show:(a:Walker)=>void){
 if(eye.x< -168-range||eye.x>range-117||eye.z<-74-range||eye.z>222+range)return
 function person(q:P,yaw:number,i:number,step=0,speed=0,cover=false){
  if(dist2(q,eye)>range*range)return
  const seed=10711+i*17
  const activity=i<50?undefined:i<96?i%5<2?'camera':i%5===2?'sip':i%5===3?'chat':'text':i<109?'serve':i%3?'sip':'chat'
  show({...q,y:.184,yaw,seed,speed,step:step*3.27+i,skin:seed%12,panic:0,cover,bag:i%3===1,activity})
 }
 for(let i=0;i<43;i++){
  const a=mod(t*(.91+(i%5)*.154)+i*31.23,464),u=a<232?a:464-a
  const lane=i%4
  const z=-57+u,sway=.427*(1-smooth(2,5,abs(z-marquee.z)))
  person(at(-159+lane*.969+.127*sin(i+t*.31)+sway,z),a<232?Math.PI:0,i,a,.935+(i%5)*.157)
 }
 for(let i=0;i<20;i++){
  const a=i/20*TAU
  if(i===3||i===15||i===16)continue
  const q=offset(sentinel,a,8.26+1.515*cos(3.06*i))
  person(q,a+Math.PI+.147*sin(t*.55+i),50+i)
 }
 for(let i=0;i<26;i++){
  const z=28+i*1.37,q=at(quayEdge(z)-1.4-2.51*(.5+.5*sin(2.8*i)),z)
  if(dist2(q,showSpot)>3.71**2)person(q,heading(q,anchor)+.259*sin(t*.494+i),70+i)
 }
 for(const [i,a] of kiosks.entries()){
  person(at(a.x+.096,a.z+.141),-Math.PI/2,i+104,0,0,true)
  for(const j of [-1,1])person(at(a.x-2.383,a.z+j*1.348),Math.PI/2+.238*sin(t+i),110+i*2+j)
 }
}
