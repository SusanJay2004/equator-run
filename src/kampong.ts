import {Batch,Ink,S,tone,UV,V} from './geometry'
import {abs,at,cos,dist,floor,lerp,max,min,offset,P,RNG,sin,TAU} from './math'
import {axis,gelamArt,gelamTables,inset,lanes,Lot,lotBounds,lots,masjid,palmSites,shopLevel} from './gelam'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE,GROUND} from './render'
import {peak,roofEnd,roofRise} from './roofs'

const ivory=0xfbeace,dark=0x2a2527,iron=0x323e40,brass=0xe2a357,warm=0xffd079,leaf=0x165841
const white=0xffffff,wood=0x88532d,red=0xa73729,blue=0x307080
const paints=[0xe6aa41,0xeed5b4,0x88c8be,0xcd7470,0xf0bc82,0x89b6db,0x239c9e,0xe69251,0xe7d094]
const spice=[0x803532,0x237268,0xb64b24,0x243e52,0x46593f,0x714350,0x204e72,0x1e5e57]
const lamps=[0xfbb552,0xff7625,0xff9648,0xfebf6c,0xf7cc80,0xff5849]
const jewel=[0xff7735,0x3bb5bf,0xeb4c89,0xffb632,0xb456cf,0x4bb388,0xffc37a]

const placard=(n:number):UV=>[(n%4+.011)/4,(7-floor(n/4)+.044)/24,(n%4+.989)/4,(7-floor(n/4)+.956)/24]
const merch=(n:number):UV=>[(n%3+.009)/3,(3-floor(n/3)+.013)/6,(n%3+.991)/3,(3-floor(n/3)+.987)/6]
const painting=(n:number):UV=>[(n%2+.011)/2,(5-floor(n/2)+.013)/6,(n%2+.989)/2,(5-floor(n/2)+.987)/6]

function sign(b:Batch,x:number,y:number,z:number,w:number,h:number,yaw:number,n:number,c:Ink=0xbbffff){
 b.box(x,y,z,w+.054,h+.065,.124,dark,0,yaw)
 b.panel(x+sin(yaw)*.073,y,z-cos(yaw)*.073,w,h,yaw,c,S.streetSign,placard(n))
}

// Shops are built in the coordinate frame of the open frontage. The back
// wall and the side returns match the solid volumes used by the controller.
function shell(b:Batch,l:Lot,paint:number,ac:number){
 const {w,d,h}=l
 b.box(0,h*.5,(d+inset)*.5,w,h,d-inset,paint,S.wall,0,false)
 for(const s of [-1,1])b.box(s*w*.5,(h-.02)*.5,(d+inset)*.5,.059,h-.02,d-inset-.25,paint,S.wall,0,false)
 b.box(0,(h+shopLevel)*.5,inset*.5,w,h-shopLevel,inset,paint,S.wall)
 for(const s of [-1,1])b.box((w*.5-.128)*s,shopLevel*.5,inset*.5,.256,shopLevel,inset,paint,S.wall,0,false)
 b.box(0,h,.03,w+.03,.413,.761,ivory)
 b.box(0,4.62,-.158,w+.044,.926,.329,ac)
 const lean=roofRise(l)
 const ridge=[peak(l),h+lean],roof=l.row>=8?0x944333:l.seed%3?0xb14a30:0x893323
 for(const s of [-1,1]){
  const z=roofEnd(l,s===-1),x=s*w/2
  b.quad([-w/2,h+.06,z],[w/2,h+.06,z],[w/2,ridge[1],ridge[0]],[-w/2,ridge[1],ridge[0]],roof,S.tileRoof,[0,0,w,d*.53])
  b.tri([x,h,0],[x,h+lean,ridge[0]],[x,h,d],paint,S.wall)
 }
 b.box(0,h+lean+.02,ridge[0],w,.181,.323,roof)
}
function blinds(b:Batch,x:number,y:number,w:number,n:number,ink:number){
 const a=(n%3+.009)/3,t=(1-floor(n/3)+.011)/2,s=w*.5
 const um=[0,.223,.263,.737,.777,1],depth=[.393,.286,.148,.148,.286,.393]
 b.box(x,y,-.063,w+.128,2.572,.134,ivory,S.wall)
 for(let k=0;k<5;k++){
  const m=um[k],u=um[k+1]
  const ax=x+s*(1-2*m),bx=x+s*(1-2*u)
  b.quad([ax,y-1.22,-depth[k]],[bx,y-1.22,-depth[k+1]],[bx,y+1.22,-depth[k+1]],[ax,y+1.22,-depth[k]],ink,S.casement,[a+m*.3275,t,a+u*.3275,t+.49])
 }
 for(const s of [-1,1])b.panel(x+s*w*.5,y,-.251,.318,2.448,s*TAU/4,ivory,S.wall)
}
function upstairs(b:Batch,l:Lot,ac:number){
 const {w,h}=l,col=l.row<2?ivory:ac
 const family=(l.index+l.row*7)%6
 for(const y of l.row>=6&&l.row<8?[6.7,10.28]:[6.79]){
  const n=l.row<4&&l.seed%3===0?2:3
  const span=(w-.76)/n
  for(let i=0;i<n;i++)blinds(b,(i-(n-1)*.5)*span,y,min(2.582,span-.15),family,(l.seed+i*41)&0xffffff)
  b.box(0,y-1.37,-.242,w,.184,.641,ivory)
  b.box(0,y+1.326,-.21,w,.137,.528,ac)
 }
 for(const s of [-1,1]){
  b.box(s*(w*.5-.169),h*.5,-.179,.352,h,.384,ivory)
  for(const y of [4.75,5.21,h-.564])b.box(s*(w*.5-.169),y,-.25,.455,.213,.51,col)
 }
 b.box(0,h-.457,-.176,w,.241,.46,ac)
 if(l.row<2){
  for(let i=-3;i<=3;i++)b.panel(i*w*.116,h-1.011,-.035,w*.103,.725,0,ac,S.pierced,[0,0,4,3])
  if(l.index%2){
   for(const [u,v] of [[.96,.46],[.73,.417],[.52,.362]])b.box(0,h+.61-(u-.52)*1.79,-.209,w*u,v,.487,ivory)
   b.box(0,h+.873,-.213,w*.531,.121,.523,ac)
  }
 }else if(l.row>=2&&l.row<6&&l.seed%3===2){
  b.box(0,5.138,-.665,w-.15,.223,1.62,ac)
  b.box(0,6.03,-1.39,w-.37,.111,.125,iron)
  for(let i=0;i<=14;i++)b.panel((w-.317)*(i/14-.5),5.651,-1.39,.083,.795,0,iron,S.matte)
 }
}
function storefront(b:Batch,l:Lot,ac:number){
 const {w,goods}=l
 const depth=l.row<2?1.73:1.148
 const n=4*goods+((floor(l.seed/19)+l.index)%4)
 const tile=merch(goods)
 // Two bays of merchandise, one at the back and one recessed on either side.
 b.box(0,2.14,inset-.027,w-.39,4,.108,wood,S.teak)
 for(const s of [-1,1]){
  b.panel(s*w*.191,2.212,inset-.108,w*.375,3.315,0,0xdbffff,S.souk,tile)
  b.box(s*(w*.5-.439),2.13,inset*.5,.489,4.25,inset,ac)
  b.panel(s*(w*.5-.714),2.029,1.546,2.98,3.344,-s*Math.PI/2,0xacffff,S.souk,tile)
  b.box(s*(w*.5-.656),.636,1.58,1.3,.978,3.16,wood,S.teak)
  b.box(s*(w*.5-.694),1.163,1.586,1.371,.113,3.18,0xbd8958)
 }
 b.box(0,2.114,inset-.151,.096,4,.147,iron)
 b.box(0,.624,inset-.441,w-2.3,.882,.915,wood,S.teak)
 b.box(0,1.075,inset-.456,w-2.18,.125,.944,0xcc9560)
 b.tile(0,.196,1.49,w-.43,3.278,0xc9af91,S.tiles)
 b.box(0,4.12,-depth*.5,w,.231,depth+.02,ivory)
 b.box(0,4.499,-depth,w,1.119,.259,ac)
 b.box(0,5.108,-depth+.12,w,.179,.687,ivory)
 sign(b,0,4.51,-depth-.17,w*.648,1.213,0,n)
 if(l.row<2){
  b.box(w*.5,.548,-1.62,.644,.8,.62,ac)
  b.box(w*.5,2.069,-1.62,.449,3.87,.422,ivory)
  b.box(w*.5,3.679,-1.62,.637,.273,.54,ac)
  for(const s of [-1,1])b.beam([s*w*.49,3.44,-1.62],[s*w*.376,4.027,-1.62],.161,ac)
 }else{
  const hue=l.seed%3===0?0xc25734:ac
  for(let i=0;i<13;i++){
   const a=w*(i/13-.5),c=a+w/13,clr=i%2||l.seed%5===0?hue:0xfbe6b9
   b.quad([c,3.45,-1.85],[a,3.45,-1.85],[a,3.97,-.44],[c,3.97,-.44],clr,S.cloth)
   b.panel((a+c)/2,3.332,-1.851,w/13,.245,0,clr,S.cloth)
  }
 }
 if(l.index%2===0||l.row<=1){
  const flat=(l.index%2===0?1:-1)*(w*.5-.43)
  b.box(flat,5.58,-1.618,.073,.073,3.351,iron)
  b.box(flat,4.86,-2.447,.101,1.038,1.59,ac)
  for(const side of [-1,1])
   b.panel(flat+.073*side,4.87,-2.447,1.539,.938,side*TAU/4,white,S.streetSign,placard(n))
 }
}
function trim(b:Batch,l:Lot,ac:number){
 const {w,h}=l
 b.box(0,3.816,1.41,w-.8,.14,.144,0xffd78a,S.lamp)
 for(const s of [-1,1]){
  const u=s*(w*.5-.183)
  b.cyl(u,h*.569,-.439,.061,h*.835,ac,S.matte,6,.061,false)
  for(let i=1;i<=4;i++)b.box(u,h*(i*.2+.07),-.437,.164,.071,.163,iron)
  for(const y of [1.27,2.313,3.282])b.box(s*(w*.5-.932),y,1.621,.682,.084,3.02,dark)
  b.box(s*(w*.5-.385),1.942,-.156,.19,3.69,.15,ac)
 }
}
export function buildShops(base:Batch,sc:StreetBuilder){
 for(let row=0;row<12;row++){
  const group=lots.filter(p=>p.row===row),mid=new Batch(),detail=new Batch()
  for(const l of group){
   const {x,z,yaw}=l
   const ac=spice[(l.index+row*3)%spice.length],paint=paints[(l.index*2+row+floor(l.seed/43))%paints.length]
   base.place(x,0,z,yaw,()=>shell(base,l,paint,ac))
   mid.place(x,0,z,yaw,()=>{upstairs(mid,l,ac);storefront(mid,l,ac)})
   detail.place(x,0,z,yaw,()=>{trim(detail,l,ac);goods(detail,l,ac)})
   for(const dir of [-1,1]){
    const end=offset(l,yaw,-l.d*.5,dir*(l.w*.5+.13))
    if(!lots.some(q=>abs(q.x-x)<.12&&abs(q.z-end.z)<q.w*.5)&&!gelamArt.some(q=>dist(q,end)<1.67)){
     mid.place(end.x,0,end.z,yaw+dir*TAU/4,()=>endWall(mid,l,ac))
    }
   }
   const a=lotBounds(l)
   sc.shade(a,a.w+5.24,a.d+4.76,.859)
   sc.glow(offset(l,yaw,.55),10,lamps[l.goods],.729)
   sc.glow(offset(l,yaw,4.388),8.84,l.row<2?0xffc390:lamps[l.goods],.293)
  }
  const c=group[floor(group.length/2)]
  sc.attach(mid,DETAIL,324,c.x,c.z)
  sc.attach(detail,FINE,138,c.x,c.z)
 }
 const b=new Batch()
 for(const a of gelamArt)b.place(a.x,0,a.z,a.yaw,()=>{
  b.panel(0,4.455,-.064,12.683,8.456,0,white,S.fresco,painting(a.piece))
  b.box(0,8.734,-.173,12.952,.212,.422,ivory)
  b.box(0,.301,-.123,12.897,.27,.373,dark)
  for(const s of [-1,1])b.box(6.428*s,4.421,-.115,.17,8.606,.31,ivory)
  sc.glow(offset(a,a.yaw,2),9,0xffdcc8,.735)
 })
 sc.attach(b,DETAIL,419,axis,-361)
 square(sc)
}
function lantern(b:Batch,x:number,y:number,z:number,r:number,col:Ink,top:number){
 const R=r*1.52
 b.cyl(x,(y+R+top)/2,z,r*.068,top-y-R,dark,0,4,r*.068,false)
 b.cyl(x,y+R*.729,z,r,.562*R,dark,S.dome,7,r*.268,false)
 b.cyl(x,y,z,r,R,col,S.lamp,8,r,false)
 b.cyl(x,y-R*.696,z,r*.305,.462*R,brass,S.dome,7,r)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  b.panel(x+sin(a)*r,y,z-cos(a)*r,r*.981,R,a,brass,S.pierced,[0,0,2,2])
 }
}

function goods(b:Batch,l:Lot,ac:number){
 const r=new RNG(l.seed+9),{w}=l,side=r.pick([-1,1]),sx=side*(w*.5-.92)
 const range=w*.5-1.61
 const z=2.704
 if(l.goods===0||l.goods===2){
  const carpet=l.goods===2
  for(let i=0;i<(carpet?5:9);i++){
   const d=.41+i*(carpet?.548:.282)
   const x=sx+r.range(-.17,.17),h=r.range(.68,1.748)
   const radius=carpet?.218:.115
   const tex=merch(l.goods),a=tex[0]+(i%5)*.059
   for(let k=0;k<8;k++){
    const pt=(u:number,y:number):V=>[x+sin(u*TAU/8)*radius,y,d+cos(u*TAU/8)*radius]
    b.quad(pt(k,1.214),pt(k+1,1.214),pt(k+1,1.214+h),pt(k,1.214+h),0xffefe9,S.batik,[a+k*.007,tex[1],a+(k+1)*.007,tex[3]])
   }
   b.cyl(x,1.21+h,d,radius*.774,.041,0xf1cf84,0,7)
  }
  for(let i=0;i<5;i++)b.box(side*1.053,1.151+i*.063,z-.033,.917,.072,.581,r.pick(spice),S.cloth,r.range(-.14,.14))
  for(const s of [-1,1]){
   const x=s*(w*.5-.688)
   b.box(x,3.192,.038,.927,.047,.067,brass)
   b.panel(x,2.209,.03,.893,1.952,0,white,S.batik,merch(carpet?2:0))
  }
 }else if(l.goods===1){
  for(let i=0;i<8;i++){
   const x=(i/7-.5)*(w-1.7),y=2.648+.542*sin(1.716*i+l.seed)
   lantern(b,x,abs(x)>range-.66?y-.326:max(2.7,y),.276,r.range(.118,.203),r.pick(jewel),3.91)
  }
  for(const s of [-1,1]){
   const x=s*range*.69
   b.cyl(x,1.381,z,.083,.481,brass,S.dome,6,.031)
   b.cyl(x,1.578,z,.293,.31,r.pick(jewel),S.silk,9,.144)
   b.cyl(x,1.766,z,.169,.053,brass,S.dome,9)
  }
 }else if(l.goods===3){
  for(const s of [-1,1]){
   const x=s*range*.599
   b.cyl(x,1.161,z,.455,.051,brass,S.dome,12)
   for(let i=0;i<=6;i++){
    const u=x+.276*sin(i*TAU/7),v=z+.281*cos(i*TAU/7),h=r.range(.131,.264),radius=r.range(.036,.079)
    b.cyl(u,1.186+h*.5,v,radius,h,r.pick([...jewel,leaf,brass]),S.enamel,6,radius*.891)
    b.cyl(u,1.206+h,v,radius*.571,.063,brass,S.chrome,6)
   }
  }
  lantern(b,sx,2.285,.459,.137,r.pick(jewel),3.956)
 }else if(l.goods===4){
  const x=range*.638*side
  b.box(x,1.24,z,.754,.181,.503,iron)
  b.box(x,1.51,z+.1,.721,.49,.368,red,S.enamel)
  b.box(x,1.692,z,.755,.171,.529,red,S.enamel)
  b.box(x,1.632,z-.26,.68,.093,.051,brass,S.chrome)
  for(let i=0;i<3;i++){
   b.cyl(x+.207*(i-1),1.847,z,.054,.134,ivory,S.enamel,7,.077)
   const a=-x+.247*(i-1)
   b.cyl(a,1.21,z,.104,.148,r.pick([0xa43027,0x226046,ivory,brass]),S.enamel,8)
   b.cyl(a,1.33,z,.106,.094,ivory,S.enamel,8)
  }
  for(const dx of [-1.59,0,1.59]){
   b.cyl(dx,3.736,.851,.017,.75,iron,0,4)
   b.cyl(dx,3.315,.851,.188,.231,brass,S.dome,9,.053)
   b.oval(dx,3.191,.851,.11,.08,.11,warm,S.lamp,7,3)
  }
 }else{
  for(const s of [-1,0,1]){
   const x=s*1.171
   b.box(x,1.315,z,.774,.348,.574,wood,S.teak)
   for(let i=0;i<5;i++){
    const y=1.546+i*.049
    b.box(x,y,z-.216+i*.112,.55,.437,.032,r.pick(spice),S.cloth)
    const v=merch(5)
    const u=v[0]+(i%3)*.073
    b.panel(x,y,z-.237+i*.112,.517,.416,0,white,S.souk,[u,v[1]+.083,u+.073,v[1]+.137])
   }
  }
  for(let i=0;i<3;i++){
   const x=sx+side*.3
   b.box(x,1.774+i*.033,.426+i*.297,.151,.891,.742,dark)
   b.tube([x,1.729,.419+i*.322],[x-side*.115,1.729,.419+i*.322],.146,brass,0,10)
  }
 }
 // Sales tablet and a small wood plinth facing the entrance.
 if(l.goods!==5){
  b.box(0,1.167,z,.287,.066,.212,iron)
  b.box(0,1.297,z,.231,.212,.028,dark)
  b.panel(0,1.297,z-.022,.211,.197,0,0x496675,S.led)
 }
}

function endWall(b:Batch,l:Lot,ac:number){
 const {d,h}=l
 const n=l.row<2?24:l.row<6?(l.row%2?26:25):27
 b.box(0,.627,-.029,d-.088,.851,.282,ac,S.brick)
 b.box(0,1.116,-.173,d-.024,.133,.354,ivory)
 b.box(0,4.681,-.067,d,.29,.444,ac)
 b.box(0,h-.312,-.078,d,.413,.38,ivory)
 const id=(l.id+floor(l.d))%6
 for(const s of [-1,1]){
  blinds(b,s*d*.294,6.758,2.071,id,l.seed)
  if(h>12)blinds(b,s*d*.294,10.24,2.071,id,l.seed)
  const x=(d*.5-.457)*s
  b.cyl(x,h*.51,-.215,.116,h-.267,tone(ac,.82),0,7)
  for(let i=0;i<4;i++)b.box(x,i*2.31+.79,-.226,.263,.116,.266,iron)
  if(s===1&&l.id%3!==0){
   b.box(4.49,2.576,-.191,1.677,2.591,.215,ac)
   b.panel(4.49,2.59,-.318,1.55,2.278,0,ivory,S.shutter,[0,0,1.55,2.19])
   for(const a of [-1,1])b.box(4.49+a*.893,2.476,-.281,.124,2.597,.192,ivory)
  }
 }
 const x=(l.index%2===1?-1:1)*.58
 b.box(x,1.914,-.226,2.689,3.528,.28,ivory)
 b.box(x,1.808,-.386,2.356,3.186,.156,ac,S.teak)
 for(const s of [-1,1]){
  const u=x+s*.546
  b.panel(u,2.277,-.488,.958,1.78,0,dark,S.shutter,[0,0,.958,1.78])
  b.box(x+s*.153,1.39,-.544,.082,.37,.132,brass,S.chrome)
  b.panel(u,.794,-.488,.896,.729,0,tone(ac,.657),S.wall)
 }
 b.box(x,3.846,-.485,3.86,.189,1.163,ac)
 b.box(x,3.715,-.928,3.668,.139,.127,warm,S.strip)
 b.box(-3.311,4.934,-.248,1.89,.305,.545,ac)
 b.box(-3.333,3.126,-.308,1.47,1.142,.613,0xe8dbb9,S.utility)
 b.cyl(-3.78,2.094,-.337,.057,1.685,iron,0,6)
 b.box(-3.836,1.533,-.32,.613,.712,.527,iron)
 if(l.id%4===0)b.poster(-3.36,1.818,-.613,.83,1.258,0,1)
 if(!(l.index===6&&(l.row===0||l.row===4||l.row===5)))sign(b,0,h*.792,-.173,3.84,1.161,0,n,0x62ffff)
 if(l.row<2)sign(b,-4.482,4.037,-.528,2.224,.762,0,27)
}
function furniture(b:Batch,p:P,i:number){
 const shade=spice[(i*3+5)%spice.length]
 b.place(p.x,0,p.z,0,()=>{
  b.cyl(0,.604,0,.068,.826,iron,0,7)
  b.cyl(0,.223,0,.338,.062,iron,0,9)
  b.cyl(0,1.003,0,.638,.081,wood,S.teak,14)
  b.cyl(0,1.032,0,.628,.038,0xffdeb0,S.enamel,14)
  for(const s of [-1,1]){
   b.cyl(.026*s,1.074,.352*s,.168,.034,ivory,S.enamel,9)
   b.cyl(.026*s,1.167,.352*s,.087,.176,shade,S.enamel,8,.109)
   b.cyl(.026*s,1.257,.352*s,.093,.009,0x6d4229,0,8)
   b.cyl(.016*s,.656,.931*s,.309,.097,shade,S.teak,10)
   for(const a of [-1,1])for(const k of [-1,1])b.beam([.189*a,.616,.931*s+.17*k],[.237*a,.19,.931*s+.214*k],.061,iron)
   for(const a of [-1,1])b.beam([.219*a,.631,1.096*s],[.227*a,1.213,1.217*s],.045,iron)
   b.box(0,1.138,1.196*s,.54,.16,.086,shade,S.teak)
  }
  if(i>=6)return
  b.cyl(0,1.9,0,.028,2.847,brass,0,6)
  for(let k=0;k<10;k++){
   const tess=(k:number,r:number,y:number):V=>[r*sin(TAU*k/10),y,r*cos(TAU*k/10)]
   const p=tess(k,1.53,2.687),q=tess(k+1,1.53,2.687),c=k%2?shade:tone(shade,1.19)
   b.tri([0,3.221,0],p,q,c,S.cloth)
   b.quad(p,q,tess(k+1,1.53,2.48),tess(k,1.53,2.48),c,S.silk)
   b.beam([0,3.185,0],p,.042,ivory)
   if(k%2===0)b.cyl(p[0],2.471,p[2],.042,.082,warm,S.lamp,6)
  }
 })
}
function festoon(b:Batch,p:P,w:number,y:number,seed:number){
 const r=new RNG(seed)
 const count=13
 const point=(i:number):V=>[p.x+w*(i/count-.5),y-.767*sin(Math.PI*i/count),p.z]
 let a=point(0)
 for(let i=1;i<=count;i++){
  const q=point(i)
  b.beam(a,q,.023,dark)
  if(i<count){
   const [x,h,z]=q
   if(i===4||i===9){
    const v=h-r.range(.417,.761)
    lantern(b,x,v,z,.191,r.pick(jewel),h)
    b.cyl(x,v-.365,z,.042,.255,brass,S.lamp,6)
   }else b.cyl(x,h-.069,z,.062,.135,i%3?warm:0xfff5c6,S.lamp,7,.039)
  }
  a=q
 }
}
function square(sc:StreetBuilder){
 const b=new Batch(),m=new Batch(),g=new Batch()
 for(let j=0;j<palmSites.length;j++){
  const p=palmSites[j],r=j%10>5?.701:.91
  const {x,z}=p
  b.cyl(x,.309,z,r,.279,0xad7059,S.cobbles,14,r+.032)
  b.cyl(x,.469,z,r+.089,.113,ivory,S.sandstone,14)
  b.cyl(x,.528,z,r-.047,.024,0x392e1c,S.concrete,14)
  for(let i=0;i<11;i++){
   const a=i*TAU/11,dx=sin(a),dz=cos(a)
   const u=x+r*.612*dx,v=z+r*.612*dz,h=.941+.17*sin(27*i+j)
   for(const s of [-1,1]){
    const c=(i+j)%3===0?0x61923d:0x178750
    m.tri([u-dz*.184,.491,v+dx*.184],[u+dz*.184,.491,v-dx*.184],[u+s*.365*dx,h,v+s*.365*dz],c,S.foliage)
   }
   if(i%2===1)m.oval(u,h+.038,v,.103,.117,.118,0xc42d68,S.foliage,5,3)
  }
  b.cyl(x,.438,z,r+.024,.049,warm,S.lamp,14,r+.024,false)
  sc.glow(p,6.65,0xffb048,.335)
 }
 for(const [i,a] of gelamTables.entries()){
  furniture(m,a,i)
  sc.shade(a,3.74,4,.81)
 }
 // Edging stones, drain covers and an inlaid star in the square.
 for(const s of [-1,1]){
  for(const x of [6.465,7.217]){
   g.tile(axis+s*x,.19,-342.241,.217,68,0xf1d9af,S.cobbles)
   g.tile(axis+s*(x+.178),.191,-342.241,.104,68,0x635545,S.cobbles)
  }
  for(const p of lanes){
   const x=p+s*(p===axis?5.602:2.93)
   for(let j=0;j<9;j++)g.tile(x,.192,-312-j*7.981,.287,1.36,0x3c4547,S.grate)
  }
  g.tile(axis+s*1.526,.191,-341.79,.192,65,0x9d7158,S.cobbles)
 }
 for(let j=0;j<7;j++){
  const z=-310.17-j*11.413
  for(const i of [0,2])festoon(m,at(lanes[i],z),9.61,6.886+1.163*sin(j*2.413),574+j*7+i)
 }
 for(const z of [-310.4,-345.07,-374.203]){
  for(const s of [-1,1])festoon(m,at(axis+s*8.44,z),4.394,5.72,345+floor(-z))
 }
 for(let i=0;i<16;i++){
  const u=(i:number,t:number):V=>[axis+sin(TAU*i/16)*t,.196,-382.655+cos(TAU*i/16)*t]
  const a=u(i,1.737),q=u(i+1,1.737)
  g.tri([axis,.196,-382.655],a,q,i%2?0xce7437:0x2d7062,S.cobbles)
  g.tri(a,q,u(i+.5,i%2?3.357:5.814),i%2?0x20766d:0xfde693,S.cobbles)
 }
 for(const [i,x] of lanes.entries())for(const z of [-307.565,-377.91]){
  const sx=x+(i===1?8.311:4.896)
  b.cyl(sx,1.441,z,.078,2.567,iron,S.enamel,8)
  for(const a of [0,Math.PI])
   b.panel(sx,3.021,z-.082*cos(a),2.373,.736,a,0xb8ffff,S.streetSign,placard([25,24,26][i]))
  b.box(sx,3.021,z,2.414,.78,.096,ivory)
  b.box(sx,3.504,z,2.517,.136,.231,iron)
  b.box(sx,3.409,z,2.266,.051,.244,0xffc882,S.lamp)
 }
 sc.attach(b,DETAIL,383,axis,-365)
 sc.attach(m,FINE,194,axis,-365)
 sc.attach(g,GROUND,446,axis,-365)
}
