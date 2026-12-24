import {Batch,S,type V} from './geometry'
import {abs,cos,sin,TAU} from './math'
import {axleZ,footZ,swivel,tyre} from './swiftRig'
import type {FleetSigns} from './stationType'
export type Livery=Pick<FleetSigns,'material'|'engine'|'fleet'|'crest'|'stop'|'plate'|'stern'>

// Dimensions are shared with the six-wheel contact model. On a right-hand
// drive cab +X is the driver's side and the windscreen faces -Z.
export const swiftPaint=[0xc9231f,0x135084,0xd88422]
export const ivory=0xfff3dc,hivis=0xe3ee38,alloy=0xbfcbd1,carbon=0x172029,iron=0x35434a
export const amber=0xff720d,lip=0x090f18,crimson=0xac1819
export const half=Math.PI*.5,pi=Math.PI
export const driverX=.62
const fender=0x25313d
const band=0xffd237
const darkGlass=0x072432
const white=0xfbfcfe

// Lamellae, light clusters, a separate crash beam, rubber corners and
// the little folding step on the front face.
function nose(b:Batch,id:Batch,s:Livery,r:number){
 b.box(0,.733,-4.749,2.361,.581,.403,r,S.paint)
 b.box(0,.419,-4.838,2.444,.219,.264,carbon,S.paint)
 b.box(0,.546,-4.965,2.374,.053,.073,ivory,S.paint)
 b.box(0,.331,-4.966,1.494,.047,.031,alloy,S.chrome)
 b.box(0,.932,-4.84,1.425,.72,.25,lip)
 b.box(0,1.288,-4.811,2.322,.546,.203,r,S.paint)
 b.box(0,1.423,-4.861,2.272,.266,.157,ivory,S.paint)
 b.box(0,1.184,-4.957,1.455,.36,.045,iron)
 b.box(0,1.254,-4.978,1.428,.121,.043,crimson,S.paint)
 id.panel(0,1.256,-5.006,1.422,.163,0,white,0,s.stern)
 for(let j=0;j<5;j++){
  b.box(0,.704+j*.112,-4.984,1.17-j*.049,.085,.041,lip)
  b.box(0,.737+j*.112,-5.008,1.144-j*.049,.015,.013,alloy,S.chrome)
 }
 for(const t of [-1,1]){
  b.box(.656*t,.909,-4.983,.04,.692,.055,alloy,S.chrome)
  b.box(.934*t,.798,-4.964,.466,.38,.067,lip)
  b.box(.94*t,.836,-5.004,.412,.225,.04,alloy,S.chrome)
  for(const x of [.864,1.014]){
   b.tube([x*t,.831,-5.021],[x*t,.831,-5.042],.078,0xfff6de,S.front,16)
   b.tube([x*t,.831,-5.041],[x*t,.831,-5.047],.045,white,S.front,12)
  }
  b.box(1.12*t,.832,-5.029,.043,.196,.026,amber,S.lamp)
  b.box(.93*t,.657,-5.01,.394,.028,.034,0xcdfbff,S.front)
  b.box(.941*t,.479,-4.982,.216,.102,.057,lip)
  b.box(.943*t,.477,-5.012,.172,.066,.018,alloy,S.chrome)
  b.box(.961*t,1.175,-4.934,.354,.092,.04,ivory,S.paint)
  b.box(.946*t,1.34,-4.955,.401,.04,.029,r,S.paint)
  for(let j=0;j<3;j++)b.box((.859+.091*j)*t,1.458,-4.964,.064,.085,.039,carbon)
  b.box(.794*t,.345,-4.893,.126,.154,.23,iron,S.chrome)
  b.beam([1.158*t,.994,-4.91],[1.253*t,.994,-4.659],.066,ivory,S.paint,.082)
  b.box(1.19*t,1.188,-4.762,.114,.521,.18,r,S.paint)
 }
 b.oval(0,.937,-5.056,.118,.118,.018,alloy,S.chrome,18,6)
 b.oval(0,.937,-5.074,.101,.101,.016,carbon,S.paint,18,6)
 b.beam([-.074,.879,-5.089],[.068,.999,-5.089],.031,hivis,S.chrome)
 b.box(0,.532,-5.01,.537,.209,.059,lip)
 id.panel(0,.536,-5.042,.502,.173,0,white,0,s.plate)
 id.panel(0,1.423,-4.946,1.125,.195,0,white,0,s.engine)
}

function cabin(b:Batch,g:Batch,id:Batch,s:Livery,r:number){
 nose(b,id,s,r)
 b.box(0,1.154,-3.562,1.844,.385,2.431,carbon)
 b.box(0,1.383,-3.594,2.44,.438,2.479,r,S.paint)
 b.box(0,1.569,-3.696,2.387,.116,1.68,carbon,S.rubber)
 for(const t of [-1,1])b.box(t*1.162,1.717,-3.542,.114,.247,2.212,ivory,S.paint)
 b.box(0,2.211,-2.418,2.372,.878,.242,r,S.paint)
 b.box(0,2.739,-3.497,2.45,.212,2.396,ivory,S.paint)
 b.box(0,2.855,-3.34,2.279,.093,1.913,ivory,S.paint)
 b.box(0,2.715,-4.663,2.511,.124,.256,crimson,S.paint)
 b.box(0,2.633,-4.705,2.387,.053,.181,carbon)
 b.box(0,2.78,-4.697,2.529,.048,.238,ivory,S.paint)
 b.box(0,1.594,-4.791,2.397,.141,.169,carbon)
 g.quad([1.167,1.626,-4.855],[-1.167,1.626,-4.855],[-1.161,2.636,-4.684],[1.161,2.636,-4.684],0x79bed2)
 b.beam([0,1.628,-4.852],[0,2.672,-4.673],.027,carbon)
 b.box(0,2.923,-4.39,1.886,.058,.231,carbon)
 for(const t of [-1,1]){
  // Folded side mirrors, door glass, rain gutter, grab rails, hinge line.
  b.beam([1.153*t,1.605,-4.806],[1.151*t,2.706,-4.652],.131,r,S.paint,.145)
  b.beam([1.119*t,1.618,-4.862],[1.123*t,2.634,-4.692],.052,carbon)
  b.box(1.187*t,2.222,-2.826,.094,.834,.935,r,S.paint)
  b.box(1.216*t,2.236,-3.339,.053,.825,.061,carbon)
  b.box(1.166*t,1.674,-4.017,.106,.239,1.497,carbon)
  g.quad([1.199*t,1.803,-4.73],[1.199*t,1.803,-3.315],[1.199*t,2.633,-3.315],[1.199*t,2.633,-4.596],0x74bed9)
  b.beam([1.198*t,1.795,-4.477],[1.198*t,2.646,-4.373],.034,carbon)
  b.box(1.226*t,2.588,-3.98,.053,.066,1.327,carbon)
  b.box(1.222*t,2.233,-2.883,.034,.766,.689,carbon)
  b.box(1.243*t,2.242,-2.885,.015,.688,.609,darkGlass,S.window)
  b.box(1.218*t,1.757,-4.014,.082,.115,1.496,ivory,S.paint)
  b.box(1.215*t,1.409,-3.574,.113,.423,2.444,r,S.paint)
  b.box(1.252*t,1.154,-3.597,.064,.064,2.432,ivory,S.paint)
  b.box(1.275*t,1.449,-3.32,.024,.461,.026,carbon)
  b.box(1.264*t,1.572,-3.534,.063,.089,.228,carbon)
  b.box(1.309*t,1.577,-3.535,.033,.026,.185,alloy,S.chrome)
  b.box(1.265*t,1.397,-2.473,.043,.437,.063,alloy,S.chrome)
  b.box(1.278*t,1.426,-4.038,.015,.404,.419,ivory,S.paint)
  id.panel(1.291*t,1.428,-4.038,.405,.404,t*half,white,0,s.crest)
  b.box(1.277*t,1.411,-2.881,.033,.296,.606,carbon)
  id.panel(1.297*t,1.413,-2.881,.562,.284,t*half,white,0,s.stop)
  b.box(1.201*t,.891,-4.475,.132,.523,.619,r,S.paint)
  b.box(1.204*t,.716,-2.667,.104,.878,.369,carbon)
  for(let j=0;j<3;j++){
   const y=.358+.257*j
   b.box(1.069*t,y,-4.461,.423,.074,.574,iron,S.chrome)
   b.box(1.274*t,y+.049,-4.461,.026,.023,.558,hiVisLine(j),S.paint)
  }
  for(const y of [1.831,2.49]){
   b.tube([1.193*t,y,-4.471],[1.502*t,y,-4.332],.033,carbon,0,6)
   b.tube([1.191*t,y,-4.621],[1.478*t,y,-4.332],.023,carbon,0,6)
  }
  b.box(1.469*t,2.164,-4.372,.219,.675,.121,carbon,S.paint,t*.112)
  b.box(1.467*t,2.21,-4.296,.174,.484,.033,alloy,S.chrome,t*.112)
  b.box(1.467*t,1.922,-4.298,.162,.073,.034,alloy,S.chrome,t*.112)
  b.box(1.473*t,2.421,-4.45,.219,.046,.041,amber,S.lamp,t*.112)
  b.box(.546*t-.228,1.641,-4.873,.112,.033,.078,carbon)
  b.box(t*1.073,2.923,-4.294,.23,.108,.287,amber,S.lamp)
  b.cyl(t*.785,2.983,-2.682,.059,.187,carbon)
  b.tube([t*.785,3.021,-2.682],[t*.832,3.734,-2.568],.011,carbon,0,7,.003)
 }
}
const hiVisLine=(i:number)=>i%2?alloy:hivis

// A wide step bumper, diagonal retroreflective strips, rear grilles,
// emergency handle and stowage for the detachable ground ladders.
function tailboard(b:Batch,id:Batch,s:Livery,r:number){
 b.box(0,1.312,4.68,2.434,1.822,.474,r,S.paint)
 b.box(0,.485,4.828,2.476,.263,.284,carbon,S.paint)
 b.box(0,.641,4.926,2.523,.076,.217,alloy,S.chrome)
 b.box(0,1.362,4.916,1.743,1.32,.067,carbon)
 b.box(0,1.389,4.951,1.675,1.17,.035,0x71161b,S.paint)
 for(const t of [-1,1]){
  for(let i=0;i<5;i++){
   const y=.844+i*.209,z=4.984,x=.827*t
   b.quad([0,y+.25,z],[x,y,z],[x,y+.108,z],[0,y+.358,z],hivis,S.paint)
   b.quad([0,y+.358,z],[x,y+.108,z],[x,y+.208,z],[0,y+.458,z],0xfa371d,S.paint)
  }
  b.box(1.026*t,1.438,4.935,.282,1.376,.072,carbon,S.paint)
  for(let i=0;i<4;i++){
   const a=.949+i*.262
   b.box(1.027*t,a,4.976,.224,.221,.049,lip)
   b.tube([1.024*t,a,4.99],[1.024*t,a,5.033],.091,i===0?ivory:i===3?amber:0xff2010,i===1?S.brake:i===2?S.rear:S.lamp,16)
   b.tube([1.024*t,a,5.033],[1.024*t,a,5.042],.059,i===0?white:i===3?0xffb951:0xff4229,i===1?S.brake:i===2?S.rear:S.lamp,12)
  }
  b.box(1.178*t,1.515,4.929,.034,1.582,.038,hivis,S.paint)
  b.box(.997*t,.426,4.981,.321,.065,.035,0xd6170f,S.rear)
  b.box(.681*t,2.301,4.786,.996,.129,.189,ivory,S.paint)
  b.box(.778*t,2.39,4.82,.517,.084,.079,carbon)
  for(const x of [.272,.676])b.box(x*t,.754,4.99,.184,.059,.06,alloy,S.chrome)
 }
 b.box(0,.966,5.006,.594,.241,.054,carbon)
 id.panel(0,.971,5.038,.545,.188,pi,white,0,s.plate)
 b.box(0,1.788,5.003,.999,.275,.051,ivory,S.paint)
 id.panel(0,1.793,5.035,.944,.207,pi,white,0,s.fleet)
 b.box(0,2.201,4.885,2.29,.169,.186,crimson,S.paint)
 id.panel(0,2.209,4.986,1.452,.169,pi,white,0,s.stern)
 for(const x of [-.169,.169])b.box(x,.354,4.799,.075,.123,.409,iron)
 b.tube([-.22,.348,4.957],[.22,.348,4.957],.033,alloy,S.chrome)
}

function wells(b:Batch,t:number){
 for(const z of axleZ){
  const x=t*1.211
  b.tube([.587*t,tyre,z],[.706*t,tyre,z],.627,lip,S.rubber,16)
  for(let i=0;i<8;i++){
   const point=(a:number):V=>[x,tyre+.638*sin(a),z+.64*cos(a)]
   b.beam(point(i*pi/8),point((i+1)*pi/8),.133,fender,S.paint,.083)
   b.beam(point(i*pi/8).map((v,j)=>j===0?v+.071*t:v) as V,point((i+1)*pi/8).map((v,j)=>j===0?v+.071*t:v) as V,.027,alloy,S.chrome)
  }
  b.box(t,.43,z+.661,.485,.612,.056,carbon,S.rubber)
 }
}

function lockers(b:Batch,id:Batch,s:Livery,r:number,t:number){
 const x=t*1.202
 b.box(t*.934,1.817,1.141,.637,1.279,6.891,r,S.paint)
 b.box(t*1.236,2.402,1.178,.108,.103,6.993,ivory,S.paint)
 b.box(t*1.196,2.499,.91,.093,.071,6.624,alloy,S.chrome)
 b.box(t*.983,1.032,-.623,.407,.813,2.683,r,S.paint)
 b.box(t*1.213,1.279,1.11,.107,.145,6.906,ivory,S.paint)
 b.box(t*1.273,1.349,1.11,.023,.052,6.857,hivis,S.paint)
 b.box(t*1.264,1.202,1.1,.051,.036,6.795,carbon)
 for(const [z,d] of [[-1.349,1.329],[.083,1.371],[1.53,1.391],[2.976,1.37],[4.112,.807]]){
  b.box(x,1.872,z,.123,.974,d,lip)
  b.box(t*1.265,1.871,z,.047,.912,d-.079,0xb4c0c2,S.paint)
  for(let j=0;j<11;j++)b.box(t*1.296,1.487+j*.074,z,.018,.016,d-.102,j%3===1?0x8a999f:iron)
  for(const side of [-1,1])b.box(t*1.288,1.861,z+side*(d*.5-.039),.047,.929,.025,ivory,S.chrome)
  b.box(t*1.303,1.462,z,.042,.079,d*.405,carbon)
  b.box(t*1.335,1.473,z,.03,.028,d*.369,alloy,S.chrome)
  for(const side of [-1,1])b.box(1.317*t,1.462,z+side*d*.189,.034,.071,.031,alloy,S.chrome)
 }
 for(const [z,d] of [[1.52,1.36],[2.98,1.32]]){
  b.box(1.321*t,1.867,z,.042,.302,d,ivory,S.paint)
  id.panel(t*1.35,1.867,z,d-.04,.252,t*half,white,0,z<2?s.engine:s.fleet)
 }
 for(const z of [-1.345,-.044]){
  b.box(t*1.196,.893,z,.089,.544,1.231,iron)
  b.box(t*1.257,.856,z,.054,.385,1.161,0x676f77,S.paint)
  b.box(t*1.277,1.007,z,.094,.079,.407,alloy,S.chrome)
  b.box(t*1.231,.626,z,.233,.051,1.212,alloy,S.chrome)
  for(const a of [-.335,0,.335]){
   b.box(t*1.295,.821,z+a,.032,.127,.261,abs(a)<.01?alloy:hivis,S.paint,t===1?.012:0)
  }
 }
 // High-volume couplings and a vertical access ladder at the back.
 for(const v of [-1,1]){
  const z=2.51+.209*v
  b.tube([.946*t,.71,z],[1.224*t,.71,z],.135,iron,0,12)
  b.tube([1.224*t,.71,z],[1.305*t,.71,z],.127,alloy,S.chrome,12)
  b.tube([1.305*t,.71,z],[1.324*t,.71,z],.086,v>0?amber:0x2678a3,S.paint,12)
  for(let j=0;j<4;j++){
   const a=j*pi*.5
   b.box(t*1.291,.71+.115*cos(a),z+.115*sin(a),.074,.034,.049,ivory,S.chrome)
  }
 }
 for(const z of [-1.933,.623,2.549,4.408])b.box(1.326*t,1.237,z,.045,.052,.152,amber,S.lamp)
 if(t<0){
  for(const z of [3.91,4.376]){
   b.tube([1.367*t,1.26,z],[1.367*t,2.819,z],.031,alloy,S.chrome)
   b.tube([1.367*t,2.819,z],[1.18*t,2.879,z],.032,alloy,S.chrome)
   b.tube([1.18*t,2.879,z],[1.18*t,2.49,z],.031,alloy,S.chrome)
  }
  for(let j=0;j<5;j++)b.box(1.371*t,1.358+j*.296,4.143,.073,.043,.46,alloy,S.chrome)
 }
}

export function swiftShell(b:Batch,g:Batch,id:Batch,s:Livery,finish:number){
 const r=swiftPaint[finish]||swiftPaint[0]
 cabin(b,g,id,s,r);tailboard(b,id,s,r)
 b.box(0,.856,.315,1.486,.859,8.873,iron)
 b.box(0,1.592,1.229,1.791,1.539,6.932,r,S.paint)
 for(const t of [-1,1]){
  b.box(.422*t,.492,.338,.164,.353,9.04,carbon)
  b.box(.938*t,2.487,1.371,.492,.123,6.901,iron,S.chrome)
  for(let j=0;j<7;j++)b.box(.967*t,2.548,1.298+j*.039,.427,.047,.023,ivory,S.chrome)
  wells(b,t);lockers(b,id,s,r,t)
  b.cyl(.926*t,2.715,-2.113,.037,.524,alloy,S.chrome)
  b.cyl(.926*t,2.91,-2.113,.095,.159,amber,S.lamp)
  b.tube([.614*t,2.293,-1.747],[.804*t,3.039,-1.747],.061,iron)
  b.box(.814*t,3.034,-1.745,.123,.432,.129,iron)
  for(const z of [-1.805,-.083,1.096,3.99])b.cyl(.991*t,2.673,z,.023,.293,alloy,S.chrome)
  b.tube([t*.991,2.813,-1.807],[t*.991,2.813,3.99],.028,alloy,S.chrome)
 }
 b.box(0,2.44,1.058,1.633,.257,6.677,iron)
 for(const z of axleZ)b.tube([-1,tyre,z],[1,tyre,z],.109,carbon,0,10)
 for(const z of footZ)b.box(0,.802,z,2.297,.521,.421,r,S.paint)
 b.cyl(0,2.574,swivel,.872,.316,r,S.paint,24)
 b.cyl(0,2.733,swivel,.859,.138,carbon,0,28)
 b.cyl(0,2.833,swivel,.847,.117,alloy,S.chrome,28)
 b.box(0,3.019,-1.749,1.641,.128,.223,carbon)
 // Line reel secured along the passenger side top walk.
 for(const x of [-1.101,-.843])b.tube([x,2.794,-.89],[x+.029,2.794,-.89],.247,crimson,S.paint,19)
 for(let j=0;j<5;j++)b.tube([-1.075+j*.048,2.794,-.89],[-1.033+j*.048,2.794,-.89],.207,0xe38333,S.rubber,16)
}


export function swiftWheel(b:Batch){
 // Build the right wheel. The scene mirrors it about local X on the left.
 const tube=(a:number,d:number,r:number,r2:number,c:number,s=0,n=24,cap=false)=>
  b.tube([a,0,0],[d,0,0],r,c,s,n,r2,cap)
 tube(-.191,-.146,.501,tyre,carbon,S.rubber,24,true)
 tube(-.146,.136,tyre,tyre,0x202329,S.rubber)
 tube(.136,.195,tyre,.475,carbon,S.rubber)
 tube(.195,.201,.475,.45,0x353637,S.rubber)
 tube(.201,.201,.45,.402,0x292b31,S.rubber)
 tube(.201,.178,.402,.366,carbon,S.rubber)
 tube(.178,.206,.366,.353,alloy,S.chrome)
 tube(.206,.206,.353,.324,ivory,S.chrome)
 tube(.206,.156,.324,.243,iron,S.chrome)
 tube(.156,.156,.244,.065,0xc7d2cb,S.chrome)
 tube(.147,.213,.152,.136,carbon,S.chrome)
 tube(.213,.238,.136,.11,crimson,S.paint,16,true)
 tube(.237,.248,.085,.08,alloy,S.chrome,14,true)
 for(let j=0;j<10;j++){
  const a=TAU*j/10,v=cos(a),w=sin(a)
  b.tube([.173,.283*v,.283*w],[.186,.283*v,.283*w],.039,lip,0,8)
  b.tube([.148,.185*v,.185*w],[.199,.185*v,.185*w],.022,iron,S.chrome,6)
 }
 for(let j=0;j<22;j++){
  const a=TAU*j/22
  b.beam([-.147,tyre*cos(a),tyre*sin(a)],[.146,tyre*cos(a+.065),tyre*sin(a+.065)],.034,carbon,S.rubber,.013)
  b.beam([.202,.435*cos(a),.435*sin(a)],[.202,.435*cos(a+.027),.435*sin(a+.027)],.011,0x565556,S.rubber,.018)
 }
}

export function cabInterior(b:Batch,labels:Batch,s:Livery){
 const x=driverX
 b.box(0,1.763,-4.594,2.23,.273,.438,carbon,S.rubber)
 b.box(0,1.886,-4.61,2.251,.061,.422,0x2a3b45)
 b.box(0,1.837,-4.392,2.234,.025,.035,alloy,S.chrome)
 b.box(.66,1.862,-4.376,.812,.242,.216,lip,S.rubber)
 b.box(.646,1.892,-4.349,.688,.188,.184,carbon)
 b.box(.662,2.027,-4.369,.729,.025,.163,iron)
 for(const j of [-1,1])b.box(.658+j*.336,1.901,-4.259,.031,.209,.056,carbon)
 b.box(.66,1.911,-4.248,.691,.221,.044,lip)
 b.box(.021,1.945,-4.298,.483,.297,.114,lip,S.paint,-.136)
 b.box(.016,1.943,-4.237,.448,.277,.018,0x1e3239,S.paint,-.136)
 b.box(.018,1.784,-4.149,.467,.123,.167,iron)
 for(let j=0;j<7;j++){
  b.box(-.169+.063*j,1.826,-4.115,.049,.037,.051,j===4?amber:j===3?crimson:carbon,S.paint)
  b.box(-.169+.063*j,1.838,-4.097,.037,.02,.047,j===2?0x62fff8:j===4?amber:ivory,S.lamp)
 }
 // Handset and coiled cable.
 b.box(-.392,1.921,-4.351,.127,.267,.139,carbon,S.rubber)
 for(let j=0;j<5;j++)b.box(-.391,1.937+j*.018,-4.276,.088,.006,.02,0x536375)
 for(let j=0;j<16;j++){
  const l=j/16,m=(j+1)/16
  const coil=(u:number):V=>[-.38+.133*u+.012*cos(u*50),1.861-.21*sin(u*pi),-4.254+.031*sin(u*36)]
  b.tube(coil(l),coil(m),.008,lip,0,5,.008,false)
 }
 labels.panel(-.746,1.846,-4.346,.342,.064,pi,white,0,s.fleet)
 for(const t of [-1,1]){
  for(let j=0;j<7;j++)b.box(1.027*t,1.914,-4.389+j*.019,.169,.023,.012,lip)
  const sx=t*x
  b.box(sx,1.562,-3.334,.667,.277,.718,iron,S.cloth)
  b.box(sx,1.843,-3.022,.641,.93,.208,0x172335,S.cloth)
  b.box(sx,2.259,-3.046,.434,.329,.247,carbon,S.rubber)
  b.box(sx,2.336,-3.046,.443,.064,.251,0x3b4e57)
  b.box(sx,2.608,-4.537,.684,.037,.065,carbon)
  b.box(1.115*t,2.011,-3.43,.136,.038,.441,iron)
 }
 b.box(.126,2.521,-4.435,.431,.11,.083,carbon)
 b.box(.126,2.524,-4.384,.398,.087,.022,alloy,S.chrome)
 b.tube([x,1.677,-4.301],[x,1.718,-3.983],.061,carbon,0,10)
}
export const helmPoint:V=[driverX,1.717,-3.998]
export function helm(b:Batch){
 b.ring([0,0,0],.223,.035,lip,S.rubber,28,true)
 b.tube([0,0,-.039],[0,0,.03],.083,carbon,S.paint,12)
 for(const a of [.1,pi-.1,pi*1.5])b.beam([0,0,0],[.216*cos(a),.216*sin(a),0],.042,iron,S.chrome,.033)
 b.box(0,0,.039,.17,.12,.043,lip,S.rubber)
 b.box(0,0,.062,.063,.019,.009,crimson,S.paint)
 b.box(0,.222,.007,.046,.036,.034,band,S.paint)
}

export function officer(b:Batch){
 const face=0xb87d5c,x=driverX,cloth=0x182a36
 b.oval(x,1.921,-3.469,.234,.336,.162,cloth,S.cloth)
 b.cyl(x,2.137,-3.509,.072,.17,face,S.skin)
 b.oval(x,2.252,-3.538,.113,.147,.111,face,S.skin,11,7)
 b.oval(x,2.291,-3.497,.117,.129,.113,lip)
 b.oval(x,2.356,-3.543,.152,.112,.173,0xffbd29,S.paint,11,6)
 b.oval(x,2.334,-3.564,.171,.019,.218,amber,S.paint)
 b.box(x,2.39,-3.691,.102,.061,.039,ivory,S.paint)
 for(const t of [-1,1]){
  b.oval(x+.045*t,2.255,-3.642,.013,.01,.006,lip,0,5,3)
  b.oval(x+.113*t,2.234,-3.529,.027,.033,.021,face,S.skin,5,3)
  b.beam([x+.102*t,2.326,-3.591],[x+.061*t,2.129,-3.576],.016,carbon)
  const joint:V=[x+.237*t,1.882,-3.728],hand:V=[x+.192*t,1.764,-4.018]
  b.tube([x+.171*t,2.066,-3.487],joint,.082,cloth,S.cloth,9,.073)
  b.oval(...joint,.08,.077,.079,cloth,S.cloth,7,4)
  b.tube(joint,hand,.071,cloth,S.cloth,9,.05)
  b.tube([x+.21*t,1.802,-3.902],[x+.204*t,1.788,-3.946],.066,hivis,S.cloth,8)
  b.oval(...hand,.053,.053,.067,carbon,S.rubber,7,4)
 }
 b.beam([.811,2.117,-3.612],[.491,1.79,-3.632],.053,carbon,S.cloth)
}

export function strobe(b:Batch,light:boolean){
 for(const t of [-1,1]){
  const c=light?t>0?0x226fff:0xff2312:lip,s=light?t>0?S.blue:S.red:S.paint
  const extra=light?.012:0
  b.box(.716*t,2.985,-4.378,.521+extra,.121+extra,.206+extra,c,s)
  b.box(.919*t,.301,-4.873,.183+extra,.051+extra,.114+extra,c,s)
  b.box(.89*t,2.449,4.84,.426+extra,.122+extra,.181+extra,c,s)
  b.box(.831*t,1.104,4.976,.067+extra,.112+extra,.08+extra,c,s)
  for(const z of [-2.669,.587,4.009])b.box(1.272*t,2.423,z,.113+extra,.069+extra,.31+extra,c,s)
 }
}
