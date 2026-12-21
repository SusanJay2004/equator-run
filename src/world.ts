import {abs,at,clamp,cos,dist,dist2,floor,heading,hypot,lerp,max,min,mix,offset,P,project,RNG,sin,smooth,TAU} from './math'
import {amberPlot,amberSolids,amberFloor} from './amberPlan'
import {insideQuay,reedWater,riverBlock,riverFloor,riverSolids} from './riverPlan'
import {atBay,fireVolumes,garageFloor,swift} from './firePlot'
import {eastVolumes,eastFloor,throughLane} from './eastLots'
import {eastSpan,eastStreets,eastSurface,eastX,inEast} from './katong'
import {bendPoint,capePad,drives,islandDocks,lanes,onStar,overlap,spanY,starLand,starGate} from './star'
import {berth,pierLevel} from './jetty'
import {porchHeight,resortVolumes} from './isleLots'
import {anchored} from './roadstead'
import {pathSurface} from './paths'
import {mailboxes} from './isle'
import {ropeVolumes} from './cable'
import {counter,stalls} from './food'
import {airportVolumes} from './airfield'
import {crosswalks,orchardFront} from './streets'
import {shopVolumes,nearBoutique} from './atelier'
import {dining} from './streetLife'
import {platformVolumes} from './line'
import {deckVolumes,supertrees,crowns} from './decks'
import {profileOf} from './crown'
import {dockVolumes,galleryLand,galleryVolumes} from './lotus'
import {festiveVolumes} from './flowerLane'
import {guildVolumes,stallPitch} from './guild'
import {quayEdge,quayVolumes} from './quay'
import {railFixtures} from './rail'
import {serviceVolumes} from './serviceLots'
import {gelamVolumes} from './gelam'
import {spiralVolumes,levelSurface,towerHit} from './spiral'
import {studioVolumes} from './apartment'
import {roofVolumes} from './roofs'
import {shipVolumes} from './liner'
import {wildVolumes} from './habitats'
import {neighbourhoodVolumes} from './residents'
export {garages} from './serviceLots'
export {stations} from './rail'
export {supertrees} from './decks'
export const X=[-900,-705,-520,-350,-175,0,200,400,610,825,1020]
export const Z=[-820,-635,-465,-290,-110,90,275,465,670,855]
export const BAY={left:-148,right:583,top:-83,bottom:438}
export const island={left:-929,right:1049,top:-849,bottom:884}
export const ROAD=10, SIDE=16
export const CROSS_A=at(-175,275), CROSS_B=at(200,-110)
// The diagonal merge needs more space than an orthogonal junction. A parapet
// 10 m into the deck would cut across the through lanes on the waterfront.
export const bayShoulder=28.1
export const docks=[
 {name:'浮尔顿码头',land:at(-158,90),sea:at(-130,90),yaw:Math.PI/2},
 {name:'金沙码头',land:at(400,-93),sea:at(400,-65),yaw:Math.PI},
 {name:'海堤码头',land:at(598,275),sea:at(564,275),yaw:-Math.PI/2},
 {name:'南岸码头',land:at(200,449),sea:at(200,420),yaw:0},
 {name:'樟宜游艇会',land:at(1035,-290),sea:at(1066,-290),yaw:Math.PI/2},
 {name:'西港渡口',land:at(-914,670),sea:at(-947,670),yaw:-Math.PI/2},
 ...islandDocks
]
export const helipads=[at(934,-723),at(-810,763),at(512,758),capePad]
export const ramps=[
 {x:513,z:470,yaw:Math.PI/2},{x:-895,z:-390,yaw:0},{x:829,z:-220,yaw:Math.PI},
 {x:-355,z:38,yaw:0},{x:30,z:-815,yaw:Math.PI/2},{x:-784,z:666,yaw:-Math.PI/2}
]
export const trapSites=[at(-705,382),at(200,-576),at(944,465),at(-110,-290),at(610,164),at(-520,790)]
export type District='bay'|'chinatown'|'cbd'|'airport'|'port'|'orchard'|'estate'|'gardens'|'coast'|'ocean'|'causeway'|'india'|'gelam'|'star'|'katong'|'joo'|'beach'
export const districtNames:Record<District,[string,string]>={
 beach:['美芝路','BEACH ROAD'],
 katong:['加东','KATONG'],joo:['如切','JOO CHIAT'],
 star:['星沙岛','STAR SAND ISLAND'],
 gelam:['甘榜格南','KAMPONG GELAM'],
 bay:['滨海湾','MARINA BAY'],chinatown:['牛车水','CHINATOWN'],cbd:['莱佛士坊','RAFFLES PLACE'],airport:['樟宜空港','CHANGI AIRFIELD'],port:['丹戎港区','TANJONG PORT'],orchard:['乌节路','ORCHARD ROAD'],estate:['大巴窑','TOA PAYOH'],gardens:['滨海湾花园','BAY GARDENS'],coast:['东海岸','EAST COAST'],ocean:['新加坡海峡','SINGAPORE STRAIT'],causeway:['环岛高架','ISLAND EXPRESSWAY'],india:['小印度','LITTLE INDIA']
}
export function district(x:number,z:number):District{
 if(x>=eastX&&inEast(x,z))return z<269&&x<2003?'joo':'katong'
 if(z>=1206&&onStar(x,z))return 'star'
 if(x<island.left||x>island.right||z<island.top||z>island.bottom)return 'causeway'
 if(z< -465&&x>=610)return 'airport'
 if(z< -290&&x>=610&&x<=829)return 'gelam'
 if(z< -290&&x>829)return 'beach'
 if(z>274&&x< -705)return 'port'
 if(x>=610&&z>=-290&&z<90)return 'gardens'
 if(x>610&&z>=90||x>200&&z>=465)return 'coast'
 if(x< -175&&z>275||z>465&&x<=200)return 'cbd'
 if(x< -175&&z> -290)return 'chinatown'
 if(z< -635)return 'estate'
 if(x>0&&z< -290)return 'india'
 if(z< -290)return 'orchard'
 return 'bay'
}
export function water(x:number,z:number){
 if(reedWater(x,z))return true
 if(x>=eastX&&inEast(x,z))return false
 if(z>=1206)return !onStar(x,z)
 return x<island.left||x>island.right||z<island.top||z>island.bottom||
   x>BAY.left&&x<BAY.right&&z>BAY.top&&z<BAY.bottom&&!galleryLand(x,z)&&(x>=-123||x>quayEdge(z))||
   x>=BAY.right&&z>122&&z<245
}
export type Node=P & {id:number,links:Edge[],signal:boolean}
export type Edge={a:Node,b:Node,length:number,yaw:number,kind:0|1|2|3|4|5|6|7, // street, bay, express, strait, island, coastal, east high and low
  from:number,to:number}
export function other(e:Edge,n:Node){return e.a===n?e.b:e.a}
export function height(e:Edge,t:number){
 const u=lerp(e.from,e.to,t)
 if(e.kind===1)return 10.8*sin(Math.PI*u)**2
 if(e.kind===2)return 13*smooth(0,.12,min(u,1-u))+3*sin(TAU*u)**2
 if(e.kind===6||e.kind===7)return eastSpan(t,e.kind===6)
 if(e.kind===4)return spanY(lerp(e.a.z,e.b.z,t))
 // The cross street owns the first and last ten metres of the deck.
 // Keep the ramp tangent to it throughout the junction.
 if(e.kind===3)return 5.4*sin(Math.PI*u)**2*smooth(10,24,e.length*min(u,1-u))
 return 0
}
export function signal(x:number,z:number,t:number){return (t+(x+1200)*.012+(z+960)*.007)%22}
export function green(n:Node,e:Edge,t:number){if(!n.signal)return true;const phase=signal(n.x,n.z,t);return abs(e.b.z-e.a.z)>abs(e.b.x-e.a.x)?phase<10:phase>11&&phase<21}
function cubic(a:P,b:P,c:P,d:P,t:number){
 const p=mix(a,b,t),q=mix(b,c,t),r=mix(c,d,t)
 return mix(mix(p,q,t),mix(q,r,t),t)
}
export class RoadNetwork {
 nodes:Node[]=[]
 edges:Edge[]=[]
 bridge!:Edge
 curves:Edge[][]=[]
 private costs:number[][]=[]
 private next:number[][]=[]
 private grid=new Map<number,Edge[]>()
 private node(p:P):Node{
  let n=this.nodes.find(n=>dist2(p,n)<.01)
  if(!n){n={...p,id:this.nodes.length,links:[],signal:false};this.nodes.push(n)}
  return n
 }
 private edge(a:P,b:P,kind:Edge['kind']=0,from=0,to=1){
  const e:Edge={a:this.node(a),b:this.node(b),length:dist(a,b),yaw:heading(a,b),kind,from,to}
  this.edges.push(e);e.a.links.push(e);e.b.links.push(e)
  fillGrid(this.grid,min(a.x,b.x)-20,min(a.z,b.z)-20,max(a.x,b.x)+20,max(a.z,b.z)+20,e)
  return e
 }
 private curve(points:P[]){
  const pts:P[]=[points[0]]
  for(let i=0;i<points.length-1;i+=3)for(let j=1;j<=24;j++)pts.push(cubic(points[i],points[i+1],points[i+2],points[i+3],j/24))
  let len=0
  const ds=pts.map((p,i)=>{if(i)len+=dist(p,pts[i-1]);return len})
  const curve:Edge[]=[]
  for(let i=1;i<pts.length;i++)curve.push(this.edge(pts[i-1],pts[i],2,ds[i-1]/len,ds[i]/len))
  this.curves.push(curve)
 }
 constructor(){
  for(let i=0;i<X.length;i++)for(let j=0;j<Z.length;j++){
   const x=X[i],z=Z[j],p=at(x,z)
   if(i&&!(z>-110&&z<465&&x> -175&&x<=610))this.edge(at(X[i-1],z),p)
   if(j&&!(x> -175&&x<610&&z> -110&&z<=465))this.edge(at(x,Z[j-1]),p,x>=610&&z===275?3:0)
  }
  this.bridge=this.edge(CROSS_A,CROSS_B,1)
  this.curve([at(-520,855),at(-520,1130),at(-130,1080),at(205,1000),at(576,910),at(834,1170),at(1115,881),at(1259,732),at(1190,465),at(1020,465)])
  this.curve([at(-900,465),at(-1200,465),at(-1070,108),at(-1110,-225),at(-1150,-560),at(-1180,-1010),at(-726,-1010),at(-425,-1010),at(-350,-956),at(-350,-820)])
  this.curve([at(200,-820),at(200,-1108),at(588,-915),at(900,-1024),at(1210,-1132),at(1356,-290),at(1020,-290)])
  // Append the island after the original expressways. The mainland edge
  // order is stable for time trials and older saves.
  this.edge(at(610,855),starGate,4)
  for(const z of [starGate.z,1730])for(let i=1;i<drives.length;i++)this.edge(at(drives[i-1],z),at(drives[i],z))
  for(const x of lanes)this.edge(at(x,starGate.z),at(x,1730))
  for(const s of [-1,1])for(let j=0;j<14;j++)this.edge(bendPoint(s,j/14),bendPoint(s,(j+1)/14),5,j/14,(j+1)/14)
  eastStreets((a,b,k)=>this.edge(a,b,k))
  for(const n of this.nodes)n.signal=n.links.length>=3&&!n.links.some(e=>e.kind===1||e.kind===2)
  const m=this.nodes.length
  for(let i=0;i<m;i++){this.costs[i]=new Array(m).fill(Infinity);this.next[i]=new Array(m).fill(-1);this.costs[i][i]=0}
  for(const e of this.edges){
   const i=e.a.id,j=e.b.id
   this.costs[i][j]=this.costs[j][i]=e.length
   this.next[i][j]=j;this.next[j][i]=i
  }
  // Static all-pairs routes allow the police and HUD to share the exact same roads.
  for(let k=0;k<m;k++)for(let i=0;i<m;i++){
   const row=this.costs[i],via=this.costs[k],d=row[k]
   if(!isFinite(d))continue
   for(let j=0;j<m;j++)if(row[j]>d+via[j]){
    row[j]=d+via[j];this.next[i][j]=this.next[i][k]
   }
  }
 }
 near(p:P){return this.grid.get(cell(p.x,p.z))||[]}
 nearest(p:P&{y?:number},local=false){
  let d=Infinity,t=0,e=this.edges[0]
  const arr=local?this.near(p):this.edges
  // Two disconnected ribbons overlap on the chart. Only reject the other
  // level when height is known; a map pin still selects the nearest line.
  const level=overlap(p.x,p.z)?p.y:undefined
  for(const a of arr){
   const u=project(p,a.a,a.b),x=lerp(a.a.x,a.b.x,u),z=lerp(a.a.z,a.b.z,u)
   const dd=(p.x-x)**2+(p.z-z)**2
   if(dd<d){
    if(level!==undefined&&level<24&&dd<40**2&&(
      a.kind===2&&level<9.7&&abs(p.x-610)<14.1||
      a.kind===4&&level>=9.7&&p.z>979&&p.z<1061))continue
    d=dd;t=u;e=a
   }
  }
  return {e,t,p:mix(e.a,e.b,t),d:Math.sqrt(d),y:height(e,t)}
 }
 route(p:P,q:P){
  if(p.x>=eastX||q.x>=eastX){
   const side=throughLane(p,q,(v,u)=>this.trunkRoute(v,u))
   if(side)return side
  }
  return this.trunkRoute(p,q)
 }
 private trunkRoute(p:P,q:P){
  const a=this.nearest(p),b=this.nearest(q)
  const ps:P[]=[p,a.p]
  if(a.e!==b.e){
   let best=Infinity,start=a.e.a,end=b.e.a
   for(const s of [a.e.a,a.e.b])for(const t of [b.e.a,b.e.b]){
    const d=dist(a.p,s)+this.costs[s.id][t.id]+dist(t,b.p)
    if(d<best){start=s;end=t;best=d}
   }
   ps.push(start)
   for(let i=0;i<this.nodes.length&&start!==end;i++){
    start=this.nodes[this.next[start.id][end.id]]
    if(!start)break
    ps.push(start)
   }
  }
  ps.push(b.p,q)
  return ps.filter((p,i)=>!i||dist2(p,ps[i-1])>1)
 }
}
function cell(x:number,z:number){return floor(x/64)*256+floor(z/64)}
function fillGrid<T>(grid:Map<number,T[]>,x1:number,z1:number,x2:number,z2:number,value:T){
 for(let x=floor(x1/64);x<=floor(x2/64);x++)for(let z=floor(z1/64);z<=floor(z2/64);z++){
  const key=x*256+z
  if(!grid.has(key))grid.set(key,[])
  grid.get(key)!.push(value)
 }
}
export type Style='glass'|'hotel'|'shophouse'|'hdb'|'shed'|'mall'|'container'|'landmark'
export type Building=P & {w:number,d:number,h:number,style:Style,seed:number,side:number,clearance?:number,unit?:number}
export type Block=P & {w:number,d:number,zone:District,park:boolean,seed:number}
export const hotelX=[250,342,458]
export const wheel=at(724,4)
export const liftCenter=(b:Building)=>at(b.x+b.w*.234,b.z)
export function pillars(b:Building){
 const points:P[]=[]
 for(const k of [-1,1])for(let i=0;i<=6;i++)points.push(at(b.x+(b.w-1.47)*(i/6-.5),b.z+k*(b.d/2-.72)))
 return points
}
export class World{
 road=new RoadNetwork()
 readonly restingEngine:Building
 blocks:Block[]=[]
 buildings:Building[]=[]
 private grid=new Map<number,Building[]>()
 private units=0
 private seed=new RNG(61683)
 private building(x:number,z:number,w:number,d:number,h:number,style:Style,side=0){
  const b:Building={x,z,w,d,h,style,side,seed:this.seed.int(1e7)+1}
  // Keep the old random draws so other blocks, including the
  // apartments, retain their seeds and the same fixture locations.
  if(x> -159&&x< -16&&z> -274&&z< -126||amberPlot(b))return
  if(style==='hdb'){
   b.clearance=4.1;b.unit=this.units++
   const core=liftCenter(b)
   this.fixture(core.x,core.z,7.2,7.5,5)
   for(const p of pillars(b))this.fixture(p.x,p.z,.79,.79,4.23)
  }else if(style==='glass'||style==='hotel'||style==='mall'){
   this.fixture(x,z,w+.89,d+.89,6.13)
   if(h>71&&district(x,z)==='cbd'){
    const roof=profileOf(h,b.seed)
    this.fixture(x,z,w*.84,d*.84,h+roof.shell,h-.7)
    if(roof.mast)this.fixture(x,z,1.528,1.528,roof.top,h+roof.shell-1.02)
   }
   const s=z< -465?1:-1
   if(orchardFront(b,s===1?2:0))this.fixture(x,z+s*d*.5,w+.44,1.69,13.2)
  }
  this.buildings.push(b)
  fillGrid(this.grid,x-w/2-7,z-d/2-7,x+w/2+7,z+d/2+7,b)
 }
 private fixture(x:number,z:number,w:number,d:number,h:number,clearance?:number){
  const b:Building={x,z,w,d,h,style:'landmark',seed:0,side:0,clearance}
  fillGrid(this.grid,x-w/2-7,z-d/2-7,x+w/2+7,z+d/2+7,b)
  return b
 }
 constructor(){
  const rng=this.seed
  for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
   const x=(X[i-1]+X[i])/2,z=(Z[j-1]+Z[j])/2,w=X[i]-X[i-1]-SIDE*2,d=Z[j]-Z[j-1]-SIDE*2
   if(water(x,z)&&!riverBlock({x,z}))continue
   const zone=district(x,z)
   const special=(j===4&&i>=6)||(j===5&&i===9)||helipads.some(p=>abs(p.x-x)<w/2&&abs(p.z-z)<d/2)
   const park=special||zone==='gardens'||(zone==='coast'&&rng.chance(.45))||zone==='airport'||rng.chance(.065)
   const block={x,z,w,d,zone,park,seed:rng.int(9e6)+1}
   this.blocks.push(block)
   if(park)continue
   if(zone==='gelam'){
    // Reserve the old block's two samples per lot. Save files, races and
    // recorded trajectories in the other districts keep their exact layout.
    for(let i=0;i<2*(12*2+5*2+1);i++)rng.next()
    continue
   }
   if(zone==='chinatown'||zone==='india'||zone==='beach'){
    for(const side of [0,1,2,3]){
     const turn=side%2===1,span=turn?d-53:w-6,n=Math.floor(span/13),step=span/n
     for(let k=0;k<n;k++){
      if(k===floor(n/2)&&n>5)continue
      const p=offset(block,side*Math.PI/2,(turn?w:d)/2-13,(k+.5)*step-span/2)
      this.building(p.x,p.z,turn?20:step-.15,turn?step-.15:20,10+3.6*rng.int(3),'shophouse',side)
     }
    }
    this.building(x,z,w*.37,d*.34,rng.range(10,30),'mall')
   }else if(zone==='port'){
    for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++){
     if(rng.chance(.18))continue
     this.building(x+r*24,z+c*25,15,13,rng.range(4,14),'container')
    }
   }else if(zone==='estate'||zone==='coast'){
    for(const dx of [-1,1])for(const dz of [-1,1])
     this.building(x+dx*w*.28,z+dz*d*.28,w*.38,24,31+rng.int(10)*3.3,'hdb')
   }else{
    const tall=zone==='cbd',medium=zone==='orchard'
    for(const dx of [-1,1])for(const dz of [-1,1]){
     const bw=rng.range(.27,.43)*w,bd=rng.range(.26,.42)*d
     let h=tall?rng.range(55,203):medium?rng.range(24,108):rng.range(28,136)
     if(rng.chance(.24))h=rng.range(13,29)
     if(i===5&&j===7&&dx===1&&dz===1)h=244
     this.building(x+dx*w*.26,z+dz*d*.26,bw,bd,h,h<31?'mall':rng.chance(.65)?'glass':'hotel')
    }
   }
  }
  for(const x of hotelX)this.building(x,-192,75,61,173,'landmark')
  supertrees.forEach((p,i)=>this.building(p.x,p.z,8,8,crowns[i],'landmark'))
  deckVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  this.building(wheel.x,wheel.z,58,15,12,'landmark')
  galleryVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  quayVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  railFixtures((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  shopVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  dockVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  for(const z of [-689,-760])this.building(727,z,96,49,18,'shed')
  airportVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  platformVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  festiveVolumes(this.buildings,(x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  guildVolumes((x,z,w,d,h,clearance)=>this.fixture(x,z,w,d,h,clearance))
  for(const x of crosswalks)this.fixture(x,-465,7.82,62.5,14.91,8.44)
  this.building(875,-538,20,20,64,'landmark')
  for(const stall of stalls){
   const q=counter(stall),side=abs(cos(stall.yaw))<.5
   this.building(q.x,q.z,side?4.5:8.74,side?8.74:4.5,4.5,'landmark')
  }
  for(const i of [-3,-2,-1,1,2,3]){
   this.building(-493.9,-10+i*stallPitch,4.5,8.74,4.5,'landmark')
  }
  for(const q of dining)if(!q.quay)this.fixture(q.x,q.z,2.084,2.084,1.192)
  serviceVolumes(this.fixture.bind(this))
  gelamVolumes(this.fixture.bind(this))
  spiralVolumes(this.fixture.bind(this))
  ropeVolumes(this.fixture.bind(this))
  anchored(this.fixture.bind(this))
  resortVolumes(this.fixture.bind(this))
  for(const p of mailboxes)this.fixture(p.x,p.z,1.01,1.01,p.y+2.168)
  studioVolumes(this.fixture.bind(this))
  roofVolumes(this.fixture.bind(this))
  shipVolumes(this.fixture.bind(this))
  wildVolumes(this.fixture.bind(this))
  neighbourhoodVolumes(this.blocks,this.buildings,this.fixture.bind(this))
  eastVolumes(this.fixture.bind(this))
  fireVolumes(this.fixture.bind(this))
  riverSolids(this.fixture.bind(this))
  amberSolids(this.fixture.bind(this))
  this.restingEngine=this.fixture(swift.x,swift.z,2.6,10.03,4.59)
 }
 near(p:P){return this.grid.get(cell(p.x,p.z))||[]}
 inside(p:P,r=1,y=0){return towerHit(p,r,y)||this.near(p).some(b=>b.h>y&&(!b.clearance||y+1.94>b.clearance)&&abs(b.x-p.x)<b.w*.5+r&&abs(b.z-p.z)<b.d*.5+r)}
 canStand(p:P,r=.6){return (!water(p.x,p.z)||berth(p.x,p.z)||this.road.nearest(p,true).d<ROAD-r)&&!this.inside(p,r)}
 ground(p:P,y?:number){
  const deck=levelSurface(p,y??(p as P & {y?:number}).y)
  if(deck!==undefined)return deck
  if(p.x>626&&p.x<809&&p.z> -449&&p.z< -306)return .19
  if(nearBoutique(p))return .183
  if(atBay(p))return garageFloor
  if(insideQuay(p))return riverFloor(p)
  if(amberPlot(p))return amberFloor(p,y??(p as P & {y?:number}).y)
  if(abs(p.x+499)<10&&abs(p.z+10)<39.5)return .223
  if(p.x> -164.8&&p.x< -148&&(abs(p.z)<75||abs(p.z-160)<56))return .173
  const a=this.road.nearest(y!==undefined&&overlap(p.x,p.z)?{x:p.x,z:p.z,y}:p,true)
  if(a.d<ROAD+1&&a.e.kind)return a.y
  if(p.x>=eastX&&inEast(p.x,p.z))return a.d<ROAD?0:eastFloor(p)??eastSurface(p)
  if(p.z>1800&&berth(p.x,p.z))return pierLevel(p.z)
  if(p.z>=1206&&a.d>ROAD&&onStar(p.x,p.z))return pathSurface(p)?starLand(p.x,p.z)+.054:porchHeight(p,starLand(p.x,p.z))
  return a.d>ROAD&&!water(p.x,p.z)?.14:0
 }
}
export function roadPose(e:Edge,t:number,forward=true,lane=2.55){
 const yaw=forward?e.yaw:e.yaw+Math.PI
 const u=forward?t:1-t
 return {...offset(mix(e.a,e.b,u),yaw,0,-lane),yaw,y:height(e,u)}
}
export const spawn=(w:World)=>roadPose(w.road.bridge,.092,true,2.58)
