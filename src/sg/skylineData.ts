/** Local roof references in metres. Keep the upstream polygons and
 * building parts intact. A few heights in the source encode the highest
 * building in the complex rather than this particular roof. */
import {louvers,agency,shaft,podium,crest,gallery,storey} from './robinsonPlan'
const roofs=new Map<number,number>([
 // CTBUH on 77's main roof. Its low blocks and the neighbour's lobby
 // use the occupied levels in the design record, with estimated slabs.
 [shaft,crest],[agency,podium],[louvers,gallery+14*storey],
 // Marina Bay Financial Centre. CTBUH complex 163. Tower III is composed
 // of four adjoining plates, each with a different plant room.
 [116905040,186.1],[116905042,245],[509003529,240],[116905045,222],
 // Clifford Pier and Change Alley. Avoid extruding a zero-height parent
 // around an existing gabled roof and the elevated revolving restaurant.
 [99348745,8.64],[986973996,3.92],[986973998,23],
 // CTBUH architectural height of Oasia Downtown including the bower.
 [393100847,190.9],
 // Small waterfront service pavilions with single-storey roofs.
 [182819156,4.801],[1097416995,4.692],
])
export const roofElevation=(id:number,raw:number)=>roofs.get(id)??raw
