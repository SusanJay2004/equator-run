import type {Batch,V} from '../geometry'
import {sin,cos,TAU,lerp,smooth} from '../math'
import type {Studio} from './atelier'
import {F} from './fabric'
import {pipe,sculpt,smoothChain,stroke} from './loft'

const white=0xdadfd6,ivory=0xd2d5bf,yellow=0xe1a838,navy=0x143544,orange=0xd34321
const brick=0xaf4331,steel=0x657573,steel2=0x96a8a9,blue=0x356876,light=0xd6f9ff
const charcoal=0x1e2b2e,tyre=0x202526,glaze=0x244253,slate=0x425656
const pi=Math.PI
const mark=(b:Batch,x:number,z:number,width:number,length:number,c=yellow,y=.031,a=0)=>
 b.tile(x,y,z,width,length,c,F.paint,a)
function wheel(b:Batch,x:number,z:number,r:number,w:number,n=14){
 const axle=(d:number):V=>[x+d,r+.018,z]
 b.tube(axle(-w),axle(w),r,tyre,F.rubber,n)
 for(const s of [-1,1]){
  b.tube(axle(s*w),axle(s*(w+.022)),r*.599,steel2,F.silver,n,r*.512)
  b.tube(axle(s*(w+.02)),axle(s*(w+.038)),r*.268,charcoal,F.steel,n)
 }
}
function chocks(b:Batch,x:number,z:number,r:number){
 for(const s of [-1,1]){
  const y=z+s*(r+.045)
  b.box(x,.069,y,.39,.113,.202,yellow,F.rubber)
  b.beam([x-.193,.122,y+s*.082],[x+.193,.122,y+s*.082],.032,tyre,F.rubber)
 }
 stroke(b,[[x+.186,.078,z-r],[x+.379,.032,z-.3],[x+.42,.024,z],[x+.398,.026,z+.384],[x+.187,.082,z+r]],.014,orange,F.rubber,5)
}
// The Pelican is a non-operational maritime rescue airframe on a service
// stand. The two flyable Petrels have their own full simulation rigs.
function rescue(b:Batch,far:boolean){
 const path=smoothChain([[-7.74,.039,2.37],[-7.46,.688,2.37],[-6.23,1.018,2.525],
  [-5.297,1.116,2.61],[-4.124,1.218,2.637],[-1.852,1.243,2.623],[2.45,1.209,2.68],
  [4.3,1.035,2.88],[6.61,.643,3.291],[8.317,.287,3.574],[9.363,.031,3.786]])
 const fuselage=(u:number,t:number,offset=0):V=>{
  const [z,r,h]=path(t),a=u*TAU
  const brow=smooth(.1,.321,t)
  return [(r+offset)*cos(a),h+sin(a)*(r*(sin(a)>0?.687+.597*brow:1.083)+offset),z]
 }
 const paint=(u:number,t:number)=>{
  const d=sin(TAU*u)
  return t<.074?navy:t<.163||t>.754?orange:d<-.577?navy:d<-.426?orange:white
 }
 sculpt(b,fuselage,far?12:36,far?16:53,paint,F.enamel)
 const chine=(s:number,a:number,t:number,h=.012)=>fuselage((s===1?0:pi)/TAU+s*a,t,h)
 for(const s of [-1,1]){
  // Two curved windscreen panels, side lights and cabin portholes.
  const wind=(u:number,v:number)=>chine(s,.035+.237*u,.196+v*(.091+.069*(1-u)),.024)
  sculpt(b,wind,13,6,glaze,F.darkGlass,s<0)
  const base:V=[s*1.02,3.771,-.497]
  const wing=(u:number,t:number):V=>{
   const a=TAU*u
   return [base[0]+s*9.831*t,base[1]+.37*t+sin(a)*(.262-.184*t),
    base[2]+.936*t+cos(a)*(1.694-.736*t)]
  }
  sculpt(b,wing,far?8:22,far?6:26,(u,t)=>t>.885?orange:t>.846?navy:u>.4&&u<.622?0x788688:white,F.enamel,s>0)
  b.tube([s*10.799,4.14,-.516],[s*10.799,4.14,1.405],.094,orange,F.paint,8)
  b.tube([s*1.17,1.831,.854],[s*6.107,3.761,.117],.071,white,F.steel,7)
  const pod=(u:number,t:number):V=>{
   const a=u*TAU,th=.59+.41*sin(t*pi)
   return [s*3.81+.734*th*cos(a),3.64+.791*th*sin(a),-3.64+t*5.184]
  }
  sculpt(b,pod,far?10:21,12,(u,t)=>t<.17?orange:u>.5?navy:white,F.enamel)
  b.tube([s*3.81,3.64,-3.66],[s*3.81,3.64,-3.518],.414,charcoal,F.rubber,18)
  b.tube([s*3.81,3.64,-4.481],[s*3.81,3.64,-3.636],.041,steel2,F.silver,13,.321)
  for(let j=0;j<4;j++){
   const a=(j+.087*s)*pi*.5
   const p=(r:number):V=>[s*3.81+cos(a)*r,3.64+sin(a)*r,-3.812]
   b.beam(p(.222),p(1.688),.126,tyre,F.rubber,.192)
   b.beam(p(1.688),p(1.874),.128,yellow,F.paint,.183)
  }
  const at=(z:number):V=>[s*1.94,.427,z]
  b.tube([s*.664,1.841,.482],at(.974),.136,steel,F.silver,10)
  b.tube([s*1.073,1.62,1.723],at(.974),.082,steel2,F.steel,8)
  b.tube(at(.974),[s*2.187,.427,.974],.104,steel,F.steel,9)
  wheel(b,s*2.16,.974,.409,.133)
  if(!far)chocks(b,s*2.16,.974,.409)
  b.beam([0,4.46,6.77],[s*3.444,4.53,7.669],1.529,white,F.enamel,.137)
  if(far)continue
  for(const u of [0,.54,1])pipe(b,t=>wind(u,t),9,.038,navy,F.steel,5)
  for(const v of [0,1])pipe(b,t=>wind(t,v),11,.034,navy,F.steel,5)
  for(let j=0;j<8;j++){
   const t=.355+.041*j
   const [x,y,z]=chine(s,.049,t)
   b.oval(x,y,z,.072,.338,.263,steel,F.steel,10,6)
   b.oval(x+s*.034,y,z,.061,.302,.226,glaze,F.darkGlass,10,6)
  }
  const door=(u:number,v:number)=>chine(s,-.104+.274*v,.686+.057*u,.025)
  for(const a of [0,1]){
   pipe(b,t=>door(a,t),12,.018,navy,F.rubber)
   pipe(b,t=>door(t,a),12,.017,navy,F.rubber)
  }
  b.beam(door(.123,.39),door(.358,.39),.042,steel,F.silver)
  for(const a of [.796,.846])pipe(b,t=>wing(a,t),11,.013,steel,F.steel,5)
  b.oval(s*10.856,4.13,-.492,.081,.086,.124,s<0?0xe64828:0x0f986c,F.led,8,4)
  b.tube([s*3.235,3.61,-2.92],[s*3.088,3.264,-2.146],.117,slate,F.steel,11)
 }
 b.oval(0,1.961,-6.157,.622,.613,.532,navy,F.rubber,11,7)
 b.tube([0,1.723,-4.861],[0,.331,-4.715],.111,steel2,F.steel,9,.083)
 b.tube([0,1.623,-4.031],[0,.801,-4.776],.061,steel,F.silver,8)
 wheel(b,0,-4.715,.314,.103)
 for(const s of [-1,1]){
  const panel=(h:number,z:number):V=>[s*.096,h,z]
  b.quad(panel(3.5,5.36),panel(3.47,9.128),panel(7.39,9.236),panel(7.371,8.317),orange,F.enamel,undefined,[s,0,0])
  b.beam([s*.101,4.778,6.486],[s*.101,5.1,9.167],.033,ivory,F.paint,.58)
  b.beam([s*.107,5.283,6.914],[s*.107,5.551,9.193],.029,navy,F.paint,.204)
 }
 b.beam([0,3.49,5.44],[0,7.41,8.317],.217,white,F.steel,.133)
 b.beam([0,7.339,8.31],[0,7.337,9.226],.214,white,F.steel,.134)
 b.oval(0,7.469,9.026,.114,.13,.117,orange,F.beacon,8,4)
 if(!far)chocks(b,0,-4.715,.314)
}

function warning(b:Batch,x:number,z:number){
 b.box(x,.043,z,.352,.062,.352,tyre,F.rubber)
 b.cyl(x,.176,z,.142,.211,orange,F.rubber,8,.093)
 b.cyl(x,.351,z,.095,.146,white,F.paint,8,.059)
 b.cyl(x,.506,z,.061,.165,orange,F.rubber,8,.026)
}
// The tractor can fill the player's view from a crouch. Roll the sill
// and roof edges into the body instead of leaving square, unlit caps.
function pressed(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,r:number,c:number,k:number){
 const pts:V[][]=[]
 const bevel=Math.min(r*.412,h*.21)
 for(const [dy,pad] of [[0,bevel],[bevel*.24,bevel*.363],[bevel,0],[h-bevel,0],[h-bevel*.24,bevel*.363],[h,bevel]]){
  const row:V[]=[]
  for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
   const a=(i+j/3)*pi/2
   row.push([x+(i===0||i===3?1:-1)*(w/2-r)+(r-pad)*cos(a),y-h/2+dy,
    z+(i<2?1:-1)*(d/2-r)+(r-pad)*sin(a)])
  }
  const prev=pts.at(-1)
  for(let i=0;i<row.length;i++){
   const j=(i+1)%row.length
   if(prev)b.quad(prev[i],row[i],row[j],prev[j],c,k)
   else b.tri([x,y-h/2,z],row[i],row[j],c,k)
   if(dy===h)b.tri([x,y+h/2,z],row[j],row[i],c,k)
  }
  pts.push(row)
 }
}

function towWheel(b:Batch,side:number,z:number){
 const hub=(at:number,y=.379,d=z):V=>[side*(.797+at),y,d]
 b.tube(hub(-.187),hub(.091),.382,tyre,F.rubber,25,.382,false)
 b.tube(hub(.091),hub(.124),.382,tyre,F.rubber,25,.361,false)
 b.tube(hub(.124),hub(.132),.361,tyre,F.rubber,25,.329)
 b.tube(hub(.132),hub(.136),.298,0x323636,F.rubber,25,.281)
 b.tube(hub(.136),hub(.146),.238,steel2,F.silver,22,.218)
 b.tube(hub(.146),hub(.151),.197,navy,F.steel,22,.19)
 b.tube(hub(.151),hub(.173),.126,steel,F.steel,14,.096)
 b.tube(hub(.173),hub(.177),.084,blackHub,F.steel,12)
 for(let j=0;j<6;j++){
  const a=j*pi/3+.32,y=.379+.154*cos(a),u=z+.154*sin(a)
  b.tube(hub(.148,y,u),hub(.17,y,u),.021,ivory,F.silver,6,.016)
 }
 for(let j=0;j<22;j++){
  const a=j*TAU/22
  const p=(t:number,x:number)=>hub(x,.379+.379*cos(t),z+.379*sin(t))
  b.beam(p(a,.081),p(a+.093,-.045),.013,charcoal,F.rubber)
 }
 const arch=(x:number,t:number):V=>hub(x,.381+.436*cos(t),z+.436*sin(t))
 for(let j=0;j<10;j++){
  const a=-1.286+j*.257,k=a+.257
  b.quad(arch(.036,a),arch(.164,a),arch(.164,k),arch(.036,k),navy,F.rubber,undefined,[0,cos(a+.12),sin(a+.12)])
  b.beam(arch(.162,a),arch(.162,k),.054,tyre,F.rubber)
 }
}
const blackHub=0x151d21

function tug(q:Studio,x:number,z:number,heading:number){
 const {b}=q
 q.place(x,0,z,heading,()=>{
  pressed(b,0,.492,.019,1.444,.476,3.127,.175,navy,F.steel)
  pressed(b,0,.848,.141,1.641,.553,2.96,.143,yellow,F.enamel)
  pressed(b,0,.524,-1.544,1.771,.459,.227,.081,tyre,F.rubber)
  pressed(b,0,.508,1.639,1.79,.347,.295,.067,tyre,F.rubber)
  pressed(b,0,.964,-1.32,1.769,.564,.564,.094,yellow,F.enamel)
  pressed(b,0,1.192,-1.245,1.788,.119,.782,.084,ivory,F.enamel)
  pressed(b,0,1.173,1.027,1.627,.478,1.187,.132,slate,F.industrial)
  pressed(b,0,1.429,1.036,1.693,.12,1.197,.074,ivory,F.enamel)
  // An open side entry with a black tread and a separate rear seat.
  pressed(b,0,.955,-.326,1.71,.336,1.366,.079,navy,F.rubber)
  b.box(0,1.364,-.888,1.572,.213,.311,navy,F.steel)
  for(const s of [-1,1]){
   for(const end of [-1,1])towWheel(b,s,1.013*end)
   pressed(b,s*.861,.355,-.01,.199,.099,.917,.046,steel,F.silver)
   for(let j=-4;j<=4;j++)b.box(.89*s,.404,-.011+j*.092,.193,.029,.025,tyre,F.rubber)
   b.box(.834*s,.68,-.026,.052,.498,.913,navy,F.steel)
   pressed(b,s*.857,.697,-.009,.124,.072,.871,.035,tyre,F.rubber)
   b.box(.82*s,1.227,.432,.079,.413,.124,steel2,F.silver)
   pressed(b,s*.396,1.408,.192,.58,.467,.13,.059,tyre,F.rubber)
   pressed(b,s*.396,1.183,-.031,.591,.147,.57,.066,tyre,F.rubber)
   pressed(b,s*.396,1.702,.189,.398,.174,.128,.061,navy,F.rubber)
   b.beam([s*.777,1.153,-1.255],[s*.741,2.21,-.958],.095,ivory,F.enamel)
   b.beam([s*.773,1.202,.408],[s*.734,2.188,.412],.096,ivory,F.enamel)
   b.beam([s*.805,.887,-.581],[s*.769,1.339,-1.173],.071,ivory,F.enamel)
   b.beam([s*.821,1.03,.431],[s*.83,1.323,.207],.066,navy,F.steel)
   b.tube([s*.779,2.031,-.947],[s*1.042,1.971,-.686],.021,navy,F.steel,7)
   pressed(b,s*1.051,1.858,-.669,.104,.272,.149,.044,navy,F.rubber)
   b.box(s*1.052,1.852,-.588,.075,.229,.017,steel2,F.silver)
   for(let j=-2;j<=2;j++){
    const dx=j*.104
    b.box(.823*s,.972,1.065+dx,.019,.104,.1,j%2===0?navy:yellow,F.paint)
    b.box(.823*s,.869,1.065+dx,.019,.104,.1,j%2===0?yellow:navy,F.paint)
   }
   // Recess each lens behind its own cage.
   pressed(b,s*.612,.913,-1.609,.354,.273,.082,.037,blackHub,F.steel)
   for(const d of [-1,1]){
    const h=.913+d*.121
    b.tube([s*.444,h,-1.665],[s*.779,h,-1.665],.016,navy,F.steel,6)
    b.tube([s*.612+.144*d,.792,-1.663],[s*.612+.144*d,1.034,-1.663],.011,navy,F.steel,6)
   }
   b.tube([s*.577,.914,-1.64],[s*.577,.914,-1.668],.093,steel2,F.silver,14,.081)
   b.tube([s*.577,.914,-1.666],[s*.577,.914,-1.672],.068,0x9cbcce,F.skyline,14)
   b.box(s*.702,.918,-1.656,.077,.166,.023,0xb56020,F.skyline)
   b.box(s*.687,.876,1.633,.178,.114,.076,brick,F.enamel)
   b.tube([s*.711,.491,1.728],[0,.252,4.208],.041,steel,F.steel,8)
   pressed(b,s*.621,2.276,-.976,.209,.114,.125,.037,navy,F.steel)
   b.box(s*.621,2.274,-1.051,.163,.073,.03,0x94acbb,F.skyline)
  }
  pressed(b,0,2.198,-.26,1.742,.118,1.615,.091,ivory,F.enamel)
  pressed(b,0,2.264,-.134,1.589,.066,1.201,.111,steel2,F.steel)
  b.cyl(0,2.354,.041,.107,.138,navy,F.steel,11)
  b.cyl(0,2.461,.041,.101,.125,0xff912c,F.beacon,12,.087)
  b.tube([.739,2.139,.357],[.827,2.789,.548],.011,navy,F.steel,6)
  b.quad([-.737,1.243,-1.233],[.737,1.243,-1.233],[.713,2.146,-.983],[-.713,2.146,-.983],glaze,F.darkGlass,undefined,[0,.268,-.963])
  b.quad([.707,1.485,.433],[-.707,1.485,.433],[-.699,2.161,.433],[.699,2.161,.433],blue,F.darkGlass,undefined,[0,0,1])
  for(const s of [-1,1]){
   b.tube([.719*s,1.281,-1.241],[.698*s,2.148,-.989],.032,tyre,F.rubber,8)
   b.tube([s*.659,1.089,-1.546],[s*.659,1.344,-1.464],.024,steel2,F.silver,8)
   b.box(s*.619,1.164,-1.621,.256,.033,.016,0x242d33,F.steel)
  }
  b.beam([-.719,1.279,-1.24],[.719,1.279,-1.24],.044,tyre,F.rubber)
  b.beam([-.715,2.126,-1.003],[.715,2.126,-1.003],.051,tyre,F.rubber)
  b.beam([-.641,1.285,-1.274],[.091,1.713,-1.13],.021,blackHub,F.rubber)
  b.beam([-.328,1.676,-1.147],[.556,1.754,-1.123],.029,tyre,F.rubber)
  stroke(b,[[-.679,1.228,-1.553],[-.642,1.485,-1.482],[-.49,1.526,-1.474],
   [.49,1.526,-1.474],[.642,1.485,-1.482],[.679,1.228,-1.553]],.035,steel2,F.silver,8)
  b.tube([.395,1.299,-.887],[.395,1.568,-.593],.038,navy,F.steel,8)
  b.ring([.395,1.563,-.59],.182,.034,tyre,F.rubber,14,true)
  pressed(b,0,.921,-1.61,.711,.205,.071,.031,navy,F.steel)
  for(let k=0;k<5;k++)b.box(0,.849+.035*k,-1.651,.667,.014,.016,steel,F.steel)
  for(let k=-4;k<=4;k++){
   b.box(k*.145,.623,-1.665,.144,.083,.011,k%2?yellow:navy,F.paint)
   b.cyl(k*.147,1.274,-1.478,.016,.013,steel,F.silver,6)
  }
  b.ring([0,.466,-1.701],.087,.028,orange,F.steel,14,true)
  b.box(0,.465,-1.653,.066,.069,.105,steel2,F.steel)
  b.beam([0,.488,1.753],[0,.249,4.214],.105,steel2,F.steel)
  b.ring([0,.234,4.224],.179,.079,orange,F.steel,13)
 })
}
function cart(q:Studio,x:number,z:number,a:number){
 const {b}=q
 q.place(x,0,z,a,()=>{
  b.box(0,.958,0,1.433,1.323,2.652,ivory,F.industrial)
  b.box(0,1.626,0,1.461,.135,2.669,navy,F.steel)
  for(const s of [-1,1]){
   for(const d of [-1,1])wheel(b,s*.684,.884*d,.304,.132,9)
   b.box(.726*s,1.358,0,.034,.156,2.63,orange,F.paint)
   b.box(.724*s,1.018,.516,.066,.516,1.364,navy,F.steel)
   for(let j=0;j<8;j++)b.box(.761*s,.795+j*.057,.529,.051,.017,1.31,steel,F.steel)
   b.box(s*.723,.92,-.748,.045,.494,.631,glaze,F.darkGlass)
   for(let j=0;j<3;j++)b.box(.764*s,1.056,-.94+j*.197,.014,.058,.117,j===2?0x6ceb9b:light,F.led)
   b.tube([s*.696,.527,-1.27],[0,.414,-2.411],.065,steel,F.steel,7)
  }
  for(let j=0;j<7;j++){
   const at=(t:number):V=>[.49*cos(t*TAU),.917+.471*sin(t*TAU),1.366+.048*j]
   pipe(b,at,14,.026,tyre,F.rubber,5)
  }
 })
}
function steps(q:Studio,x:number,z:number,a:number){
 const {b}=q
 q.place(x,0,z,a,()=>{
  b.box(0,.232,0,2.058,.18,4.871,blue,F.steel)
  b.box(0,2.217,-1.546,2.118,.172,1.673,steel2,F.steel)
  for(const k of [-1,1]){
   for(const e of [-1,1]){
    wheel(b,k,2.067*e,.141,.067,8)
    b.beam([k,.211,2.23*e],[k,2.152,-1.478-.647*e],.096,steel,F.steel)
   }
   b.beam([k,.218,2.411],[k,2.172,-.861],.131,blue,F.steel)
   for(const u of [.651,1.057]){
    b.tube([k,.411+u,2.337],[k,2.291+u,-.74],.035,yellow,F.steel)
    b.tube([k,2.291+u,-.74],[k,2.291+u,-2.351],.035,yellow,F.steel)
   }
   for(const j of [0,4,8,12,17]){
    const y=.385+1.913*Math.min(1,j/11),d=2.287-j*.272
    b.tube([k,y-.086,d],[k,y+1.082,d],.032,yellow,F.steel)
   }
  }
  for(let j=0;j<11;j++){
   const h=.361+j*.176,d=2.212-.279*j
   b.box(0,h,d,2.017,.085,.311,steel2,F.grate)
   b.box(0,h+.042,d+.111,2.037,.042,.088,yellow,F.paint)
  }
 })
}
function lockers(q:Studio,x:number,z:number){
 const {b}=q
 for(let j=-2;j<3;j++){
  const t=z+j*3.62
  b.box(x,1.04,t,1.32,2.084,3.51,j===1?orange:blue,F.flute)
  b.box(x-.702,1.031,t,.096,1.723,3.258,slate,F.steel)
  for(const s of [-1,1]){
   b.box(x-.769,1.054,t+s*.771,.066,1.63,1.511,steel,F.steel)
   b.box(x-.819,1.102,t+s*.239,.078,.483,.039,ivory,F.steel)
   b.box(x-.811,1.54,t+s*.752,.026,.211,.778,white,F.paint)
  }
  b.box(x,2.103,t,1.521,.134,3.654,navy,F.steel)
 }
}

function crosswalk(q:Studio,far:boolean){
 const {b}=q
 // Operations entrance faces the apron. The other door still opens
 // towards the west side of the tower.
 const front=-31.44
 b.box(70.977,2.053,front,22.081,3.735,.15,slate,F.flute)
 b.box(70.977,5.159,front+.174,23.136,1.291,.216,navy,F.steel)
 for(const x of [62.39,65.28,68.17,73.95,76.84,79.73]){
  b.box(x,2.318,front+.102,2.765,2.92,.116,glaze,F.darkGlass)
 }
 b.box(71.051,3.884,front+1.236,10.533,.29,3.17,yellow,F.steel)
 b.box(71.051,3.719,front+1.266,9.217,.164,3.02,slate,F.steel)
 b.box(71.036,1.874,front+.125,2.996,3.748,.33,navy,F.steel)
 q.w.name(b,'TOWER   1',71,5.159,front+.311,6.346,.769,pi)
 for(const s of [-1,1]){
  b.box(71.036+s*.66,1.506,front+.281,1.26,2.884,.133,glaze,F.darkGlass)
  b.cyl(71.036+s*4.662,1.944,front+2.396,.116,3.888,steel2,F.steel,9)
  b.box(71.036+s*9.344,.407,front+.79,2.637,.823,1.238,ivory,F.stone)
 }
 if(far)return
 for(let j=0;j<8;j++){
  const x=60.973+j*2.883
  b.box(x,2.128,front+.209,.109,3.687,.141,steel2,F.silver)
  if(j===3||j===4)continue
  for(let t=0;t<4;t++)b.box(x+1.427,2.92+t*.241,front+.284,2.813,.069,.478,steel,F.steel)
 }
 for(const s of [-1,1]){
  b.box(71.036+s*.161,1.387,front+.423,.036,.81,.193,steel2,F.silver)
  b.box(71.036+s*.674,1.306,front+.356,1.177,.087,.021,ivory,F.paint)
  for(let j=0;j<5;j++){
   const x=71.036+s*(8.44+.427*j)
   b.oval(x,.889+.066*sin(j),front+.801,.398,.358+.175*cos(j*1.58),.426,j%2?0x486443:0x59794b,F.lawn,10,6)
  }
  b.box(71.036+s*2.638,3.64,front+1.848,2.239,.09,.183,light,F.led)
  q.light(71.036+s*2.64,3.41,front+1.524,.231,0xffe5ce,.95)
  for(let j=0;j<5;j++){
   const x=71.036+s*(1.667+j*.717)
   b.cyl(x,.489,front+3.474,.117,.978,navy,F.steel,10)
   b.cyl(x,.827,front+3.474,.12,.126,white,F.paint,10)
  }
 }
 // Perimeter landing and raised sill with a shallow, flush centre.
 b.box(71,.066,front+1.497,11.412,.137,3.068,steel2,F.stone)
 for(const s of [-1,1])b.box(71+s*4.136,.119,front+3.012,3.168,.049,.161,yellow,F.paint)
 for(let k=0;k<18;k++){
  const z=front+5.14+2.039*k
  if(z>=13)break
  mark(b,71,z,3.48,.946,ivory,.026)
 }
 for(const x of [68.913,73.109])mark(b,x,-6.856,.125,39.4,ivory,.022)
 q.guest(73.911,.145,front+1.553,3.02,158918,undefined,'security')
}
function flood(q:Studio,x:number,z:number,dir:number,far:boolean){
 const {b}=q
 q.place(x,0,z,dir,()=>{
  b.cyl(0,.619,0,.513,1.238,slate,F.stone,8)
  b.cyl(0,8.757,0,.224,16.881,steel,F.silver,10,.115)
  b.box(0,16.561,0,4.438,1.384,.211,navy,F.steel)
  for(let j=0;j<4;j++)for(let k=0;k<2;k++){
   const h=16.244+k*.694,u=(j-1.5)*1.094
   b.box(u,h,-.221,1.036,.624,.383,steel,F.steel)
   b.box(u,h,-.419,.921,.521,.042,0xfff9e1,F.bulb)
  }
  if(far)return
  for(let j=0;j<32;j++)b.box(0,1.716+j*.431,.21,.487,.045,.123,steel2,F.steel)
  for(const s of [-1,1]){
   b.box(s*.221,8.572,.213,.041,14.156,.057,steel,F.steel)
   b.box(s*.508,.683,0,.076,.889,.328,yellow,F.paint)
  }
  q.light(0,16.341,-.655,.527,0xffe0be,1.41)
 })
}
function hatch(b:Batch,x:number,z:number,width:number,depth:number,c:number){
 for(let k=-1;k<=1;k+=2){
  mark(b,x+k*width*.5,z,.113,depth,c)
  mark(b,x,z+k*depth*.5,width,.117,c)
 }
}
function lightsAndGuides(q:Studio,far:boolean){
 const {b}=q
 for(const [x,z] of [[83,70],[79,143],[79,-64]]){
  // Lead-in points from the through lane, with a curved turn onto it.
  mark(b,x,z,18.47,17.23,0x787f76,.008)
  mark(b,x,z,16.82,15.471,0x8d928a,.011)
  for(const s of [-1,1]){
   mark(b,x,z+s*8.641,18.773,.214,brick,.037)
   mark(b,x+s*9.21,z,.196,17.496,brick,.037)
   mark(b,x-5.65,z+s*3.31,.33,1.333,yellow,.049)
   for(let k=0;k<4;k++)mark(b,x+5.21+.733*k,z+s*7.796,.196,1.33,white,.052,.701)
  }
  mark(b,(x+27.8)*.5,z,x-27.8,.191,yellow,.044)
  mark(b,x-3.157,z,.191,4.619,yellow,.045)
  mark(b,x+3.271,z,.091,2.34,ivory,.041)
  if(!far){
   for(const s of [-1,1]){
    const p=(k:number,d:number):V=>[54-d*sin(pi*k/24),.042,z+s*(11-d*cos(pi*k/24))]
    for(let k=0;k<12;k++)b.quad(p(k,11),p(k+1,11),p(k+1,11.183),p(k,11.183),yellow,F.paint,undefined,[0,1,0])
   }
  }
 }
 for(const z of [-113,37,108,187])flood(q,97,z,-pi*.5,far)
 for(const z of [88,124]){
  b.cyl(71.2,.548,z,.363,1.096,steel,F.stone,9)
  b.cyl(71.2,5.277,z,.124,9.829,steel,F.silver,9,.078)
  b.box(72.445,10.078,z,2.727,.157,.204,slate,F.steel)
  b.box(73.69,9.943,z,1.401,.261,2.22,slate,F.steel)
  b.beam([71.2,8.492,z],[72.945,10.101,z],.095,steel2,F.silver)
  for(const s of [-1,1])b.box(73.69,9.799,z+s*.534,1.237,.064,.946,0xffedce,F.bulb)
  if(!far)q.light(73.69,9.621,z,.34,0xffecda,.82)
 }
 if(far)return
 for(const z of [-175,-141,70,143,191]){
  for(let i=0;i<4;i++){
   const x=31.331+i*.474
   if(i<2)mark(b,x,z,.238,10.912,yellow,.04)
   else for(let j=-2;j<=2;j++)mark(b,x,z+j*2.221,.24,1.14,yellow,.042)
  }
 }
 for(const z of [-216,-166,-92,46,118,201]){
  for(const x of [28.556,53.972]){
   b.box(x,.327,z,3.047,.661,.397,navy,F.steel)
   b.box(x,.344,z+.213,2.877,.568,.054,yellow,F.paint)
   b.box(x,.344,z-.213,2.886,.568,.054,yellow,F.paint)
   for(const s of [-1,1]){
    b.box(x,.334,z+s*.261,1.416,.11,.05,charcoal,F.paint)
    for(const k of [-1,1])b.beam([x-.382,.331+.19*k,z+s*.258],[x-.786,.331,z+s*.258],.053,charcoal,F.paint,.092)
   }
  }
 }
}

function workshop(q:Studio,z:number,id:number,far:boolean){
 const {b}=q
 if(id===1)q.place(133.7,.011,z,-pi*.5,()=>rescue(b,far))
 if(far)return
 lockers(q,155.933,z+1.427)
 b.box(156.911,6.742,z,1.039,1.88,14.96,navy,F.steel)
 q.w.name(b,id===1?'STRAITS  RESCUE':'S E R V I C E',156.365,6.74,z,11.45,.953,-pi*.5)
 const floor=0x31494a
 for(const s of [-1,1]){
  mark(b,130,z+s*15.735,51.788,4.051,floor,.026)
  for(let i=0;i<20;i++)mark(b,105+i*2.571,z+s*14.063,1.19,.133,white,.042)
 }
 for(let j=0;j<5;j++){
  const x=107.731+j*9.135
  mark(b,x,z+20.832,7.063,5.47,0x5d6d68,.022)
  hatch(b,x,z+20.832,7.063,5.42,ivory)
  // Mobile storage, shelf, bench lighting and a box of rolled hoses.
  for(const t of [-1,1]){
   b.box(x+t*2.284,1.378,z+22.58,.167,2.76,1.514,steel,F.steel)
   b.box(x+t*1.331,.495,z+22.389,1.877,.93,1.413,j%2?blue:orange,F.industrial)
   for(let d=0;d<5;d++)b.box(x+t*1.331,.226+.138*d,z+21.661,1.633,.029,.078,steel2,F.silver)
  }
  b.box(x,1.024,z+22.534,4.875,.128,1.714,steel2,F.steel)
  for(let k=0;k<6;k++)b.box(x-1.759+.717*k,1.324,z+22.717,.614,.454,.93,k%3?yellow:steel,F.steel)
  b.box(x,2.762,z+22.541,4.927,.14,1.802,blue,F.steel)
  b.box(x,2.66,z+21.766,3.861,.067,.214,light,F.led)
  if(j%2)q.light(x,2.451,z+21.49,.224,light,.83)
 }
 // Centre aisle dimensions allow people to walk between the cabinets,
 // stands and wingtips. Other bays keep the complete tow path open.
 if(id===1){
  steps(q,136.432,z+10.482,pi*.5)
  cart(q,129.481,z-8.973,.216)
  tug(q,114.07,z+9.122,-pi*.49)
  stroke(b,[[131.385,.241,z-9.09],[131.842,.057,z-8.664],[131.527,.041,z-6.231],
   [131.739,.042,z-3.897],[132.281,.127,z-2.754],[133.386,1.52,z-1.046]],.046,tyre,F.rubber,7)
  for(const x of [124.87,130.051,137.763,143.84])for(const s of [-1,1])warning(b,x,z+11.844*s)
  q.guest(127.667,.017,z+3.46,2.2,217611,undefined,'delivery')
  q.guest(130.41,.017,z-7.286,-.543,398424,undefined,'delivery')
 }else{
  steps(q,132.22,z+10.516,pi*.416)
  cart(q,128.535,z+10.169,pi*.5)
  tug(q,145.762,z-8.973,-pi*.531)
  q.guest(130.413,.018,z+7.378,2.735,392653,undefined,'delivery')
  for(const x of [110.083,136.44,149.63])for(const s of [-1,1])warning(b,x,z+s*6.773)
 }
 for(const s of [-1,1])q.light(130,7.89,z+s*11.86,.421,0xbef6ff,1.37)
}
export function apron(q:Studio,far:boolean){
 const {b}=q
 crosswalk(q,far)
 lightsAndGuides(q,far)
 workshop(q,69,1,far);workshop(q,-64,3,far)
 if(far)return
 tug(q,77.642,88.044,-pi*.498)
 cart(q,84.328,85.21,-pi*.498)
 steps(q,89.394,89.873,.285)
 tug(q,88.678,125.527,-.37)
 cart(q,91.13,125.346,.168)
 steps(q,91.408,158.117,pi)
 for(const z of [70,143])for(const s of [-1,1]){
  for(const dx of [-1,1])warning(b,(z===70?83:79)+dx*9.38,z+s*8.758)
 }
 for(const z of [88,124])hatch(b,85.146,z,20.228,10.265,ivory)
 q.guest(86.14,.021,80.524,1.881,43161,undefined,'delivery')
 q.guest(82.91,.021,131.76,.637,499621,undefined,'delivery')
 q.guest(65.768,.012,-148.363,1.379,981762,undefined,'security')
 // An overhead resupply canopy beyond the gatehouse. No roof over the
 // through lanes or the taxi centreline.
 for(const x of [109.854,133.42,143.806]){
  for(const z of [-23.47,-12.773]){
   b.box(x,2.254,z,.308,4.508,.307,slate,F.steel)
   b.box(x,.59,z,.36,1.182,.359,yellow,F.paint)
  }
 }
 b.box(127.4,4.66,-18.036,34.142,.345,12.341,slate,F.steel)
 for(let i=0;i<10;i++){
  const x=112.462+i*3.315
  b.box(x,4.902,-18.018,3.153,.147,11.523,glaze,F.solar)
  if(!(i%2))b.box(x,4.427,-18.831,.147,.108,7.037,light,F.led)
 }
 q.light(127.769,4.137,-16.873,.272,0xcaf4ff,.946)
}
