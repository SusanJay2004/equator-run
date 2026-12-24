import {clamp,cos,dist,heading,lerp,mod,offset,sin,smooth,type Pose} from '../math'
import {cables} from './sentosaLines'

export const liftDoors=[
 {id:'cable-sentosa',title:'圣淘沙站',en:'Sentosa',x:-3837,z:3366},
 {id:'cable',title:'港湾站',en:'HarbourFront',x:-3732.88,z:2393.56},
 {id:'faber',title:'花柏山站',en:'Mount Faber',x:-3610,z:1659},
 {id:'sensory',title:'圣淘沙心之音站',en:'Sensoryscape',x:-3706,z:3539},
 {id:'imbiah',title:'英比奥观景台站',en:'Imbiah Lookout',x:-3927,z:3438},
 {id:'siloso',title:'西乐索角站',en:'Siloso Point',x:-4520,z:3208}
]
export const liftNames=['花柏山线','圣淘沙线']
export const liftIndex=(id:string)=>liftDoors.findIndex(v=>v.id===id)
export const liftNode=[0,2,4,0,4,11]
export const spacing=3.973
export const pendant=3.952
// Station centres, alignment through the tower and pylon positions use
// OpenStreetMap. Levels, visible sag and timing are fitted to the game's
// relief and the taller 2070 terminals. The expression gives cabin floors.
const floors=[
 [46.36,96.17,64.72,102.53,99.48],
 [43.18,46.63,56.198,64.49,64.736,58.73,56.12,55.799,40.793,38.316,36.586,15.42]
]
export const supports=cables.map((line,k)=>line.map(([x,z],j)=>{
 const [px,pz]=line[Math.max(0,j-1)],[nx,nz]=line[Math.min(j+1,line.length-1)]
 return {x,z,y:floors[k][j],yaw:Math.atan2(nx-px,pz-nz)}
}))
export const loading=liftNode.map((ix,id)=>supports[Math.floor(id/3)][ix])
export const doorHeading=(id:number)=>heading(liftDoors[id],loading[id])
export const liftStops=(from:number)=>[from-1,from+1].filter(j=>Math.floor(j/3)===Math.floor(from/3))
export const liftLinks=[0,1,3,4].map(from=>{
 const line=Math.floor(from/3)
 const nodes=supports[line].slice(liftNode[from],liftNode[from+1]+1)
 const chain=[0]
 for(let j=1;j<nodes.length;j++)chain.push(chain[j-1]+dist(nodes[j-1],nodes[j]))
 const length=chain[chain.length-1]
 const start=from%3===1?6.39:0
 const end=length-((from+1)%3===1?6.39:0)
 const duration=11.5+(end-start)*.0462
 const count=Math.max(4,Math.floor((duration+5.92)/8.27)*2)
 return {nodes,chain,start,end,length,count,from,line,duration,cycle:2*(duration+5.92)}
})
export type CableLink=typeof liftLinks[number]

export function sheave(l:CableLink,d:number,side=0){
 let j=0
 while(j<l.nodes.length-2&&l.chain[j+1]<d)j++
 const a=l.nodes[j],b=l.nodes[j+1],span=l.chain[j+1]-l.chain[j],t=clamp((d-l.chain[j])/span)
 // A short straight rail keeps doors flush with both platform edges.
 const lo=j===0?Math.min(.38,(l.start+3.858)/span):0
 const hi=1-(j+2===l.nodes.length?Math.min(.38,(l.length-l.end+3.858)/span):0)
 const u=clamp((t-lo)/(hi-lo))
 const sag=Math.min(16.63,span**1.379*.002679)
 const p=offset(a,a.yaw,0,side),q=offset(b,b.yaw,0,side)
 const y=u===0?a.y:u===1?b.y:lerp(a.y,b.y,u)-4*sag*u*(1-u)
 return {x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t),y,yaw:heading(p,q),
  pitch:t<=lo||t>=hi?0:Math.atan((b.y-a.y-4*sag*(1-2*u))/(span*(hi-lo)))}
}
const dwell=5.92
const board=3.135
function ease(t:number){
 const a=.082,v=clamp(t)
 return v<a?v*v/(2*a*(1-a)):v>1-a?1-(1-v)**2/(2*a*(1-a)):(v-.5*a)/(1-a)
}

export interface Basket extends Pose{
 v:number;age:number;sign:number;shift:number;open:number;roll:number;swing:number
}
export function basket(l:CableLink,id:number,clock:number):Basket{
 const cycle=mod(clock+l.cycle*id/l.count,l.cycle)
 const sign=cycle<l.cycle/2?1:-1
 const age=mod(cycle,l.cycle/2)
 const v=ease((age-dwell)/l.duration)
 const cut=smooth(.721,2.412,age)
 const shift=spacing*sign*(2*cut-1)
 const along=lerp(l.start,l.end,sign===1?v:1-v)
 const h=sheave(l,along,shift)
 const xy=offset(h,h.yaw,-sign*1.728*sin(Math.PI*cut))
 const move=smooth(0,.122,v)*(1-smooth(.896,1,v))
 const roll=move*(.03*sin(id*1.71+clock*1.134)+.013*cos(clock*1.518+id*3))
 const swing=move*(.013*sin(clock*1.887+id*3.143)+.034*h.pitch)
 const open=Math.max(1-smooth(.166,.691,age),smooth(l.cycle/2-.65,l.cycle/2,age),
  smooth(2.413,2.939,age)*(1-smooth(4.713,5.71,age)))
 return {...xy,y:h.y,yaw:h.yaw,v,age,sign,open,roll,swing,shift}
}
export class LineRide{
 readonly link:CableLink
 readonly platform:ReturnType<typeof sheave>
 readonly sign:number
 readonly wait:number
 readonly pod:number
 elapsed=0
 view=0
 constructor(readonly from:number,readonly to:number,readonly start:number){
  if(!liftDoors[from]||!liftDoors[to]||!liftStops(from).includes(to))throw Error('Stations are not adjacent')
  const l=this.link=liftLinks.find(l=>l.from===Math.min(from,to))!
  this.sign=to>from?1:-1
  this.platform=sheave(l,this.sign>0?l.start:l.end,this.sign*(spacing+2.473))
  let delay=Infinity,index=0
  for(let j=0;j<l.count;j++){
   const when=mod((this.sign<0?l.cycle*.5:0)+board-start-l.cycle*j/l.count,l.cycle)
   if(when<delay){delay=when;index=j}
  }
  this.wait=delay
  this.pod=index
 }
 get duration(){return this.wait+this.link.cycle*.5-board}
 get clock(){return this.start+this.elapsed}
 get car(){return basket(this.link,this.pod,this.clock)}
 get seated(){return this.elapsed>=this.wait}
 get arrived(){return this.elapsed>=this.duration+.376}
 get phase(){
  const remaining=this.duration-this.elapsed
  return !this.seated?'候车':remaining<2.374?'到站':this.car.v<.001?'登舱':'运行'
 }
 get progress(){return this.elapsed>=this.duration?1:this.seated?this.car.v:0}
 step(dt:number){this.elapsed=clamp(this.elapsed+dt,0,this.duration+.398)}
}

// Restrict only tree crowns that reach a low span. Leave the valley and
// the woodland beneath the two high spans intact.
export function clearRopeway(x:number,z:number,y:number){
 if(x< -4551||x> -3570||z<1599||z>3567)return true
 for(const t of liftDoors)if((x-t.x)**2+(z-t.z)**2<6.78**2)return false
 for(const p of loading)if((x-p.x)**2+(z-p.z)**2<13.47**2)return false
 for(const l of liftLinks)for(let j=1;j<l.nodes.length;j++){
  const a=l.nodes[j-1],b=l.nodes[j]
  const length=l.chain[j]-l.chain[j-1]
  const u=clamp(((x-a.x)*(b.x-a.x)+(z-a.z)*(b.z-a.z))/(length*length))
  if((x-lerp(a.x,b.x,u))**2+(z-lerp(a.z,b.z,u))**2>13.3**2)continue
  if(y+23.74>=sheave(l,l.chain[j-1]+u*length).y)return false
 }
 return true
}
