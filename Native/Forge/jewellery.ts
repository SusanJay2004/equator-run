/** Millimetre-scale hardware on the neutral crown.
 * +X is anatomical left. Z grows towards the back of the head.
 * The earpieces are fully volumetric at a front, side or rear view. */
import {Batch,tone,type V,unit} from '../../src/geometry'
import {pipe,smoothChain} from '../../src/sg/loft'
import {castStyles} from '../../src/sg/costume'
import {selection} from '../../src/wardrobe'
import {cos,sin,TAU} from '../../src/math'

export const metals={ceramic:201,titanium:202,glass:203,hole:204,emitter:205,gold:206,gem:207,satin:208}
export const pendant=233
const {ceramic,titanium,glass,hole,emitter,gold,gem,satin}=metals
const PVD=0x403d47,black=0x101521,brushed=0xb5bec8,porcelain=0xefece5,brass=0xd2a262
type XYZ=[number,number,number]
type Step=[number,number,number,number]
type Maker=(x:number,y:number,z:number)=>V

/** Turn stepped discs around the local transverse axis. Recesses and
 * forward bevels have different normals even in profile. */
function turn(b:Batch,m:Maker,y:number,z:number,profile:Step[],n:number,ratio=1,tilt=0){
 const u=cos(tilt),v=sin(tilt)
 const s=Math.sign(m(1,0,0)[0])
 const shape=(angle:number,depth:number,r:number)=>{
  const a=cos(angle)*r,d=sin(angle)*r*ratio
  return m(depth,y+u*a-v*d,z+v*a+u*d)
 }
 for(let j=1;j<profile.length;j++){
  const [x,r,c,k]=profile[j-1],[d,t]=profile[j]
  const normal=(a:number):V=>{
   const du=(d-x)*cos(a),dv=(d-x)*sin(a)/ratio
   return unit([s*(r-t),du*u-dv*v,du*v+dv*u])
  }
  const inside=r===0||t===0
  for(let i=0;i<n;i++){
   const a=TAU*i/n,h=TAU*(i+1)/n
   const A=shape(a,x,r),B=shape(h,x,r),C=shape(h,d,t),D=shape(a,d,t)
   const N=normal(a),T=normal(h)
   if(inside){
    const p=r===0?[A,C,D]:[A,B,D]
    b.tri(p[0],p[1],p[2],c,k,normal((a+h)*.5))
   }else b.quad(A,B,C,D,c,k,[i/n,r,(i+1)/n,t],[N,T,T,N])
  }
 }
}

export function jewellery(b:Batch,id:number,kit:number){
 const style=castStyles[id]
 if(!style)throw Error('Unknown crown')
 const active=kit>0&&kit<8
 const {swatch}=selection(kit)
 const led=active?swatch[2]:style.lit
 const accent=active?swatch[1]:style.accent
 const band=active?swatch[9]:style.band
 const sport=kit>=8
 for(const s of [-1,1]){
  const m:Maker=(x,y,z)=>[x*s*.001,y*.001,z*.001]
  const point=(p:XYZ)=>m(...p)
  function rail(points:XYZ[],width:number,colour:number,surface:number,steps=24,sides=7){
   pipe(b,smoothChain(points.map(point)),steps,width*.001,colour,surface,sides,true)
  }
  function link(x:number,y:number,z:number,a:number,d:number,gauge:number,col:number,mat:number,
                first=0,arc=TAU,count=36,slope=0){
   pipe(b,t=>{
    const u=first+arc*t
    return m(x+slope*cos(u),y+a*cos(u),z+d*sin(u))
   },count,.001*gauge,col,mat,7,arc<TAU-.001)
  }
  const stud=(x:number,y:number,z:number,r:number,c:number,k:number)=>{
   b.tube(m(x-.47,y,z),m(x,y,z),r*.001,c,k,9,r*.00086)
  }
  if(id===0){
   // Lan. A pale ceramic waveguide, deeply seated under the bob.
   // Twisted trailing arms hug the scalp instead of crossing the ear.
   turn(b,m,102,-11,[
    [84,0,black,hole],[84,10,black,satin],[91,16,black,satin],[94,20,PVD,satin],
    [100,20.4,brushed,titanium],[101.5,20,porcelain,ceramic],[104,19.6,porcelain,ceramic],
    [106,18.2,brushed,titanium],[106.7,16.8,black,hole],[105.7,15.8,black,glass],
    [106.1,12.2,black,glass],[107.1,8,0x243452,glass],[107.43,0,0,0]
   ],44,.909,-.212)
   link(106.36,102,-11,14.71,13.48,.62,accent,emitter,.239,5.42,48)
   link(106.38,102,-11,15.05,13.8,.436,led,emitter,5.815,.485,8)
   // Three tiny sapphire VU vanes on a smoked glass lens.
   for(let i=-1;i<=1;i++){
    const z=-11+i*3.72,y=102+(i===0?1:.08)
    const h=i===0?5.64:i<0?3.42:2.54
    b.tube(m(107.55,y-h,z),m(107.55,y+h,z),.00093,i<0?led:accent,emitter,9)
   }
   for(let i=0;i<15;i++){
    const a=2.351+i*.108
    stud(106.43,102+17.73*cos(a),-11+16.06*sin(a),.487,black,hole)
   }
   rail([[102,114,-21],[102,120,-12],[100,126,1],[95,133,15],[90,141,24]],2.83,porcelain,ceramic)
   rail([[105,115,-20],[105,120,-11],[102.5,126,1],[97.4,133,15],[92,141,24]],.68,led,emitter)
   rail([[102,113,-2],[104,116,4],[102,121,12],[99,127,20],[95,133,28]],1.72,black,satin)
   rail([[105,116,4],[103.5,121,12],[100.5,127,20],[96,133,28]],.479,accent,emitter)
  }else if(id===1){
   // Hami. A fitted ceramic monitor and scalloped copper control dial.
   // Its low front edge follows the concha instead of standing proud.
   turn(b,m,94,-5.1,[
    [71.2,0,black,hole],[72,4.8,black,satin],[76,7.3,PVD,satin],[79,9.22,0x241a21,ceramic],
    [82.7,10.17,0x292733,ceramic],[84.6,10.08,brass,gold],[85.3,9.79,0x242630,ceramic],
    [86.62,9.11,0x232630,ceramic],[87.5,7.75,0x3c3130,satin],[87.61,6,black,hole],
    [86.9,5.55,brass,gold],[87.15,4.82,brass,gold],[87.57,4.34,0x261d19,glass],
    [87.81,0,0,0]
   ],38,.804,.413)
   link(87.74,94,-5.1,3.36,3.26,.37,led,emitter,-.96,4.6,26)
   for(let i=0;i<8;i++){
    const a=TAU*i/8
    stud(87.86,94+6.62*cos(a),-5.1+5.21*sin(a),.46,black,hole)
   }
   stud(87.94,94,-5.1,1.494,0xb36321,gold)
   stud(88.12,94,-5.1,.787,led,emitter)
   // External retainer with a textile sleeve and two crimp rings.
   rail([[81,100,1],[84,105,4],[86.4,110,7],[84.2,114,9],[81,116.3,6],[76,114,1]],1.148,black,satin,28,8)
   for(let j=0;j<2;j++){
    const y=104+1.811*j,x=84+.68*j,z=3.21+1.31*j
    b.tube(m(x-.28,y-.44,z-.32),m(x+.34,y+.51,z+.32),.00144,brass,gold,13)
   }
   // A single off-centre notch is a physical touch indicator.
   rail([[87.38,88,-9.26],[87.5,87.2,-8.26],[87.5,86.52,-7]],.42,led,emitter,7)
  }

  else if(id===2){
   // Mia. A cut quartz bud held by three claws. On a regular outfit the
   // pear-cut pendant below is skinned to its own hinge on either ear.
   const warm=0xd3a271
   turn(b,m,67,-6,[
    [70,0,warm,gold],[71,1.22,warm,gold],[81,1.39,warm,gold],[82.6,4.84,0xb57963,gold],
    [84.4,5.45,warm,gold],[85.26,4.96,warm,gold],[85.36,4.04,0x20453c,glass],[85.57,0,0,0]
   ],26)
   b.oval(...m(85.74,67,-6),.00233,.0044,.00441,band,gem,10,6,true)
   for(let i=0;i<3;i++){
    const a=TAU*i/3+.211
    b.tube(m(84,67+4.6*cos(a),-6+4.6*sin(a)),m(87,67+3.77*cos(a),-6+3.77*sin(a)),.00068,warm,gold,7,.00046)
   }
   link(85.48,67,-6,4.92,4.92,.352,led,emitter,.31,1.68,12)
   if(sport)continue
   link(85.54,60.22,-6.,3.19,2.26,.653,warm,gold,0,TAU,21)
   // Only surfaces 233 ... 240 are attached to the moving jump ring.
   const loose=(mat:number)=>mat+32
   const loop=(t:number):V=>{
    const a=TAU*t
    const r=1-.32*cos(a)
    return m(86+1.342*sin(a),41.7+17.3*cos(a),-6+11.42*r*sin(a))
   }
   pipe(b,loop,51,t=>.00063+.00029*(1.-cos(TAU*t))*.5,warm,loose(gold),8)
   rail([[86,58.8,-6],[86,54,-6],[86,51.4,-6],[86,47.3,-6]],.521,warm,loose(gold),12)
   const rose=active?led:0xff6ba5
   for(let i=0;i<6;i++){
    const a=TAU*i/6,amp=1.+.163*cos(TAU*i/3)
    rail([[86,47.2,-6],[86+1.35*cos(a),45,-6+1.35*sin(a)],
      [86+2.61*cos(a)*amp,44.3,-6+2.61*sin(a)*amp],[86+3.07*cos(a),43.5,-6+3.07*sin(a)]],
      .436,warm,loose(gold),7,5)
   }
   const girdle=(x:number,j:number,y:number,r:number,rot=0):V=>{
    const ang=TAU*(j+rot)/10
    return m(x+r*sin(ang),y,-6+r*1.14*cos(ang))
   }
   for(let i=0;i<10;i++){
    const a=girdle(86,i,44,3),c=girdle(86,i+1,44,3)
    const d=girdle(86,i,39,4.55,.5),e=girdle(86,i+1,39,4.55,.5)
    const f=girdle(86,i,34.19,3.68),g=girdle(86,i+1,34.19,3.68)
    const ruby=tone(rose,.691+.216*cos(i*4.071))
    // Preserve the outward winding for both sides of the head.
    const face=(p:V,q:V,t:V,col:number)=>{
     const u=(p[0]+q[0]+t[0])/3-.086*s
     const v=(p[2]+q[2]+t[2])/3+.006
     const ab=[q[0]-p[0],q[1]-p[1],q[2]-p[2]]
     const ac=[t[0]-p[0],t[1]-p[1],t[2]-p[2]]
     const outward=(ab[1]*ac[2]-ac[1]*ab[2])*u+(ab[0]*ac[1]-ab[1]*ac[0])*v
     if(outward<0)b.tri(p,t,q,col,loose(gem))
     else b.tri(p,q,t,col,loose(gem))
    }
    face(m(86,48,-6),a,c,rose)
    face(a,d,c,ruby)
    face(d,e,c,rose)
    face(f,d,g,rose)
    face(g,e,d,ruby)
    face(g,f,m(86,29.14,-6),ruby)
   }
   link(86,24.3,-6,.63,3.13,.474,led,loose(emitter),-.82,1.64,9)
  }else if(id===3){
   // Du wears two incomplete brushed titanium cuffs on one helix, a
   // single narrower one on the other. Keep the ear itself visible.
   const offsets=s>0?[0,8.6]:[2.86]
   for(const h of offsets){
    const y=92+h
    const path=(dy:number)=>[[80,y+dy,6],[84.4,y+dy,5],[87.3,y+dy,8.14],[87.7,y+dy,13],
      [85.43,y+dy,17],[81,y+dy,19.47],[77,y+dy,17.3],[76,y+dy,13.2]] as XYZ[]
    rail(path(0),2.37,brushed,titanium,32,10)
    rail(path(-1.74),.712,brass,gold,32,7)
    rail(path(1.74),.712,PVD,ceramic,32,7)
    rail([[88.51,y,6.09],[89.63,y,8.23],[90.01,y,10.4],[89.9,y,13.04],[88.97,y,14.88]],
      .51,h===0||s<0?led:brass,h===0||s<0?emitter:gold,17,6)
    for(let i=0;i<3;i++)stud(89.148,y-1+i,6.93,.381,black,hole)
   }
   turn(b,m,74,-3,[
    [74,0,brushed,titanium],[74,1.28,brushed,titanium],[81,1.28,brushed,titanium],
    [82.6,3.019,PVD,satin],[84,3.27,brass,gold],[85.15,2.72,black,glass],[85.37,0,0,0]
   ],17)
   stud(85.54,74,-3,1.017,led,emitter)
  }
 }
 if(id===2){
  // Braided clasp behind the ponytail. Small interleaved metal coils.
  for(let j=0;j<3;j++)pipe(b,t=>{
   const a=TAU*t,r=.044+.0017*sin(11.*a+TAU*j/3)
   return [r*sin(a),.218+.034*cos(a)-.0044*j,.122-.019*cos(a)+.0049*j+.00148*cos(a*11.+TAU*j/3)]
  },57,j===1?.00186:.00387,j===1?led:brass,j===1?emitter:gold,8)
 }
}
