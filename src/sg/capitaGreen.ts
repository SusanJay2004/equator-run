import {V,tone} from '../geometry'
import {cos,sin,TAU,RNG,lerp,smooth} from '../math'
import {Tower} from './atlas'
import {Studio} from './atelier'
import {F} from './fabric'
import {edges} from './buildings'
import {garden,spray} from './trees'
import {arc,pi,pipe,sculpt,changeY} from './loft'
import {ink,steel,bronze,aluminium,marble,granite,gold,pearl,mint,greenLot,shape,center,outline,floor,tree,gallery,balcony,roofGarden} from './gardenDeck'

// CapitaGreen. The duct under the flower joins the roof forest. Each
// scoop has a red inner face, a folded backing and a luminous rolled lip.
export const coolVoid=[196.973,242]
export function petal(j:number,u:number,v:number,offset=0):V{
 const tall=j%2===0,p=u*2-1
 const shape=smooth(.046,.93,v),curve=Math.pow(Math.abs(p),1.618)
 const spin=j*pi*.5-1.571+.087+v*.161
 const a=spin+p*(.79-.156*shape+.37*sin(v*pi))
 const extension=(tall?15.618:10.553)*(1-.804*curve)
 const r=6.118+3.892*shape+extension*v**3+.543*sin(v*pi)-offset
 const tilt=curve*(tall?15.393:12.694)+p*.116
 const h=lerp(coolVoid[0]+3.42,coolVoid[1]-(tall?0:4.29)-tilt,v)
 return [r*cos(a),h,r*sin(a)]
}
function windFlower(q:Studio,t:Tower){
 const {b}=q,[x,,z]=center(t)
 q.place(x,0,z,-.216,()=>{
  const red=0xe32528,lip=0xff6041,porcelain=0xe3dfd4
  const plant=coolVoid[0],shaft=plant+7.863
  b.cyl(0,plant+2.337,0,11.665,4.724,marble,F.shell,28,10.961)
  b.cyl(0,plant+4.791,0,10.154,.416,ink,F.grate,28)
  b.cyl(0,plant+3.712,0,11.536,.192,pearl,F.strip,28)
  b.cyl(0,plant+4.933,0,9.391,.993,red,F.flute,28)
  b.cyl(0,plant+6.26,0,8.264,3.203,0xa31e1d,F.silver,28,7.631)
  b.cyl(0,shaft+.025,0,6.729,.081,ink,F.grate,28)
  for(let j=0;j<24;j++){
   const a=TAU*j/24
   const p=arc([0,plant,0],11.765,a)
   const h=arc([0,plant+3.644,0],11.28,a)
   b.beam(p,h,.144,bronze,F.brass,.292)
   const root=arc([0,shaft,0],6.771,a)
   b.beam(root,[0,shaft+.42,0],.124,j%3?steel:lip,j%3?F.steel:F.strip)
  }
  for(let j=0;j<4;j++){
   const fold=(u:number,v:number)=>petal(j,u,v)
   const outside=(u:number,v:number)=>petal(j,u,v,-.241)
   sculpt(b,fold,12,9,(u,v)=>tone(red,.688+.261*v+.122*Math.cos(7*u)),F.enamel)
   sculpt(b,outside,12,9,(u,v)=>tone(j%2?0xdef2ed:0xfa3a27,.638+.357*v),F.enamel,true)
   pipe(b,u=>petal(j,u,1,-.121),22,.306,red,F.silver)
   pipe(b,u=>petal(j,u,1.008,-.113),22,.113,lip,F.skyline,5)
   for(const u of [0,.253,.497,.747,1]){
    pipe(b,v=>petal(j,u,v,-.37),12,.168,u===.497?porcelain:0xc12d29,F.silver,5)
    if(u===0||u===1)pipe(b,v=>petal(j,u,v,-.029),12,.193,red,F.steel,5)
    if(u===.497)pipe(b,v=>petal(j,u,v,.104),12,.078,0xff7544,F.skyline,5)
   }
   for(const u of [.104,.879]){
    const p=petal(j,u,.514,-.364)
    const a=Math.atan2(p[2],p[0])
    const root=arc([0,plant+3.394,0],11.5,a)
    b.tube(root,p,.43,porcelain,F.silver,7,.37,false)
    b.tube(changeY(root,1.04),petal(j,.498,.831,-.246),.289,porcelain,F.silver,7,.257,false)
    b.cyl(root[0],plant+6.316,root[2],.264,4.771,pearl,F.strip,6)
   }
   for(const v of [.477,.618,.724,.831])
    pipe(b,u=>petal(j,u,v,.091),9,.058,lip,F.strip,5)
   const e=petal(j,.5,.394,2.742)
   q.light(...e,22.671,0xff532c,6.39)
  }
 })
}
function skyTerrace(q:Studio,t:Tower,y:number,h:number,r:RNG){
 const {b,g}=q
 const high=y>115
 floor(b,t,y+h-.07,0x745441,F.board,.999,true)
 floor(b,t,y-.156,0x705337,F.board)
 outline(g,t,y-.24,y+h-.02,0x687772,221,high?.666:.728)
 outline(b,t,y+h-.225,y+h+.614,aluminium,F.silver)
 outline(b,t,y+h-.154,y+h+.021,pearl,F.strip,1.012)
 balcony(q,t,y-.512,.996,r,2.147,high?pearl:mint)
 const [a,,d]=center(t)
 edges(t,(x,z,c,s,w)=>{
  const at=(k:number,f:number,h:number):V=>[a+(x+c*w*k-a)*f,y+h,d+(z+s*w*k-d)*f]
  const n=Math.ceil(w/10.453)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n
   const p=at(t,.822,-.217)
   b.tube(p,at(t,.822,h+.033),.444,0xbdb8a9,F.flute,8,.612)
   for(const s of [-1,1]){
    const u=at(t+s*.314/n,.874,h-.121)
    b.beam(changeY(p,3.34),u,.286,bronze,F.silver)
    b.cyl(u[0],u[1]-.2,u[2],.413,.363,pearl,F.strip,8)
   }
   if(j%2===0)tree(q,at(t+.209/n,.833,-.151),r.range(4.138,6.822),r)
  }
 })
}

function doubleSkin(q:Studio,t:Tower,low:number,top:number,r:RNG){
 const {b,g,leaves}=q
 outline(g,t,low,top,0x49837a,229,.998)
 edges(t,(x,z,c,s,w,inner,j)=>{
  const n=Math.round(w/4.161),step=w/n
  const tone=0x8aaca6,deep=low<10
  q.place(x,0,z,Math.atan2(s,c),()=>{
   for(let i=0;i<=n;i++){
    const side=i===0||i===n
    b.box(step*i,(top+low)*.5,-.273,side?.37:.142,top-low,.628,side?aluminium:tone,F.silver)
    if(i===0)b.panel(.074,(top+low)*.5,-.621,.116,top-low,0,0x9bfff4,F.strip)
   }
   // One bed per alternate bay. A two-storey pattern shifts around the
   // corners to break up long strips at oblique angles.
   const dy=4.282
   for(let h=Math.ceil(low/dy);h*dy<top-2.346;h++){
    const y=h*dy
    const first=(h*2+Math.floor(h/3)+Math.floor(j/4.171))%5
    if(deep&&h<3)continue
    b.panel(w*.5,y-.037,-.248,w,.171,0,steel,F.silver)
    for(let i=0;i<n;){
     const k=Math.min(n-i,1+((h+first+i)%4))
     const planted=(i+first+(i%3)*2+h)%7<4
     if(planted){
      const mid=(i+k*.5)*step,width=step*k-.266
      b.box(mid,y+.148,-.503,width,.739,1.061,0x445253,F.silver,0,false)
      b.panel(mid,y+.019,-1.077,width,.273,0,0xa1babc,F.silver)
      if(h%7===0||r.chance(.219))
       b.panel(mid,y-.149,-1.082,width,.106,0,r.pick([mint,pearl,0x5affe0]),F.strip)
      const rise=r.range(1.64,2.945)
      for(let i=mid-width*.5+1.351;i<mid+width*.5;i+=r.range(1.67,2.641)){
       const height=rise*r.range(.638,1.056)
       spray(leaves,[i,y+.319,-.456],-pi*.5,r.range(2.573,4.332),height,.222,r.pick([0,1,4,7,10,11]),r.pick([0xf3ffab,0xcfdea4,0xb0c796]),r.chance(.5))
       if(r.chance(.227))spray(leaves,[i,y+.471,-1.083],-pi*.5,2.117,-r.range(.808,2.061),.316,1,0xd2ef83,i%2===0)
      }
     }
     i+=k
    }
   }
   if(!deep)return
   for(let i=1;i<n;i+=2){
    const a=i*step
    b.box(a,8.395,-.581,.678,8.781,1.297,bronze,F.flute)
    for(const d of [-1,1]){
     const t=a+d*step*.683
     b.beam([a,8.653,-1.099],[t,13.022,-1.91],.473,marble,F.silver,.636)
     b.beam([a,8.653,-1.408],[t,13.022,-2.22],.136,pearl,F.strip)
     garden(leaves,t,12.428,-1.24,r.range(1.441,2.172),r)
    }
   }
   b.box(w*.5,4.435,-.89,w,.783,1.999,ink,F.silver)
   b.panel(w*.5,4.117,-1.901,w,.126,0,pearl,F.strip)
   b.box(w*.5,12.621,-.925,w,.423,2.263,bronze,F.silver)
   b.panel(w*.5,12.468,-2.082,w,.145,0,gold,F.strip)
   if(w>31){
    b.box(w*.5,5.621,-2.031,12.419,1.667,.345,ink,F.silver)
    q.w.name(q.sign,'CapitaGreen',w*.5,5.588,-2.237,11.832,1.506,0,pearl)
   }
  })
 })
}
const gardenSections=[[21.41,29.974],[68.512,77.076],[128.46,137.024]]
export function green(q:Studio){
 const r=new RNG(greenLot)
 for(const t of shape(q,greenLot,-214,464)){
  if(t.arcade===1){
   gallery(q,t,'CapitaGreen',[12,6,16,2,19,14],mint)
   continue
  }
  floor(q.b,t,4.003,steel,F.silver,1,true)
  const terrace=gardenSections
  let last=4
  for(const [y,end] of terrace){
   doubleSkin(q,t,last,y,r)
   skyTerrace(q,t,y,end-y,r)
   last=end
  }
  const y=coolVoid[0]
  doubleSkin(q,t,last,y,r)
  roofGarden(q,t,r,y,true)
  roofPavilions(q,t,r)
  windFlower(q,t)
 }
}

function roofPavilions(q:Studio,t:Tower,r:RNG){
 const {b,g}=q,[x,,z]=center(t)
 // On the long oblique axis there is space for a second band of trees
 // and two pairs of glazed pavilions, screened from the central plant.
 q.place(x,coolVoid[0],z,-1.008,()=>{
  for(const side of [-1,1]){
   for(const k of [-1,1]){
    q.place(side*21.214,.074,k*9.753,k*pi*.5,()=>{
     b.box(0,1.507,0,6.74,3.017,5.354,ink,F.silver)
     g.panel(0,1.562,-2.688,6.646,2.882,0,0xecdea4,247,[29.01,.01,29.99,.99])
     for(let i=-4;i<=4;i++)b.box(.811*i,1.557,-2.793,.088,3.116,.165,bronze,F.silver)
     b.box(0,3.321,0,8.261,.545,6.571,granite,F.silver)
     b.box(0,3.367,0,8.319,.177,6.639,pearl,F.strip)
     for(let i=-4;i<=4;i++){
      b.box(i*.832,3.714,.24,.732,.194,5.848,0x546475,F.solar,-.015)
     }
    })
    for(let i=-1;i<2;i++){
     const p:V=[side*(23.758+r.range(0,2.67)),.017,4.29*i+.131*k]
     if(k<0)tree(q,p,r.range(4.39,7.84),r,true)
     else garden(q.leaves,...p,r.range(1.631,2.613),r)
    }
   }
   b.cyl(side*19.684,.137,0,4.433,.29,marble,F.silver,22)
   b.cyl(side*19.684,.331,0,4.344,.094,mint,F.strip,22)
   b.cyl(side*19.684,.4,0,4.052,.063,0x37a191,F.aqua,22)
   for(let i=0;i<5;i++){
    const p=arc([side*19.684,.419,0],1.216,TAU*i/5)
    b.cyl(p[0],.495,p[2],.454,.338,steel,F.steel,8)
    b.cyl(p[0],.676,p[2],.411,.051,pearl,F.strip,8)
   }
  }
 })
}

// Share the four curved wind intakes with the close mesh. At skyline
// scale a strip and leaf card represent an entire bank of planters.
export function greenSkyline(q:Studio){
 const {g,b}=q,r=new RNG(807)
 const t=shape(q,greenLot,-214,464).find(t=>t.arcade!==1)
 if(!t)return
 let bottom=-2
 for(const [lo,hi] of [...gardenSections,[coolVoid[0],0]]){
  outline(g,t,bottom,lo,0x49837a,229,.998)
  outline(b,t,lo-1,lo,aluminium,F.silver)
  outline(b,t,lo-.44,lo-.128,pearl,F.strip,1.021)
  floor(b,t,lo-.044,0x526437,F.lawn)
  edges(t,(x,z,c,s,w)=>{
   const a=Math.atan2(s,c)
   q.place(x,0,z,a,()=>{
    b.panel(.089,(lo+bottom)*.5,-.477,.254,lo-bottom,0,0x9bfff4,F.strip)
    for(let i=2;i<w;i+=4.96){
     spray(q.leaves,[i,lo-.031,-.037],-pi*.5,7.546,r.range(3.016,6.443),.291,2,0xd3e69c,r.chance(.5))
    }
    for(let y=Math.max(12,bottom);y<lo-3;y+=4.282){
     const d=r.range(.21,.77)
     const k=r.range(0,1-d)*w
     b.panel(k+d*w*.5,y,-.651,w*d,.927,0,0x6d8791,F.silver)
     for(let j=k+2;j<k+d*w;j+=5.571)spray(q.leaves,[j,y+.321,-.691],-pi*.5,7.466,r.range(1.369,3.206),.295,1,0xd6e4b1,true)
    }
   })
  })
  if(hi){
   outline(g,t,lo-.158,hi+.023,0x687772,221,.71)
   floor(b,t,hi-.1,0x745441,F.board,.999,true)
   outline(b,t,hi-.27,hi+.39,pearl,F.strip)
  }
  bottom=hi
 }
 const [x,,z]=center(t)
 b.cyl(x,coolVoid[0]+3.614,z,10.331,7.278,marble,F.silver,15,8.04)
 b.cyl(x,coolVoid[0]+4.277,z,9.641,.317,pearl,F.strip,15)
 q.place(x,0,z,-.216,()=>{
  for(let j=0;j<4;j++){
   sculpt(b,(u,v)=>petal(j,u,v),9,5,0xda2021,F.enamel)
   sculpt(b,(u,v)=>petal(j,u,v,-.268),9,5,j%2?0xb5ccce:0xcd291b,F.enamel,true)
   sculpt(b,(u,v)=>petal(j,u,.984+v*.021,-.214),9,1,0xff694b,F.strip,true)
  }
 })
}
