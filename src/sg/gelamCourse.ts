import {at,clamp,dist2,heading,P,Pose} from '../math'
import {RidgeRunner,RidgeCourse} from '../ridgeRunner'
import {makeBoardPhysics,Obstacle,overBox,wire} from '../roofBoards'
import {roofNetwork} from '../roofNetwork'
import {slopes,tiles,terraceAt,limitsAt,fromLane,alongLane,roofAngle} from './gelamTiles'
import type {Gate} from '../roofs'

const ridge=(i:number,z:number)=>at(slopes[i].x,z)
const {boards,deck,surface,kicker}=makeBoardPhysics(tiles)
export function roofZone(p:P){
 const inside=terraceAt(p)
 if(inside>=0)return inside
 let zone=0,best=Infinity
 for(const [i,r] of slopes.entries()){
  const z=clamp(p.z,r.walls[0][0],r.walls[r.walls.length-1][0])
  const {left,right}=limitsAt(r,z)
  const gap=(clamp(p.x,left,right)-p.x)**2+(p.z-z)**2
  if(gap<best){zone=i;best=gap}
 }
 return zone
}
const {join,roofPath}=roofNetwork(roofZone)
const launch=(q:P,t:P,w=3.76)=>{
 const y=tiles(q.x,q.z)
 if(y<0)throw Error('Detached springboard')
 deck(q,t,y+.041,y+.862,w,true)
}
const span=(i:number,j:number,z:number)=>{
 const p=ridge(i,z),q=ridge(j,z)
 deck(p,q,tiles(p.x,z)+.037,tiles(q.x,z)+.053,3.944)
 join(p,q,'栈桥')
}
function along(i:number,j:number,z:number,w=2.375){
 const a=ridge(i,z-7.68),b=ridge(j,z+7.68)
 launch(a,ridge(i,z-w))
 launch(b,ridge(j,z+w))
 join(a,b,'跳板')
}
function across(i:number,j:number,x:number,z:number){
 const a=ridge(i,z),b=ridge(j,z)
 launch(a,at(x-2.42,z),4.17)
 launch(b,at(x+2.42,z),4.17)
 join(a,b,'跳板')
}
// The lane linking the parallel terraces angles towards Baghdad Street.
along(1,0,5.723,2.11)
along(3,2,4.132,2.21)
along(5,4,3.467,2.075)
along(7,6,2.087)
across(1,3,.532,-63.47)
across(7,9,72.22,-52.25)
across(4,6,39.89,22.18)
span(2,4,25.461)
span(3,5,-63.47)
span(6,8,38.79)
const mid=12.856
launch(ridge(9,-32.724),ridge(9,-26.688))
launch(ridge(8,10.157),ridge(8,4.001))
deck(ridge(10,-22.23),ridge(10,-.119),mid,mid,4.287)
join(ridge(9,-32.724),ridge(10,-17.9),'跳板')
join(ridge(8,10.157),ridge(10,-4.45),'跳板')
const fixtures:Obstacle[]=[]
function prop(i:number,z:number,bar=false,cross=0){
 const w=cross?1.08:4.51,d=cross?4.516:1.08
 const x=cross||slopes[i].x,y=surface(x,z)
 if(y<0)throw Error('Vent misses terrace')
 fixtures.push({x,z,y,w,d,h:bar?1.046:.992,bar})
}
prop(0,31);prop(1,-11.89,true);prop(3,-12.77)
prop(2,19.03,true);prop(2,47.53);prop(0,65.21,true)
prop(4,39.74);prop(5,-14.46,true);prop(5,-79.77)
prop(6,31.52,true);prop(7,-22.52);prop(7,-58.72,true)
prop(9,-42.34);prop(8,20.46,true);prop(8,59.12)
prop(11,-25.3,true);prop(11,-46.12)
prop(5,-63.47,false,14.56);prop(1,-45.37);prop(3,-75.12,true)
const anchor=(i:number,z:number)=>({...ridge(i,z),y:surface(slopes[i].x,z)})
const cables=[
 {a:anchor(1,-26.6),b:anchor(3,-26.6),name:'哈芝巷'},
 {a:anchor(7,-74.9),b:anchor(9,-74.9),name:'马士吉街'},
 {a:anchor(11,-68.68),b:anchor(9,-68.68),name:'布索拉街'},
 {a:anchor(7,-36.61),b:anchor(5,-36.61),name:'阿拉伯街'},
 {a:anchor(2,60.1),b:anchor(6,51.63),name:'美芝路西'}
]
for(const {a,b} of cables)join(a,b,'滑索')
const stairs=[0,4,8].map(i=>{
 const r=slopes[i],z=r.walls[r.walls.length-1][0]
 return {x:r.x,z:z+1.197,y:.104,yaw:0,landing:anchor(i,z-1.254)}
})
export const ladderSites=stairs.map(p=>({...fromLane(p.x,p.z+1.072),yaw:roofAngle}))
export function ladderAt(p:P){
 if(p.x<833||p.x>918||p.z< -1625||p.z> -1554)return -1
 const q=alongLane(p.x,p.z)
 return stairs.findIndex(v=>dist2(q,v)<3.01**2)
}
export function rungHit(x:number,y:number,z:number){
 if(x<834||x>916||z< -1624||z> -1557)return false
 const p=alongLane(x,z)
 return stairs.some(q=>Math.abs(p.x-q.x)<.843&&p.z<q.z-.373&&p.z>q.z-1.497&&y<q.landing.y)
}
export const roofCards=[
 {...anchor(0,49.1),title:'蓝染',message:'哈芝巷的第一家染坊，一把伞撑起三代人的雨天。'},
 {...anchor(2,70.83),title:'制香',message:'调香师说，檀香的尾调要等到关店以后。'},
 {...anchor(3,-44.18),title:'候鸟',message:'我爬上来寻找一只风筝，等到了一队飞过海峡的雁。'},
 {...anchor(4,17.16),title:'锦缎',message:'金线穿过布梭时，窗外的夕阳也落进织机。'},
 {...anchor(5,-88.4),title:'星图',message:'旧航海图上，一粒红点在季风里发亮。'},
 {...anchor(7,-83.26),title:'锡壶',message:'午后的第一壶奶茶，从空中划出一道弧线。'},
 {...anchor(9,-84.53),title:'风向',message:'北风送来飞机的声音，海风带着码头的汽笛。'},
 {...anchor(11,-10.311),title:'天线',message:'八张录音卡拼在一起，听见整条街在唱歌。'}
]

const gate=(i:number,z:number,line?:number):Gate=>({...anchor(i,z),line})
const rooftopRoutes=[
 {title:'随风漫游',sub:'随时上楼 · 找到八张街区录音卡',name:'FREE ROAM',from:stairs[0].landing,limit:0,gold:0,pay:0,gates:[] as Gate[]},
 {title:'黄昏急件',sub:'越过风箱和后巷，在布店上方滑过哈芝巷',name:'LAST LIGHT',from:anchor(0,46.79),limit:85,gold:16.85,pay:880,
  gates:[gate(0,38),gate(0,19.1),gate(1,-3.91),gate(1,-26.6,0),gate(3,-5.13),gate(2,13.55),gate(2,39.37)]},
 {title:'高空换带',sub:'跨越马士吉街，落上检修平台再起跳',name:'SPLICE',from:anchor(6,47.31),limit:119,gold:30.34,pay:1620,
  gates:[gate(6,39.76),gate(6,14.71),gate(7,-7.7),gate(7,-32),gate(7,-43.4),gate(7,-66.57),gate(7,-74.9,1),
   gate(9,-51.2),gate(9,-35.91),gate(10,-12.21),gate(8,11.2),gate(8,34.57),gate(8,52.84)]},
 {title:'穿城广播',sub:'从布索拉街出发，经两条滑索越过三条街巷',name:'AIRWAVES',from:anchor(11,-14.82),limit:145,gold:33.76,pay:2050,
  gates:[gate(11,-17.8),gate(11,-37),gate(11,-56.85),gate(11,-68.68,2),gate(9,-52.25),gate(7,-52.25),
   gate(7,-36.61,3),gate(5,-63.47),gate(3,-63.47),gate(1,-63.47),gate(1,-34),gate(1,-18.61),gate(1,-3.97),gate(0,18.83),gate(0,45.63)]}
]
function roofSpawn(i:number,entry=0):Pose{
 const r=rooftopRoutes[i]
 return i?{...r.from,yaw:heading(r.from,r.gates[0])}:{...(stairs[entry]||stairs[0]).landing,yaw:0}
}

// The closest card in a straight line may be across an alley three
// changes of roof away. Use the runner's actual path for the HUD.
// Pickups themselves always use physical proximity.
function trail(p:P,t:P){
 const path=roofPath(p,t)
 return path.reduce((d,q,i)=>d+Math.sqrt(dist2(q,path[i-1]||p)),0)
}
function closest(p:P,points:P[],already:number[]=[]){
 let best=Infinity,j=-1
 for(const [i,q] of points.entries()){
  if(already.includes(i))continue
  const k=trail(p,q)
  if(k<best){best=k;j=i}
 }
 return j
}
const exits=stairs.map(t=>t.landing)
const cardGoal=(p:P,i:number)=>roofCards[i]||exits[closest(p,exits)]
export const district={boards,cables,fixtures,kicker,overBox,roofCards,roofSpawn,rooftopRoutes,stairs,surface,wire,cardGoal,roofPath} satisfies RidgeCourse
export class Gelam extends RidgeRunner{
 constructor(track:number,cards:number[],entry=0,climb=false){super(district,track,cards,entry,climb)}
 protected nextCard(p:P){return closest(p,roofCards,this.cards)}
 get award(){return this.elapsed<=this.path.gold?'金':this.elapsed<=this.path.gold*1.38?'银':'铜'}
}
