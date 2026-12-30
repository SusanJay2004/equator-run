import type {SceneProps} from './sceneProps'
import {cape,fieldPoint} from '../../src/sg/cape'
import {dist2,smooth,type P} from '../../src/math'

// Keep the working bays readable under the roof. Only send nearby fixtures
// to the street light pool. The stable key also survives a change of view.
const rows:{id:number;p:P;y:number;c:number;energy:number;r:number;size:number;inside:boolean}[]=[]
function add(x:number,h:number,z:number,c:number,energy:number,r:number,size:number,inside=false,id=81100+rows.length){
 rows.push({id,p:fieldPoint(x,z),y:cape.y+h,c,energy,r,size,inside})
}
for(const center of [69,-64]){
 for(const dx of [-13.8,.29,14.48])for(const side of [-1,1])
  add(130+dx,8.59,center+side*10.95,side<0?0xe1f5ff:0xfff2dc,3590,18.77,1.135,true)
}
for(const center of [69,-64,143])for(const side of [-1,1])
 add(101.12,8.19,center+side*11.67,0xffe4bc,2660,15.98,.884)
add(59.08,2.644,-50.11,0xffebcb,489,6.87,.411)
// Mount the lamp below the soffit. Leave the dark space between
// buildings intact instead of increasing ambient exposure.
for(const side of [-1,1]){
 add(71.036+side*2.638,3.268,-29.695,0xffe8c6,416,7.08,.312,false,81201+side)
 add(70+5.43*side,8.306,-44,0xffe9cd,1362,15.32,1.02)
 add(70,8.26,-44+side*5.35,0xdfedff,1415,16.82,1.17)
 add(70+side*3.978,33.45,-44,0xffba6e,879,6.97,.629)
}
for(const z of [-113,37,108,187])add(95.37,15.936,z,0xfff3df,12411,36.61,1.27)
for(const z of [69,-64,143])add(98.97,8.16,z,0xe6f3ff,1872,18.653,1.14)
for(const z of [88,124])add(73.69,9.56,z,0xffebd8,4531,22.673,1.123,false,z===88?81211:81212)
for(const side of [-1,1])add(151,3.037,20+side*7.63,0xd7f0ff,362,7.73,.764)

export function groundLights(s:SceneProps,p:P,sun:number){
 if(dist2(p,cape)>523**2)return
 const dusk=1-smooth(-4,9,sun)
 for(const l of rows){
  const level=l.inside?.2+.8*dusk:dusk
  if(level>.001&&dist2(l.p,p)<313**2)s.lamp(l.id,l.p,l.y,l.c,l.energy*level,l.r,l.size)
 }
}
