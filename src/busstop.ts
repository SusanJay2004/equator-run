import {Batch,S,V} from './geometry'
import {at,offset,TAU} from './math'
import {stops} from './line'
import {wordmarkUV} from './wayfinding'
import {DETAIL,FINE,GROUND} from './render'
import type {StreetBuilder} from './roads'

const gray=0x546466,slate=0x182632,steel=0xc9ccbf,glass=0x3a555b,white=0xffffee,amber=0xffbc28,lime=0xc4dd32
const half=Math.PI/2
export function shelters(sc:StreetBuilder){
 for(const [i,s] of stops.entries()){
  const p=s.platform,b=new Batch(),f=new Batch(),mark=new Batch()
  const sign=(q:Batch,x:number,y:number,z:number,w:number,h:number,id:number,a=half)=>q.panel(x,y,z,w,h,a,0xffffff,S.lit,wordmarkUV(id))
  b.place(p.x,0,p.z,s.yaw,()=>{
   // Roadside edge, aluminium rear wall, angled roof braces.
   b.box(0,3.319,0,3.638,.243,12.618,slate)
   b.box(0,3.51,0,3.717,.141,12.72,gray)
   b.box(0,3.592,0,3.631,.042,12.62,steel)
   b.box(1.847,3.355,0,.064,.129,12.611,lime,S.strip)
   b.box(-1.243,1.644,0,.088,2.541,11.63,glass,S.window)
   b.box(-1.225,1.424,0,.119,.146,11.63,lime)
   for(const a of [-5.856,-3.04,0,3.04,5.856]){
    b.box(-1.213,1.68,a,.154,3.12,.161,steel,S.chrome)
    b.beam([-1.213,2.41,a],[1.619,3.179,a],.094,steel)
    b.box(-1.212,.471,a,.281,.672,.27,slate)
   }
   for(const k of [-1,1]){
    b.box(.812,3.16,k*3.156,.294,.081,5.806,white,S.lamp)
    b.box(.019,3.604,k*3.05,3.314,.036,5.863,0x1f3a59,S.window)
   }
   b.box(-.358,1.702,4.618,2.19,2.965,.262,slate)
   b.poster(-.36,1.757,4.471,2.03,2.612,0,i%6)
   b.poster(-.36,1.757,4.769,2.03,2.612,Math.PI,(i+3)%6)
   b.box(1.871,3.396,-3.827,.213,.857,4.485,slate)
   sign(b,1.988,3.397,-3.827,4.332,.807,42+i)
   b.box(1.868,3.403,4.24,.192,.831,3.56,slate)
   sign(b,1.971,3.403,4.24,3.392,.789,36)
   b.box(.733,1.798,-5.42,.111,3.265,.108,steel)
   b.box(.765,2.59,-5.427,.135,1.098,1.443,slate)
   sign(b,.84,2.816,-5.427,1.384,.417,36)
   sign(b,.84,2.361,-5.427,1.371,.413,37)
   sign(b,.694,2.573,-5.427,1.364,.46,37,-half)
   b.box(-.56,.603,.315,.565,.151,4.879,steel,S.chrome)
   b.box(-.839,.913,.317,.062,.446,4.869,steel)
   for(const z of [-1.843,-.386,1.011,2.464])b.box(-.558,.363,z,.384,.443,.082,gray)
  })
  f.place(p.x,0,p.z,s.yaw,()=>{
   for(let j=0;j<7;j++){
    const z=j*.722-1.822
    f.box(-.529,.701,z,.493,.065,.629,0x46585b)
    f.box(-.82,.937,z,.089,.383,.629,0x719091)
    f.beam([-.77,.736,z+.324],[-.337,.843,z+.324],.041,gray)
    f.box(-.546,.869,z+.324,.473,.073,.045,steel,S.chrome)
   }
   for(const s of [-1,1])for(let k=-6;k<=6;k++)f.box(1.742*s,3.551,k*.942,.086,.082,.048,white)
   for(const z of [-4.6,-1.55,1.48,4.6])f.box(-1.202,.389,z,.083,.213,2.66,slate)
   f.box(-1.104,1.794,-4.196,.103,1.621,1.464,slate)
   f.box(-1.041,1.793,-4.19,.043,1.491,1.357,0xc5c090,S.strip)
   for(let j=-4;j<=4;j++){
    f.box(-1.013,1.75+j*.134,-4.165,.024,.06,j%2?1.1:.993,j===3?0x2248aa:slate)
    f.box(-1.008,1.75+j*.134,-4.802,.017,.061,.067,j%3?amber:0x67b952)
   }
   f.box(-.14,3.119,-.612,.182,.266,.239,gray)
   f.tube([-.123,3.06,-.61],[.164,2.899,-.731],.105,white,0,8)
   f.cyl(.73,.275,-5.42,.142,.335,slate)
   for(let j=0;j<4;j++)f.cyl(.73,.42+.291*j,-5.42,.091,.147,j%2?lime:slate)
   f.tile(1.56,.193,-3.772,.639,2.236,amber,S.tactile)
   f.tile(1.555,.192,.56,.652,2.131,amber,S.tactile)
   f.tile(1.936,.191,.039,.112,13.395,amber,S.mark)
   for(const k of [-1,1]){
    f.cyl(1.47,.612,k*6.633,.093,.863,gray,0,9)
    f.cyl(1.47,1.052,k*6.633,.107,.096,lime,S.lamp)
   }
  })
  mark.place(s.x,0,s.z,s.yaw,()=>{
   for(const k of [-1,1]){
    mark.tile(0,.061,k*8.11,4.101,.167,amber,S.mark)
    for(let i=-4;i<=4;i++)mark.tile(2.045*k,.059,1.82*i,.142,1.247,amber,S.mark)
    mark.tile(2.02*k,.061,-4.2,.196,2.11,white,S.mark)
   }
   mark.tile(-2.095,.06,0,.148,16.27,amber,S.mark)
   for(const h of [-1,1]){
    mark.tile(h*.96,.039,10.42,.141,3.433,amber,S.mark,.61*h)
    mark.tile(h*.96,.039,13.16,.141,3.433,amber,S.mark,.61*h)
   }
  })
  sc.shade(p,17.5,11,.58)
  sc.glow(p,13,0xffedb1,.76)
  sc.glow(offset(s,s.yaw,1,-2.54),8,0xe2ff81,.37)
  sc.attach(mark,GROUND,365,p.x,p.z);sc.attach(b,DETAIL,390,p.x,p.z);sc.attach(f,FINE,141,p.x,p.z)
 }
}
