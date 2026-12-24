import * as T from 'three'
import {clamp,cos,heading,offset,sin,smooth} from '../../math'
import {voyageDuration,type Launch} from '../../boatPath'
import {RiverFilm,littleFisherman,eyeOnRiver,riverAim,moments,type RiverRoute} from '../../riverFilm'
import {seaLevel} from '../ground'

export const channelMarks=[[-846,-453],[-834,-413],[-810,-380],[-785,-358],[-765,-351],[-738,-357],[-710,-370],[-682,-386],[-648,-411],[-616,-423],[-565,-428],[-523,-425],[-472,-416],[-430,-402],[-370,-380],[-331,-359],[-300,-339],[-273,-314],[-250,-278],[-232,-222],[-223,-137],[-208,-92],[-173,-54],[-110,-25],[-53,-17],[-6,-39],[39,-63],[77,-97],[112,-143],[160,-196],[199,-217],[250,-222],[301,-214],[342,-188],[361,-148],[361,-95],[344,-26],[342,23]]
const course=new T.CatmullRomCurve3(channelMarks.map(([x,z])=>new T.Vector3(x,0,z)))
course.arcLengthDivisions=4256
export const channelLength=course.getLength()
const point=(d:number)=>course.getPointAt(clamp(d/channelLength))

// The two 79-second reels compress a real river journey. Use smooth
// Hermite speeds to slow the boat at each shutter mark, without cuts.
const marks=[[0,0,0],[5.18,65,8],[16,305,9],[27.57,553,3.6],[42.62,944,3.9],
 [57.6,1245,10],[71.713,1649,6.5],[voyageDuration,channelLength,0]]
export function filmDistance(t:number){
 let i=1
 while(i+1<marks.length&&marks[i][0]<t)i++
 const [a,d,p]=marks[i-1],[b,e,q]=marks[i]
 const u=clamp((t-a)/(b-a)),v=1-u
 return d+(e-d)*u*u*(3-2*u)+(b-a)*u*v*(p*v-q*u)
}
export function riverBoat(d:number,t:number,reverse=false):Launch{
 const u=point(d),next=point(d+1.63),prev=point(d-1.63)
 const yaw=heading(prev,next)
 const dx=sin(heading(u,next)-heading(prev,u))
 const side=reverse?-6.368:2.013
 const p=offset(u,yaw,0,side)
 return {...p,y:seaLevel+.019+.027*sin(t*1.781)+.013*cos(3.84*t+d*.166),
  yaw:reverse?yaw+Math.PI:yaw,roll:.011*sin(t*2.06+d*.214)-.079*dx,
  pitch:.009*cos(t*2.716+d*.024),s:d,pace:5.4}
}
export function timedLaunches(t:number,time:number){
 const d=filmDistance(t),a=riverBoat(d,time)
 a.pace*=smooth(0,2,t)*smooth(0,2,voyageDuration-t)
 const b=riverBoat(934+(42.62-t)*6.318,time+2,true)
 return [a,b]
}
export function angler(t:number,i=0){
 const p=littleFisherman(t,i)
 return {...p,x:p.x+89.697-365.872,z:p.z+235.315-369.128,y:p.y+seaLevel+1.73}
}
export const tripPlan:RiverRoute['scenes']=[
 {...moments[0],name:'李德桥早班',title:'READ BRIDGE',line:'船过克拉码头，先拍下桥头亮着的街灯。',aim:[-767,3.21,-353],angle:49},
 {...moments[1],name:'彩棚河岸',title:'CLARKE QUAY',line:'北岸一排仓库，水边的伞开得像花。',aim:[-597,5.52,-464],angle:43},
 {...moments[2],line:'右舷有三只水獭，找嘴里叼鱼的那只。',angle:16.5},
 {...moments[3],line:'蓝船在左舷，留住两艘船擦肩而过的瞬间。',angle:52},
 {...moments[4],name:'悬索与白塔',title:'CAVENAGH',line:'回头看，石门和悬索在水面上连成一线。',eye:'stern',aim:[38.9,4.693,-63.24],angle:52},
 {...moments[5],name:'水雾中的南风号',title:'RIVER TO BAY',line:'从鱼尾狮身旁回看船舷，在白色水雾里按下快门。',angle:34},
 {...moments[6],name:'初灯',title:'FIRST LIGHT',line:'第一盏灯亮起，桥头的灯光洒进河里。',aim:[-770,3.42,-352],angle:50},
 {...moments[7],name:'柯里门桥',title:'COLEMAN BRIDGE',line:'黄昏的路灯一排排亮起来，顺着铜色的栏杆取景。',aim:[-468,4.2,-402],angle:36},
 {...moments[8],name:'最后一抹余晖',title:'ELGIN BRIDGE',line:'天色暗下来，爱琴桥的拱肋开始发亮。',eye:'bow',aim:[-300,6.21,-339],angle:47},
 {...moments[9],angle:47},
 {...moments[10],name:'钢铁花冠',title:'ANDERSON BRIDGE',line:'桥边的镜头能同时拍到桁架和南风号的船尾。',at:58.415,aim:[108.25,3.493,-135.04],angle:56},
 {...moments[11],name:'星落滨海湾',title:'LIGHT ON THE BAY',line:'弯过河口，在金沙上空捕捉最后一朵花火。',aim:[949,163,125],angle:44}
]
const route:RiverRoute={
 scenes:tripPlan,
 launches:timedLaunches,
 aim:(v,b,t)=>{
  if(v.aim==='otters'){
   const p=angler(t)
   return {x:p.x,z:p.z,y:p.y+.346}
  }
  return riverAim(v,b,t)
 },
 eye:(a,key)=>{
  if(key==='pier'){
   // Sweep in over the public promenade, clear of One Fullerton's
   // stepped facade. The lion sits to port just before the boat turns.
   const f=smooth(1430,1645,a.s),g=smooth(1649,channelLength,a.s)
   return {x:243.716+7.11*f+18.81*g,y:29.17-22.12*f+3.67*g,z:-75.368+12.566*f-4.13*g}
  }
  if(key==='high')return {x:-171.87,y:59.78,z:-32.693}
  if(key==='arch')return {x:61.941,y:5.774,z:-98.314}
  return eyeOnRiver(a,key)
 },
 outboard:[0,-1,1,-1,0,0,0,0,0,0,0,-1]
}
export const voyage=(id:number,free=false)=>new RiverFilm(id,free,route)
