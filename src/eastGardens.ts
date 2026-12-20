import {Batch,S,tone} from './geometry'
import {rainTree,shrub,plant} from './greenery'
import {cos,sin,RNG,TAU} from './math'
import {gardenTrees,gate,point,terraces,verandah} from './eastLots'
import {koonZ} from './katong'
import {DETAIL,FINE,GROUND} from './render'
import type {StreetBuilder} from './roads'

const brass=0xb69257,iron=0x344141
function flowers(f:Batch,x:number,y:number,z:number,r:RNG,amount:number,col:number,w:number,h:number){
 for(let k=0;k<amount;k++){
  const u=x+r.range(-w,w),v=y+r.range(-h,h),j=z+r.range(-w*.571,w*.571)
  const t=r.range(.04,.113)
  const shade=tone(col,r.range(.786,1.251))
  const a=r.range(-.641,.641)
  for(const slant of [-.37,1]){
   const dx=t*sin(slant+a),dz=t*cos(slant+a)
   f.quad([u-dx,v,j-dz],[u-dz*.43,v+.82*t,j+dx*.43],[u+dx,v,j+dz],[u+dz*.429,v-t,j-dx*.429],shade,S.stucco)
  }
 }
}
export function vines(b:Batch,leaf:Batch,d:Batch,x:number,y:number,z:number,r:RNG,span:number,side=1){
 const flowersIn=r.pick([0xff76a8,0xf64b62,0xfff2d7,0xdd2167,0xff8a59,0xe72158])
 const width=span/6
 for(let k=0;k<6;k++){
  const l=x+(k-2.5)*width
  const h=r.range(.27,1.047)
  const p=z+r.range(-.08,.09)
  plant(leaf,l,y-h,p,width*2.97,.62+h,r.range(-.61,.61),r.int(4),side*.223,0xffffff)
  plant(leaf,l,y-.35,p,width*2.46,.83,r.range(-.42,.42),6,side*.099,0xffffff)
  flowers(d,l,y+.014,p-side*.168,r,8,flowersIn,width*.719,.323)
  if(k%2===0)flowers(d,l,y-h*.5,p-side*.145,r,7,flowersIn,width*.529,.236)
 }
 b.box(x,y,z+.063*side,span,.24,.394,0x974d32,S.wall)
 b.box(x,y+.094,z+.06*side,span+.041,.06,.428,0xe6cf97,S.stucco)
}
function fan(b:Batch,x:number,y:number,z:number,s:number){
 b.box(x,y,z,.895,.638,.394,0xc4beb0,S.stucco)
 b.panel(x+.273,y,z-.199,.216,.51,0,0x878e85,S.grate)
 b.panel(x+.283,y+.032,z-.206,.156,.089,0,0x3c747d,0)
 b.tube([x-.123,y,z-.21],[x-.123,y,z-.227],.262,0x55504e,0,12)
 for(let i=0;i<10;i++){
  const a=i*.628,l=.25*sin(a),t=.25*cos(a)
  b.quad([x-.123,y,z-.23],[x-.114,y+.018,z-.231],[x-.112+l,y+t,z-.231],[x-.121+l,y-.013+t,z-.231],0xa69f86,0)
 }
 b.tube([x-.123,y,z-.23],[x-.123,y,z-.261],.073,0xe2ded0,0,8)
 b.beam([x+.443*s,y,z],[x+.639*s,y,z],.051,0xaaa997)
 b.beam([x+.639*s,y,z],[x+.639*s,.423,z],.038,0x7a7d76)
}
export function pavementGardens(sc:StreetBuilder){
 const bark=new Batch(),leaves=new Batch(),beds=new Batch(),close=new Batch(),far=new Batch(),soil=new Batch()
 const r=new RNG(5856)
 for(const q of gardenTrees){
  const {x,z,h}=q
  rainTree(bark,leaves,x,z,h,r)
  soil.tile(x,.16,z,1.268,1.026,0x4b4635,S.wall)
  soil.tile(x,.166,z,1.197,.93,0x624d39,S.granite)
  sc.shade(q,4.6,3.76,.659)
  for(let k=0;k<5;k++){
   const a=k*TAU/5
   shrub(beds,x+.44*sin(a),z+.335*cos(a),r,k%2?7:5,.483)
  }
  for(let m=0;m<25;m++){
   const u=x+r.range(-2.866,2.815),v=z+r.range(-1.931,1.237)
   const width=r.range(.05,.139)
   const y=v>koonZ-4.528&&v<koonZ+4.528?.055:.179
   close.tile(u,y,v,width,width*.435,r.pick([0x9a7533,0x6c7736,0x596935,0xbd8748]),0,r.range(0,6))
  }
 }
 // Recessed service doors, air conditioners, rain pipes, roof hatches.
 for(const a of terraces){
  const n=a.n,edge=verandah-a.face
  const u=point(a,-2.68,gate-a.face+.855)
  shrub(beds,u.x,u.z,r,n%4+4,1.129,.514)
  if(n%3!==1){
   const v=point(a,2.39,gate-a.face+1.594)
   shrub(beds,v.x,v.z,r,4+(n+2)%4,1.312,.693)
  }
  const corner=n===4||n===5||n===11||n===14||n===21||n===27||n===31||n===36||n===40
  if(corner||n%8===1){
   const front=point(a,(n%2?-1:1)*1.985,edge-.691)
   vines(far,beds,close,front.x,4.382+r.range(-.109,.178),front.z,r,n%2===0?2.74:2.054,a.s)
  }
  far.place(a.x,0,a.z,a.yaw,()=>{
   far.panel(-2,.991,a.d+.031,1.42,1.982,Math.PI,0x474136,S.blinds,[0,0,1,21])
   for(const x of [-2.224,-.391,1.642]){
    far.box(x,5.811,a.d+.031,1.217,1.71,.098,0xefe0c3,S.stucco)
    far.panel(x,5.811,a.d+.09,1.096,1.586,Math.PI,0x345d5b,S.blinds,[0,0,1,21])
   }
   far.box(.31,3.637,a.d+.44,a.w-.05,.134,.978,0x755348)
   far.box(3.181,3.887,a.d+.173,.132,7.317,.144,0x998d76)
   if(n%3===2){
    far.box(-1.39,9.991,13.454,.88,1.31,.972,0xeaddc2,S.stucco)
    far.box(-1.39,10.678,13.454,1.141,.142,1.19,0x907661)
   }
   if(n%2===0)far.place(-.631,0,a.d+.25,Math.PI,()=>fan(far,0,2.51,0,1))
   if(a.col%10===9||a.col%10===0){
    const j=a.col%10===9?a.s:-a.s
    far.place(j*a.w*.5,0,7.394,j*Math.PI*.5,()=>{
     for(let k=0;k<3;k++)fan(far,(k-1)*2.723,3.321,.023,j)
     for(let i=0;i<4;i++){
      far.box(i*3.18-4.746,5.772,-.053,1.873,1.572,.168,0xffe7c8,S.stucco)
      far.panel(i*3.18-4.746,5.772,-.159,1.746,1.417,0,0x3a5b51,S.blinds,[0,0,1,21])
     }
     for(let i=-1;i<=1;i+=2){
      far.box(i*4.77,3.94,-.127,.129,7.768,.134,iron)
      far.box(i*4.77,.81,-.13,.158,.115,.156,brass)
     }
    })
   }
  })
 }
 sc.attach(soil,GROUND,282,1837,koonZ)
 sc.attach(bark,DETAIL,445,1837,koonZ,'trunk')
 sc.attach(leaves,DETAIL,429,1837,koonZ,'leaf')
 sc.attach(beds,DETAIL,243,1837,koonZ,'leaf')
 sc.attach(far,DETAIL,329,1837,koonZ)
 sc.attach(close,FINE,188,1837,koonZ)
}
