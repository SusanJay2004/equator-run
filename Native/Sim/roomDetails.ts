import {RNG,sin,cos,TAU} from '../../src/math'
import type {V} from '../../src/geometry'
import {type Kit,shade} from '../../src/sg/street/kit'
import {F} from '../../src/sg/street/finish'

// Work in a side-wall frame, metres from the centre line. Relief and vines
// have their own seed so adding a leaf cannot change the owner's furniture.
function glazedBand(b:Kit,span:number,foyer:boolean,supper:boolean){
 const pitch=foyer?.153:.218
 const n=Math.floor(span/pitch),step=span/n,y=foyer?1.116:1.152
 const clay=supper?0xe0b98a:foyer?0xc8c3a4:b.wall
 const rim=supper?0xc06b39:foyer?0x236358:b.dye
 const flower=supper?0x842d2a:foyer?b.metal:0xc58360
 b.box(0,y,.024,span,pitch,.032,shade(b.wood,.721),F.plaster)
 for(const k of [-1,1])b.box(0,y+k*pitch*.5,.043,span,.016,.024,b.metal,F.bronze)
 for(let j=0;j<n;j++){
  const x=(j+.5-n*.5)*step,f=j%2===0
  b.box(x,y,.045,step-.006,pitch-.016,.012,f?clay:rim,F.ceramic)
  for(let k=0;k<4;k++){
   const a=k*TAU*.25+(f?.125*TAU:0),dx=cos(a)*pitch,dy=sin(a)*pitch
   const leaf=(u:number,v:number,t:number):V=>[x+dx*u-dy*v,y+dy*u+dx*v,.053+t]
   const bud=leaf(.045,0,0),top=leaf(.39,0,0),crease=leaf(.24,0,.005)
   const left=leaf(.228,.109,0),right=leaf(.228,-.109,0)
   const ink=f?rim:clay
   b.quad(bud,crease,top,left,ink,F.ceramic)
   b.quad(bud,right,top,crease,shade(ink,.79),F.ceramic)
   if(f)b.tri(leaf(.423,-.061,0),leaf(.466,0,0),leaf(.423,.061,0),flower,F.ceramic)
   else b.tri(leaf(.39,.251,0),leaf(.4,.39,0),leaf(.248,.39,0),b.metal,F.ceramic)
  }
  b.box(x,y,.055,pitch*.099,pitch*.099,.014,flower,F.ceramic)
 }
}
function sconce(b:Kit,x:number,y:number,foyer:boolean,supper:boolean){
 const r=foyer?.097:.071,z=.139
 const half=foyer?.362:supper?.181:.142
 b.round(x,y,.044,.145,half*2+.171,.049,.019,b.ink,F.lacquer)
 b.box(x,y,.077,.109,.221,.121,b.metal,F.bronze)
 b.cyl(x,y,z,r,half*2,supper?0xff9856:0xffdda4,F.glow,18)
 for(const k of [-1,1]){
  b.cyl(x,y+k*(half+.016),z,r+.008,.037,b.metal,F.bronze,18)
  b.cyl(x,y+k*(half+.047),z,r*.66,.034,b.ink,F.lacquer,18)
 }
 const count=supper?6:4
 for(let i=0;i<count;i++){
  const u=(i+.5)*TAU/count
  b.cyl(x+cos(u)*(r+.001),y,z+sin(u)*(r+.001),.004,half*2,b.metal,F.bronze,7)
 }
 if(supper)for(let i=-3;i<=3;i++)b.cyl(x,y+i*.045,z,r+.003,.005,b.wood,F.oak,18)
}

// A curved leaf is two corrugated blades joined by a raised midrib.
function leaf(b:Kit,a:V,yaw:number,size:number,dip:number,ink:number){
 const x=cos(yaw),z=sin(yaw)
 let prev=a,l=a,r=a
 for(let k=1;k<=4;k++){
  const t=k*.25,arch=sin(t*Math.PI)
  const mid:V=[a[0]+x*size*t,a[1]+size*(.246*arch-dip*t),a[2]+z*size*t]
  const width=.312*size*Math.pow(Math.max(0,arch),.66)*(1.36-.76*t)
  const edge=(s:number):V=>[mid[0]+s*width*z,mid[1]-width*.37,mid[2]-s*width*x]
  const left=edge(-1),right=edge(1)
  if(k===1){
   b.tri(prev,left,mid,shade(ink,.75),F.leaf)
   b.tri(prev,mid,right,ink,F.leaf)
   b.tri(mid,left,prev,shade(ink,.61),F.leaf)
   b.tri(right,mid,prev,shade(ink,.69),F.leaf)
  }else if(k===4){
   b.tri(prev,l,mid,shade(ink,.75),F.leaf)
   b.tri(prev,mid,r,ink,F.leaf)
   b.tri(mid,l,prev,shade(ink,.61),F.leaf)
   b.tri(r,mid,prev,shade(ink,.69),F.leaf)
  }else{
   b.quad(prev,l,left,mid,shade(ink,.75),F.leaf)
   b.quad(prev,mid,right,r,ink,F.leaf)
   b.quad(mid,left,l,prev,shade(ink,.61),F.leaf)
   b.quad(r,right,mid,prev,shade(ink,.69),F.leaf)
  }
  prev=mid;l=left;r=right
 }
}
function basket(b:Kit,r:RNG,x:number,span:number,y:number,foyer:boolean,supper:boolean){
 const z=.291,w=span-.064,rod=foyer?b.metal:b.ink
 b.round(x,y,z,w,.171,.298,.023,supper?b.wood:b.dye,F.lacquer)
 b.box(x,y+.088,z,w-.05,.004,.261,0x392f28,F.plaster)
 for(const h of [-.064,.061])b.box(x,y+h,z+.148,w,.013,.014,b.metal,F.bronze)
 b.box(x,y-.09,z-.102,w-.102,.012,.029,b.light,F.led)
 for(const s of [-1,1]){
  const xx=x+w*.391*s
  b.box(xx,y-.087,z,.041,.028,.352,rod,F.bronze)
  for(const k of [-1,1]){
   const a:V=[xx,y-.09,z+k*.164],c:V=[xx,b.p.height-.203,z+k*.164]
   b.tube(a,c,.008,rod,F.bronze,6)
   b.cyl(c[0],c[1],c[2],.028,.075,rod,F.bronze,8)
  }
 }
 for(let i=0;i<7;i++){
  const xx=x+w*(i-3)*.132
  let a:V=[xx,y+.09,z+.046]
  const len=r.int(3)+4,drop=r.range(.25,.54)
  const tone=r.pick([0x629543,0x457446,0x528633,0x305a39,0x8ea63a,0x3b7651])
  for(let k=0;k<4;k++)leaf(b,a,k*2.39+r.range(.12,.5),r.range(.088,.175),r.range(-1.3,-.1),tone)
  for(let k=0;k<=len;k++){
   const t=k/len
   const c:V=[xx+.036*sin(i*11+t*4),y+.104-drop*t,z+.186+.065*t+.025*cos(t*4+i)]
   b.tube(a,c,.003,0x5f7237,F.leaf,5,.0025,false)
   leaf(b,c,(k%2?Math.PI:0)+r.range(-.97,.94),r.range(.072,.127)*(1.132-t*.351),r.range(.27,1.364),
     k%4===2?shade(tone,1.224):tone)
   a=c
  }
 }
}
export function roomDetails(b:Kit){
 const {door,place,height,width,depth,side}=b.p
 const foyer=place==='hotel'||place==='lobby',supper=place==='restaurant'
 if(!foyer&&!supper&&place!=='cafe')return
 const r=new RNG(door.seed^19992108)
 for(const wall of [-1,1])b.place(wall*width*.5,0,-depth*.5,wall*TAU*.25,()=>{
  glazedBand(b,depth-.418,foyer,supper)
  // A poster is centred over each booth opposite the menu. Keep the
  // marble sconces out of those bays and leave the top of the frame clear.
  if(foyer||wall===side)for(const s of [-1,1])sconce(b,s*(foyer?2.061:1.675),foyer?2.12:2.096,foyer,supper)
  for(const s of [-1,1]){
   const left=foyer?2.493:2.01,right=depth*.5-1.075
   const n=Math.max(1,Math.floor((right-left)/1.62))
   for(let i=0;i<n;i++){
    const range=(right-left)/n
    const rise=foyer?Math.max(3.053,height*.734):Math.max(2.911,height-.718)
    basket(b,r,s*(left+(i+.5)*range),Math.min(1.94,range-.027),rise,foyer,supper)
   }
  }
 })
}
