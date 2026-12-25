import {Batch} from '../geometry'
import {RNG,cos,sin} from '../math'
import {F} from './fabric'

/** Products and counters occupy a narrow volume in front of a photographic
 * back wall. All three image sheets use a 2 by 4 layout, read bottom up. */
export function backWall(g:Batch,k:number,x:number,y:number,z:number,w:number,h:number,deep=false,tint=0xffffff){
 const i=k%24
 g.panel(x,y,z,w,h,0,tint,deep?249:248,[i+.011,.011,i+.989,.989])
}

const ebony=0x232425,nickel=0xa7aaaf,satin=0xe4dbc0,pearl=0xffdeb5,rose=0xb08159
const swatches=[0xb44726,0x255267,0xa88668,0xd1a869,0x766c62,0x363941,0xd7c7ae,0x979fa5]
export function boutique(b:Batch,x:number,span:number,k:number,id:number){
 const rng=new RNG(id*1709+61)
 const side=id%3?1:-1
 const travel=span*.265
 const d=1.82+(id%4)*.183
 const copper=k%2===0?rose:nickel
 b.box(x,.132,d*.5,span,.236,d+.28,0x655952,F.tiles)
 b.box(x,4.087,d*.5,span,.245,d+.18,0x494037,F.wood)
 for(const s of [-1,1]){
  const edge=x+s*(span*.5-.069)
  b.box(edge,2.047,d*.5,.134,4.13,d+.079,ebony,F.steel)
  b.box(edge-s*.13,2.078,.233,.063,3.934,.146,pearl,F.strip)
  b.box(x,3.973,d*(.5+s*.237),span-.16,.086,.128,pearl,F.strip)
 }
 const door=x-travel*.83*side
 for(const j of [-1,1]){
  b.box(door+j*.893,1.734,-.072,.094,3.13,.247,copper,F.silver)
  b.box(door+j*.146,1.651,-.193,.041,1.084,.048,satin,F.silver)
  b.box(door+j*.146,1.651,-.15,.025,.034,.131,copper,F.steel)
 }
 b.box(door,3.239,-.113,1.867,.11,.205,copper,F.silver)
 b.box(door,.171,-.219,2.19,.201,.695,ebony,F.stone)
 b.box(door,.173,-.532,1.896,.043,.099,pearl,F.strip)
 const length=Math.min(4.27,span*.376)
 const centre=x+side*travel*.81
 b.place(centre,0,.886,0,()=>{
  const top=(k===14||k===15)?.472:.936
  b.box(0,(top+.186)*.5,0,length,top-.186,1.16,id%2?ebony:satin,F.silver)
  b.box(0,top+.016,0,length+.051,.096,1.197,copper,F.brass)
  b.box(0,top-.111,-.589,length-.163,.043,.086,pearl,F.strip)
  if(k===13||k===6){
   // Screens at three angles, with feet and folded metal mounts.
   for(const j of [-1,0,1]){
    b.place(j*length*.326,top,j*.071,-j*.32,()=>{
     b.box(0,.094,0,.466,.066,.358,nickel,F.silver)
     b.box(0,.263,.095,.112,.352,.087,ebony,F.steel)
     b.box(0,.542,0,.788,.514,.068,ebony,F.silver)
     b.panel(0,.542,-.038,.738,.466,0,j===0?0x65eaff:j<0?0xff9364:0xc08cff,F.strip)
    })
   }
  }else if(k===14||k===15){
   const p=length*.379
   for(const j of [-1,1])b.cyl(j*p,1.594,0,.036,2.184,copper,F.silver,5)
   b.beam([-p,2.682,0],[p,2.682,0],.071,copper,F.silver)
   const count=Math.max(5,Math.floor(length/.392))
   for(let i=0;i<count;i++)b.place((i/(count-1)*1.8-.9)*p,0,0,.772,()=>{
    const tint=rng.pick(swatches)
    b.box(0,1.938,0,.588,1.084,.166,tint,F.cloth)
    b.cyl(0,2.584,0,.017,.224,copper,F.silver,5)
    for(const j of [-1,1])b.beam([j*.218,2.414,0],[j*.392,1.87,0],.173,tint,F.cloth)
   })
  }else if(k===5||k===18||k===22){
   for(const j of [-1,0,1]){
    const p=j*length*.318
    const h=rng.range(.386,.817)
    b.cyl(p,top+h/2,0,.157,h,ebony,F.silver,9,.129)
    b.cyl(p,top+h,0,.192,.144,satin,F.silver,9)
    b.oval(p,top+h+.171,0,.173,.174,.173,j?0xd6a849:0x61b3c5,F.brass,8,4,true)
   }
  }else{
   for(let j=0;j<7;j++){
    const x=(j-3)*length*.128,h=.32+.123*sin(j)
    b.cyl(x,top+.064+h*.5,.121*cos(j),.093,h,rng.pick(swatches),F.glass,6,.073)
    b.cyl(x,top+h+.126,.121*cos(j),.043,.147,copper,F.silver,6)
   }
  }
 })
 return d
}
