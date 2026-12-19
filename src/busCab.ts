import {Batch,S,V} from './geometry'
import {wordmarkUV} from './wayfinding'
import {cos,sin,TAU} from './math'
const graphite=0x1b282b,panel=0x455457,ink=0x0c171d,orange=0xff8927,gold=0xfbb329,cream=0xeceddc,
 chrome=0xbfc3bb,aqua=0x4ca7ae,fabric=0x645383,teal=0x267887,red=0xe84031
const pi=Math.PI
export function busCab(upper:boolean){
 const b=new Batch(),sill=upper?3.029:1.105,ceiling=upper?4.162:2.392,floor=upper?2.52:.26
 b.box(0,ceiling+.057,-.44,2.47,.118,10.98,0xd6d8cd)
 b.box(0,floor-.056,-.44,2.434,.12,11.085,panel)
 b.box(0,(floor+sill)/2,-5.955,2.383,sill-floor,.102,graphite)
 b.box(0,sill,-5.799,2.376,.075,.323,panel)
 b.box(0,ceiling-.018,-5.893,2.463,.157,.165,graphite)
 for(const s of [-1,1]){
  const x=s*1.207
  b.box(x,(floor+sill)*.5,-.35,.1,sill-floor,11.31,0xbab9a4)
  b.box(x,sill,-.35,.16,.078,11.31,graphite)
  b.box(x,ceiling-.064,-.35,.156,.155,11.31,graphite)
  b.beam([s*1.179,sill,-5.912],[s*1.083,ceiling,-5.83],.173,ink)
  b.beam([s*1.119,sill,-5.766],[s*1.034,ceiling,-5.719],.042,0x918677)
  for(let i=0;i<7;i++){
   const z=-4.113+i*1.461
   b.box(x,(ceiling+sill)*.5,z,.116,ceiling-sill,.079,ink)
   b.box(x*.989,ceiling-.113,z,.073,.023,1.471,chrome,S.chrome)
   b.box(.691*s,ceiling-.015,z,.091,.039,1.181,cream,S.lamp)
  }
  for(let j=0;j<4;j++){
   const x=.88*s,z=-4.085+j*2.032
   b.cyl(x,(floor+ceiling)*.5,z,.023,ceiling-floor,gold,0,8)
   b.box(x,floor+.933,z,.078,.123,.079,0xffae33)
   b.box(x,floor+.95,z+.042,.047,.052,.018,red,S.rear)
   b.tube([x,ceiling-.16,z],[x,ceiling-.16,z+1.981],.024,gold,0,8)
  }
  for(let i=0;i<10;i++){
   const z=-4.4+i*.97
   for(let j=0;j<2;j++){
    const x=s*(.455+j*.457),col=(i+j)%4===2?fabric:teal
    b.box(x,floor+.443,z,.433,.095,.447,col,S.cloth)
    b.box(x,floor+.739,z+.188,.428,.672,.107,col,S.cloth)
    b.oval(x,floor+1.072,z+.172,.216,.088,.05,col,S.cloth,8,4)
    b.box(x,floor+.561,z+.217,.441,.267,.073,graphite)
    b.box(x,floor+.226,z,.047,.446,.061,chrome,S.chrome)
    b.tube([x-.175,floor+1.141,z+.144],[x+.175,floor+1.141,z+.144],.028,gold,0,8)
   }
  }
 }
 if(upper){
  b.tube([-1.193,3.182,-5.694],[1.193,3.182,-5.694],.022,gold,0,12)
  b.box(.019,3.106,-5.687,.068,.183,.048,graphite)
  b.box(.019,3.189,-5.667,.09,.159,.069,gold)
  b.tube([.019,3.189,-5.635],[.019,3.189,-5.614],.03,red,S.rear,12)
  for(const x of [-1.035,1.035]){
   b.cyl(x,3.082,-5.69,.022,.244,chrome,S.chrome)
   b.cyl(x,3.03,-5.686,.046,.058,graphite)
  }
  b.box(0,4.063,-5.814,.682,.138,.048,ink)
  b.panel(0,4.054,-5.78,.649,.128,pi,cream,S.lit,wordmarkUV(37))
  b.box(.57,3.076,-5.655,.653,.138,.054,ink)
  b.panel(.57,3.076,-5.614,.626,.121,pi,cream,S.way,wordmarkUV(55))
 }else{
  b.box(.371,1.004,-5.724,1.562,.512,.463,panel)
  b.box(.533,1.146,-5.536,1.172,.314,.372,ink)
  b.box(.546,1.302,-5.62,.971,.093,.35,graphite)
  b.box(.594,1.212,-5.344,.735,.204,.038,0x112e37)
  b.panel(.576,1.21,-5.319,.681,.151,pi,cream,S.lit,wordmarkUV(41))
  for(let k=0;k<3;k++)for(let j=0;j<4;j++)b.box(.018+k*.043,1.123+.037*j,-5.322,.03,.029,.033,j===3?orange:j===2&&k?0x43ef89:panel,j===3?S.lamp:0)
  b.box(1.127,1.211,-5.355,.204,.077,.539,graphite)
  b.box(-.351,1.126,-5.837,.166,.579,.181,ink)
  b.box(-.343,1.39,-5.735,.439,.123,.193,gold)
  b.cyl(-.732,1.097,-5.528,.022,1.64,gold)
  b.box(-.725,1.19,-5.467,.199,.381,.163,0x297575)
  b.box(-.719,1.231,-5.381,.159,.11,.021,aqua,S.lamp)
  for(const x of [-.146,.127,1.079])b.cyl(x,1.329,-5.656,.031,.042,chrome,S.chrome)
  for(const s of [-1,1]){
   b.beam([s*.543,1.137,-6.088],[s*.679,1.312,-6.081],.019,ink)
   b.beam([s*.38,1.284,-6.061],[s*.947,1.316,-6.072],.025,ink)
   b.box(1.016,2.163,-5.827,.129,.331,.112,0x223432)
  }
 }
 return b
}
export function busWheel(){
 const b=new Batch()
 const pt=(j:number):V=>[.234*cos(TAU*j/32),.234*sin(TAU*j/32),0]
 for(let j=0;j<32;j++)b.beam(pt(j),pt(j+1),.031,ink,S.rubber)
 for(const j of [0,16,24]){
  b.beam([0,0,0],pt(j),.058,panel)
  b.beam([0,0,.029],[pt(j)[0],pt(j)[1],.023],.016,chrome,S.chrome)
 }
 b.tube([0,0,-.066],[0,0,.055],.081,ink,S.rubber,16)
 b.box(0,0,.055,.091,.026,.012,chrome,S.chrome)
 return b
}
