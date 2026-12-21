import {Batch,S} from './geometry'
import {board} from './amberInk'
import {apron,buses,ends} from './amberPlan'
import {TAU,cos,sin} from './math'

const dark=0x23252a,glass=0x315464,rubber=0x171b1e,shell=0xe9dfc0,steel=0xc1c8bf,black=0x1e2225
const red=0xe52a15,white=0xfff7d7,amberLight=0xff9e32
const stripes=[0x176973,0xc23525,0xd68b35,0xe44920,0x317864,0x285493]
function axle(b:Batch,f:Batch,side:number,z:number){
 const tube=(x:number,r:number,w:number,ink:number,mat:number,n=14,y=.546,v=z)=>{
  f.tube([x*side,y,v],[(x+w)*side,y,v],r,ink,mat,n)
 }
 b.tube([side*.761,.546,z],[side*1.358,.546,z],.547,rubber,S.rubber,16)
 b.tube([side*1.355,.546,z],[side*1.39,.546,z],.336,steel,S.railSteel,14)
 tube(1.379,.292,.053,0x48515a,S.railSteel)
 tube(1.41,.187,.116,steel,S.railSteel)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  tube(1.416,.026,.062,steel,S.railSteel,5,.546+.231*sin(a),z+.231*cos(a))
 }
}
function express(b:Batch,f:Batch,id:number){
 const c=stripes[id],rim=stripes[(id+2)%6]
 // High-floor coach, underfloor luggage lockers and split curved windscreen.
 b.box(0,.462,0,2.489,.244,11.737,dark)
 b.box(0,1.084,0,2.642,1.304,11.923,c,S.enamel)
 b.box(0,2.406,0,2.616,1.811,11.889,shell,S.enamel)
 b.box(0,2.549,0,2.64,1.239,11.602,dark)
 b.box(0,3.352,.103,2.437,.224,11.628,shell,S.enamel)
 for(const s of ends){
  b.box(1.184*s,3.318,.071,.193,.175,11.619,steel,S.railSteel)
  b.box(1.325*s,1.788,0,.042,.146,11.877,rim,S.enamel)
  b.box(1.346*s,1.646,0,.031,.103,11.883,shell,S.enamel)
  b.box(1.334*s,1.521,0,.028,.046,11.74,steel,S.railSteel)
  b.box(1.328*s,.539,0,.044,.075,11.761,steel,S.railSteel)
  for(const z of [-3.488,3.272]){
   axle(b,f,s,z)
   b.box(s*1.356,1.086,z,.076,.101,1.103,dark)
   for(const u of ends)f.beam([s*1.367,1.106,z+.454*u],[s*1.367,.463,z+.677*u],.082,steel,S.railSteel)
  }
  for(let j=0;j<9;j++){
   const v=-5.12+j*1.291
   const x=s*1.331
   b.box(x,2.556,v,.052,1.096,1.225,glass,S.window)
   b.box(x*1.016,3.033,v,.028,.092,1.228,steel,S.railSteel)
   if(j>0){
    f.box(s*1.366,2.498,v-.526,.027,.978,.105,0xc18454,S.cloth)
    f.box(s*1.366,2.289,v-.451,.036,.124,.122,0xc18454,S.cloth)
    f.box(s*1.362,2.162,v+.421,.031,.329,.216,rim,S.cloth)
   }
  }
  for(let j=-1;j<=1;j++){
   const z=j*1.704
   f.box(s*1.345,1.031,z,.021,.871,1.688,dark)
   f.box(s*1.357,1.031,z,.021,.832,1.651,c,S.enamel)
   f.box(s*1.375,1.339,z,.042,.088,.314,steel,S.railSteel)
  }
  b.box(s*1.335,.992,4.968,.059,.735,1.398,dark,S.grate)
  for(const z of [-4.379,2.462,5.782])f.box(s*1.378,.694,z,.022,.089,.127,amberLight,S.strip)
  b.beam([s*1.139,3.122,-5.721],[s*1.603,3.076,-6.087],.062,steel,S.railSteel)
  b.box(s*1.579,2.874,-6.112,.213,.459,.173,dark)
  b.box(s*1.589,2.864,-6.021,.19,.42,.044,steel,S.railSteel)
 }
 b.box(0,3.554,.399,1.693,.236,4.721,0xecddba,S.enamel)
 b.box(0,3.644,.078,1.248,.095,2.981,0x465460,S.grate)
 b.box(-1.371,1.749,-4.857,.068,2.559,1.141,dark)
 for(const j of ends){
  b.box(-1.411,1.876,-4.853+j*.25,.021,2.278,.416,glass,S.window)
  f.box(-1.427,1.729,-4.873+j*.25,.019,.075,.496,shell,S.enamel)
 }
 b.box(0,2.329,-5.99,2.539,1.954,.128,dark)
 b.box(0,3.117,-6.011,2.168,.466,.128,black)
 b.label(0,3.111,-6.088,1.944,.438,0,board+17+id%3)
 for(const s of ends){
  b.box(s*.609,2.1,-6.055,1.147,1.459,.046,glass,S.window)
  f.beam([s*.397,1.408,-6.125],[s*.671,1.922,-6.137],.041,dark)
  f.beam([s*.286,1.844,-6.146],[s*1.028,1.983,-6.153],.028,dark)
  b.box(s*.992,.908,-6.029,.494,.261,.227,steel,S.railSteel)
  for(const k of ends)f.tube([s*.992+k*.118,.918,-6.143],[s*.992+k*.118,.918,-6.183],.092,id%2?white:0xd9d3c3,id%2?S.front:S.railSteel,9)
  b.box(s*1.167,.912,5.989,.233,.733,.103,red,S.rear)
  b.box(s*1.158,1.064,6.054,.215,.133,.047,amberLight,S.strip)
 }
 b.box(0,1.091,-5.983,1.264,.397,.081,0x2a3131,S.grate)
 b.box(0,.553,-6.017,2.637,.223,.242,steel,S.railSteel)
 b.box(0,2.554,5.983,2.266,1.236,.134,glass,S.window)
 b.box(0,1.12,5.982,1.776,.498,.114,black,S.grate)
 b.box(0,.582,5.979,2.612,.269,.176,steel,S.railSteel)
 for(const s of ends)b.box(0,.587,6.149*s,.614,.134,.022,0xffbc24,S.enamel)
 b.label(0,1.84,6.021,1.916,.447,Math.PI,board+2)
}
export function motorPool(b:Batch,f:Batch){
 for(const {u,v,n} of buses){
  b.place(u,apron,v,0,()=>f.place(u,apron,v,0,()=>express(b,f,n)))
 }
}
