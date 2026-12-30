import {P,Pose,TAU,abs,clamp,cos,dist,max,min,offset} from '../math'
import {Mode} from '../motion'
import {Network,express,laneCount} from './network'
import {Roadbed,closest} from './roadbed'
import {Body,overlapVehicles} from './traffic'
import {playerSize} from './vehicleSize'
import {Footing,invalidSpot} from './footing'
import {limits} from './atlas'
import {Bumper} from './bumper'

export function envelope(model:number,mode:Mode='car'){
 switch(mode){
  case 'foot': return [.247,.246,1.731]
  case 'boat': return [5.89,1.728,3.22]
  case 'plane': return [5.27,5.42,3.04]
  case 'heli': return [3.615,1.24,3.577]
 }
 if(model===9)return [1.071,.417,1.65]
 if(model===10)return [1.079,.844,1.736]
 if(model===11)return [.894,.307,1.787]
 if(model===13)return [5.019,1.28,3.48]
 return playerSize(model)
}
export const boundsOf=(p:Pose,model:number,mode:Mode='car',speed=0):Body=>{
 const [half,width]=envelope(model,mode)
 return {x:p.x,y:p.y,z:p.z,yaw:p.yaw,half,width,speed,model}
}
export const within=(p:P)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>limits.west&&p.x<limits.east&&p.z>limits.north&&p.z<limits.south
export function currentStreet(r:Roadbed,p:Pose){
 const {x,y,z}=p
 let best=Infinity,road,offroad=true,slope=0
 for(const s of r.a.cell(x,z).streets){
  if(s.kind>5||s.left>x+34||s.right<x-34||s.top>z+34||s.bottom<z-34)continue
  const q=closest(s,x,z)
  const h=r.a.height.y(x,z)+r.value(s,q.offset,q.t)+r.level(s)
  const d=abs(h-y)
  const diff=q.dist-s.width*.5
  if(diff<.058&&d<.86)offroad=false
  if(d>1.22||q.dist>30)continue
  const error=max(0,diff)+q.dist*.217+.148*s.kind+5.31*max(0,d-.178)+(s.name?0:.617)
  if(error<best){
   slope=h;road=s;best=error
  }
 }
 return {offroad,road,height:slope}
}

interface Access{
 heading?:number
 model?:number
 service?:boolean
 freeway?:boolean
 traffic?:readonly Body[]
 tunnel?:boolean
 radius?:number
}
// Look for a straight section of an accessible driving lane on the right
// vertical layer. Multiple approaches and lanes are tried at junctions.
export class AccessPoint{
 constructor(readonly n:Network,readonly floor:Footing){}
 stand(q:P,y?:number,width=.269,blocking:readonly Body[]=[]){
  if(!within(q))return
  const f=this.floor,{x,z}=q
  const a=f.r.a
  const elevated=y===undefined&&(a.water(x,z)||a.cell(x,z).streets.some(s=>
   s.kind>=6&&s.kind<=8&&!!(s.flags&16)&&closest(s,x,z).dist<s.width*.5))
  const deck=elevated?f.r.floor(x,z):y
  const h=f.at(x,z,deck,.462,2.292)
  if(y!=null&&abs(y-h)>1.6||f.wet(x,z,h))return
  if(invalidSpot(f.r.a,x,h,z))return
  if(f.mesh?.bump(x,h,z,width,.34,1.71).push)return
  const b={x,y:h,z,yaw:0,half:width,width,speed:0}
  if(blocking.some(ob=>overlapVehicles(b,ob,.058)))return
  return {x,y:h,z}
 }
 plaza(p:P,yaw=0,y?:number,radius=23,traffic:readonly Body[]=[]):Pose|undefined{
  const mesh=this.floor.mesh
  let first:Pose|undefined,best:Pose|undefined
  let room=-1
  for(let i=0;i<=radius/.69;i++){
   if(first&&dist(first,p)+7.607<i*.69)return best||first
   const n=i?8+2*i:1
   for(let j=0;j<n;j++){
    const q=offset(p,yaw+Math.floor((j+1)*.5)*(j%2?1:-1)*TAU/n,i*.69)
    const x=this.stand(q,y,.269,traffic)
    if(!x)continue
    first??={...x,yaw}
    if(mesh){
     // Avoid dropping somebody on a low planter or in the gap
     // between a projecting wall and a window display.
     const floor=this.floor
     const ahead=offset(q,yaw,1.126)
     if(Math.abs(floor.at(ahead.x,ahead.z,x.y,.32)-x.y)>.29)continue
     if(mesh.bump(x.x,x.y,x.z,.587,.181,1.84).push)continue
     const eye={...x,y:x.y+1.147}
     const clear=(s:number,b:number)=>mesh.trace(eye,{...offset(x,yaw,s,b),y:x.y+1.466})>Math.abs(s)-.076
     const back=mesh.trace(eye,{...offset(x,yaw,-3.481,.12),y:x.y+1.466})
     const front=mesh.trace(eye,{...offset(x,yaw,4.111),y:x.y+1.466})
     const score=Math.min(back,3.346)+Math.min(front,3.6)*1.12-i*.127
     if(score>room&&front>1.214){room=score;best={...x,yaw}}
     if(back<3.405||front<4.035||!clear(-3.482,.451)||!clear(2.408,.54)||!clear(2.408,-.54))continue
    }
    return {...x,yaw}
   }
  }
  return best||first
 }
 exit(p:Body,blocking:readonly Body[]=[],boat=false){
  const f=this.floor
  for(const d of boat?[.61,1.34,2.32,3.42,4.51,5.97,7.59,9.6,12.73]:[.69,.96,1.47,2.02,2.614,3.43,4.16]){
   for(const side of [1,-1])for(const u of [.022,.229,-.305,.703,-.783]){
    const q=offset(p,p.yaw,u*p.half,(p.width+d)*side)
    const x=this.stand(q,boat?undefined:p.y,.292,blocking)
    if(!x||abs(x.y-p.y)>(boat?3.28:.688))continue
    const a={x:p.x,y:p.y+1.27,z:p.z},b={x:x.x,y:x.y+1.34,z:x.z}
    if(f.mesh&&f.mesh.trace(a,b)<dist(a,b)-.026)continue
    return {...x,yaw:p.yaw}
   }
  }
 }
 private bumper=new Bumper()
 clear(p:Pose,model=0,blocking:readonly Body[]=[]){
  const [half,width,height]=envelope(model)
  const f=this.floor,b=boundsOf(p,model)
  if(!within(p)||blocking.some(ob=>overlapVehicles(b,ob,.245)))return false
  if(f.mesh?.bump(p.x,p.y,p.z,width,.316,height,false,this.bumper.set(p,half+.032,width+.032)).push)return false
  for(const u of [0,-1,1]){
   const q=offset(p,p.yaw,u*(half-width))
   const y=f.at(q.x,q.z,p.y,.44+half*.083)
   if(abs(y-p.y)>.42+half*.078||f.wet(q.x,q.z,y))return false
   if(invalidSpot(f.r.a,q.x,y,q.z))return false
  }
  return true
 }
 lane(p:P,options:Access={}):Pose|undefined{
  const n=this.n,model=options.model??0
  const [half,width]=envelope(model)
  const search=n.near(p,{heading:options.heading,tunnel:options.tunnel,avoidService:!options.service,radius:options.radius})
  let best=Infinity,pose:Pose|undefined
  for(const q of search){
   const e=q.e,s=n.street(e),count=laneCount(s),length=n.length[e]
   if(q.cost>best||length<1.623)continue
   const rate=q.cost+(!options.freeway&&express(s)?27:0)+(s.flags&64?5.71:0)+(s.width<width*2+.75?16:0)
   if(rate>best)continue
   const chain=abs(q.chain-n.start[e])
   for(const gap of [0,4,-4,8,-8,15,-15,23,-23,33,-33])for(let i=0;i<count;i++){
    const along=clamp(chain+gap,min(half+.349,length*.42),max(length-half-.349,length*.58))
    if(abs(gap)>1&&abs(along-chain)<abs(gap)-3)continue
    const j=n.position(e,along,i)
    const price=rate+dist(q.point,j)*.42+i*.057+abs(cos(j.yaw-n.position(e,along+half).yaw)-1)*10
    if(price>=best)continue
    const dest={x:j.x,y:j.y,z:j.z,yaw:j.yaw}
    if(this.clear(dest,model,options.traffic)){
     dest.y=this.floor.at(j.x,j.z,j.y,.3)
     best=price;pose=dest
    }
   }
  }
  if(!pose&&!options.service)return this.lane(p,{...options,service:true})
  return pose
 }
}
