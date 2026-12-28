import {basename,dirname} from 'node:path'
import type {Command} from './wire'

// This is a fixed acceptance route, not a console. It runs only in a
// disposable profile created by CheckGraphics.ps1, never in a player's slot.
export function canInspect(dir:string,token:string|undefined,exists:boolean,studio:boolean){
 return !exists&&!studio&&!!token&&/^[a-f0-9]{32}$/.test(token)&&basename(dir)==='SaveGames'&&
  basename(dirname(dir))==='Saved'&&basename(dirname(dirname(dir)))==='EquatorRender-'+token
}
const to=(where:string)=>['M','F','Paste,'+where,'Enter','Enter']
const steps:[string,string[]][]=[
 ['menu',[]],['street',['Enter']],['portrait1',['P','1']],
 ['portrait2',['P','2','P','1']],['portrait3',['P','3','P','1']],['portrait4',['P','4','P','1']],
 ['sprint',['P','1']],['saddle',['B']],['chase',to('robinson')],['driving',['V','V']],
 ['map',['V','V','M']],['merlion',['Escape',...to('merlion')]],['sands',to('sands')],
 ['nus',to('nus')],['ntu',to('ntu')],['sentosa',to('sentosa')],['uss',to('uss')],
 ['chinatown',to('chinatown')],['inside',['Tab','shops','Row0']],
 ['outside',['Escape']],['chapter',['Tab','story','Enter']]
]
export const stepsPerStop=96
export const inspectScenes=steps.map(x=>x[0])
export function screenTour(c:Command){
 const index=Math.floor((c.id-1)/stepsPerStop)
 const frame=(c.id-1)%stepsPerStop
 c.keys=[]
 c.held=c.axisX=c.axisY=c.dx=c.dy=c.scroll=0
 c.subject=''
 if(index<0||index>=steps.length)return 'done'
 const [name,keys]=steps[index]
 if(frame%3===0&&keys[frame/3])c.keys=[keys[frame/3]]
 if(frame>10&&frame<=74){
  if(name==='sprint')c.held=17
  if(name==='saddle'||name==='driving'||name==='chase')c.held=1
 }
 return frame===73?name:undefined
}
