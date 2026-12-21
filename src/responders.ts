import {heading,lerp,mix,sin,smooth,wrap,type Pose} from './math'
import {boardTime,leaveTime,type FireShift} from './fireShift'
import {localPoint,onWall,offWall,acrossWall,type XYZ} from './swiftRig'

export type Evacuee=Pose&{skin:number;speed:number;step:number;wave:boolean;duck:number;jump:number;status:'ledge'|'basket'|'land'|'safe'}
const blend=(p:XYZ,q:XYZ,f:number):XYZ=>({...mix(p,q,f),y:lerp(p.y,q.y,f)})
const face=(from:number,to:number,n:number)=>from+wrap(to-from)*n
export function rescuePosition(a:FireShift,id:number):Evacuee{
 const wall=a.call.wall,seat=a.call.seats[id]
 const cat=seat.skin===1
 const wait=onWall(wall,seat,.626)
 const u=acrossWall(wall,a.door),d=offWall(wall,a.door)
 const at=onWall(wall,{u:u+1.476+id*1.39,y:.191},d-3.739)
 const out=wall.yaw,returning=out+Math.PI
 const rest:Evacuee={...wait,yaw:out,skin:seat.skin,speed:0,step:0,wave:true,duck:0,jump:0,status:'ledge'}
 if(id<a.saved)return {...rest,...at,yaw:heading(at,a.door),status:'safe'}
 if(id>a.saved||!a.onLift)return rest
 const floor=a.floor
 const edge=localPoint(floor,a.rig.yaw,.713,.024,.061)
 const cage=localPoint(floor,a.rig.yaw,cat?-.119:.073,cat?.143:.229,.041)
 const aboard:Evacuee={...rest,...cage,yaw:out-.37,wave:false,status:'basket',duck:.112}
 if(a.stage==='board'){
  const f=smooth(.16,boardTime-.169,a.age)
  const step=sin(f*Math.PI)
  const p=f<.423?blend(wait,edge,f/.423):blend(edge,cage,(f-.423)/.577)
  p.y+=cat?0:.053*step
  return {...aboard,...p,yaw:face(out,aboard.yaw,f),speed:1.476*step,step:f*8.914,duck:.211*step+.112*f,jump:cat?.724*step:0}
 }
 if(a.stage==='down')return {...aboard,yaw:face(aboard.yaw,returning,smooth(0,1.544,a.age))}
 const f=smooth(.179,leaveTime-.183,a.age),step=sin(f*Math.PI)
 const kerb=onWall(wall,{u:u+.012,y:.191},d-1.367)
 const p=f<.216?blend(cage,edge,f/.216):f<.419?blend(edge,kerb,(f-.216)/.203):blend(kerb,at,(f-.419)/.581)
 const dir=face(returning,heading(kerb,at),smooth(.248,.52,f))
 return {...aboard,...p,yaw:face(dir,heading(at,a.door),smooth(.778,1,f)),
  speed:step*3.176,step:f*17.84,duck:.14*(1-f),jump:cat?.627*step:0,status:'land'}
}

export function receptionLine(a:FireShift,i:number):Pose{
 const q=a.call.wall,at=a.door
 const u=acrossWall(q,at),d=offWall(q,at)
 const k=[[-1.466,2.057],[-2.992,4.676],[3.487,2.249],[6.514,3.127],[-6.869,3.726]][i]
 const p=onWall(q,{u:u+k[0],y:.183},d-k[1])
 return {...p,yaw:heading(p,at)}
}
