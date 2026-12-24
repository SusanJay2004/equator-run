import {walk,access,condenser} from './roofHardware'
import {Batch,S} from './geometry'
import {boards,cableY,cables,fixtures,stairs,wire,tiles} from './roofs'
import {abs,RNG,TAU} from './math'
import {lots,shopNav} from './gelam'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE} from './render'

const gold=0xff8125,lemon=0xffce44,lime=0x42e0c4,ink=0x152731,graphite=0x31414b,wireGrey=0x525653
const silver=0xa8b9bc,ivory=0xf5dabe,wood=0xa56341,teal=0x137a79,brick=0x973e34

function skyWire(b:Batch,m:Batch,sc:StreetBuilder){
 for(const {a,b:end} of cables){
  // Clear the north-south ridge walk and the east-west cable approach.
  const yaw=abs(a.x-end.x)>4?TAU/8:0
  for(const q of [a,end]){
   const b=new Batch()
   b.place(q.x,q.y,q.z,yaw,()=>{
    for(const s of [-1,1]){
     b.box(s*1.923,cableY*.5-.611,0,.155,cableY+1.97,.182,ink)
     b.box(s*1.887,1.592,.031,.212,3.739,.303,teal)
     b.box(s*1.779,1.688,0,.048,2.24,.34,lime,S.strip)
     b.beam([s*1.994,cableY+1.25,0],[s*.54,cableY+.244,0],.074,silver,S.chrome)
     b.beam([s*1.88,cableY*.692,0],[s*1.88,-.467,s*1.57],.084,graphite)
     b.box(s*1.923,cableY+1.174,0,.176,.21,.176,gold,S.neon)
     b.box(s*.84,.118,0,.38,.174,3.029,graphite)
    }
    b.box(0,cableY+.217,0,4.218,.221,.337,graphite)
    b.box(0,cableY+.353,0,3.76,.052,.28,lime,S.guide)
    b.cyl(0,cableY+.165,0,.152,.436,lemon,0,8)
    m.place(q.x,q.y,q.z,yaw,()=>{
     m.box(0,-.078,0,3.54,.13,3.162,teal)
     for(const s of [-1,1])m.box(0,.015,s*1.421,3.65,.043,.094,lime,S.guide)
    })
   })
   sc.attach(b,DETAIL,415,q.x,q.z,'awning')
   m.place(q.x,q.y,q.z,yaw,()=>{
    m.ring([0,.018,0],1.121,.043,lime,S.strip,16)
    m.ring([0,.019,0],.87,.061,lemon,S.guide,16)
   })
  }
  for(let i=0;i<26;i++){
   const p=wire(a,end,i/26),q=wire(a,end,(i+1)/26)
   b.beam([p.x,p.y,p.z],[q.x,q.y,q.z],.072,wireGrey,S.railSteel)
   if(i%4===2)m.box(p.x,p.y+.069,p.z,.114,.093,.114,gold,S.strip)
  }
 }
}
function details(b:Batch,m:Batch){
 // Small silhouettes at the gutters leave the ridges and landing zones open.
 for(const a of lots){
  const side=a.id%2===0?1:-1,t=shopNav(a,1.831,side*a.w*.132)
  if(abs(t.z+362.52)<4.3||abs(t.z+436.81)<3.76||abs(t.z+315.32)<3.6)continue
  const y=tiles(t.x,t.z)
  const p=new RNG(a.seed)
  b.place(t.x,y,t.z,a.yaw,()=>{
   if(a.seed%4===1){
    b.cyl(0,.59,0,.456,1.787,0x396779,S.enamel,9)
    for(const h of [.096,.604,1.316])b.cyl(0,h,0,.467,.063,graphite,0,9)
    b.cyl(0,1.55,0,.502,.136,ink,0,9)
   }else if(a.seed%3===0){
    const h=p.range(2.18,3.181)
    b.cyl(0,h*.41,0,.056,h*1.25,silver,0,6)
    b.box(0,h,0,.047,.05,1.764,graphite)
    for(let i=0;i<=4;i++)b.box(0,h+.038,i*.331-.761,.817+i*.144,.034,.042,silver)
    b.box(0,.23,0,.359,1.234,.567,wood)
   }else{
    b.box(0,.263,0,.69,1.357,.939,a.id%3?0x8c7369:brick)
    b.box(0,.971,0,.831,.201,1.069,ivory)
    b.cyl(0,1.245,0,.222,.414,graphite,0,8,.162)
   }
  })
  m.place(t.x,y,t.z,a.yaw,()=>{
   for(let i=0;i<2;i++){
    const u=.52+i*.201,h=.721-i*.144
    m.tube([u,-.47,0],[u,h,0],.036,wireGrey,S.railSteel,5)
    m.tube([u,h,0],[.205,h,0],.036,wireGrey,S.railSteel,5)
   }
  })
 }
}
export function roofscape(sc:StreetBuilder){
 const b=new Batch(),m=new Batch()
 for(const plank of boards)walk(b,plank)
 for(const q of fixtures){
  if(!q.bar){condenser(b,m,q);continue}
  const trim=new Batch()
  condenser(trim,m,q)
  sc.attach(trim,DETAIL,363,q.x,q.z,'awning')
 }
 access(b,m,stairs);skyWire(b,m,sc);details(b,m)
 sc.attach(b,DETAIL,431,717.5,-376)
 sc.attach(m,FINE,187,717.5,-376)
}
