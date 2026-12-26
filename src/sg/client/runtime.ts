import {adapt,devicePreset} from '../adapter'
import {Optics,Fidelity,qualityTitles} from '../optics'
import {Island,Visit,goldenShoe} from '../island'
import {CityScene,ViewOptions} from '../cityScene'
import {Journal} from '../book'
import {Guidance} from '../guidance'
import {Trace} from '../life/trace'
import {poseTitle,titleLens,tableau} from '../titleLens'
import {detailTable} from '../screenDetail'
import {binary,islandData,paintSet,report} from '../media'
import {portraits} from '../facialMesh'
import {el,progress,soon} from './dom'

const hardware=(d:Optics,auto:boolean)=>{
 const m=navigator as Navigator&{deviceMemory?:number}
 const mobile=matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<930
 const saved=(m.deviceMemory||8)<=4||(m.hardwareConcurrency||8)<=4
 const gl=d.r.getContext()
 const type=auto&&gl.getExtension('WEBGL_debug_renderer_info')
 const preset=devicePreset(mobile,saved,type?String(gl.getParameter(type.UNMASKED_RENDERER_WEBGL)):'')
 return {...preset,uploadFleet:!mobile&&!saved}
}
export type Rate={fps:number;low:number;high:number;last:number;count:number}
export const baseRate=():Rate=>({fps:0,low:0,high:0,last:0,count:0})
export class Runtime{
 readonly rate=baseRate()
 private displayScale:number
 private auto:ReturnType<typeof devicePreset>
 private dirty=false
 private start=0
 private titleTime=0
 private cover=true
 private warm=0
 private staticFrames=0
 readonly navigation:Guidance
 readonly trace:Trace
 constructor(readonly book:Journal,readonly i:Island,readonly d:Optics,readonly v:CityScene,preset=hardware(d,book.visual.level===4)){
  this.auto=preset
  this.displayScale=preset.scale
  this.navigation=new Guidance(i)
  this.trace=new Trace(d,this.navigation)
 }
 private landingOnly=false
 static async create(book:Journal,initial?:Visit){
  const begin=performance.now()
  const view=el<HTMLCanvasElement>('view')
  if(!view.getContext('webgl2',{powerPreference:'high-performance',antialias:false,stencil:false,alpha:false}))throw Error('需要支持 WebGL 2 的浏览器。请启用硬件加速后重新载入。')
  if(!('DecompressionStream' in window))throw Error('浏览器不支持地图解压，请使用新版 Chrome、Edge、Safari 或 Firefox。')
  let loaded=0
  report((key,retry)=>{
   if(!retry)loaded++
   progress(3+Math.min(50,50*loaded/32),retry?'网络波动，正在重试 '+retry+'/2':key.startsWith('sg/')?'载入场景材质':'读取地形与道路')
  })
  const [a,paint,faces]=await Promise.all([islandData(),paintSet(),portraits(),binary('sg/distance.mesh').then(detailTable)])
  report()
  progress(55,'连接岛上道路')
  await soon()
  const i=new Island(a,book.profile)
  progress(62,'创建光照与水面')
  await soon()
  const d=new Optics(view,paint)
  const q=hardware(d,book.visual.level===4)
  d.resize(book.visual.level===4?q.q:book.visual.level as Fidelity,book.visual.resolution*(book.visual.level===4?q.scale:1))
  i.quality=d.quality
  const v=new CityScene(d,i,faces)
  v.landmarks.album=book.profile.river
  v.landmarks.prints=()=>({photos:book.profile.pictures,archive:book.run.vintage||0})
  const r=new Runtime(book,i,d,v,q)
  r.apply(false)
  progress(67,'准备实时光照')
  await soon()
  v.link()
  await v.arrive(initial?.point??tableau,(t,k,n)=>progress(69+t*16,n?'铺设街区  '+k+' / '+n:'建造地标'))
  if(initial){
   i.sky.setTime(book.visual.clock,book.visual.hour)
   i.sky.weather=book.visual.weather
  }
  if(initial&&i.visit(initial)){
   // A shared view can be 20 km away from Robinson Road. Give its
   // buildings and its actual lighting the first GPU warm-up instead.
   r.landingOnly=true
   i.active=book.run.actor
  }else{
   poseTitle(i)
   v.cast.portrait=1
  }
  progress(86,'预热着色器')
  await soon()
  await v.warm()
  if(q.uploadFleet)v.cars.upload()
  progress(93,'合成第一帧')
  await soon()
  if(!r.landingOnly)r.title(0)
  await soon()
  progress(100,'准备出发')
  r.start=performance.now()-begin
  return r
 }
 get loadedMs(){return Math.round(this.start)}
 get titleMode(){return this.cover}
 get metrics(){
  const {width,height,calls,tris}=this.d.stats
  return [(this.rate.fps||'…')+' FPS',width+'×'+height,qualityTitles[this.d.quality],Math.round(tris/1e3)+'k △',calls+' calls'].join('   ·   ')
 }
 markResize(){this.dirty=true;this.staticFrames=0}
 // Renderer resizes (including automatic LOD changes) must not
 // replace a shot's clock and weather with the exploration preset.
 apply(resize=true,forceWeather=false,resizeOnly=false){
  const {i,d,book:{visual:g}}=this
  d.saturation=g.saturation;d.exposure=g.exposure;d.temporal=g.taa
  this.v.fx.blood=g.blood;this.v.fx.reduced=g.reduced
  if(resize){
   const auto=g.level===4
   const scale=g.resolution*(auto?this.auto.scale:1)
   if(auto)this.displayScale=Math.max(this.displayScale,this.auto.scale)
   this.v.resize(auto?this.auto.q:g.level as Fidelity,scale,auto?g.resolution*this.displayScale:scale)
   this.dirty=false
  }
  if(!this.cover&&!resizeOnly){
   const sky=i.sky
   if(sky.mode!==g.clock||g.clock==='hold'&&sky.hour!==g.hour)sky.setTime(g.clock,g.hour)
   sky.weather=g.weather;sky.step(i.p,0,Date.now(),forceWeather)
  }
  this.staticFrames=0
 }
 ensureTitle(){
  if(!this.landingOnly)return
  this.landingOnly=false
  this.returnTitle()
 }
 title(dt:number){
  if(this.landingOnly){this.ensureTitle();return}
  const {d,i,v}=this
  if(this.dirty)this.apply(true,false,true)
  const reduced=this.book.visual.reduced
  if(reduced&&this.staticFrames>14)return
  this.staticFrames++
  if(!reduced)this.titleTime+=dt
  if(dt>0)i.advance(i.input,Math.min(dt,.05),false)
  v.render(dt,{pose:titleLens(i,d.camera.aspect,reduced?0:this.titleTime)})
 }
 returnTitle(){
  this.landingOnly=false
  this.cover=true
  this.i.active=0
  poseTitle(this.i);this.v.cast.portrait=1
  this.staticFrames=this.titleTime=0
  this.title(0)
 }
 visit(visit?:Visit){
  const {i,book}=this
  const q=book.run.last
  this.v.cast.portrait=0
  this.landingOnly=false;this.cover=false;i.active=book.run.actor
  i.follow.change(0)
  this.apply(this.dirty,true)
  if(visit&&!i.visit(visit)){
   return false
  }
  if(!visit){
   const ok=q&&i.visit({point:q,y:q.y,yaw:q.yaw,mode:q.mode,model:q.model})
   if(ok&&q){i.p.durability=q.hp;i.p.boost=q.boost}
   else if(!i.visit({point:goldenShoe,yaw:goldenShoe.yaw}))return false
  }
  this.restartRate()
  return true
 }
 restartRate(){
  Object.assign(this.rate,baseRate())
  this.warm=1.5
 }
 reflow(){if(this.dirty)this.apply(true,false,true)}
 render(dt:number,options:ViewOptions={}){
  if(this.dirty)this.apply(true,false,true)
  this.v.render(dt,options)
 }
 observe(now:number){
  const g=this.book.visual,r=this.rate
  if(!r.last){r.last=now;return}
  r.count++
  if(now-r.last<1050)return
  r.fps=Math.round(r.count*1000/(now-r.last));r.count=0;r.last=now
  if(g.level!==4)return
  if(this.warm>0){this.warm-=1;return}
  if(adapt(this.auto,r))this.markResize()
 }
}
