import {writeProp} from './kitWriter'
import {Batch,S} from '../../src/geometry'
import {Burner} from '../../src/hawker'
import {murals} from '../../src/inlay'
const brass=0xb98249,teal=0x0e3e3a,paper=0xf8efdf,ink=0x122327
let bytes=0
function edge(b:Batch,x:number,z:number,w:number,h:number,thickness:number,height:number,tone:number,k:number){
 for(const s of [-1,1]){
  b.box(x,height,z+s*h*.5,w+thickness,.0084,thickness,tone,k)
  b.box(x+s*w*.5,height,z,thickness,.0084,h,tone,k)
 }
}
{
 const b=new Batch()
 b.box(0,-.084,0,6,.153,4,0xae7151,S.teak)
 b.box(0,-.001,0,3.451,.011,2.197,ink,S.cloth)
 edge(b,0,0,3.407,2.138,.014,.004,brass,S.enamel)
 b.box(0,.014,0,2.126,.014,2.126,0x214449,S.cloth)
 edge(b,0,0,2.094,2.094,.01,.028,brass,S.chrome)
 edge(b,0,0,2.067,2.067,.006,.028,0xbda177,S.enamel)
 for(const s of [-1,1]){
  const x=s*1.331
  b.box(x,.02,.032,.12,.028,2.531,teal,S.enamel,0,true)
  for(let j=0;j<18;j++){
   const z=-1.17+.137*j
   b.box(x,.0381,z,.074,.012,.074,brass,S.chrome,Math.PI/4)
   b.box(x,.046,z,.043,.017,.043,teal,S.enamel,Math.PI/4)
   b.cyl(x,.058,z,.007,.005,paper,S.enamel,9)
  }
  for(let j=0;j<65;j++)b.box(s*1.023,.03,(j-32)*.0315,j%4===0?.041:.022,.009,.0037,0xa68f6b,S.enamel)
 }
 // Porcelain tea set, bamboo tools and a folded green cloth.
 const x=1.611,z=-.523
 b.cyl(x,.028,z,.214,.041,teal,S.porcelain,48)
 b.ring([x,.051,z],.193,.0055,brass,S.chrome)
 b.cyl(x,.102,z,.124,.151,paper,S.porcelain,40,.152)
 b.ring([x,.18,z],.147,.0063,brass,S.chrome)
 b.cyl(x,.18,z,.132,.004,0x822d0b,S.window,44)
 for(let j=0;j<2;j++){
  const u=-1.641+j*.137
  b.beam([u,.085,-.32],[u-.155,.086,.457],.052,0xc07933,S.teak)
  b.beam([u,.085,-.32],[u+.015,.085,-.406],.068,brass,S.chrome)
  b.beam([u+.015,.085,-.406],[u+.038,.085,-.524],.059,j?0x53362a:paper,S.cloth)
 }
 bytes+=writeProp(191,[b])
}
{
 const b=new Batch()
 b.box(0,.021,0,1.914,.041,1.914,0x08272a,S.teak)
 edge(b,0,0,1.902,1.902,.044,.042,brass,S.chrome)
 edge(b,0,0,1.943,1.943,.027,.049,teal,S.enamel)
 for(const side of [-1,1])for(const z of [-.969,.969]){
  b.box(.969*side,.06,z,.072,.021,.072,brass,S.chrome,Math.PI/4)
  b.box(.969*side,.074,z,.034,.014,.034,paper,S.enamel,Math.PI/4)
 }
 bytes+=writeProp(192,[b])
}
let id=193
for(const [index,m] of murals.entries()){
 const n=m.n,w=1.857/n
 for(let j=0;j<n*n;j++){
  const b=new Batch(),x=j%n,y=Math.floor(j/n),u=(index+x/n)/3,v=1-y/n
  b.box(0,-.026,0,w-.007,.05,w-.007,0x9d7150,S.porcelain)
  b.box(0,-.006,0,w-.009,.016,w-.009,paper,S.enamel)
  b.tile(0,.003,0,w-.011,w-.011,paper,201,0,[u+.00032,v-1/n+.0008,u+1/(n*3)-.00032,v-.0008])
  bytes+=writeProp(id++,[b])
 }
}
for(const [j,color] of [0x3cffe8,0xffb630,0xff547a,0x7bfc91].entries()){
 const b=new Batch()
 edge(b,0,0,.978,.978,j===3?.008:.031,.023,color,j===3?S.enamel:S.strip)
 if(j!==3)for(const sign of [-1,1])for(const z of [-.488,.488])b.box(.487*sign,.031,z,.081,.033,.081,color,S.strip,Math.PI/4)
 bytes+=writeProp(243+j,[b])
}
for(let j=0;j<14;j++){
 const b=new Batch(),cols=j<6?3:4,u=(j<6?j%3:(j-6)%4)/cols,v=(j<6?j<3:j<10)?1:.5
 b.box(0,-.006,0,1,.031,1,paper,S.porcelain)
 b.tile(0,.012,0,.979,.979,paper,j<6?202:203,0,[u+.002,v-.497,u+1/cols-.002,v-.003])
 bytes+=writeProp(247+j,[b])
}
{
 const b=new Batch()
 b.box(0,.002,0,.589,.034,1.112,0x132728,S.railSteel)
 edge(b,0,0,.573,1.102,.009,.022,brass,S.chrome)
 b.cyl(0,.057,.215,.258,.068,0x080d14,S.machined,56)
 b.cyl(0,.092,.215,.227,.006,0x132633,S.window,52)
 b.ring([0,.101,.215],.227,.006,0x5a7977,S.chrome)
 for(let j=0;j<61;j++){
  const a=(j/60-.5)*4.986
  b.box(.201*Math.sin(a),.102,.215-.201*Math.cos(a),.0047,.007,j%10===0?.025:.012,0xe8e2c6,S.enamel,a)
 }
 b.cyl(0,.109,.215,.033,.017,brass,S.chrome,18)
 bytes+=writeProp(261,[b])
}
for(const [j,color] of [0xebfdf6,0x53ffc6,0xffcc41].entries()){
 const b=new Batch()
 b.beam([0,0,.034],[0,0,-.19],.011,color,S.strip)
 b.cyl(0,.009,0,.028,.012,color,S.enamel,18)
 bytes+=writeProp(262+j,[b])
}
for(let i=0;i<24;i++){
 const v=new Burner(0,i>>2)
 v.step=i%4;v.arm(0,0)
 const b=new Batch()
 const arc=(extent:number,k:number,r:number,h:number)=>{
  const half=extent/(v.span+v.reach)*4.986
  b.ring([0,h,0],r,.019,k,S.strip,40,false,-half,half)
 }
 arc(v.reach,0x1fe8bd,.206,.001)
 arc(v.sweet,0xffd046,.181,.002)
 bytes+=writeProp(i?268+i:265,[b])
}
for(const [j,color] of [0x17645e,0xffcf57,0x33e5ba].entries()){
 const b=new Batch();b.box(0,0,0,.102,.014,.035,color,j===0?S.enamel:S.strip)
 bytes+=writeProp(266+j,[b])
}
console.log('Food photography, enamel and instruments / '+bytes)
