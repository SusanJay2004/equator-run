import {Batch,V,between,tone} from '../geometry'
import {TAU,cos,sin} from '../math'
import {pipe,sculpt,smoothChain,bezier} from './loft'
import {G} from './bodies'
import type {Faces} from './facialMesh'
import {foldedLeg} from './seated'
import {passengerCoat} from './trafficSeats'
import {driverHead,driverStyle} from './driverHead'

// One compact sculpt per passenger. The passengers' local yaw stays
// independent of the steering pivot at the front of the lower deck.
export function passenger(b:Batch,x:number,seat:number,z:number,id:number,faces?:Faces){
 const {skin}=driverStyle(id,true)
 // Keep wardrobe selection independent of the repeating seat pattern.
 // The old period of seven dressed almost the entire aisle in maroon.
 const coat=passengerCoat(id)
 const phone=id%3===1,window=Math.abs(x)>.83&&id%4===2,rest=!phone&&id%5===0
 const tilt=phone?.059:rest?.013:.025+.009*sin(id*2.14)
 const shoulder=seat+.308+.028*sin(1.364*id)-(rest?.019:0)
 const yaw=phone?-.207:window?Math.sign(x)*.579:.127*((id*7)%5-2)
 const nod=phone?-.311:rest?-.139:window?.007:.072*sin(3.613*id)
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
 b.place(x,shoulder+.076,z-tilt,yaw,()=>driverHead(b,faces,id,true,nod))
 if(phone){
  b.box(x-.068,shoulder+.026,z-.285,.078,.149,.011,0x10141e,G.dark)
  b.box(x-.068,shoulder+.026,z-.278,.071,.131,.005,0x69c9fe,G.interior)
 }
 for(const k of [-1,1]){
  const a:V=[x+.155*k,shoulder-.012,z]
  const elbow:V=[x+(.183+.006*(id%3))*k,shoulder-.18+.012*cos(id+k),z-(rest?.064:.096)]
  const holds=k<0&&phone
  const palm:V=[x+(holds?.12:rest?.037:.103)*k,holds?shoulder-.012:seat+.1239+(rest?.011*k:.001*cos(id+k)),z-(holds?.255:rest?.237:.278+.011*(id%3))]
  b.oval(...a,.048,.054,.061,coat,fabric,8,6)
  b.tube(a,elbow,.055,coat,fabric,9,.045,false)
  b.oval(...elbow,.045,.046,.047,coat,fabric,8,4)
  const cuff=id%3===0?.327:id%2?.711:.913
  b.tube(elbow,between(elbow,palm,cuff),.043,coat,fabric,9,.031,false)
  b.tube(between(elbow,palm,cuff-.057),between(elbow,palm,cuff+.006),.0335,outer,fabric,8,.033)
  b.tube(between(elbow,palm,cuff-.036),palm,cuff<.4?.0297:.027,skin,G.grip,9,.023,false)
  b.oval(...palm,.032,holds?.039:.022,holds?.021:.047,skin,G.grip,9,5)
  if(holds){
   // Four fingertips hook behind the case. The thumb rests on the lit side.
   for(let j=0;j<4;j++){
    const h=palm[1]-.021+.014*j
    const end=x-.051-.006*Math.abs(j-2)
    pipe(b,bezier([x-.128,h,z-.263],[x-.132,h,z-.303],[x-.104,h,z-.298],
     [end,h+.004,z-.295]),5,t=>.0065-.0059*t**6,skin,G.grip,4)
   }
   pipe(b,bezier([x-.108,palm[1]-.009,z-.253],[x-.082,palm[1]-.003,z-.257],
    [x-.068,palm[1]+.016,z-.271],[x-.058,palm[1]+.018,z-.272]),4,t=>.01-.009*t**8,skin,G.grip,5)
  }else{
   for(let j=0;j<4;j++){
    const u=palm[0]+k*(j-1.5)*.0131,h=palm[1],w=palm[2]
    const length=[.079,.086,.081,.069][j]
    const dip=(rest?.024:.0175)+.0017*Math.abs(j-1.5)
    const finger=bezier([u,h,w-.026],[u,h-.001,w-.048],[u-.004*k,h-.007,w-length+.003],
     [u-.007*k,h-dip,w-length])
    // Denser sampling close to the rounded tips, without another ring.
    pipe(b,t=>finger(t*(2-t)),4,t=>.0077-.0012*t-.0062*t**11,skin,G.grip,4)
   }
   pipe(b,bezier([palm[0]-.018*k,palm[1]+.009,palm[2]],[palm[0]-.032*k,palm[1]+.008,palm[2]-.015],
    [palm[0]-.043*k,palm[1]+.005,palm[2]-.037],[palm[0]-.041*k,palm[1]-.007,palm[2]-.05]),
    4,t=>.011-.01*t**6,skin,G.grip,4)
  }
  foldedLeg(b,x,seat,z,k,id,true)
  if(k<0&&cuff<.72)b.tube(between(elbow,palm,.765),between(elbow,palm,.848),.029,0x252632,G.dark,9)
 }
}
