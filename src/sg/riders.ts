import {Batch,V,between} from '../geometry'
import {G} from './bodies'
import type {Faces} from './facialMesh'
import {driverHead,driverStyle} from './driverHead'

// One compact sculpt per passenger. The passengers' local yaw stays
// independent of the steering pivot at the front of the lower deck.
export function passenger(b:Batch,x:number,seat:number,z:number,id:number,faces?:Faces){
 const {skin}=driverStyle(id)
 const coat=[0x375d68,0x773139,0xe6d99c,0xcbdbe3,0x252a31,0x334183,0xb7684b][(id*3+1)%7]
 const phone=id%3===1,tilt=phone?.049:.026
 const shoulder=seat+.303+(id%3-1)*.019
 const yaw=phone?-.203:.108*((id*7)%5-2)
 const fabric=G.cushion
 b.oval(x,shoulder-.117,z,.164,.212,.107,coat,fabric,8,5)
 b.oval(x,shoulder-.011,z,.193,.074,.097,coat,fabric,8,5)
 if(!faces)b.cyl(x,shoulder+.069,z-.021,.047,.108,skin,fabric,7)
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
  b.tube(a,elbow,.061,coat,fabric,6,.05)
  b.tube(elbow,palm,.041,skin,fabric,6,.027)
  b.oval(...palm,.034,.044,.029,skin,fabric,6,4)
  b.tube([x+k*.11,seat,z],[x+k*.097,seat+.036,z-.333],.079,0x1f2838,G.dark,6,.069)
  if(k<0)b.tube(between(elbow,palm,.708),between(elbow,palm,.797),.034,0x252632,G.dark,5)
 }
}
