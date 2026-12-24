import {type Pose} from '../math'
import {atHill} from './hillStreet'

// Fictional tenants in existing streets. The truck pivots set the spray
// distance. The named urban districts are separate from the story.
const layout=[
 // Collyer Quay · base 46595387
 [5.280687,341.998958,2.586801,15.521035,353.168866,1.035377,0.133,19.22,14.834159],
 // Cross Street · base 172768812
 [-648.025049,288.234814,0.559586,-640.646395,271.144922,-1.05165,0.129204,12.1,18.514156],
 // Shenton Way · base 611285861
 [-243.544197,837.366568,-1.033981,-259.29781,831.273962,-2.592812,0.138504,23.137,16.619754],
 // Lorong 5 Toa Payoh · base 169844051
 [229.739022,-5406.933595,-1.570796,204.302988,-5404.11307,-3.123246,6.781825,22.62,25.384282],
 // Changi North Crescent · base 124486602
 [12907.727859,-7085.135376,-0.61209,12891.16416,-7103.819551,-2.182901,15.593369,28.73,24.809243],
]
export const incidents=layout.map(([u,v,angle,x,z,yaw,y,width,d])=>({
 wall:{x:u,z:v,y,yaw:angle} as Pose,truck:{x,z,y,yaw} as Pose,width,d,
 dx:Math.sin(angle),dz:-Math.cos(angle)
}))
const hill=atHill(0,0)
const hx=Math.cos(hill.yaw),hz=Math.sin(hill.yaw)
// Reserve clear access before placing lamps, kiosks or trees.
export function onApron(x:number,z:number){
 if(x< -250&&x> -342&&z< -631&&z> -724){
  const u=(x-hill.x)*hx+(z-hill.z)*hz,v=(z-hill.z)*hx-(x-hill.x)*hz
  if(u> -22&&u<24&&v> -25.6&&v<.9)return true
 }
 if(x< -684||x>12965||z>882||z< -7150)return false
 for(const q of incidents){
  const px=x-q.wall.x,pz=z-q.wall.z
  if(Math.abs(px)>51||Math.abs(pz)>51)continue
  const d=px*q.dx+pz*q.dz
  if(d>=-1.41&&d<=q.d+14&&Math.abs(pz*q.dx-px*q.dz)<q.width*.5+4.272)return true
 }
 return false
}
