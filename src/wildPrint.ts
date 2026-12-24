import cover from '../assets/wildfolio.webp'
import {captions,counts,exposureTitles,gate,type Journal,type Entry,rating} from './fieldwork'
import {sites} from './habitats'
import {clock,pad} from './math'
import type {City} from './scene'
import type {Game} from './game'

export function setFolio(){
 document.documentElement.style.setProperty('--folio','url('+cover+')')
}
type Paper=HTMLCanvasElement
const canvas=(w:number,h:number)=>{
 const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;return sheet
}
const image=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{
 const i=new Image()
 i.onload=()=>resolve(i);i.onerror=reject;i.src=url
})
export function download(pic:Paper,suffix:string){
 const a=document.createElement('a')
 a.href=pic.toDataURL('image/png');a.download='Equator-Run-Wild-'+suffix+'.png';a.click()
}

export type PhotoHost=Game|Pick<Game,'wild'|'profile'|'fieldSite'|'photograph'>
export type FieldCamera=City|{viewWild:(dt:number,print:boolean)=>void;printWild:()=>HTMLCanvasElement}
export function liveView(game:PhotoHost,city:FieldCamera,dt=0,print=false){
 if('viewWild' in city)return city.viewWild(dt,print)
 if(!('state' in game))throw Error('Field camera unavailable')
 const wild=game.wild!,light=game.state,cam=city.display.camera,s=wild.lens()
 const h=print?1:gate(cam.aspect).height
 cam.position.set(s.eye.x,s.eye.y,s.eye.z)
 cam.lookAt(s.target.x,s.target.y,s.target.z)
 cam.fov=2*Math.atan(Math.tan(s.angle*.5)/h)*180/Math.PI
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 light.hour=wild.site.hour;light.wet=.476;light.rain=light.flash=light.damage=light.boost=0
 light.filter=wild.filter;light.aperture=s.aperture;light.focal=s.focal
 city.draw(game.p,game.traffic,game.parked,light,dt,false,true,game)
}
// Read inside the same render callback. The WebGL canvas intentionally has
// preserveDrawingBuffer off. Restoring the live view also restores all passes.
export function develop(game:PhotoHost,city:FieldCamera){
 if('printWild' in city)return city.printWild()
 const d=city.display,out=canvas(1800,1200)
 const q=d.quality,s=d.scale
 try{
  d.resize(2,1,[out.width,out.height])
  liveView(game,city,0,true)
  out.getContext('2d')!.drawImage(d.canvas,0,0)
 }finally{
  d.resize(q,s)
  liveView(game,city)
 }
 return out
}
export function miniature(out:Paper){
 const tiny=canvas(540,360),d=tiny.getContext('2d')!
 d.imageSmoothingQuality='high';d.drawImage(out,0,0,tiny.width,tiny.height)
 for(const [type,quality] of [['image/webp',.89],['image/webp',.71],['image/jpeg',.66],['image/jpeg',.37]] as const){
  const code=tiny.toDataURL(type,quality)
  if(code.startsWith('data:'+type)&&code.length<58240)return code
 }
 tiny.width=270;tiny.height=180
 d.drawImage(out,0,0,270,180)
 return tiny.toDataURL('image/jpeg',.39)
}
const ink='#1d4134',orange='#b04a22',paper='#fff5dc',line='#cdb687',mute='#54705c'
class Press{
 c:Paper
 d:CanvasRenderingContext2D
 constructor(w:number,h:number){
  this.c=canvas(w,h);this.d=this.c.getContext('2d')!
  this.d.imageSmoothingQuality='high'
  this.box(0,0,w,h,paper)
 }
 box(x:number,y:number,w:number,h:number,color=ink){
  this.d.fillStyle=color;this.d.fillRect(x,y,w,h)
 }
 label(value:string,x:number,y:number,size:number,width:number,color=ink,align:CanvasTextAlign='left',font='Space'){
  const d=this.d
  d.textAlign=align;d.fillStyle=color
  d.font=(font==='Barlow Condensed'?800:700)+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif'
  d.fillText(value,x,y,width)
 }
}
export async function contactSheet(book:Journal,name:string){
 const sheet=new Press(1980,2880),d=sheet.d
 const [banner,...photos]=await Promise.all([image(cover),...book.map(x=>x?image(x.photo).catch(()=>null):null)])
 if(banner)d.drawImage(banner,0,0,1980,660)
 sheet.label('SINGAPORE    •    N° 01',990,178,36,656,orange,'center')
 sheet.label('岛上邻居',990,330,144,824,ink,'center','serif')
 sheet.label('WILD AT 1°N',990,398,57,581,ink,'center','Barlow Condensed')
 sheet.box(918,438,144,4,orange)
 sheet.label(name+' 的城市摄影手记',990,496,33,716,ink,'center')
 sheet.box(0,659,1980,5)
 for(let i=0;i<photos.length;i++){
  const x=66+i%3*624,y=724+Math.floor(i/3)*506,h=sites[i>>1],q=photos[i],v=book[i]
  if(q)d.drawImage(q,x,y,600,400)
  else{
   sheet.box(x,y,600,400,'#efe3c6')
   sheet.label(pad(i+1),x+300,y+221,72,466,line,'center','Barlow Condensed')
  }
  sheet.label(pad(i+1),x,y+449,32,53,orange)
  sheet.label(h.call[i%2],x+57,y+450,36,293)
  sheet.label(h.name,x+600,y+448,28,216,mute,'right')
  if(v){
   sheet.box(x+16,y+19,108,47,ink)
   sheet.label('★'.repeat(rating(v.score)),x+70,y+53,27,91,'#ffdd7f','center')
  }
 }
 sheet.box(66,2758,1848,3)
 sheet.label('EQUATOR RUN     /     1° NORTH  •  SINGAPORE',66,2829,30,880)
 sheet.label('已收录  '+counts(book)+' / 12      •      '+book.reduce((s,v)=>s+rating(v?.score||0),0)+' / 36 ★',1914,2829,31,812,orange,'right')
 download(sheet.c,'Journal')
}
export async function printPage(v:Entry,i:number,name:string,full?:Paper){
 const sheet=new Press(1980,1880),d=sheet.d,s=sites[i>>1]
 const photo=full||await image(v.photo)
 sheet.label('WILD AT 1°N',90,77,47,515,ink,'left','Barlow Condensed')
 sheet.label('岛上邻居   •   新加坡城市摄影手记',990,76,27,620,mute,'center')
 sheet.label('FIELD NOTE    '+pad(i+1)+'   /   12',1890,76,31,371,orange,'right')
 d.drawImage(photo,90,117,1800,1200)
 sheet.label(s.call[i%2],90,1465,118,1023,ink,'left','serif')
 sheet.label(s.name+'   /   '+s.en,90,1538,39,1074,mute)
 sheet.label('★'.repeat(rating(v.score))+'　'+v.score,1890,1439,81,548,orange,'right','Barlow Condensed')
 sheet.label(s.place+'　'+clock(s.hour),1890,1538,37,773,mute,'right')
 sheet.box(90,1593,1800,3,line)
 sheet.label(captions[i],90,1683,45,1800)
 sheet.box(0,1766,1980,114)
 sheet.label('EQUATOR RUN    /    '+name,90,1838,34,821,paper)
 sheet.label(v.lens+' mm     '+exposureTitles[v.f]+'     '+(v.view?'步道':'低机位'),1890,1838,33,750,paper,'right')
 download(sheet.c,'Plate-'+pad(i+1))
}
