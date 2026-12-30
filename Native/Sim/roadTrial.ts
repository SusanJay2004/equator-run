import {dist,heading,offset,type Pose} from '../../src/math'
import {goldenShoe,type Parked} from '../../src/sg/island'
import type {Walker} from '../../src/sg/parade'
import type {Frame} from './desk'
import {Keys,type Driver} from './driver'
import type {Command} from './wire'

type Site={start:Pose;target?:Parked;person?:Walker;others:Parked[]}
export const streetTake=new WeakMap<Driver,Site>()

// A controlled street, with no random through traffic. After staging the
// same movement, wallet and dispatch code runs as it does in free roam.
const repeatAngle=(n:number)=>[1180,1181,1182,1184,1186][n-1195]??n
export function roadCue(g:Driver,c:Command){
 const {i}=g,{street:s,p}=i,t=c.id,k=repeatAngle(c.argument)
 const jump=k===1180,brush=k>=1183&&k<=1185,police=k>=1190
 if(t===1){
  i.sky.setTime('hold',k===1194?18.72:15.05)
  i.sky.weather='clear'
  i.population=i.trafficScale=0
  if(!g.enter({point:goldenShoe,yaw:goldenShoe.yaw,mode:'car',model:brush?9:5}))throw Error('Trial street')
  const start=p.pose(),take:Site={start,others:[]}
  streetTake.set(g,take)
  i.street.clear();i.crowd.clear();i.traffic.clear();i.parked.length=0
  i.others.length=0;p.invuln=0
  const park=(front:number,right:number,model:number)=>{
   const spot=offset(start,start.yaw,front,right)
   const y=i.pavement.at(spot.x,spot.z,start.y,.53)
   const v:Parked={...spot,y,yaw:start.yaw,mode:'car',model,durability:100,color:0,boost:100,power:0,id:105+i.parked.length}
   i.parked.push(v);take.others.push(v)
   return v
  }
  if(jump||police){
   p.mode='foot'
   if(jump){
    take.target=park(0,0,5)
    const a=offset(start,start.yaw,0,-2.158)
    p.place({...a,yaw:start.yaw,y:i.pavement.at(a.x,a.z,start.y,.38)})
   }else p.place(start)
  }
  if(!police&&!jump&&!brush){
   const big=k===1182
   take.target=park(big?10.8:7.16,k===1187?.827:0,big?8:4)
   if(k===1186)park(12.68,0,5)
  }
  if(brush){
   const spot=offset(start,start.yaw,3.316,k===1183?.566:k===1184?.05:-.54)
   take.person={...spot,y:i.pavement.at(spot.x,spot.z,start.y,.42),yaw:start.yaw+Math.PI,
    seed:313,phase:0,speed:0,look:0,style:5}
  }
  s.hosts=new Set(take.person?[[take.person]]:[])
  i.sync(false);i.follow.set(p.yaw,0)
 }
 if(t===143){
  if(police){
   g.career.patrol.alert(k-1189,'strike')
  }else if(!jump){
   p.speed=brush?k===1185?3.26:6.27:k===1186?21.28:15.997
   p.vx=p.speed*Math.sin(p.yaw);p.vz=-p.speed*Math.cos(p.yaw)
  }
 }
 if(jump){
  if(t===143)c.held|=Keys.Space
  if(t>=143&&t<161||t>=274&&t<337)c.held|=Keys.Right
 }
}
// Leave the follow camera and the car bodies entirely under game control.
// The bus crosses the parked taxi's rear line of sight during the orbit.
export function orbitCue(g:Driver,c:Command){
 const {i}=g,{p}=i,t=c.id,k=c.argument
 const foot=(k&1)===0
 if(t===1){
  i.sky.setTime('hold',k<1242?13.63:18.73)
  i.sky.weather=k<1242?'clear':'after'
  i.population=i.trafficScale=0
  if(!g.enter({point:goldenShoe,yaw:goldenShoe.yaw,mode:'car',model:5}))throw Error('No orbit site')
  const at=p.pose()
  if(foot){p.mode='foot';p.place(at)}
  i.traffic.clear();i.crowd.clear();i.street.clear();i.parked.length=0
  const a=offset(at,at.yaw,foot?-3.47:-6.308,0)
  i.parked.push({...a,y:at.y,yaw:at.yaw+Math.PI/2,mode:'car',model:k<1242?8:7,
    durability:100,color:0,boost:100,power:0,id:102})
  i.sync(false);i.follow.set(at.yaw,0)
 }
 if(t>163&&t<=643)c.dx=Math.PI/240
}

export function roadFrame(g:Driver,a:Frame,c:Command){
 const k=repeatAngle(c.argument),site=streetTake.get(g),close=c.argument>=1195
 if(!site||k>=1190)return
 const p=a.view,jump=k===1180,bike=k>=1183&&k<=1185
 const body=site.target??site.person!
 const d=dist(p,body)
 const az=site.start.yaw
 const focus=jump?site.start:{x:(p.x+body.x)*.5,z:(p.z+body.z)*.5}
 const profile=jump?close?.33:5.35:bike?close?.67:2.48:close?-1.191:-2.693
 const from=offset(focus,az,profile,jump?close?2.83:-2.84:bike?close?-1.003:5.083:close?-6.25:-.367)
 const up=jump?close?2.82:2.097:bike?close?6.13:1.87:close?2.81:11.41+.56*d
 const aim=jump?1.455:.899
 a.lens.set([-100*from.z,100*from.x,100*(site.start.y+up),heading(from,focus),
  Math.atan2(aim-up,dist(from,focus)),0,jump?42:bike?44:close?67:59])
 a.hide=false;a.cockpit=false
}
