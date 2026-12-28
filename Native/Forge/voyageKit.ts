import {Batch,S} from '../../src/geometry'
import {TAU,sin,cos} from '../../src/math'
import {wardenBody,fans,pulseFork,projector,trigger,gramophone,stylus,master,buoy} from '../../src/raidModels'
import {shipSet as m} from '../Sim/voyageStage'
import {writeProp} from './kitWriter'

const up=0x64fbff,orange=0xffbc45
let size=0,count=0
function emit(id:number,b:Batch){size+=writeProp(id,[b]);count++}
for(const [k,build] of [
 [m.aircraft,wardenBody],[m.elite,()=>wardenBody(true)],[m.fan,fans],[m.fork,pulseFork],
 [m.lockers,projector],[m.barrier,trigger],[m.player,gramophone],[m.tonearm,stylus],[m.vinyl,master],[m.buoy,buoy]
] as const)emit(k,build())
for(const [key,color] of [[m.red,0xff203f],[m.green,up],[m.gold,orange]]){
 const beam=new Batch()
 beam.box(0,0,0,1,1,1,color,S.neon)
 emit(key,beam)
}
const pin=new Batch()
for(const y of [.127,.427]){
 pin.beam([-.34,y+.205,0],[0,y,0],.056,orange,S.neon)
 pin.beam([.34,y+.205,0],[0,y,0],.056,orange,S.neon)
 pin.beam([0,y+.205,-.34],[0,y,0],.056,orange,S.neon)
 pin.beam([0,y+.205,.34],[0,y,0],.056,orange,S.neon)
}
pin.ring([0,-.057,0],.359,.036,orange,S.neon,28)
emit(m.mark,pin)
for(const [key,color] of [[m.gate,orange],[m.wake,up],[m.sight,0xf3ffcc]]){
 const b=new Batch()
 const n=key===m.sight?4:12,d=TAU/n
 for(let j=0;j<n;j++){
  const a=j*d,active=j%3===0
  const k=key===m.sight?1.315:1
  b.ring([0,0,0],k,key===m.sight?.018:active?.019:.012,color,S.neon,10,true,a+d*.055,a+d*(key===m.sight?.334:.917))
  if(active||n===4){
   const l=key===m.sight?k-.123:k-.09
   b.beam([l*cos(a),l*sin(a),0],[k*cos(a),k*sin(a),0],.025,color,S.neon)
  }
 }
 emit(key,b)
}
for(const [key,color] of [[m.hit,0xff662a],[m.flash,orange]]){
 const b=new Batch()
 b.cyl(0,0,0,.55,.87,color,S.neon,9,.246)
 for(let i=0;i<9;i++){
  const a=i*TAU/9
  b.beam([0,0,0],[cos(a),sin(a*2.969),sin(a)],.21,color,S.neon)
 }
 emit(key,b)
}
console.log('Tideline: '+count+' assets, '+size+' bytes')
