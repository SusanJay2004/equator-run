import {World,spawn} from '../src/world'
import {courses,Race} from '../src/content'
import {dist} from '../src/math'
import {calls,ClientMessage,GroupRace,Member,packet,Snapshot,validState} from '../src/link'

export class Room{
 private people=new Map<number,Member>()
 race:GroupRace|null=null
 private courses:Race[]
 private deadline=0;private raceNumber=0
 constructor(public w=new World()){this.courses=courses(w)}
 get size(){return this.people.size}
 enter(){
  for(let i=0;i<calls.length;i++)if(!this.people.has(i)){
   this.people.set(i,{...spawn(this.w),id:i,emote:0,model:0,color:0,mode:'car',speed:0})
   return i
  }
  return -1
 }
 disconnect(id:number,now:number){
  this.message(id,{type:'leave'},now)
  this.people.delete(id)
  if(!this.people.size)this.race=null
 }
 message(id:number,body:ClientMessage,now:number){
  let m=this.people.get(id)
  if(!m||!body||typeof body!=='object')return
  if(body.type==='pose'){
   if(!validState(body.state))return
   m={id,emote:m.emote,...packet(body.state)}
   this.people.set(id,m)
  }
  if(body.type==='wave')m.emote=2.55
  if(body.type==='host'&&Number.isInteger(body.track)&&this.courses[body.track]&&(!this.race||this.race.phase==='ended')){
   this.race={id:++this.raceNumber,track:body.track,phase:'forming',owner:id,remaining:75,players:[{id,gate:0,time:0,out:false}]}
   this.deadline=now+75000
   return
  }
  const r=this.race
  if(!r)return
  const player=r.players.find(a=>a.id===id)
  if(body.type==='join'&&r.phase==='forming'&&!player)r.players.push({id,gate:0,time:0,out:false})
  if(body.type==='leave'&&player){
   if(r.phase==='forming'){
    r.players=r.players.filter(a=>a!==player)
    if(!r.players.length){this.race=null;return}
    r.owner=r.players[0].id
   }else if(!player.time)player.out=true
  }
  if(body.type==='cancel'&&r.phase==='forming'&&r.owner===id)this.race=null
  if(body.type==='start'&&r.phase==='forming'&&r.owner===id&&r.players.length>=2){
   r.phase='countdown';this.deadline=now+5500
  }
  if(body.type==='pose'&&player&&!player.time&&!player.out&&r.phase==='live'&&m.mode==='car'){
   const points=this.courses[r.track].points,q=points[player.gate]
   if(q&&dist(m,q)<=26&&Math.abs(m.y-this.w.ground(q))<5){
    player.gate++
    if(player.gate===points.length)player.time=Math.max(.001,(now-this.deadline)/1000)
   }
  }
 }
 tick(now:number):Snapshot{
  for(const m of this.people.values())m.emote=Math.max(0,m.emote-1/15)
  const r=this.race
  if(r){
   if(r.phase==='countdown'&&now>=this.deadline)r.phase='live'
   if(r.phase==='live'&&(now-this.deadline>550000||r.players.every(a=>a.time||a.out))){
    r.phase='ended';this.deadline=now+45000
   }
   if((r.phase==='forming'||r.phase==='ended')&&now>=this.deadline)this.race=null
   r.remaining=(this.deadline-now)*.001
  }
  return {type:'world',states:Array.from(this.people.values()),race:this.race}
 }
}
