import {Batch,S,V,add} from './geometry'
import {cos,sin,TAU} from './math'
import {bintangModel} from './vehicles'
import {wheelSpecs} from './models'
import {black,shale,coal,grid,sample,sides} from './steel'
const nickel=0xb8c4cd,graphite=0x464f5b,bronze=0xcc924b
export function roadWheel(model:number,s:number,rim:number){
 const b=new Batch(),{r}=wheelSpecs(model)
 const tall=model===1||model===7,classic=model===4||model===bintangModel
 const rm=r*(tall?.669:classic?.666:model===3?.8:.757)
 const point=(x:number,u:number,a:number):V=>[s*x,u*cos(a),u*sin(a)]
 const rimStrip=(profile:number[][],ink:number,material:number,n=36)=>{
  grid(b,profile.map(([t,u])=>sample(n,f=>point(t,u,TAU*f))),ink,material)
 }
 const w=tall?.147:.153
 // Rounded shoulder and a recessed bead on both sidewalls.
 rimStrip([[-w*.96,rm*.63],[-w,rm*1.02],[-w,r*.882],[-w*.94,r*.954],[-w*.82,r*.993],[-w*.73,r],
  [w*.73,r],[w*.82,r*.993],[w*.94,r*.964],[w,r*.908],[w+.001,rm*1.04],[w-.006,rm*.98]],0x29292e,S.tread)
 rimStrip([[w+.001,r*.894],[w+.005,r*.892],[w+.004,r*.883],[w,r*.881]],0x464346,S.rubber)
 rimStrip([[w-.015,rm],[w+.005,rm*1.037],[w+.009,rm*1.011],[w+.003,rm*.981],[w-.025,rm*.942]],rim===1?bronze:rim===2?0xd6dadd:nickel,S.machined)
 rimStrip([[w-.025,rm*.942],[-w*.81,rm*.934]],0x202328,S.rubber)
 const cylinder=(x:number,to:number,rad:number,ink:number,surface:number,n=20)=>{
  b.tube([s*x,0,0],[s*to,0,0],rad,ink,surface,n)
 }
 cylinder(-w*.88,-w*.807,rm*.945,black,S.rubber,26)
 cylinder(.041,.061,rm*.837,0x646774,S.machined,36)
 cylinder(.06,.069,rm*.395,graphite,S.chrome)
 for(let i=0;i<21;i++){
  const a=TAU*i/21
  const center=point(.062,rm*.73,a)
  b.tri(add(center,[.001*s,.014,0]),add(center,[.001*s,-.009,.012]),add(center,[.001*s,-.01,-.009]),black,S.rubber)
 }
 const spoke=(a:number,bend:number,inner:number,outer:number,thick:number,col:number)=>{
  const tube=sample(4,f=>{
   const q=a+bend*f,rad=rm*(inner+(outer-inner)*f),x=.113+.064*Math.sin(f*2.29),k=thick*(1-f*.41)/rad
   return [point(x-.05,rad,q-k*1.09),point(x-.005,rad,q-k),point(x,rad,q-k*.68),
    point(x,rad,q+k*.68),point(x-.005,rad,q+k),point(x-.047,rad,q+k*1.013)]
  })
  grid(b,tube,col,S.machined)
 }
 if(model===bintangModel){
  rimStrip([[w+.002,r*.83],[w+.006,r*.817],[w+.006,r*.725],[w+.002,r*.711]],0xf6e8ca,S.matte)
  for(let j=0;j<26;j++)for(const k of sides){
   const a=j*TAU/26
   b.tube(point(.142+k*.011,rm*.245,a),point(.138,rm*.96,a+k*.314),.0037,nickel,S.chrome,5,.0029,false)
  }
  cylinder(.12,.184,rm*.315,nickel,S.chrome,21)
  cylinder(.184,.191,rm*.217,coal,S.rubber)
  for(const i of sides)b.beam(point(.196,.011,0),point(.188,.109,i*1.571),.023,bronze,S.chrome)
 }else if(rim===0){
  for(let j=0;j<7;j++){
   const a=TAU*j/7
   spoke(a,.294*s,.16,.963,.028,graphite)
   spoke(a-.086*s,.109*s,.299,.968,.012,nickel)
  }
 }else if(rim===1){
  for(let j=0;j<9;j++){
   const a=TAU*j/9
   for(const r of sides)spoke(a,r*.299,.189,.975,.017,bronze)
  }
 }else if(rim===2){
  cylinder(.088,.112,rm*.873,0xcbcdd1,S.machined,32)
  for(let i=0;i<10;i++){
   const a=TAU*i/10
   const start=point(.114,rm*.643,a),end=point(.117,rm*.643,a)
   b.tube(start,end,rm*.134,coal,S.rubber,9)
   spoke(a+.313,.026,.227,.966,.028,nickel)
  }
 }else{
  for(let i=0;i<5;i++){
   const a=TAU*i/5
   for(const r of sides)spoke(a+r*.096,r*.075,.096,.953,.023,nickel)
  }
 }
 cylinder(.069,.157,rm*.32,rim===1?bronze:graphite,S.machined,17)
 cylinder(.159,.164,rm*.183,black,S.rubber,17)
 for(let k=0;k<5;k++){
  const a=k*TAU/5
  b.tube(point(.158,rm*.249,a),point(.169,rm*.249,a),.012,nickel,S.chrome,6)
 }
 for(const j of sides)b.beam([s*.168,-.024,0],[s*.168,.011,j*.025],.008,nickel,S.machined)
 return b
}
export function calliper(model:number,s:number,front:boolean){
 const b=new Batch(),{r}=wheelSpecs(model),q=front?1:-1
 const ink=model===4?0xb68846:model===3?0xeab729:0xe44421
 b.box(.087*s,.01,.477*r*q,.055,r*.481,r*.189,ink,S.machined)
 b.box(.117*s,.016,.476*r*q,.008,r*.239,.013,0xe3e0d6,S.chrome)
 return b
}
