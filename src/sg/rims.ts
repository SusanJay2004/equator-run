import {Batch,V,add,unit,scale,sub,between,cross,tone} from '../geometry'
import {sin,cos,TAU,lerp,smooth,clamp} from '../math'
import {Axis,offset,black,alloy,carbon,satin,red,amber,chalk,sky} from './coach'
import {K} from './lacquer'
import {pipe,arc,pi,sculpt} from './loft'

type Section=[number,number]
export function forging(ax:Axis,side:number,rim:number,fast:boolean,hero=true,interchangeable?:Batch){
 const {width,r}=ax
 const barrel=new Batch(),brake=new Batch()
 let b=barrel
 const face=interchangeable||barrel
 const half=width*.5
 const N=hero?58:20,R=r-.086
 const centre:V=[0,0,0]
 const radial=(x:number,r:number,a:number):V=>[x*side,r*cos(a),r*sin(a)]
 const lathe=(rows:Section[],ink:number,m:number,n=N)=>{
  for(let j=0;j<rows.length-1;j++){
   const [d,r1]=rows[j],[q,r2]=rows[j+1]
   const f=(a:number)=>unit([side*(r1-r2),cos(a)*(q-d),sin(a)*(q-d)])
   for(let i=0;i<n;i++){
    const t=i/n,a=t*TAU,k=(i+1)/n,u=k*TAU
    const p=f(a),v=f(u)
    b.quad(radial(d,r1,a),radial(d,r1,u),radial(q,r2,u),radial(q,r2,a),ink,m,[t,d/width,k,q/width],[p,v,v,p])
   }
  }
 }
 const r0=half-.084
 const rubber=0x292b32
 const rows:Section[]=[[-half+.012,R-.02],[-half,R+.021],[-half+.002,r-.031],[-half+.009,r-.013],[-half+.027,r-.002]]
 if(hero)for(let i=0;i<4;i++){
  const x=(i-1.5)*width*.184
  rows.push([x-.006,r],[x-.005,r-.007],[x+.004,r-.007],[x+.005,r])
 }
 rows.push([half-.027,r-.002],[half-.013,r-.008],[half-.006,r-.016],[half,r-.031],[half,R+.025],[half-.008,R+.013],[half-.004,R-.007])
 lathe(rows,rubber,K.rubber)
 const lip=half-.003
 const forged=rim===1?0xb68751:rim===2?0xd8d9d5:fast?0x8b8c96:0xc7c8ce
 b=face
 lathe([[lip-.015,R+.008],[lip,R+.005],[lip+.004,R-.006],[lip+.001,R-.016],[lip-.018,R-.021]],forged,K.alloy)
 b=barrel
 lathe([[lip-.009,R-.017],[-half+.015,R-.018],[-half,R],[-half+.012,R+.007]],0x151721,K.gloss)
 if(hero){
  lathe([[half-.003,r-.023],[half-.001,r-.025],[half-.003,r-.026]],0x3e4149,K.black)
  b=face
  lathe([[lip+.004,R],[lip+.005,R-.004]],rim===1?0xd9901a:alloy,K.silver)
  b=barrel
  for(let j=0;j<52;j++){
   const a=j*TAU/52
   for(const s of [-1,1]){
    const start=radial(s*width*.192,r+.00021,a)
    const end=radial(s*(half-.018),r-.00358,a+s*.041)
    b.beam(start,end,.0034,0x11141a,K.black,.0041)
   }
  }
  // Raised type lies on the outer wall, inside the shoulder radius.
  // The two sides are read in opposite directions around the axle.
  const mould=(word:string,centre:number,h:number)=>{
   const mid=r-.0464,pitch=h*.826/mid
   const norm:V=[side,0,0]
   for(const [i,ch] of Array.from(word).entries()){
    const glyph='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch)
    if(glyph<0)continue
    const u=glyph%8,v=Math.floor(glyph/8)
    const from=centre-side*(i-word.length*.5)*pitch,to=from-side*pitch*.947
    const at=(rad:number,angle:number)=>radial(half+.00119,rad,angle)
    const lo=mid-h*.5,hi=mid+h*.5
    b.quad(at(lo,from),at(lo,to),at(hi,to),at(hi,from),0x69696b,252,
     [(u+.101)/8,1-(v+.936)/8,(u+.899)/8,1-(v+.064)/8],norm)
   }
  }
  mould('EQUATOR',0,.0236)
  mould(fast?'TYPHOON  RS':'STRAITS  E',pi,.0229)
  const widthMm=Math.round(width*100)*10+5,ratio=Math.round(100*(r-R)/widthMm*200)*5
  mould(String(widthMm)+'  '+ratio+'  R'+Math.round(R*2000/25.4),pi*.5,.0159)
  mould('RADIAL  2070',-pi*.5,.0141)
  for(const c of [0,pi,pi*.5,-pi*.5])for(let j=0;j<9;j++){
   const a=c+.49+j*.068
   b.beam(radial(half+.00041,r-.048,a),radial(half+.00056,r-.039,a+.013),j%3?.0021:.0047,0x47474d,K.black,.00121)
  }
  // Flush valve, compression nut and cap are part of the rolling hub.
  const a=.284
  b.tube(radial(lip-.022,R-.022,a),radial(lip-.001,R-.042,a),.0061,black,K.rubber,10)
  b.tube(radial(lip-.002,R-.042,a),radial(lip+.008,R-.043,a),.007,alloy,K.alloy,9)
  b.tube(radial(lip+.008,R-.043,a),radial(lip+.016,R-.044,a),.0069,0x363c42,K.gloss,8)
 }
 // Cross drilled carbon-ceramic disk, bell and bolt crowns.
 b.tube(radial(r0-.028,0,0),radial(r0,0,0),R-.053,0x72757b,K.brake,hero?42:19)
 b.tube(radial(r0,0,0),radial(r0+.006,0,0),R*.391,0x383942,K.gloss,19)
 if(hero)for(let j=0;j<13;j++){
  const a=j*TAU/13
  b.tube(radial(r0+.003,.094,a),radial(r0+.013,.094,a),.0061,alloy,K.alloy,6)
 }
 b=face
 const rod=(t:number,start:number,end:number,sweep:number,r0:number,r1:number,w:number,c:number)=>{
  const get=(i:number,j:number,k:number)=>{
   const x=lerp(start,end,i)+.012*Math.sin(i*pi)
   const r=lerp(r0,r1,i)
   const a=t+sweep*smooth(.0,1,i)+j*w*(.72+.37*i+.21*sin(i*pi))/r
   return radial(x+k*(.015+.003*i),r,a)
  }
  for(let i=0;i<4;i++){
   const a=i*.25,d=a+.25
   for(const j of [-1,1])b.quad(get(a,j,-1),get(a,j,0),get(d,j,0),get(d,j,-1),0x292b31,K.gloss)
   b.quad(get(a,-1,0),get(a,1,0),get(d,1,0),get(d,-1,0),c,K.alloy)
   b.quad(get(a,-1,-1),get(a,1,-1),get(d,1,-1),get(d,-1,-1),satin,K.black)
   if(hero)b.beam(get(a,-1,0),get(d,-1,0),.00366,alloy,K.silver)
  }
 }
 const hub=half-.034
 const spokes=rim===1?12:rim===2?9:5
 for(let i=0;i<spokes;i++){
  const a=i*TAU/spokes
  if(rim===0||rim===3){
   rod(a,hub,lip-.019,.107*side,.045,.129,.026,forged)
   for(const l of [-1,1]){
    const delta=rim===3?.194*l:.229*side+.155*l
    rod(a+.107*side+.061*l,lip-.018,lip-.005,delta,.114,R-.011,l===1?.012:.018,l===1?forged:tone(forged,.58))
   }
  }else if(rim===1){
   for(const j of [-1,1])rod(a+j*.047,hub,lip-.005,.264*j,.051,R-.009,.00656,forged)
  }else rod(a,hub,lip-.006,.144*side,.041,R-.012,.037,forged)
 }
 b.tube(radial(hub-.034,0,0),radial(hub+.011,0,0),.061,0x3b3c42,K.gloss,19)
 b.tube(radial(hub+.011,0,0),radial(hub+.023,0,0),.036,forged,K.alloy,15)
 b.tube(radial(hub+.021,0,0),radial(hub+.026,0,0),.022,0x17151f,K.gloss,14)
 if(hero)for(let j=0;j<5;j++){
  const a=TAU*j/5
  b.tube(radial(hub+.007,.044,a),radial(hub+.017,.044,a),.0086,alloy,K.silver,6)
  b.beam(radial(hub+.027,0,0),radial(hub+.027,.013,a),.0031,fast?amber:chalk,K.alloy)
 }
 const y=ax.z<0?.212:.167
 const sideZ=ax.z<0?1:-1
 const cc=fast?0xef1b09:0xf49d12
 brake.oval(side*(r0+.013),.014,sideZ*(R-.09),.037,y*.616,.057,cc,K.gloss,12,8)
 for(const sign of [-1,1]){
  const v:V=[side*(r0+.027),.016+.05*sign,sideZ*(R-.09)]
  brake.tube(v,offset(v,side*.025,0,0),.035,cc,K.gloss,11,.031)
 }
 brake.box(side*(r0+.054),.011,sideZ*(R-.09),.014,.137,.041,cc,K.gloss)
 brake.box(side*(r0+.062),.01,sideZ*(R-.09),.002,.091,.011,black,K.black)
 return {rim:barrel.geometry(true),caliper:brake.geometry(true)}
}
