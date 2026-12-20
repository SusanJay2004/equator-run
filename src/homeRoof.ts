import {Batch,tone,V} from './geometry'
import {A,artUV} from './homeMaterial'
import {fixtures,liftX} from './apartment'
import {paws} from './kitten'
import {RNG,TAU,cos,sin} from './math'
import {plantings} from './address'
import {plant,pot,mug,vase,frame,cushion,legs,stem,half,ink,ivory,cream,umber,teal,red,gold,green,brass,peach,sides} from './homePieces'

const wood=0x915437,mint=0x67b99c,soil=0x64402e,night=0x134753,wire=0x242433
function skyline(b:Batch){
 b.box(0,-.097,0,58.127,.191,23.998,0xc4beb5,A.roof)
 b.tile(-2.228,.006,10.681,20.824,2.618,0xa9714c,A.teak)
 b.tile(-18.836,.004,-1.838,18.994,18.943,0xaca58d,A.roof)
 b.tile(18.647,.007,6.727,18.625,10.27,0xbb936d,A.teak)
 for(const s of sides){
  for(const turn of [false,true]){
   b.place(turn?28.906*s:0,0,turn?0:11.945*s,turn?half:0,()=>{
    const w=turn?23.946:58.024,n=turn?10:24
    b.box(0,.121,0,w,.246,.159,ivory,A.base)
    for(const y of [.368,.606,.846,1.077])b.box(0,y,0,w,y===1.077?.085:.034,y===1.077?.089:.034,y===1.077?teal:ink,A.metal)
    for(let i=0;i<=n;i++){
     b.box((i/n-.5)*w,.66,0,.074,.919,.073,ink,A.metal)
     if(i%4===0){
      b.box((i/n-.5)*w,.713,0,.133,.527,.137,teal,A.base)
      b.box((i/n-.5)*w,.877,0,.14,.095,.146,0xffc67b,A.light)
     }
    }
   })
  }
 }
 b.place(liftX,0,4.09,Math.PI,()=>{
  b.box(0,1.308,.048,7.808,2.631,.15,night,A.tile)
  b.box(0,1.203,-.084,2.608,2.409,.109,umber,A.teak)
  for(const s of sides){
   b.box(.517*s,1.047,-.135,1.016,2.098,.104,0xa6b8b1,A.metal)
   b.box(.281*s,1.278,-.195,.174,.377,.016,0x33423f,A.glass)
  }
  b.box(0,2.247,-.141,.821,.205,.039,ink)
  b.box(.03,2.239,-.184,.13,.049,.022,peach,A.light)
  b.box(1.402,1.227,-.131,.179,.431,.095,ink)
  for(const i of [0,1])b.box(1.401,1.172+i*.144,-.191,.078,.075,.031,i?ivory:red,A.light)
  frame(b,-2.521,1.609,-.126,1.801,.899,0,3,true,brass)
  frame(b,2.716,1.607,-.126,1.503,.755,0,2,false,brass)
  b.box(0,2.43,-.342,3.893,.128,.922,wood,A.teak)
  b.box(0,2.356,-.224,3.332,.071,.21,ivory,A.light)
 })
 b.place(5.838,0,1.667,half,()=>{
  b.box(0,.545,0,2.357,.995,.604,teal,A.teak)
  for(let k=-1;k<=1;k++){
   b.box(.766*k,.546,-.301,.721,.878,.038,wood,A.teak)
   for(let j=-4;j<=4;j++)b.box(.766*k,.546+j*.081,-.346,.651,.047,.059,0xac7752,A.teak)
  }
  b.box(0,1.077,0,2.394,.079,.677,wood,A.teak)
  plant(b,.856,1.12,0,.902,2,cream)
  plant(b,.197,1.12,0,.559,1,peach)
 })
 b.tile(6.33,.014,4.361,1.669,2.096,ivory,A.rug,half,artUV(15))
 for(const s of sides)b.place(5.391,0,4.341+1.385*s,half,()=>{
  b.box(0,2.457,-.056,.257,.282,.219,brass,A.base)
  b.oval(0,2.359,-.16,.147,.212,.137,0xffbe73,A.light,10,6)
 })
}

const cord=(b:Batch,a:V,e:V,n:number,tall=.42)=>{
 let old=a
 for(let i=1;i<=n;i++){
  const t=i/n,y=a[1]*(1-t)+e[1]*t-tall*sin(t*Math.PI)
  const x=a[0]*(1-t)+e[0]*t,z=a[2]*(1-t)+e[2]*t
  b.beam(old,[x,y,z],.016,wire,A.base)
  b.cyl(x,y-.057,z,.044,.109,ink,A.base,6)
  b.oval(x,y-.147,z,.074,.104,.072,i%4?0xffc275:0xff9963,A.light,8,4)
  old=[x,y,z]
 }
}
export const beds=[-15.439,-19.772,-24.013]
function garden(b:Batch,r:RNG){
 for(const [j,x]of beds.entries())b.place(x,0,3.751,0,()=>{
  b.box(0,.389,0,1.976,.714,6.799,wood,A.teak)
  b.tile(0,.751,0,1.904,6.624,soil,A.soil)
  for(const s of sides){
   b.box(.987*s,.751,0,.099,.161,6.878,umber,A.teak)
   b.box(.004,.76,3.373*s,1.989,.142,.128,umber,A.teak)
   b.box(1.006*s,.117,0,.09,.107,6.867,0xbf8451,A.teak)
   for(let i=-2;i<=2;i++)b.box(1.005*s,.367,1.624*i,.094,.694,.123,umber,A.teak)
   b.box(.741*s,.774,0,.055,.043,6.419,ink,A.base)
  }
  frame(b,.072,.447,-3.411,1.012,.469,0,4+j,false,brass)
  frame(b,.072,.447,3.411,1.012,.469,Math.PI,4+j,false,brass)
  for(let i=0;i<73;i++)b.oval(r.range(-.908,.908),.751,r.range(-3.23,3.23),.045,.031,.067,r.pick([0x422c1a,0x785238,0x321609]),A.soil,5,3)
  for(let i=0;i<5;i++)b.box(0,.776,(i-2)*1.299,1.805,.047,.051,umber,A.teak)
 })
 for(let i=0;i<2;i++){
  const z=-3.967+i*11.17,first:V=[-27.45,3.126,z]
  b.cyl(first[0],1.574,z,.042,3.141,ink,A.metal)
  cord(b,first,[-19.739,3.487,z],10)
  b.cyl(-19.739,1.736,z,.046,3.508,ink,A.metal)
  cord(b,[-19.739,3.487,z],[-10.718,3.17,z],12,.542)
 }
 b.place(-24.966,0,-7.655,Math.PI,()=>{
  b.box(0,1.324,0,5.454,2.657,5.54,0x548581,A.plaster)
  b.box(0,2.756,0,5.836,.194,5.854,night,A.roof)
  for(let i=-12;i<=12;i++)b.box(i*.232,2.866,0,.058,.051,5.857,teal)
  b.box(0,1.263,-2.78,2.523,2.523,.088,wood,A.teak)
  for(let k=-1;k<=1;k+=2){
   b.box(k*.583,1.216,-2.833,1.09,2.395,.053,0x598b76,A.cane)
   b.box(k*.121,1.147,-2.883,.045,.3,.064,brass,A.metal)
  }
  frame(b,1.932,1.673,-2.832,1.072,.566,0,6,false,wood)
 })
 b.place(-18.745,0,-4.61,Math.PI,()=>{
  legs(b,3.653,.476,.721)
  b.box(0,.426,0,3.721,.118,.928,wood,A.teak)
  for(const s of sides){
   cushion(b,.901*s,.568,-.055,1.777,.135,.831,mint,true)
   b.box(1.537*s,.683,.413,.083,.786,.11,ink)
  }
  for(const y of [.721,.956])b.box(0,y,.421,3.718,.172,.078,wood,A.teak)
 })
 b.place(-13.13,0,-6.04,0,()=>{
  b.cyl(0,.576,0,.274,1.157,teal,A.base,14,.181)
  b.cyl(0,1.27,0,.21,.268,ivory,A.metal,18,.602)
  b.cyl(0,1.407,0,.557,.017,0x56b4c1,A.glass,18)
 })
 b.tile(paws.x,.015,paws.z,paws.w+.581,paws.d+.269,0x559680,A.carpet)
 for(const s of sides)b.box(paws.x,.033,paws.z+s*1.816,paws.w+.471,.027,.049,ivory)
}

export function grow(b:Batch,i:number,g:number){
 if(!g)return
 const r=new RNG(i+12938),c=plantings[i].green,x=beds[i]
 const ripe=g>=.999
 for(let j=0;j<4;j++)for(const s of sides){
  const a=x+s*.425+r.range(-.06,.06),z=3.751+(j-1.5)*1.297+r.range(-.096,.096)
  const h=(.23+g*.978)*r.range(.871,1.072)
  if(i===0){
   for(let k=0;k<17;k++){
    const u=k/16
    stem(b,a,.769,z,k*2.398,.421*(1-u*.769)*h,h*(.391+.622*u),.098*h,tone(c,r.range(.81,1.34)))
   }
  }else{
   b.tube([a,.777,z],[a,.774+h,z],.023,wood,A.teak,6,.012)
   for(let k=0;k<17;k++){
    const angle=k*2.39,l=h*r.range(.263,.412),y=.768+h*(.263+.704*k/16)
    const u=a+sin(angle)*l,v=z-cos(angle)*l
    b.tube([a,y,z],[u,y+.119*h,v],.011,green,A.leaf,4,.004)
    stem(b,a,y,z,angle,l*1.223,.145*h,.15*h,tone(c,r.range(.77,1.429)))
    if(k%2&&g>.42){
     if(i===2){
      const size=.092*g
      b.oval(u,y+.015*h,v,size,size*1.051,size,ripe?0xffbc39:g>.72?0x9cb73a:green,A.leaf,8,4)
     }else{
      b.tube([u,y+.121*h,v],[u,y-.041*h,v],.042*h,ripe?0xff3323:g>.76?peach:green,A.base,7,.031*h)
      b.tube([u,y-.041*h,v],[u-.063*h,y-.119*h,v],.031*h,ripe?red:green,A.base,6,.004)
     }
    }
   }
  }
 }
}
function east(b:Batch,r:RNG){
 for(const q of fixtures){
  const {x,z}=q
  if(q.tag==='pot'&&z>9)plant(b,x,0,z,1.67,1,q.x<0?teal:ivory)
  if(q.tag==='tree'){
   pot(b,x,0,z,1.116,.832,0xaa5d3e)
   for(let k=-1;k<=1;k++){
    const a=2.39*k,h=r.range(2.11,2.954)
    const u=x+.438*sin(a),v=z+.339*cos(a)
    b.tube([x,.824,z],[u,h,v],.077,wood,A.teak,8,.046)
    for(let i=0;i<14;i++){
     const t=i/13
     stem(b,u,h-.242+t*.296,v,a+i*2.39,1.273-.716*t,-.532+1.568*t,.253,tone(green,r.range(.58,1.24)),.49)
    }
   }
  }
  if(q.tag==='pergola'){
   b.box(x,1.676,z,.166,3.384,.174,wood,A.teak)
   b.box(x,.192,z,.244,.384,.25,night,A.metal)
   b.box(x,2.395,z,.193,.611,.202,gold,A.cane)
   b.box(x,2.366,z,.201,.237,.21,0xffcd84,A.light)
  }
  if(q.tag==='box')b.place(x,0,z,q.w<1?half:0,()=>{
   b.box(0,.329,0,4.378,.631,.728,teal,A.teak)
   b.box(0,.639,0,4.463,.139,.799,mint,A.teak)
   b.tile(0,.713,0,4.286,.639,soil,A.soil)
   for(let i=-6;i<=6;i++){
    const u=i*.31
    for(let j=0;j<7;j++)stem(b,u,.721,0,j*2.39,r.range(.129,.409),r.range(.063,.616),.144,r.pick([0x33985c,0x71994c,0x247342,0x589a41]))
    for(let k=0;k<3;k++)b.oval(u+.073*sin(k*2.3),r.range(.986,1.21),.074*cos(k*2.3),.066,.076,.07,r.pick([red,ivory,peach]),A.base,5,3)
   }
  })
  if(q.tag==='solar')b.place(x,0,z,0,()=>{
   const at=(a:number,e:number):V=>[a,.803-e*.268,e]
   for(const s of sides)for(const j of sides)b.beam([2.432*s,0,1.216*j],at(2.432*s,1.216*j),.081,ink,A.metal)
   b.quad(at(-2.89,1.63),at(2.89,1.63),at(2.89,-1.63),at(-2.89,-1.63),0x183255,A.glass)
   for(let i=-8;i<=8;i++)b.beam(at(.361*i,-1.64),at(.361*i,1.64),i%4===0?.047:.014,ivory,A.metal)
   for(let j=-4;j<=4;j++)b.beam(at(-2.89,j*.409),at(2.89,j*.409),j%2?.012:.041,ink,A.metal)
  })
 }

 for(const s of sides){
  const x=21.51+s*2.662,z=4.404+s*3.953
  b.box(x,3.357,4.41,.17,.233,8.461,wood,A.teak)
  cord(b,[x,3.124,.51],[x,3.124,8.361],11)
  cord(b,[18.848,3.129,z],[24.172,3.129,z],8)
 }
 for(let j=-8;j<=8;j++)b.box(21.51,3.511,4.401+j*.512,6.023,.166,.181,wood,A.teak)
 b.place(22.572,0,4.485,0,()=>{
  b.cyl(0,.376,0,.318,.753,ink,A.metal)
  b.cyl(0,.818,0,1.137,.132,wood,A.teak,28)
  b.tile(0,.893,0,1.551,1.551,ivory,A.rug,0,artUV(15))
  vase(b,0,.89,0,1.071)
  for(const s of sides)mug(b,.666*s,.893,0,.086,teal)
 })
 b.place(14,0,10.976,Math.PI,()=>{
  legs(b,4.697,.398,1.14,wood,.109)
  b.box(0,.373,0,4.735,.117,1.217,wood,A.teak)
  for(let k=-1;k<=1;k++)cushion(b,1.524*k,.513,0,1.509,.192,1.138,mint,true)
  for(const j of sides)cushion(b,2.209*j,.686,0,.344,.387,1.105,ivory,true)
 })
 b.place(20.42,0,-3.167,0,()=>{
  b.box(0,.554,0,1.172,1.101,3.186,teal,A.cane)
  b.box(0,1.121,0,1.233,.104,3.286,wood,A.teak)
  for(let j=-1;j<=1;j++)plant(b,0,1.18,j,.951,2,j?ivory:peach)
 })
 // A refracting telescope on a brass tripod.
 b.place(-7.823,0,11.197,Math.PI,()=>{
  for(let i=0;i<3;i++){
   const a=i*TAU/3
   b.beam([.344*sin(a),0,.349*cos(a)],[0,1.176,0],.057,brass,A.metal)
   b.cyl(.344*sin(a),.038,.349*cos(a),.067,.071,ink,A.base,7)
  }
  b.cyl(0,1.311,0,.083,.341,ink,A.metal)
  b.tube([0,1.657,.443],[0,1.429,-.642],.104,brass,A.metal,16,.147)
  b.tube([0,1.657,.443],[0,1.693,.614],.064,ink,A.base,12)
  b.tube([0,1.49,-.326],[0,1.407,-.742],.164,teal,A.base,16)
  b.tube([0,1.405,-.746],[0,1.392,-.792],.136,0x6892b6,A.glass,16)
 })
}
export function rooftop(b:Batch){
 const r=new RNG(9954)
 skyline(b);garden(b,r);east(b,r)
}
