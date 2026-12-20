import {Batch,S,tone} from './geometry'
import {RNG} from './math'
import {Terrace,threshold} from './eastLots'
import {labelUV,merchants} from './eastIndex'
import {floral,floorMosaic,flowerPot,hangingLamp} from './porcelainRow'

const wood=0x74432d,lacquer=0x492b27,rattan=0xd39d5a,milk=0xf5e6c1,jade=0x1a6a66
const colours=[0xd94537,0x64b096,0xffb031,0x88549e,0x5177a5,0xf6cc99,0x147071,0xb04a35,0xd99497]
const kueh=[0xffdb61,0x85c65c,0xf5606e,0x81ccb5,0xf0dbc7]
function counter(b:Batch,x:number,z:number,w:number,d:number,c:number,index:number){
 b.box(x,1.065,z,w,.978,d,c,S.stucco)
 b.box(x,1.578,z,w+.128,.11,d+.1,lacquer)
 b.tile(x,1.636,z,w+.078,d+.056,rattan,S.teak)
 b.box(x,.679,z,w+.047,.17,d+.032,wood)
 b.box(x,1.422,z,w+.034,.081,d+.021,rattan)
 floral(b,x,1.101,z-d*.5-.012,w-.233,.508,index+2,Math.round(w/.266),2)
}
function jar(b:Batch,x:number,y:number,z:number,s:number,c:number){
 b.cyl(x,y+.119*s,z,.093*s,.236*s,c,S.enamel,8,.165*s)
 b.cyl(x,y+.284*s,z,.166*s,.102*s,c,S.enamel,8,.07*s)
 b.cyl(x,y+.374*s,z,.061*s,.103*s,c,S.enamel,8,.098*s)
 b.cyl(x,y+.41*s,z,.095*s,.025*s,rattan,S.gilt,8)
 b.cyl(x,y+.19*s,z,.151*s,.027*s,rattan,S.gilt,8)
}
function onSale(b:Batch,x:number,y:number,z:number,s:number,i:number,type:number,r:RNG){
 const c=colours[(i+type)%colours.length]
 if(type===0){
  b.cyl(x,y+.023,z,.226*s,.041,jade,S.enamel,9,.277*s)
  for(let j=-1;j<=1;j++)for(let k=0;k<4;k++){
   b.box(x,y+.061+k*.053,z+j*.143*s,.299*s,.053,.131*s,kueh[(i*7+k)%5],S.stucco)
  }
 }else if(type===3||type===1){
  jar(b,x,y,z,s*(type===1?.84:1.123),c)
 }else if(type===6){
  const k=i%2?.06:0
  for(let j=0;j<5;j++)b.box(x,y+.192,z+j*.052,.422,.374,.047,r.pick(colours),S.stucco)
  b.tube([x,y+.207,z-.035],[x,y+.207,z-.059],.16,0x201b24,S.onyx,14)
  b.tube([x,y+.207,z-.061],[x,y+.207,z-.065],.061,c,S.stucco,9)
  b.panel(x+.16-k,y+.04,z-.026,.06,.012,0,milk,S.stucco)
 }else if(type===7){
  for(const j of [-1,0,1]){
   const h=.312*r.range(.77,1.24)
   b.cyl(x+.13*j,y+h*.5,z,.064,h,r.pick(colours),S.silk,6)
   b.cyl(x+.13*j,y+h,z,.075,.024,rattan,0,6)
  }
 }else{
  b.cyl(x,y+.022,z,.142,.043,milk,S.enamel,9)
  b.cyl(x,y+.124,z,.073,.164,milk,S.enamel,9,.104)
  b.cyl(x,y+.209,z,.099,.014,0x5d2814,0,9)
  b.cyl(x+.253,y+.197,z+.055,.081,.341,c,S.enamel,8,.06)
 }
}
export function insideTerrace(b:Batch,a:Terrace,type:number){
 const r=new RNG(6441*a.n+33),w=a.w,t=threshold
 const colour=parseInt(merchants[type][3],16),bg=type===6?0x305e64:type===1?0xa43f2a:0xffdeb8
 floorMosaic(b,0,t+.011,3.817,w-.288,7.666,type+5,.394)
 b.box(0,3.849,3.824,w-.343,.109,7.664,0x98613b)
 for(let k=0;k<7;k++)b.box(0,3.696,1.13*k+.5,w-.241,.195,.139,lacquer)
 b.box(0,2.02,7.644,w-.26,3.721,.142,bg,S.stucco)
 b.panel(0,2.523,7.562,4.683,2.316,0,(type<<16),S.parlour)
 b.box(0,3.318,7.212,2.437,.724,.076,lacquer)
 b.panel(0,3.319,7.153,2.338,.641,0,0xab0000,S.streetSign,labelUV(type))
 for(const s of [-1,1]){
  const x=s*(w*.5-.313)
  b.box(x,1.126,3.76,.171,1.137,7.527,colour,S.stucco)
  b.box(x,1.729,3.76,.209,.114,7.572,wood)
  b.box(x,2.61,4.32,.148,1.652,5.01,bg,S.stucco)
  b.place(s*2.773,0,2.225,-s*Math.PI*.5,()=>{
   counter(b,0,0,3.216,1.16,colour,type)
   b.box(0,2.399,.491,3.201,1.613,.108,lacquer)
   for(const dx of [-1.57,0,1.57])b.box(dx,2.386,.248,.072,1.735,.51,wood)
   for(let k=0;k<3;k++){
    const y=1.647+.534*k
    b.box(0,y,.224,3.21,.044,.562,wood)
    for(let j=0;j<5;j++)onSale(b,(j-2)*.612,y+.036,.099,r.range(.731,.89),j+5*k,type,r)
   }
   b.box(0,3.227,.245,3.236,.093,.512,rattan)
   b.box(0,3.114,.02,2.917,.032,.067,0xffcd86,S.lamp)
  })
  b.box(2.934*s,1.913,7.348,.554,2.901,.489,wood)
  floral(b,2.933*s,1.893,7.091,.419,2.598,type,2,11)
  hangingLamp(b,s*1.751,3.031,5.45,.274,type===3?0x8decd2:0xff9a50)
  hangingLamp(b,s*1.409,3.125,1.475,.226,0xffc977)
  flowerPot(b,s*2.572,t+.014,5.944,1.559,r,a.n%2?0xf1c628:0xfc4c81)
 }
 counter(b,0,6.034,3.262,1.044,colour,type)
 for(let i=0;i<3;i++)onSale(b,(i-1)*.731,1.648,5.804,1.34,i+type,type,r)
 b.box(1.282,1.784,5.766,.254,.251,.189,0x42423b)
 b.box(1.283,1.87,5.661,.227,.069,.04,0x59c8ac,S.lamp)
}
