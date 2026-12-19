import * as T from 'three'
import type {CourtSession} from './hoops'
import {Batch,S,V,Ink,color} from './geometry'
import {abs,cos,clamp,dist2,heading,lerp,max,min,sin,TAU} from './math'
import {Driver} from './vehicles'
import {Pedestrian} from './traffic'
import {Display,PLAYER,SMALL} from './render'
import {luggage,passengerCount,visitor} from './passengers'
import {hall} from './airfield'
import {World} from './world'
import {promenade,Walker} from './promenade'
import type {Game} from './game'
import {queueAtStops} from './commuters'
import {commuters} from './ridership'
import {tourists} from './decks'
import {quayCrowd} from './quay'
import {guild,guildVisitors,ringRadius} from './guild'
import type {Fighter} from './spar'

const sole=0xebdfc3,black=0x151522
const jackets=[
 [0x13747a,0xf1e9cd,0xff7825,0x14242e,0x263140],
 [0x9d232c,0xed5126,0xffcf52,0x361418,0x302127],
 [0x4d367d,0xf5d3ae,0xc856fb,0x423262,0x302747],
 [0x242d39,0x364453,0xf8c262,0x683b15,0x181d24]
]
const skins=[0xd49167,0x85533c,0xa5613a,0xf1bc8d,0xbd7955,0xdc9e74]
const outfits=[0xf16a29,0x478d95,0xdab54c,0x714f8b,0xd15162,0xe6d7c1,0x89a5da,0x42885d,0xc76d4b,0x405272,0xe6af32,0x54aaad]
type Part='torso'|'head'|'thigh'|'shin'|'sleeve'|'arm'
const parts:Part[]=['torso','head','thigh','shin','sleeve','arm']
type BodyMeshes=Record<Part,T.BufferGeometry>
function figure(lead:boolean,id=0):BodyMeshes{
 const foe=lead&&id>0,[aqua,cream,orange,ink,jeans]=jackets[foe?id:0]
 const skin=lead?[0xe5a378,0xb47757,0xf1b87b,0xcf8256][id]:skins[id%skins.length],hair=foe&&id===3?0xa59e90:(lead||id%3)?0x211d27:0x583726
 const jacket=lead?aqua:0xffffff,pants=lead?jeans:(id%2?0x313647:0x514d51)
 const g={} as BodyMeshes,n=lead?12:6,m=lead?7:4
 let b=new Batch()
 // Torso coordinates are relative to the hip. The cuffs, knees and ankles animate around their joints.
 b.oval(0,.022,0,.172,.132,.125,pants,S.cloth,n,m)
 b.cyl(0,.235,0,.153,.352,jacket,S.cloth,n,.19)
 b.oval(0,.405,0,.217,.117,.146,jacket,S.cloth,n,m)
 b.cyl(0,.512,0,.07,.156,skin,S.skin,n)
 if(lead){
  b.oval(0,.256,0,.178,.231,.154,aqua,S.cloth,14,8)
  b.cyl(0,.084,0,.179,.078,ink,S.cloth,14,.184)
  b.cyl(0,.098,0,.183,.014,orange,S.cloth,14)
  b.cyl(0,.481,0,.118,.076,orange,S.cloth,14,.097)
  for(const s of [-1,1]){
   b.oval(.165*s,.412,0,.089,.086,.129,cream,S.cloth,10,5)
   b.beam([0,.47,-.136],[.144*s,.441,-.106],.024,orange,S.cloth)
   b.beam([.073*s,.183,-.125],[.134*s,.265,-.109],.013,ink,S.cloth)
  }
  b.beam([0,.085,-.153],[0,.458,-.14],.012,black,S.cloth)
  b.box(0,.412,-.154,.021,.051,.014,0xa4bbc4,S.chrome)
  b.oval(0,.339,.181,.094,.094,.017,cream,S.cloth,16,7)
  b.oval(0,.339,.194,.081,.081,.011,orange,S.strip,16,7)
  for(let i=0;i<3;i++)b.box(0,.325-i*.022,.205,.165-i*.024,.009,.005,aqua,S.cloth)
  b.beam([-.152,.461,.071],[.14,.159,.099],.044,ink,S.cloth,.019)
  b.box(.12,.185,.137,.116,.096,.061,black,S.cloth)
  b.box(.118,.201,.17,.098,.024,.012,orange,S.cloth)
 }
 g.torso=b.geometry()
 b=new Batch()
 b.oval(0,.104,-.016,.106,.139,.105,skin,S.skin,n,m)
 b.oval(0,.156,.013,.117,.113,.118,hair,S.cloth,n,m)
 if(lead?(!foe||id===2):id%2){
  b.oval(0,.084,.072,.136,.132,.082,hair,S.cloth,n,m)
  for(const s of [-1,1]){
   b.oval(s*.1,.091,.014,.045,.113,.093,hair,S.cloth,n,m)
   b.tube([s*.094,.144,.029],[s*.139,-.033,.04],.055,hair,S.cloth,7,.013)
   if(lead&&!foe){
    b.oval(s*.095,.074,-.051,.016,.032,.016,skin,S.skin,8,5)
    b.ring([s*.109,.049,-.049],.016,.004,0xfbe1a4,S.chrome,9,true)
   }
  }
 }
 if(!lead){
  for(const s of [-1,1])b.oval(s*.041,.105,-.106,.014,.008,.01,black,S.eye,6,3)
  b.box(0,.056,-.101,.039,.005,.011,0x603325,S.skin)
  b.oval(0,.079,-.11,.012,.015,.015,skin,S.skin,6,4)
 }else{
  for(let i=0;i<(foe&&id===3?0:9);i++){
   const dx=(i-4)*.024
   const tint=i%3===1?0x342938:hair
   b.tube([dx,.209+.018*cos(i*.69),-.041],[dx-.019,.155+sin(i)*.013,-.115+dx*dx*2.7],.029,tint,S.cloth,8,.005)
  }
  for(let i=0;i<(!foe||id===2?8:0);i++){
   const dx=(i-3.5)*.031
   b.tube([dx,.108,.097],[dx+sin(i)*.027,-.021+.015*cos(i*3),.1],.033,hair,S.cloth,6,.008)
  }
  for(const s of [-1,1]){
   const x=s*.042
   b.oval(x,.106,-.112,.0224,.009,.008,0xfff0d8,S.skin,10,5)
   b.oval(x,.106,-.121,.0097,.009,.005,0x201621,S.eye,8,4)
   b.oval(x-.002,.109,-.126,.0024,.0027,.0021,0xfff5d5,S.neon,6,3)
   b.beam([s*.018,.124,-.121],[s*.056,.134,-.11],.007,hair,S.cloth)
   b.beam([s*.056,.134,-.11],[s*.071,.126,-.097],.005,hair,S.cloth)
   b.beam([s*.022,.112,-.121],[s*.062,.114,-.111],.003,black,S.cloth)
   b.oval(s*.056,.078,-.092,.036,.026,.021,skin,S.skin,9,5)
   b.oval(s*.101,.084,-.018,.019,.032,.017,skin,S.skin,9,6)
   b.tube([s*.096,.133,-.032],[s*.097,.091,-.044],.018,hair,S.cloth,7,.006)
   for(let j=0;j<5;j++){
    const z=-.025+j*.031
    b.tube([s*.081,.217,z],[s*(.112-.002*j),.128+.006*cos(j),z-.024],.026,hair,S.cloth,6,.008)
   }
  }
  b.oval(0,.083,-.118,.014,.018,.017,skin,S.skin,10,5)
  b.oval(0,.048,-.11,.023,.0052,.007,foe?0x843d32:0xa94842,S.skin,10,5)
  if(foe){
   b.cyl(0,.16,.004,.132,.046,orange,S.cloth,14,.128)
   b.oval(.104,.152,.118,.036,.044,.043,orange,S.cloth,7,4)
   if(id===3){
    b.tube([0,.038,-.079],[0,-.04,-.114],.048,hair,S.cloth,8,.017)
    for(const k of [-1,1])b.beam([0,.064,-.109],[k*.054,.035,-.112],.014,hair,S.cloth)
   }else if(id===2)b.oval(0,.231,.098,.085,.087,.088,hair,S.cloth,10,5)
  }
 }
 g.head=b.geometry()
 b=new Batch()
 b.tube([0,.019,0],[0,-.397,0],.095,pants,S.cloth,n,.071)
 if(lead){
  b.box(0,-.197,.014,.174,.173,.162,ink,S.cloth)
  b.box(0,-.138,.022,.181,.04,.17,jeans,S.cloth)
  for(const k of [-1,1]){
   b.box(.089*k,-.172,.021,.006,.015,.092,orange,S.cloth)
   b.box(.089*k,-.23,.021,.004,.064,.107,jeans,S.cloth)
  }
  b.cyl(0,-.326,0,.086,.039,ink,S.cloth,10)
 }
 g.thigh=b.geometry()
 b=new Batch()
 b.tube([0,.018,0],[0,-.378,0],.072,pants,S.cloth,n,.048)
 b.oval(0,-.408,-.061,.06,.052,.127,lead?cream:0x2e3339,S.cloth,n,m)
 if(lead){
  b.cyl(0,-.32,0,.061,.056,black,S.cloth,n)
  b.cyl(0,-.359,0,.06,.052,orange,S.cloth,n)
  b.oval(0,-.44,-.065,.063,.021,.131,sole,S.cloth,n,4)
  b.box(0,-.401,-.047,.124,.034,.062,aqua,S.cloth)
  b.box(0,-.4,.061,.083,.043,.025,orange,S.cloth)
 }
 g.shin=b.geometry()
 b=new Batch()
 b.tube([0,0,0],[0,-.282,0],.077,lead?cream:jacket,S.cloth,n,.057)
 b.oval(0,-.014,0,.076,.074,.074,lead?cream:jacket,S.cloth,n,m)
 if(lead)for(const [y,c] of [[-.17,aqua],[-.194,orange]] as const)b.cyl(0,y,0,.069,.019,c,S.cloth,n)
 g.sleeve=b.geometry()
 b=new Batch()
 b.tube([0,.004,0],[0,-.239,0],.058,lead?aqua:skin,lead?S.cloth:S.skin,n,.04)
 b.oval(0,-.294,-.009,.039,.071,.049,lead?ink:skin,lead?S.cloth:S.skin,n,m)
 if(lead){
  b.cyl(0,-.227,0,.047,.044,cream,S.cloth,n)
  b.cyl(0,-.204,0,.046,.018,orange,S.cloth,n)
  b.oval(.026,-.273,-.04,.02,.029,.017,black,S.cloth,7,4)
  if(foe){
   b.oval(0,-.286,0,.072,.081,.079,aqua,S.cloth,10,6)
   b.cyl(0,-.242,0,.069,.022,orange,S.cloth,10)
  }
 }
 g.arm=b.geometry()
 return g
}
const root=new T.Object3D(),hip=new T.Object3D(),joint=new T.Object3D(),child=new T.Object3D()
function pose(x:number,y:number,z:number,yaw:number,height:number,phase:number,speed:number,air:boolean,time:number,emit:(part:Part,m:T.Matrix4)=>void,duck=0,sport?:CourtSession,cheer=0,umbrella=false,caseGrip=false,swim=0,sitting=0,strap=false,runRoof?:import('./relay').Relay){
 const run=clamp((speed-1.5)/4),move=clamp(speed/.85),amt=sin(phase)*move
 const cable=runRoof?.lift||0,dive=runRoof?.leapArc||0,slide=runRoof?.slide||0
 root.position.set(x,y,z);root.rotation.set(0,-yaw,0);root.scale.setScalar(height)
 root.updateMatrix()
 hip.position.set(.022*amt,.862+.026*move*(1-Math.cos(2*phase))+.005*sin(time*3)-.26*duck,.065*duck)
 hip.rotation.set(-.11*run-.033*move-.42*duck,-amt*.17,.038*amt)
 if(sitting){hip.position.y=sitting/height+.065;hip.rotation.x=-.156-.046*sin(.916*time)}
 if(strap)hip.rotation.z=.045*sin(time*1.921)
 if(cable)hip.rotation.set(.017,.023,.035*sin(cable*4))
 else if(slide){hip.position.y=.268;hip.rotation.set(.494,.05,.036)}
 else if(dive)hip.rotation.set(-.338*dive,0,-.12*dive)
 if(swim>.001){
  hip.position.y-=swim*(1.135-.252*move+.038*sin(time*3.91))
  hip.rotation.set(-swim*(.23+move*1.08),0,.278*swim*amt)
 }
 hip.updateMatrix();hip.matrix.premultiply(root.matrix);emit('torso',hip.matrix)
 joint.position.set(0,.534,-.014);joint.rotation.set(.024+.062*run+.36*duck,.128*amt+.14*sin(time*.8)*(1-move),-.026*amt)
 joint.rotation.x+=.87*move*swim
 if(slide)joint.rotation.set(-.546,.084,0)
 if(cable)joint.rotation.x=.419
 joint.updateMatrix();joint.matrix.premultiply(hip.matrix);emit('head',joint.matrix)
 for(const s of [-1,1]){
  const a=amt*s,thigh=air?s*.48+.36:a*(.45+.51*run)+.09+.16*run
  const knee=air?-.66:-(.11+.87*run*move*max(0,cos(phase)*s)+.44*max(0,cos(phase)*s)*move)
  joint.position.set(s*.084,0,0);joint.rotation.set(thigh+1.09*duck-.36*duck*a,0,(.025+.11*duck)*s)
  if(sitting)joint.rotation.set(1.592,0,.154*s)
  if(slide)joint.rotation.set(s===1?1.291:1.024,0,s*.182)
  if(cable)joint.rotation.set(.11+s*.23*sin(cable*4.72),0,.125*s)
  if(dive)joint.rotation.x+=s*.484*dive
  joint.updateMatrix();joint.matrix.premultiply(hip.matrix);emit('thigh',joint.matrix)
  child.position.set(0,-.396,0);child.rotation.set(knee-1.39*duck+.44*duck*move*max(0,cos(phase)*s),0,0)
  if(sitting)child.rotation.x=-1.418+.064*sin(1.137*time)
  if(slide)child.rotation.x=s===1?-.642:-.199
  if(cable)child.rotation.x=-.588+s*.124*cos(cable*4.72)
  child.updateMatrix();child.matrix.premultiply(joint.matrix);emit('shin',child.matrix)
  joint.position.set(s*.204,.402,0);joint.rotation.set(air?-.35:-.133-a*(.39+.51*run),0,s*(air?.76:.11+.082*run))
  if(sport){
   const fire=sport.animation
   const a=s>0?.24+Math.abs(sin(sport.dribble*4.187))*.58:.12
   joint.rotation.x=a+(2.21-a)*fire
   joint.rotation.z=s*(.16-.35*fire)
  }
  if(cheer){joint.rotation.x+=cheer*2.2;joint.rotation.z+=cheer*.55*s}
  if(umbrella&&s===1)joint.rotation.set(.652,0,.086)
  if(caseGrip&&s===1)joint.rotation.set(-.482,0,.28)
  if(sitting)joint.rotation.set(.419,0,.04*s)
  if(strap&&s===1)joint.rotation.set(2.515,0,.212)
  if(slide)joint.rotation.set(s===1?.842:-.345,0,s*.539)
  if(cable)joint.rotation.set(2.633,0,.061*s)
  if(dive)joint.rotation.set(.079-.885*s*dive,0,s*(.76+.45*dive))
  if(swim>.001)joint.rotation.set(swim*(move>.15?phase+(s>0?Math.PI:0):.42+.32*sin(time*3)),0,s*(.11+swim*(1.06-move*.76)))
  joint.updateMatrix();joint.matrix.premultiply(hip.matrix);emit('sleeve',joint.matrix)
  child.position.set(0,-.273,0);child.rotation.set(air?.76:.24+.87*run+.82*duck,.055*s,-.025*s)
  if(sport)child.rotation.x=.29+sport.animation*.587
  if(cheer)child.rotation.x=.11+cheer*.505
  if(umbrella&&s===1)child.rotation.x=1.879
  if(caseGrip&&s===1)child.rotation.x=.082
  if(sitting)child.rotation.set(.91,.262*s,-.351*s)
  if(strap&&s===1)child.rotation.x=.483
  if(cable)child.rotation.set(.454,0,0)
  if(slide)child.rotation.x=.312
  child.updateMatrix();child.matrix.premultiply(joint.matrix);emit('arm',child.matrix)
 }
}
const order:Part[]=['torso','head','thigh','shin','sleeve','arm','thigh','shin','sleeve','arm']
function rig(d:Display,id:number){
 const shapes=figure(true,id)
 return order.map(part=>{
  const mesh=new T.Mesh(shapes[part],d.mat)
  mesh.layers.set(PLAYER);mesh.matrixAutoUpdate=false
  d.scene.add(mesh)
  return mesh
 })
}
function fightPose(actor:Fighter,meshes:T.Mesh[],scale:number,t:number,rest:number){
 const a=actor,f=a.form,guard=a.guardPose,twist=f.palm?0:f.hand
 const avoid=sin(Math.PI*clamp(a.dodge/.392)),reaction=a.retreat>0?clamp(a.reaction/.076):1
 const hit=a.stagger*reaction,lose=a.hp===0?clamp(a.reaction/.165):0
 const walk=clamp(a.speed/2),stride=sin(a.phase)*walk,breathe=sin(t*5.1)
 const low=.091*avoid+.041*guard+.37*lose+.061*f.wind
 const level=.784+.008*breathe+.017*abs(stride)-low
 const yaw=twist*(f.extend*.594-f.wind*.53)
 root.position.set(a.x,a.y,a.z);root.rotation.set(0,-a.yaw,0);root.scale.setScalar(scale);root.updateMatrix()
 let i=0
 const emit=(o:T.Object3D,parent:T.Object3D)=>{
  o.updateMatrix();o.matrix.premultiply(parent.matrix)
  const m=meshes[i++];m.visible=true;m.matrix.copy(o.matrix);m.matrixWorldNeedsUpdate=true
 }
 hip.position.set(.135*avoid*a.slip,level,.081*hit-.058*f.extend)
 hip.rotation.set(-.138-.143*guard-.16*f.extend+.59*f.kick+.52*hit-.46*lose-.18*rest,yaw+.149,.047*breathe-.233*avoid*a.slip)
 emit(hip,root)
 joint.position.set(0,.538,-.034)
 joint.rotation.set(.081+.279*hit-.229*lose,-yaw*.8-.11,.015*stride)
 emit(joint,hip)
 for(const s of [-1,1]){
  const kicking=f.hand===s&&a.strike?.kind==='kick'
  const kneeUp=kicking?f.wind:0,front=s===-1?1:-1
  // Solve the two segments to keep the supporting foot on the floor while
  // the torso twists, ducks and transfers weight into the striking side.
  const ahead=front*(.202+.122*stride)+.058*guard
  const down=level-.069-max(0,s*walk*cos(a.phase))*.086
  const spread=.106+.082*guard+.093*avoid
  let bend=-2*Math.acos(clamp(Math.hypot(ahead,down,spread)/.806))
  let thigh=Math.atan2(ahead,down)-bend*.5
  if(kicking){
   thigh=lerp(thigh,1.84,kneeUp)
   bend=lerp(bend,-1.92,kneeUp)
   thigh=lerp(thigh,2.152,f.kick)
   bend=lerp(bend,-.176,f.kick)
  }
  joint.position.set(s*.091,level,0)
  joint.rotation.set(thigh,kicking?.125*s:0,s*lerp(spread/.733,-.098,kicking?f.kick:0))
  emit(joint,root)
  child.position.set(0,-.396,0);child.rotation.set(bend,0,0)
  emit(child,joint)
  const punching=!kicking&&(f.palm||s===f.hand)
  const reach=punching?f.extend:0
  const wind=punching?f.wind:0
  const brace=guard*.53+.31*hit
  joint.position.set(s*.206,.412,0)
  const base=.956+.052*breathe+.114*front+brace
  joint.rotation.set(lerp(base-.658*wind-.472*f.kick-.87*lose,2.072,reach),s*(.114+reach*.38),s*(.198+.38*wind+.46*f.kick+.45*hit-.257*reach))
  emit(joint,hip)
  child.position.set(0,-.272,0)
  child.rotation.set(lerp(1.92+.31*guard-.48*hit-.76*lose,.091,reach),.01*s,-s*(.495-.35*reach))
  emit(child,joint)
 }
}
export class People{
 private bags:T.InstancedMesh
 private grip=new T.Vector3()
 private view=new T.Frustum()
 private sphere=new T.Sphere(new T.Vector3(),3.9)
 private umbrellas:T.InstancedMesh
 private cases:T.InstancedMesh
 private matrix=new T.Matrix4()
 private hero:T.Mesh[]=[]
 private challengers:T.Mesh[][]=[]
 private groups:Record<Part,T.InstancedMesh>[]=[]
 private count=[0,0,0,0]
 private tint=new T.Color()
 constructor(public d:Display,public world:World){
  const bag=new Batch()
  bag.box(-.067,-.322,0,.205,.32,.33,0xffefda,S.cloth)
  bag.box(-.067,-.168,0,.208,.029,.342,0x574240,S.cloth)
  for(const s of [-1,1])bag.beam([-.062,-.166,.11*s],[0,0,0],.013,0xa39364)
  bag.box(-.175,-.309,0,.006,.103,.116,0x322f2e)
  this.bags=new T.InstancedMesh(bag.geometry(),d.mat,126)
  this.bags.layers.set(SMALL);this.bags.frustumCulled=false;this.bags.count=0;d.scene.add(this.bags)
  const b=new Batch()
  const pt=(r:number,y:number,i:number):V=>[r*cos(TAU*i/10),y,r*sin(TAU*i/10)]
  for(let i=0;i<10;i++){
   const col=i%2?0xffffff:0xceced3
   b.tri([0,2.301,0],pt(.441,2.204,i),pt(.441,2.204,i+1),col,S.cloth)
   b.quad(pt(.441,2.204,i),pt(.753,1.942,i),pt(.753,1.942,i+1),pt(.441,2.204,i+1),col,S.cloth)
  }
  b.cyl(0,1.69,0,.015,1.283,0x777777,S.chrome,6)
  this.umbrellas=new T.InstancedMesh(b.geometry(),d.mat,192)
  this.umbrellas.layers.set(SMALL);this.umbrellas.frustumCulled=false;this.umbrellas.count=0;d.scene.add(this.umbrellas)
  const roll=new Batch()
  roll.box(0,.357,0,.359,.573,.246,0xffffff,S.cloth)
  for(const s of [-1,1]){
   roll.box(s*.072,.728,-.052,.017,.245,.014,0xd3dbdb,S.chrome)
   roll.tube([s*.124,.054,0],[s*.163,.054,0],.054,0x494c58,S.rubber,6)
   roll.box(0,.355,s*.126,.36,.025,.029,0x585858)
   for(let i=-1;i<=1;i++)roll.box(i*.094,.37,s*.127,.021,.468,.018,0xcccccc,S.cloth)
  }
  roll.box(0,.859,-.052,.176,.037,.026,0x5a5754)
  this.cases=new T.InstancedMesh(roll.geometry(),d.mat,passengerCount)
  this.cases.layers.set(SMALL);this.cases.frustumCulled=false;this.cases.count=0;d.scene.add(this.cases)
  this.hero=rig(d,0)
  for(let i=0;i<4;i++){
   const g=figure(false,i),group={} as Record<Part,T.InstancedMesh>
   for(const part of parts){
    const mesh=new T.InstancedMesh(g[part],d.mat,184)
    mesh.frustumCulled=false;mesh.layers.set(SMALL);mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group[part]=mesh;d.scene.add(mesh)
   }
   this.groups.push(group)
  }
 }
 update(p:Driver,crowd:Pedestrian[],t:number,sport?:CourtSession,rain=0,game?:Game){
  for(const g of this.groups)for(const m of Object.values(g))m.count=0
  const foot=p.mode==='foot',eye=this.d.camera.position,duel=game?.duel
  const visible=foot&&!game?.ride&&!p.rail?.aboard&&!(game?.flight&&game.flight.time>0)&&(game?.relay?.boarding??0)<.774&&(dist2(p,eye)>.89||eye.y>p.y+2.62)
  for(const m of this.hero)m.visible=visible
  for(const team of this.challengers)if(team)for(const mesh of team)mesh.visible=false
  if(duel){
   const team=this.challengers[duel.level]??=rig(this.d,duel.level+1)
   const bow=sin(Math.PI*clamp((duel.intro-.5)/.981))
   fightPose(duel.me,this.hero,1,t,bow)
   fightPose(duel.foe,team,[1.044,.987,1.083][duel.level],t+.8,bow)
  }else if(visible){
   let i=0
   pose(p.x,p.y,p.z,p.yaw,1,p.step,p.speed,p.air,t,(_,a)=>{
    const o=this.hero[i++];o.matrix.copy(a);o.matrixWorldNeedsUpdate=true
   },p.duck,sport,0,false,false,p.swim,0,false,game?.relay)
  }
  this.count.fill(0)
  this.umbrellas.count=0
  if(duel)for(let i=0;i<29;i++){
   const a=i*TAU/29
   const radius=ringRadius+1.36+.78*sin(i*8.319)
   const x=guild.x+radius*cos(a),z=guild.z+radius*sin(a)
   if(dist2({x,z},eye)<3.6)continue
   const style=i%4,g=this.groups[style]
   const wave=duel.outro>0?1:duel.impact?clamp(1.4-3*duel.impact.age-.085*(i%9)):0
   this.tint.setRGB(...color(outfits[(i*7+2)%outfits.length]))
   pose(x,.201+wave*.094*max(0,sin(t*18+i)),z,heading({x,z},guild),.92+i%4*.043,i,0,false,t+i,(name,m)=>{
    const group=g[name],id=group.count++
    group.setMatrixAt(id,m)
    if(name==='torso'||name==='sleeve')group.setColorAt(id,this.tint)
   },0,undefined,wave)
   this.count[style]++
  }
  if(sport)for(let i=0;i<12;i++){
   const side=i%2===0?1:-1,style=i%4,g=this.groups[style]
   const q={x:sport.court.x+side*(2.37+Math.floor(i/2)*1.162),z:sport.court.z-15.26+.291*sin(i*6.119)}
   const wave=sport.hit?clamp((sport.age-sport.hitTime-.026*(i%5))*6.19):0
   this.tint.setRGB(...color(outfits[(i*7+1)%outfits.length]))
   pose(q.x,.174+wave*.14*max(0,sin(t*19+i)),q.z,heading(q,p),.917+i%4*.037,i,0,false,t+i,(name,m)=>{
    const group=g[name],id=group.count++
    group.setMatrixAt(id,m)
    if(name==='torso'||name==='sleeve')group.setColorAt(id,this.tint)
   },0,undefined,wave)
   this.count[style]++
  }
  const range=[62,91,127][this.d.quality],cam=this.d.camera.position
  this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.d.camera.projectionMatrix,this.d.camera.matrixWorldInverse))
  const hidden=(p:{x:number;z:number},h:number)=>{
   if(dist2(p,cam)<13**2)return false
   this.sphere.center.set(p.x,h+.86,p.z)
   return !this.view.intersectsSphere(this.sphere)
  }
  this.cases.count=0
  if(dist2(hall,cam)<(range+118)**2)for(let i=0;i<passengerCount;i++){
   const a=visitor(i,t)
   if(dist2(a,cam)>range*range||dist2(a,cam)<2.61||dist2(a,p)<(foot?.5:4.66)||hidden(a,.17))continue
   const style=i%4,g=this.groups[style]
   this.tint.setRGB(...color(outfits[a.skin]))
   pose(a.x,.178,a.z,a.yaw,a.size,a.step,a.speed,false,t+i,(name,m)=>{
    const arr=g[name],id=arr.count++
    arr.setMatrixAt(id,m)
    if(name==='torso'||name==='sleeve')arr.setColorAt(id,this.tint)
   },0,undefined,0,false,!!a.caseColor)
   this.count[style]++
   if(a.caseColor){
    const q=luggage(a),id=this.cases.count++
    this.matrix.makeRotationY(-a.yaw)
    this.matrix.setPosition(q.x,.18,q.z)
    this.cases.setMatrixAt(id,this.matrix)
    this.cases.setColorAt(id,this.tint.setRGB(...color(a.caseColor)))
   }
  }
  this.cases.visible=!!this.cases.count
  this.cases.instanceMatrix.needsUpdate=true
  if(this.cases.instanceColor)this.cases.instanceColor.needsUpdate=true
  this.bags.count=0
  const show=(a:Walker)=>{
   if(abs(a.y-cam.y)>range||dist2(a,cam)>range*range||dist2(a,cam)<(a.sit||a.grip?.435:2.9)||abs(a.y-p.y)<2&&dist2(a,p)<(foot?.36:3.8)||hidden(a,a.y))return
   const style=a.skin%4,g=this.groups[style]
   if(this.count[style]>=90)return
   this.tint.setRGB(...color(outfits[a.skin]))
   const umbrella=!a.cover&&rain>(.133+(a.seed%31)*.017)&&dist2(cam,a)<69**2&&this.umbrellas.count<192
   if(umbrella){
    const id=this.umbrellas.count++,c=cos(a.yaw),s=sin(a.yaw)
    this.matrix.makeRotationY(-a.yaw)
    this.matrix.setPosition(a.x+c*.226+s*.315,a.y+.035*sin(a.step*2),a.z+s*.226-c*.315)
    this.umbrellas.setMatrixAt(id,this.matrix)
    this.umbrellas.setColorAt(id,this.tint)
   }
   let carrying=a.bag&&this.bags.count<126
   pose(a.x,a.y,a.z,a.yaw,.925+(a.seed%131)/1000,a.step,a.speed*(a.panic?3:1),false,t+a.skin,(name,m)=>{
    const group=g[name],i=group.count++
    group.setMatrixAt(i,m)
    if(name==='torso'||name==='sleeve')group.setColorAt(i,this.tint)
    if(name==='arm'&&carrying){
     carrying=false
     const id=this.bags.count++
     this.grip.set(0,-.308,-.021).applyMatrix4(m)
     this.matrix.makeRotationY(-a.yaw).setPosition(this.grip)
     this.bags.setMatrixAt(id,this.matrix)
     this.bags.setColorAt(id,this.tint.setRGB(...color([0xe0e2ca,0x5f9f95,0xfc9673,0x9483a7,0xf8c888][a.seed%5])))
     this.tint.setRGB(...color(outfits[a.skin]))
    }
   },0,undefined,0,umbrella,false,0,a.sit,a.grip)
   this.count[style]++
  }
  commuters(game?.railTime??t,cam,range,show)
  for(const a of crowd)show(a)
  tourists(cam,range,t,show)
  quayCrowd(cam,range,t,show)
  guildVisitors(cam,t,show)
  promenade(this.world,cam,range,t,show)
  if(game&&!game.online)queueAtStops(game,cam,range,show)
  this.bags.visible=!!this.bags.count
  this.bags.instanceMatrix.needsUpdate=true
  if(this.bags.instanceColor)this.bags.instanceColor.needsUpdate=true
  this.umbrellas.visible=this.umbrellas.count>0
  this.umbrellas.instanceMatrix.needsUpdate=true
  if(this.umbrellas.instanceColor)this.umbrellas.instanceColor.needsUpdate=true
  for(const g of this.groups)for(const m of Object.values(g)){
   m.visible=m.count>0
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
