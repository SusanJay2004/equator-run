import {Kit,shade,PI} from './kit'
import {F} from './finish'
import type {FloorPlan} from './plan'
import {furnish} from './home'
import {retail} from './retail'
import {cos,sin,TAU} from '../../math'
import {tone} from '../../geometry'

function pendant(b:Kit,x:number,y:number,z:number,end:number,mode:number){
 b.cyl(x,y-.048,z,.112,.081,b.ink,F.chrome,16)
 b.cyl(x,(y+end)*.5,z,.0078,y-end,b.ink,F.chrome,7)
 b.cyl(x,end+.126,z,.047,.148,b.metal,F.bronze,14)
 if(mode===1){
  b.oval(x,end,z,.186,.179,.186,b.light,F.glow,18,11)
  b.ring([x,end,z],.205,.018,b.metal,F.bronze,26)
 }else if(mode===2){
  b.turn(x,end,z,[[.273,-.089],[.299,-.069],[.287,-.057],[.231,.04],[.144,.086],[.054,.181]],b.wood,F.cane,25)
  b.cyl(x,end-.069,z,.231,.023,b.light,F.glow,24)
 }else{
  b.cyl(x,end,z,.143,.31,b.ink,F.lacquer,22,.071,false)
  b.cyl(x,end-.142,z,.141,.033,b.metal,F.bronze,24)
  b.cyl(x,end-.162,z,.13,.021,b.light,F.bulb,24)
 }
}

function canopy(b:Kit,home:boolean,foyer:boolean){
 const {width:w,height:h,depth:d,scheme,place}=b.p
 const Z=-d*.5,W=w*.5
 b.box(0,h+.064,Z,w+.223,.128,d+.295,shade(b.wall,1.097),F.plaster)
 b.box(0,h-.079,Z,w-1.165,.149,d-1.37,b.wall,F.plaster)
 for(const k of [-1,1]){
  const x=k*(W-.304)
  b.box(x,h-.123,Z,.431,.243,d-.163,b.wood,F.oak)
  b.box(x-k*.208,h-.195,Z,.032,.039,d-.203,b.light,F.led)
  b.box(0,h-.116,Z+k*(d*.5-.441),w-.923,.227,.493,b.wood,F.oak)
  b.box(0,h-.201,Z+k*(d*.5-.707),w-.956,.026,.034,b.light,F.led)
 }
 if(!home&&scheme%3!==0&&!['tech','restaurant','apothecary','fashion'].includes(place)){
  for(let j=-5;j<=5;j++)b.box(j*.146,h-.248,Z,.075,.194,d-1.783,j%2?b.wood:b.ink,F.oak)
 }
 for(const k of [-1,1]){
  const x=k*W*.628
  for(let j=0;j<b.p.lampRows;j++){
   const z=-d*(j+.537)/b.p.lampRows
   b.pips.push([x,h-.264,z])
   b.cyl(x,h-.176,z,.134,.066,b.ink,F.bronze,20)
   b.cyl(x,h-.216,z,.107,.02,b.light,F.bulb,20)
  }
  if(!home)b.box(k*W*.627,h-.171,Z,.042,.037,d-1.773,b.ink,F.chrome)
 }
 if(foyer){
  const z=-d*.417
  for(let i=0;i<3;i++){
   const y=h-.71-i*.499,R=1.191+i*.357
   const x=(i-1)*.46
   b.cyl(x,y,z,R,.127,b.metal,F.bronze,68,R,false)
   b.cyl(x,y,z,R+.003,.054,b.light,F.led,68,R+.003,false)
   b.ring([x,y-.063,z],R,.034,b.light,F.glow,64)
   for(let j=0;j<4;j++)b.cyl(x+cos(TAU*j*.25+i)*R,(h+y)*.5,z+sin(TAU*j*.25+i)*R,.007,h-y,b.metal,F.bronze,6)
  }
 }else if(home){
  pendant(b,-b.p.side*(W-2.561),h-.177,-(d-4.92)*.496,2.437,2)
  for(let j=-1;j<=1;j++)pendant(b,b.p.side*(W-2.57),h-.179,-(d-4.92)*.59+j*.697,2.171,0)
 }else{
  for(const q of b.p.parts){
   if(q.id==='table'||q.id==='booth')pendant(b,q.x,h-.175,q.z,2.382,scheme%3)
   if((q.id==='desk'||q.id==='service')&&place!=='tech'&&place!=='gallery'&&place!=='restaurant'){
    const n=Math.min(5,Math.floor(q.w/1.012))
    for(let j=0;j<n;j++)pendant(b,q.x+(j+.5-n*.5)*.947,h-.174,q.z,2.533,1)
   }
  }
 }
}

function front(b:Kit,home:boolean){
 const {height:h,width:w,scheme}=b.p
 const W=w*.5,side=W-.951
 const H=Math.min(h-.48,home?2.684:3.113)
 const colour=home?b.wood:b.ink
 const windows=home?1:Math.max(2,Math.round(side/1.562))
 b.box(0,(h+H)*.5,.082,w+.38,h-H,.182,b.wall,F.plaster)
 b.box(0,H,.014,w,.097,.177,colour,F.oak)
 for(const k of [-1,1]){
  const mid=k*(.951+side*.5)
  b.box(mid,.147,.097,side,.284,.187,b.wall,F.stone)
  b.box(mid,.273,-.034,side,.047,.253,b.wood,F.oak)
  for(let i=0;i<=windows;i++){
   const x=k*(.951+side*i/windows)
   b.box(x,H*.5,.037,.093,H,.142,colour,F.chrome)
   b.box(x-k*.04,H*.52,-.047,.016,H*.91,.036,b.metal,F.bronze)
  }
  b.box(mid,H*.754,.061,side,.057,.107,colour,F.chrome)
  b.glass.panel(mid,H*.5+.141,.024,side,H-.287,0,0xafd4d6,F.mirror)
  if(home||scheme===2){
   const nw=home?12:6
   for(let j=0;j<nw;j++){
    const x=k*(W-.08-j*.068)
    b.box(x,(H+.131)*.5,-.128,.094,H-.14,.106,tone(b.wall,.81+.15*sin(j*2.92)),F.linen,.51*sin(1.94*j))
   }
  }
 }
 b.box(0,2.481,.042,1.893,.084,.163,colour,F.oak)
 b.box(0,1.26,.084,.039,2.471,.074,b.ink,F.chrome)
 if(home)b.box(0,H*.5,.127,1.836,H,.141,b.wood,F.oak)
 else b.glass.panel(0,H*.5,.112,1.87,H,0,0xe4eeee,F.mirror)
 for(const k of [-1,1]){
  b.cyl(k*.107,1.212,-.052,.023,.714,b.metal,F.chrome,12)
  for(const t of [-1,1])b.box(k*.107,1.212+.286*t,.022,.026,.027,.146,b.metal,F.chrome)
  b.box(k*.468,1.541,.031,.891,.056,.009,b.wall,F.lacquer)
 }
 if(home){
  b.place(0,H-.249,-.133,PI,()=>b.print(0,0,0,.827,.389,8,true,true))
  b.box(-1.199,1.221,-.181,.206,.333,.023,b.ink,F.lacquer)
  for(const k of [-1,1])b.box(-1.199,1.221+.063*k,-.196,.073,.029,.016,b.light,F.led)
 }else b.place(0,H-.229,-.133,PI,()=>b.print(0,0,0,.881,.373,9,true,true))
}
function walls(b:Kit,home:boolean,foyer:boolean){
 const {height:h,width:w,depth:d,place,scheme}=b.p
 const W=w*.5,Z=-d*.5
 for(const s of [-1,1])b.place(s*W,0,Z,s*PI*.5,()=>{
  b.box(0,h*.5,-.108,d+.38,h,.212,shade(b.wall,s>0?1.:.91),F.plaster)
  b.box(0,.082,.026,d,.163,.064,b.wood,F.oak)
  if(!home||s!==b.p.side){
   b.box(0,.527,.024,d,.907,.049,b.dye,F.lacquer)
   b.box(0,1.001,.041,d,.061,.073,b.metal,F.bronze)
   for(let j=0;j<d-1;j++)b.box(j-d*.5+.411,.536,.061,.031,.887,.034,b.metal,F.bronze)
   for(let j=0;j<5;j++)b.box(0,h-.261-j*.063,.027,d,.03,.06,b.wood,F.oak)
  }
  if(foyer||home&&s!==b.p.side){
   const x=home?(d*.5-(d-4.92)*.511)*s:0
   b.print(x,2.017,.084,home?2.38:3.366,home?1.112:1.564,s>0?4:5,true)
  }
  if(s===b.p.side&&(place==='cafe'||place==='restaurant'))b.print(0,2.237,.122,2.394,1.261,1,true)
 })
 b.box(0,h*.5,-d-.092,w+.104,h,.174,b.wall,F.plaster)
 b.box(0,.087,-d+.033,w,.178,.062,b.wood,F.oak)
 if(!home){
  const dining=place==='restaurant'||place==='cafe'
  b.box(0,h*.481,-d+.023,w-.191,h*.89,.048,dining?b.dye:b.wood,dining?F.tile:F.oak)
  for(let i=0;i<w/.112;i++){
   const x=(i+.5)*.112-W
   if(!foyer&&Math.abs(x)<W*.633)continue
   b.box(x,h*.475,-d+.059,.042,h*.919,.049,b.wood,F.oak)
  }
  const x=foyer?-W*.496*b.p.side:(b.p.parts.find(q=>q.id==='desk'||q.id==='service')?.x??0)
  const w1=foyer?3.281:place==='tech'||place==='fashion'?2.546:3.015
  const y=foyer?2.623:h-.682
  if(!dining||h>3.27)b.print(x,y,-d+.158,w1,foyer?1.224:.759,0,true,true)
  if(foyer)b.print(x,3.869,-d+.106,2.513,.611,10,true)
  if(dining)b.print(-b.p.side*(W-.907),1.722,-d+.103,1.437,.941,1,true)
 }else{
  const w1=3.621,x=b.p.side*(W-w1*.5)
  b.box(x,h*.5,-d+.027,w1,h,.067,scheme%2?b.wall:b.floor,F.tile)
  b.tile(x,.008,-d+2.453,w1-.093,4.728,b.wall,F.tile)
 }
}

function details(b:Kit){
 const {place,side,width:w,height:h,depth:d}=b.p
 const W=w*.5,Z=-d*.5
 if(place==='restaurant'){
  // Ceramic grille and a procession of paper lanterns.
  for(let j=0;j<4;j++){
   const z=Z+(j-1.5)*1.857
   b.cyl(0,h-.683,z,.012,1.141,b.ink,F.chrome,8)
   b.emitter(0,h-1.321,z,.583)
   b.oval(0,h-1.242,z,.268,.349,.268,j%2?0xff602d:0xffbc69,F.glow,28,18)
   for(let k=-4;k<=4;k++){
    const radius=.269*Math.sqrt(1-(k*.211)**2)
    b.ring([0,h-1.242+k*.073,z],radius,.009,b.wood,F.oak,27)
   }
   for(const k of [-1,1])b.cyl(0,h-1.242+k*.327,z,.116,.05,b.ink,F.chrome,20)
   b.cyl(0,h-1.642,z,.007,.135,b.metal,F.bronze)
  }
  for(let j=0;j<4;j++)b.box(0,h-.324,Z+(j-1.5)*2.194,w,.146,.171,b.wood,F.oak)
 }else if(place==='tech'){
  // Recessed lighting around elliptical hifi demonstration pods.
  for(const q of b.p.parts)if(q.id==='lab'){
   b.place(q.x,0,q.z,q.yaw,()=>{
    for(const k of [-1,1])b.cyl(k*q.w*.288,h-.52,0,.009,.811,b.metal,F.chrome)
    for(let j=0;j<3;j++)b.ring([0,h-.91-j*.086,0],q.w*.507,j===2?.024:.065,
      j===2?b.light:b.metal,j===2?F.led:F.chrome,42,false,0,TAU,q.d*.886/q.w)
    for(const k of [-1,1])b.tile(0,.004,k*(q.d*.5+.079),q.w+.051,.026,b.light,F.led)
   })
  }
  for(const k of [-1,1]){
   b.print(k*W*.713,1.673,-d+.178,1.389,2.381,6,true,true)
   b.box(k*W*.513,h-.25,Z,.062,.026,d-2,b.light,F.led)
  }
 }else if(place==='fashion'){
  for(let i=0;i<5;i++){
   b.box(W*side*.512,h-.231,Z+i*.231,2.896,.096,.136,b.wall,F.plaster)
   b.box(W*side*.512,h-.289,Z+i*.231,2.789,.031,.069,0xffe9c9,F.led)
  }
  b.print(side*(W-1.089),1.555,-d+.183,1.266,2.396,11,true,true)
  const stand=b.p.parts.find(q=>q.id==='runway')!
  b.tile(stand.x,.007,Z,stand.d+1.123,d-1.962,b.dye,F.carpet)
  for(const sign of [-1,1])b.tile(stand.x+sign*(stand.d*.5+.493),.01,Z,.021,d-2.11,b.metal,F.bronze)
 }else if(place==='apothecary'){
  for(const q of b.p.parts)if(q.id==='flacon'){
   for(let j=0;j<3;j++){
    const y=2.629+j*.152
    b.cyl(q.x,y,q.z,.627-j*.116,.092,b.metal,F.bronze,47,.627-j*.116,false)
    b.cyl(q.x,y-.044,q.z,.617-j*.116,.016,b.light,F.led,47,.617-j*.116,false)
   }
   for(let j=0;j<3;j++)b.cyl(q.x+.311*cos(TAU*j/3),(h+2.609)/2,q.z+.311*sin(TAU*j/3),.009,h-2.609,b.metal,F.bronze)
  }
  for(let j=0;j<3;j++){
   b.box(0,h-.278,Z+(j-1)*3.193,w,.201,.28,b.wood,F.oak)
   b.box(0,h-.401,Z+(j-1)*3.193,w-.746,.044,.138,b.metal,F.bronze)
  }
 }else if(place==='apartment'){
  const hall=-d+4.92
  // Vertical screen beside the TV and open frames at the two passageways.
  for(const [x,size] of [[-2.26,1.44],[W-1.65,1.36]]){
   const span=size/2
   for(const k of [-1,1])b.box(side*(x+span*k),1.224,hall,.098,2.477,.217,b.wood,F.oak)
   b.box(side*x,2.491,hall,size+.097,.136,.224,b.wood,F.oak)
   b.box(side*x,2.421,hall+.044,size-.031,.011,.085,b.light,F.led)
   b.box(side*x,(h+2.541)/2,hall,size+.08,h-2.54,.151,b.wall,F.plaster)
  }
  for(let i=0;i<12;i++)b.box((-1.391+i*.216)*side,1.405,hall+.091,.172,2.806,.053,b.wood,F.oak)
  b.print((W-3.019)*side,1.811,hall+.153,.94,1.234,5,true)
 }else if(place==='bookshop'){
  b.tile(0,.016,Z,w*.217,d-1.093,shade(b.dye,.706),F.carpet)
  for(const k of [-1,1])b.tile(w*.102*k,.018,Z,.039,d-1.196,b.metal,F.cane)
  for(let j=0;j<3;j++)pendant(b,0,h-.25,Z+(j-1)*2.643,2.743,2)
 }else if(place==='gallery'){
  for(const q of b.p.parts)if(q.id==='sculpture'){
   b.box(q.x,h-.209,q.z,1.996,.146,1.996,b.wall,F.plaster)
   b.box(q.x,h-.28,q.z,1.897,.049,1.897,b.light,F.led)
   b.tile(q.x,.017,q.z,1.33,1.33,b.ink,F.stone)
  }
  b.print(side*(W-1.092),1.611,-d+.179,1.368,2.319,3,true)
 }
}

export function shopModel(plan:FloorPlan){
 const b=new Kit(plan),{width:w,depth:d,place,scheme}=plan
 const home=place==='apartment',foyer=place==='hotel'||place==='lobby'
 const floor=home||place==='bookshop'||place==='cafe'?F.floor:foyer||place==='tech'||place==='apothecary'?F.stone:place==='gallery'?F.terrazzo:scheme===1?F.oak:scheme%2?F.terrazzo:F.stone
 b.box(0,-.098,-d*.5,w+.414,.196,d+.322,floor===F.floor||floor===F.oak?shade(b.wood,1.21):b.floor,floor)
 if(foyer){
  for(const k of [-1,1]){
   b.tile(k*1.485,.003,-d*.5,.153,d,b.ink,F.stone)
   b.tile(k*1.397,.005,-d*.5,.019,d,b.metal,F.bronze)
  }
 }
 front(b,home);walls(b,home,foyer);canopy(b,home,foyer)
 details(b)
 b.furnitureStart=b.count*3
 for(const q of plan.parts)b.part(q,()=>{furnish(b,q);retail(b,q)})
 return b
}
