import * as T from 'three'
import {Batch,type V} from '../../src/geometry'
import {sin} from '../../src/math'
import {cloth,beacon,bullseye,column,wingColors} from '../../src/wingCloth'
import {platform} from '../../src/sg/landingPad'
import {F} from '../../src/sg/fabric'
import {B} from '../../src/sg/cut'
import {freefall} from '../../src/sg/skyGlide'
import {rig} from '../../src/sg/risers'
import {liftOff} from '../../src/sg/airspace'
import {Island} from '../../src/sg/island'
import {loadCity} from '../../tools/sg/read'
import {Motion} from '../Sim/actor'
import {WindRig,gear} from '../Sim/windRig'
import {writeProp} from './kitWriter'

// Sample the pressure-stiffened arms. The two leading seams meet the
// shoulders and wrists, the trailing edges follow the diver's shins.
function ribs(index:number){
 const g=freefall(index).f,glider=new WindRig(index),m=new Motion(0)
 g.time=2;g.pitch=-.274
 glider.fall(m,{x:0,y:0,z:0},0,g,0)
 const group=m.actor.group
 group.updateWorldMatrix(true,true)
 const inverse=group.matrixWorld.clone().invert()
 const a=m.actor.flex.map(v=>new T.Vector3().setFromMatrixPosition(v.matrixWorld).applyMatrix4(inverse))
 const curve=(n:number,t:number)=>t<.5?new T.Vector3().lerpVectors(a[n],a[n+1],2*t):new T.Vector3().lerpVectors(a[n+1],a[n+2],2*t-1)
 const out=new Batch()
 for(let k=0;k<3;k++){
  const arm=B.armL+4*k,leg=B.thighL+3*k
  const grid=Array.from({length:21},(_,j)=>{
   const t=j/20
   const lo=curve(k===2?B.thighL:arm,t)
   const hi=k===2?curve(B.thighR,t):t<.34?new T.Vector3().lerpVectors(a[B.chest],a[leg],t/.34):curve(leg,.852*(t-.34)/.66)
   return Array.from({length:25},(_,i)=>{
    const r=i/24,p=lo.clone().lerp(hi,r)
    p.z+=sin(r*Math.PI)*(.019+.036*sin(t*Math.PI)+.0056*sin(j*1.3)+.013*sin(i*1.294))
    return p.toArray() as V
   })
  })
  for(let j=0;j<20;j++)for(let i=0;i<24;i++){
   const band=k<2?i:Math.min(j,19-j)+10
   const ink=band===8||band>=20?0x172032:band<8||band===18?wingColors[index]:band===14?0xf3fff9:0x1a2c43
   out.quad(grid[j][i],grid[j+1][i],grid[j+1][i+1],grid[j][i+1],ink,band===14?F.strip:F.woven)
  }
 }
 return out
}
const island=new Island(loadCity()),bed=island.pavement
let total=writeProp(gear.mat,[platform()])+writeProp(gear.stream,[column()])
for(let i=0;i<4;i++)total+=writeProp(gear.mark+i,[beacon(i>=2,!!(i%2))])
for(let i=0;i<3;i++){
 const {game}=liftOff(bed,i)
 total+=writeProp(gear.signal+i,[bullseye(game,(x,z)=>bed.at(x,z))])
 total+=writeProp(gear.canopy+i,[cloth(i)])
 total+=writeProp(gear.pack+i,[rig(i)])
 total+=writeProp(gear.wing+i,[ribs(i)])
}
for(let j=0;j<2;j++){
 const b=new Batch(),s=j?1:-1
 b.tube([-.083,0,0],[.083,0,0],.02,0x112033,F.rubber)
 for(const i of [-1,1])b.beam([i*.083,0,0],[.031*s,.162,.018],.019,wingColors[0],F.woven)
 total+=writeProp(gear.toggle+j,[b])
}
console.log(total,'bytes for six flights and three landing decks')
