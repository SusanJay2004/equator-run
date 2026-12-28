import {Batch,S,type V} from '../../src/geometry'
import {sin,cos,TAU} from '../../src/math'
const frameYellow=0xeafb54,mint=0x48ffc6,carbon=0x132433,white=0xffffff
export function racquet(tint:number){
 const b=new Batch()
 b.cyl(0,.183,0,.006,.429,carbon,S.chrome)
 b.cyl(0,.016,0,.017,.163,carbon,S.rubber,9,.014)
 b.cyl(0,.084,0,.018,.043,tint,S.paint,9,.009)
 b.cyl(0,-.068,0,.018,.02,tint,S.paint)
 for(let i=0;i<6;i++)b.cyl(0,-.051+i*.021,0,.0173,.003,0x617066,S.rubber)
 const y=.507
 for(let i=0;i<32;i++){
  const p=(k:number):V=>[.111*sin(k*TAU/32),y+.153*cos(k*TAU/32),0]
  b.beam(p(i),p(i+1),.014,i%16<3||i%16>12?carbon:tint,S.paint)
 }
 for(let i=-7;i<=7;i++){
  const x=.0136*i,h=.153*Math.sqrt(1-(x/.111)**2)
  b.beam([x,y-h,0],[x,y+h,0],.0019,white)
 }
 for(let i=-9;i<=9;i++){
  const v=.0147*i,w=.111*Math.sqrt(1-(v/.153)**2)
  b.beam([-w,y+v,0],[w,y+v,0],.002,i===0?tint:white)
 }
 return b
}
export function shuttle(){
 const b=new Batch()
 b.oval(0,.008,0,.018,.019,.018,0xfff2ca,S.neon,9,5)
 b.cyl(0,-.003,0,.018,.014,0xd54624,S.paint)
 for(let i=0;i<12;i++){
  const q=(k:number,r:number,y:number):V=>[r*cos(k*TAU/12),y,r*sin(k*TAU/12)]
  b.beam(q(i,.011,0),q(i,.037,-.079),.0021,0xffdd95,S.matte)
  b.quad(q(i-.41,.038,-.081),q(i+.54,.038,-.081),q(i+.62,.028,-.041),q(i-.19,.022,-.043),white,S.neon)
 }
 b.cyl(0,-.04,0,.026,.006,frameYellow,S.neon)
 return b
}
