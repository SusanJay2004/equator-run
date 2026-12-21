import {Batch,S,tone} from './geometry'
import {DETAIL,FINE,SMALL} from './render'
import {type Works,works,placeWork} from './estates'
import {arch,floral,floorMosaic,flowerPot,hangingLamp} from './porcelainRow'
import {RNG,at,cos,sin} from './math'
import {godowns,quayTop,riverMark,type Godown} from './riverPlan'
import type {StreetBuilder} from './roads'

const PI=Math.PI,ivory=0xffebc4,chalk=0xf3e0b5,white=0xf7eedc,red=0xb42525,iron=0x122f36,blue=0x227c89
const tar=0x272634,wood=0x5a2d1d,teak=0x8c5032,copper=0xd28a45,pine=0x125351,amber=0xffc167,lemon=0xffd53d,gilt=0xe39d47
const inks=[0x104f54,0x793029,0x254258,0x982a33,0x293a52,0x465733,0x278c91,0x8e2846,0x3a663e,0x71351c,0x302b35,0x225271]
const pick=(q:Godown)=>inks[(q.bay*7+2*q.zone)%inks.length]
const glass=[0xe8b27a,0x85dfe6,0x88aa92,0x9ecac4,0xecceb8,0xf2db84]

export function marquee(b:Batch,x:number,y:number,z:number,w:number,h:number,n:number,edge=iron,yaw=0){
 b.box(x,y,z,w+.119,h+.117,.151,edge,S.enamel,yaw)
 b.label(x+.083*sin(yaw),y,z-.083*cos(yaw),w,h,yaw,riverMark+n)
}
function eave(t:Works,q:Godown,w:number,y:number){
 const b=t.mid,f=t.near,k=q.bay,ink=pick(q),span=w-.73,color=k%2?ink:tone(q.tone,.771)
 // Striped valances sit below the shop sign. The arcade remains clear.
 const count=2*Math.round(span/.833)+1,step=span/count
 for(let j=0;j<count;j++){
  const u=-span*.5+step*j,v=u+step
  const c=j%2?ivory:color
  b.quad([u,y-.433,-1.415],[v,y-.433,-1.415],[v,y,-.107],[u,y,-.107],c,S.stucco)
  b.panel(u+step/2,y-.516,-1.423,step,.171,0,c,S.silk)
  f.tri([v,y-.599,-1.423],[u,y-.599,-1.423],[u+step*.5,y-.702,-1.432],c,S.silk)
 }
 f.box(0,y-.426,-1.41,span+.04,.042,.039,iron)
 for(const s of [-1,1]){
  const x=s*(span*.5-.053)
  b.tube([x,y-.844,-.064],[x,y-.424,-1.385],.029,tar,0,5)
  b.tube([x,y-.006,-.064],[x,y-.424,-1.385],.033,iron,0,5)
 }
}
// Positive indices are neighbouring businesses or a complementary
// showroom. Negative indices refer to an existing back room in Katong.
const shopRooms=[
 [0,-1],[1,19],[2,-6],[3,-2],[4,-8],[5,-4],[6,15],[7,-1],
 [8,-7],[9,0],[10,17],[11,16],[12,-6],[13,-6],[14,-2],[15,14],[16,11],[17,10],
 [18,-7],[15,6],[5,-2],[19,6],[20,-5],[10,17],[21,-6],[22,-5],[23,18],[23,15]
]
function shopWindow(b:Batch,x:number,y:number,z:number,w:number,h:number,k:number,i:number){
 const room=shopRooms[k][i]
 if(room<0)b.panel(x,y,z,w,h,0,(-room-1)<<16,S.parlour)
 else b.panel(x,y,z,w,h,0,(room+24)<<16,S.shop)
}
function glassDoors(t:Works,q:Godown,w:number,rear:boolean){
 const {base:b,style:a,mid:m,near:f}=t
 const river=!rear&&q.zone!==2,k=q.bay,light=pick(q)
 const width=w-1.019,parts=width>7.1?2:1,span=(width-.328*(parts-1))/parts
 const trim=river?light:k%2?pine:iron,dark=q.place===1&&rear
 b.box(0,2.067,.767,w-.033,3.797,1.609,dark?iron:trim,S.stucco)
 m.box(0,.421,-.141,w-.23,.365,.185,k%3?ivory:gilt,S.stucco)
 for(let i=0;i<parts;i++){
  const x=(i-(parts-1)*.5)*(span+.328)
  shopWindow(a,x,1.657,-.055,span,2.751,k,parts===1?0:rear?1-i:i)
  for(const s of [-1,1]){
   m.box(x+s*(span*.5+.028),1.743,-.131,.149,2.934,.167,wood,S.teak)
   m.panel(x+s*span*.197,1.656,-.074,.089,2.744,0,trim,S.stucco)
   f.box(x+s*.099,1.312,-.189,.038,.799,.149,copper,S.gilt)
   f.box(x+s*.167,2.397,-.103,.287,.152,.041,k%2?red:ivory,S.enamel)
  }
  f.panel(x,1.68,-.078,.056,2.667,0,wood,S.teak)
  f.box(x,.252,-.226,span-.046,.071,.395,0xb9b098,S.terrazzo)
  if(q.zone===0){
   m.panel(x,2.928,-.09,span,.252,0,glass[k%6],S.fanlight)
   m.box(x,2.788,-.14,span,.069,.135,teak,S.teak)
  }
 }
 if(q.zone===0&&!rear){
  const w0=w-.328
  floorMosaic(m,0,quayTop+.012,-1.479,w0,2.913,k,.319)
  m.tile(0,quayTop+.022,-1.345,w0-.701,1.568,0xb19974,S.terrazzo)
  for(const x of [-1,1])for(const z of [-2.383,-.37])
   f.tile(x*(w*.5-1.22),.24,z,.592,.276,copper,S.gilt)
 }
 const inside=q.zone!==0&&rear
 const bar=inside||q.zone===0||q.place===2||q.place===7
 m.box(0,3.025,-.21,w-.259,.086,.399,wood,S.teak)
 const spanSign=Math.min(w-1.129,bar?5.183:4.928)
 marquee(a,0,3.529,-.241,spanSign,.797,k,wood)
 if(!bar)eave(t,q,w,2.963)
 const blade=q.zone!==0&&(rear||k%3!==0)
 if(blade){
  const x=(k%2?-1:1)*(w*.5-.88)
  m.box(x,3.758,-1.293,.078,.125,2.422,tar)
  f.tube([x,3.862,-.091],[x,3.773,-2.066],.024,iron)
  for(const z of [-.612,-1.976])f.cyl(x,3.609,z,.023,.311,gilt,S.gilt,5)
  m.box(x,3.127,-1.301,.197,.633,2.194,iron,S.enamel)
  for(const s of [-1,1])m.label(x+s*.112,3.126,-1.301,2.112,.571,s*PI*.5,riverMark+k)
 }else for(const s of [-1,1])hangingLamp(m,s*(w*.5-1.037),3.197,-1.471,.252,k%3?0xff5636:0xffce76)
 for(const s of [-1,1]){
  const x=s*(w*.5-.204)
  a.box(x,2.152,-.184,.361,3.938,.313,k%3?chalk:light,S.stucco)
  m.box(x,.584,-.243,.414,.692,.432,trim,S.stucco)
  m.box(x,3.874,-.244,.467,.193,.451,ivory,S.stucco)
  if(!rear&&q.zone===0){
   a.box(s*(w*.5-.284),2.106,-2.206,.394,3.954,.371,ivory,S.stucco)
   m.box(s*(w*.5-.284),.719,-2.206,.46,1.076,.44,trim,S.stucco)
   m.box(s*(w*.5-.284),3.811,-2.206,.558,.256,.566,white,S.stucco)
   floral(f,s*(w*.5-.284),1.862,-2.409,.301,1.048,k+4,1,4)
   f.box(s*(w*.5-.285),1.296,-2.206,.521,.13,.479,chalk,S.stucco)
  }
 }
}
function fin(t:Works,x:number,y:number,z:number,w:number,h:number,c:number,k:number,open:number){
 const b=t.mid,f=t.near
 b.place(x,y,z,0,()=>f.place(x,y,z,0,()=>{
  b.panel(0,0,-.07,w,h,0,k%2?0x513332:iron,S.matte)
  const l=w*.47
  b.panel(0,.028,-.082,w-.076,h-.181,0,glass[k%6],S.casement)
  b.box(0,-h*.5,-.155,w+.368,.142,.314,white,S.stucco)
  b.box(0,h*.5,-.131,w+.296,.111,.241,white,S.stucco)
  for(const s of [-1,1]){
   b.box(s*w*.5,0,-.117,.081,h,.191,chalk,S.stucco)
   const turn=s*open
   const shutter=(a:Batch,detail:boolean)=>a.place(s*w*.473,0,-.197,turn,()=>{
    const u=-s*l*.499
    if(detail){
     for(const side of [-1,1]){
      a.box(u+side*l*.448,0,-.027,.062,h-.083,.079,c,S.enamel)
      a.box(u,side*h*.462,-.034,l-.035,.117,.074,c,S.enamel)
     }
     a.panel(u,.156,-.069,l-.073,.097,0,c,S.enamel)
    }else{
     a.panel(u,0,-.031,l,h-.108,0,c,S.blinds,[0,0,1,Math.round(h*13.7)])
    }
   })
   shutter(b,false);shutter(f,true)
  }
 }))
}
// Shuttered shophouses look east over a continuous five-foot way. On the
// opposite bank the restored godowns have heavy projecting roof trusses.
function upper(t:Works,q:Godown,rear:boolean,r:RNG){
 const {base:b,style:a,mid:m,near:f}=t,w=q.d,h=q.h,k=q.bay
 const old=q.zone===0,z=rear?-.045:-2.324,c=pick(q),count=h>13.3?3:2
 const span=h-4.06,step=span/count
 const trim=old?ivory:k%3?chalk:tone(q.tone,.73)
 const bay=old?3:w>=10.1?4:3
 const pitch=(w-.732)/bay
 if(!rear){
  b.box(0,(h+4.083)/2,-1.116,w,h-4.083,2.387,q.tone,q.zone&&k%3===0?S.brick:S.stucco)
  a.box(0,4.178,-1.181,w+.026,.329,2.46,trim,S.stucco)
  m.box(0,4.036,-1.238,w-.258,.062,2.256,0x877862,S.stucco)
  for(let j=-1;j<2;j++)m.box(j*w*.319,3.943,-1.448,.806,.055,.117,amber,S.lamp)
 }
 for(const s of [-1,1]){
  const x=s*(w*.5-.199)
  b.box(x,(4.17+h)*.5,z-.063,.403,h-4.17,.237,trim,S.stucco)
  for(let j=0;j<3;j++)m.box(x,h-.314-.172*j,z-.122,.473,.116,.239,j%2?c:ivory,S.stucco)
  if(!old){
   const d=z-.725
   m.box(x,h-.754,d,.169,.134,1.62,wood,S.teak)
   m.beam([x,h-2.031,z-.199],[x,h-.722,d-.685],.136,wood,S.teak)
   f.tube([x,4.282,z-.252],[x,h-.547,z-.252],.069,tone(q.tone,.664),S.enamel,7)
  }
 }
 for(let j=0;j<count;j++){
  const y=4.06+j*step,cy=y+step*.503
  const tall=old?step*.588:step*.559
  b.box(0,y+.211,z-.122,w,.204,.268,trim,S.stucco)
  m.box(0,y+.365,z-.133,w,.063,.287,c,S.enamel)
  for(let i=0;i<bay;i++){
   const u=(i+.5-bay*.5)*pitch,width=Math.min(1.587,pitch*.54)
   const bow=old&&j===count-1
   const open=(r.chance(.31)?0:r.range(.91,1.88))
   fin(t,u,cy,z,width,tall,c,k+j+i,open)
   if(bow){
    m.panel(u,cy+tall*.5+.219,z-.091,width,.364,0,glass[k%6],S.fanlight)
    arch(m,u,cy+tall*.5+.069,z-.116,width*.516,.475,.137,ivory)
    f.box(u,cy+tall*.5+.586,z-.137,.26,.293,.169,c,S.stucco)
   }
   if(old&&j===0){
    floral(m,u,y+.519,z-.073,width,.319,k+1,5,1)
    f.panel(u,cy-.483,z-.566,width+.424,.842,0,iron,S.grille,[0,0,5,2])
    m.box(u,cy-.049,z-.568,width+.563,.069,.063,c,S.enamel)
    m.box(u,cy-.893,z-.34,width+.551,.127,.701,ivory,S.stucco)
    for(const s of [-1,1])f.box(u+s*(width*.5+.212),cy-.467,z-.536,.062,.875,.062,iron)
    if((k+i)%3===2&&!rear)flowerPot(f,u,cy-.793,z-.397,.603,r,0xed3577)
   }
  }
 }
 b.box(0,h-.114,z-.157,w+.033,.272,.451,old?white:c,S.stucco)
 if(old){
  a.box(0,h+.294,z,w-.108,.58,.337,q.tone,S.stucco)
  a.box(0,h+.625,z-.031,w+.11,.14,.501,ivory,S.stucco)
  for(const s of [-1,1]){
   a.box(s*(w*.5-.532),h+.403,z,.51,.966,.536,ivory,S.stucco)
   m.cyl(s*(w*.5-.532),h+.988,z,.182,.237,c,S.stucco,6,.065)
  }
  for(let i=-2;i<=2;i++)m.box(i*w*.151,h+.286,z-.164,.766,.273,.062,c,S.stucco)
  if(!rear){
   const g=w*.259
   a.tri([-g,h+.567,z-.157],[g,h+.567,z-.157],[0,h+1.577,z-.157],q.tone,S.stucco)
   for(const s of [-1,1])a.beam([0,h+1.563,z-.218],[s*g,h+.571,z-.218],.36,ivory,S.stucco,.127)
   m.tube([0,h+.919,z-.22],[0,h+.919,z-.31],.234,c,S.enamel,12)
   m.tube([0,h+.919,z-.31],[0,h+.919,z-.329],.169,lemon,S.gilt,12)
  }
 }
}
function roof(t:Works,q:Godown){
 const {base:b,style:a,mid:m}=t
 const w=q.d,old=q.zone===0,h=q.h,d=q.w,peak=h+(old?1.886:2.408)
 const ridge=d*.5-1.043
 const colour=[0xb14228,0xc06b43,0x862c1e,0xb7492b,0xb75437][q.bay%5]
 for(const z of [old?-2.44:-3.884,d+(old?.245:1.312)]){
  const high=z<0?h-.167:h-.103
  const wing=(peak-high)/(ridge-z)
  b.quad([-w*.506,high,z],[w*.506,high,z],[w*.506,peak,ridge],[-w*.506,peak,ridge],colour,S.tileRoof,[0,0,w,Math.abs(ridge-z)])
  b.box(0,high,z,w+.053,.179,.192,old?ivory:wood,S.stucco)
  if(!old){
   for(const s of [-1,1]){
    const x=s*(w*.5-.223),edge=z+(z<0?.2:-.2)
    a.beam([x,high-.112,edge],[x,peak-.171,ridge],.327,wood,S.teak,.221)
    m.beam([x,high+.066,edge],[x,peak+.08,ridge],.185,chalk,S.stucco,.144)
   }
   if(z<0){
    a.box(0,h-.173,z+.119,w-.477,.034,.142,0xffba79,S.strip)
    for(let k=0;k<9;k++)m.beam([(k-4)*w*.106,high-.065,z+.083],[(k-4)*w*.106,high+wing*1.726-.065,z+1.726],.131,wood,S.teak,.124)
   }
  }
 }
 b.box(0,peak,ridge,w+.063,.301,.36,tone(colour,.95),S.tileRoof)
 for(const s of [-1,1]){
  const x=s*w*.5
  b.tri([x,h-.313,d],[x,peak,ridge],[x,h-.313,-2.327],q.tone,S.stucco)
 }
}
function returnWall(t:Works,q:Godown,s:number,r:RNG){
 const {style:a,mid:m,near:f}=t,old=!q.zone
 // Edge lots wrap around the four alleys instead of ending in blank walls.
 const len=q.w,kind=pick(q)
 const count=Math.floor(len/4.41)
 m.box(0,4.241,-.217,len,.393,.419,ivory,S.stucco)
 for(let i=0;i<count;i++){
  const x=(i+.5-count*.5)*(len-.355)/count
  fin(t,x,6.509,0,1.525,2.076,kind,q.bay+i,r.chance(.51)?0:1.531)
  if(i%3!==2){
   shopWindow(a,x,1.984,-.051,3.677,3.145,q.bay,i%2)
   for(const j of [-1,0,1])m.box(x+j*1.856,1.844,-.074,.128,3.252,.17,kind,S.stucco)
   a.box(x,3.472,-.117,3.828,.171,.234,ivory,S.stucco)
   for(const j of [-1,1])f.box(x+j*.186,1.259,-.203,.044,.766,.117,copper,S.gilt)
  }else{
   a.panel(x,2.151,-.063,2.788,2.721,0,tone(q.tone,.64),S.shutter,[0,0,2.788,2.721])
   m.box(x,3.619,-.211,3.013,.427,.497,wood,S.teak)
   m.box(x,3.387,-.397,2.717,.066,.092,amber,S.lamp)
  }
 }
 if(!old||s===1)marquee(a,0,8.912,-.157,Math.min(len*.576,8.179),1.451,q.bay)
 a.box(0,q.h-.097,-.169,len+.079,.359,.37,ivory,S.stucco)
}
export function waterfrontRow(sc:StreetBuilder){
 const ranges=[[0,3],[3,5],[5,8],[8,11],[11,15],[15,18],[18,21],[21,25],[25,28]]
 for(const [begin,end] of ranges){
  const t=works(),first=godowns[begin],last=godowns[end-1]
  for(const q of godowns.slice(begin,end)){
   const r=new RNG(63781+q.bay*791)
   const {base:b}=t
   const rear=q.x-q.w*q.side*.5
   placeWork(t,{x:q.front,z:q.z,yaw:q.face},()=>{
    b.box(0,(q.h+.146)*.5,q.w*.5,q.d,q.h-.146,q.w,q.tone,q.zone&&q.place%3===0?S.brick:S.stucco)
    roof(t,q)
    glassDoors(t,q,q.d,false);upper(t,q,false,r)
   })
   placeWork(t,{x:rear,z:q.z,yaw:q.face+PI},()=>{
    glassDoors(t,q,q.d,true);upper(t,q,true,r)
   })
   for(const s of [-1,1]){
    if(q!==(s<0?first:last))continue
    placeWork(t,{x:q.x,z:q.z+s*q.d*.5,yaw:s>0?PI:0},()=>returnWall(t,q,s,r))
   }
   sc.shade(q,q.w+14,q.d*2.6,.791)
   sc.shade(at(q.front+q.side*1.693,q.z),9.61,q.d*1.358,.538)
   sc.glow(at(q.front+q.side*2.626,q.z),11.58,q.zone?0xffae79:0xffcca5,.703)
   sc.glow(at(rear-q.side*1.942,q.z),9.776,q.bay%2?0xffb775:0xf1ada0,.558)
  }
  const x=first.x,z=(first.z+last.z)*.5
  sc.attach(t.base,0,1061,x,z)
  sc.attach(t.style,SMALL,417,x,z)
  sc.attach(t.mid,DETAIL,247,x,z)
  sc.attach(t.near,FINE,108,x,z)
 }
}
