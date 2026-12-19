import {Batch,S,V,Ink,add,between,scale,sub,tone,unit} from './geometry'
import {abs,at,clamp,cos,dist,dist2,floor,heading,lerp,max,min,mix,offset,P,RNG,sin,smooth,TAU} from './math'
import {BAY,Block,Building,World,district,helipads,hotelX,island,stations,supertrees,water,wheel} from './world'
import {Display,GROUND,SMALL,DETAIL,FINE} from './render'
import {Scenery} from './roads'
import {Greenery,rainTree,shrub} from './greenery'
import {brand} from './retail'
import {murals} from './postcards'
import {communityCourt} from './court'
import {housing} from './estate'
import {markets} from './market'
import {cargo,logistics} from './port'
import {stallNear} from './food'
import {atrium} from './atrium'
import {airport} from './airport'
import {orchardFront} from './streets'
import {frontage,orchardStreet} from './orchard'
import {atPlatform} from './line'
import {shelters} from './busstop'
const white=0xe4ded3,black=0x1f2933,steel=0x697481,silver=0x9aa9b3,aqua=0x56e6ed,amber=0xffb263,red=0xfe3924,roof=0xb44932
const stems=[0x5e4b3a,0x86735b,0x685345],leafColors=[0x529440,0x30724a,0x428550,0x395e3f,0x6f9a38,0x5d904c]
const storefront=[0xc4ddc6,0xe0ab68,0xefc6cb,0xd4d0b3,0x7ad0c3,0xd5a562,0xe68d76,0xb8d8d3,0xeac682]
const shutters=[0x2e6f76,0x9f412a,0x556946,0x214d61,0x873133,0x385138]
const office=[0x7799af,0x5b758b,0x627486,0x547d85,0x798c9c,0x445c7b,0x6896af,0x446789,0x82979f]
const neon=[0x64d8ff,0xff826d,0xffbf65,0x67fbda,0xf9669f,0x91abff,0xfce7a8]
export function buildDistricts(world:World,sc:Scenery){
 const vegetation=new Greenery(sc)
 for(const block of world.blocks){
  const {x,z,w,d,zone,park}=block,r=new RNG(block.seed)
  const base=new Batch(),near=new Batch(),mid=new Batch(),ground=new Batch()
  const crowns=new Batch(),branches=new Batch(),flowers=new Batch(),seeds=new RNG(block.seed+812)
  ground.box(x,.047,z,w+12,.188,d+12,0xc4bca9,S.concrete,0,false)
  const green=park&&zone!=='airport'&&!helipads.some(p=>dist(p,block)<55)&&!(z===-200&&x<600)
  if(green){
   ground.tile(x,.17,z,w-1,d-1,0x61864a,S.grass)
   for(let j=-1;j<=1;j++)ground.tile(x+j*w*.34,.193,z,3.7,d,0xc6b79c,S.concrete)
   ground.tile(x,.202,z,w,4.4,0xc9b99e,S.concrete)
  }else if(!park){
   ground.tile(x,.165,z,w-1,d-1,zone==='port'?0x555c64:0x7e807d,zone==='port'?S.road:S.concrete)
  }
  // Narrow aprons keep the corners rounded and readable from a moving vehicle.
  for(const side of [0,1,2,3]){
   const yaw=side*Math.PI/2,span=side%2?d:w,depth=side%2?w:d
   for(let i=-span/2+5;i<span*.5;i+=r.range(23,37)){
    const p=offset(block,yaw,depth*.5+2.4,i)
    if(stations.some(s=>dist(p,s)<9)||stallNear(p,9)>=0||atPlatform(p,3.48))continue
    if(zone==='airport'||zone==='port')continue
    const ch=zone==='chinatown'||zone==='india'
    if(ch&&r.chance(.6))continue
    if(r.chance(zone==='estate'||zone==='orchard'?.32:.51)||zone==='bay')palm(branches,p.x,p.z,r.range(6.5,11.4),r)
    else rainTree(branches,crowns,p.x,p.z,r.range(6.5,12.3),seeds)
    sc.shade(p,13,12,.61)
    if(!ch){
     const length=seeds.range(4.2,8.42),id=seeds.int(4)+4
     near.box(p.x,.269,p.z,length,.25,1.63,0x9d9789,0,yaw)
     near.tile(p.x,.406,p.z,length-.25,1.445,0x4d5837,S.grass,yaw)
     for(let j=-length*.45;j<length*.49;j+=.84){
      const u=offset(p,yaw,seeds.range(-.27,.27),j)
      shrub(flowers,u.x,u.z,seeds,seeds.chance(.3)?7:id,seeds.range(.78,1.25),.362)
     }
    }else if(seeds.chance(.76))shrub(flowers,p.x,p.z,seeds,6,1.12)
    if(r.chance(.3))bench(near,p.x+2*cos(yaw),p.z+2*sin(yaw),yaw)
   }
   if(!park&&r.chance(.44)){
    const pos=offset(block,yaw,depth*.5+3.4,span*.22)
    if(stallNear(pos,11)<0&&!atPlatform(pos,6))near.place(pos.x,0,pos.z,yaw,()=>shelter(near,r))
   }
  }
  if(green){
   for(let i=0;i<Math.round(w*d/580);i++){
    const a=x+r.range(-w*.45,w*.45),b=z+r.range(-d*.45,d*.45)
    if(world.inside(at(a,b),9)||dist(at(a,b),wheel)<50||abs(b-z)<3||abs(a-x)<3||abs(abs(a-x)-w*.34)<2.7)continue
    if(r.chance(.32))palm(branches,a,b,r.range(6,11),r)
    else rainTree(branches,crowns,a,b,r.range(7.1,13.46),seeds)
    sc.shade(at(a,b),16,14,.56)
    const type=4+seeds.int(4)
    for(let i=0;i<4;i++)shrub(flowers,a+seeds.range(-2,2),b+seeds.range(-2,2),seeds,type,seeds.range(.9,2.1))
   }
  }
  for(const b of world.buildings){
   if(b.style==='landmark'||abs(b.x-x)>w/2+.1||abs(b.z-z)>d/2+.1)continue
   const rnd=new RNG(b.seed)
   sc.shade(b,b.w+14,b.d+14,.74)
   if(b.style==='shophouse')shop(base,mid,near,b,rnd,sc,zone==='india',world)
   else if(b.style==='hdb'){
    const balcony=new Batch(),washing=new Batch()
    housing(base,balcony,washing,flowers,b,sc,zone==='coast')
    sc.attach(balcony,DETAIL,234,b.x,b.z)
    sc.attach(washing,FINE,129,b.x,b.z)
   }
   else if(b.style==='container')cargo(base,mid,near,b,rnd)
   else if(b.style==='shed')hangar(base,mid,b)
   else {
    tower(base,mid,near,flowers,b,rnd,sc)
    if(orchardFront(b,b.z< -465?2:0))frontage(b,base,mid,near,flowers,sc)
   }
  }
  if(zone==='port'&&!park)logistics(mid,near,sc,block)
  if(!park&&(zone==='estate'||zone==='coast'))communityCourt(mid,near,sc,block)
  if((zone==='chinatown'||zone==='india')&&!park)lanterns(mid,block,zone==='chinatown')
  vegetation.plantBlock(branches,crowns,flowers,x,z)
  sc.attach(base,0,1640,x,z);sc.attach(mid,DETAIL,415,x,z);sc.attach(near,FINE,212,x,z);sc.attach(ground,GROUND,750,x,z)
 }
 skyline(sc)
 markets(sc)
 orchardStreet(sc)
 shelters(sc)
 atrium(sc,vegetation)
 const port=new Batch()
 for(const z of [352,544,737])crane(port,-931,z)
 for(let i=0;i<9;i++)ship(port,-720+i*210,1157+130*sin(i*6.17),i*.53)
 ship(port,1320,18,.35);ship(port,-1327,-320,-2.8)
 airport(sc)
 sc.attach(port,0,2010,60,150)
 shoreline(world,sc)
 const walls=new Batch()
 murals.forEach((p,i)=>{
  const u=i%2*.5,v=1-floor(i/2)*.5
  walls.place(p.x,0,p.z,p.yaw,()=>{
   walls.box(0,p.y,.028,14.6,9.58,.05,0x595c53)
   walls.panel(0,p.y,-.01,14.4,9.48,0,white,S.mural,[u+.003,v-.497,u+.497,v-.003])
   for(const s of [-1,1]){
    walls.box(s*5,9.92,-.48,.12,.15,1.12,steel)
    walls.box(s*5,9.88,-1.05,2.4,.16,.32,black)
    walls.box(s*5,9.77,-1.06,2.26,.05,.25,0xffefd7,S.lamp)
    sc.glow(offset(p,p.yaw,1,s*3.6),12,0xffe3b4,.61)
   }
  })
 })
 sc.attach(walls,SMALL)
}
function tower(base:Batch,mid:Batch,near:Batch,plants:Batch,p:Building,r:RNG,sc:Scenery){
 const {x,z,w,d,h,style}=p
 const flat=style==='hdb',mall=style==='mall',big=h>100
 const type=flat?S.hdb:style==='hotel'?S.condo:mall?S.glass:S.office
 const col=flat?r.pick([0xe4dbcb,0xede6b2,0xecba9b,0xe0dfd8]):style==='hotel'?r.pick([0xc0cbce,0xe0d8c8,0xafa9a1]):r.pick(office)
 const trim=r.pick(neon),edge=r.pick([white,steel,black,silver]),lobby=flat?3.8:mall?6:8.2
 const podium=flat?0:r.range(0,.079)*w
 const f=w-podium*2,k=d-podium*2
 base.box(x,lobby*.5,z,w,lobby,d,0x577587,S.glass,0,false)
 base.box(x,lobby,z,w+.63,.76,d+.63,edge)
 const step=big&&r.chance(.6)?h*r.range(.57,.88):h
 base.box(x,(lobby+step)*.5,z,f,step-lobby,k,col,type,0,false)
 let w2=f,d2=k
 if(step<h){
  w2=f*.86;d2=k*.85;base.box(x,(step+h)*.5,z,w2,h-step,d2,col,type)
  base.box(x,step,z,f+.2,.36,k+.2,trim,S.strip)
 }
 base.box(x,h,z,w2+.43,1.35,d2+.43,edge)
 base.box(x,h+1.76,z,w2*.54,3.12,d2*.57,steel,S.wall)
 if(big){
  base.box(x,h+.73,z,w2+.5,.33,d2+.53,trim,S.strip)
  if(r.chance(.44)){
   const hh=r.range(14,39)
   base.cyl(x,h+hh*.5,z,.84,hh,steel,0,6,.136)
   base.cyl(x,h+hh,z,.33,1.4,red,S.red,6)
  }
 }
 const count=flat?6:mall?3:r.int(3)+2
 for(let i=0;i<=count;i++){
  const dx=(i/count-.5)*f
  for(const sign of [-1,1]){
   if(flat||i===0||i===count)base.box(x+dx,(lobby+step)/2,z+sign*k*.5,flat?1.4:.73,step-lobby,flat?1.23:.52,edge)
   else mid.box(x+dx,(lobby+step)/2,z+sign*k*.5,.42,step-lobby,.52,edge)
   mid.box(x+(i/count-.5)*w,lobby*.5,z+sign*d*.5,.67,lobby,.57,edge)
  }
 }
 if(flat){
  for(let i=1;i<h/3.13;i+=3)mid.box(x,3.13*i,z,w+.72,.45,d+.7,white)
  base.box(x-w*.15,h*.5,z,4.26,h+1.87,d+.73,r.pick([0xb96347,0x168583,0xaf8e5e,0x416286]))
 }else{
  if(r.chance(.69))for(const s of [-1,1])base.box(x+s*f*.5,(lobby+step)*.5,z+k*.5,.26,step-lobby,.26,trim,S.strip)
  if(big||mall){
   const i=r.int(8)+40
   base.label(x,h-4,z+d2*.5+.55,min(w2*.75,24),5.62,Math.PI,i)
   base.label(x,h-4,z-d2*.5-.55,min(w2*.75,24),5.62,0,i)
  }
  if(r.chance(.58))for(const sign of [-1,1]){
   const s=min(d*.67,h*.45,19.4)
   mid.poster(x+sign*(f/2+.54),lobby+s*.65,z,s,s,sign*Math.PI/2,r.int(6))
  }
 }
 const leaves=new RNG(p.seed+150)
 for(const side of [0,1,2,3]){
  if(orchardFront(p,side))continue
  const angle=side*Math.PI/2,span=side%2?d:w
  const q=offset(p,angle,(side%2?w:d)/2+.26)
  const store=mall?112+r.int(8):40+p.seed%8
  sc.glow(offset(q,angle,2.3),14,flat?0xbbdbff:trim,.7)
  mid.place(q.x,0,q.z,angle,()=>{
   mid.box(0,lobby-.9,0,span,.22,1.4,flat?white:trim,flat?0:S.strip)
   if(!flat){
    mid.box(0,4.68,-1.21,12,.34,3.04,black)
    mid.box(0,4.6,-2.67,12,.1,.1,amber,S.lamp)
    mid.label(0,5.86,-.24,min(14,span*.64),2,0,store)
   }
  })
  near.place(q.x,0,q.z,angle,()=>{
   near.window(0,2.18,-.14,flat?5.94:10.22,3.96,0,flat?2:mall?brand(store)[2]:7)
   for(const sign of [-1,1]){
    for(const x0 of [.044,1.79,flat?2.96:5.16])near.box(sign*x0,2.16,-.19,.1,4.06,.13,silver,S.chrome)
    near.box(sign*.24,1.8,-.29,.076,1.33,.11,silver,S.chrome)
    if(!flat){
     near.box(sign*7,.55,-1.72,2.7,.85,1.4,steel)
     near.box(sign*7,.975,-1.72,2.36,.04,1.137,0x463127)
     for(const x0 of [-.843,0,.843]){
      const n=offset(q,angle,1.72,sign*7+x0)
      shrub(plants,n.x,n.z,leaves,x0?5:7,leaves.range(1.11,1.47),.96)
     }
     if(mall&&span>34){
      const id=112+r.int(8)
      near.window(sign*span*.31,2.04,-.21,span*.295,3.65,0,brand(id)[2])
      near.label(sign*span*.31,4.69,-.23,min(9,span*.245),1.38,0,id)
      near.box(sign*span*.31,3.99,-.48,span*.31,.13,.82,edge)
     }
    }
   }
  })
 }
}
function shop(base:Batch,mid:Batch,near:Batch,p:Building,r:RNG,sc:Scenery,india:boolean,world:World){
 const {x,z,h,side}=p,w=side%2?p.d:p.w,d=20,angle=side*Math.PI/2
 const col=r.pick(storefront),ac=r.pick(shutters),sign=india?96+r.int(16):64+r.int(32),trim=r.pick([0xf2e0ce,0xffe9b8,0xe7e0d0])
 const tile=brand(sign)[2],light=[0xffc781,0xff8553,0xa5e7ff,0xf45ab4,0xf99b54,0xffb440,0xffce92,0xc6ecff][tile]
 const accent=india?r.pick([0x8d2687,0x117c93,0xe07e25,0xb9305b]):r.pick([0x9b3926,0x2e7568,0x334e68,0xb37f35])
 sc.glow(offset(p,angle,13.9),12.6,light,.54)
 sc.glow(offset(p,angle,18.3),11.5,light,.24)
 base.place(x,0,z,angle,()=>{
  base.box(0,h/2,0,w,h,d,col,S.wall,0,false)
  base.box(0,h+.09,0,w+.18,.44,d+.36,trim)
  base.tri([-w*.5,h+.27,-10],[w*.5,h+.27,-10],[0,h+2.15,-10],col,0)
  for(const s of [-1,1])base.quad([s*w*.52,h+.3,-10.5],[s*w*.52,h+.3,10.5],[0,h+2.25,10.5],[0,h+2.25,-10.5],roof,S.tileRoof,[0,0,21,w*.53])
 })
 mid.place(x,0,z,angle,()=>{
  mid.box(0,2.34,-10.11,w-.58,4.39,.23,0x635141,S.brick)
  mid.window(0,1.82,-10.26,w*.774,3.08,0,tile)
  mid.box(0,4.72,-11.22,w+.14,.45,2.99,ac)
  mid.box(0,4.11,-12.75,w-.72,1.83,.21,0x382d23)
  mid.label(0,4.11,-12.87,w-1.01,1.7,0,sign)
  for(let j=0;j<3;j++){
   if(6.84+j*3.5>h-1.25)break
   const y=6.94+j*3.5
   for(let i=-1;i<=1;i++){
    const dx=w*.294*i
    mid.box(dx,y,-10.13,w*.235,2.68,.29,trim)
    mid.box(dx,y,-10.37,w*.19,2.35,.19,ac,S.shutter)
    mid.box(dx,y,-10.5,w*.105,2.12,.1,0x344553,S.window)
   }
   mid.box(0,y-1.49,-10.34,w,.26,.85,trim)
  }
  for(const s of [-1,1]){
   mid.box(s*(w*.5-.26),2.54,-12.18,.515,4.91,.52,trim)
   mid.box(s*(w*.5-.26),h*.5,-10.28,.5,h,.46,trim)
   const a=angle+s*Math.PI/2,end=offset(p,a,w*.5+.45)
   if(!world.inside(end,.1)&&!murals.some(v=>dist2(end,v)<16)){
    mid.place(s*w*.5,0,0,s*Math.PI/2,()=>{
     mid.box(0,1.26,-.037,19.86,2.33,.093,ac,S.brick)
     mid.box(0,2.44,-.12,19.99,.14,.27,trim)
     mid.box(0,h-.14,-.15,20.36,.42,.38,ac)
     for(const k of [-1,1]){
      mid.cyl(k*8.56,h*.5,-.118,.102,h,steel,0,5)
      mid.box(k*5,5.3,-.18,2.68,3,.24,trim)
      mid.box(k*5,5.31,-.36,2.3,2.75,.2,ac,S.shutter)
     }
     mid.poster(0,5.16,-.17,4.42,4.42,0,p.seed%6)
    })
   }
  }
 })
 near.place(x,0,z,angle,()=>{
  near.tile(0,.178,-12.4,w-.035,4.64,ac,S.tiles)
  const stripe=r.chance(.64)
  if(stripe){
   near.quad([-w*.46,3.28,-12.96],[w*.46,3.28,-12.96],[w*.46,2.62,-14.45],[-w*.46,2.62,-14.45],accent,S.canopy,[0,0,w*.92,1.72])
   near.panel(0,2.5,-14.45,w*.92,.25,0,accent,S.canopy,[0,0,w*.92,.25])
  }
  near.box(0,3.16,-12.76,w*.83,.047,.086,light,S.lamp)
  near.box(0,.25,-10.38,w*.79,.25,.43,trim)
  for(const s of [-1,1]){
   near.box(s*(w*.5-.26),.62,-12.18,.78,1.16,.74,ac)
   for(const k of [1.27,w*.382])near.box(s*k,1.76,-10.39,.107,3.12,.2,tile===0?ac:black)
   near.box(s*w*.241,2.82,-10.42,w*.28,.096,.18,accent)
   near.box(s*w*.241,2.94,-10.79,w*.26,.079,.084,light,S.lamp)
   near.box(s*w*.29,5.55,-10.55,2.6,.08,.42,trim)
   if(!india&&r.chance(.66)){
    const xx=s*w*.39
    near.cyl(xx,2.84,-12,.272,.46,0xed3826,S.strip,8,.318)
    near.cyl(xx,2.6,-12,.168,.069,amber,S.lamp,6)
    near.cyl(xx,2.46,-12,.051,.213,0xffaa22,S.strip,4)
    near.cyl(xx,3.34,-12,.02,.65,black,0,4)
   }
  }
  if(tile===2||tile===3||tile===4||tile===5||tile===7){
   near.box(0,1.73,-10.37,.048,3.07,.1,black)
   for(const s of [-1,1])near.box(.17*s,1.42,-10.56,.05,.84,.074,amber,S.chrome)
  }
  near.poster(w*.434,1.72,-10.36,w*.074,1.27,0,sign%6)
  near.box(-w*.431,1.61,-10.57,w*.064,2.35,.46,ac,S.shutter)
  near.box(0,5.32,-10.49,w,.135,.41,accent)
  for(const t of [-1,0,1]){
   near.box(t*w*.294,7.12,-10.58,.055,2.24,.068,ac)
   near.box(t*w*.294,7.41,-10.58,w*.111,.063,.068,ac)
  }
  if(tile===0||tile===6||tile===1){
   const tx=w*.28
   near.cyl(tx,.93,-12.52,.591,.086,0xf2deba,0,10)
   near.cyl(tx,.54,-12.52,.084,.78,steel,0,6)
   for(const k of [-1,1])near.cyl(tx+k*.91,.409,-12.59,.21,.48,accent,0,6,.184)
   near.cyl(tx+.16,1.066,-12.36,.09,.18,red,0,5)
  }
  near.box(w*.293,5.92,-10.56,1.45,.82,.72,0xbfc1b7,S.grate)
  if(r.chance(.42)){
   near.box(-3.5,5.83,-11.64,.17,.17,2.82,black)
   near.box(-3.5,5.77,-12.94,.24,2.56,2.1,ac)
   for(const s of [-1,1])near.poster(-3.5+s*.137,5.77,-12.94,1.96,2.36,s*Math.PI/2,r.int(6))
  }
 })
}
function lanterns(b:Batch,block:Block,ch:boolean){
 const {x,z,w,d}=block
 for(let i=0;i<2;i++){
  const s=i?1:-1
  for(let j=-2;j<=2;j++){
   const px=x+j*w*.175
   const a:V=[px,7,z+s*(d*.5-3)],c:V=[px,6,z+s*(d*.5+33)]
   let prev=a
   for(let k=1;k<=7;k++){
    const f=k/7,p=between(a,c,f);p[1]-=1.35*sin(f*Math.PI)
    b.beam(prev,p,.027,black)
    b.cyl(p[0],p[1]-.42,p[2],.42,.64,ch?0xfd3c22:[0xef729d,0xf5b253,aqua][k%3],S.strip,6)
    b.cyl(p[0],p[1]-.85,p[2],.091,.25,amber,S.lamp,4)
    prev=p
   }
  }
 }
}
function hangar(b:Batch,m:Batch,p:Building){
 b.box(p.x,p.h/2,p.z,p.w,p.h,p.d,0x8999a8,S.grate)
 b.box(p.x,p.h,p.z,p.w+.72,.5,p.d+.75,white)
 for(let i=-1;i<=1;i++)m.box(p.x+i*29,6.43,p.z+24.56,25,12.63,.43,0x435367,S.grate)
 m.label(p.x,15,p.z+24.9,22,3.9,Math.PI,38)
}
export function palm(b:Batch,x:number,z:number,h:number,r:RNG,base=0){
 const bend=r.range(-1.2,1.2),a=r.range(0,TAU),dx=cos(a)*bend,dz=sin(a)*bend
 const top:V=[x+dx,h+base,z+dz],mid:V=[x+dx*.21,h*.56+base,z+dz*.21]
 const c=r.pick(stems)
 b.tube([x,base,z],mid,.25,c,0,6,.162,false)
 b.tube(mid,top,.162,c,0,6,.136,false)
 const count=r.int(4)+10
 for(let j=0;j<count;j++){
  const t=a+j*2.4,span=r.range(2.5,4.45)*h*.11,level=j%3
  const f=(u:number,s:number):V=>{
   const d=span*(.9-.19*level)*u,spread=(.06+.46*sin(Math.PI*u)**.66)*s
   return [top[0]+d*cos(t)-spread*sin(t),top[1]+span*((.82+.35*level)*u-(1.18-.02*level)*u*u)-abs(spread)*.43,top[2]+d*sin(t)+spread*cos(t)]
  }
  const col=r.pick(leafColors)
  for(let i=0;i<4;i++){
   const l=i*.25,k=l+.25
   b.quad(f(l,-1),f(l,1),f(k,1),f(k,-1),col,S.frond,[0,l,1,k])
  }
 }
}
function bench(b:Batch,x:number,z:number,a:number){
 b.place(x,0,z,a,()=>{
  for(const s of [-1,1])b.box(s*.88,.37,0,.13,.48,.54,steel)
  b.box(0,.62,0,2.41,.14,.62,0x956347)
  b.box(0,.952,.3,2.41,.44,.119,0x9c6d46)
 })
}
function shelter(b:Batch,r:RNG){
 b.box(0,3.64,0,8.6,.21,2.63,0x466c7b)
 b.box(0,3.47,-1.14,8.67,.081,.092,white,S.lamp)
 for(const s of [-1,1])b.box(s*3.55,1.86,.2,.16,3.57,.16,silver)
 b.box(2.15,1.91,.3,2.65,2.86,.31,black)
 b.poster(2.15,1.91,.137,2.51,2.67,0,r.int(6))
 bench(b,-1.4,-.4,0)
}
function skyline(sc:Scenery){
 let b=new Batch(),d=new Batch()
 function finish(x:number,z:number){
  sc.attach(b,0,1980,x,z);sc.attach(d,DETAIL,823,x,z)
  b=new Batch();d=new Batch()
 }
 const r=new RNG(77665)
 for(let i=0;i<hotelX.length;i++){
  const x=hotelX[i]
  // Curved split fins rise into one continuous sky terrace.
  for(const side of [-1,1]){
   const point=(dx:number,t:number,front=0):V=>[x+dx*(.93+.07*t)+sin(t*3.14)*3.8,t*171,-192+side*(9.55+19*(1-t)**2+front)]
   for(let j=0;j<19;j++){
    const a=j/19,c=(j+1)/19
    b.quad(point(-37,a,8),point(37,a,8),point(37,c,8),point(-37,c,8),0x507e95,S.glass,[0,a*171,74,c*171])
    b.quad(point(-37,a,-8),point(37,a,-8),point(37,c,-8),point(-37,c,-8),0x608295,S.office,[0,a*171,74,c*171])
    for(const s of [-1,1]){
     b.quad(point(s*37,a,-8.2),point(s*37,a,8.2),point(s*37,c,8.2),point(s*37,c,-8.2),0xe6dbcf,S.wall)
     b.beam(point(s*37.29,a,8.26),point(s*37.29,c,8.26),.59,0xffdb9a,S.strip)
    }
    if(side>0){
     d.beam(point(-37,c,8.13),point(37,c,8.13),.42,0xe5c593,S.strip)
     for(let k=-3;k<=3;k++)d.beam(point(k*9,a,8.18),point(k*9,c,8.18),.44,0xa4b8c6)
    }
   }
  }
  b.box(x,4.3,-192,78,8.3,68,0x506879,S.glass)
  b.box(x,8.47,-192,79,.46,69,0xffd89a,S.strip)
 }
 for(let i=0;i<4;i++){
  const y=[170,174,178.4,179][i],w=[166,181,189,190][i],h=[5.2,3.8,2.91,.65][i]
  b.oval(356,y,-192,w,h,35+i*2.2,[0x554438,0xe9a760,0xe8dfce,0xffde9d][i],i===1||i===3?S.strip:0,56,6)
 }
 for(let i=0;i<43;i++){
  const x=r.range(208,503)
  palm(d,x,-189+r.range(-13,16),r.range(4.3,9.8),r,179)
 }
 b.cyl(451,183,-192,18,7,0x647787,S.glass,24)
 b.cyl(451,187,-192,22,1,0xffd48f,S.strip,24)
 finish(356,-192)
 // White lotus at the water's edge.
 b.cyl(43,5,-48,14,10,0xdad0c5,0,28,18)
 b.cyl(43,9.85,-48,17,2,0x4999bc,S.glass,28,18)
 for(let i=0;i<11;i++){
  const a=i*TAU/11,h=r.range(14,25),len=r.range(24,34)
  const p=(f:number,s:number):V=>{
   const ang=a+(.222+.142*f)*s,dist=10+(len-10)*f
   return [43+dist*cos(ang),9+h*f**1.64-abs(s)*5*f,-48+dist*sin(ang)]
  }
  for(let j=0;j<7;j++)for(const s of [-1,1]){
   const f=j/7,t=(j+1)/7
   b.quad(p(f,0),p(f,s),p(t,s),p(t,0),s>0?0xffe9e3:0xd9e2ec,S.wall)
   b.beam(p(f,s),p(t,s),.19,0xea99cd,S.strip)
  }
 }
 // Giant observation wheel and its truss.
 finish(43,-48)
 b.place(wheel.x,0,wheel.z,.37,()=>{
  for(const s of [-1,1]){
   b.beam([s*31,0,14],[0,80,6],2.21,white)
   b.beam([s*31,0,-14],[0,80,-6],2.21,white)
   b.ring([0,80,s*2.18],72,.66,s<0?0x5cdaff:0xfe996a,S.neon,96,true)
   b.ring([0,80,s*2.18],69,.41,white,S.strip,96,true)
   for(let j=0;j<36;j++){
    const a=j*TAU/36
    b.beam([0,80,s*5.5],[69*cos(a),80+69*sin(a),s*2.18],.111,silver)
   }
  }
  b.tube([0,80,-7],[0,80,7],4.06,0x9cd4ff,S.strip,18)
  b.box(0,6,0,58,12,15,0x5a8491,S.glass)
 })
 finish(wheel.x,wheel.z)
 supertrees.forEach((p,i)=>{
  const h=i===3?55:r.range(30,47)
  const c=[0xf67697,0xaa7aff,0x5eecee,0xe662ff][i%4]
  b.cyl(p.x,h*.41,p.z,4.7,h*.83,0x39654c,0,14,2.8)
  const top=.32*h
  for(let j=0;j<19;j++){
   const a=j*TAU/19
   const branch=(u:number,t:number):V=>{
    const angle=a+u*t,r=3.33+top*u*u
    return [p.x+r*cos(angle),h*(.48+u*.52),p.z+r*sin(angle)]
   }
   for(let k=0;k<5;k++){
    const f=k/5,t=(k+1)/5
    b.beam(branch(f,.42),branch(t,.42),.211,c,S.strip)
    d.beam(branch(f,-.38),branch(t,-.38),.18,0x885571)
   }
  }
  b.cyl(p.x,h*.84,p.z,6,3,0x645278,0,24,9)
  b.ring([p.x,h*.87,p.z],8.8,.47,c,S.neon,28)
  b.ring([p.x,h,p.z],top+3.33,.25,c,S.strip,32)
  if(i>0){
   const prev=supertrees[i-1]
   d.beam([p.x,19,p.z],[prev.x,19,prev.z],1.77,0xd09243,S.strip,.48)
  }
 })
 // Glowing twin conservatories.
 finish(785,-189)
 for(const s of [-1,1]){
  b.oval(918+s*35,1,5,32,29,59,0x7db2bd,S.window,24,10)
  for(let k=-5;k<=5;k++){
   const f=k/6,r=Math.sqrt(1-f*f)
   b.ring([918+s*35,1,5+59*f],32*r,.43,0xdef9ec,S.strip,18,true,0,Math.PI,.91)
  }
 }
 finish(918,5)
}
function crane(b:Batch,x:number,z:number){
 for(const dx of [-22,22])for(const dz of [-12,12])b.beam([x+dx,0,z+dz],[x+dx,46,z+dz],2.8,0xb74b30)
 b.box(x,46,z,53,3,31,0xbc4529)
 b.box(x-26,50,z,128,3,5,0xc64a32)
 b.box(x+12,61,z,5,24,6,0x933824)
 for(const sign of [-1,1])b.beam([x+12,73,z],[x+sign*57-29,52,z],.37,silver)
 b.box(x+12,73,z,1.4,1.2,1.4,red,S.red)
 b.box(x-49,46,z,6,5,6,amber)
 b.beam([x-49,45,z],[x-49,23,z],.27,black)
 b.box(x-49,22,z,3,1.66,13,amber)
}
function ship(b:Batch,x:number,z:number,a:number){
 const rng=new RNG(abs(floor(x))+1)
 b.place(x,-1.8,z,a,()=>{
  b.box(0,1,0,24,5,121,0x8e3836)
  b.box(0,5,0,24.1,4,123,0x263743)
  b.box(0,13,46,19,13,20,white,S.hdb)
  for(let i=0;i<6;i++)for(const s of [-1,1])b.box(s*5.5,10,-50+i*14,10.3,rng.range(4.4,9.2),13.5,rng.pick([roof,0x4a7076,white,0xba9144]))
 })
}
function shoreline(world:World,sc:Scenery){
 const b=new Batch(),r=new RNG(165)
 for(const [x,z,yaw,len] of [[-147,-81,Math.PI,518],[-147,-81,Math.PI/2,733],[-147,437,Math.PI/2,733],[582,-82,Math.PI,203],[582,246,Math.PI,193]]){
  for(let i=0;i<len;i+=16.6){
   const p=offset(at(x,z),yaw,i,8)
   if(water(p.x,p.z)||world.road.nearest(p,true).d<13||world.inside(p,2))continue
   palm(b,p.x,p.z,r.range(7.1,12),r)
   if(r.chance(.7))bench(b,p.x+2.7,p.z,yaw-Math.PI*.5)
  }
 }
 sc.attach(b,SMALL,1110,167,125)
}
