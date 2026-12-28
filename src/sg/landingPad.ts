import {Batch,S} from '../geometry'
import {cos,sin,TAU} from '../math'
const orange=0xff6524,cream=0xfff0d6
export function platform(){
 const b=new Batch()
 b.cyl(0,-1.379,0,1.025,2.734,0x255060,S.rubber,48,1.011)
 b.cyl(0,.004,0,1,.022,0xff902b,S.strip,52)
 b.cyl(0,.018,0,.81,.023,0x123749,0,52)
 b.cyl(0,.043,0,.56,.038,0xf0dbc4,S.strip,48)
 b.cyl(0,.077,0,.36,.029,0xfd541d,S.strip,40)
 b.cyl(0,.096,0,.173,.022,0x40ecbb,S.lamp,36)
 for(let i=0;i<16;i++){
  const q=TAU*i/16
  b.box(.891*cos(q),.054,.891*sin(q),.113,.063,.044,cream,S.lamp,q)
  if(i%2===1){
   b.cyl(1.064*cos(q),-.882,1.064*sin(q),.07,2.31,0x294955,S.rubber,10)
   b.cyl(1.064*cos(q),.352,1.064*sin(q),.066,.271,orange,S.strip,10)
   b.cyl(1.064*cos(q),.621,1.064*sin(q),.036,.245,cream,S.lamp,10)
  }
 }
 return b
}
