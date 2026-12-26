import {Batch,V,add,between,unit} from '../geometry'
import {cos,sin,TAU} from '../math'
import {K} from './lacquer'
import {blade,brass,copper,curve,dark,graphite,light,loft,outline,paint,sides,silver,skin,slate,station,stripe,teal,titanium,tube} from './kiteForm'
import type {Lettering} from './wordmarks'

function crankcase(b:Batch){
 b.box(0,.523,-.047,.308,.342,.348,dark,K.liner)
 // Heat exchanger angled away from the rotating tyre.
 b.quad([-.211,.341,-.318],[.211,.341,-.318],[.207,.769,-.474],[-.207,.769,-.474],slate,K.mesh)
 for(let j=0;j<15;j++){
  const y=.36+j*.026,z=-.334-j*.0095
  b.beam([-.212,y,z],[.212,y,z],.0064,slate,K.alloy,.012)
 }
 for(const s of sides){
  const v=(x:number,y:number,z:number):V=>[s*x,y,z]
  // The two side covers use different castings.
  const h=s>0?.451:.476,z=s>0?.053:.084
  const r=s>0?.143:.121
  const pt=(x:number,a:number,d:number)=>v(x,h+r*d*cos(a),z+r*d*sin(a))
  b.tube(v(.129,h,z),v(.199,h,z),r*.991,graphite,K.alloy,36,r*1.079)
  for(const [x,size,c,k] of [[.205,1.054,0x706967,K.alloy],[.211,.984,0x393a3c,K.alloy],[.212,.916,graphite,K.black],
   [.215,.731,0x655f5d,K.alloy],[.216,.639,slate,K.alloy],[.218,.51,0x32302f,K.gloss],[.224,.19,graphite,K.black]]){
   station(b,v(x-.009,h,z),v(x,h,z),r*size,c,k,36)
  }
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   station(b,pt(.209,a,.949),pt(.216,a,.949),.006,silver,K.silver,6)
   if(j%2===0){
    b.beam(pt(.219,a,.194),pt(.213,a+.097,.711),.0054,slate,K.alloy,.013)
    station(b,pt(.215,a-.221,.567),pt(.223,a-.221,.567),.0048,titanium,K.silver,6)
   }
  }
  station(b,v(.218,h,z),v(.229,h,z),.017,titanium,K.alloy,8)
  station(b,v(.227,h,z),v(.231,h,z),.011,graphite,K.black,6)
  tube(b,[v(.132,.901,-.49),v(.169,.733,-.361),v(.167,.58,.121),v(.143,.479,.238)],.034,slate,K.alloy)
  tube(b,[v(.117,.826,-.449),v(.169,.588,-.208),v(.151,.424,.224)],.023,titanium,K.alloy)
  tube(b,[v(.16,.741,-.316),v(.163,.703,-.174),v(.166,.673,.132),v(.185,.52,.221)],.008,graphite,K.rubber)
  // Rearset with two bearing bosses and knurled foot peg.
  const plates=[v(.187,.395,.123),v(.193,.531,.25),v(.201,.382,.348),v(.205,.315,.269)]
  blade(b,plates,v(.027,0,0),slate,K.alloy)
  station(b,v(.193,.333,.25),v(.294,.333,.25),.014,titanium,K.alloy)
  for(let j=0;j<8;j++)station(b,v(.218+j*.008,.333,.25),v(.223+j*.008,.333,.25),.0155,graphite,K.black,10)
  for(const p of plates.slice(1)){
   station(b,p,add(p,v(.008,0,0)),.01,silver,K.silver,8)
  }
  b.beam(v(.208,.351,.26),v(.23,.306,.126),.018,titanium,K.alloy)
  station(b,v(.218,.306,.126),v(.256,.306,.126),.013,dark,K.rubber)
 }
}
function rear(b:Batch){
 for(const s of sides){
  const v=(x:number,y:number,z:number):V=>[s*x,y,z]
  const swing=[v(.149,.491,.189),v(.148,.48,.418),v(.139,.362,.739),v(.143,.308,.743),
   v(.154,.316,.544),v(.153,.347,.29)]
  blade(b,swing,v(.038,0,0),0x39404b,K.alloy,K.carbon,.103)
  outline(b,[swing[0],swing[1],swing[2]],titanium,K.silver,.004)
  station(b,v(.091,.338,.727),v(.153,.338,.727),.029,slate,K.alloy)
  station(b,v(.142,.338,.727),v(.159,.338,.727),.017,0xaa9f8a,K.silver,6)
  station(b,v(.148,.338,.727),v(.16,.338,.727),.009,graphite,K.black,16)
  tube(b,[v(.116,.426,.211),v(.148,.633,.294),v(.15,.774,.563),v(.081,.864,.741)],.021,graphite,K.alloy)
  tube(b,[v(.133,.592,.223),v(.149,.759,.356),v(.097,.834,.648)],.018,titanium,K.gloss)
  tube(b,[v(.139,.385,.255),v(.156,.49,.427),v(.149,.407,.647)],.005,dark,K.rubber)
 }
 for(const top of [true,false]){
  const p=(t:number):V=>[-.118,top?.47-.032*t:.342-.103*t,.179+t*.562]
  b.beam(p(0),p(1),.014,titanium,K.alloy,.012)
  for(let j=0;j<24;j++){
   const q=p(j/24)
   b.box(...q,.016,.012,.019,j%2?titanium:0x928557,K.alloy)
   station(b,add(q,[-.007,0,0]),add(q,[-.012,0,0]),.004,graphite,K.black,7)
  }
 }
 // Spring winds around an inclined rear damper.
 b.tube([0,.46,.374],[0,.766,.271],.027,slate,K.alloy,20)
 skin(b,8,110,(u,v)=>{
  const r=.046+.008*cos(u*TAU),a=v*TAU*6.66
  return [r*cos(a),.481+.243*v+.008*sin(u*TAU),.369-.089*v+r*sin(a)]
 },0xff3f12,K.gloss)
 skin(b,32,10,(u,v)=>{
  const a=.95+1.793*u,w=(v-.5)*2,r=.381-w*w*.046
  return [w*.112,.338+r*sin(a),.727+r*cos(a)]
 },graphite,K.carbon)
 // Twin nickel headers into a side-exit carbon silencer.
 for(let j=0;j<2;j++)tube(b,[[.051+j*.055,.531,-.304],[.045+j*.059,.301,-.271],[.044+j*.072,.191,-.097],
  [.132+j*.039,.178,.242],[.193,.244,.429]],.023,0x83766a,K.alloy,5,12)
 const at=(t:number):V=>[.173+.064*t,.214+.268*t,.321+.499*t]
 for(const [lo,hi,r,c,k,r2] of [[0,.32,.037,titanium,K.alloy,.061],[.27,.9,.088,graphite,K.carbon,.098],
  [.245,.316,.081,titanium,K.alloy,.093],[.346,.373,.09,slate,K.silver,.091],[.815,.853,.099,silver,K.alloy,.099],
  [.9,.95,.098,titanium,K.alloy,.081],[.95,1,.078,0x252f40,K.gloss,.067],[.99,1.01,.056,0x64626c,K.silver,.055],
  [1.01,1.013,.049,dark,K.liner,.049]]){
  b.tube(at(lo),at(hi),r,c,k,24,r2)
 }
 station(b,[.228,.332,.493],[.159,.637,.396],.011,slate,K.alloy,10)
 b.beam([.306,.424,.676],[.29,.347,.548],.026,0x737a86,K.alloy,.006)
 b.beam([.311,.423,.673],[.298,.37,.58],.011,graphite,K.carbon)
}

function seat(b:Batch,w:Lettering){
 // The saddle has a dipped rider section, a stitched piping and a hump
 // over a separate, dark undertray.
 loft(b,[[.061,.799,.006,.006,.005],[.137,.785,.132,.031,.069],[.312,.792,.171,.043,.111],
  [.447,.826,.182,.067,.084],[.601,.913,.162,.069,.091],[.761,.955,.114,.031,.082],
  [.911,.997,.071,.012,.031],[.955,1.005,.002,.002,.001]],graphite,K.carbon,.61,32,4)
 loft(b,[[.042,.822,.003,.015,.02],[.121,.806,.123,.023,.041],[.213,.813,.139,.031,.037],
  [.341,.826,.153,.036,.046],[.433,.868,.159,.048,.047],[.487,.928,.139,.034,.04],[.54,.951,.001,.002,.005]
 ],0x21232d,K.leather,.65,30)
 loft(b,[[.458,.924,.026,.026,.029],[.532,.949,.154,.043,.055],[.633,.982,.139,.035,.071],
  [.795,1.015,.103,.013,.043],[.908,1.029,.05,.004,.014],[.956,1.032,.003,.001,.001]],paint,K.coat,.564,26)
 for(const s of sides){
  const p=(x:number,y:number,z:number):V=>[s*x,y,z]
  const top=[p(.128,.808,.119),p(.158,.814,.286),p(.184,.852,.411),p(.169,.926,.541),p(.149,.981,.679),p(.077,1.016,.925)]
  const base=[p(.128,.797,.119),p(.164,.749,.279),p(.185,.773,.4),p(.179,.821,.523),p(.151,.894,.671),p(.075,.986,.935)]
  stripe(b,top,base,paint,K.coat,s<0,38,[s*.006,0,0])
  outline(b,top,0x3c3d4b,K.leather,.0054)
  const aft=[p(.19,.824,.44),p(.184,.887,.552),p(.166,.93,.652),p(.107,.985,.825)]
  stripe(b,aft,aft.map((r,j)=>add(r,p(0,-[.002,.029,.022,.003][j],0))),dark,K.carbon,s<0)
  tube(b,[p(.122,.824,.114),p(.148,.837,.32),p(.144,.879,.421),p(.13,.933,.485)],.0019,0xc89d72,K.leather)
  outline(b,base,0x40eaff,K.display,.0032)
  // Thin tail elements converge above the number plate.
  const rib=[p(.146,.935,.704),p(.123,.946,.839),p(.079,.97,.94),p(.011,.988,.971)]
  tube(b,rib,.017,dark,K.gloss)
  tube(b,rib.map(q=>add(q,p(.006,.002,.009))),.009,0xff1627,K.tail)
  outline(b,rib.map(q=>add(q,p(.003,-.009,.011))),0xff6519,K.tail,.0045)
  b.beam(p(.029,.864,.926),p(.148,.875,.925),.011,slate,K.alloy)
  b.oval(...p(.151,.879,.927),.038,.011,.017,dark,K.gloss,18,8)
  b.beam(p(.127,.877,.941),p(.178,.883,.936),.006,0xff8d0b,K.indicator,.007)
  b.beam(p(.109,.851,.697),p(.057,.859,.928),.019,slate,K.alloy)
 }
 b.box(0,.819,.929,.224,.098,.011,0x13171d,K.black)
 b.box(0,.819,.936,.218,.093,.004,titanium,K.alloy)
 b.box(0,.819,.939,.211,.086,.003,dark,K.gloss)
 b.box(0,.869,.941,.067,.009,.017,light,K.display)
 const uv=w.map.get('EQR 6')
 if(uv)b.quad([-.09,.79,.942],[.09,.79,.942],[.09,.847,.942],[-.09,.847,.942],0xffffed,K.plate,uv)
 for(const side of sides)station(b,[side*.096,.837,.94],[side*.096,.837,.946],.004,silver,K.silver,8)
}
function fairing(b:Batch,w:Lettering){
 // A continuous tank over the knees, with a recessed filler and six
 // fasteners. Side covers sit outside the spars, around the air ducts.
 loft(b,[[-.535,.823,.012,.01,.01],[-.435,.878,.141,.098,.157],[-.317,.898,.203,.134,.172],
  [-.222,.914,.22,.146,.168],[-.104,.915,.205,.117,.154],[.019,.88,.159,.081,.114],
  [.129,.828,.117,.024,.077],[.204,.786,.001,.001,.002]],paint,K.coat,.786,42,5)
 for(const [h,r,c,k] of [[1.055,.078,graphite,K.gloss],[1.061,.071,titanium,K.alloy],[1.063,.052,dark,K.black],
  [1.065,.046,slate,K.alloy],[1.067,.032,graphite,K.gloss]]){
  b.cyl(0,h,-.224,r,.009,c,k,38)
 }
 for(let i=0;i<6;i++){
  const a=TAU*i/6
  b.cyl(.059*sin(a),1.068,-.224+.059*cos(a),.0045,.004,silver,K.silver,7)
 }
 b.box(0,1.074,-.221,.041,.004,.016,titanium,K.alloy)
 loft(b,[[-.491,.254,.002,.006,.002],[-.419,.269,.101,.113,.061],[-.325,.239,.223,.131,.116],[-.161,.21,.229,.085,.102],[.099,.184,.192,.097,.048],[.231,.182,.101,.031,.036],[.302,.163,.001,.002,.001]],graphite,K.carbon,.601,24)
 for(const s of sides){
  const p=(x:number,y:number,z:number):V=>[s*x,y,z]
  const arch=[p(.181,.954,-.421),p(.222,.964,-.287),p(.234,.951,-.183),p(.207,.88,-.041),p(.136,.819,.123)]
  const lower=[p(.201,.806,-.439),p(.259,.779,-.338),p(.239,.782,-.18),p(.193,.79,-.052),p(.151,.776,.114)]
  stripe(b,arch,lower,slate,K.carbon,s<0,28,[.012*s,0,0])
  outline(b,arch,titanium,K.alloy,.003)
  const tank=[p(.067,1.027,-.333),p(.115,1.056,-.241),p(.114,1.025,-.12),p(.078,.967,.005),p(.05,.884,.077)]
  stripe(b,tank,tank.map(q=>add(q,p(-.014,.003,0))),graphite,K.gloss,s>0)
  // Sculpted ducts under the nose. Stacked blades in the recess are
  // visible edge-on and stand proud of the dark, perforated backing.
  const shoulder=[p(.251,.957,-.68),p(.296,.931,-.586),p(.308,.914,-.399),p(.279,.886,-.244),p(.222,.866,-.101),p(.177,.837,.041)]
  const lip=[p(.245,.863,-.65),p(.297,.785,-.578),p(.32,.75,-.464),p(.303,.78,-.332),p(.254,.823,-.171),p(.181,.829,.037)]
  stripe(b,shoulder,lip,paint,K.coat,s<0,34,[.015*s,.013,0])
  outline(b,shoulder,graphite,K.gloss,.004)
  outline(b,lip,0x98ecf0,K.display,.003)
  stripe(b,[p(.303,.911,-.547),p(.32,.878,-.425),p(.276,.856,-.25)],
    [p(.307,.902,-.547),p(.325,.846,-.43),p(.278,.851,-.255)],graphite,K.carbon,s<0,22)
  const upper=[p(.292,.787,-.551),p(.302,.741,-.443),p(.292,.769,-.333),p(.24,.818,-.141)]
  const floor=[p(.239,.578,-.508),p(.274,.476,-.377),p(.272,.569,-.292),p(.239,.818,-.139)]
  stripe(b,upper,floor,0x131927,K.mesh,s<0)
  for(let j=0;j<4;j++){
   const u=j/4,y=.722-u*.172
   const row=[p(.292-u*.033,y+.048,-.546+u*.053),p(.323-u*.026,y,-.438),
    p(.313-u*.033,y+.031,-.32-u*.02),p(.268-u*.019,.763-u*.126,-.185-u*.057)]
   stripe(b,row,row.map(q=>add(q,p(.005,-.025,-.002))),j===0?titanium:slate,j===0?K.alloy:K.carbon,s<0,16)
   outline(b,row,0x55606c,K.gloss,.003)
  }
  const bladeA=[p(.197,.287,-.39),p(.252,.449,-.34),p(.29,.603,-.269),p(.254,.748,-.137),p(.209,.806,.002)]
  const bladeB=[p(.206,.206,-.32),p(.255,.342,-.241),p(.265,.518,-.195),p(.24,.657,-.106),p(.198,.737,.074)]
  stripe(b,bladeA,bladeB,paint,K.coat,s<0,31,[s*.013,0,-.006])
  outline(b,bladeB,titanium,K.alloy,.0035)
  const keel=[p(.203,.307,-.397),p(.241,.365,-.287),p(.251,.279,-.149),p(.229,.234,.016),p(.19,.262,.128)]
  const edge=[p(.146,.187,-.413),p(.219,.135,-.273),p(.228,.11,-.128),p(.199,.135,.033),p(.168,.156,.176)]
  stripe(b,keel,edge,graphite,K.carbon,s<0,33,[s*.009,0,0])
  outline(b,edge,titanium,K.silver,.003)
  const inset=[p(.244,.288,-.317),p(.26,.226,-.206),p(.247,.191,-.081),p(.208,.171,.092)]
  stripe(b,inset,inset.map((q,j)=>add(q,p(.001,-[.003,.053,.03,.002][j],0))),paint,K.coat,s<0)
  const mark=w.map.get('KITE  900 R')
  if(mark){
   const a=p(.333,.788,-.479),d=p(.322,.818,-.355)
   const u=p(0,.029,0)
   b.quad(s>0?d:a,s>0?a:d,add(s>0?a:d,u),add(s>0?d:a,u),dark,K.label,mark)
  }
  for(const v of [shoulder[1],lip[1],lip[3],bladeA[3],keel[1]]){
   station(b,v,add(v,p(.008,0,0)),.0076,titanium,K.silver,9)
   const q=add(v,p(.008,0,0))
   station(b,q,add(q,p(.002,0,0)),.004,dark,K.gloss,6)
  }
 }
}
export function kiteFrame(b:Batch,w:Lettering){
 crankcase(b);rear(b);seat(b,w);fairing(b,w)
}
