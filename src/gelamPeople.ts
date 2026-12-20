import {abs,at,cos,dist,dist2,heading,lerp,max,min,mix,mod,offset,P,polyLength,sin,smooth,TAU,wrap} from './math'
import {axis,gelamTables,lanes,lots,Lot,shopNav} from './gelam'
import type {Walker,Activity} from './promenade'

function circuit(points:P[]){
 const a=[...points,points[0]],len=polyLength(a)
 return (distance:number)=>{
  let s=mod(distance,len)
  for(let i=0;i<points.length;i++){
   const p=a[i],q=a[i+1],d=dist(p,q)
   if(s<=d||i===points.length-1){
    const h=heading(p,q),after=a[(i+2)%points.length]
    const angle=wrap(heading(q,after)-h)*smooth(d-1.31,d,s)
    return {...mix(p,q,s/d),yaw:h+angle}
   }
   s-=d
  }
  throw Error('Empty circuit')
 }
}
// Turning points stay inside the uncovered part of the forecourt. No crowd
// member has to be teleported from one end of a street to the other.
function ring(x:number,w:number,z0:number,z1:number){
 return circuit([
  at(x-w,z0),at(x-w*.46,z0-.836),at(x+w*.46,z0-.836),at(x+w,z0),
  at(x+w,z1),at(x+w*.46,z1+.836),at(x-w*.46,z1+.836),at(x-w,z1)
 ])
}
const paths=[
 {q:ring(axis,2.834,-386.18,-308.448),count:12,step:14.084},
 {q:ring(lanes[0],1.073,-433.89,-308.78),count:15,step:16.94},
 {q:ring(lanes[2],1.073,-436.17,-308.782),count:16,step:15.87},
 {q:circuit([at(632.6,-345.98),at(801.4,-345.98),at(801.4,-343.999),at(632.6,-343.999)]),count:10,step:33.585},
 {q:ring(axis,3.954,-383.331,-322.44),count:8,step:16.111}
]
type Put=(q:Walker)=>void
function person(q:P,yaw:number,seed:number,activity?:Activity,cover=false):Walker{
 return {...q,y:.196,yaw,seed,skin:(seed%31)%12,speed:0,step:0,panic:0,activity,cover}
}
export function hosts(b:Lot){
 const x=b.seed%2?1.057:-1.057
 return {...shopNav(b,1.712,x),yaw:b.yaw-Math.sign(x)*.671}
}
export function gelamCrowd(eye:P,time:number,rain:number,emit:Put){
 if(abs(eye.x-axis)>191||abs(eye.z+376)>167)return
 for(const [i,path] of paths.entries()){
  const speed=1.1+i*.135
  for(let k=0;k<path.count;k++){
   const seed=18497+i*1243+k*1627
   const cycle=time*.294+seed
   const s=k*path.step+time*speed+sin(seed)*1.673+sin(cycle)*1.051
   const pos=path.q(s)
   if(dist2(pos,eye)>87**2)continue
   const who=person(pos,pos.yaw,seed)
   who.speed=speed+.309*cos(cycle);who.step=s*3.75;who.bag=seed%3===1
   emit(who)
   if(i===0&&k%3===1){
    const right=-.87
    const q=offset(pos,pos.yaw,sin(time+seed)*.242,right)
    const partner={...who,...q,seed:seed+12323,skin:(seed*7)%12,step:who.step+.73,bag:false}
    partner.yaw+=sin(time*.717+seed)*.144
    emit(partner)
   }
  }
 }
 for(const [i,b] of lots.entries()){
  if(dist2(b,eye)>36**2||i%3===1)continue
  const seed=24567+i*1093,u=hosts(b)
  const act=i%7===0?'text':b.goods===4?'sip':i%4?'chat':'serve'
  const clerk=person(u,u.yaw+.077*sin(time*.741+seed),seed,act,true)
  emit(clerk)
  if(i%3===0){
   const x=offset(b,b.yaw,.252,.441*sin(seed))
   const near=person(x,heading(x,u),seed+705,(i%5===0?'camera':i%2?'chat':'text'),true)
   near.bag=i%4!==0
   emit(near)
  }
 }
 for(const [i,p] of gelamTables.entries()){
  if(dist2(p,eye)>59**2||i>=6&&rain>.456)continue
  for(const side of [-1,1]){
   if(side===-1&&i%3===1)continue
   const q=at(p.x,p.z+.929*side)
   const guest=person(q,heading(q,p),17937+i*67+side*149,side===1?'sip':'chat',true)
   guest.sit=.507
   emit(guest)
  }
 }
 if(rain<.391){
  for(const [i,x] of [-4.65,-3.984,1.652].entries())emit(person(at(axis+x,-338.02+i*.923),.046-x*.018,28951+i*573,i===0?'text':'camera'))
 }
}
