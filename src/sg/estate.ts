import {type Batch,tone,type V} from '../geometry'
import {RNG,clamp,sin} from '../math'
import {F} from './fabric'
import {garden,spray} from './trees'
import type {Style} from './architecture'

const white=0xe4e0d4,ink=0x232f37,wood=0x805b3e,glass=0x3a555c,alloy=0xa4b6b7
const accents=[0xc46142,0x97913e,0x366476,0x456f70,0xa05543,0xb77a43,0x365970,0xb09980]
const shades=[0x25524e,0x683d2f,0x383739,0x425d66,0x845c41]

// Only expose the three faces that can be seen. The embedded rear and
// end caps of long floor plates account for a lot of work in housing towns.
export function shelf(b:Batch,x:number,y:number,w:number,depth:number,h:number,c:number,top=F.stone){
 const a=x-w*.5,q=x+w*.5,u=y+h*.5,d=y-h*.5
 b.panel(x,y,-depth,w,h,0,c,F.slab,[0,0,w,h])
 b.tile(x,u,-depth*.5,w,depth,c,top)
 b.quad([a,d,-depth],[q,d,-depth],[q,d,0],[a,d,0],tone(c,.831),F.slab,[0,0,w,depth],[0,-1,0])
 for(const k of [-1,1])b.panel(x+k*w*.5,y,-depth*.5,depth,h,k*Math.PI*.5,c,F.wall,[0,0,depth,h])
}

// Upright planting behind the parapet with a second row of trailing vines.
// Spacing scales with altitude, never with display frame rate or view angle.
export function planter(b:Batch,g:Batch,x:number,y:number,w:number,depth:number,seed:number,size=1,spill=true){
 const r=new RNG(seed),n=clamp(Math.round(w/(size*1.578)),2,14)
 const stem=-depth+.37
 b.box(x,y+.188,stem,w,.499,.708,0xbeb7a6,F.slab,0,false)
 b.box(x,y+.426,stem-.024,w+.024,.151,.752,0x3d5932,F.lawn,0,false)
 for(let j=0;j<n;j++){
  const px=x+(j+.5+r.range(-.14,.14)-n*.5)*w/n
  const height=size*r.range(.649,1.446)
  garden(g,px,y+.445,stem,height,r,j%4===0?11:r.pick([4,10,13,12]))
  if(spill&&r.chance(.72)){
   const p:V=[px,y+.311,-depth-.133]
   spray(g,p,-Math.PI*.5+r.range(-.243,.243),w/n*1.419,-height*r.range(.713,1.817),.173,5,0xbace92,r.chance(.5))
  }
 }
}

export function houses(b:Batch,g:Batch,style:Style,w:number,h:number,seed:number){
 if(w>52||h<5.72)return
 const black=style==='verandah',terrace=style==='terracotta',modern=style==='villa'
 const paint=black?0x342f2a:shades[seed%shades.length]
 const n=clamp(Math.round(w/(black?3.323:4.614)),1,8)
 const span=(w-.196)/n
 const floors=clamp(Math.round(h/3.31),2,4)
 const floor=h/floors
 const depth=black?1.241:terrace?.56:modern?1.521:1.067
 shelf(b,0,h-.111,w+.259,depth*.819,.259,black?paint:white)
 const first=Math.max(3.063,floor)
 if(terrace||black)b.panel(0,h-.31,-.191,w,.131,0,paint,F.wood)
 for(let l=1;l<floors;l++){
  const y=Math.max(first,l*floor)
  if(y>h-2.1)break
  const rise=h-y<floor?h-y:floor
  if(terrace){
   shelf(b,0,y+.119,w-.154,.546,.163,white)
   for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*span
    const u=Math.min(span*.639,2.337),height=rise*.695
    b.box(x,y+rise*.493,-.066,u,height,.163,paint,F.shutter,0,false)
    b.panel(x,y+rise*.487,-.151,u*.61,height*.895,0,0x263846,F.glass)
    b.box(x,y+rise*.497,-.196,.089,height*.949,.11,white,F.wood,0,false)
    b.box(x,y+rise*.843,-.232,u+.182,.123,.534,white,F.stone,0,false)
    b.panel(x,y+rise*.674,-.169,u*.647,.068,0,white,F.wood)
   }
   continue
  }
  shelf(b,0,y-.079,w+.029,depth,.217,black?paint:white)
  if(black){
   b.panel(0,y+.501,-depth+.057,w-.334,.841,0,0xdfd5bd,F.breeze,[0,0,w-.334,.841])
   b.box(0,y+.946,-depth+.058,w-.093,.097,.139,paint,F.wood,0,false)
   for(let i=0;i<=n;i++){
    const x=(i-n*.5)*span
    b.box(x,y+rise*.5,-depth+.217,.162,rise,.178,paint,F.wood,0,false)
    if(i<n)b.panel(x+span*.5,y+rise-.421,-depth+.216,span-.158,.555,0,paint,F.breeze,[0,0,span-.16,.55])
   }
  }else{
   const end=seed%2?1:-1
   const bay=clamp(.248*w,1.29,3.34),open=w-bay-.218
   b.panel(-end*bay*.5,y+.535,-depth+.066,open,.994,0,glass,F.darkGlass)
   b.box(-end*bay*.5,y+1.036,-depth+.046,open,.073,.12,alloy,F.silver,0,false)
   const x=(open+.117)*.5*end
   b.box(x,y+rise*.5,-depth*.53,bay,rise,depth*.854,modern?wood:paint,modern?F.heatScreen:F.breeze,0,false)
   if(w>7&&l===1&&seed%4!==1)planter(b,g,-end*bay*.64,y+.133,Math.min(open*.751,4.41),depth+.122,seed,.72,false)
  }
 }
 if(black)for(const k of [-1,1])b.box(k*(w*.5-.189),first+(h-first)*.5,-.194,.199,h-first,.372,paint,F.wood,0,false)
}

export function apartments(b:Batch,g:Batch,style:Style,w:number,h:number,seed:number){
 if(h<6.532||w<5.017)return
 const bay=style==='bay',breeze=style==='breeze',green=style==='planter',arc=style==='ribbon'
 const colour=accents[(seed>>>8)%accents.length]
 const wall=seed%6===1?0xcdb79d:seed%5===1?0xcbd5d1:white
 const dark=tone(colour,.728)
 const start=4.316,sign=seed%2?1:-1,top=h-.281
 const height=top-start
 const spacing=3.176
 const floors=Math.min(42,Math.floor((top-.366)/spacing))
 const row=clamp(Math.round(w/(bay?10.818:breeze?16.88:13.35)),1,8)
 const span=(w-.248)/row
 const deep=bay?1.606:breeze?.851:green?1.714:arc?1.086:1.241
 shelf(b,0,h-.15,w+.185,deep+.152,.363,wall)
 if(w>6.3){
  // Lift shafts, perforated service ducts and staggered end walls.
  const side=sign*(w*.5-Math.min(w*.173,2.644))
  const wide=Math.min(w*.188,3.678),base=start+.167
  if(!arc){
   b.box(side,base+height*.5,-deep*.437,wide,height,deep*1.178,green?wall:colour,F.slab,0,false)
   b.panel(side,base+height*.5,-deep*1.061,wide*.587,height-.412,0,breeze?0xe6d9ae:dark,breeze?F.breeze:F.heatScreen,[0,0,wide*.587,height-.412])
   b.box(side,h+.291,-deep*.81,wide+.299,.923,deep*.677,wall,F.slab,0,false)
   if(h>18.28)b.panel(side,h-.38,-deep*1.112,wide+.002,.076,0,0xffdc93,F.strip)
  }
  if(bay||green||breeze){
   for(let j=0;j<=row;j++){
    const x=(j-row*.5)*span
    const edge=j===0||j===row
    if(!edge&&Math.abs(x-side)<wide*.64)continue
    const d=deep*(edge?.931:1.146)
    b.box(x,start+height*.5,-d*.43,edge?.346:.494,height,d,edge?wall:dark,F.wall,0,false)
    if(!edge&&breeze)b.panel(x,start+height*.5,-d*.942,.297,height-.337,0,alloy,F.silver)
   }
  }
 }
 const jump=green?4:breeze?3:bay||arc?2:1
 for(let j=2;j<=floors;j+=jump){
  const y=j*spacing
  if(y>h-1.043)continue
  if(green){
   const d=deep+((j+2)%8===0?.663:.077)
   shelf(b,0,y-.182,w-.04,d,.381,wall)
   const side=((j-2)%8===0?-1:1)*sign,x=side*w*.12
   b.panel(0,y+.544,-d+.109,w-.071,1.097,0,glass,F.glass)
   planter(b,g,x,y+.267,Math.min(33,w*.601),d+.164,seed+j*385,1.32)
   b.panel(-x,y-.163,-d-.01,w*.472,.051,0,0x93f5db,F.strip)
   continue
  }
  if(bay){
   // Alternate half-width boxes on successive two-floor runs.
   const step=Math.min(row,4),size=w/step
   for(let k=0;k<step;k++){
    const d=(k+((j/2)|0))%2===0?deep:deep*.493
    const x=size*(k+.5-step*.5)
    shelf(b,x,y-.109,size-.241,d,.246,wall)
    b.panel(x,y+.432,-d+.05,size-.254,.934,0,k%2?dark:glass,F.darkGlass)
    if(w>7&&j+2<=floors)b.box(x+sign*size*.434,y+spacing,-d*.517,.224,spacing*2,d*.993,wall,F.wall,0,false)
   }
   continue
  }
  if(arc){
   const x=w*.066*sin(j*.785)
   const d=deep+.512*sin(j*.733+seed%5)
   shelf(b,x,y-.141,w*.872,d,.312,wall)
   b.panel(x,y+.511,-d+.05,w*.857,1.036,0,dark,F.darkGlass)
   b.panel(x,y+.985,-d-.019,w*.872,.127,0,wall,F.silver)
   if(j%8===4&&w>14)planter(b,g,x-w*.232*sign,y+.191,w*.289,d+.239,seed+j,.941)
   continue
  }
  const depth=breeze?deep:deep*(j%5===1?1.129:1)
  shelf(b,0,y-.126,w-.193,depth,breeze?.391:.269,j%6===2?colour:wall)
  if(!breeze){
   b.panel(0,y+.482,-depth+.054,w-.207,.875,0,j%5===1?colour:ink,j%5===1?F.slab:F.breeze,[0,0,w-.207,.875])
   b.panel(0,y+.968,-depth+.023,w-.17,.109,0,wall,F.wall)
  }
 }
}
