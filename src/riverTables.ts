import {Batch,S,type V} from './geometry'
import {at,cos,sin,TAU,RNG} from './math'
import {plant} from './greenery'
import {tables,quayTop,planters} from './riverPlan'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE} from './render'

const amber=0xffbe66,ivory=0xffeaca,pine=0x137065,iron=0x17323b,denim=0x37698f
const red=0xca4025,teak=0x8d4a2c,oak=0xb26a47,brass=0xd7994f
const covers=[pine,0xcd4838,denim,0xff9f41,0x318e82,red,0xe97049]
const s0=quayTop
const food=[0xe08733,0xb24722,0xe0a84e,0xcc4826]

function parasol(b:Batch,m:Batch,f:Batch,x:number,z:number,k:number){
 const c=covers[k%covers.length]
 const r=k%2?2.18:2.08,height=3.678+.126*(k%4)
 b.cyl(x,s0+1.872,z,.061,3.747,iron,S.railSteel,7)
 m.cyl(x,height-.942,z,.148,.188,brass,S.gilt,7)
 m.cyl(x,height+.068,z,.193,.199,c,S.enamel,8,.126)
 m.cyl(x,height+.218,z,.056,.139,brass,S.gilt,7)
 const n=12
 const q=(j:number,d:number,h:number):V=>[x+r*d*cos(j*TAU/n),height+h,z+r*d*sin(j*TAU/n)]
 for(let j=0;j<n;j++){
  const col=j%4===0?ivory:c
  b.quad(q(j,.032,0),q(j+1,.032,0),q(j+1,1,-.679),q(j,1,-.679),col,S.silk)
  m.quad(q(j,1,-.679),q(j+1,1,-.679),q(j+1,1,-.869),q(j,1,-.869),col,S.silk)
  m.beam(q(j,.015,-.049),q(j,1,-.724),.037,ivory,S.railSteel)
  if(j%2===1)continue
  f.tube(q(j,.017,-.906),q(j,.673,-.529),.023,iron,S.railSteel,5)
  const [u,y,v]=q(j,.819,-.536)
  m.oval(u,y-.081,v,.071,.092,.071,amber,S.lamp,6,3)
 }
}
function cover(b:Batch,m:Batch,f:Batch,x:number,z:number,k:number){
 const r=new RNG(4321271+k*1189)
 parasol(b,m,f,x,z,k)
 const c=covers[k%7],h=s0+.819
 m.cyl(x,s0+.059,z,.443,.097,iron,S.railSteel,10,.391)
 m.cyl(x,s0+.391,z,.118,.748,iron,S.railSteel,7)
 b.cyl(x,h-.045,z,.874,.091,teak,S.teak,12)
 m.cyl(x,h+.017,z,.875,.042,k%2?ivory:oak,S.enamel,12)
 f.cyl(x,h+.054,z,.163,.044,brass,S.gilt,9)
 for(let i=0;i<4;i++){
  const a=i*TAU*.25+(k%2?.216:.092)
  const cx=cos(a),sz=sin(a)
  const px=x+cx*1.176,pz=z+sz*1.176,yaw=a-TAU*.25
  m.place(px,s0,pz,yaw,()=>{
   m.box(0,.437,0,.482,.091,.443,c,S.cloth)
   m.box(0,.792,.215,.452,.297,.058,c,S.enamel)
  })
  f.place(px,s0,pz,yaw,()=>{
   for(const s of [-1,1]){
    f.beam([s*.236,.018,-.217],[s*.192,.449,-.182],.046,iron,S.railSteel)
    f.beam([s*.226,.014,.211],[s*.205,.964,.211],.043,iron,S.railSteel)
   }
   f.box(0,.955,.208,.549,.052,.066,teak,S.teak)
  })
  if(k%3===1&&i%2)continue
  f.place(x+cx*.528,h+.04,z+sz*.528,yaw,()=>{
   f.cyl(0,.021,0,.173,.049,0xf1eed4,S.enamel,10,.212)
   f.cyl(0,.056,0,.117,.021,food[k%4],S.stucco,8)
   for(let n=0;n<3;n++)f.oval(r.range(-.078,.078),.082,r.range(-.061,.061),.054,.035,.054,n?food[(i+k)%4]:pine,0,6,3)
   const tall=r.range(.137,.283)
   f.cyl(-.316,tall*.5,-.147,.062,tall,i%2?white:amber,S.enamel,7,.077)
   f.cyl(-.316,tall+.001,-.147,.068,.009,i%2?0x592620:0xe68b37,S.enamel,7)
   f.tube([-.316,tall,-.147],[-.345,tall+.113,-.134],.008,red,S.enamel,5)
   for(const u of [.217,.238])f.box(u,.018,0,.012,.013,.287,teak,S.teak)
  })
 }
 m.cyl(x,h+.294,z,.096,.48,ivory,S.lamp,8)
 m.cyl(x,h+.584,z,.131,.064,brass,S.gilt,8)
}
const white=0xf2ebd7
function pots(sc:StreetBuilder,m:Batch,f:Batch){
 const r=new RNG(18451),leaf=new Batch()
 for(const [i,[x,z]] of planters.entries()){
  const c=i%3?0xb45e36:pine
  m.cyl(x,.611,z,.394,.818,c,S.stucco,9,.571)
  m.cyl(x,.934,z,.611,.131,ivory,S.stucco,9)
  m.cyl(x,1.028,z,.518,.047,0x443226,S.stucco,9)
  for(let n=0;n<7;n++){
   const angle=n*TAU/7
   plant(leaf,x+.265*cos(angle),1.045,z+.269*sin(angle),r.range(.429,.821),r.range(.519,1.232),angle+TAU*.25,3+r.int(4),r.range(.01,.34),0xe9eee1)
  }
  for(let j=0;j<3;j++){
   const u=x+r.range(-.341,.341),y=r.range(1.523,2.266),v=z+r.range(-.326,.322)
   m.tube([x,.914,z],[u,y,v],.019,0x3e7738,S.stucco,5)
   f.oval(u,y,v,.146,.229,.129,j===2?0xf4bd45:0xec3642,0,6,3)
  }
  sc.shade(at(x,z),4.766,5.043,.644)
 }
 sc.attach(leaf,DETAIL,228,-81,-197,'leaf')
}
export function riverTables(sc:StreetBuilder){
 const b=new Batch(),m=new Batch(),f=new Batch()
 for(const [i,p] of tables.entries()){
  cover(b,m,f,p.x,p.z,i)
  sc.shade(p,5.18,5.12,.83);sc.glow(p,6.327,i%2?0xffd588:0xe7c597,.452)
 }
 pots(sc,m,f)
 sc.attach(b,0,428,-92,-201)
 sc.attach(m,DETAIL,191,-83,-199)
 sc.attach(f,FINE,124,-83,-199)
}
