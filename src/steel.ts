import {Batch,Ink,V,add,between,cross,sub,unit} from './geometry'
import {abs,cos,lerp,max,min,sin,smooth,TAU} from './math'
import {playerPaint,wheelSpecs} from './models'
export const black=0x0c1118,coal=0x1a2230,shale=0x313942,alloy=0xb6bec1,smoke=0x5c666d
export const body=playerPaint,red=0xff210d,warm=0xffad26,ice=0xf6fcff
export const sides=[-1,1]
export const sample=<T>(n:number,fn:(f:number,i:number)=>T)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function grid(b:Batch,rows:V[][],ink:Ink,surface:number,soft=true){
 const n=rows.length-1,m=rows[0].length-1
 const normals=soft?rows.map((row,j)=>row.map((p,i)=>{
  const a=sub(row[min(m,i+1)],row[max(0,i-1)])
  const f=sub(rows[min(n,j+1)][i],rows[max(0,j-1)][i])
  return unit(cross(a,f))
 })):null
 for(let j=0;j<n;j++)for(let i=0;i<m;i++){
  const p=rows[j],q=rows[j+1]
  b.quad(p[i],p[i+1],q[i+1],q[i],ink,surface,[i/m,j/n,(i+1)/m,(j+1)/n],normals?[normals[j][i],normals[j][i+1],normals[j+1][i+1],normals[j+1][i]]:undefined)
 }
}
export function ribbon(b:Batch,a:V[],w:number,ink:number,surface:number,h=w){
 for(let j=1;j<a.length;j++)b.beam(a[j-1],a[j],w,ink,surface,h)
}
export function line3(b:Batch,a:V[],w:number,ink:number,surface:number,n=7){
 for(let j=1;j<a.length;j++)b.tube(a[j-1],a[j],w/2,ink,surface,n,w/2,false)
}
// Rounded panels are constructed with four chamfers. Coordinates follow body
// convention, with the front at negative Z, +X the driver's side.
export function panel(b:Batch,p:V,w:number,h:number,d:number,r:number,ink:Ink,surface:number){
 const arc=(ratio:number,z:number)=>sample(20,(_,i)=>{
  const j=i%20,k=Math.floor(j/5),t=((j%5)/4+k)*Math.PI*.5
  return add(p,[(w*.5-r)*(k===0||k===3?1:-1)+cos(t)*r*ratio,(h*.5-r)*(k<2?1:-1)+sin(t)*r*ratio,z])
 })
 const edge=min(.65*r,d*.36)
 const rows=[arc(.73,-d*.5),arc(1,-d*.5+edge),arc(1,d*.5-edge),arc(.73,d*.5)]
 grid(b,rows,ink,surface)
 for(const [idx,s] of [[0,-1],[3,1]]){
  const a=rows[idx]
  for(let j=1;j<a.length;j++)b.tri(add(p,[0,0,s*d*.5]),a[j-1],a[j],ink,surface,[0,0,s])
 }
}
const designs=[
 // length, base, belt, nose, tail, roof, front glass, roof A, roof C, rear glass, roof half width
 [2.356,.148,.944,.753,.972,1.386,-1.103,-.314,.69,1.63,.731],
 [2.515,.252,1.106,1.024,1.167,1.887,-1.102,-.604,1.76,2.233,.829],
 [2.068,.177,.937,.716,1.076,1.542,-1.134,-.399,1.285,1.836,.737],
 [2.417,.123,.852,.615,.945,1.253,-1.24,-.16,.644,1.69,.679],
 [2.305,.181,.918,.842,.937,1.415,-.959,-.455,.554,1.279,.739],
 [2.364,.181,.992,.799,1.051,1.522,-1.12,-.366,.859,1.524,.776],
 [2.38,.184,.978,.822,.96,1.506,-1.09,-.35,.901,1.5,.738],
 [2.65,.255,1.138,.825,1.273,2.215,-1.858,-1.384,2.16,2.398,.865]
]
export function styling(id:number){
 const spec=wheelSpecs(id)
 const [length,base,belt,nose,tail,roof,front,postA,postC,rear,crown]=designs[id]||designs[0]
 const {track,r,spacing}=spec,gt=id===0,suv=id===1,hatch=id===2,mid=id===3,classic=id===4,taxi=id===5,van=id===7
 const tall=van||suv,sport=gt||mid,waist=track-.027
 const shoulder=(z:number)=>max(belt-(belt-nose)*smooth(.59,length,-z)+(tail-belt)*smooth(.19,length,z)+
  (sport?.032:.012)*Math.exp(-(((abs(z)-spacing)/.497)**2)),2*r+.137-1.47*(abs(z)-spacing)**2)
 const side=(z:number)=>track+(tall?.165:.134)+(sport?.057:.031)*Math.exp(-(((abs(z)-spacing)/.542)**2))
   -(mid?.098:.053)*smooth(length-.51,length,abs(z))-(sport?.039:.015)*smooth(.89,.016,abs(z))
 const depth=(z:number,x:number)=>z-Math.sign(z)*(tall?.103:sport?.194:.149)*x*x*smooth(length-.421,length,abs(z))
 const skin=(x:number,z:number)=>shoulder(z)+.035*(1-x*x)+.016*smooth(.3,.69,abs(x))-.016*smooth(.74,.87,abs(x))
 const wheel=(z:number)=>{
  const d=abs(abs(z)-spacing),rw=r+.07
  if(d<=rw)return r+Math.sqrt(max(0,rw*rw-d*d))
  return lerp(r,base,smooth(rw,rw+.044,d))
 }
 const intake=(z:number)=>mid?.129*smooth(.11,.75,z):gt?.064*smooth(.25,.88,z):.012
 const tailgate=van||hatch||suv
 const wheelBox=spacing-r-.127
 const row=(z:number,s:number):V[]=>{
  const a=side(z),h=shoulder(z),g=wheel(z)
  const p=(x:number,y:number):V=>[s*x,y,depth(z,x)]
  const midline=max(g+.013,lerp(base,h,.47))
  const hip=max(midline+.019,lerp(base,h,.76))
  const peak=max(hip+.009,h-.064)
  const pinch=intake(z)*smooth(spacing-r,0,abs(z)*.84)
  return [
   p(a-.024,g),p(a-.015,min(midline,g+.064)),p(a-.062-pinch,midline),p(a-.018,hip),
   p(a,peak),p(a-.009,h-.028),p(a-.031,h+.001),
   p(a-.081,h+.017),p(a-.14,skin(a-.14,z)),p(a-.188,skin(a-.188,z)),
   p(a-.21,skin(a-.21,z)+.002),p(.627,skin(.627,z)),p(.53,skin(.53,z)),p(.24,skin(.24,z)),p(0,skin(0,z))
  ]
 }
 return {id,length,base,belt,nose,tail,roof,front,postA,postC,rear,crown,
  track,r,spacing,gt,suv,hatch,mid,classic,taxi,van,tall,sport,waist,shoulder,side,depth,skin,wheel,
  wheelBox,row,tailgate}
}
export type Spec=ReturnType<typeof styling>
