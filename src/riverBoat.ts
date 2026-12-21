import {Batch,S,type V,tone} from './geometry'
import {abs,cos,sin,TAU} from './math'
import {riverMark} from './riverPlan'

const deep=0x3e281f,pine=0x116149,red=0xcd2d20,cream=0xfff0c9,iron=0x152332,teak=0x8d4d34
const lemon=0xffdc74,brass=0xe89e43,yellow=0xffbb1b,blue=0x125887,marine=0x255676
const white=0xfcf2d4,tar=0x281c1b,fir=0x7c3425,sky=0x80e9e1,black=0x151622
// Stations from prow to transom. X is half-beam, rise follows the raised bow.
const hull=[
 [-6.734,.199,.611],[-6.364,.84,.458],[-5.78,1.269,.269],[-4.895,1.603,.118],
 [-3.862,1.847,.031],[-2.763,1.926,0],[2.781,1.931,0],[3.867,1.841,.063],
 [4.927,1.676,.182],[5.811,1.425,.284],[6.2,1.285,.371]
]
function paint(b:Batch,f:Batch,s:number,ink:number){
 const bow=(i:number,y:number,out=0):V=>{
  const [z,w,r]=hull[i]
  return [s*(w*(y<0?.774:y<.39?.916+y*.208:.994)+out),y+r,z]
 }
 const deck=(i:number):V=>[0,.947+hull[i][2],hull[i][0]]
 const strips=[
  [-1.046,-.141,0x5d201c],[-.141,.159,tar],[.159,.372,deep],[.372,.519,ink],[.519,.568,cream],
  [.568,.891,red],[.891,.977,ink],[.977,1.024,cream],[1.024,1.117,teak]
 ]
 for(let i=0;i<hull.length-1;i++){
  const length=hull[i+1][0]-hull[i][0]
  for(const [a,d,c] of strips){
   const v=bow(i,a),q=bow(i,d),u=bow(i+1,d),w=bow(i+1,a)
   b.quad(v,w,u,q,c,c===teak||c===deep?S.teak:S.enamel,[0,0,length,d-a])
  }
  b.quad(deck(i),deck(i+1),bow(i+1,.947),bow(i,.947),teak,S.teak,[0,0,1.971,length])
  b.beam(bow(i,1.116),bow(i+1,1.116),.122,deep,S.teak,.102)
  b.beam(bow(i,.228,.061),bow(i+1,.228,.061),.128,tar,S.rubber,.107)
  f.beam(bow(i,.526,.032),bow(i+1,.526,.032),.048,white,S.enamel,.041)
  if(i<5||i>6){
   f.beam(bow(i,.859,.034),bow(i+1,.859,.034),.042,lemon,S.gilt,.036)
  }
 }
 // The long sweeping almond and hand-painted pupil of the twakow.
 const mark=(i:number,h:number,swell:number):V=>{
  const a=.5+.5*cos(i*TAU/20)
  return [s*(.448+1.019*a+swell+.243*sin(a*TAU*.5)),h+.437*(1-a),-6.585+a*1.45]
 }
 const o:V=[s*1.368,1.001,-5.841]
 for(let j=0;j<20;j++){
  const q=(i:number)=>mark(i,.821+sin(i*TAU/20)*.194,.076)
  b.tri(o,q(j),q(j+1),white,S.enamel)
 }
 b.tube([s*1.354,1.019,-5.856],[s*1.469,1.019,-5.907],.137,black,S.enamel,14)
 f.oval(s*1.478,1.072,-5.954,.042,.038,.042,white,S.enamel,6,4)
 for(const [z,x] of [[-3.82,1.872],[-2.229,1.931],[2.241,1.942],[4.109,1.841]]){
  b.place(s*(x+.114),.648,z,s*TAU*.25,()=>{
   b.ring([0,0,0],.352,.158,0x20212a,S.rubber,14,true)
   b.tube([0,.351,0],[0,.654,.224],.039,brass,S.teak,5)
  })
 }
}
function cabin(b:Batch,f:Batch,ink:number,seat:number){
 // Centre aisle, short open quarterdeck, fold-up life buoys and helm.
 b.box(0,.949,.107,3.668,.12,7.241,teak,S.teak)
 for(let j=-6;j<=6;j++)f.box(j*.272,1.011,.136,.013,.006,7.111,deep,S.teak)
 for(const s of [-1,1]){
  b.box(s*1.772,1.312,.091,.137,.566,7.443,ink,S.enamel)
  b.box(s*1.756,1.643,.089,.157,.104,7.451,deep,S.teak)
  for(const z of [-2.652,-1.112,.436,1.969,3.121]){
   b.box(s*1.361,1.289,z,.587,.633,.687,fir,S.teak)
   b.box(s*1.278,1.493,z,.628,.171,.72,seat,S.cloth)
   b.box(s*1.604,1.701,z,.109,.561,.728,seat,S.cloth)
   f.box(s*1.602,1.972,z,.142,.062,.738,cream,S.enamel)
  }
  for(let j=0;j<6;j++){
   const z=-3.478+j*1.452
   b.beam([s*1.748,1.231,z],[s*1.599,2.627,z],.082,deep,S.teak,.081)
   f.beam([s*1.749,1.629,z],[s*1.601,2.565,z],.045,brass,S.gilt,.139)
   if(j<5){
    b.box(s*1.609,2.529,z+.716,.094,.127,1.292,cream,S.enamel)
    f.box(s*1.599,2.433,z+.719,.116,.038,1.413,amber,S.strip)
   }
  }
  b.box(s*1.757,2.669,.162,.171,.223,8.527,ink,S.enamel)
  b.box(s*1.764,2.804,.162,.117,.057,8.555,lemon,S.strip)
  b.box(s*1.813,2.494,.162,.13,.334,3.118,iron,S.enamel)
  b.label(s*1.886,2.497,.162,3.012,.316,s*TAU*.25,riverMark+33)
  b.tube([s*1.56,1.678,4.261],[s*1.678,2.632,4.261],.037,brass,S.railSteel,7)
  b.tube([s*1.622,1.769,4.139],[s*1.622,1.769,5.044],.067,cream,S.railSteel)
  b.cyl(s*1.611,1.563,5.044,.059,.476,teak,S.teak,6)
  b.place(s*1.738,1.811,4.261,TAU*.25*s,()=>{
   for(let j=0;j<4;j++){
    const a=j*TAU*.25
    b.ring([0,0,0],.343,.128,red,S.enamel,5,true,a,a+1.232)
    b.ring([0,0,0],.343,.128,white,S.enamel,2,true,a+1.232,a+TAU*.25)
   }
  })
  for(const z of [-3.408,3.619]){
   f.oval(s*1.806,2.684,z,.139,.102,.135,s>0?0x41cc71:0xfd4034,S.lamp,8,4)
  }
 }
 const roof=(i:number,z:number):V=>[i*.456,2.977-.174*(i/4)**2,z]
 for(let j=-4;j<4;j++){
  b.quad(roof(j,4.43),roof(j+1,4.43),roof(j+1,-4.107),roof(j,-4.107),j%2?0xe3ab56:0xeeb45a,S.stucco)
  f.beam(roof(j,-4.107),roof(j,4.43),.033,teak,S.teak)
  for(const z of [-4.089,-2.386,.112,2.623,4.41])b.beam(roof(j,z),roof(j+1,z),.102,deep,S.teak,.157)
 }
 for(const s of [-1,1]){
  const z=s>0?4.42:-4.111
  b.box(0,2.62,z,3.576,.482,.124,ink,S.enamel)
  b.label(0,2.621,z+s*.071,3.447,.409,s===1?TAU*.5:0,riverMark+28)
 }
 b.box(0,1.391,-3.267,1.464,.757,.581,iron,S.enamel)
 f.box(0,1.831,-3.284,1.497,.177,.607,wood,S.teak)
 f.box(0,1.856,-2.957,.519,.128,.026,sky,S.lamp)
 b.box(0,1.252,-1.993,.497,.479,.554,deep,S.teak)
 f.ring([0,1.714,-2.788],.198,.043,deep,S.teak,12,true)
 for(const s of [-1,1]){
  f.beam([0,1.701,-2.782],[s*.194,1.728,-2.782],.027,iron,S.railSteel)
  b.beam([s*1.681,1.381,-3.376],[s*1.631,2.483,-4.074],.082,deep,S.teak)
 }
}
const amber=0xffb84f,wood=0x683b2a
export function launchHull(b:Batch,f:Batch,k=0){
 const c=k?marine:pine
 for(const s of [-1,1])paint(b,f,s,c)
 b.box(0,.644,-6.633,.467,1.943,.201,red,S.enamel)
 b.box(0,1.724,-6.592,.511,.109,.308,c,S.enamel)
 b.box(0,.587,6.147,2.546,1.711,.114,deep,S.teak)
 b.box(0,1.479,6.147,2.621,.099,.208,c,S.enamel)
 b.box(0,1.312,6.223,2.513,.206,.074,red,S.enamel)
 for(const s of [-1,1]){
  b.cyl(s*.786,1.468,5.583,.101,.441,iron,S.railSteel)
  b.cyl(s*.786,1.721,5.583,.141,.073,brass,S.gilt)
  b.cyl(s*.351,1.522,-5.447,.084,.409,iron,S.railSteel)
  f.ring([0,1.329,-5.555+s*.175],.39,.084,0xddb970,S.teak,12)
 }
 b.box(0,1.233,-5.447,1.422,.217,1.103,teak,S.teak)
 b.box(0,1.214,5.239,2.589,.331,1.293,fir,S.teak)
 b.box(0,1.399,5.239,2.607,.075,1.308,teak,S.teak)
 b.label(0,.929,6.224,2.217,.482,TAU*.5,riverMark+33)
 cabin(b,f,c,k?0x117681:0xa13c2a)
}
