import * as T from 'three'
import {Batch,S} from './geometry'
import {Display,DETAIL} from './render'
import {abs,floor} from './math'
import {halfGauge,stations} from './rail'

const gray=0x7d7d78,black=0x171924,steel=0x899097
const sides=[-1,1]
function bed(){
 const b=new Batch()
 for(const s of sides){
  const z=halfGauge*s
  b.box(0,14.917,z+1.524*s,26.28,.279,.343,0x565d67,S.railSteel)
  b.box(0,15.033,z+1.526*s,26.28,.128,.374,0xe5b65d,S.enamel)
  b.box(0,14.963,z-s*1.624,26.26,.314,.49,0x62665e,S.railSteel)
  b.box(0,15.123,z-s*1.624,26.26,.113,.506,0x83898c,S.grate)
  for(const k of sides)b.box(0,14.943,z+.78*k,26.26,.042,.103,0xb7c2cc,S.railSteel)
  for(let i=-18;i<=18;i++){
   const x=i*.71
   b.box(x,14.778,z,.243,.079,2.246,0x666562,S.concrete)
   for(const k of sides){
    b.box(x,14.827,z+.78*k,.202,.049,.39,0x424551,S.railSteel)
    b.box(x,14.865,z+.78*k,.087,.043,.321,0x854731)
   }
   if(i%6===0)b.box(x,14.886,z+1.312*s,.113,.198,.323,black)
  }
 }
 return b
}
function section(b:Batch,x:number,z:number,s:number,seed:number){
 b.place(x,0,z,0,()=>{
  b.box(0,15.23,0,.421,.549,.421,black)
  b.cyl(0,16.054,0,.072,1.898,steel,S.railSteel,8)
  b.box(0,17.149,0,.258,1.697,.531,black)
  b.box(-.05*s,17.066,0,.232,1.51,.441,0x2d3232,S.enamel)
  for(let k=-1;k<=1;k++){
   const y=17.101+k*.411
   b.tube([-.164*s,y,0],[-.253*s,y,0],.17,black,S.enamel,8)
   b.tube([-.252*s,y,0],[-.274*s,y,0],.129,k===-1?0x50fa97:k===0&&seed%4===2?0xffad27:0x2c3539,k===-1||k===0&&seed%4===2?S.neon:S.railSteel,8)
   b.box(-.334*s,y+.184,0,.344,.033,.363,black)
  }
  b.box(0,16.06,0,.11,.318,.373,0xefe6d5,S.enamel)
 })
}
export class Track{
 private slab:T.InstancedMesh
 private matrix=new T.Matrix4()
 constructor(private d:Display){
  const m=this.slab=new T.InstancedMesh(bed().geometry(true),d.mat,20)
  m.frustumCulled=false;m.layers.set(DETAIL);d.scene.add(m)
  for(const [i,a] of stations.entries()){
   const b=new Batch()
   for(const dir of sides)for(const j of [-1,1]){
    const x=a.cx+dir*j*47.6
    section(b,x,a.cz-dir*4.253,dir,i)
    b.box(x+4.7,15.431,a.cz-dir*4.163,2.051,1.271,.617,gray,S.railSteel)
    b.box(x+4.7,16.128,a.cz-dir*4.163,2.138,.091,.705,0xa5afb3,S.railSteel)
    for(let i=0;i<5;i++){
     const f=x+1.15+i*1.2
     b.box(f,15.536,a.cz-dir*4.429,.062,1.297,.071,steel,S.railSteel)
    }
    b.box(x+3.564,16.194,a.cz-dir*4.429,5.1,.058,.067,steel,S.railSteel)
   }
   const m=b.mesh(d.mat,true)
   m.layers.set(DETAIL);d.scene.add(m)
  }
 }
 update(){
  const eye=this.d.camera.position,m=this.slab,r=this.d.quality?8:4
  m.count=0
  for(const z of [-290,670]){
   if(abs(eye.z-z)>92||eye.y<9||eye.y>96)continue
   const j=floor(eye.x/26.27)
   for(let k=j-r;k<=j+r;k++){
    const x=k*26.27
    if(x< -914||x>984)continue
    m.setMatrixAt(m.count++,this.matrix.makeTranslation(x,0,z))
   }
  }
  m.visible=m.count>0;m.instanceMatrix.needsUpdate=true
 }
}
