import {Batch,V,between,tone} from '../geometry'
import {TAU,cos,sin} from '../math'
import {pipe,sculpt,smoothChain} from './loft'
import {G} from './bodies'
import type {Faces} from './facialMesh'
import {driverHead,driverStyle} from './driverHead'

// One compact sculpt per passenger. The passengers' local yaw stays
// independent of the steering pivot at the front of the lower deck.
export function passenger(b:Batch,x:number,seat:number,z:number,id:number,faces?:Faces){
 const {skin}=driverStyle(id,true)
 const coat=[0x375d68,0x773139,0xe6d99c,0xcbdbe3,0x252a31,0x334183,0xb7684b][(id*3+1)%7]
 const phone=id%3===1,tilt=phone?.049:.026
 const shoulder=seat+.303+(id%3-1)*.019
 const yaw=phone?-.203:.108*((id*7)%5-2)
 const fabric=G.shirt
 const a=shoulder-seat
 const collar=0x1a2633
 const outer=tone(coat,id%2?.714:1.175)
 const profile=smoothChain([[.127,-.017,.092],[.155,.081,.104],[.168,a-.119,.111],
    [.181,a-.061,.108],[.182,a-.012,.097],[.143,a+.029,.075],[.072,a+.052,.072],[.062,a+.079,.062]])
 function sleeve(u:number,t:number):V{
  const [w,h,l]=profile(t),q=TAU*u
  return [x+w*sin(q),seat+h,z-l*cos(q)-tilt*t*.734]
 }
 sculpt(b,sleeve,16,13,coat,fabric,true)
 pipe(b,s=>sleeve(s,.94),16,.007,id%2?collar:outer,G.shirt,4)
 pipe(b,t=>sleeve(0,.126+t*.807),11,.0028,outer,G.shirt,4)
 if(id%5===2||id%7===1){
  const ribbon=(u:number,t:number):V=>{
   const v=sleeve(-.15+.265*t+(u-.5)*.027,.844-t*.716)
   return [v[0],v[1],v[2]-.009]
  }
  sculpt(b,ribbon,3,11,0x2a2934,G.shirt)
  b.box(...ribbon(.5,.31),.037,.033,.006,0xc19859,G.pins)
  b.box(...ribbon(.5,.8),.166,.084,.058,0x302932,G.shirt)
 }
 if(id%4===0){
  b.box(x+.087,shoulder-.078,z-.12,.064,.023,.013,0xbe8869,G.pins)
  b.box(x+.087,shoulder-.078,z-.127,.041,.007,.003,0xeee5b3,G.cushion)
 }
 if(!faces)b.cyl(x,shoulder+.069,z-.021,.038,.079,skin,G.grip,10)
 b.place(x,shoulder+.076,z-tilt,yaw,()=>driverHead(b,faces,id,true))
 if(phone){
  b.box(x-.068,shoulder+.026,z-.285,.078,.149,.011,0x10141e,G.dark)
  b.box(x-.068,shoulder+.026,z-.278,.071,.131,.005,0x69c9fe,G.interior)
 }
 for(const k of [-1,1]){
  const a:V=[x+.155*k,shoulder-.012,z]
  const elbow:V=[x+.189*k,shoulder-.206,z-.121]
  const holds=k<0&&phone
  const palm:V=[x+(holds?.096:.115)*k,shoulder+(holds?-.012:-.241),z-(holds?.276:.292)]
  b.oval(...a,.048,.054,.061,coat,fabric,8,6)
  b.tube(a,elbow,.055,coat,fabric,9,.045)
  b.oval(...elbow,.045,.046,.047,coat,fabric,8,4)
  const cuff=id%3===0?.142:id%2?.711:.913
  b.tube(elbow,between(elbow,palm,cuff),.043,coat,fabric,9,.031)
  b.tube(between(elbow,palm,cuff-.039),between(elbow,palm,cuff),.032,outer,fabric,8,.033)
  b.tube(between(elbow,palm,cuff-.062),palm,.031,skin,G.grip,9,.024)
  b.oval(...palm,.029,.039,.021,skin,G.grip,8,5)
  if(holds)for(let j=0;j<4;j++)b.tube([palm[0]-.019,palm[1]-.015+.011*j,palm[2]],
    [palm[0]+.026,palm[1]-.013+.011*j,palm[2]-.012],.0059,skin,G.grip,6)
  b.tube([x+k*.11,seat,z],[x+k*.097,seat+.036,z-.333],.079,0x1f2838,G.dark,6,.069)
  const foot:V=[x+k*.119,seat-.391,z-.357-.017*(id%4)]
  b.tube([x+k*.097,seat+.047,z-.333],foot,.069,0x202635,G.cushion,7,.044)
  b.oval(...foot,.055,.055,.076,0x263143,G.dark,7,4)
  b.oval(foot[0],foot[1]-.027,foot[2]-.051,.062,.046,.121,id%3?0x223441:0xc1afa2,G.cushion,8,4)
  if(k<0)b.tube(between(elbow,palm,.708),between(elbow,palm,.797),.034,0x252632,G.dark,5)
 }
}
