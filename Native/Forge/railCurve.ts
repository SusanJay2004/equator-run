/** Retain the original authored stage curves without replaying a scene
 * graph inside the game. Each track stores local rigid transforms with
 * an independent phase, radius and origin. A single mesh serves the train. */
import * as T from 'three'
import {capture} from '../Sim/capture'
import {encodeParcel} from './parcel'

type RailBatch={label:string,period:number,clock:boolean,radius:number,frames:number,bytes:Buffer,streams:Float32Array[]}
type Route=[string,number,number,number,boolean?]
export class RailArchive {
 readonly groups:RailBatch[]=[]
 capture(root:T.Object3D,tick:(time:number,hour:number)=>void,material:(m:T.Material)=>number){
  const chosen:T.Mesh[]=[]
  const sequences=new Map<string,{group:RailBatch,obj:T.Mesh}[]>()
  root.traverse(thing=>{
   const obj=thing as T.Mesh
   const recipe=obj.userData.route as Route|undefined
   if(!obj.isMesh||!recipe)return
   const [label,period,hz,radius,clock=false]=recipe
   const frames=Math.max(4,Math.ceil(period*hz))
   const mat=Array.isArray(obj.material)?obj.material[0]:obj.material
   const local=capture(obj.geometry,new T.Matrix4(),mat)
   const surface={batch:local,material:material(mat),layer:0,order:0,custom:true,range:Infinity}
   const bytes=encodeParcel({key:label,surfaces:[surface],bulbs:[],walls:[]})
   const count=(obj as T.InstancedMesh).isInstancedMesh?(obj as T.InstancedMesh).count:1
   if(frames>8192||!count||count>128)throw Error('Bad samples '+label+': '+count+' x '+frames)
   const streams=Array.from({length:count},()=>new Float32Array(10*frames))
   const group={label,period,clock,radius,frames,bytes,streams}
   const key=period+' '+frames+' '+clock
   let queue=sequences.get(key)
   if(!queue)sequences.set(key,queue=[])
   queue.push({group,obj})
   this.groups.push(group);chosen.push(obj)
  })
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3()
  for(const list of sequences.values()){
   const {period,clock,frames}=list[0].group
   for(let k=0;k<frames;k++){
    const t=period*k/frames
    tick(clock?0:t,clock?t:0)
    for(const {group:g,obj} of list){
     obj.updateWorldMatrix(true,false)
     const series=obj as T.InstancedMesh
     if(series.isInstancedMesh&&series.count!==g.streams.length)throw Error('Instance drift: '+g.label)
     for(let j=0;j<g.streams.length;j++){
      if(series.isInstancedMesh){series.getMatrixAt(j,m);m.premultiply(obj.matrixWorld)}
      else m.copy(obj.matrixWorld)
      m.decompose(p,q,s)
      q.normalize()
      if(!Number.isFinite(p.x+p.y+p.z+q.w+s.x+s.y+s.z)||Math.min(s.x,s.y,s.z)<=0)
       throw Error('Invalid transform at '+g.label+' '+t)
      g.streams[j].set([-100*p.z,100*p.x,100*p.y,q.z,-q.x,-q.y,q.w,s.z,s.x,s.y],k*10)
     }
    }
   }
  }
  return chosen
 }
 encode(){
  const intro=Buffer.alloc(8)
  intro.write('ERT6',0,'ascii')
  intro.writeUInt32LE(this.groups.length,4)
  const pieces:Buffer[]=[intro]
  for(const g of this.groups){
   const meta=Buffer.alloc(40)
   meta.write(g.label,0,15,'ascii')
   meta.writeUInt32LE(g.bytes.length,16)
   meta.writeFloatLE(g.period,20)
   meta.writeFloatLE(g.radius,24)
   meta.writeUInt32LE(g.frames,28)
   meta.writeUInt32LE(g.streams.length,32)
   meta.writeUInt32LE(+g.clock,36)
   pieces.push(meta,g.bytes,...g.streams.map(s=>Buffer.from(s.buffer)))
  }
  return Buffer.concat(pieces)
 }
}
