import * as T from 'three'
import {Batch,S} from './geometry'
import type {Activity} from './promenade'
import {cos,sin,smooth} from './math'
import {reachTo} from './reach'
import {Display,PASSERS} from './render'

const ink=0x101c24,milk=0xfff2cf,gilt=0xe1a051
function phone(){
 const b=new Batch()
 b.box(0,0,0,.079,.16,.016,0x393a44,S.paint)
 b.box(0,0,.009,.072,.149,.004,0x518de4,S.strip)
 b.box(0,.038,.012,.052,.021,.002,0x9de8d9,S.strip)
 b.box(.01,.006,.012,.039,.016,.002,0xf9ebbe,S.strip)
 b.box(-.014,-.019,.012,.032,.014,.002,0x80efff,S.strip)
 b.box(0,-.051,.012,.063,.016,.002,0xf3f3e4,S.strip)
 b.box(.016,.052,-.009,.034,.042,.008,ink,S.rubber)
 for(const u of [-1,1])b.tube([.016,.052+u*.01,-.01],[.016,.052+u*.01,-.015],.007,0x649ae6,S.chrome,7)
 return b
}
function camera(){
 const b=new Batch()
 b.box(0,.022,0,.186,.103,.072,ink,S.rubber)
 b.box(0,.063,0,.179,.024,.071,0xc1cacc,S.chrome)
 b.box(.074,.022,-.039,.034,.082,.03,ink,S.rubber)
 b.box(0,.082,0,.064,.022,.045,ink)
 b.box(0,.027,.039,.093,.053,.006,0x669bd6,S.strip)
 b.tube([0,.022,-.033],[0,.022,-.142],.042,ink,S.rubber,10,.052)
 b.tube([0,.022,-.143],[0,.022,-.15],.046,0x2b659a,S.chrome,10)
 b.tube([0,.022,-.082],[0,.022,-.093],.049,0xbf4635,S.paint,10)
 b.cyl(.059,.08,0,.014,.011,gilt,S.chrome,7)
 for(const s of [-1,1])b.beam([s*.08,.02,.009],[s*.065,-.103,.046],.012,0x814434,S.cloth)
 b.beam([-.065,-.103,.046],[.065,-.103,.046],.012,0x814434,S.cloth)
 return b
}
function juice(){
 const b=new Batch()
 b.cyl(0,.005,0,.039,.155,milk,S.enamel,9,.054)
 b.cyl(0,.036,0,.048,.057,0xb4422d,S.cloth,9,.054)
 b.cyl(0,.086,0,.055,.018,0x7b2932,S.rubber,9)
 b.tube([0,.085,0],[0,.182,.042],.005,0xffb862,S.enamel,5)
 b.box(0,.028,-.054,.026,.028,.005,gilt,S.chrome)
 return b
}
function utensils(spoon:boolean){
 const b=new Batch()
 if(spoon){
  b.beam([0,0,.067],[0,-.063,-.2],.025,0x59422c,S.teak)
  b.tube([0,-.063,-.2],[0,-.078,-.301],.009,0x999c99,S.chrome,6)
  b.oval(0,-.092,-.31,.074,.021,.083,0xadadaf,S.chrome,8,4)
 }else for(const s of [-1,1])b.tube([.067,-.036,.048+s*.016],[-.095,.045,-.041+s*.004],.005,0xd48e4e,S.teak,5,.003)
 return b
}
type SetPiece=T.InstancedMesh
function mesh(d:Display,b:Batch){
 const o=d.copies(b.geometry(),128)
 o.count=0;o.layers.set(PASSERS);o.frustumCulled=false
 d.scene.add(o);return o
}
const temp=new T.Object3D()
export class StreetProps{
 private phone:SetPiece
 private camera:SetPiece
 private cup:SetPiece
 private spatula:SetPiece
 private sticks:SetPiece
 private marks:SetPiece
 private objects:SetPiece[]
 constructor(d:Display){
  this.phone=mesh(d,phone());this.camera=mesh(d,camera());this.cup=mesh(d,juice())
  this.spatula=mesh(d,utensils(true));this.sticks=mesh(d,utensils(false))
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   vertexShader:'varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v; void main(){float r=dot(v,v);gl_FragColor=vec4(.012,.01,.026,.52*(1.-smoothstep(.001,.246,r)));}'
  })
  this.marks=new T.InstancedMesh(new T.PlaneGeometry(1.18,.942).rotateX(-Math.PI/2),mat,320)
  this.marks.frustumCulled=false;this.marks.layers.set(PASSERS)
  d.scene.add(this.marks)
  this.objects=[this.phone,this.camera,this.cup,this.sticks,this.spatula,this.marks]
 }
 begin(){for(const a of this.objects)a.count=0}
 shadow(x:number,y:number,z:number){
  if(this.marks.count<320)this.marks.setMatrixAt(this.marks.count++,temp.matrix.makeTranslation(x,y+.022,z))
 }
 end(){
  for(const a of this.objects){
   a.visible=!!a.count
   if(a.count){a.instanceMatrix.clearUpdateRanges();a.instanceMatrix.addUpdateRange(0,a.count*16);a.instanceMatrix.needsUpdate=true}
  }
 }
 private hold(a:SetPiece,m:T.Matrix4,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  if(a.count>=128)return
  temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz)
  temp.updateMatrix()
  a.setMatrixAt(a.count++,temp.matrix.premultiply(m))
 }
 face(a:Activity,t:number,j:T.Object3D){
  if(a==='text'||a==='eat')j.rotation.set(-.39+.082*sin(t*1.78),-.097,.047)
  else if(a==='call')j.rotation.set(-.082,.153,-.15+.033*sin(t*4.6))
  else if(a==='camera')j.rotation.set(-.027,0,.049*sin(t*.893))
  else if(a==='play'||a==='think')j.rotation.set(-.246-.093*cos(t*.941),.166*sin(t*.858),.015)
  else if(a==='cook')j.rotation.x=-.26+.113*sin(t*2.662)
  else if(a==='chat'||a==='serve')j.rotation.x+=.084*sin(t*5.1)*sin(t*1.257)
 }
 arm(a:Activity,t:number,s:number,hip:T.Object3D,j:T.Object3D,b:T.Object3D){
  const m=hip.matrix
  const right=s>0
  if(a==='text'){
   const z=-.356+.027*sin(t*1.16),y=.353+.028*sin(t*1.308)
   reachTo(j,b,s,right?.049:-.029,y+(right?0:.046+.018*sin(t*11)),z)
   if(right)this.hold(this.phone,m,.016,y+.044,z-.024,-.441,-.152)
  }else if(a==='camera'){
   const capture=smooth(-.72,.137,sin(t*.713)),y=.237+capture*.345,z=-.365+.179*capture
   reachTo(j,b,s,s*.081,y,z)
   if(right)this.hold(this.camera,m,0,y+.011,z-.039,.081*sin(t*.374))
  }else if(a==='call'&&right){
   reachTo(j,b,s,.143,.591,-.037)
   this.hold(this.phone,m,.132,.633,-.026,.039,-1.563,.192)
  }else if(a==='sip'&&right){
   const sip=smooth(.45,.91,sin(t*.839))
   const y=.163+.235*sip,x=.215-.182*sip,z=-.321+.112*sip
   reachTo(j,b,s,x+.033,y,z)
   this.hold(this.cup,m,x,y+.029,z,.057*sip)
  }else if(a==='eat'){
   if(right){
    const bite=smooth(-.312,.663,sin(t*1.578))
    const x=.175-.062*bite,y=.314+.215*bite,z=-.414+.219*bite
    reachTo(j,b,s,x,y,z)
    this.hold(this.sticks,m,x,y,z,.13,0,1.125*(1-bite))
   }else reachTo(j,b,s,-.145,.292,-.406)
  }else if(a==='cook'){
   const x=.144+.133*cos(t*4.157),y=.276+.048*sin(t*4.157),z=-.406+.066*sin(t*4.157)
   if(right){
    reachTo(j,b,s,x,y,z)
    this.hold(this.spatula,m,x,y,z,-.262,.373*sin(t*4.157))
   }else reachTo(j,b,s,-.179,.296,-.344)
  }else if(a==='play'||a==='think'){
   const phase=sin(t*.763+(a==='think'?Math.PI:0))
   const reach=smooth(.396,.862,phase)
   const lift=smooth(.093,.592,phase)*(1.-smooth(.827,.967,phase))
   if(right)reachTo(j,b,s,.112-.089*reach+.067*sin(t*1.419),.362+.163*lift+.031*reach,-.185-.357*reach)
   else reachTo(j,b,s,-.173,.159+.033*sin(t*1.42),-.263)
  }else if(a==='chat'||a==='serve'){
   const strength=smooth(-.72,.462,sin(t*1.369+s*1.43)),serve=a==='serve'?.231:0
   const x=s*(.204+.164*strength+.043*sin(t*3.571))
   const y=.013+serve+(.281-serve*.617)*strength+.049*sin(t*4.116)
   reachTo(j,b,s,x,y,-.168-.213*strength)
  }else if(a==='wave'&&right)reachTo(j,b,s,.414+.124*sin(t*6.121),.724,-.098)
 }
}
