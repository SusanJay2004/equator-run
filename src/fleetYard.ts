import {Batch,S,type V} from './geometry'
import {garageFloor,fleetBays} from './firePlot'
import {TAU,sin,cos} from './math'

const black=0x152029,deep=0x071522,iron=0x485461,silver=0xc0ced1,glass=0x163343
const red=0xd3271a,rouge=0x9c1918,white=0xfffaef,lemon=0xdfec3f,amber=0xff8c19
const brass=0xe5ae48,blue=0x2266d8,teal=0x067475

function wheel(m:Batch,f:Batch,x:number,z:number,r:number,w:number,spokes=false){
 const side=Math.sign(x)
 const rim=(from:number,to:number,radius:number,ink:number,mat:number)=>{
  m.tube([x+side*from,r,z],[x+side*to,r,z],radius,ink,mat,16)
 }
 rim(-w*.5,w*.5,r,black,S.rubber)
 rim(w*.5,w*.526,r*.718,spokes?rouge:silver,spokes?S.paint:S.chrome)
 rim(w*.526,w*.54,r*.598,spokes?deep:iron,S.railSteel)
 rim(w*.54,w*.61,r*.275,spokes?brass:silver,S.chrome)
 const face=x+side*w*.551
 for(let i=0;i<(spokes?10:6);i++){
  const t=i*TAU/(spokes?10:6),u=cos(t)*r,v=sin(t)*r
  if(spokes)f.tube([face,r+.22*u,z+.22*v],[face,r+.66*u,z+.66*v],.027,brass,S.chrome,5)
  else f.tube([face,r+.381*u,z+.381*v],[face+.012,r+.381*u,z+.381*v],.023,silver,S.chrome,6)
 }
}

function bar(m:Batch,f:Batch,y:number,z:number,width:number){
 m.box(0,y,z,width,.084,.37,black)
 m.box(0,y+.115,z,width-.06,.152,.34,white,S.enamel)
 for(const s of [-1,1]){
  m.box(s*width*.352,y+.128,z,.271*width,.163,.352,s>0?blue:red,S.paint)
  for(let i=0;i<4;i++)f.box(s*width*(.254+.064*i),y+.137,z+.181,.071,.077,.021,s>0?0x91c4ff:0xff8465,S.enamel)
 }
}

export function pumper(m:Batch,f:Batch){
 // Short wheelbase tender with exposed water turret and hose rack.
 m.box(0,.745,-.043,1.94,.547,7.907,black)
 m.box(0,1.777,-1.41,2.452,2.31,5.59,red,S.paint)
 m.box(0,1.85,2.819,2.445,2.564,2.512,red,S.paint)
 m.box(0,2.41,2.837,2.492,1.004,2.533,glass,S.window)
 m.box(0,3.07,2.807,2.543,.351,2.621,red,S.paint)
 m.box(0,1.544,2.82,2.499,.228,2.621,white,S.paint)
 m.box(0,.568,4.113,2.514,.539,.23,red,S.paint)
 m.box(0,1.151,4.12,1.525,.59,.085,deep)
 m.box(0,.424,4.242,1.338,.151,.119,iron)
 m.box(0,2.409,4.132,.063,1.13,.054,black)
 m.box(0,3.042,-1.877,2.368,.145,4.611,silver,S.tread)
 for(let i=0;i<6;i++)f.box(0,.94+i*.089,4.177,1.484,.042,.018,i===5?lemon:iron,S.railSteel)
 for(const s of [-1,1]){
  m.box(s*1.197,2.46,4.11,.144,1.206,.092,red,S.paint)
  m.box(s*1.24,1.812,1.667,.068,2.412,.213,red,S.paint)
  m.box(s*1.23,2.409,3.131,.075,1.021,.126,deep)
  m.box(s*1.03,1.203,4.151,.389,.213,.071,white,S.enamel)
  m.box(s*1.032,.983,4.151,.38,.126,.078,amber,S.enamel)
  m.box(s*1.139,.593,4.247,.136,.403,.067,lemon,S.strip)
  m.box(s*1.28,1.084,2.741,.096,.106,2.508,iron,S.tread)
  m.box(s*1.221,1.473,2.203,.156,.245,.332,red,S.paint)
  m.box(s*1.255,1.614,2.209,.141,.057,.29,deep)
  m.box(s*1.282,1.594,-1.434,.081,.178,5.606,lemon,S.strip)
  m.box(s*1.175,3.018,-1.363,.11,.232,5.579,red,S.paint)
  for(const z of [-2.937,-1.51,2.651])wheel(m,f,s*1.021,z,.525,.441)
  f.tube([s*.142,1.992,4.177],[s*.857,2.131,4.17],.021,deep)
  f.tube([s*1.193,2.837,3.931],[s*1.46,2.732,4.134],.04,iron)
  f.box(s*1.44,2.384,4.149,.213,.659,.218,black,S.paint)
  f.box(s*1.44,2.415,4.037,.185,.391,.037,silver,S.chrome)
  for(const z of [.409,-1.409,-3.23]){
   m.box(s*1.242,2.114,z,.063,1.335,1.644,silver,S.shutter)
   for(let i=0;i<=10;i++)f.box(s*1.289,1.533+i*.116,z,.021,.025,1.573,iron)
   f.box(s*1.31,1.723,z,.086,.07,.748,black)
  }
  for(const z of [-3.858,-.51,1.201])m.box(s*1.24,2.611,z,.094,.178,.292,white,S.enamel)
  m.box(s*.943,.841,-4.273,.424,.305,.087,amber,S.enamel)
  for(let i=0;i<5;i++)f.box(s*(.342+i*.144),.742,4.237,.084,.037,.018,lemon,S.strip)
  m.tube([s*.653,3.261,-3.736],[s*.653,3.261,-.57],.147,black,S.rubber)
  for(let j=0;j<2;j++)f.tube([s*.653,3.261,-.521-3.057*j],[s*.653,3.261,-.699-3.057*j],.169,brass,S.gilt)
 }
 m.cyl(0,3.197,.411,.312,.412,rouge,S.paint)
 m.tube([0,3.31,.412],[0,3.507,1.268],.121,red,S.paint)
 m.tube([0,3.478,1.185],[0,3.587,1.616],.135,black,S.rubber,10,.071)
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.548
  m.box(x,1.797,-4.236,.482,1.256,.097,silver,S.railSteel)
  f.cyl(x,2.582,-4.321,.067,.182,lemon,S.strip)
 }
 bar(m,f,3.273,3.634,2.107)
}

export function rescue(m:Batch,f:Batch){
 // The side stripe continues over the two rear doors, below the glass.
 m.box(0,.674,-.043,1.73,.782,6.11,black)
 m.box(0,1.47,-.817,2.097,2.105,4.893,white,S.paint)
 m.box(0,2.008,-1.101,2.13,.851,4.31,glass,S.window)
 m.box(0,2.49,-.771,2.145,.28,4.969,white,S.paint)
 m.box(0,1.413,1.721,2.07,1.774,1.383,white,S.paint)
 m.box(0,1.894,1.73,2.107,.839,1.46,glass,S.window)
 m.quad([-1.041,1.523,2.823],[1.041,1.523,2.823],[1.041,2.317,2.473],[-1.041,2.317,2.473],glass,S.window)
 for(const s of [-1,1]){
  const x=1.042*s
  m.tri([x,1.524,2.448],[x,1.524,2.839],[x,2.336,2.448],white,S.paint,[s,0,0])
  m.beam([x,1.524,2.839],[x,2.31,2.48],.073,white,S.paint,.089)
 }
 m.box(0,1.002,3.26,2.096,.42,.057,black)
 m.box(0,1.445,3.257,2.099,.082,.042,teal,S.paint)
 m.box(0,2.358,1.711,2.137,.159,1.632,white,S.paint)
 m.box(0,1.109,2.756,2.111,.889,.98,white,S.paint)
 m.box(0,.868,3.218,1.012,.572,.137,deep)
 m.box(0,.521,3.145,2.15,.24,.346,black)
 for(let i=0;i<4;i++)f.box(0,.743+i*.103,3.298,.97,.035,.024,i===3?silver:iron,S.chrome)
 for(const s of [-1,1]){
  for(const z of [-2.03,2.281])wheel(m,f,.921*s,z,.44,.311)
  m.box(s*.817,1.052,3.265,.405,.21,.108,0xffefcc,S.enamel)
  m.box(s*.965,.909,3.267,.112,.077,.119,amber,S.enamel)
  m.box(s*1.04,1.954,2.396,.092,1.053,.139,white,S.paint)
  m.box(s*1.08,1.184,-.77,.077,.367,5.131,teal,S.paint)
  m.box(s*1.064,1.452,-.672,.08,.097,5.207,red,S.paint)
  for(let k=0;k<7;k++)m.box(s*1.123,1.127,-3.125+k*.742,.018,.152,.356,lemon,S.strip)
  m.box(s*1.071,1.861,-1.667,.044,1.577,1.62,white,S.paint)
  for(let j=0;j<3;j++){
   const dy=.459*cos(j*TAU/6),dz=.459*sin(j*TAU/6)
   m.beam([s*1.107,1.907-dy,-1.667-dz],[s*1.107,1.907+dy,-1.667+dz],.049,teal,S.paint,.171)
  }
  for(const z of [-3.136,-.683,1.12])m.box(s*1.067,1.953,z,.048,.91,.157,white,S.paint)
  f.box(s*1.098,1.246,1.372,.147,.057,.214,deep)
  f.box(s*1.188,1.744,2.256,.244,.407,.16,black,S.rubber)
  f.box(s*1.114,1.621,2.251,.178,.068,.094,black)
  f.tube([s*.061,1.572,2.815],[s*.824,1.703,2.759],.02,black)
  m.box(s*.888,2.519,-3.256,.198,.221,.126,red,S.enamel)
  m.box(s*.961,1.04,-3.27,.132,.731,.14,red,S.enamel)
  m.box(s*.56,1.989,-3.27,.733,.597,.04,glass,S.window)
 }
 m.box(0,1.257,-3.276,1.774,.214,.065,teal,S.paint)
 m.box(0,1.396,-3.312,.035,2.117,.04,iron)
 bar(m,f,2.691,1.214,1.843)
 m.box(0,2.702,-.772,1.319,.155,1.629,silver,S.enamel)
}
export function antique(m:Batch,f:Batch){
 const gold=S.chrome,wood=0x76391d
 // Brass radiator, leather seats, straight timber ladders and a hose reel.
 m.box(0,.679,0,1.473,.412,5.741,rouge,S.paint)
 m.box(0,1.042,-1.327,1.661,.715,3.117,red,S.paint)
 m.box(0,1.335,1.963,1.053,1.163,1.778,red,S.paint)
 m.box(0,1.906,1.946,1.186,.078,1.861,rouge,S.paint)
 m.box(0,1.378,2.872,.904,1.247,.17,brass,gold)
 m.box(0,1.366,2.966,.789,1.036,.132,black,S.grate)
 m.box(0,1.438,3.04,.072,1.109,.031,brass,gold)
 m.box(0,.677,3.06,2.03,.136,.109,iron,S.chrome)
 m.cyl(0,2.003,2.832,.098,.137,brass,gold)
 m.box(0,1.064,.722,1.46,.317,.649,wood,S.cloth)
 m.box(0,1.398,.409,1.467,.721,.233,wood,S.cloth)
 m.box(0,1.138,-2.941,1.581,.697,.163,wood,S.teak)
 m.box(0,2.64,.788,1.873,.123,1.584,rouge,S.paint)
 m.box(0,2.576,.788,1.899,.046,1.61,brass,gold)
 m.tube([-.33,1.008,1.273],[-.33,1.713,1.037],.053,iron)
 for(let j=0;j<14;j++){
  const pt=(t:number):V=>[-.33+.283*sin(t),1.718+.096*cos(t),1.04+.221*cos(t)]
  f.tube(pt(j*TAU/14),pt((j+1)*TAU/14),.024,black)
 }
 for(const s of [-1,1]){
  for(const z of [1.28,.33])m.cyl(s*.79,1.839,z,.046,1.531,brass,gold,7)
  for(const z of [-1.972,1.967]){
   wheel(m,f,s*.858,z,.553,.312,true)
   m.box(s*.897,1.181,z,.416,.091,.897,rouge,S.paint)
   for(const j of [-1,1])m.beam([s*.897,1.193,z+.394*j],[s*.897,.631,z+.861*j],.413,rouge,S.paint,.076)
  }
  m.box(s*.914,.623,0,.399,.122,2.376,black,S.tread)
  m.box(s*.863,.927,-1.428,.071,.078,2.841,brass,gold)
  m.box(s*.86,1.283,-1.41,.056,.072,2.94,brass,gold)
  for(const z of [-2.83,-1.474,.06])f.box(s*.866,1.202,z,.068,.873,.077,brass,gold)
  m.tube([s*.687,1.415,2.639],[s*.687,1.415,2.936],.187,brass,gold,12)
  m.tube([s*.687,1.415,2.926],[s*.687,1.415,2.961],.146,0xffeea3,S.enamel,12)
  m.tube([s*.683,1.171,2.639],[s*.683,1.426,2.657],.046,brass,gold)
  for(let k=0;k<8;k++)f.box(s*.544,1.538,1.464+k*.131,.025,.37,.041,black)
  for(const z of [-2.662,-.302])m.cyl(s*.69,1.901,z,.037,1.377,brass,gold)
  for(let k=0;k<2;k++)m.box(s*.69,2.32+k*.269,-1.692,.085,.093,3.537,wood,S.teak)
  for(let j=0;j<9;j++)f.box(s*.69,2.455,-3.313+.402*j,.067,.262,.049,brass,gold)
  m.tube([s*.48,1.783,-1.994],[s*.575,1.783,-1.994],.483,rouge,S.paint,16)
  f.cyl(s*.769,1.141,-3.018,.094,.149,0xb81914,S.enamel)
 }
 m.tube([-.5,1.783,-1.994],[.5,1.783,-1.994],.383,0xd3ad6e,S.cloth,16)
 for(let i=0;i<11;i++){
  const x=-.445+i*.087
  f.tube([x,1.783,-1.994],[x+.025,1.783,-1.994],.391,brass,gold,16)
 }
 m.cyl(.709,1.881,1.816,.136,.298,brass,gold,10,.092)
 m.cyl(.709,1.712,1.816,.208,.091,brass,gold,12,.123)
 f.tube([.708,1.943,1.265],[.708,2.06,1.827],.027,brass,gold)
 f.oval(.709,1.642,1.816,.058,.062,.058,black)
}

export function appliances(m:Batch,f:Batch){
 for(const [i,q] of fleetBays.entries()){
  const {u,z,w,d}=q
  m.place(u,garageFloor,z,0,()=>f.place(u,garageFloor,z,0,()=>{
   m.tile(0,.023,0,w*.679,d*.788,0x344047)
   const body=[pumper,rescue,antique][i]
   body(m,f)
  }))
 }
}
