import {abs,at,clamp,cos,lerp,max,min,P,sin,smooth} from './math'

// North and south waterlines in metres. The renderer, map, collision and
// rescue code all sample the same piecewise-linear contour.
export type Cut=readonly [x:number,north:number,south:number]
export const contours:Cut[]=[
 [-678,1556,1556],[-661,1504,1613],[-642,1497,1624],[-627,1436,1707],
 [-589,1400,1735],[-557,1344,1789],[-495,1316,1836],[-466,1263,1840],
 [-401,1206,1855],[-372,1240,1929],[-326,1235,1964],[-264,1265,1940],
 [-214,1241,1908],[-160,1264,1900],[-109,1274,1901],[-69,1322,1912],
 [-25,1343,1949],[16,1345,1987],[49,1345,1973],[73,1335,1943],
 [117,1296,1910],[163,1234,1896],[203,1239,1892],[251,1255,1900],
 [293,1295,1921],[322,1294,1944],[352,1289,1994],[382,1312,2029],
 [409,1322,2015],[449,1357,1954],[487,1334,1937],[528,1303,1906],
 [559,1282,1894],[627,1283,1877],[676,1263,1881],[706,1282,1890],
 [737,1312,1933],[772,1366,1943],[820,1381,1899],[848,1435,1812],
 [888,1441,1745],[900,1486,1723],[945,1506,1697],[975,1544,1643],[993,1594,1594]
]
export const first=contours[0][0],last=contours[contours.length-1][0]
export const contourX=contours.flatMap(([x],i)=>{
 if(!i)return [x]
 const start=contours[i-1][0],n=Math.ceil((x-start)/6)
 return Array.from({length:n},(_,j)=>lerp(start,x,(j+1)/n))
})
function sample(x:number,k:1|2){
 let lo=0,hi=contours.length-1
 while(hi>lo+1){
  const middle=(lo+hi)>>1
  if(x<contours[middle][0])hi=middle
  else lo=middle
 }
 const a=contours[lo],b=contours[hi]
 return lerp(a[k],b[k],clamp((x-a[0])/(b[0]-a[0])))
}
export const north=(x:number)=>sample(x,1)
export const south=(x:number)=>sample(x,2)
export function onStar(x:number,z:number){
 return z>=1206&&z<=2029&&x>=first&&x<=last&&z>=north(x)&&z<=south(x)
}
export const islandDocks=[
 {name:'棕榈湾码头',land:at(22,1353),sea:at(22,1325),yaw:0},
 {name:'月贝码头',land:at(194,1885),sea:at(194,1913),yaw:Math.PI}
]
export const capePad=at(900,1600)
export const starStart={x:612.56,z:884,y:0,yaw:Math.PI}
export const starGate={x:610,z:1440}
export const west=-420,east=690,centre=1585,radius=145
export const drives=[west,-215,15,280,610,east]
export const lanes=[-215,15,280,610]
export const bendPoint=(s:number,t:number)=>at((s<0?west:east)+s*radius*sin(t*Math.PI),centre-radius*cos(t*Math.PI))
// Both directions keep a flat landing below the first arch. The expressway
// crosses the inbound viaduct almost 140 metres before its highest point.
export const spanY=(z:number)=>14.36*smooth(877,1206,z)*(1-smooth(1206,1413,z))
export const overlap=(x:number,z:number)=>abs(x-610)<35&&z>935&&z<1103
export const underPass=(p:P)=>overlap(p.x,p.z)&&abs(p.x-610)<11.5

// A convex granite shoulder on the western cape. Cut the height into the
// rock at the waterline rather than creating a vertical drop along the road.
export const hillocks=[
 [-397,1331,149,90,46.4],[-319,1346,113,66,20.3],
 [-407,1589,98,104,24],[-341,1553,81,64,17.5],[-97,1587,77,64,11.06],
 [681,1577,44,77,3.4],[749,1592,46,67,4.3]
]
export const summit=55.4
export const stationX=-397
export function highGround(x:number,z:number){
 let h=0
 for(let i=0;i<hillocks.length;i++){
  const a=hillocks[i]
  if(abs(x-a[0])>=a[2]||abs(z-a[1])>=a[3])continue
  const r=((x-a[0])/a[2])**2+((z-a[1])/a[3])**2
  if(r<1)h+=a[4]*smooth(1,.066,r)
 }
 // A level crown keeps both terminals, the viewing terrace and lift
 // landing on one continuous surface. Round the transition over the ridge.
 const k=max(abs(x-stationX)/43,abs(z-1331)/26)
 // Keep the eastern shoulder below the summit viewing platform.
 const shoulder=min(h,summit-9.74*smooth(1.02,1.68,k))
 return k<1.89?lerp(summit,shoulder,smooth(1,1.89,k)):h
}
export function beachLine(x:number){return min(south(x)-25,1781+9*sin(.027*x)+5*cos(.047*x))}
export function shoreGround(x:number,z:number){
 // Blend down to sand and shallow water. The southern pier is flush with
 // its approach, including the strip across the upper beach.
 const n=north(x),s=south(x)
 const pier=1-smooth(4.9,12,abs(x-194))
 if(n===s)return -1.73
 const near=smooth(0,min(22,(s-n)*.4),min(z-n,x-first,last-x))
 const depth=s-z,grade=max(20,s-beachLine(x))
 const t=clamp(depth/grade)
 const slope=lerp(-1.73,.14,.60*smooth(0,.71,t)+.4*t)
 const dock=lerp(-1.73,-.07,smooth(0,1.1,depth))+.21*smooth(0,.63,t)
 const low=lerp(slope,dock,pier)
 const relief=highGround(x,z)
 return -1.73+(1.73+low+relief)*near
}
export const beachDepth=(p:P)=>p.z-south(p.x)
export function swimmingZone(p:P){
 if(p.x< -433||p.x>784||p.z<1780||p.z>2140||abs(p.x-194)<7)return false
 const depth=beachDepth(p)
 return depth>=-24&&depth<=111
}
export function starLand(x:number,z:number){
 // The bridge ends and the northern wooden quay sit on flat seawalls.
 if(z<1446&&(abs(x-22)<10||abs(x-610)<14))return .14
 return shoreGround(x,z)
}
export function coastFoot(p:P){
 if(!swimmingZone(p))return 0
 return smooth(-1.2,3.7,beachDepth(p))
}
export const starSeaLimit=2390
export const starMarkers=[
 {x:612.56,z:882,name:'星沙大桥 · 上桥'},
 {x:22,z:1365,name:'棕榈湾 · 码头'},
 {x:194,z:1872,name:'月贝滩 · 海泳'}
]
