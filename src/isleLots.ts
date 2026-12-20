import {abs,at,clamp,cos,dist,dist2,hypot,max,min,offset,P,RNG,sin,TAU} from './math'
import type {Obstacle} from './cable'
import {cabins,spans} from './cable'
import {inAirPath} from './wingRoutes'
import {lantern,terraceLifts,reef,poolCabana} from './terraces'
import {lookoutClear,parkObstacles,promenadeClear} from './paths'
import {clubPalms,clubSpace,pierVolumes} from './jetty'
import {mailboxes,visits} from './isle'
import {beachLine,capePad,centre,drives,east,islandDocks,lanes,north,onStar,radius,south,starLand,stationX,west} from './star'

export const lights=lantern
export const plaza={x:147.5,z:1586}
export const court={x:446,z:1573,w:51,d:22}
export const resorts=[
 {x:446,z:1504,h:15,span:141,depth:33,curve:54,s:1,name:113},
 {x:184,z:1347,h:8,span:81,depth:34,curve:24,s:1,name:114},
 {x:393,z:1389,h:6,span:78,depth:21,curve:18,s:-1,name:114}
]
export const resortAxis=(id:number,u:number)=>at(resorts[id].x+u*resorts[id].span,
 resorts[id].z+resorts[id].s*resorts[id].curve*u*u)
export const shopfronts:{x:number;z:number;yaw:number;store:number;seed:number;style:number;floors:number}[]=[]
for(const side of [-1,1])for(const end of [-1,1])for(let j=0;j<6;j++){
 const k=j+(end+1)*3+(side+1)*6,seed=k*2161+71
 shopfronts.push({x:147.5+end*(31+13.42*j),z:1585+side*101,yaw:side===1?Math.PI:0,store:(k*5+2)%12,style:(j*3+2*side+1+7)%7,seed,floors:j===0||j===5?3:2})
}
for(const s of [-1,1])for(let j=0;j<9;j++){
 const k=24+j+(s+1)*5
 shopfronts.push({x:147.5+100*s,z:1585+13.42*(j-4),yaw:s*Math.PI/2,store:(k*7)%12,seed:k*757+3,style:(j+2+s*2)%7,floors:j%4?2:3})
}

export const stands:P[]=[]
for(const x of [92,203])for(const z of [1530,1567,1604,1641])stands.push(at(x,z))
export const palmsAtPool=Array.from({length:20},(_,j)=>{
 const a=TAU*(j+.5)/20
 return at(court.x+79*cos(a)-(j===12?9.985:0),court.z+35*sin(a)+(j===12?3.1:0))
})
type Volume=P&{w:number;d:number;h:number;floor?:number}
export const lots:Volume[]=[]
const add:Obstacle=(x,z,w,d,h,floor)=>lots.push({x,z,w,d,h,floor})
for(const q of shopfronts){
 const side=abs(sin(q.yaw))>.55
 const put=(x:number,z:number,w:number,d:number,h:number,under?:number)=>{
  const p=offset(q,q.yaw,-z,x)
  add(p.x,p.z,side?d:w,side?w:d,h,under)
 }
 put(0,0,13.41,14.28,4.29)
 put(0,0,13.41,21.92,1.3+q.floors*3.83,4.21)
 for(const s of [-1,1])for(const t of [-1,1])put(6.43*s,10.49*t,.603,.719,4.61)
}
for(const p of stands)add(p.x,p.z,4.74,8.8,5.15)
// Approximate a circular basin with overlapping chords. Diagonal
// approaches should reach its rim just like the four cardinal approaches.
export function circularLot(p:P,r:number,h:number,n=12){
 for(let i=0;i<n;i++){
  const a=(i+.5)*Math.PI/(2*n)
  add(p.x,p.z,2*r*cos(a),2*r*sin(a),h)
 }
}
circularLot(plaza,9.906,1.219)
circularLot(plaza,2.281,10.33,4)
for(const p of stands)for(const s of [-1,1])for(const d of [11,17,23]){
 add(p.x+Math.sign(plaza.x-p.x)*d,p.z+s*6.1,1.19,1.19,1.178)
}
for(const [i,b] of resorts.entries()){
 const n=i?15:25
 for(let j=0;j<n;j++){
  const k=(j+.5)*2/n-1,q=resortAxis(i,k),h=7.59+3.74*Math.round((1-.469*k*k)*b.h)
  add(q.x,q.z,b.span*2/n+.13,b.depth+3.53,h,abs(k)<.147?6.2:undefined)
 }
}
circularLot(lantern,6.716,28.97,7)
circularLot(lantern,4.16,55.31,9)
add(lantern.x,lantern.z,19.36,19.36,lantern.y,40.381)
for(let i=-11;i<=11;i++){
 const t=i/11.5
 add(reef.x+reef.w*t,reef.z,reef.w/11.5+.09,reef.d*2*Math.sqrt(1-t*t),reef.y,reef.y-3.18)
}
add(poolCabana.x,poolCabana.z,poolCabana.w,poolCabana.d,reef.y+4.53,reef.y)
add(469,1522.92,9.94,4.749,6.521)
for(const s of [-1,1]){
 add(court.x+s*28,court.z,23.41,3.016,1.91)
 for(const z of [1471,1537,1614,1631,1647,1661,1679,1695]){
  add(court.x+s*10.56,z,.193,.193,z===1647||z===1537?1.789:5.511)
 }
}
export const shacks=[
 [-129,1771,32,23,8,117],[74,1765,26,17,6,116],[221,1762,28,15,8,123],
 [697,1769,31,24,9,122],[83,1389,26,21,7,121],[-61,1391,23,18,7,120],
 [-331,1761,23,17,7,119],[341,1769,31,18,9,117],[487,1767,28,16,7,118],
 [583,1764,22,18,7,122],[-502,1512,16,17,7,118]
]
for(const [x,z,w,d,h] of shacks)add(x,z,w,d,h)
export const islets=[
 [-166,1536,25,32,12],[-44,1536,25,32,13],[-165,1633,26,34,12],[-46,1633,26,34,14],
 [-113,1486,25,35,16],[-84,1486,24,35,13],[-112,1685,35,31,14],[-74,1685,33,31,16],
 [-245,1494,18,27,9],[-245,1537,18,27,8],[-245,1580,18,27,9],[-245,1623,18,27,8],[-245,1666,18,27,9],
 [-180,1367,29,27,9],[-140,1367,32,27,10],[-104,1367,22,27,9],
 [653,1490,32,27,11],[653,1534,32,28,9],[653,1649,32,28,9],[653,1692,32,27,11],
 [715,1490,29,27,13],[755,1507,29,27,12],[717,1680,29,27,13],[757,1663,29,27,12],
 [515,1371,35,31,12],[544,1371,20,30,13],[677,1358,35,31,11],[725,1367,41,25,10]
]
export function housePad(x:number,z:number,w:number,d:number){
 let high=.14
 for(let u=-1;u<=1;u+=.333333)for(let v=-1;v<=1;v+=.333333){
  high=max(high,starLand(x+w*u*.5,z+d*v*.5))
 }
 return high+.316
}
export const riser=.191,tread=.287,porch=1.233
export const steps:{x:number;z:number;y:number;side:number;n:number;id:number;foot:number;length:number}[]=[]
for(const [id,[x,z,w,d,h]] of islets.entries()){
 const y=housePad(x,z,w,d)
 add(x,z,w,d,h+y)
 for(const side of [-1,1]){
  const edge=z+side*d*.5
  let n=1
  for(;n<64;n++){
   if(y-riser*n<=starLand(x,edge+side*(porch+n*tread)))break
  }
  const length=porch+n*tread
  const foot=starLand(x,edge+side*length)
  steps.push({x,z:edge,y,side,n,id,foot,length})
  if(n>3)for(const k of [-1,1]){
   for(let j=0;j<Math.ceil(length/1.44);j++){
    const start=j*1.44,span=min(1.44,length-start)
    const high=y-(y-foot)*clamp((start-porch)/(n*tread))
    add(x+1.647*k,edge+side*(start+span*.5),.146,span,high+1.082)
   }
  }
 }
}
export function porchHeight(p:P,base:number){
 if(p.z<1320||p.z>1721)return base
 for(const a of steps){
  if(abs(p.x-a.x)>1.72)continue
  const t=(p.z-a.z)*a.side
  if(t>=0&&t<a.length)return max(base,a.y-(a.y-a.foot)*clamp((t-porch)/(a.n*tread)))
 }
 return base
}
export const baths=[
 {x:390,z:1634,w:58,d:37},{x:510,z:1634,w:58,d:37},{x:-97,z:1586,w:43,d:28}
]
for(const a of baths){
 const h=starLand(a.x,a.z)
 add(a.x,a.z,a.w,a.d,h+1.182)
}
export const beachHuts=[-305,-185,17,231,369,557,721]
for(const x of beachHuts)add(x,south(x)-54,4.21,5.33,5.836)
const keepAway=[...terraceLifts,...visits,...mailboxes,...islandDocks.map(d=>d.land)]
const capClear=(p:P)=>dist2(p,capePad)<21**2||dist2(p,lights)<15**2
const forbidden=(a:Volume,x:number,z:number,gap:number)=>abs(x-a.x)<a.w*.5+gap&&abs(z-a.z)<a.d*.5+gap
function empty(x:number,z:number,gap=1){
 return onStar(x,z)&&!capClear({x,z})&&!lots.some(b=>forbidden(b,x,z,gap))&&
 !keepAway.some(p=>abs(p.x-x)<gap+4.1&&abs(p.z-z)<gap+4.1)&&
 !(abs(x-stationX)<23&&(abs(z-1331)<18||abs(z-1766)<13))&&abs(x-194)>((z>1800)?12:0)
}

export const parasols:{x:number;z:number;y:number;yaw:number;style:number;size:number;id:number}[]=[]
const random=new RNG(69965)
for(let j=0;j<2;j++)for(let u=-398;u<799;u+=random.range(13,19)){
 const x=u+random.range(-1.7,1.7),s=south(x)
 const z=s-(j?random.range(56,67):random.range(26,34))
 if(s<1848||!empty(x,z,5)||random.chance(.32)||abs(s-south(x+3))>3.1)continue
 const yaw=Math.PI+random.range(-.644,.644),id=parasols.length
 const style=(Math.floor((x+510)/129)+j+(id%3===0?2:0))%7
 parasols.push({x,z,y:starLand(x,z),yaw,style,size:random.range(.864,1.175),id})
}
export type Plant=P&{type:'coconut'|'forest'|'stone'|'fan';y:number;angle:number;size:number;seed:number}
export const gardens:Plant[]=[]
const trees=new Map<number,Plant[]>()
const cell=(x:number,z:number)=>Math.floor(x/10)*2048+Math.floor(z/10)
function plant(x:number,z:number,type:Plant['type']='coconut',size=1,spacing=3){
 if(!empty(x,z,type==='forest'?2.4:1.37)||abs(x-stationX)<11.5&&z<1785)return
 if(abs(x-446)<12.36&&z>=1417.5&&z<1756)return
 if(abs(x-610)<14&&z<1440||abs(x-22)<12&&z<1360)return
 if(z>1778&&parasols.some(q=>dist2(q,{x,z})<34))return
 if(z>1745&&z<1756&&x<east&&x>west)return
 if(x>west&&x<east&&z>1422&&z<1748&&(abs(z-1440)<18||abs(z-1730)<18||lanes.some(n=>abs(x-n)<18)))return
 if(x<west||x>east){
  const d=hypot(x-clamp(x,west,east),z-centre)
  if(abs(d-radius)<(type==='stone'?24:19))return
 }
 if(z>1802&&abs(z-(south(x)-16))<4.9)return
 const p={x,z,y:starLand(x,z),angle:random.range(0,TAU),size,type,seed:random.int(50000)}
 const k=cell(x,z)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const where=trees.get(k+i*2048+j)
  if(where?.some(b=>dist2(b,p)<spacing*spacing))return
 }
 if(!trees.has(k))trees.set(k,[])
 trees.get(k)!.push(p)
 gardens.push(p)
}

for(const p of palmsAtPool)plant(p.x,p.z,'coconut',1.34)
for(const s of [-1,1])for(const z of [1471,1616,1629,1641,1658,1674,1694]){
 const x=446+s*18.447
 plant(x,z,'coconut',random.range(1.09,1.31))
}
for(const z of [1418,1462,1708,1756.5])for(let x=-410;x<691;x+=15.85){
 if(z>1726&&abs(x+389)<36||abs(x-447)<13&&z===1708||abs(x-147)<16&&z===1462)continue
 plant(x,z,random.chance(.24)?'fan':'coconut',random.range(.847,1.341))
}
for(const d of lanes)for(const s of [-1,1])for(let z=1467;z<1714;z+=16.5){
 if(abs(z-1586)<14)continue
 plant(d+20.8*s,z,random.chance(.134)?'forest':'coconut',random.range(.926,1.245))
}
for(let k=0;k<37;k++){
 const a=(k+.5)*Math.PI/37
 for(const end of [-1,1])for(const side of [-1,1]){
  const r=radius+side*22.4
  plant((end<0?west:east)+r*end*sin(a),centre-r*cos(a),random.chance(.27)?'forest':'coconut',random.range(.89,1.4))
 }
}
for(let j=0;j<2;j++)for(let x=-539;x<850;x+=random.range(5,12)){
 const z=beachLine(x)+random.range(2,39)+j*3.72
 if(abs(x-125)<8||abs(x-465)<13||abs(x+393)<6||x< -400&&z>south(x)-26)continue
 plant(x,z,random.chance(.16)?'fan':'coconut',random.range(.614,1.236),6.5)
}
for(const x of [-413,-340,-287,-39,14,72,207,263,382,421,491,626,717,760]){
 const z=lerpShore(x)
 for(let k=0;k<5;k++)plant(x+random.range(-8,8),z+random.range(-7,7),'coconut',random.range(.74,1.26),3.5)
}
function lerpShore(x:number){return beachLine(x)*.41+south(x)*.59}
for(let i=0;i<1238;i++){
 const x=random.range(-642,932),z=north(x)+random.range(4,123)
 if(z>1420||x> -282&&abs(x-25)<95||abs(z-1331)<36&&abs(x+397)<59)continue
 if(z>north(x)+22&&x> -302&&random.chance(.59))continue
 plant(x,z,random.chance(.76)?'forest':'coconut',random.range(.68,1.72),9.93)
}
for(const [x,z,w,d] of [[-393,1585,334,244],[-217,1338,161,133],[747,1585,173,181],[-99,1585,161,117],[880,1594,164,232],[-604,1571,88,295],[-428,1764,142,72],[660,1358,110,117]]){
 for(let j=0;j<155;j++){
  const u=x+random.range(-w/2,w/2),v=z+random.range(-d/2,d/2)
  if(u>846&&u<900&&abs(v-1532)<17||abs(u-713)<8&&abs(v-1585)<86)continue
  plant(u,v,random.chance(.672)?'forest':random.chance(.27)?'fan':'coconut',random.range(.639,1.534),9.41)
 }
}
// Granite outcrops at the headlands. Offshore gaps leave the harbour and
// the shipping lane open. The middle of each beach is clear for swimming.
for(let x=-636;x<944;x+=random.range(4,11)){
 const z=north(x)+random.range(.94,6.7)
 if(abs(x-610)>28&&abs(x-22)>83)plant(x,z,'stone',random.range(.7,2.2),3.6)
}
for(const x0 of [-505,-433,-343,13,372,785,850])for(let i=0;i<21;i++){
 const x=x0+random.range(-24,24)
 plant(x,south(x)-random.range(2,36),'stone',random.range(.91,2.635),4.1)
}
// Rain Bell summit has a deliberately open apron for the cable.
for(let i=0;i<436;i++){
 const x=random.range(-536,-244),z=random.range(1244,1420)
 if(abs(z-1331)<33&&abs(x+397)<48||abs(x+397)<13||z<north(x)+7)continue
 plant(x,z,random.chance(.81)?'forest':'stone',random.range(.831,1.427),8.21)
}
export const courtTrees:P[]=[]
for(const s of [-1,1]){
 for(const t of [-1,1]){
  for(const i of [0,1,2,3]){
   courtTrees.push(at(147.5+s*(29.4+i*16.7),1585+t*77.85))
   courtTrees.push(at(147.5+s*(18.2+i*23.166),1585+t*120.56))
  }
  courtTrees.push(at(147.5+s*26.361,1585+t*51))
 }
 for(const i of [-3,-2,-1,0,1,2,3])courtTrees.push(at(147.5+s*71.03,1585+19.67*i))
}
for(const p of courtTrees){
 plant(p.x,p.z,'coconut',random.range(.787,1.337),4.8)
 circularLot(p,2.327,.82,4)
}
// Reserve sight lines and paths after planting, without perturbing the
// random stream that placed the remaining trees.
for(let j=gardens.length-1;j>=0;j--){
 const p=gardens[j]
 const crown=p.size*(p.type==='stone'?2:p.type==='forest'?8:6)
 if(clubSpace(p,crown*.67)||inAirPath(p,crown,p.y+p.size*(p.type==='forest'?14:p.type==='stone'?2:11))||!lookoutClear(p,crown)||!promenadeClear(p,p.type==='stone'?p.size*1.82:.8))gardens.splice(j,1)
}
for(let j=parasols.length-1;j>=0;j--){
 const p=parasols[j]
 if(clubSpace(p,3.15)||inAirPath(p,3.19,p.y+3.12))parasols.splice(j,1)
}
for(const [i,[x,z]] of clubPalms.entries()){
 gardens.push({x,z,y:starLand(x,z),type:'coconut',seed:6891+1027*i,angle:i*1.683+.764,size:.833+.097*(i%5)})
}
export function resortVolumes(f:Obstacle){
 parkObstacles(f)
 pierVolumes(f)
 for(const a of lots)f(a.x,a.z,a.w,a.d,a.h,a.floor)
 for(const p of gardens){
  const tree=p.type!=='stone',r=tree?(p.type==='forest'?.838:.452)*p.size:p.size*2.735
  f(p.x,p.z,r,r,p.y+p.size*(tree?7.31:1.7))
 }
 for(const p of parasols)f(p.x,p.z,.188,.188,p.y+3.126)
}
