import {Mesh,Raycaster} from 'three'
import {L,type Optics} from '../../src/sg/optics'
import '../../src/sg/client/main'
import {doorAt,doorApproach,doorsAround,placeOf} from '../../src/sg/doorways'
import {clearLanding} from '../../src/sg/street/guide'
;(window as any).survey={doorAt,doorApproach,doorsAround,placeOf,clearLanding}

// Browser-only diagnostics. Avoid instanced atlas draws: their offsets
// are resolved in the vertex program rather than the CPU mesh.
;(window as any).sight=(d:Optics,max=150)=>{
 const cast=new Raycaster()
 cast.layers.enableAll()
 cast.near=d.camera.near;cast.far=max
 cast.setFromCamera({x:0,y:0} as any,d.camera)
 const list:Mesh[]=[]
 d.scene.traverseVisible(o=>{
  if(o instanceof Mesh&&!(o as any).isInstancedMesh&&!o.geometry.isInstancedBufferGeometry&&!o.layers.isEnabled(L.onlyShadow))list.push(o)
 })
 const fix=(n:number)=>+n.toFixed(3)
 return cast.intersectObjects(list,false).slice(0,8).map(e=>{
  const o=e.object as Mesh
  return [o.id,o.layers.mask,o.geometry.attributes.position.count,o.geometry.attributes.surface?.getX(e.face!.a),fix(e.distance),...e.point.toArray().map(fix),...e.face!.normal.toArray().map(fix)]
 })
}
