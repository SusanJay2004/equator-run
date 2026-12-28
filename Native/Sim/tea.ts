import {join} from 'node:path'
import {Worker} from 'node:worker_threads'
import * as T from 'three'
import {Match} from './match'
import {Motion} from './actor'
import {prop3} from './windRig'
import {TableGame,regulars,puzzleBase,boardName} from '../../src/teaHouse'
import {row,file,fromSquare,toSquare,notation,General} from '../../src/xiangqi'
import {analyse,type Request} from '../../src/xiangqiSearch'
import {studies} from '../../src/studies'
import {teaCentre,playLot} from '../../src/sg/venues/neighbours'
import {pavilions} from '../../src/sg/venues/kampong'
import {ShellMatch,challengers} from '../../src/shellMatch'
import {shellCenters,ShellTable} from '../../src/shellTable'
import {castStyles} from '../../src/sg/costume'
import {columnOf,market} from '../../src/congkak'
import {Slide,hoops,tail,landAt,finishAt} from '../../src/playground'
import {dragon} from '../../src/residents'
import {Playground} from '../../src/playgroundView'
import {Motor,type Input} from '../../src/motion'
import {clamp,smooth,lerp,type P} from '../../src/math'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import type {Ticket} from './excursion'
import type {Moment} from '../../src/sg/moment'
import type {Waypoint} from '../../src/sg/places'

const accept=(k:string)=>k==='E'||k==='Enter'||k==='Space'
const arrow=(k:string)=>k==='Left'||k==='A'?-1:k==='Right'||k==='D'?1:0
const sq=(n:number)=>({x:(file(n)-4)*.095,z:(row(n)-4.5)*.095})
export function teaTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const p=g.save.profile,{id}=d
 if(id==='chess'){
  const rows:Ticket['rows']=regulars.map(({name,grade,title},i)=>({head:name+'   ·   '+title,tag:grade+'   '+p.chess.wins[i]+' 胜',
   note:p.chess.rounds[i].length?'续下第 '+(p.chess.rounds[i].length+1)+' 手。':'执红先行。按 J 要提示，X 悔棋。',go:()=>new Tea(g,d,i+1)}))
  rows.push({head:'同桌双人',tag:'面对面',go:()=>new Tea(g,d,4)})
  for(const [i,s] of studies.entries())rows.push({head:'连将  ·  '+s.name,tag:(p.chess.studies[i]?'已解':'限 '+s.limit+' 手'),note:'红棋先行。每一步都要将军，最终将死黑将。',go:()=>new Tea(g,d,puzzleBase+i)})
  return {title:d.title,latin:'XIANGQI   /   TOA PAYOH',detail:'鼠标或方向键选棋子，E 或左键落子。J 提示，R 重摆，L 复盘，V 看对手。未下完的棋可以接着下。',rows}
 }
 if(id==='jade'||id==='tides'){
  const db=p.cowries
  return {title:d.title,latin:'CONGKAK   /   '+(id==='jade'?'JOO CHIAT':'GEYLANG SERAI'),detail:'选下排一穴，沿顺时针逐穴分发。最后一颗落在己方库里可再走。L 规则，V 加速，数字 1 到 7 选穴。',
    rows:challengers.map(({name,tip},i)=>({head:name,tag:i===4?db.friends+' 局':i===3?db.solved+' 局':db.won[i]+' 胜',note:tip,go:()=>new Cowries(g,d,i)}))}
 }
 if(id==='dragon')return {title:d.title,latin:'DRAGON PLAYGROUND   /   LORONG 6',detail:'跟着角色穿过螺旋铁架。到达发亮的门框时按空格，一共五次，满分 1500。',rows:[
  {head:'从龙尾出发',tag:p.slide.best+' 分',note:'最佳时机是角色穿过光环的瞬间。',go:()=>new DragonRun(g,d)}]}
}
abstract class Board extends Match{
 readonly retry=true
 get quietRadar(){return true}
 get shelter(){return true}
 protected light(s:SceneProps){
  s.lamp(36900,this.point({x:-1.217,y:0,z:.883}),this.focus.position.y+2.697,0xffe4c6,141,4.11,.173)
  s.lamp(36901,this.point({x:1.239,y:0,z:-.871}),this.focus.position.y+1.753,0xc0edff,46,2.691,.294)
 }
 protected seated(guest:Motion,z:number,clock:number,y:number,kin:number,player=false){
  const p=this.frame(guest,kin)
  p.group.position.set(0,y-.347*p.scale,z)
  p.group.rotation.set(0,player?0:Math.PI,0,'YXZ')
  p.pose({clock,phase:0,speed:0,seated:1,rest:1,pitch:-.437,look:.267*Math.sin(clock*.887)+.112*Math.sin(clock*1.328)})
 }
}
export class Tea extends Board{
 readonly q:TableGame
 private opponent:Motion
 private peer?:Worker
 private current?:{id:number;request:Request}
 private dx=0
 private dy=0
 private shown=false
 constructor(g:Driver,d:Waypoint,id:number){
  super(g,d,teaCentre)
  this.q=new TableGame(id,g.save.profile.chess)
  this.opponent=new Motion(this.q.place+1)
  this.q.showCursor=true
 }
 private commit(){
  const {q,g}=this
  if(q.changed){g.save.profile.money+=q.prize;q.prize=0;q.changed=false;g.changes++}
 }
 private think(){
  const {q}=this
  if(!q.request)return
  const item=this.current={id:q.revision,request:q.request}
  q.request=undefined
  const fail=()=>{
   this.peer=undefined
   const pending=this.current
   if(!pending||!q.thinking||pending.id!==q.revision)return
   this.current=undefined
   q.reply(analyse({...pending.request,maxNodes:3800}).move,pending.id)
  }
  try{
   if(!this.peer){
    const w=this.peer=new Worker(join(__dirname,'tea-worker.cjs'))
    w.on('message',({id,move})=>{if(this.current?.id===id){this.current=undefined;q.reply(move,id)}})
    w.once('error',fail)
   }
   this.peer.postMessage(item)
  }catch{fail()}
 }
 leave(){
  this.current=undefined;this.peer?.terminate();this.peer=undefined
  this.commit();super.leave()
 }
 private pointer(x:number,y:number){
  const q=this.q
  if(!q.open)return
  q.showCursor=true
  q.cursor=clamp(file(q.cursor)+x,0,8)+9*clamp(row(q.cursor)+y,0,9)
 }
 look(f:ControlFrame){
  const q=this.q
  if(!q.open||q.view===2)return
  this.dx+=f.dx*7.6;this.dy-=f.dy*7.6
  const x=Math.trunc(this.dx),y=Math.trunc(this.dy)
  if(x||y){this.dx-=x;this.dy-=y;this.pointer(x,y)}
 }
 protected press(k:string){
  const q=this.q,on=accept(k)||k==='U',delta=arrow(k)
  if(q.confirm){
   if(on){q.start(q.id);q.showCursor=true}
   else q.confirm=false
   return
  }
  if(q.panel==='replay'){
   if(k==='Space')q.auto()
   else if(delta)q.viewLog(delta)
   else if(k==='F')q.branch()
   else if(k==='L'||on){q.panel='play';q.replay=undefined;q.autoplay=false}
   return
  }
  if(k==='V'){q.view=(q.view+1)%3;this.g.warp++;return}
  if(k==='X'){q.back();return}
  if(k==='J'){q.suggest();this.think();return}
  if(k==='L'&&q.match.history.length&&!q.motion){q.replayIndex=q.match.history.length;q.viewLog(0);return}
  if(k==='R'||on&&q.over&&!q.motion){
   if(q.match.history.length&&!q.over)q.confirm=true
   else {q.start(q.id);q.showCursor=true}
   return
  }
  if(on){
   if(q.view===2){q.view=0;this.g.warp++;return}
   q.select(q.cursor);this.commit()
  }
  const dy=k==='W'||k==='Up'?-1:k==='S'||k==='Down'?1:0
  if(delta||dy)this.pointer(delta,dy)
 }
 protected play(k:Input,dt:number){
  const {q}=this
  q.tick(dt);this.think()
  if(k.attack&&!this.shown)this.press('E')
  this.shown=!!k.attack
  if(q.nextSound){
   const effect=q.nextSound
   this.sound(effect==='win'?'unlock':effect==='take'?'latch2':effect==='hint'?'swish':'latch0',.231,effect==='check'?.774:1.158)
   q.nextSound=undefined
  }
  this.commit()
 }
 protected pose(a:Frame){
  const {q,cam:c}=this,t=this.g.i.clock
  this.seated(this.opponent,-1.013,t,.677,[2,1,5][q.place])
  this.seated(this.hero,1.014,t+.538,.677,0,true)
  if(q.view===2){
   c.position.set(.248,1.317,.413);c.lookAt(0,1.268,-1.004);c.fov=52
   a.hide=true
  }else{
   const pitch=q.view?.48:.105,dist=1.807
   c.position.set(0,1.047+dist*Math.cos(pitch),.049+dist*Math.sin(pitch))
   c.lookAt(0,1.047,.049)
   c.fov=Math.atan(Math.max(.694,.618/c.aspect)/dist)*360/Math.PI
   a.hide=q.view===1
  }
 }
 props(s:SceneProps){
  const q=this.q,b=q.shown,last=b.last,move=q.motion>0&&b===q.match&&!!last
  const a=last?fromSquare(last.id):-1,d=last?toSquare(last.id):-1
  const t=this.g.i.clock,f=move?1-q.motion/q.length:1
  const selected=q.panel==='play'&&!q.over?q.selected:-1
  const piece=(slot:number,id:number,x:number,z:number,h:number,scale=1)=>{
   if(!id||scale<.01)return
   const at={x:x+teaCentre.x,z:z+teaCentre.z}
   s.put(37100+slot,id>0?354+id:361-id,at,teaCentre.y+1.0417+h,0,0,0,scale,scale,scale)
   s.put(37300+slot,404,at,teaCentre.y+1.0414,0,0,0,.126*scale,1,.128*scale,2)
  }
  const mark=(at:number,key:number,scale=1)=>{
   if(at<0)return
   const p=sq(at)
   s.put(37600+key*100+at,369+key,{x:teaCentre.x+p.x,z:teaCentre.z+p.z},teaCentre.y+1.045+.00048*key,0,0,0,scale,1,scale,2)
  }
  s.put(37000,354,teaCentre,teaCentre.y)
  this.light(s)
  for(let j=0;j<90;j++){
   if(move&&j===d)continue
   const p=sq(j)
   piece(j,b.b[j],p.x,p.z,j===selected?.03+.005*Math.sin(t*4.166):0)
  }
  if(move){
   const x=sq(a),y=sq(d),k=smooth(.015,.911,f)
   piece(d,b.b[d],lerp(x.x,y.x,k),lerp(x.z,y.z,k),.079*Math.sin(f*Math.PI))
   if(last.take){const m=smooth(.473,.831,f);piece(91,last.take,y.x+m*.067,y.z,.053*m,1-m)}
  }else{
   mark(a,4,.439);mark(d,4,.906)
  }
  if(selected>=0){
   mark(selected,1)
   for(const v of q.choice){
    const n=toSquare(v)
    if(n===toSquare(q.hint))continue
    mark(n,b.b[n]?2:1,b.b[n]?1:.461)
   }
  }
  if(q.hint>=0)mark(toSquare(q.hint),3,1.065)
  if(q.open)mark(q.cursor,0,1.134)
  if(b.check&&!move)mark(b.b.indexOf(b.side*General),2,1.079+.047*Math.sin(7*t))
 }
 protected info():Moment{
  const {q}=this,m=q.shown,n=m.history.length
  const header='楼下见   /   '+boardName(q.id)
  if(q.confirm)return {header,label:'重新摆棋',detail:'当前棋局会结束',body:'按其他键继续这盘',prompt:'E  重新开始'}
  if(q.panel==='replay')return {header,label:'复盘  '+q.replayIndex+' / '+q.match.history.length,detail:m.last?.word||'开局',body:'← → 逐手   ·   F 推演   ·   L 返回',prompt:'Space  '+(q.autoplay?'暂停':'连播')}
  const action=q.hint>=0?'提示  ·  '+notation(m.b,q.hint):q.selected<0?'方向键选子   ·   J 提示   ·   V 视角':'E 落子    ·    X 悔棋    ·    L 复盘'
  return {header,label:q.label,detail:n+' 手   '+(m.last?.word||'红方先行'),body:q.infoTime>0||q.over||q.problem||q.selected>=0?q.speaker:action,
    prompt:q.view===2?'E  看棋':q.over?'E  再来':q.open?q.selected<0?'E  选子':'E  落子':undefined,award:q.reward?'+S$ '+q.reward:''}
 }
}


const pose=new T.Object3D()
export class Cowries extends Board{
 q:ShellMatch
 readonly display:ShellTable
 readonly bot:Motion
 private shells!:T.InstancedMesh
 constructor(g:Driver,d:Waypoint,private game:number){
  const n=d.id==='tides'?1:0
  super(g,d,pavilions[n])
  this.bot=new Motion([2,1,0,3,1][game])
  this.q=this.fresh()
  const mat=new T.MeshBasicMaterial()
  this.display=new ShellTable({camera:this.cam,scene:new T.Group(),mat,
   copies:(shape,count)=>this.shells=new T.InstancedMesh(shape,mat,count)})
 }
 private fresh(){
  const q=new ShellMatch(this.game+(this.door.id==='tides'?5:0),Math.floor(1e7*Math.random())+15)
  q.player=castStyles[this.g.i.active].name
  return q
 }
 protected press(k:string){
  const q=this.q,delta=arrow(k)
  if(q.guide){if(k==='L'||accept(k))q.help();return}
  if(k==='R'||q.score&&accept(k)){this.q=this.fresh();return}
  if(q.score)return
  if(k==='J')q.suggest()
  if(k==='X')q.undo()
  if(k==='V')q.pace()
  if(k==='L')q.help()
  if(delta)q.scroll(delta)
  if(accept(k))q.choose(q.cursor)
  if(/^[1-7]$/.test(k))q.column(Number(k)-1)
 }
 protected play(_i:Input,dt:number){
  const {g,q}=this
  q.tick(dt)
  for(const c of q.sounds){
   const pitch=q.pos===-1?1:1.03+columnOf(q.pos)*.052
   this.sound(c==='catch'||c==='extra'||c==='close'?'unlock':c==='palm'?'swish':'latch1',.17,pitch)
  }
  q.sounds.length=0
  if(q.finished){
   const result=q.finish(g.save.profile.cowries)
   if(result){g.save.profile.money+=result.reward;g.changes++}
  }
 }
 protected pose(a:Frame){
  const c=this.cam,t=this.g.i.clock
  this.seated(this.bot,-.957,t+.38,.679,[3,2,6,1,3][this.game])
  this.seated(this.hero,.969,t,.679,0,true)
  const dist=2.423,tilt=.128
  c.position.set(0,1.108+dist*Math.cos(tilt),dist*Math.sin(tilt))
  c.lookAt(0,1.108,0)
  c.fov=Math.atan(Math.max(.918,1.421/c.aspect)/dist)*360/Math.PI
  a.hide=true
 }
 props(s:SceneProps){
  const {q}=this,p=pavilions[q.venue]
  s.put(38111,386,p,p.y)
  this.light(s)
  this.display.draw(q)
  for(let j=0;j<this.shells.count;j++){
   this.shells.getMatrixAt(j,pose.matrix)
   pose.matrix.decompose(pose.position,pose.quaternion,pose.scale)
   prop3(s,38200+j,387,this.point(pose.position),pose.quaternion,pose.scale.x)
  }
  q.table.forEach((n,j)=>{
   const v=shellCenters[j],is=market(j),side=j===7?-1:1
   const digits=String(n)
   const z=is?0:(v.z<0?-.411:.411)
   Array.from(digits).forEach((ch,k)=>{
    const x=(is?1.187*side:v.x)+(k-(digits.length-1)*.5)*.043
    s.put(38400+j*3+k,374+Number(ch),{x:p.x+x,z:p.z+z},p.y+(is?1.095:1.121))
   })
   if(j===q.cursor&&q.ready)s.put(38510,388+Number(q.hint===j),{x:p.x+v.x,z:p.z+v.z},p.y+1.119)
  })
 }
 protected info():Moment{
  const {q}=this
  const header=this.door.title+'   /   '+q.challenge.name
  if(q.score){
   const {winner,reward}=q.score
   return {header,label:winner===2?'和局':q.puzzle?winner?'再找一找':'解局成功':q.players[winner]+' 胜',
    detail:q.score.score.join('   ·   ')+'   /   '+q.turns+' 手',body:'Esc 离开',prompt:'E  再来',award:reward?'+S$ '+reward:''}
  }
  if(q.guide)return {header,label:'从自己的七穴选一穴',detail:'顺时针各放一枚，跳过对方库',body:'末枚入库可连走。落己方空穴，收对面一穴。',prompt:'E  返回'}
  const label=q.puzzle?'一手入库 '+q.target+' 颗':q.players[q.board.turn]+(q.moving?' 播棋':' 选穴')
  const detail=q.table[7]+'   /   '+q.table[15]+'       第 '+(q.turns+1)+' 手    ×'+q.speed
  return {header,label,detail,body:q.moving?'手中 '+q.hand+' 枚  ·  V 切换速度':q.hint>=0?'推荐 '+(columnOf(q.hint)+1)+' 号穴':q.last||'数字 1 – 7   ·   J 提示   ·   X 悔棋   ·   L 规则',prompt:q.ready?'E  播第 '+(columnOf(q.cursor)+1)+' 穴':'V  加速'}
 }
 leave(){this.display.frame.geometry.dispose();this.shells.geometry.dispose();super.leave()}
}
export class DragonRun extends Match{
 readonly retry=true
 q:Slide
 private p=new Motor(tail)
 private view=new Playground({scene:new T.Group(),camera:this.cam})
 get quietRadar(){return true}
 constructor(g:Driver,d:Waypoint){
  super(g,d,playLot,dragon)
  this.q=new Slide(g.save.profile.slide)
  this.q.place(this.p);this.p.mode='foot'
 }
 protected press(k:string){
  if(k==='R'||accept(k)&&this.q.done){
   this.q=new Slide(this.g.save.profile.slide);this.q.place(this.p);this.g.warp++
  }
  if(accept(k))this.q.hit()
 }
 protected play(_k:Input,dt:number){
  const {q,g}=this
  if(q.tick(this.p,dt)){
   g.save.profile.money+=q.award;g.changes++
   this.sound('unlock',.32,q.perfect?1.17:.86)
  }
  if(q.sound){this.sound(q.sound===1?'swish':'latch3',.264,1+q.sound*.087);q.sound=0}
 }
 protected pose(a:Frame){
  const {q}=this,p=q.pos
  this.view.render(q,this.g.i.clock)
  this.cam.fov+=3.2
  this.cam.updateProjectionMatrix()
  const player=this.frame(),body=player.group
  body.position.set(p.x,p.y-(.118+.043*smooth(landAt,landAt+.4,q.t))*p.fold,p.z)
  body.rotation.set(-p.incline*.82,-p.yaw,0,'YXZ')
  player.pose({clock:this.g.i.clock,speed:p.speed,phase:p.stride,seated:p.fold,slide:p.fold,pitch:.68*p.incline,
    left:p.stepHeight*Math.cos(p.stride),right:-p.stepHeight*Math.cos(p.stride)})
  a.hide=false
 }
 props(s:SceneProps){
  const {q}=this
  for(const h of hoops){
   const status=q.stamp[h.i]
   const beam=status>0?5:status<0?6:q.next===h.i&&q.near?7:h.i
   const p=this.point(h)
   s.put(38700+h.i,390+beam,p,p.y)
   if(beam===7||status>0)s.lamp(38710+h.i,p,p.y+1.529,beam===7?0xffec82:0x69ffc8,42,2.074,.352)
  }
  const {paper}=this.view
  for(let j=0;j<paper.count;j++){
   paper.getMatrixAt(j,pose.matrix)
   pose.matrix.decompose(pose.position,pose.quaternion,pose.scale)
   if(pose.scale.x<.02)continue
   prop3(s,38740+j,398+j%5,this.point(pose.position),pose.quaternion,pose.scale.x)
  }
 }
 protected info():Moment{
  const {q}=this,n=q.next
  const header='龙形滑梯   /   TOA PAYOH'
  if(q.done)return {header,label:q.perfect?'五环正中':q.score+' 分',detail:'本轮 '+q.score+'   ·   最佳 '+q.log.best,body:'Esc 回到公园',prompt:'E  再滑一次',award:q.award?'+S$ '+q.award:''}
  return {header,label:q.ready?'从龙尾出发':q.score+' 分   ·   '+q.hits+' / 5',detail:q.ready?'五道光环 · 满分 1500':n>=0?'下一环  '+(hoops[n].t-q.t).toFixed(2)+' s':'准备着地',
   body:q.flash>0?q.message:'穿过每道光环时按空格   ·   R 重来',prompt:q.ready?'Space  起步':q.near?'Space  现在':undefined,meter:clamp(q.t/finishAt)}
 }
}


export function teaReel(g:Driver,d:Waypoint,j:number){
 const {sky}=g.i
 sky.weather=j%4===2?'rain':'after'
 sky.setTime('hold',j%4===2?21.46:16.56);sky.step(g.i.p,0,Date.now(),true)
 if(j<8){
  const t=new Tea(g,d,j===3||j===4?puzzleBase+(j===3?6:0):j%3+1)
  g.board(t)
  const q=t.q
  q.intro=1
  if(j<3||j===6)q.select(58)
  if(j===1)q.view=1
  if(j===2||j>=6)q.view=2
  if(j===3||j===4)q.suggest()
  if(j===5){q.select(58);q.select(49)}
 }else if(j<14){
  const t=new Cowries(g,d,(j-8)%5)
  g.board(t)
  if(j===9||j===13)t.key('E')
  if(j===10)t.key('J')
 }else{
  const t=new DragonRun(g,d)
  g.board(t)
  const at=[-1,.66,1.89,3.58,5.8,8.59,10.216,11.539,13.389,15.421][j-14]
  if(at>=0){
   t.key('E')
   while(t.q.t<at&&!t.q.done){
    const v=t.q.next
    if(v>=0&&Math.abs(hoops[v].t-t.q.t)<.0165)t.key('Space')
    t.step({} as Input,1/60)
   }
  }
 }
}
