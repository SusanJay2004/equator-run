/** Local roof references in metres. Keep the upstream polygons and
 * building parts intact. A few heights in the source encode the highest
 * building in the complex rather than this particular roof. */
const roofs=new Map<number,number>([
 // Marina Bay Financial Centre. CTBUH complex 163. Tower III is composed
 // of four adjoining plates, each with a different plant room.
 [116905040,186.1],[116905042,245],[509003529,240],[116905045,222],
 // Clifford Pier and Change Alley. Avoid extruding a zero-height parent
 // around an existing gabled roof and the elevated revolving restaurant.
 [99348745,8.64],[986973996,3.92],
])
export const roofElevation=(id:number,raw:number)=>roofs.get(id)??raw
