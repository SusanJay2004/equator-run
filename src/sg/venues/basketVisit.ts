import * as T from 'three'
import {clamp,offset,smooth} from '../../math'
import type {Input} from '../../motion'
import {CourtSession,courts,courtY,attempts} from '../../hoops'
import {makeBall} from '../../basketball'
import {el,fill,ink,visible} from '../client/dom'
import type {Session} from '../client/main'
import {L} from '../optics'
import {Performer} from '../performer'
import {basketGrounds} from './grounds'
import {Programme} from './program'
import {Stage} from './stage'
import {shotPose} from './shotPose'
const trim=[0xffb047,0xff61af,0x51fedf]
const shirt=[0x162f3e,0x342139,0x143050]
const aim='court-aim',power='court-power'
const key=(k:string,title:string,text:string)=>'<button data-hold="'+k+'"><kbd>'+title+'</kbd>'+text+'</button>'
function gauges(){
 const meter=(title:string,id:string)=>'<div class="court-meter"><b>'+title+'</b><div id="'+id+'"><i></i><em></em></div></div>'
 return '<div class="court-target">'+meter('方向',aim)+meter('力度',power)+'</div>'
}
function read(id:string,z:number,radius:number,value:number,ok:boolean){
 const rail=el(id),band=rail.children[0] as HTMLElement,needle=rail.children[1] as HTMLElement
 band.style.left=(z-radius)*100+'%'
 band.style.width=radius*200+'%'
 needle.style.left=value*100+'%'
 rail.classList.toggle('ok',ok)
}
export class BasketVisit extends Programme{
 game!:CourtSession
 private index:number
 private stage!:Stage
 private hero!:Performer
 private ball!:T.Mesh
 private shade!:T.Mesh<T.CircleGeometry,T.MeshBasicMaterial>
 private board!:T.CanvasTexture
 private last=''
 private jersey=''
 private star=new T.Vector3()
 constructor(a:Session,id:string){
  super(a,id)
  this.index=basketGrounds.findIndex(t=>t.id===id)
  const g=courts[this.index]
  this.setup([{name:g.label+'　/　十球挑战',tag:g.goal+' 分',detail:'A D 调整方向。按住空格蓄力，进入金区后松开，或按两次 E。十球拿到 '+g.goal+' 分过关。'+(g===courts[2]?'这里有侧风。':'')+'个人最佳 '+a.db.baskets[this.index]+' 分。'}])
 }
 protected begin(){
  const n=this.index,a=this.a,spot=basketGrounds[n],cast=a.r.v.cast
  const h=this.game=new CourtSession(n)
  const s=this.stage=new Stage(a,spot.x,spot.y,spot.z,{...courts[n],y:0},spot.yaw)
  this.hero=new Performer(a.i.active,cast.f,cast.words,cast.data,true,undefined,{kit:'court',stripe:trim[n],second:shirt[n]})
  this.ball=makeBall().mesh(s.mat)
  this.ball.layers.set(L.people)
  this.shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x061524,transparent:true,opacity:.43,depthWrite:false}))
  this.shade.rotation.x=-Math.PI/2
  this.shade.layers.set(L.glass)
  s.scene.add(this.ball,this.hero.group,this.shade)
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=256
  this.board=new T.CanvasTexture(canvas)
  this.board.anisotropy=4
  const board=new T.Mesh(new T.PlaneGeometry(5.601,1.383),new T.MeshBasicMaterial({map:this.board,side:T.FrontSide}))
  board.position.set(h.court.x+4.886,3.413,h.court.z-15.317)
  board.layers.set(L.glass)
  s.scene.add(board)
  a.r.v.landmarks.basket=h
  this.last=this.jersey=''
  fill('court-ui','<section><small>'+spot.en+'　/　'+h.court.label+'</small><strong id="court-score"></strong><span id="court-stats"></span></section>'+
   '<button class="court-pause" data-cmd="court-pause" aria-label="暂停">Ⅱ</button><div id="court-note"></div>'+
   '<footer><nav>'+key('KeyA','A','向左')+key('KeyD','D','向右')+'</nav>'+gauges()+
   '<nav>'+key('Space','空格','按住蓄力')+key('KeyE','E','点按')+'</nav></footer>')
 }
 private digital(h:CourtSession){
  const r=h.turns+Number(h.hit&&h.fly&&!h.done),next=[r,h.score,h.streak].join('.')
  if(this.jersey===next)return
  this.jersey=next
  const c=this.board.image.getContext('2d')!
  c.fillStyle='#101c23';c.fillRect(0,0,1024,256)
  c.textAlign='center'
  const cols=['SCORE','LEFT','STREAK'],numbers=[h.score,attempts-r,h.streak]
  for(let i=0;i<3;i++){
   const x=170+342*i
   c.fillStyle='#dce5ef';c.font='700 34px Arial'
   c.fillText(cols[i],x,58)
   c.fillStyle=['#ff965a','#ffefb4','#6fffde'][i];c.font='800 160px Consolas'
   c.fillText(String(numbers[i]).padStart(2,'0'),x,205)
  }
  this.board.needsUpdate=true
 }
 private info(h:CourtSession){
  const id=[h.score,h.turns,h.streak,h.fly,h.hint,h.charge].join(':')
  if(id!==this.last){
   this.last=id
   const w=h.wind?('　·　侧风 '+(h.wind<0?'← ':'→ ')+Math.abs(h.wind).toFixed(2)):''
   ink('court-score',h.score+' / '+h.court.goal+' 分')
   ink('court-stats','第 '+(h.turns+1)+' / 10 球　·　'+h.spot.points+' 分球'+w)
   ink('court-note',h.hint||(h.fly?'':h.charge?'看准力度松手':'方向对准绿区'))
   el('court-note').classList.toggle('bucket',h.hit)
   el('court-ui').classList.toggle('fly',h.fly)
  }
  read(aim,.5,.5*h.aimBand,(1+h.aim)*.5,Math.abs(h.aim)<=h.aimBand)
  read(power,h.sweet,h.tolerance,h.power,Math.abs(h.power-h.sweet)<=h.tolerance)
 }
 protected action(id:string){if(id==='court-pause')this.pause()}
 protected press(k:string){
  if(k==='KeyE')this.game.toggle()
  else this.shortcuts(k)
 }
 protected advance(k:Input,dt:number){
  const h=this.game,last=h.turns,a=this.a
  h.update(k,dt,()=>{})
  if(last!==h.turns)a.r.d.invalidate()
  if(!h.done)return
  const score=h.score,record=a.db.baskets[this.index],ok=score>=h.court.goal
  a.db.baskets[this.index]=Math.max(record,score)
  const cup=record<h.court.goal&&ok&&courts.every((v,i)=>a.db.baskets[i]>=v.goal)
  const reward=score*39+h.clean*21+(ok?h.court.reward:0)+(cup?1500:0)
  a.db.money+=reward
  this.finish({title:cup?'三场全胜':ok?'挑战成功':'十投结束',score:score+' / '+h.court.goal+' 分'+(score>record?'　新纪录':''),
   detail:'命中 '+h.made+' 球　·　空心 '+h.clean+' 球　·　最多连中 '+h.best+' 球'+(cup?'　·　三场全胜 +S$ 1,500':''),reward})
 }
 private view(){
  const h=this.game,p=h.pose,cam=this.stage.camera,aspect=cam.aspect
  const wide=clamp((aspect-.51)/1.03)
  // Corner threes are right against the sideline. A landscape lens can
  // orbit inwards. A narrow phone needs an over-the-bench shoulder shot.
  const near=Math.abs(h.spot.x)>5
  const arc=smooth(.514,1.534,aspect)
  const q=offset(p,p.yaw,near?-3.736+1.947*arc:-4.271,(h.spot.x>0?-1:1)*(near?.761+1.796*arc:.639))
  const v=offset(p,p.yaw,3.271,.133*arc)
  const rise=h.fly?clamp((h.ball.y-2.73)*.353):0
  const follow=h.fly?smooth(.109,.827,h.age)*(1-smooth(1.864,2.466,h.age)):0
  cam.position.set(q.x,2.037+rise*.246+follow*.452,q.z)
  cam.lookAt(v.x+(h.board.x-v.x)*follow*.622,2.183+rise*1.468+follow*.781,v.z+(h.board.z-v.z)*follow*.622)
  cam.fov=77-wide*21.5+(near?8:0)-follow*8
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 protected paint(dt:number){
  const h=this.game,p=this.hero,a=this.a,b=h.ball,s=this.stage
  s.reflow()
  shotPose(p,h,a.i.clock)
  this.ball.position.set(b.x,b.y,b.z)
  this.ball.rotation.set(h.fly?-h.age*9.4:h.dribble*2,-h.pose.yaw,.183,'YXZ')
  this.shade.position.set(b.x,courtY+.049,b.z)
  this.shade.scale.setScalar(.144+Math.min(3,b.y)*.023)
  this.shade.material.opacity=.616-.088*Math.min(6,b.y)
  this.digital(h)
  this.view()
  s.draw(dt,()=>{
   const q=this.star.copy(p.group.position).applyQuaternion(s.scene.quaternion).add(s.offset)
   a.r.v.spots.put(q.x,s.focus.y+.224,q.z,basketGrounds[h.index].yaw,.601,.756,.717)
  })
  visible('court-ui',this.lobby==='play')
  if(this.lobby==='play')this.info(h)
 }
 protected teardown(){
  this.a.r.v.landmarks.basket=undefined
  this.hero.dispose()
  this.board.dispose()
  this.stage.dispose()
  visible('court-ui',false)
  fill('court-ui','')
 }
}
