import {Batch,S,V} from './geometry'
import {bicycle} from './fixedGear'
import {placeWork,type Works} from './estates'
import {letters} from './rivoliHall'
import {bicycleCorner} from './marinePark'
import {at,cos,RNG,sin,TAU} from './math'
import type {StreetBuilder} from './roads'
import {flowerPot} from './porcelainRow'

const lime=0xd1ed4b,ink=0x132932,mint=0x0f625b,teal=0x229b90,sun=0xe86722
const steel=0x889a95,cher=0x493833,ice=0xfff4d0
function wheel(b:Batch,x:number,y:number,z:number,r:number){
 const q=(a:number,d:number):V=>[x+sin(a)*d*r,y+cos(a)*d*r,z]
 for(let k=0;k<40;k++){
  const a=TAU*k/40,u=TAU*(k+1)/40
  b.quad(q(a,.875),q(a,1),q(u,1),q(u,.875),lime,S.neon)
  if(k%5===0)b.beam(q(a+.18,.156),q(a,.912),.03,ice,S.neon)
 }
 b.tube([x,y,z-.04],[x,y,z+.04],.19*r,lime,S.neon,12)
}
export function seaBreeze(t:Works,sc:StreetBuilder){
 const {base:b,style:s,mid:m,near:n}=t,r=new RNG(4143735)
 const {x,z}=bicycleCorner
 placeWork(t,bicycleCorner,()=>{
  b.box(0,.132,-.8,24,.053,8.256,0xb1b8a0,S.concrete)
  b.box(0,1.763,2.086,18.174,3.23,.127,mint,S.enamel)
  b.box(0,3.316,.062,18.4,.264,4.523,ink,S.enamel)
  b.box(0,3.509,-.594,19.869,.19,6.106,teal,S.paint)
  b.box(0,3.669,-.584,20.097,.135,6.219,ice,S.paint)
  for(let i=0;i<=100;i++){
   const x=i*.179-8.95
   s.box(x,1.682,1.994,.061,3.063,.08,0x367669,S.enamel)
  }
  for(const j of [-1,1]){
   b.box(j*8.993,1.751,.388,.198,3.301,3.35,ink,S.enamel)
   b.box(j*6.92,1.068,-.22,4.17,1.89,2.956,mint,S.enamel)
   s.box(j*6.92,2.316,-.22,4.17,1.915,2.928,teal,S.enamel)
   b.box(j*8.84,1.816,-3.08,.217,3.54,.24,mint,S.paint)
   s.box(j*8.84,.676,-3.08,.271,1.069,.292,lime,S.paint)
   s.box(j*8.84,3.372,-2.958,.396,.167,.682,lime,S.paint)
   s.box(j*8.84,3.247,-2.958,.325,.113,.534,ice,S.neon)
   s.box(j*6.844,1.814,-1.741,3.777,2.276,.184,ice,S.enamel)
   for(let k=-1;k<2;k++){
    const h=1.793+k*.613
    s.box(j*6.847,h,-1.847,3.555,.542,.068,k?teal:ink,S.enamel)
    letters(m,k===1?'RIDE':k===0?'RENT':'REPAIR',j*6.848,h,-1.892,.287,k?ice:lime,false,!!k,1.31)
   }
   // A looped rack and a row of chain locks with coloured key tags.
   const cx=6.19*j
   m.box(cx,.229,-3.142,4.487,.145,.089,steel,S.railSteel)
   for(const h of [0,1,2,3,4]){
    const u=cx+(h-2)*.86
    m.cyl(u,.46,-3.14,.037,.612,steel,S.chrome,7)
    m.box(u,.665,-3.14,.164,.227,.134,ink,S.enamel)
    m.box(u,.676,-3.209,.115,.065,.018,lime,S.led)
    if((j===1&&h===0)||(j===-1&&h===4))continue
    n.place(u+.128,.174,-3.36,.067*j,()=>bicycle(n,(h+(j>0?1:4))%6))
   }
   flowerPot(m,j*9.677,.158,-3.073,1.42,r)
   flowerPot(m,j*10.542,.158,-2.58,.796,r,0xeb4b14)
  }
  // Numbered maintenance bays with truing stand, hanging frame and spares.
  b.box(0,1.761,1.889,9.663,2.741,.129,ink,S.grate)
  s.box(0,1.275,-.779,7.596,.141,1.058,0xb37844,S.teak)
  s.box(0,.712,-.755,7.324,1.081,.872,mint,S.enamel)
  for(let j=-15;j<=15;j++)m.box(j*.226,.703,-1.231,.184,1.013,.063,teal,S.enamel)
  for(let j=0;j<6;j++){
   const x=j*1.255-3.1375
   s.box(x,.241,-1.276,.927,.063,.053,ice,S.neon)
   const d=j*.692-1.73
   m.box(d,2.676,1.725,.026,.917,.066,steel,S.railSteel)
   n.oval(d,2.287,1.606,.173,.132,.14,[sun,teal,lime,ice,0x1259c7,0xde3751][j],S.paint)
   n.oval(d,2.22,1.592,.174,.055,.141,ink,S.rubber)
  }
  m.box(.14,1.497,-.784,.502,.317,.136,ink,S.enamel)
  m.box(.14,1.536,-.855,.439,.137,.016,ice,S.led)
  m.box(.14,1.367,-.914,.594,.062,.143,ink,S.rubber)
  n.box(2.669,1.377,-.779,.83,.086,.491,0x853415,S.enamel)
  for(let k=0;k<4;k++){
   n.box(2.673+k*.009,1.461+k*.054,-.773,.74,.042,.437,k%2?lime:ice,S.cloth)
   m.cyl(-2.214-k*.23,1.54,-.89,.088,.395,k%2?sun:ice,S.enamel,12)
   m.cyl(-2.214-k*.23,1.757,-.89,.059,.069,ink,S.paint,12)
  }
  for(const j of [-1,1]){
   const u=j*3.369
   m.box(u,1.121,1.516,1.939,.097,.472,steel,S.enamel)
   m.cyl(u,1.761,1.674,.046,1.319,steel,S.chrome)
   n.place(u,1.276,1.392,j*1.568,()=>bicycle(n,j<0?1:4))
   m.box(j*2.61,3.13,-.337,3.588,.082,.151,ice,S.neon)
  }
  b.box(0,3.647,-3.581,17.695,1.14,.39,ink,S.enamel)
  for(const j of [-1,1]){
   s.box(0,3.639+j*.547,-3.791,17.642,.044,.047,lime,S.neon)
   wheel(m,j*6.856,3.652,-3.811,.401)
   for(let k=0;k<4;k++)m.beam([j*(4.638+k*.277),3.421,-3.814],[j*(4.963+k*.277),3.914,-3.814],.081,k%2?lime:ice,S.neon)
  }
  letters(s,'EAST  COAST',0,3.636,-3.814,.726,ice,false,true,1.056)
  // An illuminated racing machine displayed above the central transom.
  s.box(0,4.332,-3.431,3.466,.204,.566,teal,S.enamel)
  m.place(0,4.438,-3.45,1.571,()=>bicycle(m,2))
  for(const j of [-1,1]){
   for(let k=0;k<12;k++){
    const x=j*(4.474+k*.295)
    s.box(x,4.262,-3.317,.193,.126+k*.019,.157,k%2?mint:lime,S.enamel)
   }
   m.box(.55*j,4.45,-3.445,.166,.128,.124,ink)
   m.box(3.83*j,1.687,.897,.094,3.106,.094,ink,S.railSteel)
  }
 })
 sc.glow(at(x,z+1.826),11.35,0x89ffe1,.973)
 sc.shade(at(x,z-.57),20.231,7.185,.642)
}
