import {abs,cos,sin} from './math'
import {stageVolumes} from './pearlPlan'
import {bathVolumes,terraceSeats} from './bathPlan'
import {marketVolumes} from './nightMenu'
import {precincts,Precinct} from './katong'
import type {Awning,Lot,Place} from './eastLots'

export type EstateKind='slab'|'condo'|'hotel'|'atelier'|'quay'|'tower'|'villa'|'workshop'
export type Landmark='stage'|'pasar'|'rivoli'|'peony'|'garage'|'baths'|'court'|'pavilion'
export type Estate=Lot&{kind:EstateKind;id:number;storeys:number;h:number;slot:number}
export type Centre=Lot&{kind:Landmark;h:number;id:number}
export type Arcade=Lot&{count:number;deck:number;theme:number;trade:number;id:number}
export type Field={x:number;z:number;w:number;d:number;park:boolean}
export type LanePlan={p:Precinct;flats:Estate[];centres:Centre[];strips:Arcade[];squares:Field[]}
export const town:LanePlan[]=precincts.map(p=>({p,flats:[],centres:[],strips:[],squares:[]}))
export const lineAt=(a:Lot,x:number,z:number)=>({x:a.x+x*cos(a.yaw)-z*sin(a.yaw),z:a.z+z*cos(a.yaw)+x*sin(a.yaw)})
export function extent(q:Lot){
 const side=abs(sin(q.yaw))>.5
 return {x:q.x,z:q.z,w:side?q.d:q.w,d:side?q.w:q.d}
}
const pitch={slab:3.24,condo:3.54,hotel:3.69,atelier:3.54,quay:3.659,tower:4.1,villa:3.66,workshop:4.86}
const skirt={slab:4.54,condo:4.73,hotel:6.8,atelier:4.51,quay:5.179,tower:6.78,villa:.432,workshop:.335}
export const storey=(kind:EstateKind)=>pitch[kind]
export const plinth=(kind:EstateKind)=>skirt[kind]
export const arcadeDepth=18.26,arcadeRoof=3.71,shopStart=3.913
export const arcadeShelter:Awning[]=[]
const turn=Math.PI/2
function design(a:LanePlan){
 const {p}=a
 const from=(x:number,z:number)=>({x:p.l+x,z:p.t+z})
 const flat=(kind:EstateKind,x:number,z:number,w:number,d:number,storeys:number,dir=0,slot=0)=>{
  const id=p.n*40+a.flats.length
  a.flats.push({...from(x,z),yaw:dir*turn,kind,w,d,h:skirt[kind]+pitch[kind]*storeys,id,storeys,slot})
 }
 const special=(kind:Landmark,x:number,z:number,w:number,d:number,h:number,dir=0)=>{
  a.centres.push({...from(x,z),yaw:dir*turn,kind,w,d,h,id:p.n})
 }
 // Position a contiguous covered walk by its outer face. Frontage runs
 // from the lower street coordinate to the higher one on either side.
 const row=(side:number,l:number,r:number,count:number,theme:number,trade:number,deck=1)=>{
  const t=(l+r)*.5,o=6.452
  const x=side%2===0?t:side===1?p.w-o:o
  const z=side%2===1?t:side===2?p.d-o:o
  const strip={...from(x,z),yaw:side*turn,w:r-l,d:arcadeDepth,count,theme,trade,deck,id:p.n*10+a.strips.length}
  const q=lineAt(strip,0,arcadeDepth*.5-.32)
  const {w,d}=extent({...strip,w:strip.w+.058,d:arcadeDepth+.712})
  arcadeShelter.push([q.x-w*.5,q.z-d*.5,q.x+w*.5,q.z+d*.5])
  a.strips.push(strip)
 }
 const plaza=(x:number,z:number,w:number,d:number,park=true)=>a.squares.push({...from(x,z),w,d,park})
 switch(p.n){
  case 0:
   flat('slab',32,54,76,24,13,3,3)
   flat('slab',90,24,78,21,16,0,3)
   flat('slab',88,86,71,23,11,2,3)
   flat('atelier',38,151,51,32,5,3,1)
   plaza(104,143,54,62)
   row(1,10,88,9,1,6)
   row(1,96,177,9,3,12)
   break
  case 1:
   flat('tower',68,48,47,52,32,0,3)
   flat('tower',132,95,42,54,26,1,2)
   flat('hotel',66,138,49,41,17,2,1)
   plaza(73,94,67,30)
   plaza(136,152,47,43)
   row(3,7,101,10,3,21,2)
   row(3,106,181,8,0,14)
   row(1,7,54,5,2,5,2)
   break
  case 2:
   flat('slab',53,31,68,24,11,0,0)
   flat('slab',53,146,68,24,11,2,0)
   flat('slab',135,62,74,24,15,1,0)
   plaza(58,84,94,71)
   special('court',58,83,32,23,3.52)
   flat('condo',137,147,37,35,14,1,1)
   break
  case 3:
   flat('workshop',37,45,51,62,2,3,1)
   flat('workshop',117,29,86,30,3,0,2)
   flat('workshop',139,100,40,54,2,1,0)
   flat('workshop',53,132,70,30,1,2,2)
   plaza(93,100,148,158,false)
   break
  case 4:
   special('pasar',67,77,97,83,13.75,3)
   row(1,6,161,17,2,5)
   row(2,5,116,12,4,3)
   plaza(71,76,126,128,false)
   break
  case 5:
   row(3,7,161,17,1,8)
   row(1,6,79,8,0,18,2)
   row(1,84,161,8,2,12)
   row(2,32,142,12,3,5,2)
   special('stage',84,47,45,32,15.34,2)
   plaza(85,80,101,112)
   break
  case 6:
   flat('condo',45,37,52,42,18,3,0)
   flat('condo',45,103,45,36,15,3,0)
   flat('condo',127,37,49,48,20,1,2)
   plaza(122,101,62,61)
   row(2,8,78,7,1,7)
   row(2,89,162,8,3,14)
   break
  case 7:
   flat('hotel',46,34,62,41,18,0,4)
   flat('quay',130,69,87,46,10,1,2)
   flat('workshop',68,132,83,33,2,2,0)
   plaza(67,78,51,31)
   break
  case 8:
   special('rivoli',132,88.5,49.4,44,25.55,1)
   row(1,5,59,6,1,21,2)
   row(1,119,172,6,3,0)
   row(0,13,130,12,2,2)
   row(2,12,126,12,0,14)
   flat('slab',27,87,93,24,13,3,1)
   flat('atelier',80,61,38,36,5,1,1)
   flat('atelier',80,118,38,36,6,1,1)
   plaza(83,89,51,25)
   break
  case 9:
   for(const shift of [0,94]){
    row(0,shift+6,shift+73,7,shift?0:2,shift?7:1)
    row(2,shift+6,shift+73,7,shift?4:1,shift?14:8)
    plaza(shift+39,40.5,68,22)
    plaza(shift+39,136.6,68,22)
   }
   break
  case 10:
   special('peony',34,88.5,52,35,12.8,3)
   row(3,7,57,5,1,0)
   row(3,120,171,5,2,16)
   row(2,36,160,13,4,4)
   flat('slab',83,28,78,27,8,0,4)
   flat('slab',140,83,86,22,10,1,4)
   special('court',90,97,34,21,3.52)
   plaza(88,89,56,71)
   break
  case 11:
   flat('slab',31,61,94,27,18,3,3)
   flat('slab',106,26,84,26,17,0,3)
   flat('slab',140,101,84,23,17,1,1)
   flat('workshop',81,119,61,41,4,2,1)
   plaza(85,72,55,31)
   break
  case 12:
   special('garage',129,28,44,33,9.8,1)
   row(1,55,158,11,0,2)
   row(2,11,127,12,2,10)
   flat('hotel',38,39,41,44,15,3,0)
   flat('slab',73,97,94,22,10,2,2)
   plaza(93,46,42,59)
   break
  case 13:
   row(3,6,159,16,0,21)
   row(0,32,162,14,4,15)
   row(2,29,162,14,3,13,2)
   flat('atelier',118,76,66,49,6,1,0)
   plaza(61,93,41,82)
   break
  case 14:
   flat('quay',81,90,123,92,5,2,1)
   flat('condo',34,21,45,24,16,0,3)
   flat('condo',111,21,52,23,16,0,3)
   break
  case 15:
   flat('condo',43,42,47,48,18,3,2)
   flat('condo',132,42,47,48,17,1,2)
   flat('condo',36,124,33,43,12,2,1)
   flat('condo',141,124,33,43,12,2,1)
   special('baths',87,115,43,51,7.25)
   plaza(86,111,62,83)
   break
  case 16:
   flat('slab',88,26,109,26,10,0,4)
   flat('slab',25,91,76,21,8,3,4)
   flat('atelier',122,89,60,27,5,2,2)
   plaza(72,100,51,92)
   special('pavilion',66,99,21,23,8.86,2)
   break
  case 17:
   row(0,7,82,8,3,12)
   row(0,96,168,8,4,18)
   for(let i=0;i<5;i++){
    flat('villa',23+i*32,65+i%2*3,18.3,25,3,0,i%3)
    flat('villa',23+i*32,128-i%2*4,18.3,24,3,2,(i+1)%3)
   }
   plaza(86,94,138,18)
   break
  case 18:
   flat('hotel',38,58,42,64,13,3,1)
   flat('hotel',127,58,42,64,12,1,1)
   plaza(83,70,40,126)
   row(2,13,157,15,2,8)
   break
  case 19:
   plaza(86,79,152,139)
   special('pavilion',61,67,28,27,10.58,2)
   special('court',127,107,34,23,3.52)
   break
 }
}
for(const a of town)design(a)
export const rivoli=town[8].centres[0]
export const peony=town[10].centres[0]
export const garageEast=town[12].centres[0]
export const garageBays=[-14.993,-5.119,5.119,14.993]
export const scooterStands=[
 {x:8.096,z:-13.861,angle:.913,lift:.19,color:0},
 {x:-8.083,z:-13.821,angle:-.932,lift:.19,color:1},
 {x:11.823,z:-8.116,angle:.357,lift:.663,color:9},
 {x:-11.873,z:-8.016,angle:-.426,lift:.663,color:2},
 {x:6.718,z:-3.621,angle:.39,lift:.231,color:8},
 {x:-6.631,z:-3.684,angle:-.591,lift:.231,color:7}
]
export const studioDesk={...lineAt(garageEast,0,-6.571),yaw:garageEast.yaw+Math.PI,y:.14}
export const courtsEast=town.flatMap(q=>q.centres.filter(c=>c.kind==='court'))
export const courtShift=9.754
export const shuttleDoors=courtsEast.map(a=>({...lineAt(a,3.511,7.921),y:.196,yaw:-.493}))
export const baths=town[15].centres[0]
export const bathDoor={x:baths.x,y:.22,z:baths.z+22.391,yaw:0}
export const lodges=[town[16].centres[0],town[19].centres[0]]
export const shellDoors=lodges.map(a=>({x:a.x,y:.196,z:a.z+2.751,yaw:0}))
export function lodgePlan(c:Centre){
 const modern=c.id===19,r=modern?10.49:7.783,step=Math.PI/4
 const columns=Array.from({length:8},(_,i)=>{
  const ang=(i+.5)*step
  return {x:sin(ang)*r,z:cos(ang)*r,ang}
 })
 const seats=[]
 for(const x of [-1,1])for(const z of [-1,1]){
  seats.push({x:x*(modern?6.571:4.756),z:z*(modern?6.513:4.709),yaw:x===z?x>0?-step:Math.PI-step:x>0?-3*step:step})
 }
 return {modern,r,columns,seats}
}
export const stageEast=town[5].centres[0]
export const pasar=town[4].centres[0]
export const films=['JADE TIDE','RED LINE','MALAM'] as const
export const screenings=films.map((title,i)=>({...lineAt(rivoli,(i-1)*6.727,-11.34),yaw:rivoli.yaw+Math.PI,y:.169,title,id:i}))
export const publicLobby={...lineAt(rivoli,0,-21.49),yaw:rivoli.yaw+Math.PI,y:.169}
export const galleryPosters=films.map((name,i)=>({name,id:i,x:(i-1)*6.727}))

export function underCanopy(c:Centre,x:number,z:number,w:number,d:number){
 const p=lineAt(c,x,z)
 const b=extent({...c,w,d})
 arcadeShelter.push([p.x-b.w*.5,p.z-b.d*.5,p.x+b.w*.5,p.z+b.d*.5])
}
for(const q of lodges){
 const r=lodgePlan(q).r
 underCanopy(q,0,0,r*1.579,r*1.579)
}
underCanopy(stageEast,0,1.644,37.628,26.538)
underCanopy(baths,0,20.429,8.873,3.049)
underCanopy(baths,0,-18.943,34.764,7.072)
for(const z of terraceSeats)underCanopy(baths,-13.471,z,6.122,7.285)
underCanopy(rivoli,0,-16.45,34.705,18.177)
underCanopy(peony,0,0,51.987,34.134)
underCanopy(pasar,0,0,97.631,83.327)
underCanopy(garageEast,0,-9.253,44,18.46)
export const peonyCourtyard={...lineAt(peony,0,-20.65),yaw:peony.yaw+Math.PI,y:.14}
export const peonyInlay={...lineAt(peony,0,-2.422),yaw:peony.yaw+Math.PI,y:.14}

export function arcadeHeight(s:Arcade){return 4.431+3.822*s.deck}
export const postPitch=(s:Arcade)=>s.w/s.count
export function arcadeDoors(s:Arcade){
 const step=postPitch(s)
 return Array.from({length:s.count+1},(_,k)=>(k-s.count*.5)*step+(k===0?.192:k===s.count?-.192:0))
}
export function partyFront(s:Arcade){return lineAt(s,0,s.d*.5)}
export function location(a:Lot,place:Place):Place{
 const swap=abs(sin(a.yaw))>.5
 return (x,z,w,d,h,y)=>{
  const p=lineAt(a,x,z)
  place(p.x,p.z,swap?d:w,swap?w:d,h,y)
 }
}
export function supports(a:Estate){
 const steps=Math.max(2,Math.ceil(a.w/12.811))
 const pairs:{x:number;z:number}[]=[]
 for(let k=0;k<=steps;k++)for(const f of [-1,1]){
  pairs.push({x:(a.w-2.37)*(k/steps-.5),z:f*(a.d/2-1.44)})
 }
 return pairs
}
export function townFootprints(place:Place,visible=false){
 for(const a of town){
  for(const f of a.flats){
   const q=location(f,place)
   if(visible&&f.kind==='slab'){
    q(0,0,10.7,7.25,f.h)
    continue
   }
   q(0,0,f.w,f.d,f.h)
  }
  for(const s of a.strips){
   const q=location(s,place)
   q(0,(shopStart+s.d)*.5,s.w-.15,s.d-shopStart-.125,arcadeHeight(s))
  }
  if(!visible)for(const c of a.centres){
   if(c.kind!=='court')location(c,place)(0,0,c.w,c.d,c.h)
  }
 }
}
export function townVolumes(place:Place){
 for(const a of town){
  for(const f of a.flats){
   const q=location(f,place)
   if(f.kind==='slab'){
    q(0,0,f.w,f.d,f.h+1.5,plinth(f.kind))
    q(0,0,10.7,7.25,5)
    for(const p of supports(f))q(p.x,p.z,.794,.794,4.69)
   }else{
    q(0,0,f.w,f.d,f.h+1.28)
   }
  }
  for(const s of a.strips){
   const q=location(s,place)
   q(0,(shopStart+s.d)*.5,s.w,s.d-shopStart,arcadeHeight(s)+1.163)
   q(0,shopStart*.5,s.w,shopStart,arcadeHeight(s),arcadeRoof)
   for(const x of arcadeDoors(s))q(x,.315,.439,.576,4.21)
  }
  for(const c of a.centres)landmarkVolumes(c,place)
 }
}
export function landmarkVolumes(c:Centre,place:Place){
 const q=location(c,place),{w,d,h}=c
 if(c.kind==='stage')return stageVolumes(q)
 if(c.kind==='baths')return bathVolumes(q)
 if(c.kind==='pavilion'){
  const {modern,r,columns,seats}=lodgePlan(c)
  q(0,0,r*1.578,r*1.578,h,modern?5.652:4.516)
  for(const a of columns)q(a.x,a.z,.817,.817,5.875)
  for(const a of seats)for(const j of [-1,0,1]){
   q(a.x+j*cos(a.yaw)*.687,a.z+j*sin(a.yaw)*.687,.832,.832,1.261)
  }
  q(0,0,2.21,1.131,1.121)
  for(const s of [-1,1])q(0,s*1.034,.629,.598,.72)
  return
 }
 if(c.kind==='court'){
  for(const u of [-courtShift,0,courtShift]){
   q(u,0,6.252,.073,1.783)
   for(const s of [-1,1]){
    q(u+s*3.092,0,.237,.424,1.851)
    q(u,9.044*s,7.977,.173,1.679)
   }
  }
  for(const j of [-1,1])for(const s of [-1,1]){
   q(j*4.881,3.852*s,.824,2.752,1.141)
   q(j*14.579,s*7.866,.431,.431,7.531)
  }
  q(-4.861,0,.879,1.161,2.921)
  return
 }
 if(c.kind==='garage'){
  q(0,8.247,w,16.511,9.81)
  q(0,-9.084,w,18.172,9.77,5.217)
  for(const s of [-1,1]){
   q(s*18.573,-7.936,6.855,15.919,7.817)
   q(s*10.064,-.637,8.716,1.381,2.39)
   q(s*20.074,-16.863,2.184,1.948,1.389)
  }
  for(const x of garageBays)q(x,-15.582,.63,.663,5.417)
  q(0,-4.269,6.212,1.365,1.342)
  for(const a of scooterStands){
   const side=a.lift<=.22
   q(a.x,a.z,side?2.911:2.623,side?2.91:3.091,1.812+a.lift)
  }
  return
 }
 if(c.kind==='pasar')return marketVolumes(q)
 if(c.kind==='peony'){
  q(0,9.394,49.641,16.212,13.81)
  q(0,-7.714,w,18.233,12.667,5.382)
  q(0,.421,3.88,1.29,1.424)
  for(const s of [-1,1]){
   q(s*17.231,-6.623,15.642,16.638,10.91)
   q(s*6.546,-8.411,5.777,1.38,5.602)
   for(const x of [3.479,9.363,17.771,24.003])q(x*s,-15.516,.788,.814,6.624)
   q(s*5.43,-3.223,3.564,1.738,1.212)
   q(s*3.48,.638,2.126,1.27,5.141)
   q(s*2.778,-24.441,.626,.638,4.847)
   q(s*12.182,-24.443,18.297,.471,1.554)
   q(s*14.336,-21.218,14.776,4.793,1.042)
   q(s*4.684,-18.063,.891,.896,1.249)
   q(s*24.104,-16.202,.691,15.672,1.159)
  }
  return
 }
 if(c.kind==='rivoli'){
  q(0,7.103,w,29.794,16.98)
  q(0,-12.975,34.26,10.397,18.77,5.125)
  q(0,-8.128,21.376,.998,5.01)
  q(0,-21.813,31.2,7.513,6.531,4.721)
  q(0,-17.82,4.51,3.867,26.697,15.271)
  for(const i of [-1,1]){
   q(i*19.062,-11.014,11.264,9.296,17.225)
   q(i*17.92,-16.156,11.114,6.426,16.772)
   q(i*17.92,-17.277,8.881,7.936,16.772)
   q(i*18.249,-21.622,6.174,1.845,15.27)
   q(i*11.572,-12.203,3.667,7.28,4.7)
   q(i*9.174,-19.317,.747,.76,5.024)
   q(i*11.467,-16.933,.852,.837,1.478)
  }
  return
 }
 q(0,0,w,d,h)
}
