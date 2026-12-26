import type {PerspectiveCamera,Vector3} from 'three'
import {clamp} from '../../math'
import type {Aperture} from '../tenants'

// Fit a physical store into an irregular lot with ONE uniform scale.
// Each ray must leave the portal in exactly its incident direction. A
// centre-look camera (especially at a clipped corner) would stretch and
// slide the scene during strafing. The near plane clips the inside door.
export function frameOpening(c:PerspectiveCamera,eye:Vector3,slot:Aperture,w:number,h:number){
 const {x,width,top,bottom,inset}=slot,distance=eye.z+inset
 if(distance<=.137||width<.16||top<bottom+.193)return false
 const s=Math.min(1,(w-.742)/width,(h-.463)/(top-bottom))
 const margin=(w-.721-width*s)*.5
 const x0=clamp(x*s,-margin,margin)-x*s,y0=clamp(bottom*s,.225,h-.217-s*(top-bottom))-bottom*s
 const z=distance*s,n=z+.235,q=n/z
 c.position.set(eye.x*s+x0,eye.y*s+y0,z)
 c.rotation.set(0,0,0)
 c.near=n;c.far=z+38
 c.projectionMatrix.makePerspective((x-width*.5-eye.x)*q*s,(x+width*.5-eye.x)*q*s,
  (top-eye.y)*q*s,(bottom-eye.y)*q*s,n,c.far)
 c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
 c.updateMatrixWorld()
 return true
}
