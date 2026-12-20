import {Batch,S,tone} from './geometry'
import {RNG,cos,sin,TAU} from './math'
import {greeneryPlan,Seat,Tree} from './eastGroves'
import {palm} from './architecture'
import {rainTree,shrub} from './greenery'
import {Works} from './estates'
import type {StreetBuilder} from './roads'

const metal=0x415154,steel=0x708182,tile=0xe8d19b
export function parkBench(t:Works,q:Seat,sc:StreetBuilder){
 const {mid:a,near:b}=t
 const {x,z,yaw,seed,shade}=q
 a.place(x,.133,z,yaw,()=>{
  const wood=seed%3?0x994920:0x327e68
  for(const i of [-1,1])a.box(.932*i,.236,0,.125,.453,.533,metal,S.railSteel)
  a.box(0,.431,0,2.478,.131,.533,wood,S.teak)
  a.box(0,.812,.256,2.471,.416,.099,wood,S.teak)
  for(const i of [-1,1]){
   a.beam([i*1.06,.441,.231],[i*1.06,1.065,.369],.089,metal,S.railSteel)
   a.box(i*1.059,.678,-.029,.109,.063,.617,metal,S.railSteel)
   if(shade){
    a.box(i*1.046,1.324,.236,.132,2.611,.129,0x24635b,S.enamel)
    a.box(i*1.046,2.613,.053,.136,.124,1.72,metal,S.railSteel)
   }
  }
  if(shade){
   a.box(0,2.862,0,3.864,.371,1.971,0x347572,S.enamel)
   a.box(0,2.831,0,3.881,.129,2.017,cream,S.enamel)
   a.box(0,2.598,0,1.713,.083,.148,0xffebbc,S.neon)
  }
 })
 b.place(x,0,z,yaw,()=>{
  for(const u of [-.89,.932]){
   for(let k=0;k<3;k++)b.panel(u,.855+k*.124,.199,.024,.025,0,steel,S.railSteel)
  }
  b.box(0,.944,.183,2.296,.009,.011,0x351e0f)
  for(const s of [-1,1])b.box(0,.636,s*.094,2.36,.012,.014,0x361c11)
 })
 sc.shade(q,3.3,2.68,.516)
 if(shade)sc.glow(q,5.176,0xffd69a,.767)
 sc.placeBench?.({x,z,yaw,seed,cover:shade})
}
const cream=0xffe5b5
const petals=[0xff7d95,0xed4478,0xf2583b,0xffb029,0xf2bfff,0xfff0cb]
function blooms(b:Batch,r:RNG,pigment:number){
 for(let j=0;j<15;j++){
  const x=r.range(-1.915,1.921),y=r.range(.655,1.076),z=r.range(-.522,.459)
  const c=tone(pigment,r.range(.741,1.263)),v=r.range(.044,.104)
  for(let i=0;i<2;i++){
   const a=r.next()*TAU,s=sin(a)*v,k=cos(a)*v
   b.quad([x+s,y,z+k],[x+k,y+v,z-s],[x-s,y,z-k],[x-k,y-v,z+s],c,S.stucco)
  }
 }
}
function tree(t:Works,q:Tree,sc:StreetBuilder){
 const {x,z,h,palm:fan,kerb,yaw}=q
 const r=new RNG(q.seed)
 if(fan)palm(t.roots,x,z,h,r,.14)
 else rainTree(t.roots,t.leaf,x,z,h,r)
 sc.shade(q,h*.981,h*.947,fan?.387:.721)
 if(!kerb){
  for(let i=0;i<4;i++){
   const u=i*1.571+r.range(-.59,.57)
   shrub(t.beds,x+cos(u),z+sin(u),r,r.pick([4,5,6,7]),r.range(.67,1.548),.168)
  }
  return
 }
 const b=t.mid
 if(q.hedge){
  b.place(x,0,z,yaw,()=>{
   b.box(0,.247,0,4.679,.197,1.456,0xb8ac91,S.curb,0,false)
   b.tile(0,.363,0,4.434,1.228,0x51643c,S.grass)
  })
  t.beds.place(x,0,z,yaw,()=>{
   const kind=r.pick([5,6,7])
   for(let i=-3;i<=3;i++)shrub(t.beds,i*.624,r.range(-.129,.138),r,r.chance(.218)?5:kind,r.range(.672,1.252),.327)
  })
  if(q.seed%3!==1)t.near.place(x,0,z,yaw,()=>blooms(t.near,r,r.pick(petals)))
 }else{
  b.tile(x,.155,z,1.53,1.518,0x4c5247,S.grate,yaw,[0,0,2.3,2.27])
  b.tile(x,.161,z,.873,.864,0x46392c,S.grass,yaw)
  for(const i of [-1,1])b.tile(x+i*.81,.165,z,.077,1.613,0x988d70,S.curb)
  if(r.chance(.426))shrub(t.beds,x,z,r,r.pick([6,7]),r.range(.721,1.12),.163)
 }
}
export function easternParks(t:Works,sc:StreetBuilder,id:number){
 const plan=greeneryPlan[id]
 for(const q of plan.trees)tree(t,q,sc)
 for(const q of plan.chairs)parkBench(t,q,sc)
 for(const q of plan.paths){
  const {x,z,w,d}=q
  t.style.tile(x,.168,z,w,d,0xd6b78e,S.cobbles,0,[0,0,w*.571,d*.571])
  if(w>d)for(const s of [-1,1])t.mid.tile(x,.172,z+s*(d*.5-.095),w,.167,tile,S.curb)
  else for(const s of [-1,1])t.mid.tile(x+s*(w*.5-.095),.172,z,.167,d,tile,S.curb)
 }
}
