import * as T from 'three'
import {Batch,S,signUV} from '../geometry'
import {K} from './lacquer'
import type {Lettering} from './wordmarks'
import {auto} from '../autoglass'
import {clamp,lerp} from '../math'
const lookup:Record<number,number>={
 [S.matte]:K.black,[S.chrome]:K.silver,[S.paint]:K.gloss,[S.glass]:K.gloss,
 [S.rubber]:K.rubber,[S.neon]:K.driving,[S.strip]:K.display,[S.lamp]:K.driving,
 [S.rear]:K.tail,[S.front]:K.head,[S.brake]:K.tail,[S.red]:K.policeR,[S.blue]:K.policeB,
 [S.window]:K.gloss,[S.cloth]:K.leather,[S.teak]:K.leather,[S.grate]:K.mesh,
 [S.grille]:K.mesh,[S.screen]:K.display,[S.shade]:K.liner,[S.bronze]:K.silver,
 [auto.satin]:K.alloy,[auto.projector]:K.head,[auto.glass]:K.gloss,
 [auto.reflector]:K.ceramic,[auto.indicator]:K.indicator,[auto.carbon]:K.carbon,[auto.led]:K.driving,
 [auto.trim]:K.gloss,[auto.badge]:K.silver,[auto.perforated]:K.mesh,[auto.deep]:K.liner
}
/** Translate local vehicle materials into the shared paint shader's domains.
 * Turquoise is the mask used in the coachbuilder's bodywork templates. */
export function enamel(g:T.BufferGeometry,words?:Lettering,plate='SLX 8723'){
 const tag=g.getAttribute('surface'),tint=g.getAttribute('tint'),uv=g.getAttribute('uv')
 for(let i=0;i<tag.count;i++){
  const t=tag.getX(i)
  if(t>=200)continue
  const body=t===S.paint&&tint.getX(i)<.01&&tint.getY(i)>.996&&tint.getZ(i)>.996
  let k=body?K.coat:lookup[t]??K.ceramic
  if((t===S.sign||t===S.plate||t===auto.plate)&&words){
   const u=uv.getX(i),v=uv.getY(i)
   const j=Math.floor(u*8)+8*Math.floor((1-v)*36)
   const original=signUV(j),q=words.map.get(j===35?'TAXI':j===25?'EQUATOR':plate)
   if(q){
    k=j===35?K.decal:K.plate
    uv.setXY(i,lerp(q[0],q[2],clamp((u-original[0])/(original[2]-original[0]))),
     lerp(q[1],q[3],clamp((v-original[1])/(original[3]-original[1]))))
    if(j===35&&t===S.sign)tint.setXYZ(i,.091,.113,.16)
    else tint.setXYZ(i,.96,.954,.887)
   }
  }
  tag.setX(i,k)
 }
 return g
}
export function polished(b:Batch,m:T.ShaderMaterial,words?:Lettering,plate?:string){
 const out=new T.Mesh(enamel(b.geometry(true),words,plate),m)
 if(m.transparent)out.renderOrder=9
 return out
}
