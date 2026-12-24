import {abs,at,clamp,decay,dist,lerp,max,min,P,Pose} from './math'
import type {Motor as Driver} from './motion'

// One ship-local plan drives the shell, rooms, player movement, navigation
// and the positions of guests. Positive U goes east towards the bow.
export const berth=at(-175,947)
export const decks=[6.34,12.34,18.34] as const
export const landing:Pose={x:berth.x,z:876,y:.14,yaw:Math.PI}
export const shipPoint=(u:number,v:number)=>at(berth.x+u,berth.z+v)
export const position=(u:number,v:number,floor=0,yaw=0):Pose=>({...shipPoint(u,v),y:decks[floor],yaw})
export const aftBoat=position(-85.22,14.84,0,2.81)
export const skiff:Pose={...shipPoint(-86.52,27.18),y:-1.65,yaw:-Math.PI*.518}
export const flightPad=position(-71.11,0,1,Math.PI*.5)
export const flightDoor=position(-68.33,2.56,1,Math.PI*.25)
export const skyPool=position(69.63,0,1)
export type Fitting={x:number,z:number,floor:number,w:number,d:number,h:number,style:'winch'|'bitt'|'lazy'|'plant'|'spar'|'parasol'|'ring'|'brace'|'sofa'}
export const fittings:Fitting[]=[]
function fit(style:Fitting['style'],x:number,z:number,floor:number,w:number,d:number,h:number){
 fittings.push({style,x,z,floor,w,d,h})
}
for(const s of [-1,1]){
 for(const x of [81.821,88.891])fit('winch',x,6.335*s,0,3.12,3.219,1.547)
 for(const x of [-86.45,76.47,91.431])fit('bitt',x,9.374*s,0,2.523,1.241,.911)
 for(const x of [-77.333,72.16])fit('brace',x,12.96*s,0,1.036,1.231,5.84)
 for(const x of [-54,54])fit('brace',x,6.54*s,1,1.127,.651,5.81)
 for(const x of [64.669,67.748,72.11,75.184]){
  fit('lazy',x,12.164*s,1,1.113,3.123,.827)
 }
 for(const x of [66.139,73.643])fit('parasol',x,12.79*s,1,.551,.551,3.014)
 for(const k of [-1,1]){
  for(const x of [26.382,41.561,60.27])fit('ring',x*k,s*20.97,0,1.389,.361,1.819)
  for(const x of [21.564,54.13])fit('plant',x*k,s*3.537,0,1.269,1.294,1.56)
  for(const x of [20.833,61.269])fit('plant',x*k,s*7.087,1,1.474,1.496,1.666)
  fit('plant',15.592*k,7.15*s,2,1.571,1.571,1.7)
  fit('plant',10.702*k,11.729*s,1,1.186,1.21,1.16)
 }
 for(const x of [-79.941,76.771])fit('sofa',x,s*5.392,0,4.681,1.546,1.089)
}
fit('spar',100.173,0,0,.601,.601,14.85)
fit('spar',-92.478,0,0,.601,.601,13.71)
export const gang={start:884,end:925.49,w:9.826}
export const terminal=[-1,1].flatMap(s=>[
 {u:s*5.904,z:882.19,w:.865,d:1.23,h:7.23,kind:'arch'},
 {u:s*8.92,z:875.78,w:4.36,d:2.85,h:3.71,kind:'desk'},
 {u:s*15.547,z:875.78,w:3.84,d:3.84,h:1,kind:'tree'},
 {u:s*25.832,z:875.78,w:3.84,d:3.84,h:1,kind:'tree'},
 {u:s*34.225,z:875.78,w:3.84,d:3.84,h:1,kind:'tree'},
 {u:s*20.821,z:875.78,w:4.67,d:1.75,h:1.14,kind:'seat'},
 {u:s*29.964,z:875.78,w:3.5,d:1.75,h:1.14,kind:'seat'},
 {u:s*10.281,z:882.469,w:.636,d:.632,h:9.13,kind:'banner'},
 {u:s*21.32,z:882.469,w:.636,d:.632,h:9.13,kind:'banner'},
 {u:s*32.244,z:882.469,w:.636,d:.632,h:9.13,kind:'banner'}
])
export const gangHeight=(z:number)=>lerp(.14,decks[0],clamp((z-gang.start)/(gang.end-gang.start)))
export const hull:[number,number][]=[
 [-94.6,10.94],[-93.74,14.33],[-91.31,17.79],[-87.41,20.13],[-81.02,21.351],[-69,21.6],
 [-24,21.6],[20,21.6],[58,21.6],[70,21.06],[78,19.54],[83.6,18.018],[89,15.6],[94.85,12.376],[99,8.98],[102.84,4.21],[105.4,.38]
]
export function beam(u:number){
 if(u<hull[0][0])return -1
 for(let i=1;i<hull.length;i++){
  const [x,w]=hull[i]
  if(x>=u){
   const [a,r]=hull[i-1]
   return lerp(r,w,(u-a)/(x-a))
  }
 }
 return -1
}
export const opening={w:20.56,d:8.48}
export const stairA={from:7.06,to:opening.w,z:0,width:5.44}
export const stairB={from:27.32,to:40.82,z:10.69,width:3.64}
export type Ladder={from:number,to:number,z:number,width:number,level:number,sign:number}
export const flights:Ladder[]=[]
for(const s of [-1,1]){
 flights.push({...stairA,level:0,sign:s})
 for(const t of [-1,1])flights.push({...stairB,z:stairB.z*t,level:1,sign:s})
}
export const widthB=(u:number)=>abs(u)<=83?min(18.45,beam(u)-1.112,18.45-.261*max(0,abs(u)-72)):0
export const widthC=(u:number)=>u>=-58.5&&u<=64.5?min(14.31,14.31-.33*max(0,u-58,-u-52)):0
export const deckWidth=(u:number,k:number)=>k===0?beam(u):k===1?widthB(u):widthC(u)
// Pairs of trapezia, split along the vessel's centre line. Leave genuine
// headroom above every flight for the avatar, shoulder camera and sensors.
export type Slab={k:number,a:number,b:number,inner:number,m:number,n:number}
export const plates:Slab[]=[]
for(const [k,breaks] of [hull.map(([u])=>u),[-83,-72,-opening.w,opening.w,72,83],
 [-58.5,-52,-stairB.to,-stairB.from,stairB.from,stairB.to,58,64.5]].entries()){
 for(let i=1;i<breaks.length;i++){
  const a=breaks[i-1],b=breaks[i],u=abs(a+b)*.5
  let inner=k===1&&u<opening.w?opening.d:0
  if(k===2&&u>stairB.from&&u<stairB.to){
   const p=stairB.z-stairB.width*.5
   plates.push({k,a,b,inner,m:p,n:p})
   inner=p+stairB.width
  }
  plates.push({k,a,b,inner,m:deckWidth(a,k),n:deckWidth(b,k)})
 }
}
export const stairHeight=(s:Ladder,t:number)=>decks[s.level]+6*clamp(t)
export const underStairs=(u:number,v:number,s:Ladder)=>u*s.sign>=s.from&&u*s.sign<=s.to&&abs(v-s.z)<s.width/2
export const basin={x:69.63,z:0,w:14.6,d:16.22}
export const afloat=(p:P&{y:number})=>abs(p.y-decks[1])<.35&&abs(p.x-skyPool.x)<basin.w*.5-.41&&abs(p.z-skyPool.z)<basin.d*.5-.41

export type Finish='brass'|'cabin'|'window'|'teak'|'suede'|'screen'|'marble'|'velvet'|'rail'|'panel'|'lacquer'
export type RoomPart={x:number,z:number,w:number,d:number,floor:number,h:number,finish:Finish,id:number}
export const partitions:RoomPart[]=[]
export const registry:RoomPart[][]=[[],[],[]]
export function wall(floor:number,x:number,z:number,w:number,d:number,finish:Finish,h=5.66){
 const part={x,z,w,d,floor,h,finish,id:partitions.length}
 partitions.push(part);registry[floor].push(part)
 return part
}
export type Portal={x:number,z:number,width:number,turn:boolean,floor:number,height:number}
export const doors:Portal[]=[]
function entrance(floor:number,x:number,z:number,length:number,turn:boolean,width:number,finish:Finish){
 const d=(length-width)/2,u=(length+width)/4
 for(const s of [-1,1]){
  if(turn)wall(floor,x,z+s*u,.23,d,finish)
  else wall(floor,x+s*u,z,d,.23,finish)
 }
 doors.push({x,z,turn,width,floor,height:floor===0&&length>30?4.77:3.72})
}
for(const s of [-1,1]){
 entrance(0,0,s*12.65,49.92,false,8.62,'window')
 for(const u of [-51.47,-33.79,33.79,51.47]){
  const a=abs(u)<40
  entrance(0,u,3.81*s,17.68,false,4.16,a?'teak':'cabin')
  if(a)entrance(0,u,12.65*s,17.68,false,4.47,'window')
  else wall(0,u,12.65*s,17.68,.24,'cabin')
 }
 for(const u of [-60.31,-42.63,-24.95,24.95,42.63,60.31])wall(0,u,8.23*s,.23,8.84,'teak')
 for(const u of [-49,-32.76,32.76,49])entrance(1,u,6.79*s,16.24,false,4.31,'window')
 entrance(1,0,12.65*s,49.36,false,6.23,'window')
 entrance(2,0,s*8.71,27.33,false,7.85,'window')
 entrance(2,53.04,s*8.813,15.38,false,3.76,'window')
}
for(const side of [-1,1]){
 for(const u of [24.64,40.88,57.12])entrance(1,side*u,0,13.58,true,5.13,'teak')
 entrance(2,side*13.665,0,17.42,true,5.97,'window')
}
entrance(2,45.35,0,17.63,true,5.32,'panel')
wall(2,60.73,0,.36,17.63,'window')
export const stacks=[-40.32,-23.73]
for(const x of stacks)wall(2,x,0,8.04,8.31,'lacquer',2.24)
export const pilasters=[-1,1].flatMap(sign=>[-20.54,-5,5,20.54].map(x=>({x,z:8.46*sign})))
for(const p of pilasters)wall(0,p.x,p.z,.631,.631,'brass',11.71)
export const booths=[-1,1].flatMap(s=>[.5,1.5,2.5,3.5].map(i=>({x:(i-2)*9.18,z:10.75*s})))
for(const b of booths)wall(0,b.x,b.z,5.87,1.954,'velvet',1.264)
for(const side of [-1,1]){
 // The outer promenade, three accessible bars and an open central runway.
 wall(0,64.41,5.73*side,2.395,5.451,'suede',1.25)
 wall(0,-67.82,side*6.19,1.833,6.65,'screen',1.23)
 for(const u of [-51.45,-33.82,33.82,51.45]){
  const x=u+(u<0?-5.47:5.47)
  wall(0,x,side*8.23,2.36,5.88,'suede',1.054)
 }
 for(const u of [-49,-32.76,32.76,49])for(const dir of [-1,1]){
  wall(1,u+dir*4.93,side*4.81,4.44,2.08,'velvet',1.12)
 }
 for(const s of [-1,1])wall(2,s*8.12,side*5.97,6.71,1.83,'velvet',1.36)
 wall(2,58.32,side*4.81,1.34,4.39,'screen',1.281)
}
export function inCabin(u:number,v:number,k:number,r=.368){
 if(k===1&&abs(u+71.11)<2.12+r&&abs(v)<1.26+r)return true
 if(fittings.some(a=>a.floor===k&&abs(u-a.x)<a.w*.5+r&&abs(v-a.z)<a.d*.5+r))return true
 return registry[k].some(a=>a.h>.1&&abs(u-a.x)<a.w*.5+r&&abs(v-a.z)<a.d*.5+r)
}
// Level changes have separate entrances. Cross a stair from a landing,
// never from the air or through a stringer at the side of a flight.
export function floorUnder(u:number,v:number,h:number,r=.386){
 const z=v+berth.z
 if(z<gang.end+.65&&abs(u)<gang.w*.5-r&&z>=gang.start-3)return gangHeight(z)
 if(abs(v)>22||u< -95||u>105.44)return NaN
 const k=h>decks[2]-3?2:h>decks[1]-3?1:0
 for(const s of flights){
  if(k!==s.level&&k!==s.level+1)continue
  const a=s.sign*u
  if(a<s.from||a>s.to)continue
  const off=abs(v-s.z),w=s.width*.5
  if(off<w-r+.036){
   const y=stairHeight(s,(a-s.from)/(s.to-s.from))
   if(k===s.level||abs(y-h)<3.37)return y
  }
  if(off<w+r-.036)return NaN
 }
 if(k===1&&abs(u)<opening.w+r&&abs(v)<opening.d+r){
  if(abs(v)>stairA.width*.5-r||abs(u)<opening.w)return NaN
 }
 if(k===1&&abs(u)>83-r||k===2&&(u< -58.5+r||u>64.5-r)||k===0&&(u< -94.6+r||u>104.69-r))return NaN
 if(abs(v)>deckWidth(u,k)-r-.065||inCabin(u,v,k,r))return NaN
 return decks[k]
}
export function onLiner(p:P){
 const v=p.z-berth.z,u=p.x-berth.x
 return v< -21.19?p.z>gang.start-1.1&&abs(u)<gang.w*.5+.01:abs(v)<beam(u)+.13
}
export const inTerminal=(p:P)=>p.z>=gang.start-1.77&&p.z<gang.start&&abs(p.x-berth.x)<gang.w*.5-.36
export const aboard=(p:P&{y:number,mode:string})=>p.mode==='foot'&&onLiner(p)&&p.y<decks[2]+3.61
export function shipTransfer(p:Driver){
 if(p.mode==='boat'&&dist(p,skiff)<21)return 'board'
 if(p.mode==='heli'&&dist(p,flightPad)<11.54&&p.y>=11&&p.y<32)return 'land'
 if(!aboard(p)||p.air)return ''
 if(dist(p,aftBoat)<5.93&&abs(p.y-aftBoat.y)<1.55)return 'launch'
 if(dist(p,flightPad)<6.95&&abs(p.y-flightPad.y)<1.55)return 'lift'
 return ''
}
export function walkFloor(p:P&{y:number},x:number,z:number,r=.386){
 return floorUnder(x-berth.x,z-berth.z,p.y,r)
}
export function deckStep(p:Driver,prev:P,dt:number){
 if(!onLiner(prev)&&!inTerminal(prev))return false
 const from=walkFloor(p,prev.x,prev.z)
 if(!Number.isFinite(from)||abs(p.y-from)>3.352)return false
 // Resolve axes separately. Pressing diagonally against a bulkhead should
 // let the player feel their way around it, including while on the stairs.
 const a=walkFloor(p,p.x,prev.z)
 if(!Number.isFinite(a)||abs(a-from)>.238)p.x=prev.x
 const b=walkFloor(p,p.x,p.z)
 if(!Number.isFinite(b)||abs(b-from)>.238)p.z=prev.z
 const ground=walkFloor(p,p.x,p.z)
 p.vx=(p.x-prev.x)/dt;p.vz=(p.z-prev.z)/dt;p.speed=dist(p,prev)/dt
 if(p.air){
  p.vy-=16*dt;p.y+=p.vy*dt
  if(p.y<=ground&&p.vy<=0){p.air=false;p.vy=0;p.y=ground}
 }else p.y=ground
 p.swim=decay(p.swim,!p.air&&afloat(p)?1:0,10,dt)
 return true
}
export function roomName(p:P&{y:number}){
 const u=p.x-berth.x,v=p.z-berth.z
 if(v< -21.6)return '南岸登船桥'
 if(p.y<decks[0]+3)return abs(u)<25&&abs(v)<13?'星潮大堂':u< -60?'船尾廊台':u>60?'观潮甲板':abs(v)>13?'舷侧步道':abs(v)<4?'迎宾长廊':u< -42?'珊瑚酒吧':u<0?'回声乐室':u<42?'珊瑚套舱':'航海图室'
 if(p.y<decks[1]+3)return abs(u)<24?'星潮中庭':u< -57?'飞行甲板':u>57?'天际泳池':abs(v)>8?'环景步道':'贵宾沙龙'
 return abs(u)<14&&abs(v)<9?'玻璃舞厅':u>45&&abs(v)<9?'驾驶台':u< -17?'烟囱平台':'日光甲板'
}
type Volume=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export function shipVolumes(add:Volume){
 for(const p of terminal)add(berth.x+p.u,p.z,p.w,p.d,p.h)
 for(const p of fittings)add(berth.x+p.x,berth.z+p.z,p.w,p.d,p.h+decks[p.floor],decks[p.floor]-.08)
 add(berth.x,882.19,13.26,1.51,7.231,5.024)
 add(aftBoat.x,berth.z+22.149,2.023,.27,decks[0]+.14)
 add(aftBoat.x,berth.z+22.621,6.913,3.366,-.41)
 for(let i=1;i<hull.length;i++){
  const [a,m]=hull[i-1],[b,n]=hull[i]
  add(berth.x+(a+b)*.5,berth.z,b-a+.004,n+m,decks[0]-.19)
 }
 for(const f of partitions)if(f.h>0){
  const base=decks[f.floor]
  add(berth.x+f.x,berth.z+f.z,f.w,f.d,base+f.h,base-.11)
 }
 for(const u of stacks)add(berth.x+u,berth.z,8.61,8.31,decks[2]+13.2,decks[2]-.3)
 add(berth.x+52.86,berth.z,18.76,23.82,decks[2]+6.19,decks[2]+5.54)
 add(berth.x+49,berth.z,1.75,1.92,decks[2]+23.4,decks[2]+5.96)
 add(berth.x,berth.z,27.1,17.74,decks[2]+12.9,decks[2]+5.45)
 for(const {a,b,inner,m,n,k} of plates)if(k){
  const w=(m+n)*.5
  if(inner===0)add(berth.x+(a+b)*.5,berth.z,b-a,2*w,decks[k],decks[k]-.29)
  else for(const s of [-1,1])add(berth.x+(a+b)*.5,berth.z+s*(w+inner)*.5,b-a,w-inner,decks[k],decks[k]-.29)
 }
 for(let i=0;i<10;i++){
  const f=gang.start+(i+.5)*(gang.end-gang.start)/10
  add(berth.x,f,gang.w,(gang.end-gang.start)/10+.004,gangHeight(f)+.012)
 }
 // Bollards block vehicles without interrupting pedestrians.
 for(const u of [-4.28,-2.583,-.86,.86,2.583,4.28])add(berth.x+u,gang.start-2.38,.24,.24,.93)
}
export const berthWater=(p:P)=>p.z>883&&p.z<berth.z+27&&abs(p.x-berth.x)<112
export function shipHit(p:P,r=2){
 if(!berthWater(p))return false
 const u=p.x-berth.x
 return abs(p.z-berth.z)<max(beam(u-r),beam(u),beam(u+r))+r&&u> -94.6-r&&u<105.4+r||
  abs(u)<gang.w/2+r&&p.z>=gang.start&&p.z<=gang.end
}
