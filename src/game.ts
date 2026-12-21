import {abs,along,at,clamp,cos,decay,dist,dist2,floor,fmtTime,heading,hypot,lerp,max,meters,min,mix,mod,offset,P,polyLength,Pose,RNG,round,sin,smooth,TAU,wrap} from './math'
import {RoadNetwork,World,district,districtNames,docks,garages,helipads,roadPose,spawn,stations,trapSites,water} from './world'
import {station,swift,turningApron,watchDesk} from './firePlot'
import {FireShift,validShift,type DispatchFX,type ServiceCard} from './fireShift'
import {StuntRun,meetStart,meetTime} from './stunt'
import {destinations as amStops,directions,floorLabel,liftSide,pointAt} from './amberVisit'
import {amberPlot,deckOf,visitSky} from './amberPlan'
import {boothNear,booths,stamps,showSpot} from './quay'
import {BayShow,bayLength} from './bay'
import {RailTrip,Direction,direction,nearStation,platformPose,platformHeight,goesFrom,coachDoor,railNames} from './rail'
import {Rally,type RallySound} from './rally'
import {Matinee,type ProductionSound} from './matinee'
import {completeTrilogy} from './marquee'
import {PearlShow,type BanSound} from './pearlShow'
import {ShortCourse,type WaterCue,meets} from './shortCourse'
import {ShellMatch,type ShellSound,lodgeNames} from './shellMatch'
import {screenings,bathDoor,shellDoors,shuttleDoors,courtsEast} from './townPlan'
import {courtFloor} from './shuttle'
import {Peloton,races as timeTrials,veloMark} from './peloton'
import {bicycleCorner} from './marinePark'
import {bintangModel,cycleModel,sidecarModel,bikeModel,CarPose,cars,Driver,Input,landingPose,modelsForSale,neutral,paint} from './vehicles'
import {Traffic,resolveVehicle} from './traffic'
import {lockTime} from './nightwatch'
import {Slide,bySteps,tail,landingPad} from './playground'
import {TableGame,tableNear,regulars,doorCount,boardName,tableSites} from './teaHouse'
import {Chase,loaners,loanRadius,serviceBox,nightFiles} from './chase'
import {footRoute} from './searchPaths'
import {Outing,radius as photoRadius} from './outing'
import {outings} from './filmRoute'
import {EastDesk} from './eastDesk'
import {walkToDish,eastVisits,counterAt,findDish,eastDoor,across} from './eastTravel'
import {onShift} from './nightOut'
import {Opponent} from './pilot'
import {approachPath,coachModel,onLine,stops,stopNear} from './line'
import {guild,atRing,dojoName} from './guild'
import {Sparring,SparSound,stance} from './spar'
import {BusFleet,BusShift,Ride,serviceStops,serviceTime,startBus} from './bus'
import {Concert,concertPose,showLength,TapSound,venue} from './concert'
import {Airlift,launchPose,rafts,Regatta,rescueLimit,rescueRadius,rescueRoute,seaPar,seaWidth,sortie,straitCourse} from './strait'
import {views} from './postcards'
import {overnight,lanePoint} from './eastLots'
import {motorPool} from './terraces'
import {liftNear,lifts,closestLift,onLaunch} from './decks'
import {Wings,glideRoutes,launchPose as baseJump,endGlide} from './glide'
import {exhibit,pier} from './lotus'
import {CourtSession,courts,courtNear,PlaySound} from './hoops'
import {Infiltration,entry,exhibits,exhibitsText,finalLeg,getaway,pickup,relays,scanAction,scanRadius,yardLimit} from './harbor'
import {Shift,stalls,stallNear,orderTarget} from './food'
import {activities,cast,chapters,challenges,courses,finales,Line,Race,Stage,tapeLines,tapes,taxiStops} from './content'
import {cleanProfile,defaultOptions,GhostFrame,Preferences,Profile} from './save'
import {Relay,relayStart,finalPickup} from './relay'
import {Rooftops,roofPar} from './rooftopRun'
import {nearStairs,roofCards,roofSpawn,rooftopRoutes,stairs} from './roofs'
import {gelamGate} from './gelam'
import {onFloor,rhythms} from './reception'
import {onVoyage,sleeveNear,sleeves,destinations} from './vinyl'
import {byLobby,fromLobby,fromRoof} from './apartment'
import {bend,entrance,levelOf,carGate,liftDoor,floorNames,market,showroom,inGrounds,onHelix} from './spiral'
import {bySpiral,eats,type ClubPage,eventsNear,visitFloor,dancingHere,showcaseSpot} from './club'
import {DriveLab,validEvent,courseStart,trialName} from './driveLab'
import {Flat} from './flat'
import {Purser} from './purser'
import {landing,aboard,shipTransfer,flightPad,flightDoor,skiff,aftBoat} from './liner'
import {outside,atBoutique,runway,dress} from './atelier'
import {collection} from './wardrobe'
import {factory,validFinish} from './finish'
import {pitStop} from './serviceLots'
import {fares,fareNear,cabPosition} from './fares'
import {CabTrip,cabBook,cabRadius,Receipt} from './cab'
import type {Quarter} from './quarter'
import {Lap,RecordLine,readLap,writeLap,playback,signedTime} from './timecard'
import type {Lighting} from './render'
import {TideRaid,type RaidCue} from './tide'
import {Fieldwork} from './fieldwork'
import {sites} from './habitats'
import {summary as raidSummary,type Take} from './undertow'

export type JobId='fire'|'picture'|'puppet'|'splash'|'congkak'|'shuttle'|'cycle'|'outing'|'race'|'taxi'|'courier'|'drift'|'heat'|'yard'|'hoops'|'sea'|'rescue'|'concert'|'bus'|'flight'|'spar'|'bike'|'bay'|'relay'|'cab'|'roofs'|'tide'|'wild'|'chess'|'dragon'|'home'|'spiral'
export type Sound=`pin${PinCue}`|'chop'|'wok'|'plate'|'burn'|'click'|'win'|'gate'|'alert'|'bump'|'fail'|'jump'|'land'|'grab'|'horn'|'enter'|'exit'|'boost'|'pass'|'thunder'|'snap'|'stamp'|'pulse'|'rainBell'|'bell'|'busDoor'|'busNext'|'railOpen'|'railApproach'|'railClose'|'myna'|'stone'|'captureStone'|'checkStone'|PlaySound|TapSound|SparSound
type Trial=Omit<RecordLine,'ghost'|'elapsed'|'track'>&{target?:Lap;delta?:number}
export type Job={kind:JobId;title:string;elapsed:number;index:number;points:P[];score:number;streak:number;count:number;limit:number;held:number;wear:number;track:number;ghost:GhostFrame[];rivals:Opponent[];lap?:Trial;yard?:Infiltration;hoops?:CourtSession;sea?:Regatta;rescue?:Airlift;concert?:Concert;bus?:BusShift;flight?:Wings;spar?:Sparring;bike?:StuntRun;bay?:BayShow;relay?:Relay;trip?:Outing;cycle?:Peloton;dispatch?:FireShift;matinee?:Matinee;pearl?:PearlShow;swimRace?:ShortCourse;congkak?:ShellMatch;rally?:Rally;cab?:CabTrip;roofs?:Rooftops;tide?:TideRaid;wild?:Fieldwork;chase?:Chase;chess?:TableGame;dragon?:Slide;home?:Flat;spiral?:DriveLab}
import {launchIndex,runways} from './wingRoutes'
import {berth} from './jetty'
import type {WakeLine} from './raceTrace'
import {WakeRace} from './wakeline'
import {courseNames,skiPort,walkSki} from './regatta'
import {Soaring} from './soaring'
import {chime,nearChime,scopeAt} from './paths'
import {CableRide,cabins,cableDoor,stationNear} from './cable'
import {kitchens,tasted,underAwning} from './tasting'
import {bookSize,fullBook,mailboxes,nearbyBox,onHoliday,stampBit,visits} from './isle'
import {PinTable,buttons,pinGoal,type PinCue} from './pins'
import {RiverFilm,reels} from './riverFilm'
import {NightSet,parseGroove,type SetMode} from './nightSet'
import {deckHost,ticketDesk,deskSpot,clubDeck,clubNeedle,stairsQuay,glassHall,riverClub,riverGates,riverTitles,clubFloor} from './riverPlan'
export type Panel='amber'|'quay'|'ember'|'east'|'wake'|'island'|'spiral'|'choice'|'end'|'garage'|'metro'|'retry'|'result'|'stall'|'picture'|'outfit'
export type Event={sound?:Sound;dispatch?:DispatchFX;foley?:ProductionSound;drum?:BanSound;splash?:WaterCue;seed?:ShellSound;volley?:RallySound;scope?:number;raid?:RaidCue;sample?:number;notice?:string;detail?:string;banner?:string;line?:Line;panel?:Panel;save?:boolean;snap?:boolean;amount?:number}
export type PointOfInterest=P&{name:string;kind:string;id:number}
export type Objective=P&{text:string;name:string;kind:string;radius:number;alt?:number}
export type Result={name:string;copy:string;pay:number;win:boolean;job:JobId|'story';track:number;receipt?:Receipt;take?:Take}
const blankResult=():Result=>({name:'',copy:'',pay:0,win:false,job:'story',track:0})
const money=(n:number)=>'S$ '+Math.round(n).toLocaleString('en-US')
function nearest<T extends P>(a:T[],p:P,r:number){
 let best:undefined|T
 for(const q of a){const d=dist(p,q);if(d<r){best=q;r=d}}
 return best
}
function copyFrame(p:Pose):GhostFrame{return [round(p.x*10),round(p.z*10),round(p.y*10),round(wrap(p.yaw)*1000)]}
export class Game{
 p:Driver
 traffic:Traffic
 fleet:BusFleet
 ride:Ride|null=null
 private railShift=0
 get railTime(){return this.t+this.railShift}
 get rail(){return this.p.rail}
 courses:Race[]
 parked:(CarPose & {durability?:number;boost?:number;loan?:boolean})[]=[]
 job:Job|null=null
 waypoint:P|null=null
 t=0;hour=18.42;wet=.54;rain=0;flash=0;damage=0;boost=0;braking=0
 heat=0;sight=0;escapeTime=0;arrest=0
 stageTimer=0;lastJump=0;drift=0;driftTime=0;chain=1
 gps:P[]=[];remaining=0;turn=0;turnDistance=0
 ghost:Pose|null=null
 ghostModel=0
 lastRun:Lap|null=null
 rematch?:Lap
 bestLap(track:number){
  const a=readLap(this.profile.reels[track]||'',this.courses)
  return a?.track===track&&abs(a.seconds-this.profile.records[track])<.001?a:null
 }
 online=false
 greeting=-10
 east=new EastDesk()
 get inEast(){return across(this.p)}
 get easternDoor(){
  if(this.inRun||this.online||this.p.mode!=='foot'||this.p.deck||this.p.air)return
  return eastDoor(this.p,this.hour)
 }
 visitEast(id:number,sunset=false){
  const q=eastVisits[id]
  if(this.inRun||this.online||!q||!Number.isInteger(id))return false
  this.profile.story=false;this.waypoint=null;this.pausedFor=null
  this.applyCar();this.warp(q,'foot')
  if(sunset){this.hour=q.hour;this.wet=id===1||id===2?.61:.213}
  this.east.visit=id
  this.navigate();this.sound('enter');this.save()
  this.notice(q.area+'　·　'+q.name,q.tip)
  return true
 }
 kitchen:Shift|null=null
 picture=0
 nourished=0
 repair=0
 quarter?:Quarter
 result:Result=blankResult()
 pausedFor:Panel|null=null
 fitting:{kit:number;pose:number}|null=null
 events:Event[]=[]
 autoSave=false
 private rng=new RNG(3761)
 private cooldown=0;private routeTime=0;private lastTrap=0;private flashTime=0;private impactCd=0;private passed=new Set<number>()
 get patrol(){return this.traffic.watch}
 wake?:WakeRace
 get waterClub(){return this.holiday&&this.p.mode==='foot'&&walkSki(this.p)}
 skiLaunch(id:number,manual=!this.prefs.assist,opponent?:WakeLine){
  if(!Number.isInteger(id)||!courseNames[id]||this.online||this.inRun&&!this.wake)return false
  this.waypoint=null;this.pausedFor=null;this.profile.story=false
  const a=new WakeRace(id,manual),q=a.bike
  if(opponent&&opponent.track===id)a.chase=opponent
  this.warp({x:q.x,y:q.y,z:q.z,yaw:q.yaw},'boat')
  this.wake=a;this.p.ski=true
  this.syncSki();this.sound('enter');this.navigate();this.save()
  return true
 }
 beachClub(){
  if(this.online||this.inRun&&!this.wake)return false
  this.pausedFor=null;this.profile.story=false;this.waypoint=null
  this.warp({...skiPort,y:this.w.ground(skiPort)},'foot')
  this.navigate();this.save();this.sound('exit')
  return true
 }
 private syncSki(){
  const p=this.p,b=this.wake!.bike
  p.x=b.x;p.y=b.y;p.z=b.z;p.yaw=b.yaw;p.vx=b.vx;p.vy=b.vy;p.vz=b.vz
  p.speed=b.speed;p.side=b.slip;p.roll=b.roll;p.pitch=b.pitch;p.steering=b.nozzle
  p.boost=b.energy;p.boosting=b.jet;p.air=b.airborne;p.grounded=!p.air;p.onRamp=!!b.ramp
  p.rpm=clamp(.073+b.power*.51+abs(b.speed)*.0124)
 }
 private skiTick(k:Input,dt:number){
  const a=this.wake!,p=this.p
  const old=a.bike.distance,closed=a.grace>=2.082
  const event=a.update(k,dt,this.rain)
  this.syncSki()
  p.odometer+=a.bike.distance-old;this.profile.distance+=a.bike.distance-old
  if(event==='finish'){
   const pay=a.settle(this.profile.wakes[a.id],this.profile.callsign);this.profile.money+=pay
   this.sound('win');this.save()
  }else if(event==='count')this.sound('click')
  else if(event==='boost'||event==='go')this.sound('boost')
  else if(event==='gate'||event==='wash')this.sound('pass')
  else if(event==='lap'||event==='touch')this.sound('gate')
  else if(event==='hop'||event==='takeoff')this.sound('jump')
  else if(event==='shoal'||event==='bump'||event==='wipeout'){
   this.damage=event==='wipeout'?.664:.176;this.sound('bump')
  }else if(event==='miss'||event==='recover')this.sound('alert')
  if(a.finished&&!closed&&a.grace>=2.082)this.open('wake')
 }
 soar?:Soaring
 get launchSite(){
  const p=this.p
  return p.mode==='foot'&&!this.inRun&&!this.online&&p.y>40&&p.z>1280?launchIndex(p):-1
 }
 launchWing(id:number,manual=!this.prefs.assist,free=false){
  if(!Number.isInteger(id)||!runways[id]||this.online||this.inRun&&!this.soar)return false
  this.waypoint=null;this.pausedFor=null;this.profile.story=false
  this.warp(runways[id],'foot')
  const a=this.soar=new Soaring(id,manual,free)
  a.start(this.p);this.sound('enter');this.navigate();this.save()
  return true
 }
 landWing(here=false){
  const a=this.soar
  if(!a)return false
  const id=a.id,stay=here&&a.win
  this.pausedFor=null
  this.warp(stay?{...this.p.pose(),y:this.w.ground(this.p)}:runways[id],'foot')
  if(!stay)this.p.deck=id===1?'crescent':id===2?'beacon':null
  this.navigate();this.save();this.sound('exit')
  return true
 }
 private wingTick(k:Input,dt:number){
  const a=this.soar!,p=this.p
  const old=a.travel
  const closed=a.grace>=1.46
  const event=a.update(this.w,p,k,dt)
  this.profile.distance+=a.travel-old
  if(event==='land'){
   const pay=a.settle(this.profile.skies[a.id])
   this.profile.money+=pay;this.save();this.sound('win')
  }else if(event==='lost')this.sound('fail')
  else if(event==='launch'||event==='gust')this.sound('boost')
  else if(event==='lift'||event==='center')this.sound('gate')
  else if(event==='gate'||event==='flare')this.sound('pass')
  else if(event==='miss')this.sound('alert')
  if(a.finished&&!closed&&a.grace>=1.46)this.open('island')
 }
 cable?:CableRide
 private ropeAdvance=0
 get ropeTime(){return this.t+this.ropeAdvance}
 get cableStop(){return !this.inRun&&!this.online&&(this.p.mode==='car'||this.p.mode==='foot')?stationNear(this.p):-1}
 get holiday(){return !this.inRun&&!this.online&&!this.p.deck&&(this.p.mode==='car'||this.p.mode==='foot')&&(onHoliday(this.p)||berth(this.p.x,this.p.z)||this.cableStop>=0||!!nearbyBox(this.p,13))}
 get box(){return this.holiday&&this.p.mode==='foot'&&nearbyBox(this.p)||undefined}
 struck=-42
 get atBell(){return this.p.mode==='foot'&&nearChime(this.p)&&this.holiday}
 get telescope(){return this.p.mode==='foot'&&this.p.z>1270&&this.holiday?scopeAt(this.p):-1}
 private lastSnack=-Infinity
 private lastKitchen=-1
 get snack(){return this.holiday&&this.p.mode==='foot'?underAwning(this.p):undefined}
 goSnack(i:number){
  if(this.inRun||this.online||!Number.isInteger(i)||!kitchens[i])return false
  const k=kitchens[i]
  this.profile.story=false;this.pausedFor=null;this.waypoint=null
  this.warp({...k.guest,y:.161,yaw:k.yaw+Math.PI},'foot')
  this.navigate();this.save();this.sound('enter')
  this.notice('海星街市　·　'+k.meal.english,'按 E 点一份'+k.meal.dish+'　·　S$ '+k.meal.price)
  return true
 }
 private buySnack(){
  const k=this.snack
  if(!k)return false
  // A held button may also send repeated keydown events on a controller.
  if(this.lastKitchen===k.i&&this.t-this.lastSnack<1.69)return true
  this.lastKitchen=k.i
  this.lastSnack=this.t
  const {meal,i}=k,v=this.profile,bit=1<<i
  if(v.money<meal.price){this.notice('余额不足','价格 S$ '+meal.price+'　·　找红邮筒盖章可以获得奖励');return true}
  const fresh=!(v.flavors&bit)
  v.money-=meal.price;v.flavors|=bit;this.nourished=218
  if(fresh&&v.flavors===255)this.collect(760,'海星街市 · 八味全齐')
  else{
   this.save();this.sound('grab')
   this.notice(meal.dish+'　−S$ '+meal.price,'氮气回充加快　·　海星街市 '+tasted(v.flavors)+' / 8')
  }
  return true
 }
 get inkPrompt(){
  const b=this.box
  return b?this.profile.passport&stampBit(b.id)?'已盖章 · 翻开手册':'盖纪念章 · '+b.name:''
 }
 goIsland(id:number){
  if(this.inRun||this.online||!Number.isInteger(id)||!visits[id])return false
  const q=visits[id]
  this.waypoint=null;this.pausedFor=null;this.profile.story=false
  this.applyCar()
  if(id===3){
   this.parked=this.parked.filter(p=>dist2(p,q)>40)
   this.warp(q)
  }else this.warp(q,'foot')
  this.navigate();this.sound('enter');this.save()
  this.notice(q.tag+'　·　'+q.name,id===3?'直行过桥　·　E 打开星沙手册':id<3?'E 乘坐缆车　·　红色邮筒可以盖章':q.tip)
  return true
 }
 stamp(){
  const b=this.box
  if(!b||this.profile.passport&stampBit(b.id))return false
  this.profile.passport|=stampBit(b.id)
  this.sound('stamp')
  if(this.profile.passport===fullBook)this.collect(1280,'星沙岛 · 九枚邮戳全部集齐')
  else this.collect(90,b.name+' · 星沙护照 '+bookSize(this.profile.passport)+' / 9')
  return true
 }
 boardSky(to:number){
  const from=this.cableStop
  if(from<0||!Number.isInteger(to)||!cabins[to]||abs(from-to)!==1)return false
  if(this.p.mode==='car')this.leaveCar()
  this.profile.story=false;this.waypoint=null;this.pausedFor=null
  const a=new CableRide(from,to,this.ropeTime)
  this.warp(a.step(0),'foot')
  this.cable=a
  this.sound('bell');this.navigate();this.save()
  this.notice('云带缆车 · '+a.target.name,'自动上车　·　E 直达下一站')
  return true
 }
 cableExit(go=false){
  const a=this.cable
  if(!a)return
  if(go&&!a.done){
   const elapsed=a.elapsed
   a.step(a.stop+1)
   this.ropeAdvance+=a.elapsed-elapsed
  }
  const id=go?a.to:a.from
  this.cable=undefined
  this.warp(cableDoor(id),'foot');this.navigate();this.save();this.sound('exit')
  this.notice(cabins[id].name+'　·　'+(go?'到站':'返回站台'),id===1?'E 换乘　·　V 切换步行视角':cabins[id].tip)
 }
 private cableTick(k:Input,dt:number){
  const a=this.cable!,was=a.seated
  const q=a.step(k.gas>.2?dt*3.5:dt)
  this.ropeAdvance=a.clock-this.t
  if(a.done){this.cableExit(true);return}
  const p=this.p
  p.x=q.x;p.y=q.y;p.z=q.z;p.yaw=q.yaw
  if(a.seated){
   p.z-=a.sign*.689
   p.x+=sin(a.car.roll)*2.484
   p.y+=.073
   if(!was){this.sound('enter');this.notice('第 '+(a.id+1)+' 号车厢','V 切换车内视角　·　拖动环视')}
  }
 }
 get lab(){return this.job?.spiral}
 clubIntro=0
 clubPage:ClubPage='welcome'
 clubFocus=0
 clubAssist?:boolean
 get steeringHelp(){return this.clubAssist??this.prefs.assist}
 get atClub(){return !this.inRun&&!this.online&&bySpiral(this.p)}
 get chooseCar(){return this.atClub&&levelOf(this.p.y)===1}
 openClub(page:ClubPage='welcome',focus=0){
  if(this.online||this.inRun)return
  this.clubPage=page;this.clubFocus=focus
  this.open('spiral')
 }
 visitClub(floor=-1,mode:'driving'|'walk'|'lift'|'display'='walk'){
  if(this.online||this.inRun||!Number.isInteger(floor)||floor< -1||floor>3)return false
  const drive=mode==='driving'||floor<0
  this.pausedFor=null;this.waypoint=null;this.profile.story=false
  if(drive){
   this.applyCar()
   const q=floor<0?{...entrance,z:entrance.z+4.695}:carGate(floor)
   this.parked=this.parked.filter(a=>dist2(a,q)>41||abs(a.y-q.y)>2.33)
   this.warp(q)
  }else{
   if(this.p.mode==='car'&&bySpiral(this.p))this.leaveCar()
   const focus=mode==='display'&&showroom[this.clubFocus]?showcaseSpot(this.clubFocus):undefined
   this.warp(focus||(mode==='lift'?liftDoor(floor):visitFloor(floor)),'foot')
  }
  this.sound('enter');this.navigate();this.save()
  this.notice(floor<0?'南湾环楼 · 24H':'P'+(floor+1)+' · '+floorNames[floor],floor<0?'按 E 看活动　·　直行进楼':floor===3?'走进舞池按 E 换舞步　·　P 拍照':'按 E 查看活动和楼层')
  return true
 }
 goToStall(n:number){
  const q=market[n]
  if(!q||this.inRun||this.online)return
  if(this.p.mode==='car'&&bySpiral(this.p))this.leaveCar()
  this.profile.story=false;this.pausedFor=null;this.waypoint=null
  this.warp({x:q.x-1.829,z:q.z+5.915,y:.188,yaw:.369},'foot')
  this.sound('enter');this.navigate();this.save()
  this.notice(q.name,'按 E 点一份'+eats[n].dish)
 }
 tasteClub(id:number){
  if(!this.atClub||levelOf(this.p.y)!==0||this.p.mode!=='foot'||!market[id]||dist2(this.p,market[id])>=7.651**2)return false
  const meal=eats[id],a=this.profile
  if(a.money<meal.price)return false
  a.money-=meal.price
  const before=a.spiral.snacks
  a.spiral.snacks|=1<<id
  this.nourished=195;this.sound('grab')
  const all=before!==15&&a.spiral.snacks===15
  if(all)this.collect(410,'吃遍南岸食阁')
  else this.notice(meal.dish,'漫游时加快氮气回充 · 3 分 15 秒')
  this.save();return true
 }
 get home(){return this.job?.home}
 get atLift(){return !this.inRun&&!this.online&&this.p.mode==='foot'&&byLobby(this.p)}
 get dragon(){return this.job?.dragon}
 get atSlide(){return !this.inRun&&!this.online&&this.p.mode==='foot'&&this.p.y<1&&bySteps(this.p)}
 get chess(){return this.job?.chess}
 get table(){return !this.inRun&&!this.online&&this.p.mode==='foot'?tableNear(this.w,this.p):-1}
 get chase(){return this.job?.chase}
 private weatherHold=97;private weatherTarget=0;private saveIn=12;private lastZone=''
 private hintTime=0
 private trafficClock=0
 constructor(public w:World,public profile=cleanProfile(),public prefs=defaultOptions()){
  if(profile.river.pick>=0){
   this.filmReel=floor(profile.river.pick/6)
   this.grade=profile.river.tint
  }
  this.p=new Driver(spawn(w));this.traffic=new Traffic(w);this.hour=profile.hour
  this.fleet=new BusFleet(w)
  this.courses=courses(w);this.applyCar()
  for(const [i,d] of docks.entries()){
   const a=w.road.nearest(d.land)
   this.parked.push({...roadPose(a.e,clamp(a.t,.12,.88),true,7.41),model:[1,5,4,2,7,0,2,7][i],color:[1,10,3,2,3,0,7,4][i]})
  }
  for(const [i,c] of w.road.edges.filter(a=>a.kind===0&&a.length>120).entries()){
   if(i%3!==0||this.rng.chance(.15))continue
   this.parked.push({...roadPose(c,this.rng.range(.26,.74),this.rng.chance(.5),8.14),model:this.rng.pick([1,2,4,5,7]),color:this.rng.int(10)})
  }
  for(const a of this.parked)if(onLine(a)){
   const q=offset(a,a.yaw,0,16.28)
   if(w.canStand(q,1.36))Object.assign(a,q,{yaw:a.yaw+Math.PI})
  }
  this.parked=this.parked.filter(c=>!(c.x>1728&&c.x<1946&&c.z>66&&c.z<287&&
    (abs(c.z-176.5)<8.4||abs(c.x-1837)<7.91)))
  for(const p of motorPool)if(p.model>=0)this.parked.push({...p})
  for(const p of overnight)this.parked.push({...p})
  this.parked=this.parked.filter(c=>!turningApron(c))
  if(profile.story&&(profile.chapter||profile.stage))this.restoreStage()
  this.navigate()
 }
 get chapter(){return chapters[this.profile.chapter]}
 get stage(){return this.profile.story&&!this.cruise&&!this.mix&&!this.job&&!this.ride&&!this.wake&&!this.soar&&!this.cable&&!this.rail&&!this.p.deck?this.chapter?.stages[this.profile.stage]:undefined}
 get inRun(){return !!this.pins||!!this.cruise||!!this.mix||!!this.wake||!!this.soar||!!this.cable||!!this.rail||!!this.ride||!!this.job||!!this.quarter||this.stageTimer>0||this.heat>0}
 get location(){return (this.p.mode==='boat'||this.p.mode==='heli')&&district(this.p.x,this.p.z)==='causeway'?'ocean':district(this.p.x,this.p.z)}
 get weather(){return this.rain>.68?'季风暴雨':this.rain>.18?'阵雨':this.wet>.32?'雨后':'晴朗'}
 get storyIndex(){return this.profile.chapter+1}
 get basketball(){return this.job?.hoops}
 serviceCard?:ServiceCard
 dispatchId=0
 private storedCars?:Game['parked']
 get dispatch(){return this.job?.dispatch}
 get byWatch(){
  const p=this.p
  return !this.inRun&&!this.online&&(p.mode==='foot'||p.mode==='car')&&p.y<1.23&&
   abs(p.x-station.x)<34&&p.z>station.z-11&&p.z<station.z+39
 }
 visitStation(id=this.dispatchId,inside=false){
  if(this.inRun||this.online||!validShift(id))return
  this.profile.story=false;this.waypoint=null
  this.applyCar();this.warp(watchDesk,'foot');this.navigate()
  if(inside)this.booth(id)
 }
 booth(id=this.dispatchId,report=false){
  if(this.online||!validShift(id))return
  this.dispatchId=id
  if(!report)this.serviceCard=undefined
  this.open('ember')
 }
 cruise?:RiverFilm
 riverRoll?:RiverFilm
 filmReel=1
 showArchive=false
 grade=0
 galleryCover=-1
 boarding(reel:number,free=false){
  if(this.inRun||this.online||!Number.isInteger(reel)||!reels[reel])return false
  this.profile.story=false;this.waypoint=null;this.pausedFor=null
  this.filmReel=reel
  const a=this.cruise=new RiverFilm(reel,free)
  this.hour=a.hour;this.rain=0;this.wet=reel?.518:.083
  this.applyCar();this.warp(a.passenger,'foot');this.navigate()
  this.sound('bell')
  return true
 }
 disembark(finish=false){
  const a=this.cruise
  if(!a)return
  this.cruise=undefined;this.quayPage='boat'
  this.warp(ticketDesk,'foot');this.navigate()
  if(!finish)return
  if(!a.free){
   this.riverRoll=a
   this.galleryCover=-1;this.showArchive=false;this.grade=0
   const book=this.profile.river
   book.voyages++
   book.sheets[a.reel]=max(book.sheets[a.reel],a.score)
   for(const [i,q] of a.frames.entries()){
    if(!q)continue
    if(q.points>=book.best[q.key]){
     book.best[q.key]=q.points
     if(a.proofs[i])book.photos[q.key]=a.proofs[i]
    }
    if(a.proofs[i]&&book.pick<0)book.pick=q.key
    if(this.galleryCover<0&&a.proofs[i])this.galleryCover=q.key
   }
   this.profile.money+=a.pay
   this.quayPage='prints'
  }
  this.save();this.sound(a.count===6?'win':'bell')
  this.open('quay')
 }
 mix?:NightSet
 lastSet?:NightSet
 archived=false
 pins?:PinTable
 pinKeys=buttons()
 paidAtPins=0
 startPins(){
  if(this.online||this.inRun||pointAt(this.p)!==5||!this.amberDoor)return false
  this.profile.story=false;this.waypoint=null;this.pausedFor=null
  this.pinKeys=buttons();this.paidAtPins=0
  this.pins=new PinTable()
  this.sound('stamp');return true
 }
 leavePins(){
  if(!this.pins)return
  this.pins=undefined;this.pinKeys=buttons()
  this.warp(amStops[5].q,'foot');this.navigate()
  this.sound('exit')
 }
 replayPins(){
  if(!this.pins?.over)return false
  this.leavePins()
  return this.startPins()
 }
 private pinRound(dt:number){
  const a=this.pins!
  if(!a.pause&&!a.over){this.t+=dt;this.profile.time+=dt}
  a.update(dt,this.pinKeys)
  for(const cue of a.cues)this.sound(`pin${cue}`)
  a.cues.length=0
  if(!a.over||a.paid)return
  a.paid=true
  const b=this.profile.pins
  b.balls+=3;b.jackpots+=a.jackpots
  const record=a.score>b.best
  b.best=max(a.score,b.best)
  const won=a.score>=pinGoal
  this.paidAtPins=(record?120:0)+(won?180:0)+(won&&!b.clears?650:0)+min(900,floor(a.score/100)*2)
  if(won)b.clears++
  this.profile.money+=this.paidAtPins;this.save()
 }
 directory='guide'
 directoryPlace=-1
 get amberDoor(){
  const p=this.p
  if(!amberPlot(p)||p.mode!=='foot'||this.inRun||this.online||p.air)return ''
  return directions(p)
 }
 directoryOpen(place=-1,guide=false){
  if(this.inRun||this.online)return false
  const lift=!!this.amberDoor&&liftSide(this.p)
  const spot=place>=0?place:this.amberDoor?pointAt(this.p):-1
  this.directoryPlace=spot
  this.directory=guide?'guide':lift?'lift':spot>=2&&spot<=5||spot===7||spot===9?'shop':'guide'
  this.open('amber')
  return true
 }
 visitAmber(id:number,inside=false){
  const stop=amStops[id]
  if(this.inRun||this.online||!stop)return false
  this.profile.story=false;this.waypoint=null;this.directoryPlace=id
  this.applyCar();this.warp(stop.q,'foot');this.navigate();this.sound('enter')
  if(inside)this.directoryOpen(id)
  else this.notice(stop.name,'美芝路　·　E 楼层指南')
  return true
 }
 takeAmberLift(level:number){
  const side=liftSide(this.p)
  if(!Number.isInteger(level)||level<0||level>3||!side||!this.amberDoor)return false
  this.warp(visitSky(level,side),'foot');this.navigate();this.sound('bell')
  this.notice(floorLabel[deckOf(this.p.y)],'金阶里　·　'+(side>0?'东翼':'西翼')+'升降机')
  return true
 }
 guestTake=''
 takePay=0
 quayPage:'walk'|'mix'|'take'|'boat'|'prints'='walk'
 get quayDoor(){
  const p=this.p
  if(this.inRun||this.online||p.mode!=='foot'||p.air||p.y>2.5)return
  if(dist2(p,ticketDesk)<7.1**2||dist2(p,deskSpot)<3.384**2)return 'boat'
  if(dist2(p,clubDeck)<3.018**2||dist2(p,clubNeedle)<3.317**2||dist2(p,riverClub)<2.816**2)return 'mix'
  if(dist2(p,riverGates[5])<3.882**2)return 'prints'
  if(dist2(p,stairsQuay)<2.639**2||dist2(p,glassHall)<3.297**2)return 'walk'
 }
 visitQuay(page:Game['quayPage']='walk',take=''){
  if(this.inRun||this.online)return false
  if(take&&parseGroove(take))this.guestTake=take
  this.walkQuay(page==='walk'?0:page==='boat'?2:page==='prints'?5:3)
  this.quayPage=page
  this.open('quay')
  return true
 }
 walkQuay(id:number){
  const dest=riverGates[id]
  if(this.inRun||this.online||!dest)return false
  this.profile.story=false;this.waypoint=null
  this.applyCar();this.warp(dest,'foot');this.navigate()
  return true
 }
 perform(mode:SetMode,take=''){
  if(this.inRun||this.online||mode==='replay'&&!parseGroove(take))return false
  this.profile.story=false;this.waypoint=null;this.pausedFor=null
  this.hour=22.341;this.applyCar();this.warp(deckHost,'foot');this.navigate()
  this.mix=new NightSet(mode,this.profile.booth.nights,take)
  this.takePay=0;this.greeting=-9
  return true
 }
 leaveBooth(){
  this.mix=undefined
  this.warp(clubDeck,'foot');this.navigate()
  this.quayPage='mix'
 }
 private cutBooth(set:NightSet){
  this.leaveBooth()
  this.archived=false
  this.lastSet=set
  const log=this.profile.booth
  if(set.mode!=='replay'&&!log.take)log.take=set.cut
  if(set.mode==='requests'){
   this.takePay=set.hits*60+(set.score>log.top?200:0)+(set.hits===8?360:0)
   this.profile.money+=this.takePay
   log.top=Math.max(log.top,set.score)
   log.nights++
  }
  this.save();this.sound('win')
  this.quayPage='take'
  this.open('quay')
 }
 get matinee(){return this.job?.matinee}
 get pearl(){return this.job?.pearl}
 get swimRace(){return this.job?.swimRace}
 get congkak(){return this.job?.congkak}
 get rally(){return this.job?.rally}
 get cycle(){return this.job?.cycle}
 get trip(){return this.job?.trip}
 get cab(){return this.job?.cab}
 get fareIndex(){
  const p=this.p
  return this.online||this.inRun||p.y>1.8||p.mode!=='car'&&p.mode!=='foot'?-1:fareNear(p)
 }
 get relay(){return this.job?.relay}
 get roofs(){return this.job?.roofs}
 get tide(){return this.job?.tide}
 get wild(){return this.job?.wild}
 get birdwatch(){
  if(this.inRun||this.online||this.p.mode!=='foot'||this.p.deck)return
  return sites.find(h=>dist2(h.visitor,this.p)<3.42**2&&Math.abs(h.visitor.y-this.p.y)<1.6)
 }
 fieldSite(id:number,action=-1){
  if(!this.wild||!sites[id])return
  this.job!.track=id
  this.wild.choose(id,action)
  this.warp(sites[id].visitor,'foot')
  this.navigate()
 }
 photograph(src:string){
  const shot=this.wild?.expose(src)
  if(!shot)return
  this.sound('snap')
  const v=shot.verdict
  if(v.improved){
   this.profile.money+=v.pay
   if(v.published)this.sound('win')
   this.save()
  }
  return shot
 }
 dance=0
 guestId=-1
 guide?:Purser
 lead(){
  if(!this.touring||this.p.air)return
  this.guide??=new Purser()
  const v=this.guide
  if(v.active){v.cancel();this.sound('click');return}
  const i=v.toggle(this.p,this.deckPin,this.profile.sleeves,this.guestId)
  if(i<0){this.notice('请先走到平整的甲板上');return}
  this.deckPin=i;this.dance=0
  this.sound('click')
 }
 deckPin=-1
 sleeve=-1
 playAt=-30
 get touring(){return !this.job&&onVoyage(this.p)}
 deckSelect(i:number){
  if(!this.touring||!destinations[i])return
  this.guide?.cancel()
  this.deckPin=i===this.deckPin?-1:i
  this.sound('click')
 }
 private listen(i:number){
  this.guide?.cancel()
  const a=this.profile,first=!a.sleeves.includes(i)
  const v=sleeves[i]
  this.playAt=this.t;this.sleeve=i
  if(this.deckPin===i)this.deckPin=-1
  if(first){
   a.sleeves.push(i)
   this.collect(a.sleeves.length===6?880:160,a.sleeves.length===6?'收齐六张黑胶唱片':v.name+'  '+a.sleeves.length+' / 6')
   this.save()
  }else this.sound('click')
 }
 get canDance(){return !this.job&&this.p.mode==='foot'&&!this.p.air&&(onFloor(this.p)||dancingHere(this.p)||clubFloor(this.p))}
 get bay(){return this.job?.bay}
 get duel(){return this.job?.spar}
 get concert(){return this.job?.concert}
 get flight(){return this.job?.flight}
 tap(lane:number,late=0){
  const tone=this.concert?.tap(lane,late)
  if(tone)this.sound(tone)
 }
 get stealth(){return this.job?.yard&&this.job.index<finalLeg?this.job.yard:null}
 get jobWaiting(){return !!this.job&&this.job.elapsed<0}
 get position(){
  const j=this.job
  if(j?.sea)return j.sea.position(this.p,j.index)
  if(j?.lap?.target){
   const q=j.points[j.index],lap=j.lap.target
   if(!q||j.elapsed>=lap.seconds)return j.elapsed>lap.seconds?2:1
   const gate=lap.splits.findIndex(t=>t>j.elapsed)
   return gate>j.index||gate===j.index&&this.ghost&&dist2(this.ghost,q)<dist2(this.p,q)?2:1
  }
  if(!j||!j.rivals.length)return 1
  const q=j.points[j.index]
  return 1+j.rivals.filter(r=>r.finish||r.index>j.index||(q&&r.index===j.index&&dist2(r.car,q)<dist2(this.p,q))).length
 }
 get state():Lighting{return {hour:this.hour,rain:this.rain,wet:this.wet,flash:this.flash,time:this.t,damage:this.damage,alert:this.heat||this.dispatch?1:0,braking:this.braking,boost:this.boost,filter:0}}
 get current():Objective|null{
  const j=this.job
  if(this.wake){
   const a=this.wake,g=a.gate
   if(a.finished||!g)return null
   return {...g,name:a.name,kind:'wake',radius:g.r,text:'航门 '+(a.rider.gate+1)+' / '+a.total}
  }
  if(this.soar){
   const a=this.soar,g=a.target
   if(a.free||a.finished)return null
   return {...g,name:a.name,kind:'sky',alt:g.y,radius:g.r,text:a.final?'降落圈':'彩环 '+(a.index+1)+' / '+a.gates.length}
  }
  if(j?.dispatch){
   const a=j.dispatch,c=a.call
   return a.driving?{...c.truck,name:c.title,text:'前往 '+c.building,kind:'fire',radius:14.75}:null
  }
  if(j?.chess||j?.dragon||j?.home||j?.spiral||j?.matinee||j?.pearl||j?.swimRace||j?.congkak||j?.rally)return null
  if(j?.chase){
   const c=j.chase,a=c.target
   return a?{x:a.x,z:a.z,text:c.cue,name:j.title,kind:'heat',radius:c.onFoot?(c.collected?loanRadius:3):14}:null
  }
  if(j?.hoops||j?.concert||j?.spar||j?.bay||j?.relay||j?.roofs||j?.tide||j?.wild||this.cable||this.ride||this.rail)return null
  if(j?.cycle){
   const a=j.cycle
   return {...a.point(a.lines[a.index]??a.lines.at(-1)!),name:j.title,text:a.hint,kind:'cycle',radius:3.5}
  }
  if(j?.trip)return j.trip.aim?null:{...j.trip.next,text:j.trip.cue,name:j.title,kind:'outing',radius:photoRadius}
  if(j?.cab)return j.cab.locked?null:{...j.cab.target,text:j.cab.instruction,name:j.title,kind:'cab',radius:cabRadius}
  if(j?.bike)return {...j.bike.target,text:j.bike.line,name:j.title,kind:'bike',radius:j.bike.target.r}
  if(j?.flight)return {...j.flight.current,text:j.flight.instruction(this.p),name:j.title,kind:'flight',alt:j.flight.current.y,radius:j.flight.current.r}
  if(j?.bus&&j.bus.target)return {...j.bus.target,text:j.bus.instruction,name:j.title,kind:'bus',radius:5.12}
  if(this.waypoint){
   const target=this.waypoint,stall=stalls[stallNear(target,.3)]
   const order=counterAt(target,.065)
   if(order)return walkToDish(this.p,order)
   const tag=eastVisits.find(q=>dist2(q,target)<.003)
   if(tag)return {...target,text:'前往 '+tag.name,name:tag.area,kind:'pin',radius:4.31}
   const redBox=mailboxes.find(a=>dist2(a,target)<.08)
   if(redBox)return {...target,text:(this.p.mode==='car'?'按 F 下车 · ':'')+redBox.name+' · 走近红邮筒按 E',name:'寻找邮戳',kind:'pin',radius:3.2}
   const text=stall?(dist2(this.p,stall)<45**2?(this.p.mode==='car'?'按 F 下车 · ':'走近按 E · '):'前往 ')+stall.dish:'前往自定标记'
   return {...target,text,name:'导航中',kind:'pin',radius:stall?7:14}
  }
  if(j){
   const a=j.points[j.index]
   if(!a)return null
   if(j.sea)return {...a,text:'穿过浮标门 '+(j.index+1)+' / '+j.points.length+'　·　正中 '+j.sea.perfect,name:j.title,kind:j.kind,radius:seaWidth}
   if(j.rescue){
    const r=j.rescue
    return {...a,text:r.instruction(this.p)+'　·　已救 '+r.saved+' / '+rafts.length,name:j.title,kind:j.kind,radius:rescueRadius}
   }
   if(j.yard){
    if(j.index===finalLeg&&this.heat){
     const n=j.yard.tuned
     return {...relays[n],text:'穿过干扰门 '+(n+1)+' / '+(j.yard.silent?1:2)+' 或甩掉追兵',name:j.title,kind:'relay',radius:23}
    }
    const text=exhibitsText[j.index]||(j.index<finalLeg?'回到东门按 F 上车':'把母带交给接头人')
    return {...a,text,name:j.title,kind:j.kind,radius:j.index===finalLeg?19:j.index===exhibits.length?6:scanRadius}
   }
   const stop=taxiStops.find(s=>dist2(a,s)<1)
   const goal=j.kind==='race'?'检查点 '+(j.index+1)+' / '+j.points.length+(j.lap?.target?'　·　'+(j.lap.delta!==undefined?'上段 '+signedTime(j.lap.delta):'追 '+fmtTime(j.limit)):''):
    j.kind==='taxi'?((j.index?'送客':'接客')+' · '+stop?.name+'  减速停车'):'送餐至 '+stop?.name
   return {...a,text:goal,name:j.title,kind:j.kind,radius:j.kind==='race'?23:j.kind==='taxi'?15:18}
  }
  const s=this.stage
  if(!s||s.trigger==='escape')return null
  return {...s,name:this.chapter.name,kind:'story',alt:s.altitude}
 }
 get nearbyTape(){return nearest(tapes.filter(a=>!this.profile.found.includes(a.id)),this.p,64)}
 get canWave(){return this.p.mode==='foot'&&!this.p.swim&&!this.job&&!this.wake&&!this.soar&&!this.cable&&!this.ride&&!this.rail?.aboard&&!this.heat}
 greet(){
  if(!this.canWave)return false
  this.greeting=this.t
  this.sound('click')
  return true
 }
 honk(){
  if(this.p.mode==='car')this.traffic.whistle=this.t+1.38
  this.sound(this.p.bicycle?'bell':'horn')
 }
 get poi():PointOfInterest[]{
  const add=(p:P,name:string,kind:string,id:number)=>({x:p.x,z:p.z,name,kind,id})
  return [
   ...amStops.map((o,i)=>add(o.q,o.name,'amber',i)),
   ...riverGates.map((p,i)=>add(p,riverTitles[i],'quay',i)),
   add(watchDesk,'中央消防局 · 火线来电','ember',0),
   ...eastVisits.map((p,i)=>add(p,p.name,'katong',i)),
   ...visits.map((p,i)=>add(p,p.name,'star',i)),
   ...garages.map((p,i)=>add(p,'港湾车行','garage',i)),
   ...fares.map((a,i)=>add(a.pick,'夜班来客 · '+a.name,'cab',i)),
   ...docks.map((p,i)=>add(p.land,p.name,'dock',i)),
   ...helipads.map((p,i)=>add(p,'直升机坪','heli',i)),
   ...stations.map((p,i)=>add(p,p.name+'站','metro',i)),
   ...stops.map((p,i)=>add(p.wait,'36 · '+p.name,'bus',i)),
   ...lifts.map((p,i)=>add(p,p.name,'lift',i)),
   add(entrance,'南湾环楼 · 螺旋夜会','spiral',0),
   add(fromLobby,'105 座 · 南窗工作室','home',0),
   add(tail,'大巴窑 · 海龙滑梯','dragon',0),
   ...tableSites(this.w).map((q,i)=>add(q.door,'棋桌 · '+regulars[i].name,'chess',i)),
   ...sites.map(s=>add(s.visitor,'岛上邻居 · '+s.name,'wild',s.id)),
   add(showSpot,'滨海来信 · 水上光影秀','bay',0),
   add(gelamGate,'甘榜格南 · 布索拉街','gelam',0),
   add(landing,'南岸客运码头 · 潮汐号','liner',0),
   ...stairs.map((q,i)=>add(q,'屋脊电台 · 爬梯','roofs',i)),
   add(pier,'莲花影廊','gallery',0),
   add(outside,'潮线洋服 · 乌节路','shop',0),
   add(guild,dojoName+' · 南拳擂台','spar',0),
   ...trapSites.map((p,i)=>add(p,'测速相机','trap',i)),
   ...views.map((p,i)=>add(p,p.name,'view',i)),
   ...stalls.map((p,i)=>add(p,p.name,'food',i)),
   ...courts.map((p,i)=>add(p,p.name,'hoops',i)),
   ...tapes.filter(a=>!this.profile.found.includes(a.id)).map(p=>add(p,p.name,'tape',p.id)),
   ...this.courses.map((p,i)=>add(p.start,p.name,'race',i))
  ]
 }
 emit(ev:Event){this.events.push(ev)}
 sound(sound:Sound){this.emit({sound})}
 notice(notice:string,detail=''){this.emit({notice,detail})}
 collect(n:number,reason:string){this.profile.money+=n;this.emit({notice:reason,amount:n,sound:'grab'});this.save()}
 save(){this.profile.hour=this.hour;this.autoSave=true}
 stampPicture(id:number,src:string){
  if(!views[id]||!src)return 0
  const first=!this.profile.pictures[id]
  this.profile.pictures[id]=src
  const group=id<8?0:8
  const pay=first?(this.profile.pictures.slice(group,group+8).every(Boolean)?1400:200):0
  if(pay)this.collect(pay,'城市明信片 · '+views[id].name)
  else this.save()
  return pay
 }
 open(panel:Panel){this.pausedFor=panel;this.emit({panel})}
 intro(){
  if(this.stage)this.emit({banner:this.chapter.name,detail:this.chapter.title,line:this.stage.voice})
  else this.emit({banner:'自由漫游',detail:'FREE ROAM',line:[1,'钥匙给你。打开地图能找车行和比赛，想去哪都行。']})
 }
 private applyCar(){
  this.p.model=this.profile.model;this.p.color=this.profile.colors[this.p.model];this.p.power=this.profile.tune[this.p.model]
  this.p.finish=this.profile.finishes[this.p.model];this.p.dents=factory();this.p.durability=this.p.boost=100
 }
 private warp(dest:Pose,mode:Driver['mode']='car'){
  this.guide?.cancel()
  this.clubIntro=0
  this.cable=undefined;this.soar=undefined;this.wake=undefined
  this.dance=0
  this.repair=0
  this.p.mode=mode;this.p.move(dest)
  if(mode==='car'||mode==='foot'){this.p.safe=dest;this.p.lastRoad=dest}
  this.p.durability=100;this.p.boost=100;this.p.dents=factory()
  this.emit({snap:true});this.routeTime=0
 }
 reset(stuck=false){
  if(this.pins)return
  if(this.mix)return
  if(this.cruise){this.cruise.reset();return}
  const p=this.p
  if(this.dispatch){
   if(this.dispatch.reset(p,this.w)){
    this.navigate();this.emit({snap:true,sound:'snap'})
   }
   return
  }
  if(this.wake){
   const a=this.wake
   if(!a.go||a.finished)this.skiLaunch(a.id,a.manual,a.chase)
   else if(a.recover()){this.syncSki();this.navigate();this.emit({snap:true,sound:'alert'})}
   return
  }
  if(this.soar){const a=this.soar;this.launchWing(a.id,a.manual,a.free);return}
  if(this.cable){this.cableExit();return}
  if(this.matinee){this.startJob('picture',this.job!.track);return}
  if(this.pearl){this.startJob('puppet',this.pearl.track);return}
  if(this.swimRace){this.startJob('splash',this.swimRace.course);return}
  if(this.congkak){this.startJob('congkak',this.congkak.id);return}
  if(this.rally){this.startJob('shuttle',this.rally.mode);return}
  if(this.cycle){this.startJob('cycle',this.cycle.id);return}
  if(this.trip){
   if(stuck)this.trip.battered=true
   this.warp(this.trip.restart(this.w))
   this.navigate();this.notice('回到拍照路线','保留已拍底片 · 领航开启');return
  }
  if(!stuck&&this.chase?.track){this.startJob('heat',this.chase.track);return}
  if(this.lab){this.startJob('spiral',this.lab.id);return}
  if(this.atClub){this.visitClub(levelOf(p.y),'driving');return}
  if(this.home){this.home.reset();return}
  if(this.dragon){this.startJob('dragon');return}
  if(this.chess)return
  if(this.wild){this.wild.reframe();return}
  if(this.tide){this.tide.reset(p);return}
  if(this.cab){
   const a=this.cab
   if(a.locked)return
   if(a.picking||dist(p,a.target)<55)this.warp(cabPosition(a.target,-15))
   else{
    const nearest=this.w.road.nearest(p),dir=cos(p.yaw-nearest.e.yaw)>=0
    this.warp(roadPose(nearest.e,dir?nearest.t:1-nearest.t,dir,2.72))
   }
   a.reset(p);this.navigate()
   this.notice('已调整车身',a.picking?'开到黄色停车格':'复位 · 车程 +8 秒');return
  }
  if(this.job?.bike){this.warp(this.job.bike.reset());this.job.elapsed+=6;this.notice('返回赛道','用时 +6 秒');this.navigate();return}
  if(this.relay){this.relay.retry();this.relay.place(this.p);this.sound('snap');return}
  if(this.roofs){this.roofs.reset(p);this.emit({sound:'snap',snap:true});return}
  if(this.flight){this.startJob('flight',this.job!.track);return}
  if(p.deck&&!stuck){this.descend();return}
  if(this.rail){this.street();return}
  if(this.ride){this.alight();return}
  if(this.job?.bus){
   this.warp(this.job.bus.reset());this.job.elapsed+=9;this.notice('回到站前','用时 +9 秒');this.navigate();return
  }
  if(this.basketball){this.startJob('hoops',this.job!.track);return}
  if(this.concert){this.startJob('concert');return}
  if(this.bay){this.bay.seek(0);return}
  if(this.duel){this.startJob('spar');return}
  if(this.stealth){
   this.stealth.copying=false;this.stealth.copy=0
   this.warp(entry,'foot');this.navigate();this.notice('回到东门','已保留取证进度');return
  }
  if((this.job?.kind==='race'||this.job?.sea)&&!this.online){this.startJob(this.job.kind,this.job.track,false,this.job.lap?.target);return}
  if(this.job?.rescue){
   const r=this.job.rescue
   if(r.active){this.notice('正在执行救援操作');return}
   const a=offset(r.target,heading(this.p,r.target),-98)
   this.warp({...a,y:78,yaw:heading(a,r.target)},'heli')
   this.job.elapsed+=12;this.navigate();this.notice('重新进近','耗时 12 秒');return
  }
  if(p.mode==='boat'){
   const d=nearest(docks.map(d=>d.sea),p,10000)!
   this.warp({...d,y:-1.65,yaw:heading(d,this.current||at(200,100))},'boat')
  }else if(p.mode==='heli'){
   const d=nearest(helipads,p,10000)!
   this.warp({...d,y:.46,yaw:heading(d,this.current||at(0,0))},'heli')
  }else{
   const a=this.w.road.nearest(p),dir=cos(p.yaw-a.e.yaw)>=0
   const q=roadPose(a.e,dir?a.t:1-a.t,dir,2.72)
   if(p.mode==='foot'){
    this.applyCar()
    this.parked=this.parked.filter(v=>v.model!==p.model||dist2(v,q)>16**2)
   }
   this.warp(q)
  }
  if(!stuck)this.notice('已复位',p.name)
 }
 arrive(place:P){
  if(this.inRun){this.notice('当前无法快移','先结束挑战或摆脱追捕');return false}
  const access=riverGates.findIndex(q=>dist2(q,place)<.35)
  if(access>=0&&!this.online)return this.walkQuay(access)
  if(dist2(place,fromLobby)<.25&&!this.online){
   this.warp(fromLobby,'foot');this.waypoint=null;this.navigate()
   this.notice('105 座 · 南窗工作室','按 E 搭电梯回家')
   return true
  }
  if(dist2(place,tail)<.25){
   this.warp(tail,'foot');this.waypoint=null;this.navigate()
   this.notice('海龙滑梯','按 E 登梯　·　彩环亮起时踩拍子')
   return true
  }
  const chair=tableSites(this.w).findIndex(q=>dist2(q.door,place)<.28)
  if(chair>=0){
   this.warp(tableSites(this.w)[chair].door,'foot');this.waypoint=null;this.navigate()
   this.notice('楼下见 · '+regulars[chair].name,'按 E 入座　·　T 换桌')
   return true
  }
  if(dist2(place,outside)<.25)return this.tailor(false)
  if(dist2(place,landing)<.25){
   this.warp(landing,'foot');this.waypoint=null;this.navigate()
   this.notice('潮汐号 · 南岸客运码头','T 查看甲板图　·　U 步行领航')
   return true
  }
  const ladder=nearStairs(place)
  if(ladder>=0||dist2(place,gelamGate)<.25){
   this.warp(stairs[ladder]||gelamGate,'foot');this.waypoint=null;this.navigate()
   this.notice('甘榜格南',ladder>=0?'按 E 爬到屋顶':'按 V 换视角 · 左侧青色爬梯可以上楼')
   return true
  }
  const spot=views.find(a=>dist2(a,place)<.38**2)
  if(dist2(place,pier)<.25){
   this.warp(pier,'foot');this.waypoint=null;this.navigate()
   this.notice('莲花影廊','绕展馆一圈，走近照片按 E 查看');return true
  }
  if(spot&&(spot.deck||spot.foot)){
   this.applyCar();this.warp({x:spot.x,z:spot.z,y:spot.y??this.w.ground(spot),yaw:heading(spot,spot.subject)},'foot')
   this.p.deck=spot.deck??null
   this.waypoint=null;this.navigate();this.notice(spot.name,'按 P 取景 · 空格拍摄');return true
  }
  const lift=liftNear(place,null,.44)
  if(lift)return this.ascend(lift.id)
  const station=stopNear(place,.37)
  if(station>=0){
   const stop=stops[station]
   this.warp({...stop.wait,y:.14,yaw:stop.yaw+Math.PI/2},'foot')
   this.waypoint=null;this.navigate();this.notice('36 路 · '+stop.name,'按 E 乘坐双层巴士');return true
  }
  this.applyCar()
  const a=this.w.road.nearest(place),stall=stalls[stallNear(place,.3)]
  const forward=!stall||dist2(place,roadPose(a.e,a.t))<dist2(place,roadPose(a.e,1-a.t,false))
  const q=roadPose(a.e,forward?a.t:1-a.t,forward,stall?6.65:3)
  this.warp(q)
  this.waypoint=stall||null;this.navigate()
  this.notice(stall?'按 F 下车，到柜台按 E':'已抵达',stall?.name||districtNames[this.location][0]);return true
 }
 platform(id:number,way?:Direction){
  if(this.inRun||!stations[id])return false
  const dir=way??direction(id)
  if(!goesFrom(id,dir))return false
  this.applyCar()
  this.warp(platformPose(id,dir,true),'foot')
  const a=this.p.rail=new RailTrip(id,dir,this.railTime)
  this.waypoint=null;this.pausedFor=null;this.navigate();this.sound('bell')
  this.notice(a.station.code+' · '+a.station.name,a.label+'　·　'+a.waitingTime)
  return true
 }
 private leaveTrain(){
  const a=this.rail
  if(!a)return
  const next=a.alight(this.railTime)
  this.warp(platformPose(next.id,next.dir),'foot')
  this.p.rail=next
  this.notice('到站 · '+next.station.name,'按 R 乘电梯下楼')
  this.sound('railOpen')
 }
 street(){
  const a=this.rail
  if(!a)return
  const s=a.station
  this.warp({x:s.x,z:s.cz-a.dir*12.854,y:.14,yaw:-Math.PI/2},'foot')
  this.notice('已出站 · '+s.name,'按 R 呼叫座驾');this.navigate();this.sound('exit')
 }
 switchPlatform(){
  const a=this.rail
  if(!a)return
  if(a.aboard){this.useTrain();return}
  const dir=a.dir===1?-1:1
  if(!goesFrom(a.id,dir)){this.notice('终点站 · 只有一个发车方向',a.label);return}
  this.p.rail=null;this.platform(a.id,dir)
 }
 waitForTrain(){
  const a=this.rail
  if(!a||a.aboard)return
  this.railShift+=a.wait
  a.waiting=true
  this.emit({snap:true})
  this.railUpdate()
 }
 private useTrain(){
  const a=this.rail!
  if(a.aboard){
   if(a.train.stop>=0&&coachDoor(a.train,a.train.stop)){this.leaveTrain();return}
   a.request=!a.request;this.sound('click')
   this.notice(a.request?'将在下一站下车':'继续乘车',stations[a.train.next]?.name||'')
  }else{
   a.waiting=!a.waiting;this.sound('click')
   this.railUpdate()
  }
 }
 private railUpdate(){
  const a=this.rail!,p=this.p
  const event=a.update(this.railTime)
  if(event==='alight'||event==='terminal'){this.leaveTrain();return}
  if(event==='board'){
   this.sound('railOpen');this.emit({snap:true});p.air=false;p.vy=0;p.duck=0;p.crouch=false
   this.notice(railNames[a.station.line]+' · '+a.label,'按 V 换座，可拖动环视')
  }
  if(event==='approach')this.sound('railApproach')
  if(event==='arrive'){this.notice('到站 · '+a.station.name,'按 E 下车');this.sound('railOpen')}
  if(event==='closing')this.sound('railClose')
  if(!a.aboard)return
  const q=a.train
  p.x=q.x;p.z=q.z;p.y=platformHeight;p.yaw=a.dir*Math.PI/2
  p.vx=q.speed*a.dir;p.vz=p.speed=0;p.impact=0
 }
 travel(id:number){
  if(this.inRun||!stations[id])return false
  const q=stations[id]
  this.warp({...q,y:.14,yaw:-Math.PI/2},'foot')
  this.hour=mod(this.hour+.33,24);this.pausedFor=null;this.waypoint=null
  this.notice('已到站 · '+q.name,'按 R 呼叫座驾');this.sound('enter');this.navigate();return true
 }
 service(id:number,paintIndex:number,power:number,finish=this.profile.finishes[id]){
  if(!validFinish(finish))return false
  if(!modelsForSale.includes(id)||!Number.isInteger(paintIndex)||!paint[paintIndex]||!Number.isInteger(power)||power<0||power>3)return false
  const a=this.profile
  if(power<a.tune[id]||this.p.mode==='boat'||this.p.mode==='heli'||this.inRun)return false
  let fee=a.unlocked.includes(id)?0:cars[id].cost
  for(let i=a.tune[id];i<power;i++)fee+=upgrade(i)
  if(a.money<fee)return false
  a.money-=fee
  if(!a.unlocked.includes(id))a.unlocked.push(id)
  a.model=id;a.colors[id]=paintIndex;a.tune[id]=power;a.finishes[id]=id===bikeModel?0:finish
  this.applyCar();this.p.durability=100;this.p.boost=100
  if(this.atClub)this.visitClub(levelOf(this.p.y),'driving')
  else if(this.p.mode==='foot')this.reset(true)
  this.save();this.sound('stamp');this.notice('座驾就绪',this.p.name+'  ·  Lv.'+(power+1));return true
 }
 private parkedCar(){
  return nearest(this.parked.filter(a=>abs(a.y-this.p.y)<2.3),this.p,6.2)
 }
 private dock(){
  const p=this.p
  return docks.find(d=>dist(p,p.mode==='boat'?d.sea:d.land)<(p.mode==='boat'?36:25))
 }
 private boardShip(){
  if(this.job||this.stageTimer>0)return false
  const op=shipTransfer(this.p)
  if(!op)return false
  if(op==='lift'){
   this.warp({...flightPad,y:flightPad.y+.29,yaw:-Math.PI*.5},'heli')
   this.notice('飞离潮汐号','按住空格升高　·　靠近机坪按 F 降落')
  }else if(op==='launch'){
   this.warp(skiff,'boat')
   this.notice('驶离潮汐号','W 加速　·　回到船尾按 E 登船')
  }else{
   this.warp(op==='land'?{...flightDoor,yaw:Math.PI*.5}:{...aftBoat,yaw:-.33},'foot')
   this.notice('登上潮汐号',op==='land'?'B　飞行甲板':'A　船尾廊台')
  }
  this.sound(op==='lift'||op==='launch'?'enter':'exit');this.navigate()
  return true
 }
 get interact(){
  if(this.dispatch)return ''
  if(this.byWatch)return '中央消防局 · 火线来电'
  if(this.matinee||this.pearl||this.swimRace||this.congkak||this.rally||this.cycle)return ''
  if(this.trip)return this.trip.aim?'':this.trip.tip
  const p=this.p
  const east=this.easternDoor
  if(east)return east.text
  if(this.waterClub)return '破浪俱乐部 · 水上摩托'
  if(this.wake)return this.wake.finished?'查看成绩':''
  if(this.soar)return this.soar.finished?'查看飞行记录':''
  if(this.launchSite>=0)return '彩翼滑翔 · 装备就绪'
  if(this.cable)return '直达 · '+this.cable.target.name
  if(this.atBell)return '敲响雨铃'
  if(this.telescope>=0)return '望远镜 · 环视与变焦'
  const quay=this.quayDoor
  if(this.amberDoor)return this.amberDoor
  if(quay)return quay==='boat'?'南风号 · 河上摄影':quay==='mix'?'不眠仓库 · 上台混音':quay==='prints'?'星海照相 · 查看照片':'克拉码头 · 夜游指南'
  if(this.inkPrompt)return this.inkPrompt
  const kitchen=this.snack
  if(kitchen)return kitchen.meal.dish+' · S$ '+kitchen.meal.price+'　'+tasted(this.profile.flavors)+' / 8'
  if(this.cableStop>=0)return '云带缆车 · '+cabins[this.cableStop].name
  if(this.chess||this.dragon||this.home)return ''
  if(this.lab)return ''
  if(this.atClub&&!this.canDance)return eventsNear(p).msg
  if(this.atLift)return '搭电梯回家 · 南窗工作室'
  if(this.atSlide)return '海龙滑梯 · 走进彩环'
  if(this.table>=0)return '楼下见 · 找'+regulars[this.table].name+'下棋'
  if(this.chase)return this.chase.interact(p)
  if(this.tide)return this.tide.near(p)?this.tide.goal?.action||'':''
  if(this.wild)return ''
  const wildlife=this.birdwatch
  if(wildlife)return '举起相机 · '+wildlife.name
  if(this.canDance)return this.dance?rhythms[this.dance-1]+' · 换舞步 / 移动离开':'加入舞池'
  const song=!this.job?sleeveNear(p):-1
  if(song>=0)return (this.profile.sleeves.includes(song)?'重听':'收藏唱片')+' · '+sleeves[song].name
  const ship=!this.job&&this.stageTimer<=0&&shipTransfer(p)
  if(ship)return {lift:'驾驶直升机',launch:'登上接驳快艇',board:'登上潮汐号',land:'降落 · 潮汐号'}[ship]
  if(this.rail)return this.rail.prompt
  if(this.ride)return this.ride.canExit?'下车 · '+stops[this.ride.exit].name:this.ride.requested?'已按铃 · 取消下车':'按铃 · 下一站下车'
  if(this.job?.bus)return this.job.bus.prompt(p)
  if(this.cab)return this.cab.prompt(p)
  if(this.roofs)return ''
  if(!this.inRun&&!this.online&&p.mode==='foot'&&nearStairs(p)>=0)return '爬上店屋 · 屋脊电台'
  const fare=fares[this.fareIndex]
  if(fare)return '夜班来客 · 接 '+fare.name
  if(this.relay||this.flight||this.job?.bike)return ''
  if(this.basketball||this.job?.rescue||this.job?.sea||this.concert||this.duel||this.bay)return ''
  if(p.deck)return p.deck==='roof'&&onLaunch(p)?'穿上翼装 · 天际邮差':liftNear(p,p.deck)?'乘电梯 · 返回地面':''
  const photo=!this.inRun&&p.mode==='foot'?exhibit(p):-1
  if(photo>=0)return (this.profile.pictures[photo]?'观看作品 · ':'空展位 · ')+views[photo].name
  const l=!this.inRun&&(p.mode==='car'||p.mode==='foot')&&liftNear(p)
  if(l)return '乘电梯 · '+l.name
  if(!this.inRun&&p.mode==='foot'&&stopNear(p)>=0)return '乘坐 36 路双层巴士'
  if(!this.inRun&&p.mode==='foot'&&atRing(p))return '南拳擂台 · 三场切磋'
  if(!this.inRun&&p.mode==='foot'&&atBoutique(p))return '潮线洋服 · 试衣'
  if(!this.inRun&&p.mode==='foot'){
   const k=boothNear(p)
   if(dist2(showSpot,p)<9.5**2)return '滨海来信 · 编排水上光影秀'
   if(k>=0)return booths[k].item+' · S$ '+booths[k].price+'　集章 '+stamps(this.profile.quay)+'/5'
  }
  if(!this.inRun&&p.mode==='foot'&&venue(p))return '雨林瀑布 · 开始灯光演奏'
  if(!this.inRun&&courtNear(p)>=0&&(p.mode==='foot'||p.mode==='car'))return '街球挑战 · '+courts[courtNear(p)].label
  if(this.stealth){
   const i=this.job!.index
   return this.stealth.canScan(i,p)?(this.stealth.copying?'原地等待…':scanAction[i]):''
  }
  if(p.mode==='boat')return this.dock()?'靠岸 · '+this.dock()!.name:''
  if(p.mode==='heli')return p.y<30&&!water(p.x,p.z)?'降落并离机':''
  if(this.dock())return '登上快艇'
  if(nearest(helipads,p,24))return '驾驶直升机'
  if(nearest(garages,p,19)&&!this.inRun){
   if(p.mode==='car'&&(p.durability<100||p.boost<99)){
    if(pitStop(p))return p.kmh<6?'检修 '+Math.round(this.repair*100)+'% · 自选改装':'停车检修 · 自选改装'
    return '进入车行 · 驶入工位免费检修'
   }
   return '港湾车行 · 整备与改装'
  }
  const station=nearStation(p)
  if(station>=0)return '乘坐地铁 · '+stations[station].name
  const id=stallNear(p)
  if(id>=0&&!this.inRun)return p.mode==='foot'?stalls[id].dish+' · 逛摊位':'下车逛摊 · '+stalls[id].dish
  if(this.courses.find(c=>dist(c.start,p)<16)&&!this.job)return '参加计时赛'
  return this.holiday?'星沙岛 · 旅行手册':''
 }
 ascend(id:number){
  const l=lifts[id]
  if(this.inRun||!l)return false
  this.applyCar();this.warp(l.top,'foot');this.p.deck=l.deck
  this.waypoint=null;this.navigate()
  this.notice(l.name,l.deck==='crescent'?'往南下水游泳 · 按 R 回到大堂':l.deck==='beacon'?'沿灯室绕到东面看日出 · R 下楼':l.deck==='garden'?'沿栈道探访七棵超级树 · R 下楼':'下水游泳 · 往东 60 米可体验滑翔')
  this.sound('bell');return true
 }
 descend(){
  const p=this.p
  if(!p.deck)return
  const l=closestLift(p,p.deck)
  this.warp({x:l.x,z:l.z,y:.14,yaw:l.deck==='roof'||l.deck==='crescent'?Math.PI:-Math.PI/2},'foot')
  this.sound('exit');this.notice('已到地面','按 R 呼叫座驾');this.navigate()
 }
 board(id:number){
  if(this.inRun||!stops[id])return false
  const a=this.fleet.board(id)
  this.applyCar();this.warp({...stops[id].wait,y:.14,yaw:a.yaw},'foot')
  this.ride=new Ride(a,id)
  this.ride.update(this.p)
  this.waypoint=null;this.navigate();this.pausedFor=null
  this.hour=mod(this.hour+.05,24);this.notice('36 路 · 上层前排','前排、侧窗与车外视角可切换');this.sound('busDoor')
  return true
 }
 alight(){
  const ride=this.ride
  if(!ride)return
  const a=stops[ride.exit]
  this.ride=null
  this.warp({...a.wait,y:.14,yaw:a.yaw},'foot')
  this.sound('exit');this.navigate()
  this.notice('已下车 · '+a.name,'按 R 呼叫座驾')
 }
 tailor(tryOn=true){
  if(this.inRun||this.online||this.fitting)return false
  if(this.p.mode==='car'&&this.p.kmh<9&&dist2(this.p,outside)<28**2)this.leaveCar()
  this.applyCar();this.warp(tryOn?runway:outside,'foot')
  this.waypoint=null;this.navigate()
  if(tryOn){
   this.fitting={kit:this.profile.kit,pose:0}
   this.open('outfit')
  }else this.notice('乌节路 · 潮线洋服','进门按 E 试穿，按 R 呼叫座驾')
  return true
 }
 wear(){
  const f=this.fitting
  if(!f||this.pausedFor!=='outfit'||!dress(this.profile,f.kit))return false
  this.save();this.sound('stamp')
  return true
 }
 leaveFitting(){
  if(!this.fitting)return
  this.pausedFor=null;this.fitting=null;this.p.yaw=0
  this.notice(collection[this.profile.kit].name,'已穿着 · 按 R 呼叫座驾')
  this.emit({snap:true})
 }
 chooseFare(path:0|1){
  const a=this.cab
  if(!a?.choose(this.p,path)||!this.job)return
  const f=a.fare
  this.job.points=path?[f.pick,f.extra,f.finish]:[f.pick,f.finish]
  this.job.index=1
  this.sound('stamp');this.emit({snap:true});this.navigate()
 }
 use(){
  const quay=this.quayDoor
  if(this.amberDoor){this.directoryOpen();return}
  if(quay){this.quayPage=quay;this.open('quay');return}
  if(this.dispatch){this.dispatch.use(this.p);return}
  if(this.byWatch){this.booth();return}
  if(this.matinee){this.matinee.tap();return}
  if(this.pearl){this.pearl.hit('any');return}
  if(this.swimRace){this.swimRace.hit('push');return}
  if(this.congkak){this.congkak.choose(this.congkak.cursor);return}
  if(this.rally){this.rally.queue(0,'drop');return}
  if(this.cycle){this.honk();return}
  if(this.trip){
   const a=this.trip
   if(a.aim)return
   if(!a.toggle(this.p))this.warp(a.restart(this.w,true))
   this.sound('bell');this.navigate()
   this.notice(a.auto?'领航已接手':'现在由你驾驶',a.auto?'转向或加减速可随时接管':'到标记处刹停 · E 恢复领航')
   return
  }
  const east=this.easternDoor
  if(east){this.east.turn(this,east);return}
  if(this.waterClub){this.open('wake');return}
  if(this.wake){
   const a=this.wake
   if(a.finished)this.open('wake')
   else if(a.free){a.orbit=0;a.view=(a.view+1)%3}
   else a.switchMode()
   return
  }
  if(this.soar){
   if(this.soar.finished)this.open('island')
   else if(this.soar.free&&!this.soar.go){this.soar.takeoff(this.p);this.sound('boost')}
   else if(this.soar.free){this.soar.orbit=0;this.soar.view=(this.soar.view+1)%3}
   else this.soar.switchMode()
   return
  }
  if(this.launchSite>=0){this.launchWing(this.launchSite);return}
  if(this.cable){this.cableExit(true);return}
  if(this.atBell){
   if(this.t-this.struck>1.72){
    this.struck=this.t;this.p.yaw=heading(this.p,chime)
    this.sound('rainBell');this.notice('雨铃山　·　听见海峡的回声','转身望向海湾，白鸽会绕过山脊再回来。')
   }
   return
  }
  const lens=this.telescope
  if(lens>=0){this.emit({scope:lens,sound:'click'});return}
  if(this.stamp()||this.buySnack())return
  if(this.box||this.cableStop>=0){this.open('island');return}
  if(this.lab){
   this.clubAssist=!this.lab.assisted;this.startJob('spiral',this.lab.id)
   this.notice(this.clubAssist?'辅助转向':'独立驾驶',this.clubAssist?'打方向可以接管':'独立纪录 · 奖金更高')
   return
  }
  if(this.atClub&&!this.canDance){
   const q=eventsNear(this.p)
   this.openClub(q.page,q.n)
   return
  }
  if(this.home){if(this.home.use()==='leave')this.stopJob();return}
  if(this.atLift){this.startJob('home');return}
  if(this.dragon){this.dragon.hit();return}
  if(this.wild||this.chess)return
  if(this.atSlide){this.startJob('dragon');return}
  if(this.table>=0){this.startJob('chess',this.table+1);return}
  if(this.chase?.onFoot){this.useKey();return}
  if(this.chase?.track===3&&!this.chase.away){
   if(this.chase.signal>0)return
   this.chase.signal=3.75;this.honk()
   this.patrol.observe(this.p)
   this.notice('替身信号已发出','保持 40 km/h 以上，让他们跟上你')
   return
  }
  const wildlife=this.birdwatch
  if(wildlife){this.startJob('wild',wildlife.id);return}
  if(this.tide){this.tide.use(this.p);return}
  const p=this.p,s=this.stage,d=this.dock()
  const song=!this.job?sleeveNear(p):-1
  if(song>=0){this.listen(song);return}
  if(this.canDance){
   this.dance=this.dance%3+1;p.crouch=false;this.sound('click')
   return
  }
  if(this.boardShip())return
  if(this.roofs){this.roofs.request();return}
  if(!this.inRun&&!this.online&&p.mode==='foot'&&nearStairs(p)>=0){this.startJob('roofs');return}
  if(this.cab){
   const why=this.cab.stop(p)
   if(why)this.notice(why,this.cab.target.name)
   this.navigate();return
  }
  const fare=this.fareIndex
  if(fare>=0){this.startJob('cab',fare);return}
  if(!this.inRun&&p.mode==='foot'&&atBoutique(p)){this.tailor();return}
  if(this.relay){this.relay.request();return}
  if(this.rail){this.useTrain();return}
  if(this.job?.bike)return
  if(this.flight){if(!this.jobWaiting)this.flight.action();return}
  if(p.deck){
   if(p.deck==='roof'&&onLaunch(p)){this.startJob('flight');return}
   if(liftNear(p,p.deck))this.descend()
   else this.notice('返回地面','走到电梯口按 E 或按 R 下楼')
   return
  }
  const lift=!this.inRun&&(p.mode==='car'||p.mode==='foot')&&liftNear(p)
  const photo=!this.inRun&&p.mode==='foot'?exhibit(p):-1
  if(photo>=0){this.picture=photo;this.open('picture');return}
  if(lift){
   if(p.mode==='car'){
    if(p.kmh>35||p.air){this.notice('先停车再搭电梯');return}
    this.leaveCar()
   }
   this.ascend(lift.id);return
  }
  if(this.ride){
   if(this.ride.canExit){this.alight();return}
   this.ride.requested=!this.ride.requested
   this.sound(this.ride.requested?'bell':'click');this.notice(this.ride.requested?'停车铃已响':'已取消下车',this.ride.requested?'下车站 · '+stops[this.ride.bus.next].name:'')
   return
  }
  if(this.job?.bus){
   const b=this.job.bus
   if(b.begin(p)){this.sound('busDoor');return}
   if(!b.open)this.notice(b.prompt(p)||'先开到下一站',b.target.name)
   return
  }
  if(!this.inRun&&p.mode==='foot'&&this.board(stopNear(p)))return
  if(this.job?.sea){this.notice('穿过全部浮标门后再靠岸');return}
  if(this.duel||this.bay||this.relay)return
  if(!this.inRun&&p.mode==='foot'&&dist2(showSpot,p)<9.5**2){this.startJob('bay');return}
  if(!this.inRun&&p.mode==='foot'&&atRing(p)){this.startJob('spar');return}
  if(!this.inRun&&p.mode==='foot'){
   const k=boothNear(p)
   if(k>=0){
    const a=booths[k],v=this.profile,bit=1<<k
    if(v.money<a.price){this.notice('零钱不够',a.item+' · S$ '+a.price);return}
    const fresh=!(v.quay&bit)
    v.quay|=bit;v.money-=a.price;this.nourished=180;this.sound('grab')
    if(fresh&&v.quay===31)this.collect(600,'集齐五枚滨海饮品章')
    else this.notice(a.item+' · −S$ '+a.price,'氮气回充加快　·　滨海集章 '+stamps(v.quay)+'/5')
    this.save();return
   }
  }
  if(!this.inRun&&p.mode==='foot'&&venue(p)){this.startJob('concert');return}
  if(this.basketball){this.basketball.toggle();return}
  const court=courtNear(p)
  if(!this.inRun&&court>=0&&(p.mode==='foot'||p.mode==='car')){this.startJob('hoops',court);return}
  if(p.mode==='heli'){this.toggleVehicle();return}
  if(d&&p.mode==='boat'){
   if(s?.trigger==='dock'&&d!==docks[2]){this.notice('前往东侧的海堤码头');return}
   this.warp({...d.land,y:this.w.ground(d.land),yaw:d.yaw+Math.PI},'foot')
   this.sound('exit');if(s?.trigger==='dock')this.advance();return
  }
  if(this.stealth){
   const i=this.job!.index
   if(this.stealth.begin(i,p))this.sound('click')
   else if(i===exhibits.length)this.toggleVehicle()
   else if(!this.stealth.copying)this.notice('靠近目标再取证','X 潜行 · J 脉冲')
   return
  }
  if(this.job){this.notice('挑战进行中','可在任务页取消挑战');return}
  if(d){
   if(s?.trigger==='launch'&&d!==docks[3]){this.notice('到南岸码头取艇');return}
   if(p.mode==='car')this.leaveCar()
   this.warp({...d.sea,y:-1.65,yaw:d.yaw},'boat')
   this.sound('enter');if(s?.trigger==='launch')this.advance();return
  }
  if(p.mode==='boat'){this.notice('请在码头附近靠岸','地图上可查看码头位置');return}
  const pad=nearest(helipads,p,24)
  if(pad){
   if(p.mode==='car')this.leaveCar()
   this.warp({...pad,y:.46,yaw:Math.PI},'heli')
   this.sound('enter');if(s?.trigger==='lift'&&pad===helipads[0])this.advance();return
  }
  if(!this.inRun&&nearest(garages,p,19)){this.openGarage();return}
  if(nearStation(p)>=0){
   if(this.inRun)this.notice('当前无法乘车','先结束挑战或摆脱追捕')
   else this.open('metro')
   return
  }
  const id=stallNear(p)
  if(id!==-1&&!this.inRun){
   if(p.mode==='car'){this.toggleVehicle();if(this.p.mode!=='foot')return}
   this.kitchen=new Shift(id,this.t*100);this.open('stall');return
  }
  const course=this.courses.findIndex(c=>dist(c.start,p)<16)
  if(course>=0){this.startJob('race',course);return}
  if(this.holiday){this.open('island');return}
  this.notice('附近没有可互动的设施','M 查看地图 · F 上下车')
 }
 openGarage(){
  if(this.inRun||this.p.mode==='boat'||this.p.mode==='heli'){this.notice('暂时无法调车','回到陆地并结束挑战或追逐');return false}
  this.open('garage');return true
 }
 meal(){
  const h=this.kitchen,a=this.profile
  if(!h||h.phase!=='intro'||this.pausedFor!=='stall'||a.money<h.stall.price)return false
  a.money-=h.stall.price
  const complete=!a.tasted[h.id]&&a.tasted.filter(Boolean).length===stalls.length-1
  a.tasted[h.id]=min(200,a.tasted[h.id]+1)
  this.nourished=180;this.sound('grab')
  this.notice(h.stall.dish,'3 分钟内漫游驾驶氮气回充加快')
  if(complete)this.collect(600,'尝遍六间摊位')
  this.kitchen=null;this.pausedFor=null;this.save();return true
 }
 runShift(dt:number){
  const h=this.kitchen
  if(this.pausedFor!=='stall'||!h||h.update(dt)!=='over')return false
  const scores=this.profile.servings
  if(scores[h.id]<orderTarget&&h.served>=orderTarget){
   h.bonus=240
   if(scores.filter(a=>a>=orderTarget).length===stalls.length-1)h.bonus+=1200
  }
  scores[h.id]=max(scores[h.id],h.served)
  this.profile.money+=h.pay+h.bonus
  this.sound(h.served>=orderTarget?'win':'stamp');this.save()
  return true
 }
 private leaveCar(){
  this.parked.unshift({...this.p.car(),durability:this.p.durability,boost:this.p.boost,loan:this.chase?.borrowed})
  if(this.chase)this.chase.borrowed=false
  if(this.parked.length>113)this.parked.pop()
 }
 private useKey(){
  const c=this.chase
  if(!c?.onFoot)return
  const held=c.collected
  if(held&&c.nearCar(this.p)>=0){this.toggleVehicle();return}
  if(!c.takeKey(this.p)){this.notice('先到电箱旁','在蓝色电箱旁互动');return}
  if(!held){
   this.emit({line:[2,'前面是兰影，右边小路停着纸鸢。再按一次互动键就能换导航。']})
   this.sound('grab');this.job!.index=1
  }else this.sound('click')
  this.notice(held?'导航已切换':'拿到备用钥匙',c.cue)
  this.navigate()
 }
 private releaseLoan(){
  if(this.dispatch){
   this.traffic.cordon()
   if(this.storedCars)this.parked=this.storedCars
   this.storedCars=undefined
   this.applyCar();this.warp(watchDesk,'foot')
  }
  const c=this.chase
  if(!c||!c.track)return
  if(c.track<=2)this.parked=this.parked.filter(p=>!p.loan)
  if(c.track<=2)this.applyCar()
 }
 pulse(){
  if(this.heat){
   if(this.patrol.transmit(this.p)){
    if(this.chase)this.chase.used++
    this.sound('pulse');this.notice('已放出残影','趁探照灯熄灭，绕进岔路')
   }else this.notice('残影正在充能',Math.ceil(this.patrol.cooldown)+' 秒')
   return
  }
  const y=this.stealth
  if(!y)return
  const n=y.pulse(this.p)
  if(n<0){this.notice('脉冲充能中',Math.ceil(y.cooldown)+' 秒');return}
  this.sound('pulse')
  this.notice('释放脉冲',n?'压制 '+n+' 架巡逻机 · 5.8 秒':'附近没有巡逻机')
 }
 toggleVehicle(){
  if(this.dispatch||this.matinee||this.pearl||this.swimRace||this.congkak||this.rally||this.cycle||this.trip){this.stopJob();this.save();return}
  if(this.wake){this.beachClub();return}
  if(this.soar){this.landWing(this.soar.win);return}
  if(this.cable){this.cableExit(true);return}
  const p=this.p
  const c=this.chase
  if(c?.onFoot){
   const i=c.nearCar(p)
   if(!c.collected){this.notice('钥匙还在电箱旁','靠近蓝箱取钥匙');return}
   if(i<0){this.notice('走近跑车或摩托','按互动键可换导航');return}
   const a=loaners[i]
   this.parked=this.parked.filter(q=>dist2(a,q)>.001)
   this.take(a);this.p.power=1;c.car=i;c.borrowed=true;this.job!.index=2
   this.raiseHeat(3);this.navigate()
   this.emit({line:[2,i?'骑稳了，别在直路上跟他们耗。':'跑车的引擎一响，他们就知道你出来了。快走！']})
   return
  }
  if(c?.track&&!c.away){this.notice('先完成这段任务',c.cue);return}
  if(this.tide){this.tide.key(p,'KeyF');return}
  if(this.boardShip())return
  if(this.job?.bike){this.notice('表演期间请留在车上');return}
  if(this.flight){this.use();return}
  if(this.rail){this.switchPlatform();return}
  if(p.deck){this.descend();return}
  if(this.ride||this.job?.bus){this.use();return}
  if(this.job?.rescue){
   const r=this.job.rescue
   if(r.active)return
   if(r.lock(p)){this.sound('enter');this.notice('接通悬停辅助','跟随绞盘指示，稍后恢复驾驶')}
   else this.notice(r.instruction(p),'进入标记 25 m 内按 F')
   return
  }
  if(this.job?.sea){this.notice('挑战期间请留在艇上');return}
  if(this.duel||this.bay||this.relay||this.roofs||this.wild||this.chess||this.dragon||this.home)return
  if(this.basketball){this.notice('按 Tab 可离开球场');return}
  const y=this.stealth,j=this.job
  if(y&&j){
   if(j.index<exhibits.length){this.notice('先取回三件证物','靠近金色标记按 E');return}
   const own=this.parked.find(v=>dist2(v,getaway)<.01)
   if(!own||dist2(p,getaway)>6.2**2){this.notice('回到东门的车旁按 F');return}
   this.parked.splice(this.parked.indexOf(own),1);this.take(own)
   j.index++
   this.raiseHeat(y.silent?1:min(4,2+y.alarms))
   this.navigate()
   this.emit({line:[1,y.silent?'干得漂亮！沿路向北，穿过路口的干扰门就能切断追踪。':'巡逻队盯上你了！我把两座干扰门标在地图上，穿过去再来见我。']})
   return
  }
  if(this.job&&this.job.kind!=='heat'){this.notice('挑战期间请留在车里');return}
  if(p.mode==='boat'){this.use();return}
  if(p.mode==='heli'){
   if(p.y>30||water(p.x,p.z)||this.w.inside(p,3)){this.notice('先靠近地面','在空地上降到 30 m 以下');return}
   const pad=nearest(helipads,p,36)
   const q=landingPose(this.w,p,p.yaw)
   if(!q){this.notice('请在空地降落');return}
   this.warp(q,'foot');this.sound('exit')
   if(this.stage?.trigger==='land'&&pad===helipads[2]){this.advance();this.reset(true)}
   else this.notice('已降落','按 R 呼叫座驾')
   return
  }
  if(p.mode==='car'){
   if(p.kmh>35||p.air){this.notice('减速后再下车','车速需低于 35 km/h');return}
   const stall=this.waypoint&&stalls[stallNear(this.waypoint,.3)]
   const toward=stall&&dist2(p,stall)<45**2?heading(p,stall):null
   let q=landingPose(this.w,p,toward!==null&&sin(toward-p.yaw)<0?p.yaw+Math.PI:p.yaw)
   if(this.heat&&q){
    const clear=(dest:Pose)=>!this.patrol.units.some(c=>dist2(c,dest)<6.8||c.agent&&dist2(c.agent,dest)<2.24)
    if(!clear(q)){
     const other=landingPose(this.w,p,p.yaw+Math.PI)
     if(other&&clear(other))q={...other,yaw:p.yaw}
    }
   }
   if(!q){
    for(const s of [-1,1]){
     const a=offset(p,p.yaw,0,s*2.14)
     if(this.w.canStand(a)){q={...a,y:this.w.ground(a),yaw:p.yaw};break}
    }
   }
   if(!q){this.notice('车门被挡住了','把车移到开阔的地方');return}
   if(toward!==null)q.yaw=toward
   this.leaveCar();this.warp(q,'foot');this.sound('exit');return
  }
  const own=this.parkedCar(),a=this.traffic.nearest(p,5.8)
  if(own){
   this.parked.splice(this.parked.indexOf(own),1)
   this.take(own);return
  }
  if(a&&a.speed<9&&abs(p.y-a.y)<2){
   a.visible=false;this.take({x:a.x,y:a.y,z:a.z,yaw:a.yaw,model:a.model,color:a.color})
   this.raiseHeat(1);return
  }
  if(this.dock()||nearest(helipads,p,24)){this.use();return}
  this.notice('靠近停放的车按 F','也可以按 R 呼叫自己的座驾')
 }
 private take(car:CarPose & {durability?:number;boost?:number;loan?:boolean}){
  if(this.chase)this.chase.borrowed=!!car.loan
  this.p.model=car.model;this.p.color=car.color;this.p.power=this.profile.tune[car.model]
  this.warp({...car});this.p.durability=car.durability??100;this.p.boost=car.boost??100
  this.p.finish=car.finish||0;this.p.dents=car.dents?[...car.dents]:factory()
  this.sound('enter');this.notice('已上车',this.p.name)
 }
 routeTo(q:P|null){
  if(this.dispatch){this.notice('出勤中','按 F 归队后可更改导航');return}
  if(this.matinee||this.pearl||this.swimRace||this.congkak||this.rally||this.cycle){this.notice('正在比赛','按 F 退出比赛再导航');return}
  if(this.trip){this.notice('正在拍摄','完成照片或按 F 结束后更改目的地');return}
  if(this.cab){this.notice('正在载客','送达后可以更改目的地');return}
  this.waypoint=q?{x:q.x,z:q.z}:null;this.navigate()
  this.notice(q?'已设置导航':'已清除标记',q?meters(this.remaining):'')
 }
 navigate(){
  const order=this.waypoint&&counterAt(this.waypoint,.065)
  if(order&&!onShift(order.i,this.hour)){
   this.waypoint=findDish(this.p,this.hour,order.dish)?.receipt||null
   this.notice('上一家收档了','已改去值夜摊位')
  }
  const p=this.p,o=this.current
  this.turn=this.remaining=this.turnDistance=0
  if(!o){this.gps=[];return}
  let path:P[]
  const stroll=!!this.waypoint&&p.mode==='foot'&&p.x>1480&&o.x>1480&&dist2(p,o)<124**2
  if(this.dispatch&&(this.dispatch.guide.assisted||this.dispatch.guide.crossTrack<10)){
   const guide=this.dispatch.guide,line=guide.line
   path=[p.pose(),...line.points.filter((_,i)=>line.along[i]>guide.s+.36)]
   if(path.length<2)path.push(o)
  }else if(this.cycle)path=this.cycle.approach()
  else if(this.trip)path=this.trip.path(p)||this.w.road.route(p.pose(),o)
  else if(this.chase?.onFoot||stroll){
   const cars=this.parked.filter(a=>dist2(a,o)>4)
   const steps=footRoute(this.w,p.pose(),o,cars,282)
   path=[p.pose(),...steps]
   if(!steps.length||dist2(steps[steps.length-1],o)>.1)path.push(o)
  }
  else if(this.wake||this.soar||this.flight||this.job?.bike)path=[p.pose(),o]
  else if(this.job?.bus)path=approachPath(p,this.job.bus.target)||this.w.road.route(p.pose(),o)
  else if(this.stealth)path=this.stealth.route(p,o)
  else if(!p.deck&&(p.mode==='foot'||p.mode==='car')&&dist(p,o)>14&&(lanePoint(p)||lanePoint(o)))path=this.w.road.route(p.pose(),o)
  else if(p.deck||p.mode==='boat'||p.mode==='heli'||dist(p,o)<26||p.mode==='foot'&&dist(p,o)<70)path=[p.pose(),o]
  else path=this.w.road.route(p.pose(),o)
  this.gps=path;this.remaining=polyLength(path)
  let d=0
  for(let i=1;i<path.length-1;i++){
   d+=dist(path[i-1],path[i])
   const a=wrap(heading(path[i],path[i+1])-heading(path[i-1],path[i]))
   if(abs(a)>.46&&d>13){this.turn=a;this.turnDistance=d;break}
  }
  const near=along(path,min(30,this.remaining))
  if(this.remaining>35&&abs(wrap(heading(p,near)-p.yaw))>2.18&&p.mode==='car'){this.turn=3.14;this.turnDistance=0}
 }
 raiseHeat(n:number){
  if(this.job&&this.job.kind!=='heat'&&!(this.job.yard&&!this.stealth&&!this.heat&&this.job.yard.tuned===0))return
  const prev=this.heat
  this.heat=clamp(max(n,this.heat),1,5);this.escapeTime=0;this.sight=3
  this.patrol.observe(this.p)
  if(this.heat!==prev){this.sound('alert');this.notice('巡逻队正在接近','拉开距离，避开视线')}
 }
 private clearHeat(){
  this.heat=this.escapeTime=this.sight=this.arrest=0
  this.patrol.clear()
 }
 private updateHeat(dt:number){
  if(!this.heat)return
  const p=this.p
  const {near,spotted:seen}=this.patrol
  const c=this.chase
  if(c)c.highest=max(c.highest,this.heat)
  this.sight=seen?1.7:max(0,this.sight-dt)
  const hidden=this.sight===0||p.kmh>187
  this.escapeTime=clamp(this.escapeTime+dt*(hidden?1:-.75),0,20)
  if(c&&!c.away)this.escapeTime=0
  this.arrest=clamp(this.arrest+dt*(near?1:-1.65),0,5)
  if(this.arrest>=lockTime){this.recover('被巡逻队截停');return}
  if(this.escapeTime>this.escapeGoal){
   this.clearHeat();this.profile.escapes++;this.sound('win');this.notice('成功脱身')
   if(this.job?.kind==='heat')this.finishJob(true)
   else if(this.stage?.trigger==='escape')this.advance()
   else if(this.job?.yard){this.job.yard.tuned=2;this.navigate()}
  }
 }
 get escapeGoal(){return 6.7+this.heat*1.25}
 private recover(reason:string){
  if(this.trip||this.dispatch){this.clearHeat();this.reset(true);return}
  const fine=min(180,this.profile.money)
  this.profile.money-=fine;this.clearHeat()
  if(this.job){this.finishJob(false,reason);this.reset(true)}
  else{
   this.reset(true)
   if(this.stage?.trigger==='escape')this.raiseHeat(2)
  }
  this.notice(reason,'救援费用 −'+money(fine));this.sound('fail');this.save()
 }
 private setStage(){
  this.stageTimer=0;this.routeTime=0
  this.navigate();this.save()
 }
 private advance(){
  const a=this.profile,c=this.chapter
  if(!this.stage)return
  a.stage++
  if(a.stage>=c.stages.length){
   a.stage=0;a.chapter++;this.stageTimer=0
   this.collect(c.pay,'章节完成 · '+c.name)
   this.sound('win')
   if(this.chapter)this.emit({banner:this.chapter.name,detail:this.chapter.title})
  }else this.sound('gate')
  this.save();this.navigate()
  const s=chapters[a.chapter]?.stages[a.stage]
  if(s){
   if(s.seconds)this.stageTimer=s.seconds
   if(s.rain){this.weatherTarget=.91;this.weatherHold=84}
   if(s.heat)this.raiseHeat(s.heat)
   if(s.trigger==='escape'&&!this.heat)this.raiseHeat(2)
   this.emit({line:s.voice})
  }
 }
 chooseEnding(index:number){
  if(this.stage?.trigger!=='choice'||this.pausedFor!=='choice'||!finales[index])return
  this.profile.ending=index;this.profile.money+=finales[index].reward
  this.clearHeat();this.hour=6.59;this.weatherTarget=.01;this.weatherHold=90;this.rain=0
  this.advance();this.profile.story=false;this.open('end');this.save()
 }
 restoreStage(){
  if(!this.stage)return
  const a=this.profile
  let s=this.stage
  for(let i=a.stage;i>=0;i--){
   const q=this.chapter.stages[i]
   if(q.seconds){a.stage=i;s=q;break}
  }
  this.applyCar();this.clearHeat()
  if(a.chapter===0&&!a.stage)this.warp(spawn(this.w))
  else if(s.mode==='boat')this.warp({...docks[3].sea,y:-1.65,yaw:0},'boat')
  else if(s.mode==='heli'||s.trigger==='land')this.warp({...helipads[0],y:122,yaw:Math.PI},'heli')
  else{
   const q:Stage|undefined=this.chapter.stages[a.stage-1]||chapters[a.chapter-1]?.stages.at(-1)
   if(q){
    const n=this.w.road.nearest(q)
    const dir=cos(n.e.yaw-heading(q,s))>=0
    this.warp(roadPose(n.e,dir?n.t:1-n.t,dir,3))
   }
  }
  this.stageTimer=s.seconds||0
  if(s.trigger==='escape'||s.heat)this.raiseHeat(s.heat||2)
  this.navigate();this.save()
 }
 setStory(enable:boolean,retry=false){
  this.releaseLoan()
  if(this.wake)this.beachClub()
  if(this.soar)this.landWing()
  if(this.cable)this.cableExit()
  if(this.rail)this.street()
  if(this.ride)this.alight()
  if(this.lab){this.applyCar();this.warp(entrance)}
  if(this.home)this.warp(fromLobby,'foot')
  if(this.flight||this.relay||this.roofs)this.warp(spawn(this.w))
  if(this.p.deck)this.descend()
  if(this.job?.bus||this.job?.bike||this.job?.lap?.target||this.cab||this.job?.kind==='taxi')this.applyCar()
  this.pausedFor=null;this.kitchen=null;this.waypoint=null;this.job=null;this.ghost=null
  this.clearHeat();this.stageTimer=0
  if(enable&&this.profile.chapter>=chapters.length){
   this.profile.chapter=0;this.profile.stage=0;this.profile.ending=-1
  }
  this.profile.story=enable;this.save()
  if(enable&&(retry||this.stage?.mode==='boat'||this.stage?.mode==='heli'||this.stage?.trigger==='land'||this.stage?.trigger==='escape'||this.chapter.stages.slice(0,this.profile.stage+1).some(s=>s.seconds)))this.restoreStage()
  this.navigate();this.intro()
 }
 private story(dt:number){
  const s=this.stage,p=this.p
  if(!s)return
  if(this.stageTimer>0){
   this.stageTimer-=dt
   if(this.stageTimer<=0){
    this.sound('fail');this.stageTimer=0;this.result={...blankResult(),name:'时间到了',copy:'从本段计时开始的路口重试，之前的章节进度已保存。'}
    this.open('retry');return
   }
  }
  if(this.waypoint||dist2(p,s)>s.radius**2)return
  if(s.mode&&p.mode!==s.mode||s.altitude&&p.y<s.altitude)return
  if(!s.mode&&s.trigger!=='land'&&p.mode==='heli'&&p.y>6)return
  if(s.trigger==='choice'){this.clearHeat();this.open('choice');return}
  if(s.trigger&&s.trigger!=='foot')return
  this.advance()
 }
 startJob(kind:JobId,index=0,group=false,opponent?:Lap){
  if(kind==='spiral'&&(!validEvent(index)||group||this.online))return
  if(kind==='heat'&&(!nightFiles[index]||this.online||group))return
  if((kind==='home'||kind==='dragon')&&(this.online||group))return
  if(kind==='chess'&&(!Number.isInteger(index)||index<0||index>=doorCount||group||this.online))return
  if(kind==='wild'&&(!sites[index]||group||this.online))return
  if(kind==='tide'&&(this.online||group))return
  if(kind==='roofs'&&(!rooftopRoutes[index]||this.online||group))return
  const stairsId=kind==='roofs'&&index===0&&!this.inRun&&this.p.mode==='foot'?nearStairs(this.p):-1
  if(kind==='fire'&&(group||this.online||!validShift(index)))return
  if(kind==='picture'&&(group||this.online||!Number.isInteger(index)||index<0||index>8||index>=3&&!this.east.reels[index%3]))return
  if(kind==='puppet'&&(group||this.online||!Number.isInteger(index)||index<0||index>6))return
  if(kind==='splash'&&(group||this.online||!Number.isInteger(index)||!meets[index]))return
  if(kind==='congkak'&&(group||this.online||!Number.isInteger(index)||index<0||index>=10))return
  if(kind==='shuttle'&&(group||this.online||!Number.isInteger(index)||index<0||index>5))return
  if(kind==='cycle'&&(group||this.online||!Number.isInteger(index)||!timeTrials[index]))return
  if(kind==='outing'&&(group||this.online||!Number.isInteger(index)||!outings[index]))return
  if(kind==='cab'&&(!fares[index]||this.online))return
  if(opponent&&(kind!=='race'||opponent.track!==index||group))return
  this.saveTable()
  this.releaseLoan()
  this.rematch=opponent
  if(this.wake)this.beachClub()
  if(this.soar)this.landWing()
  if(this.cable)this.cableExit()
  if(this.rail)this.street()
  if(this.ride)this.alight()
  this.clearHeat();this.job=null;this.ghost=null;this.waypoint=null;this.pausedFor=null;this.kitchen=null
  this.stageTimer=0;this.profile.story=false;this.applyCar()
  if(this.p.mode!=='car')this.warp(spawn(this.w))
  let title=activities.find(a=>a.id===kind)?.name||'',points:P[]=[],limit=0
  const chase=kind==='heat'?new Chase(this.w,index,this.p):undefined
  const targets=taxiStops.slice().sort((a,b)=>dist(a,this.p)-dist(b,this.p))
  if(kind==='race'){
   const c=this.courses[index]||this.courses[0]
   this.lastRun=null
   title=c.name;points=c.points;limit=c.par
   if(opponent){
    limit=opponent.seconds
    const {model,color,power,finish}=opponent
    Object.assign(this.p,{model,color,power,finish})
   }
   const pos=offset(c.start,c.yaw,2.3,group?-3.83:-2.55)
   this.warp({...pos,yaw:c.yaw,y:this.w.ground(pos)})
  }else if(chase){
   const f=chase.file
   limit=f.limit;title=f.title
   if(index===1){
    this.parked=this.parked.filter(a=>!loaners.some(b=>dist2(a,b)<10**2))
    this.parked.unshift(...loaners.map(q=>({...q,loan:true})))
    this.warp(chase.start,'foot')
    points=[serviceBox,loaners[0]]
   }else if(index){
    this.parked=this.parked.filter(v=>dist2(v,chase.start)>12**2)
    this.warp(chase.start)
    if(index===2){
     chase.borrowed=true
     points=chase.gates;this.p.model=3;this.p.color=0;this.p.power=2;this.p.finish=0
     if(!this.prefs.weather){this.rain=.758;this.weatherTarget=.781;this.weatherHold=102;this.wet=.937}
    }
   }
   if(index){this.hour=f.hour;this.emit({line:f.voice})}
  }else if(kind==='spiral'){
   title=trialName(index)
   this.warp(courseStart(index))
   this.parked=this.parked.filter(a=>!inGrounds(a)||(index>=2?levelOf(a.y)!==2:a.x>304))
  }else if(kind==='home'){
   title='南窗工作室';this.warp(fromRoof,'foot')
   this.deckPin=this.sleeve=-1
  }else if(kind==='dragon'){
   title='海龙滑梯';this.warp(tail,'foot')
  }else if(kind==='chess'){
   title=index?'楼下见 · '+boardName(index):'楼下见'
  }else if(kind==='wild'){
   title='岛上邻居';this.warp(sites[index].visitor,'foot')
  }else if(kind==='tide'){
   title='潮汐行动';index=0
   this.warp(landing,'foot')
  }else if(kind==='roofs'){
   const path=rooftopRoutes[index]
   title=path.title;points=path.gates;limit=path.limit
   this.warp(stairs[stairsId]||roofSpawn(index),'foot')
  }else if(kind==='relay'){
   limit=finalPickup;this.warp(relayStart,'foot')
  }else if(kind==='bike'){
   limit=meetTime;this.p.model=bikeModel;this.p.color=this.profile.colors[bikeModel];this.p.power=this.p.finish=0
   this.warp(meetStart)
   this.emit({line:[1,'沿海岸骑上高架。起步按住油门和抬轮键，上了跳台也别松，空中有加分！']})
  }else if(kind==='flight'){
   if(!glideRoutes[index])index=0
   const plan=glideRoutes[index]
   title=plan.name;points=[...plan.gates,plan.target]
   this.warp(baseJump,'foot')
   this.emit({line:[1,'轻点左右键就能转向。穿过最后一环再按空格开伞，降到三米时再按一次。']})
  }else if(kind==='bus'){
   points=serviceStops;limit=serviceTime
   const q=startBus()
   this.fleet.clear(q)
   this.p.model=coachModel;this.p.color=2;this.p.power=this.p.finish=0
   this.warp(q)
   this.emit({line:[2,'先去史各士路接第一批乘客。对准路边的黄色框，停稳后按 E 开门。别忘了看红绿灯。']})
  }else if(kind==='sea'){
   points=straitCourse;limit=seaPar
   this.warp(launchPose(),'boat')
   this.emit({line:[1,'看到两根浮标了吧？瞄准正中间。按住加速，穿过桥洞，一路冲到游艇会！']})
  }else if(kind==='rescue'){
   points=rescueRoute;limit=rescueLimit
   this.warp(sortie,'heli')
   this.emit({line:[2,'海峡收到两处求救信号。减速靠近红色信号弹，按 F 放下吊篮。']})
  }else if(kind==='bay'){
   limit=bayLength;this.warp(showSpot,'foot')
  }else if(kind==='concert'){
   limit=showLength;this.warp(concertPose,'foot')
  }else if(kind==='hoops'){
   title=courts[index].name
  }else if(kind==='yard'){
   points=[...exhibits,getaway,pickup];limit=yardLimit
   this.parked=this.parked.filter(a=>dist2(a,getaway)>7**2)
   this.warp(getaway)
   this.leaveCar()
   this.warp(entry,'foot')
   this.emit({line:[2,'母带被混进西港的货柜了。跟着箭头，先去 A 区找那张提货单。']})
  }else if(kind==='cab'){
   const f=fares[index],q=cabPosition(f.pick)
   title=f.title;points=[f.pick,f.finish]
   this.p.model=5;this.p.color=10;this.p.power=this.p.finish=0
   this.parked=this.parked.filter(v=>![q,f.pick,f.extra,f.finish].some(s=>dist2(v,s)<14**2))
   this.warp(q)
  }else if(kind==='taxi'){
   const start=targets[0]
   const end=this.rng.pick(targets.filter(a=>dist(a,start)>500&&dist(a,start)<1620))
   points=[start,end||targets.at(-1)!]
   this.p.model=5;this.p.color=10;this.p.power=this.profile.tune[5];this.p.finish=0
  }else if(kind==='courier'){
   points=[targets[1],targets[4]];limit=135
  }else if(kind==='drift'){limit=90;this.drift=0;this.chain=1}
  const rivals=kind==='race'&&!group&&!opponent?[true,false].map(inside=>new Opponent(this.w,this.courses[index],inside)):[]
  this.job={kind,title,elapsed:kind==='race'||kind==='sea'?-3:0,index:0,points,score:0,streak:0,count:0,limit,held:0,wear:this.p.durability,track:index,ghost:[],rivals}
  if(kind==='race'){
   const {model,color,power,finish}=this.p
   this.job.lap={model,color,power,finish,hour:this.hour,wet:this.wet,splits:[],target:opponent}
   this.ghostModel=opponent?.model??this.bestLap(index)?.model??model
  }
  if(kind==='sea')this.job.sea=new Regatta()
  if(kind==='bike'){
   const b=this.job.bike=new StuntRun(this.w)
   this.job.elapsed=-3;this.job.points=b.gates
  }
  if(kind==='flight'){this.job.flight=new Wings(glideRoutes[index]);this.job.elapsed=-3}
  if(kind==='bus')this.job.bus=new BusShift(this.fleet)
  if(kind==='tide'){
   this.job.tide=new TideRaid(this.prefs.assist)
   this.deckPin=this.sleeve=-1
  }
  if(kind==='fire'){
   const a=this.job.dispatch=new FireShift(index,this.profile.dispatch.paint)
   const c=a.call
   this.serviceCard=undefined;this.dispatchId=index
   this.job.title=title='火线来电 · '+c.title
   this.hour=a.storm?mod(c.time[0]+10.827,24):c.time[0]
   this.wet=a.storm?.985:c.time[1];this.rain=a.storm?.823:c.time[2]
   this.boost=this.flash=this.damage=this.braking=0
   this.traffic.cordon(c.truck)
   this.storedCars=this.parked
   this.parked=this.parked.filter(q=>dist2(q,c.truck)>21.76**2&&dist2(q,swift)>14.9**2)
   this.fleet.clear(c.truck)
   this.warp(swift);a.run(this.p)
  }
  if(kind==='picture'){
   const id=index%3,source=index>=3?this.east.reels[id]:undefined
   const f=this.job.matinee=new Matinee(id,this.prefs.assist,index<3?'live':index<6?'trail':'film',source)
   this.job.title=title='丽华戏院 · '+f.film.name
   this.hour=f.film.hour;this.wet=f.film.wet;this.flash=this.rain=this.boost=this.damage=0
   this.braking=0
   if(id===1){this.p.model=bintangModel;this.p.color=this.p.power=this.p.finish=0}
   this.warp(f.pose(),id===2?'foot':id===1?'car':'boat')
   f.drive(this.p)
   this.sound('enter')
  }
  if(kind==='puppet'){
   const a=this.job.pearl=new PearlShow(index)
   this.job.title=title='珍珠戏台 · '+(a.free?'自由排练':a.act.name)
   this.hour=20.358;this.wet=.149;this.flash=this.rain=0
   this.warp(eastVisits[5],'foot')
   this.sound('enter')
  }
  if(kind==='splash'){
   const a=this.job.swimRace=new ShortCourse(index,this.rng.int(1e7)+80817)
   this.job.title=title='珊瑚泳会 · '+a.event.label
   this.hour=a.event.hour;this.wet=.073;this.flash=this.rain=0
   this.warp({x:a.me.x,y:.951,z:a.me.z,yaw:0},'foot')
   this.sound('enter')
  }
  if(kind==='congkak'){
   const a=this.job.congkak=new ShellMatch(index,this.rng.int(1e7)+18)
   this.job.title=title=lodgeNames[a.venue]+' · 贝壳播棋'
   this.warp(shellDoors[a.venue],'foot')
   this.sound('enter')
  }
  if(kind==='shuttle'){
   const a=this.job.rally=new Rally(index,this.rng.int(1e7)+73923)
   this.job.title=title=a.skill.court+' · 邻里球局'
   this.hour=a.skill.hour;this.wet=.097;this.flash=this.rain=0
   const c=courtsEast[a.id]
   this.parked=this.parked.filter(v=>dist2(c,v)>18**2)
   this.warp({x:c.x+a.players[0].x,z:c.z+a.players[0].z,y:courtFloor,yaw:0},'foot')
   this.sound('enter')
  }
  if(kind==='cycle'){
   const a=this.job.cycle=new Peloton(index,this.profile.rides.kit)
   this.job.title=title=a.event.name
   this.job.elapsed=a.time;this.job.points=a.lines.map(s=>a.point(s));this.job.limit=144
   this.hour=a.event.hour;this.wet=a.event.wet;this.rain=this.flash=0
   this.albatross(a.self)
   this.sound('enter')
  }
  if(kind==='outing'){
   const a=this.job.trip=new Outing(index,this.w)
   this.job.title=title=a.card.name;this.job.points=a.route.stops
   this.hour=a.card.hour;this.wet=a.card.wet;this.rain=this.flash=0
   this.pandan(a.route.pose(this.w,0))
  }
  if(kind==='cab')this.job.cab=new CabTrip(index,this.w)
  if(kind==='relay')this.job.relay=new Relay()
  if(kind==='roofs')this.job.roofs=new Rooftops(index,this.profile.roofCards,max(0,stairsId),stairsId>=0)
  if(kind==='bay')this.job.bay=new BayShow()
  if(kind==='spiral'){
   const r=this.job.spiral=new DriveLab(index,this.profile.spiral,this.steeringHelp)
   this.job.elapsed=r.time;this.ghostModel=r.model
   if(!r.race){
    const id=r.lesson.car
    Object.assign(this.p,{model:id,color:cars[id].color,finish:0,power:0})
   }
   this.sound('enter')
  }
  if(kind==='home')this.job.home=new Flat(this)
  if(kind==='dragon')this.job.dragon=new Slide(this.profile.slide)
  if(kind==='chess'){
   const a=this.job.chess=new TableGame(index,this.profile.chess)
   this.warp(tableSites(this.w)[a.place].door,'foot')
  }
  if(kind==='wild')this.job.wild=new Fieldwork(index,this.profile.fieldbook)
  if(kind==='concert')this.job.concert=new Concert()
  if(kind==='spar'){
   this.job.spar=new Sparring()
   this.warp(stance(false),'foot')
   this.parked=this.parked.filter(q=>dist2(q,guild)>17**2)
  }
  if(kind==='rescue')this.job.rescue=new Airlift()
  if(kind==='yard')this.job.yard=new Infiltration(this.w)
  if(kind==='hoops'){
   const h=this.job.hoops=new CourtSession(index)
   this.warp(h.pose,'foot')
   this.parked=this.parked.filter(a=>courtNear(a)!==index)
  }
  if(chase){
   this.job.chase=chase;this.raiseHeat(chase.file.heat)
   if(index===2||index===3)this.patrol.tail(this.p,this.traffic.vehicles,this.parked,index===3?2:1)
  }
  if(kind!=='fire'&&kind!=='picture'&&kind!=='puppet'&&kind!=='splash'&&kind!=='congkak'&&kind!=='shuttle'&&kind!=='cycle'&&kind!=='spiral'&&kind!=='home'&&kind!=='dragon'&&kind!=='chess'&&kind!=='wild'&&kind!=='tide'&&kind!=='spar'&&kind!=='bay'&&kind!=='relay'&&kind!=='roofs')this.emit({banner:title,detail:kind==='outing'?'斑斓边车 · 领航开启 · 沿途停靠四站':opponent?'追光战书 · '+opponent.name+'  '+fmtTime(limit):kind==='race'?this.courses[index].title:kind==='flight'?glideRoutes[index].title:activities.find(a=>a.id===kind)?.title,sound:'enter'})
  this.navigate();this.save()
 }
 saveTable(){
  const a=this.chess,j=this.job
  if(!a||!j)return
  if(a.id!==j.track&&a.panel!=='tables'&&a.panel!=='puzzles'){
   j.track=a.id;j.title='楼下见 · '+boardName(a.id)
   const p=tableSites(this.w)[a.place].door
   if(dist2(this.p,p)>.05)this.warp(p,'foot')
  }
  if(a.changed){
   this.profile.money+=a.prize;a.prize=0;a.changed=false
   this.save()
  }
 }
 hireBintang(){
  if(this.inRun||this.online||!completeTrilogy(this.profile.marquee))return false
  this.profile.story=false;this.pausedFor=null;this.waypoint=null
  const q={x:1732.21,z:169.754,y:0,yaw:0}
  this.p.model=bintangModel;this.p.color=this.p.power=this.p.finish=0
  this.parked=this.parked.filter(p=>dist2(p,q)>7.4**2&&p.model!==bintangModel)
  this.warp(q);this.navigate();this.sound('enter');this.save()
  this.notice('星辰 68　·　丽华片场借车','整座城都能开　·　随时回戏院再借')
  return true
 }
 private leaveSet(id:number){
  this.applyCar()
  this.warp(screenings[id],'foot')
  this.hour=19.524;this.wet=.542;this.flash=this.rain=this.boost=this.damage=0
  this.braking=0
 }
 private albatross(q:Pose){
  this.p.model=cycleModel;this.p.color=this.profile.rides.kit
  this.p.power=this.p.finish=0
  this.parked=this.parked.filter(p=>dist2(p,q)>6.873**2&&p.model!==cycleModel)
  this.warp({x:q.x,z:q.z,y:q.y,yaw:q.yaw})
 }
 hireCycle(){
  if(this.inRun||this.online)return false
  this.profile.story=false;this.pausedFor=null;this.waypoint=null
  this.albatross(veloMark(bicycleCorner.x,1,-1.554))
  this.navigate();this.sound('bell');this.save()
  this.notice('Albatross 72　·　海风车社','按住前进骑行　·　Shift 冲刺　·　H 响铃')
  return true
 }
 private pandan(q:Pose){
  this.p.model=sidecarModel;this.p.color=this.profile.outing.paint
  this.p.power=this.p.finish=0
  this.parked=this.parked.filter(p=>dist2(p,q)>6.873**2&&p.model!==sidecarModel)
  this.warp(q)
 }
 hireSidecar(){
  if(this.inRun||this.online)return false
  this.profile.story=false;this.pausedFor=null;this.waypoint=null
  this.pandan({x:1731.72,z:315,y:0,yaw:0})
  this.navigate();this.sound('enter');this.save()
  this.notice('Pandan 300　·　自由骑行','V 切换四种视角　·　F 上下车')
  return true
 }
 printPhoto(){
  const a=this.trip
  if(!a)return
  const result=a.keep(this.p,this.profile.outing)
  if(!result)return
  this.emit({sound:'stamp',snap:true})
  if(result==='next'){
   this.job!.index=a.index;this.job!.score=a.score
   this.navigate();this.notice(a.next.name,a.auto?'前往下一站':'继续骑行 · E 开启领航');return
  }
  this.east.roll=result
  this.profile.money+=result.money;this.job=null
  this.clearHeat();this.waypoint=null;this.navigate();this.save()
  this.sound('win');this.east.show(this,'album',a.id)
 }
 stopJob(){
  if(this.pins){this.leavePins();return}
  if(this.mix){this.leaveBooth();return}
  if(this.cruise){this.disembark();return}
  if(this.trip)this.p.aimCamera=0
  if(this.wake){this.beachClub();return}
  if(this.soar){this.landWing();return}
  if(!this.job)return
  this.saveTable()
  this.releaseLoan()
  if(this.lab){this.applyCar();this.warp(carGate(this.lab.race?levelOf(this.p.y):2))}
  const descended=!!this.home
  if(descended)this.warp(fromLobby,'foot')
  if(this.dragon)this.warp(this.dragon.done?landingPad:tail,'foot')
  if(this.chess)this.warp(tableSites(this.w)[this.chess.place].door,'foot')
  if(this.tide)this.warp(landing,'foot')
  if(this.flight){this.warp(lifts[0].top,'foot');this.p.deck='roof'}
  if(this.job.kind==='taxi'||this.job.bus||this.job.bike||this.job.lap?.target||this.cab)this.applyCar()
  if(this.relay)this.warp(spawn(this.w))
  if(this.roofs)this.warp(this.roofs.free?stairs[this.roofs.entry]:gelamGate,'foot')
  if(this.matinee)this.leaveSet(this.matinee.id)
  if(this.pearl)this.warp(eastVisits[5],'foot')
  if(this.swimRace)this.warp(bathDoor,'foot')
  if(this.congkak)this.warp(shellDoors[this.congkak.venue],'foot')
  if(this.rally)this.warp(shuttleDoors[this.rally.id],'foot')
  if(this.duel)this.warp({...guild,y:.14,yaw:0},'foot')
  this.job=null;this.ghost=null;this.clearHeat();this.waypoint=null;this.navigate();this.notice(descended?'大巴窑 · 105 座':'已结束挑战')
 }
 private finishJob(ok:boolean,detail=''){
  const j=this.job
  if(!j)return
  const a=this.profile
  let pay=0,copy=detail
  let receipt:Receipt|undefined
  let take:Take|undefined
  if(j.spiral){
   const r=j.spiral
   pay=ok?r.pay:0
   copy=ok?r.stamp:detail||'试试提早一点松开油门。'
   this.applyCar()
   if(!ok||!r.race)this.warp(carGate(r.race?(r.up?0:3):2))
   else this.warp(carGate(r.up?3:0))
  }else if(j.tide&&ok){
   const k=j.tide.slot
   take=j.tide.receipt(!a.tideBest[k]);pay=take.pay
   a.tideBest[k]=max(a.tideBest[k],take.value)
   copy=raidSummary(take)
   this.warp(landing,'foot')
  }else if(j.cab){
   if(ok){
    receipt=j.cab.receipt(a.cabs)
    const k=2*j.track+receipt.path
    a.cabs[k]=max(receipt.rating,a.cabs[k]);a.taxi++
    pay=receipt.base+receipt.tip+(receipt.first?280:0)
    copy=j.cab.fare.endings[receipt.path]
   }
   this.applyCar()
  }else if(j.roofs){
   const r=j.roofs
   if(ok){
    const key=j.track-1,t=j.elapsed,previous=a.roofBest[key]
    const medal=roofPar(j.track,t),best=!previous||t<previous
    if(best)a.roofBest[key]=t
    pay=r.path.pay+(medal==='金'?600:medal==='银'?300:0)+(r.falls?0:180)
    copy=medal+'牌　'+fmtTime(t)+(best?' · 新纪录':'')+'　起跳 '+r.jumped+' 次，滑铲 '+r.rolled+' 次，复位 '+r.falls+' 次。'
   }
   this.warp(gelamGate,'foot')
  }else if(j.relay){
   const r=j.relay,best=r.total>a.relayBest
   if(ok){
    a.relayBest=max(r.total,a.relayBest);a.relayRuns++;if(r.perfect)a.relayClean++
    pay=r.payout
    copy=r.brief+(best?' · 个人最佳':'')+'　你来接管直升机。空格上升，X 下降。'
    this.warp(r.chopper,'heli');this.p.vx=this.p.speed=22
    this.p.lastRoad=this.p.safe=spawn(this.w)
   }else this.warp(spawn(this.w))
  }else if(j.bike){
   const b=j.bike,unlocked=!a.unlocked.includes(bikeModel)&&ok
   if(ok){
    a.bikeBest=max(a.bikeBest,b.score);a.airTricks=max(a.airTricks,b.stunts)
    if(unlocked){a.unlocked.push(bikeModel);a.model=bikeModel}
    pay=b.cash
   }
   copy=(detail?detail+' · ':'')+b.result+(unlocked?'　·　纸鸢 900R 已入库':'')
   this.applyCar()
   if(!this.p.air)this.p.move(this.p.pose())
  }else if(j.spar){
   const s=j.spar,pb=ok&&s.score>a.sparBest
   if(ok){a.sparWins++;a.sparBest=max(a.sparBest,s.score);a.parries=max(a.parries,s.parries)}
   pay=s.reward
   copy=s.summary+(pb?' · 个人最佳':'')+(ok?'':'　看准金色提示按空格，可以打断对手。')
   this.warp({...guild,y:.14,yaw:0},'foot')
  }else if(j.flight){
   const f=j.flight,pb=ok&&f.score>a.glides[j.track]
   if(pb)a.glides[j.track]=f.score
   pay=f.payout
   copy=f.message+' · 穿环 '+f.hits+'/7 · 靶心 '+f.bulls+' · 落点偏差 '+f.distance.toFixed(1)+' m'+(ok?' · '+f.score+' 分'+(pb?' · 个人最佳':''):'')
   if(ok)this.warp(endGlide,'foot')
   else{this.warp(lifts[0].top,'foot');this.p.deck='roof'}
  }else if(j.bus){
   const b=j.bus
   pay=ok?b.payout:0
   copy=(detail?detail+' · ':'')+b.boarded+' 人上车 · 精准停靠 '+b.perfect+' 次 · 评分 '+b.rating.toFixed(1)+' / 5'
   if(ok){
    a.busBest=max(a.busBest,round(b.rating*10))
    a.riders+=b.boarded
   }
   this.applyCar()
  }else if(j.concert){
   const c=j.concert,best=c.score>a.concertBest
   const debut=ok&&!a.encores
   if(best)a.concertBest=c.score
   if(ok)a.encores++
   pay=round(c.score*.089)+(ok?720:0)+(debut?860:0)
   copy=c.grade+' · 得分率 '+(c.score/100).toFixed(2)+'% · 精准 '+c.perfect+' · 连击 '+c.best+(best?' · 个人最佳':'')+(debut?' · 首演加奖 S$ 860':'')
  }else if(j.sea&&!detail){
   const pb=!a.seaBest||j.elapsed<a.seaBest
   if(pb)a.seaBest=j.elapsed
   const rank=this.position
   if(ok&&rank===1)a.seaWins++
   pay=(ok?1450+(rank===1?500:rank===2?200:0):240)+j.sea.perfect*46
   copy='第 '+rank+' 名 · '+fmtTime(j.elapsed)+' · 正中 '+j.sea.perfect+' 门 · 最长连中 '+j.sea.best+(pb?' · 个人最佳':'')
  }else if(j.rescue&&ok){
   const r=j.rescue,pb=!a.rescueBest||j.elapsed<a.rescueBest
   if(pb)a.rescueBest=j.elapsed
   a.rescues+=r.saved
   pay=2300+round((j.limit-j.elapsed)*4)+r.precise*350
   copy='两人平安到达 · '+fmtTime(j.elapsed)+' · 精准悬停 '+r.precise+' 次'+(pb?' · 最快出勤':'')
  }else if(j.kind==='race'){
   const c=this.courses[j.track],best=a.records[j.track]
   if(!detail){
    const pb=!best||j.elapsed<best
    const lap=j.lap
    if(lap&&j.ghost.length>1&&j.ghost.length<6500){
     const tail=copyFrame(this.p)
     if(j.elapsed*10-j.ghost.length+1>.52)j.ghost.push(tail)
     else j.ghost[j.ghost.length-1]=tail
     this.lastRun=readLap(writeLap({...j,...lap},a.callsign),this.courses)
    }
    if(pb){a.ghosts[j.track]=j.ghost.slice(0,6500);a.records[j.track]=j.elapsed;a.reels[j.track]=this.lastRun?.code||''}
    const rank=j.rivals.length?this.position:0
    copy=(rank?'第 '+rank+' 名  ·  ':'')+fmtTime(j.elapsed)+'  ·  目标 '+fmtTime(j.limit)+(pb?'  ·  个人最佳':'')
    pay=ok?c.reward+(rank===1?350:rank===2?150:0):250
    if(lap?.target){
     copy=fmtTime(j.elapsed)+' · 对 '+lap.target.name+'  '+signedTime(j.elapsed-lap.target.seconds)+(pb?' · 个人最佳':'')
     pay=j.elapsed<=c.par?c.reward+(ok?350:0):ok?450:250
    }
   }
   if(j.lap?.target)this.applyCar()
  }else if(j.kind==='taxi'){
   if(ok){
    a.taxi++
    const tip=round(max(0,350-j.elapsed*1.6-(j.wear-this.p.durability)*4))
    pay=round(225+dist(j.points[0],j.points[1])*.4)+tip
    copy='乘客已送达 · 小费 '+money(tip)
   }
   this.applyCar()
  }else if(j.kind==='courier'&&ok){
   a.orders++;pay=round(690+max(0,j.limit-j.elapsed)*6);copy='两单已送达 · 用时 '+fmtTime(j.elapsed)
  }else if(j.hoops){
   const h=j.hoops,record=a.baskets[j.track]
   a.baskets[j.track]=max(record,h.score)
   pay=h.score*39+h.clean*21+(ok?h.court.reward:0)
   copy=h.score+' / '+h.court.goal+' 分 · 命中 '+h.made+' 球 · 空心 '+h.clean+' 球 · 最长连中 '+h.best+(h.score>record?' · 个人最佳':'')
   if(ok&&record<h.court.goal&&courts.every((c,i)=>a.baskets[i]>=c.goal)){
    pay+=1500;copy+=' · 三场全胜 +S$ 1,500'
   }
  }else if(j.yard&&ok){
   a.vaults++
   if(j.yard.silent)a.quiet++
   const best=!a.yardBest||j.elapsed<a.yardBest
   if(best)a.yardBest=j.elapsed
   pay=2200+(j.yard.silent?1200:0)+round(max(0,j.limit-j.elapsed)*3)
   copy='母带已交接 · '+fmtTime(j.elapsed)+(best?' · 最快纪录':'')+(j.yard.silent?' · 零警报 +S$ 1,200':' · 警报 '+j.yard.alarms+' 次')
  }else if(j.chase&&ok){
   const r=j.chase.receipt(j.elapsed,a.chaseBest,this.heat)
   pay=r.pay;copy=r.copy
  }else if(j.kind==='drift'){
   pay=round(min(2400,j.score*.32));copy='漂移 '+round(j.score)+' 分　·　目标 1,500'
   a.drift=max(a.drift,round(j.score))
  }
  a.money+=pay;this.releaseLoan()
  this.result={name:j.title,copy:copy||'时间到了，试试更快的路线。',pay,win:ok,job:j.kind,track:j.track,receipt,take}
  this.job=null;this.ghost=null;this.save();this.clearHeat();this.navigate()
  this.checkAwards()
  this.sound(ok?'win':'fail');this.open('result')
 }
 private activity(dt:number,k:Input){
  const j=this.job,p=this.p
  if(!j)return
  if(j.spiral){
   const r=j.spiral,ev=r.tick(p,dt)
   j.elapsed=r.time;j.index=r.passed;this.ghost=r.ghost
   if(ev==='finish')this.finishJob(true)
   else if(ev==='off'||ev==='timeout')this.finishJob(false,ev==='off'?'驶出了练习区。按重试回到起点。':'超出时限，按重试再来。')
   else if(ev==='ready'||ev==='gate')this.sound('gate')
   else if(ev==='tick'||ev==='probe')this.sound('click')
   return
  }
  if(j.home){j.home.tick(k,dt);j.elapsed=j.home.elapsed;return}
  if(j.dragon){
   const q=j.dragon
   if(q.tick(p,dt)){
    this.profile.money+=q.award
    this.save()
    this.sound(q.perfect?'win':'land')
   }
   j.elapsed=Math.max(0,q.t)
   j.score=q.score
   return
  }
  if(j.chess){
   const q=j.chess
   q.tick(dt)
   j.elapsed=q.elapsed
   const effect=q.nextSound
   if(effect){this.sound(effect==='move'?'stone':effect==='take'?'captureStone':effect==='check'?'checkStone':effect==='win'?'win':effect==='loss'?'fail':effect==='hint'?'grab':'click');q.nextSound=undefined}
   this.saveTable()
   return
  }
  if(j.wild){
   j.wild.update(dt,k.steer||0,k.gas||0,k.strafe||0,!!k.boost)
   j.elapsed=j.wild.elapsed
   return
  }
  if(j.tide){
   const r=j.tide,last=p.odometer
   r.update(this.w,p,k,dt,this.t)
   this.profile.distance+=p.odometer-last
   j.elapsed=r.time;this.dance=r.step
   for(const raid of r.sounds)this.emit({raid})
   r.sounds.length=0
   if(r.snapped){this.emit({snap:true});r.snapped=false}
   if(r.gameOver)this.finishJob(true)
   return
  }
  if(j.dispatch){
   const a=j.dispatch
   a.update(p,k,dt);j.elapsed=a.elapsed;j.score=a.steps;j.index=a.saved
   for(const dispatch of a.radio)this.emit({dispatch})
   a.radio.length=0
   if(a.ready){
    const report=a.result(this.profile.dispatch)
    if(!report)return
    this.serviceCard=report;this.profile.money+=report.money
    this.releaseLoan();this.job=null;this.clearHeat();this.waypoint=null
    this.navigate();this.save()
    this.sound('win');this.booth(a.track,true)
   }
   return
  }
  if(j.matinee){
   const f=j.matinee
   f.tick(k,dt);f.drive(p)
   j.elapsed=f.elapsed;j.score=f.earned;j.index=f.cursor
   this.braking=f.id===1?f.press:0
   for(const foley of f.signals)this.emit({foley})
   f.signals.length=0
   if(f.end){
    const r=f.develop(this.profile.marquee)
    if(r){
     this.east.reels[f.id]=r;this.profile.money+=r.award
     this.sound(r.stars?'win':'stamp')
    }
    this.leaveSet(f.id)
    this.job=null;this.clearHeat();this.waypoint=null;this.navigate();this.save()
    this.east.show(this,'premiere',f.id)
   }
   return
  }
  if(j.pearl){
   const a=j.pearl
   a.tick(dt,k.steer||0,k.gas||0)
   j.elapsed=max(0,a.clock);j.score=a.points
   for(const drum of a.signal)this.emit({drum})
   a.signal.length=0
   if(a.mode==='done'){
    const r=a.review(this.profile.bill)
    if(!r)return
    this.east.review=r;this.profile.money+=r.reward
    this.job=null;this.clearHeat();this.waypoint=null
    this.warp(eastVisits[5],'foot');this.navigate();this.save()
    this.sound(r.stars?'win':'stamp');this.east.show(this,'curtain',a.track)
   }
   return
  }
  if(j.swimRace){
   const a=j.swimRace
   a.advance(dt)
   const m=a.me
   j.elapsed=max(0,a.time);j.score=a.perfect
   p.x=m.x;p.z=m.z;p.yaw=m.yaw;p.y=m.ready?m.y:.954;p.speed=0
   for(const splash of a.cues)this.emit({splash})
   a.cues.length=0
   if(a.mode==='over'){
    const r=a.result(this.profile.aquatic)
    if(!r)return
    this.east.poolCard=r;this.profile.money+=r.prize
    this.job=null;this.clearHeat();this.waypoint=null
    this.warp(bathDoor,'foot');this.navigate();this.save()
    this.sound(r.rank<4?'win':'stamp');this.east.show(this,'medal',r.event)
   }
   return
  }
  if(j.congkak){
   const a=j.congkak
   a.tick(dt);j.elapsed=a.elapsed;j.score=a.table[7]
   for(const seed of a.sounds)this.emit({seed})
   a.sounds.length=0
   if(a.finished){
    const r=a.finish(this.profile.cowries)
    if(r){
     this.profile.money+=r.reward
     this.save();this.sound(r.winner===0||a.together?'win':'stamp')
    }
   }
   return
  }
  if(j.rally){
   const a=j.rally
   a.setAxes(0,k.steer,k.gas)
   if(a.pair)a.setAxes(1,k.strafe,k.lift)
   a.advance(dt)
   const c=courtsEast[a.id],u=a.players[0]
   p.x=c.x+u.x;p.z=c.z+u.z;p.speed=0;p.step=u.step
   j.score=a.score[0];j.elapsed=a.elapsed
   for(const volley of a.sounds)this.emit({volley})
   a.sounds.length=0
   if(a.phase==='done'){
    const r=a.result(this.profile.swings)
    if(!r)return
    this.east.match=r;this.profile.money+=r.reward
    this.job=null;this.clearHeat();this.waypoint=null
    this.warp(shuttleDoors[r.id],'foot')
    this.navigate();this.save()
    this.sound(r.pair||r.winner===0?'win':'stamp');this.east.show(this,'award',r.id)
   }
   return
  }
  if(j.cycle){
   const a=j.cycle,last=p.odometer,ev=a.tick(p,k,dt)
   this.profile.distance+=p.odometer-last
   j.elapsed=a.time;j.index=a.index;j.score=a.self.points
   if(ev==='score'){this.sound('bell');this.navigate()}
   if(ev==='tick')this.sound('click')
   if(ev==='go')this.sound('gate')
   if(ev==='end'||ev==='timeout'){
    const r=a.result(this.profile.rides)
    if(r){
     this.east.lastRace=r
     this.profile.money+=r.reward;this.job=null
     this.clearHeat();this.waypoint=null
     const pose=p.pose()
     p.move(pose)
     this.navigate();this.save()
     this.sound(r.won?'win':r.time?'stamp':'fail');this.east.show(this,'podium',a.id)
    }
   }
   return
  }
  if(j.trip){
   const a=j.trip
   if(!a.aim)j.elapsed+=dt
   if(a.tick(p,k,dt)){this.navigate();this.sound('bell')}
   return
  }
  if(j.cab){
   const a=j.cab,event=a.update(p,dt)
   j.elapsed=a.seconds;j.index=a.index
   if(event==='finish'){this.finishJob(true);return}
   if(event){this.sound(event);this.navigate();if(event==='stamp')this.emit({snap:true})}
   return
  }
  if(j.roofs){
   const r=j.roofs,event=r.update(p,k,dt,this.prefs.assist)
   j.elapsed=r.elapsed;j.index=r.gate
   if(event==='end'||event==='time'){this.finishJob(event==='end');return}
   if(event==='street'){this.stopJob();return}
   if(event==='tape'){
    const all=this.profile.roofCards.length===roofCards.length
    this.collect(all?1750:250,'屋脊录音 · '+roofCards[r.card].title)
    this.emit({sample:r.card})
    this.checkAwards()
   }else if(event){
    this.sound(({zip:'grab',drop:'land',goal:'gate',lift:'bell',land:'land',jump:'jump',kick:'boost',slide:'pass',save:'snap',fall:'alert',bump:'bump',climb:'grab'} as const)[event])
    if(event==='save')this.emit({snap:true})
   }
   return
  }
  if(j.relay){
   const r=j.relay,event=r.update(p,k,dt)
   j.elapsed=r.t;j.index=r.index;j.score=r.total
   if(event==='finish'){this.finishJob(true);return}
   if(event)this.sound(({grab:'grab',leap:'boost',touchdown:'land',rope:'pass',bump:'bump',avoid:'gate',jump:'jump',slide:'pass',back:'snap',warning:'railApproach'} as const)[event])
   return
  }
  if(j.bay){j.bay.update(dt);j.elapsed=j.bay.t;return}
  const prev=j.elapsed;j.elapsed+=dt
  if(j.bus){
   if(j.elapsed>j.limit){this.finishJob(false,'超过班次时间');return}
   const b=j.bus,status=b.update(p,k,this.t,dt)
   j.index=b.index
   if(b.hint)this.notice(b.hint,'乘客评分 '+b.rating.toFixed(1))
   if(status==='complete'){this.finishJob(true);return}
   if(status==='interrupted'){this.notice('车辆移动，请重新停好');return}
   if(status){
    this.notice(status==='perfect'?'精准停靠 · +S$ 70':'车门关闭','下一站 · '+b.target.name)
    this.sound('gate');this.navigate()
   }
   return
  }
  if(prev<0){
   if(j.lap&&j.elapsed>=0){
    j.lap.wet=this.wet;j.lap.hour=this.hour
    j.ghost.push(copyFrame(p))
   }
   if(Math.ceil(-j.elapsed)!==Math.ceil(-prev))this.sound(j.elapsed<0?'click':'gate')
   return
  }
  if(j.bike){
   const b=j.bike,action=b.update(p,j.elapsed,dt)
   j.index=b.index;j.score=b.score
   if(action==='end'){this.finishJob(b.win);return}
   if(action){this.sound(action==='miss'?'bump':action==='pass'?'gate':'pass');this.navigate()}
   return
  }
  if(j.flight){
   const f=j.flight,event=f.update(p,k,dt)
   j.index=f.index
   if(event==='out'||event==='landed'){this.finishJob(f.win);return}
   if(event==='ring'||event==='bull'||event==='miss'){
    this.sound(event==='miss'?'bump':event==='bull'?'pass':'gate')
    this.navigate()
   }else if(event==='canopy')this.sound('boost')
   else if(event==='flare')this.sound('land')
   return
  }
  if(j.sea){
   const action=j.sea.update(p,j.index,this.w,dt,j.elapsed)
   if(!action)return
   if(++j.index===j.points.length){this.finishJob(j.elapsed<=j.limit);return}
   if(action==='perfect'){
    this.sound('pass');this.notice('正中 ×'+j.sea.chain,'浮标奖励 +S$ 46')
   }else this.sound('gate')
   this.navigate();return
  }
  if(j.spar){
   const s=j.spar
   s.update(k,dt)
   p.x=s.me.x;p.y=s.me.y;p.z=s.me.z;p.yaw=s.me.yaw
   for(const cue of s.sounds)this.sound(cue)
   s.sounds.length=0
   if(s.done)this.finishJob(s.win)
   return
  }
  if(j.concert){
   j.concert.update(dt)
   if(j.concert.done)this.finishJob(j.concert.pass)
   return
  }
  if(j.rescue){
   const r=j.rescue
   if(j.elapsed>=j.limit){this.finishJob(false,'后援机组已接班。松开油门，在浮筏上方 9–38 米按 F 悬停。');return}
   const action=r.update(p,dt)
   if(action==='saved'){
    j.index=r.saved
    this.sound('grab');this.navigate()
    this.emit({line:[0,r.home?'人都在机舱里了。跟我去东海岸，医护队已经在等。':'第一人安全！沿着东侧海岸往南，去找另一艘筏。']})
   }else if(action==='delivered'){
    this.warp({...helipads[2],y:.46,yaw:p.yaw},'heli')
    this.finishJob(true)
   }else if(action==='abort')this.notice('悬停失败','请重新进近')
   else if(action)this.sound(action==='ready'?'stamp':action==='lift'?'gate':'click')
   return
  }
  if(j.hoops){
   const h=j.hoops,n=h.turns
   h.update(k,dt,s=>this.sound(s))
   if(h.done){this.finishJob(h.score>=h.court.goal);return}
   if(n!==h.turns){p.move(h.pose);this.emit({snap:true})}
   return
  }
  if(j.yard){
   const yard=j.yard
   if(j.elapsed>=j.limit){this.finishJob(false,'货船已离港，错过接头时间。');return}
   if(j.index===finalLeg){
    if(this.heat&&dist2(p,relays[yard.tuned])<23**2){
     yard.wave=at(p.x,p.z);yard.waveAge=0;yard.tuned++
     this.sound('pulse');this.patrol.standDown(4)
     if(yard.silent||yard.tuned>=2){
      this.clearHeat();this.profile.escapes++
      this.notice('信号已切断','交货位置已更新')
     }else{
      this.heat=max(1,this.heat-2);this.escapeTime=0;this.sight=1.7
      this.notice('第一道干扰门已启动','向东穿过第二道干扰门')
     }
     this.navigate()
    }
    yard.waveAge=min(1,yard.waveAge+dt*1.37)
    if(!this.heat&&p.mode==='car'&&dist2(p,pickup)<19**2)this.finishJob(true)
    return
   }
   const action=yard.update(dt,this.t,j.index,p)
   if(action==='alert'){
    this.sound('alert');this.notice('触发警报 · '+yard.alarms,'巡逻加快，撤离时会有更多追兵')
   }else if(action==='cancel')this.notice('离开了取证范围','回到标记旁按 E 重试')
   else if(action==='take'){
    const i=j.index++
    this.sound('grab');this.navigate()
    this.emit({line:[i===2?0:2,[
     '提货人签了个假名。去 B 区，冲印好的底片应该还在。',
     '看到了，照片上有编号。进 C 区，往吊车那边找发光的箱子。',
     '找到了。现在就差一辆快车了。'
    ][i]]})
   }
   return
  }
  if(j.chase){
   const c=j.chase
   if(j.limit&&j.elapsed>=j.limit){this.finishJob(false,'联络已中断。注意地图上的蓝色视野，残影能短暂引开搜索机。');return}
   const gate=c.cross(p)
   if(gate){
    j.index=c.pass
    if(gate==='clean'){
     this.sound('pulse');this.patrol.cooldown=0;p.boost=100
     this.heat=max(1,this.heat-1)
     this.notice('蓝区通过　× '+c.clean,'警戒 −1　·　氮气和残影已充满')
    }else{
     this.raiseHeat(min(5,this.heat+1))
     this.notice(gate==='slow'?'车速不足 85 km/h':'通过红区','追踪信号增强')
    }
    if(c.away)this.emit({line:[1,'西段已经关掉。一直开，甩掉跟着你的车！']})
    this.navigate()
   }
   if(c.distract(p,this.patrol.spotted,dt)){
    this.sound('grab');this.notice('伙伴已经过桥','残影已充满　·　设法脱身')
    this.patrol.cooldown=0
    this.emit({line:[3,'好，最后一辆车也过去了。剩下的路，你自己选吧。']})
   }
   return
  }
  if(j.kind==='drift'){
   if(j.elapsed>=j.limit)this.finishJob(j.score>=1500)
   return
  }
  if(j.kind==='race'){
   for(const r of j.rivals)r.update(this.wet,dt)
   const i=floor(j.elapsed*10+1e-7)
   if(j.ghost.length<=i&&i<6500)j.ghost.push(copyFrame(p))
   const frames=this.profile.ghosts[j.track],a=frames[i],b=frames[i+1]
   if(j.lap?.target){
    const lap=j.lap.target
    this.ghost=j.elapsed<=lap.seconds+.8?playback(lap,j.elapsed):null
   }else if(a&&b){
    const f=j.elapsed*10-i
    this.ghost={x:lerp(a[0],b[0],f)*.1,z:lerp(a[1],b[1],f)*.1,y:lerp(a[2],b[2],f)*.1,yaw:a[3]*.001+f*wrap(.001*(b[3]-a[3]))}
   }else this.ghost=null
  }
  if(j.kind==='courier'&&j.elapsed>j.limit){this.finishJob(false);return}
  const o=j.points[j.index],d=dist(o,p)
  if(j.kind==='taxi'){
   j.held=d<15&&p.kmh<10?j.held+dt:0
   if(j.held<.67)return
   j.held=0
   if(!j.index)this.notice('乘客已上车','平稳驾驶可以获得更高小费')
  }else if(d>(j.kind==='race'?23:18))return
  if(j.lap){
   j.lap.splits.push(j.elapsed)
   if(j.lap.target)j.lap.delta=j.elapsed-j.lap.target.splits[j.index]
  }
  j.index++
  if(j.index>=j.points.length){this.finishJob(!j.limit||j.elapsed<=j.limit);return}
  this.sound('gate');this.navigate()
 }
 private checkAwards(){
  const a=this.profile,earned=[a.distance>=1000,a.top>=200,a.jump>24,a.passes>=5,a.escapes>0,a.found.length===tapes.length,a.ending>=0,a.records.every((t,i)=>t>0&&t<=this.courses[i].par),a.taxi>=3,a.unlocked.length>=4,a.traps.every(n=>n>0),a.distance>=50000,a.quiet>0,courts.every((c,i)=>a.baskets[i]>=c.goal)]
  earned.push(a.seaWins>0,a.rescues>=2,a.concertBest>=9000,a.busBest>=45)
  earned.push(a.glides.some(n=>n>0),a.glides.every(n=>n>=7000),a.sparWins>0,a.parries>=5)
  earned.push(a.bikeBest>0,a.airTricks>=3,a.relayRuns>0,a.relayClean>0)
  earned.push(cabBook(a.cabs)===fares.length,a.cabs.every(Boolean))
  earned.forEach((v,i)=>{if(v&&!a.awards.includes(i)){a.awards.push(i);this.collect(200,'成就 · '+challenges[i][0])}})
 }
 private extras(dt:number){
  const a=this.profile,p=this.p
  const pad=p.mode==='car'&&!this.inRun&&!p.air&&p.y<.67&&p.kmh<6&&pitStop(p)
  if(pad&&(p.durability<100||p.boost<99||this.repair>0)){
   this.repair=min(1,this.repair+dt/1.5)
   if(this.repair>=1){
    this.repair=0;p.durability=p.boost=100;p.dents=factory()
    this.notice(pad.name+' · 检修完成','车损已修复，氮气已补足');this.sound('stamp')
   }
  }else this.repair=0
  if(p.mode==='car'){
   a.top=max(a.top,p.kmh)
   if(p.landed>6){
    a.jump=max(p.landed,a.jump);this.lastJump=p.landed
    this.collect(min(320,round(p.landed*3)),'飞跃 '+round(p.landed)+' m');this.sound('land')
   }
   if(p.skid>.32&&p.kmh>33&&!p.air&&abs(p.steering)>.21){
    const n=p.skid*p.kmh*.86*dt*this.chain
    this.drift+=n;this.driftTime=1.08;this.chain=min(3.5,this.chain+dt*.42)
    if(this.job?.kind==='drift')this.job.score+=n
   }else if(this.drift>0){
    this.driftTime-=dt
    if(this.driftTime<=0){
     if(this.drift>125)this.collect(min(285,round(this.drift*.14)),'漂移 '+round(this.drift)+' 分')
     this.chain=1;this.drift=0
    }
   }
   if(p.kmh>80){
    for(const v of this.traffic.vehicles){
     if(!v.visible)continue
     const d=dist2(v,p)
     if(d>540){this.passed.delete(v.id);continue}
     if(d<13.1&&d>5.5&&abs(v.y-p.y)<1.8&&!this.passed.has(v.id)&&p.invuln<=0){
      this.passed.add(v.id);p.boost=min(100,p.boost+13);a.passes++
      this.notice('擦肩而过','氮气 +13%');this.sound('pass')
     }
    }
   }
   if(this.lastTrap<=0)for(let i=0;i<trapSites.length;i++)if(dist2(p,trapSites[i])<125&&p.kmh>12){
    const v=p.kmh
    if(v>a.traps[i]){
     const first=a.traps[i]===0;a.traps[i]=v;this.collect(first?180:65,'测速纪录 · '+v+' km/h')
    }else this.notice('测速 '+v+' km/h','最佳 '+a.traps[i]+' km/h')
    this.lastTrap=3;this.flash=.29;this.sound('snap')
   }
  }
  this.lastTrap-=dt
  const tape=this.nearbyTape
  if(tape&&dist2(p,tape)<49&&p.y<12&&(tape.sea?p.mode==='boat':p.mode!=='boat')){
   a.found.push(tape.id);this.collect(250,'磁带 '+a.found.length+' / '+tapes.length+' · '+tape.name)
   this.emit({line:[2,tapeLines[tape.id]]})
  }
  this.checkAwards()
 }
 private climate(dt:number){
  if(this.dispatch){
   this.flash=decay(this.flash,0,8.879,dt);this.flashTime-=dt
   if(this.flashTime<=0&&this.dispatch.storm){this.flash=.58;this.flashTime=this.rng.range(21,50);this.sound('thunder')}
   this.hour=mod(this.hour+dt*.00179,24)
   return
  }
  if(this.matinee||this.pearl||this.swimRace||this.congkak||this.rally)return
  if(this.cycle){
   const a=this.cycle
   this.hour=a.event.hour+a.self.s*.000286;this.wet=a.event.wet
   this.rain=this.flash=0;return
  }
  if(this.trip){
   const a=this.trip
   this.hour=decay(this.hour,a.card.hour+.153*a.index,1.21,dt)
   this.wet=a.card.wet;this.rain=this.flash=0
   return
  }
  this.weatherHold-=dt
  if(this.weatherHold<=0){
   this.weatherTarget=this.rng.pick([0,0,.04,.42,.94]);this.weatherHold=this.rng.range(92,182)
  }
  const target=this.prefs.weather?[0,0,.43,1][this.prefs.weather]:this.job?.rescue?(this.job.rescue.home?.29:.83):this.weatherTarget
  this.rain=decay(this.rain,target,.26,dt)
  this.wet=decay(this.wet,clamp(this.rain*1.65+.085),this.rain>.15?.16:.004,dt)
  this.flash=decay(this.flash,0,7.4,dt);this.flashTime-=dt
  if(this.flashTime<=0&&this.rain>.72){this.flash=.81;this.flashTime=this.rng.range(8,21);this.sound('thunder')}
  if(this.prefs.autoTime)this.hour=mod(this.hour+dt*(this.hour>18.2&&this.hour<19.3?.0055:.012),24)
 }
 update(k:Input,dt:number){
  if(this.pausedFor)return
  if(this.pins){this.pinRound(dt);return}
  const p=this.p
  if(this.guide?.active){
   if(!this.touring)this.guide.cancel()
   else{
    const steer=this.guide.input(p,k,dt)
    if(steer==='lost')this.notice('领航已暂停','走出窄处，按 U 重新领航')
    else if(steer==='arrived'){
     const slot=this.guide.slot,song=sleeves[slot]
     this.guide.cancel()
     if(song){
      p.yaw=song.p.yaw;this.emit({sound:'bell',snap:true})
     }else if(slot===6&&this.guestId>=0){
      p.yaw=heading(p,destinations[slot].p);this.emit({snap:true})
     }
    }else k=steer
   }
  }
  if(this.clubIntro>0)this.clubIntro=k.gas||k.steer||k.brake||k.boost?0:max(0,this.clubIntro-dt)
  this.t+=dt;this.profile.time+=dt;this.cooldown-=dt;this.impactCd-=dt
  this.damage=decay(this.damage,0,3.2,dt);this.climate(dt)
  if(this.cruise){
   const a=this.cruise
   a.advance(dt,this.t)
   this.hour=a.hour
   Object.assign(p,a.passenger)
   if(a.over)this.disembark(true)
   return
  }
  if(this.mix){
   this.mix.advance(dt)
   if(this.mix.finished)this.cutBooth(this.mix)
   return
  }
  if(this.matinee){
   // A closed picture set owns motion, its clock and the vehicles in shot.
   this.activity(dt,k)
   return
  }
  if(!this.online)this.fleet.update(dt,this.t,p,this.ride?.bus||null,this.traffic)
  if(this.wake){
   this.skiTick(k,dt)
  }else if(this.soar){
   this.wingTick(k,dt)
  }else if(this.cable){
   this.cableTick(k,dt)
  }else if(this.rail){
   this.railUpdate()
   if(!this.rail?.aboard)p.update(this.w,k,this.wet,dt)
  }else if(this.ride){
   const event=this.ride.update(p)
   if(event==='exit'){this.alight();return}
   if(event==='arrived'){this.sound('busNext');this.notice(this.ride.label,'按 E 下车')}
  }else if(this.dispatch&&!this.dispatch.driving){
   // The parking alignment and outriggers own the chassis until it folds.
   p.impact=0
  }else if(!this.jobWaiting&&!this.basketball&&!this.concert&&!this.flight&&!this.duel&&!this.bay&&!this.relay&&!this.roofs&&!this.dragon&&!this.chess&&!this.home&&!this.wild&&!this.tide&&!this.cab?.locked&&!this.pearl&&!this.swimRace&&!this.congkak&&!this.rally&&!this.cycle&&!this.trip?.aim){
   const last=p.odometer,boost=p.boosting
   if(this.dispatch)k=this.dispatch.steer(p,k,dt)
   else if(this.trip)k=this.trip.controls(p,k,this.traffic,this.t,dt)
   else if(this.lab)k=this.lab.controls(p,k)
   else if(p.mode==='car')k=bend(p,k,this.prefs.assist)
   p.update(this.w,this.job?.bus?.open?{...neutral(),brake:true}:this.job?.rescue?.control(p,k)??k,this.wet,dt,this.job?.bike?.launchPads)
   this.nourished=max(0,this.nourished-dt)
   if(this.nourished>0&&!this.job&&p.mode==='car'&&!k.boost)p.boost=min(100,p.boost+5.6*dt)
   if((p.mode==='car'||p.mode==='foot')&&!p.air&&!this.job?.bike){
    for(const a of this.parked)if(dist2(p,a)<(p.large?91:25)&&abs(a.y-p.y)<1.85)resolveVehicle(p,a,0)
    if(!this.online&&p.y<4.12&&p.mode==='car')for(const a of this.fleet.buses){
     if(dist2(a,p)<(p.large?165:83))resolveVehicle(p,a,a.speed)
    }
   }
   this.profile.distance+=p.odometer-last
   if(p.drowned){this.recover('落水救援');return}
   if(!boost&&p.boosting&&!p.bicycle)this.sound('boost')
  }
  if(this.dance&&(!this.canDance||k.gas||k.steer||k.jump||p.crouch))this.dance=0
  if(!this.touring){if(!this.home)this.sleeve=-1;this.deckPin=-1}
  else if(!this.guide?.active&&this.deckPin>=sleeves.length){
   const q=destinations[this.deckPin].p
   if(dist2(p,q)<2.313**2&&abs(p.y-q.y)<1.19){
    this.notice('已抵达 · '+destinations[this.deckPin].name);this.deckPin=-1;this.sound('gate')
   }
  }
  this.boost=decay(this.boost,p.boosting?1:0,6,dt);this.braking=k.brake||p.speed*k.gas<0?1:0
  this.trafficClock=this.online||this.job?.bike?0:this.trafficClock+dt
  if(this.trafficClock>=1/35){
   this.traffic.update(this.trafficClock,this.t,p,this.heat,v=>{
    if(!this.trip&&!this.dispatch&&v>11&&this.impactCd<=0){this.raiseHeat(min(5,this.heat+1));this.impactCd=3}
   },this.parked,!!this.dispatch&&!this.dispatch.driving||!!this.pearl||!!this.swimRace||!!this.congkak||!!this.rally||!!this.cycle||!!this.trip?.aim||!!this.cab?.locked||!!this.wake||!!this.soar||!!this.wild||!!this.dragon||!!this.chess||!!this.home,this.fleet,this.rain,this.hour<6.65||this.hour>19.28)
   this.trafficClock=0
  }
  if(p.impact>3){
   this.damage=clamp(p.impact/32);this.sound('bump');this.drift=0;this.chain=1
  }
  if(!p.durability&&this.lab){this.finishJob(false,'车身受损，回到起点重试。');return}
  if(!p.durability&&!this.tide){this.recover('车辆受损');return}
  this.updateHeat(dt)
  if(this.pausedFor)return
  if(this.waypoint&&dist2(p,this.waypoint)<(this.current?.radius??14)**2&&((this.current?.radius??14)>3.2||!!this.box||!!this.easternDoor&&!!counterAt(this.waypoint,.065))){this.waypoint=null;this.sound('gate');this.notice('到达标记点');this.navigate()}
  if(this.job)this.activity(dt,k);else this.story(dt)
  if(this.pausedFor)return
  if(!this.pearl&&!this.swimRace&&!this.congkak&&!this.rally&&!this.cycle&&!this.trip&&!this.wake&&!this.soar&&!this.cable&&!this.lab&&!this.ride&&!this.rail&&!p.large&&!p.deck&&!this.flight&&!this.duel&&!this.job?.bike&&!this.bay&&!this.relay&&!this.roofs&&!this.dragon&&!this.chess&&!this.home&&!this.wild&&!this.tide&&!this.cab?.locked)this.extras(dt)
  this.routeTime-=dt
  if(this.routeTime<=0){this.navigate();this.routeTime=.165}
  this.saveIn-=dt
  if(this.saveIn<=0){this.save();this.saveIn=12}
 }
}
export const upgrade=(level:number)=>[650,1200,2100][level]||0
