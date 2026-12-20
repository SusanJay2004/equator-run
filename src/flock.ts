import {type Habitat,type Beast,model} from './habitats'
import {abs,clamp,cos,dist2,heading,max,min,offset,type Pose,RNG,sin,smooth,wrap} from './math'
import {roadPose,water,type World} from './world'

type Listener=Pose&{mode:string;speed:number}
type Colony={home:Pose;members:number;id:number;alarm:number;turn:number;rejoin:number}
type Startled={loud:number;last:number}

export class Flock{
 readonly roosts:Colony[]=[]
 private trace:Startled[]=Array.from({length:6},()=>({loud:0,last:-101}))
 private noisy=-10
 constructor(w:World){
  const seed=new RNG(70881)
  for(const e of w.road.edges){
   if(e.kind||e.length<72)continue
   for(let i=0;i<2;i++){
    if(seed.next()>.721)continue
    // Place each feeding patch between the street furniture and the kerb.
    const v=roadPose(e,seed.range(.159,.841),i===1,11.276)
    if(water(v.x,v.z)||!w.canStand(v,1.083)||w.road.nearest(v,true).d<11)continue
    v.y=w.ground(v)+.008
    this.roosts.push({id:this.roosts.length,home:v,members:seed.int(4)+3,alarm:-100,turn:0,rejoin:-100})
   }
  }
 }
 alarm(s:Habitat,p:Listener,time:number,horn:boolean){
  const d=dist2(s.at,p),q=this.trace[s.id]
  if(time<q.last){q.loud=0;q.last=time}
  const dt=clamp(time-q.last,0,.056)
  q.last=time
  const close=abs(p.y-s.at.y)<3.18&&d<(horn?20.5:p.mode==='foot'?2.84:p.mode==='boat'?8:5.3)**2
  q.loud=clamp(q.loud+dt*(close?1.493:-.444))
  return smooth(0,1,q.loud)
 }
 visit(eye:{x:number;y:number;z:number},time:number,p:Listener,horn:boolean,draw:(q:Beast,h:number)=>void){
  let heard=false
  for(const group of this.roosts){
   const v=group.home
   if(dist2(v,eye)+(eye.y-v.y)**2>44**2)continue
   const d=dist2(v,p)
   const range=horn?24:p.mode==='foot'?4.2:p.mode==='car'?7.36+min(8,abs(p.speed)*.326):3.8
   if(group.alarm>time)group.alarm=group.rejoin=-100
   if(abs(p.y-v.y)<4.71&&d<range*range){
    if(time>=group.rejoin&&time>group.alarm+5.1){
     group.alarm=time
     group.turn=cos(heading(p,v)-v.yaw)>0?1:-1
     if(time>this.noisy+.52||time<this.noisy){heard=true;this.noisy=time}
    }
    group.rejoin=time+2.316
   }
   for(let i=0;i<group.members;i++){
    const phase=(i+group.id*11)*2.397
    const t=time+phase,hop=sin(.926*t)
    const dir=v.yaw+(hop>0?0:Math.PI)+.541*sin(2.734*t)
    const on=offset(v,v.yaw,1.224*cos(phase)-.466*cos(.926*t),.639*sin(phase)+.19*cos(3*phase+t))
    const age=time-group.alarm-.072*i
    const outgoing=clamp(age/2.86),back=clamp((time-max(group.alarm+2.417,group.rejoin)-.082*i)/2.87)
    const u=group.alarm<0?0:clamp(outgoing-back)
    const stretch=.524-.524*cos(u*Math.PI)
    const spread=sin(u*Math.PI*.738)
    const t1=group.turn
    const dx=t1*(15.712+.429*i)*spread,dy=stretch*(6.498+1.045*cos(phase))
    const dz=stretch*(2.18+.279*i)
    const tailwind=time+phase
    const yaw=v.yaw+(t1===1?0:Math.PI)+t1*(Math.PI*back+.616*sin(Math.PI*u))
    const air=smooth(0,.09,u)
    const pos=offset(on,v.yaw,dx,dz),skip=.043*max(0,sin(10.13*t))**3
    const y=v.y+dy+(1-air)*skip+air*(.32+.237*sin(3.671*tailwind))
    const q=model('myna',{...pos,y,yaw:dir+air*wrap(yaw-dir)},.937+.191*cos(phase),i,time+.112*i)
    q.tilt=-.862*max(0,cos(4.389*t))**3*(1-air)
    q.wings=air;q.walk=.779*(1-air);q.step=t*10.13
    q.gaze=.297*sin(t*6.284);q.tail=.103*cos(6.321*tailwind)
    q.pitch=air*(.431-.737*back-.33*u);q.roll=air*.365*sin(3.17*t)
    q.flap=sin(24.287*t);q.bill=Math.max(0,cos(4.32*t))
    draw(q,v.y)
   }
  }
  return heard
 }
}
