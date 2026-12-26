import {poseTitle,titleLens,type Shot} from '../../src/sg/titleLens'
import {Island,Visit} from '../../src/sg/island'
import {CityScene} from '../../src/sg/cityScene'
import {Optics} from '../../src/sg/optics'
import {islandData,paintSet,binary} from '../../src/sg/media'
import {detailTable} from '../../src/sg/screenDetail'
import {portraits} from '../../src/sg/facialMesh'
import {neutral,Input} from '../../src/motion'
const next=()=>new Promise<number>(r=>requestAnimationFrame(r))
const now=()=>Math.round(performance.now())
function timing(d:Optics){
 const gl=d.r.getContext() as any
 const methods:any={}
 let code=new WeakMap<object,string>()
 const assigned=new WeakMap<object,any[]>()
 const stats:Record<string,{ms:number,n:number,max:number}>={}
 const names=Object.getOwnPropertyNames(Object.getPrototypeOf(gl)).filter(k=>k!=='constructor'&&typeof gl[k]==='function')
 const tags=new Map<number,number>()
 for(const name of names){
  const real=methods[name]=gl[name]
  gl[name]=function(...args:any[]){
   if(name==='shaderSource')code.set(args[0],args[1])
   if(name==='attachShader'){
    const list=assigned.get(args[0])||[]
    list.push(args[1]);assigned.set(args[0],list)
   }
   const t=performance.now()
   const r=real.apply(this,args)
   const ms=performance.now()-t
   const s=stats[name]||={ms:0,n:0,max:0}
   s.n++;s.ms+=ms;s.max=Math.max(s.max,ms)
   if(ms>62){
    const sources=assigned.get(args[0])||[args[0]]
    const detail=sources.map(shader=>{
     const source=code.get(shader)||''
     return source.length+' '+source.slice(-142).replace(/\s+/g,' ')
    })
    console.log('Slow',now(),name,Math.round(ms),detail.join(' / '))
   }
   return r
  }
 }
 return ()=>{
  Object.assign(gl,methods)
  console.log('Cost',Object.keys(stats).sort((a,b)=>stats[b].ms-stats[a].ms).slice(0,17).map(k=>k+':'+Math.round(stats[k].ms)+'×'+stats[k].n).join(','))
 }
}
async function init(){
 const [island,textures,faces]=await Promise.all([islandData(),paintSet(),portraits(),binary('sg/distance.mesh').then(detailTable)])
 console.log('Media',now())
 const d=new Optics(document.querySelector('canvas')!,textures)
 const context=d.r.getContext(),model=context.getExtension('WEBGL_debug_renderer_info')
 console.log('Renderer',context.getParameter(model?.UNMASKED_RENDERER_WEBGL??context.RENDERER))
 d.resize(2,1)
 const i=new Island(island)
 console.log('World',now())
 i.sky.weather='after'
 i.sky.setTime('hold',17.89)
 const v=new CityScene(d,i,faces)
 const state=()=>{
  const p=i.p,prec=(x:number)=>+x.toFixed(3)
  return {mode:p.mode,model:p.model,lane:p.lane?.name,x:prec(p.x),y:prec(p.y),z:prec(p.z),yaw:prec(p.yaw),speed:prec(p.speed),
   car:i.traffic.cars.length,distant:v.highway.fleet.count,pax:i.crowd.people.length,hp:Math.round(p.durability),hidden:i.follow.hide,cam:d.camera.position.toArray().map(prec),
   q:d.quality,out:d.stats.width+'x'+d.stats.height,tris:d.stats.tris,calls:d.stats.calls,geo:d.r.info.memory.geometries}
 }
 console.log('Scene',now())
 i.visit({point:i.p,y:i.p.y,yaw:i.p.yaw})
 console.log('Stage',now())
 const shoot=async(n=15,controls:Partial<Input>={},ticks=0,animate=true)=>{
  const t=performance.now()
  const k={...neutral(),view:i.follow.yaw,...controls}
  for(let a=0;a<ticks;a++)i.advance(k,1/60)
  let cpu=0,draw=0,high=0
  for(let j=0;j<n;j++){
   await next()
   const t=performance.now()
   if(animate)i.advance(k,1/60)
   const t1=performance.now()
   v.render(1/60)
   cpu+=t1-t
   const t2=performance.now()
   draw+=t2-t1
   high=Math.max(high,t2-t)
  }
  await next()
  console.log('Frame '+now(),JSON.stringify({n,fps:(1000*n/(performance.now()-t)).toFixed(1),sim:(cpu/n).toFixed(2),draw:(draw/n).toFixed(2),max:high.toFixed(1),...state()}))
  return state()
 }
 const place=(x:number,z:number,yaw:number,mode='foot',model=0,y?:number)=>{
  const ok=i.visit({point:{x,z},yaw:yaw*Math.PI/180,mode,model,y} as Visit)
  console.log('Visit',ok,now())
  return ok
 }
 const sky=(hour:number,weather='after')=>{
  i.sky.weather=weather as typeof i.sky.weather
  i.sky.setTime('hold',hour)
  i.sky.step(i.p,0,Date.now(),true)
  d.invalidate()
 }
 const toggle=()=>{
  const result=i.toggle()
  console.log('Toggle',JSON.stringify(result))
  return result
 }
 const title=async(shot:Shot,n=23)=>{
  if(innerWidth>=1920&&d.quality!==3)d.resize(3,1,innerWidth,innerHeight,true)
  v.cast.portrait=1
  poseTitle(i,shot)
  for(let a=0;a<n;a++){
   await next()
   i.advance(neutral(),1/60,false)
   v.render(1/60,{pose:titleLens(i,d.camera.aspect,0,shot)})
  }
  console.log('Title',JSON.stringify(state()))
  await next()
 }
 ;(window as any).lab={d,i,v,title,shoot,state,place,sky,toggle}
 const end=location.hash.includes("times")?timing(d):undefined
 console.log("Queued",now())
 await v.warm()
 console.log("Compiled",now())
 await shoot(1)
 end?.()
 console.log('First frame',now())
 ;(window as any).loaded=true
}
void init()
