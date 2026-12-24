import {ShellMatch,challengers} from '../../shellMatch'
import {ShellTable} from '../../shellTable'
import {ShellHUD,shellKey} from '../../shellHUD'
import {lodges} from '../../townPlan'
import {castStyles} from '../costume'
import {Programme} from './program'
import {Stage} from './stage'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
import {pavilions} from './kampong'
export class ShellVisit extends Programme{
 private table!:ShellTable
 private stage!:Stage
 readonly hud=new ShellHUD()
 match!:ShellMatch
 private venue:number
 constructor(a:Session,id:string){
  super(a,id)
  this.venue=id==='tides'?1:0
  const rec=a.db.cowries
  this.setup(challengers.map(({name,tip},j)=>({name,detail:tip,tag:j===3?rec.solved+' 局':j===4?rec.friends+' 局':(rec.won[j]||0)+' 胜'})))
 }
 protected begin(i:number){
  const v=this.venue,t=pavilions[v]
  this.stage=new Stage(this.a,t.x,t.y,t.z,{x:lodges[v].x,y:0,z:lodges[v].z})
  this.table=new ShellTable(this.stage)
  this.match=new ShellMatch(i+v*5,Math.floor(Math.random()*1e7)+15)
  this.match.player=castStyles[this.a.i.active].name
 }
 protected advance(k:Input,dt:number){
  const q=this.match
  q.tick(dt)
  q.sounds.length=0
  if(q.finished){
   const result=q.finish(this.a.db.cowries)
   if(result){this.a.db.money+=result.reward;this.a.save()}
  }
 }
 protected paint(dt:number){
  const s=this.stage,q=this.match
  s.reflow()
  this.table.lens(q)
  this.table.draw(q)
  s.draw(dt)
  this.hud.show(q,this.table)
 }
 private use(id:string){
  if(id==='leave')this.a.rooms.exit()
  else if(id==='club')this.list()
  else if(id==='pause')this.pause()
  else if(id==='again'){
   this.teardown()
   this.begin(this.selection)
  }else this.hud.act(this.match,id)
 }
 protected action(op:string){if(op.startsWith('ck-'))this.use(op.slice(3))}
 protected press(k:string){
  const id=shellKey(this.match,k)
  if(id)this.use(id)
 }
 protected teardown(){
  this.hud.hide()
  this.stage.dispose()
 }
}
