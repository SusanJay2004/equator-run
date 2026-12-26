import {Batch,V,add,unit,sub,scale,tone,between,cross} from '../geometry'
import {smooth,sin,cos,TAU,clamp,lerp} from '../math'
import {Coach,Axis,sq,bell,offset,band,form,sgn,black,satin,carbon,chalk,alloy,red,sky,daylight,amber} from './coach'
import {K} from './lacquer'
import {archLiner,pipe,arc,sculpt,bezier,changeY,xyz,smoothChain,pi,up} from './loft'
export function shell(c:Coach){
 const {b,fast,hero,spec}=c
 const lo=c.nose(1),hi=c.stern(1)
 const lum=fast?0xb9f5ff:0xe4ffff
 const grid=(u:number,v:number)=>c.hood(2*u-1,lerp(c.nose(u*2-1),c.windowZ(true,u*2-1),v))
 const back=(u:number,v:number)=>c.hood(2*u-1,lerp(c.windowZ(false,u*2-1),c.stern(u*2-1),v))
 sculpt(b,grid,hero?54:18,hero?24:7,chalk,K.coat,true)
 sculpt(b,back,hero?42:17,hero?18:6,chalk,K.coat,true)
 // Undertray including the solid floor under the seats.
 b.box(0,.147,0,1.498,.082,4.014,0x060709,K.liner)
 for(const side of [-1,1]){
  const rail=(u:number,t:number)=>c.rail(side,u,lerp(lo,hi,t))
  sculpt(b,rail,hero?14:5,hero?111:36,chalk,K.coat,side>0)
  const crease=(t:number)=>c.rail(side,.823,lerp(lo+.025,hi-.025,t),.0011)
  if(hero)pipe(b,crease,86,.0013,alloy,K.silver,4)
  // Sample the cutouts radially, then monotonically through the lower
  // quarter. This avoids triangular slivers at either end of the arch.
  const gap=(a:number,z:number,count:number)=>{
   if(z-a<.00001)return
   sculpt(b,(u,v)=>c.side(side,lerp(a,z,u),v),count,hero?18:6,chalk,K.coat,side>0)
  }
  let prev=lo
  for(const [axle,ax] of c.axles.entries()){
   const edge=ax.z-ax.arch
   gap(prev,edge-.025,hero?(axle?47:11):(axle?14:4))
   gap(edge-.025,edge,6)
   const hollow=(u:number,v:number)=>c.side(side,ax.z-ax.arch*cos(pi*u),v)
   sculpt(b,hollow,hero?49:18,hero?9:3,chalk,K.coat,side>0)
   gap(edge+2*ax.arch,edge+2*ax.arch+.025,6)
   prev=ax.z+ax.arch+.025
   arch(c,side,ax)
  }
  gap(prev,hi,hero?9:3)
  // Rockers and front corner underbody.
  const opening=spec.front.z+spec.front.arch+.027,stop=spec.rear.z-spec.rear.arch-.027
  for(const [a,z] of [[lo,opening-spec.front.arch*2-.056],[opening,stop],[stop+spec.rear.arch*2+.054,hi]]){
   const rocker=(t:number,u:number)=>{
    const x=lerp(a,z,t)
    const d=a===opening
    const q=d?.023+.024*smooth(.577,1.,t):.031
    const pts=[[.733,.006],[.919,.054],[1.009,.056],[1.019,.025],[1.011,.001],[.948,-.007],[.73,-.009]]
    const j=Math.min(5,Math.floor(u*6)),h=u*6-j
    const width=c.width(x)*lerp(pts[j][0],pts[j+1][0],h)
    const y=c.apron(x)+lerp(pts[j][1],pts[j+1][1],h)-.011+(d?(.051*t**8):.011)
    return [side*width,y,x] as V
   }
   sculpt(b,rocker,hero?31:9,6,carbon,K.carbon)
   if(hero){
    pipe(b,t=>offset(rocker(t,.451),side*.003,.001),26,.0039,alloy,K.silver,4)
    pipe(b,t=>offset(rocker(t,.717),side*.001,.001),26,.0041,chalk,K.split,5)
   }
  }
  if(hero){
   const cut:((s:number)=>V)[]=[
    t=>c.hood(side*lerp(.592,.737,t),lerp(c.nose(.592)+.071,c.windowZ(true,.737),t),.0021),
    t=>c.hood(side*lerp(.682,.898,t),lerp(c.windowZ(false,.682),c.stern(.898)-.119,t),.00165)
   ]
   for(const curve of cut)pipe(b,curve,31,.00265,black,K.black,5)
   bonnet(c,side)
  }
  doors(c,side)
 }
 // Deck-mounted rear wing or flush lip.
 spoiler(c)
}
function arch(c:Coach,s:number,ax:Axis){
 const {b,hero}=c
 const path=(t:number,u:number,d=0)=>{
  const a=t*pi
  const radius=ax.arch+u
  const z=ax.z-radius*cos(a),y=ax.r+radius*sin(a)
  return c.waist(s,z,y,d)
 }
 const n=hero?58:22
 const inner=(t:number)=>path(t,-.0027,.0045)
 // Return the folded panel inwards and up into a dark wheel well.
 band(b,t=>path(t,0),t=>path(t,.03,.0084),chalk,K.coat,n,3)
 band(b,t=>path(t,.03,.0084),t=>path(t,.041,.001),chalk,K.coat,n,2)
 band(b,t=>path(t,.002,.0073),t=>path(t,-.004,-.048),carbon,K.carbon,n,2)
 band(b,inner,t=>[.643*s,ax.r+ax.arch*sin(pi*t),ax.z-ax.arch*cos(pi*t)],0x14151b,K.liner,n,2)
 if(hero){
  pipe(b,t=>path(t,.029,.0079),n,.00331,chalk,K.coat,6)
  pipe(b,t=>path(t,.002,.0042),n,.0031,satin,K.gloss,4)
 }
 archLiner(b,s*.578,s*.63,ax.r,ax.z,ax.arch,black,K.liner,26)
 for(const dir of [-1,1]){
  const edge=(t:number)=>{
   const z=ax.z+dir*(ax.arch+t*.026),y=c.lip(z)
   return c.waist(s,z,y)
  }
  band(b,edge,t=>[s*.649,edge(t)[1],edge(t)[2]],black,K.liner,7,1)
 }
}
function bonnet(c:Coach,s:number){
 const {fast,b}=c
 const f=(u:number,t:number,h=0)=>{
  const z=lerp(c.nose(.35)+.263,c.nose(.35)+(fast?.594:.748),t)
  const a=(fast?.297:.48)+(t-.529)*(fast?.314:.181)
  const w=(fast?.233:.094)*(.034+sin(t*pi)**.417)
  return c.hood(s*(a+(u-.5)*w),z,.0058+h)
 }
 sculpt(b,f,9,22,carbon,K.carbon)
 for(const r of [0,1])pipe(b,t=>f(r,t,.000681),18,.00226,black,K.gloss,5)
 const n=fast?4:7
 for(let j=1;j<n;j++){
  const p=j/n
  band(b,u=>f(u,p,.004),u=>f(u,p+.065,.0111),satin,K.gloss,9,2,true)
 }
 const a0=c.spec.front.z-.19
 for(let i=0;i<4;i++){
  const z=a0+.135*i
  const u=(t:number,d=0)=>c.rail(s,.201+.44*t,z+.058*t+d,.0065)
  band(b,t=>u(t),t=>u(t,.061),0x0a0a0e,K.gloss,9)
  pipe(b,t=>u(t,.056),10,.00531,carbon,K.carbon,5)
 }
}
function doors(c:Coach,side:number){
 const {b,fast,hero}=c
 // A converging air channel feeds the rear axle and its radiators.
 const inlet=(u:number,t:number,d:number)=>{
  const start=fast?.011:.329
  const z=lerp(start,.929,u)
  const y=lerp(.256+.028*u-.031*sin(u*pi),.295+(fast?.37:.321)*smooth(0,.918,u)+.046*u,t)
  return c.waist(side,z,y,d)
 }
 const edge=(u:number)=>inlet(u,1,.012)
 const floor=(u:number)=>inlet(u,0,.009)
 sculpt(b,(u,t)=>inlet(u,t,.0086),20,11,0x101522,K.mesh,true)
 const shell=(u:number,v:number)=>{
  const q=inlet(1,v,.004)
  const x=1.-.184*smooth(.47,1.,v)
  return between(q,offset(inlet(x,v,.013),side*.027,.072*v,-.051),u)
 }
 sculpt(b,shell,5,14,chalk,K.coat,true)
 pipe(b,edge,23,t=>.007+.022*t,satin,K.gloss,8)
 pipe(b,floor,21,t=>.005+.015*t,carbon,K.carbon,6)
 if(fast){
  const blade=(t:number)=>c.waist(side,lerp(-.64,.955,t),.164+.349*t**2,.121*Math.sin(pi*t))
  band(b,blade,t=>offset(blade(t),-.057*side,.049,-.04),chalk,K.coat,38,4)
  pipe(b,blade,36,.0167,carbon,K.carbon,7)
 }
 if(!hero)return
 for(let i=0;i<4;i++)pipe(b,t=>inlet(.416+.532*t,.13+i*.195,.017),17,.005,0x36393e,K.gloss,4)
 // Flush handle, reflected undercut and shut lines wrap the shoulder.
 const join=fast?.434:.67
 const p=(z:number,y:number,d=.00335)=>c.waist(side,z,y,d)
 const front=-.803
 const shut=[[front,c.shoulder(front)],[front+.014,.51],[front+.064,.277],[front+.113,.215],[front+.17,.203],[.071,.229],[join-.108,.468],[join-.037,.619],[join,c.shoulder(join)]]
 for(let i=0;i<shut.length-1;i++){
  const [a,b0]=shut[i],[z,h]=shut[i+1]
  pipe(b,t=>p(lerp(a,z,t),lerp(b0,h,t)),11,.00313,black,K.black,5)
 }
 for(const end of [front,join])pipe(b,t=>c.rail(side,t,end,.00281),14,.0035,black,K.black,5)
 const grab=(u:number,v:number)=>p(join-.265+.182*u,.704+.017*u+v*.031,.0066)
 sculpt(b,grab,11,3,0x12151d,K.gloss)
 pipe(b,t=>p(join-.244+.157*t,.726+.017*t,.0101),11,.00726,alloy,K.silver,6)
 // Lower fender exit behind the front wheel.
 const duct=(u:number,t:number)=>p(-.954+u*.118+.055*t,.294+t*(.326-u*.056),.012-.008*u)
 sculpt(b,duct,5,10,black,K.mesh)
 for(let i=0;i<3;i++)pipe(b,t=>duct(.12+.303*i,t),11,.0082,carbon,K.gloss,5)
}
function spoiler(c:Coach){
 const {fast,b,hero}=c
 const {fin}=c
 const hinge=c.spec.tail-.191
 for(const s of [-1,1]){
  const z=hinge-.014
  if(!fast){
   b.beam([s*.536,.787,z+.093],[s*.536,.891,z+.017],.058,black,K.gloss,.099)
   fin.beam([s*.536,-.116,.031],[s*.536,.021,.019],.0471,satin,K.alloy,.068)
  }
  if(fast){
   b.beam([s*.44,.836,z-.09],[s*.446,1.053,z],.054,black,K.carbon,.08)
   b.beam([s*.602,.836,z-.13],[s*.451,1.009,z-.041],.024,alloy,K.silver,.046)
  }
 }
 const wing=(u:number,v:number):V=>{
  const x=u*2-1
  const z=(v-.5)*(fast?.232:.142)+.109*(1-x*x)
  const y=(fast?.034:.014)*(1.-Math.cos(pi*v))+.024*x*x
  return [x*(fast?1.014:.914),y,z]
 }
 const lower=(u:number,v:number)=>changeY(wing(u,v),-.031+.012*Math.sin(v*pi))
 const k=fast?K.carbon:K.coat,col=fast?carbon:chalk
 sculpt(fin,wing,31,7,col,k,true)
 sculpt(fin,lower,24,5,black,K.carbon)
 for(const n of [0,1]){
  band(fin,t=>wing(t,n),t=>lower(t,n),col,k,31)
  band(fin,t=>wing(n,t),t=>lower(n,t),carbon,K.carbon,9)
  if(fast){
   const s=n*2-1
   const path:V[]=[[s*1.012,.031,-.139],[s*1.021,.112,.126],[s*1.023,-.009,.146],[s*1.011,-.064,-.079]]
   fin.quad(path[0],path[1],path[2],path[3],carbon,K.carbon)
   fin.beam(path[0],path[1],.0078,chalk,K.coat)
  }
 }
 if(hero)pipe(fin,t=>changeY(wing(lerp(.143,.857,t),1),-.014),35,.0048,red,K.tail,6)
}
