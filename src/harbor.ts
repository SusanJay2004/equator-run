import {abs,along,at,clamp,cos,dist,dist2,heading,max,min,mod,offset,P,polyLength,Pose,sin,turn,wrap} from './math'
type YardBody=P&{air:boolean;mode:string;speed:number;crouch:boolean}
type Cargo={style:string;x:number;z:number;w:number;d:number}

// All positions are in the same space as the container stacks. The yard has its own
// walkable lanes. Sending a pedestrian through the outer road graph here was a long detour.
export const getaway:Pose={x:-711.7,y:0,z:580,yaw:0}
export const entry:Pose={x:-715.4,y:.14,z:580,yaw:-Math.PI/2}
export const exhibits=[at(-766.5,555),at(-838.5,530),at(-814.5,605)]
export const pickup=at(-350,90)
export const relays=[at(-705,-290),at(-175,-290)]
export const exhibitsText=['在 A 区找货单','去 B 区取底片','在 C 区取回母带']
export const finalLeg=exhibits.length+1
export const scanRadius=3.75
export const copyTime=1.35
export const pulseRadius=32
export const pulseDelay=12
export const halfCone=.665
export const vision=34
export const yardLimit=270
export const scanAction=['取走货单','收好底片','收好母带']
const patrols=[
 [at(-742.5,580),at(-790.5,580),at(-790.5,530),at(-742.5,530)],
 [at(-862.5,555),at(-814.5,555),at(-814.5,505),at(-862.5,505)],
 [at(-814.5,630),at(-814.5,580),at(-862.5,580),at(-862.5,630)],
 [at(-766.5,605),at(-766.5,555),at(-838.5,555),at(-838.5,605)]
]
type Wall={left:number,right:number,top:number,bottom:number}
function ray(start:P,dx:number,dz:number,maxRange:number,walls:Wall[],pad:number){
 const ix=1/(dx||1e-10),iz=1/(dz||1e-10)
 for(const b of walls){
  const x1=(b.left-pad-start.x)*ix,x2=(b.right+pad-start.x)*ix
  const z1=(b.top-pad-start.z)*iz,z2=(b.bottom+pad-start.z)*iz
  const enter=max(min(x1,x2),min(z1,z2),0)
  if(enter<maxRange&&enter<=min(max(x1,x2),max(z1,z2)))maxRange=enter
 }
 return maxRange
}

export class Scanner implements P{
 x=0;z=0;y=3.5;yaw=0;locked=false
 progress=0;stun=0
 readonly path:P[];readonly length:number;readonly pace:number
 constructor(public index:number){
  this.path=patrols[index].slice()
  this.path.push(this.path[0])
  this.length=polyLength(this.path)
  this.pace=4.6+index*.46
  this.x=this.path[0].x;this.z=this.path[0].z
  this.yaw=heading(this.path[0],this.path[1])
 }
 update(dt:number,alarm:boolean){
  this.stun=max(0,this.stun-dt)
  if(this.stun>0){this.locked=false;return}
  this.progress=mod(this.progress+dt*this.pace*(alarm?1.37:1),this.length)
  const p=along(this.path,this.progress)
  this.x=p.x;this.z=p.z
  this.yaw=turn(this.yaw,heading(p,along(this.path,mod(this.progress+2.2,this.length))),7,dt)
 }
}

export class Infiltration{
 guards=patrols.map((_,i)=>new Scanner(i))
 walls:Wall[]
 private nodes:P[]=[]
 private edges:{to:number,cost:number}[][]=[]
 tuned=0
 exposure=0;alarms=0;cooldown=0;copy=0;copying=false;spotted=false
 recovery=0;wave:P={...entry};waveAge=1
 constructor(w:{buildings:readonly Cargo[]}){
  this.walls=w.buildings.filter(b=>b.style==='container'&&b.z>465).map(b=>({
   left:b.x-b.w/2,right:b.x+b.w/2,top:b.z-b.d/2,bottom:b.z+b.d/2
  }))
  for(let x=-862.5;x<=-742.5;x+=24)for(let z=505;z<=630;z+=25)this.nodes.push(at(x,z))
  this.edges=this.nodes.map((q,i)=>this.nodes.flatMap((r,j)=>i!==j&&this.clear(q,r,.9)?[{to:j,cost:dist(q,r)}]:[]))
 }
 get silent(){return this.alarms===0}
 clear(a:P,b:P,pad=.1){
  return ray(a,b.x-a.x,b.z-a.z,1,this.walls,pad)>=1
 }
 // Used by both the minimap and the floor light. A cargo wall cuts off sight
 // and the visible beam at exactly the same distance.
 beam(a:Scanner,angle:number){
  return ray(a,sin(angle),-cos(angle),vision,this.walls,0)
 }
 fan(a:Scanner,n=27){
  const polygon:P[]=[a]
  for(let i=0;i<=n;i++){
   const angle=a.yaw+halfCone*(2*i/n-1)
   polygon.push(offset(a,angle,this.beam(a,angle)))
  }
  return polygon
 }
 visible(a:Scanner,p:P,speed:number,crouching:boolean){
  if(a.stun>0)return false
  const range=dist(a,p)
  if(range>vision)return false
  const noisy=speed>6.25&&range<12
  if(!noisy&&range>2.8&&(abs(wrap(heading(a,p)-a.yaw))>halfCone||crouching&&range>17.5))return false
  return this.clear(a,p,0)
 }
 route(start:P,end:P){
  const p=at(start.x,start.z)
  if(this.clear(p,end,.65))return [p,end]
  const costs=this.nodes.map(q=>this.clear(p,q,.36)?dist(p,q):Infinity)
  const prior=costs.map(()=>-1),seen=new Set<number>()
  let best=Infinity,tail=-1
  for(let i=0;i<this.nodes.length;i++){
   let j=-1
   for(let k=0;k<costs.length;k++)if(!seen.has(k)&&costs[k]<best&&(j<0||costs[k]<costs[j]))j=k
   if(j<0)break
   const node=this.nodes[j]
   seen.add(j)
   if(this.clear(node,end,.56)&&costs[j]+dist(node,end)<best){best=costs[j]+dist(node,end);tail=j}
   for(const e of this.edges[j]){
    if(costs[e.to]<=costs[j]+e.cost)continue
    costs[e.to]=costs[j]+e.cost
    prior[e.to]=j
   }
  }
  const out=[end]
  for(let i=tail;i>=0;i=prior[i])out.unshift(this.nodes[i])
  out.unshift(p)
  return out
 }
 canScan(index:number,p:P){const a=exhibits[index];return !!a&&dist2(p,a)<scanRadius**2&&this.clear(p,a)}
 begin(index:number,p:YardBody){
  if(this.copying||p.mode!=='foot'||p.air||!this.canScan(index,p))return false
  this.copying=true;this.copy=0;return true
 }
 pulse(p:P){
  if(this.cooldown>0)return -1
  this.cooldown=pulseDelay;this.wave=at(p.x,p.z);this.waveAge=0
  let count=0
  for(const a of this.guards)if(dist2(a,p)<=pulseRadius**2){
   a.stun=5.8;a.locked=false;count++
  }
  this.exposure=max(0,this.exposure-.63);return count
 }
 update(dt:number,t:number,index:number,p:YardBody){
  this.cooldown=max(0,this.cooldown-dt)
  this.recovery=max(0,this.recovery-dt)
  this.waveAge=min(1,this.waveAge+dt*1.37)
  this.spotted=false
  let intensity=0
  for(const a of this.guards){
   a.update(dt,!this.silent)
   a.y=3.56+.24*sin(t*2+a.index*3)-(a.stun?1.78:0)
   a.locked=this.visible(a,p,p.speed,p.crouch)
   if(a.locked){
    this.spotted=true
    intensity+=.59+clamp(1-dist(p,a)/vision)*.48
   }
  }
  if(!this.recovery)this.exposure=clamp(this.exposure+dt*(intensity>0?min(1.48,intensity)*(p.crouch?.5:p.speed>6?1.36:1):-.73))
  if(this.exposure>=1){
   this.alarms++;this.exposure=0;this.recovery=4.5
   return 'alert'
  }
  if(this.copying){
   if(p.air||!this.canScan(index,p)){this.copying=false;this.copy=0;return 'cancel'}
   this.copy+=dt
   if(this.copy>=copyTime){this.copying=false;this.copy=0;return 'take'}
  }
  return 'patrol'
 }
}
