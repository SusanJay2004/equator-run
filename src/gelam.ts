import {at,offset,P,Pose,RNG} from './math'

// Compressed quarter between the airport road and the rail viaduct. All the
// shop positions refer to the face at street level, positive depth is inside.
export const axis=717.5
export const masjid=at(axis,-415.25)
export const lanes=[axis-45.5,axis,axis+45.5]
export const gelamGate:Pose={x:axis,y:.19,z:-307.8,yaw:0}
export const onBlock=(p:P)=>p.x>624&&p.x<811&&p.z> -451&&p.z< -304
export const laneTitle=(p:P)=>p.z< -377?'布索拉广场':p.x<693?'哈芝巷':p.x>742?'阿拉伯街':'布索拉街'
export type Lot=P&{yaw:number,w:number,d:number,h:number,seed:number,id:number,goods:number,row:number,index:number}
export type Volume=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void

function generate(){
 const lots:Lot[]=[]
 const r=new RNG(23145)
 // 0–1 main pedestrian street, 2–5 both sides of the two narrow lanes,
 // 6–7 outward facing shops and 8–11 low buildings beside the square.
 for(let side=-1;side<=1;side+=2){
  const j=side===1?1:0
  function row(id:number,u:number,end:number,from:number,to:number,n:number,base:number,order:number[]){
   const yaw=(u<end?-1:1)*side*Math.PI/2
   const stride=(to-from)/n
   for(let i=0;i<n;i++){
    const seed=r.int(999999),h=base+(seed%3)*.36
    const face=at(axis+side*u,from+(i+.5)*stride)
    const index=lots.filter(p=>p.row===id+j).length
    lots.push({...face,w:stride-.047,d:Math.abs(end-u)-.033,yaw,seed,h,row:id+j,index,id:lots.length,goods:order[index%order.length]})
   }
  }
  for(const [z0,z1,n] of [[-376,-349,3],[-341,-309,4]]){
   row(0,10.65,25.25,z0,z1,n,j?9.87:10.02,j?[4,1,3,4,0,1,2]:[0,2,4,5,1,3,4])
   row(2,40.78,25.25,z0,z1,n,8.85,j?[0,3,1,2,0,1,2]:[5,3,4,5,0,4,3])
   row(4,50.22,69.39,z0,z1,n,9.56,j?[1,2,0,4,3,1,0]:[4,5,1,0,5,3,4])
   row(6,88.31,69.39,z0,z1,n,12.65,j?[0,5,0,2,3,4,1]:[1,4,5,2,4,0,3])
  }
  row(8,50.22,69.39,-445,-392,6,10.1,j?[4,0,3,1,2,4]:[1,3,0,4,5,1])
  row(10,88.31,69.39,-445,-392,6,11.96,j?[2,4,0,1,5,0]:[0,1,3,0,4,2])
 }
 return lots
}
export const lots=generate()
export function lotBounds(p:Lot){
 return {...offset(p,p.yaw,-p.d/2),w:p.d,d:p.w,h:p.h}
}
export const inset=3.18
export const shopLevel=4.18
export function shopNav(b:Lot,d:number,dx=0){
 return offset(b,b.yaw,-d,dx)
}
export const palmSites=[-1,1].flatMap(s=>[
 at(axis+8.22*s,-382.68),at(axis+16.81*s,-385.05),at(axis+28.77*s,-385.84),
 at(axis+36.92*s,-393.22),at(axis+36.92*s,-409.38),at(axis+36.92*s,-429.45),
 ...[-316.77,-333.29,-353.24,-368.77].map(z=>at(axis+6.57*s,z))
])
export const gelamArt=[
 {x:axis-33.01,z:-308.95,yaw:Math.PI,piece:0},
 {x:axis+33.01,z:-341.055,yaw:0,piece:1},
 {x:axis-59.8,z:-348.95,yaw:Math.PI,piece:2},
 {x:axis+59.8,z:-391.92,yaw:Math.PI,piece:3}
]
export const gelamTables=[
 at(axis-6.824,-362.8),at(axis+6.824,-360.51),at(axis-6.824,-325.74),at(axis+6.824,-323.18),
 at(axis-23.82,-380.25),at(axis+23.82,-380.25),
 at(lanes[0]-2.819,-368.86),at(lanes[0]+2.82,-350.96),at(lanes[0]-2.79,-315.41),
 at(lanes[2]+2.82,-359.11),at(lanes[2]-2.813,-331.42)
]
export function gelamVolumes(put:Volume){
 for(const b of lots){
  const back=shopNav(b,(b.d+inset)*.5)
  put(back.x,back.z,b.d-inset,b.w,b.h+.32)
  const center=shopNav(b,inset*.5)
  put(center.x,center.z,inset+.2,b.w,b.h+.32,shopLevel)
  for(const s of [-1,1]){
   const strip=shopNav(b,inset*.5,(b.w/2-.69)*s)
   put(strip.x,strip.z,inset,1.38,shopLevel)
  }
  const counter=shopNav(b,inset-.4,-.21)
  put(counter.x,counter.z,.821,b.w-2.54,1.1)
  if(b.row<2){
   const a=offset(b,b.yaw,1.62,b.w/2)
   put(a.x,a.z,.43,.43,4.7)
  }
 }
 for(const p of palmSites)put(p.x,p.z,1.24,1.24,6.7)
 for(const p of gelamTables)put(p.x,p.z,1.821,1.821,1.35)
 put(axis,masjid.z,52.42,43,19.9)
 put(axis,masjid.z,28.86,28.86,43,18.6)
 put(axis,masjid.z,4.81,4.81,50,42)
 put(axis,-393.72,14.2,8.19,22.9)
 for(const dx of [-1,1]){
  put(axis+dx*17,-393.37,10.15,5.35,14.76)
  for(const dz of [-1,1])put(axis+dx*24.86,masjid.z+dz*20,6.47,6.47,37.26)
 }
}
