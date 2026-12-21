import * as T from 'three'
import {Display,SMALL} from './render'
import {type AnimalRig,maxJoints,PosePalette} from './animalRig'
import {type Beast,type Species,observe,sites} from './habitats'
import {mammal} from './mammals'
import {bird} from './birds'
import {monitor} from './lizard'
import {animalVS,animalFS} from './wildShader'
import {dist2} from './math'
import {habitatMesh} from './wildbank'
import {littleFisherman} from './riverFilm'
import {riverLevel} from './riverPlan'
import {TraceLayer} from './traces'
import {Flock} from './flock'
import type {World} from './world'
import type {Game} from './game'

const max=112,width=maxJoints*3+2
class Family{
 private rows=new T.InstancedBufferAttribute(new Float32Array(max),1)
 private mesh:T.Mesh<T.InstancedBufferGeometry>
 count=0
 readonly rig:AnimalRig
 constructor(display:Display,program:T.ShaderMaterial,kind:Species){
  const rig=this.rig=kind==='cat'||kind==='otter'?mammal(kind==='cat'):kind==='monitor'?monitor():bird(kind)
  const g=rig.plan.geometry()
  g.setAttribute('row',this.rows.setUsage(T.DynamicDrawUsage))
  const m=this.mesh=new T.Mesh(g,program)
  m.layers.set(SMALL);m.frustumCulled=false;m.visible=false
  display.scene.add(m)
 }
 put(row:number){this.rows.setX(this.count++,row)}
 end(){
  this.mesh.visible=this.count>0
  this.mesh.geometry.instanceCount=this.count
  if(this.count)this.rows.needsUpdate=true
  this.count=0
 }
}
export class Reserve{
 private rows=new Float32Array(width*max*4)
 private joints=new T.DataTexture(this.rows,width,max,T.RGBAFormat,T.FloatType)
 private groups=new Map<Species,Family>()
 private pose=new PosePalette()
 private program:T.ShaderMaterial
 private count=0
 private scenery=new Map<number,T.Mesh>()
 private marks:TraceLayer
 readonly flock:Flock
 constructor(private display:Display,world:World){
  this.flock=new Flock(world)
  this.marks=new TraceLayer(display)
  this.program=new T.ShaderMaterial({
   uniforms:{...display.uniforms,skinning:{value:this.joints}},
   side:T.DoubleSide,vertexShader:animalVS,fragmentShader:animalFS
  })
  this.program.allowOverride=false
 }
 private draw(q:Beast){
  if(this.count>=max)return
  let g=this.groups.get(q.kind)
  if(!g){g=new Family(this.display,this.program,q.kind);this.groups.set(q.kind,g)}
  const {plan,animate}=g.rig,r=this.pose
  const start=this.count*width*4,opts=start+maxJoints*12
  r.begin(plan,q);animate(r,q);r.write(plan,this.rows,start)
  this.rows[opts]=q.y;this.rows[opts+1]=q.size;this.rows[opts+2]=[1,.872,1.108,.979][q.variant%4]
  this.rows[opts+4]=Number(q.fish);this.rows[opts+5]=Number(q.fruit)
  g.put(this.count++)
 }
 update(time:number,g?:Game){
  const eye=this.display.camera.position
  this.count=0
  this.marks.start()
  const film=g?.cruise
  if(film&&film.reel===0&&film.clock>=22&&film.clock<34){
   for(let i=0;i<3;i++){
    const q=littleFisherman(film.clock,i)
    this.draw(q)
    if(q.y>riverLevel-.31)this.marks.mark(q.x,riverLevel+.018,q.z,q.yaw,1.331,2.171,.665,film.clock+i)
   }
  }
  const horn=!!g&&g.t<g.traffic.whistle
  for(const site of sites){
   const range=dist2(eye,site.at)+(eye.y-site.at.y)**2
   let props=this.scenery.get(site.id)
   if(props)props.visible=range<176**2
   else if(range<176**2){
    props=habitatMesh(site).mesh(this.display.mat)
    props.position.set(site.at.x,site.at.y,site.at.z);props.rotation.y=-site.at.yaw
    props.layers.set(SMALL)
    this.scenery.set(site.id,props);this.display.scene.add(props)
   }
   if(range>44**2)continue
   const group=g?.wild?.site===site?g.wild.group:observe(site,time,g?this.flock.alarm(site,g.p,time,horn):0)
   this.marks.activity(site,group)
   for(const q of group.creatures)this.draw(q)
  }
  if(g&&!g.wild&&g.hour>5.8&&g.hour<19.62&&g.rain<.797){
   const sound=this.flock.visit(eye,time,g.p,horn,(q,h)=>{
    this.draw(q)
    if(q.y<h+.239)this.marks.imprint(q,h,.477)
   })
   if(sound)g.sound('myna')
  }
  for(const g of this.groups.values())g.end()
  this.marks.finish()
  if(this.count)this.joints.needsUpdate=true
 }
}
