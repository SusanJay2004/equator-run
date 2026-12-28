import {containsXY,inShape} from '../../src/sg/atlas'
import type {Driver} from './driver'

// A nine-square survey around the camera. Rain impacts use the same surface
// queries as feet and tyres, including the deck of a bridge. Centimetres,
// UE axes; negative sentinel for sheltered tiles. No per-drop RPCs.
const stride=2.5
const covered=-1000000
export class Drainage {
 private last=-1
 private result:number[]=[]
 private level=0
 private warp=-1
 sample(g:Driver,indoor:boolean,lens:ArrayLike<number>){
  const {i}=g
  if(indoor||i.sky.rain<.009)return []
  const {p,atlas,pavement}=i
  const x=lens[1]*.01,z=-lens[0]*.01,y=p.y
  const tunnel=!!(p.lane&&p.lane.flags&32)&&y<atlas.height.y(p.x,p.z)-.47
  if(tunnel)return [covered]
  const e=Math.floor(x/stride+.5)*stride,n=Math.floor(-z/stride+.5)*stride
  if(this.last>i.clock&&this.warp===g.warp&&Math.abs(y-this.level)<.75&&
    Math.abs(this.result[0]-n*100)<=250&&Math.abs(this.result[1]-e*100)<=250)return this.result
  this.warp=g.warp
  this.last=i.clock+.211
  this.level=y
  const h=[n*100,e*100,stride*100]
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   const u=e+b*stride,v=-n-a*stride
   let floor=pavement.at(u,v,y,2.64,6.2)
   if(floor<-.5&&pavement.wet(u,v,floor,true))floor=-1.362
   const roof=atlas.cell(u,v).towers.some(t=>t.h+atlas.height.y(t.x,t.z)>y+1.9&&containsXY(t,u,v)&&inShape(u,v,t))
   h.push(roof?covered:100*floor)
  }
  return this.result=h
 }
}
