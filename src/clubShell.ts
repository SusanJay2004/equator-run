import {Batch,S,tone,type UV,type V} from './geometry'
import {atHouse,riverMark,tavern} from './riverPlan'
import {marquee} from './riverRows'
import {arch,hangingLamp} from './porcelainRow'
import {TAU} from './math'
import type {StreetBuilder} from './roads'

const PI=Math.PI
const tar=0x1c1a2b,grey=0x34404b,steel=0x425d70,iron=0x221f2f
const brick=0xa14539,walnut=0x5b2926,teak=0x783f2e,jade=0x117966,clay=0xa84d35
const white=0xffecd0,pale=0xd1b699,gold=0xffc177,copper=0xdb8d3a,cream=0xffdb9d,red=0xc64b2d
const pink=0xff437c,aqua=0x47efec,lilac=0xca76ff,lemon=0xffdd83
export const albumUV=(i:number):UV=>[(i%3+.008)/3,(2.008-Math.floor(i/3))/3,(i%3+.992)/3,(2.992-Math.floor(i/3))/3]
export function album(b:Batch,x:number,y:number,z:number,w:number,h:number,id:number,yaw=0){
 b.panel(x,y,z,w,h,yaw,0xffffff,S.sleeve,albumUV(id))
}
function plaque(b:Batch,x:number,y:number,z:number,size:number,id:number){
 b.box(x,y,z,size+.196,size+.196,.238,tar,S.enamel)
 b.box(x,y,z-.119,size+.102,size+.102,.037,cream,S.gilt)
 album(b,x,y,z-.148,size,size,id)
}
// Industrial brick shell and intact loading arch. Inside is open from
// the river to the stage; the ceiling starts above the dance floor.
function wall(b:Batch,m:Batch,f:Batch){
 const w=tavern.d,d=tavern.w,edge=w*.5,depth=d*.5
 b.box(0,9.157,0,w,5.642,d,brick,S.brick)
 b.box(0,3.386,depth-.355,w,.01+6.316,.713,brick,S.brick)
 b.box(0,5.963,-depth+.347,5.319,1.271,.696,walnut,S.brick)
 const end=edge-2.651,peak=15.486
 for(const s of [-1,1]){
  b.box(s*(edge-.321),3.377,0,.663,6.315,d,tone(brick,.81),S.brick)
  b.box(s*(2.651+end*.5),3.319,-depth+.335,end,6.371,.696,brick,S.brick)
  b.box(s*(edge-.164),12.102,0,.466,.454,d+.801,walnut,S.stucco)
  for(const side of [-1,1]){
   b.box(s*(edge-.346),6.182,side*(depth-.279),.798,12.127,.866,walnut,S.stucco)
   m.box(s*(edge-.346),.876,side*(depth-.267),.991,1.421,1.036,grey,S.granite)
   m.box(s*(edge-.346),11.782,side*(depth-.228),.962,.324,1.044,pale,S.stucco)
  }
  for(const x of [-w*.25,w*.25]){
   const y=x+s*w*.25
   b.tri([x-w*.25,11.963,-depth],[x+w*.25,11.963,-depth],[x,peak,-depth],brick,S.brick)
   b.tri([x-w*.25,11.963,depth],[x+w*.25,11.963,depth],[x,peak,depth],brick,S.stucco)
   b.quad([x,peak,-depth-.442],[y,12.016,-depth-.442],[y,12.016,depth+.442],[x,peak,depth+.442],clay,S.tileRoof,[0,0,w*.25,d])
   for(const v of [-depth-.446,depth+.446]){
    b.beam([x,peak,v],[y,12.014,v],.337,cream,S.stucco,.241)
    m.beam([x,peak-.161,v],[y,11.836,v],.263,v>0?red:pink,v>0?S.stucco:S.volt,.051)
   }
   if(s<0)b.box(x,peak,0,.246,.254,d+.947,walnut,S.stucco)
  }
 }
 for(const v of [-depth,depth]){
  const off=v<0?-.138:.138
  for(const [y,size,c] of [[5.791,.333,walnut],[6.136,.134,pale],[11.624,.269,walnut],[11.94,.137,cream]]){
   b.box(0,y,v+off,w+.091,size,.418,c,S.stucco)
  }
 }
}
function archWindow(m:Batch,f:Batch,x:number,y:number,w:number,z:number,tall:number,lit:boolean){
 m.box(x,y+tall*.5,z,w+.422,tall+.234,.143,walnut,S.stucco)
 m.panel(x,y+tall*.5,z-.086,w,tall,0,lit?0xd05851:0x359b98,S.casement)
 m.panel(x,y+tall+.273,z-.085,w,.48,0,lit?0xfec581:0xc79acc,S.fanlight)
 arch(m,x,y+tall+.061,z-.094,w*.521,.583,.147,cream)
 m.box(x,y-.097,z-.113,w+.583,.179,.371,pale,S.stucco)
 f.box(x,y+tall+.713,z-.128,.263,.218,.215,white,S.stucco)
 for(const s of [-1,1])f.box(x+s*(w*.5+.063),y+tall*.5,z-.107,.088,tall+.181,.191,cream,S.stucco)
}
function front(b:Batch,m:Batch,f:Batch){
 const z=-tavern.w*.5
 const edge=tavern.d*.5
 for(let k=-5;k<=5;k++){
  const x=k*2.294
  if(abs(k)<=1)continue
  archWindow(m,f,x,7.162,1.331,z-.089,2.676,k%3!==2)
 }
 for(const s of [-1,1]){
  const x=s*6.891
  b.tube([x,13.271,z+.081],[x,13.271,z-.204],1.161,walnut,S.stucco,18)
  m.tube([x,13.271,z-.219],[x,13.271,z-.302],.931,steel,S.enamel,18)
  for(let j=-3;j<=3;j++){
   const len=1.658*Math.sqrt(1-(j/4)**2)
   m.box(x,13.271+j*.212,z-.384,len,.123,.173,tar)
  }
  m.ring([x,13.271,z-.409],1.014,.075,s>0?pink:gold,S.volt,24,true)
  m.box(s*12.938,3.147,z-.227,.094,4.941,.166,copper,S.railSteel)
  b.box(s*8.619,.644,z-.119,9.409,.869,.33,grey,S.granite)
  b.box(s*8.479,4.856,z-.384,9.288,.134,.968,tar,S.enamel)
  m.box(s*8.479,4.762,z-.803,9.218,.076,.177,s>0?pink:aqua,S.volt)
  for(let j=0;j<3;j++){
   const u=s*(5.77+j*2.698)
   plaque(m,u,2.942,z-.224,2.218,s>0?6+j:j)
   m.box(u,1.518,z-.374,2.268,.21,.184,tar,S.enamel)
   f.box(u,1.521,z-.477,1.916,.044,.027,j%2?gold:pink,S.strip)
   f.beam([u,4.978,z-.012],[u,4.951,z-.596],.063,tar,S.enamel)
   f.tube([u,4.982,z-.601],[u,4.538,z-.593],.085,iron,S.enamel,7,.128)
   f.cyl(u,4.521,z-.591,.101,.033,white,S.strip,7)
  }
  b.box(s*3.111,3.146,z-.318,.716,5.893,.83,tar,S.enamel)
  for(const u of [2.733,3.454]){
   m.box(s*u,2.929,z-.732,.107,5.362,.112,cream,S.gilt)
   m.box(s*u,2.835,z-.798,.051,5.144,.046,s>0?pink:aqua,S.volt)
  }
  b.box(s*3.135,6.105,z-.236,1.274,.313,1.277,walnut,S.stucco)
  m.box(s*3.135,5.863,z-.292,1.112,.183,1.219,cream,S.stucco)
  hangingLamp(m,s*3.113,4.231,z-1.272,.441,pink)
  for(let j=0;j<5;j++)m.box(s*3.128,7.293+j*.603,z-.34,.423,.489,.616,j%2?cream:pale,S.stucco)
  const p=[s*3.383,-14.98]
  m.cyl(p[0],.782,p[1],.095,1.126,tar,S.enamel,8)
  f.cyl(p[0],.296,p[1],.314,.167,copper,S.gilt,12)
  m.oval(p[0],1.412,p[1],.157,.162,.157,lemon,S.gilt,10,5)
  f.beam([p[0],1.271,p[1]],[s*4.771,1.074,z-.484],.089,red,S.cloth)
 }
 // The marquee is suspended from the brickwork by a hood and two stays.
 b.box(0,5.528,z-.858,8.867,1.353,1.784,tar,S.enamel)
 m.box(0,5.588,z-1.767,8.571,1.202,.147,pink,S.volt)
 m.label(0,5.589,z-1.853,8.406,1.08,0,riverMark+29)
 for(const x of [-3.819,3.819])m.tube([x,7.892,z-.037],[x,6.183,z-1.691],.059,steel,S.railSteel)
 m.box(0,4.807,z-.859,8.649,.061,1.746,cream,S.strip)
 const h=8.892
 b.tube([0,h,z],[0,h,z-.371],2.568,black,S.enamel,36)
 for(let j=0;j<5;j++)m.ring([0,h,z-.428],2.411-j*.233,j? .037:.109,j===0?pink:j===2?aqua:steel,j===0||j===2?S.volt:S.railSteel,36,true)
 b.tube([0,h,z-.352],[0,h,z-.499],1.263,0xbb163c,S.enamel,28)
 m.tube([0,h,z-.504],[0,h,z-.545],.232,tar,S.enamel,12)
 for(let i=-5;i<=5;i++){
  const l=i===0?1.517:.282+(i%3===0?.741:.221)
  m.box(i*.172,h,z-.572,.105,l,.065,aqua,S.volt)
 }
 for(let i=0;i<11;i++)m.box((i-5)*.419,4.743,z+.082,.128,.184,.352,lemon,S.lamp)
}
const black=0x161520,{abs}=Math
function wings(b:Batch,m:Batch,f:Batch,w:number,back=false){
 const z=-.091
 for(let i=-4;i<=4;i++){
  const x=i*2.619
  archWindow(m,f,x,7.217,1.71,z,2.626,i%2===1)
 }
 for(const s of [-1,1]){
  b.box(s*w*.241,5.91,-.136,w*.48,.271,.429,walnut,S.stucco)
  b.box(s*(w*.5-1.013),2.766,-.176,.681,5.052,.542,tone(brick,.837),S.stucco)
  m.box(s*5.759,2.766,-.176,.537,5.052,.427,tone(brick,.836),S.stucco)
  m.box(s*5.758,5.338,-.191,.804,.192,.643,cream,S.stucco)
  b.box(s*9.214,2.637,-.074,5.287,4.658,.192,steel,S.shutter)
  b.box(s*9.214,4.984,-.299,5.362,.281,.644,grey,S.railSteel)
  m.box(s*9.214,4.867,-.514,4.833,.103,.173,amber,S.strip)
  if(back){
   const u=s*8.967
   m.box(u,2.068,-.276,1.507,2.661,.242,iron,S.enamel)
   m.label(u,2.501,-.407,1.393,.414,0,riverMark+38)
   for(const dx of [-.475,.475])f.box(u+dx,1.886,-.439,.054,.89,.083,copper,S.gilt)
  }
 }
 b.box(0,2.794,-.124,10.937,5.128,.326,tar,S.enamel)
 if(back){
  // Tall rails and the parked turntable shutters are visible from the train.
  m.panel(0,2.786,-.318,10.228,4.557,0,pink,S.musicWall)
  marquee(m,0,5.818,-.418,9.634,1.316,29)
 }else{
  for(let i=-1;i<=1;i++)plaque(m,i*3.451,2.701,-.429,3.023,4+i)
  marquee(m,0,5.291,-.541,7.139,.87,38)
 }
 m.box(0,11.917,-.214,w,.091,.39,cream,S.stucco)
}
const amber=0xfb9e50
export function shell(sc:StreetBuilder,b:Batch,m:Batch,f:Batch){
 wall(b,m,f);front(b,m,f)
 const {w,d}=tavern
 for(const s of [-1,1]){
  b.place(s*d*.5,0,0,s*PI*.5,()=>m.place(s*d*.5,0,0,s*PI*.5,()=>f.place(s*d*.5,0,0,s*PI*.5,()=>wings(b,m,f,w))))
 }
 b.place(0,0,w*.5,PI,()=>m.place(0,0,w*.5,PI,()=>f.place(0,0,w*.5,PI,()=>wings(b,m,f,d,true))))
 sc.shade(tavern,w+9.772,d+8.471,.822)
 for(const s of [-1,1]){
  sc.glow(atHouse(6.443*s,-15.634),10.243,s>0?0xff3154:0x267aff,.879)
  sc.glow(atHouse(16.067*s,.137),10.511,0xff8a55,.631)
 }
 sc.glow(atHouse(0,-14.74),9.319,0xff6980,.793)
 sc.glow(atHouse(0,14.378),11.83,0xf13d8b,.615)
}
