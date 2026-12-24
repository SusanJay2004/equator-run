import * as T from 'three'
import {V,unit as normalized,sub,add,between,scale,Batch,cross,tone} from '../geometry'
import {TAU,cos,sin,smooth,clamp,lerp,RNG} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {spines,cables,trainPaths} from './sentosaLines'
import {bezier,pipe,lathe,len,up,pi,arc,xyz,stroke,sculpt,plus,changeY} from './loft'
const pearl=0xece9db,neutral=0xa6a9a0,glass=0x264558,black=0x182130,yellow=0xfcbd49,mint=0x7bedf8
const world=new T.Object3D()
const vector=(v:V)=>new T.Vector3(...v)
export function fleet(q:Studio,unit:Batch,count:number){
 const car=new T.InstancedMesh(unit.geometry(true),q.f.standard,count)
 q.chunk.add(car,L.solid,()=>{car.dispose();car.geometry.dispose()})
 car.instanceMatrix.setUsage(T.DynamicDrawUsage)
 car.frustumCulled=false
 return car
}
const tmp=new T.Vector3(),side=new T.Vector3(),height=new T.Vector3()
const rot=new T.Matrix4()
function face(car:T.InstancedMesh,index:number,pos:V,tangent:V,v:V){
 tmp.set(...tangent).normalize().negate()
 side.set(...v).cross(tmp).normalize()
 height.copy(tmp).cross(side)
 car.setMatrixAt(index,rot.makeBasis(side,height,tmp).setPosition(...pos))
}
// Compensate for irregular source survey spacing with a length/time table.
// Everything from rail ties to the last coach uses a common transported frame.
class Spine{
 curve:T.CatmullRomCurve3
 steps:number
 L:number
 constructor(points:V[],public loop=true){
  const c=this.curve=new T.CatmullRomCurve3(points.map(vector),loop,'centripetal')
  c.arcLengthDivisions=points.length*6
  this.L=c.getLength()
  this.steps=Math.ceil(this.L/1.697)
 }
 at(distance:number):V{
  const t=this.loop?((distance%this.L)+this.L)%this.L/this.L:clamp(distance/this.L)
  return this.curve.getPointAt(t).toArray() as V
 }
 frame(s:number){
  const p=this.at(s),a=this.at(s-1.744),d=this.at(s+1.744)
  const axis=normalized(sub(d,a)),n=normalized(cross(up,axis))
  const j=normalized(sub(p,a)),k=normalized(sub(d,p))
  const crossTrack=(k[0]-j[0])*n[0]+(k[2]-j[2])*n[2]
  const bank=clamp(-crossTrack*5.933,-1.023,1.023)
  const v=normalized(cross(axis,n))
  const y=add(scale(v,cos(bank)),scale(n,sin(bank)))
  const side=normalized(cross(y,axis))
  return {p,axis,y,side}
 }
}
function coaster(q:Studio,index:number){
 const {b}=q
 const line=new Spine(spines[index] as V[])
 const count=line.steps,L=line.L
 const colour=index?0xe54534:0x1e6ddd
 const neon=index?0xff4a29:0x36e4ff
 const frames=Array.from({length:count+1},(_,i)=>line.frame(i/count*L))
 const times=[0]
 let last=-100
 for(let i=0;i<count;i++){
  const a=frames[i],d=frames[i+1]
  // The car labours on the first lift hill, then trades height for speed.
  const speed=(i/count<.115&&a.axis[1]>.12)?6.11:clamp(Math.sqrt(Math.max(10,19.62*(47-a.p[1]))),7.9,24.83)
  times.push(times[i]+L/(count*speed))
  const at=(g:typeof a,x:number,y:number)=>plus(plus(g.p,g.side,x),g.y,y)
  b.tube(at(a,0,-.644),at(d,0,-.644),.293,colour,F.paint,6,.293,false)
  b.tube(at(a,-.699,.034),at(d,-.699,.034),.094,colour,F.silver,5,.094,false)
  b.tube(at(a,.699,.034),at(d,.699,.034),.094,colour,F.silver,5,.094,false)
  if(i%5!==0)b.tube(at(a,0,-.932),at(d,0,-.932),.064,neon,F.strip,4,.064,false)
  for(const s of [-1,1]){
   b.beam(at(a,.77*s,0),at(a,.11*s,-.723),.141,colour,F.paint,.116)
  }
  if(i-last<9)continue
  const ax=a.p[0],az=a.p[2],top=at(a,0,-.752)
  const bottom=[ax,q.a.height.y(ax,az)-2.685,az] as V
  let clear=true
  for(const track of spines){
   for(const [x,y,z] of track){
    if(y<top[1]-2.56&&(x-ax)**2+(z-az)**2<3.083**2){clear=false;break}
   }
   if(!clear)break
  }
  if(!clear)continue
  b.tube(bottom,top,.443,0x747e80,F.steel,7,.269)
  b.cyl(...changeY(bottom,2.658),.813,1.748,0x848b80,F.stone,9)
  b.tube(changeY(top,-1.326),top,.362,colour,F.silver,7,.399)
  if(top[1]>24){
   const split=changeY(top,-2.117)
   const anchor=add(bottom,scale([a.side[0],0,a.side[2]],index?5.417:-5.417))
   if(spines.every(track=>track.every(([x,y,z])=>y>=split[1]||Math.hypot(x-lerp(anchor[0],split[0],(y-anchor[1])/(split[1]-anchor[1])),z-lerp(anchor[2],split[2],(y-anchor[1])/(split[1]-anchor[1])))>2.1)))
    b.tube(anchor,split,.34,0x848b89,F.silver,6,.267,false)
  }
  last=i
 }
 const unit=new Batch()
 unit.box(0,.274,0,2.239,.561,1.475,colour,F.paint)
 unit.box(0,.555,0,2.274,.164,1.497,neon,F.led)
 for(const k of [-1,1]){
  unit.box(.533*k,.918,.491,.739,.931,.363,0x242d35,F.rubber)
  unit.box(.527*k,.823,.071,.795,.294,.693,black,F.rubber)
  unit.oval(.527*k,1.538,.209,.193,.231,.206,0xc5d3df,F.silver,7,5)
  unit.oval(.527*k,1.12,.191,.29,.428,.232,0x323245,F.cloth,7,5)
 }
 const n=7,cars=fleet(q,unit,n)
 const period=times[count]
 q.tick.push(t=>{
  const tick=((t+7.45)*period/(53.4+index*.037))%period
  let seg=0
  while(seg<count-1&&tick>=times[seg+1])seg++
  const dist=(seg+(tick-times[seg])/(times[seg+1]-times[seg]))*L/count
  for(let k=0;k<n;k++){
   const frame=line.frame(dist-1.712*k)
   face(cars,k,frame.p,frame.axis,frame.y)
  }
  cars.instanceMatrix.needsUpdate=true
 })
}

// Existing Sentosa Express viaducts sit at the Roadbed centreline.
// Continue them through the covered plaza where OSM omits the tunnel.
function monorail(q:Studio){
 const {b}=q
 for(let k=0;k<2;k++){
  const points=trainPaths[k].map(([x,z])=>[x,q.a.height.y(x,z)+10.586,z] as V)
  const line=new Spine(points,false)
  for(let j=0;j<points.length-1;j++){
   const p=points[j],t=points[j+1]
   if(Math.max(p[0],t[0])> -3229||Math.min(p[0],t[0])< -3368||p[2]<3200)continue
   b.beam(changeY(p,-.773),changeY(t,-.773),2.173,0x6a7984,F.silver,1.657)
   b.beam(changeY(p,-.329),changeY(t,-.329),2.271,mint,F.strip,.124)
   if(j%3===0&&k===1)b.cyl(p[0],p[1]*.44,p[2],.611,p[1],0x99a3a5,F.stone,9,.911)
  }
  const unit=new Batch(),paint=k?0x119bc3:0xc9424b
  unit.box(0,.861,0,2.648,1.45,11.34,paint,F.paint)
  unit.box(0,2.037,0,2.639,1.686,11.341,0x1c2d39,F.darkGlass)
  unit.box(0,2.927,0,2.541,.36,11.266,pearl,F.paint)
  unit.box(0,3.17,0,1.874,.246,7.954,neutral,F.silver)
  for(const s of [-1,1]){
   unit.oval(0,1.625,s*5.523,1.319,1.403,.912,0x1c2d39,F.darkGlass,12,8)
   unit.box(s*1.328,1.254,0,.071,.114,11.124,mint,F.led)
   unit.box(s*1.328,2.726,0,.07,.091,11.343,pearl,F.strip)
   unit.box(s*1.328,.354,0,.071,.126,11.467,black,F.silver)
   for(let t=-2;t<=2;t++){
    unit.box(s*1.34,1.985,t*2.172,.042,1.381,.078,0x35383a,F.silver)
    if(t!==0)unit.box(s*1.34,1.212,t*2.172,.056,1.831,.094,black,F.silver)
   }
   unit.oval(.772*s,1.075,-6.175,.241,.11,.134,0xb3f4ff,F.front,9,6)
   unit.oval(.772*s,1.075,6.175,.241,.11,.134,0xff3607,F.rear,9,6)
   q.w.name(unit,'SENTOSA',1.385*s,.831,0,3.43,.542,s*pi*.5,pearl)
  }
  const count=6,coaches=fleet(q,unit,count)
  function station(x:number,z:number){
   let best=1e9,id=0
   for(let i=0;i<=256;i++){
    const p=line.at(i*line.L/256)
    const d=(p[0]-x)**2+(p[2]-z)**2
    if(d<best){best=d;id=i}
   }
   return id*line.L/256
  }
  const stops=[0,station(-3454,3367),station(-3622,3547),line.L].sort((a,b)=>a-b)
  const duration=[0]
  for(let i=1;i<stops.length;i++)duration.push(duration[i-1]+16+(stops[i]-stops[i-1])/12.511)
  const cycle=duration.at(-1)!
  q.tick.push(time=>{
   for(let j=0;j<count/2;j++){
    const t=(time+cycle*j*.33333+21.85+k*3.215)%cycle
    let id=0
    while(id<2&&t>=duration[id+1])id++
    const f=clamp((t-duration[id]-6.2)/(duration[id+1]-duration[id]-6.2))
    const ratio=f-sin(TAU*f)*.06492
    const dist=lerp(stops[id],stops[id+1],ratio)
    for(let part=0;part<2;part++){
     const x=clamp(dist+(part===0?6.293:-6.293),.03,line.L-.03)
     const p=line.at(x)
     if(t<5.9&&id===0)p[1]-=74
     const axis=normalized(sub(line.at(x+4.9),line.at(x-4.9)))
     face(coaches,j*2+part,p,axis,up)
    }
   }
   coaches.instanceMatrix.needsUpdate=true
  })
 }
 for(const [x,z,yaw,w] of [[-3454.21,3367.92,.721,14.16],[-3622.28,3547.77,.762,14.381],[-3809.98,3837.59,.531,9.156],[-3301.77,2311.13,1.46,11.338]]){
  const h=q.a.height.y(x,z)+10.531
  q.place(x,h,z,yaw,()=>{
   const length=45.767
   b.box(0,-.921,0,w,1.549,length,0xa8a49b,F.stone)
   b.box(0,5.677,0,w+1.966,.735,length+2.4,0x384248,F.silver)
   for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)b.cyl(s*(w*.5-.375),2.745,i*7.1,.153,5.71,neutral,F.silver)
    b.box(s*w*.5,1.692,0,.197,3.88,length,0x285975,F.glass)
    b.box(s*(w*.5+.019),4.591,0,.493,1.323,length,0x213042,F.silver)
    b.box(s*(w*.5+.347),3.717,0,.133,.124,length,mint,F.led)
    q.w.name(q.sign,'SENTOSA',s*(w*.5+.322),4.533,0,8.31,1.168,s*pi*.5,pearl)
   }
  })
 }
}

function gondolas(q:Studio,line:number){
 const {b}=q
 const span=line===0
 const levels=span?[47.91,93.87,75.72,93.24,78.32]:[46.81,48.77,55.1,57.8,52.5,60.33,59.86,59.36,43.3,40.3,38.5,19.88]
 const stops=span?[0,2,4]:[0,4,11]
 const nodes=cables[line].map(([x,z],i)=>[x,levels[i],z] as V)
 const paths:V[][]=[[],[]]
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],origin=q.a.height.y(p[0],p[2])
  const a=nodes[Math.max(i-1,0)],d=nodes[Math.min(i+1,nodes.length-1)]
  const angle=Math.atan2(d[0]-a[0],a[2]-d[2])
  q.place(p[0],0,p[2],angle,()=>{
   const h=p[1]-origin
   if(stops.includes(i)){
    b.box(0,.5*h+origin-2.273,0,13.995,h-1.615,18.548,0x394c58,F.steel)
    b.box(0,p[1]-5.6,0,16.682,1.081,23.83,0x9c9890,F.stone)
    b.box(0,p[1]+1.49,0,18.24,1.444,26.239,pearl,F.silver)
    b.box(0,p[1]+.685,0,17.892,.17,26.338,mint,F.led)
    for(const s of [-1,1]){
     b.box(s*7.975,p[1]-1.944,0,.511,6.193,24.624,glass,F.glass)
     q.w.name(q.sign,span?'AIR   LINK':'SENTOSA',s*8.35,p[1]-1.721,0,12.93,2.21,s*pi/2,pearl)
    }
   }else{
    b.cyl(0,origin+h*.5-1.523,0,span?3.64:.939,h+2.519,0x674540,F.silver,11,span?1.248:.365)
    b.box(0,p[1]+.292,0,10.172,.691,2.638,0x925147,F.silver)
    b.box(0,p[1]+.871,0,10.379,.282,2.798,pearl,F.silver)
    for(const s of [-1,1]){
     b.tube([0,p[1]-5.119,0],[4.215*s,p[1]+.157,0],.163,neutral,F.silver,6)
     b.cyl(4.77*s,p[1]+1.183,0,.188,.528,0xff2c17,F.led,7)
    }
   }
   for(let j=0;j<2;j++){
    const pt=b.pos([j===0?3.88:-3.88,p[1],0])
    const points=paths[j]
    if(points.length){
     const start=points[points.length-1],l=len(sub(pt,start))
     const sag=Math.min(18.383,l**1.4187*.003029)
     for(let i=1,n=Math.ceil(l/13.53);i<=n;i++){
      const v=i/n
      const next=changeY(between(start,pt,v),-sag*4*v*(1-v))
      points.push(next)
     }
    }else points.push(pt)
   }
  })
 }
 for(let j=0;j<2;j++){
  const points=paths[j]
  for(let i=1;i<points.length;i++)b.tube(points[i-1],points[i],.058,0x29292d,F.steel,5,.058,false)
  const route=new Spine(points,false)
  const unit=new Batch()
  const tint=span?(j?0xe24526:0xe68f37):(j?0x673dcf:0x28afab)
  unit.tube([0,0,0],[0,-1.412,0],.068,0x362a29,F.silver,6)
  unit.cyl(0,-1.468,0,1.291,.316,tint,F.paint,10)
  unit.cyl(0,-2.291,0,1.292,1.568,0x285175,F.darkGlass,10,1.157)
  unit.cyl(0,-3.168,0,1.061,.541,tint,F.paint,10,1.294)
  unit.cyl(0,-2.91,0,1.312,.096,0xffeb96,F.led,10)
  for(let i=0;i<5;i++){
   const a=i*TAU/5
   unit.tube(arc([0,-1.562,0],1.122,a),arc([0,-3.186,0],1.265,a),.049,0x68695f,F.silver,5)
  }
  const n=span?28:17,obj=fleet(q,unit,n)
  q.tick.push(time=>{
   for(let k=0;k<n;k++){
    const dist=(time*4.33+route.L*k/n+j*9.478)%route.L
    const a=j===0?dist:route.L-dist
    const p=route.at(a),tangent=sub(route.at(a+1),route.at(a-1))
    tangent[1]=0
    const roll=.041*sin(time*2.68+k)
    face(obj,k,p,tangent,[sin(roll),cos(roll),0])
   }
   obj.instanceMatrix.needsUpdate=true
  })
 }
}
export function transit(m:Monuments){
 m.omit([176839395,176839493,176839513,176839562,176839487],true)
 m.site(-3337,3579,1253,q=>{
  coaster(q,0);coaster(q,1)
  const {b}=q
  q.place(-3362,6,3627,.557,()=>{
   b.box(0,.92,0,28.89,9.769,32.218,0x536572,F.steel)
   b.box(0,10.468,0,28.89,1.109,33.129,neutral,F.silver)
   for(const s of [-1,1]){
    b.box(s*13.674,6.387,0,.847,7.897,32.74,0x314453,F.glass)
    b.box(s*14.326,10.446,0,.131,.284,32.497,s===1?mint:0xff592d,F.led)
   }
   b.box(0,10.91,-17.04,26.897,3.442,.845,black,F.silver)
   q.w.name(q.sign,'N E X T',0,10.91,-17.542,15.47,2.39,0,mint)
  })
 })
 m.site(-3427,3019,2180,monorail)
 m.site(-3749,2446,2733,q=>gondolas(q,0))
 m.site(-4064,3348,1531,q=>gondolas(q,1))
}
