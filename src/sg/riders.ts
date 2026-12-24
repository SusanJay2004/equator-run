import {Batch,V} from '../geometry'
import {G} from './bodies'

// Seated occupants are authored at the hip. The small in-cabin silhouettes
// use the same window reflections as the shell, with light from the ceiling.
export function passenger(b:Batch,x:number,seat:number,z:number,id:number,driver=false,scale=1){
 const skin=[0xc88a5f,0xbe7753,0x97533f,0xefbd97,0xba7e5f,0x80432d,0xd5a487][id%7]
 const jacket=[0x375d68,0x773139,0xe6d99c,0xcbdbe3,0x252a31,0x334183,0xb7684b][(id*3+1)%7]
 const black=id%7===1?0x60453b:id%8===3?0x878484:0x19171d
 const phone=id%3===1&&!driver,tilt=phone?.052:.028
 const shoulder=seat+(.318+(id%3-1)*.021)*scale
 const head=shoulder+.204*scale
 const face=z-tilt
 const jacketP=G.cushion
 b.oval(x,shoulder-.139,z,.177,.241*scale,.113,jacket,jacketP,9,6)
 b.oval(x,shoulder-.008,z,.204,.089,.107,jacket,jacketP,9,5)
 b.cyl(x,shoulder+.081,z-.019,.049,.148,skin,jacketP,7)
 b.oval(x,head,face,.086,.116,.098,skin,jacketP,10,8)
 b.oval(x,head+.055,face+.016,.095,.081,.105,black,G.dark,10,5)
 b.oval(x,head-.003,face+.049,.087,.083,.069,black,G.dark,9,5)
 b.oval(x,head-.011,face-.094,.015,.027,.017,skin,jacketP,6,4)
 b.oval(x,head-.047,face-.09,.024,.005,.008,0x78372b,G.dark,6,3)
 if(id%4<2){
  if(id%2===0)b.oval(x,head+.039,face+.121,.053,.059,.053,black,G.dark,7,5)
  else b.oval(x,head-.073,face+.072,.103,.149,.069,black,G.dark,8,5)
 }
 if(!driver&&phone){
  b.box(x-.068,shoulder+.026,z-.285,.078,.149,.011,0x10141e,G.dark)
  b.box(x-.068,shoulder+.026,z-.278,.071,.131,.005,0x69c9fe,G.interior)
 }
 for(const k of [-1,1]){
  b.oval(x+k*.083,head-.016,face+.002,.014,.032,.021,skin,G.cushion,5,4)
  b.oval(x+k*.034,head,face-.092,.017,.007,.004,0x221919,G.dark,6,3)
  b.beam([x+k*.012,head+.02,face-.098],[x+k*.052,head+.022,face-.081],.008,black,G.dark)
  if(id%5===1)b.oval(x+k*.038,head,face-.093,.037,.02,.01,0x12202f,G.glass,7,4)
  const a:V=[x+.155*k,shoulder,z]
  const knee:V=[x+.189*k,shoulder-.206*scale,z-.121]
  const usingPhone=k<0&&phone
  const palm:V=[x+(usingPhone?.096:.115)*k,shoulder+(driver?-.091:usingPhone?-.012:-.241)*scale,z-(usingPhone?.276:driver?.398:.292)]
  b.tube(a,knee,.064,jacket,G.cushion,6,.051)
  b.tube(knee,palm,.051,skin,G.cushion,5,.032)
  b.oval(...palm,.043,.052,.034,skin,G.cushion,6,4)
  b.tube([x+k*.111,seat,z],[x+k*.104,seat-.103,z-.333],.086,0x1f2838,G.dark,6,.078)
 }
}
