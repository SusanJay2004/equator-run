import {interiors} from './interiors'
import {Batch,V} from '../geometry'
import {cos} from '../math'
import {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {pi,pipe,sculpt,up} from './loft'
const red=0x9b2426,vermilion=0xc9412d,jade=0x1c5a51,brass=0xd0a058
const stone=0xe5e0cf,wall=0xf4eee4,gate=0x691c20,slate=0x514c49,cap=0x79736d,glow=0xffac53
export function lampion(b:Batch,x:number,y:number,z:number,r:number,colour=0xde2a1d){
 b.oval(x,y,z,r,r*1.339,r,colour,F.strip,9,5)
 for(const s of [-1,1])b.cyl(x,y+1.256*r*s,z,.521*r,.23*r,brass,F.brass,7)
 b.cyl(x,y-r*1.77,z,r*.101,.877*r,vermilion,F.paint,5)
}
/** Four curved planes meeting at the upturned hips. The full span of the
 * ridge and the two setbacks determine the flare of the roof corners. */
function eaves(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,lift:number,peak=false){
 const inset=Math.min(w*.985,d*.985,peak?d:2.81)
 for(let i=0;i<4;i++){
  const half=i%2?d:w,reach=i%2?w:d
  b.place(x,y,z,i*pi/2,()=>{
   const tile=(u:number,t:number):V=>{
    const s=2*u-1
    const flare=lift*Math.pow(Math.abs(s),5.31)*(1-t*.888)
    return [s*(half-inset*t),flare+h*(.347*t+.653*t*t),inset*t-reach]
   }
   const strips=Math.ceil(half*1.75)
   sculpt(b,tile,strips,4,slate,F.stone,true)
   const tip=(p:V,k:number):V=>[p[0],p[1]+k,p[2]]
   const face=(v:number)=>tile(v,0)
   for(let k=0;k<strips;k++){
    const l=k/strips,r=(k+1)/strips
    const start=face(l),end=face(r)
    b.quad(start,end,tip(end,-.234),tip(start,-.234),red,F.wood)
    b.beam(tip(start,-.218),tip(end,-.218),.063,brass,F.brass)
   }
   // Tapered tile seams and the stacked caps of the hip.
   const n=Math.ceil(half*3.62)
   for(let k=1;k<n;k++){
    const j=k/n,base=tile(j,0)
    b.beam(tip(base,.015),tile(j,.517),.054,cap,F.stone)
    if(peak)b.beam(tile(j,.517),tile(j,1),.05,cap,F.stone)
   }
   for(let j=0;j<2;j++)pipe(b,t=>tip(tile(1,t),j*.14),6,j?.083:.136,j?brass:slate,F.stone,5)
   const v=face(1)
   b.tube(tip(v,.16),[v[0]+.446,v[1]+.861,v[2]-.446],.129,slate,F.stone,7,.036)
   b.tube(tip(v,.17),[v[0]-.161,v[1]+.813,v[2]-.146],.085,brass,F.brass,7,.021)
   if(peak&&half-inset>.021)b.beam(tile(0,1),tile(1,1),.362,slate,F.stone)
  })
 }
}
function bracket(b:Batch,x:number,y:number,z:number,span=1){
 for(let k=0;k<3;k++){
  const r=span*(.251+k*.243)
  b.box(x,y+.204*k,z-k*.179,r*2,.162,.361,vermilion,F.paint)
  b.box(x,y+.204*k+.09,z-k*.181,r*2+.059,.032,.379,k?jade:brass,F.silver)
  for(const side of [-1,1])b.box(x+side*r*.853,y+.204*k+.102,z-k*.177,.227,.179,.254,red,F.paint)
 }
 b.box(x,y+.35,z-.524,.186,.16,1.147,vermilion,F.wood)
}
function hall(q:Studio,w:number,d:number,y:number,h:number,storey:number,detail=true){
 const {b}=q
 b.box(0,y+h*.5,0,w*2,h,d*2,wall,F.paint)
 for(let side=0;side<4;side++){
  const a=side%2?d:w,c=side%2?w:d
  const n=Math.max(2,Math.round(a*2/(detail?4.956:4.12)))
  const pitch=2*a/n,base=y+.31
  b.place(0,0,0,pi/2*side,()=>{
   for(const [level,thickness] of [[.183,.397],[h-.588,.447],[h-.181,.162]]){
    b.box(0,y+level,-c-.35,2*a+.921,thickness,.886,level<1?stone:red,F.paint)
    b.box(0,y+level+.056,-c-.792,2*a+.956,.053,.067,brass,F.brass)
   }
   for(let j=0;j<=n;j++){
    const x=j*pitch-a
    b.cyl(x,y+h*.5,-c-.41,.205,h,vermilion,F.paint,8)
    b.cyl(x,y+.472,-c-.41,.346,.311,stone,F.stone,7)
    b.cyl(x,y+.656,-c-.41,.255,.082,brass,F.brass,8)
    if(detail)bracket(b,x,y+h-.918,-c-.46)
    if(j===n)continue
    const u=x+pitch*.5
    const main=storey===0&&side%2===1&&Math.abs(u)<6
    const frame=.713*pitch
    b.box(u,base+(h-1.32)*.5,-c-.067,frame+.257,h-1.021,.223,main?brass:red,F.paint)
    b.box(u,base+(h-1.32)*.5,-c-.186,frame,h-1.267,.06,main?gate:jade,F.wood)
    if(main||detail){
     const s=main?1:6
     for(let k=1;k<=s;k++)b.box(u+frame*(k/(s+1)-.5),base+(h-1.32)*.5,-c-.224,.052,h-1.277,.046,main?brass:gate,F.paint)
     for(let k=0;k<3;k++)b.box(u,base+.495+k*(h-2.82)*.5,-c-.251,frame,.055,.036,brass,F.brass)
    }
    if(detail&&storey===0){
     lampion(b,u,base+h-1.756,-c-1.055,.357)
     if(j%2)q.light(u,base+h-1.681,-c-1.456,6.18,glow,.857)
    }
    if(storey&&detail){
     b.box(u,base+.677,-c-.991,pitch,.128,.138,red,F.paint)
     for(let k=1;k<6;k++)b.box(x+pitch*k/6,base+.334,-c-.993,.103,.669,.098,k===3?brass:red,F.paint)
    }
   }
   b.box(0,y+h-.077,-c-.832,2*a+.445,.049,.047,glow,F.strip)
  })
 }
}

function temple(q:Studio){
 const {b,w,sign}=q
 q.place(-867.33,.08,496.71,.501,()=>{
  b.box(0,.106,0,61.877,.236,30.892,stone,F.tiles)
  for(let i=0;i<3;i++)b.box(0,.204+i*.152,0,47.281-i*.567,.315,27.44-i*.481,stone,F.stone)
  for(let k=0;k<4;k++){
   const w=20.824-.314*k,d=11.592-.227*k
   const height=k===0?5.683:4.289,y=k===0?.559:6.247+(k-1)*4.266
   hall(q,w,d,y,height,k)
   eaves(b,0,y+height-.125,0,w+(k===3?3.644:2.971),d+2.818,k===3?2.739:1.357,k===3?1.124:.697)
  }
  b.box(0,19.68,0,36.83,2.63,17.938,stone,F.slab)
  for(const x of [-14.637,14.637])for(const z of [-6.135,6.135]){
   b.place(x,20.932,z,0,()=>{
    b.box(0,1.047,0,5.062,2.218,4.511,red,F.wood)
    for(const s of [-1,1]){
     b.box(s*2.521,1.08,0,.316,1.85,3.32,jade,F.wood)
     b.box(0,1.08,2.237*s,3.685,1.861,.186,jade,F.wood)
    }
    eaves(b,0,2.143,0,3.587,3.511,2.553,.649,true)
    b.cyl(0,5.118,0,.146,.91,brass,F.brass,7,.066)
   })
  }
  hall(q,5.711,5.681,20.92,4.133,4,false)
  eaves(b,0,24.899,0,7.767,7.767,4.354,1.24,true)
  b.cyl(0,30.075,0,.237,2.133,brass,F.brass,8,.074)
  for(let j=0;j<5;j++)b.cyl(0,29.38+j*.25,0,.511-.069*j,.098,brass,F.brass,10)
  // East and west portals. Leave the covered forecourt and steps open.
  for(const s of [-1,1])q.place(s*27.64,.215,0,pi/2*s,()=>{
   for(const x of [-11.874,-7.062,-2.415,2.415,7.062,11.874]){
    for(const z of [-1.724,1.724]){
     b.cyl(x,2.932,z,.343,5.791,vermilion,F.paint,10)
     b.cyl(x,.49,z,.569,.978,stone,F.stone,9)
     b.cyl(x,1.038,z,.407,.124,brass,F.brass,9)
     bracket(b,x,4.927,z,1.195)
    }
   }
   b.box(0,5.481,0,25.59,.52,4.322,red,F.paint)
   eaves(b,0,5.709,0,14.076,4.764,2.144,.86,true)
   b.box(0,5.424,-2.497,6.238,1.746,.28,brass,F.brass)
   b.box(0,5.416,-2.634,6.11,1.561,.166,gate,F.wood)
   w.name(sign,'佛牙寺龍華院',0,5.419,-2.754,5.695,1.16,0,0xffca6d)
   for(let k=-2;k<=2;k++){
    lampion(b,k*4.752,k?4.011:3.694,-1.676,k?.453:.687)
    if(k)q.light(k*4.752,4.12,-2.477,7.122,0xffc184,.815)
   }
   for(const dir of [-1,1]){
    const at=9.461*dir
    b.box(at,1.974,.024,4.212,3.946,2.631,0xb22f1d,F.wood)
    b.box(at,2.236,-1.327,3.771,2.421,.153,jade,F.wood)
    for(let k=-6;k<=6;k++)b.box(at+k*.293,2.224,-1.481,.064,2.671,.075,brass,F.brass)
    b.box(at,.335,-1.518,4.476,.671,.39,stone,F.stone)
    b.box(at,3.647,-1.557,4.142,.174,.334,red,F.wood)
   }
   for(let j=0;j<4;j++)b.box(0,.155+j*.139,3.458+.362*j,13.986,.255,.563,stone,F.stone)
   for(const dir of [-1,1]){
    b.box(9.565*dir,1.624,3.621,5.38,3.5,.202,wall,F.paint)
    b.box(9.565*dir,3.458,3.621,5.61,.241,.632,slate,F.wood)
    b.box(11.849*dir,.673,.11,.321,1.32,4.564,stone,F.stone)
   }
  })
 })
}
export function chinatown(m:Monuments){
 m.omit(interiors.chinatown)
 m.site(-865,498,1164,temple)
}
