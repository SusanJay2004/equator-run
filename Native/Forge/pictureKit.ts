// The original studio prop geometry, without the retired renderer or actors.
import {Batch,S,type V} from '../../src/geometry'
import {abs,clamp,cos,lerp,sin,smooth,TAU} from '../../src/math'
import {alloy,black,grid,line3,panel,ribbon,sample,sides} from '../../src/steel'
import {letters} from '../../src/rivoliHall'
import {writeProp} from './kitWriter'

let total=0
const prop=(i:number,b:Batch)=>{total+=writeProp(i,[b])}

{
const white=0xfff0d1,green=0x036459,jade=0x0b9a88,gold=0xe5a749,teak=0xad5026,timber=0x672d19,red=0xca2113,rope=0xecbd7a
const sea=-1.632
const width=(z:number)=>1.321-.117*smooth(.71,2.983,z)-1.294*Math.pow(clamp((.138-z)/3.921),2.23)
const sheer=(z:number)=>.937+.183*smooth(.654,3.808,-z)-.211*smooth(-.71,3.088,z)
const deck=(z:number,x:number,y=0):V=>[width(z)*x,sheer(z)-.032*x*x+y,z]
function launch(){
 const b=new Batch(),glass=new Batch()
 const zs=sample(57,u=>lerp(-3.757,3.018,u)).concat([-.953,1.277]).sort((a,d)=>a-d)
 for(const k of sides){
  const rows=zs.map(z=>{
   const w=width(z)*k,h=sheer(z)-.032
   return [[0,-.57,z],[w*.836,-.098,z],[w*.91,.113,z],[w*.938,.228,z],[w*.993,h-.187,z],[w,h-.164,z],[w,h-.12,z],[w,h-.063,z],[w,h,z],[w*.873,h+.003,z]] as V[]
  })
  for(const [from,to,col] of [[0,2,timber],[2,3,jade],[3,5,white],[5,7,green],[7,8,white],[8,9,teak]])
   grid(b,rows.map(v=>v.slice(from,to+1)),col,S.paint)
  line3(b,rows.map(r=>r[6]),.029,gold,S.chrome,6)
  line3(b,rows.map(r=>r[8]),.042,alloy,S.chrome,8)
  for(const end of sides){
   const v=zs.filter(z=>end<0?z<=-.953:z>=1.277)
   grid(b,v.map(z=>sample(13,u=>deck(z,k*.909*u))),teak,S.teak)
   for(let i=0;i<9;i++)ribbon(b,v.map(z=>deck(z,k*i*.098,.008)),.01,0x522b18,S.matte,.009)
  }
  line3(b,sample(26,u=>deck(lerp(-3.699,-1.111,u),k*.911,.266)),.042,alloy,S.chrome,9)
  for(const z of [-3.331,-2.609,-1.862,-1.133]){
   b.tube(deck(z,k*.929,.003),deck(z,k*.909,.264),.019,alloy,S.chrome,9)
   b.cyl(width(z)*k*.929,sheer(z)-.006,z,.038,.089,alloy,S.chrome,12)
  }
  // Bench, padded coaming, column and throttle.
  const x=.486*k
  b.box(x,.391,.141,.673,.349,.719,timber,S.teak)
  panel(b,[x,.606,.052],.632,.158,.712,.068,green,S.cloth)
  panel(b,[x,.84,.426],.647,.583,.15,.071,green,S.cloth)
  for(let j=-3;j<=3;j++)b.oval(x+j*.081,.868,.342,.046,.225,.038,white,S.cloth,10,6)
  b.box(k*1.055,.583,.193,.123,.66,2.38,timber,S.teak)
  line3(b,sample(11,u=>deck(lerp(-.963,1.281,u),k*.85,.003)),.063,white,S.cloth,11)
  b.box(k*.732,1.104,-.643,.076,.089,.112,black,S.rubber)
  b.tube([k*.732,1.147,-.643],[k*.732,1.275,-.575],.016,alloy,S.chrome)
  b.oval(k*.732,1.275,-.575,.048,.035,.048,teak,S.teak)
  for(const z of [1.53,2.647])b.box(k*1.01,sheer(z)+.079,z,.076,.111,.267,alloy,S.chrome)
  b.cyl(k*.767,.782,3.038,.095,.178,alloy,S.chrome,12)
  b.oval(1.26*k,.879,1.091,.041,.044,.142,k<0?0xfb2b11:0x37ffad,S.neon)
 }
 for(const end of [0,zs.length-1]){
  const z=zs[end]
  grid(b,sample(22,u=>{
   const x=2*u-1
   return [[width(z)*x*.849,-.084,z],[width(z)*x*.932,.182,z],[width(z)*x,sheer(z)-.027,z]]
  }),end?green:white,S.paint)
 }
 b.box(0,.392,-.076,2.051,.181,2.787,timber,S.teak)
 b.box(0,.636,1.206,2.397,.363,.146,green,S.cloth)
 b.box(0,.701,-.835,2.129,.713,.372,timber,S.teak)
 b.box(0,1.068,-.857,2.287,.031,.383,jade,S.paint)
 for(let i=-4;i<=4;i++){
  const x=i*.205
  b.tube([x,.969,-.652],[x,.969,-.635],.077,white,S.chrome,18)
  b.tube([x,.969,-.634],[x,.969,-.626],.064,black,S.rubber,18)
  b.beam([x,.969,-.625],[x+cos(i)*.044,.969+sin(i)*.044,-.625],.007,0xffecac,S.lamp)
 }
 const x=.486
 b.tube([x,.866,-.676],[x,1.104,-.242],.048,alloy,S.chrome)
 b.ring([x,1.104,-.242],.19,.027,0xeb9758,S.teak,36,true)
 for(let i=0;i<3;i++)b.beam([x,1.104,-.242],[x+.185*cos(TAU*i/3+.49),1.104+.185*sin(TAU*i/3+.49),-.242],.019,alloy,S.chrome)
 const shield=(u:number,v:number):V=>[u*(1.169-.077*v),1.063+.396*v-.056*u*u,-1.14+.204*v+.285*u*u]
 grid(glass,sample(7,v=>sample(36,u=>shield(u*2-1,v))),0xffffff,0)
 for(const k of [0,1])line3(b,sample(32,u=>shield(u*2-1,k)),.042,alloy,S.chrome)
 for(const s of [-1,0,1])line3(b,sample(7,u=>shield(s,u)),.048,alloy,S.chrome)
 for(let i=0;i<12;i++){
  const z=1.544+i*.109
  b.oval(0,sheer(z)+.015,z,.832,.089,.07,i===1||i===10?jade:white,S.cloth,19,7)
 }
 for(const s of sides){
  b.tube([s*.621,.179,2.851],[s*.621,.179,3.212],.132,alloy,S.chrome,16)
  b.tube([s*.621,.179,3.209],[s*.621,.179,3.215],.095,black,S.rubber,16)
  b.beam([s*.874,.257,3.039],[s*.874,.331,3.443],.059,alloy,S.chrome)
 }
 for(let j=0;j<4;j++)b.box(0,.364,3.086+.104*j,1.977,.059,.092,teak,S.teak)
 const mark=0xecc57d
 b.box(0,.562,3.032,.914,.184,.024,timber,S.teak)
 for(let j=-2;j<=2;j++){
  const x=j*.151
  b.ring([x,.56,3.057],.046,.009,mark,S.chrome,6,true)
  b.box(x,.56,3.065,.013,.054,.01,white,S.lamp)
 }
 b.cyl(-.963,1.087,2.697,.024,.719,alloy,S.chrome,9,.016)
 b.cyl(-.963,1.474,2.697,.043,.067,white,S.neon,9)
 return {b,glass}
}
function merchant(){
 const b=new Batch(),redwood=0x6f230e,base=0x261610
 const h=(z:number)=>1.726+1.15*smooth(5,11,abs(z))+(z>0?.473:0)
 const w=(z:number)=>3.746-(z<0?3.591:1.464)*Math.pow(abs(z)/11,2.711)
 for(const s of sides){
  const rows=sample(31,u=>{
   const z=lerp(-11,11,u),x=s*w(z),y=h(z)
   return [[0,-2.151,z],[x*.833,-.41,z],[x*.959,.72,z],[x*.996,y-.671,z],
    [x*1.006,y-.53,z],[x,y-.45,z],[x,y,z],[0,y,z]] as V[]
  })
  for(const [i,c] of [redwood,black,base,red,rope,timber,teak].entries())grid(b,rows.map(a=>a.slice(i,i+2)),c,S.teak)
  line3(b,rows.map(a=>a[6]),.137,gold,S.chrome,6)
  for(let j=-10;j<=10;j++){
   const x=w(j)*s
   b.cyl(x,h(j)+.39,j,.068,.887,timber,S.teak,6)
   if(j<10)b.beam([x,h(j)+.76,j],[w(j+1)*s,h(j+1)+.76,j+1],.102,redwood)
   if(j%2===0)b.oval(x,h(j)-.282,j,.133,.132,.179,0xff932a,S.lamp,9,6)
  }
  b.beam([w(10)*s,h(10),10],[w(10)*s*1.36,6.312,10.49],.283,timber,S.teak)
  b.oval(s*.983,2.084,-9.431,.197,.324,.486,white,S.matte)
  b.oval(s*1.056,2.083,-9.575,.178,.248,.251,black,S.matte)
 }
 b.box(0,1.424,10.727,4.982,3.57,.618,redwood,S.teak)
 b.box(0,3.577,6.978,4.395,2.96,4.537,redwood,S.teak)
 b.box(0,5.066,6.973,5.723,.445,5.654,black,S.teak)
 b.box(0,5.224,6.973,5.799,.109,5.735,gold,S.teak)
 for(let i=-3;i<=3;i++){
  for(const k of sides)b.box(i*.61,4.139,6.98+k*2.271,.419,.754,.125,0xffbe52,S.lamp)
  b.box(i*.665,3.438,10.26,.139,2.346,.123,timber,S.teak)
 }
 for(const [z,k,a] of [[-7.41,.57,.049],[-1.86,1,-.11],[4.384,.764,-.176]]){
  const high=4.21+19.364*k
  b.cyl(0,1.259+high*.5,z,.227,high,redwood,S.teak,13,.094)
  for(const s of sides)b.tube([0,high-1.77,z],[s*2.165,2.996,z+3.34*s],.027,rope,0,5)
  b.place(0,4.278,z,a,()=>{
   // Battened canvas with a broad lower foot and a high swept peak.
   const sail=(u:number,v:number,puff=0):V=>{
    const h=v*(16.821+1.865*u)
    const axis=1.231*(u-.127)*6.521
    return [k*(-.31-1.317*sin(Math.PI*u)+puff),k*(h+.121*u*u),
     k*(axis*(.919+.253*sin(v*3.38))+v*v*.824)]
   }
   for(let j=0;j<9;j++){
    const rows=sample(4,q=>sample(15,u=>sail(u,(j+q)/9,-.128*sin(Math.PI*q))))
    grid(b,rows,[0xb21511,0xe13516,0xdb210b,0xc62213][j%4],S.cloth)
    line3(b,rows[0],.065,redwood,S.teak,5)
    for(const u of [0,1])b.tube(sail(u,j/9),sail(u,(j+1)/9),.051,gold,S.teak,6)
   }
   line3(b,sample(15,u=>sail(u,1)),.118,base,S.teak)
   b.tri([0,k*17.49,0],[0,k*19.81,0],[.63,k*18.81,4.128*k],0xff9022,S.cloth)
  })
 }
 return b
}
function reelTin(scale=1){
 const b=new Batch(),k=scale
 b.cyl(0,0,0,k*.272,k*.181,0x37484b,S.chrome,28)
 b.cyl(0,.084*k,0,.275*k,k*.077,0xffbc3e,S.chrome,28)
 b.cyl(0,.133*k,0,.231*k,k*.031,0xefe1b6,S.matte,26)
 b.cyl(0,.151*k,0,.041*k,k*.021,black,S.rubber,12)
 for(let i=0;i<5;i++){
  const a=i*TAU/5
  b.cyl(.147*k*cos(a),.151*k,.147*k*sin(a),.052*k,.021*k,black,S.rubber,10)
 }
 return b
}

function regatta(cue:'leap'|'reel'|'duck'){
 const b=new Batch()
 const low=cue==='duck',tin=cue==='reel'
 const edge=low?6.911:tin?4.628:5.163
 for(const s of sides){
  const x=edge*s,h=low?5.476:tin?1.512:3.881
  b.cyl(x,.121,0,.681,1.393,green,S.rubber,15,.448)
  b.cyl(x,.543,0,.515,.164,white,S.neon,15,.493)
  b.cyl(x,.813,0,.452,.18,jade,S.paint,15)
  b.cyl(x,.738+h*.5,0,.067,h,alloy,S.chrome,10)
  if(!low){
   const z=tin?gold:jade
   b.tri([x,h+.683,0],[x+s*1.245,h+.207,.381],[x,h-.277,0],z,S.cloth)
   b.cyl(x,h+.747,0,.113,.187,z,S.neon,12)
   if(tin)b.ring([x,h+.858,0],.544,.061,0xffb843,S.neon,15,true)
  }else{
   b.tube([x,.838,0],[s*3.261,5.66,0],.04,rope,S.teak,6)
   for(let i=0;i<4;i++)b.oval(s*(6.613-i*.397),2.136+.268*i,.091,.177,.258,.169,red,S.neon,10,7)
  }
 }
 if(low){
  for(let i=0;i<12;i++){
   const x=edge*(i/6-1)
   const color=i%2===0?red:0xff6931
   grid(b,sample(6,q=>{
    const z=-.598*sin(Math.PI*q)
    return [[x,2.134+3.463*q,z],[x+edge/6,2.134+3.463*q,z]]
   }),color,S.cloth)
   b.tri([x,2.139,.021],[x+edge/6,2.139,.021],[x+edge/12,1.682,.421],i%2?red:rope,S.cloth)
   b.beam([x,4.716,-.313],[x+.667,3.784,-.628],.146,white,S.lamp)
   b.beam([x+1.331,4.716,-.313],[x+.667,3.784,-.628],.146,white,S.lamp)
  }
  for(const y of [2.12,5.611])b.beam([-7.383,y,0],[7.383,y,0],.101,teak,S.teak)
 }
 if(!low&&!tin){
  for(let i=0;i<4;i++){
   const z=7.05-i*2.287,y=.098+.031*i
   for(const s of sides)b.beam([s*3.646,y,z],[0,y,z-1.803],.408,i===3?0xff9d38:0x3adbc6,S.neon,.068)
  }
 }
 if(tin){
  for(let j=0;j<2;j++)b.ring([0,.182,0],1.325+j*.259,.133,0xf5ac29,S.neon,28)
  b.cyl(0,.097,0,.92,.481,red,S.paint,28,.776)
  b.cyl(0,.323,0,.768,.192,white,S.rubber,28)
 }
 return b
}
 const boot=launch()
 total+=writeProp(458,[boot.b],[boot.glass],3)
 prop(459,merchant())
 prop(460,regatta('reel'))
 prop(461,regatta('duck'))
 prop(462,regatta('leap'))
 prop(463,reelTin())
}
{
 const width=5.421,height=8.111
const cream=0xffedcc,gold=0xffae29,verm=0xd81815,ink=0x242033,green=0x185758
function frame(){
 const b=new Batch()
 for(const sign of [-1,1]){
  const x=sign*(width*.5+.053)
  b.box(x,.214,0,.228,.481,.311,ink,S.rubber)
  b.cyl(x,height*.5+.115,0,.047,height+.43,0x74747a,S.chrome,9)
  b.box(x,.226+height*.5,.091,.041,height,.037,cream,S.lamp)
  b.cyl(x,height+.391,0,.156,.338,verm,S.neon,9)
  for(let i=0;i<=14;i++){
   b.box(x+sign*.073,.532+i*.517,.027,.082,.386,.097,i%2?gold:cream,S.neon)
  }
 }
 b.box(0,height+.311,0,width+.491,.436,.123,ink,S.paint)
 b.place(0,height+.31,.075,Math.PI,()=>letters(b,'RIVOLI',0,0,0,.279,gold))
 return b
}
 prop(464,frame())
 const poster=new Batch()
 poster.box(0,height*.5,0,width,height,.019,0xbf4633,S.ricepaper)
 for(let j=0;j<5;j++)poster.ring([0,height*.5,.014],.597+j*.292,.071,0xffedb6,S.neon,64,true)
 poster.place(0,height*.7,.019,Math.PI,()=>letters(poster,'RIVOLI',0,0,0,.592,0xead6ad))
 prop(465,poster)
}
{
const brass=0xec9642,lemon=0xffd46a,orchid=0xe23c8f,jade=0x24f6d9,pearl=0xffefbc,ink=0x0f0c1c,plum=0x361139,rose=0x8d1751
function dome(){
 const b=new Batch()
 b.cyl(0,-.171,0,6.097,.328,ink,S.paint,121,6.187)
 b.cyl(0,-.067,0,6.11,.079,brass,S.chrome,96)
 for(const r of [2.332,2.409,4.417,4.483,5.384,5.461,5.831,6.061])
  b.ring([0,-.003,0],r,.009,r===5.461?jade:brass,r===5.461?S.neon:S.chrome,114)
 for(let i=0;i<64;i++){
  const a=i*TAU/64
  if(sin(a)<-.23){
   b.oval(5.784*cos(a),.036,5.784*sin(a),.081,.081,.081,i%3?lemon:pearl,S.neon,10,6)
  }
  if(i%2===0)b.beam([4.532*cos(a),-.004,4.532*sin(a)],[5.36*cos(a),-.004,5.36*sin(a)],.022,brass,S.chrome)
 }
 for(let i=0;i<87;i++){
  const a=.053+i/86*3.036
  const k=abs(cos(a))
  const x=5.649*cos(a),z=5.711*sin(a)
  const h=1.062+2.762*k**4+.417*cos(a*14)
  b.cyl(x,h*.5,z,.121,h,i%3?plum:rose,S.silk,11,.12)
  b.cyl(x,h+.047,z,.107,.176,brass,S.chrome,10)
  if(i%3===2)b.oval(x,h+.207,z,.093,.105,.099,pearl,S.neon,10,6)
 }
 for(const sign of sides){
  // Repeated fan ribs and glass scallops pick up the stepped theatre facade.
  const x=sign*4.031
  b.place(x,0,2.647,sign*-.516,()=>{
   for(let j=-5;j<=5;j++){
    const h=2.679-.287*abs(j)+.257*sin(j*1.02)
    b.box(j*.205,h*.5,0,.176,h,.36,plum,S.paint)
    b.box(j*.205,h-.041,-.188,.149,.086,.063,j%2?jade:lemon,S.neon)
    b.box(j*.205,h*.5,-.188,.021,h,.023,brass,S.chrome)
   }
   for(let i=-5;i<=5;i++){
    const a=i*.21,reach=1.662-.118*abs(i)
    b.beam([0,1.77,-.228],[reach*sin(a),1.779+reach*cos(a),-.225],.047,i%2?lemon:orchid,S.neon)
    b.oval(reach*sin(a),1.779+reach*cos(a),-.225,.069,.072,.077,pearl,S.neon,11,6)
   }
   b.ring([0,1.754,-.264],.744,.024,brass,S.chrome,26,true,0,Math.PI)
  })
 }
 // Concentric half-moons and a gilded lettering bridge.
 for(let i=0;i<5;i++){
  const r=2.932+.122*i
  b.ring([0,.417,3.674+.153*i],r,i===0?.091:.049,[orchid,brass,jade,brass,lemon][i],i%2?S.chrome:S.neon,89,true,0,Math.PI)
 }
 for(let j=0;j<2;j++){
  b.ring([0,2.41,4.779],.743+.077*j,.029,pearl,S.neon,52,true)
 }
 b.box(0,3.735,3.532,3.396,.801,.159,ink,S.paint)
 for(const k of sides){
  b.box(0,3.735+k*.363,3.432,3.417,.041,.032,lemon,S.neon)
  b.box(k*1.749,3.735,3.523,.148,.593,.144,brass,S.chrome)
 }
 letters(b,'MALAM',0,3.711,3.437,.496,pearl,false,true,1.362)
 for(let j=-3;j<=3;j++){
  const y=4.519-.051*j*j
  b.cyl(j*.147,y-.351,3.589,.034,.715,brass,S.chrome,7)
  b.oval(j*.147,y,3.589,.056,.076,.051,j%2?orchid:pearl,S.neon,9,6)
 }
 return b
}
 prop(466,dome())
}
{
const silk=0x721866,merlot=0x390f43,black=0x1c1129,claret=0xaa183f,pink=0xff7ea5,pearl=0xffefcc
const moon=0xd8eef7,gold=0xffb849,brass=0xc07a1e,ebony=0x110d1b,teal=0x076060,cream=0xe7cc9b
function microphone(){
 const b=new Batch()
 b.cyl(0,-.167,0,.016,.191,moon,S.chrome,13,.021)
 b.cyl(0,-.12,0,.027,.069,ebony,S.rubber,12)
 panel(b,[0,0,0],.089,.123,.074,.027,moon,S.chrome)
 for(let i=-4;i<=4;i++){
  const w=smooth(6.717,2,abs(i))
  b.box(0,i*.012,-.037,.06*w,.006,.004,black,S.rubber)
  b.box(0,i*.012,.037,.06*w,.006,.004,black,S.rubber)
 }
 b.box(0,0,-.041,.007,.105,.006,brass,S.chrome)
 b.ring([0,0,0],.061,.007,moon,S.chrome,27,true,Math.PI,TAU,1.336)
 b.cyl(0,-.083,0,.026,.023,brass,S.chrome,12)
 return b
}
function horn(){
 const b=new Batch()
 const rim=(r:number,z:number):V[]=>sample(32,u=>[r*cos(u*TAU),.037+r*sin(u*TAU),z])
 grid(b,[[.014,-.064],[.023,-.196],[.027,-.31],[.036,-.427],[.06,-.497],[.093,-.539],[.116,-.551]].map(([r,z])=>rim(r,z)),gold,S.chrome)
 grid(b,[rim(.113,-.55),rim(.054,-.513),rim(.031,-.459),rim(.017,-.427)],brass,S.chrome)
 line3(b,rim(.113,-.554),.008,pearl,S.chrome)
 b.tube([0,0,.023],[0,0,-.455],.012,gold,S.chrome,12,.019)
 b.tube([0,0,.016],[0,0,.003],.023,moon,S.chrome,16)
 for(let j=0;j<3;j++){
  const z=-.17-.044*j
  b.cyl(.009,-.03,z,.017,.191,gold,S.chrome,13)
  b.cyl(.009,.077,z,.006,.038,moon,S.chrome,10)
  b.cyl(.009,.092,z,.016,.007,pearl,S.matte,11)
 }
 for(const [r,z,w] of [[.0465,-.099,.285],[.031,-.097,.179]]){
  const loop=sample(17,u=>[.026,r*(cos(Math.PI*u)-1),z+r*sin(Math.PI*u)] as V)
  loop.unshift([.026,0,z-w]);loop.push([.026,-2*r,z-w])
  line3(b,loop,.013,gold,S.chrome,10)
 }
 return b
}
function grandPiano(){
 const b=new Batch(),lacquer=0x230e23
 panel(b,[0,.451,0],.647,.097,.42,.043,black,S.cloth)
 for(const s of sides){
  for(const z of [-.151,.151])b.cyl(.25*s,.211,z,.039,.433,ebony,S.paint,8)
 }
 const deck=(h:number):V[]=>sample(41,u=>{
  const a=u*TAU
  return [.752*sin(a),h,-1.421-.849*cos(a)-.147*sin(2*a)]
 })
 grid(b,[deck(.657),deck(.721),deck(.927)],lacquer,S.paint)
 for(const h of [.675,.919])line3(b,deck(h),.011,gold,S.chrome)
 const loop=deck(.908)
 for(let j=1;j<loop.length;j++)b.tri(loop[j-1],loop[j],[0,.908,-1.412],brass,S.chrome)
 panel(b,[0,.717,-.731],1.496,.103,.559,.039,lacquer,S.paint)
 panel(b,[0,.849,-.858],1.468,.228,.325,.041,black,S.paint)
 b.box(0,.883,-.683,1.286,.012,.01,gold,S.chrome)
 for(let j=0;j<45;j++){
  const x=(j-22)*.03
  b.box(x,.789,-.569,.029,.038,.191,pearl,S.matte)
  if([0,1,3,4,5].includes(j%7))b.box(x+.015,.814,-.599,.017,.028,.124,ebony,S.paint)
  b.beam([x,.92,-1.039],[x*.725,.92,-2.12+.313*x*x],.005,pearl,S.chrome)
 }
 const lid=deck(.973).map(([x,y,z])=>[x,y+.715*(.763-x),z] as V)
 const spine=deck(.986).map(([x,y,z])=>[x,y+.715*(.763-x),z] as V)
 for(let i=1;i<lid.length;i++)b.tri(lid[i-1],lid[i],[0,1.519,-1.451],ebony,S.paint)
 grid(b,[lid,spine],gold,S.chrome)
 line3(b,lid,.028,black,S.paint,8)
 b.tube([-.591,.887,-1.308],[-.359,1.779,-1.484],.026,gold,S.chrome,9)
 for(const [x,z] of [[.607,-.791],[-.607,-.791],[0,-2.11]]){
  b.cyl(x,.38,z,.051,.686,black,S.paint,12,.11)
  b.cyl(x,.061,z,.053,.082,gold,S.chrome,12)
 }
 return b
}
 prop(467,microphone())
 prop(468,horn())
 prop(469,grandPiano())
}
// Twin divergent wakes, two shallow bow sheets and a turbulent propeller
// wash. UV.y is age along a sheet, UV.x crosses the moving crest.
{
 const fan=new Batch()
 const sheet=(n:number,m:number,at:(u:number,v:number)=>V,dye:number)=>{
  for(let i=0;i<n;i++)for(let h=0;h<m;h++){
   const v=i/n,w=(i+1)/n,u=h/m,s=(h+1)/m
   fan.quad(at(u,v),at(s,v),at(s,w),at(u,w),dye,S.paint,[u,v,s,w])
  }
 }
 for(const side of [-1,1]){
  sheet(24,9,(u,v)=>[side*(.89+u*.522+(2.134+u*3.237)*v),
   .037+.155*sin(Math.PI*u)*(1-v)+.041*sin(v*37+u*3.4)*(1-v),-.16+v*17.35],0xd8f8fa)
  sheet(19,10,(u,v)=>[side*(.672+.349*u+v*(1.153+1.296*u)),
   .035+(.053+v*(1-v)*(1.535+u*.358))*u+.057*sin(v*9.7+u*3),-2.29+v*5.724],0xfcfcff)
 }
 sheet(30,14,(u,v)=>[(u-.5)*(1.42+6.781*v),.042+(.049+.043*sin(v*34.14))*(1-v),2.547+v*19.33],0xc5e3e4)
 total+=writeProp(470,[],[fan],199)
 const wash=new Batch()
 wash.quad([-1.156,.007,.38],[1.156,.007,.38],[3.832,.007,16.21],[-3.832,.007,16.21],0x8fcac8,S.paint)
 total+=writeProp(471,[],[wash],199)
}
console.log('Rivoli props',total,'bytes')
