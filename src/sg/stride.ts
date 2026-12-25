import {smooth,lerp,mod,TAU,sin,cos,wrap,clamp} from '../math'

// Step distance in the world, shared by the motor's presentation clock,
// the two floor probes and the ankle targets. Velocities are independent.
export const stepMetres=(speed:number)=>.598+.106*smooth(.52,1.54,speed)+.113*smooth(1.54,3.14,speed)+.51*smooth(3.14,6.15,speed)
export const stepRate=(speed:number)=>Math.PI/stepMetres(speed)
export const work=(speed:number)=>smooth(.022,.913,speed)
export const dash=(speed:number)=>smooth(2.86,6.01,speed)

export function pace(phase:number,speed:number,side:number){
 const cycle=mod(phase/TAU+(side<0?.5:0),1)
 const running=dash(speed)
 // Double support at a walk. At a sprint there are two short airborne
 // intervals per cycle. Match ground speed exactly between plant and release.
 const plant=.602-.088*smooth(1.42,2.94,speed)-running*.231
 const centre=plant*(.449-.042*running)
 const transfer=smooth(plant,1,cycle)
 const along=2*stepMetres(speed)*(cycle-centre-transfer)
 return {cycle,running,plant,along}
}

export function footing(phase:number,speed:number,side:number,id:number){
 const m=work(speed),sign=id===1||id===2?-1:1
 const {cycle:q,running:r,plant,along}=pace(phase,speed,side)
 const stagger=[.106,.068,.134,.117][id]
 const x=lerp((id%2?.155:.132)*side,side*(.062-.026*r),m)
 const z=lerp(.012+stagger*sign*side,along,m)
 // Ground probes at mid-sole rather than at the raised ankle.
 const open=lerp((.128+.053*(id%2)+.043*side)*side,.053*side,m)
 return {x,z:z-.043,ankle:z,plant,running:r,cycle:q,open}
}

export type Footing=ReturnType<typeof footing>
interface Anchor{cycle:number;x:number;z:number;yaw:number}
export class Planted{
 private pins:(Anchor|undefined)[]=[]
 private previous=-1
 private model=-1
 private last:{x:number;z:number}|undefined
 reset(){
  this.previous=-1;this.pins.length=0;this.last=undefined
 }
 sample(p:{x:number;z:number;yaw:number;step:number;stride:number},id:number,clock:number,allow:boolean){
  if(id!==this.model||clock<this.previous||clock-this.previous>.21||!allow||
   this.last&&Math.hypot(p.x-this.last.x,p.z-this.last.z)>.88)this.reset()
  this.model=id;this.previous=clock;this.last={x:p.x,z:p.z}
  const c=cos(p.yaw),s=sin(p.yaw),g=smooth(.36,1.06,p.stride)
  return [-1,1].map((side,i)=>{
   const f=footing(p.step,p.stride,side,id)
   const {cycle:q,plant}=f
   // Travel directions and speeds can change within a planted step.
   // Hold its bearing in world space until toe-off. Blend out support
   // on hard pivots, jumps, teleports and when returning to rest.
   if(!allow||q>plant+.097||!g){this.pins[i]=undefined;return f}
   const x=p.x+c*f.x-s*f.ankle,z=p.z+s*f.x+c*f.ankle
   const pin=this.pins[i]
   if(!pin||q<pin.cycle-.001){
    this.pins[i]={cycle:q,x,z,yaw:p.yaw+f.open}
    return f
   }
   pin.cycle=q
   const dx=pin.x-x,dz=pin.z-z,d=Math.hypot(dx,dz)
   const fade=g*(1-smooth(plant-.021,plant+.096,q))
   const hold=fade*Math.min(1,.118/Math.max(.0001,d))
   const yaw=clamp(wrap(pin.yaw-p.yaw-f.open),-.428,.428)
   f.x+=hold*(c*dx+s*dz)
   const reach=hold*(c*dz-s*dx)
   f.ankle+=reach;f.z+=reach
   f.open+=fade*yaw
   return f
  })
 }
}
