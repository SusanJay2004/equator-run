import {add,Batch,Ink,S,V} from './geometry'
import {cos,sin,TAU} from './math'
import {wordmarkUV} from './wayfinding'
import {wheelRadius} from './line'
const lime=0xb8d332,olive=0x71941c,dark=0x15232b,black=0x111820,white=0xf7f7ea,navy=0x19384d,metal=0xb6c1c3,amber=0xffa514,red=0xfc2115,glass=0x183443,teal=0x387579
const pi=Math.PI
export const axles=[-3.318,2.723,4.236]
const sign=(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a=0,lit=true)=>b.panel(x,y,z,w,h,a,0xffffff,lit?S.lit:S.way,wordmarkUV(id))
export function decker(simple=false){
 const b=new Batch()
 // The centre section is narrower than the side skins. Cutouts under
 // the low floor leave room for six individually animated wheels.
 b.box(0,2.229,0,2.104,3.893,11.773,black)
 b.box(0,2.646,0,2.48,3.06,11.769,dark)
 b.box(0,.417,0,1.728,.486,11.686,dark,S.rubber)
 b.box(0,4.254,.13,2.459,.194,11.477,lime,S.paint)
 b.box(0,4.389,2.96,2.124,.145,5.155,0xe4e7cd)
 for(const s of [-1,1]){
  const yaw=pi*.5*s
  b.box(s*1.234,4.179,0,.066,.178,11.725,lime,S.paint)
  b.box(s*1.232,2.67,0,.088,.439,11.734,lime,S.paint)
  b.box(s*1.265,2.478,0,.044,.103,11.766,olive)
  b.box(s*1.258,2.363,0,.048,.087,11.745,metal,S.chrome)
  b.box(s*1.26,1.082,0,.044,.249,11.768,lime,S.paint)
  for(let i=0;i<8;i++){
   const z=-5.107+i*1.459
   b.panel(s*1.264,3.51,z,1.414,1.171,yaw,glass,S.busGlass,[0,0,1,1])
   b.box(s*1.258,4.026,z,.042,.064,1.434,black)
   if(s===1||i!==0&&i!==1&&i!==3&&i!==4)b.panel(s*1.265,1.762,z,1.416,1.056,yaw,glass,S.busGlass,[0,0,1,1])
   if(!simple){
    b.box(s*1.281,3.883,z,.036,.026,1.428,metal,S.chrome)
    b.box(s*1.281,3.472,z-.715,.047,1.158,.041,black)
   }
  }
  const x=s*1.176
  for(const [a,c] of [[-5.856,-3.868],[-2.773,2.177],[3.272,3.681],[4.786,5.858]]){
   b.box(x,.606,(a+c)/2,.196,.829,c-a,lime,S.paint)
   b.box(x,.247,(a+c)/2,.208,.135,c-a,dark)
  }
  for(const z of axles){
   for(let j=0;j<10;j++){
    const f=(k:number):V=>[s*1.256,wheelRadius+.534*sin(k*pi/10),z+.552*cos(k*pi/10)]
    b.beam(f(j),f(j+1),.071,dark,S.rubber)
    b.beam(add(f(j),[-s*.013,.046,0]),add(f(j+1),[-s*.013,.046,0]),.074,lime,S.paint)
   }
   if(simple)b.tube([s*.943,wheelRadius,z],[s*1.276,wheelRadius,z],wheelRadius,0x2b3031,S.rubber,12)
  }
  if(s>0){
   b.box(1.276,.83,-.43,.032,.264,4.291,olive)
   sign(b,55,1.3,.844,-.43,2.815,.424,yaw,false)
   for(const z of [-2.533,-2.218,-1.903])b.box(1.303,.846,z,.026,.266,.128,white)
  }else{
   sign(b,41,-1.295,2.667,-3.07,2.14,.354,yaw)
   sign(b,55,-1.3,.81,-2.012,1.27,.379,yaw,false)
   for(const z of [-4.786,.521]){
    b.box(-1.274,1.246,z,.064,2.144,1.61,black)
    for(const j of [-1,1])b.box(-1.311,1.283,z+j*.752,.044,2.043,.041,metal)
    for(const j of [0,1])b.box(-1.337,.261+j*.118,z,.072,.047,1.479,amber,S.lamp)
   }
  }
  for(const z of [-5.749,-2.39,1.643,5.371]){
   b.box(s*1.29,.582,z,.024,.091,.208,amber,S.lamp)
   if(!simple)b.box(s*1.288,.583,z+.213,.019,.059,.132,white,S.chrome)
  }
  b.box(s*1.282,.784,5.32,.047,.698,.834,dark,S.grate)
  b.box(s*1.273,1.606,5.27,.056,.927,1.039,lime,S.paint)
  if(!simple)for(let j=0;j<5;j++)b.box(s*1.301,1.357+.109*j,5.224,.026,.038,.823,black)
  // Tapered glazing around the front corners.
  b.quad([s*1.259,2.949,-5.781],[s*1.158,2.927,-6.014],[s*1.087,4.073,-5.919],[s*1.249,4.073,-5.707],glass,S.window)
  b.quad([s*1.252,.86,-5.789],[s*1.142,.881,-6],[s*1.129,2.31,-6.011],[s*1.259,2.314,-5.752],glass,S.window)
  b.beam([s*1.198,.295,-5.912],[s*1.199,4.198,-5.846],.11,lime,S.paint)
  b.beam([s*1.06,2.34,-5.922],[s*1.462,2.21,-6.12],.079,dark)
  b.box(s*1.458,1.967,-6.12,.183,.508,.166,black,S.rubber)
  b.box(s*1.458,1.974,-6.028,.142,.421,.034,metal,S.chrome)
 }
 for(const s of [-1,1]){
  b.box(0,.467,s*5.91,2.38,.58,.161,lime,S.paint)
  b.box(0,.216,s*5.924,2.44,.143,.177,black)
  b.box(0,4.146,s*5.809,2.358,.17,.164,lime,S.paint)
  b.box(0,2.638,s*5.912,2.362,.554,.126,black)
  sign(b,41,0,2.629,6.013*s,2.191,.468,s<0?0:pi)
  b.box(0,.476,6.01*s,.665,.21,.042,dark)
  sign(b,54,0,.477,6.038*s,.605,.163,s>0?pi:0,false)
 }
 b.quad([1.137,.739,-6.017],[-1.137,.739,-6.017],[-1.124,2.361,-6.002],[1.124,2.361,-6.002],glass,S.window)
 b.quad([1.162,2.89,-6.001],[-1.162,2.89,-6.001],[-1.105,4.071,-5.922],[1.105,4.071,-5.922],glass,S.window)
 b.box(0,.902,-6.061,2.293,.214,.082,black)
 b.box(0,.798,-6.081,1.506,.059,.063,lime,S.paint)
 b.box(0,1.659,5.905,2.295,1.755,.136,lime,S.paint)
 b.box(0,3.525,5.892,2.328,1.184,.154,glass,S.window)
 b.box(0,1.378,5.985,1.529,.793,.047,dark,S.grate)
 sign(b,55,0,2.021,6.018,1.635,.39,pi,false)
 b.box(0,4.051,5.989,1.212,.06,.057,red,S.rear)
 for(const s of [-1,1]){
  b.box(s*.876,.613,-6.04,.527,.273,.074,black)
  b.box(s*.891,.662,-6.096,.384,.088,.043,white,S.front)
  b.box(s*1.099,.59,-6.096,.044,.197,.042,white,S.front)
  b.box(s*.865,.351,-6.049,.267,.068,.036,amber,S.lamp)
  b.box(s*.99,1.09,5.969,.293,1.064,.111,dark)
  for(let j=0;j<4;j++){
   b.box(s*.995,.749+j*.197,6.039,.211,.116,.044,j===3?amber:red,j===3?S.lamp:S.rear)
  }
  b.beam([s*.525,1.032,-6.113],[s*.91,1.464,-6.089],.021,black)
  b.beam([s*.732,1.219,-6.12],[s*1.058,1.706,-6.094],.033,black)
  if(!simple){
   b.box(s*.851,4.474,2.911,.07,.087,4.839,metal)
   for(let j=0;j<10;j++)b.box(s*.489,4.48,1.072+j*.415,.772,.062,.18,gray)
  }
 }
 return b
}
const gray=0x788389
export function busTyre(){
 const b=new Batch(),r=wheelRadius
 b.tube([-.19,0,0],[.189,0,0],r,0x222324,S.rubber,24)
 b.tube([.192,0,0],[.206,0,0],r*.681,metal,S.chrome,24)
 b.tube([.207,0,0],[.217,0,0],r*.511,dark,S.rubber,20)
 b.tube([.218,0,0],[.261,0,0],.156,metal,S.chrome,16)
 for(let j=0;j<8;j++){
  const a=j*TAU/8
  const x=.218*cos(a),y=.218*sin(a)
  b.tube([.213,x,y],[.249,x,y],.032,metal,S.chrome,6)
 }
 return b
}
export function slidingDoor(){
 const b=new Batch()
 b.box(0,1.277,0,.088,2.065,.749,black)
 b.box(-.054,1.397,0,.039,1.633,.612,0x365063,S.window)
 b.box(-.073,.664,0,.028,.068,.694,lime)
 b.box(-.069,1.708,0,.023,.064,.603,amber)
 return b
}
