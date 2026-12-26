import {PI,brass,porcelain,shade,type Kit} from './kit'
import {F} from './finish'
import {add,sub,cross,unit,type V} from '../../geometry'
import {sin,cos} from '../../math'

export function pot(b:Kit,x:number,y:number,z:number,h:number,small=false){
 const r=b.r,base=h*(small?.231:.119),d=base*2.046
 const col=r.pick([b.ink,b.dye,b.wood,porcelain,brass])
 b.turn(x,y,z,[[base*.61,.003],[base*.669,.023],[base,d*.842],[base*.969,d],[base*.877,d],
  [base*.829,d*.845]],col,small?F.ceramic:F.terrazzo,24)
 b.cyl(x,y+d*.851,z,base*.858,d*.062,0x382f27,F.plaster,19)
 b.cyl(x,y+d*.963,z,base*.983,d*.039,b.metal,F.bronze,24)
 const count=small?9:17,spine=small?4:7
 for(let j=0;j<count;j++){
  const yaw=j*2.399963+r.range(-.3,.3)
  const dx=sin(yaw),dz=cos(yaw),m=j/count
  const bottom:V=[x+dx*base*.254,y+d*.845,z+dz*base*.254]
  const reach=h*r.range(.157,.312)*(small?1.27:1)
  const stalk:V=[bottom[0]+dx*reach*.54,bottom[1]+(h-d)*(.043+.381*m),bottom[2]+dz*reach*.54]
  b.tube(bottom,stalk,.0063*h,0x4f692c,F.leaf,5,.0037*h,false)
  const leaf=r.pick([0x345635,0x3d692e,0x436e46,0x487d39,0x597d39,0x345832,0x37502f])
  const long=(h-d)*r.range(.351,.533)
  const half=r.range(.046,.082)*h
  let mid=stalk,left=stalk,right=stalk
  for(let i=1;i<=spine;i++){
   const t=i/spine,width=half*Math.pow(sin(t*PI),.611)
   const flat=reach*(1.21-.72*m)*t
   const center:V=[stalk[0]+dx*flat,stalk[1]+long*t*(1.15-(1.22-.925*m)*t),stalk[2]+dz*flat]
   const lateral=(k:number):V=>add(center,[k*dz*width,-width*(.25+.18*sin(yaw+k*t*6)),-dx*width*k])
   const l=lateral(-1),rt=lateral(1)
   const n=unit(cross(sub(center,mid),[dz,0,-dx]))
   b.quad(left,l,center,mid,shade(leaf,.882),F.leaf,undefined,n)
   b.quad(mid,center,rt,right,leaf,F.leaf,undefined,n)
   if(!small)b.beam(mid,center,h*.00124,shade(leaf,1.435),F.leaf)
   mid=center;left=l;right=rt
  }
 }
}
export function vase(b:Kit,x:number,y:number,z:number,h:number,col:number,slim=false){
 const d=h*(slim?.155:.307)
 const at=(u:number,v:number):[number,number]=>[u*d,v*h]
 b.turn(x,y,z,[at(.58,0),at(.71,.027),at(.982,.28),at(1,.391),at(.934,.524),
  at(.49,.692),at(.313,.76),at(.37,.969),at(.429,.987),at(.409,1),at(.302,1),at(.243,.851)],
  col,F.ceramic,20)
 b.cyl(x,y+.939*h,z,.368*d,.026*h,b.metal,F.bronze,20,.384*d,false)
 b.cyl(x,y+.866*h,z,.248*d,.004,0x271b17,F.plain,14)
}
export function tumbler(b:Kit,x:number,y:number,z:number,size=1,tea=true){
 const f=size
 const u=(r:number,t:number):[number,number]=>[r*f,t*f]
 const col=tea?porcelain:b.dye
 b.turn(x,y,z,[u(.025,.001),u(.031,.004),u(.039,.038),u(.041,.066),u(.038,.067),u(.036,.039)],col,F.ceramic,18)
 b.cyl(x,y+f*.058,z,f*.038,f*.005,tea?0x6f3817:0x311708,F.lacquer,20)
 if(tea)b.oval(x+.006*f,y+.061*f,z-.005*f,.023*f,.001*f,.017*f,0xdda766,F.plain)
 b.ring([x+.042*f,y+.039*f,z],.018*f,.007*f,col,F.ceramic,13,true,-1.75,1.885,1.127)
}
export function plate(b:Kit,x:number,y:number,z:number,r=.139,hot=true){
 b.turn(x,y,z,[[r*.57,0],[r*.643,.002],[r,.029],[r,.033],[r*.893,.03],[r*.703,.014],[r*.59,.009],[0,.009]],porcelain,F.ceramic,20)
 if(hot){
  b.oval(x-.021,y+.029,z+.022,.058,.037,.06,0xe5cf99,F.linen,14,7)
  for(let i=0;i<6;i++){
   const j=i*.04
   b.round(x+.049-i*.009,y+.026+i*.004,z+.046-j*.492,.059,.026,.028,.009,
    i%2?0xb76230:0xe9a66c,F.lacquer)
  }
  for(let i=0;i<3;i++){
   b.oval(x-.066+.026*i,y+.018+i*.004,z-.055,.026,.007,.029,0x7f9a42,F.lacquer)
   b.oval(x-.066+.026*i,y+.021+i*.004,z-.055,.022,.007,.025,0xc7d27e,F.lacquer)
  }
 }else for(let i=0;i<2;i++){
  b.round(x+.011*i,y+.026+.029*i,z,.13,.032,.116,.008,0xb16932,F.plaster)
  b.round(x+.011*i,y+.041+.029*i,z,.109,.011,.099,.004,i?0xd4a75c:0x6a7b3a,F.plaster)
 }
}
export function lamp(b:Kit,x:number,y:number,z:number,h=.482){
 b.emitter(x,y+h*.756,z,h*.663)
 b.cyl(x,y+.034,z,h*.224,.059,b.metal,F.bronze,20,h*.153)
 b.cyl(x,y+h*.434,z,h*.032,h*.828,b.ink,F.chrome,12)
 b.oval(x,y+h*.764,z,h*.198,h*.206,h*.198,0xffdfae,F.glow)
 b.cyl(x,y+h*.811,z,h*.342,h*.38,0xe8bf84,F.frost,24,h*.232,false)
 b.cyl(x,y+h*.631,z,h*.344,h*.024,brass,F.bronze,24)
 b.cyl(x,y+h*.611,z,h*.306,h*.02,0xffdaa2,F.bulb,24)
}
export function stack(b:Kit,x:number,y:number,z:number,n=3){
 for(let j=0;j<n;j++)b.place(x,y+.032*j,z,b.r.range(-.167,.167),()=>{
  const ink=b.r.pick([0xc45436,b.dye,b.ink,0xefe5c2,0x5b8972,0xd69b56])
  b.box(0,.014,0,.185,.028,.236,ink,F.paper)
  b.box(-.008,.014,.003,.174,.023,.235,0xf0ebd8,F.paper)
  b.box(-.067,.014,-.117,.018,.029,.009,brass,F.bronze)
 })
}
