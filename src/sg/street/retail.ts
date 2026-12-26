import {seating,stoolOffset} from './seating'
import {F} from './finish'
import {PI,porcelain,brass,shade,black,type Kit} from './kit'
import {lamp,plate,pot,stack,tumbler,vase} from './objects'
import {stool,cushion} from './home'
import type {Piece} from './plan'
import {cos,sin,TAU} from '../../math'
import type {V} from '../../geometry'

function blooms(b:Kit,x:number,y:number,z:number,t:number){
 for(let i=0;i<6;i++){
  const r=t*(.387+.13*sin(i*3.768)),a=i*2.41,v=t*(.756+cos(i*4)*.213)
  const X=x+cos(a)*r,Z=z+sin(a)*r
  b.tube([x,y,z],[X,y+v,Z],.0028,0x415130,F.leaf,5)
  b.oval(X,y+v,Z,.029,.027,.026,i%3!==1?0xef9479:b.dye,F.linen,7,4)
 }
}
function bottle(b:Kit,x:number,y:number,z:number,h:number,c:number,i:number){
 const w=h*(.33+.167*(i%2))
 if(i%3){
  b.round(x,y+h*.366,z,w,h*.726,w*.744,.012,c,F.lacquer)
  b.box(x,y+h*.402,z+w*.377,w*.829,h*.338,.003,porcelain,F.paper)
  b.box(x,y+h*.414,z+w*.394,w*.541,h*.034,.002,b.ink,F.paper)
 }else{
  b.cyl(x,y+h*.366,z,w*.486,h*.732,c,F.ceramic,14)
  b.cyl(x,y+h*.372,z,w*.494,h*.37,b.wall,F.paper,14)
 }
 b.cyl(x,y+h*.785,z,w*.169,h*.121,b.metal,F.bronze,10)
 b.cyl(x,y+h*.902,z,w*.337,h*.219,i%2===0?b.ink:b.metal,F.chrome,14)
}
function shirt(b:Kit,x:number,y:number,z:number,c:number,i:number){
 b.place(x,y,z,i%4===0?-.29:-.057,()=>{
  b.ring([0,.008,0],.047,.006,b.metal,F.bronze,11,true,-.634,PI)
  for(const k of [-1,1]){
   b.tube([0,-.047,0],[k*.23,-.127,0],.01,b.wood,F.oak,6)
   b.tube([k*.181,-.169,0],[k*.279,i%2?-.486:-.746,.009],.089,c,F.linen,10,i%2?.071:.057)
   b.round(k*.278,i%2?-.488:-.745,.011,.129,.044,.139,.015,b.ink,F.linen)
  }
  b.round(0,-.459,0,.422,.673,.193,.086,c,F.linen)
  b.oval(0,-.138,0,.22,.067,.089,c,F.linen,12,5)
  b.tube([0,-.112,.023],[0,-.198,.041],.099,shade(c,.71),F.linen,12,.061)
  b.box(0,-.479,.097,.008,.561,.008,b.metal,F.chrome)
  b.box(.089,-.304,.099,.078,.009,.012,b.wall,F.linen)
  b.box(-.103,-.353,.1,.104,.105,.011,shade(c,.879),F.linen)
 })
}
function rail(b:Kit,w:number,h:number,d:number){
 const rise=h-.094
 for(const k of [-1,1])b.cyl(k*(w*.5-.047),rise*.5,0,.026,rise,b.metal,F.bronze,14)
 b.tube([-w*.5,rise,0],[w*.5,rise,0],.024,b.ink,F.chrome,14)
 b.box(0,.099,0,w,.197,d,b.wood,F.oak)
 const n=Math.max(3,Math.floor(w/.55)),pitch=w/n
 for(let i=0;i<n;i++){
  const x=pitch*(i+.5-n*.5)
  const c=b.r.pick([b.dye,0x886345,b.ink,b.wall,0xbf4e35,porcelain])
  shirt(b,x,rise-.026,0,c,i)
  for(let k=0;k<3+i%3;k++)b.round(x,.242+.083*k,.006,.413,.081,.411,.033,k%2?c:shade(b.dye,.71),F.linen)
 }
}
function books(b:Kit,y:number,z:number,w:number,h:number,front:boolean){
 const r=b.r
 let x=-w*.5
 while(x<w*.5-.072){
  const t=h*r.range(.64,.95)
  const d=.18+r.next()*.058
  if(front&&r.chance(.214)&&x<w*.5-.253){
   const width=t*.699
   b.box(x+width*.5,y+t*.5,z,width,t,.041,b.ink,F.paper)
   b.print(x+width*.5,y+t*.5,z+.022,width*.969,t*.987,r.pick([2,3,4,5,11]))
   x+=width+.016
   continue
  }
  const width=r.range(.03,.065)
  const c=r.pick([0xe5d1b5,0xb34730,b.ink,b.dye,0x2c6957,b.wall,0x865338,0x58677c,0xbe923e])
  b.box(x+width*.5,y+t*.5,z-d*.43,width,t,d,c,F.paper)
  b.box(x+width*.5,y+t*.797,z+d*.073,width*.916,.014,.003,b.metal,F.bronze)
  if(r.chance(.62))b.box(x+width*.5,y+t*.39,z+d*.073,width*.227,.082,.003,porcelain,F.paper)
  x+=width+.003
 }
}
function display(b:Kit,x:number,y:number,z:number,w:number,kind:number){
 const h=w*.622
 if(kind===0){
  b.round(x,y+.011,z,w*.884,.021,h*.653,.009,b.metal,F.chrome)
  b.round(x,y+.062+h*.5,z,w,.89*h,.041,.018,b.ink,F.lacquer)
  b.print(x,y+.061+h*.5,z+.022,w*.96,.853*h,6,false,true)
 }else if(kind===1){
  b.round(x,y+h*.5,z,.626*w,h,w*.59,.079*w,b.ink,F.lacquer)
  b.round(x,y+h*.5,z+w*.263,.561*w,h*.906,w*.127,.056*w,b.dye,F.linen)
  b.box(x,y+h*.842,z+w*.329,w*.211,.009,.01,b.light,F.led)
 }else{
  b.round(x,y+.126,z,.185,.259,.034,.016,b.ink,F.lacquer)
  b.print(x,y+.126,z+.018,.169,.224,6,false,true)
 }
}
function collection(b:Kit,y:number,z:number,w:number,level:number){
 const place=b.p.place
 const divide=(m:number,fn:(x:number,i:number,l:number)=>void)=>{
  const n=Math.max(1,Math.floor(w/m))
  for(let i=0;i<n;i++)fn(w*((i+.5)/n-.5),i,w/n)
 }
 if(place==='bookshop')return books(b,y,z,w,.33,level%2===0)
 if(place==='tech')return divide(level%2?.454:.777,(x,i,l)=>display(b,x,y,z,Math.min(.534,l*.821),level%2?(i%2)+1:0))
 if(place==='fashion')return divide(.428,(x,i)=>{
  for(let j=0;j<3+i%3;j++)b.round(x,y+.036+j*.067,z,.396,.069,.291,.027,b.r.pick([b.dye,b.ink,b.wall,porcelain]),F.linen)
 })
 if(place==='apothecary'||place==='restaurant'||place==='cafe'){
  const col=b.r.pick([0x8b5a26,0x4c6730,0xe5c882,b.dye,porcelain,b.ink])
  divide(.21,(x,i)=>{
   const c=i%6===0?b.ink:col,h=.182+(i%4)*.022
   if(i%4===2)b.box(x,y+.147,z,.164,.294,.126,shade(c,.861),F.paper)
   else bottle(b,x,y,z,h,c,i+level)
  })
 }else divide(.411,(x,i)=>{
  if(i%4===1)stack(b,x,y,z,3+level%3)
  else vase(b,x,y,z,b.r.range(.174,.328),b.r.pick([b.wall,b.ink,b.dye,b.wood]),i%3===1)
 })
}
function crockery(b:Kit,y:number,z:number,w:number,j:number){
 const n=Math.floor(w/.327)
 for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5)
  if((i+j)%7===0){
   pot(b,x,y,z,.296,true)
   continue
  }
  if((j===0||j===3)&&i%4){
   for(let k=0;k<4+i%5;k++)b.cyl(x,y+.014+.027*k,z,.096,.026,i%4===2?b.ink:porcelain,F.ceramic,16,.113)
  }else if(j%2){
   b.cyl(x,y+.127,z,.09,.249,warmJar(b,i),F.lacquer,16)
   b.cyl(x,y+.267,z,.091,.039,b.metal,F.bronze,16)
   b.box(x,y+.134,z+.088,.116,.131,.006,porcelain,F.paper)
   b.box(x,y+.164,z+.092,.086,.026,.005,b.ink,F.paper)
   b.box(x,y+.097,z+.092,.067,.006,.005,brass,F.bronze)
  }else{
   const c=i%5===0?b.dye:porcelain
   for(let k=0;k<3;k++){
    b.cyl(x,y+.045+k*.079,z,.061,.083,c,F.ceramic,14,.09)
    b.cyl(x,y+.081+k*.079,z,.086,.006,b.ink,F.plain,14)
    b.ring([x+.093,y+.055+k*.079,z],.028,.008,c,F.ceramic,9,true)
   }
  }
 }
}
function warmJar(b:Kit,i:number){return [0x71391b,0x805526,0x2f4131,b.dye,b.wood][i%5]}

function kitchen(b:Kit,w:number,d:number){
 b.box(0,.427,0,w,.854,d-.021,0x9e9e96,F.chrome)
 b.box(0,.876,0,w,.061,d+.014,b.wall,F.stone)
 const steel=0xb4b5b0,copper=0xc27744
 b.box(0,2.393,-.08,w-.061,.439,d*.64,steel,F.chrome)
 b.box(0,2.171,0,w+.018,.188,d,0x7f807e,F.chrome)
 b.box(0,2.075,.178,w-.092,.029,.039,b.light,F.led)
 b.box(0,2.203,.288,w-.218,.049,.026,b.ink,F.chrome)
 for(let j=0;j<Math.floor(w*5)-2;j++){
  b.box((j-(Math.floor(w*5)-3)*.5)*.197,2.201,.309,.053,.028,.017,steel,F.chrome)
 }
 b.tube([-w*.5,1.923,-.131],[w*.5,1.923,-.131],.017,copper,F.bronze)
 for(let i=0;i<6;i++){
  const x=(i-2.5)*w*.149
  b.cyl(x,1.767,-.126,.013,.311,b.ink,F.chrome,8)
  b.tube([x,1.518,-.174],[x,1.518,-.091],.126,i%3===1?copper:0x454747,F.chrome,24,.15)
  b.tube([x,1.518,-.086],[x,1.518,-.081],.131,0x343332,F.lacquer,24)
  if(i%2===0){
   b.cyl(x,1.059,.039,.179,.307,steel,F.chrome,22,.185)
   b.oval(x,1.201,.039,.19,.07,.19,steel,F.chrome,16,6)
   b.cyl(x,1.276,.039,.025,.043,b.ink,F.chrome)
  }else{
   b.cyl(x,.928,.02,.167,.052,b.ink,F.chrome,20)
   b.turn(x,.962,.02,[[.06,0],[.119,.026],[.176,.064],[.218,.138],[.222,.144],[.207,.14],[.156,.082],[.076,.028],[0,.022]],0x303535,F.chrome,23)
   b.tube([x+.189,1.082,.02],[x+.369,1.145,.106],.019,b.wood,F.oak,10)
  }
 }
}

function espresso(b:Kit){
 b.round(0,.246,0,.728,.485,.471,.039,b.metal,F.chrome,true)
 b.round(0,.256,.21,.683,.352,.109,.024,b.dye,F.lacquer)
 b.box(0,.044,.226,.761,.037,.103,b.ink,F.chrome)
 for(let i=0;i<6;i++){
  b.box(0,.153+i*.018,.276,.518,.006,.021,b.ink,F.chrome)
  b.box(0,.148+i*.018,.278,.49,.003,.009,b.metal,F.chrome)
 }
 for(const x of [-.202,.202]){
  b.tube([x,.345,.264],[x,.345,.284],.047,b.metal,F.chrome,24)
  b.tube([x,.345,.284],[x,.345,.291],.039,porcelain,F.ceramic,24)
  b.beam([x,.346,.291],[x-.012,.376,.292],.005,b.ink,F.chrome)
 }
 b.print(0,.354,.284,.238,.092,0,false,true)
 b.cyl(-.252,.616,-.102,.067,.256,b.ink,F.lacquer,18,.139)
 b.cyl(-.252,.759,-.102,.142,.043,black,F.plain,22)
 for(let k=-1;k<=1;k++)tumbler(b,k*.16+.049,.492,.105,1.11,false)
}

function shelves(b:Kit,w:number,h:number,d:number,book:boolean,bar:boolean){
 b.box(0,h*.5,-d*.5+.046,w,h,.086,shade(b.wood,.669),book?F.library:F.oak)
 const n=Math.max(2,Math.round((h-.183)/(book?.367:.452)))
 for(const s of [-1,1]){
  b.box(s*(w/2-.028),h*.5,0,.056,h,d,b.wood,F.oak)
  b.box(s*(w/2-.028),h*.5,d*.499,.018,h,.009,b.metal,F.bronze)
 }
 b.box(0,.102,0,w,.204,d-.113,b.wood,F.oak)
 const span=(h-.216)/n
 for(let j=0;j<=n;j++){
  const y=.21+span*j
  b.box(0,y,0,w-.084,.042,d-.051,b.wall,F.stone)
  b.box(0,y-.029,d*.316,w-.142,.008,.023,b.light,F.led)
  if(j===n)continue
  if(bar)crockery(b,y+.022,.001,w-.175,j)
  else if(book)books(b,y+.023,.163*(d/.687),w-.158,span-.038,j%3===1)
  else collection(b,y+.022,.001,w-.175,j)
 }
}
function lab(b:Kit,w:number,d:number,h:number){
 b.round(0,.069,0,w-.146,.116,d-.181,.055,black,F.lacquer,true)
 b.round(0,.126,0,w-.176,.021,d-.216,.009,b.light,F.led)
 b.round(0,.473,0,w-.231,.713,d-.371,.078,b.ink,F.lacquer)
 b.round(0,h-.136,0,w-.089,.119,d-.082,.056,b.metal,F.chrome)
 b.round(0,h-.068,0,w,.097,d,.041,0xdeddd5,F.lacquer,true)
 b.round(0,h-.112,0,w-.044,.014,d-.038,.006,b.light,F.led)
 const n=Math.max(2,Math.floor(w/.641))
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  b.box(x,h-.015,.249,.163,.019,.073,b.ink,F.lacquer)
  b.box(x,h-.004,.253,.121,.004,.024,b.light,F.led)
  display(b,x,h-.014,-.076,.461,j===0?0:j%3)
 }
}
function artwork(b:Kit,w:number,d:number,h:number,id:number){
 const r=Math.min(w,d)*.422
 b.round(0,.427,0,w*.824,.849,d*.824,.044,b.wall,F.stone)
 b.round(0,.847,0,w*.874,.05,d*.874,.024,b.metal,F.bronze)
 b.cyl(0,.904,0,r*.637,.083,b.ink,F.lacquer,36)
 // A folded ribbon in a three-lobed orbit. The many small sections are
 // joined into one buffered mesh with the rest of the room.
 const curve=(t:number)=>{
  const a=t*TAU
  const x=.299*cos(a)+.149*cos(2*a+.47),y=1.521+.369*sin(a)-.156*sin(2*a+.47),z=.321*sin(a*3)
  return [x,y,z] as V
 }
 b.place(0,0,0,id*.41,()=>{
  for(let j=0;j<79;j++)b.tube(curve(j/79),curve((j+1)/79),.064,b.metal,F.bronze,9,.066,false)
  b.oval(0,1.493,0,.145,.145,.145,b.dye,F.ceramic,18,12)
  b.cyl(0,1.148,0,.022,.411,b.metal,F.bronze)
 })
 b.print(0,.666,d*.425,.211,.144,11)
}
function fragrance(b:Kit,w:number,h:number,d:number,cylinder:boolean){
 const n=cylinder?2:5
 const r=Math.min(w,d)*.441
 if(cylinder){
  b.cyl(0,.47,0,r*.812,.944,b.ink,F.lacquer,36)
  for(let j=0;j<32;j++){
   const x=r*.812*cos(TAU*j/32),z=r*.812*sin(TAU*j/32)
   b.cyl(x,.514,z,.021,.743,b.metal,F.bronze,8)
  }
  b.cyl(0,.94,0,r*.967,.093,b.wood,F.oak,36)
  b.cyl(0,.942,0,r*.974,.023,b.light,F.led,36)
  b.cyl(0,1.001,0,r,.059,b.wall,F.stone,36)
  for(let j=0;j<7;j++)bottle(b,.256*cos(TAU*j/7),1.036,.256*sin(TAU*j/7),.227,j%2?b.dye:b.metal,j)
  vase(b,0,1.031,0,.386,porcelain,true)
  blooms(b,0,1.373,0,.567)
  return
 }
 b.round(0,.544,0,w-.091,1.042,d-.157,.136,b.dye,F.lacquer,true)
 b.round(0,.952,0,w-.056,.106,d-.052,.047,b.metal,F.bronze)
 b.round(0,1.013,0,w,.111,d,.054,b.wall,F.stone,true)
 for(let k=0;k<n;k++){
  const x=w*((k+.5)/n-.5)
  b.cyl(x,1.098,-.045,.223,.057,b.metal,F.bronze,19)
  b.cyl(x,1.142,-.045,.207,.073,b.ink,F.lacquer,19)
  b.cyl(x,1.163,-.045,.208,.007,b.light,F.led,19)
  for(let j=0;j<3;j++)bottle(b,x+.113*(j-1),1.181,-.056,.198+.063*(j%2),[b.dye,0x9f5a35,b.wall][k%3],k+j)
  b.print(x,1.131,d*.403,.137,.116,7)
 }
}
function garmentStand(b:Kit,w:number,d:number){
 b.round(0,.124,0,w,.247,d,.066,b.ink,F.lacquer,true)
 b.round(0,.22,0,w+.015,.02,d+.015,.009,b.light,F.led)
 const n=w>2.84?3:2
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  b.cyl(x,.274,0,.221,.054,b.metal,F.chrome,26)
  b.cyl(x,.978,0,.019,1.416,b.metal,F.bronze,9)
  b.place(x,1.979,0,.37*(j-n*.5),()=>{
   shirt(b,0,0,0,j%2===0?b.dye:b.wall,j+2)
   const c=j%2===0?0x162134:0x524039
   b.round(0,-.874,0,.364,.206,.224,.071,c,F.linen)
   for(const s of [-1,1]){
    b.tube([.081*s,-.913,0],[.123*s,-1.543,.002],.099,c,F.linen,14,.07)
    b.round(.123*s,-1.597,.045,.151,.103,.303,.051,0xe3e1cf,F.lacquer,true)
    b.box(.123*s,-1.642,.053,.144,.023,.274,b.ink,F.lacquer)
   }
  })
  b.print(x,.12,d*.507,.26,.112,2)
 }
}
function trolley(b:Kit,w:number,d:number){
 b.round(0,.199,0,w,.111,d,.041,b.dye,F.linen)
 b.box(0,.134,0,w,.039,d,b.metal,F.bronze)
 for(const k of [-1,1]){
  for(const j of [-1,1]){
   b.tube([k*.39,.084,j*.248-.041],[k*.39,.084,j*.248+.041],.082,b.ink,F.lacquer,16)
   b.tube([k*.496,.237,j*.246],[k*.377,1.939,0],.019,b.metal,F.bronze,12)
  }
  b.cyl(k*.381,1.92,0,.041,.081,b.metal,F.bronze)
  b.round(k*.233,.552,0,.401,.59,.311,.063,k>0?b.wood:b.ink,F.lacquer)
  b.box(k*.233,.864,0,.164,.056,.049,b.ink,F.lacquer)
  for(const j of [-1,1])b.box(k*.233+j*.129,.541,.148,.03,.513,.034,b.metal,F.bronze)
 }
 b.tube([-.409,1.929,0],[.409,1.929,0],.026,b.metal,F.bronze)
}

function island(b:Kit,w:number,h:number,d:number){
 b.round(0,.122,0,w-.17,.241,d-.168,.082,b.ink,F.lacquer)
 b.round(0,h*.525,0,w-.128,h-.245,d-.133,.059,b.wood,F.oak)
 for(const k of [-1,1])b.box(0,h-.134,k*(d/2-.068),w-.302,.012,.011,b.light,F.led)
 b.round(0,h-.051,0,w,.113,d,.054,b.wall,F.stone,true)
 collection(b,h+.006,.142,w-.331,0)
 if(b.p.place==='bookshop'){
  const n=Math.max(2,Math.floor(w/.31))
  for(let i=0;i<n;i++)stack(b,(i+.5-n*.5)*w/n,h+.007,-.204,2+b.r.int(4))
 }else if(b.p.place==='apothecary')collection(b,h+.004,-d*.297,w-.421,1)
}
function counter(b:Kit,w:number,h:number,d:number,food:boolean){
 b.round(0,h*.457,0,w-.074,h*.897,d-.072,.092,b.wood,F.oak)
 const n=Math.round(w/.075)
 for(let j=1;j<n;j++)b.box(w*(j/n-.5),h*.469,d*.466,.036,h*.76,.043,b.wood,F.oak)
 b.box(0,.096,d*.493,w-.083,.012,.011,b.light,F.led)
 b.round(0,h-.073,0,w,.148,d,.068,b.wall,F.stone,true)
 b.print(0,h*.475,d*.521,Math.min(1.471,w*.513),.597,0,true,true)
 // Till, card scanner and counter card.
 b.round(0,h+.026,.087,.359,.046,.27,.021,b.ink,F.lacquer)
 b.cyl(0,h+.099,.087,.031,.146,b.metal,F.chrome)
 b.round(0,h+.225,.087,.445,.296,.044,.017,b.ink,F.lacquer)
 b.box(0,h+.214,.111,.047,.034,.004,b.metal,F.bronze)
 b.round(.37,h+.027,.217,.147,.05,.193,.012,b.ink,F.lacquer)
 b.print(.668,h+.143,.184,.222,.27,7,true)
 vase(b,-w*.392,h,.027,.247,b.dye,true)
 blooms(b,-w*.392,h+.237,.027,.343)
 if(food){
  if(b.p.place==='cafe')b.place(w*.309,h,-.064,0,()=>espresso(b))
  else for(let j=0;j<4;j++){
   const x=w*.292+(j-1.5)*.267
   b.cyl(x,h+.174,-.123,.119,.341,shade(b.wood,1.19),F.cane,22)
   for(let k=0;k<=3;k++)b.cyl(x,h+.012+k*.111,-.123,.124,.012,b.wood,F.oak,20)
  }
  for(let i=0;i<3;i++)tumbler(b,-w*.238+i*.114,h,.188,1.1)
 }else{
  stack(b,w*.357,h,0)
  if(b.p.place==='lobby'||b.p.place==='hotel')lamp(b,w*.389,h,-.222,.706)
 }
}
function dining(b:Kit,w:number,d:number,booth:boolean,index:number){
 const drink=seating(b.p).find(s=>s.index===index&&s.job==='drink')
 const seat=b.p.place==='restaurant'?b.dye:shade(b.wood,.81)
 const length=booth?Math.min(1.24,w*.572):.847
 const top=.79,depth=booth?.944:.825
 b.cyl(0,.392,0,.052,.749,b.ink,F.chrome,16)
 b.cyl(0,.037,0,.259,.044,b.ink,F.lacquer,20,.176)
 b.round(0,top-.029,0,length,.059,depth,.025,b.wall,F.stone)
 for(const k of [-1,1]){
  const z=(d*.5-.316)*k
  if(booth){
   b.round(0,.214,z,length+.46,.342,.609,.077,b.wood,F.oak)
   cushion(b,0,.426,z,length+.442,.162,.562,seat)
   cushion(b,0,.814,z+k*.252,length+.476,.839,.144,seat)
  }else b.place(0,0,k*stoolOffset,k>0?PI:0,()=>stool(b,0,0,.467,seat,true))
  b.place(.113*k,top,k*depth*.264,k>0?0:PI,()=>{
   b.box(0,.004,0,.466,.006,.355,shade(b.wood,.848),F.cane)
   plate(b,0,.009,0,.128,b.p.place==='restaurant')
   for(const s of [-1,1])b.tube([.184+s*.014,.016,-.118],[.184+s*.014,.016,.117],.0046,b.wood,F.oak,6)
  })
  if(drink?.side!==k)tumbler(b,-k*.27,top,k*.082,1.095)
 }
 if(booth){
  b.box(-w*.413,.593,0,.107,1.19,d,b.wood,F.oak)
  b.box(-w*.41,1.216,0,.14,.045,d,b.metal,F.bronze)
  vase(b,-length*.396,top,0,.166,b.dye,true)
  blooms(b,-length*.396,top+.157,0,.194)
  b.print(0,2.025,-d*.464,Math.min(1.704,w*.726),.839,b.r.pick([3,4,5]),true)
 }else lamp(b,0,top,0,.244)
}
export function retail(b:Kit,q:Piece){
 const {id,w,d,h}=q
 switch(id){
  case 'luggage':trolley(b,w,d);break
  case 'lab':lab(b,w,d,h);break
  case 'sculpture':artwork(b,w,d,h,q.index);break
  case 'parfum':case 'flacon':fragrance(b,w,h,d,id==='flacon');break
  case 'runway':garmentStand(b,w,d);break
  case 'pot':pot(b,0,0,0,h);break
  case 'kitchen':kitchen(b,w,d);break
  case 'rail':rail(b,w,h,d);break
  case 'shelves':case 'backbar':case 'case':shelves(b,w,h,d,id==='shelves',id==='backbar');break
  case 'station':island(b,w,h,d);break
  case 'desk':case 'service':counter(b,w,h,d,id==='service');break
  case 'booth':case 'table':dining(b,w,d,id==='booth',q.index);break
 }
}
