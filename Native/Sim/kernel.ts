import {join,resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {canInspect,screenTour} from './inspection'
import {createInterface} from 'node:readline'
import {Driver} from './driver'
import {eyeMounted} from './framing'
import {seaSurface} from '../../src/sg/coastline'
import {FleetFrame,cabinProbe,bodyProbe} from './convoy'
import {Residents} from './residents'
import {animalFrame,faunaStride} from './wildlife'
import {SceneProps} from './sceneProps'
import {Drainage} from './drainage'
import {SkinClimate} from './weathering'
import {Lineup} from './lineup'
import {traces} from './traces'
import {extras,RemoteFrame} from './companions'
import {SkySheet,observe,referenceNight} from './zenith'
const sheet=new SkySheet()
const team=new RemoteFrame()
const convoy=new FleetFrame()
const drainage=new Drainage()
const climate=new SkinClimate()
const scenic=new SceneProps()
import {StorageSlot} from './saveSlot'
import {cityMap} from './world'
import {request,wire,type Command} from './wire'
import {goldenShoe} from '../../src/sg/island'
import {Desk} from './desk'
import {Dials} from './dials'
const dials=new Dials()

// Weather follows Display.json. LAN opens only from the crew panel. The core
// runs for exactly the lifetime of its native parent, over inherited pipes.
const argv=process.argv.slice(2)
const demo=argv.includes('--studio')
const dir=join(__dirname,'..','IsleData')
const residents=new Residents(dir)
import {districtCue,districtFrame} from './fieldTest'
import {frameCall,stageCall} from './screentest'
import {approach,establish} from './establish'
const fitting=demo?new Lineup():null
const slot=new StorageSlot(resolve(argv[0]||'.'),demo)
const inspection=canInspect(slot.dir,process.env.EQUATOR_RENDER_CHECK,existsSync(slot.file),demo)
let game:Driver|undefined
let desk:Desk
let saved=0
let last=0
let closed=false
let ready=false
function report(s:string){process.stderr.write(s+'\n')}
function persist(force=false){
 if(!game||!ready||demo||slot.blocked)return
 if(!force&&saved===game.changes&&game.i.clock-last<25)return
 if(slot.write(game.snapshot())){
  saved=game.changes
  last=game.i.clock
 }else{
  slot.blocked=true
  game.notify('存档失败，请检查游戏目录的写入权限',8)
  report(slot.error)
 }
}
function end(){
 if(closed)return
 closed=true
 persist(true)
 desk?.crew.link.dispose()
 game?.dispose()
}
function start(){
 const t=performance.now()
 const run=slot.read()
 game=new Driver(cityMap(join(dir,'Survey')),dir,run)
 const {i}=game
 if(demo){
  const sky=process.env.EQUATOR_SCENE
  const hour=Number(process.env.EQUATOR_LIGHT),cast=Number(process.env.EQUATOR_CAST)
  i.sky.weather=sky==='rain'||sky==='storm'||sky==='cloud'||sky==='mist'||sky==='clear'?sky:'after'
  i.sky.setTime('hold',hour>=0&&hour<24?hour:16.75)
  if(Number.isInteger(cast)&&cast>=0&&cast<4)i.active=cast
 }
 // Loading a street syncs the atmosphere immediately. Apply the saved
 // weather before entering, so a fixed preset never starts live requests.
 desk=new Desk(game,demo,slot.dir)
 const p=run.last
 let ok=false
 if(p&&game.enter({point:p,mode:p.mode,y:p.y,yaw:p.yaw,model:p.model})){
  i.p.durability=p.hp;i.p.boost=p.boost
  ok=true
 }
 if(!ok){
  if(!game.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}))throw Error('No boarding point at Robinson Road')
  const stood=i.toggle()
  if(stood.effect){i.p.yaw=goldenShoe.yaw;i.follow.set(goldenShoe.yaw)}
 }
 if(run.profile.detained)game.career.detain(1,run.profile.detained)
 if(slot.blocked)game.notify('存档未能读取，已关停自动存档',9)
 ready=true
 report('World ready in '+Math.round(performance.now()-t)+' ms, '+game.index.live.size+' solid regions')
 return game
}
function frame(g:Driver,c:Command){
 const begin=performance.now()
 const {i}=g
 i.quality=c.quality
 const inspect=inspection?screenTour(c):undefined
 const plate=demo?referenceNight(c.argument):undefined
 if(demo&&c.id===1){
  approach(g,c.argument)
  if(plate){
   if(!g.enter({point:{x:269,z:-48},mode:'heli',y:169,yaw:1}))throw Error('Observatory')
   i.sky.setTime('hold',plate.hour)
   i.sky.weather=plate.cloud?'cloud':'clear'
   i.sky.step(i.p,0,Date.now(),true)
  }
 }
 if(demo){stageCall(c);districtCue(g,c)}
 fitting?.scene(g,c.argument)
 const a=g.step(desk.input(c))
 desk.style(a)
 if(inspect==='done')desk.exit=true
 else if(inspect)g.expose()
 if(demo){frameCall(g,a,c);districtFrame(g,a,c)}
 const extra=fitting?.arrange(g,c.argument)
 if(extra?.length||demo&&establish(a.lens,c.argument,c.id))a.hide=true
 const heavenly=sheet.frame(plate?.ms??i.sky.epoch,i.p)
 if(plate){a.hide=true;observe(a.lens,heavenly,c.argument)}
 const now=performance.now(),peers=demo?extras(g,c.argument):desk.crew.peers
 const linked=team.pack(g,a,desk.salon||g.room||desk.posing?[]:peers,demo?now:desk.crew.link.sampleTime,now,c.dt)
 const motors=convoy.pack(g,a,desk.salon,team.motors)
 if(demo&&c.argument>=770&&c.argument<786)cabinProbe(a,convoy,c.argument-770)
 if(demo&&c.argument>=800&&c.argument<814){
  if(c.id>=72&&c.id<=216&&(c.id-72)%48===0)g.warp++
  bodyProbe(a,convoy,c.id)
 }
 scenic.frame(g,!!desk.salon)
 const people=desk.salon?new Float32Array():residents.collect(g,extra?.length?[extra,scenic.occupants]:[scenic.occupants])
 const {sky,p,follow,street}=i
 const {hands}=street
 persist()
 const triple=sky.sun
 const space=desk.salon??g.room
 const room=space?.describe(),door=g.threshold()
 const wildlife=animalFrame(scenic.animals)
 const eyes=!!(!desk.posing&&!room&&!extra?.length&&a.foot&&a.hide&&(g.tour?g.tour.eyes:follow.inside&&eyeMounted(a.lens,g.camera.position)))
 const atSea=!room&&Math.abs(p.y-seaSurface)<.47
 const afloat=atSea&&p.mode==='boat'?2:atSea&&!a.hide&&!p.air&&p.mode==='foot'&&p.swim>.06?1:0
 const wake=afloat?[p.x,p.z,Math.sin(p.yaw),-Math.cos(p.yaw),afloat,
  afloat===2?Math.min(1,Math.abs(p.speed)/15):p.swim*(.131+.869*Math.min(1,Math.abs(p.speed)*.529))]:undefined
 const head={
  wake,contact:climate.sample(g,a,desk.actor,desk.kit,c.dt,desk.posing),
  lights:scenic.lights.points.length/6,paper:g.tour?.paper,card:g.tour?.showCard(),beasts:wildlife.length/faunaStride,...(desk.page==='photo'?desk.photoOptions():g.tour?.optics),
  room,shelter:g.tour?.shelter,venue:!!g.tour,split:g.tour?.split,swimmer:p.swim*(.25+.75*Math.min(1,p.speed*.544)),cable:g.tour?.cable,sets:scenic.pieces,fan:scenic.fan,lamps:scenic.lamps,wakes:scenic.wakes,door:door?.title,drain:drainage.sample(g,!!room||!!g.tour?.shelter,a.lens),
  id:c.id,warp:g.warp,elapsed:i.clock,lens:Array.from(a.lens),place:Array.from(a.place),
  people:desk.salon?0:residents.count,close:desk.salon?0:residents.nearCount,
  gearHeight:p.flying?p.radioHeight:0,
  trace:desk.settings.v.blood?traces(street.marks,a.place):[],planted:a.foot&&(!a.hide||eyes)&&!g.tour&&!p.air&&p.swim<.11,
  windows:convoy.windows.length?convoy.windows:undefined,
  party:team.members,cars:convoy.count,joints:convoy.joints,helmet:a.helmet,cockpit:a.cockpit,
  portrait:desk.posing&&a.foot,actor:desk.actor,kit:desk.kit,foot:a.foot,hidden:a.hide,mode:p.mode,model:p.model,
  eyes,heavenly,
  sky:[sky.hour,sky.wet,sky.rain,sky.cloud,sky.haze,triple.alt,triple.azimuth,sky.flash],
  rotary:hands.weapon==='rotary',barrel:hands.barrel,
  gun:desk.posing?[0,0,0,0,0,0]:[hands.draw,hands.focus,hands.recoil,hands.strike,hands.guard,hands.hit],
  reduced:desk.settings.v.reduced,flashes:hands.flashes.map(q=>[q.age,q.seed,+q.solid,+q.person,-q.start.z*100,q.start.x*100,q.start.y*100,-q.end.z*100,q.end.x*100,q.end.y*100]),
  transfer:desk.crew.transfer(),hud:dials.frame(g,undefined,peers,a.view),screen:desk.panel(),prefs:desk.prefs,mix:g.sound.frame(desk.page),
  metrics:[g.index.live.size,g.index.vegetation,g.index.errors,g.index.misses,performance.now()-begin]
 }
 return wire(head,[a.rig,motors,people,linked,wildlife,scenic.lights.points],space?.take())
}
function fail(err:unknown){
 const why=err instanceof Error?(err.stack||err.message):String(err)
 report('Simulation stopped: '+why.slice(0,1800))
 closed=true
 desk?.crew.link.dispose()
 game?.dispose()
 process.stdout.write(wire({error:why.slice(0,660)}),()=>process.exit(1))
}
process.stdout.on('error',()=>{end();process.exit(0)})
process.stdin.on('error',()=>{end();process.exit(0)})
process.on('uncaughtException',fail)
process.on('unhandledRejection',fail)
const input=createInterface({input:process.stdin,crlfDelay:Infinity,terminal:false})
input.on('close',end)
input.on('line',text=>{
 if(closed)return
 try{
  const c=request(text)
  if(c.operation==='stop'){end();input.close();process.exit(0)}
  process.stdout.write(frame(game||start(),c))
 }catch(e){fail(e)}
})
