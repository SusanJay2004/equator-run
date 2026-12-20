import {Batch,S,Ink,V,tone} from './geometry'
import {shrub} from './greenery'
import {markUV,numberUV,clubUV} from './marks'
import {liftCenter,pillars,Building,Block} from './world'
import {LightingMap} from './roads'
import {voidDeck} from './voidDeck'
import {at,cos,floor,offset,RNG,sin,TAU} from './math'

const ivory=0xf8eed5,cream=0xfff6ea,green=0x207360,peach=0xff974d,blue=0x4898b0,ink=0x193041,concrete=0xded5be,teal=0x1f8d91
const palettes=[
 [0xffe0b9,0xd4613b,0xf69d58,ivory],[0xd6eee2,0x087a79,0x60beb1,cream],
 [0xffebc8,0xc04634,0xdb864e,cream],[0xe5ebf1,0x325b9b,0x659bc0,0xf7d36f],
 [0xe2ebcf,0x46834e,0xb7cd68,0xfff0bd],[0xfae0d0,0x974655,0xe49a8a,ivory]
]
const clothes=[0xf24837,0xffefef,0x5c89ee,0xf7bc20,0x293c5f,0x50cac7,0xe97f7d,0xe6cfb7,0xa198d8,0x256b41]

function laundry(b:Batch,x:number,y:number,z:number,r:RNG){
 const pole=0x987453
 b.place(x,y,z,0,()=>{
  const dy=r.range(-.09,.04)
  b.beam([0,0,0],[0,dy,-2.83],.044,pole)
  for(let i=0;i<2;i++){
   const c=r.pick(clothes)
   const d=-.577-i*.974+r.range(-.04,.04),a=dy*(i+.5)*.39
   const h=r.range(.66,1.53)
   b.quad([-.016,a,d],[.003,a,d-.731],[.167,a-h-.096,d-.696],[.181,a-h,d],c,S.cloth)
   b.quad([.03,a,d],[.086,a,d-.735],[-.158,a-h+.098,d-.713],[-.112,a-h+.15,d+.016],tone(c,.84),S.cloth)
   if(r.chance(.4))b.quad([.16,a-h+.163,d],[.153,a-h+.081,d-.693],[.16,a-h+.029,d-.695],[.173,a-h+.106,d],cream,S.cloth)
  }
 })
}
function compressor(b:Batch,x:number,y:number,z:number){
 b.box(x,y,z,1.083,.731,.495,0xc7cac7)
 b.panel(x,y,z-.252,1.055,.708,0,cream,S.print,markUV(52))
 b.box(x,y-.406,z,1.124,.103,.512,0x796e66)
}
function lobby(b:Batch,m:Batch,n:Batch,p:Building,sc:LightingMap,accent:number){
 const q=liftCenter(p),unit=p.unit!
 b.box(q.x,2.102,q.z,7.2,4.204,7.5,accent)
 for(const c of pillars(p)){
  b.box(c.x,2.125,c.z,.79,4.25,.79,cream,0,0,false)
  m.box(c.x,.684,c.z,.823,1.27,.82,accent)
  m.box(c.x,1.45,c.z,.811,.129,.811,accent)
 }
 for(const a of [0,Math.PI]){
  const f=offset(q,a,3.8)
  sc.glow(offset(f,a,1.74),9,0xffd494,.79)
  sc.glow(offset(p,a,p.d*.5),14,0xffce92,.59)
  m.place(f.x,0,f.z,a,()=>{
   m.box(0,1.468,0,1.998,2.749,.201,ink)
   for(const s of [-1,1])m.box(.45*s,1.478,-.128,.877,2.567,.082,0xafb4af,S.chrome)
   m.panel(0,3.42,-.041,3.18,.776,0,cream,S.print,markUV(42))
   m.box(1.252,1.61,-.145,.172,.439,.108,ink)
   m.box(1.252,1.71,-.214,.076,.082,.015,peach,S.lamp)
   m.box(-2.26,1.54,-.047,2.175,1.47,.17,concrete)
   m.panel(-2.26,1.54,-.145,2.133,unit===4?1.167:1.415,0,cream,S.print,unit===4?clubUV(5):markUV(53))
   if(unit===4){
    m.box(-2.26,2.18,-.15,2.217,.096,.173,ink)
    m.box(-2.26,2.128,-.168,2.093,.047,.118,0xffd073,S.lamp)
    m.box(0,2.864,-.156,1.951,.089,.072,0x62f4c3,S.lamp)
   }
   m.panel(2.505,2.096,-.067,1.54,.953,0,cream,S.print,numberUV(unit))
  })
  const g=offset(p,a,.51*p.d)
  n.place(g.x,0,g.z,a,()=>{
   for(const k of [-2,-1,0,1,2]){
    n.box(k*8.1,3.726,.794,2.527,.083,.162,ivory,S.lamp)
    n.box(k*8.1,3.713,7.803,2.527,.086,.186,ivory,S.lamp)
    sc.glow(offset(g,a,-4.2,k*8.1),7.2,0xffc186,.644)
   }
   const card=a===0&&p.z< -635?3.57:-3.57
   n.box(card,1.768,3.21,3.3,1.875,.163,green)
   for(let k=0;k<5;k++)n.poster(card+(k-2)*.614,1.805,3.11,.564,1.231,0,(k+unit)%6)
   for(const k of [-1.31,1.31])n.box(card+k,.871,3.179,.126,1.422,.131,ink)
  })
 }
}
export function housing(base:Batch,mid:Batch,near:Batch,beds:Batch,p:Building,sc:LightingMap,coastal:boolean){
 const {x,z,w,d}=p,unit=p.unit!,r=new RNG(p.seed)
 const [color,accent,trim,band]=palettes[(floor(unit/4)+(unit%4===3?1:0))%palettes.length]
 const count=Math.max(9,Math.round((p.h-4.1)/3.1))
 const h=4.1+3.1*count
 base.box(x,(h+4.1)/2,z,w,h-4.1,d,color,S.hdb,0,false)
 base.box(x,4.067,z,w+.658,.488,d+.632,accent)
 base.box(x,h,z,w+.89,.84,d+.912,band)
 base.box(x,h+.712,z,w,.632,d,trim)
 base.box(x+w*(unit===4?.234:.237),h+2,z,7.74,3.6,8.1,ivory)
 base.box(x+w*(unit===4?.234:.237),h+3.815,z,8.13,.434,8.5,accent)
 if(unit%3!==1){
  mid.cyl(x-w*.254,h+2.02,z,2.4,3.52,0xb0a190,S.grate,10)
  mid.cyl(x-w*.254,h+3.86,z,2.56,.117,metal,0,10)
 }
 lobby(base,mid,near,p,sc,accent)
 voidDeck(mid,near,sc,p,accent)
 for(const side of [-1,1]){
  const a=side===1?Math.PI:0,f=offset(p,a,d/2)
  base.place(f.x,0,f.z,a,()=>{
   const u=w*.234*(side<0?1:-1)
   base.box(u,h*.5+2.23,-.43,5.986,h-3.6,1.076,accent)
   base.box(u+2.818,h*.5+2,-1.064,.97,h-4,.324,trim)
   base.box(u-2.761,h*.5+2,-1.064,.37,h-4,.32,band)
   base.panel(u-.383,h-5.05,-1.019,4.57,3.283,0,cream,S.print,numberUV(unit))
   base.panel(u-.283,5.13,-1.009,4.46,1.13,0,cream,S.print,markUV(coastal?41:40))
   for(const i of [-1,1])base.box(i*(w*.5-.91),h*.5+2,-.17,1.76,h-4,.47,trim)
  })
  mid.place(f.x,0,f.z,a,()=>{
   for(const v of [-1,1]){
    mid.box(v*w*.355,h*.5+2,-.37,.32,h-4,.44,ivory)
    mid.box(v*w*.378,h*.5+2,-.366,.119,h-4,.224,accent)
   }
   const left=side===1?1:-1
   for(let i=0;i<count;i++){
    const y=4.1+i*3.1
    if(i%4===0&&i>0)mid.box(0,y,-.311,w+.28,.35,.76,band)
    // Open access galleries in front of recessed windows.
    const x=left*w*.226
    mid.box(x,y+.101,-.833,w*.228,.21,1.704,band)
    mid.box(x,y+.668,-1.62,w*.228,1.029,.196,i%3?trim:accent)
    mid.box(x,y+1.227,-1.625,w*.234,.095,.203,band)
    for(const s of [-1,1])mid.box(x+s*w*.11,y+1.57,-1.569,.128,3.19,.18,ivory)
   }
  })
  near.place(f.x,0,f.z,a,()=>{
   for(let i=0;i<count&&i<13;i++){
    const y=4.1+i*3.1
    const pos=(side===1?-1:1)*w*.24
    if(i%2===0)near.box(-pos,y+2.82,-.851,2.12,.07,.198,ivory,S.lamp)
    for(const q of [w*.427,-w*.426,0]){
     if(r.chance(.38))compressor(near,q+1.32,y+.597,-.288)
     if(r.chance(.44)){
      const num=1+r.int(3)
      for(let j=0;j<num;j++)laundry(near,q-1.4+j*.73,y+1.94,-.024,r)
     }
    }
   }
   for(const dx of [-w*.337,w*.335]){
    near.box(dx,.519,-1.698,6.138,.799,1.535,concrete)
    for(let i=-2;i<=2;i++)shrub(beds,dx*cos(a)+f.x,f.z-cos(a)*1.72,r,4+((unit+i+4)%4),1.31,.849)
   }
  })
  const qa=side*Math.PI/2,q=offset(p,qa,w*.5+.1)
  base.place(q.x,0,q.z,qa,()=>{
   base.box(0,h*.5+2,-.242,9.245,h-4,.72,accent)
   base.box(-5,h*.5+2,-.468,.84,h-4,.34,trim)
   base.box(4.69,h*.5+2,-.576,.281,h-4,.27,band)
   base.panel(-.21,h-7.63,-.631,8.24,5.3,0,cream,S.print,numberUV(unit))
  })
  mid.place(q.x,0,q.z,qa,()=>{
   for(const y of [h-13,h-14.28,h-15.04,6,7])mid.box(0,y,-.628,9.212,.472,.065,band)
   mid.panel(-.21,h-11.49,-.652,8.21,1.931,0,cream,S.print,markUV(coastal?41:40))
   for(const k of [-1,1])mid.box(8.79*k,h*.5+2,-.15,.21,h-4,.248,trim)
  })
 }
}
const metal=0x696d70
