import {inRing} from './atlas'

// Event lawn and flanking rows at The Promontory. The harbour-facing
// chevron and southern path are oriented to the shoreline, not true north.
export const quayEdge:[number,number][]=[
 [105.4,439.2],[159,471.8],[190.6,423.6],[210.4,436.6],
 [285.8,421.8],[302.8,496.6],[322.8,509.2],[291.6,557.6],
 [419.8,639.6],[431,633],[439.6,624.8],[449,612]
]
const grounds=Float32Array.from([...quayEdge.slice(1,8).flat(),278,577,146,493])
export const onPromontory=(x:number,z:number)=>x>146&&x<324&&z>420&&z<578&&inRing(x,z,grounds)
export const allees:{x:number;z:number;family:number}[]=[]
function row(x:number,z:number,u:number,v:number,n:number,family:number){
 for(let i=0;i<n;i++)allees.push({x:x+(u-x)*i/(n-1),z:z+(v-z)*i/(n-1),family})
}
row(172,475,194,440,5,0)
row(285,544,307,510,5,0)
row(183,482,221,509,5,1)
row(240,518,277,539,5,1)
row(158,493,200,519,5,3)
row(226,539,269,564,5,3)
row(304,583,345,609,5,3)
row(356,616.48,404,647,6,3)
row(470,610,556,476,13,3)
export const misters:[number,number][]=[
 [354,604],[373.8,616.8],[393.6,629.5],[454.85,605.7],
 [477.65,570.78],[496.7,536.53],[518.9,502.34],[541.26,472.96]
]
