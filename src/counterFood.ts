import {Batch,S} from './geometry'
import {sin,cos,TAU,type RNG} from './math'
const red=0xbd3621,peach=0xff603a
export function showDish(b:Batch,x:number,y:number,z:number,i:number,r:RNG){
 const knife=0x296e42,cream=0xfff9da
 b.cyl(x,y+.023,z,.213,.044,cream,S.enamel,9,.273)
 if(i===0){
  for(let k=0;k<6;k++)b.box(x,y+.064+.039*k,z,.28,.042,.27,[peach,0xffc72d,0x81d86a,0xfeb8d3,0x49cbc9,red][k],S.enamel)
 }else if(i===1){
  for(let k=-1;k<=1;k++){
   b.box(x,y+.084,z+k*.119,.374,.077,.104,knife,S.stucco)
   b.box(x,y+.128,z+k*.119,.314,.029,.084,0xfe6b29,S.enamel)
  }
 }else if(i===2){
  b.cyl(x,y+.218,z,.099,.357,0xcfda68,S.enamel,10,.128)
  b.cyl(x,y+.404,z,.126,.021,cream,S.enamel,10)
  b.beam([x,y+.404,z],[x+.09,y+.574,z],.018,red)
  b.oval(x-.095,y+.432,z,.058,.045,.062,0x5fa231,S.enamel,6,3)
 }else if(i===3){
  b.oval(x,y+.12,z,.15,.134,.157,cream,S.stucco,8,4)
  b.oval(x+.143,y+.133,z-.086,.082,.094,.162,0xc68229,S.enamel,6,3)
  for(const s of [-1,1])b.cyl(x-.138,y+.128,z+s*.087,.077,.054,s>0?red:0x76b342,S.enamel,7)
 }else if(i===4){
  for(let k=0;k<5;k++){
   const u=x+.131*sin(TAU*k/5),v=z+.131*cos(TAU*k/5)
   b.cyl(u,y+.104,v,.051,.109,cream,S.enamel,7,.079)
   b.cyl(u,y+.161,v,.053,.017,r.pick([0xb17533,0x8c4723]),S.stucco,6)
  }
 }else{
  b.oval(x,y+.132,z,.149,.113,.137,0xe74622,S.enamel,7,4)
  for(const s of [-1,1]){
   b.oval(x+.169*s,y+.132,z-.082,.079,.062,.108,0xed5621,S.enamel,6,3)
   for(let k=0;k<3;k++)b.beam([x+s*.082,y+.154,z+.044*k],[x+s*.236,y+.076,z+.061*k],.032,0xd13311)
  }
 }
}
