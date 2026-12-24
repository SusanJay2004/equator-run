import {PearlTheatre} from '../../pearlView'
import {PearlHUD,pearlKey} from '../../pearlHUD'
import {stageEast} from '../../townPlan'
import {acts,PearlShow} from '../../pearlShow'
import {Stage} from './stage'
import {Programme} from './program'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
import {site} from './angsana'

export class TheatreVisit extends Programme{
 private view!:PearlTheatre
 private stage!:Stage
 private ui=new PearlHUD()
 play!:PearlShow
 constructor(a:Session,id='pearl'){
  super(a,id)
  this.setup([false,true].flatMap(duet=>acts.map((act,j)=>({
   name:act.name+(duet?' · 双人':''),detail:act.tip,sign:'star',tag:a.db.bill.best[j]?a.db.bill.best[j]+' %':act.part
  }))).concat([{name:'自由排练',detail:'用 Q 切换自动巡演，按 V 从侧面看演出。',sign:'camera',tag:'自由'}]))
 }
 protected begin(i:number){
  this.play=new PearlShow(i)
  this.stage=new Stage(this.a,site.x,site.y,site.z,{...stageEast,y:0})
  this.view=new PearlTheatre(this.stage)
 }
 protected action(){}
 protected press(k:string){
  if(!this.shortcuts(k))pearlKey(this.play,k)
 }
 protected advance(k:Input,dt:number){
  const q=this.play
  q.tick(dt,k.steer,k.gas)
  q.signal.length=0
  if(q.mode!=='done')return
  const r=q.review(this.a.db.bill)
  if(!r)return
  this.a.db.money+=r.reward
  this.ui.active(false)
  this.finish({title:q.act.name+' · 谢幕',score:r.points+' / '+r.max,reward:r.reward,
   detail:'正中 '+r.perfect+' 颗  ·  连击 '+r.chain+' 次\n最佳 '+r.best+' %  ·  '+r.stars+' 星'})
 }
 protected paint(dt:number){
  const {a,stage:s}=this
  s.reflow()
  this.view.show(dt,a.i.clock,a.i.sky.hour,this.play)
  s.draw(dt)
  if(this.lobby==='play')this.ui.show(this.play,a.touch,s.camera)
 }
 protected teardown(){
  this.ui.active(false)
  this.stage.dispose()
 }
}
