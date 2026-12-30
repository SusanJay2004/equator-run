import {type BatchData,type V,unpack} from '../geometry'
import {dimensions,frontScreen,G,streetShell} from './bodies'
import {K} from './lacquer'
import type {Lettering} from './wordmarks'

// Keep the exact lamps, service livery, atlas UVs and smooth normals when
// handing a vehicle from the instanced fleet to the independent player rig.
const finish:Record<number,number>={
 [G.paint]:K.coat,[G.glass]:K.gloss,[G.dark]:K.black,[G.silver]:K.alloy,[G.rubber]:K.rubber,
 [G.head]:K.head,[G.tail]:K.tail,[G.turn]:K.indicator,[G.lamp]:K.driving,[G.letters]:K.label,
 [G.brake]:K.tail,[G.grille]:K.mesh,[G.red]:K.policeR,[G.blue]:K.policeB,[G.matte]:K.ceramic,
 [G.emblem]:K.silver,[G.body]:K.coat,[G.beam]:K.driving,[G.glaze]:K.glass,[frontScreen]:K.screen
}
function windows(data:BatchData){
 const {coords,dirs,tags,indices}=data
 const metal:number[]=[],panes:number[]=[]
 for(let j=0;j<indices.length;j+=3){
  const m=tags[4*indices[j]+3]
  const into=m===G.glaze||m===frontScreen?panes:metal
  into.push(indices[j],indices[j+1],indices[j+2])
 }
 for(let j=3;j<tags.length;j+=4){
  const code=tags[j]
  if(code<200)tags[j]=finish[code]??K.black
 }
 // Share the attributes. The two draw lists are disjoint and switch
 // independently when looking out of a dry car.
 const surface=(list:number[])=>unpack({...data,coords,dirs,tags,indices:indices instanceof Uint32Array?new Uint32Array(list):new Uint16Array(list)})
 return {body:surface(metal),glass:surface(panes)}
}

export function cityShell(id:number,words:Lettering){
 const spec=dimensions(id)
 const {b,windshield,wingCentre,mounts}=streetShell(spec,words)
 const [x,y,z]=wingCentre
 const wing:V=[x,y,z+.087]
 const screen={pane:(_front:boolean,u:number,v:number)=>windshield(.5+.5*u,v)}
 const {body,glass}=windows(b.pack(true))
 return {spec,body,glass,wing,screen,mounts}
}
