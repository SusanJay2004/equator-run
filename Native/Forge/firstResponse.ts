import './paper'
import {Batch,type V} from '../../src/geometry'
import {F} from '../../src/sg/fabric'
import {Prop} from '../Sim/setPieces'
import {inlay} from './woodtype'
import {writeProp} from './kitWriter'

const white=0xf4f5ed,iron=0x202931,silver=0xa5b1b8,blue=0x145875,deep=0x123655,
 orange=0xf05124,lime=0xdaf247,black=0x11181d
const sides=[-1,1]

function wallet(){
 const b=new Batch()
 b.box(0,0,0,.215,.037,.146,0x58291b,F.dark)
 b.box(0,.014,0,.209,.02,.142,0x92512c,F.wood)
 for(let i=0;i<4;i++){
  b.place(i*.011,.025+i*.003,-.039,.18-i*.161,()=>{
   b.box(0,0,0,.179,.004,.086,0xb9cfb4,F.dark)
   b.box(0,.0022,0,.165,.001,.069,0x669478,F.dark)
   b.cyl(.029,.003,0,.025,.001,0xdfe8bb,F.dark,14)
   b.box(-.051,.003,0,.009,.002,.069,0xf2cf64,F.brass)
  })
 }
 b.box(-.083,.036,.014,.052,.024,.042,0xdfab54,F.brass)
 for(let i=0;i<3;i++)b.cyl(.08+.045*i,-.0125+i*.004,.109-.031*i,.028,.01,0xffc973,F.brass,22)
 writeProp(Prop.wallet,[b])
}

// Compact high-roof unit. Coordinates are in metres about the axle line.
// The rear passage, handrail and folded seat leave room for a 620 mm trolley.
function ambulance(){
 const b=new Batch(),g=new Batch(),door=new Batch()
 b.box(0,.41,0,1.72,.28,5.26,iron,F.rubber)
 b.box(0,.549,.54,1.924,.111,4.27,0x858e94,F.steel)
 b.box(0,1.38,-.736,1.954,1.68,.128,white,F.paint)
 b.box(0,1.516,-.665,1.014,.516,.015,0x486474,F.window)
 b.box(0,.398,2.697,1.92,.153,.265,iron,F.rubber)
 b.box(0,.485,2.766,1.46,.033,.172,silver,F.steel)
 b.box(0,2.233,.577,1.824,.109,4.21,white,F.paint)
 b.box(0,2.131,.788,.438,.043,2.306,0xfff6e5,F.bulb)
 for(const s of sides){
  b.tube([s*.899,2.164,-1.476],[s*.899,2.164,2.672],.112,white,F.paint,12)
  b.box(s*.921,1.36,.982,.154,1.629,3.398,white,F.paint)
  b.box(s*.856,1.483,2.62,.17,1.468,.104,iron,F.rubber)
  for(let j=0;j<5;j++){
   b.box(s*.77,.675+j*.269,.725,.163,.256,2.59,0xd5dedd,F.paint)
   b.box(s*.682,.728+j*.269,1.41,.024,.045,.28,blue,F.paint)
  }
  b.tube([s*.568,2.06,-.546],[s*.568,2.06,2.361],.021,orange,F.paint)
  for(const z of [-1.694,1.73]){
   const ax=(x:number,y=.371):V=>[s*x,y,z]
   b.tube(ax(.718),ax(.983),.369,black,F.rubber,32)
   b.tube(ax(.981),ax(1.002),.336,0x1e2329,F.rubber,32)
   b.tube(ax(1.002),ax(1.016),.229,0x9fadba,F.steel,24)
   b.tube(ax(1.016),ax(1.022),.191,0x435363,F.steel,24)
   b.tube(ax(1.022),ax(1.041),.094,silver,F.steel,18)
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,u=Math.sin(a),v=Math.cos(a)
    b.beam([s*1.024,.371+.081*u,z+.081*v],[s*1.024,.371+.208*u,z+.208*v],.041,silver,F.steel,.022)
   }
   for(let j=0;j<14;j++){
    const point=(i:number):V=>[s*.985,.371+.424*Math.sin(i*Math.PI/14),z+.424*Math.cos(i*Math.PI/14)]
    b.beam(point(j),point(j+1),.053,iron,F.rubber)
   }
  }
  b.box(s*.908,.551,.018,.169,.481,2.467,white,F.paint)
  b.box(s*.926,.367,.013,.145,.169,2.439,iron,F.rubber)
  b.box(s*.917,.59,2.392,.146,.397,.431,white,F.paint)
  // Two-colour belt, retroreflective panels and a six-spoke life mark.
  b.box(s*.97,.96,.083,.065,.285,5.103,orange,F.paint)
  b.box(s*.97,1.137,.092,.071,.049,5.085,lime,F.paint)
  for(let j=0;j<10;j++)b.box(s*1.007,.889,-2.24+j*.49,.012,.095,.316,white,F.paint)
  b.box(s*.999,1.732,.989,.015,.751,3.301,0xf9faf5,F.paint)
  b.box(s*1.016,1.679,-.041,.033,.722,1.027,iron,F.rubber)
  b.box(s*1.033,1.679,-.041,.01,.597,.939,0x264352,F.window)
  b.place(s*1.014,1.657,1.58,s*Math.PI/2,()=>{
   inlay(b,'MEDIC',0,.022,-.01,.417,deep,F.paint,true,38)
   inlay(b,'ISLAND  /  07',0,-.268,-.011,.122,blue,F.paint,true,126)
  })
  for(let j=0;j<3;j++){
   const u=.263*Math.cos(j*Math.PI/3),v=.263*Math.sin(j*Math.PI/3)
   b.beam([s*1.054,1.676-u,-.041-v],[s*1.054,1.676+u,-.041+v],.099,white,F.paint,.017)
  }
  for(const z of [-.823,.653,2.298])b.box(s*1.01,.573,z,.018,.068,.132,0xffab42,F.led)
  b.box(s*.933,1.036,2.686,.12,.682,.071,iron,F.rubber)
  for(let j=0;j<3;j++)b.box(s*.932,.84+j*.195,2.726,.103,.181,.035,[0xff3631,0xff9c39,0xf02d28][j],j===2?F.rear:F.paint)
  b.box(s*.837,2.228,2.678,.314,.094,.07,s===1?0x358aff:0xea4a2a,s===1?F.blue:F.red)
  // Cab pillars, mirror arms, front lamp recess and running lamp.
  b.box(s*.936,.961,-1.606,.099,.504,1.701,white,F.paint)
  b.box(s*.949,1.673,-.884,.084,.939,.18,iron,F.rubber)
  b.beam([s*.928,1.172,-2.239],[s*.891,2.17,-1.458],.1,white,F.paint)
  b.quad([s*.931,1.201,-2.19],[s*.931,1.201,-.923],[s*.897,2.098,-.923],[s*.897,2.098,-1.481],0x243745,F.window,undefined,[s,0,0])
  b.tube([s*.934,1.237,-2.005],[s*1.179,1.459,-2.076],.031,iron,F.rubber)
  b.oval(s*1.166,1.539,-2.079,.114,.177,.081,iron,F.rubber)
  b.box(s*1.162,1.547,-2.018,.15,.23,.024,0x90a2af,F.steel)
  b.box(s*.724,.842,-2.647,.428,.311,.088,iron,F.rubber)
  b.box(s*.721,.855,-2.699,.36,.191,.025,0xc5d4d7,F.steel)
  b.box(s*.716,.933,-2.717,.361,.033,.017,0xf0feff,F.front)
  b.box(s*.694,.438,-2.754,.203,.068,.022,0xffebce,F.front)
  b.box(s*.542,2.365,-1.265,.527,.121,.223,s===1?0x3a81e5:0xe62f25,s===1?F.blue:F.red)
 }
 b.box(0,2.303,-1.258,1.73,.051,.267,iron,F.rubber)
 b.box(0,2.357,-1.258,.524,.098,.219,white,F.paint)
 b.box(0,2.337,.35,1.017,.131,1.124,white,F.paint)
 for(let j=0;j<8;j++)b.box(0,2.409,-.058+j*.109,.848,.021,.05,iron,F.rubber)
 b.box(0,.707,-1.623,1.774,.976,2.037,white,F.paint)
 b.box(0,.409,-2.489,1.948,.297,.511,iron,F.rubber)
 b.box(0,.716,-2.652,.948,.474,.093,iron,F.rubber)
 for(let j=0;j<6;j++)b.box(0,.562+j*.063,-2.712,.892,.017,.024,silver,F.steel)
 b.box(0,.449,-2.751,.443,.113,.027,0xf8c149,F.paint)
 inlay(b,'EQ 712',0,.45,-2.766,.093,iron,F.dark,true)
 b.quad([.968,1.159,-2.624],[-.968,1.159,-2.624],[-.93,1.26,-2.192],[.93,1.26,-2.192],white,F.paint)
 b.quad([.931,1.197,-2.249],[-.931,1.197,-2.249],[-.897,2.19,-1.489],[.897,2.19,-1.489],0x1e3745,F.window)
 for(const x of [-.47,.38])b.beam([x-.34,1.243,-2.24],[x+.319,1.344,-2.164],.029,iron,F.rubber)
 inlay(b,'AMBULANCE',0,1.08,-2.66,.192,orange,F.paint,true)
 // Centre-split rear doors open on separate hinges.
 door.box(0,1.349,0,.844,1.609,.092,white,F.paint)
 door.box(0,1.674,.052,.707,.646,.02,iron,F.rubber)
 door.box(0,1.674,.066,.662,.591,.018,0x214358,F.window)
 for(let j=0;j<5;j++)door.box(0,.671+j*.138,.059,.825,.136,.019,j%2?lime:orange,F.paint)
 door.box(0,1.269,.091,.244,.065,.067,iron,F.rubber)
 writeProp(Prop.ambulance,[b],g.count?[g]:[])
 writeProp(Prop.vanDoor,[door])
}

function cot(){
 const b=new Batch(),posts=new Batch(),grips=new Batch()
 b.box(0,.593,0,.651,.077,2.04,iron,F.rubber)
 b.box(0,.663,0,.621,.083,1.99,0x218e99,F.cloth)
 for(const s of sides){
  b.tube([s*.316,.608,-1.109],[s*.316,.608,1.109],.023,silver,F.steel)
  // Left and right grips sit above the foot of the mattress. The
  // paramedic keeps both wrists level while backing towards the van.
  posts.tube([s*.316,0,-1.091],[s*.292,.261,-1.067],.019,silver,F.steel,12)
  posts.tube([s*.316,0,-1.091],[s*.306,.112,-1.081],.024,iron,F.rubber,12)
  grips.tube([s*.292,0,-1.067],[s*.292,0,-1.229],.023,iron,F.rubber,12)
  grips.tube([s*.292,0,-1.222],[s*.292,0,-1.237],.024,orange,F.paint,12)
  b.tube([s*.316,.79,-.518],[s*.316,.79,.518],.022,orange,F.paint)
  b.beam([s*.19,.181,-.727],[s*.19,.181,.727],.039,silver,F.steel)
  for(const r of sides){
   b.beam([s*.316,.607,r*.514],[s*.316,.79,r*.514],.027,silver,F.steel)
   b.beam([s*.19,.18,r*.708],[s*.19,.593,-r*.678],.038,0xfabc39,F.paint)
   b.tube([s*.16,.094,r*.712],[s*.237,.094,r*.712],.091,black,F.rubber,14)
   b.tube([s*.157,.094,r*.712],[s*.239,.094,r*.712],.053,silver,F.steel,12)
  }
 }
 writeProp(Prop.gurney,[b])
 writeProp(Prop.cotPosts,[posts])
 writeProp(Prop.cotGrips,[grips])
}

// Fixed camera looks across a small interview bay into a ventilated corridor.
// Space between two door jambs leaves the protagonist's face unobstructed.
function cell(){
 const b=new Batch(),enamel=0x3c726f,plaster=0xddd9c8
 b.box(0,-.079,0,7.33,.15,8.66,0x929a98,F.stone)
 for(let k=-8;k<=8;k++)b.box(0,-.002,.5*k,7.36,.005,.006,0x64706e,F.dark)
 for(let k=-7;k<=7;k++)b.box(.5*k,-.002,0,.006,.005,8.63,0x64706e,F.dark)
 b.box(0,3.276,0,7.34,.192,8.69,plaster,F.stone)
 for(let k=0;k<4;k++){
  const d=k%2===0?3.97:3.426
  b.place(0,0,0,k*Math.PI*.5,()=>{
   b.box(0,1.556,d,8.37,3.35,.226,plaster,F.stone)
   b.box(0,.637,d-.125,8.37,1.254,.036,enamel,F.paint)
   b.box(0,.066,d-.141,8.37,.135,.051,0x323938,F.rubber)
   b.box(0,1.275,d-.128,8.37,.034,.046,0xd3974a,F.paint)
   b.box(0,3.067,d-.131,8.37,.217,.163,0x99a5a6,F.paint)
  })
 }
 // Back wall uses an illuminated clerestory, mesh guard and a channel sill.
 for(const x of [-2.11,.37,2.214]){
  b.box(x,2.377,3.82,1.637,.848,.075,iron,F.steel)
  b.box(x,2.377,3.767,1.552,.76,.043,0xafdbf7,F.bulb)
  for(let k=-5;k<=5;k++)b.cyl(x+k*.137,2.38,3.707,.013,.812,0x697579,F.steel)
  for(const s of sides)b.box(x,2.394+s*.156,3.72,1.599,.021,.041,0x5d6667,F.steel)
  b.box(x,1.941,3.734,1.798,.062,.253,plaster,F.stone)
 }
 for(let k=0;k<3;k++){
  const z=-2.09+k*2.27
  b.box(-.206,3.098,z,2.021,.158,.481,iron,F.steel)
  b.box(-.206,3.013,z,1.865,.025,.361,0xfff3dc,F.bulb)
  for(const s of sides)b.tube([s*1.331,3.09,z],[s*1.331,3.09,z+2.277],.025,silver,F.steel)
 }
 for(let j=-17;j<=17;j++){
  if(j>-8&&j<5)continue
  const x=j*.193
  b.cyl(x,1.518,1.517,.023,3.053,0x39494d,F.steel)
 }
 for(const side of sides){
  const x=side>0?.965:-1.544
  b.box(x,1.531,1.527,.123,3.122,.12,0x465558,F.steel)
  for(const y of [.057,.899,2.794])b.box(x+1.187*side,y,1.532,2.409,.069,.082,0x526464,F.steel)
 }
 // Two sliding leaves run on the corridor side of the fixed grille.
 const door=new Batch()
 for(let j=-3;j<=3;j++)door.cyl(.16*j,1.314,0,.0175,2.51,0x486264,F.steel,10)
 for(const x of [-.566,.566])door.box(x,1.32,0,.057,2.566,.068,0x334e4f,F.steel)
 for(const y of [.062,.902,2.154,2.559])door.box(0,y,0,1.184,.071,.062,0x3a585d,F.steel)
 for(const x of [-.46,.46]){
  door.box(x,2.62,0,.104,.151,.086,iron,F.steel)
  door.box(x,.909,-.044,.065,.044,.027,silver,F.steel)
 }
 door.box(0,.411,0,1.092,.519,.031,0x457170,F.paint)
 for(const y of [.213,.256,.299])door.box(0,y,-.02,.956,.011,.009,0x234244,F.dark)
 writeProp(Prop.cellDoor,[door])
 b.box(-.286,2.692,1.663,6.662,.167,.153,0x324647,F.steel)
 b.box(-.286,.004,1.663,6.577,.012,.134,0x576363,F.steel)
 b.box(-.286,2.854,1.525,2.495,.529,.122,0x234156,F.paint)
 inlay(b,'HILL  ST   /   02',-.286,2.744,1.457,.204,white,F.paint,true)
 b.box(-1.589,1.242,1.48,.307,.457,.182,silver,F.steel)
 b.box(-1.589,1.242,1.381,.211,.281,.043,black,F.window)
 b.box(-1.591,1.296,1.351,.142,.021,.011,0xf37d42,F.led)
 b.box(1.18,1.962,1.421,.76,.777,.045,deep,F.paint)
 inlay(b,'02',1.18,1.961,1.39,.522,0xc4d5ce,F.paint,true)
 b.box(-.366,.451,3.432,4.873,.121,.632,0x5e6564,F.steel)
 for(let j=0;j<6;j++)b.box(-.366,.526,3.167+j*.106,4.857,.061,.087,0xab764a,F.wood)
 for(const x of [-2.404,-.37,1.72])b.box(x,.208,3.448,.213,.429,.538,0x646f6c,F.steel)
 // Folded steel backrest and edge battens behind the bench.
 b.box(-2.053,.809,-.017,.041,.546,2.401,0x394c50,F.steel)
 for(let k=0;k<4;k++)b.box(-2.019,.643+.123*k,-.017,.069,.107,2.411,0x966343,F.wood)
 for(const z of [-1.09,.01,1.09])b.box(-2.082,.641,z,.047,.882,.073,0x455558,F.steel)
 b.box(-1.718,.414,-.017,.659,.081,2.411,silver,F.steel)
 for(let j=0;j<5;j++)b.box(-1.981+j*.131,.482,-.017,.112,.059,2.397,0x966343,F.wood)
 for(const z of [-.849,.849])b.box(-1.716,.191,z,.592,.386,.174,0x778281,F.steel)
 writeProp(Prop.cell,[b])
}

function station(){
 const b=new Batch(),g=new Batch(),chalk=0xefede4,stone=0xaea896
 const spectrum=[0x704790,0x535b9e,0x0477b5,0x008ca7,0x009788,0x479d61,0x95ad36,
  0xe8b718,0xe88023,0xd14c24,0xb92d34,0xad3858,0x994680,0x795493]
 b.box(0,14.676,-.086,68.593,29.37,.355,0xdddacc,F.stone)
 const course=(y:number,t:number,d:number,ink=chalk)=>b.box(0,y,-d*.5-.26,68.778,t,d,ink,F.stone)
 course(.32,.643,.138,stone)
 for(let h=0;h<=6;h++){
  const y=4.83*h
  course(y+.116,.202,.394)
  course(y+.247,.067,.289,stone)
  if(h===2||h===5||h===6){
   course(y-.368,.079,.56)
   for(let n=-59;n<=59;n++)
    b.box(n*.575,y-.483,-.49,.158,.18,.422,0xd4d0bf,F.stone)
  }
  if(h===0||h===2||h===5||h===6){
   course(y-.119,.22,.64)
   course(y-.284,.103,.427,stone)
  }
 }
 // Recessed transoms and hinged shutters in paired bays. Vary the angle
 // slightly along the colonnade so the street catches a rhythm of shadows.
 for(let n=0;n<13;n++){
  const x=(n-6)*5.18
  for(const s of sides){
   const u=x+s*2.513
   b.box(u,11.944,-.332,.216,23.91,.297,chalk,F.stone)
   for(const y of [.535,4.492,9.303,23.807]){
    b.box(u,y,-.473,.387,.263,.218,stone,F.stone)
    b.box(u,y+.122,-.536,.472,.089,.269,chalk,F.stone)
   }
  }
  for(let l=0;l<6;l++){
   const y=2.554+l*4.83
   if(!l&&n===6)continue
   const paint=spectrum[n+(l===5?1:0)]
   const frameTint=(3*n+5*l)%11===3?0x634936:0xffcc83
   for(const side of sides){
    const u=x+1.101*side
    b.box(u,y,-.302,1.898,3.167,.141,stone,F.stone)
    b.box(u,y,-.398,1.717,2.995,.068,0x273744,F.window)
    b.panel(u,y,-.433,1.68,2.973,0,frameTint,F.shutterPane)
    b.box(u,y+1.59,-.5,2.064,.136,.522,chalk,F.stone)
    b.box(u,y+1.49,-.652,1.821,.087,.082,0x71624c,F.brass)
    b.box(u,y+1.439,-.633,1.717,.031,.054,0xe0a357,F.strip)
    for(const w of sides){
     b.box(u+w*.705,y+1.482,-.549,.112,.207,.258,chalk,F.stone)
     if(l===0)for(const h of [-1.097,.494])
      b.box(u+w*.793,y+h,-.602,.081,.227,.041,0x52452c,F.brass)
    }
    b.box(u,y,-.445,.077,3.02,.074,paint,F.paint)
    b.box(u,y+.897,-.457,1.763,.091,.096,paint,F.paint)
    b.box(u,y+.863,-.502,1.629,.026,.029,0xffce83,F.strip)
    b.box(u,y-1.591,-.457,2.061,.123,.409,chalk,F.stone)
    for(const s of sides){
     b.box(u+s*.413,y+1.211,-.447,.041,.563,.052,paint,F.paint)
     b.box(u+s*.844,y,-.45,.092,3.078,.071,paint,F.paint)
     const angle=s*(l===0?.058:1.028+.458*Math.sin(l*4.22+n*13+side*.418))
     b.place(u+s*.844,y-.305,-.502,angle,()=>{
      const px=-.402*s
      b.box(px,0,0,.791,2.298,.056,paint,F.paint)
      for(const r of sides){
       b.box(px+r*.358,0,-.004,.078,2.334,.095,paint,F.paint)
       b.box(px,r*1.106,0,.802,.106,.099,paint,F.paint)
      }
      for(let j=0;j<13;j++)b.box(px,j*.151-.92,0,.655,.056,.089,paint,F.paint)
     })
    }
   }
  }
 }
 // Shallow horizontal rustication between the coloured bays. Gutters
 // return inside the pilasters above the pedestrian shade.
 for(let i=-3;i<=3;i++){
  const u=i*10.36
  if(!i)continue
  b.tube([u,.34,-.476],[u,24.324,-.476],.075,stone,F.steel,9)
  for(let h=0;h<10;h++)b.box(u,.678+h*2.39,-.527,.207,.064,.138,0xe5e0cc,F.steel)
 }
 for(let i=0;i<13;i++){
  if(i===6)continue
  for(const k of [-1,1])for(let j=0;j<7;j++)
   b.box((i-6)*5.18+k*2.282,.857+j*.497,-.273,.333,.024,.039,stone,F.stone)
 }
 b.box(0,1.986,-.386,4.193,3.967,.281,deep,F.paint)
 b.box(0,.102,-.719,4.567,.19,.907,0xabaea8,F.stone)
 b.box(0,.204,-.806,3.792,.022,.67,0x493e37,F.dark)
 for(const s of sides){
  b.box(s*.933,1.74,-.554,1.789,3.446,.078,0x243d48,F.window)
  b.box(s*.934,.496,-.625,1.708,.827,.09,0x714835,F.wood)
  for(const x of [.081,.946,1.798])b.box(s*x,1.874,-.637,.071,3.333,.093,0x55372c,F.wood)
  for(const y of [.904,1.923,2.864,3.419])b.box(s*.937,y,-.634,1.793,.075,.115,0x58382c,F.wood)
  for(const x of [.517,1.374]){
   b.box(s*x,.586,-.684,.711,.493,.047,0x50392f,F.wood)
   b.box(s*x,.586,-.711,.642,.423,.036,0x7c5436,F.wood)
   b.panel(s*x,3.143,-.598,.753,.466,0,0xe5a965,F.shutterPane)
  }
  b.box(s*.929,1.494,-.642,1.682,.126,.033,0xacbebc,F.steel)
  b.tube([s*.204,.985,-.774],[s*.204,1.79,-.774],.031,0xcea46e,F.brass)
  for(const y of [1.062,1.706]){
   b.tube([s*.204,y,-.782],[s*.204,y,-.604],.026,0xcea46e,F.brass)
   b.box(s*.204,y,-.61,.11,.117,.023,0xe0b778,F.brass)
  }
  // Distinct address plaque and call panel on opposite jambs.
  const u=s*2.438
  b.box(u,1.616,-.614,.419,.56,.492,0x776e5d,F.stone)
  b.box(u,1.617,-.903,.421,.562,.112,deep,F.steel)
  if(s>0){
   inlay(b,'140',u,1.674,-.964,.171,0xffd78f,F.bulb,true,39)
   b.box(u,1.547,-.964,.291,.017,.013,0xc99550,F.brass)
   inlay(b,'HILL ST',u,1.47,-.964,.079,0xfbf1d6,F.bulb,true,59)
  }else{
   for(let j=0;j<7;j++)b.box(u,1.695+j*.021,-.97,.276,.009,.012,iron,F.dark)
   b.tube([u,1.499,-.986],[u,1.499,-.96],.062,0x8de2e5,F.led,16)
  }
  b.box(s*2.019,1.816,-.68,.287,3.64,.612,chalk,F.stone)
  b.box(s*2.019,3.516,-.69,.394,.173,.711,chalk,F.stone)
  b.box(s*2.019,.532,-.692,.356,.806,.717,stone,F.stone)
  b.box(s*2.015,2.139,-1.014,.174,.578,.149,0xffe2b5,F.bulb)
 }
 b.box(0,3.918,-.857,5.482,.79,.448,deep,F.paint)
 for(const y of [3.593,4.249])b.box(0,y,-1.094,5.38,.026,.037,0xc79e5d,F.brass)
 inlay(b,'HILL STREET   POLICE',-.291,3.932,-1.09,.319,0xffecc4,F.bulb,true,98)
 for(const s of sides){
  for(let i=0;i<2;i++)b.beam([2.116+s*.223,4.086-.131*i,-1.104],[2.116,3.958-.131*i,-1.104],.047,0xe4b56c,F.brass,.042)
 }
 b.box(2.116,4.089,-1.11,.067,.066,.032,0xf1c668,F.bulb)
 for(const s of sides){
  b.box(20.84*s,4.813,-1.021,27.124,.097,1.607,0xc8c5b3,F.stone)
  b.box(20.84*s,4.704,-1.68,27.117,.059,.184,0x736e61,F.steel)
  for(let j=0;j<12;j++)
   b.box((8.449+2.247*j)*s,4.667,-1.673,2.135,.026,.104,0xffd393,F.strip)
 }
 for(const s of sides){
  b.tube([s*5.788,5.844,-.41],[s*5.788,4.331,-2.792],.057,silver,F.steel)
  b.box(s*5.793,4.33,-1.637,.092,.108,2.864,iron,F.steel)
  b.box(s*1.846,4.256,-1.962,3.351,.056,.068,0xffe7be,F.bulb)
 }
 g.box(0,4.417,-1.592,14.683,.082,2.737,0x596b72,F.window)
 b.box(0,4.374,-2.967,14.688,.129,.084,iron,F.steel)
 for(let n=-4;n<=4;n++)b.box(n*1.765,4.291,-1.583,.057,.071,2.76,iron,F.steel)
 writeProp(Prop.hillStation,[b],[g])
}

wallet()
ambulance()
cot()
cell()
station()
