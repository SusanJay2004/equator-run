import {Batch,S,unpack,V,between} from './geometry'
import {face} from './portrait'
import {tailor,rope} from './seams'
import {chairX,driverX,parkedChair} from './rattan'
import {sin,cos,TAU} from './math'

const hair=0x231824,sole=0xf9e7c1,heel=0x614639,pearl=0xffefce
const brass=0xf2bd62,belt=0x422d26
export const leather=0x5f3722,coral=0xe25929,turquoise=0x078181
const complexion=(mate:boolean)=>mate?0xd78e59:0xe2a175
const sides=[-1,1]
export const headAt=(mate:boolean):V=>mate?[chairX,1.008,.097]:[driverX,1.365,.023]
export const shoulder=(mate:boolean,s:number):V=>mate?[chairX+.164*s,.936,.124]:[driverX+.153*s,1.293,.063]
export function features(mate:boolean){
 const b=new Batch()
 face(b,{top:2,level:2,style:1,femme:true,player:true,fight:false,design:mate?28:2})
 const data=b.pack(),a=data.tags
 for(let i=0;i<a.length;i+=4){
  if(!a[i]&&a[i+1]===1&&a[i+2]<10){
   const c=a[i+2]===6?hair:a[i+2]===7?complexion(mate):mate?0xab3834:0xbc5047
   a[i]=(c>>16)&255;a[i+1]=(c>>8)&255;a[i+2]=c&255
  }
  const n=a[i+3]
  a[i+3]=n===4?S.chrome:n===1?S.skin:n===5||n===6||n===13?S.eye:S.cloth
 }
 return unpack(data)
}
export function halfHelmet(b:Batch,mate:boolean,high=true){
 const shell=mate?0xffb327:pearl,r=high?26:10
 // Open face shell, cut high above the brow and low at the nape.
 const spot=(a:number,f:number):V=>{
  const low=.195-.226*(1-cos(a))*.5-.081*sin(a)**2
  const t=(low-.123)/.16
  const u=Math.asin(Math.max(-.88,t))
  const v=u+(Math.PI*.5-u)*f
  return [.135*sin(a)*cos(v),.123+.16*sin(v),.008-.145*cos(a)*cos(v)]
 }
 for(let i=0;i<r;i++){
  const a=TAU*i/r,d=TAU*(i+1)/r
  b.beam(spot(a,0),spot(d,0),.012,belt,S.cloth)
  if(high)b.beam(spot(a,.057),spot(d,.057),.0067,brass,S.chrome)
  const h=high?11:5
  for(let j=0;j<h;j++)b.quad(spot(a,j/h),spot(a,(j+1)/h),spot(d,(j+1)/h),spot(d,j/h),i===r/2||i===r/2-1?mate?pearl:turquoise:shell,S.paint)
 }
 b.oval(0,.176,-.117,.118,.016,.075,shell,S.paint,r,6)
 b.oval(0,.168,-.113,.116,.008,.069,belt,S.rubber,r,4)
 b.oval(0,.107,.048,.112,.124,.094,hair,S.cloth,12)
 b.oval(.028,.164,-.089,.062,.026,.021,hair,S.cloth,12)
 for(const s of sides){
  b.oval(s*.082,.112,-.036,.019,.075,.034,hair,S.cloth,9)
  b.oval(s*.103,.085,.006,.024,.056,.076,leather,S.cloth,12)
  b.tube([s*.115,.109,-.017],[s*.141,.109,-.017],.027,brass,S.chrome,12)
  b.tube([s*.142,.109,-.017],[s*.145,.109,-.017],.019,turquoise,S.paint,14)
  rope(b,[[s*.117,.104,-.018],[s*.095,.049,-.035],[s*.058,.001,-.04],[0,-.016,-.043]],.008,belt,S.rubber)
  if(mate)b.oval(.064*s,.013,.079,.063,.101,.067,hair,S.cloth,10)
 }
 b.box(-.045,-.004,-.04,.027,.022,.015,brass,S.chrome)
}
export function tail(b:Batch){
 b.oval(0,.005,.011,.046,.042,.053,hair,S.cloth)
 b.tube([0,.017,.056],[0,.011,.092],.031,coral,S.silk,12)
 for(let j=-2;j<=2;j++){
  const tone=j===1?0x43303b:j%2?hair:0x331d2a
  const v=(t:number):V=>[j*.014+.042*t*t,-.012+.051*sin(4*t)-.27*t*t+j*.011*t,.071+t*.185]
  for(let k=0;k<6;k++)b.tube(v(k/6),v((k+1)/6),.018-k*.0013,tone,S.cloth,7,k===5?.001:.021-k*.002)
 }
}
export function seatedTraveller(b:Batch,mate:boolean){
 const shirt=mate?turquoise:coral,pants=mate?0xf2dbae:0x293955,skin=complexion(mate)
 const [x,y,z]=headAt(mate)
 b.place(x,y,z,0,()=>{
  const h=mate?.024:.08
  b.cyl(0,-.027,0,.056,.115,skin,S.skin,12)
  b.cyl(0,-.045,.007,.097,.042,pearl,S.cloth,17,.073)
  b.cyl(0,-.032,.005,.083,.012,shirt,S.cloth,17,.075)
  tailor(b,[
   [-.474,.146,.131,.055+h],[-.412,.179,.132,.045+h],
   [-.339,.154,.101,.046+h],[-.247,.147,.101,.024+h*.78],
   [-.174,.172,.117,.007+h*.41],[-.105,.192,.121,.015+h*.35],
   [-.064,.184,.097,.018+h*.297],[-.032,.111,.079,.022],
   [-.029,.067,.071,.016]
  ],shirt,S.cloth,19,true)
  tailor(b,[[-.464,.175,.129,.054+h],[-.439,.18,.132,.055+h],[-.428,.174,.133,.055+h]],belt,S.cloth,16)
  for(const s of sides){
   b.tri([s*.133,-.046,-.019],[s*.032,-.155,-.104],[s*.041,-.032,-.068],mate?0x6ec1ae:0xff9b53,S.cloth)
   b.tri([s*.049,-.043,.087],[s*.132,-.081,.101],[0,-.032,.105],pearl,S.cloth)
   b.beam([s*.045,-.041,.094],[s*.122,-.083,.101],.009,shirt,S.cloth)
  }
  for(let i=0;i<4;i++)b.oval(0,-.12-i*.063,-.101+i*.008+.36*h,.005,.006,.007,pearl,S.chrome,6)
  b.oval(0,-.449,.069+h,.176,.109,.146,pants,S.cloth,14,9)
 })
 for(const s of sides){
  const hip:V=[x+s*.094,y-.441,z+.127]
  const knee:V=mate?[x+s*.135,.742,-.178]:[x+s*.147,.751,-.181]
  const heelAt:V=mate?[x+s*.117,.435,-.386]:[x+s*.138,.351,-.022]
  b.tube(hip,knee,.102,pants,S.cloth,14,.075)
  b.oval(...knee,.077,.082,.084,pants,S.cloth,12)
  b.tube(knee,heelAt,.073,pants,S.cloth,12,.054)
  b.tube(between(heelAt,knee,.061),between(heelAt,knee,.14),.062,pants,S.cloth,12)
  b.cyl(...heelAt,.043,.115,pearl,S.cloth,9)
  b.place(...heelAt,.101*s,()=>{
   b.oval(0,-.032,-.06,.064,.053,.129,sole,S.cloth,12)
   b.oval(0,-.067,-.061,.065,.022,.129,heel,S.rubber,12)
   b.oval(0,.001,.011,.056,.053,.066,sole,S.cloth)
   for(let i=0;i<4;i++)b.beam([-.033,-.001,-.043-.015*i],[.034,.003,-.052-.015*i],.005,pearl,S.cloth)
  })
 }
 if(!mate){
  // A circular back patch with a stitched seven-petal motif.
  b.tube([x,y-.16,.154],[x,y-.16,.212],.081,pearl,S.cloth,24)
  b.tube([x,y-.16,.212],[x,y-.16,.215],.072,turquoise,S.cloth,24)
  for(let k=0;k<7;k++){
   const a=TAU*k/7
   b.oval(x+.043*sin(a),y-.16+.043*cos(a),.218,.015,.015,.004,pearl,S.cloth,8,4)
  }
  b.oval(x,y-.16,.221,.019,.019,.004,brass,S.cloth)
 }
}
export function forearm(b:Batch,mate:boolean,lower:boolean){
 if(!lower){
  const c=mate?turquoise:coral
  b.tube([0,0,0],[0,1,0],.063,c,S.cloth,13,.048)
  b.oval(0,.024,0,.062,.23,.063,c,S.cloth,13)
  b.oval(0,.961,0,.047,.197,.051,c,S.cloth,12)
  b.tube([0,.79,0],[0,.928,0],.054,mate?0x399c93:0xff8642,S.cloth,13,.057)
 }else{
  b.tube([0,0,0],[0,1,0],.048,complexion(mate),S.skin,13,.028)
  b.tube([0,.809,0],[0,.878,0],.034,mate?brass:leather,mate?S.chrome:S.cloth,14)
  for(let i=-1;i<=2;i++){
   b.oval((i-.5)*.015,1.031,-.021,.01,.138,.023,mate?complexion(mate):leather,mate?S.skin:S.cloth,7,4)
  }
  b.oval(0,1,0,.039,.187,.041,mate?complexion(mate):leather,mate?S.skin:S.cloth,12)
 }
}
export function cameraBox(b:Batch){
 b.box(0,0,0,.178,.11,.076,0x1f2024,S.rubber)
 b.box(0,.041,0,.182,.028,.081,0xc6c5ae,S.chrome)
 b.box(0,.063,.012,.055,.023,.051,leather,S.rubber)
 b.cyl(.057,.063,.006,.019,.017,pearl,S.chrome,14)
 b.tube([0,-.006,-.021],[0,-.006,-.119],.049,0x242433,S.chrome,20)
 b.tube([0,-.006,-.09],[0,-.006,-.115],.052,0xcbb590,S.chrome,20)
 b.tube([0,-.006,-.119],[0,-.006,-.123],.036,0x16486a,S.window,18)
 b.box(-.008,-.012,.041,.119,.069,.009,0x12353e,S.window)
}
export function remoteChair(color:number){
 const b=parkedChair(color)
 for(const mate of [false,true]){
  seatedTraveller(b,mate)
  const [x,y,z]=headAt(mate)
  b.place(x,y,z,0,()=>{
   b.oval(0,.092,-.023,.09,.117,.085,complexion(mate),S.skin,12)
   b.box(0,.099,-.099,.122,.014,.013,hair,S.cloth)
   halfHelmet(b,mate,false)
  })
  for(const s of sides){
   const top=shoulder(mate,s),elbow:V=[x+s*.206,y-.293,z-.151]
   b.tube(top,elbow,.063,mate?turquoise:coral,S.cloth,8,.051)
   b.tube(elbow,mate?[x+s*.083,y-.073,z-.214]:[x+s*.29,1.05,-.43],.04,complexion(mate),S.skin,9,.031)
  }
 }
 return b
}
