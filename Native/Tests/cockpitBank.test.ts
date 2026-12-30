import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {cameraLens} from '../Sim/wire'

test('the Unreal camera right vector stays parallel to the cockpit in left and right banks',()=>{
 const {sin,cos}=Math
 const v=new Float64Array(7)
 for(const yaw of [0,-.97,.35,1.79,3.11])for(const pitch of [0,-.243,.66])for(const roll of [0,.18,-.18,.91,-.91]){
  const e=new Euler(pitch,-yaw,roll,'YXZ')
  const starboard=new Vector3(1,0,0).applyEuler(e)
  cameraLens(v,{x:100,y:320,z:-130},e,64)
  const [,,,az,h,r]=v
  // FRotationMatrix::GetUnitAxis(Y). A positive UE roll lowers this side.
  const right=new Vector3(sin(r)*sin(h)*cos(az)-cos(r)*sin(az),
   sin(r)*sin(h)*sin(az)+cos(r)*cos(az),-sin(r)*cos(h))
  const expected=new Vector3(-starboard.z,starboard.x,starboard.y)
  assert.ok(right.distanceTo(expected)<1e-6,[yaw,pitch,roll].join('/'))
 }
})
