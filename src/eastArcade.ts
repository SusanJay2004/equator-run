import {Batch,S,tone} from './geometry'
import {addressUV,labelUV,merchants} from './eastIndex'
import {Works,placeWork} from './estates'
import {RNG,cos,sin} from './math'
import {Arcade,arcadeDoors,arcadeHeight,arcadeRoof,lineAt,postPitch,shopStart} from './townPlan'
import {arch,floral,hangingLamp} from './porcelainRow'
import {plant} from './greenery'
import type {StreetBuilder} from './roads'

const cream=0xffedd0,ice=0xfffbe9,wood=0x6a3426,iron=0x273642,teal=0x007164,blue=0x1b5272
const pigments=[
 [0xff9788,0xf4cd87,0xf9dcc6,0xbbedd8,0xffc68b,0xfba7a1],
 [0x5ac9b5,0xa6cdbc,0xfeebb1,0xffb865,0xe2857c,0x78b9ce],
 [0xffebce,0xf6d9a9,0xefbd8c,0xbdcab5,0xfeebd9,0xebded1],
 [0xc6e0dc,0xace6ee,0xf5a986,0xf6d169,0xe4d7bc,0xeaa3a0],
 [0xb3cf84,0x97ceca,0xc88070,0xf4c2ae,0xffced0,0xa2b1cc]
]
const louvres=[0x437c73,0x7c462f,0x532229,0x67754f,0x23538e,0x1a423e,0xfce9b2,0x406351]
const upper=(t:Works,y:number,w:number,col:number,lacquer:number,variation:number,r:RNG)=>{
 const {style,base,near,mid}=t
 const deco=variation===2||variation===4
 const stroke=deco?tone(lacquer,1.23):ice
 const xs=w<8.14?3:4,pitch=(w-1.631)/xs
 const pane=pitch*.734,height=deco?1.974:2.018
 base.panel(0,y+1.95,-.035,w-.063,3.88,0,col,S.stucco)
 base.box(0,y+.338,-.169,w-.052,.216,.415,cream,S.stucco)
 base.box(0,y+3.553,-.218,w+.045,.183,.609,cream,S.stucco)
 if(deco){
  style.box(0,y+3.416,-.114,w-.033,.054,.246,stroke)
  style.box(0,y+3.863,-.121,w-.063,.091,.263,stroke)
  mid.box(0,y+.59,-.107,w-.083,.118,.274,stroke)
 }
 for(let k=0;k<xs;k++){
  const x=(k+.5-xs*.5)*pitch,top=y+.84+height
  const wing=deco?0:r.pick([0,0,.16,.31,.91])
  base.panel(x,y+1.858,-.064,pane+.175,height+.176,0,iron,S.window)
  style.panel(x,y+1.861,-.076,pane+.065,height+.091,0,tone(lacquer,.51),0)
  for(const j of [-1,1]){
   const u=x+j*pane*.49
   const dx=u-j*pane*.231*cos(wing)
   const rz=-.11-pane*.241*sin(wing)
   style.panel(dx,y+1.878,rz,pane*.441,height-.063,j*wing,lacquer,S.blinds,[0,0,1,32])
   if(!deco)near.panel(dx,y+1.859,rz-.018,pane*.461,.061,j*wing,tone(lacquer,.718),S.stucco)
   mid.panel(x+j*(pane*.5+.066),y+1.877,-.101,.126,height+.161,0,stroke,S.stucco)
  }
  if(deco){
   mid.panel(x,top+.241,-.071,pane,.292,0,tone(stroke,.819),S.grille,[0,0,7,1])
   style.box(x,top+.397,-.156,pane+.264,.124,.44,ice)
  }else{
   mid.panel(x,top+.23,-.085,pane+.087,.431,0,k%2?0x7fa987:0xffad56,S.fanlight)
   arch(mid,x,top,-.133,pane*.5+.029,.457,.08,cream,8)
   floral(near,x,y+.595,-.092,pane,.256,k+variation,6,1)
  }
  style.panel(x,y+.81,-.184,pane+.298,.116,0,cream,S.stucco)
 }
 for(const s of [-1,1]){
  const x=(w*.5-.332)*s
  style.box(x,y+1.86,-.156,.297,3.494,.31,cream,S.stucco)
  mid.panel(x,y+1.93,-.319,.139,2.633,0,tone(col,.837),S.stucco)
  mid.box(x,y+3.124,-.201,.441,.237,.386,cream,S.stucco)
 }
}
function sign(b:Batch,x:number,y:number,z:number,w:number,h:number,yaw:number,id:number){
 b.box(x,y,z,w+.157,h+.149,.143,0x372d2b,0,yaw)
 b.panel(x+.078*sin(yaw),y,z-.078*cos(yaw),w,h,yaw,0xaa0000,S.streetSign,labelUV(id))
}
function front(t:Works,a:Arcade,k:number,r:RNG,trade:number){
 const {style,mid,near}=t
 const w=postPitch(a),z=shopStart
 const room=merchants[trade][2],color=parseInt(merchants[trade][3],16)
 const frame=tone(color,.65),paint=trade%2?iron:wood
 const shut=trade>7&&trade%5===0&&r.chance(.32)
 // Stall panels are recessed almost four metres from the outer wall.
 // There are no invisible colliders spanning the five-foot way.
 style.panel(0,1.989,z-.044,w-.122,3.68,0,paint,S.stucco)
 const parts=w>9.85?2:1,span=(w-.763)/parts
 for(let j=0;j<parts;j++){
  const x=(j+.5-parts*.5)*span
  if(shut)mid.panel(x,1.58,z-.065,span-.08,2.828,0,0x7d7b71,S.blinds,[0,0,1,33])
  else style.panel(x,1.637,z-.077,span-.115,2.847,0,(room<<16)+(k%7===3?0xff00:0),S.parlour)
  for(const c of [-1,1]){
   mid.panel(x+c*span*.447,1.64,z-.092,.151,2.94,0,paint,S.stucco)
   near.box(x+c*.188,1.251,z-.212,.041,.811,.146,0xb69754,S.gilt)
   near.panel(x+c*span*.171,1.616,z-.11,.087,2.882,0,iron,S.matte)
  }
  near.box(x,.204,z-.239,span,.123,.373,0xba9c79,S.terrazzo)
 }
 const wide=Math.min(5.768,w-.897)
 sign(mid,0,3.293,z-.158,wide,.895,0,trade)
 if(k%3===2||trade===21){
  const x=w*.379
  mid.beam([x,3.221,.22],[x,3.339,2.077],.066,iron)
  mid.box(x,2.948,1.222,.112,.482,1.686,frame)
  for(const s of [-1,1])mid.panel(x+.063*s,2.949,1.222,1.652,.453,s*Math.PI/2,0xaf0000,S.streetSign,labelUV(trade))
 }
 const canopy=trade%4!==3
 if(canopy){
  const end=trade%3===1?1.671:1.117
  const drops=trade%3===1?2.943:3.2
  for(let j=0;j<12;j++){
   const l=(j/12-.5)*(w-.238),v=l+(w-.238)/12,ink=j%2&&trade%2===0?ice:color
   mid.quad([l,drops,-end],[v,drops,-end],[v,3.973,-.126],[l,3.973,-.126],ink,S.stucco)
   mid.panel((l+v)*.5,drops-.123,-end,v-l,.246,0,ink,S.stucco)
  }
  near.box(0,drops-.244,-end,w-.23,.044,.056,cream)
  near.box(0,drops,-end+.058,w-.23,.063,.078,iron)
 }
 const plate=trade%5===1||trade===21||k%3===0
 if(plate)sign(style,0,3.984,-.263,Math.min(4.106,w-.838),.883,0,trade)
 else if(!canopy)mid.panel(0,3.948,-.262,w-.473,.383,0,frame,S.grille,[0,0,23,1])
 for(const j of [-1,1]){
  near.box(j*w*.407,3.658,2.241,.096,.076,1.046,0xffeac4,S.lamp)
  if(trade%4===0||trade===21)hangingLamp(mid,j*w*.311,2.964,.863,.245,trade%2?0xffbc5b:0xff5034)
 }
 if(trade===3||trade===5||trade===13){
  const x=-w*.346
  near.box(x,.731,z-.355,.629,1.116,.629,wood)
  near.panel(x,.761,z-.674,.523,.891,0,cream,S.poster,[.67,.502,.997,.994])
 }
 const q=lineAt(a,(k+.5-a.count*.5)*w,2.411)
 return {q,color}
}
export function arcadeShop(a:Arcade,k:number){
 if(a.id===130&&k===a.count-1)return 21
 return (a.trade+k*7+a.theme*3)%24
}
export function buildArcade(sc:StreetBuilder,t:Works,a:Arcade){
 const {base,mid,near,style}=t
 const h=arcadeHeight(a),w=postPitch(a),posts=arcadeDoors(a)
 const r=new RNG(3131+a.id*247)
 placeWork(t,a,()=>{
  const d=a.d,half=a.w*.5,z=shopStart,roof=r.pick([0x983f2b,0xc46739,0x7f412c,0xaa5441])
  base.box(0,(h+arcadeRoof)*.5,d*.5-.013,a.w,h-arcadeRoof,d,cream,S.stucco)
  base.box(0,arcadeRoof*.5,(z+d)*.5,a.w-.048,arcadeRoof,d-z,0x6d5c4a,S.wall,0,false)
  base.box(0,arcadeRoof+.103,-.016,a.w,.306,.289,cream,S.stucco)
  base.panel(0,(h+4.031)*.5,d+.012,a.w-.633,h-4.033,Math.PI,0xe6c19e,S.hdb,[0,0,a.count*10.5,a.deck*3.1])
  base.quad([-half,h+.129,-.539],[half,h+.129,-.539],[half,h+1.877,d*.5],[-half,h+1.877,d*.5],roof,S.tileRoof,[0,0,a.w,d*.55])
  base.quad([half,h+.129,d+.43],[-half,h+.129,d+.43],[-half,h+1.877,d*.5],[half,h+1.877,d*.5],roof,S.tileRoof,[0,0,a.w,d*.55])
  base.box(0,h+1.879,d*.5,a.w+.127,.253,.273,tone(roof,.83))
  for(const s of [-1,1]){
   base.tri([s*half,h,0],[s*half,h,d],[s*half,h+1.88,d*.5],cream,S.stucco)
   const x=s*(half+.027)
   mid.panel(x,1.898,d*.62,4.024,2.711,s*Math.PI*.5,0x98a7a8,S.blinds,[0,0,1,25])
   style.panel(x,6.193,d*.55,7.163,3.535,s*Math.PI*.5,0xf2e8d4,S.mural,[a.theme%3/3+.015,.52,a.theme%3/3+.32,.994])
  }
  mid.tile(0,.156,z*.499,a.w,z-.037,0xcbb8a1,S.terrazzo)
  mid.tile(0,.162,.696,a.w,.179,0x7e5344,S.mosaic)
  mid.tile(0,.162,z-.36,a.w,.14,0x916446,S.mosaic)
  near.tile(0,.17,1.048,a.w,.033,0xf1d2ae,S.stucco)
  for(const [k,x] of posts.entries()){
   const stroke=k%2?teal:blue
   base.box(x,1.954,.316,.423,3.827,.549,cream,S.stucco)
   mid.box(x,.678,.316,.472,1.083,.599,stroke,S.stucco)
   mid.box(x,1.174,.316,.546,.076,.661,ice,S.stucco)
   floral(near,x,.751,.012,.354,.687,k+a.id,2,4)
   mid.box(x,3.46,.316,.619,.251,.674,cream,S.stucco)
   mid.box(x,3.582,.316,.813,.133,.789,stroke,S.stucco)
   mid.box(x,3.642,2.029,.244,.144,3.738,cream,S.stucco)
   near.panel(x,2.054,.035,.265,.242,0,0x820000,S.streetSign,addressUV(1+(a.id+k)%64))
   if(k%3===1)near.box(x-.246,1.802,.263,.044,3.287,.076,iron)
  }
  for(let i=0;i<a.count;i++){
   const x=(i+.5-a.count*.5)*w
   const col=r.pick(pigments[a.theme]),lacquer=r.pick(louvres)
   const trade=arcadeShop(a,i),variant=(i%3===1?a.theme+1:a.theme)%5
   paintSpace(t,x,()=>{
    for(let k=0;k<a.deck;k++)upper(t,4.123+k*3.819,w,col,lacquer,variant,r)
    const {q}=front(t,a,i,r,trade)
    sc.glow(q,8.687,trade%3===0?0xff9654:0xffcf93,.681)
    const depth=lineAt(a,x,1.964)
    const side=a.yaw%(Math.PI)>.34
    sc.shade(depth,side?8:w*1.726,side?w*1.726:8,.634)
    mid.box(0,h+.018,-.364,w,.183,.684,wood)
    if(variant===4||variant===2){
     style.box(0,h+.553,-.006,w-.024,.917,.452,col,S.stucco)
     style.box(0,h+1.034,-.109,w-.047,.119,.667,cream,S.stucco)
     mid.panel(0,h+.605,-.237,w-.534,.576,0,tone(lacquer,.69),S.grille,[0,0,19,1])
    }else{
     for(const j of [-1,1])style.box(j*w*.438,h-.024,-.471,.183,.271,.923,cream)
    }
    if(i%5===3){
     mid.box(0,4.789,-.721,w*.565,.326,.631,0x9d5938,S.stucco)
     for(const dx of [-1,0,1])plant(t.beds,dx*1.583,4.81,-.813,2.21,.794,0,6,-.31,0xf3eebb)
    }
    mid.panel(0,1.299,d+.046,2.53,2.347,Math.PI,0x808178,S.blinds,[0,0,1,17])
    mid.box(-w*.427,h*.476,d+.161,.114,h*.948,.124,iron)
   })
  }
 })
}
function paintSpace(t:Works,x:number,draw:()=>void){placeWork(t,{x,z:0,yaw:0},draw)}
