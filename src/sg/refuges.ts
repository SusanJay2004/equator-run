import {offset} from '../math'
import {sites,type Habitat} from '../habitats'
import {seaSurface} from './coastline'

// Re-anchor both the subject (at) and the tripod (visitor). Their distance
// controls the lenses and the shutter score of each of the twelve poses.
function point(id:number,x:number,z:number,degrees:number,y:number,walk=y):Habitat{
 const h=sites[id],yaw=degrees*Math.PI/180
 const at={x,z,y,yaw}
 const d=(id===0?4:0)+Math.hypot(h.at.x-h.visitor.x,h.at.z-h.visitor.z)
 return {...h,at,visitor:{...offset(at,yaw,-d),yaw,y:walk}}
}
export const refuges=[
 point(0,287.024,-120.04,26.13,seaSurface+.341,.119),
 point(1,-848.39,423.53,131.48,.063),
 point(2,9416.38,-2377.02,197.526,.025),
 point(3,-329.67,-5971,92,4.025),
 point(4,804.12,-89.963,-11,seaSurface,.084),
 point(5,1282.741,540.352,26,.023)
]
