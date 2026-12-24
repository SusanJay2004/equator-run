import {Vector3,PerspectiveCamera} from 'three'
import {dist2,P} from '../math'
import {byId} from './places'

/** Sixteen collector slots, now tied to real points on the island. */
export const plates=([
 ['chinatown','市街红瓦',-865,498,13,117],
 ['clarke','水巷',-744,-382,7,153],
 ['sultan','金顶',778,-1794,23,185],
 ['ntu','蜂巢',-18844,-6328,40,115],
 ['sands','云端之舟',950,250,113,270],
 ['flyer','摩天轮的信号',1238,-377,84,289],
 ['gardens','夜光森林',1336,435,33,214],
 ['merlion','潮汐守望',278.6,-86.6,5.1,148],
 ['spectra','水光序曲',663.94,177.308,8,130],
 ['forest','雾中山谷',1563,235,23,163],
 ['orchard','橱窗万花筒',-2229,-1985,31,130],
 ['jewel','室内雨季',15326,-8196,13,102],
 ['uss','环游世界',-3427.16,3246.31,6.5,124],
 ['sentosa','日落之前',-4351,3512,.04,262],
 ['nus','学城一日',-8728,-1974,41,217],
 ['lotus','白莲花',804.6,-15.3,17,166]
] as const).map(([id,name,x,z,y,r],index)=>({place:byId(id)!,index,name,x,z,y,r}))
export type ViewCard=typeof plates[number]
export function cardAt(p:P){
 let best:ViewCard|undefined,k=1
 for(const s of plates){
  const v=dist2(p,s.place)/(s.r*s.r)
  if(v<k){best=s;k=v}
 }
 return best
}
export function inPicture(c:PerspectiveCamera,plate:ViewCard,w:number,h:number){
 const aim=new Vector3(plate.x,plate.y,plate.z)
 const dz=-aim.clone().applyMatrix4(c.matrixWorldInverse).z
 aim.project(c)
 return dz>2&&aim.z<1&&Math.abs(aim.x)<.9*w&&Math.abs(aim.y)<.88*h
}
