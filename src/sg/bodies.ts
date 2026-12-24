import {passenger} from './riders'
import {vista} from './vista'
import {V,Batch,between,tone} from '../geometry'
import {clamp,cos,sin,smooth,lerp,TAU} from '../math'
import {Lettering} from './wordmarks'
import {changeY,pipe,sculpt,bezier,pi,arc} from './loft'
import {offset,band,sgn,black,satin,carbon,chalk,alloy,red,sky,daylight,amber} from './coach'

export const G={paint:1,glass:2,dark:3,silver:4,rubber:5,head:6,tail:7,turn:8,lamp:9,letters:10,brake:11,grille:12,red:13,blue:14,matte:15,emblem:16,spoke:17,disk:18,body:19,beam:20,glaze:21,interior:22,cushion:23}
const graphite=0x252831,plastic=0x10151b,steel=0x999faa,bright=0xcfdae0
export interface Envelope{
 model:number
 half:number
 beam:number
 front:number
 back:number
 height:number
 belt:number
 roof0:number
 roof1:number
 glass0:number
 glass1:number
 shoulder:number
 radius:number
 tail:number
 sill:number
 track:number
}
export function dimensions(id:number):Envelope{
 const [half,beam,front,back,height,belt,glass0,roof0,roof1,glass1,shoulder,radius,tail,sill]=
  id===8?[5.94,1.264,-3.73,3.61,4.283,1.023,-5.849,-5.734,5.702,5.826,1.116,.506,1.194,.172]:
  id===7?[2.78,.992,-1.694,1.73,2.24,1.157,-2.231,-1.548,2.35,2.629,1.201,.37,1.127,.226]:
  id===1?[2.371,.989,-1.476,1.386,1.742,1.09,-1.212,-.516,1.7,2.27,.948,.39,1.053,.241]:
  id===2?[2.056,.884,-1.251,1.209,1.446,.916,-1.201,-.425,1.224,1.934,.804,.329,.967,.137]:
  id===4?[2.32,.935,-1.424,1.404,1.351,.815,-1.126,-.468,.693,1.48,.735,.341,.812,.159]:
  id===15?[2.49,.971,-1.425,1.42,1.54,1.041,-1.33,-.437,1.554,2.326,.833,.362,.895,.166]:
  id===16?[2.312,.95,-1.48,1.421,1.622,1.003,-1.322,-.459,1.27,2.146,.869,.368,1.032,.212]:
  id===17?[2.375,1.016,-1.407,1.46,1.287,.793,-1.241,-.245,.586,1.76,.649,.344,.824,.109]:
  [2.343,.938,-1.39,1.407,1.416,.923,-1.318,-.384,.82,1.85,.787,.338,.873,.142]
 return {model:id,half,beam,front,back,height,belt,roof0,roof1,glass0,glass1,shoulder,radius,tail,sill,track:beam-(id===8?.178:.133)}
}
type Tire=(b:Batch,x:number,y:number,z:number,w:number,r:number,side:number,lod:number,id:number)=>void
export function tyres(b:Batch,d:Envelope,lod:number,tire:Tire=trafficWheel){
 const {radius:r,track}=d
 const w=d.model===8?.312:.219
 for(const z of [d.front,d.back])for(const k of [-1,1])tire(b,k*track,r,z,w,r,k,lod,d.model)
}
function trafficWheel(b:Batch,x:number,y:number,z:number,w:number,r:number,k:number,lod:number,id:number){
 const n=lod===2?8:lod===1?12:22
 const p=(at:number,a=0,h=0):V=>[x+k*w*at,y+r*h*cos(a),z+r*h*sin(a)]
 b.tube(p(-.5),p(.463),r,0x16181e,G.rubber,n,r,true)
 const disk=id===8?.534:id===1?.639:.732
 b.tube(p(.457),p(.501),r*disk,steel,G.disk,n,r*disk,lod>0)
 if(lod===2)return
 b.tube(p(.467),p(.505),r*disk*.904,0x20252f,G.rubber,n)
 if(lod===0){
  b.tube(p(.485),p(.513),r*.485,0x5a5e67,G.matte,n)
  b.tube(p(.524),p(.575),r*.137,bright,G.silver,10)
  pipe(b,t=>p(.48,t*TAU,disk),21,.01,alloy,G.silver,4)
  if(id===8||id===7)b.tube(p(.524),p(.581),r*.307,steel,G.silver,11)
 }
 const arms=id===14?9:id===2||id===16?6:5
 for(let j=0;j<arms;j++){
  const a=j*TAU/arms
  b.beam(p(.55,a,.076),p(.541,a+.266,disk*.947),.031,lod===0?bright:steel,G.spoke,.042)
  if(!lod)b.beam(p(.553,a,.224),p(.524,a-.096,disk*.946),.019,alloy,G.spoke,.017)
 }
}
export function label(b:Batch,w:Lettering,name:string,x:number,y:number,z:number,width:number,h:number,yaw:number,c=daylight){
 const uv=w.map.get(name)
 if(uv)b.panel(x,y,z,width,h,yaw,c,G.letters,uv)
}
export function plate(b:Batch,w:Lettering,x:number,y:number,z:number,sign:number,id:number){
 const name=['SLX 8723','SP 7070','SGB 510','EQR 6','SGX 2070'][id%5]
 b.box(x,y,z,.473,.132,.025,black,G.dark)
 label(b,w,name,x,y,z+sign*.016,.398,.104,sign===1?pi:0,sign===1?0xfcede0:0xf5f8fa)
}
export function composite(d:Envelope,w:Lettering,lod:number,omitRubber=false){
 const b=new Batch()
 if(!omitRubber)tyres(b,d,lod)
 if(d.model===8){if(lod===2)coach(b,w,d,lod);else vista(b,w,d,lod)}
 else touring(b,w,d,lod)
 return b
}
function touring(b:Batch,w:Lettering,d:Envelope,lod:number){
 const {model:id,half:l,beam:B,front,back,glass0:a,glass1:z,roof0:h,roof1:r,height:H,radius:R,sill:D}=d
 const van=id===7,suv=id===1||id===16,retro=id===4,patrol=id===6
 const cab=id===5,exotic=id===17
 const glass=0x192835
 const near=lod===0,medium=lod<2
 const n=near?26:medium?12:6
 const soft=(u:number)=>1-Math.sqrt(Math.max(0,1-u**4))
 const rim=(j:number)=>j===0?front:back
 const z0=(u:number)=>-l+(van?.159:retro?.223:exotic?.381:.283)*soft(u)+.038*u*u
 const z1=(u:number)=>l-(van?.163:.238)*soft(u)-.04*u*u
 const nose=(s:number)=>s<0?z0:z1
 const radius=R+(suv?.054:.039)
 const roofW=B*(van?.901:suv?.782:exotic?.633:.694)
 const width=(s:number)=>B*(1.-(van?.044:.108)*Math.abs(s/l)**5+.014*cos((s+1.461)*2.28))
 const upper=(s:number)=>lerp(lerp(d.shoulder,d.belt,smooth(-l,a,s)),d.tail,smooth(.21,l,s))
 const welt=(s:number)=>upper(s)+(suv?.019:exotic?.112:.037)*Math.exp(-(((s-front)/.412)**2))+(exotic?.094:.035)*Math.exp(-(((s-back)/.366)**2))
 const belt=(s:number)=>width(s)*(van?.92:suv?.872:exotic?.821:.867)
 const shoulder=(s:number)=>welt(s)-(retro?.084:van?.088:.129)
 const arch=(s:number)=>{
  const p=s-(s<0?front:back)
  return Math.abs(p)>radius?D:Math.min(shoulder(s)-.015,R+Math.sqrt(Math.max(0,radius*radius-p*p)))
 }
 const side=(k:number,s:number,y:number,delta=0):V=>{
  const q=clamp((shoulder(s)-y)/(shoulder(s)-D))
  const shield=1-smooth(radius+.011,radius+.281,Math.abs(s-(s<0?front:back)))
  const fold=(van?.021:exotic?.112:.061)*(1-shield)*sin(pi*q)
  const rocker=(suv?.068:.047)*q*q
  return [k*(width(s)-rocker-fold+delta),y,s]
 }
 const hood=(s:number,u:number):V=>{
  const sculpt=smooth(-l-.1,-l+.32,s)*(1-smooth(a-.35,a+.011,s))
  const valley=Math.exp(-(((Math.abs(u)-.731)/.136)**2))
  return [u*belt(s),welt(s)+.027*(1.-u*u)-sculpt*.022*valley,s]
 }
 const seam=(k:number,s:number,u:number):V=>{
  const t=pi*.5*u,f=sin(t),g=1-cos(t)
  const deck=hood(s,k),edge=side(k,s,shoulder(s))
  return [lerp(deck[0],edge[0],f),lerp(deck[1],edge[1],g),s]
 }
 const dome=(u:number,t:number):V=>{
  const edge=retro?.048:van?.065:.121
  const s=lerp(h+u*u*edge,r-u*u*edge,t)
  return [u*roofW*(1+.03*sin(pi*t)),H-(.04*u*u+.039*u**6)-(van?.013:.053)*(2*t-1)**2,s]
 }
 const rear=(front:boolean,u:number,v:number)=>{
  const s=front?a:z
  const m=between(hood(s,u),dome(u,front?0:1),v)
  m[1]+=(van?.018:.036)*sin(pi*v)
  m[2]+=(front?-1:1)*(van?.023:.042)*sin(pi*v)*(1-u*u)
  m[0]+=.016*u*sin(pi*v)
  return m
 }
 const pane=near?G.glaze:G.glass
 const roof=(u:number,v:number)=>dome(2*u-1,v)
 sculpt(b,roof,near?18:medium?10:4,near?11:medium?5:2,exotic||patrol?plastic:chalk,exotic||patrol?G.dark:G.paint,true)
 if(near&&!van&&!retro){
  const m=(u:number,v:number)=>changeY(dome((u-.5)*1.72,.067+v*.795),.0074)
  sculpt(b,m,14,9,0x202831,G.glass,true)
  for(const v of [0,1])pipe(b,t=>m(t,v),13,.005,satin,G.dark,4)
 }
 for(const front of [true,false]){
  const k=front?-1:1
  const face=nose(k)
  const windshield=(u:number,v:number)=>rear(front,u*2-1,v)
  const deck=(u:number,v:number)=>hood(lerp(face(u*2-1),front?a:z,v),u*2-1)
  sculpt(b,(u,v)=>deck(.5+.5*sin((u-.5)*pi),v),n,near?14:5,chalk,G.paint,front)
  sculpt(b,windshield,n,near?8:medium?4:2,van&&!front?chalk:glass,van&&!front?G.paint:pane,front)
  if(medium)for(const edge of [0,1]){
   pipe(b,t=>windshield(edge,t),6,front?.036:.061,chalk,G.paint,5)
   if(near)pipe(b,t=>windshield(t,edge),11,.017,plastic,G.dark,5)
  }
  const surface=(u:number,v:number,out=0):V=>{
   const s=face(u)
   const base=side(1,s,D)
   const top=hood(s,u),edge=shoulder(s)
   const rise=1-smooth(.94,1,Math.abs(u))
   const flex=sin(pi*v)*rise
   const y=lerp(D,edge,clamp(v/.818))
   const shoulderP=seam(1,s,clamp((1-v)/.182))
   const pad=v>.818?shoulderP:side(1,s,y)
   const crown=v>.818?(top[1]-welt(s))*smooth(.818,1,v):0
   const fascia=.062*flex-.027*rise*Math.exp(-(((v-.472)/.141)**2))
   return [u*pad[0],pad[1]+crown,s+k*(out+fascia)]
  }
  const cap=(u:number,v:number)=>surface(sin((u-.5)*pi),v)
  sculpt(b,(u,v)=>cap(u,v*.818),n,near?9:medium?4:2,chalk,G.paint,front)
  sculpt(b,(u,v)=>cap(u,.818+.182*v),n,near?6:medium?3:1,chalk,G.paint,front)
  const lip=(u:number)=>surface(sin((u-.5)*pi),.049,.035)
  if(medium){
   pipe(b,lip,near?27:13,.033,plastic,G.dark,5)
   if(near){
    band(b,lip,u=>offset(lip(u),0,-.018,k*.039),0x272e3a,G.matte,26,1)
    pipe(b,t=>surface(sin((t-.5)*pi),.842,.005),32,.0032,black,G.dark,4)
    for(const e of [-1,1]){
     const vent=(u:number,v:number)=>surface(e*(.771+.129*u-.037*v),.176+v*(.196+.068*u),.014)
     sculpt(b,vent,7,5,plastic,G.grille,front===(e>0))
     pipe(b,t=>vent(.013,t),5,.005,alloy,G.silver,4)
     for(let j=0;j<4;j++)pipe(b,u=>offset(vent(u,.179+j*.18),0,0,k*.005),5,.004,graphite,G.dark,3)
    }
   }
  }
  const y0=front?.684:.671
  const ends=front?daylight:red
  if(front){
   const intake=(u:number,t:number)=>{
    const x=(u*2-1)*((exotic?.667:.626)+.084*t)
    return surface(x,.11+t*.312,.032)
   }
   sculpt(b,intake,n,2,0x131920,G.grille,true)
   if(near){
    for(let i=0;i<4;i++)pipe(b,u=>intake(u,.11+i*.23),11,.009,satin,G.dark,4)
    pipe(b,t=>intake(t,.991),15,.011,alloy,G.silver,5)
   }
  }else {
   const tail=(u:number,v:number)=>surface(u*2-1,.63+.183*v,.026)
   sculpt(b,tail,n,2,0x13141c,G.dark)
   if(near){
    for(let k of [-1,1]){
     const t=surface(.719*k,.121,.068)
     b.tube(t,offset(t,0,0,.062),.063,alloy,G.silver,9,.068)
     b.tube(offset(t,0,0,.057),offset(t,0,0,.064),.056,black,G.rubber,8)
    }
   }
  }
  for(const s of [-1,1]){
   const point=(t:number,di=0,out=.045)=>{
    const m=front?.464:retro?.458:0
    const u=s*lerp(m,.927,t)
    const curve=exotic?.093*t*t:retro?.0:.042*sin(pi*t)
    return surface(u,y0+curve+di,out)
   }
   const k1=front?G.head:G.tail
   if(medium){
    sculpt(b,(t,q)=>point(t,lerp(-.079,.116,q)*(.736+.264*sin(pi*t)),.018+.027*sin(pi*q)),near?16:7,4,front?0x151e27:0x510b0b,G.dark,s>0===front)
    pipe(b,t=>point(t,.016,.03),10,front?.036:.032,front?0x222631:0x650a09,G.dark,5)
    pipe(b,t=>point(t,.058,.055),7,front?.017:.015,ends,k1,5)
    if(!front)pipe(b,t=>point(t,-.012,.055),7,.009,red,G.brake,4)
    if(near){
     for(let j=0;j<4;j++){
      const u=point(.468+j*.126,-.015,.067)
      if(front)b.box(...u,.046,.026,.027,daylight,G.head)
      else b.box(...u,.024,.071,.014,red,G.brake)
     }
     const turn=point(.922,.009,.069)
     b.box(...turn,.065,.026,.022,amber,G.turn)
    }
   }else{
    const p=point(.291,.041,.069),q=point(.926,.041,.067)
    b.beam(p,q,.057,ends,k1)
   }
  }
  if(medium){
   if(front&&!retro)pipe(b,u=>surface((u-.5)*.969,.765,.068),10,.009,sky,G.head,3)
   const y=lerp(D,upper(k*l),front?.322:.392)
   plate(b,w,0,y,k*(l+.065),k,id)
   if(near)b.box(0,upper(k*l)-.106,k*(l+.081),.049,.064,.021,alloy,G.silver)
  }
 }
 b.box(0,D+.015,0,B*1.627,.094,1.78*l,plastic,G.dark)
 for(const k of [-1,1]){
  const A=z0(k),Z=z1(k)
  const link=(t:number)=>lerp(A,Z,t)
  const segment=(s:number,e:number,m:number,well=false)=>{
   const mod=(t:number)=>well?s+(e-s)*(.5-.5*cos(pi*t)):lerp(s,e,t)
   const skirt=(t:number,v:number)=>{
    const z=mod(t),y=lerp(arch(z),shoulder(z),v)
    return side(k,z,y)
   }
   sculpt(b,skirt,m,near?8:medium?4:2,chalk,G.paint,k>0)
   if(well){
    const lip=(u:number)=>offset(skirt(u,0),k*.006)
    if(medium){
     band(b,lip,u=>offset(lip(u),-.286*k),0x16191f,G.rubber,m,1)
     pipe(b,lip,m,suv?.033:.012,suv?carbon:chalk,suv?G.dark:G.paint,4)
     const z=mod(.5)
     b.tube([.546*k,R,z],[(B-.287)*k,R,z],radius,0x090c0f,G.rubber,12)
    }
   }
  }
  let last=A
  for(const axle of [front,back]){
   const start=axle-radius,finish=axle+radius
   segment(last,start-.017,near?12:medium?5:2)
   segment(start-.017,start,1)
   segment(start,finish,near?18:medium?9:5,true)
   segment(finish,finish+.017,1)
   last=finish+.017
  }
  segment(last,Z,near?9:medium?4:2)
  sculpt(b,(t,y)=>seam(k,link(t),y),near?54:medium?24:11,near?8:medium?4:2,chalk,G.paint,k>0)
  const window=(u:number,y:number):V=>{
   const p=rear(true,k,y),q=rear(false,k,y)
   const lower=hood(lerp(a,d.glass1,u),k)
   const top=dome(k,u)
   const point=between(lower,top,y)
   const wave=sin(pi*y)
   point[0]+=k*(.016+(van?.011:.036)*sin(pi*u))*wave
   point[1]+=(van?.018:.036)*wave
   return point
  }
  const rearEdge=van?.38:retro?.74:exotic?.741:suv?.91:.861
  const glassPart=(u:number,v:number)=>window(u*rearEdge,v)
  sculpt(b,glassPart,near?17:medium?9:4,near?7:medium?4:2,glass,pane,k>0)
  sculpt(b,(u,y)=>window(lerp(rearEdge,1,u),y),medium?6:2,medium?5:2,chalk,G.paint,k>0)
  if(medium){
   const frame=retro?.696:suv?.492:.536
   if(!van&&!exotic)pipe(b,y=>glassPart(frame,y),7,.038,plastic,G.dark,6)
   if(suv||id===15)pipe(b,y=>glassPart(.866,y),7,.022,plastic,G.dark,5)
   for(const h of [0,1]){
    pipe(b,t=>window(t,h),17,h?.028:.018,h?chalk:alloy,h?G.paint:G.silver,6)
    if(near)pipe(b,t=>offset(glassPart(t,h?.948:.053),k*.003,0,0),15,.013,plastic,G.dark,4)
   }
   if(near){
    pipe(b,t=>glassPart(.997,t),9,.016,plastic,G.dark,5)
    pipe(b,t=>glassPart(.005,t),9,.011,plastic,G.dark,5)
    pipe(b,t=>offset(window(t,.0),k*.032,-.012),18,.0048,plastic,G.dark,4)
   }
   const x=front+radius+.01,z=back-radius-.01
   const panels=exotic||retro||id===2?1:2
   const beam=(u:number)=>offset(side(k,lerp(x,z,u),D+.029),k*.021)
   pipe(b,beam,10,.041,suv||van?plastic:satin,G.dark,4)
   const mirror=window(.162,.119)
   const point=offset(mirror,.184*k,.021,-.056)
   b.beam(mirror,point,.044,plastic,G.dark)
   b.oval(...point,.102,.05,.076,chalk,G.paint,near?12:6,near?7:4)
   if(near)b.oval(...offset(point,0,0,.05),.09,.042,.036,glass,G.glass,10,5)
   if(near){
    for(let j=0;j<=panels;j++){
     const z0=lerp(x+.065,z-.06,j/panels)
     const rearDoor=j===panels
     const offsetZ=(t:number)=>z0-(j===0?.044:rearDoor?-.077:.128)*t*t+(j===0?.033:-.036)*sin(t*pi)
     const cut=(t:number)=>offset(side(k,offsetZ(t),lerp(D+.058,shoulder(offsetZ(t)),t)),k*.004)
     const edge=(t:number)=>offset(seam(k,offsetZ(1),1-t),k*.004,.002)
     pipe(b,cut,10,.0043,black,G.dark,4)
     pipe(b,edge,7,.0041,black,G.dark,4)
     if(j>0){
      const z=offsetZ(.817)-.157
      const stud=(t:number,up=0)=>side(k,z+(t-.5)*.167,lerp(D+.06,shoulder(z),.851)+up,.009)
      pipe(b,t=>stud(t),7,.019,black,G.dark,6)
      pipe(b,t=>offset(stud(.062+.87*t,.001),.013*k),5,.013,alloy,G.silver,7)
      b.oval(...offset(stud(.23,.002),.022*k),.006,.008,.013,sky,G.lamp,7,4)
     }
    }
    const line=(u:number)=>lerp(x-.047,z+.05,u)
    pipe(b,u=>side(k,line(u),shoulder(line(u))-.047,.005),21,.005,alloy,G.silver,4)
    pipe(b,u=>side(k,line(u),D+.088,.004),19,.0061,plastic,G.dark,4)
   }
   if(patrol||cab||retro||suv||id===7){
    const strip=(t:number)=>side(k,lerp(x,z,t),lerp(D,shoulder(lerp(x,z,t)),suv?.218:.604),.016)
    pipe(b,strip,16,cab?.028:.024,cab?0xe6fcff:patrol?0x2459a6:steel,cab||patrol?G.matte:G.silver,4)
    if(cab||patrol){
     const p=side(k,-.453,.402,.056)
     label(b,w,cab?'TAXI':'CITY  SECURITY',p[0],.422,-.453,cab?.516:.704,.106,pi*k*.5)
    }
   }
   if(suv){
    pipe(b,t=>changeY(dome(k*.848,t),.053),11,.026,plastic,G.dark,5)
   }
  }
 }
 if(near){
  const dashZ=a+.197
  const seats=van||suv?B*.485:B*.443
  const y=d.belt-.434
  b.box(0,d.belt-.362,(z+a)*.5,B*1.496,.319,z-a-.126,0x12141b,G.dark)
  b.box(0,d.belt-.092,dashZ,B*1.585,.147,.389,plastic,G.dark)
  b.box(0,d.belt-.072,z-.168,B*1.412,.096,.248,plastic,G.dark)
  const kneeZ=h+.161
  for(const k of [-1,1]){
   const pad:V=[k*seats,y+.253,kneeZ+.226]
   b.box(...pad,.415,.623,.136,graphite,G.cushion)
   b.oval(...offset(pad,0,.365,-.029),.146,.123,.071,plastic,G.cushion,10,6)
   b.beam(offset(pad,k*.096,.176,.026),offset(pad,k*.096,.383,.026),.022,steel,G.silver)
   b.box(k*(B-.208),d.belt-.138,(z+a)*.5,.146,.263,z-a-.146,plastic,G.dark)
   if(k>0||cab||id%3===1)passenger(b,k*seats,y+.068,kneeZ+.02,id+(k>0?0:29),k>0,clamp((H-.142-y-.193)/.56,.83,1.12))
  }
  const wheel=(u:number)=>arc([seats,d.belt-.036,kneeZ-.361],.166,TAU*u)
  pipe(b,t=>{
   const p=wheel(t)
   return [p[0],d.belt-.011+(p[2]-kneeZ+.361)*.878,kneeZ-.388-(p[2]-kneeZ+.361)*.391]
  },16,.021,black,G.dark,5)
  b.box(.0,d.belt+.016,dashZ+.196,.196,.106,.024,0x0a89b5,G.interior)
  if(!exotic&&!van)b.box(0,H-.156,h+.233,.209,.056,.053,0x262a33,G.dark)
 }
 if(cab||patrol){
  const y=H+.102
  b.box(0,y-.057,.04,cab?.419:.91,.107,.201,0x10141d,G.dark)
  for(const k of [-1,1]){
   if(cab){
    b.box(0,y,.04,.428,.137,.19,0x1b3031,G.glass)
    if(medium)label(b,w,'TAXI',0,y,.04+k*.103,.344,.112,k>0?pi:0,0x88ffd2)
   }else b.box(k*.23,y,.04,.412,.073,.22,k===1?0x0771ff:0xff1628,k===1?G.blue:G.red)
  }
 }
}
function coach(b:Batch,w:Lettering,d:Envelope,lod:number){
 const {half:l,beam:W,height:H,front,back}=d
 const black=0x0c171c,window=0x1d3544,white=0xecf2f0
 const near=lod===0,medium=lod<2
 // Sides are inset around the axles. Central fascia ribbons separate
 // unbroken strips of glazing on the two passenger decks.
 b.box(0,.641,0,(W-.339)*2,.923,l*2-.23,plastic,G.dark)
 b.box(0,H-.127,0,W*2-.096,.206,l*2-.27,0xced9ca,G.lamp)
 b.box(0,2.582,0,W*2,2.955,l*2-.241,chalk,G.paint)
 b.box(0,4.186,-1.893,1.6,.243,3.28,0xa3abb1,G.dark)
 b.box(0,4.187,2.53,1.6,.236,3.42,alloy,G.matte)
 for(const k of [-1,1]){
  const x=k*W
  const border=(z:number,y:number,h:number,len:number,c:number,f:number,at=.018,w=.08)=>{
   b.box(x+k*at,y,z,w,h,len,c,f)
  }
  const ends=[-l+.113,front-.592,front+.592,back-.592,back+.592,l-.113]
  for(let i=0;i<ends.length;i+=2){
   const a=ends[i],u=ends[i+1]
   border((a+u)*.5,.679,.901,u-a,chalk,G.paint,-.082,.163)
   border((a+u)*.5,.253,.139,u-a,plastic,G.dark,-.08,.167)
  }
  border(-.01,.985,.286,2*l-.292,chalk,G.paint,-.048,.13)
  for(const axle of [front,back])if(medium){
   const tire=(t:number):V=>[x,.533+.585*sin(pi*t),axle+.588*cos(pi*t)]
   pipe(b,tire,14,.061,plastic,G.dark,5)
   b.tube([.72*k,.521,axle],[.892*k,.521,axle],.587,0x101210,G.rubber,12)
  }
  const doors=[-5.083,-.367,4.942]
  const floor=k===-1?1.75:1.794
  for(const [y,h] of [[floor,1.123],[3.363,1.322]]){
   border(-.02,y,h,2*l-.281,black,G.dark,.011,.034)
   if(!medium){
    border(0,y,h*.92,2*l-.312,window,G.glass,.032,.042)
    continue
   }
   for(let j=0;j<10;j++){
    const z=(j-4.5)*1.148
    border(z,y,h-.037,1.083,window,G.glass,.038,.035)
    if(near&&j%2===0){
     border(z,y+h*.431,.021,1.032,0xbaffff,G.lamp,.055,.01)
     border(z,y+h*.245,.023,1.037,black,G.dark,.057,.009)
    }
   }
  }
  border(0,2.571,.119,2*l-.281,0xc5f5ff,G.lamp)
  if(k<0)for(const z of doors){
   border(z,1.309,2.214,1.248,plastic,G.dark,.052,.05)
   for(const j of [-1,1]){
    border(z+j*.294,1.352,1.934,.514,window,G.glass,.083,.025)
    if(near)border(z+j*.287,.875,.047,.517,0xffc414,G.matte,.098,.027)
   }
  }
  if(medium){
   label(b,w,'S I N G A P O R E',x+k*.065,2.484,1.75,2.483,.21,k*pi/2)
   label(b,w,'BUS',x+k*.012,.761,-2.307,.995,.316,k*pi/2,black)
   for(let j=0;j<9;j++)border((j-4)*1.252,1.127,.045,.161,amber,G.lamp,.064,.024)
  }
  const z=k*(l-.019)
  b.box(0,.748,z,W*2-.136,1.039,.276,chalk,G.paint)
  b.box(0,2.742,z,W*2-.166,2.86,.267,black,G.dark)
  b.box(0,3.463,z+k*.14,W*2-.283,1.219,.067,window,G.glass)
  b.box(0,1.749,z+k*.146,W*2-.261,1.324,.061,k<0?window:plastic,k<0?G.glass:G.grille)
  b.box(0,2.576,z+k*.147,W*2-.207,.437,.052,plastic,G.dark)
  label(b,w,k<0?'36   •   CHANGI AIRPORT':'36',0,2.571,z+.181*k,k<0?2.121:.627,.342,k<0?0:pi,0xffc14b)
  if(medium){
   b.box(0,.321,z+k*.128,2.21,.203,.12,plastic,G.dark)
   b.box(0,1.076,z+k*.152,1.224,.077,.046,0xd5e9ec,G.lamp)
   plate(b,w,0,.586,z+k*.167,k,3)
   for(let i=0;i<9&&k>0;i++)b.box(0,1.24+i*.129,z+.191,1.693,.015,.033,satin,G.matte)
  }
  for(const q of [-1,1]){
   b.box(q*.962,.69,z+k*.144,.422,.328,.092,plastic,G.dark)
   b.box(q*.975,.751,z+k*.198,.348,.067,.034,k<0?daylight:red,k<0?G.head:G.tail)
   if(medium){
    b.box(q*1.115,.636,z+k*.198,.077,.145,.043,amber,G.turn)
    if(k<0){
     const p:V=[q*1.544,2.076,-l-.321]
     b.beam([q*1.17,2.78,-l-.1],p,.076,plastic,G.dark)
     b.box(...p,.158,.476,.192,plastic,G.dark)
    }
    for(const h of [3.981,1.081])b.box(q*1.055,h,z+k*.185,.11,.037,.031,k<0?sky:red,k<0?G.lamp:G.brake)
   }
  }
 }
}
