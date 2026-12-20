import {abs,along,at,clamp,cos,dist,dist2,heading,hypot,max,min,mix,mod,offset,P,polyLength,Pose,project,sin,TAU,wrap} from './math'
import {lantern,reef,terraceBounds,terraceLifts,type Terrace} from './terraces'
import type {Walker} from './promenade'

// Every beam, landing, guardrail and walkable surface derives from this plan.
export type Deck='roof'|'garden'|Terrace
export const roofY=181.21,walkY=19.21,balcony=9.64,halfSpan=2.25
export const deckY=(d:Deck)=>d==='roof'?roofY:d==='garden'?walkY:d==='beacon'?lantern.y:reef.y
export const roof={x:356,z:-192,w:185,d:39.7}
export const pool={x:296,z:-175.9,w:128,d:13}
export const supertrees=[at(655,-161),at(724,-224),at(768,-165),at(692,-185),at(753,-247),at(865,-183),at(956,-225)]
export const crowns=[38,46,36,55,40,49,39]
export const order=[0,3,1,4,2,5,6]
export const bridges=order.slice(1).map((to,i)=>{
 const a=supertrees[order[i]],b=supertrees[to],yaw=heading(a,b)
 const n=Math.ceil(dist(a,b)/3.36)
 return Array.from({length:n+1},(_,j)=>offset(mix(a,b,j/n),yaw,0,[4.4,-2.6,-2.7,-7.9,8.4,10.3][i]*sin(j/n*Math.PI)))
})
const footways=[
 ...bridges.map((path,i)=>({path,y:walkY,n:i<3?3:i===3?5:7})),
 {path:[at(228,-194.7),at(349,-194.7),at(378,-189.1),at(395,-177)],y:roofY,n:12},
 {path:[at(226,-165.6),at(303,-163.4),at(366,-163.7)],y:roofY,n:8},
 {path:[at(363,-209),at(385,-207),at(412,-201),at(427,-199)],y:roofY,n:7}
].map((a,i)=>({...a,span:polyLength(a.path)-(i<bridges.length?14.27:3),start:i<bridges.length?7.135:1.5}))
export function tourists(eye:P&{y:number},range:number,t:number,show:(a:Walker)=>void){
 if(eye.x<35||eye.z>12||eye.z< -411)return
 for(const [j,line] of footways.entries()){
  const {path,span,start,y,n}=line
  if(abs(y-eye.y)>range||dist2(eye,path[0])>(span+range+9)**2)continue
  for(let i=0;i<n;i++){
   const seed=159+j*323+i*41
   const speed=1.09+(seed%57)*.00651
   const time=span/speed,leg=time+3.62
   const u=mod(t+leg*(i*2/n+seed*.01955),2*leg),back=u>=leg
   const s=mod(u,leg),walk=min(time,s)*speed
   const d=start+(back?span-walk:walk)
   const q=along(path,d),yaw=heading(along(path,d-.414),along(path,d+.414))
   const lane=back?-.836:.832
   const pos=offset(q,yaw,0,lane+.191*sin(t*.517+i))
   show({...pos,y:y+.014,yaw:yaw+(back?Math.PI:0)+clamp(s-time)*1.281,
    speed:s<time?speed:0,step:walk*2.572,skin:seed%12,seed,panic:0})
  }
 }
 for(let i=0;i<7;i++){
  const p=supertrees[i],yaw=i*2.399+2.861
  const q=offset(p,yaw,8.14)
  if(spanDistance(q)<halfSpan+.46)continue
  show({...q,y:walkY+.008,yaw:yaw+.286*sin(t*.474+i),speed:0,step:0,skin:(i*5)%12,seed:117+i*72,panic:0,activity:i%3?'camera':'sip'})
 }
}
const ribs=bridges.flatMap(path=>path.slice(1).map((b,i)=>({a:path[i],b})))
export const lifts:{x:number,z:number,top:Pose,deck:Deck,name:string,id:number}[]=[
 {x:342,z:-143.1,top:{x:342,z:-195.8,yaw:Math.PI,y:roofY},deck:'roof',name:'云舟 · 天际泳池',id:0},
 ...[0,4,6].map((k,i)=>{
  const {x,z}=supertrees[k]
  return {x:x-8.7,z,top:{x:x-6.96,z:z+.32,yaw:[2.86,2.58,2.95][i],y:walkY},deck:'garden' as Deck,name:['树冠步道 · 西门','树冠步道 · 兰花台','树冠步道 · 东门'][i],id:i+1}
 }),
 ...terraceLifts
]
export function liftNear(p:P,deck:Deck|null=null,r=deck?4.65:8.9){
 return lifts.find(l=>(!deck||l.deck===deck)&&dist2(p,deck?l.top:l)<r*r)
}
export const closestLift=(p:P,deck:Deck)=>lifts.filter(l=>l.deck===deck).reduce((a,b)=>dist2(p,a.top)<dist2(p,b.top)?a:b)
export const palms=[217,238,260,282,303,324,360,379,426,453,484,507].map((x,i)=>at(x,i%2?-212:-205))
export const seats=Array.from({length:10},(_,i)=>at(239+12.45*i,-188.32))
export const club=at(451,-192)
export const launch={x:400,y:roofY,z:-157.83,yaw:Math.PI}
export const onLaunch=(p:P)=>dist2(p,launch)<6.55**2
export const inPool=(p:P)=>abs(p.x-pool.x)<pool.w/2-.16&&abs(p.z-pool.z)<pool.d/2-.16
const boxes=[...seats.map(p=>({...p,w:5.2,d:3.35})),{x:342,z:-204,w:12,d:5}]
function repel(p:P,q:P,r:number){
 const d=dist(p,q)
 if(d>=r)return
 if(!d){p.x+=r;return}
 p.x=q.x+(p.x-q.x)*r/d;p.z=q.z+(p.z-q.z)*r/d
}
function rail(p:P){
 const r=hypot((p.x-roof.x)/(roof.w-.63),(p.z-roof.z)/(roof.d-.63))
 if(r>1){
  // Resolve along the local normal so a player can slide around either tip.
  const dx=(p.x-roof.x)/(roof.w-.63)**2/r,dz=(p.z-roof.z)/(roof.d-.63)**2/r,h=(r-1)/(dx*dx+dz*dz)
  p.x-=h*dx;p.z-=h*dz
 }
}
export function spanDistance(p:P){
 let best=Infinity
 for(const {a,b} of ribs){
  const q=mix(a,b,project(p,a,b));best=min(dist2(p,q),best)
 }
 return Math.sqrt(best)
}
export function constrainDeck(p:P,deck:Deck){
 if(deck==='crescent'||deck==='beacon')return terraceBounds(p,deck)
 if(deck==='roof'){
  rail(p)
  for(const b of boxes){
   const dx=p.x-b.x,dz=p.z-b.z
   const rx=b.w*.5+.36-abs(dx),rz=b.d*.5+.36-abs(dz)
   if(rx>0&&rz>0){
    if(rx<rz)p.x+=dx<0?-rx:rx
    else p.z+=dz<0?-rz:rz
   }
  }
  repel(p,club,18.48)
  for(const q of palms)repel(p,q,1.76)
  rail(p);return
 }
 let best=Infinity,near=supertrees[0],radius=0
 for(const q of supertrees){
  const d=dist(p,q)-balcony+.39
  if(d<best){best=d;near=q;radius=balcony-.39}
 }
 if(best<=0){repel(p,near,5.07);return}
 for(const {a,b} of ribs){
  if(p.x<min(a.x,b.x)-4||p.z<min(a.z,b.z)-4||p.x>max(a.x,b.x)+4||p.z>max(a.z,b.z)+4)continue
  const q=mix(a,b,project(p,a,b)),d=dist(p,q)-halfSpan+.39
  if(d<best){best=d;near=q;radius=halfSpan-.39}
  if(best<=0)return
 }
 const t=radius/(best+radius)
 p.x=near.x+(p.x-near.x)*t;p.z=near.z+(p.z-near.z)*t
}
export function deckVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 add(342,-151.8,12,5,5.62)
 for(let i=0;i<32;i++){
  const x=(i+.5)/16-1
  add(roof.x+x*roof.w,roof.z,roof.w/16,roof.d*2*Math.sqrt(1-x*x),roofY,169)
 }
 add(342,-204,12,5,roofY+5.62,roofY-.1)
 add(club.x,club.z,31,31,roofY+6,roofY-.1)
 for(const q of supertrees)add(q.x,q.z,15,15,walkY+.06,walkY-1.06)
 for(const {a,b} of ribs){
  const p=mix(a,b,.5)
  add(p.x,p.z,abs(b.x-a.x)+3.5,abs(b.z-a.z)+3.5,walkY+.06,walkY-.69)
 }
}
