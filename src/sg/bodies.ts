import type {Mount} from '../separate'
import {cabin} from './trafficCabin'
import {frontLatch} from './trafficSeats'
import {roadPlate} from './roadPlate'
import {crest} from './carDetails'
import {lights} from './vehicleLamps'
import {service,lightbar} from './serviceCar'
import {valance,wing,hatch,freight} from './vehicleTrim'
import type {Faces} from './facialMesh'
import {vista} from './vista'
import {V,Batch,between,tone} from '../geometry'
import {clamp,cos,sin,smooth,lerp,TAU} from '../math'
import {Lettering} from './wordmarks'
import {changeY,pipe,sculpt,bezier,pi} from './loft'
import {offset,band,sgn,black,satin,carbon,chalk,alloy,red,sky,daylight,amber} from './coach'

export const G={paint:1,glass:2,dark:3,silver:4,rubber:5,head:6,tail:7,turn:8,lamp:9,letters:10,brake:11,grille:12,red:13,blue:14,matte:15,emblem:16,spoke:17,disk:18,body:19,beam:20,glaze:21,interior:22,cushion:23,rolling:24,face:25,grip:26,shirt:27,groom:28,lens:29,pins:30,rider:31}
const graphite=0x252831,plastic=0x10151b,steel=0x999faa,bright=0xcfdae0
import {type Envelope} from './vehicleSize'
export {dimensions,type Envelope} from './vehicleSize'
type Tire=(b:Batch,x:number,y:number,z:number,w:number,r:number,side:number,lod:number,id:number)=>void
export function tyres(b:Batch,d:Envelope,lod:number,tire:Tire=trafficWheel){
 const {radius:r,track}=d
 const w=d.model===8?.312:.219
 for(const z of [d.front,d.back])for(const k of [-1,1])tire(b,k*track,r,z,w,r,k,lod,d.model)
}
// Rolling surfaces share one axis, from the shortest city hatch to
// a bus. The face is shaded in wheel space at every level of detail.
export function rimStyle(id:number){
 const disk=id===8?.559:id===7?.612:id===1?.671:id===17?.813:id===4?.693:id===16?.696:.74
 const spokes=id===14?9:id===8?10:id===15?12:id===2||id===16||id===7?6:5
 const split=id===17||id===1||id===5||id===16||id===4
 const turn=id===4||id===8||id===7?0:id===17?.342:id===2?-.268:id===5?.183:.122
 return {disk,spokes,split,turn}
}
function trafficWheel(b:Batch,x:number,y:number,z:number,w:number,r:number,k:number,lod:number,id:number){
 const n=lod===2?14:lod===1?18:28
 const {disk}=rimStyle(id),seat=disk*.919
 const rubber=0x22242a
 type Ring=[number,number,number,number]
 // Lateral position, radius and normal in the meridian plane.
 const rings:Ring[]=lod===2?[[-.5,1,0,1],[.43,1,0,1],[.47,disk,1,0]]:lod===1?
  [[-.5,.933,-.73,.69],[-.39,1,0,1],[.39,1,0,1],[.48,.935,.77,.64],[.518,disk,1,0]]:
  [[-.466,seat,-1,0],[-.518,.869,-.972,.237],[-.494,.941,-.855,.519],
   [-.414,.989,-.38,.925],[-.27,1,0,1],[.316,1,0,1],[.426,.987,.402,.914],
   [.498,.942,.886,.464],[.529,lerp(disk,1,.482),1,0],[.511,disk,.992,-.127]]
 const point=(m:Ring,j:number):V=>[x+k*w*m[0],y+r*m[1]*cos(TAU*j/n),z+r*m[1]*sin(TAU*j/n)]
 const dir=(m:Ring,j:number):V=>[k*m[2],m[3]*cos(TAU*j/n),m[3]*sin(TAU*j/n)]
 const round=(a:Ring,c:Ring,tint:number,material:number)=>{
  for(let i=0;i<n;i++){
   const j=i+1
   b.quad(point(a,i),point(a,j),point(c,j),point(c,i),tint,material,
    [i/n,a[0],j/n,c[0]],[dir(a,i),dir(a,j),dir(c,j),dir(c,i)])
  }
 }
 for(let j=1;j<rings.length;j++)round(rings[j-1],rings[j],rubber,G.rolling)
 const rim:Ring=[.511,seat,1,0],edge=rings.at(-1)!
 if(lod===0){
  const lip:Ring=[.537,disk,.512,.853],band:Ring=[.538,disk*.958,.988,-.154]
  round(edge,lip,steel,G.spoke)
  round(lip,band,bright,G.spoke)
  round(band,rim,graphite,G.spoke)
 }else round(edge,rim,steel,G.spoke)
 for(let i=0;i<n;i++){
  b.tri([x+k*w*rim[0],y,z],point(rim,i),point(rim,i+1),alloy,G.disk,[k,0,0])
  b.tri([x+k*w*rings[0][0],y,z],point(rings[0],i+1),point(rings[0],i),0x16181c,G.rolling,[-k,0,0])
 }
}
export function label(b:Batch,w:Lettering,name:string,x:number,y:number,z:number,width:number,h:number,yaw:number,c=daylight){
 const uv=w.map.get(name)
 if(uv)b.panel(x,y,z,width,h,yaw,c,G.letters,uv)
}
export function plate(b:Batch,_w:Lettering,x:number,y:number,z:number,sign:number,_id:number,slim=false){
 roadPlate(b,[x,y,z],sign,false,slim)
}
export function composite(d:Envelope,w:Lettering,lod:number,omitRubber=false,faces?:Faces){
 const b=new Batch(false)
 if(!omitRubber)tyres(b,d,lod)
 if(d.model===8){if(lod===2)coach(b,w,d,lod);else vista(b,w,d,lod,false,faces)}
 else touring(b,w,d,lod,faces)
 return b
}
/** The close player shell and traffic instances start from the same stations.
 * A separate interior keeps the steering wheel, upholstery and rider dynamic. */
export function streetShell(d:Envelope,w:Lettering){
 const b=new Batch(false)
 return {b,...touring(b,w,d,0,undefined,true)!}
}
export const frontScreen=32
function touring(b:Batch,w:Lettering,d:Envelope,lod:number,faces?:Faces,boarding=false){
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
 let wingCentre:V=[0,0,0]
 const mounts:Mount[]=[]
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
  sculpt(b,windshield,n,near?8:medium?4:2,van&&!front?chalk:glass,van&&!front?G.paint:boarding&&front?frontScreen:pane,front)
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
   if(id===14||id===15||id===17)sculpt(b,tail,n,2,0x13141c,G.dark)
   valance(b,d,lod,surface)
   wing(b,d,lod,deck)
   hatch(b,d,lod,windshield,roof)
  }
  lights(b,id,lod,front,surface)
  if(medium){
   const y=lerp(D,upper(k*l),front?.322:.392)
   plate(b,w,0,y,k*(l+.097),k,id,!near)
   if(near){
    const center=surface(0,front?.673:.654,front?.042:.047)
    crest(b,...center,k,id)
    // Rubber plinth bridges the curve between the plate and sheet metal.
    b.box(0,y,k*(l+.053),.414,.088,.068,0x15181d,G.dark)
    for(const e of [-1,1]){
     const at=(u:number,v:number,q:number)=>surface(e*u,v,q)
     const dim=id===7?.111:.078
     const stalk=at(.679,.329,.024)
     const face=at(.679,.329,.031)
     b.tube(stalk,face,.0127,0x121821,G.dark,12)
     b.tube(at(.679,.329,.0312),at(.679,.329,.0321),.0098,0x526875,212,10)
     if(!front&&id!==4){
      const sweep=(t:number,h=0)=>at(.681+t*dim,.239+.012*t+h,.021)
      pipe(b,t=>sweep(t,-.003),5,.012,0x3c1311,G.dark,5)
      pipe(b,t=>offset(sweep(t),0,0,.0081),5,.0088,0xa0130d,254,5)
     }
    }
   }
  }
 }
 b.box(0,D+.015,0,B*1.627,.094,1.78*l,plastic,G.dark)
 if(boarding&&cab)mounts.push([0,b.vertices,false]) // cowl, windscreens and pillars
 for(const k of [-1,1]){
  const opens=boarding&&cab&&k===-1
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
    // Close the well at the same stations as the outer panel. Even from
    // below or at low detail there is no bright gap over the tyre.
    const inner=(u:number):V=>[k*(B-.342),lip(u)[1],mod(u)]
    band(b,lip,inner,0x16191f,G.rubber,m,1)
    if(medium)pipe(b,lip,m,suv?.033:.012,suv?carbon:chalk,suv?G.dark:G.paint,4)
    const centre:V=[(B-.342)*k,D+.006,mod(.5)]
    for(let j=0;j<m;j++)b.tri(centre,inner(j/m),inner((j+1)/m),0x090c0f,G.rubber)
    for(const end of [0,1]){
     const p=inner(end)
     b.tri(centre,p,[p[0],D,p[2]],0x090c0f,G.rubber)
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
  if(patrol||cab)service(b,w,k,front+radius+.01,back-radius-.01,side,d,lod)
  const rearEdge=van?.38:retro?.74:exotic?.741:suv?.91:.861
  const glassPart=(u:number,v:number)=>window(u*rearEdge,v)
  const frame=boarding&&cab?.381/rearEdge:retro?.696:suv?.492:.536
  // The forward quarter light stays in its gasket. The moving pane
  // runs from the hinge line to the centre pillar, not through the roof.
  const vent=(v:number)=>lerp(.111,.014,v)
  if(opens){
   const part=(from:(v:number)=>number,to:(v:number)=>number,across:number,moving:boolean)=>{
    const first=b.vertices
    sculpt(b,(u,v)=>window(lerp(from(v),to(v),u),v),across,9,glass,pane,false)
    mounts.push([first,b.vertices,moving])
   }
   part(()=>0,vent,3,false)
   part(vent,()=>frame*rearEdge,9,true)
   part(()=>frame*rearEdge,()=>rearEdge,11,false)
  }else sculpt(b,glassPart,near?17:medium?9:4,near?7:medium?4:2,glass,pane,k>0)
  sculpt(b,(u,y)=>window(lerp(rearEdge,1,u),y),medium?6:2,medium?5:2,chalk,G.paint,k>0)
  if(medium){
   if(van)freight(b,w,window,k,near)
   const fixed=b.vertices
   if(opens)pipe(b,v=>window(vent(v),v),9,.013,plastic,G.dark,6)
   if(!van&&!exotic)pipe(b,y=>glassPart(frame,y),7,.038,plastic,G.dark,6)
   if(suv||id===15)pipe(b,y=>glassPart(.866,y),7,.022,plastic,G.dark,5)
   if(opens)mounts.push([fixed,b.vertices,false])
   for(const h of [0,1]){
    const strip=b.vertices
    pipe(b,t=>window(t,h),17,h?.028:.018,h?chalk:alloy,h?G.paint:G.silver,6)
    if(near)pipe(b,t=>offset(glassPart(t,h?.948:.053),k*.003,0,0),15,.013,plastic,G.dark,4)
    if(opens&&h)mounts.push([strip,b.vertices,false])
   }
   if(near){
    const edges=b.vertices
    pipe(b,t=>glassPart(.997,t),9,.016,plastic,G.dark,5)
    pipe(b,t=>glassPart(.005,t),9,.011,plastic,G.dark,5)
    if(opens)mounts.push([edges,b.vertices,false])
    pipe(b,t=>offset(window(t,.0),k*.032,-.012),18,.0048,plastic,G.dark,4)
   }
   const x=front+radius+.01,z=back-radius-.01
   const panels=exotic||retro||id===2?1:2
   const beam=(u:number)=>offset(side(k,lerp(x,z,u),D+.029),k*.021)
   pipe(b,beam,10,.041,suv||van?plastic:satin,G.dark,4)
   const mount=b.vertices
   const mirror=window(.162,.119)
   if(boarding&&cab)b.beam(window(.151,0),mirror,.048,plastic,G.dark,.085)
   const point=offset(mirror,.184*k,.021,-.056)
   if(boarding&&k===1)wingCentre=point
   b.beam(mirror,point,.044,plastic,G.dark)
   b.oval(...point,.102,.05,.076,chalk,G.paint,near?12:6,near?7:4)
   if(near)b.oval(...offset(point,0,0,.05),.09,.042,.036,glass,G.glass,10,5)
   if(opens)mounts.push([mount,b.vertices,true])
   if(opens){
    // Return both cut edges into the interior panel. A bare sheet shows
    // a gap between the outer paint and the leather when seen end-on.
    const from=b.vertices
    const shell=(front:boolean,t:number):V=>{
     const edge=(y:number)=>front?-.92-.059*y:-.004-.107*y
     let z=edge(shoulder(0))
     for(let n=0;n<3;n++){
      const p=t<.81?side(k,z,lerp(.194,shoulder(z),t/.81)):seam(k,z,(1-t)/.19)
      z=edge(p[1])
     }
     return t<.81?side(k,z,lerp(.194,shoulder(z),t/.81)):seam(k,z,(1-t)/.19)
    }
    const inside=(front:boolean,t:number):V=>[-.756,lerp(.216,d.belt-.079,t),front?-.963:-.041]
    for(const front of [true,false]){
     sculpt(b,(u,v)=>between(shell(front,v),inside(front,v),u),2,22,plastic,G.dark,front)
     pipe(b,t=>between(shell(front,t),inside(front,t),.856),19,.009,plastic,G.rubber,6)
    }
    for(const t of [0,1]){
     const cap=(u:number,v:number)=>between(between(shell(true,t),shell(false,t),u),
      between(inside(true,t),inside(false,t),u),v)
     sculpt(b,cap,12,2,plastic,G.dark,!t)
     if(t)pipe(b,u=>cap(u,.649),13,.01,carbon,G.rubber,6)
    }
    b.box(-.837,.597,-.05,.06,.089,.016,satin,G.silver,-.15)
    b.box(-.837,.595,-.041,.045,.03,.008,black,G.dark,-.15)
    b.box(-.828,.337,-.031,.061,.036,.013,0xb81d25,G.matte)
    mounts.push([from,b.vertices,true])
   }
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
      const latch=j===1&&!opens?frontLatch(d):undefined
      const z=latch?.z??offsetZ(.817)-.157
      const y=latch?.y??lerp(D+.06,shoulder(z),.851)
      const stud=(t:number,up=0)=>side(k,z+(t-.5)*.167,y+up,.009)
      pipe(b,t=>stud(t),7,.019,black,G.dark,6)
      pipe(b,t=>offset(stud(.062+.87*t,.001),.013*k),5,.013,alloy,G.silver,7)
      b.oval(...offset(stud(.23,.002),.022*k),.006,.008,.013,sky,G.lamp,7,4)
     }
    }
    const line=(u:number)=>lerp(x-.047,z+.05,u)
    pipe(b,u=>side(k,line(u),shoulder(line(u))-.047,.005),21,.005,alloy,G.silver,4)
    pipe(b,u=>side(k,line(u),D+.088,.004),19,.0061,plastic,G.dark,4)
   }
   if(retro||suv||van){
    const strip=(t:number)=>side(k,lerp(x,z,t),lerp(D,shoulder(lerp(x,z,t)),suv?.218:.604),.016)
    pipe(b,strip,16,.017,steel,G.silver,4)
   }
   if(suv){
    pipe(b,t=>changeY(dome(k*.848,t),.053),11,.026,plastic,G.dark,5)
   }
  }
 }
 if(near&&!boarding)cabin(b,d,faces)
 if(cab||patrol)lightbar(b,w,d,lod)
 if(boarding)return {mounts,wingCentre,windshield:(u:number,v:number)=>rear(true,u*2-1,v)}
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
