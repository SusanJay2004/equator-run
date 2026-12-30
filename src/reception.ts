import {P,abs,at,clamp,cos,dist2,heading,lerp,mod,sin,TAU} from './math'
import {berth,decks,gangHeight,position,shipPoint,skyPool} from './liner'
import type {Walker,Activity} from './promenade'

export const tempo=120
export const barTime=4*60/tempo
export const rhythms=['碎步','摇摆','转身'] as const
export const onFloor=(p:P&{y:number})=>abs(p.y-decks[2])<.35&&abs(p.x-berth.x)<6.67&&abs(p.z-berth.z)<4.61
const north=Math.PI,west=-Math.PI*.5,east=-west
const colors=[4,7,12,9,1,5,2,11,13,15,10,8]
function person(i:number,x:number,z:number,floor:number,yaw:number,activity?:Activity):Walker{
 const y=floor===-1?gangHeight(z+berth.z)+.028:decks[floor]+.073
 return {x:berth.x+x,y,z:berth.z+z,yaw,step:i,speed:0,skin:colors[i%colors.length],seed:475+i*393,panic:0,cover:true,activity}
}
const staticGuests:Walker[]=[]
const stand=(...args:Parameters<typeof person>)=>{
 const a=person(...args)
 staticGuests.push(a)
 return a
}
for(const s of [-1,1]){
 const k=s<0?0:23
 const yaw=s>0?west:east
 for(let i=0;i<3;i++){
  const v=stand(k+i+1,s*(8.93+i*.46),-73.895-i*1.269,-1,north,i===1?'text':'chat')
  v.cover=false;v.bag=i===0
 }
 stand(k+4,s*4.686,-67.04,-1,yaw*.571,'wave').crew=true
 stand(k+5,s*4.123,-14.4,0,yaw*.531,'chat').crew=true
 stand(k+6,s*6.864,-15.325,0,east*.723,'camera')
 stand(k+7,s*30.823,-6.661,0,yaw,'chat')
 stand(k+8,s*30.924,-8.23,0,0,'sip')
 stand(k+9,s*46.83,6.952,0,north,'call')
 stand(k+10,s*49.73,8.118,0,0,'text')
 stand(k+11,s*23.14,5.016,0,yaw,'camera')
 stand(k+12,s*22.77,6.143,1,yaw,'camera')
 stand(k+13,s*3.17,9.768,1,0,'sip')
 stand(k+14,s*48.412,7.829,1,0,'chat')
 stand(k+15,s*48.308,9.076,1,north,'sip')
 stand(k+16,s*60.65,-10.507,1,0,'camera').cover=false
 stand(k+17,s*73.53,-12.295,0,north,'chat')
 stand(k+18,s*72.76,-10.903,0,0,'sip')
 stand(k+19,s*83.646,-2.41,0,east,'camera')
 stand(k+20,s*2.851,10.308,2,north,'camera').cover=false
 stand(k+21,57.022,s*4.883,2,east,'text').crew=true
 stand(k+22,65.66,s*9.136,1,s>0?0:north,'chat')
 for(const sign of [-1,1]){
  for(const [i,u] of [1,3].entries()){
   const a=stand(80+k+sign*5+i,s*(u*4.59+.417),sign*10.112,0,sign<0?north:0,i?'sip':'chat')
   a.sit=.596
   const v=stand(82+k+sign*5+i,s*(u*4.59+1.77),sign*10.112,0,(sign<0?north:0)-.36*s*sign,i?'chat':'text')
   v.sit=.596
  }
  const a=stand(85+k+sign*5,s*8.514,sign*5.433,2,sign<0?north:0,'sip')
  a.sit=.618
  for(const [i,x] of [27.83,53.93].entries()){
   const v=stand(86+k+sign*5+i,x*s,sign*4.117,1,sign<0?north:0,i?'call':'sip')
   v.sit=.611
  }
 }
}
const strolls:[number,number,number,number,number,number,number][]=[
 // U, V, end U, end V, level, walkers, pace.
 [-1.713,-75.73,-1.713,-15.298,-1,3,1.29],[1.713,-71.25,1.713,-17.811,-1,4,1.64],
 [-67.26,-15.754,74.27,-15.754,0,8,1.598],[-79.39,16.523,71,16.523,0,6,1.328],
 [-63.838,1.758,-24.734,1.758,0,3,1.372],[25.52,-1.328,64.115,-1.328,0,4,1.467],
 [-17.299,-6.276,18.27,-6.276,0,2,1.221],
 [-36.431,5.644,-26.1,5.644,0,1,1.346],
 [-69.162,-16.167,63.041,-16.167,1,7,1.247],[-74.229,14.637,70,14.637,1,4,1.559],
 [-67.31,-.775,-23.272,-.775,1,3,1.135],[24.2,1.163,56.734,1.163,1,3,1.442],
 [-49.279,13.471,48.235,13.471,2,4,1.587],[19.63,-3.04,32.79,-3.04,2,1,1.226]
]
export const partySize=staticGuests.length+strolls.reduce((n,q)=>n+q[5],0)+16
// All clocks are absolute so spectators and LAN guests see the same dancers.
export function reception(cam:P,t:number,show:(a:Walker)=>void,alert=0,spotlight=false){
 if(dist2(cam,berth)>257**2)return
 for(const a of staticGuests)show(a)
 let serial=201
 for(const [u,v,to,at,k,count,pace] of strolls){
  const dx=to-u,dz=at-v,d=Math.hypot(dx,dz),yaw=Math.atan2(dx,-dz)
  const vel=pace*(1+alert*.31),duration=d/vel,wait=3.26,journey=duration+wait
  for(let i=0;i<count;i++){
   const id=serial++,time=mod(t+id*151.94+i*journey/count,2*journey)
   const returning=time>=journey,f=time%journey
   let step=clamp(f/duration)
   const moving=step<1
   if(returning)step=1-step
   if(alert&&k===2&&v===-3.04)continue
   const a=person(id,lerp(u,to,step),lerp(v,at,step),k,yaw+(returning?Math.PI:0)+clamp((f-duration-2.651)*1.673)*Math.PI)
   a.speed=moving?vel:0
   a.step=vel*1.83*f*Math.PI
   a.cover=k>=0&&k<2
   if(!moving)a.activity=id%2?'text':'chat'
   a.bag=id%7===2
   a.crew=id%8===3
   show(a)
  }
 }
 for(let i=0;i<12;i++){
  const left=i%2===0,n=i>>1,x=(n%3-1)*4.137+(left?-.964:.964),z=(n<3?-2.143:2.143)
  const time=t*TAU/barTime+i*1.71,style=1+(n+i%3)%3
  const pose=person(380+i,x+.149*sin(time),z+.178*cos(time*.68),2,(left?east:west)+.183*sin(time),undefined)
  if(spotlight)pose.z+=Math.sign(z)*(abs(x)<2?2.066:.951)
  pose.step=time+i
  if(alert){pose.activity=i%3?'call':'text';pose.yaw=east}
  else pose.dance=style
  show(pose)
 }
 for(let i=0;i<4;i++){
  // Round ends keep the swimmer moving through the turn. The old
  // sinusoidal shuttle stopped entirely, then flipped a half turn.
  const speed=[1.184,.983,1.063,1.297][i],radius=.528,run=10.776
  const half=run+Math.PI*radius,path=mod(t*speed+i*.318*half,half*2)
  const sign=path<half?1:-1,d=path%half
  const a=Math.max(d-run,0)/radius
  const x=69.62+(i-1.5)*2.804-sign*radius*cos(a)
  const z=sign*(Math.min(run,d)-run*.5+radius*sin(a))
  const p=person(400+i,x,z,1,(sign===1?Math.PI:0)-a)
  p.swim=1;p.speed=speed;p.step=(.372+speed*.171)*TAU*t+i
  p.y=decks[1]
  show(p)
 }
}
