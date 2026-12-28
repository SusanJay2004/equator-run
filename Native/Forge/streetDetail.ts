import {between,unit,tone,Batch,type V} from '../../src/geometry'
import {RNG,TAU,cos,sin} from '../../src/math'
import {Trim} from '../../src/sg/fixtures'
import type {Detail} from './prop'
import {rainGarden} from './rainGarden'

// The original street layer supplies the obstruction, mass and silhouette.
// Only add fine, recessed or bolted-on parts at these survey coordinates.
// Batch reserves 1–4 for wall materials and changes their top caps.
export const Paint={Aluminium:0,Graphite:20,Rubber:21,Enamel:22,Teak:23,Amber:5,Ice:6,
 Glass:7,Cell:8,Filter:9,Grille:10,Serial:11,Reflector:12,Reader:13,Compost:14,
 Diode:15,Pumice:16,Sun:17,Soil:18,Louvres:19} as const
const M=Paint
const ink=0x182328,shadow=0x101719,pewter=0x677278,steel=0x9ca7a4,light=0xbec6be,graph=0x354049
const brass=0xfeb744,gold=0xffd988,amber=0xffbd5b,cyan=0x88fbe2,white=0xe4ede1,teak=0x986546
const pi=TAU/2

type Stage={b:Batch,lod:number,fine:boolean,near:boolean,n:number}

// Spun collars and rolled lips. Normals follow the physical taper and the
// UV seam is behind the object, never in the centre of the badge.
function revolve(b:Batch,rings:number[][],c:number,k:number,n:number){
 for(let i=1;i<rings.length;i++){
  const [a,h]=rings[i-1],[d,y]=rings[i]
  const pos=(u:number,r:number,v:number):V=>[r*cos(-TAU*u),v,r*sin(-TAU*u)]
  const normal=(u:number)=>unit(pos(u,y-h,a-d))
  for(let j=0;j<n;j++){
   const t=j/n,u=(j+1)/n
   const x=normal(t),z=normal(u)
   b.quad(pos(t,a,h),pos(u,a,h),pos(u,d,y),pos(t,d,y),c,k,[t,h,u,y],[x,z,z,x])
  }
 }
}
function anchor(b:Batch,x:number,y:number,z:number,s=1){
 b.cyl(x,y+.002*s,z,.027*s,.004*s,ink,M.Rubber,12)
 b.cyl(x,y+.006*s,z,.023*s,.004*s,pewter,M.Aluminium,12)
 b.tube([x,y+.008*s,z],[x,y+.023*s,z],.018*s,light,M.Aluminium,6,.015*s,true,false)
 b.cyl(x,y+.024*s,z,.006*s,.002*s,ink,M.Graphite,6)
}
function joint(b:Batch,x:number,y:number,z:number,s:number,face=-1){
 const p=(u:number):V=>[x,y,z+u*s*face]
 b.tube(p(-.009),p(.003),.018*s,ink,M.Rubber,9)
 b.tube(p(.003),p(.009),.014*s,light,M.Aluminium,6,.012*s,true,false)
 b.tube(p(.009),p(.01),.0053*s,graph,M.Graphite,6)
}
function bridge(b:Batch,a:V,c:V,d:V,steps:number,r:number,tint:number,k:number){
 let p=a
 for(let i=1;i<=steps;i++){
  const t=i/steps
  const q=between(between(a,c,t),between(c,d,t),t)
  b.tube(p,q,r,tint,k,8,r,false);p=q
 }
}
function bench({b,fine,near,n}:Stage){
 for(const side of [-1,1]){
  const x=side*1.0383
  b.box(x,.204,-.248,.104,.16,.018,ink,M.Grille)
  b.box(x,.029,0,.27,.042,.727,graph,M.Rubber)
  b.box(x,.387,.01,.12,.047,.661,steel,M.Aluminium)
  b.beam([x,.25,.131],[x,.678,.309],.073,pewter,M.Aluminium,.09)
  if(near){
   for(const z of [-.284,.284]){
    b.box(x,.12,z,.181,.016,.092,pewter,M.Aluminium)
    if(fine)for(const i of [-1,1])anchor(b,x+i*.059,.128,z,.87)
   }
   b.box(x,.802,.352,.09,.344,.059,pewter,M.Aluminium)
   b.box(x,.97,.297,.092,.038,.197,graph,M.Graphite)
   for(const y of [.627,.93])joint(b,x,y,.384,.873,1)
   b.box(x,.163,-.263,.058,.012,.006,cyan,M.Diode)
  }
 }
 for(let i=0;i<(near?4:2);i++){
  const h=near?.077:.159,y=.59+h*.56+i*(h+.007)
  const stain=tone(teak,.89+.058*i)
  b.box(0,y,.201,2.641,h,.055,stain,M.Teak)
  if(near)b.box(0,y,.33,2.579,h,.047,tone(stain,.83),M.Teak)
  if(fine)for(const x of [-1.236,-.44,.44,1.236])joint(b,x,y,.172,.697)
 }
 for(const x of [-1.246,0,1.246]){
  const end=x!==0
  if(!end&&!near)continue
  b.tube([x,.449,-.198],[x,.646,-.198],.024,pewter,M.Aluminium,n)
  b.tube([x,.487,.155],[x,.694,.143],.026,pewter,M.Aluminium,n)
  bridge(b,[x,.646,-.198],[x,.733,-.2],[x,.733,-.114],fine?7:3,.025,steel,M.Aluminium)
  b.tube([x,.733,-.114],[x,.733,.195],.025,steel,M.Aluminium,n)
  if(!near)continue
  b.tube([x,.733,-.13],[x,.733,.158],.0325,graph,M.Rubber,n)
  b.tube([x,.733,.075],[x,.733,.131],.0334,ink,M.Graphite,n)
  for(const z of [-.198,.155])b.cyl(x,.515,z,.039,.024,graph,M.Graphite,n)
  if(!fine)continue
  b.tile(x,.766,.104,.012,.029,cyan,M.Diode)
  for(let i=0;i<9;i++)b.tube([x,.733,-.09+i*.014],[x,.733,-.085+i*.014],.0333,0x465255,M.Rubber,n)
 }
 b.box(0,.407,-.255,2.394,.028,.036,ink,M.Graphite)
 if(near){
  b.box(0,.405,-.279,1.796,.012,.019,gold,M.Amber)
  b.panel(-.723,.946,.201,.254,.055,0,light,M.Serial)
  b.box(.926,.947,.196,.154,.04,.026,ink,M.Grille)
 }
 if(fine){
  for(const x of [-1.14,-.978,.978,1.14])for(let i=0;i<6;i++){
   const z=(i-2.5)*.094
   b.cyl(x,.507,z,.008,.004,pewter,M.Aluminium,6)
  }
 }
}

function waste({b,fine,near,n}:Stage){
 const m=n*2
 revolve(b,[[.342,-.036],[.352,.031],[.337,.094],[.312,.111]],ink,M.Rubber,m)
 revolve(b,[[.31,.078],[.341,.11],[.357,.789],[.363,.81]],0x284447,M.Enamel,m)
 revolve(b,[[.35,.834],[.386,.857],[.386,.902],[.377,.923],[.364,.927]],graph,M.Aluminium,m)
 // Dark depth between twin openings, each sheltered by its own overhang.
 revolve(b,[[.362,.919],[.366,.936],[.366,1.048],[.357,1.077]],shadow,M.Rubber,m)
 revolve(b,[[.367,1.067],[.407,1.113],[.408,1.139],[.391,1.158],[.207,1.184],[.03,1.184]],steel,M.Aluminium,m)
 b.cyl(0,1.184,0,.23,.006,pewter,M.Grille,n)
 for(const x of [-1,1]){
  b.box(.366*x,1.003,0,.056,.201,.137,graph,M.Enamel)
  b.box(.374*x,1.014,0,.063,.176,.029,steel,M.Aluminium)
 }
 if(!near)return
 for(let i=0;i<18;i++){
  if(i%9===0||i%9===1||i%9===8)continue
  b.place(0,0,0,i*TAU/18,()=>{
   b.beam([0,.119,-.342],[0,.788,-.357],.011,pewter,M.Aluminium,.008)
   if(fine)b.beam([.021,.117,-.342],[.021,.788,-.357],.012,ink,M.Grille,.009)
  })
 }
 for(const k of [0,1])b.place(0,0,0,k*pi,()=>{
  b.box(0,.558,-.341,.31,.313,.047,ink,M.Rubber)
  b.box(0,.563,-.365,.294,.29,.019,k?0x1c7866:0x2d525e,M.Enamel)
  b.panel(0,.545,-.376,.258,.254,0,white,M.Compost)
  b.panel(0,.744,-.36,.206,.046,0,white,M.Serial)
  b.box(0,.7,-.378,.24,.009,.015,k?cyan:gold,M.Diode)
  b.box(0,.882,-.38,.35,.037,.035,pewter,M.Filter)
  b.box(0,1.118,-.395,.238,.009,.026,k?cyan:amber,M.Diode)
  if(fine){
   for(const x of [-.135,.135])for(const y of [.434,.692])joint(b,x,y,-.377,.542)
   b.box(0,.186,-.343,.118,.054,.032,ink,M.Graphite)
   joint(b,0,.186,-.361,1.1)
  }
 })
 if(fine){
  revolve(b,[[.389,1.153],[.399,1.155],[.397,1.161],[.385,1.164]],ink,M.Rubber,m)
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   anchor(b,.281*cos(a),1.173,.281*sin(a),.614)
  }
 }
}
function marker({b,near,fine,n}:Stage){
 revolve(b,[[.152,-.028],[.154,.024],[.133,.064],[.118,.083]],ink,M.Rubber,n)
 revolve(b,[[.128,.112],[.131,.151],[.108,.195],[.09,.209]],pewter,M.Aluminium,n)
 revolve(b,[[.082,.68],[.094,.691],[.094,.723],[.087,.728]],steel,M.Aluminium,n)
 revolve(b,[[.092,.817],[.093,.888],[.084,.921],[.043,.939],[.005,.94]],graph,M.Enamel,n)
 if(!near)return
 b.cyl(0,.927,0,.055,.024,0x134357,M.Glass,n)
 revolve(b,[[.09,.375],[.093,.394],[.09,.428]],light,M.Reflector,n)
 revolve(b,[[.09,.43],[.092,.454],[.086,.458]],brass,M.Reflector,n)
 for(let i=0;i<4;i++)b.place(0,0,0,i*pi*.5,()=>{
  b.box(0,.56,-.087,.016,.158,.01,ink,M.Rubber)
  b.box(0,.572,-.094,.008,.093,.004,gold,M.Diode)
  if(fine){
   anchor(b,0,.029,-.132,.65)
   joint(b,0,.142,-.135,.54)
   b.panel(0,.273,-.097,.081,.035,0,light,M.Serial)
  }
 })
}
// Flush casting around the pole. The base conforms to the existing
// pedestal and never occupies a parking lane.
function foundation({b,fine,near,n}:Stage,wide:boolean){
 const r=wide?.294:.238
 revolve(b,[[r,-.043],[r,.017],[r*.936,.038],[r*.686,.047]],graph,M.Graphite,n)
 revolve(b,[[.126,.617],[.139,.635],[.139,.646],[.119,.663]],pewter,M.Aluminium,n)
 if(!near)return
 for(let j=0;j<6;j++){
  const u=(j+.5)*TAU/6
  anchor(b,(r-.029)*cos(u),.033,(r-.029)*sin(u),.89)
 }
 if(fine)for(let i=0;i<2;i++){
  const sign=i?1:-1
  b.place(0,0,0,sign*pi*.5,()=>{
   b.box(0,.327,-(wide?.165:.16),.141,.202,.033,ink,M.Rubber)
   b.box(0,.329,-(wide?.187:.181),.129,.19,.019,pewter,M.Graphite)
   b.panel(0,.322,-(wide?.199:.192),.106,.078,0,shadow,M.Grille)
   for(const y of [.257,.405])joint(b,0,y,wide?-.202:-.194,.552)
  })
 }
}
function crossing(s:Stage){
 const {b,near,fine,n}=s
 foundation(s,true)
 b.box(0,1.216,.107,.132,.427,.067,pewter,M.Graphite)
 b.box(0,1.786,-.143,.319,.036,.226,graph,M.Rubber)
 b.box(0,1.717,-.195,.235,.026,.026,white,M.Reflector)
 if(!near)return
 b.ring([0,1.32,-.251],.088,.006,brass,M.Aluminium,n+4,true)
 for(const i of [-1,1]){
  b.box(i*.116,1.353,-.227,.013,.386,.043,0xdd8f20,M.Enamel)
  if(fine)for(const y of [1.158,1.512])joint(b,i*.091,y,-.24,.53)
 }
 b.panel(0,1.469,-.242,.149,.058,0,ink,M.Reader)
 b.box(0,1.025,-.12,.171,.109,.047,shadow,M.Rubber)
 b.panel(0,1.024,-.147,.153,.089,0,white,M.Serial)
 b.cyl(0,2.779,0,.121,.061,pewter,M.Aluminium,n)
 if(!fine)return
 // The status screen and tap pad in the base mesh stay unobstructed.
 for(let i=0;i<10;i++)b.box((i-4.5)*.019,1.124,-.202,.008,.033,.013,shadow,M.Graphite)
 for(const i of [-1,1])for(const h of [1.209,1.23,1.251])for(let j=0;j<2;j++)
  b.oval(i*(.086+j*.012),h,-.241,.0043,.0043,.0038,brass,M.Enamel,5,3)
 b.panel(0,1.55,.151,.127,.068,pi,light,M.Serial)
}

function lamp(s:Stage,tall:boolean){
 const {b,near,fine,n}=s
 foundation(s,false)
 const h=tall?9.45:6.4
 // A replaceable emitter cassette sits under a finned heat sink.
 b.box(-2.574,h-.02,0,1.884,.061,.421,ink,M.Grille)
 b.box(-2.58,h-.075,0,1.79,.158,.461,graph,M.Graphite)
 b.box(-2.579,h-.185,0,1.904,.045,.43,light,M.Aluminium)
 b.box(-2.576,h-.22,0,1.734,.041,.346,0xfff0cf,M.Sun)
 for(const i of [-1,1])b.box(-2.597,h-.127,.237*i,1.65,.031,.021,amber,M.Amber)
 b.cyl(0,1.238,0,.126,.394,graph,M.Graphite,n)
 if(!near)return
 b.cyl(0,1.399,0,.13,.036,steel,M.Aluminium,n)
 b.cyl(0,1.046,0,.136,.051,pewter,M.Aluminium,n)
 b.box(.102,1.217,0,.067,.294,.147,ink,M.Rubber)
 b.panel(.139,1.263,0,.127,.098,pi*.5,white,M.Serial)
 b.panel(.138,1.152,0,.113,.082,pi*.5,shadow,M.Grille)
 b.cyl(0,1.414,0,.132,.012,cyan,M.Diode,n)
 for(let j=-4;j<=4;j++)b.box(-2.575+j*.181,h-.248,0,.019,.022,.354,steel,M.Aluminium)
 b.box(-2.566,h+(tall?.057:.017),0,1.924,.022,.538,0x1c3641,M.Cell)
 b.cyl(0,h-.931,0,.136,.073,light,M.Aluminium,n)
 b.cyl(0,h-.163,0,.117,.064,light,M.Aluminium,n)
 b.tube([.077,h-.897,0],[-1.926,h-.181,0],.023,pewter,M.Aluminium,n)
 // A forward-facing range sensor under a protective polymer cap.
 const y=tall?2.931:2.56
 b.cyl(0,y,0,.123,.184,graph,M.Graphite,n)
 b.box(-.16,y,0,.148,.076,.093,pewter,M.Aluminium)
 b.box(-.244,y,-.049,.165,.188,.214,ink,M.Enamel)
 b.box(-.244,y+.089,-.057,.189,.029,.263,pewter,M.Aluminium)
 b.tube([-.243,y,-.129],[-.243,y,-.188],.061,graph,M.Rubber,n)
 b.tube([-.243,y,-.188],[-.243,y,-.194],.049,0x0b3140,M.Glass,n)
 b.panel(-.304,y-.058,-.161,.012,.012,0,cyan,M.Diode)
 if(!fine)return
 for(let j=-4;j<=4;j++)for(const k of [-1,1]){
  b.box(-2.575+j*.181,h-.247,k*.082,.146,.012,.109,white,M.Sun)
 }
 for(const i of [-1,1]){
  b.tube([-2.576,h-.131,i*.239],[-2.576,h-.089,i*.239],.026,pewter,M.Aluminium,7)
  joint(b,-.294,y+.078,-.185,.597)
 }
 for(const z of [-.041,.041])anchor(b,.111,1.426,z,.578)
}
function timetable({b,near,fine,n}:Stage){
 b.cyl(0,.197,0,.142,.067,ink,M.Rubber,n)
 b.box(0,1.364,.098,.408,.63,.066,graph,M.Graphite)
 b.panel(0,1.36,.134,.333,.481,pi,pewter,M.Grille)
 b.box(0,3.034,0,.897,.044,.276,ink,M.Enamel)
 b.box(0,3.065,0,.807,.022,.246,0x224965,M.Cell)
 if(!near)return
 for(const x of [-1,1]){
  b.box(.404*x,2.53,0,.026,.907,.173,steel,M.Aluminium)
  b.box(.42*x,2.28,0,.015,.317,.092,0x6df0c5,M.Diode)
  b.box(x*.201,1.314,0,.022,.48,.189,pewter,M.Graphite)
 }
 b.box(0,1.084,-.086,.307,.066,.038,light,M.Reflector)
 b.panel(0,1.083,-.108,.284,.066,0,ink,M.Serial)
 b.box(0,1.766,0,.316,.147,.187,ink,M.Rubber)
 b.panel(0,1.77,-.097,.24,.112,0,cyan,M.Reader)
 if(!fine)return
 for(const x of [-1,1])for(const y of [1.079,1.631])joint(b,x*.176,y,-.097,.737)
 for(const z of [-1,1])for(const h of [.293,.903,1.928]){
  b.cyl(0,h,0,.086,.029,pewter,M.Aluminium,n)
  joint(b,0,h,.091*z,.54,z)
 }
}
function shelter({b,near,fine}:Stage){
 b.box(0,3.403,-.127,8.509,.038,2.008,graph,M.Graphite)
 b.tile(0,3.425,-.127,8.431,1.94,0x284761,M.Cell)
 for(const x of [-1,1]){
  b.box(x*4.333,3.179,.013,.036,.156,2.831,steel,M.Aluminium)
  b.box(x*4.361,3.179,.013,.02,.047,2.688,cyan,M.Ice)
  b.box(x*3.94,.336,.825,.211,.31,.229,pewter,M.Aluminium)
  b.box(x*3.94,.257,.83,.3,.114,.396,graph,M.Graphite)
  b.tube([x*3.897,.16,1.03],[x*3.897,3.274,1.03],.066,pewter,M.Graphite,near?11:6)
  b.box(x*2.01,.523,.78,3.72,.071,.093,pewter,M.Aluminium)
  b.box(x*2.01,2.66,.79,3.72,.073,.094,graph,M.Graphite)
 }
 if(!near)return
 b.box(-.096,3.05,.301,8.139,.076,.77,graph,M.Louvres)
 // Rain gutter and projected drainage shoe.
 b.box(0,3.248,1.456,8.703,.22,.182,graph,M.Graphite)
 b.box(0,3.369,1.421,8.677,.034,.236,light,M.Aluminium)
 for(const x of [-1,1]){
  for(const y of [.76,2.75])b.cyl(x*3.897,y,1.03,.079,.041,light,M.Aluminium,10)
  b.box(2.008*x,1.125,.812,3.732,.026,.013,0xb4e7d6,M.Reflector)
  b.box(2.008*x,1.558,.812,3.732,.034,.013,0xacf7e5,M.Reflector)
  b.box(x*2.299,3.098,-.273,3.018,.059,.106,graph,M.Graphite)
  b.box(x*2.299,3.061,-.27,2.992,.023,.073,0xf8f0d7,M.Sun)
 }
 b.box(3.93,1.271,-.429,.306,.502,.062,graph,M.Graphite)
 b.panel(3.93,1.354,-.464,.248,.249,0,light,M.Reader)
 b.panel(3.93,1.15,-.464,.258,.086,0,steel,M.Serial)
 b.box(3.93,1.561,-.38,.408,.085,.245,steel,M.Aluminium)
 b.box(3.93,1.511,-.486,.26,.016,.022,cyan,M.Ice)
 if(!fine)return
 for(let i=0;i<24;i++){
  const x=(i-11.5)*.327
  b.box(x,3.008,.303,.029,.091,.61,pewter,M.Aluminium)
  b.box(x,3.073,1.22,.068,.1,.408,pewter,M.Aluminium)
 }
 for(const i of [-1,1]){
  b.panel(i*3.947,.632,.722,.13,.103,0,white,M.Serial)
  for(let j=0;j<8;j++){
   const p=i*(.467+j*.441)
   b.panel(p,1.415,.816,.19,.207,0,0xfffff4,M.Filter)
   for(const y of [.523,2.66])joint(b,p,y,.726,.91)
  }
 }
}

function basin(b:Batch,p:Stage,low:boolean){
 const h=low?.313:.593
 b.box(0,h+.049,0,2.845,.033,.756,0x382b1c,M.Soil)
 // Rolled extruded rim with a perforated intake and a drain-return line.
 for(const sign of [-1,1]){
  b.box(0,h-.01,sign*.423,3.029,.083,.107,pewter,M.Aluminium)
  b.box(0,h+.034,sign*.4,3.043,.021,.061,steel,M.Aluminium)
  b.box(0,.031,sign*.462,3.029,.104,.029,ink,M.Rubber)
  b.box(sign*1.462,h-.009,0,.108,.082,.934,graph,M.Graphite)
  b.box(sign*1.431,h+.031,0,.036,.019,.827,steel,M.Aluminium)
  if(!p.near)continue
  b.box(sign*1.517,h*.447,0,.025,h*.617,.759,ink,M.Graphite)
  b.panel(sign*1.532,h*.436,0,.674,h*.407,pi*.5*sign,pewter,M.Louvres)
  const z=-sign*.479
  b.box(.803,h*.545,z,.514,.151,.027,graph,M.Enamel)
  b.panel(.82,h*.565,z-sign*.015,.378,.059,sign>0?0:pi,light,M.Serial)
  b.box(.83,h*.44,z-sign*.019,.295,.008,.014,cyan,M.Diode)
  b.box(-1.035,h-.025,z,.64,.076,.038,ink,M.Filter)
  if(!p.fine)continue
  for(let j=0;j<13;j++){
   b.box(-1.317+j*.047,h-.025,z-sign*.022,.009,.084,.016,steel,M.Aluminium)
  }
  for(const x of [-1.35,-.69,0,.69,1.35]){
   anchor(b,x,h+.03,sign*.445,.612)
  }
  for(const x of [-1.415,1.415]){
   b.box(x,h*.491,z,.094,h-.022,.032,pewter,M.Aluminium)
   joint(b,x,h*.29,z-sign*.025,.935,-sign)
   joint(b,x,h*.71,z-sign*.025,.935,-sign)
  }
 }
 if(!p.near)return
 const r=new RNG(low?2828:536687)
 for(let i=0;i<(p.fine?86:19);i++){
  const x=r.range(-1.364,1.365),z=r.range(-.328,.328)
  const s=r.range(.008,.057)
  const tint=r.pick([0x716e65,0x47423a,0x867a68,0x706052,0x484647,0xaa9984])
  b.oval(x,h+.056,z,s*1.249,s*.577,s,tint,M.Pumice,p.fine?6:4,3,true)
 }
 b.box(1.243,h+.121,-.233,.067,.119,.068,graph,M.Graphite)
 b.cyl(1.243,h+.201,-.233,.038,.053,amber,M.Diode,p.n)
}

export function fitting(kind:number):Detail[]{
 if(!Number.isInteger(kind)||kind<0||kind>Trim.Shelter)throw Error('Unknown fitting')
 const garden=kind>=Trim.High&&kind<=Trim.Canna
 const tall=kind===Trim.ShortLamp||kind===Trim.TallLamp||kind===Trim.Shelter
 const small=kind===Trim.Bin||kind===Trim.Post
 const screens=tall?[1,.326,.113]:small?[1,.089,.031]:[1,.18,.059]
 return screens.map((screen,lod)=>{
  const b=new Batch(),s={lod,b,near:lod<2,fine:lod===0,n:lod===0?16:lod===1?10:6}
  if(kind===Trim.Bench)bench(s)
  else if(kind===Trim.Bin)waste(s)
  else if(kind===Trim.Post)marker(s)
  else if(kind===Trim.ShortLamp||kind===Trim.TallLamp)lamp(s,kind===Trim.TallLamp)
  else if(kind===Trim.Crossing)crossing(s)
  else if(kind===Trim.Stop)timetable(s)
  else if(kind===Trim.Shelter)shelter(s)
  else basin(b,s,kind===Trim.Low||kind===Trim.Canna)
  const parts=[{name:'Verge',group:0,mesh:b.pack()}]
  if(garden)parts.push({name:'Leaves',group:2,mesh:rainGarden(kind,lod)})
  return {screen,parts}
 })
}
