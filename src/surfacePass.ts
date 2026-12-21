import type {BufferGeometry} from 'three'
import {S} from './geometry'

// The city uses three small fragment programs. The camera, pass, lighting
// and vertex transform are shared. An ID has one program for the whole run.
// The default matte response is identical in all three.
export const streetPass=0,shorePass=1,detailPass=2
export const surfacePass=new Uint8Array(256)
for(const id of [S.sea,S.shallows,S.beach,S.swell,S.pool,S.forest,S.sand])surfacePass[id]=shorePass
for(const id of [S.festival,S.quay,S.celadon,S.ivory,S.workfloor,S.screenWrap,S.dome,S.majolica,S.parlour,
 S.sleeve,S.musicWall,S.danceFloor,S.volt,S.membrane,S.prism,S.blinds,S.grille,S.fanlight,S.theatre,S.ricepaper,S.marine,S.porthole,S.onyx,S.floorLight])surfacePass[id]=detailPass

export const mixedPass=-1
// All three corners of a face use the same surface. Partition indices only
// on mixed meshes. A pure mesh keeps its original order and single draw,
// and a mixed mesh still shares one vertex buffer and one culling volume.
export function groupSurfaces(g:BufferGeometry):number{
 if(g.groups.length)return mixedPass
 const index=g.index,tag=g.getAttribute('surface')
 if(!index||!tag||!index.count)return streetPass
 const a=index.array
 let plain=0,street=0,shore=0,detail=0
 for(let i=0;i<a.length;i+=3){
  const id=tag.getX(a[i])
  if(id===S.matte){plain+=3;continue}
  const k=surfacePass[id]
  if(k===shorePass)shore+=3
  else if(k===detailPass)detail+=3
  else street+=3
 }
 if(!shore&&!detail)return streetPass
 if(!street&&!detail)return shorePass
 if(!street&&!shore)return detailPass
 const fallback=street?streetPass:shorePass
 if(street)street+=plain
 else shore+=plain
 const cursor=[0,street,street+shore]
 const sorted=a instanceof Uint16Array?new Uint16Array(a.length):new Uint32Array(a.length)
 for(let i=0;i<a.length;i+=3){
  const id=tag.getX(a[i])
  const k=id===S.matte?fallback:surfacePass[id]
  const j=cursor[k]
  sorted[j]=a[i];sorted[j+1]=a[i+1];sorted[j+2]=a[i+2]
  cursor[k]+=3
 }
 a.set(sorted)
 index.needsUpdate=true
 if(street)g.addGroup(0,street,streetPass)
 if(shore)g.addGroup(street,shore,shorePass)
 if(detail)g.addGroup(street+shore,detail,detailPass)
 return mixedPass
}
