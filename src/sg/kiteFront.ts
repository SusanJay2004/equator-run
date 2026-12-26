import {Batch,V,add,between,unit} from '../geometry'
import {cos,sin,TAU} from '../math'
import {K} from './lacquer'
import {blade,brass,copper,dark,graphite,light,loft,outline,paint,sides,silver,skin,slate,station,stripe,teal,titanium,tube} from './kiteForm'

const stemY=1.064,stemZ=-.499,axle=.727
function gauge(b:Batch){
 // The display slopes towards the helmet. No part of the front yoke
 // enters its sightline at full lock.
 const p=(x:number,y:number,z=0):V=>[x,1.145+y*.867+z*.496,-.699-y*.496+z*.867]
 const rect=(w:number,h:number,t:number,z:number,c:number,k:number)=>{
  blade(b,[p(-w,-h+t,z),p(-w+t,-h,z),p(w-t,-h,z),p(w,-h+t,z),p(w,h-t,z),p(w-t,h,z),
   p(-w+t,h,z),p(-w,h-t,z)],[0,.004,.009],c,k,K.black,.036)
 }
 rect(.146,.077,.024,-.018,graphite,K.carbon)
 rect(.138,.069,.021,-.01,slate,K.alloy)
 rect(.134,.066,.019,-.004,0x090e14,K.black)
 const normal:V=[0,.496,.867]
 b.quad(p(-.111,-.05),p(.111,-.05),p(.111,.05),p(-.111,.05),0xffffff,K.gauge,[0,0,1,1],normal)
 for(const s of sides){
  for(let j=0;j<3;j++){
   b.beam(p(.12*s,-.019+j*.021),p(.12*s,-.007+j*.021),.005,0xffa619,K.indicator)
  }
  b.beam(p(.13*s,-.046),p(.109*s,-.064),.003,teal,K.display)
  b.beam(p(.029*s,.058),p(.094*s,.058),.0025,teal,K.display)
  b.beam(p(.128*s,.061),p(.151*s,.064,-.063),.016,graphite,K.carbon)
 }
 b.beam(p(-.138,.069),p(.138,.069),.01,graphite,K.black,.022)
 b.beam(p(-.107,-.088),p(.107,-.088),.039,slate,K.black)
}
export function kiteFork(b:Batch){
 for(const s of sides){
  const side=(x:number,y:number,z:number):V=>[x*s,y,z]
  const p=(y:number):V=>side(.112,y,-axle+(y-.323)*.309)
  station(b,p(.324),p(.794),.026,0xbac4d5,K.silver,24)
  station(b,p(.644),p(1.079),.035,brass,K.alloy,32)
  for(const [h,r,w,c] of [[.331,.034,.091,slate],[.646,.039,.02,dark],[.673,.038,.028,copper],[.759,.037,.01,graphite],
   [.781,.036,.011,slate],[1.039,.045,.041,slate],[1.081,.039,.013,titanium],[1.091,.028,.012,brass],[1.104,.016,.013,graphite],[1.111,.011,.007,silver]]){
   station(b,p(h-.5*w),p(h+.5*w),r,c,K.alloy,24)
  }
  station(b,side(.081,.323,-axle),side(.144,.323,-axle),.029,graphite,K.alloy)
  station(b,side(.142,.323,-axle),side(.149,.323,-axle),.016,titanium,K.silver,8)
  // Forged calipers straddle the drilled discs. They turn with the
  // fork but never spin with the rim.
  const v=(x:number,y:number,z:number)=>side(x,.379+y,-.607+z)
  blade(b,[v(.109,-.069,.003),v(.109,-.046,-.019),v(.109,.059,-.056),v(.109,.076,-.033),
   v(.109,.063,-.004),v(.109,-.042,.041),v(.109,-.066,.04)],[.066*s,0,0],0xc12b11,K.gloss,K.alloy,.118)
  for(let j=0;j<3;j++){
   const y=j*.04-.04,z=j*-.016+.015
   station(b,v(.105,y,z),v(.116,y,z),.016,0xbb2911,K.gloss,16)
   station(b,v(.116,y,z),v(.118,y,z),.006,titanium,K.silver,6)
  }
  b.beam(side(.108,.36,-.636),side(.11,.396,-.702),.031,titanium,K.alloy)
  tube(b,[v(.072,.056,-.031),side(.129,.526,-.645),side(.19,.666,-.571),side(.142,.809,-.511),side(.162,1.066,-.531)],.0053,dark,K.rubber,4,7)
  b.box(.148*s,.519,-.653,.012,.073,.024,0xff7519,K.gloss)
  // Grip, lever pivot, guard, rocker switches and fluid reservoir.
  const bar=(x:number)=>side(x,1.026-(x-.313)*.12,-.449+(x-.313)*.333)
  station(b,side(.073,1.051,-.501),bar(.384),.014,titanium,K.alloy,22)
  station(b,bar(.235),bar(.391),.017,dark,K.rubber,28)
  for(let j=0;j<15;j++){
   const x=.244+j*.0094
   station(b,bar(x),bar(x+.0047),.0178,graphite,K.rubber,16)
  }
  station(b,bar(.222),bar(.236),.035,dark,K.rubber,18)
  station(b,bar(.387),bar(.404),.024,titanium,K.alloy,18)
  station(b,bar(.404),bar(.415),.019,dark,K.black,10)
  station(b,bar(.17),bar(.221),.045,graphite,K.black,16)
  b.box(.19*s,1.082,-.485,.033,.011,.027,s>0?0xff2c1b:teal,K.gloss)
  b.box(.197*s,1.063,-.448,.024,.014,.01,slate,K.alloy)
  tube(b,[side(.157,1.054,-.525),side(.231,1.051,-.542),side(.297,1.026,-.519),side(.381,1.015,-.48)],.0085,titanium,K.alloy,4,9)
  b.oval(.38*s,1.015,-.48,.014,.012,.012,slate,K.gloss,10,7)
  b.cyl(.156*s,1.094,-.539,.024,.054,slate,K.alloy,20)
  b.cyl(.156*s,1.118,-.539,.026,.01,dark,K.gloss,20)
  b.cyl(.156*s,1.099,-.539,.0245,.013,0x96825c,K.gloss,20)
  tube(b,[side(.185,1.043,-.46),side(.128,.993,-.409),side(.051,.942,-.47)],.009,graphite,K.rubber)
 }
 b.box(0,1.049,-.493,.26,.034,.075,graphite,K.alloy)
 b.cyl(0,1.074,-.497,.043,.028,titanium,K.alloy,20)
 b.cyl(0,1.091,-.497,.032,.017,graphite,K.black,20)
 b.cyl(0,1.103,-.497,.022,.007,teal,K.display,24)
 b.cyl(0,1.106,-.497,.019,.003,dark,K.gloss,24)
 // Carbon mudguard, slim enough to miss the fairing at steering lock.
 const guard=(u:number,v:number,r=0):V=>{
  const a=.29+2.55*u,w=(v-.5)*2,rad=.357+r-w*w*.027
  return [w*.09,.323+sin(a)*rad,-axle+cos(a)*rad]
 }
 skin(b,40,14,(u,v)=>guard(u,v),graphite,K.carbon)
 skin(b,35,8,(u,v)=>guard(.188+.798*u,.185+.63*v,.002),paint,K.coat)
 for(const s of sides){
  b.beam([.086*s,.568,-.914],[.103*s,.435,-.706],.029,slate,K.alloy,.038)
  tube(b,[[.086*s,.519,-.488],[.095*s,.619,-.623],[.086*s,.579,-.937]],.006,slate,K.alloy,6)
 }
}

export function kiteNose(b:Batch){
 // A pair of recessed projector housings under a single curved brow.
 loft(b,[
  [-1.008,.864,.003,.002,.001],[-.986,.873,.072,.021,.033],[-.923,.899,.153,.063,.066],
  [-.826,.928,.226,.092,.119],[-.709,.945,.253,.107,.118],[-.555,.916,.227,.068,.123],[-.412,.842,.138,.033,.039],[-.373,.824,.003,.001,.001]
 ],graphite,K.carbon,.83,36,5)
 loft(b,[
  [-1.006,.877,.006,.002,.006],[-.962,.909,.091,.02,.022],[-.854,.968,.194,.053,.032],
  [-.736,.995,.236,.054,.046],[-.601,.955,.237,.044,.063],[-.471,.879,.096,.002,.007]
 ],paint,K.coat,.715,34)
 for(const s of sides){
  const p=(x:number,y:number,z:number):V=>[s*x,y,z]
  const brow=[p(.016,.875,-1.01),p(.077,.89,-.997),p(.181,.945,-.927),p(.233,.981,-.858),p(.279,1.014,-.712)]
  const lip=[p(.021,.833,-.986),p(.082,.826,-.983),p(.165,.855,-.946),p(.212,.881,-.883),p(.278,.931,-.733)]
  stripe(b,brow,lip,0x0b1015,K.gloss,s>0,32,[s*.013,0,-.011])
  tube(b,brow,.009,0xd8ffff,K.driving,6,10)
  const lens=[p(.044,.854,-1.006),p(.099,.869,-.994),p(.167,.903,-.959),p(.219,.942,-.91)]
  for(let j=1;j<4;j++){
   const a=lens[j]
   const end=add(a,p(.005,.001,-.009))
   station(b,add(a,p(-.012,.004,.021)),end,.018,silver,K.silver,20)
   station(b,end,add(end,p(.002,.001,-.004)),.014,0xd5f7ff,K.head,20)
  }
  const jaw=lip.map((v,j)=>add(v,p(.004,-.044+.006*j,.002)))
  stripe(b,lip,jaw,paint,K.coat,s>0,25,[s*.006,0,-.004])
  tube(b,jaw,.006,slate,K.carbon,4)
  tube(b,[lip[0],lip[1],lip[2],p(.197,.883,-.916)],.003,light,K.display)
  // Paired aero blades wrap the intake duct and flare at the tip.
  const wing=[p(.165,.831,-.937),p(.267,.837,-.866),p(.339,.81,-.736),p(.354,.802,-.612)]
  const flap=[p(.161,.82,-.921),p(.242,.799,-.815),p(.318,.78,-.689),p(.342,.772,-.621)]
  stripe(b,wing,flap,graphite,K.carbon,s<0,18,[.012*s,0,-.007])
  outline(b,wing,silver,K.alloy,.003)
  outline(b,[flap[1],flap[2],flap[3]],teal,K.display,.0027)
  const cowl=[p(.237,.979,-.867),p(.262,1.015,-.769),p(.277,.978,-.598),p(.255,.94,-.487)]
  const line=[p(.233,.966,-.851),p(.283,.937,-.719),p(.302,.883,-.552),p(.294,.766,-.374)]
  stripe(b,cowl,line,paint,K.coat,s<0,24,[.024*s,.008,0])
  outline(b,line,titanium,K.alloy,.003)
  // Rear-facing mirror and repeater.
  tube(b,[p(.158,1.029,-.736),p(.249,1.101,-.693),p(.344,1.181,-.633)],.013,slate,K.alloy,5,10)
  tube(b,[p(.15,1.023,-.716),p(.251,1.078,-.673),p(.348,1.18,-.617)],.008,dark,K.gloss)
  b.oval(.38*s,1.19,-.634,.104,.05,.042,graphite,K.carbon,22,13)
  b.oval(.381*s,1.19,-.616,.093,.044,.031,0x7692a9,K.silver,30,15)
  tube(b,[p(.322,1.177,-.668),p(.404,1.198,-.677),p(.466,1.201,-.657)],.0055,0xff8d23,K.indicator)
 }
 // Narrow aero screen in front of the dash.
 const shield=(u:number,v:number):V=>{
  const w=u*2-1
  return [w*(.117+.066*v-.021*v*v),.962+.303*v-w*w*(.045+v*.057),
   -.941+.108*v+.023*v*v+w*w*.048]
 }
 skin(b,32,18,shield,0x192127,K.visor)
 const top=Array.from({length:9},(_,i)=>shield(i/8,1))
 outline(b,top,titanium,K.alloy,.0036)
 for(const side of [0,1]){
  outline(b,[0,.36,.79,.99].map(t=>shield(side,t)),dark,K.gloss,.0055)
  for(let j=0;j<3;j++){
   const p=shield(side,j*.18+.094)
   b.oval(...p,.008,.008,.008,titanium,K.silver,8,4)
  }
 }
 gauge(b)
}
