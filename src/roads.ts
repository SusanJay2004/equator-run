import * as T from 'three'
import {Batch,S,V,Ink,add,between,signUV,color} from './geometry'
import {abs,at,clamp,cos,dist,dist2,floor,heading,lerp,max,min,mix,offset,P,RNG,sin,smooth,TAU} from './math'
import {BAY,Edge,Node,X,Z,World,bayShoulder,docks,garages,height,helipads,island,ramps,roadPose,stations,trapSites,water,wheel} from './world'
import {Display,GROUND,SMALL,DETAIL,FINE,REFLECT,SHADE,SUN_ONLY} from './render'
import {eastCrossing,foreshore} from './seaWall'
import {starCoast} from './littoral'
import {murals} from './postcards'
import {basin,pierZ,pierHalf} from './riverPlan'
import {plate,streetIndex} from './streets'
import {ladderApron} from './alarms'
import {turningApron} from './firePlot'
import {koonLane} from './eastLots'
import {easternName} from './katong'
import {plaqueUV} from './eastIndex'
import {wordmarkUV} from './wayfinding'
import {atPlatform} from './line'
import {stationHalls} from './stations'
import {DepthCut,DepthShell,depthMaterial,depthShell} from './prepass'

const ice=0xb8ffff,orange=0xffb25f,metal=0x84919c,steel=0x596574,black=0x242837,white=0xf5e7d3,amber=0xfeb933,red=0xff4538
type Sector=P&{mesh:T.Mesh,range:number,layer:number,box:T.Box3,mask?:number,occluder?:DepthShell}
export const solidLayer=(layer:number)=>layer===0||layer===GROUND||layer===DETAIL||layer===SMALL
export type LightingMap=Pick<Scenery,'glow'|'shade'>
export type StreetRole='trunk'|'leaf'|'awning'|'sea'|'skyGlass'|'shadow'
export type Seat=P & {yaw:number;seed:number;cover:boolean}
export type StreetBuilder=LightingMap & {
 attach(b:Batch,layer?:number,range?:number,x?:number,z?:number,role?:StreetRole):void
 placeBench?(a:Seat):void
}
export class Scenery{
 private solid=depthMaterial()
 prepass=true
 sectors:Sector[]=[]
 awnings:(P&{mesh:T.Mesh})[]=[]
 benches:Seat[]=[]
 // Project the spill from many static lamps into one low-cost ground map.
 // One texel covers 2.25 m. Night, wetness and height are applied in GLSL.
 private pixels=new Uint8Array(1664*1536*4)
 constructor(public display:Display){
  const t=new T.DataTexture(this.pixels,1664,1536,T.RGBAFormat)
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  display.uniforms.uStreet={value:t}
 }
 glow(p:P,r:number,ink:Ink,strength:number){
  const x=511.5+p.x/2.25,z=511.5+p.z/2.25,s=r/2.25,c=color(ink)
  for(let j=max(0,floor(z-s));j<=min(1535,z+s);j++)
   for(let i=max(0,floor(x-s));i<=min(1663,x+s);i++){
    const f=max(0,1-((x-i)**2+(z-j)**2)/(s*s))
    if(!f)continue
    const a=strength*255*f*f*f,k=(j*1664+i)*4
    for(let h=0;h<3;h++)this.pixels[k+h]=min(255,this.pixels[k+h]+a*c[h]+.5)
   }
 }
 // Alpha stores contact shade independently of the coloured light spill.
 shade(p:P,w:number,d:number,opacity:number){
  const rx=w/4.5,rz=d/4.5,x=p.x/2.25+511.5,z=p.z/2.25+511.5
  for(let i=max(0,floor(x-rx));i<=min(1663,x+rx);i++)for(let j=max(0,floor(z-rz));j<=min(1535,z+rz);j++){
   const v=clamp(1-((i-x)/rx)**2-((j-z)/rz)**2)
   const k=(j*1664+i)*4+3
   this.pixels[k]=max(this.pixels[k],floor(opacity*v*255))
  }
 }
 attach(b:Batch,layer=0,range=Infinity,x=0,z=0){
  if(!b.count)return
  return this.addGeometry(b.geometry(true),layer,range,x,z)
 }
 addGeometry(g:T.BufferGeometry,layer:number,range:number,x:number,z:number,animated=false,cut?:DepthCut){
  const m:T.Mesh=new T.Mesh(g,animated?this.display.mat:this.display.finish(g));m.layers.set(layer);m.matrixAutoUpdate=false
  if(layer===GROUND)m.renderOrder=5
  this.display.scene.add(m)
  if(isFinite(range)){
   if(!g.boundingBox)g.computeBoundingBox()
   const opaque=!animated&&solidLayer(layer)
   const occluder=opaque?depthShell(g,this.solid,FINE,cut):undefined
   if(occluder)m.add(occluder.mesh)
   this.sectors.push({mesh:m,x,z,range,layer,box:g.boundingBox!,occluder})
  }
  return m
 }
 update(p:P){
  const quality=this.display.quality,f=[.68,.85,1][quality]
  const reflected=quality===2?225:152
  const sight=this.display.sight
  sight?.update(this.display.camera.position)
  for(const s of this.sectors){
   const d=dist2(s,p)
   s.mesh.visible=d<(s.range*f)**2
   if(!s.mesh.visible)continue
   const group=s.mesh.layers
   if(s.mask!==undefined){group.mask=s.mask;s.mask=undefined}
   const {min:lo,max:hi}=s.box
   if(sight?.blocks(lo.x,lo.z,hi.x,hi.z,hi.y)){
    if(s.occluder)s.occluder.mesh.visible=false
    if(s.layer===0||s.layer===SMALL||group.isEnabled(SHADE)&&quality===2){
     s.mask=group.mask;group.set(SUN_ONLY)
    }else s.mesh.visible=false
    continue
   }
   if(s.occluder){
    const {mesh,near,far}=s.occluder
    const length=d<221**2?near:d<550**2?far:0
    mesh.visible=this.prepass&&length>0&&this.display.isFinish(s.mesh.material)
    if(mesh.visible)mesh.geometry.setDrawRange(0,length)
   }
   if(s.layer===DETAIL){
    if(d<reflected**2)s.mesh.layers.enable(REFLECT)
    else s.mesh.layers.disable(REFLECT)
   }
  }
 }
}
export function buildCoast(world:World,sc:StreetBuilder){
 const ground=new Batch(),coast=new Batch()
 starCoast(ground,sc)
 foreshore(sc)
 for(const z of [-110,275])eastCrossing(sc,z)
 const slab=(x:number,z:number,w:number,d:number)=>{
  ground.tile(x+w/2,-.038,z+d/2,w,d,0x9da5a4,S.concrete)
  coast.box(x+w/2,-1.66,z+d/2,w,3.17,d,0x7b7971,S.wall,0,false)
 }
 const l=island.left,r=island.right,t=island.top,b=island.bottom
 // Leave the channel open to the same water mesh as the bay. Only
 // the flood walls and the two footbridges cross the river's rectangle.
 slab(l,t,r-l,basin.north-t)
 slab(l,basin.north,basin.west-l,pierZ-pierHalf-basin.north)
 slab(l,pierZ-pierHalf,-110.415-l,pierHalf*2)
 slab(l,pierZ+pierHalf,basin.west-l,basin.south-pierZ-pierHalf)
 slab(basin.east,basin.north,r-basin.east,basin.south-basin.north)
 slab(l,basin.south,r-l,BAY.top-basin.south)
 slab(l,BAY.top,BAY.left-l,BAY.bottom-BAY.top)
 slab(BAY.right,BAY.top,r-BAY.right,122-BAY.top)
 slab(BAY.right,245,r-BAY.right,BAY.bottom-245)
 slab(l,BAY.bottom,r-l,b-BAY.bottom)
 // Stone stepped waterfront, with small openings at the jetties.
 for(const [x,z,x2,z2] of [[-148,-83,-148,438],[-148,-83,583,-83],[-148,438,583,438],[583,-83,583,122],[583,245,583,438],[583,122,r,122],[583,245,r,245],[l,t,l,b],[r,t,r,122],[r,245,r,b],[l,t,r,t],[l,b,r,b]]){
  const rail=new Batch()
  const len=dist(at(x,z),at(x2,z2)),n=Math.ceil(len/9)
  for(let j=0;j<n;j++){
   const a=mix(at(x,z),at(x2,z2),j/n),q=mix(at(x,z),at(x2,z2),(j+1)/n)
   if(x===-148&&x2===-148&&a.z<73&&q.z> -72)continue
   if(z===b&&z2===b&&a.x< -170&&q.x> -180)continue
   if(docks.some(d=>dist(mix(a,q,.5),d.land)<20)||world.road.nearest(a,true).d<13||world.road.nearest(q,true).d<13)continue
   rail.beam([a.x,.27,a.z],[q.x,.27,q.z],.48,0xddd3c4,S.matte,.62)
   rail.beam([a.x,.65,a.z],[q.x,.65,q.z],.08,j%4?0xfcc986:0x59cfd0,S.strip)
   rail.box(a.x,.55,a.z,.25,.96,.25,steel)
  }
  sc.attach(rail,FINE,len*.78+330,(x+x2)/2,(z+z2)/2)
 }
 for(const d of docks){
  const p=mix(d.land,d.sea,.55)
  coast.place(p.x,0,p.z,d.yaw,()=>{
   coast.box(0,-.55,0,10,.72,16,0x694434)
   for(let i=0;i<25;i++)coast.box(0,-.119,i*.64-7.7,10,.12,.607,0xb18763)
   for(const s of [-1,1])for(const z of [-7,0,7]){
    coast.cyl(4.5*s,-.83,z,.23,3.9,0x664537,S.matte,7)
    coast.cyl(4.5*s,.91,z,.255,.31,orange,S.lamp,7)
   }
   coast.box(0,3.36,6.8,9.6,2,.28,black)
   coast.label(0,3.36,6.96,9.3,1.84,Math.PI,62)
   for(const dx of [-4.57,4.57])coast.box(dx,1.52,6.8,.19,3.53,.25,steel)
  })
 }
 sc.attach(ground,GROUND,Infinity,0,0,'sea')
 sc.attach(coast)
}
export function buildRoads(world:World,sc:StreetBuilder){
 const net=world.road
 const batches=new Map<string,{surface:Batch,props:Batch,lines:Batch,small:Batch,x:number,z:number}>()
 function sector(p:P){
  const x=floor((p.x+150)/300)*300,z=floor((p.z+150)/300)*300,key=x+' '+z
  if(!batches.has(key))batches.set(key,{surface:new Batch(),props:new Batch(),lines:new Batch(),small:new Batch(),x,z})
  return batches.get(key)!
 }
 let accum=0
 for(const e of net.edges){
  const {surface,props,lines,small}=sector(mix(e.a,e.b,.5)),len=e.length,express=e.kind===2,bay=e.kind===1
  if(e.kind===5)continue
  const dir=e.yaw
  const interval=e.kind===0?len:e.kind===1?5:e.kind===2?10:6
  const n=Math.ceil(len/interval)
  function point(u:number,side:number,above=0):V{
   const p=offset(mix(e.a,e.b,u),dir,0,side)
   return [p.x,height(e,u)+above,p.z]
  }
  const strip=(b:Batch,t:number,t2:number,a:number,w:number,ink:Ink,above:number,s:number)=>{
   b.quad(point(t,a,above),point(t,a+w,above),point(t2,a+w,above),point(t2,a,above),ink,s,[a+10,t*len,a+w+10,t2*len])
  }
  const trim0=bay?bayShoulder:e.a.links.some(v=>v.kind===2)&&e.a.links.length===2?0:10
  const trim1=bay?bayShoulder:e.b.links.some(v=>v.kind===2)&&e.b.links.length===2?0:10
  for(let j=0;j<n;j++){
   const t=j/n,t2=(j+1)/n,over=express?.84/len:0
   strip(surface,t-over,t2+over,-10,20,0x414654,.009,S.road)
   const left=max(t,trim0/len),right=min(t2,1-trim1/len)
   if(left>=right)continue
   if(e.kind){
    props.beam(point(left,0,-.64),point(right,0,-.64),20.38,0x6d7382,S.wall,1.14)
    if((bay&&j%8===4)||(express&&j===1&&e.from%.034<.015)||e.kind===3&&j%9===4||e.kind===4&&j%9===5){
     const q=point(t,0),h=q[1]+3.3
     props.box(q[0],q[1]-h/2-.82,q[2],3.36,h,4,0x8c97a4,0,dir)
     props.box(q[0],q[1]-1.94,q[2],16,1.62,4.1,0x94a2ae,0,dir)
    }
   }
   for(const s of [-1,1]){
    strip(lines,left,right,s*9.36-.065,.13,amber,.034,S.mark)
    strip(lines,left,right,s*9.64-.065,.13,amber,.034,S.mark)
    strip(lines,left,right,s*.12-.065,.13,white,.032,S.mark)
    if(e.kind){
     props.beam(point(left,s*9.92,.33),point(right,s*9.92,.33),.5,0xa5adb5,S.matte,.82)
     props.beam(point(left,s*9.94,.9),point(right,s*9.94,.9),.14,steel)
     props.beam(point(left,s*9.648,.57),point(right,s*9.648,.57),.07,bay?0x79f9ff:orange,S.strip,.092)
     const a=point(left,s*9.91,.87)
     small.box(...a,.21,.48,.21,steel)
     small.box(a[0],a[1]+.24,a[2],.22,.116,.22,bay?0x41d8ff:amber,S.lamp)
    }
   }
  }
  for(let z=trim0+1;z<len-trim1;z+=7.8){
   for(const s of [-1,1])strip(lines,z/len,min(z+3.8,len-trim1)/len,s*4.8-.09,.18,white,.038,S.mark)
   const p=point(z/len,0,.054)
   small.box(...p,.125,.038,.22,0xffc475,S.strip,dir)
  }
  if(express){
   if(e.from===0)accum=0
   const u=(30-accum)/len
   if(u<1)for(const s of [-1,1])lamp(small,point(u,s*9.9),dir,s,1)
   accum=(accum+len)%30
  }else{
   for(let d=bay?35:29;d<len-(bay?30:16);d+=30)for(const s of [-1,1]){
    let p=point(d/len,s*(e.kind?9.85:11.5))
    // Leave both the artwork and its opposite pavement clear for a tripod.
    const wall=murals.find(q=>abs(p[0]-q.road)<12&&abs(p[2]-q.z)<10)
    if(wall&&abs(e.a.x-e.b.x)<1){
     const target=abs(e.a.z-wall.z)<len*.5?wall.z+13:wall.z-13
     p=point((target-e.a.z)/(e.b.z-e.a.z),s*11.5)
    }
    if(e.kind===4&&p[2]>981&&p[2]<1028)continue
    if(!e.kind&&(atPlatform(at(p[0],p[2]),.95)||koonLane(at(p[0],p[2]),.43)||turningApron(at(p[0],p[2]))))continue
    if(!e.kind&&garages.some(q=>abs(q.x-p[0])<6.83&&abs(q.z-p[2])<5))continue
    const loc=at(p[0],p[2])
    if(!e.kind&&ladderApron(loc,.574)){p[0]=loc.x;p[2]=loc.z}
    lamp(small,p,dir,s,e.kind?1:0)
    sc.glow(offset({x:p[0],z:p[2]},dir,0,-s*2.5),16,e.kind?0xdfffff:0xffcf8f,.49)
   }
  }
  if(!e.kind)streetSurface(e,small)
  if(bay){
   for(const end of [0,1])for(const s of [-1,1]){
    const sign=end?-1:1
    const pos=(d:number)=>end+sign*d/len
    for(let i=0;i<3;i++){
     const d=bayShoulder-1.5-4.75*i
     strip(lines,pos(d),pos(d-1.62),s*7.89-.08,.16,white,.052,S.mark)
    }
    const foot=point(pos(bayShoulder),s*9.918)
    small.place(...foot,dir+end*Math.PI,()=>{
     small.box(0,.436,0,.816,.87,.57,0x27303d)
     for(const y of [.23,.57])small.box(0,y,.301,.713,.137,.037,amber,S.strip,s*sign*.24)
     small.cyl(0,.948,0,.146,.19,amber,S.lamp,10)
    })
   }
   bayBridge(props,small,e,point)
  }
  if(express&&((e.from<.56&&e.to>.56)||(e.from<.62&&e.to>.62))){
   const a=point(.5,-10),b=point(.5,10)
   props.beam(a,add(b,[0,41,0]),1.2,0xdedada,0,1.74)
   props.beam(b,add(b,[0,41,0]),1.2,0xdedada,0,1.74)
   for(let k=-4;k<=4;k++)if(k)props.beam(add(b,[0,40-abs(k),0]),point(.5+k*10/len,9,.9),.107,0xfba665,S.strip)
  }
  if(e.a.x<=1020&&e.a.z<1206&&e.kind===0&&len>155&&Math.abs(e.a.x+e.b.z+63)%5<1.8){
   const p=point(.53,0)
   small.place(...p,dir,()=>gantry(small,[48+abs(floor(e.a.x/10))%8,48+abs(floor(e.b.z/13))%8]))
  }
 }
 for(const n of net.nodes){
  if(n.links.length===2&&n.links.every(e=>e.kind===2||e.kind===5))continue
  const {surface,small,lines}=sector(n)
  surface.tile(n.x,.017,n.z,20.12,20.12,0x434853,S.road)
  if(!n.signal)continue
  const major=n.links.length===4&&(n.z===-465||n.x===-520||n.z===465||n.id%4===1)
  const fittings=new Batch()
  if(major)lines.place(n.x,.045,n.z,0,()=>{
   for(const s of [-1,1]){
    const gold=0xefba38
    lines.tile(s*9.11,0,0,.211,18.42,gold,S.mark)
    lines.tile(0,0,s*9.11,18.42,.211,gold,S.mark)
    lines.tile(0,0,0,.18,25.59,gold,S.mark,s*Math.PI/4)
   }
  })
  for(const e of n.links){
   const dir=heading(n,e.a===n?e.b:e.a)
   lines.place(n.x,.044,n.z,dir,()=>{
    for(let i=-7;i<=7;i++)lines.tile(i*1.22,0,-12.4,.62,3.35,white,S.mark)
    lines.tile(4.8,0,-15.3,9,.29,white,S.mark)
    for(const a of [2.42,7.12]){
     lines.tile(a,0,-23,.26,4.64,white,S.mark)
     for(const s of [-1,1])lines.tile(a+s*.44,0,-21.74,.25,1.91,white,S.mark,-s*.5)
    }
   })
   small.place(n.x,0,n.z,dir,()=>signalPost(small,n,abs(cos(dir))>.66))
   fittings.place(n.x,0,n.z,dir,()=>walkPost(fittings,n,abs(cos(dir))>.66,major))
  }
  sc.attach(fittings,FINE,103,n.x,n.z)
 }
 for(const {surface,props,lines,small,x,z} of batches.values()){
  sc.attach(surface,GROUND,1360,x,z);sc.attach(props,0,1390,x,z);sc.attach(lines,GROUND,658,x,z);sc.attach(small,DETAIL,538,x,z)
 }
 const detail=new Batch()
 for(const a of ramps)detail.place(a.x,0,a.z,a.yaw,()=>{
  detail.quad([-3,0,7],[3,0,7],[3,2.94,-7],[-3,2.94,-7],0xff9a22,S.chevron,[0,0,6,14])
  detail.box(0,1.4,-6.9,6,2.83,.25,black)
  for(const i of [-1,1]){
   detail.tri([3*i,0,7],[3*i,0,-7],[3*i,2.94,-7],0x2b303c,0)
   detail.beam([3*i,0,7],[3*i,3,-7],.135,ice,S.neon)
  }
 })
 for(const p of trapSites)detail.place(p.x,0,p.z,world.road.nearest(p).e.yaw,()=>{
  for(const s of [-1,1]){
   detail.box(s*10.6,2.4,0,.2,4.8,.2,steel)
   detail.box(s*10.6,4.48,0,.9,1.1,.85,amber)
   detail.box(s*10.6,4.48,0,.63,.41,.9,black)
   detail.box(s*10.6,4.72,0,.18,.14,.94,red,S.lamp)
  }
 })
 for(const p of helipads){
  detail.cyl(p.x,.2,p.z,17,.34,0x505e67,S.matte,48)
  detail.ring([p.x,.396,p.z],13,.32,0xffca57,S.strip,48)
  detail.tile(p.x,.42,p.z,7,1.5,white,S.mark)
  for(const s of [-1,1])detail.tile(p.x+s*3.53,.42,p.z,1.6,11,white,S.mark)
  for(let i=0;i<16;i++)detail.cyl(p.x+15*sin(i*TAU/16),.5,p.z+15*cos(i*TAU/16),.18,.2,ice,S.neon,5)
 }
 sc.attach(detail)
}

function streetSurface(e:Edge,b:Batch){
 const r=new RNG(104729+e.a.id*541+e.b.id*719)
 b.place(e.a.x,0,e.a.z,e.yaw,()=>{
  const len=e.length
  for(const s of [-1,1]){
   const v=b.pos([10.141*s,0,-len*.5])
   const cut=turningApron(at(v[0],v[2]))?22:koonLane(at(v[0],v[2]))?(e.a.x===e.b.x?4.76:3.668):0
   const kerb=(z:number,d:number)=>{
    b.box(10.141*s,.083,z,.354,.156,d,0xb1aea3,S.curb)
    b.tile(10.141*s,.169,z,.354,d,0xb7b7af,S.curb)
    b.tile(9.899*s,.027,z,.139,d-.1,0x23272d,S.curb)
   }
   if(!cut)kerb(-len*.5,len-30.4)
   else for(const j of [-1,1])kerb(-len*.5+j*(len*.5-15.2+cut)*.5,len*.5-15.2-cut)
   for(const z of [12.29,len-12.29]){
    b.tile(10.76*s,.157,-z,.671,3.13,0xe2ae4f,S.tactile)
    b.tile(10.026*s,.16,-z,.372,3.87,0xbdbab1,S.curb)
   }
   for(let z=27;z<len-17;z+=30)b.tile(s*9.054,.028,-z,.496,.923,0x152431,S.utility,0,[0,0,1,1])
   for(let j=0;j<2;j++){
    const dx=s*r.range(3.72,4.22),z=r.range(22,len-22)
    b.tile(dx,.032,-z,.922,.922,0xffccd0,S.utility,r.range(-.4,.26),[0,0,1,1])
   }
   // Short sealed repairs occupy a small fraction of each block.
   const n=r.int(3)
   for(let i=0;i<n;i++){
    const patch=r.range(29,len-26),x=r.range(1.8,8)*s,w=r.range(1.24,2.33),d=r.range(2.32,6.671)
    b.tile(x,.015,-patch,w+.053,d+.067,0x222733,S.curb)
    b.tile(x,.019,-patch,w,d,r.pick([0x373e48,0x485060,0x333b49]),S.road)
   }
   const fissures=1+r.int(2)
   for(let j=0;j<fissures;j++){
    let x=s*r.range(2.33,7.9),z=-r.range(25,len-28)
    for(let i=0;i<9;i++){
     const h=x+r.range(-.28,.35),k=z+r.range(.174,.784)
     b.quad([x,.024,z],[x+.028,.024,z],[h+.025,.024,k],[h,.024,k],0x242634)
     x=h;z=k
    }
   }
  }
 })
}
function lamp(b:Batch,p:V,dir:number,s:number,bridge:number){
 b.place(...p,dir,()=>{
  b.box(0,4.55,0,.141,9.1,.141,steel)
  b.box(0,.49,0,.28,1.04,.28,0x434659)
  b.beam([0,8.79,0],[-2.4*s,9.67,0],.144,metal)
  b.box(-2.84*s,9.67,0,1.54,.178,.48,black)
  b.box(-2.84*s,9.55,0,1.46,.072,.44,bridge?0xffe7c7:0xffc37a,S.lamp)
  if(bridge)b.box(-.109*s,5.26,0,.069,2.7,.146,0x66d8ff,S.strip)
 })
}
function signalPost(b:Batch,n:Node,ns:boolean){
 const x=10.72
 b.box(x,2.16,-10.78,.14,4.32,.14,steel)
 b.box(x,4.25,-10.78,.67,1.94,.42,black)
 const offset=Math.round((n.x+1200)*12+(n.z+960)*7)
 const id=streetIndex(n,ns),east=easternName(n,ns)
 if(id>=0||east>=0){
  const xx=x+1.747,zz=-10.78
  b.box(xx,3.477,zz,3.55,.894,.114,0x56655a)
  b.box(xx,3.89,zz,3.62,.066,.22,steel)
  for(const s of [-1,1])b.panel(xx,3.471,zz+.061*s,3.51,.866,s===-1?0:Math.PI,east>=0?0x630000:0xffffff,east>=0?S.streetSign:S.way,east>=0?plaqueUV(east):wordmarkUV(plate(id)))
 }
 for(let i=0;i<3;i++){
  const y=3.68+.56*i
  b.panel(x,y,-11.002,.459,.459,0,[0x4affab,0xffae32,0xff3a27][i],ns?S.signalA:S.signalB,[offset+.014,i+.014,offset+.986,i+.986])
 }
}
function walkPost(b:Batch,n:Node,ns:boolean,major:boolean){
 const phase=Math.round((n.x+1200)*12+(n.z+960)*7)+(ns?11000:0)
 const post=0x4c5859,trim=0x283132
 const draw=(s:number)=>{
  const x=s*10.879,z=-14.329,y=2.591,yaw=-s*Math.PI/2
  b.box(x,1.289,z,.105,2.44,.105,post,0,0,false)
  b.box(x,.333,z,.233,.488,.244,trim)
  b.box(x,1.157,z,.195,.34,.224,0xf8af32)
  b.box(x-.118*s,1.139,z,.054,.187,.162,trim)
  b.box(x-.15*s,1.159,z,.017,.074,.101,0xc8d3ce)
  b.box(x,y,z,.321,1.331,.73,trim,0,0,false)
  b.box(x-.19*s,y+.69,z,.73,.058,.79,post,0,0,false)
  b.panel(x-.165*s,y,z,.617,1.222,yaw,white,S.walk,[phase+.011,0,phase+.989,1])
  b.tile(x+.49*s,.169,-12.385,1.376,3.074,0xefa943,S.tactile)
 }
 draw(1);draw(-1)
 for(let i=0;i<3;i++)b.box(10.72,3.962+.56*i,-11.17,.572,.057,.47,trim,0,0,false)
 b.box(10.72,.408,-10.78,.308,.645,.308,post)
 b.box(10.72,1.2,-10.78,.171,.169,.171,0xffba29,S.strip)
 if(major){
  b.box(10.72,5.871,-10.78,.157,1.529,.157,post)
  b.box(6.991,6.492,-10.78,7.653,.156,.181,post)
  b.beam([10.72,5.47,-10.78],[8.687,6.49,-10.78],.105,post)
  b.box(4.691,6.126,-10.78,1.95,.713,.353,trim)
  b.box(4.691,6.47,-11.071,1.94,.073,.46,post)
  const offset=phase-(ns?11000:0)
  for(let i=0;i<3;i++)b.panel(4.691+(1-i)*.574,6.12,-10.966,.514,.514,0,[0x4affab,0xffae32,0xff3a27][i],ns?S.signalA:S.signalB,[offset+.014,i+.014,offset+.986,i+.986])
 }
}
function gantry(b:Batch,signs:number[]){
 for(const i of [-1,1])b.box(i*10.8,3.9,0,.27,8,.32,steel)
 b.box(0,7.82,0,22,.33,.38,metal)
 for(const s of [-1,1]){
  b.box(s*5,7.5,0,9.5,2.67,.31,0x184438)
  b.label(s*5,7.5,.21,9.35,2.53,Math.PI,s<0?signs[0]:signs[1],false)
  b.label(s*5,7.5,-.21,9.35,2.53,0,s<0?signs[1]:signs[0],false)
  b.box(s*5,8.98,.5,6,.083,.135,0xffffbf,S.lamp)
 }
}
function bayBridge(b:Batch,q:Batch,e:Edge,pt:(u:number,x:number,y?:number)=>V){
 for(const s of [-1,1]){
  for(const mid of [.27,.72]){
   const arch=(u:number)=>pt(mid+(u-.5)*.27,s*(11.55-3.72*sin(u*Math.PI)),.65+32*sin(Math.PI*u))
   for(let i=0;i<36;i++){
    const a=arch(i/36),d=arch((i+1)/36)
    b.beam(a,d,.88,0xdbe2e1,0,1.12)
    b.beam(add(a,[-.48*s,.45,-.48*s]),add(d,[-.48*s,.45,-.48*s]),.145,s<0?0xfe8761:0x65efff,S.neon)
    if(i%2===0&&i>0)b.beam(a,pt(mid+(i/36-.5)*.27,10.19*s,1),.067,0xd3d1bd)
   }
   for(const u of [.33,.5,.67])if(s===1)b.beam(arch(u),pt(mid+(u-.5)*.27,-(11.55-3.72*sin(u*Math.PI)),.65+32*sin(Math.PI*u)),.34,0xa8bcc8)
  }
 }
 for(const t of [.383,.87]){
  const p=pt(t,0,0)
  q.place(...p,e.yaw,()=>gantry(q,[48,50]))
 }
}
export function metro(sc:StreetBuilder){
 const b=new Batch()
 for(const z of [-290,670]){
  for(const s of [-1,1]){
   b.box(43,14.14,z+s*2.25,1984,1.23,4.38,0x8e95a5)
   b.box(61,14.8,z+s*4.4,1964,.34,.18,0xd4d7cf)
   b.box(61,14.25,z+s*4.52,1964,.095,.082,s>0?0xff9753:ice,S.strip)
   for(const q of [-1,1])b.box(61,14.86,z+s*2.25+q*.78,1964,.16,.13,black)
  }
  for(let j=1;j<X.length;j++)for(const f of [.22,.5,.78]){
   const x=lerp(X[j-1],X[j],f)
   b.box(x,6.78,z,1.13,13.64,1.09,0x979a9e)
   b.box(x,13.06,z,1.76,.98,8.36,0x7e8d9d)
  }
 }
 stationHalls(sc)
 sc.attach(b)
}
