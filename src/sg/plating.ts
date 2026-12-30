import {Batch,S} from '../geometry'
import {RNG,cos,sin,TAU} from '../math'
import {lathe,pipe,sculpt} from './loft'

// Local metres. The same fourteen menu items turn up in the two halls,
// the open-air counters and the shore. Keep a clear gap between servings.
const rice=244,glaze=245,toast=246,fresh=247
const porcelain=0xe8e4d1,jade=0x116c68,chilli=0xab2916,yolk=0xe59c1b,pearl=0xe6cf9c
function plate(b:Batch,col:number,w=.176,ratio=.83){
 lathe(b,[0,0,0],[[0,w*.54],[.008,w*.58],[.017,w*.911],[.03,w],[.034,w*.987,porcelain],[.033,w*.967,col],[.017,w*.76]],22,col,S.enamel,0,TAU,ratio)
 b.cyl(0,.011,0,w*.755*ratio,.013,col,S.enamel,21)
 // Fill the oval between the well and the edge of the serving area.
 b.oval(0,.014,0,w*.80,.006,w*.786*ratio,col,S.enamel,20,3)
}
function bowl(b:Batch,x:number,z:number,h:number,w:number,c:number,sauce:number){
 lathe(b,[x,.017,z],[[0,w*.56],[h*.47,w*.76],[h,w],[h+.002,w*.907,porcelain],[h*.79,w*.824]],14,c,S.porcelain)
 b.cyl(x,.016+h*.841,z,w*.85,.004,sauce,glaze,14)
}
function cucumber(b:Batch,x:number,z:number,n=3){
 for(let i=0;i<n;i++){
  const a=x+.0186*i,h=.03+.0059*i
  z+=.00253*sin(i*3.82)
  b.cyl(a,h,z,.021,.011,0x396027,fresh,16)
  b.cyl(a,h+.005,z,.0186,.004,0xc6d985,fresh,15)
  for(let j=-1;j<=1;j++)b.oval(a+j*.005,h+.007,z+j*.008,.0028,.001,.005,0xe5dea2,fresh,4,2)
 }
}
function coriander(b:Batch,x:number,h:number,z:number){
 for(let i=0;i<4;i++){
  const a=i*2.399,u=.025*cos(a),v=.02*sin(a)
  b.beam([x,h,z],[x+u,h+.012,z+v],.002,0x678c18,fresh)
  b.oval(x+u,h+.012,z+v,.011,.0024,.007,i%2?0x397216:0x61931a,fresh,6,2)
 }
}
function egg(b:Batch,x:number,h:number,z:number){
 b.oval(x,h,z,.023,.014,.03,0xf9efd2,rice,11,5)
 b.oval(x,h+.012,z+.003,.015,.005,.016,yolk,glaze,10,4)
}
function mound(b:Batch,x:number,z:number,c:number,r:RNG){
 const phase=r.range(0,TAU)
 const rim=(a:number)=>.071+.0016*sin(a*3+phase)+.0011*sin(7*a-phase)
 sculpt(b,(u,v)=>{
  const angle=TAU*u,t=v*Math.PI*.5,d=rim(angle)*Math.max(.003,cos(t))**.678
  return [x+d*cos(angle),.018+.075*sin(t),z+d*sin(angle)]
 },24,6,c,rice,true)
 for(let i=0;i<22;i++){
  const u=i*2.399,d=r.range(.004,.066)
  const h=.018+.075*Math.sqrt(1-(d/rim(u))**(2/.678))
  b.oval(x+d*cos(u),h,z+d*sin(u),.0038,.0022,.0025,i%2?0xffedc8:0xdbbc84,rice,4,2)
 }
}
function chicken(b:Batch,r:RNG){
 plate(b,0xc9a52c,.19,.816)
 b.oval(-.054,.021,0,.083,.006,.098,0x8c4719,glaze,17,3)
 mound(b,.069,.011,0xecd7a6,r)
 b.place(-.063,.024,.012,-.153,()=>{
  for(let i=-2;i<=2;i++){
   const z=i*.026+r.range(-.002,.002),w=.066-.0064*Math.abs(i)+r.range(-.004,.004)
   const h=.029+r.range(-.005,.005)
   b.place(r.range(-.005,.005),0,z,r.range(-.133,.067),()=>{
    b.oval(0,h*.57,0,w,h*.746,.017,0xeac797,rice,10,4)
    b.oval(.002,h*1.14,-.002,w*.923,.008,.0155,i%2?0xc77d41:0xe1ab66,glaze,10,3)
   })
  }
  coriander(b,-.012,.048,.009)
 })
 cucumber(b,.019,-.077)
 bowl(b,-.079,-.094,.033,.034,porcelain,chilli)
}
function lemak(b:Batch,r:RNG){
 plate(b,0x146c64,.19,.836)
 b.oval(0,.021,0,.159,.005,.111,0x416020,fresh,18,3)
 mound(b,.046,.018,0xf1e8cf,r)
 b.oval(-.064,.044,.023,.061,.033,.038,0x803012,toast,10,5)
 b.oval(-.082,.047,.058,.026,.029,.046,0xb1531f,toast,8,4)
 egg(b,-.088,.04,-.046)
 b.oval(.04,.031,-.076,.038,.013,.022,0x9e1d0b,glaze,8,3)
 for(let i=0;i<10;i++){
  b.oval(.111+r.range(-.014,.013),.032+r.range(0,.009),-.065+i*.007,.007,.005,.004,i%2?0x893d1d:0x9d5220,toast,5,3)
  const z=-.052+r.range(-.026,.013)
  b.beam([-.034,.033,z],[.002,.038,z+r.range(-.019,.019)],.0034,i%2?0x965c2f:0xac7b41,toast)
 }
 cucumber(b,.008,.097)
}
function laksa(b:Batch,r:RNG){
 plate(b,0xc9d6c4,.154,.98)
 bowl(b,0,0,.101,.132,jade,0xd06b27)
 for(let i=0;i<11;i++){
  const q=i*2.399,d=r.range(.034,.089)
  pipe(b,t=>[d*cos(q+t*1.957),.104+sin(t*5.29+q)*.004,d*sin(q+t*1.957)],7,.0029,i%3?0xf9d8ad:0xf2a865,rice,4)
 }
 for(const x of [-.034,.033]){
  const z=x<0?.028:-.022
  pipe(b,t=>[x+.026*cos(t*4.77),.107+.011*sin(t*3.14),z+.024*sin(t*4.77)],11,t=>.005+.009*sin(2.572*t),0xff7940,glaze,6)
  b.oval(x+.011,.109,z-.028,.013,.006,.009,0xbc441a,toast,6,3)
 }
 egg(b,.045,.108,.048)
 coriander(b,-.012,.116,-.014)
 b.oval(-.071,.105,-.022,.021,.007,.016,chilli,glaze,7,3)
 b.beam([-.065,.105,-.058],[-.131,.179,-.096],.015,porcelain,S.enamel,.007)
}
function satay(b:Batch,r:RNG){
 plate(b,0x496d21,.209,.759)
 for(let i=-2;i<=2;i++)b.place(.019*i-.045,0,0,i*.125,()=>{
  b.beam([0,.039,-.15],[0,.039,.107],.0045,0xb6874c,S.teak)
  for(let j=0;j<3;j++){
   const z=.041*j-.011
   const col=r.pick([0xb14d19,0x833211,0xc56823])
   b.oval(0,.042,z,.015,.017,.025,col,toast,7,4)
   b.oval(.003,.057,z+.005,.01,.003,.005,0x55301c,toast,5,2)
  }
 })
 bowl(b,.096,.014,.048,.057,porcelain,0xb46225)
 cucumber(b,.051,-.077)
 for(let j=0;j<3;j++)b.oval(.049+.023*j,.036,.094,.017,.013,.012,j%2?0xc979ac:0xead2d1,fresh,6,3)
}

function prata(b:Batch,r:RNG){
 plate(b,0xe6cc98,.187)
 for(let i=0;i<3;i++){
  const h=.028+i*.013
  b.place(.031,0,.006,.43*i,()=>{
   b.cyl(0,h,0,.101,.014,i%2?0xb77135:0xdd9a51,toast,17,.103)
   for(let j=0;j<6;j++){
    const a=TAU*j/6,d=r.range(.043,.082)
    b.oval(d*cos(a),h+.006,d*sin(a),.019,.004,.011,j%3?0x975023:0xeec57e,toast,6,3)
   }
  })
 }
 bowl(b,-.11,.003,.055,.055,0xf2e4c2,0xa43910)
 coriander(b,-.114,.066,.006)
}
function toastSet(b:Batch){
 plate(b,0x82afa2,.212,.747)
 for(const s of [-1,1])b.place(-.064,0,s*.051,s*.068,()=>{
  const tint=[0xbb6834,0xe3ab50,0x94932d,0xffdd7a,0xbd7432]
  let lo=.021
  for(let k=0;k<tint.length;k++){
   const h=[.019,.007,.008,.007,.023][k]
   b.box(0,lo+h*.5,0,.157-.004*(k%4),h,.085,tint[k],k===2?glaze:toast)
   lo+=h
  }
  for(let j=-1;j<=1;j++)b.box(j*.037,lo,0,.008,.002,.072,0x884017,toast,.237)
 })
 b.place(.097,0,.006,.221,()=>{
  lathe(b,[0,0,0],[[.02,.033],[.031,.043],[.10,.054],[.105,.051,0x296357],[.106,.047,porcelain],[.089,.044]],16,porcelain,S.enamel)
  b.cyl(0,.093,0,.045,.004,0x35180c,glaze,17)
  b.cyl(0,.095,0,.04,.002,0x62270d,glaze,18)
  pipe(b,t=>[.046+.029*sin(t*Math.PI),.062+.024*cos(t*Math.PI),0],10,.005,porcelain,S.porcelain,5)
 })
}
function chendol(b:Batch,r:RNG){
 plate(b,jade,.129,.993)
 bowl(b,0,0,.087,.101,porcelain,0x9a643c)
 b.oval(0,.094,0,.089,.086,.09,0xede1cd,rice,15,9)
 for(let i=0;i<13;i++){
  const a=i*2.399,d=r.range(.027,.081),x=d*cos(a),z=d*sin(a)
  const y=.097+Math.sqrt(.089**2-d*d)
  if(i%3)b.oval(x,y,z,.008,.007,.005,i%2?0x873733:0x753425,glaze,5,3)
  else pipe(b,t=>[x+.013*sin(t*6),y+.003*cos(t*3.14),z+t*.037-.016],6,.004,0x629728,glaze,4)
 }
 for(let i=0;i<4;i++)pipe(b,t=>{
  const a=i*1.52+t*.46,s=t*1.22
  return [.089*cos(a)*sin(s),.095+.087*cos(s),.089*sin(a)*sin(s)]
 },8,t=>.006-.002*t,0x93511b,glaze,4)
 b.beam([.06,.127,0],[.101,.23,.006],.011,0xc0b1a7,S.railSteel,.004)
}
function buns(b:Batch,r:RNG){
 plate(b,0xeee6bd)
 for(const s of [-1,1]){
  const x=.067*s
  b.oval(x,.039,0,.065,.023,.075,0xae5a21,toast,10,5)
  b.oval(x,.058,0,.062,.009,.073,0x989328,glaze,10,4)
  b.oval(x,.068,0,.067,.041,.077,0xbd5916,toast,12,6)
  for(let j=0;j<7;j++){
   const u=r.range(-.03,.03),v=r.range(-.046,.046)
   b.oval(x+u,.068+.041*Math.sqrt(1-(u/.067)**2-(v/.077)**2),v,.003,.002,.004,0xf7d6ab,rice,4,2)
  }
 }
}
export function stallDish(b:Batch,id:number,x:number,y:number,z:number,r:RNG){
 // The layout has a separate seed from the serving. Vary garnishes and
 // orientation without changing customers, door positions or menu order.
 const garnish=new RNG((x*313123)^(z*93511)^r.seed^0x17ac1)
 b.place(x,y,z,garnish.range(-.108,.108),()=>{
  switch(id){
   case 0:laksa(b,garnish);break
   case 1:prata(b,garnish);break
   case 2:toastSet(b);break
   case 3:chicken(b,garnish);break
   case 4:chendol(b,garnish);break
   case 5:satay(b,r);break
   case 6:lemak(b,garnish);break
   case 7:buns(b,r);break
  }
 })
}
export function hallDish(b:Batch,x:number,y:number,z:number,id:number,r:RNG){
 b.place(x,y,z,0,()=>{
  if(id===3){lemak(b,new RNG(r.seed^(x*3427)));return}
  if(id===2){
   plate(b,0xc9d7b9,.108,.997)
   b.cyl(0,.121,0,.057,.207,0xc8ca6d,glaze,15,.068)
   b.cyl(0,.225,0,.071,.011,0xdfd797,rice,15)
   b.cyl(0,.23,0,.064,.006,pearl,glaze,16)
   b.beam([.024,.211,0],[.068,.327,.013],.007,0xa8422b,S.enamel)
   b.oval(-.048,.231,.004,.032,.014,.029,0x79a635,fresh,10,5)
   b.oval(-.048,.238,.004,.029,.009,.026,0xbac153,fresh,10,4)
   return
  }
  plate(b,id===1?0x91b179:id===5?0x2c6484:porcelain)
  if(id===0){
   for(let i=-1;i<=1;i++)b.place(i*.083,.02,0,i*.079,()=>{
    for(let k=0;k<9;k++)b.box(0,.006+.011*k,0,.077,.0111,.121,
     [0xbf373a,0xf0dc9e,0x72a963,0xe6d995,0xbd618b,0xedd9b9,0x669a80,0xf4e0ce,0xd54935][k],glaze)
   })
  }else if(id===1){
   for(let k=-1;k<=1;k++){
    const d=.063*k
    b.oval(0,.029,d,.134,.014,.033,k===1?0x406227:0x244e24,fresh,10,4)
    b.oval(.002,.042,d,.1,.015,.024,k?0xcf5220:0xbc3914,toast,10,5)
    for(const s of [-1,1])b.box(.114*s,.039,d,.003,.006,.061,0xbd9954,S.teak)
   }
  }else if(id===4){
   for(let k=0;k<5;k++){
    const u=.084*sin(TAU*k/5),v=.077*cos(TAU*k/5)
    b.cyl(u,.043,v,.034,.045,0xeee8d2,rice,13,.044)
    b.cyl(u,.065,v,.039,.006,0xd3ccb0,rice,14)
    b.oval(u,.071,v,.027,.008,.024,r.pick([0x965634,0x773e19]),glaze,7,4)
   }
   b.oval(0,.033,0,.024,.016,.021,chilli,glaze,8,3)
  }else{
   b.oval(0,.026,0,.142,.01,.098,0x952c11,glaze,14,5)
   b.oval(0,.068,0,.087,.046,.064,0xd6461b,glaze,13,7)
   for(const s of [-1,1]){
    for(let k=0;k<4;k++){
     const a=.045*k-.083
     b.beam([.047*s,.062,a*.56],[.12*s,.068,a],.018,0xe6722c,toast)
     b.beam([.12*s,.068,a],[.141*s,.042,a+.017],.014,0xad3112,toast)
    }
    b.oval(s*.109,.065,-.052,.041,.031,.024,0xb91c0c,glaze,9,4)
   }
   coriander(b,-.015,.114,0)
  }
 })
}
