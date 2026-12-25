import {harbourWalk} from './embankment'
import {inShape} from './atlas'
import {onLane} from './avenues'
import {V} from '../geometry'
import {cos,sin,TAU,RNG} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {edges,ceiling} from './buildings'
import {pi,lathe} from './loft'
import {planter,bench} from './fixtures'
import {garden,coconut} from './trees'

const ivory=0xe9dcc1,plaster=0xcdc0ae,cement=0x938a7f,iron=0x283031,teak=0x967452,bronze=0xb58e60
const saffron=0xffbc64,candle=0xffdf9a,azur=0x79e4ff,sunset=0xff5533
const hotel=246,restaurant=247

// Room UVs use integer offsets to give each unit a stable lighting key.
// The exterior glass and simulated interiors share a single draw call.
function pane(q:Studio,x:number,y:number,z:number,w:number,h:number,id:number,c:number,room=false){
 const u=id%81,v=Math.trunc(id/81)
 if(!room&&w>2.392){
  q.b.box(x,y+h*.309,z-.064,w,.107,.126,iron,F.steel)
  if(id>150&&id<270){
   q.b.box(x,y,z-.061,.081,h,.099,iron,F.silver)
   q.b.box(x,y-h*.438,z-.131,w,.32,.217,0x644430,F.wood)
  }
 }
 q.g.panel(x,y,z,w,h,0,c,room?hotel:restaurant,[u+.002,v+.002,u+.997,v+.997])
}

function arcade(q:Studio,id:number,y:number,top:number){
 const {b}=q
 let index=10
 const solid=id===99348745?q.a.cell(171,224).towers.filter(t=>t.id===id&&t.arcade===1):[q.tower(id)]
 for(const t of solid)if(t){
  ceiling(b,t,top,plaster,F.tiles)
  edges(t,(x,z,c,s,len)=>q.place(x,0,z,Math.atan2(s,c),()=>{
   const n=Math.max(1,Math.round(len/(id===99348745?4.67:3.374))),width=len/n
   b.box(len/2,y-.497,0,len+.064,1.47,.287,cement,F.stone)
   b.box(len/2,top-.262,-.022,len+.118,.517,.663,ivory,F.stone)
   if(len<1.83){
    b.box(len/2,(top+y)/2,0,len,top-y,.213,plaster,F.stone)
    return
   }
   for(let i=0;i<n;i++){
    const x=(i+.5)*width
    pane(q,x,.5*(top+y)-.117,-.009,width,top-y-.497,index++,i%3?saffron:candle)
    b.box(x,.5*(top+y),-.043,.055,top-y,.085,iron,F.silver)
    b.box(x,top-1.251,-.068,width,.079,.129,bronze,F.brass)
    b.box(x,top-.478,-.331,width-.18,.063,.079,candle,F.skyline)
    const p=i*width
    b.box(p,.5*(top+y),-.053,.314,top-y,.423,ivory,F.stone)
    b.box(p,top-.571,-.054,.59,.273,.532,plaster,F.stone)
    if(id===99348745&&i%2===0){
     b.cyl(p,2.497,-.321,.131,.508,sunset,F.lantern,7,.184)
     for(const h of [2.22,2.77])b.cyl(p,h,-.321,.201,.089,iron,F.steel,7)
     q.light(p,2.49,-.493,5.24,0xff9960,.841)
    }
   }
  }))
 }
}

function fanlight(q:Studio){
 const {b}=q
 const colors=[0xf49754,0xce6847,0x7fc9a1,0xffe196,0x42c7d5,0xffae53,0x7daab2]
 const arc=(a:number,r:number,z:number):V=>[8.91*cos(a)*r,5.148+2.57*r*sin(a),z]
 for(let i=0;i<23;i++){
  const a=pi*i/23,k=pi*(i+1)/23
  const c=colors[Math.min(i,22-i)%colors.length]
  b.quad(arc(a,.18,-.04),arc(k,.18,-.04),arc(k,1,-.04),arc(a,1,-.04),c,F.strip)
  b.beam(arc(a,.16,-.08),arc(a,1,-.08),.078,bronze,F.brass)
  b.beam(arc(a,1,-.15),arc(k,1,-.15),.238,ivory,F.stone)
  b.beam(arc(a,.17,-.09),arc(k,.17,-.09),.117,candle,F.strip)
  b.beam(arc(a,.863,-.09),arc(k,.863,-.09),.052,bronze,F.brass)
 }
 b.box(0,5.093,-.173,18.45,.226,.394,ivory,F.stone)
 b.box(0,4.65,-.106,14.12,.821,.282,0x56453a,F.fascia)
 q.w.name(q.sign,'CLIFFORD  PIER',0,4.664,-.262,7.961,.683,0,candle)
}

function pier(q:Studio){
 const {b}=q
 arcade(q,99348745,0,4.019)
 // The narrow passage facing Collyer Quay remains open below the canopy.
 b.box(132.67,4.042,226.37,10.916,.533,21.061,plaster,F.stone,.0488)
 b.box(132.67,3.813,226.37,10.834,.106,20.958,teak,F.wood,.0488)
 for(const z of [217.3,221.7,226.1,230.5,234.9]){
  b.cyl(133.1-(z-217.3)*.049,3.657,z,.449,.316,candle,F.bulb,9)
  q.light(133.1-(z-217.3)*.049,3.338,z,5.427,0xffc87e,1.119)
 }
 q.place(169,0,228.637,.0489,()=>{
  b.box(0,4.384,0,67.42,.697,21.636,plaster,F.stone)
  b.box(0,4.236,0,68.25,.108,22.334,candle,F.strip)
  b.box(0,5.112,0,66.76,.924,20.31,iron,F.silver)
  b.box(0,5.311,0,66.51,1.61,19.99,plaster,F.stone)
  for(const sign of [-1,1]){
   q.place(sign*33.448,0,0,sign*pi/2,()=>{
    b.tri([10.571,5.393,0],[-10.571,5.393,0],[0,8.625,0],ivory,F.stone)
    fanlight(q)
   })
   const a:V=[-33.747,8.63,0],c:V=[-33.747,5.285,11.664*sign]
   b.quad(a,[33.747,8.63,0],[33.747,c[1],c[2]],c,0x60554d,F.silver,[0,0,67.494,12.12],[0,.961,sign*.276])
   b.beam(c,[33.747,c[1],c[2]],.199,candle,F.skyline)
   for(let i=0;i<=16;i++){
    const x=-33.72+i*4.215
    b.beam([x,8.664,0],[x,5.306,c[2]],.143,ivory,F.silver)
    b.beam([x,4.068,sign*10.23],[x,5.256,sign*11.477],.252,ivory,F.stone)
    if(i===16)continue
    b.panel(x+2.123,4.959,sign*10.174,3.939,.649,sign>0?pi:0,saffron,F.strip)
   }
  }
  b.box(0,8.661,0,67.834,.271,.521,plaster,F.stone)
 })
 arcade(q,986973997,0,3.4)
 // Flag mast and the port's old red landfall light.
 b.cyl(134.852,7.978,226.962,.072,7.563,ivory,F.silver,7,.047)
 b.oval(134.852,11.881,226.962,.236,.39,.235,sunset,F.bulb,8,5)
 q.w.name(q.sign,'FULLERTON   BAY',127.301,4.19,226.17,11.18,.789,-1.52,candle)
}

// Low restaurant pavilion facing Fullerton Square, and the preserved
// drum on top of the Change Alley Aerial Plaza shaft.
function lounge(q:Studio,x:number,z:number,restaurantTower:boolean){
 const {b}=q
 q.place(x,0,z,0,()=>{
  const rad=restaurantTower?15.741:12.416
  const n=restaurantTower?40:32
  const chord=rad*2*sin(pi/n),inner=rad*cos(pi/n)
  const ribbon=(bottom:number,top:number)=>{
   for(let i=0;i<n;i++){
    const yaw=TAU*i/n
    q.place(sin(yaw)*inner,0,-cos(yaw)*inner,yaw,()=>{
     const h=top-bottom
     pane(q,0,bottom+.5*h,0,chord+.023,h,710+i+(bottom>4?61:0),i%4?saffron:ivory)
     b.box(-chord*.5,bottom+h*.5,-.029,.087,h,.247,bronze,F.silver)
     if(i%3===0&&bottom<1)q.light(0,top-.974,-.464,6.13,candle,.734)
    })
   }
   b.cyl(0,top-1.014,0,rad+.037,.092,iron,F.steel,n,undefined,false)
  }
  ribbon(.231,3.678)
  b.cyl(0,-.784,0,rad+.054,2.158,cement,F.stone,n)
  b.cyl(0,3.752,0,rad+.281,.408,restaurantTower?ivory:iron,F.silver,n)
  b.cyl(0,3.631,0,rad+.299,.106,restaurantTower?candle:azur,F.skyline,n,undefined,false)
  if(restaurantTower){
   lathe(b,[0,0,0],[[3.89,7.45],[4.673,6.316],[19.41,6.316],[20.771,9.7],[21.95,15.62]],n,plaster,F.stone)
   for(let i=0;i<24;i++){
    const a=TAU*i/24
    b.box(6.364*sin(a),12.213,-6.364*cos(a),.356,15.74,.209,i%3?ivory:saffron,i%3?F.silver:F.strip,a)
   }
   ribbon(22.266,27.223)
   lathe(b,[0,0,0],[[21.924,15.62],[22.127,15.952,candle,F.skyline],[22.271,15.952],[22.49,15.64]],n,ivory,F.stone)
   b.cyl(0,27.567,0,15.921,.897,plaster,F.silver,n)
   b.cyl(0,27.437,0,15.992,.307,candle,F.skyline,n,undefined,false)
   b.cyl(0,28.977,0,6.381,2.113,iron,F.steel,24)
   b.cyl(0,29.901,0,6.461,.169,azur,F.strip,24)
   b.cyl(0,28.177,0,13.91,.256,cement,F.tiles,n)
   b.cyl(0,31.12,0,.082,2.271,ivory,F.steel)
   b.cyl(0,32.34,0,.124,.321,sunset,F.led)
  }else{
   // Raised tapered roof and the glazed central lantern.
   b.cyl(0,4.296,0,12.7,.958,ivory,F.silver,n,10.91)
   b.cyl(0,4.586,0,11.432,.141,azur,F.strip,n,11.23)
   b.cyl(0,4.912,0,8.236,.524,0x345262,F.glass,n,7.863)
   b.cyl(0,5.254,0,5.495,.147,0x415765,F.solar,n)
  }
 })
}

function hotelDeck(q:Studio){
 const {b,leaves,sign}=q
 const rng=new RNG(8429)
 b.box(0,24.894,0,61.264,.236,41.926,teak,F.deck)
 b.box(-1,25.121,3.236,7.649,.318,27.694,ivory,F.tiles)
 b.tile(-1,25.299,3.236,7.281,27.314,0x39c2dc,F.aqua)
 b.box(11.74,26.419,-3.613,8.847,2.82,13.784,0x30444a,F.glass)
 b.box(11.74,27.823,-3.613,10.91,.341,16.78,iron,F.silver)
 b.box(11.74,27.693,-3.613,10.96,.061,16.845,saffron,F.skyline)
 q.w.name(sign,'LANTERN',16.198,26.821,-3.62,5.934,.978,pi/2,sunset)
 for(let i=0;i<9;i++){
  const z=-9+i*3.03
  for(const side of [-1,1]){
   const x=side*5.996-1
   b.box(x,25.244,z,2.312,.212,.91,iron,F.silver)
   b.box(x,25.406,z,2.294,.148,.892,i%2?ivory:0xb03423,F.cloth)
   b.beam([x+.468*side,25.444,z],[x+side*1.124,25.917,z],.923,i%2?ivory:0xb03423,F.cloth,.183)
   if(i%2===0)b.cyl(x,25.263,z+1.226,.289,.474,teak,F.wood,7)
  }
 }
 for(const x of [-13,-22,23]){
  for(const z of [-13,0,13]){
   b.cyl(x,26.403,z,.053,2.749,bronze,F.silver,6)
   b.cyl(x,27.73,z,2.769,.813,0x993225,F.cloth,8,.178)
   b.cyl(x,27.305,z,2.769,.121,sunset,F.strip,8,2.78,false)
   b.cyl(x,25.424,z,.714,.816,teak,F.wood,8)
   b.cyl(x,25.837,z,.719,.082,candle,F.strip,8)
   for(const s of [-1,1])bench(b,x+s*1.447,25.032,z,1.91,-s*pi/2)
  }
 }
 for(let i=0;i<6;i++)for(const side of [-1,1]){
  const z=(i-2.5)*6.631
  planter(b,leaves,29.46*side,25.018,z,side*pi/2,5.774,rng)
  if(i%3===1)coconut(leaves,b,[side*28.893,25.036,z+.223],5.651,rng,false)
 }
 for(let k=0;k<5;k++)q.guest((k%2?22:-14)+.64,25.012,k*3.45-9.65,1.36,901+k*16)
}

function glassBay(q:Studio){
 const {b,sign}=q
 q.place(174.168,0,310.916,.05079,()=>{
  b.box(0,-.698,0,62.662,2.111,43.093,iron,F.stone)
  b.box(0,12.32,0,58.142,24.61,38.438,0x403833,F.wood)
  for(let k=0;k<7;k++){
   const y=k?4.498+(k-1)*4.052:.392
   b.box(0,y,0,62.13,.289,42.875,0x423533,F.silver)
   b.box(0,y-.145,0,62.18,.072,42.929,k===6?candle:0xae794d,k===6?F.skyline:F.strip)
  }
  for(let side=0;side<4;side++){
   const short=side%2,offset=short?30.865:21.231,n=short?10:14,wide=short?42.21:61.461
   const width=wide/n,angle=side*pi/2
   q.place(sin(angle)*offset,0,-cos(angle)*offset,angle,()=>{
    for(let j=0;j<n;j++){
     const x=(j+.5)*width-wide/2
     for(let k=0;k<6;k++){
      const h=k?4.498+(k-1)*4.052:.392
      pane(q,x,h+2.044,k?.975:.196,width+.027,3.942,151+side*6*17+j*6+k,k?(j%3?0xe5ae85:0x99d4ee):saffron,k>0)
      // Staggered louvres and balustrades give the suites actual depth
      // against low-angle sunlight across the water.
      if(k&&!(j<2&&side===3)){
       b.box(x,h+1.069,-.021,width,.076,.131,bronze,F.brass)
       b.box(x,h+.649,.061,width,.766,.051,0x3a4b55,F.darkGlass)
       const off=(j%4<2?-1:1)*width*.413
       b.box(x+off,h+2.066,.52,width*.173,3.852,.123,0x997052,F.shutter)
      }
     }
     b.box(x-width*.5,12.525,.463,.24,24.52,1.319,j%3?bronze:ivory,F.silver)
     b.box(x,12.524,.871,.065,24.815,.241,iron,F.steel)
     if(j%3===1){
      b.box(x-width*.5,12.627,-.234,.074,23.376,.119,saffron,F.skyline)
      q.light(x,3.678,-.867,8.842,0xffb571,1.241)
     }
    }
    for(const off of [-1,1])b.box((wide/2-.24)*off,12.593,.467,1.066,24.445,1.28,bronze,F.brass)
    if(side%2){
     b.box(0,22.375,-.316,25.422,2.209,.561,iron,F.fascia)
     q.w.name(sign,'FULLERTON   BAY',0,22.416,-.622,18.619,1.697,0,candle)
    }
   })
  }
  hotelDeck(q)
 })
 arcade(q,987031386,0,3.89)
}

function watch(q:Studio){
 const {b}=q,n=16
 q.place(189.879,0,390.123,0,()=>{
  b.cyl(0,7.121,0,1.832,18.303,ivory,F.stone,n)
  b.cyl(0,15.311,0,2.066,1.793,plaster,F.stone,n,3.86)
  b.cyl(0,16.301,0,4.183,.464,ivory,F.stone,n)
  b.cyl(0,16.251,0,4.22,.119,candle,F.skyline,n,undefined,false)
  for(const y of [14.264,20.312])b.cyl(0,y,0,y<15?1.991:4.312,.208,bronze,F.silver,n)
  for(let i=0;i<n;i++){
   const a=i*TAU/n
   b.box(1.81*sin(a),12.632,-1.81*cos(a),.19,6.448,.373,i%2?ivory:candle,i%2?F.stone:F.strip,a)
   q.place(3.724*sin(a),0,-3.724*cos(a),a,()=>{
    pane(q,0,18.411,0,1.521,3.9,648+i,ivory)
    b.box(.745,18.446,-.02,.174,3.82,.284,ivory,F.silver)
   })
  }
  b.cyl(0,20.529,0,4.367,.378,ivory,F.stone,n,4.762)
  b.cyl(0,20.847,0,4.786,.323,candle,F.skyline,n,4.489)
  b.cyl(0,21.268,0,4.601,.532,plaster,F.stone,n,3.218)
  b.cyl(0,22.227,0,.188,1.557,iron,F.steel,8)
  b.cyl(0,23.032,0,.227,.391,sunset,F.bulb,8)
 })
}

function customs(q:Studio){
 const {b,sign}=q
 q.place(161.069,0,383.442,.05039,()=>{
  b.box(0,-.749,0,61.379,1.923,19.534,cement,F.stone)
  b.box(0,4.267,0,61.927,.512,20.441,ivory,F.stone)
  b.box(0,4.167,0,61.981,.143,20.517,candle,F.skyline)
  b.box(0,8.349,0,61.482,.42,19.864,ivory,F.stone)
  b.box(0,8.822,0,57.614,.98,17.617,cement,F.tiles)
  for(let i=0;i<4;i++){
   const n=i%2?4:13,gap=(i%2?19.411:61.212)/n
   const a=pi*i/2,r=i%2?30.605:9.706
   q.place(r*sin(a),0,-r*cos(a),a,()=>{
    for(let j=0;j<n;j++){
     const x=(j-(n-1)/2)*gap
     for(const h of [2.233,6.243]){
      pane(q,x,h,0,gap+.012,3.956,270+i*37+j+(h>3?17:0),h>3?ivory:saffron)
      b.box(x,h,-.072,.119,3.954,.139,bronze,F.silver)
      b.box(x,h+.938,-.124,gap,.119,.151,iron,F.silver)
      b.box(x,h-1.8,-.123,gap,.344,.259,h<3?iron:plaster,F.stone)
     }
     b.box(x-gap*.5,4.255,-.032,.311,8.516,.443,ivory,F.stone)
     if(j%2===1)q.light(x,3.76,-1.092,7.46,candle,.968)
     if(i%2)continue
     // Each cast-concrete butterfly fascia flares at both ends.
     for(const k of [-1,1]){
      const d=k*gap*.5
      b.quad([x,8.137,-1.348],[x+d,8.937,-1.348],[x+d,10.149,-1.348],[x,9.348,-1.348],ivory,F.stone,[0,0,2.357,1.199],[0,0,-1])
      b.beam([x,8.174,-1.382],[x+d,8.967,-1.382],.141,candle,F.skyline)
      b.beam([x,9.312,-.339],[x+d,10.113,-.339],2.08,plaster,F.stone,.177)
      b.beam([x,9.352,-1.339],[x+d,10.153,-1.339],.095,bronze,F.silver)
     }
     b.beam([x-gap*.5,7.381,-.076],[x-gap*.5,8.982,-1.272],.146,ivory,F.stone)
    }
    if(!(i%2)){
     b.box(0,4.534,-.612,14.748,.978,.267,iron,F.steel)
     q.w.name(sign,'CUSTOMS   HOUSE',0,4.579,-.772,9.766,.872,0,candle)
    }
   })
  }
 })
 watch(q)
}

function canopyBar(q:Studio){
 const {b,leaves}=q
 const rand=new RNG(873)
 q.place(191,0,352.467,.05,()=>{
  b.box(0,.041,0,24.378,.187,29.511,teak,F.deck)
  // Paired funicular shells above the open waterside dining deck.
  for(const z of [-7.081,6.483]){
   b.cyl(0,2.469,z,.387,5.442,bronze,F.flute,12,.618)
   b.cyl(0,1.18,z,2.257,2.09,iron,F.silver,12)
   b.cyl(0,2.192,z,2.331,.081,candle,F.strip,12)
   b.cyl(0,3.154,z,.722,.166,azur,F.skyline,12)
   lathe(b,[0,0,z],[[3.464,.366],[4.173,1.841],[4.792,4.412],[5.853,7.147],[6.116,7.231,candle,F.skyline],[6.297,7.24],[5.833,.031]],12,ivory,F.cloth,0,TAU,1)
   for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.beam([.134*sin(a),3.452,z-.134*cos(a)],[7.14*sin(a),5.867,z-7.14*cos(a)],.076,bronze,F.silver)
    if(j%3===1)q.light(3.97*sin(a),4.36,z-3.97*cos(a),9.098,0xffc382,1.314)
   }
  }
  for(const k of [-1,1]){
   for(let i=-2;i<=2;i++){
    const x=7.961*k,z=5.068*i
    b.cyl(x,.569,z,.157,.871,iron,F.steel,6)
    b.cyl(x,1.036,z,.813,.128,teak,F.wood,14)
    b.cyl(x,1.272,z,.121,.381,candle,F.lantern,6)
    for(const s of [-1,1]){
     bench(b,x,.138,z+1.184*s,1.542,s>0?0:pi)
     if(rand.chance(.523))q.guest(x,.139,z+1.134*s,s>0?0:pi,48+i*83+k*7+s,.473)
    }
    planter(b,leaves,11.013*k,.143,z,k*pi/2,4.865,rand)
   }
  }
 })
}

function promenade(q:Studio){
 const {b,leaves}=q
 const r=new RNG(1818)
 for(const [x,z] of [[147,171],[149,196],[145,207],[139,249],[132,282],[122,329],[118,386],[109,406]]){
  if(q.a.water(x,z)||onLane(q.r,x,z,1.183)||q.a.cell(x,z).towers.some(t=>t.base<3&&inShape(x,z,t)))continue
  coconut(leaves,b,[x,0,z],r.range(7.82,12.94),r,true)
  for(let j=0;j<5;j++)garden(leaves,x+r.range(-.773,.742),.128,z+r.range(-.599,.661),r.range(.429,1.01),r)
  q.light(x+.438,1.051,z-.742,6.731,0x9bcfd1,.722)
 }
 for(let i=0;i<5;i++){
  const z=300.37+i*13.649,x=141.023-(z-300)*.047
  bench(b,x-3.48,.139,z,2.944,-pi/2)
  planter(b,leaves,x-3.491,.139,z+5.61,-pi/2,5.791,r)
  q.guest(x-3.51,.15,z+.31,-1.532,892+i*16,.452)
  if(i%2===0)q.guest(x-3.51,.15,z-.89,-1.681,1234+i*5,.452)
 }
 for(let i=0;i<7;i++){
  const x=129.353+(i>1?-1.592:1.674),z=288.36+i*15.047
  b.cyl(x,2.043,z,.103,4.31,iron,F.silver,7,.067)
  b.cyl(x,4.087,z,.257,.871,candle,F.bulb,8,.194)
  b.cyl(x,4.613,z,.292,.166,bronze,F.silver,7)
  b.cyl(x,3.587,z,.174,.276,azur,F.strip,7)
  q.light(x,3.989,z,11.662,0xffcb7f,1.29)
 }
}

export const quayStructures=[99348745,407926383,986973997,986973996,407926380,172915339,251796138,406900561,987031386,395113920,406900756,986973998]
export function collyer(m:Monuments){
 harbourWalk(m)
 m.omit(quayStructures)
 m.site(171,224,1828,q=>{
  pier(q)
  lounge(q,222.154,146.651,false)
  lounge(q,115.351,278.66,true)
 },'quay-clifford')
 m.site(174,311,1948,glassBay,'quay-hotel')
 m.site(161,383,1620,q=>{customs(q);canopyBar(q)},'quay-customs')
 m.site(142,299,495,promenade,'quay-palm')
}
