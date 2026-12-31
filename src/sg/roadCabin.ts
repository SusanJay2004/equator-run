import {Batch,type V,between} from '../geometry'
import {sin,cos,lerp,TAU} from '../math'
import {K} from './lacquer'
import {pipe,sculpt,pi} from './loft'
import {offset,alloy,black,carbon,sky,red,daylight,sgn} from './coach'
import {helmDetail,pedals} from './cabin'
import type {Envelope} from './vehicleSize'
import type {Lettering} from './wordmarks'

const obsidian=0x11141c,brushed=0x737e8d,graphite=0x272c35
const material={
 1:[0x9c5235,0x372019,0xd29f73,0xffb25c],
 2:[0x303c44,0x181e26,0x62a683,0x88ffe1],
 4:[0x90302b,0x321518,0xe0c291,0xff6a45],
 5:[0x31626b,0x14292d,0x98cabd,0x62edd7],
 6:[0x243545,0x101924,0x7396c0,0x409aff],
 7:[0x3d4957,0x1e2229,0x8a9da5,0xacc5ee],
 14:[0x464f59,0x232931,0x96adb6,0x72d8ee],
 15:[0xa47753,0x362222,0xe8cba5,0xffbd72],
 16:[0x394843,0x171f20,0x8dbb86,0x9df8cd],
 17:[0x7d2432,0x26151e,0xffac7e,0xff7041]
} as Record<number,number[]>
export function placement(d:Envelope){
 const {model:id,beam,height:h}=d
 const van=id===7,suv=id===1||id===16,retro=id===4||id===17
 const fit=van||suv?.976:retro?.902:.931
 const x=beam*(van?.469:retro?.424:.442)
 const z=van?-.808:suv?.021:retro?.124:.074
 const hip=van?.974:id===16?.62:id===17?.393:suv?.677:retro?.416:.476+(h-1.416)*.42
 const wheel:V=[x,hip+(van?.353:.398)*fit,z-fit*(van?.468:.446)]
 const eye:V=[x,hip+.684*fit,z+.029]
 const cluster:V=[0,wheel[1]-.011,wheel[2]-.183]
 const dials:V=[x,wheel[1]+(retro?.024:.034),wheel[2]-.145]
 const rear:V=[0,h-(van?.272:.151),d.glass0+(van?.531:.81)]
 const floor=van?hip-.491:d.sill+.087,ahead=van?.669:suv?.753:.791
 return {fit,x,z,hip,eye,wheel,cluster,dials,rear,van,suv,retro,floor,ahead}
}

// The squab and backrest have closed, rounded bolsters. The welts, seams
// and perforated centre panels follow the same profile as the seat foam.
function bucket(b:Batch,x:number,y:number,z:number,d:Envelope,rear=false){
 const [hide,side,stitch]=material[d.model],sport=d.model===4||d.model===17
 const width=rear?.243:sport?.274:.261
 const height=rear?.492:sport?.598:.552
 const bulge=(u:number)=>Math.exp(-((Math.abs(u)-.775)**2)/.032)
 const inset=(u:number,v:number)=>.009*sin(v*pi*5.25)**2*(1-Math.abs(u))
 const roll=(u:number,v:number)=>.064*bulge(u)*sin(pi*(.06+.87*v))+.011*sin(pi*v)-inset(u,v)
 const base=(u:number,v:number):V=>[
  x+u*width*(.916+.079*sin(v*pi)),y-.072+roll(u,v)-.023*cos(2*pi*v),z-.38+v*.503+.033*u*u*(1-v)]
 const back=(u:number,v:number):V=>{
  const shoulder=.933+.11*Math.exp(-((v-.718)**2)/.032)-.103*v*v
  return [x+u*width*shoulder,y-.083+height*v-.023*u*u,
   z+.099+(.128-.026*u*u)*v-roll(u,v)-.018*sin(2*pi*v)]
 }
 const layers=[base,back]
 for(let a=0;a<2;a++){
  const face=layers[a],dim=rear?11:20
  const outer=(u:number,v:number)=>face(2*u-1,v)
  const underside=(u:number,v:number)=>{
   const p=outer(u,v),fall=.095+.014*sin(pi*v)
   return offset(p,0,a?0:-fall,a?fall:0)
  }
  sculpt(b,outer,dim,rear?6:13,(u)=>Math.abs(u-.5)>.425?side:hide,K.leather,true)
  sculpt(b,underside,8,5,side,K.leather)
  for(const k of [0,1]){
   sculpt(b,(u,v)=>between(outer(k,u),underside(k,u),v),10,2,side,K.leather,!!k)
   sculpt(b,(u,v)=>between(outer(u,k),underside(u,k),v),12,2,side,K.leather,!k)
   const s=k?1:-1
   for(const inset of rear?[.9]:[.577,.891]){
    pipe(b,v=>offset(face(s*inset,v),0,a?0:.002,a?-.002:0),16,.0023,stitch,K.leather,4)
   }
  }
  if(!rear)for(let j=1;j<6;j++){
   pipe(b,t=>offset(face((t-.5)*1.036,j/6),0,a?0:.0018,a?-.0018:0),6,.0027,side,K.leather,4)
  }
 }
 const top=y+height-.085
 for(const k of [-1,1]){
  const t=x+.067*k
  b.cyl(t,top+.032,z+.261,.008,.128,alloy,K.alloy,8)
 }
 b.oval(x,top+.115,z+.255,.157,.113,.087,hide,K.leather,16,10)
 b.oval(x,top+.109,z+.223,.133,.094,.071,side,K.leather,15,8)
 pipe(b,t=>[x+.151*sin(t*TAU),top+.113+.102*cos(t*TAU),z+.219],22,.003,stitch,K.leather,4)
 if(rear)return
 const k=Math.sign(x),p=x-.227*k
 b.box(p,y-.058,z-.014,.064,.14,.109,black,K.rubber)
 b.box(p,y+.018,z-.031,.051,.017,.054,red,K.ceramic)
 b.box(x,y-.162,z-.13,.413,.121,.468,obsidian,K.black)
 for(const s of [-1,1])b.box(x+.174*s,y-.242,z-.141,.026,.085,.521,brushed,K.alloy)
}

function instruments(b:Batch,wheel:Batch,d:Envelope,words:Lettering){
 const [hide,side,stitch,glow]=material[d.model]
 const {x,hip,wheel:at,cluster,rear,van,retro}=placement(d)
 const [cx,y,z]=at,w=d.beam*.838
 // A swept instrument shelf with a recessed air register and ambient rail.
 const lip=(u:number,v:number):V=>{
  const s=u*2-1,hood=Math.exp(-(((s*w-x)/.241)**4))
  const depth=lerp(d.glass0+.048,z-.219,v)
  return [s*w,Math.min(d.belt+(van?.232:.011),y+.021)+.025*hood-.018*s*s-.027*v*v,
   depth-.074*s*s*v]
 }
 sculpt(b,lip,28,7,obsidian,K.leather,true)
 const line=(t:number,drop:number,out=0)=>offset(lip(t,1),0,-drop,out)
 sculpt(b,(t,v)=>line(t,.266*v,.016*sin(pi*v)),32,6,graphite,K.leather)
 for(const [drop,size,ink,tag] of [[.024,.011,brushed,K.alloy],[.077,.0032,glow,K.labelMark],[.117,.019,side,K.leather],[.184,.006,stitch,K.leather]]){
  pipe(b,t=>line(t,drop,.016),29,size,ink,tag,5)
 }
 for(const s of [-1,1]){
  const t=.5+s*.396
  const vent=line(t,.047,.018)
  b.box(...vent,.152,.053,.034,obsidian,K.liner)
  for(let j=-1;j<=1;j++)b.box(...offset(vent,0,j*.015,.018),.146,.003,.013,brushed,K.alloy)
  b.box(...offset(vent,0,.002,.027),.018,.008,.014,alloy,K.silver)
 }
 const [mx,my,mz]=cluster
 b.box(mx,my,mz-.024,.313,.173,.039,brushed,K.alloy)
 b.box(mx,my,mz-.011,.301,.166,.019,obsidian,K.gloss)
 b.box(mx,my-.063,mz-.071,.323,.207,.062,graphite,K.leather)
 for(let i=0;i<2;i++){
  const xx=mx+(i-.5)*.25
  b.tube([xx,my-.115,mz-.034],[xx,my-.115,mz+.017],.026,alloy,K.alloy,20)
  b.tube([xx,my-.115,mz+.017],[xx,my-.115,mz+.021],.021,obsidian,K.gloss,18)
  b.box(xx,my-.103,mz+.022,.002,.011,.002,glow,K.display)
 }
 for(let j=-2;j<=2;j++){
  b.box(.029*j,my-.112,mz-.031,.026,.022,.023,black,K.rubber)
  b.box(.029*j,my-.112,mz-.018,.014,.003,.003,j===0?red:glow,K.labelMark)
 }
 // Separate floating binnacle, shrouded to keep the windscreen clear.
 const top=y+(retro?.024:.034),depth=z-.165
 b.box(cx,top,depth-.014,.382,.131,.043,obsidian,K.liner)
 b.box(cx,top,depth+.007,.371,.119,.003,0x07101c,K.gloss)
 b.box(cx,top+.069,depth-.018,.402,.013,.097,obsidian,K.leather)
 for(let j=-1;j<=1;j+=2){
  const centre:V=[cx+.107*j,top,depth+.011]
  const dial=(v:number,r:number):V=>offset(centre,r*cos(v),r*sin(v),.003)
  pipe(b,t=>dial(-.633+t*4.406,.046),25,.003,glow,K.display,4)
  for(let i=0;i<=20;i++){
   const a=-.633+i*.221
   b.beam(dial(a,.043),dial(a,i%5?.039:.033),.0019,i<3?red:daylight,K.labelMark)
  }
 }
 const uv=words.map.get('KM/H')
 if(uv)b.panel(cx,top-.031,depth+.013,.055,.012,pi,daylight,K.label,uv)
 b.tube([x,y-.047,z-.321],[x,y,z],.052,obsidian,K.rubber,21,.039)
 helmDetail(wheel,b,x,y-.019,z-.119,stitch,retro)
 // Centre spine, gear selector and electronic parking switches.
 const sill=hip-.09
 b.box(0,sill-.039,z+.213,.267,.277,.836,side,K.leather)
 b.box(0,sill+.097,z+.129,.237,.019,.461,carbon,K.carbon)
 b.box(0,sill+.148,z+.521,.248,.128,.297,hide,K.leather)
 b.box(0,sill+.219,z+.517,.192,.023,.249,side,K.leather)
 b.cyl(0,sill+.131,z+.085,.035,.044,alloy,K.alloy,20)
 b.oval(0,sill+.18,z+.087,.05,.05,.067,obsidian,K.gloss,18,10)
 b.box(0,sill+.224,z+.088,.026,.009,.054,brushed,K.silver)
 for(let i=0;i<5;i++)b.box(.074,sill+.113,z+.041*i,.023,.012,.011,i===1?glow:alloy,i===1?K.display:K.alloy)
 b.box(...offset(rear,0,0,-.012),.233,.081,.021,obsidian,K.black)
 b.beam(offset(rear,0,.027,-.016),offset(rear,0,van?.224:.114,-.048),.019,black,K.rubber)
}

export function roadCabin(d:Envelope,words:Lettering){
 const b=new Batch(),helm=new Batch(),door=new Batch()
 const {x,hip,z,van,retro,floor,ahead}=placement(d)
 const [hide,side,,glow]=material[d.model]
 const w=d.beam*.834
 const front=d.glass0+.089,last=van?z+.55:d.glass1-.143
 b.box(0,floor-.034,(front+last)*.5,w*1.95,.062,last-front,obsidian,K.liner)
 b.box(0,(floor+d.belt)*.5,front,w*1.872,d.belt-floor,.093,graphite,K.liner)
 b.box(0,(floor+d.belt)*.5,last,w*1.924,d.belt-floor,.075,obsidian,K.liner)
 if(van){
  b.box(0,1.424,last+.039,1.656,1.268,.07,brushed,K.alloy)
  for(let j=-4;j<5;j++)b.box(j*.183,1.421,last,.12,1.201,.034,graphite,K.black)
 }
 for(const s of [-1,1]){
  bucket(b,s*x,hip,z,d)
  if(!van&&!retro)bucket(b,s*x*.924,hip+.018,z+.808,d,true)
  const inner=offset([w*s,0,z],-.02*s)
  const line=(t:number,h:number):V=>[inner[0]+s*(.014*sin(pi*t)-.042*(2*t-1)**2),d.belt-.079-h,lerp(front,last,t)]
  const carDoor=s===-1&&d.model===5
  // A front taxi door carries its trim, switch pack and handle when open.
  for(let i=0;i<2;i++){
   const q=carDoor&&i===0?door:b
   const first=i===0?Math.max(front,van?-1.722:-.963):-.041,end=i===0?-.041:Math.min(1.038,last)
   if(end-first<.162)continue
   const face=(t:number,v:number)=>{
    const p=line((lerp(first,end,t)-front)/(last-front),(d.belt-floor-.066)*v)
    return offset(p,-.022*s*sin(pi*v))
   }
   sculpt(q,face,9,7,side,K.leather,s<0)
   for(const v of [.043,.273,.481,.873])pipe(q,t=>offset(face(t,v),-.002*s),11,v===.273?.003:.01,v===.273?glow:hide,v===.273?K.display:K.leather,4)
   const palm=face(.6,.517),l=end-first
   q.box(...offset(palm,-.032*s),.092,.048,l*.508,hide,K.leather)
   q.box(...offset(palm,-.041*s,.023,-l*.137),.047,.014,.132,black,K.gloss)
   q.box(...offset(face(.294,.173),-.029*s),.049,.023,.15,alloy,K.alloy)
   const speaker=face(.159,.763)
   q.tube(speaker,offset(speaker,-s*.021),.066,brushed,K.alloy,19)
   q.tube(offset(speaker,-s*.021),offset(speaker,-s*.024),.061,obsidian,K.mesh,19)
  }
 }
 pedals(b,x,z,floor,ahead)
 instruments(b,helm,d,words)
 return {cabin:b.geometry(true),wheel:helm.geometry(true),trim:door.count?door.geometry(true):undefined}
}
