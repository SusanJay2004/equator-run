import * as T from 'three'
import {V,unit,sub,cross} from '../geometry'
import {cos,sin,clamp,TAU} from '../math'
import type {Coach} from './coach'

// The same coordinates parameterise the physical blades and the rain shader.
// x is left to right from the driver's seat, y climbs from cowl to roof.
export const sweep={width:1.609,height:.967,pivots:[.462,.919],sill:.023,start:.058,travel:1.542,heel:.084,tip:.716}
export const strokeAngle=(phase:number)=>sweep.start+sweep.travel*.5*(1-cos(TAU*phase))
export function reach(index:number,angle:number,r:number){
 return [sweep.pivots[index]-r*cos(angle)/sweep.width,sweep.sill+r*sin(angle)/sweep.height] as const
}

const steps=16
const rubber=[[-.0053,.0021],[.0053,.0021],[.0067,.0121],[.0035,.0161],[-.0046,.0161],[-.0067,.0121]]
const bracket=[[-.0061,.0],[.0061,.0],[.0076,.0056],[.0034,.0099],[-.0041,.0099],[-.0076,.0056]]
const ring=rubber.length
const layers=[rubber,bracket] as const
export class Wipers{
 readonly mesh:T.Mesh
 private positions: T.BufferAttribute
 private normals: T.BufferAttribute
 private phase=0
 private last=-1
 private previous=-1
 private rate=1
 constructor(readonly body:Pick<Coach,'pane'>,enamel:T.Material,plastic:number,alloy:number){
  const count=4*(steps+1)*ring
  const surface=new Float32Array(count),tint=new Float32Array(count*3)
  this.positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  this.normals=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[]
  for(let i=0;i<count;i++){
   const j=i%ring,k=i-j+(j+1)%ring
   const metallic=Math.floor(i/((steps+1)*ring))%2
   surface[i]=metallic?alloy:plastic
   tint.set(metallic?[.201,.218,.251]:[.067,.078,.089],3*i)
   if(Math.floor(i/ring)%(steps+1)!==0)indices.push(i-ring,k-ring,k,i-ring,k,i)
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices);g.setAttribute('position',this.positions);g.setAttribute('normal',this.normals)
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*count),2))
  g.setAttribute('tint',new T.BufferAttribute(tint,3));g.setAttribute('surface',new T.BufferAttribute(surface,1))
  const centre=new T.Vector3().fromArray(body.pane(true,0,.5))
  g.boundingSphere=new T.Sphere(centre,1.46)
  this.mesh=new T.Mesh(g,enamel)
  this.fit(strokeAngle(0))
 }
 // Drive both wipers from a single crank. Accumulate phase to keep angular
 // motion continuous when real-time readings change between showers.
 move(clock:number,rain:number){
  const elapsed=this.last<0?-1:clock-this.last
  this.last=clock
  const rate=.531+clamp(rain)*.909
  if(elapsed<0||elapsed>1.5)this.phase=rain>.02?(clock*rate)%1:0
  else if(rain>.02)this.phase=(this.phase+elapsed*rate)%1
  else if(this.phase>0){
   this.phase+=elapsed*this.rate
   if(this.phase>=1)this.phase=0
  }
  if(rain>.02)this.rate=rate
  this.fit(strokeAngle(this.phase))
  return this.phase
 }
 private fit(angle:number){
  if(Math.abs(angle-this.previous)<.00014)return
  this.previous=angle
  let offset=0
  for(let side=0;side<2;side++)for(let layer=0;layer<2;layer++){
   const arm=layer===1
   const start=arm?0:sweep.heel,end=arm?.424:sweep.tip
   const row=layers[layer]
   for(let j=0;j<=steps;j++){
    const t=j/steps,r=start+(end-start)*t
    const [u,v]=reach(side,angle,r)
    const s=2*u-1
    const point=this.body.pane(true,s,v)
    const du=sub(this.body.pane(true,s+.001,v),point)
    const dv=sub(this.body.pane(true,s,v+.001),point)
    const normal=unit(cross(dv,du))
    const blade:V=[0,0,0]
    for(let i=0;i<3;i++)blade[i]=sin(angle)*dv[i]/sweep.height-2*cos(angle)*du[i]/sweep.width
    const axis=unit(cross(blade,normal))
    const skew=arm?.027*sin(Math.PI*t):0
    const lift=arm?.016+.018*sin(Math.PI*t):0
    for(let k=0;k<ring;k++){
     const [x,h]=row[k]
     const dx=x+skew,dy=h+lift
     const tx=x*149,ty=(h-(arm?.005:.009))*125
     const inv=1/Math.hypot(tx,ty)
     for(let i=0;i<3;i++){
      this.positions.array[offset]=point[i]+dx*axis[i]+dy*normal[i]
      this.normals.array[offset++]=(axis[i]*tx+normal[i]*ty)*inv
     }
    }
   }
  }
  this.positions.needsUpdate=this.normals.needsUpdate=true
 }
 dispose(){this.mesh.geometry.dispose()}
}
