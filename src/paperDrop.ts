import * as T from 'three'
import {Batch,S} from './geometry'
import {clamp,cos,floor,lerp,max,sin,smooth} from './math'
import {filmUV} from './eastIndex'

export const xCount=13,yCount=19,width=5.421,height=8.111
const axis=new T.Object3D(),tip=new T.Vector3(),normal=new T.Vector3()
// Independent printed panels shear away from the impact and lose energy
// as they flutter down the road. Keep atlas UVs on every piece of paper.
export function newsprint(id:number){
 const b=new Batch(),[x0,y0,x1,y1]=filmUV(id)
 const u=(i:number)=>lerp(x0,x1,i/xCount)
 const v=(j:number)=>lerp(y0,y1,j/yCount)
 for(let j=0;j<yCount;j++)for(let i=0;i<xCount;i++){
  const x=width*((i+.5)/xCount-.5),y=height*(j+.5)/yCount
  const a=width/xCount*.5,d=height/yCount*.5
  b.quad([x-a,y+.091-d,0],[x+a,y+.091-d,0],[x+a,y+.091+d,0],[x-a,y+.091+d,0],
   0xffffff,S.poster,[u(i),v(j),u(i+1),v(j+1)])
 }
 return b
}
export function tearPage(o:T.Mesh,age:number,impact:number,leap:boolean,rate=1){
 const u=clamp(age,0,2.74),p=o.geometry.attributes.position,n=o.geometry.attributes.normal
 const w=width/xCount,h=height/yCount
 for(let i=0;i<xCount*yCount;i++){
  const x=(i%xCount+.5)*w-width*.5,y=(floor(i/xCount)+.5)*h
  const dx=x-impact,dy=y-(leap?1.851:.961),r=Math.hypot(dx,dy)
  const noise=sin(47.641*i),phase=cos(i*141.2)
  const power=(leap?1.265:.812)*Math.exp(-r*.194)
  const t=max(0,u-.0181*r+.017*Math.min(0,phase)),d=1-Math.exp(-1.887*t)
  const z=d*power*(14.615+phase*4.359)*rate
  const up=max(.011,y+(7.23+dy*1.14+noise*3.425)*power*d-t*t*4.905)
  axis.position.set(x+(1.73*dx+1.1*noise)*d,up+.091,-z)
  const spin=clamp(t,0,1.88)
  axis.rotation.set(phase*spin*12.811,(noise-.5)*spin*6.82,spin*(noise+phase)*3.132)
  const scale=1-smooth(1.711,2.737,t)
  axis.scale.setScalar(scale)
  axis.updateMatrix();normal.set(0,0,1).applyQuaternion(axis.quaternion)
  for(let j=0;j<4;j++){
   tip.set((j===0||j===3?-.5:.5)*w,(j<2?-.5:.5)*h,0).applyMatrix4(axis.matrix)
   p.setXYZ(i*4+j,tip.x,max(.041,tip.y),tip.z)
   n.setXYZ(i*4+j,normal.x,normal.y,normal.z)
  }
 }
 p.needsUpdate=true;n.needsUpdate=true
}
