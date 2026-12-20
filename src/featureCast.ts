import {Batch,S,V,unpack} from './geometry'
import {material as M} from './seams'
import {portrait} from './portrait'
import {cos,sin,TAU} from './math'

export type Performer='fei'|'adi'|'lan'|'trumpet'|'piano'|'director'
export const skin:Record<Performer,number>={fei:0xf4b687,adi:0xb46945,lan:0xd98f65,trumpet:0x895039,piano:0xe0a179,director:0xb07a53}
const cream=0xffe3b9,black=0x201422,gold=0xf7bd57,ruby=0xbe1133
export function likeness(role:Performer){
 const diva=role==='lan',driver=role==='adi',jade=role==='fei',femme=diva||jade||role==='piano'
 const b=portrait({level:2,player:true,style:diva||jade?2:femme?7:0,femme,fight:false,design:30,top:1})
 const dark=driver?0x211619:0x261622
 const palette=[0xffeac5,0xd49c5e,jade?0xefc049:diva?0x671753:0x404142,0x1e1a31,0x212033,black,dark,skin[role],femme?0xb0183c:0x863c2c,0x15503c]
 if(driver||role==='trumpet'||role==='director'){
  // Aviator frames, tortoiseshell earpieces and a swept quiff.
  for(const s of [-1,1]){
   b.ring([s*.042,.104,-.113],.036,.004,gold,M.metal,20,true,0,TAU,.718)
   b.oval(s*.042,.104,-.113,.036,.025,.005,0x171521,M.glass,15,7)
   b.beam([s*.078,.108,-.112],[s*.093,.098,.012],.0047,gold,M.metal)
   b.beam([s*.023,.119,-.119],[s*.044,.12,-.119],.0018,0xffc981,M.metal)
   b.tube([s*.002,.055,-.104],[s*.034,.05,-.094],.005,black,M.hair,7,.002)
  }
  b.beam([-.013,.111,-.112],[.013,.111,-.112],.0046,gold,M.metal)
  b.oval(.021,.215,-.055,.096,.046,.073,dark,M.hair,15,9)
  for(let j=0;j<8;j++){
   const y=.179+j*.008
   b.tube([-.072,y,.014],[-.101,y+.023,-.044],.018,dark,M.hair,7)
   b.tube([-.101,y+.023,-.044],[-.05,y+.029,-.106],.018,dark,M.hair,8,.006)
  }
 }else{
  b.oval(-.011,.248,.062,.097,.083,.106,dark,M.hair,22,14)
  if(diva){
   b.oval(.077,.189,.016,.035,.071,.059,dark,M.hair,20,12)
   b.oval(-.03,.219,-.052,.073,.033,.058,dark,M.hair,18,9)
  }
  for(let k=0;k<11;k++){
   const t=k/10*2.49-.5
   b.oval(.092*cos(t)-.012,.286,.057+.095*sin(t),.008,.009,.009,cream,M.metal,8,4)
  }
  for(const s of [-1,1]){
   b.beam([s*.093,.06,-.004],[s*.104,.017,.001],.0033,gold,M.metal)
   b.oval(s*.102,.015,.002,.01,.016,.01,jade?0x0fc78f:cream,M.metal,10,6)
  }
  if(diva){
   for(let j=0;j<7;j++){
    const a=j*TAU/7
    b.oval(.083+.023*cos(a),.216+.021*sin(a),-.092,.017,.022,.011,j%2?0xe04a81:0xb8194a,M.textile,13,8)
   }
   b.oval(.083,.216,-.109,.011,.011,.008,cream,M.metal,9,6)
  }
  for(let j=0;j<6;j++){
   const a=j*TAU/6
   b.oval(-.101,.158+.025*cos(a),.051+.025*sin(a),.016,.021,.018,diva?0xc93298:ruby,M.textile,10,6)
  }
  b.oval(-.123,.16,.049,.012,.012,.012,gold,M.metal)
 }
 const data=b.pack(true),v=data.tags
 for(let i=0;i<v.length;i+=4){
  if(v[i]===0&&v[i+1]===1&&v[i+2]<10){
   const ink=palette[v[i+2]]
   v[i]=ink>>16;v[i+1]=ink>>8&255;v[i+2]=ink&255
  }
  const k=v[i+3]
  v[i+3]=k===M.face||k===M.cheek?S.skin:k===M.glass?S.window:k===M.metal?S.chrome:k===M.eye||k===M.iris?S.eye:S.cloth
 }
 return unpack(data)
}

export function atWheel(role:'adi'|'fei'){
 const b=new Batch(),jade=role==='fei',coat=jade?0x006050:0xf7eed8,trim=jade?0xd6ae5e:ruby
 b.oval(0,-.171,.013,.196,.246,.112,coat,S.cloth,22,12)
 b.cyl(0,.011,0,.059,.124,skin[role],S.skin,14)
 b.cyl(0,-.013,0,.084,.045,trim,S.cloth,14,.074)
 b.beam([0,-.011,-.067],[0,-.272,-.102],.012,trim,S.cloth)
 for(const s of [-1,1]){
  const shoulder:V=[s*.151,-.048,0],elbow:V=[s*.201,-.172,-.142],wrist:V=[s*.178,.004,-.336]
  b.oval(...shoulder,.079,.083,.081,coat,S.cloth,11,7)
  b.tube(shoulder,elbow,.079,coat,S.cloth,12,.059)
  b.oval(...elbow,.066,.064,.067,coat,S.cloth,12,8)
  b.tube(elbow,wrist,.064,coat,S.cloth,12,.038)
  b.tube([s*.222,-.015,.012],[s*.256,-.151,-.123],.011,trim,S.cloth,8)
  b.tube([s*.254,-.151,-.123],[s*.217,-.012,-.322],.008,trim,S.cloth,7)
  b.oval(...wrist,.039,.061,.042,jade?skin.fei:0x40261a,jade?S.skin:S.cloth,12,7)
  for(let i=0;i<4;i++)b.oval(s*.18,i*.014-.016,-.371,.029,.007,.012,jade?skin.fei:0x512e19,S.cloth,7,4)
  if(jade){
   for(let j=0;j<6;j++){
    const a=j*TAU/6
    b.oval(s*.178+.019*sin(a),-.129+.018*cos(a),-.036,.012,.011,.011,0xffe8a3,S.cloth,7,4)
   }
  }else b.beam([s*.166,.021,.045],[s*.096,-.308,-.094],.046,0x241c25,S.rubber)
 }
 if(!jade)for(let j=0;j<3;j++)b.box(0,-.069-j*.019,.124,.277,.009,.008,j===1?0xf3c555:ruby,S.cloth)
 return b.geometry(true)
}
