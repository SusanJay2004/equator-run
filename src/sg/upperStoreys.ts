import {type Batch,tone,type V,unit} from '../geometry'
import {clamp,cos,sin} from '../math'
import {F} from './fabric'
import {planter,shelf} from './estate'
import type {Style} from './architecture'

const white=0xe8e6dc,stone=0xc4c1ae,ink=0x344148,iron=0x37414a,glass=0x304a59
const steel=0xbac8c9,bronze=0xb38b56,gold=0xdeac6f,blue=0x6ebbc5
const finishes=[0x485357,0x374a54,0x25344a,0xc0c7c1,0x896e55]
const signals=[0xacffeb,0xfae5bb,0xff9678,0x8fbafd,0xffd2a2]

// A stepped profile for the end of a cantilever. Horizontal strips use
// actual world units so the brushed metal continues around every joint.
function blade(b:Batch,a:V,c:V,width:number,d:number,colour:number,finish:number){
 const half=width*.5
 const l:V=[a[0]-half,a[1],a[2]],r:V=[a[0]+half,a[1],a[2]]
 const u:V=[c[0]-half,c[1],c[2]],v:V=[c[0]+half,c[1],c[2]]
 const h=Math.hypot(c[1]-a[1],c[0]-a[0],c[2]-a[2])
 b.quad(r,l,u,v,colour,finish,[0,0,width,h],unit([0,c[2]-a[2],a[1]-c[1]]))
 for(const k of [-1,1]){
  const p=k<0?l:r,q=k<0?u:v
  b.quad(p,q,[q[0],q[1],q[2]+d],[p[0],p[1],p[2]+d],tone(colour,.76),finish,[0,0,h,d],
   unit([k*(c[1]-a[1]),k*(a[0]-c[0]),0]))
 }
}
export function offices(b:Batch,g:Batch,style:Style,w:number,h:number,seed:number,base:number){
 if(h<9.031||w<5.114)return
 const grille=style==='bronze',step=style==='stepped',gardens=style==='terraces',mesh=style==='diagrid'
 const side=seed%2?1:-1
 const light=signals[(seed>>>6)%5]
 const trim=grille?bronze:step?white:gardens?0xb5bcb7:seed%3===2?0xbfcacd:0x87999f
 const frame=finishes[(seed>>>8)%5]
 const low=base>2.1?1.113:Math.min(9.21,Math.max(5.71,h*.278))
 const top=h-.277,v=top-low
 // The bottom thirty metres can carry a podium marquee or a video wall.
 // Deeper decks and displaced uprights sit above the sign zone.
 const margin=Math.max(low,36.983-base)
 if(mesh&&w>10.71&&v>12.23){
  const rows=clamp(Math.round(v/19.371),1,12),cols=clamp(Math.round(w/14.814),1,6)
  const dx=(w-.513)/cols,dy=v/rows
  for(let i=0;i<rows;i++){
   const y=low+i*dy,z=-.733
   for(let j=0;j<cols;j++){
    const x=dx*(j-cols*.5)
    const flip=(j+i)%2
    const a=x+(flip?dx:0),q=x+(flip?0:dx)
    b.beam([a,y,z],[q,y+dy,z],.664,trim,F.silver,.522)
    if(j%3===0)b.beam([a,y,z-.302],[q,y+dy,z-.302],.087,light,F.strip,.048)
    if(i%2===1)b.box(a,y,z-.09,.898,.976,.736,frame,F.silver,.08,false)
   }
   if(i%2===0)shelf(b,0,y,w-.172,y<margin?.981:1.371,.446,frame)
  }
  for(const k of [-1,1])b.box(k*(w*.5-.25),low+v*.5,-.31,.611,v,.859,frame,F.silver,0,false)
 }else if(gardens){
  const n=clamp(Math.round(w/5.7),1,14)
  const span=(w-.564)/n
  const rows=clamp(Math.round(v/24),1,7)
  for(let l=0;l<rows;l++){
   const y=low+l*v/rows,d=y<margin?1.239:2.236
   const deep=y>=margin
   shelf(b,0,y-.277,w-.018,d,.573,trim)
   b.panel(0,y+.714,-d+.024,w-.183,1.36,0,glass,F.darkGlass)
   if(deep||l===0&&h<34){
    const sign=l%2?1:-1
    planter(b,g,w*.118*sign,y+.606,w*.658,d+.269,seed+l,deep?1.548:.927,y+base>5.42)
   }
   for(let j=0;j<=n;j++){
    const x=span*(j-n*.5)
    const shift=deep?1.066*sin(3.14159*j/n)*side:0
    const bottom:V=[x,y+.012,-d+.026],head:V=[x+shift,y+v/rows,-.327]
    blade(b,bottom,head,.417,d,trim,F.silver)
   }
   if(l%2===0)b.panel(0,y-.357,-d-.01,w-.04,.136,0,light,F.strip)
  }
 }else if(step){
  const z=low+v*.5
  for(const k of [-1,1])b.box(k*(w*.5-.34),z,-.472,.648,v,1.293,trim,F.stone,0,false)
  for(let y=low+1.647;y<top-1.136;y+=7.54){
   const t=(y-low)/v,d=.461+.819*(.5+.5*sin(t*10.51))
   const pos=w*.141*side*cos(t*6.28)
   shelf(b,pos,y,w*.704,d,.443,trim)
   b.panel(pos,y-.154,-d-.051,w*.689,.091,0,frame,F.silver)
   if(y>margin&&Math.floor(y/7.54)%3===2&&w>12){
    const w0=Math.min(28,w*.417)
    planter(b,g,pos,y+.237,w0,d+.402,seed+Math.floor(y),1.039)
   }
  }
 }else{
  const n=clamp(Math.round(w/(grille?2.16:4.46)),2,34)
  const pitch=(w-.467)/n
  const turns=clamp(Math.floor(v/28),1,6)
  for(let j=0;j<=n;j++){
   const x=(j-n*.5)*pitch
   if(grille){
    const z=.664+.328*sin(j*6.2832/n)
    b.box(x,low+v*.5,-z*.47,.286,v,z,bronze,F.silver,.281*side,false)
    if(j%7===1)b.panel(x,low+v*.5,-z-.081,.111,v-.837,0,light,F.strip)
   }else{
    for(let k=0;k<turns;k++){
     const y=low+k*v/turns
     const wave=(u:number)=>.422+.561*(1+sin((u/turns+j/n)*6.2832))
     blade(b,[x,y,-wave(k)],[x,y+v/turns,-wave(k+1)],.441,1.568,trim,F.silver)
    }
   }
  }
  if(v>14.62)for(let y=low;y<top-3.18;y+=grille?18.851:30.16){
   shelf(b,0,y,w+.027,grille?1.053:1.449,.512,frame)
  }
 }
 shelf(b,0,h-.448,w+.139,1.029,.732,frame)
 b.panel(0,h-.222,-1.062,w,.122,0,light,F.strip)
}

export function industrial(b:Batch,style:Style,w:number,h:number,seed:number){
 if(w<5.4||h<5.73)return
 const ship=style==='wharf',saw=style==='clerestory'
 const accent=[0xa75131,0xe7a442,0x388090,0x3c605f,0x465872][(seed>>>3)%5]
 const side=seed%2?1:-1
 const wall=ship?0x354f56:saw?0x7b8888:0x91958c
 const band=Math.min(3.176,h*.25)
 const n=clamp(Math.round(w/(saw?7.919:11.531)),1,12),u=(w-.567)/n
 b.box(0,h-.392,-.483,w+.169,.784,1.121,wall,F.heatScreen,0,false)
 b.panel(0,h-.875,-1.055,w-.277,.171,0,accent,F.paint)
 for(let i=0;i<n;i++){
  const x=(i+.5-n*.5)*u
  if(ship||i%2===1){
   const trim=i===0||i===n-1
   b.box(x,h-band*.5-.773,-.326,u-.342,band,.497,trim?accent:wall,F.industrial,0,false)
   if(!trim)b.panel(x,h-band*.5-.816,-.586,u*.816,band*.513,0,ink,F.heatScreen,[0,0,u*.816,band*.513])
  }
  if(h<7.076)continue
  const x0=x-u*.487
  b.box(x0,(h+3.299)*.5,-.292,.378,h-3.512,.613,iron,F.steel,0,false)
  if(saw)b.beam([x0,4.317,-.359],[x+u*.479,h-1.115,-.359],.199,steel,F.silver)
  if(ship&&i%3===0)b.panel(x,h*.524+1.589,-.474,u*.326,h-5.626,0,wall,F.heatScreen,[0,0,u*.326,h-5.626])
 }
 if(h>7.61){
  const level=Math.min(5.46,h*.573)
  shelf(b,0,level,w-.04,1.579,.367,iron)
  b.panel(0,level-.071,-1.601,w-.113,.121,0,heavy(seed),F.strip)
  if(w>16.61){
   const height=h-level-1.121
   for(let j=0;j<3;j++)b.cyl(side*(w*.414-j*.338),level+height*.5,-.743,.093,height,j===1?accent:steel,F.silver,6,.093,false)
  }
 }
}
function heavy(seed:number){return seed%2?0xd3ffeb:0xff965a}

export function institutions(b:Batch,g:Batch,style:Style,w:number,h:number,seed:number){
 const college=style==='college'
 const accent=college?0x99553e:0x405c62
 const n=clamp(Math.round(w/(college?5.751:7.33)),1,12),span=(w-.273)/n
 const floors=clamp(Math.round(h/3.9),1,11)
 const step=h/floors
 const clear=Math.max(3.914,step)
 if(h>clear+1.824){
  for(let j=0;j<=n;j++){
   const x=(j-n*.5)*span
   const height=h-clear
   b.box(x,clear+height*.5,-.418,.437,height,1.114,college?accent:stone,college?F.brick:F.stone,0,false)
   if(j===n)continue
   if(!college){
    for(let k=1;k<=4;k++){
     b.box(x+span*k/5,clear+height*.5,-.51,.193,height,1.413,k%3===1?stone:white,F.stone,.398,false)
    }
   }else if(j%4===2)b.panel(x+span*.5,clear+height*.5,-.826,span-.413,height,0,white,F.breeze,[0,0,span,height])
  }
  for(let i=1;i<floors;i++){
   const y=Math.max(clear,step*i)
   if(y+1.016>=h)break
   shelf(b,0,y-.128,w-.061,college?1.312:1.536,.283,white)
   if(college)b.panel(0,y+.376,-1.18,w-.177,.848,0,iron,F.darkGlass)
   if(!college&&i%3===1&&w>7.345)planter(b,g,(i%2?1:-1)*w*.16,y+.317,w*.48,1.557,seed+i,1.097,y>5.43)
  }
 }
 shelf(b,0,h-.132,w+.227,1.623,.371,stone)
 b.panel(0,h-.313,-1.647,w,.139,0,accent,F.silver)
}

export function commercial(b:Batch,style:Style,w:number,h:number,seed:number){
 const pleat=style==='pleated'
 const accent=signals[seed%5],metal=seed%3===1?gold:pleat?steel:bronze
 const height=h-5.37
 if(height>2.24){
  if(pleat){
   const n=clamp(Math.round(w/2.58),2,34)
   const span=(w-.37)/n
   for(let j=0;j<n;j++){
    const x=span*(j+.5-n*.5)
    const angle=.23+.304*sin(j*3.14159/n)
    b.panel(x,5.032+height*.5,-.762,span*.682,height,angle,metal,F.heatScreen,[0,0,span*.682,height])
    b.panel(x-span*.294,5.062+height*.5,-1.066,.054,height-.277,0,accent,F.strip)
   }
  }else{
   for(let j=0;j<4;j++){
    const y=h-.191-(j+1)*height/4
    shelf(b,w*.041*sin(j*1.523),y,w*.921,1.511-.252*j,.224,metal)
   }
  }
 }
 shelf(b,0,h-.412,w+.08,1.433,.819,ink)
 b.panel(0,h-.399,-1.456,w-.117,.181,0,accent,F.strip)
}
