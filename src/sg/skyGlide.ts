import {glideRoutes,launchPose,Wings} from '../glide'
import {Motor} from '../motion'
import type {P} from '../math'
import {springboard} from './skyPath'

// The airframe integrates along local +Z. After rotation, headings,
// wind, predicted intersections and trajectories point west across
// Marina Bay. The observation deck sits higher than the old launch.
// Extend the glide under canopy by 2.24 m per extra metre of height.
export const offBoard={...launchPose,y:springboard.y+.115}
const lift=offBoard.y-launchPose.y
export const waterFlights=glideRoutes.map(g=>({
 ...g,gates:g.gates.map(q=>({...q,y:q.y+lift})),
 target:{...g.target,z:g.target.z+2.24*lift}
}))
export const acrossBay=(p:P)=>({x:springboard.x-p.z+offBoard.z,z:springboard.z+p.x-offBoard.x})
export function freefall(id:number){
 const f=new Wings(waterFlights[id])
 const p=new Motor(offBoard)
 p.mode='foot'
 return {f,p}
}
