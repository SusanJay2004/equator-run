import * as T from 'three'
import type {CourtSession} from './hoops'
import {Batch,S,V,color} from './geometry'
import {abs,cos,clamp,dist2,heading,lerp,max,min,sin,smooth,TAU} from './math'
import {Driver} from './vehicles'
import {Pedestrian} from './traffic'
import {Display,SMALL} from './render'
import {inPictureLane} from './studioRoad'
import {luggage,passengerCount,visitor} from './passengers'
import {hall} from './airfield'
import {World} from './world'
import {promenade,Walker,Activity} from './promenade'
import {where} from './apartment'
import {apron,bayPark,deckCars,floorY,market,marketRows,showroom,stage} from './spiral'
import {tableSites} from './teaHouse'
import {occupation,streetLife,shoppingGroups} from './streetLife'
import {StreetProps} from './gestures'
import type {Seat} from './roads'
import type {Member} from './link'
import type {Game} from './game'
import {queueAtStops} from './commuters'
import {commuters} from './ridership'
import {tourists} from './decks'
import {deckHost,clubFloor} from './riverPlan'
import {amberLife} from './amberLife'
import {stepInside} from './clubCrowd'
import {riversideLife} from './riverLife'
import {quayCrowd} from './quay'
import {guild,guildVisitors,ringRadius} from './guild'
import {gelamCrowd} from './gelamPeople'
import {fairPeople} from './nightOut'
import {SwimClub} from './swimClub'
import {baths,lodges} from './townPlan'
import {RacketHall} from './rallyCourt'
import {supporters} from './eastRiders'
import {eastLife} from './eastLife'
import {islandLife} from './islandLife'
import {reception} from './reception'
import type {Fighter} from './spar'

import {rescuePosition,receptionLine} from './responders'
import {watchDesk} from './firePlot'
import {Cast} from './cast'
import {tops as outfits} from './wardrobe'
import {shop} from './atelier'
import {line,strips} from './quarter'
import {offset} from './math'
import {fares} from './fares'

const ankle=new T.Object3D()
const down=new T.Vector3(0,-1,0),forearm=new T.Vector3(),undo=new T.Quaternion()
const root=new T.Object3D(),hip=new T.Object3D(),joint=new T.Object3D(),child=new T.Object3D()
function pose(cast:Cast,x:number,y:number,z:number,yaw:number,height:number,phase:number,speed:number,air:boolean,time:number,hand:((m:T.Matrix4,s:number)=>void)|null,duck=0,sport?:CourtSession,cheer=0,umbrella=false,caseGrip=false,swim=0,sitting=0,strap=false,runRoof?:import('./relay').Relay|import('./rooftopRun').Rooftops,style=-1,props?:StreetProps,activity?:Activity,gaze=0,fold=sitting?1:0,reachDoor=0,dance=0,aim?:import('./wardens').Wardens,platter=0,ride?:import('./playground').SlidePose){
 const seated=ride?.fold||0,slope=ride?.incline||0
 const run=clamp((speed-1.5)/4),move=clamp(speed/.85),amt=cos(phase)*move
 const cable=runRoof?.lift||0,dive=runRoof?.leapArc||0,slide=runRoof?.slide||0
 const runUp=runRoof&&'vault' in runRoof?runRoof:null
 const ascending=runUp?.fromGround,hang=runUp?.mantle,climbing=!!(ascending||hang),pull=runUp?.vault||0
 root.position.set(x,y,z);root.rotation.set(0,-yaw,0);root.scale.setScalar(height)
 const beat=dance?time*TAU:0,groove=dance?sin(beat):0,low=dance?.5+.5*cos(beat*2):0
 if(dance===3){
  const u=clamp(((time+256)%4-2.84)*.991)
  root.rotation.y+=u*u*(3-2*u)*TAU
 }
 root.updateMatrix()
 const fitting=style>=0,sway=sin(time*1.716)
 const pelvis=.855+.002*sin(time*3)-move*(.013+(.071+.028*run)*cos(phase)**2)-.254*duck-(fitting?style===1?.014:.007:0)-(dance?.038+low*.088:0)
 hip.position.set(.015*sin(phase)*move,pelvis,.064*duck)
 hip.rotation.set(-.11*run-.033*move-.42*duck,-amt*.17,.038*amt)
 if(dance){
  hip.position.x=(dance===4?.047:.105)*groove
  hip.rotation.set(dance===4?-.096:-.061-.104*low,.289*cos(beat),groove*(dance===2?.262:.103))
 }
 if(fitting){
  hip.position.x=style===1?.037:.012
  hip.rotation.set(.015+.012*sway,style===1?-.218:-.082,-.038+.018*sway)
 }
 if(fold){
  hip.position.y=lerp(hip.position.y,sitting/height+.065,fold)-.113*duck*fold
  hip.rotation.x=lerp(hip.rotation.x,-.156-.046*sin(.916*time),fold)-.318*duck*fold
  if(activity==='play'||activity==='think')
   hip.rotation.x-=.224*smooth(.17,.829,sin(time*.763+(activity==='think'?Math.PI:0)))
 }
 if(strap)hip.rotation.z=.045*sin(time*1.921)
 if(cable)hip.rotation.set(.017,.023,.035*sin(cable*4))
 else if(slide){hip.position.y=.268;hip.rotation.set(.494,.05,.036)}
 else if(dive)hip.rotation.set(-.338*dive,0,-.12*dive)
 if(climbing){
  hip.position.y-=hang?.354*sin(Math.PI*pull):.098
  hip.rotation.set(hang?-.337-.63*sin(Math.PI*pull):-.117,0,.048*sin(phase))
 }
 if(swim>.001){
  hip.position.y-=swim*(1.135-.252*move+.038*sin(time*3.91))
  hip.rotation.set(-swim*(.23+move*1.08),0,.278*swim*amt)
 }
 if(aim)hip.rotation.set(-.058-.296*duck-.041*run+.082*aim.kick,.139,.072*amt)
 if(ride){
  const squat=sin(Math.PI*seated)
  hip.position.y=lerp(hip.position.y,.168,seated)
  hip.rotation.x=lerp(hip.rotation.x,.155+slope*.449,seated)-squat*.43-ride.stepHeight*.596
  hip.rotation.z+=.029*sin(4.1*time)*seated
 }
 if(platter)hip.rotation.y+=.078
 hip.updateMatrix();hip.matrix.premultiply(root.matrix);cast.write(0,hip.matrix)
 joint.position.set(0,.534,-.014);joint.rotation.set(.024+.062*run+.36*duck,.128*amt+.14*sin(time*.8)*(1-move),-.026*amt)
 joint.rotation.x+=.87*move*swim
 if(fitting)joint.rotation.set((style===3?-.117:.025)+.022*sway,-.108+.056*sin(time*.87),style===3?.211:style===2?.106:.041)
 if(activity)props?.face(activity,time,joint)
 if(dance)joint.rotation.set(.166*low,.19*groove,-.173*groove)
 if(dance===4)joint.rotation.set(-.334+.077*low,.166*sin(beat*.271),-.064*groove)
 if(aim)joint.rotation.set(.082+.297*duck+aim.lift*.66,-.138,-.062*amt)
 if(platter)joint.rotation.x=-.222
 joint.rotation.y+=gaze
 if(slide)joint.rotation.set(-.546,.084,0)
 if(ride)joint.rotation.x-=.13+.23*seated
 if(cable)joint.rotation.x=.419
 joint.updateMatrix();joint.matrix.premultiply(hip.matrix);cast.write(1,joint.matrix)
 for(const s of [-1,1]){
  const a=amt*s,bone=s<0?2:6
  const anchored=!seated&&!air&&!fold&&swim<=.001&&!slide&&!cable&&!climbing
  const swing=dance?max(0,groove*s):max(0,-sin(phase)*s)
  const reach=dance?.116*s*cos(beat):fitting?(s<0?style===1?.127:.086:-.028):a*(.325+.048*run)*(1-duck*.236)
  const drop=pelvis-.117-(dance?(.097+.069*(dance===1?1:0))*swing:move*(.115+.24*run+(ride?.stepHeight||0))*swing**1.42)
  const l=clamp(Math.hypot(drop,reach),.053,.7399)
  const thigh=air?s*.48+.36:a*(.45+.51*run)+.09+.16*run
  const knee=air?-.66:-(.11+.87*run*move*max(0,cos(phase)*s)+.44*max(0,cos(phase)*s)*move)
  const bend=anchored?-Math.acos(clamp((l*l-.396**2-.344**2)/(2*.396*.344),-1,1)):knee-1.39*duck+.44*duck*move*max(0,cos(phase)*s)
  const angle=anchored?Math.atan2(reach,drop)+Math.acos(clamp((.396**2+l*l-.344**2)/(2*.396*l),-1,1)):thigh+1.09*duck-.36*duck*a
  joint.position.set(s*.084+(anchored?hip.position.x:0),anchored?pelvis:0,anchored?.058*duck:0)
  joint.rotation.set(angle,0,(.016+.099*duck)*s)
  if(fitting)joint.rotation.z=(style===1?.084:.036)*s-.022
  if(dance)joint.rotation.z=s*(.081+.136*swing)-hip.position.x*1.437
  if(fold)joint.rotation.set(lerp(angle,1.793,fold)+.667*duck,0,(.016+.138*fold)*s)
  if(seated){
   const tuck=sin(seated*Math.PI)
   joint.rotation.set(lerp(.119,1.601-slope,seated)-hip.rotation.x+tuck*.696,0,s*.084)
  }
  if(slide)joint.rotation.set(s===1?1.291:1.024,0,s*.182)
  if(cable)joint.rotation.set(.11+s*.23*sin(cable*4.72),0,.125*s)
  if(dive)joint.rotation.x+=s*.484*dive
  if(climbing)joint.rotation.set(hang?.97+s*.43*sin(Math.PI*pull):.92-.379*s*sin(phase),0,.064*s)
  joint.updateMatrix();joint.matrix.premultiply(anchored?root.matrix:hip.matrix);cast.write(bone,joint.matrix)
  child.position.set(0,-.396,0);child.rotation.set(bend,0,0)
  if(fold)child.rotation.x=lerp(bend,-1.418+.064*sin(1.137*time),fold)
  if(seated)child.rotation.x=-.125-.836*sin(seated*Math.PI)
  if(slide)child.rotation.x=s===1?-.642:-.199
  if(cable)child.rotation.x=-.588+s*.124*cos(cable*4.72)
  if(climbing)child.rotation.x=hang?-1.16:-1.093+.549*s*sin(phase)
  child.updateMatrix();child.matrix.premultiply(joint.matrix);cast.write(bone+1,child.matrix)
  ankle.position.set(0,-.344,0)
  ankle.rotation.set(seated?-.232*seated:anchored?-angle-bend-swing*.426*move:.02,-.079*s,0)
  ankle.updateMatrix();ankle.matrix.premultiply(child.matrix);cast.write(s<0?10:11,ankle.matrix)
  joint.position.set(s*.187,.402,0);joint.rotation.set(air?-.35:-.133-a*(.39+.51*run),0,s*(air?.76:.11+.082*run))
  if(fitting){
   joint.rotation.set(-.178+.044*sway,.032*s,.148*s)
   if(style===1&&s>0)joint.rotation.set(-.153,.12,.824)
   if(style===2&&s<0)joint.quaternion.setFromUnitVectors(down,forearm.set(-.251,.033,-.108).normalize())
   if(style===3&&s<0)joint.quaternion.setFromUnitVectors(down,forearm.set(-.119,.089,-.229).normalize())
  }
  if(sport){
   const fire=sport.animation
   const a=s>0?.24+Math.abs(sin(sport.dribble*4.187))*.58:.12
   joint.rotation.x=a+(2.21-a)*fire
   joint.rotation.z=s*(.16-.35*fire)
  }
  if(cheer){joint.rotation.x+=cheer*2.2;joint.rotation.z+=cheer*.55*s}
  if(umbrella&&s===1)joint.rotation.set(.652,0,.086)
  if(caseGrip&&s===1)joint.rotation.set(-.482,0,.28)
  if(fold)joint.rotation.set(lerp(joint.rotation.x,.419,fold),0,.04*s)
  if(reachDoor&&s===-1)joint.rotation.set(.162+.792*reachDoor,0,-.04-.351*reachDoor)
  if(strap&&s===1)joint.rotation.set(2.515,0,.212)
  if(slide)joint.rotation.set(s===1?.842:-.345,0,s*.539)
  if(cable)joint.rotation.set(2.633,0,.061*s)
  if(dive)joint.rotation.set(.079-.885*s*dive,0,s*(.76+.45*dive))
  if(climbing)joint.rotation.set(hang?2.415-1.57*pull:1.742+.649*s*sin(phase),0,s*.238)
  if(swim>.001)joint.rotation.set(swim*(move>.15?phase+(s>0?Math.PI:0):.42+.32*sin(time*3)),0,s*(.11+swim*(1.06-move*.76)))
  child.position.set(0,-.273,0);child.rotation.set(air?.76:.24+.87*run+.82*duck,.055*s,-.025*s)
  if(fitting){
   child.rotation.set(.326-.035*sway,.12*s,-.047*s)
   if(style===1&&s>0)child.rotation.set(.262,.141,-1.565)
   if(style>1&&s<0){
    if(style===2)forearm.set(.029+.121*sin(time*6.479),.291,-.087)
    else forearm.set(.151,.121,.207)
    child.quaternion.setFromUnitVectors(down,forearm.normalize().applyQuaternion(undo.copy(joint.quaternion).invert()))
   }
  }
  if(seated){
   const raise=seated*(.527+slope)
   joint.rotation.set(.264+raise*1.24+sin(time*5.463+s)*.163,0,s*(.226+raise*1.24))
   child.rotation.set(.87+raise*.16,.166*s,-.037*s)
  }
  if(sport)child.rotation.x=.29+sport.animation*.587
  if(cheer)child.rotation.x=.11+cheer*.505
  if(umbrella&&s===1)child.rotation.x=1.879
  if(caseGrip&&s===1)child.rotation.x=.082
  if(fold)child.rotation.set(lerp(child.rotation.x,.91,fold),.262*s*fold,-.351*s*fold)
  if(reachDoor&&s===-1)child.rotation.set(.35+.234*reachDoor,0,.17*reachDoor)
  if(strap&&s===1)child.rotation.x=.483
  if(cable)child.rotation.set(.454,0,0)
  if(slide)child.rotation.x=.312
  if(climbing)child.rotation.set(hang?.381+.419*pull:.672-.265*s*sin(phase),0,.071*s)
  if(activity&&(s===1||!hand))props?.arm(activity,time,s,hip,joint,child)
  if(dance){
   const up=.5+.5*sin(beat*.5+s*1.57)
   if(dance===4){
   // A short reach from the upper arm, followed by a forward forearm
   // over the faders. The free hand occasionally cues the room.
   const take=smooth(.04,.41,sin(.0625*beat+s*1.12))
   const up=s===1?Math.pow(max(0,sin(beat*.0625+.51)),13):0
   joint.rotation.set(.789+.157*sin(beat*.5+s)+1.512*up,-.132*s,s*(.339+.111*take))
   child.rotation.set(1.358-.112*groove*s-.991*up,.083*s,s*(-.611+.627*take))
  }else if(dance===1){
    joint.rotation.set(.263+groove*s*.49,.26*s,s*(.332+.161*low))
    child.rotation.set(1.249-.206*groove*s,0,-s*.447)
   }else if(dance===2){
    joint.rotation.set(2.011+.42*cos(beat),groove*.11,s*(.492+.22*up)+groove*.331)
    child.rotation.set(.52+.46*low,.119*s,-s*.195)
   }else{
    joint.rotation.set(.418+up*.738,.244*s,s*(.956+.571*groove))
    child.rotation.set(.378+.582*up,0,-s*.23)
   }
  }
  if(aim){
   const up=aim.lift+.297*duck+.051*run
   const vent=aim.charge>0?sin(Math.PI*clamp(aim.charge/1.235)):0
   if(s>0){
    joint.rotation.set(1.284+up-.251*aim.kick-.927*vent,-.11,.093)
    child.rotation.set(.785+.471*aim.kick+.606*vent,0,-.202)
   }else{
    const guard=clamp(aim.shield*6)
    joint.rotation.set(.725+up+.469*guard,.17,-.091-.439*guard)
    child.rotation.set(1.48-.148*vent,-.145,.957-.876*guard)
   }
  }else if(platter){
   joint.rotation.set(1.42-.32*platter,0,.181*s)
   child.rotation.set(.237+1.121*platter,0,-s*.383)
  }
  joint.updateMatrix();joint.matrix.premultiply(hip.matrix);cast.write(bone+2,joint.matrix)
  child.updateMatrix();child.matrix.premultiply(joint.matrix);cast.write(bone+3,child.matrix)
  if(hand)hand(child.matrix,s)
 }
}
function fightPose(actor:Fighter,cast:Cast,scale:number,t:number,rest:number){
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
  cast.write(i++,o.matrix)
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
  ankle.position.set(0,-.344,0)
  ankle.rotation.set(kicking?.16:-bend-thigh,s*.096,0)
  ankle.updateMatrix();ankle.matrix.premultiply(child.matrix);cast.write(s<0?10:11,ankle.matrix)
  const punching=!kicking&&(f.palm||s===f.hand)
  const reach=punching?f.extend:0
  const wind=punching?f.wind:0
  const brace=guard*.53+.31*hit
  joint.position.set(s*.187,.412,0)
  const base=.956+.052*breathe+.114*front+brace
  joint.rotation.set(lerp(base-.658*wind-.472*f.kick-.87*lose,2.072,reach),s*(.114+reach*.38),s*(.198+.38*wind+.46*f.kick+.45*hit-.257*reach))
  emit(joint,hip)
  child.position.set(0,-.272,0)
  child.rotation.set(lerp(1.92+.31*guard-.48*hit-.76*lose,.091,reach),.01*s,-s*(.495-.35*reach))
  emit(child,joint)
 }
}
export class People{
 gripPoint=new T.Vector3()
 otherHand=new T.Vector3()
 private followHand=(m:T.Matrix4,s:number)=>{(s===1?this.gripPoint:this.otherHand).set(0,-.283,0).applyMatrix4(m)}
 friends:Member[]=[]
 private bags:T.InstancedMesh
 private grip=new T.Vector3()
 private view=new T.Frustum()
 private sphere=new T.Sphere(new T.Vector3(),1.262)
 private umbrellas:T.InstancedMesh
 private cases:T.InstancedMesh
 private matrix=new T.Matrix4()
 cast:Cast
 props:StreetProps
 swimClub?:SwimClub
 hall?:RacketHall
 private tint=new T.Color()
 constructor(public d:Display,public world:World,private benches:Seat[]=[]){
  const bag=new Batch()
  bag.box(-.067,-.322,0,.205,.32,.33,0xffefda,S.cloth)
  bag.box(-.067,-.168,0,.208,.029,.342,0x574240,S.cloth)
  for(const s of [-1,1])bag.beam([-.062,-.166,.11*s],[0,0,0],.013,0xa39364)
  bag.box(-.175,-.309,0,.006,.103,.116,0x322f2e)
  this.bags=d.copies(bag.geometry(),126)
  this.bags.layers.set(SMALL);this.bags.frustumCulled=false;this.bags.count=0;d.scene.add(this.bags)
  const b=new Batch()
  const pt=(r:number,y:number,i:number):V=>[r*cos(TAU*i/10),y,r*sin(TAU*i/10)]
  for(let i=0;i<10;i++){
   const col=i%2?0xffffff:0xceced3
   b.tri([0,2.301,0],pt(.441,2.204,i),pt(.441,2.204,i+1),col,S.cloth)
   b.quad(pt(.441,2.204,i),pt(.753,1.942,i),pt(.753,1.942,i+1),pt(.441,2.204,i+1),col,S.cloth)
  }
  b.cyl(0,1.69,0,.015,1.283,0x777777,S.chrome,6)
  this.umbrellas=d.copies(b.geometry(),192)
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
  this.cases=d.copies(roll.geometry(),passengerCount)
  this.cases.layers.set(SMALL);this.cases.frustumCulled=false;this.cases.count=0;d.scene.add(this.cases)
  this.cast=new Cast(d)
  this.props=new StreetProps(d)
 }
 update(p:Driver,crowd:Pedestrian[],t:number,sport?:CourtSession,rain=0,game?:Game,head?:number){
  const cast=this.cast
  cast.begin(t);this.props.begin()
  const foot=p.mode==='foot',eye=this.d.camera.position,duel=game?.duel
  if(eye.x>1820&&eye.x<2400)this.hall??=new RacketHall(this.d)
  if(!this.swimClub&&dist2(eye,baths)<68**2)this.swimClub=new SwimClub(this.d)
  this.swimClub?.draw(cast,p,game?.swimRace,t,game?.hour??11)
  this.hall?.paint(cast,this.props,p,game?.rally,t,game?.hour??16)
  const visible=foot&&!game?.matinee&&!game?.swimRace&&!game?.congkak&&!game?.rally&&!game?.soar&&(!game?.home||game.home.showBody)&&!(game?.cable?.seated&&game.cable.view===1)&&!game?.wild&&!game?.ride&&!p.rail?.aboard&&!(game?.flight&&game.flight.time>0)&&(game?.relay?.boarding??0)<.774&&(dist2(p,eye)>.89||eye.y>p.y+2.62)
  const kit=game?.home?.displayKit??game?.fitting?.kit??game?.profile.kit??0
  const greeting=game?.canWave&&!game.fitting?game.t-game.greeting:100
  const dispatch=game?.dispatch
  if(dispatch&&dist2(eye,dispatch.call.wall)<128**2){
   for(let j=0;j<dispatch.call.seats.length;j++){
    const q=rescuePosition(dispatch,j)
    if(q.skin===1)continue
    const size=q.skin===4?.925:q.skin===0?1.052:1
    cast.swift(q.skin,q.y,q.speed)
    if(q.status==='safe')this.props.shadow(q.x,q.y,q.z)
    pose(cast,q.x,q.y,q.z,q.yaw,size,q.step,q.speed,false,t+j,null,q.duck,undefined,0,false,false,
     0,0,false,undefined,-1,this.props,q.wave?'wave':undefined,.067*sin(j+t*1.517))
   }
   for(let j=0;j<5;j++){
    const q=receptionLine(dispatch,j)
    cast.swift(6+j,q.y,0)
    this.props.shadow(q.x,q.y,q.z)
    const signal=dispatch.driving&&j===2||dispatch.saved&&j===0
    pose(cast,q.x,q.y,q.z,q.yaw,j===1?1.076:1,t,0,false,t+j,null,0,undefined,dispatch.stage==='fold'?.922:0,
     false,false,0,0,false,undefined,-1,this.props,signal?'wave':j===4?'text':undefined,.16*sin(j+t*.671))
   }
  }
  if(!dispatch&&dist2(eye,watchDesk)<65**2){
   for(const [id,x,z,yaw] of [[6,-610.64,638,2.79],[7,-627.96,632.43,-1.463],[8,-627.04,632.765,1.788]]){
    if(dist2({x,z},p)<1.13)continue
    cast.swift(id,.229,0);this.props.shadow(x,.229,z)
    pose(cast,x,.229,z,yaw,1,t,0,false,t+id,null,0,undefined,0,false,false,0,0,false,undefined,-1,this.props,
     id===6?'wave':id===7?'text':undefined,.092*sin(t+id))
   }
  }
  const cab=game?.cab
  if(cab){
   const q=cab.passenger(p),f=cab.fare
   const talking=cab.line&&cab.t<1.2+cab.line.length*.137&&cab.phase!=='bye'
   const syllable=talking?(.5+.34*sin(t*26)+.16*sin(t*43))*(.75+.24*cos(t*7.33)):0
   cast.passenger(cab.n,f.swatch,q.y,q.speed,syllable)
   if(q.fold<.25)this.props.shadow(q.x,q.y,q.z)
   pose(cast,q.x,q.y,q.z,q.yaw,lerp(.969,.878,q.fold),q.step,q.speed,false,t,null,q.duck,undefined,0,false,false,0,.619,false,undefined,-1,this.props,q.wave?'wave':undefined,-q.gaze,q.fold,q.reach)
  }else if(game&&!game.inRun&&!game.online){
   for(const [i,a] of fares.entries()){
    const q=a.pick.ped
    if(dist2(q,eye)>48**2||dist2(q,eye)<.94||dist2(p,q)<(foot?.63:3.2))continue
    cast.passenger(i,a.swatch,q.y,0)
    this.props.shadow(q.x,q.y,q.z)
    pose(cast,q.x,q.y,q.z,q.yaw,.969,0,0,false,t,null,0,undefined,0,false,false,0,0,false,undefined,-1,this.props,dist2(p,q)<34**2?'wave':'text')
   }
  }
  const table=game?.chess&&tableSites(this.world)[game.chess.place]
  const house=game?.home
  if(house&&house.showBody&&(house.seated||house.page==='wardrobe')){
   cast.player(kit,0,p.y,0)
   if(house.page==='wardrobe'){
    const d=where({x:-7.494,z:-.204})
    pose(cast,d.x,p.y,d.z,-Math.PI*.5+.21*Math.sin(house.poseTime*.783),1,0,0,false,t,null,0,undefined,0,false,false,0,0,false,undefined,1,this.props)
   }else{
    const bench=house.page==='bench'
    const d=where(bench?{x:14.41,z:11.172}:{x:-5.484,z:5.571})
    pose(cast,d.x,p.y,d.z,bench?Math.PI:-Math.PI*.5,1,0,0,false,t,null,0,undefined,0,false,false,0,.565,false,undefined,-1,this.props)
   }
  }else if(table&&game?.chess){
   const a=game.chess
   const host=offset(table,table.yaw,.971)
   const player=offset(table,table.yaw,-.971)
   cast.neighbour(a.place,a.elapsed<2.76||a.motion?.429+.375*sin(t*23.793):0)
   const time=a.view===2||a.panel==='tables'||a.panel==='puzzles'?t:1.867+.778*sin(t*1.232)
   pose(cast,host.x,.181,host.z,table.yaw+Math.PI,1.036,0,0,false,time,null,0,undefined,0,false,false,0,.43,false,undefined,-1,this.props,'think')
   if(a.view===2||a.panel==='tables'||a.panel==='puzzles'){
    cast.player(kit,0,.181,0)
    pose(cast,player.x,.181,player.z,table.yaw,1,0,0,false,t,null,0,undefined,0,false,false,0,.43,false,undefined,-1,this.props,'play')
   }
  }else if(game?.cruise){
   const h=game.cruise.passenger
   cast.player(kit,0,h.y,0)
   pose(cast,h.x,h.y,h.z,h.yaw,.994,0,0,false,t,null,0,undefined,0,false,false,0,.548,false,undefined,-1,this.props,'camera')
  }else if(game?.mix){
   const h=deckHost
   cast.player(kit,0,h.y,0)
   pose(cast,h.x,h.y,h.z,h.yaw,1.017,0,0,false,game.mix.beat,null,0,undefined,0,false,false,0,0,false,undefined,-1,this.props,undefined,0,0,0,4)
  }else if(game?.congkak){
   const a=game.congkak,desk=lodges[a.venue]
   const time=1.657+.744*sin(t*1.231)
   cast.neighbour(a.game===1?0:1,a.moving?.075+.176*sin(t*15.94):0)
   pose(cast,desk.x,.198,desk.z-1.034,Math.PI,1.029,0,0,false,time+.93,null,0,undefined,0,false,false,0,.487,false,undefined,-1,this.props,'think')
   cast.player(kit,0,.198,0)
   pose(cast,desk.x,.198,desk.z+1.034,0,1,0,0,false,time,null,0,undefined,0,false,false,0,.487,false,undefined,-1,this.props,'play')
  }else if(duel){
   const bow=sin(Math.PI*clamp((duel.intro-.5)/.981))
   cast.player(kit,0,p.y,duel.me.speed)
   fightPose(duel.me,cast,1,t,bow)
   cast.player(kit,duel.level+1,duel.foe.y,duel.foe.speed)
   fightPose(duel.foe,cast,[1.044,.987,1.083][duel.level],t+.8,bow)
  }else if(visible||head!==undefined){
   cast.player(kit,0,p.y,p.speed,head!==undefined)
   const a=game?.tide,weapon=a?.phase==='fight'?a.fight:undefined,platter=a?.phase==='needle'?clamp((a.age-2.007)*.823):0
   const body=weapon||head===undefined?p.yaw:head+.433*sin(p.yaw-head)*clamp(p.speed/3)
   pose(cast,p.x,p.y,p.z,body,1,p.step,p.speed,p.air,game?.dance&&clubFloor(p)?this.d.uniforms.uClub.value.x:game?.dance&&p.y>19.9?t*109/60:t,weapon||platter?this.followHand:null,p.duck,sport,0,false,false,p.swim,game?.cable?.seated?.483:0,false,game?.roofs||game?.relay,game?.fitting?.pose,this.props,greeting<2.12?'wave':undefined,0,game?.cable?.seated?1:0,0,game?.dance,weapon,platter,game?.dragon?.pos)
  }
  if(game?.heat)for(const unit of game.patrol.units){
   const q=unit.agent
   if(!q||dist2(eye,q)>116**2||dist2(eye,q)<.31)continue
   cast.patrol(unit.id,q.y,q.speed,dist2(eye,q))
   this.props.shadow(q.x,q.y,q.z)
   pose(cast,q.x,q.y,q.z,q.yaw,unit.id%2?.984:1.039,q.step,q.speed,false,t,null,0,undefined,0,false,false,0,0,false,undefined,-1,this.props,undefined,-q.scan*.685)
  }
  if(game&&!game.fitting)for(const q of this.friends){
   if(dist2(q,eye)>123**2||dist2(q,p)<.212&&abs(q.y-p.y)<1.5)continue
   cast.player(q.kit??0,0,q.y,q.speed)
   pose(cast,q.x,q.y,q.z,q.yaw,1,q.step??0,q.speed,!!q.air,t,null,q.duck,undefined,0,false,false,q.swim,0,false,undefined,-1,this.props,q.emote>0?'wave':undefined,0,0,0,q.dance)
   if(!q.air&&!q.swim)this.props.shadow(q.x,q.y,q.z)
  }
  if(dist2(eye,shop)<37**2&&eye.y<11)for(const side of [-1,1])for(let i=0;i<2;i++){
   const x=shop.x+side*(3.688+2.403*i),z=shop.z-5.971
   if(!game?.fitting&&eye.z<shop.z+3&&dist2({x,z},eye)>1){
    cast.player(side===1?i===1?6:1:i===1?5:2,0,.977,0)
    pose(cast,x,.977,z,side*(i?.291:-.411),1,0,0,false,2+i*3,null)
   }
  }
  this.umbrellas.count=0
  if(game?.quarter){
   const race=game.quarter,street=strips[race.track]
   for(const start of [0,line]){
    const target=offset(street,street.yaw,start)
    if(dist2(target,eye)>109**2)continue
    for(const side of [-1,1])for(let i=0;i<46;i++){
     if(side<0&&(race.completed||race.view===1))continue
     const id=(side>0?90:0)+(start?151:0)+i
     const q=offset(target,street.yaw,(i-18.5)*1.076+.213*sin(7.48*id),(8.393+.452*sin(41.3*id))*side)
     const d=dist2(q,eye)
     if(d<1.73||!cast.citizen(id*131+48,(id*7)%outfits.length,d,.07,0))continue
     const cheer=clamp(.612+.37*sin(t*5.331+id*5.146))*(id%3===1?.17:1)
     const y=.063+cheer*.167*max(0,sin(t*12+id))
     pose(cast,q.x,y,q.z,heading(q,target)*.88+.12*heading(q,p),.935+.037*(i%4),id,0,false,t+i,null,0,undefined,cheer)
    }
   }
  }
  if(duel)for(let i=0;i<29;i++){
   const a=i*TAU/29
   const radius=ringRadius+1.36+.78*sin(i*8.319)
   const x=guild.x+radius*cos(a),z=guild.z+radius*sin(a)
   if(dist2({x,z},eye)<3.6)continue
   if(!cast.citizen(423+i*157,(i*7+2)%outfits.length,dist2({x,z},eye),.2,0))continue
   const wave=duel.outro>0?1:duel.impact?clamp(1.4-3*duel.impact.age-.085*(i%9)):0
   pose(cast,x,.201+wave*.094*max(0,sin(t*18+i)),z,heading({x,z},guild),.92+i%4*.043,i,0,false,t+i,null,0,undefined,wave)
  }
  if(sport)for(let i=0;i<12;i++){
   const side=i%2===0?1:-1
   const q={x:sport.court.x+side*(2.37+Math.floor(i/2)*1.162),z:sport.court.z-15.26+.291*sin(i*6.119)}
   const wave=sport.hit?clamp((sport.age-sport.hitTime-.026*(i%5))*6.19):0
   if(!cast.citizen(91+i*135,(i*7+1)%outfits.length,dist2(q,eye),.18,0))continue
   pose(cast,q.x,.174+wave*.14*max(0,sin(t*19+i)),q.z,heading(q,p),.917+i%4*.037,i,0,false,t+i,null,0,undefined,wave)
  }
  const range=[62,91,127][this.d.quality],cam=this.d.camera.position
  this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.d.camera.projectionMatrix,this.d.camera.matrixWorldInverse))
  const hidden=(p:{x:number;z:number},h:number)=>{
   if(dist2(p,cam)<2.02**2)return false
   this.sphere.center.set(p.x,h+.86,p.z)
   return !this.view.intersectsSphere(this.sphere)||this.d.sight?.object(p.x,p.z,h+2.71,1.484)
  }
  if(dist2(bayPark,cam)<(range+85)**2){
   const patron=(i:number,x:number,z:number,y:number,yaw:number,kind?:Activity,sitting=0,dance=0,pace=0)=>{
    const q={x,z},d=dist2(q,cam)+(cam.y-y)**2
    if(d>range*range||d<.41||hidden(q,y))return
    const under=cam.x>282.1&&cam.x<371.15&&abs(cam.z-567.5)<61.35&&cam.y<20.68
    if(under&&abs(cam.y-y)>6.246||!sitting&&abs(p.y-y)<1.6&&dist2(q,p)<(foot?.62:6.15))return
    const staff=kind==='cook'
    if(!cast.citizen(4119+713*i,(i*7+1)%outfits.length,d,y,pace,staff))return
    if(!staff)this.props.shadow(x,y+.016,z)
    const size=staff?1.063:.957+i%5*.025
    pose(cast,x,y,z,yaw,size,pace?2.97*t+i:i,pace,false,dance?t*109/60+i*.293:t+i,null,0,undefined,0,false,false,0,sitting,false,undefined,-1,this.props,kind,0,sitting?1:0,0,dance)
   }
   for(let i=0;i<market.length;i++){
    const a=market[i]
    patron(i,a.x+.681*sin(t*1.068+i*4.142),a.z+1.939,apron+.071,Math.PI+.194*cos(t*1.068+i*4.142),'cook')
    patron(108+i,a.x+.388,a.z+4.119,apron+.019,.045,i%2?'text':'wave')
    for(let j=0;j<4;j++){
     const x=a.x+(j%2?2.73:-2.73),z=marketRows[j>>1],k=i*4+j
     for(let r=0;r<2;r++){
      if((k*3+r*5)%9<3)continue
      const yaw=(r+(k%2)*.5)*Math.PI
      const pos=offset({x,z},yaw,-1.046)
      patron(11+k*2+r,pos.x,pos.z,apron+.015,yaw,(k+r)%3===0?'text':undefined,.491)
     }
    }
   }
   const roof=floorY(3)
   patron(43,stage.x,stage.z+2.91,roof+1.322,Math.PI,undefined,0,1)
   for(let i=0;i<33;i++){
    const x=stage.x+(i%11-5)*2.117+.54*sin(i*9.536)
    const z=stage.z+8.123+Math.floor(i/11)*3.983+.742*sin(i*6.761)
    patron(45+i,x,z,roof+.024,heading({x,z},stage)+.342*sin(i*4.412),undefined,0,i%3+1)
   }
   for(let i=0;i<deckCars.length;i++){
    const s=deckCars[i]
    for(const k of [-1,1]){
     const q=offset(s,i<3?Math.PI:0,5.261,k*1.979)
     patron(78+i*2+(k+1)/2,q.x,q.z,roof+.011,heading(q,s),i%2?'text':undefined)
    }
   }
   for(let i=0;i<showroom.length;i++){
    const s=showroom[i],u=.235*t+i*1.48
    const q=offset(s,i<4?Math.PI:0,5.476,3.79*sin(u))
    const v=cos(u)
    const yaw=heading(q,s)+1.202*v
    patron(94+i,q.x,q.z,s.y+.024,yaw,abs(v)<.224?'text':undefined,0,0,.86*abs(v))
   }
  }
  this.cases.count=0
  if(dist2(hall,cam)<(range+118)**2)for(let i=0;i<passengerCount;i++){
   const a=visitor(i,t)
   if(dist2(a,cam)>range*range||dist2(a,cam)<2.61||dist2(a,p)<(foot?.5:4.66)||hidden(a,.17))continue
   if(!cast.citizen(943+i*613,a.skin,dist2(a,cam),.178,a.speed))continue
   this.props.shadow(a.x,.178,a.z)
   pose(cast,a.x,.178,a.z,a.yaw,a.size,a.step,a.speed,false,t+i,null,0,undefined,0,false,!!a.caseColor,0,0,false,undefined,-1,this.props,!a.caseColor&&i%3===0?'text':undefined)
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
   if(dispatch&&dist2(a,dispatch.call.truck)<20**2)return
   if(game?.matinee?.id===1&&inPictureLane(a))return
   if(table&&dist2(a,table)<1.41**2)return
   if(game?.wild&&(dist2(a,cam)<dist2(game.wild.site.at,cam)+2.72||dist2(a,game.wild.site.at)<1.423))return
   if(cab?.locked&&dist2(p,a)<6.4**2)return
   if(abs(a.y-cam.y)>range||dist2(a,cam)>range*range||dist2(a,cam)<(a.sit||a.grip?.255:.636)||abs(a.y-p.y)<2&&dist2(a,p)<(foot?.317:3.8)||hidden(a,a.y))return
   const depth=dist2(a,cam)+(a.y-cam.y)**2
   if(a.regular!==undefined&&depth<43**2){
    cast.neighbour(a.regular,.4*smooth(.568,.987,sin(t*3.29))*sin(t*21.956))
    this.props.shadow(a.x,a.y,a.z)
    pose(cast,a.x,a.y,a.z,a.yaw,1.036,0,0,false,t+a.step,null,0,undefined,0,false,false,0,.43,false,undefined,-1,this.props,a.activity)
    return
   }
   if(!cast.citizen(a.seed,a.skin,depth,a.y,a.speed,a.activity==='cook'||a.crew))return
   if(depth<48**2&&!a.swim)this.props.shadow(a.x,a.y,a.z)
   const umbrella=!a.cover&&rain>(.133+(a.seed%31)*.017)&&dist2(cam,a)<69**2&&this.umbrellas.count<192
   if(umbrella){
    this.tint.setRGB(...color(outfits[a.skin]))
    const id=this.umbrellas.count++,c=cos(a.yaw),s=sin(a.yaw)
    this.matrix.makeRotationY(-a.yaw)
    this.matrix.setPosition(a.x+c*.226+s*.315,a.y+.035*sin(a.step*2),a.z+s*.226-c*.315)
    this.umbrellas.setMatrixAt(id,this.matrix)
    this.umbrellas.setColorAt(id,this.tint)
   }
   const response=greeting-.247-(a.seed%19)*.037
   const hello=response>0&&response<1.794&&dist2(p,a)<61&&abs(p.y-a.y)<1.98&&!a.grip&&!a.panic&&a.activity!=='cook'&&cos(a.yaw-heading(a,p))>-.11
   const doing=!a.swim&&!a.dance&&depth<=[19,28,36][this.d.quality]**2&&!umbrella?(hello?'wave':occupation(a)):undefined
   const carrying=doing!=='camera'&&a.bag&&this.bags.count<126
   const gaze=hello?sin(a.yaw-heading(a,p))*.792:depth<81&&foot&&!doing&&dist2(p,a)<26&&abs(p.y-a.y)<1.7?sin(a.yaw-heading(a,p))*.621*(1-dist2(a,p)/26):0
   const playTime=a.pulse??t+(a.activity==='play'||a.activity==='think'?a.step:a.seed%171)
   pose(cast,a.x,a.y,a.z,a.yaw,a.dance===4?1.017:a.activity==='cook'?1.066:.925+(a.seed%131)/1000,a.step,a.speed*(a.panic?3:1),false,playTime,carrying?((m,s)=>{
    if(s===-1){
     const id=this.bags.count++
     this.grip.set(0,-.308,-.021).applyMatrix4(m)
     this.matrix.makeRotationY(-a.yaw).setPosition(this.grip)
     this.bags.setMatrixAt(id,this.matrix)
     this.bags.setColorAt(id,this.tint.setRGB(...color([0xe0e2ca,0x5f9f95,0xfc9673,0x9483a7,0xf8c888][a.seed%5])))
    }
   }):null,0,undefined,0,umbrella,false,a.swim,a.sit,a.grip,undefined,-1,this.props,doing,gaze,a.sit?1:0,0,a.dance)
  }
  islandLife(cam,range,t,game?.hour??14,rain,show,game)
  reception(cam,t,show,game?.tide?.reactive?1:0,game?.tide?.phase==='groove')
  if(!game?.relay)commuters(game?.railTime??t,cam,range,show)
  if(cam.y<22){
   if(game?.cycle)supporters(game.cycle,cam,range,t,show)
   amberLife(cam,t,game?.hour??16,show)
   stepInside(cam,this.d.uniforms.uClub.value.x,game?.hour??16,show,!!game?.mix)
   riversideLife(cam,range,t,game?.hour??16,rain,show,game?.cruise?.launches)
   eastLife(cam,range,t,game?.hour??16,rain,show)
   fairPeople(cam,range,t,game?.hour??16,show)
   gelamCrowd(cam,t,rain,show)
   streetLife(this.benches,cam,range,t,rain,show)
   shoppingGroups(this.world,cam,Math.min(77,range),t,show)
  }
  for(const a of crowd)show(a)
  tourists(cam,range,t,show)
  quayCrowd(cam,range,t,show)
  guildVisitors(cam,t,show)
  promenade(this.world,cam,range,t,show,game?.hour)
  if(game&&!game.online)queueAtStops(game,cam,range,show)
  this.bags.visible=!!this.bags.count
  this.bags.instanceMatrix.needsUpdate=true
  if(this.bags.instanceColor)this.bags.instanceColor.needsUpdate=true
  this.umbrellas.visible=this.umbrellas.count>0
  this.umbrellas.instanceMatrix.needsUpdate=true
  if(this.umbrellas.instanceColor)this.umbrellas.instanceColor.needsUpdate=true
  this.props.end();cast.end()
 }
}
