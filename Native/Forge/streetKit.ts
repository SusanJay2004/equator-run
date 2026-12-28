import './paper'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {Batch,type V} from '../../src/geometry'
import {cos,sin,TAU} from '../../src/math'
import {F} from '../../src/sg/fabric'
import {Prop,type Fixture} from '../Sim/setPieces'
import {encodeParcel} from './parcel'
const out=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData','StreetKit')
mkdirSync(out,{recursive:true})
const wrote=new Set<number>()
function store(id:Fixture,b:Batch){
 const packet=encodeParcel({key:'actor'+id,bulbs:[],walls:[],surfaces:[{batch:b.pack(),material:0,layer:0,order:0,range:0,custom:false}]})
 if(wrote.has(id)||packet.length<=20)throw Error('Invalid prop '+id)
 wrote.add(id)
 writeFileSync(join(out,id+'.eqp'),packet)
}
// Existing Singapore equipment, kept on its original marine datum.
const chalk=0xf7f3e4,coal=0x17202a,metal=0x859ba1,warm=0xff640d,ice=0x4dfdf1
function racingBuoy(side:number){
 const b=new Batch(),c=side>0?0xff6d08:0x10bbb9
 b.cyl(0,.182,0,1.422,1.06,c,F.paint,17,1.322)
 b.cyl(0,.572,0,1.398,.276,coal,F.rubber,17)
 b.cyl(0,.934,0,1.036,.788,c,F.paint,16,.773)
 b.cyl(0,1.221,0,.859,.138,chalk,F.paint,16,.831)
 b.cyl(0,2.713,0,.675,2.975,chalk,F.paint,16,.553)
 for(const sy of [1,2,3]){
  b.cyl(0,sy*.837+1.244,0,.704,.376,c,F.paint,16)
  b.cyl(0,sy*.837+1.496,0,.719,.07,c,F.led,16)
 }
 b.cyl(0,4.207,0,.638,.198,coal,F.steel,17)
 b.cyl(0,4.51,0,.461,.545,c,F.led,12)
 b.cyl(0,4.795,0,.551,.094,coal,F.dark,14)
 b.cyl(0,5.687,0,.046,1.86,metal,F.steel,7)
 for(const h of [5.139,5.697]){
  b.beam([.034*side,h,0],[1.482*side,h+.09,.187],.122,c,F.led,.148)
 }
 b.quad([0,5.183,0],[0,5.711,0],[1.472*side,5.789,.187],[1.472*side,5.244,.187],coal,F.dark)
 return b
}
function raft(){
 const b=new Batch()
 for(let j=0;j<12;j++){
  const pt=(a:number,y:number,r=1.417):[number,number,number]=>[sin(a*TAU/12)*r,y,cos(a*TAU/12)*r]
  for(let n=0;n<2;n++)b.tube(pt(j,n*.272),pt(j+1,n*.272),.284,n===0?coal:j%4?warm:chalk,F.rubber,9)
  b.tube(pt(j,.514,1.492),pt(j+1,.514,1.492),.031,metal,F.steel,5)
 }
 b.cyl(0,.117,0,1.353,.212,0x291e16,F.grate,14)
 b.box(0,.32,.402,1.979,.226,.376,chalk,F.paint)
 b.cyl(1.419,1.332,0,.04,1.965,metal,F.silver,8)
 b.cyl(1.419,2.183,0,.144,.196,0xff361e,F.led,8)
 b.cyl(1.419,2.29,0,.158,.03,coal,F.silver,9)
 return b
}
function stretcher(){
 const b=new Batch()
 b.box(0,.034,0,.968,.086,1.227,coal,F.grate)
 for(const side of [-1,1]){
  b.box(side*.483,.184,0,.078,.244,1.296,warm,F.paint)
  b.box(0,.084,side*.598,1.032,.148,.121,hotYellow,F.paint)
  for(const u of [-1,1]){
   const x=side*.458,z=u*.565
   b.tube([x,.06,z],[x,.732,z],.025,metal,F.steel,6)
   b.tube([x,.733,z],[0,2.221,0],.016,hotYellow,F.paint,6)
  }
  b.box(0,.715,side*.561,.917,.048,.057,hotYellow,F.paint)
  b.box(side*.468,.728,0,.043,.051,1.177,metal,F.steel)
 }
 b.cyl(0,2.206,0,.087,.194,warm,F.silver,8)
 return b
}
const hotYellow=0xf9bd07
const bright=0xffb719,blue=0x32daff,eye=0xff324d,ivory=0xe6e9ea,matt=0x252b34



function scanner(){
 const b=new Batch()
 b.oval(0,0,.113,.513,.237,.814,ivory,F.steel,10,6)
 b.oval(0,-.017,.119,.523,.111,.826,0x121f2e,F.rubber,12,6)
 b.box(0,.091,-.591,.632,.227,.371,matt,F.steel)
 b.box(0,.11,-.789,.511,.111,.071,eye,F.led)
 for(const s of [-1,1]){
  b.box(s*.49,.157,.614,.093,.345,.573,ivory,F.paint)
  b.box(s*.49,.35,.685,.107,.059,.421,blue,F.led)
  for(const t of [-1,1]){
   const u=s*.912,z=t*.637
   b.beam([s*.286,0,z*.411],[u,.141,z],.146,0x999fa5,F.steel)
   b.ring([u,.134,z],.469,.051,0x313b49,F.steel,15)
   b.ring([u,.093,z],.47,.021,s<0?eye:blue,F.illumine,14)
   b.cyl(u,.144,z,.116,.146,matt,F.steel,7)
   b.cyl(u,.233,z,.056,.057,bright,F.led,6)
   b.cyl(u,.131,z,.41,.04,0x56717e,F.rotor,12)
  }
  b.tube([s*.251,-.126,.37],[s*.444,-.387,.22],.048,matt,F.steel,5)
  b.box(s*.446,-.411,.231,.096,.087,.616,0x142032,F.steel)
 }
 b.oval(0,-.29,-.441,.266,.251,.247,0x112131,F.glass,9,6)
 b.tube([0,-.291,-.563],[0,-.413,-.741],.141,eye,F.led,8)
 return b
}


const ink=0x121924,cyan=0x45eff7,lime=0xbaff2b,amber=0xff9436
function ribbon(dye:number){
 const b=new Batch()
 for(const s of [-1,1]){
  b.beam([s*.693,.011,.331],[0,.011,-.141],.157,0x233543,F.dark,.011)
  b.beam([s*.693,.021,.317],[0,.021,-.156],.105,dye,F.led,.01)
  b.beam([s*.284,.019,-.161],[0,.019,-.346],.067,dye,F.strip,.012)
 }
 return b
}
function halo(dye:number){
 const b=new Batch()
 for(const k of [0,1,2,3]){
  const start=k*TAU/4+.079
  b.ring([0,.022,0],1.,.021,dye,F.illumine,14,false,start,start+1.355)
  b.ring([0,.014,0],.95,.007,ivory,F.led,14,false,start,start+1.355)
 }
 for(let i=0;i<20;i++){
  const a=i*TAU/20
  b.place(sin(a)*.883,.011,cos(a)*.883,-a,()=>{
   b.box(0,.016,0,i%5?.011:.021,.016,i%5?.074:.173,dye,F.led)
  })
 }
 return b
}
function course(dye:number,finish:boolean){
 const b=new Batch()
 for(const s of [-1,1]){
  const x=s*5.
  b.cyl(x,.25,0,.299,.5,ink,F.steel,10,.172)
  b.cyl(x,.425,0,.241,.103,dye,F.led,10,.206)
  b.box(x,2.865,0,.14,5.73,.279,ink,F.steel)
  b.box(x-s*.085,2.89,0,.067,5.31,.268,dye,F.led)
  for(const z of [-.161,.161]){
   for(let j=0;j<5;j++)b.beam([x,1.6+j*.358,z],[x-s*.232,1.766+j*.358,z],.072,dye,F.led)
   b.box(x,4.47,z,.093,1.655,.025,dye,F.illumine)
   b.beam([x,5.51,z],[s*4.008,6.241,z],.138,dye,F.led)
  }
  b.beam([x,5.23,0],[s*3.72,6.21,0],.166,ink,F.steel)
 }
 b.box(0,6.26,0,10.18,.223,.41,ink,F.silver)
 for(const z of [-.228,.228]){
  b.box(0,6.23,z,10.18,.064,.038,dye,F.led)
  b.box(0,6.521,z,2.86,.573,.086,ink,F.dark)
  const front=z+Math.sign(z)*.054
  for(let n=0;n<3;n++)for(let j=0;j<13;j++)b.box((j-6)*.19,6.52+.169*(n-1),front,.188,.172,.013,
    (j+n)%2?ink:finish?ivory:dye,(j+n)%2?F.dark:F.led)
 }
 return b
}
function parking(){
 const b=new Batch()
 for(const s of [-1,1]){
  b.box(s*1.69,.022,0,.126,.021,7.5,amber,F.illumine)
  for(let k=0;k<9;k++)b.box(s*(.13+.17*k),.022,s*3.715,.114,.018,.117,amber,F.illumine)
  for(let k=0;k<3;k++)b.beam([s*.81,.037,.031+k*.374],[0,.037,-.412+k*.374],.132,amber,F.led,.021)
 }
 return b
}
function port(){
 const b=new Batch()
 b.box(0,.718,0,1.213,1.376,.915,matt,F.flute)
 b.box(0,1.358,0,1.276,.118,.97,bright,F.steel)
 b.box(0,.334,0,1.281,.088,.941,bright,F.paint)
 b.box(0,1.572,0,.684,.308,.48,ink,F.steel)
 for(const s of [-1,1]){
  b.box(s*.542,.748,0,.061,1.28,.944,0x697785,F.steel)
  b.box(s*.228,1.571,0,.042,.331,.492,bright,F.led)
  b.box(0,.829,.481*s,.922,.563,.044,0x0a1522,F.darkGlass)
  b.box(0,.781,.514*s,.712,.347,.033,blue,F.screen)
  b.box(0,.479,.496*s,.947,.044,.043,bright,F.led)
 }
 b.ring([0,1.764,0],.76,.013,bright,F.led,32)
 b.ring([0,.118,0],3.733,.031,bright,F.illumine,54)
 return b
}
function jump(){
 const b=new Batch(),h=7.04,w=2.762,y=3.021
 b.quad([-w,.033,h],[w,.033,h],[w,y+.033,-h],[-w,y+.033,-h],0x25313e,F.grate,[0,0,9,18])
 b.box(0,y*.5,-h,2*w,y,.166,ink,F.steel)
 for(const s of [-1,1]){
  const x=w*s
  b.beam([x,.063,h],[x,y+.063,-h],.157,amber,F.led)
  b.beam([x,.089,h],[x,.089,-h],.172,ink,F.dark)
  for(let j=0;j<7;j++){
   const z=h-(j+1)*h*2/7,f=y*(j+1)/7
   b.box(x,(f+.069)*.5,z,.165,f+.081,.188,ink,F.silver)
   b.beam([x,.092,z+h*2/7],[x,f,z],.109,metal,F.steel)
  }
  for(let j=0;j<5;j++){
   const z=h-1.991-2.548*j,rise=(h-z)*y/(2*h)
   b.beam([0,rise+.323,z-1.027],[s*2.01,rise+.102,z],.306,cyan,F.led,.056)
   b.beam([0,rise+.441,z-1.595],[s*2.01,rise+.219,z-.568],.13,metal,F.silver,.044)
  }
 }
 return b
}


function post(tint:number,cone=false){
 const b=new Batch()
 if(cone){
  b.box(0,.048,0,.433,.086,.428,ink,F.rubber)
  b.cyl(0,.376,0,.173,.642,tint,F.paint,12,.057)
  b.cyl(0,.396,0,.127,.126,ivory,F.led,12,.104)
  b.cyl(0,.719,0,.062,.04,tint,F.led,12)
 }else{
  b.cyl(0,1.42,0,.044,2.81,ink,F.silver,12)
  b.cyl(0,.24,0,.136,.432,ink,F.dark,14,.089)
  b.box(0,2.17,0,.295,1.722,.087,tint,F.illumine)
  b.box(0,2.17,0,.195,1.505,.103,ink,F.dark)
  for(let j=0;j<5;j++)b.box(0,1.77+j*.224,0,.143,.06,.114,tint,F.led)
 }
 return b
}
const rope=new Batch()
rope.cyl(0,0,0,.022,1.,0x313139,F.steel,12)
store(Prop.cable,rope)
store(Prop.destination,halo(lime))
store(Prop.chevron,ribbon(cyan))
store(Prop.gate,course(cyan,false))
store(Prop.parkway,course(amber,false))
store(Prop.launch,jump())
store(Prop.buoyL,racingBuoy(-1))
store(Prop.buoyR,racingBuoy(1))
store(Prop.raft,raft())
store(Prop.basket,stretcher())
store(Prop.scanner,scanner())
store(Prop.evidence,port())
store(Prop.bay,parking())
store(Prop.police,halo(eye))
store(Prop.portable,post(amber,true))
store(Prop.pennant,post(cyan))
store(Prop.final,course(lime,true))
store(Prop.soar,course(0xdf4bff,false))
store(Prop.stop,post(amber))
store(Prop.signal,halo(amber))
store(Prop.orange,ribbon(amber))
store(Prop.flag,post(lime))
if(wrote.size!==Object.keys(Prop).length)throw Error('Missing prop')
console.log(wrote.size,'sets written')
