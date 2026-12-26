import * as T from 'three'
import {fullVertex} from '../../src/sg/film'
import {vehicleGlass} from '../../src/sg/rigidHistory'
import {Temporal} from '../../src/sg/temporal'

// A striped panel crosses a static background by three display pixels
// each frame. The stripes and depth are known, so the mean absolute
// difference from the current frame directly measures history leakage.
function measure(){
 const w=144,h=64
 const canvas=document.querySelector('canvas')!
 const r=new T.WebGLRenderer({canvas})
 if(!r.extensions.has('EXT_color_buffer_float'))throw Error('FP16 target missing')
 r.setSize(w,h)
 const resolve=new Temporal(),cam=new T.PerspectiveCamera(90,w/h,.5,101)
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h)})
 const u={tag:{value:1},origin:{value:0},spark:{value:0}}
 const paint=new T.ShaderMaterial({
  vertexShader:fullVertex,
  fragmentShader:`uniform float tag,origin;
  void main(){
   float x=floor(gl_FragCoord.x)-origin;
   bool part=x>=0.&&x<61.;
   float stripe=part?step(1.5,mod(x,4.)):.13;
   gl_FragColor=vec4(vec3(stripe),part?tag:1.);
   gl_FragDepth=part?.5:.713;
  }`,uniforms:u
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),paint)
 quad.frustumCulled=false
 const object={},sample=new Uint16Array(w*4),metrics:number[]=[]
 for(const corrected of [false,true]){
  resolve.reset()
  let error=0,n=0
  for(let frame=0;frame<17;frame++){
   const d=3*frame
   const depth=1/(.5/cam.near+.5/cam.far)
   const position=new T.Matrix4().makeTranslation(d*2*depth/h,0,-depth)
   resolve.rigid?.begin()
   u.tag.value=corrected&&resolve.rigid?resolve.rigid.mark(object,position):1
   u.origin.value=d+16
   resolve.begin(cam,target)
   quad.material=paint;r.setRenderTarget(target);r.render(quad,ortho)
   const result=resolve.resolve(r,cam,target,quad,ortho)
   if(frame>3){
    r.readRenderTargetPixels(result,0,32,w,1,sample)
    for(let x=4;x<57;x++){
     const actual=T.DataUtils.fromHalfFloat(sample[(x+d+16)*4])
     error+=Math.abs(actual-Number(x%4>1))
     n++
    }
   }
  }
  metrics.push(error/n)
 }
 // A pane can slide over a moving or parked object. It does not own the
 // sampled depth, so neither the background's velocity nor a simple alpha
 // blend of two transform IDs points to a valid history sample.
 const surface=new T.ShaderMaterial({
  vertexShader:fullVertex,
  fragmentShader:`
  void main(){
   float tint=.22+.43*step(1.5,mod(floor(gl_FragCoord.x),4.));
   gl_FragColor=vec4(tint*.67,tint*.79,tint,1.);
   gl_FragDepth=.713;
  }`,uniforms:u
 })
 const direct=new Uint16Array(w*4)
 for(const fixed of [false,true]){
  const pane=new T.ShaderMaterial({
   vertexShader:fullVertex,uniforms:u,depthWrite:false,transparent:true,
   ...(fixed?vehicleGlass:{}),
   fragmentShader:`uniform float origin,spark;
    void main(){
     float x=floor(gl_FragCoord.x)-origin;
     if(x<0.||x>=61.)discard;
     vec3 col=mix(vec3(.037,.15,.09),vec3(.77,.844,.958),step(1.5,mod(x,4.)));
     gl_FragColor=vec4(col+spark,.416);
     gl_FragDepth=.5;
    }`
  })
  resolve.reset()
  let glass=0,trail=0,n=0,t=0
  for(let frame=0;frame<17;frame++){
   const x0=u.origin.value=16+frame*3
   resolve.rigid.begin()
   resolve.begin(cam,target)
   quad.material=surface;r.setRenderTarget(target);r.render(quad,ortho)
   quad.material=pane;r.autoClear=false;r.render(quad,ortho);r.autoClear=true
   if(frame>3)r.readRenderTargetPixels(target,0,32,w,1,direct)
   const result=resolve.resolve(r,cam,target,quad,ortho)
   if(frame>3){
    r.readRenderTargetPixels(result,0,32,w,1,sample)
    for(let x=-3;x<61;x++)for(let channel=0;channel<3;channel++){
     const i=(x+x0)*4+channel
     const raw=T.DataUtils.fromHalfFloat(direct[i])
     const err=Math.abs(T.DataUtils.fromHalfFloat(sample[i])-raw)
     if(x<0){trail+=err;t++}
     else{glass+=err;n++}
    }
   }
  }
  metrics.push(glass/n,trail/t)
  // A stationary view still needs subpixel antialiasing. Inject a small
  // alternating signal and compare it with the colour of the adjacent frame.
  u.origin.value=20
  resolve.reset()
  let shimmer=0,rawShift=0
  const past=new Float32Array(50),reference=new Float32Array(50)
  for(let frame=0;frame<18;frame++){
   u.spark.value=frame%2?.033:-.033
   resolve.rigid.begin()
   resolve.begin(cam,target)
   quad.material=surface;r.setRenderTarget(target);r.render(quad,ortho)
   quad.material=pane;r.autoClear=false;r.render(quad,ortho);r.autoClear=true
   r.readRenderTargetPixels(target,0,32,w,1,direct)
   const result=resolve.resolve(r,cam,target,quad,ortho)
   r.readRenderTargetPixels(result,0,32,w,1,sample)
   for(let x=0;x<50;x++){
    const raw=T.DataUtils.fromHalfFloat(direct[(x+24)*4+1])
    const colour=T.DataUtils.fromHalfFloat(sample[(x+24)*4+1])
    if(frame>5){rawShift+=Math.abs(raw-reference[x]);shimmer+=Math.abs(colour-past[x])}
    past[x]=colour;reference[x]=raw
   }
  }
  u.spark.value=0
  if(fixed)metrics.push(shimmer/rawShift)
  pane.dispose()
 }
 surface.dispose()
 target.dispose();quad.geometry.dispose();paint.dispose();resolve.dispose();r.dispose()
 return metrics
}
;(window as any).motionReport=measure()
