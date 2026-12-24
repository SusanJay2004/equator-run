import {cos,sin,smooth,type P} from '../math'
import {Course,makeKicker,type Kicker} from '../regatta'
import {WakeRace,type RegattaMap} from '../wakeline'
import {readLine,type Basin,type WakeLine} from '../raceTrace'
import type {Footing} from './footing'
import {alongside} from './roadstead'
import {seaSurface} from './coastline'
import type {Waypoint} from './places'

export const surfGate={x:-4095,z:3698.4}
export const slip=3749
export const surfDesk:Waypoint={...surfGate,id:'wake',title:'破浪俱乐部',en:'Siloso Water Sports',yaw:Math.PI,tilt:.149,mode:'foot',group:'生活'}
export const raceTitles=['西乐索冲浪杯','帆影追逐','环岛长航','空中花式','自由玩水']
export const surfDoors=raceTitles.map((title,j)=>j===0?surfDesk:{...surfDesk,id:'wake='+j,title})
export const surfLink=(id:string)=>id==='wake=0'?surfDesk:surfDoors.find(t=>t.id===id)
export const seaTracks=[
 new Course(0,{
  loop:[
   [-4432,3667],[-4297,3796],[-4178,3863],[-4142,3974],[-4228,4026],
   [-4401,3950],[-4539,3941],[-4706,3868],[-4831,3752],[-4868,3586],
   [-4780,3514],[-4631,3558],[-4522,3617]
  ],count:13,ramps:[1,4,8,11],laps:2,radius:23.6,hint:'从沙洲外侧出发，在西乐索海滩的弧形岸线前完成两圈。'
 }),
 new Course(1,{
  loop:[
   [-3622,4386],[-3524,4388],[-3429,4499],[-3389,4602],[-3361,4687],
   [-3262,4766],[-3138,4718],[-3178,4617],[-3306,4524],[-3312,4421],
   [-3235,4411],[-3159,4506],[-3078,4577],[-2987,4756],[-3049,4918],
   [-3237,4949],[-3515,4782],[-3556,4607],[-3718,4536],[-3758,4454]
  ],count:19,ramps:[1,6,15],laps:2,radius:15.217,hint:'从巴拉湾海岸切进双桅船队，左转绕过帆影。两圈，注意连续反向弯。'
 }),
 new Course(2,{
  loop:[
   [-4468,3648],[-4230,3855],[-3860,4056],[-3477,4306],[-3100,4645],
   [-2791,4940],[-2351,5280],[-2078,5434],[-1809,5423],[-1408,5224],
   [-884,4816],[-432,4480],[-216,4065],[-318,3588],[-660,3470],
   [-1140,3470],[-1462,3480],[-1620,3497],[-1770,3491],[-1880,3465],
   [-2054,3411],[-2357,3368],[-2636,3310],[-2853,3195],[-3004,3078],
   [-3090,2973],[-3176,2947],[-3318,2912],[-3470,2813],[-3650,2757],
   [-3800,2758],[-4120,2715],[-4460,2773],[-4915,2670],[-5172,2771],
   [-5200,2985],[-5025,3238],[-4811,3480],
  ],count:43,ramps:[1,4,7,11,15,20,25,30,35,40],laps:1,radius:27.24,hint:'顺着丹戎海岸绕过升涛湾，从布拉尼岛南面穿过跨海桥下，经过缆车回到西乐索。'
 })
]
// Each sample remains four bytes and has a distinct version byte. At
// these scales maximum horizontal quantisation error is under 0.53 m.
export const sentosaBasin:Basin={courses:seaTracks,tag:0x77,west:-5580,north:2399,dx:1.435,dz:1.212,east:128,south:5778}
export const readRide=(code:unknown)=>readLine(code,sentosaBasin)
const a=-4575,b=4204
export const schoolLoop=new Course(3,{
 loop:Array.from({length:12},(_,i)=>[a+151*cos(i*Math.PI/6),b-153*sin(i*Math.PI/6)]),
 count:8,ramps:[1,2,3,4,5,6,7,8],laps:0,radius:32,hint:''
})
const circus:Kicker[]=[
 ...schoolLoop.jumps.map((r,i)=>makeKicker(r,r.yaw,i,true)),
 makeKicker({x:a-10,z:b-28},.393,8,true),makeKicker({x:a+19,z:b+61},-2.748,9,true)
]
export const allFloats=[...circus,...seaTracks.flatMap(c=>c.jumps)]
export function pontoon(x:number,z:number,r=0){
 if(z<3681.6-r||z>slip+r)return false
 return Math.abs(x-surfGate.x)<(z<3711.2+r?23:z>slip-6.8-r?13.7:2.74)+r
}
export {boatLane} from './gatewayRoute'
export function outside(p:P){
 const {x,z}=p
 return x< -5551||x>74||z<2412||z>5737||pontoon(x,z,1.37)||alongside(p,1.51)
}
export function surfGain(_x:number,z:number){return .417+.583*smooth(3117,3636,z)}
export function launch(f:Footing,id:number,manual=false,trace?:WakeLine){
 const tideLine=seaSurface
 const cells=new Map<number,boolean>()
 const skiWater=(p:P)=>{
  if(outside(p))return false
  const x=Math.floor(p.x/2),z=Math.floor(p.z/2),key=x+4096*z
  const ready=cells.get(key)
  if(ready!==undefined)return ready
  const wet=f.wet(x*2+1,z*2+1,seaSurface,true)
  cells.set(key,wet)
  return wet
 }
 const sea:RegattaMap={
  basin:sentosaBasin,circus,allJumps:allFloats,stuntLoop:schoolLoop,loopStart:{...schoolLoop.at(-15),y:tideLine},
  launchBay:{x:surfGate.x,z:slip+26,y:tideLine,yaw:-2.657},coastGain:surfGain,tideLine,skiWater,courseNames:raceTitles
 }
 const ride=new WakeRace(id,manual,sea)
 if(trace?.track===id)ride.chase=trace
 return ride
}
