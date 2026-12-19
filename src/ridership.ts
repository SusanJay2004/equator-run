import {abs,clamp,dist2,heading,lerp,min,mod,P,sin,smooth} from './math'
import {activeTrains,arrival,carriageDoors,coachGap,headway,platformHeight,services,stations} from './rail'
import type {Walker} from './promenade'

export function commuters(t:number,eye:P,range:number,show:(a:Walker)=>void){
 const maxRange=min(range,86)
 if(min(abs(eye.z+290),abs(eye.z-670))>maxRange+14)return
 function person(x:number,z:number,yaw:number,seed:number,walk=0,step=0,sit=0,grip=false){
  show({x,y:platformHeight+.011,z,yaw,skin:seed%12,seed,step,speed:walk,panic:0,cover:true,bag:!sit&&!grip&&seed%11===3,sit,grip})
 }
 for(const p of stations){
  if((p.cx-eye.x)**2+(p.cz-eye.z)**2>(maxRange+37)**2)continue
  for(const k of [0,1]){
   const service=services[p.line*2+k]
   const side=-service.dir
   const phase=mod(t-arrival(service,0,p.id),headway)
   const cycle=Math.floor((t-arrival(service,0,p.id))/headway)
   const base=17403+p.id*1009+k*213
   for(const j of [-1,1]){
    const x=p.cx+(j<0?-13.5:10.6)
    for(let i=-3;i<=3;i+=3){
     const seed=base+127*i+8*j
     if(seed%3===1)continue
     person(x+i*.837,p.cz+side*8.614,side>0?0:Math.PI,seed,0,0,.591)
    }
   }
   for(let i=0;i<6;i++){
    const q=mod(t*(.891+.091*i)+i*17.17,114)
    const dx=q<=57?q:114-q
    person(p.cx-28.5+dx,p.cz+side*(7.326-.486*(i%2)),q<57?Math.PI/2:-Math.PI/2,base+i*29,1.13,dx*3.6)
   }
   for(const j of [-1,0,1])for(const [index,d] of carriageDoors.entries()){
    const x=p.cx+j*coachGap+d,seed=base+452+31*j+541*index
    // Passengers exit on the centreline before either of the side queues enters.
    if(service.order[0]!==p.id&&phase>1.14&&phase<11.3&&seed%3!==1){
     const u=phase-1.14,a=clamp(u/2.913)
     const dx=Math.max(0,u-2.93)*1.93
     const z=lerp(2.923,6.923,a)
     if(dx<31-(x-p.cx))person(x+dx,p.cz+side*z,dx>0?Math.PI/2:side<0?0:Math.PI,seed+102,dx>0?1.93:1.39,4.518*u)
    }
    if(service.order.at(-1)===p.id)continue
    if(phase>6.14&&phase<9.6)continue
    const after=phase>=9.6
    for(let i=0;i<(seed%3===0?1:2);i++){
     const delay=3.18+i*.803
     const board=after?0:clamp((phase-delay)/2.143)
     if(board>=1)continue
     const arrive=after?clamp((phase-9.6-.4*(seed%17)-i*1.1)/3.67):1
     if(!arrive)continue
     const lane=i?-1:1
     const dx=lerp((1-arrive)*3.18+1.229*lane,.0,smooth(0,.489,board))
     const z=lerp(5.748+(1-arrive)*1.54,2.419,smooth(.281,1,board))
     const yaw=arrive<1?(side<0?-2.09:-.874):board>0?heading({x:x+dx,z:p.cz+z*side},{x,z:p.cz+2.17*side}):(side<0?Math.PI:0)+.34*lane
     person(x+dx,p.cz+side*z,yaw,seed+37*i+19*(cycle+(after?1:0)),arrive<1?1.23:board>0?1.67:0,arrive*12+board*13.026)
    }
   }
  }
 }
 activeTrains(t,q=>{
  if(dist2(q,eye)>77**2)return
  for(let j=-1;j<=1;j++)for(const s of [-1,1]){
   const x=q.x+j*coachGap
   if((x-eye.x)**2+(q.z-eye.z)**2>52**2)continue
   for(let i=0;i<4;i++){
    const seed=90371+q.service.id*1481+71*mod(q.run,247)+j*139+i*41+s*122
    if(seed%7===0)continue
    const a=i<2?-2.87:2.87,seat=(i%2?-1:1)*(1+(seed%3))*.492
    person(x+a+seat,q.z+s*1.227,(s<0?Math.PI:0)+.091*sin(.3*t+seed),seed,0,0,.482)
   }
   // Standing hand straps are mounted every 1.285 m along both aisles.
   const seed=32881+q.service.id*237+91*mod(q.run,126)+j*29+s*881
   if(seed%3!==2)person(x+(seed%2?.955:-3.351),q.z+s*.621,(s>0?Math.PI:0)+.086*sin(.44*t+seed),seed,0,0,0,true)
  }
 })
}
