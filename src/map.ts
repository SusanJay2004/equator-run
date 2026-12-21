import {abs,at,clamp,cos,dist,dist2,heading,max,min,mix,offset,P,sin,TAU} from './math'
import {World,water,island,BAY,hotelX,supertrees,wheel} from './world'
import {Game,PointOfInterest} from './game'
import {terminal,tip,slip,headWidth,dockWidth} from './jetty'
import {followLine} from './raceTrace'
import {streetFootprints} from './eastLots'
import {destinations,mallInk} from './amberVisit'
import {amberPlot,amber,deckOf} from './amberPlan'
import {basin,bridges as footbridges,godowns,tavern,mansion} from './riverPlan'
import {eastX,koonZ,precincts,sunrise} from './katong'
import {skiPort,stuntLoop} from './regatta'
import {hotSpots,runways} from './wingRoutes'
import {plunge,reef,lantern} from './terraces'
import {contours,contourX,beachLine,south as southBeach,hillocks,starSeaLimit} from './star'
import {fleet} from './roadstead'
import {promenade} from './paths'
import {court,resortAxis,shacks,islets,shopfronts,stands,plaza} from './isleLots'
import {mailboxes,stampBit} from './isle'
import {cableMap} from './cable'
import {bySpiral} from './club'
import {marketZoom,floorGuide,doorSigns} from './eastRadar'
import {garageRadar} from './garageRadar'
import {watchRadar} from './watchHud'
import {badges,Member} from './link'
import {linePoints} from './line'
import {masjid,lots,lotBounds} from './gelam'
import {bridges,roof,pool} from './decks'
import {berth,gang,hull,flightPad,skyPool,skiff} from './liner'
const ink='#0a1c29',waterColor='#0b3040',route='#ffb64e',active='#6ef3d3'
type Ctx=CanvasRenderingContext2D
const pois:Record<string,[string,string]>={
 amber:['金','#ffbf64'],quay:['河','#ffcf73'],ember:['消','#ff8961'],katong:['东','#71e4cf'],star:['岛','#ffcb75'],
 bus:['B','#c5f053'],
 spiral:['P','#74ffe1'],home:['家','#95ebca'],dragon:['龙','#ff8d4d'],chess:['棋','#ffce91'],wild:['影','#bde779'],
 cab:['T','#ffc447'],
 liner:['船','#ffdb96'],gelam:['巷','#ff986d'],roofs:['⇧','#5fffd2'],
 lift:['↑','#e3abff'],
 gallery:['展','#ffbea3'],bay:['演','#fc96be'],spar:['拳','#ff805e'],shop:['衣','#ffbd73'],
 garage:['G','#ff8660'],heli:['H','#e5e6ff'],tape:['♫','#ffcd68'],metro:['M','#f77287'],race:['⚑','#ff785a'],dock:['⚓','#73d8ff'],trap:['»','#ad93fa'],view:['◎','#a8dae3'],food:['食','#f7b06c'],hoops:['球','#ff9145']
}
const labels:[number,number,string,string][]=[
 [1729,21,'如切','JOO CHIAT'],[2025,397,'加东','KATONG'],
 [109,1575,'星沙岛','STAR SAND ISLAND'],
 [717,-409,'甘榜格南','KAMPONG GELAM'],
 [-465,20,'牛车水','CHINATOWN'],[-571,-474,'乌节路','ORCHARD'],[97,214,'滨海湾','MARINA BAY'],[842,-205,'滨海湾花园','GARDENS'],[-748,556,'丹戎港区','TANJONG PORT'],
 [-208,619,'莱佛士坊','RAFFLES PLACE'],[831,546,'东海岸','EAST COAST'],[288,-439,'小印度','LITTLE INDIA'],[824,-678,'樟宜空港','CHANGI'],[-159,-726,'大巴窑','TOA PAYOH']
]
const X0=1370,Z0=1210,WIDTH=4090,HEIGHT=Z0+starSeaLimit+40
function line(ctx:Ctx,a:P,b:P,c:string,w:number){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(b.x,b.z);ctx.stroke()
}
function disc(ctx:Ctx,x:number,z:number,r:number,c:string){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,TAU);ctx.fill()
}
function arrow(ctx:Ctx,x:number,y:number,yaw:number,r:number,c:string){
 ctx.save();ctx.translate(x,y);ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(.764*r,.76*r);ctx.lineTo(0,.456*r);ctx.lineTo(-.764*r,.76*r);ctx.closePath()
 ctx.strokeStyle='#081820';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=c;ctx.fill();ctx.restore()
}
function path(ctx:Ctx,points:P[],c:string,width:number){
 if(points.length<2)return
 ctx.beginPath();ctx.moveTo(points[0].x,points[0].z)
 for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].z)
 ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()
}
type Drag={x:number;y:number;time:number;center:P;id:number}
export class Navigator{
 private texture=document.createElement('canvas')
 private center=at(0,0);private zoom=1;private drag?:Drag
 private scale=.3;private shown:P&{yaw:number}={x:0,z:0,yaw:0}
 private width=1;private height=1
 private icons:PointOfInterest[]=[]
 private target:P|null=null
 private bg!:CanvasRenderingContext2D
 private radar!:CanvasRenderingContext2D
 private cachedGame?:Game
 private found=-1
 filter='all';selection:PointOfInterest|null=null
 remote:Member[]=[]
 onPin:(p:P,q:PointOfInterest|null)=>void=()=>{}
 constructor(public world:World,public large:HTMLCanvasElement,public small:HTMLCanvasElement){
  this.texture.width=WIDTH;this.texture.height=HEIGHT
  this.drawBase()
  this.bg=large.getContext('2d')!;this.radar=small.getContext('2d')!
  large.addEventListener('pointerdown',e=>{
   this.drag={x:e.clientX,y:e.clientY,time:performance.now(),center:this.center,id:e.pointerId};large.setPointerCapture(e.pointerId)
  })
  large.addEventListener('pointermove',e=>{
   if(!this.drag||e.pointerId!==this.drag.id)return
   this.center=at(this.drag.center.x-(e.clientX-this.drag.x)/this.scale,this.drag.center.z-(e.clientY-this.drag.y)/this.scale)
   this.limit()
  })
  const cancel=()=>this.drag=undefined
  large.addEventListener('pointercancel',cancel)
  large.addEventListener('pointerup',e=>{
   if(!this.drag)return
   if(Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)<6){
    const r=large.getBoundingClientRect(),p=at(this.center.x+(e.clientX-r.left-this.width/2)/this.scale,this.center.z+(e.clientY-r.top-this.height/2)/this.scale)
    let best:PointOfInterest|null=null,d=22/this.scale
    for(const a of this.filtered()){const dd=dist(p,a);if(dd<d){d=dd;best=a}}
    this.selection=best
    this.onPin(best||p,best)
   }
   cancel()
  })
  large.addEventListener('wheel',e=>{
   e.preventDefault()
   const r=large.getBoundingClientRect(),x=e.clientX-r.left-this.width/2,z=e.clientY-r.top-this.height/2,a=this.zoom
   this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.0012),.81,9)
   const f=(1-a/this.zoom)/this.scale;this.center=at(this.center.x+x*f,this.center.z+z*f);this.limit()
  },{passive:false})
 }
 private drawBase(){
  const ctx=this.texture.getContext('2d')!,w=this.world
  ctx.translate(X0,Z0)
  ctx.fillStyle=waterColor;ctx.fillRect(-X0,-Z0,WIDTH,HEIGHT)
  const {left,right,top,bottom}=island
  ctx.fillStyle='#233740';ctx.fillRect(left,top,right-left,bottom-top)
  ctx.fillStyle=waterColor;ctx.fillRect(BAY.left,BAY.top,BAY.right-BAY.left,BAY.bottom-BAY.top);ctx.fillRect(BAY.right,122,right-BAY.right,123)
  ctx.strokeStyle='#446975';ctx.lineWidth=4
  ctx.beginPath();ctx.moveTo(left,top)
  for(const [x,z] of [[right,top],[right,122],[BAY.right,122],[BAY.right,BAY.top],[BAY.left,BAY.top],[BAY.left,BAY.bottom],[BAY.right,BAY.bottom],[BAY.right,245],[right,245],[right,bottom],[left,bottom]])ctx.lineTo(x,z)
  ctx.closePath();ctx.stroke()
  ctx.save()
  ctx.fillStyle='#a28454';ctx.fillRect(berth.x-gang.w*.5,gang.start,gang.w,gang.end-gang.start)
  ctx.beginPath()
  for(const dir of [-1,1])for(const [x,z] of dir<0?hull:[...hull].reverse())ctx.lineTo(berth.x+x,berth.z+z*dir)
  ctx.closePath();ctx.fillStyle='#38535b';ctx.strokeStyle='#ebc395';ctx.lineWidth=2.3;ctx.fill();ctx.stroke()
  ctx.fillStyle='#63777b';ctx.fillRect(berth.x-56,berth.z-14,116,28)
  disc(ctx,flightPad.x,flightPad.z,10,'#afb59b')
  disc(ctx,flightPad.x,flightPad.z,8,'#304f5b')
  disc(ctx,berth.x,berth.z,9,'#ffe3af');disc(ctx,skiff.x,skiff.z,3,'#ffe3af')
  ctx.fillStyle='#58cbe4';ctx.fillRect(skyPool.x-7,skyPool.z-8,14,16)
  ctx.restore()
  for(const a of w.blocks){
   ctx.fillStyle=a.park?'#174b41':a.zone==='port'?'#3a3b46':'#2b3e47';ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d)
  }
  for(const a of w.buildings){
   ctx.fillStyle=a.style==='landmark'?'#62848e':a.h>77?'#49606a':'#3c505a';ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d)
  }
  mallInk(ctx)
  for(const b of lots){
   const a=lotBounds(b)
   ctx.fillStyle=b.row<2?'#526363':'#455963';ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d-.7)
  }
  ctx.fillStyle='#746354';ctx.fillRect(masjid.x-27,masjid.z-22,54,44)
  disc(ctx,masjid.x,masjid.z,14,'#ac8956')
  for(const a of supertrees)disc(ctx,a.x,a.z,14,'#32846c')
  line(ctx,at(43,-85),at(43,-68),'#9c7b6a',13);disc(ctx,43,-48,26,'#be9991')
  disc(ctx,wheel.x,wheel.z,43,'#307066')
  const loop=(q:P[],ink:string)=>{
   ctx.beginPath()
   for(const v of q)ctx.lineTo(v.x,v.z)
   ctx.closePath();ctx.fillStyle=ink;ctx.fill()
  }
  const returns=[...sunrise].reverse()
  loop([...sunrise.map(a=>at(a[0],a[1])),...returns.map(a=>at(a[0],a[2]))],'#214737')
  loop([...sunrise.map(a=>at(a[0],a[2])),...returns.map(a=>at(a[0],a[3]))],'#917457')
  for(const p of precincts){
   ctx.fillStyle='#314955';ctx.fillRect(p.l,p.t,p.w,p.d)
  }
  ctx.fillStyle='#607485'
  streetFootprints((x,z,w,h)=>ctx.fillRect(x-w/2,z-h/2,w-.27,h-.27))
  line(ctx,at(1740,koonZ),at(1934,koonZ),'#a6b6af',8)
  line(ctx,at(1837,78),at(1837,275),'#83949d',5.9)
  loop([...contours.map(a=>at(a[0],a[1])),...contours.map(a=>at(a[0],a[2])).reverse()],'#28463f')
  const beach=contourX.filter(x=>x>=-507&&x<=850)
  loop([...beach.map(x=>at(x,beachLine(x))),...beach.map(x=>at(x,southBeach(x))).reverse()],'#876d50')
  for(const x of hillocks){
   ctx.beginPath();ctx.ellipse(x[0],x[1],x[2],x[3],0,0,TAU);ctx.fillStyle='#275c47';ctx.fill()
   for(let i=0;i<4;i++){
    ctx.beginPath();ctx.ellipse(x[0],x[1],x[2]*(.3+.2*i),x[3]*(.3+.2*i),0,0,TAU)
    ctx.lineWidth=2;ctx.strokeStyle='#366453';ctx.stroke()
   }
  }
  // Render the same footprints that govern the walkable streets. This
  // layer is baked once and feeds both the map and the small radar.
  ctx.fillStyle='#728880'
  for(const [x,z,w,d] of [...shacks,...islets])ctx.fillRect(x-w/2,z-d/2,w,d)
  for(const p of shopfronts){
   ctx.save();ctx.translate(p.x,p.z);ctx.rotate(p.yaw)
   ctx.fillStyle='#a86a49';ctx.fillRect(-6.5,-10.8,13,21.6)
   ctx.restore()
  }
  for(const a of stands){ctx.fillStyle='#b18a46';ctx.fillRect(a.x-3,a.z-5,6,10)}
  disc(ctx,plaza.x,plaza.z,10.1,'#3e92ad')
  for(const i of [0,1,2]){
   const row=Array.from({length:33},(_,j)=>resortAxis(i,j/16-1))
   path(ctx,row,'#799593',i===2?21:32)
  }
  path(ctx,[at(446,1445),at(446,1724)],'#68797b',13)
  for(const s of [-1,1])line(ctx,at(court.x+s*17,court.z),at(court.x+s*41,court.z),'#498eaa',5)
  path(ctx,[at(839,1532),at(910,1532)],'#ab906b',8.6)
  path(ctx,[at(900,1532),at(900,1600)],'#ab906b',7)
  disc(ctx,911,1532,15,'#b5997a');disc(ctx,911,1532,7,'#914e42')
  path(ctx,Array.from({length:81},(_,i)=>promenade(-408+i*15)),'#bf865e',7.2)
  for(const p of fleet){
   ctx.save();ctx.translate(p.x,p.z);ctx.rotate(p.yaw);ctx.scale(p.k,p.k)
   loop([at(0,-22),at(5,-12),at(5,11),at(2,19),at(-2,19),at(-5,11),at(-5,-12)],'#cea57d')
   ctx.restore()
  }
  const {west,east,north,south}=basin
  ctx.fillStyle='#69777c';ctx.fillRect(west-9,north-7,east-west+18,south-north+14)
  ctx.fillStyle=waterColor;ctx.fillRect(west,north,east-west,south-north)
  for(const b of footbridges)line(ctx,at(west-8,b.z),at(east+8,b.z),'#accece',2*b.wide)
  ctx.fillStyle='#9faeab'
  for(const b of [...godowns,tavern,mansion])ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d-1)
  for(const x of hotelX)line(ctx,at(x-34,-192),at(x+34,-192),'#83a2a8',16)
  ctx.lineCap='round';ctx.lineJoin='round'
  for(const e of w.road.edges)line(ctx,e.a,e.b,'#11252f',24)
  for(const e of w.road.edges)line(ctx,e.a,e.b,e.kind===2?'#7d95a0':e.kind?'#9db6b8':'#71868d',e.kind===2?15:17)
  for(const z of [-290,670]){
   ctx.setLineDash([14,10]);line(ctx,at(-900,z),at(1020,z),'#3e505e',3);ctx.setLineDash([])
  }
  for(let i=-12;i<=20;i++){
   line(ctx,at(i*125,-Z0),at(i*125,HEIGHT-Z0),'rgba(169,217,223,.075)',1)
   line(ctx,at(-X0,i*125),at(WIDTH-X0,i*125),'rgba(169,217,223,.075)',1)
  }
 }
 private filtered(){return this.icons.filter(a=>this.filter==='all'||this.filter===a.kind)}
 reset(g:Game){
  this.center=g.p.x>1170&&g.p.z<1064?at(1840,148):g.p.z>1110?at(120,1546):at(20,-4);this.zoom=g.p.x>=eastX&&g.p.z<1064?2.96:g.p.z>1110?2.89:1.48;this.selection=null;this.filter='all';this.refresh(g)
 }
 refresh(g:Game){this.cachedGame=g;this.icons=g.poi;this.found=g.profile.found.length}
 amberOverview(){
  this.selection=this.icons.find(a=>a.kind==='amber')||null;this.center={...amber};this.zoom=10
 }
 quayOverview(){
  const q=this.icons.find(a=>a.kind==='quay')
  if(!q)return
  this.selection=q;this.center=at(-89.5,-200);this.zoom=9
 }
 stationOverview(){
  const q=this.icons.find(a=>a.kind==='ember')
  if(!q)return
  this.selection=q;this.focus(q)
 }
 katongOverview(){
  const w=this.large.clientWidth||this.width,h=this.large.clientHeight||this.height
  this.selection=null;this.center=at(1909,185)
  this.zoom=clamp(min(w/1004,h/1021)/min(w/WIDTH,h/HEIGHT),.81,5)
 }
 islandOverview(){
  const w=this.large.clientWidth||this.width,h=this.large.clientHeight||this.height
  this.selection=null;this.center=at(158,1445)
  this.zoom=clamp(min(w/1840,h/1380)/min(w/WIDTH,h/HEIGHT),.81,4)
 }
 focus(p:P){this.center=at(p.x,p.z);this.zoom=max(this.zoom,3.16)}
 zoomBy(k:number){this.zoom=clamp(this.zoom*k,.81,9)}
 private limit(){this.center.x=clamp(this.center.x,-X0,WIDTH-X0);this.center.z=clamp(this.center.z,-Z0,HEIGHT-Z0)}
 draw(g:Game,full:boolean,yaw:number,mini?:HTMLCanvasElement){
  if(this.cachedGame!==g||this.found!==g.profile.found.length)this.refresh(g)
  const canvas=full?this.large:mini??this.small,ctx=full?this.bg:mini?.getContext('2d')??this.radar
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpi=min(2,devicePixelRatio||1)
  if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)}
  ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h)
  if(!full&&bySpiral(g.p)&&(g.lab||!g.inRun&&!g.waypoint&&!g.online))return garageRadar(g,ctx,w,h,yaw)
  const p=g.p,center=full?this.center:p,angle=full?0:yaw
  const walking=!full&&p.mode==='foot'&&!p.deck&&p.y<2&&!g.inRun&&p.x>1480
  const localMall=!full&&p.mode==='foot'&&amberPlot(p)&&!g.heat
  const east=walking?marketZoom(p):100
  const factor=g.dispatch?116+clamp(p.kmh/120)*101:g.wake?192:g.soar?218:g.heat?(p.mode==='foot'?74:121+clamp(p.kmh/180)*124):g.stealth?66:localMall?43:p.mode==='foot'?east:g.job?.rescue?clamp(dist(p,g.job.rescue.target)*1.54,66,440):p.mode==='heli'?440:196+clamp(p.kmh/180)*120
  const scale=full?min(w/WIDTH,h/HEIGHT)*this.zoom:w/(factor*2)
  if(full){this.scale=scale;this.width=w;this.height=h}
  ctx.fillStyle=waterColor;ctx.fillRect(0,0,w,h)
  ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-angle);ctx.scale(scale,scale);ctx.translate(-center.x,-center.z)
  ctx.drawImage(this.texture,-X0,-Z0)
  if(walking)floorGuide(g,ctx)
  if(localMall)mallInk(ctx,deckOf(p.y))
  ctx.lineCap='round';ctx.lineJoin='round'
  if(full){
   for(const [x,z,cn,en] of labels){
    const size=clamp(scale*.64,.15,.38)
    ctx.save();ctx.translate(x,z);ctx.scale(1/scale,1/scale);ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle='#d6f2f4';ctx.shadowColor='#04111a';ctx.shadowBlur=4;ctx.font='bold '+clamp(10+size*14,11,17)+'px "Microsoft YaHei",sans-serif'
    ctx.fillText(cn,0,-6);ctx.fillStyle='#b0cbd6';ctx.font='600 9px "Space",sans-serif';ctx.fillText(en,0,8);ctx.restore()
   }
  }
  if(!full&&p.z>765||full&&this.filter==='star'){
   path(ctx,cableMap.map(a=>at(a.x-12.26,a.z)),'#f5cd78',1.5/scale)
   for(const q of cableMap)disc(ctx,q.x-12.26,q.z,3.4/scale,'#fff3a1')
   ctx.fillStyle='#dbb986'
   ctx.fillRect(skiPort.x-dockWidth,slip,2*dockWidth,terminal-slip)
   ctx.fillRect(skiPort.x-headWidth,terminal,2*headWidth,tip-terminal)
   if(!g.wake){
    disc(ctx,skiPort.x,skiPort.z,4.62/scale,'#042446')
    disc(ctx,skiPort.x,skiPort.z,2.9/scale,'#ff9641')
   }
   if(!g.wake&&!g.soar)for(const q of runways){
    disc(ctx,q.x,q.z,4.14/scale,'#103f4e')
    disc(ctx,q.x,q.z,2.75/scale,'#33ebdd')
   }
   if(!full&&!g.soar)for(const q of mailboxes)if(!(g.profile.passport&stampBit(q.id))&&dist2(p,q)<(factor*1.2)**2){
    disc(ctx,q.x,q.z,5.8/scale,'#662d21')
    disc(ctx,q.x,q.z,4.5/scale,'#ff6441')
   }
  }
  if(g.p.deck||full&&this.filter==='lift'){
   ctx.fillStyle='#c98f5d';ctx.beginPath();ctx.ellipse(reef.x,reef.z,reef.w,reef.d,0,0,TAU);ctx.fill()
   ctx.fillStyle='#34dde3';ctx.beginPath();ctx.roundRect(plunge.x-plunge.l-plunge.r,plunge.z-plunge.r,(plunge.l+plunge.r)*2,plunge.r*2,plunge.r);ctx.fill()
   disc(ctx,lantern.x,lantern.z,lantern.r,'#fff3d8')
   disc(ctx,lantern.x,lantern.z,lantern.core,'#c05332')
   ctx.fillStyle='#976252';ctx.beginPath();ctx.ellipse(roof.x,roof.z,roof.w,roof.d,0,0,TAU);ctx.fill()
   ctx.fillStyle='#40b3c9';ctx.fillRect(pool.x-pool.w*.5,pool.z-pool.d*.5,pool.w,pool.d)
   for(const span of bridges)path(ctx,span,'#ffe09e',max(3,2/scale))
   for(const a of supertrees)disc(ctx,a.x,a.z,9,'#da9ffd')
  }
  if(full&&this.filter==='bus'||g.job?.bus||g.ride){
   path(ctx,linePoints,'#315320',5.8/scale)
   path(ctx,linePoints,'#cdff6d',3.6/scale)
   for(const bus of g.fleet.buses)disc(ctx,bus.x,bus.z,3.4/scale,'#d8ff62')
  }
  if(g.job?.sea||g.job?.rescue){
   const remaining=g.job.points.slice(g.job.index)
   ctx.setLineDash([5/scale,5/scale]);path(ctx,remaining,'#55e9d5',2.35/scale);ctx.setLineDash([])
   for(const p of remaining)disc(ctx,p.x,p.z,3/scale,'#c2fff1')
   if(g.job.rescue){
    const target=g.job.rescue.target
    disc(ctx,target.x,target.z,25,'#55e9d541')
    ctx.beginPath();ctx.arc(target.x,target.z,25,0,TAU);ctx.strokeStyle='#55e9d5';ctx.lineWidth=1.4/scale;ctx.stroke()
   }
  }
  if(g.job?.bike){
   const b=g.job.bike
   path(ctx,b.path,'#427447',5.2/scale)
   path(ctx,b.path,'#c9f865',2.27/scale)
   for(const a of b.gates.slice(b.index))disc(ctx,a.x,a.z,2.51/scale,a.type==='launch'?'#ff772f':'#c7f8df')
  }
  if(g.wake){
   const a=g.wake,c=a.c??(a.stunt&&!a.manual?stuntLoop:undefined)
   if(c){
    path(ctx,[...c.line,c.line[0]],'#203756',5.3/scale)
    path(ctx,[...c.line,c.line[0]],'#51eada',2.3/scale)
   }
   for(const q of a.jumps){
    disc(ctx,q.x,q.z,3.54/scale,'#471e2b')
    disc(ctx,q.x,q.z,2.31/scale,'#ffa656')
   }
   if(a.chase&&a.go&&a.now<a.chase.seconds){
    const q=followLine(a.chase,a.now)
    disc(ctx,q.x,q.z,4.17/scale,'#2f0f5b')
    disc(ctx,q.x,q.z,3.32/scale,'#ff77ef')
    disc(ctx,q.x,q.z,1.74/scale,'#fffadc')
   }
   for(const r of a.racers.slice(1)){
    disc(ctx,r.bike.x,r.bike.z,3.13/scale,'#3e2021')
    disc(ctx,r.bike.x,r.bike.z,2.51/scale,['','#ff5038','#abff75','#ffe624'][r.bike.rider])
   }
  }
  if(g.soar){
   const a=g.soar
   if(a.free){
    for(const [x,z] of hotSpots){
     disc(ctx,x,z,39,'#f9b64752')
     disc(ctx,x,z,3.92/scale,'#ffd153')
    }
    for(const q of a.thermal)disc(ctx,q.x,q.z,2.8/scale,'#ffb02b')
   }else{
    const left=a.gates.slice(a.index)
    ctx.setLineDash([5/scale,4/scale]);path(ctx,[g.p,...left,a.zone],'#88ffdf',2.1/scale);ctx.setLineDash([])
    for(const q of left){
     disc(ctx,q.x,q.z,5/scale,'#14434a')
     disc(ctx,q.x,q.z,3.7/scale,q.up?'#ffad24':'#87e6fc')
    }
    disc(ctx,a.zone.x,a.zone.z,a.zone.r,'#ff5416')
    disc(ctx,a.zone.x,a.zone.z,a.zone.r*.528,'#fffadf')
   }
  }
  if(g.flight){
   const pathAhead=[g.p,...g.flight.plan.gates.slice(g.flight.index),g.flight.plan.target]
   ctx.setLineDash([6/scale,5/scale]);path(ctx,pathAhead,'#ffc057',2.1/scale);ctx.setLineDash([])
   for(const p of pathAhead.slice(1))disc(ctx,p.x,p.z,3.15/scale,'#92f9ed')
  }
  if(g.job?.kind==='race'){
   const route=[g.job.points[g.job.index],...g.job.points.slice(g.job.index+1)]
   const road=route.flatMap((a,i)=>i?this.world.road.route(route[i-1],a):[a])
   ctx.setLineDash([5/scale,5/scale]);path(ctx,road,'#ed8d5b',2.15/scale);ctx.setLineDash([])
  }
  if(g.heat)watchRadar(ctx,g,scale,full)
  if(g.stealth){
   const yard=g.stealth
   for(const box of yard.walls){
    ctx.fillStyle='#455464';ctx.fillRect(box.left,box.top,box.right-box.left,box.bottom-box.top)
   }
   for(const a of yard.guards){
    if(!a.stun){
     ctx.fillStyle=a.locked?'#ff4733b8':'#ff9d45a0';ctx.beginPath();ctx.moveTo(a.x,a.z)
     for(const q of yard.fan(a))ctx.lineTo(q.x,q.z)
     ctx.closePath();ctx.fill()
    }
    disc(ctx,a.x,a.z,4/scale,a.stun?'#63ffee':'#ff5e46')
   }
  }
  if(!g.wake&&g.gps.length>1){path(ctx,g.gps,'#704625',6/scale);path(ctx,g.gps,route,3.8/scale)}
  ctx.restore()
  const to=(q:P)=>{
   const x=(q.x-center.x)*scale,y=(q.z-center.z)*scale
   return at(x*cos(angle)+y*sin(angle)+w/2,y*cos(angle)-x*sin(angle)+h/2)
  }
  if(east<56)doorSigns(g,ctx,to,w,h)
  for(const q of full?this.filtered():g.heat||g.dispatch?[]:this.icons){
   const a=to(q)
   if(!full&&dist(a,at(w/2,h/2))>w*.449||a.x<0||a.z<0||a.x>w||a.z>h)continue
   if(east<56&&q.kind==='katong')continue
   if(localMall&&q.kind==='amber'&&deckOf(destinations[q.id].q.y)!==deckOf(p.y))continue
   const [l,c]=pois[q.kind],label=q.kind==='amber'?destinations[q.id].sign:q.kind==='katong'?'巷食映画车台球泳滩'[q.id]||l:l
   const size=full?10.7:7.4
   if(q===this.selection&&full)disc(ctx,a.x,a.z,size+4.5,'#f8fafb')
   disc(ctx,a.x,a.z,size+1.5,'#0a1923');disc(ctx,a.x,a.z,size,c)
   ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(full?13:10)+'px Arial,sans-serif'
   ctx.fillText(label,a.x,a.z+.8)
  }
  for(const c of g.traffic.police){
   const a=to(c);disc(ctx,a.x,a.z,7,ink);disc(ctx,a.x,a.z,5,sin(g.t*11)>0?'#ff5358':'#45a2ff')
  }
  if(!full)for(const a of g.parked){
   const pos=to(a);if(dist2(p,a)<60**2)disc(ctx,pos.x,pos.z,2.4,'#e5f2f5')
  }
  const objective=g.current
  if(objective){
   const a=to(objective),v=at(w/2,h/2),q=full||dist(a,v)<w*.423?a:offset(v,heading(v,a),w*.423)
   const r=full?9:6
   ctx.save();ctx.translate(q.x,q.z);ctx.rotate(Math.PI/4)
   ctx.fillStyle=ink;ctx.fillRect(-r-2,-r-2,r*2+4,r*2+4)
   ctx.fillStyle=route;ctx.fillRect(-r,-r,r*2,r*2)
   disc(ctx,0,0,r*.41,ink);ctx.restore()
  }
  const player=to(p)
  if(g.ghost){
   const a=to(g.ghost)
   arrow(ctx,a.x,a.z,g.ghost.yaw-angle,full?12:8,'#51e9ff')
  }
  for(const r of g.job?.sea?.rivals||[]){
   if(r.finish)continue
   const a=to(r.p)
   arrow(ctx,a.x,a.z,r.p.yaw-angle,full?11:8,r.lane<0?'#ff5267':'#5dc4ff')
  }
  for(const r of g.job?.rivals||[]){
   if(r.finish)continue
   const a=to(r.car)
   arrow(ctx,a.x,a.z,r.car.yaw-angle,full?11:8,r.inside?'#ff5267':'#5dc4ff')
  }
  for(const v of this.remote){
   const a=to(v)
   arrow(ctx,a.x,a.z,v.yaw-angle,full?13:9,badges[v.id])
  }
  disc(ctx,player.x,player.z,full?17:14,'#4dfdd82b');arrow(ctx,player.x,player.z,p.yaw-angle,full?13:10,active)
  if(!full){
   const north=offset(at(w/2,h/2),-angle,w*.427)
   disc(ctx,north.x,north.z,8,ink);ctx.fillStyle='#edf5f0';ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',north.x,north.z+.32)
  }
 }
}
