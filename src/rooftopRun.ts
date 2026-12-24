import * as district from './roofs'
import {cardGoal,roofPath} from './roofGuide'
import {RidgeRunner} from './ridgeRunner'

export * from './ridgeRunner'
const course={...district,cardGoal,roofPath}
export const roofPar=(track:number,age:number)=>age<=district.rooftopRoutes[track].gold?'金':age<=district.rooftopRoutes[track].gold*1.38?'银':'铜'
export class Rooftops extends RidgeRunner{
 constructor(track:number,cards:number[],entry=0,climb=false){
  super(course,track,cards,entry,climb)
 }
}
