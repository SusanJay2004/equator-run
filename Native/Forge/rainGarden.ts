import {add,between,sub,scale,unit,cross,tone,Batch,type V} from '../../src/geometry'
import {Trim} from '../../src/sg/fixtures'
import {RNG,cos,sin,TAU} from '../../src/math'

const axis=(a:number):V=>[cos(a),0,sin(a)]
const up:V=[0,1,0]
function sprig(g:Batch,root:V,a:number,height:number,run:number,half:number,tilt:number,ink:number,lod:number){
 const dir=axis(a),across=axis(a+TAU/4)
 const steps=lod===0?7:lod===1?4:2
 const point=(t:number,s:number)=>{
  const x=run*t*(.517+.483*t)
  const y=height*t*(1.451-.451*t)-run*.539*t*t*t
  const w=half*Math.max(.019,Math.pow(Math.max(.0,sin(3.079*t+.061)),.698))*(1.+.081*sin(t*23.71+a))
  return add(add(add(root,scale(dir,x)),scale(up,y+Math.abs(s)*w*(.276+.156*cos(t*5.19+a)))),scale(across,s*w+tilt*t*t))
 }
 for(let j=0;j<steps;j++){
  const t=j/steps,u=(j+1)/steps
  const c=tone(ink,.51+.556*u)
  const a=point(t,-1),b=point(t,1),d=point(u,-1),e=point(u,1)
  if(lod===0){
   const p=point(t,0),q=point(u,0)
   g.quad(a,p,q,d,c,3,[0,t,.5,u])
   g.quad(p,b,e,q,tone(c,.939),3,[.5,t,1,u])
  }else g.quad(a,b,e,d,c,3,[0,t,1,u])
 }
}
function inflorescence(g:Batch,start:V,a:number,h:number,coral:boolean,lod:number,r:RNG){
 const x=axis(a),z=axis(a+TAU/4)
 const stem=(y:number)=>add(add(start,scale(x,.131*y*y)),scale(up,h*y))
 const tint=coral?0xff5c25:0xed377f
 const m=lod?2:5
 for(let j=0;j<m;j++)g.tube(stem(j/m),stem((j+1)/m),.0063,0x669238,3,4,.005,false)
 for(let j=0;j<(lod===2?3:6);j++){
  const side=j%2?1:-1
  const root=stem(.746+j*.048)
  const dir=add(scale(x,.3),scale(z,side*(1-j*.074)))
  const length=(.157-.012*j)*r.range(.837,1.054)
  const tip=add(add(root,scale(dir,length)),scale(up,.053+.009*j))
  const mid=add(between(root,tip,.504),scale(up,-.027))
  const left=scale(x,.0234)
  const n=unit(cross(z,up))
  const base=add(mid,scale(up,-.025)),ridge=add(mid,scale(up,.019))
  g.quad(root,sub(mid,left),tip,add(mid,left),tone(tint,.91+.039*j),4,[0,0,1,1],up)
  if(lod===2)continue
  g.quad(root,base,tip,add(mid,left),tone(tint,.87),4,[0,0,1,1],n)
  g.quad(root,sub(mid,left),tip,base,tint,4,[0,0,1,1],scale(n,-1))
  if(lod===0){
   g.quad(ridge,sub(mid,left),add(tip,scale(up,.006)),add(mid,left),coral?0xffd536:0xffc189,4)
   const horn=add(add(mid,scale(up,.057)),scale(dir,.017))
   g.tri(root,horn,tip,coral?0xf58e0f:0x9d2571,4,n)
  }
 }
}
// Reeds at the edges, a taller row of waxy foliage and heliconia-inspired
// bracts above the groundcover. Reuse the same seed across detail levels.
export function rainGarden(kind:number,lod:number){
 const b=new Batch(),r=new RNG(8237*kind+603)
 const h=kind===Trim.Low||kind===Trim.Canna?.313:.593
 const tall=kind===Trim.Reed||kind===Trim.Canna
 const leaves=kind===Trim.Low?[0x819633,0x7e972a,0x416520]:[0x358140,0x385a26,0x4a923c,0x376136,0x236744]
 const n=tall?9:7
 for(let i=0;i<n;i++){
  const x=(i/(n-1)-.5)*2.516
  const p:V=[x,h+.051,r.range(-.122,.122)]
  const size=r.range(.689,1.012)*(tall?1.04:.864)
  const offset=r.range(0,TAU)
  for(let j=0;j<11;j++){
   const a=offset+j*2.39996
   const age=j/11,drop=r.range(.893,1.064)
   const reach=size*(.079+.426*age)
   const rise=size*(.709-.375*age)*drop
   const hue=r.pick(leaves),curl=r.range(-.117,.117)
   const width=size*r.range(.044,.084)
   if(lod===1&&j%3===1||lod===2&&j%3)continue
   sprig(b,p,a,rise,reach,width,curl,hue,lod)
  }
  if(i%3!==kind%3||tall&&i%2){
   const blossoms=new RNG(1678+kind*613+i*1201)
   inflorescence(b,p,offset,(tall?.98:.79)*size+.195,kind!==Trim.High&&kind!==Trim.Low,lod,blossoms)
  }
 }
 if(lod<2)for(const sign of [-1,1])for(let i=0;i<13;i++){
  const p:V=[(i-6)*.213,h+.056,.303*sign]
  for(let j=0;j<6;j++){
   const a=j*2.39996+i*.167
   const hh=r.range(.197,.381),w=r.range(.076,.255),c=r.pick([0x779530,0x658024,0x387126,0x8cba44])
   if(lod===1&&j%2)continue
   sprig(b,p,a,hh,w,.0195,.039*sin(a),c,lod)
  }
 }
 return b.pack()
}
