import {Batch,S,V} from './geometry'
import {cos,sin,TAU} from './math'

const gold=0xffb23d,honey=0xff8b14,cream=0xfff2cd,red=0xee241d,fire=0xfd5d13,wine=0x721124
const green=0x039378,teal=0x01616d,navy=0x172035,sky=0x57e9ee,peach=0xffbfa1,night=0x111126
const wire=(b:Batch,a:V,c:V,d:V,r:number,end:number,col:number,mat:number,n=7)=>{
 const at=(t:number):V=>[0,1,2].map(i=>a[i]*(1-t)**2+c[i]*t*2*(1-t)+d[i]*t*t) as V
 for(let k=0;k<n;k++)b.tube(at(k/n),at((k+1)/n),r+(end-r)*k/n,col,mat,7,r+(end-r)*(k+1)/n,k===0)
}
function rosace(b:Batch,x:number,y:number,z:number,r:number,s:number){
 const side=s>0?1:-1
 b.oval(x,y,z,r,r,r*.26,teal,S.strip,12,5)
 for(let i=0;i<8;i++){
  const a=(i+.5)*TAU/8
  b.oval(x+r*cos(a)*.664,y+r*sin(a)*.664,z+side*r*.231,r*.219,r*.213,r*.139,gold,S.strip,7,4)
 }
 b.oval(x,y,z+side*r*.256,r*.478,r*.47,r*.253,wine,S.strip,9,5)
 b.oval(x,y,z+side*r*.426,r*.307,r*.301,r*.224,red,S.neon,9,5)
}
export function moonFace(){
 const b=new Batch()
 b.oval(-.119,.074,0,.631,.478,.478,red,S.strip,18,11)
 b.oval(-.309,.227,0,.522,.411,.449,fire,S.strip,15,8)
 b.oval(.211,-.091,0,.618,.283,.396,red,S.strip,17,9)
 b.oval(.547,-.09,0,.418,.167,.369,gold,S.gilt,15,8)
 b.oval(.332,-.211,0,.627,.093,.351,wine,S.matte,16,7)
 b.oval(.356,-.184,0,.627,.062,.389,fire,S.strip,18,6)
 // A painted forehead, mirrored temple guards and two branching antlers.
 for(const j of [-1,1]){
  const wing=(x:number,y:number,z:number):V=>[x,y,z*j]
  wire(b,wing(-.413,.356,.26),wing(-.69,1.076,.396),wing(-1.194,1.014,.392),.121,.023,gold,S.gilt,8)
  wire(b,wing(-.687,.832,.341),wing(-.664,.978,.417),wing(-.726,1.238,.484),.064,.016,gold,S.gilt,5)
  wire(b,wing(-.526,.601,.314),wing(-.434,.847,.426),wing(-.497,.978,.56),.058,.011,cream,S.ivory,5)
  wire(b,wing(-.41,.44,.266),wing(-.71,.932,.441),wing(-.988,.978,.422),.034,.009,cream,S.strip)
  b.oval(-.426,.436,.273*j,.173,.133,.164,teal,S.strip,9,6)
  for(let k=0;k<8;k++){
   const h=.482-k*.127,u=k<4?k*.131:1-k*.127
   const col=[red,gold,fire,red,fire,honey,red,wine][k]
   const a=wing(-.514,h*.74,.25+u*.38)
   const tip=wing(-.898-u*.578,h*1.46,.4+u*.383)
   wire(b,a,wing(-.839-u*.222,h+.258,.474+u*.53),tip,.153,.004,col,S.strip,6)
  }
  rosace(b,-.424,-.069,j*.527,.251,j)
  b.oval(-.084,-.052,.425*j,.263,.156,.084,teal,S.strip,10,6)
  wire(b,wing(-.231,-.052,.506),wing(.019,.084,.561),wing(.303,-.118,.48),.053,.023,gold,S.strip)
  // Eye rims and expressive brows use separate sculpted layers. The outer
  // white crescent keeps the pupil visible against the vermilion cheek.
  b.oval(.049,.247,.396*j,.307,.32,.156,wine,S.strip,17,8)
  b.oval(.055,.248,.441*j,.274,.277,.144,gold,S.gilt,17,8)
  b.oval(.069,.247,.491*j,.217,.212,.127,navy,S.strip,16,8)
  wire(b,wing(-.307,.531,.368),wing(.027,.658,.567),wing(.363,.371,.384),.061,.092,wine,S.strip)
  wire(b,wing(-.431,.563,.329),wing(-.036,.744,.505),wing(.362,.414,.431),.036,.046,gold,S.strip)
  wire(b,wing(-.153,.557,.473),wing(-.411,.469,.447),wing(-.524,.627,.414),.058,.004,cream,S.strip,5)
  b.oval(.613,.039,.21*j,.283,.181,.199,red,S.strip,12,6)
  b.oval(.741,.086,.222*j,.168,.117,.164,fire,S.strip,11,6)
  b.oval(.849,.102,.254*j,.091,.063,.087,wine,S.strip,8,5)
  b.oval(.873,.118,.261*j,.077,.042,.064,night,S.matte,8,5)
  wire(b,wing(.27,.011,.337),wing(.535,.208,.376),wing(.67,.026,.417),.043,.021,gold,S.strip)
  b.tube(wing(.196,-.21,.329),wing(.341,-.514,.344),.081,cream,S.strip,8,.013)
  b.tube(wing(.709,-.201,.251),wing(.648,-.388,.313),.067,cream,S.strip,8,.013)
  for(let i=0;i<4;i++){
   b.oval(.335+.082*i,-.248,j*(.327-i*.016),.048,.083,.049,cream,S.ivory,6,4)
   b.oval(-.467+.168*i,.323,.169*j,.063,.067,.094,sky,S.strip,6,4)
  }
 }
 b.oval(.247,.417,0,.162,.151,.162,gold,S.gilt,12,8)
 b.oval(.307,.481,0,.103,.11,.124,sky,S.neon,11,6)
 for(let k=0;k<4;k++){
  const x=-.751+k*.21,h=.54+.102*k
  wire(b,[x,.337,0],[x-.108,h,0],[x-.479,h+.148,0],.15,.008,k%2?red:fire,S.strip,5)
 }
 return b
}
export function lowerJaw(){
 const b=new Batch()
 b.oval(.349,-.083,0,.478,.127,.324,red,S.strip,15,7)
 b.oval(.367,.011,0,.458,.052,.319,gold,S.strip,15,6)
 b.oval(.381,.047,0,.388,.034,.269,wine,S.strip,12,5)
 b.oval(.416,.062,0,.291,.031,.191,peach,S.strip,10,5)
 for(const j of [-1,1]){
  for(let i=0;i<4;i++)b.oval(.337+.086*i,.039,j*(.277-i*.018),.047,.068,.043,cream,S.ivory,7,4)
  wire(b,[.592,-.128,j*.131],[.587,-.612,j*.209],[.19,-.915,j*.211],.085,.01,gold,S.strip)
 }
 return b
}
export function moonEyes(){
 const b=new Batch()
 for(const j of [-1,1]){
  b.oval(.092,0,.541*j,.184,.181,.115,cream,S.strip,15,8)
  b.oval(.153,-.014,.586*j,.126,.134,.118,green,S.strip,14,8)
  b.oval(.172,-.016,.624*j,.102,.107,.101,night,S.matte,14,7)
  b.oval(.203,.036,.718*j,.034,.038,.016,cream,S.neon,7,4)
  b.oval(.151,-.078,.709*j,.016,.017,.016,cream,S.strip,6,4)
 }
 return b
}
export function whisker(j:number){
 const b=new Batch()
 wire(b,[0,0,0],[.256,-.305,j*.464],[.562,.183,j*.654],.037,.021,cream,S.strip,11)
 wire(b,[.562,.183,j*.654],[.707,.53,j*.742],[1.073,.343,j*.643],.021,.011,gold,S.neon,11)
 b.oval(1.084,.337,.644*j,.041,.041,.041,cream,S.strip,7,5)
 return b
}
export function scaledRing(){
 const b=new Batch()
 // Each bamboo hoop underneath the fabric is a rigid section on the spine.
 // Painted scallops overlap as consecutive sections turn.
 b.oval(0,0,0,.397,.328,.341,teal,S.strip,11,7)
 b.oval(0,.046,0,.345,.314,.351,green,S.strip,11,7)
 b.oval(0,-.228,0,.371,.137,.287,gold,S.strip,10,5)
 for(const s of [-1,1]){
  b.oval(0,.04,.328*s,.288,.131,.042,0x28d8ae,S.strip,7,4)
  b.oval(.051,.038,.362*s,.164,.098,.041,teal,S.strip,7,4)
  b.oval(.077,.046,.386*s,.088,.06,.037,cream,S.strip,6,4)
  for(let k=0;k<3;k++){
   const x=k*.16-.158
   b.tube([x,-.101,s*.301],[x+.059,-.258,s*.252],.043,red,S.strip,5,.01,false)
  }
 }
 b.tube([.188,.042,0],[.215,.043,0],.331,gold,S.strip,13,.331,false)
 b.tube([.212,.042,0],[.248,.044,0],.32,red,S.strip,13,.318,false)
 wire(b,[.143,.271,0],[-.102,.645,0],[-.515,.504,0],.139,.006,fire,S.strip,4)
 wire(b,[.095,.29,0],[-.196,.491,0],[-.491,.412,0],.072,.009,gold,S.strip,4)
 return b
}
export function tailSilk(){
 const b=new Batch()
 for(let i=-3;i<=3;i++){
  const h=i/3,d=(i%2)*.116
  const tip:V=[-1.334-.284*cos(i*1.016),h*.695+.086,d]
  wire(b,[0,.048,0],[-.851,h*.981-.27,-d],tip,.117,.006,i%2===0?fire:gold,S.strip,8)
  b.oval(tip[0]+.134,tip[1],d,.219,.1,.027,i%2?0x23c2b4:red,S.strip,8,4)
 }
 return b
}
