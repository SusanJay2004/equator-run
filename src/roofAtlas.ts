import {at} from './math'
import {lots,lotBounds,masjid} from './gelam'
import * as district from './roofs'
import {cardGoal,roofPath} from './roofGuide'
import {Ctx,RidgeMap,line,point,text,ivory} from './ridgeMap'
const x0=619.5,z0=-453
function background(ctx:Ctx){
 ctx.fillStyle='#071e30';ctx.fillRect(x0,z0,196,158)
 for(let i=0;i<14;i++){
  const c='#b2dfdf13',x=620+i*16,z=-448+16*i
  line(ctx,at(x,z0),at(x,-295),c,.24);line(ctx,at(x0,z),at(x0+196,z),c,.24)
 }
 for(const q of lots){
  const b=lotBounds(q)
  ctx.fillStyle=q.row<2?'#436071':'#344e62'
  ctx.fillRect(b.x-b.w/2+.14,b.z-b.d/2+.19,b.w-.28,b.d-.38)
  ctx.fillStyle='#537689';ctx.fillRect(b.x-.372,b.z-b.d/2,.744,b.d)
 }
 ctx.fillStyle='#403f44'
 ctx.fillRect(masjid.x-27,masjid.z-22,54,44)
 point(ctx,masjid,14,'#605242')
 text(ctx,masjid,'金顶',4.59,'#ddc493')
 text(ctx,at(717.5,-383.77),'布索拉广场',4.36,'#96afbc')
 text(ctx,at(717.5,-345),'布索拉街',3.42,'#bddce7')
 text(ctx,at(718.1,-301.25),'南　入口',3.28,'#bddce7')
 text(ctx,at(802,-448.44),'▲ N',3.566,ivory)
}
export class RoofAtlas extends RidgeMap{
 constructor(parent:HTMLElement){
  super(parent,{...district,cardGoal,roofPath},background,x0,z0)
 }
}
