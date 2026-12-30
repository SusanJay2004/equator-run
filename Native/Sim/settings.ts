import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {clamp,mod} from '../../src/math'
import {preferences,readSettings} from '../../src/sg/book'
import type {ClockMode,WeatherKind} from '../../src/sg/climate'

export type Line={head:string,note?:string,tag?:string,id?:string,tone?:number,bar?:number,swatch?:number}
export const on=(value:boolean)=>value?'开':'关'
const grades=['轻量','均衡','高','电影']
const pct=(v:number)=>Math.round(v*100)+'%'
export class Settings{
 readonly file:string
 readonly v={
  level:2,clock:'sg' as ClockMode,hour:16.75,weather:'live' as WeatherKind,exposure:1,
  saturation:1,resolution:0,look:1,rideLook:1,aimLook:1,recenter:true,counter:false,mirrorY:false,blood:true,hud:true,
  vsync:false,volume:.69,reduced:false,fullscreen:true
 }
 revision=0
 constructor(readonly dir:string,readonly demo:boolean){
  this.file=join(dir,'Display.json')
  if(demo)return
  try{
   const str=readFileSync(this.file,'utf8'),raw=JSON.parse(str)
   const a=readSettings(str,preferences()),b=this.v
   for(const k of ['clock','weather','hour','exposure','saturation','look','counter','mirrorY','blood','reduced'] as const){
    if(typeof raw[k]===typeof a[k])Object.assign(b,{[k]:a[k]})
   }
   // A pre-split preference is inherited by each view only on first read.
   b.look=clamp(b.look,.3,2.4)
   for(const key of ['rideLook','aimLook'] as const)
    b[key]=Number.isFinite(raw[key])?clamp(raw[key],.3,2.4):b.look
   for(const k of ['hud','vsync','fullscreen','recenter'] as const)if(typeof raw[k]==='boolean')b[k]=raw[k]
   if(typeof raw.level==='number')b.level=clamp(a.level,0,3)
   if(Number.isFinite(raw.volume))b.volume=clamp(raw.volume,0,1)
   if(Number.isFinite(raw.resolution))b.resolution=raw.resolution===0?0:clamp(raw.resolution,.5,1.25)
  }catch{}
 }
 write(){
  this.revision++
  if(this.demo)return true
  const temp=this.file+'.'+process.pid+'.tmp'
  try{
   mkdirSync(this.dir,{recursive:true})
   writeFileSync(temp,JSON.stringify(this.v),{encoding:'utf8',flush:true})
   renameSync(temp,this.file)
   return true
  }catch{return false}
 }
 rows():Line[]{
  const v=this.v
  return [
   {head:'渲染质量',tag:grades[v.level],id:'level',note:v.level===3?'加强细节和近处阴影，显卡负载较高':'调整远景、阴影和光照'},
   v.resolution===0?{head:'渲染比例',tag:'自动',id:'resolution',note:'按照显卡负载调节，按 → 使用原生比例'}:
    {head:'渲染比例',tag:pct(v.resolution),bar:(v.resolution-.5)/.75,id:'resolution'},
   {head:'显示模式',tag:v.fullscreen?'无边框全屏':'窗口',id:'fullscreen'},
   {head:'垂直同步',tag:on(v.vsync),id:'vsync'},
   {head:'曝光',tag:pct(v.exposure),bar:(v.exposure-.65)/.85,id:'exposure'},
   {head:'色彩浓度',tag:pct(v.saturation),bar:v.saturation-.5,id:'saturation'},
   {head:'步行环视速度',tag:pct(v.look),bar:(v.look-.3)/2.1,id:'look',note:'走路和奔跑时的转头速度'},
   {head:'驾驶环视速度',tag:pct(v.rideLook),bar:(v.rideLook-.3)/2.1,id:'rideLook',note:'移动鼠标直接环视，按 O 释放或锁定鼠标'},
   {head:'瞄准速度',tag:pct(v.aimLook),bar:(v.aimLook-.3)/2.1,id:'aimLook',note:'步行时按住瞄准键生效'},
   {head:'驾驶视角自动回正',tag:on(v.recenter),id:'recenter',note:'停止环视约两秒后转回正前方'},
   {head:'反转纵向视角',tag:on(v.mirrorY),id:'mirrorY'},
   {head:'音量',tag:pct(v.volume),bar:v.volume,id:'volume'},
   {head:'显示血迹',tag:on(v.blood),id:'blood'},
   {head:'显示界面',tag:on(v.hud),id:'hud'},
   {head:'显示帧率',tag:on(v.counter),id:'counter'},
   {head:'减少镜头晃动',tag:on(v.reduced),id:'reduced'}
  ]
 }
 adjust(id:string,dir:number){
  const v=this.v
  const step=(val:number,s=.05,a=0,b=1)=>clamp(Math.round((val+s*dir)*100)/100,a,b)
  switch(id){
   case 'level':v.level=mod(v.level+dir,4);break
   case 'look':case 'rideLook':case 'aimLook':v[id]=step(v[id],.1,.3,2.4);break
   case 'exposure':v.exposure=step(v.exposure,.05,.65,1.5);break
   case 'saturation':v.saturation=step(v.saturation,.05,.5,1.5);break
   case 'volume':v.volume=step(v.volume);break
   case 'resolution':{
    const p=v.resolution,q=step(p,.05,.5,1.25)
    v.resolution=p===0?(dir>0?1:.95):p>=1&&q<1||p<1&&q>=1?0:q
    break
   }
   case 'recenter':case 'counter':case 'mirrorY':case 'hud':case 'blood':case 'reduced':case 'vsync':case 'fullscreen':
    v[id]=!v[id];break
   default:return false
  }
  return this.write()
 }
}
