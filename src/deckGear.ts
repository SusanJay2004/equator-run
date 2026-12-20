import {S,V} from './geometry'
import {berth,decks,fittings} from './liner'
import {sleeves} from './vinyl'
import {sin,cos,RNG,TAU,abs} from './math'
import {Shipyard,white,pearl,navy,putty,brass,cham,warm,red,orange,lagoon,teal,lemon,oak,burl,deep,cyan,steel,wine,edgeStrip} from './shipyard'

export function deckGear(q:Shipyard){
 const {keel:b,room:r,fine:f,trim:t}=q,rng=new RNG(824013)
 for(const {u,v,k,a,id} of sleeves){
  q.place(u,decks[k]+2.77,v,a,()=>{
   const w=k?3.419:3.812
   r.box(0,0,0,w+.318,w+.318,.186,brass,S.gilt)
   r.box(0,0,-.096,w+.211,w+.211,.084,navy,S.marine)
   r.box(0,0,-.132,w+.063,w+.063,.074,cham,S.gilt)
   const m=id%3/3,n=id<3?.5:0
   q.cover.panel(0,0,-.171,w,w,0,white,0,[m+.004,n+.006,m+1/3-.004,n+.494])
   r.box(0,w*.5+.316,-.287,2.93,.139,.581,navy,S.marine)
   r.box(0,w*.5+.241,-.423,2.658,.061,.23,warm,S.strip)
   f.box(0,-w*.5-.292,-.093,1.64,.213,.083,brass,S.gilt)
   for(let i=0;i<=id;i++)f.box((i-id*.5)*.169,-w*.5-.292,-.141,.095,.136,.036,navy,S.marine)
  })
 }
 for(const {x,z,w,d,h,floor,style} of fittings){
  q.place(x,decks[floor],z,z<0?Math.PI:0,()=>{
   if(style==='winch'||style==='bitt'){
    r.box(0,.131,0,w,.261,d,navy,S.marine)
    f.box(0,.286,0,w-.131,.055,d-.124,steel,S.machined)
    for(const s of [-1,1])for(const k of [-1,1]){
     f.cyl((w*.5-.158)*s,.314,(d*.5-.154)*k,.079,.073,putty,S.railSteel,6)
    }
    if(style==='bitt'){
     for(const s of [-1,1]){
      r.cyl(s*.65,.569,0,.293,.561,teal,S.marine,10)
      r.cyl(s*.65,.901,0,.392,.171,steel,S.machined,12)
     }
    }else{
     t.tube([-1.34,.937,0],[1.34,.937,0],.469,teal,S.marine,14)
     for(let s=-1;s<=1;s++){
      t.tube([s*1.172-.083,.917,0],[s*1.172+.083,.917,0],.689,orange,S.marine,16)
      r.box(s*1.163,.629,0,.192,.781,1.492,navy,S.marine)
     }
     for(let k=0;k<18;k++){
      const a=(k-9)*.124
      f.tube([a,.935,0],[a+.109,.935,0],.519,0xb4a69c,S.cloth,12,.521,false)
     }
     for(const s of [-1,1])r.box(0,.38,s*1.215,2.291,.193,.344,navy,S.marine)
    }
   }
   if(style==='ring'){
    r.box(0,.846,0,.175,1.691,.17,pearl,S.marine)
    r.ring([0,1.163,-.175],.512,.193,orange,S.marine,20,true)
    for(let i=0;i<4;i++){
     const u=i*Math.PI*.5
     f.ring([0,1.163,-.175],.512,.199,pearl,S.marine,2,true,u-.197,u+.197)
    }
    f.ring([0,1.163,-.175],.647,.041,0xbec7c2,S.cloth,12,true)
   }
   if(style==='brace'){
    b.box(0,h*.447,0,w*.851,h*.915,d*.823,pearl,S.marine)
    t.box(0,.37,0,w,.749,d,teal,S.marine)
    t.box(0,.751,0,w,.081,d,brass,S.gilt)
    b.box(0,h-.532,0,w,1.044,d,pearl,S.marine)
    for(const s of [-1,1])t.beam([0,h-1.99,0],[s*2.311,h-.39,0],.392,pearl,S.marine,.347)
    r.box(0,h*.51,.41*d,.113,2.928,.053,lemon,S.strip)
   }
   if(style==='plant'){
    r.cyl(0,.366,0,w*.291,.712,teal,S.flute,9,w*.469)
    r.cyl(0,.735,0,w*.471,.097,brass,S.gilt,9)
    r.cyl(0,.769,0,w*.389,.094,0x2c3a27,S.grass,9)
    for(let i=0;i<15;i++){
     const u=i*2.389,l=rng.range(.44,w*.69),mid=rng.range(1.26,1.671)
     const x=cos(u),z=sin(u)
     const point=(k:number,s:number):V=>{
      const spread=.122*sin(k*Math.PI)*s,reach=l*k
      return [reach*x-z*spread,.774+(mid-.774)*sin(k*2.164)-abs(spread)*.4,reach*z+x*spread]
     }
     const c=rng.pick([0x127259,0x658746,0xa0aa48,0x277336,0x948a31])
     for(let j=0;j<3;j++)r.quad(point(j/3,-1),point((j+1)/3,-1),point((j+1)/3,1),point(j/3,1),c,S.frond,[0,j/3,1,(j+1)/3])
     if(i%4===0){
      const [a,h,b]=point(.61,0)
      f.oval(a,h+.11,b,.114,.151,.116,i%8?0xff672b:0xffcf59,S.cloth,6,4)
     }
    }
   }
   if(style==='sofa'){
    r.box(0,.346,0,w,.594,d,teal,S.marine)
    r.box(0,.163,0,w+.016,.062,d+.012,cham,S.strip)
    for(let j=-1;j<=1;j++){
     r.box(j*1.551,.615,0,1.481,.226,1.433,pearl,S.cloth)
     r.box(j*1.551,.894,.611,1.496,.631,.276,0xd05d35,S.cloth)
    }
   }
   if(style==='parasol'){
    t.cyl(0,h*.472,0,.051,h,pearl,S.marine,7)
    r.cyl(0,.172,0,.234,.293,putty,S.machined,9)
    const p=(i:number):V=>[2.121*cos(i*TAU/16),h-.627,2.121*sin(i*TAU/16)]
    for(let i=0;i<16;i++){
     const c=i%2?0xc63043:pearl
     const a=p(i),b=p(i+1),center:V=[0,h,0]
     t.tri(a,b,center,c,S.cloth)
     r.beam(a,b,.046,c,S.cloth,.178)
     f.beam(a,center,.032,oak,S.teak)
    }
   }
   if(style==='lazy'){
    t.box(0,.253,0,w,.37,d,burl,S.teak)
    r.box(0,.455,-.577,w-.083,.178,d-1.19,pearl,S.cloth)
    t.beam([0,.439,.376],[0,1.107,1.465],w-.045,pearl,S.cloth,.176)
    for(const s of [-1,1]){
     f.box(s*.379,.552,-.577,.037,.047,d-1.19,0x076d79,S.cloth)
     f.beam([s*.379,.542,.383],[s*.379,1.191,1.433],.047,teal,S.cloth)
    }
    r.box(0,1.105,1.18,.721,.298,.416,0x158589,S.cloth)
   }
  })
 }
}
