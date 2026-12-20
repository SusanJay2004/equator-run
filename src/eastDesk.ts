import type {Print} from './matinee'
import type {PlayReview} from './pearlShow'
import type {PoolResult} from './shortCourse'
import type {MatchCard} from './rally'
import type {VeloResult} from './peloton'
import type {Souvenir} from './outing'
import type {Game} from './game'
import {dist2} from './math'
import {Inlay,murals} from './inlay'
import {point} from './apartment'
import {Service,Call,flavorsOf} from './hawker'
import {plates} from './nightMenu'
import {counterAt,eastDoor,findDish} from './eastTravel'
import {marketRows,onShift} from './nightOut'

export type EastPage='guide'|'menu'|'meal'|'kitchen'|'film'|'premiere'|'inlay'|'ride'|'album'|'velo'|'podium'|'court'|'award'|'seeds'|'pool'|'medal'|'pearl'|'curtain'
export class EastDesk{
 page:EastPage='guide'
 id=0
 visit=0
 service?:Service
 inlay?:Inlay
 lastRace?:VeloResult
 reels:(Print|undefined)[]=[]
 review?:PlayReview
 poolCard?:PoolResult
 match?:MatchCard
 roll?:Souvenir
 receipt=''
 turn(g:Game,q:NonNullable<ReturnType<typeof eastDoor>>){
  g.p.yaw=q.yaw
  this.show(g,q.key as EastPage,q.i)
 }
 show(g:Game,page:EastPage='guide',id=0){
  if(g.inRun||g.online)return
  this.page=page;this.id=id;this.receipt=''
  this.service=undefined;this.inlay=undefined
  g.open('east')
 }
 tile(g:Game,s:string){
  if(this.page!=='inlay'||g.inRun||g.online)return
  const i=Number(s.replace(/^\D+/,''))
  if(s.startsWith('art')&&murals[i]){
   this.inlay=new Inlay(g.profile.ceramics,i)
   g.sound('stone');return
  }
  const a=this.inlay
  if(!a)return
  if(s==='wall'&&a.done){
   g.startJob('home')
   if(g.home){
    g.home.skip();g.home.close()
    g.home.view=1
    const yaw=-Math.PI/2
    g.p.move(point(1.873,-2.542,yaw))
    g.home.roomYaw=yaw;g.home.pitch=-.164
    g.home.say('加东手艺　·　餐区和卧室各挂了一幅。',4)
    return 'home'
   }
  }
  if(s==='exit'){
   if(a.confirm)a.confirm=false
   else if(a.peek)a.peek=false
   else if(a.chosen>=0)a.chosen=-1
   else this.inlay=undefined
   return
  }
  if(s==='browse'){this.inlay=undefined;return}
  if(s==='restart'){
   if(!a.confirm){a.confirm=true;return}
   a.reset();g.sound('stone');g.save();return
  }
  if(a.done||a.confirm)return
  if(s==='look'){a.peek=!a.peek;return}
  if(s==='help'){a.mark();g.save();g.sound('bell');return}
  if(s==='undo'){if(a.undo()){g.save();g.sound('stone')}return}
  if(s.startsWith('pos')||s==='right'||s==='left'){
   const changed=s.startsWith('pos')?a.pick(i):a.rotate(s==='left'?-1:1)
   if(!changed)return
   if(a.done){g.profile.money+=a.payout;g.sound('win')}
   else g.sound(a.spin?'stone':'captureStone')
   g.save()
  }
 }
 get row(){return marketRows[this.id]}
 order(g:Game){
  const q=this.row,b=g.profile
  if(g.inRun||g.online||g.p.mode!=='foot'||this.page!=='meal'||!q||!onShift(q.i,g.hour)||counterAt(g.p)!==q)return false
  const [cn,,price,,detail]=plates[q.dish]
  if(this.receipt)return false
  if(b.money<price){this.receipt='余额不够，帮厨出几单赚点餐费吧。';return false}
  const bit=1<<q.dish,first=!(b.night.tastes&bit)
  b.money-=price;b.night.tastes|=bit
  const bonus=first&&b.night.tastes===63?860:0
  b.money+=bonus;g.nourished=248
  g.sound(first?'stamp':'grab')
  g.save()
  this.receipt=detail+(bonus?'　六味集齐，奖励 S$ 860。':'　已付 S$ '+price+'。')
  g.notice(cn+'　·　氮气回充加快',bonus?'六味集齐　+ S$ 860':'狮城夜市　'+flavorsOf(b.night)+' / 6')
  if(g.waypoint&&dist2(g.waypoint,q.receipt)<.01){g.waypoint=null;g.navigate()}
  return true
 }
 locate(g:Game,dish:number){
  if(g.inRun||g.online)return false
  const q=findDish(g.p,g.hour,dish)
  if(!q)return false
  g.routeTo(q.receipt)
  return true
 }
 cook(g:Game){
  const q=this.row
  if(g.inRun||g.online||g.p.mode!=='foot'||!q||!onShift(q.i,g.hour)||counterAt(g.p)!==q)return false
  if(this.page!=='meal'&&this.page!=='kitchen')return false
  this.page='kitchen'
  this.service=new Service(q.dish)
  this.service.toggle()
  return true
 }
 private sound(g:Game,call:Call){
  if(call==='idle'||call==='finish')return
  g.sound(call==='served'?'plate':call==='miss'?'burn':call==='perfect'?'wok':'chop')
 }
 hit(g:Game,n:number){
  const a=this.service
  if(!a||this.page!=='kitchen')return
  this.sound(g,a.hit(n))
 }
 update(g:Game,dt:number){
  const a=this.service
  if(!a||!a.running||this.page!=='kitchen')return false
  const c=a.tick(dt)
  if(c==='finish'){
   g.profile.money+=a.settle(g.profile.night)
   g.sound(a.stars?'win':'bell')
   g.save();return true
  }
  this.sound(g,c);return false
 }
}
