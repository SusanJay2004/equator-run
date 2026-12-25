import {Slide,landAt} from './playground'

// These are actual rendered frames, before any of the timing UI is overlaid.
// Keep just three thumbnails in memory. Neither the save nor a URL needs them.
export const shutter=[1.564,4.636,landAt-.374]
export function frame(src:HTMLCanvasElement){
 const page=document.createElement('canvas'),c=page.getContext('2d')!
 const w=page.width=792,h=page.height=846
 const sw=Math.min(src.width,src.height*w/h),sh=sw*h/w
 c.drawImage(src,(src.width-sw)*.5,(src.height-sh)*.5,sw,sh,0,0,w,h)
 return page
}
export function contactSheet(a:Slide,frames:HTMLCanvasElement[]){
 const c=document.createElement('canvas')
 c.width=2720;c.height=1320
 const g=c.getContext('2d')!
 const base='#fff2cd',ink='#142f34',red='#bd4526',colors=['#ce3e1c','#f3882c','#f5bc40','#47a288','#1684a1']
 const bar=(x:number,y:number,w:number,h:number,color:string)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const type=(x:number,y:number,text:string,size:number,color:string,face='Space,"Microsoft YaHei",sans-serif',align:CanvasTextAlign='left')=>{
  g.fillStyle=color;g.textBaseline='middle';g.textAlign=align;g.font='bold '+size+'px '+face
  g.fillText(text,x,y)
 }
 bar(0,0,c.width,c.height,base)
 for(const i of [0,1,2,3,4])bar(i*544,0,544,21,colors[i])
 type(100,113,'TOA PAYOH',91,ink,'Barlow,"Arial Black",sans-serif')
 type(747,119,'海龙滑梯',65,red,'"STKaiti","KaiTi","SimSun",serif')
 type(2610,117,'RAINBOW   /   '+String(a.log.visits).padStart(3,'0')+'     •     1° N',45,ink,undefined,'right')
 bar(91,204,2538,948,ink)
 for(let i=0;i<3;i++){
  const x=128+836*i
  g.drawImage(frames[i],x,255)
  type(x+13,1126,'0'+(i+1)+'    /    '+['THE CLIMB','FIVE NOTES','FLYING HOME'][i],21,base)
  for(let j=0;j<18;j++)bar(x+12+43*j,218,27,18,base)
  type(x+792-9,1126,'▶　0'+(i+1),22,'#ffc645',undefined,'right')
 }
 type(98,1238,'赤道 2070     /     EQUATOR RUN',38,ink)
 type(1360,1238,'susanjay2004.github.io/equator-run/#dragon',30,'#485553',undefined,'center')
 type(2611,1238,a.score+'  /  1500   •   '+a.hits+' 个彩环',41,red,undefined,'right')
 return c
}
export function souvenir(q:Slide,photos:HTMLCanvasElement[]){
 if(photos.length!==3)return
 const c=contactSheet(q,photos)
 const a=document.createElement('a')
 a.href=c.toDataURL('image/png')
 a.download='Equator-Run-Rainbow-'+q.log.visits+'.png'
 a.click()
}
