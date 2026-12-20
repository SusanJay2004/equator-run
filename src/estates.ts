import {Batch,S,tone} from './geometry'
import {RNG,cos,sin,TAU} from './math'
import {extent,Estate,LanePlan,plinth,storey,supports} from './townPlan'
import {addressUV,labelUV} from './eastIndex'
import {DETAIL,FINE,SMALL} from './render'
import {plant,shrub} from './greenery'
import type {StreetBuilder} from './roads'

const ink=0x23343e,snow=0xffefd3,silver=0xa9b5b2,evergreen=0x285440
const themes=[
 [0xffecd2,0x428e90,0xf5994d,0xc6d6bf,0xe66d4c],
 [0xf1eddb,0xcd7447,0xd3aa55,0x87b2ae,0x618389],
 [0xe9f0e3,0x548bac,0x72cba8,0xffead6,0x9281bc],
 [0xf9f7e1,0x408e89,0x83b4c0,0x597491,0xdab23e],
 [0xffe6ca,0xcd4c39,0xffb358,0xeec29f,0xba613f]
]
export type Works={base:Batch;style:Batch;mid:Batch;near:Batch;beds:Batch;leaf:Batch;roots:Batch}
function paint(t:Works,x:number,z:number,yaw:number,run:()=>void){
 const b=Object.values(t) as Batch[]
 function turn(k:number){if(k>=b.length)run();else b[k].place(x,0,z,yaw,()=>turn(k+1))}
 turn(0)
}
export function works():Works{
 return {base:new Batch(),style:new Batch(),mid:new Batch(),near:new Batch(),beds:new Batch(),leaf:new Batch(),roots:new Batch()}
}
export function install(t:Works,sc:StreetBuilder,x:number,z:number,range=1266){
 sc.attach(t.base,0,range,x,z)
 sc.attach(t.style,SMALL,584,x,z)
 sc.attach(t.mid,DETAIL,397,x,z)
 sc.attach(t.near,FINE,238,x,z)
 sc.attach(t.roots,DETAIL,433,x,z,'trunk')
 sc.attach(t.leaf,DETAIL,418,x,z,'leaf')
 sc.attach(t.beds,DETAIL,261,x,z,'leaf')
}
export function placeWork(t:Works,a:{x:number;z:number;yaw:number},run:()=>void){
 paint(t,a.x,a.z,a.yaw,run)
}
function shell(b:Batch,x:number,y:number,z:number,w:number,d:number,top:number,count:number,colour:number,surface:number){
 const dx=surface===S.hdb?3.5:surface===S.glass?1.9:surface===S.office?2.55:3.9
 const dy=surface===S.hdb?3.1:surface===S.glass?3.45:surface===S.office?3.69:3.36
 for(let k=0;k<4;k++){
  const u=k*Math.PI/2,depth=(k%2?w:d)/2,span=k%2?d:w
  const cols=Math.max(1,Math.round(span/dx))
  b.panel(x+sin(u)*depth,(top+y)*.5,z-cos(u)*depth,span,top-y,u,colour,surface,[0,0,dx*cols,dy*count])
 }
 b.tile(x,top,z,w,d,0x98978e,S.concrete)
 if(y>=2)b.tile(x,y,z,w,d,0x807868,S.wall)
}
function rooftop(t:Works,f:Estate,level:number,col:number,r:RNG){
 const {base,mid,style}=t,{w,d}=f
 const length=Math.min(21,w*.303),depth=Math.min(14,d*.37)
 base.box(0,level+1.26,0,length,2.92,depth,0x898f8b,S.wall)
 base.box(0,level+2.731,0,length+.624,.334,depth+.684,col)
 for(const s of [-1,1]){
  style.box(0,level+.534,s*(d*.5-.1),w,1.06,.248,col,S.wall)
  style.box(s*(w*.5-.1),level+.534,0,.248,1.06,d,col,S.wall)
  style.panel(s*(length*.5+.014),level+1.174,0,depth*.76,1.79,s*Math.PI/2,ink,S.blinds,[0,0,1,16])
  for(let i=0;i<2;i++){
   const x=s*w*.297,z=(i-.5)*d*.386
   mid.box(x,level+.617,z,2.451,1.318,2.886,r.pick([0x9a9e99,0xafafa4,0xafac96]),S.enamel)
   mid.cyl(x,level+1.297,z,.977,.159,ink,S.grate,9)
   mid.cyl(x,level+1.416,z,.18,.135,silver,0,8)
  }
 }
 if(f.kind==='tower'||f.kind==='quay'||f.kind==='hotel'&&f.h>65){
  const h=f.kind==='tower'?23.74:10.85
  base.cyl(0,level+h*.5,0,.407,h,silver,0,6,.093)
  base.cyl(0,level+h+.401,0,.19,.832,0xff3829,S.red,6)
  for(const s of [-1,1])style.beam([0,level+h*.648,0],[s*length*.49,level+2.884,depth*.386],.074,0x555e60)
 }
}
function flat(t:Works,a:Estate,r:RNG){
 const {base,mid,style,near}=t,{w,d,h,id,slot,storeys}=a
 const [cream,teal,ochre,milk,lip]=themes[slot]
 const u=plinth(a.kind),g=storey(a.kind),level=(h+u)/2
 shell(base,0,u,0,w,d,h,storeys,cream,S.hdb)
 base.box(0,2.238,0,10.7,4.482,7.25,teal,S.wall)
 for(const p of supports(a)){
  style.box(p.x,2.38,p.z,.779,4.558,.779,snow,S.wall)
  near.box(p.x,.621,p.z,.814,.947,.816,teal,S.stucco)
  mid.box(p.x,4.028,p.z,1.145,.983,1.11,cream,S.wall)
 }
 for(const s of [-1,1]){
  mid.panel(1.349*s,1.365,s*3.631,1.657,2.48,s<0?0:Math.PI,silver,S.railSteel)
  mid.panel(1.349*s,1.365,s*3.643,.058,2.48,s<0?0:Math.PI,ink,S.matte)
  mid.panel(-1.67*s,2.165,s*3.643,.768,.716,s<0?0:Math.PI,0x620000,S.streetSign,addressUV(id%64+1))
  near.box(-1.68*s,1.315,s*3.661,.177,.31,.066,0x273334)
  const end=s*(w*.5+.126),wing=s*(w*.5-2.315)
  base.box(end,level,0,1.003,h-u,d*.86,teal,S.wall)
  base.box(end+s*.547,level,1.257,.123,h-u,d*.436,milk,S.stucco)
  base.box(end+s*.605,level,-d*.295,.222,h-u,1.89,ochre,S.wall)
  style.panel(end+s*.678,h-4.373,1.292,4.336,4.01,s*Math.PI*.5,0x480000,S.streetSign,addressUV(id%64+1))
  base.box(wing,h+1.377,0,5.174,3.512,d*.681,milk,S.wall)
  base.box(wing,h+3.239,0,5.371,.401,d*.732,lip)
  for(const sign of [-1,1]){
   const x=sign*w*.239,z=s*(d*.5+.609)
   base.box(x,level,z,5.7,h-u,1.495,teal,S.wall)
   base.box(x,h+.315,z,6.068,.81,1.924,teal)
   style.panel(x,level,z+s*.753,3.997,h-u,s>0?Math.PI:0,0xbccebb,S.condo,[0,0,3.9,storeys*3.36])
   for(const j of [-1,1])style.box(x+j*2.479,level,z+s*.864,.268,h-u,.36,ochre)
  }
  for(const x of [-.44*w,-.13*w,0,.13*w,.44*w])style.box(x,level,s*d*.5,.446,h-u,.914,milk,S.wall)
  for(let k=0;k<storeys;k++){
   const y=u+k*g
   if(k%4===0)base.box(0,y+.13,s*(d*.5+.063),w+1.161,.652,1.287,k===0||k%8===0?teal:milk,S.stucco)
   else style.box(0,y+.139,s*(d*.5+.23),w,.338,.881,cream,S.wall)
   if(s===1){
    style.box(0,y+.203,d*.5+.83,w,.21,1.861,milk,S.stucco)
    mid.box(0,y+.683,d*.5+1.679,w,.844,.169,k%4?cream:lip,S.stucco)
    mid.box(0,y+1.138,d*.5+1.642,w,.066,.24,teal)
    if(k%5===1)mid.box(0,y+2.887,d*.5+1.305,w-.958,.046,.128,0xffcb85,S.lamp)
   }else for(let j=0;j<4;j++){
    const x=w*[-.398,-.091,.056,.349][j],z=-d*.5
    if((k+j+id)%3===0)continue
    near.box(x,y+.997,z-.279,1.334,.597,.579,0xc7c9be,S.stucco)
    near.panel(x,y+1.029,z-.577,.931,.405,0,0x575951,S.grate,[0,0,1,2.994])
    if(k>10||r.chance(.457))continue
    for(const f of [-1,1]){
     const pos=x+f*.516
     near.beam([pos,y+1.91,z],[pos,y+2.31,z-2.113],.043,0x958265)
     const col=r.pick([0xe49872,0xcce6da,0xf1e4dc,0x4d9291,0xffb226,0xef5e57])
     near.panel(pos,y+1.681,z-1.455,1.216,.973,Math.PI*.5,col,S.flag)
    }
   }
  }
 }
 base.box(0,h+.071,0,w+1.912,.647,d+1.75,lip)
 for(const p of [-1,1])base.box(p*w*.22,h+1.936,0,w*.158,3.158,d*.396,teal,S.wall)
 rooftop(t,a,h+.246,cream,r)
}
function planter(t:Works,x:number,y:number,z:number,w:number,angle:number,r:RNG){
 const k=Math.floor(w/2.561)
 const {style,leaf}=t
 style.box(x,y,z,w,.737,1.569,0x9fae96,S.wall,angle)
 style.box(x,y+.391,z,w+.095,.078,1.618,0xe4e1c9,0,angle)
 for(let j=0;j<k;j++){
  const v=(j+.5-k*.5)*w/k,h=r.range(1.694,4.59)
  plant(leaf,x+cos(angle)*v,y+.228,z+sin(angle)*v,h*1.468,h,angle+r.range(-.233,.246),r.int(4),.22,0xdce8b0)
 }
}
function tower(t:Works,f:Estate,r:RNG){
 const {base,style,mid,near}=t,{w,d,h,id,kind,slot,storeys}=f
 const [stone,marble,ochre,blue,rim]=themes[slot]
 const hotel=kind==='hotel',office=kind==='tower',shop=kind==='quay'
 const tint=office?[0x387487,0x417993,0x406484][id%3]:shop?0x276474:hotel?0xc2d1c8:kind==='atelier'?0x92a5ab:0xb4cfda
 const lobby=plinth(kind),step=storey(kind)
 const floors=shop?S.office:office?S.glass:hotel?S.condo:S.office
 const light=office?0x96f7ff:hotel?0xffcf7a:shop?0x98ffbe:0xffeece
 shell(base,0,.04,0,w,d,lobby,1,ink,S.glass)
 base.box(0,lobby-.059,0,w+.913,.832,d+.913,marble,S.wall)
 shell(base,0,lobby,0,w,d,h,storeys,tint,floors)
 const line=(k:number)=>{
  const u=k*1.57079633,length=k%2?d:w,depth=(k%2?w:d)/2
  paint(t,sin(u)*depth,-cos(u)*depth,u,()=>{
   for(const s of [-1,1]){
    const x=s*(length/2-.42)
    base.box(x,(lobby+h)/2,-.104,1.184,h-lobby,.874,office?0x57737e:stone,S.stucco)
    mid.box(x,lobby/2,-.085,1.176,lobby,.977,marble,S.onyx)
   }
   const count=Math.max(2,Math.floor(length/7.86))
   for(let j=1;j<count;j++){
    const x=length*(j/count-.5)
    mid.box(x,lobby*.5,-.251,.786,lobby,.766,blue,S.stucco)
    mid.box(x,lobby-.602,-.346,.326,.746,.784,light,S.lamp)
    if(office||hotel||f.kind==='condo')style.box(x,(lobby+h)*.5,-.268,office?.224:.426,h-lobby,office?1.541:.915,(j+slot)%4===0?rim:office?0x9bbcc1:stone,S.stucco)
   }
   const shops=Math.max(2,Math.floor((length-1.5)/6.49)),width=(length-1.5)/shops
   if(k%2===0||shop)for(let j=0;j<shops;j++){
    const x=(j+.5-shops/2)*width
    const store=(id+j*3+k*5)%24
    mid.panel(x,lobby*.372+.139,-.034,width-.095,lobby*.695,0,(store%8)<<16,S.parlour)
    if(shop||hotel&&j!==Math.floor(shops/2)){
     mid.panel(x,lobby*.798,-.113,width-.267,lobby*.225,0,0xac0000,S.streetSign,labelUV(store))
    }
    for(const s of [-1,1]){
     near.box(x+s*width*.219,lobby*.391,-.094,.074,lobby*.718,.138,silver)
     near.box(x+s*.166,1.456,-.207,.063,1.078,.071,0xdaa967,S.gilt)
    }
   }
   style.box(0,lobby-.157,-.863,length-.063,.277,2.974,ink)
   style.box(0,lobby-.219,-2.361,length-.147,.076,.064,light,S.strip)
   if(shop){
    // The galleries alternate fan-shaped sun fins and deep poster recesses.
    const span=length/11
    for(let j=0;j<11;j++){
     const x=(j-5)*span
     if(j%4===1){
      style.box(x,(lobby+h)*.5,-.372,span+.184,h-lobby-.015,.591,marble)
      style.poster(x,(lobby+h)*.5,-.69,span-.529,Math.min(span*1.526,h-lobby-1.379),0,(j+id)%6)
     }else for(let u=-1;u<=1;u++){
      mid.box(x+u*span*.304,(lobby+h)*.5,-.751,.643,h-lobby,2.163,u?stone:ochre,S.wall,.782*sin(j*.785+u))
     }
    }
   }else if(office){
    const slices=4
    for(let g=0;g<slices;g++){
     const span=length/slices
     const x0=g*span-length*.5,x1=x0+span
     const low=lobby+step*(3+g*3),height=h*.29
     const twist=k%2?1:-1
     for(const y of [low,low+height]){
      base.beam([x0,y,-.92],[x1,y+twist*step*2.92,-.92],.691,stone,S.stucco,.952)
      style.beam([x0,y-.326,-1.314],[x1,y-.326+twist*step*2.92,-1.314],.096,light,S.strip)
     }
    }
    for(let j=0;j<3;j++){
     const y=lobby+Math.floor(storeys*(.18+.282*j))*step
     base.box(0,y,-.516,length+2.539,1.272,1.981,ink)
     planter(t,0,y+.557,-1.179,length*.947,0,r)
    }
   }else{
    for(let j=1;j<storeys;j++){
     const balcony=k%2===0&&kind==='condo',groove=j%3===0
     const width=length+(balcony?1.421:.574)
     if(balcony||groove||hotel&&j%2===1)style.box(0,lobby+j*step,-.293,width,.468,balcony?2.284:1.147,groove&&hotel?marble:stone,S.stucco)
     if(balcony){
      mid.box(0,lobby+j*step+.778,-1.336,width-.476,.791,.099,0x598491,S.window)
      mid.box(0,lobby+j*step+1.206,-1.342,width-.483,.048,.123,0x263640)
     }
     if((j+slot)%6===2&&k%2===0)planter(t,0,lobby+j*step+.163,-1.018,length*.809,0,r)
    }
   }
  })
 }
 for(let k=0;k<4;k++)line(k)
 base.box(0,h,0,w+1.866,1.292,d+1.866,office?0x4b6b7d:rim,S.wall)
 style.box(0,h-.368,0,w+1.931,.272,d+1.931,light,S.strip)
 if(office){
  base.box(0,h+3.45,0,w*.784,5.63,d*.839,ink,S.glass)
  base.box(0,h+6.439,0,w*.81,.879,d*.866,light,S.strip)
 }
 rooftop(t,f,h+(office?6.428:.568),stone,r)
}
function villa(t:Works,f:Estate,r:RNG){
 const {base,mid,style,near}=t,{w,d,h,slot,storeys}=f
 const [col,wall,,trim,roof]=themes[slot]
 shell(base,0,.179,0,w,d,h,storeys,trim,S.condo)
 for(let i=0;i<2;i++){
  const a=i*Math.PI
  paint(t,0,0,a,()=>{
   base.box(0,h-.067,-d*.5,w+1.22,.236,1.252,col,S.stucco)
   base.quad([-w*.5-.63,h,-d*.5-.624],[w*.5+.63,h,-d*.5-.624],[w*.5-.641,h+3.331,0],[-w*.5+.641,h+3.331,0],tone(roof,.788),S.tileRoof,[0,0,w,d*.5])
   base.tri([w*.5+.626,h,-d*.5-.65],[w*.5+.626,h,d*.5+.65],[w*.5-.632,h+3.331,0],tone(roof,.711),S.wall)
   for(let k=1;k<storeys;k++){
    const x=i?1.641:-1.641,y=k*storey(f.kind)+.344
    base.box(x,y,-d*.5-.84,w*.741,.376,2.449,col,S.stucco)
    mid.panel(x,y+.693,-d*.5-1.966,w*.72,.923,0,ink,S.grille,[0,0,28,2])
    mid.box(x,y+1.152,-d*.5-1.966,w*.733,.061,.133,col)
   }
   for(const s of [-1,1])base.box(w*.469*s,h*.5,-d*.5,.937,h,1.271,wall,S.wall)
   style.box(0,1.734,-d*.5-.111,3.13,3.371,.237,0x524734,S.blinds)
   near.box(.23,1.549,-d*.5-.282,.091,.72,.125,0xcaac5d,S.gilt)
   shrub(t.beds,-4.829,-d*.5-2.329,r,4,1.472)
   shrub(t.beds,4.829,-d*.5-2.349,r,7,1.134)
  })
 }
}
function shed(t:Works,f:Estate,r:RNG){
 const {base,mid,style,near}=t,{w,d,h,slot,storeys}=f
 const [,green,rim]=themes[slot]
 base.box(0,h*.5,0,w,h,d,0x929c93,S.wall)
 for(const s of [-1,1]){
  const angle=s<0?0:Math.PI
  base.quad([-w*.51,h,s*d*.543],[w*.51,h,s*d*.543],[w*.51,h+1.861,0],[-w*.51,h+1.861,0],green,S.tileRoof,[0,0,w,d*.5])
  base.tri([s*w*.5,h,d*.543],[s*w*.5,h,-d*.543],[s*w*.5,h+1.868,0],silver)
  const n=Math.floor(w/9)
  for(let j=0;j<n;j++){
   const x=(j+.5-n*.5)*w/n
   base.box(x,2.115,s*(d*.5+.056),w/n-.671,4.243,.167,ink,S.wall)
   mid.panel(x,2.145,s*(d*.5+.151),w/n-1.086,3.862,angle,j%2?green:0x81898a,S.blinds,[0,0,1,36])
   mid.box(x,3.984,s*(d*.5+.313),w/n-.663,.284,.627,ink)
   mid.box(x,3.938,s*(d*.5+.639),2.828,.093,.174,0xffe197,S.lamp)
   for(const k of [-1,1])near.cyl(x+k*(w/n*.5-.76),.751,s*(d*.5+1.34),.162,1.272,0xfbb611,S.enamel,6)
  }
  style.box(0,4.377,s*(d*.5+.561),w+1.77,.46,2.335,rim,S.wall)
  for(let i=1;i<storeys;i++)style.panel(0,4.85*(i+.5),s*(d*.5+.01),w-.484,2.684,angle,0xaeb7a7,S.office,[0,0,w,3.69])
 }
 for(const x of [-1,1])for(let j=0;j<4;j++){
  style.box(x*(w/2+.067),h/2,(j-1.5)*d*.252,.634,h+.32,1.126,0x575859)
 }
}
export function cityEstate(plan:LanePlan,sc:StreetBuilder,t:Works){
 const {flats}=plan
 for(const f of flats){
  const r=new RNG(f.id*941+81542)
  placeWork(t,f,()=>{
   if(f.kind==='slab')flat(t,f,r)
   else if(f.kind==='villa')villa(t,f,r)
   else if(f.kind==='workshop')shed(t,f,r)
   else tower(t,f,r)
  })
  const {x,z,w,d}=extent(f)
  sc.shade(f,w+12,d+12,.594)
  if(f.kind!=='workshop')for(let j=0;j<4;j++){
   const offset=(j%2?w:d)*.5+2,angle=Math.PI*.5*j
   sc.glow({x:x+offset*sin(angle),z:z+offset*cos(angle)},12.82,j%2?0xffcb89:0x91cfef,.469)
  }
 }
}
