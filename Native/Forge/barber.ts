import {Batch,type V} from '../../src/geometry'
import {npcLook} from '../../src/silhouette'
import {hair} from '../../src/seams'
import {Salon} from '../../src/sg/groom'
import {streetHair} from '../../src/sg/streetHair'
import {uncovered} from '../Sim/fibreView'
export {uncovered}
type Bundle={p:V[];spread:number;depth:number;pigment:number;twist:number;steps:number;span:number;under:boolean}

class Collector extends Salon{
 readonly locks:Bundle[]=[]
 override lock(p:V[],spread:number,depth:number,_:number,twist=0,steps=0,span=.943,under=false){
  this.count++
  this.locks.push({p,spread,depth,pigment:0x8e8c8e,twist,steps,span,under})
 }
}

export function guides(who:number){
 if(!uncovered.includes(who))return []
 const b=new Batch(),book=new Collector(who%4,b,false,hair)
 streetHair(b,npcLook(who,2),book)
 return book.locks
}
