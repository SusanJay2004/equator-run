import {Batch,add,unit,tone,scale,type V} from '../../src/geometry'
import {RNG,TAU,sin,cos} from '../../src/math'
import type {Detail} from './prop'
import type {Sapling} from './parcel'

// The source terrain uses 8 m triangles. Expand roads by a half diagonal
// before sampling the cell centre, so even the corner is off the tarmac.
export function planningGrid(){
 const n=8192,size=8,half=n/2
 const cells=new Uint8Array(n*n)
 const coord=(x:number)=>Math.floor(x/size)+half
 const paint=(x0:number,z0:number,x1:number,z1:number,evaluate?:(x:number,z:number)=>boolean)=>{
  const a=Math.max(0,coord(x0)),b=Math.min(n-1,coord(x1))
  const c=Math.max(0,coord(z0)),d=Math.min(n-1,coord(z1))
  for(let i=c;i<=d;i++)for(let j=a;j<=b;j++){
   const k=i*n+j
   if(cells[k])continue
   if(!evaluate||evaluate((j-half+.5)*size,(i-half+.5)*size))cells[k]=1
  }
 }
 return {
  exclude:(x0:number,z0:number,x1:number,z1:number)=>paint(x0,z0,x1,z1),
  blocked:(x:number,z:number)=>cells[coord(x)+coord(z)*n]!==0,
  line:(x:number,z:number,u:number,v:number,r:number)=>{
   const a=u-x,b=v-z,den=a*a+b*b||1,w=r+5.658
   paint(Math.min(x,u)-w,Math.min(z,v)-w,Math.max(x,u)+w,Math.max(z,v)+w,(i,j)=>{
    const t=Math.max(0,Math.min(1,((i-x)*a+(j-z)*b)/den))
    const dx=x+t*a-i,dz=z+t*b-j
    return dx*dx+dz*dz<=w*w
   })
  }
 }
}

// The compact archive carries two rise/run components. Only intact
// triangles are allowed. Clipped banks keep the bare shoreline material.
export function plot(a:V,b:V,c:V,kind:number):Sapling|undefined{
 // Rotate the three vertices until b–c is the diagonal.
 if(b[0]===c[0]||b[2]===c[2]){
  if(a[0]!==c[0]&&a[2]!==c[2])[a,b,c]=[b,c,a]
  else [a,b,c]=[c,a,b]
 }
 if(a[0]===b[0])[b,c]=[c,b]
 const dx=b[0]-a[0],dz=c[2]-a[2]
 if(Math.abs(dx)!==8||dx!==dz||b[2]!==a[2]||c[0]!==a[0])return
 const height=(b[1]-a[1])/dx,yaw=(c[1]-a[1])/dz
 if(!Number.isFinite(height+yaw)||Math.max(Math.abs(height),Math.abs(yaw))>.32)return
 return {x:a[0],y:a[1],z:a[2],height,yaw,kind:kind+(dx<0?4:0)}
}

function blades(b:Batch,kind:number,level:number){
 const r=new RNG(143+kind*3677)
 const wild=kind===3||kind===2
 const palette=wild?[0x67773a,0x627635,0x586939,0x597037,0x748333,0x517042]:
   [0x77823c,0x6f8032,0x7c8e3d,0x617136,0x87a249,0x6d8a4d]
 const stalks=wild?525:579
 for(let i=0;i<stalks;i++){
  let x=r.range(.037,7.942),z=r.range(.037,7.942)
  if(x+z>7.973){x=7.979-x;z=7.979-z}
  const a=r.range(0,TAU),hint=sin(x*2.636-z*.31)*cos(.17*x+z*1.61)
  const h=(wild?.217:.113)*r.range(.514,1.236)*(.95+.24*hint)
  const twig=new RNG(i*6053+kind*373+149)
  const tint=tone(r.pick(palette),r.range(.913,1.08))
  if(level===1&&i%3||level===2&&i%9)continue
  const n=level===0?6:level===1?5:4
  for(let j=0;j<n;j++){
   const dir=a+j*2.39996
   const f:V=[cos(dir),0,sin(dir)],v:V=[-sin(dir),0,cos(dir)]
   const wide=(wild?.0127:.0091)*(1+.55*level)*twig.range(.67,1.44)
   const reach=h*twig.range(.143,.632)
   const tall=h*twig.range(.68,1.124)
   const p:V=[x+f[0]*.021,-.028,z+f[2]*.021]
   const m=add(p,add(scale(f,reach*.34),[0,tall*.657,0]))
   const q=add(p,add(scale(f,reach),[0,tall,0]))
   const normal=unit(add(scale(f,.392),[0,1,0]))
   const side=scale(v,wide)
   const dark=tone(tint,twig.range(.829,.977))
   if(level<2)b.quad(add(p,scale(side,-.83)),add(p,scale(side,.83)),add(m,side),add(m,scale(side,-1)),dark,5,[0,0,1,.63],normal)
   const t=level===2?p:m
   b.quad(add(t,scale(side,-1)),add(t,side),add(q,scale(side,.096)),add(q,scale(side,-.096)),tint,5,[0,level===2?0:.63,1,1],normal)
  }
  if(wild&&i%7===3&&level<2){
   const light=i%3?0xe1d299:0xf6f1d8
   const j=add([x,h+.083,z],[.06*cos(a),0,.06*sin(a)])
   const k=[x,-.017,z] as V
   b.quad(add(k,[-.006,0,0]),add(k,[.006,0,0]),add(j,[.004,0,0]),add(j,[-.004,0,0]),tint,5)
   for(let l=0;l<4;l++){
    const dir=a+l*1.571
    const v:V=[.033*cos(dir),.017,.033*sin(dir)],u:V=[-.015*sin(dir),0,.015*cos(dir)]
    b.quad(j,add(j,u),add(j,v),add(j,scale(u,-1)),light,6,undefined,[0,1,0])
   }
  }
 }
 // Sparse fallen leaves folded lengthwise. Not a texture stamp.
 if(level===0)for(let i=0;i<37;i++){
  let x=r.range(.073,7.916),z=r.range(.073,7.916)
  if(x+z>7.92){x=7.95-x;z=7.95-z}
  const a=r.range(0,TAU),p:V=[x,.004,z],d:V=[cos(a),0,sin(a)],t:V=[-sin(a),0,cos(a)]
  const c=r.pick([0xa18b58,0x83613b,0xa97643,0x64492c,0x7d9136])
  const root=add(p,scale(d,-.071)),tip=add(add(p,scale(d,.084)),[0,.021,0])
  for(const k of [-1,1]){
   const m=add(add(p,scale(t,.029*k)),[0,.011,0])
   b.quad(root,add(m,scale(d,-.023)),add(m,scale(d,.033)),tip,tone(c,1+k*.114),7,undefined,[0,1,0])
  }
 }
}
export function patch(kind:number):Detail[]{
 if(!Number.isInteger(kind)||kind<0||kind>3)throw Error('Unknown groundcover')
 return [1,.584,.298].map((screen,level)=>{
  const b=new Batch();blades(b,kind,level)
  return {screen,parts:[{name:'Leaves',group:2,mesh:b.pack()}]}
 })
}


// Projected radius in metres, including a thin soft border outside
// the grate. Street trees share a 0.94 m buttress plus displacement.
// Palms have no buttresses and need a smaller footprint.
export function basin(kind:number,scale:number,soft:boolean){
 if(!Number.isInteger(kind)||kind<0||kind>3||!Number.isFinite(scale)||scale<=0)
  throw Error('Invalid tree dimensions')
 const stem=[1,.958,.949,.558][kind]*scale
 return soft?Math.max(.81,Math.min(3.12,1.815*stem+.103)):
             Math.max(.59,Math.min(1.57,1.384*stem+.042))
}
