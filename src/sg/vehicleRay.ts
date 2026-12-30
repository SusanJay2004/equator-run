import {cos,sin} from '../math'
import type {Point} from './pavement'
import type {Body} from './traffic'

// Local coordinates for line of sight, passengers and the chase camera.
export function vehicleRay(a:Point,v:Point,c:Body){
 const x=a.x-c.x,z=a.z-c.z,dy=a.y-c.y
 // Invert the rendered YXZ transform once for both the glazing and
 // every occupant. A banked turn changes even the lateral coordinate.
 const u=cos(c.yaw),k=sin(c.yaw)
 const cp=cos(c.pitch??0),sp=sin(c.pitch??0),cr=cos(c.roll??0),sr=sin(c.roll??0)
 const right=x*u+z*k,forward=x*k-z*u,up=dy*cp-forward*sp
 const across=right*cr+up*sr,y=up*cr-right*sr,along=forward*cp+dy*sp
 const dx=v.x*u+v.z*k,dz=v.x*k-v.z*u,vup=v.y*cp-dz*sp
 const vx=dx*cr+vup*sr,vy=vup*cr-dx*sr,vz=dz*cp+v.y*sp
 return {across,y,along,vx,vy,vz}
}
