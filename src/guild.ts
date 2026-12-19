import {abs,at,cos,dist2,sin,TAU,P} from './math'
import type {Walker} from './promenade'
export const guild=at(-435,-10),dojoName='瑞声会馆'
export const ringRadius=6.45
export const atRing=(p:P)=>dist2(p,guild)<8.82**2
export const guildBlock=(p:P)=>p.x===guild.x&&p.z===guild.z
export const gateCorners=[-65,45]
// Two walkable gaps beside the central laksa counter lead to the west moon gate.
export const stallPitch=11.36
export const bays=[-24,-16,-8,8,16,24]
export const galleryLine=[-28,-21,-14,-7,7,14,21,28]
export type GuildBox=[number,number,number,number,number,number?]
export function guildSolids(){
 const result:GuildBox[]=[]
 const put=(...box:GuildBox)=>result.push(box)
 // Four roofs sit high above the open floor. The collision shapes leave the
 // doorways, the main stage and the entire central sparring ring accessible.
 put(0,-44,63,39,14,7.35)
 put(0,-44,53,32,22,13)
 put(0,-44,42,26,29.4,21.7)
 put(0,-44,32,21,38,28.9)
 put(0,-60.14,51.2,.73,8.8)
 put(0,-53.2,14.5,5.47,3.6)
 for(const k of [-1,1]){
  put(k*25.33,-44,.83,32.59,9.5)
  put(k*42.86,-33.57,.83,60.91,5.6)
  put(k*42.86,26.26,.83,46.64,5.6)
  put(k*42.86,0,1.89,7.22,6.8,5.29)
  put(k*25.09,49,35.58,.83,5.62)
  put(k*25.09,-64,35.58,.83,5.62)
  put(k*35.45,0,9.23,63.65,8.64,5.49)
  for(const z of galleryLine)for(const a of [32.3,38.55])put(k*a,z,.614,.614,5.83)
  for(const i of [-1,1]){
   put(8.87*k,49+2.8*i,.99,.99,8.7)
   put(3.84*k,49+2.8*i,.92,.92,8.7)
   put(k*35.5,i*41.53,9.78,9.76,15.28)
  }
  for(const x of bays)put(x,-44+k*13.4,1.02,1.02,7.92)
  for(const z of [-18,18])put(k*19.36,z,1.47,1.47,4.61)
 }
 put(0,49,24.7,10.3,13.1,6.64)
 return result
}
export function guildVolumes(put:(...a:GuildBox)=>void){
 for(const [x,z,w,d,h,c] of guildSolids())put(x+guild.x,z+guild.z,w,d,h,c)
 for(const z of gateCorners){
  for(const k of [-1,1])put(-520+k*11.542,z,1.42,1.42,9.45)
  put(-520,z,25.64,3.44,11.45,6.64)
 }
}
export function inCourt(p:P){return abs(p.x-guild.x)<43&&abs(p.z-guild.z)<63}
export function guildVisitors(cam:P,t:number,put:(p:Walker)=>void){
 if(dist2(guild,cam)>205**2)return
 for(let i=0;i<39;i++){
  const seed=i*1009+1437
  const base={seed,y:.207,panic:0,skin:seed%12,bag:i%7===3}
  if(i<24){
   const r=10.5+i%5*1.78,w=(i%2?1:-1)*(.837+(i%5)*.113)
   const a=TAU*i*.381966+t*w/r
   put({...base,x:guild.x+r*cos(a),z:guild.z+r*sin(a),yaw:a+(w>0?Math.PI:0),speed:abs(w),step:t*6.3+i})
  }else{
   const k=i%2===0?1:-1,a=.107*t+seed*.084
   put({...base,x:guild.x+k*(i%3?35.32:21.03),z:guild.z+23.58*sin(a),yaw:cos(a)>0?Math.PI:0,speed:1.45*abs(cos(a)),step:t*6.47+i,cover:i%3!==0})
  }
 }
}
