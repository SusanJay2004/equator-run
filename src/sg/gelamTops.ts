import {Batch,V,unit,tone} from '../geometry'
import {RNG,abs,lerp,TAU,sin,cos} from '../math'
import {cableY,wire} from '../roofBoards'
import {walk,access,condenser} from '../roofHardware'
import {district} from './gelamCourse'
import {Eave,clayY,limitsAt,slopes,corner,roofAngle} from './gelamTiles'
import {Monuments,Studio} from './atelier'
import {F} from './fabric'

const ink=0x212833,teal=0x146f73,lime=0x47edc6,gold=0xffc044
const zinc=0x8e9b9e,iron=0x3c4044,stone=0xeddbbf,red=0x9f3823
const paints=[0xb1472c,0xb65039,0xbc6044,0xd06542,0x993c28,0xbe5231,0xd48063]
const {cables,boards,fixtures,stairs}=district
function clay(q:Studio,r:Eave,i:number){
 const {b}=q,rng=new RNG(6146+i)
 const start=r.walls[0][0],end=r.walls[r.walls.length-1][0]
 const crown=(z:number):V=>[r.x,r.y,z]
 const edge=(x:number,z:number):V=>[x,clayY(r,x),z]
 for(let j=0;j<r.walls.length-1;j++){
  const [z0,l0,h0]=r.walls[j],[z1,l1,h1]=r.walls[j+1]
  const n=Math.max(1,Math.round((z1-z0)/4.818))
  for(let k=0;k<n;k++){
   const t=k/n,v=(k+1)/n,z=lerp(z0,z1,t),u=lerp(z0,z1,v)
   const colour=rng.pick(paints)
   for(const s of [-1,1]){
    const a=s<0?l0:h0,c=s<0?l1:h1
    const p=edge(lerp(a,c,t),z),m=edge(lerp(a,c,v),u)
    const width=(abs(p[0]-r.x)+abs(m[0]-r.x))*.5
    const ridge=unit([r.pitch*s,1,0])
    const tile=rng.chance(.148)&&width>6.07&&u-z>2
    const cTile=tile?0x34454e:colour
    b.quad(crown(z),p,m,crown(u),cTile,tile?F.solar:F.clay,[0,z,width,u],ridge)
    // Stepped flashing between attached shophouses and a roll of half
    // cylinders on the ridgeline. A separate gutter follows each frontage.
    b.beam(crown(z),p,.136,tone(colour,.745),F.ceramic,.157)
    b.beam(p,m,.192,zinc,F.steel,.178)
    const low=(v:V):V=>[v[0],7.448,v[2]]
    b.quad(m,p,low(p),low(m),i<4?0xb3c2b5:stone,F.flute,[0,0,u-z,p[1]-7.448],unit([s,0,0]))
    const drop=(v:V):V=>[v[0]+s*.019,v[1]-.329,v[2]]
    b.beam(drop(p),drop(m),.127,iron,F.paint,.211)
    const fx=(t:number,d:number,y:number):V=>[lerp(p[0],m[0],t)+s*d,lerp(p[1],m[1],t)+y,lerp(z,u,t)]
    if(u-z>1.6){
     const lamp=rng.chance(.29)
     b.beam(fx(.12,.107,-.307),fx(.88,.107,-.307),.069,lamp?0xffcf8d:0x9de2d3,lamp?F.bulb:F.paint,.048)
     b.beam(fx(.047,.027,-.04),fx(.047,.027,7.43-p[1]),.077,iron,F.paint)
    }
   }
   b.tube(crown(z),crown(u),.141,red,F.ceramic,8)
   b.tube(crown(z),crown(z+.257),.168,0xe78c64,F.ceramic,9)
  }
 }
 for(const v of [start,end]){
  const {left:l,right:h}=limitsAt(r,v),a=edge(l,v),m=edge(h,v)
  const n:V=[0,0,v===start?-1:1]
  b.quad(a,m,[h,7.42,v],[l,7.42,v],stone,F.wall,undefined,n)
  b.tri(a,m,crown(v),stone,F.wall,n)
  b.beam(a,crown(v),.24,red,F.ceramic)
  b.beam(crown(v),m,.24,red,F.ceramic)
  for(let j=-3;j<=3;j++){
   b.box(r.x+j*.206,r.y-.692,v,.173,.794-.131*abs(j),.104,iron,F.grate)
  }
 }
}

// Condensate tanks, antennae and the curved petals of solar water heaters.
// Confine them to the gutters, away from egress, landings and crossovers.
function utilities(q:Studio,r:Eave,i:number){
 const b=q.b,rng=new RNG(3627+i)
 for(let z=r.walls[0][0]+4.6;z<r.walls[r.walls.length-1][0]-4.86;z+=rng.range(7.312,13.916)){
  if(boards.some(a=>abs(a.x-a.x1)>3&&abs(z-a.z)<3))continue
  if(cables.some(({a,b})=>abs(a.z-z)<4.111||abs(b.z-z)<3.983))continue
  const s=rng.chance(.5)?1:-1
  const {left,right}=limitsAt(r,z)
  const x=s<0?left+1.638:right-1.638
  if(abs(x-r.x)<3.297)continue
  const y=clayY(r,x),model=rng.int(4)
  q.place(x,y,z,0,()=>{
   if(!model){
    b.cyl(0,.533,0,.881,1.635,0x659ea7,F.steel,14)
    for(const h of [.23,.551,1.294])b.cyl(0,h,0,.91,.082,iron,F.steel,14)
    b.cyl(0,1.453,0,.918,.254,zinc,F.silver,14,.48)
    b.cyl(0,1.596,0,.348,.09,ink,F.rubber,12)
    b.tube([0,.18,0],[1.471,.18,0],.093,teal,F.steel)
    b.tube([1.471,.18,0],[1.471,-.96,0],.093,teal,F.steel)
   }else if(model===1){
    b.box(0,.184,0,1.731,1.264,2.873,0x969282,F.grate)
    for(const t of [-1,1])b.tile(0,.821,t*.682,1.34,1.34,ink,F.rotor,0,[0,0,1,1])
    for(const t of [-1,1])b.box(t*.841,.8,0,.074,.091,2.91,iron,F.silver)
   }else if(model===2){
    const h=rng.range(1.6,3.48)
    b.cyl(0,h*.5,0,.047,h+.317,iron,F.steel,6)
    b.cyl(0,h+.059,0,.067,.38,0xff5432,F.led,6)
    b.box(0,.174,0,.766,1.252,.705,0xcead87,F.stone)
    b.box(0,h-.304,0,.044,.057,1.61,zinc,F.silver)
    for(let j=-2;j<=2;j++)b.box(0,h-.293,j*.318,.84-.068*j,.061,.045,zinc,F.steel)
   }else{
    b.box(0,-.187,0,1.74,.854,2.37,ink,F.steel)
    const ring=(k:number):V=>[.98*cos(k),.641+.892*sin(k),-.818]
    for(let k=0;k<10;k++){
     const a=ring(k*TAU/20),c=ring((k+1)*TAU/20)
     b.quad(a,c,[c[0],c[1],1.159],[a[0],a[1],1.159],0x4f6b74,F.solar,[0,0,.344,1.921])
     for(const j of [0,1.977]){
      b.tube([a[0],a[1],a[2]+j],[c[0],c[1],c[2]+j],.041,zinc,F.silver,4,.041,false)
      b.tri([0,.136,a[2]+j],[a[0],a[1],a[2]+j],[c[0],c[1],c[2]+j],iron,F.steel,[0,0,j?1:-1])
     }
    }
    b.box(0,.372,.13,1.989,.537,2.061,0x97aaad,F.darkGlass)
   }
  })
 }
}

// Hold the structure in the world in all views. Only suppress a portal
// when the segment from the runner to the lens goes through its uprights.
function onSight(q:Studio,p:{x:number,z:number},build:(b:Batch)=>void){
 const b=new Batch()
 b.place(corner.x,0,corner.z,roofAngle,()=>build(b))
 const mesh=q.chunk.static(b,q.f.standard)!
 q.tick.push(()=>{
  const v=q.city.roofView
  mesh.visible=true
  if(!v)return
  const dx=v.eye.x-v.target.x,dz=v.eye.z-v.target.z,d=dx*dx+dz*dz
  if(d<.61)return
  const u=p.x-v.target.x,w=p.z-v.target.z,k=(u*dx+w*dz)/d
  if(k>.017&&k<1.39&&(u-dx*k)**2+(w-dz*k)**2<2.61**2)mesh.visible=false
 })
}
function suspended(q:Studio){
 const b=q.b
 for(const [i,l] of cables.entries()){
  for(const p of [l.a,l.b]){
   const y=cableY
   onSight(q,p,b=>b.place(p.x,p.y,p.z,TAU/8,()=>{
    b.box(0,-.161,0,3.929,.29,3.584,ink,F.steel)
    for(const s of [-1,1]){
     b.box(s*1.86,y*.472,0,.202,y+1.95,.257,iron,F.steel)
     b.box(s*1.824,1.307,.033,.265,3.792,.392,teal,F.paint)
     for(const j of [-1,1]){
      b.beam([s*1.867,y*.642,0],[s*1.867,-.213,j*1.83],.097,ink,F.steel)
      b.box(s*1.824,1.641,j*.246,.093,2.738,.044,lime,F.strip)
      b.box(s*1.219,.061,j*.986,.132,.16,1.58,iron,F.steel)
     }
     b.beam([s*1.931,y+.757,0],[s*.21,y+.092,0],.16,zinc,F.silver)
     b.cyl(s*1.86,y+.892,0,.096,.195,gold,F.led,8)
     b.box(0,.034,s*1.456,3.651,.035,.111,lime,F.strip)
    }
    b.box(0,y+.196,0,4.243,.243,.317,iron,F.steel)
    b.box(0,y+.337,0,3.77,.054,.309,lime,F.strip)
    b.cyl(0,y+.129,0,.19,.465,gold,F.paint,10)
    b.ring([0,.031,0],1.15,.047,lime,F.strip,28)
    for(let k=0;k<4;k++)b.ring([0,.039,0],.844,.134,gold,F.paint,6,false,k*1.57,k*1.57+1.23)
   }))
  }
  for(let j=0;j<31;j++){
   const p=wire(l.a,l.b,j/31),t=wire(l.a,l.b,(j+1)/31)
   b.tube([p.x,p.y,p.z],[t.x,t.y,t.z],.046,iron,F.steel,5,.046,false)
   if(j%4===3){
    b.box(p.x,p.y+.014,p.z,.139,.168,.169,gold,F.strip)
    b.tube([p.x,p.y+.075,p.z],[t.x,t.y+.075,t.z],.022,i===4?0xffb77c:lime,F.strip,5)
   }
  }
 }
 for(const [index,p] of stairs.entries()){
  const title=['HAJI LANE','ARAB STREET','BUSSORAH'][index]
  q.place(p.x,0,p.z-.462,Math.PI,()=>{
   b.box(0,4.491,-.142,2.236,.693,.148,ink,F.steel)
   q.w.name(b,title,0,4.498,-.223,1.934,.291,0,0xffcd97)
   for(const i of [-1,1])b.box(i*1.194,3.83,-.241,.091,2.407,.135,lime,F.strip)
   q.light(0,4.015,-1.254,5.37,0x68e8ee,2.183)
  })
 }
}
export function gelamTops(m:Monuments){
 m.site(820,-1661,690,q=>q.place(corner.x,0,corner.z,roofAngle,()=>{
  slopes.forEach((r,i)=>clay(q,r,i))
 }))
 m.site(820,-1661,369,q=>q.place(corner.x,0,corner.z,roofAngle,()=>{
  const b=q.b
  slopes.forEach((r,i)=>utilities(q,r,i))
  for(const plank of boards)walk(b,plank)
  for(const p of fixtures){
   if(p.bar){onSight(q,p,o=>condenser(o,o,p));continue}
   condenser(b,b,p)
   b.place(p.x,p.y,p.z,p.w>p.d?0:TAU/4,()=>{
    for(const x of [-1.315,0,1.315])b.tile(x,p.h+.042,0,.864,.864,ink,F.rotor,0,[0,0,1,1])
   })
  }
  access(b,b,stairs)
  suspended(q)
 }))
}
