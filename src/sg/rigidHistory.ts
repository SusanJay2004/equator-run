import * as T from 'three'

// Keep ordinary source-over colour. On a floating point target, write
// negative opacity only to alpha. The pane has no depth of its own, so
// a linear combination of the two opaque motion tags would be meaningless.
export const vehicleGlass={
 blending:T.CustomBlending,blendEquation:T.AddEquation,
 blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
 blendEquationAlpha:T.ReverseSubtractEquation,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor
} as const
const capacity=160
interface Seen{pose:T.Matrix4;frame:number;code:number;geometry:number}

// One FP32 matrix per moving rigid instance. Construct in double precision
// on the CPU, especially important around the airport, ~18 km from origin.
// The otherwise unused opaque FP16 alpha channel carries a small exact
// row tag. Background pixels continue to use only camera reprojection.
export class RigidHistory{
 private frame=0
 private count=0
 private poses=new WeakMap<object,Seen>()
 private deltas=Array.from({length:capacity},()=>new T.Matrix4())
 private product=new T.Matrix4()
 private pixels=new Float32Array(capacity*16)
 readonly table=new T.DataTexture(this.pixels,4,capacity,T.RGBAFormat,T.FloatType)
 begin(){
  this.frame++;this.count=0
 }
 mark(key:object,pose:T.Matrix4,geometry=0){
  const known=this.poses.get(key)
  if(!known){
   this.poses.set(key,{pose:pose.clone(),frame:this.frame,code:2,geometry})
   return 2
  }
  if(known.frame===this.frame)return known.code
  let tag=2
  // A different mesh can cover pixels that used to be background, even
  // when its chassis transform has not moved. Reject just this one frame.
  if(known.frame===this.frame-1&&geometry===known.geometry){
   if(pose.equals(known.pose))tag=1
   else if(this.count<capacity){
    const slot=this.count++
    this.deltas[slot].copy(pose).invert().premultiply(known.pose)
    // Non-integer offset catches alpha covered by transparent surfaces.
    tag=2.03125+slot*.125
   }
  }
  known.pose.copy(pose);known.frame=this.frame
  known.geometry=geometry;known.code=tag
  return tag
 }
 upload(previous:T.Matrix4,inverse:T.Matrix4){
  for(let i=0;i<this.count;i++){
   this.product.multiplyMatrices(previous,this.deltas[i]).multiply(inverse)
   this.product.toArray(this.pixels,i*16)
  }
  if(this.count)this.table.needsUpdate=true
  return this.count
 }
 reset(){this.begin();this.frame++}
 dispose(){this.table.dispose()}
}
