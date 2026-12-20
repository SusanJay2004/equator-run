import * as T from 'three'
import {Batch,S,color} from './geometry'
import {cos,sin,clamp,max,min,abs,offset,smooth,lerp,TAU} from './math'
import {Quarter,line,box,strips,lane} from './quarter'
import {Display,GROUND,SMALL} from './render'
import {Driver,paint} from './vehicles'
import {OtherCar} from './otherCar'
import {Motorcycle} from './motorcycle'
import type {Game} from './game'
const amber=0xff9637,white=0xe4f9f4,aqua=0x4ce9d2,black=0x101722,metal=0xa3afbb
const sides=[-1,1]
const post=(b:Batch,x:number,z:number,height:number)=>{
 for(const dx of [-.237,.237])for(const dz of [-.24,.24])b.box(x+dx,height*.5,z+dz,.061,height,.061,metal,S.machined)
 for(let i=0;i<12;i++){
  const a=i%2?-.207:.207
  b.beam([x+a,i*height/12,z+.24],[x-a,(i+1)*height/12,z+.24],.049,metal,S.machined)
  b.beam([x+.24,i*height/12,z+a],[x+.24,(i+1)*height/12,z-a],.049,metal,S.machined)
 }
 b.box(x,.283,z,1,.559,.892,black)
}
function arch(b:Batch,g:Batch,z:number,goal:boolean,near:Batch){
 const accent=goal?amber:aqua
 for(const s of sides){
  const x=6.782*s
  const postFrame=s<0?near:b
  post(postFrame,x,z,7.308)
  postFrame.box(x,2.913,z+.245,.961,5.633,.11,black)
  postFrame.box(x-.381*s,2.918,z+.339,.091,5.451,.1,accent,S.neon)
  for(let i=0;i<9;i++){
   const h=1.739+.41*i
   postFrame.beam([x-s*.24,h,z+.33],[x+s*.31,h+.23,z+.33],.133,i>5?white:accent,S.neon)
  }
  for(const sign of sides){
   const dz=z+sign*6.63
   postFrame.beam([x,5.66,z],[x,1.09,dz],.129,metal,S.chrome)
  }
  b.box(x,6.414,z,2.055,2.17,.916,black)
  for(let j=0;j<4;j++){
   b.cyl(x+(j-1.5)*.317,7.647,z,.137,.203,j%2?white:accent,S.lamp)
   b.box(x+(j-1.5)*.317,6.503,z+.513,.169,1.317,.113,j%2?white:accent,S.strip)
  }
 }
 b.box(0,6.579,z,14.867,1.936,.651,black)
 for(const y of [5.772,7.396])b.box(0,y,z+.335,14.821,.048,.07,accent,S.lamp)
 b.box(0,5.534,z,13.32,.098,.298,white,S.lamp)
 for(const s of sides)for(let j=0;j<11;j++)b.box(s*(.554*j+.59),5.699,z-.325,.35,.13,.184,j%2?white:accent,S.neon)
 for(let j=0;j<4;j++)for(let i=0;i<32;i++)g.tile((i-15.5)*.408,.072,z+(.41*j-.615),.413,.413,(i+j)%2?black:white,S.mark)
}
function barricades(main:Batch,near:Batch){
 for(const side of sides){
  const b=side<0?near:main
  for(const start of [0,line]){
   for(let i=-6;i<11;i++){
    const x=side*7.391,z=-start-i*3.01
    b.box(x,.39,z,.327,.78,2.99,i%2?0xe6411a:0xd9e0dd,S.wall)
    b.box(x,.791,z,.296,.041,2.94,black)
    b.box(x-.174*side,.63,z,.041,.065,2.993,i%2?amber:white,S.strip)
    if(i%3===0){
     b.cyl(x,.349+1.711,z,.041,3.438,metal,S.chrome,7)
     b.panel(x,.569+2.412,z,1.16,2.54,.731,side>0?aqua:amber,S.chevron,[0,0,6,7])
     b.box(x,4.283,z,1.161,.074,.072,white,S.strip,.731)
    }
   }
   for(const i of [-13,18]){
    post(b,side*9.121,-start-i,7.583)
    b.box(side*9.121,7.74,-start-i,2.277,.964,.572,black)
    for(let k=0;k<6;k++)b.box(side*9.121+.697*(k%3-1),7.504+.432*Math.floor(k/3),-start-i+.315,.596,.349,.121,white,S.lamp)
   }
  }
 }
}
function section(main:Batch,g:Batch,start:number,end:number,near:Batch){
 for(let d=start;d<end;d+=5.81){
  const c=d>line-56&&d<line?amber:d>line?0x7995ff:aqua
  for(const s of sides){
   const b=s<0?near:main
   b.box(s*7.148,.139,-d,.224,.261,5.777,black)
   b.box(s*7.148,.286,-d,.199,.049,4.681,c,S.strip)
   b.box(s*7.148,.444,-d,.16,.324,.138,c,S.lamp)
  }
  g.tile(0,.086,-d,.203,2.91,c,S.mark)
 }
 for(const s of sides)g.tile(s*5.985,.076,-(start+end)*.5,.093,end-start,white,S.mark)
}
function shutdown(b:Batch,g:Batch){
 for(const s of sides){
  for(let i=0;i<11;i++){
   const z=-box-10+i*2,x=s*lane
   for(const side of sides){
    g.tile(x+side*1.828,.074,z,.236,1.971,i%2?aqua:white,S.strip)
    b.cyl(x+side*1.893,.368,z,.107,.74,black,S.rubber,6,.029)
    b.cyl(x+side*1.893,.723,z,.058,.132,aqua,S.neon)
   }
  }
  for(const d of [-10,0,10])g.tile(s*lane,.079,-box+d,3.818,d?.27:.69,d?white:aqua,S.strip)
 }
 for(const side of sides){
  b.box(side*5.16,2.6,-box-17,.231,5.21,.227,black)
  b.box(side*5.16,2.968,-box-16.864,.23,4.395,.099,aqua,S.lamp)
 }
 b.box(0,5.43,-box-17,10.5,1.5,.293,black)
}
function banner(w:number,h:number,y:number,z:number,title:string,accent:string,badge='ER   //   402'){
 const page=document.createElement('canvas')
 page.width=1536;page.height=216
 const c=page.getContext('2d')!
 c.fillStyle='#0b1b29';c.fillRect(0,0,page.width,page.height)
 for(let i=0;i<8;i++)for(let j=0;j<3;j++){
  c.fillStyle=(i+j)%2?'#10202e':accent
  c.fillRect(1245+i*35,56+j*35,35,35)
 }
 c.fillStyle=accent;c.font='italic 800 63px Drive';c.textAlign='center'
 c.fillText(badge,169,130,311)
 c.fillStyle='#fffee8';c.font='italic 800 166px Drive'
 c.fillText(title,777,162,867)
 c.fillStyle=accent;c.fillRect(329,42,7,132);c.fillRect(1211,42,7,132)
 const t=new T.CanvasTexture(page);t.anisotropy=8
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}))
 obj.position.set(0,y,z)
 return obj
}
export class StripView{
 private laneGroup=new T.Group()
 private rival:OtherCar
 private rivalBike?:Motorcycle
 private rider=new Driver({x:0,z:0,yaw:0,y:0})
 private lamps:T.Mesh[]=[]
 private mat?:T.ShaderMaterial
 private shade:T.Mesh
 private green:T.Mesh
 private red:T.Mesh
 private nearside:T.Mesh
 private starter:T.Mesh
 constructor(private d:Display){
  this.rival=new OtherCar(d)
  const b=new Batch(),g=new Batch(),near=new Batch()
  arch(b,g,-10.12,false,near);arch(b,g,-line,true,near)
  section(b,g,-17,box+37,near)
  barricades(b,near)
  this.nearside=near.mesh(d.mat,true);this.laneGroup.add(this.nearside)
  shutdown(b,g)
  const trunk=new Batch()
  trunk.box(0,1.87,-6.916,.734,3.691,.491,black)
  trunk.box(0,3.82,-6.916,1.38,.419,.494,black)
  trunk.label(0,3.82,-6.65,1.28,.37,Math.PI,28)
  trunk.box(0,.169,-6.916,1.368,.337,.884,black)
  for(let i=0;i<5;i++){
   const lit=new Batch(),y=3.262-i*.621
   for(const x of [-.162,.162]){
    trunk.tube([x,y,-6.693],[x,y,-6.61],.157,0x2d2733,S.rubber,12)
    lit.tube([x,y,-6.606],[x,y,-6.58],.131,i===3?aqua:i===4?0xff3417:amber,S.lamp,16)
   }
   this.lamps.push(lit.mesh(d.mat))
  }
  for(const s of sides){
   g.tile(s*lane,.086,-2.195,4.349,.164,white,S.mark)
   for(let j=0;j<10;j++){
    g.tile(s*lane+(j%2?1:-1)*(.827+.064*sin(j)),.067,-3.542+sin(j*.39+2)*3.327,.174,8.29+3*sin(j),0x2b3037,S.mark,.004*j)
   }
  }
  const badge=(ink:number)=>{
   const shape=new Batch()
   for(const s of sides){
    shape.box(s*4.88,6.605,-9.578,1.436,.18,.063,ink,S.lamp)
    shape.box(s*4.88,6.355,-9.582,1.436,.18,.063,ink,S.lamp)
    shape.box(s*4.88,6.855,-9.582,1.436,.18,.063,ink,S.lamp)
   }
   return shape.mesh(d.mat)
  }
  this.green=badge(aqua);this.red=badge(0xff3119)
  const floor=g.mesh(d.mat,true)
  floor.layers.set(GROUND)
  this.starter=trunk.mesh(d.mat,true);this.starter.add(...this.lamps)
  this.laneGroup.add(b.mesh(d.mat,true),floor,this.starter,this.green,this.red,
   banner(11.667,1.513,6.582,-9.715,'STAND BY','#51ffcf'),
   banner(11.667,1.514,6.582,-line+.397,'FINISH','#ffa236'),
   banner(9.78,1.361,5.421,-box-16.813,'PIT STOP','#66ffe1','100   •   0'))
  d.scene.add(this.laneGroup)
  this.shade=new T.Mesh(new T.PlaneGeometry(2.577,4.574),new T.MeshBasicMaterial({color:0x010c14,transparent:true,opacity:.63,depthWrite:false}))
  this.shade.rotation.order='YXZ'
  d.scene.add(this.shade)
  this.hide()
 }
 hide(){
  this.d.camera.clearViewOffset()
  this.laneGroup.visible=this.rival.root.visible=this.shade.visible=false
  if(this.rivalBike)this.rivalBike.root.visible=false
 }
 update(g:Game,q:Quarter,dt:number,freeze=false){
  const d=this.d,track=strips[q.track],start=track.yaw
  this.laneGroup.visible=true
  this.laneGroup.position.set(track.x,0,track.z);this.laneGroup.rotation.y=-start
  const replay=q.replay(freeze),p=g.p,other=this.rider
  this.nearside.visible=!replay&&q.view!==1
  q.a.pose(p,-1,q.t,dt,replay);q.b.pose(other,1,q.t,dt,replay)
  const phase=q.phase,held=phase==='stage'||phase==='tree'
  this.starter.visible=!(q.view===0&&held&&q.tree<2)
  g.t=track.t+q.clock;g.hour=track.hour;g.wet=track.wet;g.rain=0
  g.boost=p.boosting?.43:p.kmh/1000
  g.braking=held||q.a.braking&&!replay?1:0
  for(let k=0;k<5;k++)this.lamps[k].visible=k===4?q.a.red:k===3?q.tree===4:q.tree>k&&q.tree<4
  this.red.visible=q.tree!==4;this.green.visible=q.tree===4
  if(p.bike){
   if(!this.rivalBike){
    this.mat=new T.ShaderMaterial({vertexShader:d.mat.vertexShader,fragmentShader:d.mat.fragmentShader,side:T.DoubleSide,
     uniforms:{...d.uniforms,uPaint:{value:new T.Vector3()}}})
    this.rivalBike=new Motorcycle(this.mat,d.rearView.texture);d.scene.add(this.rivalBike.root)
   }
   this.mat!.uniforms.uPaint.value.set(...color(paint[other.color]))
   this.rivalBike.update(other,0,g.t,false,false);this.rival.root.visible=false
  }else{
   if(this.rivalBike)this.rivalBike.root.visible=false
   this.rival.show({...other,kit:(g.profile.kit+1+q.track)%8},dt)
  }
  this.shade.visible=true;this.shade.position.set(other.x,.071,other.z)
  this.shade.rotation.set(-Math.PI/2,-other.yaw,0,'YXZ')
  this.shade.scale.set(p.bike?.31:1,p.bike?.474:1,1)
  const camera=d.camera,portrait=camera.aspect<.91
  if(camera.view?.enabled)camera.clearViewOffset()
  const aim=(from:number,side:number,h:number,to:number,right:number,high:number,fov:number)=>{
   const a=offset(p,start,from,side),b=offset(p,start,to,right)
   camera.position.set(a.x,h,a.z);camera.lookAt(b.x,high,b.z)
   camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  if(replay){
   const progress=replay.a-line
   const back=clamp(progress*.092,-2.733,2.733),delta=clamp(replay.b-replay.a,-13,13)
   const swing=.315*cos(q.clock*.74)
   if(freeze){
    aim(2.77,-6.157,1.357,0,0,.594,portrait?91:40)
   }else if(portrait){
    camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.186,innerWidth,innerHeight)
    aim(5.841+back*.41,-5.424,1.581,0,.17,.71,83)
   }else{
    camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.19,0,innerWidth,innerHeight)
    aim(5.591+back*.38,-6.086,1.197+swing,.128+clamp(delta*.012,-.47,.47),0,.884,46.51)
   }
  }else if(q.view===2){
   const up=p.bike?1.421:1.166,forward=p.bike?.346:.894
   aim(forward,p.bike?0:.382,up,59,.48,-.45,portrait?82:68)
  }else if(q.view===1){
   const f=6.714+.66*sin(q.clock*.7)
   aim(f,-5.45,1.154,0,.656,.972,portrait?79:53)
  }else{
   const v=clamp(p.kmh/244)
   const near=phase==='stage'||phase==='tree'&&q.tree===1
   const distance=p.bike?6.813:8.749
   const side=portrait?.51:2.218
   const shake=g.prefs.shake?sin(q.t*131.7)*v*.024:0
   if(near){
    const shift=sin(q.clock*.57)
    if(portrait)aim(6.137,6.794+shift,1.152,0,.331,.433,p.bike?54:71)
    else aim(8.75+.391*shift,5.57+.61*shift,1.167,.578,3.856,.354,p.bike?48:53.46)
   }else aim(-distance-v*.84,side,(p.bike?1.961:2.293)+v*.339+shake,7.1,side,1.223,54+v*9+(portrait?24:0))
  }
 }
}
