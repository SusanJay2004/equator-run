import {abs,clamp,dist2,max,P} from './math'
import {marketRows,onShift,tablePlaces} from './nightOut'
import {lineAt,pasar} from './townPlan'
import {columns,truss} from './nightMenu'
import {terraces} from './eastLots'
import {koonZ} from './katong'
import type {Game} from './game'

export function marketZoom(p:P){
 const u=max(abs(p.x-pasar.x)/44,abs(p.z-pasar.z)/51)
 if(u<1.4)return 31+69*clamp((u-.927)/.473,0,1)
 if(p.x>1748&&p.x<1925&&abs(p.z-koonZ)<38)return 52
 return 100
}
type Canvas=CanvasRenderingContext2D
const niteTables=columns.flatMap(x=>truss.map(z=>lineAt(pasar,x,z)))
const otherStalls=[-36.112,36.112].flatMap(x=>[-27.62,-16.413,-5.107,5.107,16.413,27.62].map(z=>lineAt(pasar,x,z)))
export function floorGuide(g:Game,ctx:Canvas){
 if(g.p.x<1480)return
 const{night}=g.profile
 const box=(v:P,w:number,d:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(v.x-w/2,v.z-d/2,w,d)}
 if(dist2(g.p,pasar)<96**2){
  box(pasar,83,97,'#19303b')
  for(const a of otherStalls)box(a,8.768,5.48,'#4f6f7b')
  for(const a of niteTables)box(a,.92,.92,'#7695a7')
  for(const a of tablePlaces)box(a,2.45,2.44,'#6a888b')
  for(const a of marketRows){
   const app=g.waypoint&&dist2(g.waypoint,a.receipt)<.021
   box(a.mid,7.69,5.162,app?'#e98d23':onShift(a.i,g.hour)?(night.tastes&1<<a.dish)?'#215e5b':'#979175':'#354559')
  }
 }else if(abs(g.p.z-koonZ)<62){
  for(const a of terraces){
   if(!a.open)continue
   box({x:a.x,z:a.z+a.s*3.4},6.45,7.037,'#287472')
   box({x:a.x,z:a.z-a.s*2.4},1.9,4.8,'#78c0a7')
  }
 }
}
export function doorSigns(g:Game,ctx:Canvas,to:(p:P)=>P,w:number,h:number){
 ctx.save();ctx.font='600 10px Space, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 const label=(q:P,text:string,color:string)=>{
  const p=to(q)
  if((p.x-w*.5)**2+(p.z-h*.5)**2>(w*.453)**2)return
  ctx.fillStyle=color;ctx.fillText(text,p.x,p.z+.5)
 }
 if(dist2(g.p,pasar)<78**2){
  for(const a of marketRows)if(onShift(a.i,g.hour)){
   const muted=g.profile.night.tastes&1<<a.dish
   label(a.mid,String(a.i+1),muted?'#adf9dc':'#fff8df')
  }
 }else if(abs(g.p.z-koonZ)<38){
  for(const a of terraces)if(a.open)label({x:a.x,z:a.z+a.s*3.4},String(a.n),'#eeffdc')
 }
 ctx.restore()
}
