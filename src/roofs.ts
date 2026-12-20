import {Lot,lots,Volume} from './gelam'
import {at,clamp,dist2,heading,lerp,P,Pose,abs,sin,max,min} from './math'

// The builder and runner use the same pitch, ridge and projecting eaves.
// All walkable surfaces are shop lots or temporary platforms in the lanes.
export const roofRise=(l:Lot)=>l.row>=6?1.16:1.73
export const peak=(l:Lot)=>l.d*.51
export const roofEnd=(l:Lot,front:boolean)=>front?-.456:l.d+.071
export const ridges=Array.from({length:12},(_,row)=>{
 const l=lots.find(a=>a.row===row)!
 return l.x-sin(l.yaw)*peak(l)
})
const terraces=lots.map(l=>{
 const dir=-sin(l.yaw),u=l.x+dir*roofEnd(l,true),v=l.x+dir*roofEnd(l,false)
 return {l,dir,lo:min(u,v),hi:max(u,v),left:l.z-l.w/2-.024,right:l.z+l.w/2+.024}
})
export const voidLevel=-100
export function tiles(x:number,z:number){
 let top=voidLevel
 for(const q of terraces){
  if(x<q.lo||x>q.hi||z<q.left||z>q.right)continue
  const a=q.l,m=peak(a),u=(x-a.x)*q.dir,end=roofEnd(a,u<m)
  const k=1-(u-m)/(end-m)
  const y=a.h+(abs(u-m)<.162?roofRise(a)+.112:lerp(.06,roofRise(a),k))
  top=max(top,y)
 }
 return top
}
export type Board=P&{x1:number,z1:number,y:number,y1:number,w:number,yaw:number,length:number,launch:boolean}
export const boards:Board[]=[]
const deck=(a:P,b:P,y:number,y1:number,w:number,launch=false)=>{
 boards.push({...a,x1:b.x,z1:b.z,w,y,y1,yaw:heading(a,b),length:Math.sqrt(dist2(a,b)),launch})
}
const x=ridges
// Short overhangs leave an air gap at every crossing. Orange end boards
// flex upward. The green service decks bridge changes in building height.
function spring(p:P,end:P,w=3.42){
 const y=tiles(p.x,p.z)
 if(y<0)throw Error('Takeoff is not attached to a roof')
 deck(p,end,y+.084,y+.903,w,true)
}
for(const i of [0,1,4,5,6,7]){
 spring(at(x[i],-337.5),at(x[i],-343.001))
 spring(at(x[i],-352.6),at(x[i],-346.999))
}
for(const i of [6,7]){
 spring(at(x[i],-394.82),at(x[i],-390.01),4.21)
 spring(at(x[i],-373.2),at(x[i],-377.99),4.21)
 const y=14.388
 deck(at(x[i],-388.22),at(x[i],-379.78),y,y,4.12)
}
for(const axis of [672,763])for(const s of [-1,1]){
 spring(at(axis+s*8.371,-362.51),at(axis+s*2.581,-362.51),3.65)
}
for(const z of [-315.32,-363.43,-436.81]){
 for(const s of [-1,1]){
  const start=717.5+s*62.51,end=717.5+s*75.94
  deck(at(start,z),at(end,z),tiles(start,z)+.143,tiles(end,z)+.38,3.841)
 }
}
// Level the change in height where the two rows of shops meet. The fan
// sits on this deck, so a runner stopped at its foot can jump over it.
deck(at(746.95,-362.52),at(741.41,-362.52),tiles(746.95,-362.52)+.053,tiles(741.41,-362.52)+.071,4.952)
deck(at(687.94,-362.52),at(693.18,-362.52),tiles(687.94,-362.52)+.079,tiles(693.18,-362.52)+.083,4.952)
for(const side of [1,-1]){
 const a=at(717.5+side*29.76,-314.31),b=at(717.5+side*23.77,-314.31)
 deck(a,b,tiles(a.x,a.z)+.079,tiles(b.x,b.z)+.083,3.62)
}
export function boardProgress(b:Board,x:number,z:number){
 const dx=x-b.x,dz=z-b.z
 if(abs(dx)>b.length+b.w||abs(dz)>b.length+b.w)return -1
 const u=(b.x1-b.x)/b.length,v=(b.z1-b.z)/b.length
 if(abs(dx*v-dz*u)>b.w/2)return -1
 const f=(dx*u+dz*v)/b.length
 return f>=-.00001&&f<=1.00001?clamp(f):-1
}
export function surface(x:number,z:number){
 let y=tiles(x,z)
 for(const b of boards){
  const k=boardProgress(b,x,z)
  if(k>=0)y=max(y,lerp(b.y,b.y1,k))
 }
 return y
}
export function kicker(x:number,z:number,dx:number,dz:number){
 return boards.find(b=>b.launch?(b.x1-b.x)*dx+(b.z1-b.z)*dz>0&&boardProgress(b,x,z)>=0:
  b.y===b.y1&&abs(dz)>abs(dx)&&boardProgress(b,x,z)>=0)
}
export type Obstacle=P&{y:number,w:number,d:number,h:number,bar:boolean}
export const fixtures:Obstacle[]=[]
function prop(x:number,z:number,bar=false,w=4.55,d=1.19,h=1.034){
 const y=surface(x,z)
 if(y<0)throw Error('Equipment off the roof')
 fixtures.push({x,z,y,w,d,h,bar})
}
prop(x[0],-326.55)
prop(x[0],-360.68,true)
prop(x[1],-325.67,true)
prop(x[4],-325.151,true)
prop(x[4],-360.45)
prop(x[6],-333.88)
prop(x[6],-358.5,true)
prop(x[8],-416.03)
prop(x[10],-423.11,true)
prop(x[10],-409.37)
prop(x[9],-413.3,true)
prop(x[9],-429.23)
prop(x[11],-421.6,true)
prop(x[11],-405.2)
prop(x[7],-330.9,true)
prop(x[5],-320.13)
prop(x[2],-328.46)
prop(x[3],-354.35)
prop(742.15,-362.52,false,1.13,4.614,.97)
prop(692.19,-362.52,true,1.13,4.75)
export function overBox(p:Obstacle,x:number,z:number,r=.204){
 return abs(p.x-x)<p.w*.5+r&&abs(p.z-z)<p.d*.5+r
}

export type CableEnd=P&{y:number}
const anchor=(i:number,z:number)=>({x:x[i],y:surface(x[i],z),z})
export const cables=[
 {a:anchor(0,-370.48),b:anchor(1,-370.48),name:'布索拉街'},
 {a:anchor(4,-370.01),b:anchor(8,-398.04),name:'染坊后巷'},
 {a:anchor(9,-398.04),b:anchor(5,-370.01),name:'金线巷'},
 {a:anchor(2,-318.1),b:anchor(4,-316.21),name:'哈芝巷'},
 {a:anchor(3,-318.1),b:anchor(5,-314.21),name:'阿拉伯街'}
]
export const cableY=4.519
export function wire(a:CableEnd,b:CableEnd,t:number){
 return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)+cableY-4*t*(1-t)*1.489,z:lerp(a.z,b.z,t)}
}
export const stairs=[
 {x:x[0],z:-306.775,y:.19,yaw:0,landing:anchor(0,-311.348)},
 {x:x[5],z:-306.775,y:.19,yaw:0,landing:anchor(5,-311.84)},
 {x:x[4],z:-306.775,y:.19,yaw:0,landing:anchor(4,-311.84)}
]
export const nearStairs=(p:P)=>stairs.findIndex(q=>dist2(q,p)<2.99**2)
export function roofVolumes(add:Volume){
 for(const q of stairs){
  add(q.x,q.z-.469,1.054,.122,q.landing.y+1.58)
  for(const s of [-1,1])add(q.x+s*1.068,q.z-.696,.189,.184,q.landing.y)
  add(q.x,q.z-1.731,2.36,2.368,q.landing.y,q.landing.y-.29)
 }
 for(const {a,b} of cables){
  for(const q of [a,b])add(q.x,q.z,3.94,1.63,q.y+cableY+1.27,q.y+.025)
  for(let i=0;i<9;i++){
   const q=wire(a,b,(i+.5)/9)
   add(q.x,q.z,abs(a.x-b.x)/9+.103,abs(a.z-b.z)/9+.103,q.y+.237,q.y-.258)
  }
 }
 for(const q of fixtures)add(q.x,q.z,q.w,q.d,q.y+(q.bar?2.353:q.h),q.y-.042)
 for(const q of boards)if(!q.launch&&q.y===q.y1)add(q.x,(q.z+q.z1)*.5,q.w,q.length,q.y+1.33,q.y-2.36)
}
export const roofCards=[
 {...anchor(2,-313.21),title:'蓝染',message:'哈芝巷的第一家染坊，一把伞撑起三代人的雨天。'},
 {...anchor(1,-332.01),title:'制香',message:'调香师说，檀香的尾调要等到关店以后。'},
 {...anchor(3,-370.64),title:'候鸟',message:'我爬上来寻找一只风筝，等到了一队飞过海峡的雁。'},
 {...anchor(5,-331.9),title:'锦缎',message:'金线穿过布梭时，窗外的夕阳也落进织机。'},
 {...anchor(7,-314.76),title:'星图',message:'旧航海图上，一粒红点在季风里发亮。'},
 {...anchor(10,-440.19),title:'锡壶',message:'午后的第一壶奶茶，从空中划出一道弧线。'},
 {...anchor(9,-440.15),title:'风向',message:'北风送来飞机的声音，海风带着码头的汽笛。'},
 {...anchor(11,-399.24),title:'天线',message:'八张录音卡拼在一起，听见整条街在唱歌。'}
]
export const roofCount=roofCards.length
export type Gate=P&{y:number,line?:number}
const gate=(i:number,z:number,line?:number):Gate=>({...anchor(i,z),line})
export const rooftopRoutes=[
 {title:'随风漫游',sub:'随时爬楼 · 收集八张街区录音卡',name:'FREE ROAM',from:stairs[0].landing,limit:0,gold:0,pay:0,gates:[] as Gate[]},
 {title:'黄昏急件',sub:'翻过风箱，跳过后巷，沿滑索抵达街对面',name:'LAST LIGHT',from:anchor(0,-311.43),limit:85,gold:16.85,pay:880,
  gates:[gate(0,-319.4),gate(0,-333.32),gate(0,-354.44),gate(0,-370.48,0),gate(1,-356.16),gate(1,-335.83),gate(1,-312.03)]},
 {title:'高空换带',sub:'横越北巷，借检修平台完成两次连续起跳',name:'SPLICE',from:anchor(4,-312.71),limit:119,gold:30.34,pay:1620,
  gates:[gate(4,-332.13),gate(4,-354.27),gate(4,-370.01,1),gate(8,-405.1),gate(8,-436.81),gate(10,-436.81),gate(10,-414.68),
   gate(10,-396.85),{x:x[6],z:-384,y:14.388},gate(6,-370.66),gate(6,-354.32),gate(6,-337.12),gate(6,-312.4)]},
 {title:'穿城广播',sub:'从阿拉伯街出发，跨过三条长街，逆向滑过星空',name:'AIRWAVES',from:anchor(11,-440.8),limit:145,gold:33.76,pay:2050,
  gates:[gate(11,-436.81),gate(9,-436.81),gate(9,-422.1),gate(9,-398.04,2),gate(5,-362.51),gate(3,-362.51),gate(1,-362.51),
   gate(1,-370.48,0),gate(0,-362.51),gate(2,-362.51),gate(4,-362.51),gate(6,-363.43),gate(6,-354.941),gate(6,-336.8),gate(6,-312.41)]}
]
export function roofSpawn(i:number,entry=0):Pose{
 const r=rooftopRoutes[i]
 return i?{...r.from,yaw:heading(r.from,r.gates[0])}:{...(stairs[entry]||stairs[0]).landing,yaw:0}
}
export function roofId(hash:string){
 const m=/^#roofs=([0-3])$/.exec(hash)
 return m?Number(m[1]):-1
}
