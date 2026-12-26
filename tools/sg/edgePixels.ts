import * as T from 'three'
import {finalGrade,fullVertex} from '../../src/sg/film'

// A diagnostic strip of road paint, trim and reflective glass at both
// handednesses. Pixel coverage is the analytic integral over a square:
// projection on the edge normal gives the sum of two uniform variables.
function coverage(x:number,u:number,v:number){
 const a=Math.max(Math.abs(u),Math.abs(v))
 const b=Math.min(Math.abs(u),Math.abs(v))
 const t=(a+b)*.5-Math.abs(x)
 if(t<=0)return x>0?1:0
 const c=t>=b?(t-b*.5)/a:(t*t)/(2*a*b)
 return x>0?1-c:c
}
export function edges(){
 const cell=48
 const angles=[0,9,19,29,37,45,56,71,81,90,106,119,135,144,153,169],stripes=[0,2.2,.97]
 const w=cell*angles.length,h=cell*stripes.length
 const r=new T.WebGLRenderer({canvas:document.querySelector('canvas')!})
 r.setSize(w,h)
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const data=new Uint8Array(w*h*4)
 const source=new T.DataTexture(data,w,h)
 source.magFilter=source.minFilter=T.LinearFilter
 const material=new T.ShaderMaterial({
  uniforms:{source:{value:source},sharpness:{value:.023},invSize:{value:new T.Vector2(1/w,1/h)}},
  vertexShader:fullVertex,
  fragmentShader:`
   uniform float sharpness;
   uniform vec2 invSize;
   uniform sampler2D source;
   varying vec2 vUv;
   ${finalGrade.slice(finalGrade.indexOf('float luma('),finalGrade.indexOf('vec3 curve('))}
   void main(){
    vec3 c=texture2D(source,vUv).rgb;
    gl_FragColor=vec4(edges(vUv,c),1.);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false})
 const pixels=new Uint8Array(data.length)
 const rows=[]
 for(const temporal of [false,true]){
  material.uniforms.sharpness.value=temporal?.068:.023
  const groups=Array.from({length:4},()=>({n:0,err:0,base:0,shake:0,rawShake:0,flat:0}))
  const prev=new Float32Array(w*h),original=new Float32Array(w*h)
  for(let frame=0;frame<17;frame++){
   const refs:Array<[number,number,number,number]>=[]
   for(const [i,angle] of angles.entries()){
    const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
    for(const [j,width] of stripes.entries()){
     const id=j>0?j+1:angle%90===0?0:1
     for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
      const k=(j*cell+y)*w+i*cell+x
      const d=(x-cell*.5+.5)*u+(y-cell*.5+.5)*v-(frame-8)*.113+.017
      const exact=coverage(d,u,v)-(width?coverage(d-width,u,v):0)
      const raw=temporal?exact:Number(d>=0&&(width===0||d<width))
      const c=Math.round(13+222*raw)
      data[k*4]=data[k*4+1]=data[k*4+2]=c;data[k*4+3]=255
      if(x>4&&y>4&&x<cell-5&&y<cell-5&&Math.abs(d-width*.5)<width*.5+2)
       refs.push([id,k,exact,d])
     }
    }
   }
   source.needsUpdate=true;r.setRenderTarget(target);r.render(quad,camera)
   r.readRenderTargetPixels(target,0,0,w,h,pixels)
   for(const [id,k,truth,d] of refs){
    const c=(pixels[k*4]-13)/222
    const err=c-truth,base=(data[k*4]-13)/222-truth
    const m=groups[id]
    m.n++
    m.err+=err**2;m.base+=base**2
    if(id===1&&Math.abs(d)>.72)m.flat+=Math.abs(err)
    if(frame){m.shake+=(err-prev[k])**2;m.rawShake+=(base-original[k])**2}
    prev[k]=err;original[k]=base
   }
  }
  rows.push(groups.map(m=>{
   const rms=(q:number)=>+Math.sqrt(q/m.n).toFixed(5)
   return {error:rms(m.err),raw:rms(m.base),delta:rms(m.shake),rawDelta:rms(m.rawShake),bleed:+(m.flat/m.n).toFixed(6)}
  }))
 }
 source.dispose();target.dispose();material.dispose();quad.geometry.dispose();r.dispose()
 return rows
}
;(window as any).gradeReport=edges()
