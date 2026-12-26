// Run both temporal resolves from the very same city colour/depth buffers.
// The comparison removes vehicle motion tags and pane rejection only.
// Their history textures must be independent, including the warmup.
import assert from 'node:assert/strict'
import {run} from './harness.mjs'

const label=process.argv[2]||'passing'
const scenes=[
 {name:'clear',model:2,tone:0x0d315b,hour:16.5,direction:1,metres:7.45,speed:0},
 {name:'rain',model:5,tone:0xeda81a,hour:21,direction:-1,metres:8.12,speed:0},
 {name:'clear',model:14,tone:0xfbfaff,hour:16.5,direction:-1,metres:8.8,speed:6},
 {name:'rain',model:4,tone:0xd81d1e,hour:21,direction:1,metres:8.9,speed:6}
]
await run('tools/sg/clapper.ts',async(page,shot)=>{
 await page.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:150000})
 const results=[]
 for(const scene of scenes){
  await page.evaluate(async s=>{
   const {T,d,stills,update,roadbed}=window.lab
   const yaw=31.8,rad=yaw*Math.PI/180
   await window.view(-412.46,887.1,1.535,yaw,-3.5,s.hour,s.name,2,60,0,130+s.model,s.direction*90,s.metres,s.tone)
   if(!d.rigid||stills.length!==1)throw Error('Expected temporal pass with one street vehicle')
   const car=stills[0],base={...car},eye=d.camera.position.clone()
   const r=d.r,h=d.history,city=d.colour,now=h.material,quad=d.fullscreen
   const {width:w,height:z}=city
   const prev=now.uniforms
   const baseline=now.fragmentShader.replace('bool pane=sampleNow.a<-.001;','bool pane=false;')
    .replace('bool car=sampleNow.a>1.001;','bool car=false;')
   if(!baseline.includes('bool pane=false;')||!baseline.includes('bool car=false;'))throw Error('Temporal shader changed')
   const material=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:now.vertexShader,fragmentShader,depthTest:false,depthWrite:false,uniforms})
   const camera=material(baseline,{...prev,history:{value:null}})
   let from=h.a.clone(),to=h.a.clone()
   const diff=new T.WebGLRenderTarget(w,z,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})
   const work={currentFrame:{value:city.texture},cameraFrame:{value:null},correctedFrame:{value:null}}
   // Fixed, bounded mapping of pre-bloom HDR colour. Use only a single
   // pixel's neighbours to separate gradients from relatively flat patches.
   const compare=material(`
    uniform sampler2D currentFrame,cameraFrame,correctedFrame;
    vec3 displayRGB(vec3 rgb){
     vec3 a=clamp(rgb,vec3(0.),vec3(18.));
     return sqrt(a/(a+1.));
    }
    float delta(vec3 a,vec3 b){return dot(abs(a-b),vec3(1./3.));}
    float gradient(ivec2 p,vec3 a){return delta(displayRGB(texelFetch(currentFrame,p,0).rgb),a);}
    void main(){
     ivec2 p=ivec2(gl_FragCoord.xy);
     vec4 raw=texelFetch(currentFrame,p,0);
     vec3 a=displayRGB(raw.rgb);
     float b=delta(displayRGB(texelFetch(cameraFrame,p,0).rgb),a);
     float c=delta(displayRGB(texelFetch(correctedFrame,p,0).rgb),a);
     float mask=raw.a<-.001?2.:(raw.a>1.001?1.:0.);
     float k=max(max(gradient(p+ivec2(1,0),a),gradient(p-ivec2(1,0),a)),
                 max(gradient(p+ivec2(0,1),a),gradient(p-ivec2(0,1),a)));
     gl_FragColor=vec4(mask,b,c,k);
    }
   `,work)
   const l=Math.floor(w*.06),bottom=Math.floor(z*.225),width=w-l*2,height=Math.floor(z*.53)
   const pixels=new Float32Array(width*height*4),mask=new Uint8Array(width*height)
   const metrics={}
   for(const key of ['body','window','clearedWindow','clearedBody','smoothBody','smoothWindow','smoothClearedWindow']){
    metrics[key]={pixels:0,camera:0,current:0}
   }
   const add=(key,b,c)=>{
    const q=metrics[key]
    q.pixels++;q.camera+=b;q.current+=c
   }
   const blit=(mat,target)=>{
    quad.material=mat;r.setRenderTarget(target)
    r.render(quad,d.screenCam)
   }
   const step=frame=>{
    const length=(frame-21.5)*.18,advance=(frame-21.5)*s.speed/60
    d.camera.position.set(eye.x+Math.sin(rad)*advance,eye.y,eye.z-Math.cos(rad)*advance)
    car.x=base.x+s.direction*Math.cos(rad)*length
    car.z=base.z+s.direction*Math.sin(rad)*length
    car.y=roadbed.floor(car.x,car.z,base.y)
    car.wheel=base.wheel+length/.33;car.speed=10.8;car.brake=0
    d.time+=1/60
    update()
    const keep=quad.material,output=r.getRenderTarget()
    if(prev.vehicles.value!==1&&frame>0)throw Error('Expected one vehicle transform, got '+prev.vehicles.value)
    camera.uniforms.history.value=from.texture
    blit(camera,to)
    work.cameraFrame.value=to.texture
    work.correctedFrame.value=h.a.texture
    blit(compare,diff)
    r.readRenderTargetPixels(diff,l,bottom,width,height,pixels)
    r.setRenderTarget(output);quad.material=keep
    const swap=from;from=to;to=swap
    for(let i=0,j=0;i<pixels.length;i+=4,j++){
     const was=mask[j],tag=mask[j]=pixels[i]
     if(frame<2)continue
     const before=pixels[i+1],after=pixels[i+2],smooth=pixels[i+3]<.05
     if(tag===1){
      add('body',before,after)
      if(smooth)add('smoothBody',before,after)
     }
     if(tag===2){
      add('window',before,after)
      if(smooth)add('smoothWindow',before,after)
     }
     if(was===2&&tag!==2){
      add('clearedWindow',before,after)
      if(smooth)add('smoothClearedWindow',before,after)
     }
     if(was===1&&tag===0)add('clearedBody',before,after)
    }
   }
   d.invalidate()
   window.testPass={
    run(first,last){for(let i=first;i<=last;i++)step(i)},
    finish(){
     for(const obj of [camera,compare,from,to,diff])obj.dispose()
     for(const q of Object.values(metrics)){
      q.camera/=q.pixels;q.current/=q.pixels
     }
     return {weather:s.name,model:s.model,cameraSpeed:s.speed,frames:42,metrics}
    }
   }
  },scene)
  for(const [first,last] of [[-6,1],[2,11],[12,21],[22,32],[33,43]]){
   await page.evaluate(([a,b])=>testPass.run(a,b),[first,last])
   if(last===21)await shot(scene.name+(scene.speed?'-moving':''))
  }
  const report=await page.evaluate(()=>testPass.finish())
  console.log('Street comparison',JSON.stringify(report))
  const q=report.metrics
  for(const [k,t] of Object.entries(q)){
   assert.ok(t.pixels>1000&&Number.isFinite(t.camera)&&Number.isFinite(t.current),k+' valid samples')
  }
  // A current-frame sample is a measure of persistence, not ground truth
  // for edge antialiasing. Require improvement on the moving geometry and
  // panes. Track the newly visible background separately in the report.
  assert.ok(q.body.current<q.body.camera,'body persistence')
  assert.ok(q.window.current<q.window.camera,'window persistence')
  results.push(report)
 }
 console.log('Passing traffic '+JSON.stringify(results))
},1024,576,label)
